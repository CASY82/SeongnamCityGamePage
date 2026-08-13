/* ============================================================
   🚲 tancheon-pedal — 탄천 자전거 질주
   - 정확히 10.000초 (performance.now() 기준)
   - 좌↔우 "교대" 입력만 유효. 같은 쪽 연속 = 헛도는 페달(감점 + 150ms 잠금)
   - 케이던스는 최근 1200ms 슬라이딩 윈도우로 산출
   - 연타 게임이므로 DOM 갱신은 rAF 안에서 100ms 간격으로만
   ============================================================ */
(function () {
  'use strict';

  var U = SNM.util;

  /* ───────────────────────── 상수 (기획서 확정값) ───────────────────────── */

  var DURATION_MS = 10000;      // 정확히 10.000초 고정
  var CAD_WINDOW  = 1200;       // ms — 케이던스 슬라이딩 윈도우
  var SPEED_CAP   = 62;         // km/h
  var MISS_LOCK   = 150;        // 헛돌림 후 해당 쪽 입력 무시 시간
  var HUD_MS      = 100;        // HUD 갱신 간격
  var BEEP_MIN_MS = 60;         // 오디오 스로틀
  var PX_PER_M    = 9;          // 배경 스크롤 표시 배율

  /* 구간별 경사 계수 */
  var SEGS = [
    { at: 0,    name: '정자교 평지',  icon: '▬', mul: 1.00 },
    { at: 4000, name: '야탑 오르막',  icon: '▲', mul: 0.88 },
    { at: 7500, name: '판교 내리막',  icon: '▼', mul: 1.15 }
  ];

  var GRADES = [
    { min: 4500, label: '탄천 스프린터' },
    { min: 3000, label: '탄천 라이더' },
    { min: 1500, label: '자전거 출근족' },
    { min: 0,    label: '탄천 산책객' }
  ];
  var GOAL = 4500;

  function gradeOf(score) {
    for (var i = 0; i < GRADES.length; i++) {
      if (score >= GRADES[i].min) return GRADES[i].label;
    }
    return GRADES[GRADES.length - 1].label;
  }

  /* ── 씬 좌표계 (SVG viewBox) ── */
  var VB_W      = 600;
  var VB_H      = 240;
  var ROAD_TOP  = 168;
  var ROAD_BOT  = 206;
  var TILE_ROAD = 60;
  var TILE_REED = 180;
  var TILE_WAVE = 240;
  var BIKE_CX   = 172;          // 크랭크 중심 x
  var WHEEL_Y   = 196;

  /* ───────────────────────── DOM ───────────────────────── */

  var elStage, elScene, elStart, elStartBtn, elHint, elLive;
  var elTime, elTimeItem, elTimeBar, elSpeed, elDist;
  var elCadBar, elCadVal, elSign, elSignIcon, elSignText;
  var elRoad, elReeds, elStream, elSkylines = [], elCrank, elWheels = [], elRider;
  var elPedal = {};

  /* ───────────────────────── 상태 ───────────────────────── */

  var st = null;
  var gameLoop = null;
  var ended = false;                 // gameOver 중복 방지 플래그
  var heldKeys = {};                 // keyup 전까지 같은 키 무시 (이중 안전장치)
  var lastBeepAt = 0;
  var lastLiveAt = 0, livePending = null, liveTimer = null;

  function freshState() {
    return {
      phase: 'IDLE',                 // IDLE | RUN | DONE
      startAt: 0,
      lastSide: null,
      taps: [],                      // 케이던스 윈도우용 (ms since start)
      gaps: [],                      // 유효 교대 간격 (ms)
      lastTapAt: 0,
      missTaps: 0,
      lockUntil: { L: 0, R: 0 },
      distanceM: 0,
      maxSpeedKmh: 0,
      speedKmh: 0,
      cadenceRpm: 0,
      crankTurns: 0,
      segIdx: 0,
      signIdx: 0,
      hudAcc: 0,
      roadOff: 0, reedOff: 0, streamOff: 0, skyOff: 0
    };
  }

  /* ───────────────────── 씬 SVG 생성 (최초 1회) ───────────────────── */

  function reed(x, k) {
    return '<g transform="translate(' + x + ',' + ROAD_TOP + ') scale(' + k + ')" opacity=".65">' +
             '<path d="M0 0 C-2 -18 -4 -26 -9 -34" fill="none" style="stroke:var(--sn-gold-dark)" stroke-width="2.4" stroke-linecap="round"/>' +
             '<path d="M4 0 C4 -16 6 -24 11 -31" fill="none" style="stroke:var(--sn-gold-dark)" stroke-width="2.4" stroke-linecap="round"/>' +
             '<ellipse cx="-9" cy="-38" rx="3.6" ry="7" style="fill:var(--sn-gold-light)"/>' +
             '<ellipse cx="11" cy="-35" rx="3.4" ry="6.5" style="fill:var(--sn-gold-light)"/>' +
           '</g>';
  }

  function skylineSeg(idx) {
    var s = '<g class="pd-sky" id="skyline' + idx + '" opacity="' + (idx === 0 ? '1' : '0') + '">';
    var i;
    if (idx === 0) {
      // 정자교 — 아치 다리 + 강변 둔치
      s += '<path d="M0 ' + ROAD_TOP + ' L0 132 Q150 96 300 132 L300 ' + ROAD_TOP + ' Z" style="fill:var(--sn-gray-300)" opacity=".55"/>';
      for (i = 0; i < 5; i++) {
        s += '<path d="M' + (30 + i * 60) + ' ' + ROAD_TOP + ' V' + (128 + Math.abs(2 - i) * 8) + '" style="stroke:var(--sn-gray-400)" stroke-width="5" opacity=".55"/>';
      }
      s += '<path d="M300 ' + ROAD_TOP + ' L360 120 L430 152 L500 112 L600 ' + ROAD_TOP + ' Z" style="fill:var(--sn-blue-light)" opacity=".30"/>';
    } else if (idx === 1) {
      // 야탑 오르막 — 완만한 언덕 능선
      s += '<path d="M-20 ' + ROAD_TOP + ' Q120 84 300 118 T620 ' + ROAD_TOP + ' Z" style="fill:var(--c-success)" opacity=".28"/>';
      s += '<path d="M-20 ' + ROAD_TOP + ' Q180 120 380 142 T620 ' + ROAD_TOP + ' Z" style="fill:var(--c-success)" opacity=".22"/>';
    } else {
      // 판교 스카이라인 — 빌딩군
      var blds = [[10, 96], [64, 74], [116, 110], [168, 62], [232, 100], [292, 80],
                  [346, 116], [404, 70], [470, 104], [532, 88]];
      for (i = 0; i < blds.length; i++) {
        s += '<rect x="' + blds[i][0] + '" y="' + blds[i][1] + '" width="44" height="' + (ROAD_TOP - blds[i][1]) + '" rx="4" ' +
             'style="fill:var(--sn-blue)" opacity="' + (i % 2 ? '.30' : '.24') + '"/>';
      }
    }
    s += '</g>';
    return s;
  }

  function buildSceneSVG() {
    var s = '<svg viewBox="0 0 ' + VB_W + ' ' + VB_H + '" xmlns="http://www.w3.org/2000/svg" ' +
            'aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">';
    var i, x;

    // ── 구간별 배경 실루엣 (크로스페이드) ──
    s += '<g id="skyGroup">' + skylineSeg(0) + skylineSeg(1) + skylineSeg(2) + '</g>';

    // ── 억새 (패럴랙스 ×0.5) ──
    s += '<g id="reeds">';
    for (i = 0; i < 6; i++) {
      x = -TILE_REED + i * 60 + (i % 2 ? 18 : 0);
      s += reed(x, 1) + reed(x + TILE_REED, .86) + reed(x + TILE_REED * 2, 1) +
           reed(x + TILE_REED * 3, .9) + reed(x + TILE_REED * 4, .8);
    }
    s += '</g>';

    // ── 노면 ──
    s += '<rect x="0" y="' + ROAD_TOP + '" width="' + VB_W + '" height="' + (ROAD_BOT - ROAD_TOP) + '" style="fill:var(--sn-gray-600)"/>';
    s += '<path d="M0 ' + ROAD_TOP + ' H' + VB_W + '" style="stroke:var(--sn-gray-400)" stroke-width="3"/>';
    s += '<g id="road">';
    for (i = -1; i <= VB_W / TILE_ROAD + 1; i++) {
      x = i * TILE_ROAD;
      s += '<rect x="' + x + '" y="' + (ROAD_TOP + 16) + '" width="30" height="5" rx="2.5" style="fill:var(--sn-white)" opacity=".9"/>';
      s += '<circle cx="' + (x + 15) + '" cy="' + (ROAD_TOP + 32) + '" r="3" style="fill:var(--sn-gold-light)" opacity=".8"/>';
    }
    s += '</g>';

    // ── 탄천 물줄기 (패럴랙스 ×0.25) ──
    s += '<rect x="0" y="' + ROAD_BOT + '" width="' + VB_W + '" height="' + (VB_H - ROAD_BOT) + '" style="fill:var(--sn-blue-light)" opacity=".35"/>';
    s += '<g id="stream">';
    for (i = -1; i <= VB_W / TILE_WAVE + 1; i++) {
      x = i * TILE_WAVE;
      s += '<path d="M' + x + ' ' + (ROAD_BOT + 10) + ' q30 -8 60 0 t60 0 t60 0 t60 0" fill="none" ' +
           'style="stroke:var(--sn-blue)" stroke-width="2.6" opacity=".5"/>';
      s += '<path d="M' + x + ' ' + (ROAD_BOT + 24) + ' q30 -7 60 0 t60 0 t60 0 t60 0" fill="none" ' +
           'style="stroke:var(--sn-white)" stroke-width="2.2" opacity=".6"/>';
    }
    s += '</g>';

    // ── 자전거 (정지 · 크랭크/바퀴만 회전) ──
    s += '<g id="bike">';
    // 프레임
    s += '<path d="M140 ' + WHEEL_Y + ' L' + BIKE_CX + ' ' + WHEEL_Y + ' L156 164 L140 ' + WHEEL_Y + ' Z" fill="none" ' +
         'style="stroke:var(--sn-blue)" stroke-width="5" stroke-linejoin="round"/>';
    s += '<path d="M156 164 L' + BIKE_CX + ' ' + WHEEL_Y + ' L204 ' + WHEEL_Y + ' L196 160 L156 164" fill="none" ' +
         'style="stroke:var(--sn-blue)" stroke-width="5" stroke-linejoin="round"/>';
    s += '<path d="M150 160 h16 M192 156 h14" style="stroke:var(--sn-gray-800)" stroke-width="5" stroke-linecap="round"/>';
    // 바퀴 2개 (스포크 6줄)
    var wc = [140, 204], w;
    for (w = 0; w < 2; w++) {
      s += '<circle cx="' + wc[w] + '" cy="' + WHEEL_Y + '" r="17" fill="none" style="stroke:var(--sn-gray-800)" stroke-width="4"/>';
      s += '<g class="pd-wheel" id="wheel' + w + '">';
      for (i = 0; i < 6; i++) {
        var a = (i * 30) * Math.PI / 180;
        s += '<path d="M' + (wc[w] - Math.cos(a) * 15).toFixed(1) + ' ' + (WHEEL_Y - Math.sin(a) * 15).toFixed(1) +
             ' L' + (wc[w] + Math.cos(a) * 15).toFixed(1) + ' ' + (WHEEL_Y + Math.sin(a) * 15).toFixed(1) + '" ' +
             'style="stroke:var(--sn-gray-400)" stroke-width="1.6"/>';
      }
      s += '</g>';
      s += '<circle cx="' + wc[w] + '" cy="' + WHEEL_Y + '" r="3.5" style="fill:var(--sn-gray-800)"/>';
    }
    // 크랭크 + 페달 (회전각 = 누적 유효 교대수 × 180°)
    s += '<g id="crank">' +
           '<circle cx="' + BIKE_CX + '" cy="' + WHEEL_Y + '" r="9" fill="none" style="stroke:var(--sn-gold-dark)" stroke-width="2.5"/>' +
           '<path d="M' + (BIKE_CX - 14) + ' ' + WHEEL_Y + ' H' + (BIKE_CX + 14) + '" style="stroke:var(--sn-gold)" stroke-width="4.5" stroke-linecap="round"/>' +
           '<rect x="' + (BIKE_CX - 21) + '" y="' + (WHEEL_Y - 4) + '" width="10" height="8" rx="2" style="fill:var(--sn-gold-dark)"/>' +
           '<rect x="' + (BIKE_CX + 11) + '" y="' + (WHEEL_Y - 4) + '" width="10" height="8" rx="2" style="fill:var(--sn-gold-dark)"/>' +
         '</g>';
    s += '</g>';

    s += '</svg>';
    return s;
  }

  /* ───────────────────────── 렌더 ───────────────────────── */

  function setHint(html) { elHint.innerHTML = html; }

  /** aria-live 는 1초 throttle (매 프레임 갱신 금지) */
  function flushLive() {
    liveTimer = null;
    if (livePending == null) return;
    lastLiveAt = performance.now();
    elLive.textContent = livePending;
    livePending = null;
  }

  function announce(msg) {
    if (ended) return;                                              // 종료 안내를 덮어쓰지 않도록
    livePending = msg;
    var wait = 1000 - (performance.now() - lastLiveAt);
    if (wait <= 0) { flushLive(); return; }
    if (liveTimer === null) liveTimer = U.after(wait, flushLive);   // 타이머 중복 예약 방지
  }

  /** HUD 는 100ms 간격으로만 (연타 중 매 프레임 DOM 갱신 금지) */
  function renderHUD(t) {
    var leftSec = Math.max(0, (DURATION_MS - t) / 1000);
    elTime.textContent = leftSec.toFixed(1) + 's';
    elTimeBar.firstElementChild.style.width = (leftSec / (DURATION_MS / 1000) * 100).toFixed(1) + '%';
    elTimeBar.classList.toggle('is-warning', leftSec <= 3);
    elTimeItem.classList.toggle('is-warning', leftSec <= 3);

    elSpeed.textContent = st.speedKmh.toFixed(1) + 'km/h';
    elDist.textContent = st.distanceM.toFixed(1) + 'm';

    var cadPct = U.clamp(st.cadenceRpm / 300 * 100, 0, 100);
    elCadBar.firstElementChild.style.width = cadPct.toFixed(1) + '%';
    elCadVal.textContent = Math.round(st.cadenceRpm) + ' rpm';

    if (st.phase === 'RUN') announce('남은 ' + leftSec.toFixed(0) + '초, ' + st.distanceM.toFixed(0) + '미터');
  }

  function renderWorld() {
    // 배경 패럴랙스 (reduceMotion 시 정지)
    if (!U.reduceMotion()) {
      elRoad.setAttribute('transform',   'translate(' + (-st.roadOff).toFixed(1) + ',0)');
      elReeds.setAttribute('transform',  'translate(' + (-st.reedOff).toFixed(1) + ',0)');
      elStream.setAttribute('transform', 'translate(' + (-st.streamOff).toFixed(1) + ',0)');
    }
    // 크랭크는 reduceMotion 에서도 유지 (유일한 입력 피드백)
    var deg = st.crankTurns * 180;
    elCrank.setAttribute('transform', 'rotate(' + deg.toFixed(1) + ' ' + BIKE_CX + ' ' + WHEEL_Y + ')');
    elWheels[0].setAttribute('transform', 'rotate(' + (deg * 2.2).toFixed(1) + ' 140 ' + WHEEL_Y + ')');
    elWheels[1].setAttribute('transform', 'rotate(' + (deg * 2.2).toFixed(1) + ' 204 ' + WHEEL_Y + ')');
  }

  /** side: 'L' | 'R' | 'BOTH'(첫 입력 — 양쪽 다 유효) | null */
  function highlightNext(side) {
    elPedal.L.classList.toggle('is-next', side === 'L' || side === 'BOTH');
    elPedal.R.classList.toggle('is-next', side === 'R' || side === 'BOTH');
  }

  function showSign(idx) {
    var seg = SEGS[idx];
    elSignIcon.textContent = seg.icon;
    elSignText.textContent = seg.name;
    elSign.hidden = false;
    elSign.classList.remove('is-in');
    void elSign.offsetWidth;                  // 리플로우 강제 → 애니메이션 재시작
    elSign.classList.add('is-in');
    if (idx > 0) SNM.audio.beep(660, 60, 'triangle', .5);
    U.after(1600, function () { elSign.classList.remove('is-in'); });
  }

  /* ───────────────────── 입력 판정 (교대 검사가 핵심) ───────────────────── */

  function onPedal(side) {
    if (!st || st.phase !== 'RUN') return;
    var now = performance.now();
    if (now < st.lockUntil[side]) return;             // 헛돌림 잠금 중

    if (st.lastSide === side) {                       // ★ 같은 쪽 연속 = 헛돌림
      st.missTaps++;
      st.lockUntil[side] = now + MISS_LOCK;
      elPedal[side].classList.add('is-miss');
      U.after(MISS_LOCK, function () { elPedal[side].classList.remove('is-miss'); });
      beep(180, 90, 'sawtooth', .7);
      return;
    }

    // 유효 교대 = 크랭크 반회전
    var t = now - st.startAt;
    if (st.lastTapAt) st.gaps.push(now - st.lastTapAt);
    st.lastTapAt = now;
    st.lastSide  = side;
    st.taps.push(t);
    st.crankTurns += 0.5;

    elPedal[side].classList.add('is-hit');
    U.after(90, function () { elPedal[side].classList.remove('is-hit'); });
    highlightNext(side === 'L' ? 'R' : 'L');
    beep(520 + Math.min(600, st.taps.length * 8), 28, 'triangle', .5);
  }

  /** 초당 8회 이상의 beep 은 모바일에서 지연이 누적된다 → 60ms 스로틀 (판정은 정상) */
  function beep(freq, ms, type, vol) {
    var now = performance.now();
    if (now - lastBeepAt < BEEP_MIN_MS) return;
    lastBeepAt = now;
    SNM.audio.beep(freq, ms, type, vol);
  }

  /* ───────────────────────── 루프 ───────────────────────── */

  function update(dt) {
    if (!st || st.phase !== 'RUN') return;
    var t = performance.now() - st.startAt;

    if (t >= DURATION_MS) { finalize(); return; }     // 정확히 10.000초

    // 슬라이딩 윈도우에서 만료된 교대 기록 제거
    while (st.taps.length && st.taps[0] < t - CAD_WINDOW) st.taps.shift();

    var cadenceRpm = st.taps.length * 25;             // (n/2)/1.2*60
    var gradeMul   = t < 4000 ? 1.00 : t < 7500 ? 0.88 : 1.15;
    var speedKmh   = Math.min(SPEED_CAP, cadenceRpm * 0.26) * gradeMul;

    st.distanceM += (speedKmh / 3.6) * dt;
    if (speedKmh > st.maxSpeedKmh) st.maxSpeedKmh = speedKmh;

    st.speedKmh   = speedKmh;
    st.cadenceRpm = cadenceRpm;

    scrollWorld(speedKmh, dt);
    checkSegmentChange(t);

    st.hudAcc += dt * 1000;
  }

  /** 배경 스크롤은 속도 비례. 오프셋을 타일 폭으로 나머지 연산해 seamless 유지 */
  function scrollWorld(speedKmh, dt) {
    var px = (speedKmh / 3.6) * dt * PX_PER_M;
    st.roadOff   = (st.roadOff   + px)        % TILE_ROAD;
    st.reedOff   = (st.reedOff   + px * 0.5)  % TILE_REED;
    st.streamOff = (st.streamOff + px * 0.25) % TILE_WAVE;
  }

  /** 구간 전환 0.5초 전 표지판 슬라이드 인 + 전환 시 배경 크로스페이드 */
  function checkSegmentChange(t) {
    if (st.signIdx < 1 && t >= SEGS[1].at - 500) { st.signIdx = 1; showSign(1); }
    else if (st.signIdx < 2 && t >= SEGS[2].at - 500) { st.signIdx = 2; showSign(2); }

    var seg = t < SEGS[1].at ? 0 : t < SEGS[2].at ? 1 : 2;
    if (seg !== st.segIdx) {
      st.segIdx = seg;
      elSkylines[0].setAttribute('opacity', seg === 0 ? '1' : '0');
      elSkylines[1].setAttribute('opacity', seg === 1 ? '1' : '0');
      elSkylines[2].setAttribute('opacity', seg === 2 ? '1' : '0');
    }
  }

  function render() {
    if (!st || st.phase !== 'RUN') return;
    renderWorld();
    if (st.hudAcc >= HUD_MS) {                        // rAF 안에서 100ms 간격 1회만
      st.hudAcc = 0;
      renderHUD(performance.now() - st.startAt);
    }
  }

  /* ───────────────────── 최종 정산 ───────────────────── */

  function finalize() {
    if (ended) return;                                // gameOver 중복 방지
    ended = true;
    st.phase = 'DONE';
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }
    U.clearAll();                                     // after/every 타이머 정리

    st.speedKmh = 0;
    liveTimer = null;
    renderHUD(DURATION_MS);
    highlightNext(null);
    elPedal.L.disabled = true;
    elPedal.R.disabled = true;
    elPedal.L.classList.remove('is-hit', 'is-miss');
    elPedal.R.classList.remove('is-hit', 'is-miss');
    elSign.classList.remove('is-in');

    // ① 주행거리 (연속값, 주항목)
    var distPts = Math.round(st.distanceM * 26);

    // ② 리듬 보너스 — 교대 간격의 표준편차가 작을수록 높음
    var rhythmBonus = 0, sd = 0;
    if (st.gaps.length >= 3) {                        // 표본이 너무 적으면 0 처리
      var mean = st.gaps.reduce(function (a, b) { return a + b; }, 0) / st.gaps.length;
      var vari = st.gaps.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / st.gaps.length;
      sd = Math.sqrt(vari);
      rhythmBonus = Math.round(Math.max(0, Math.min(1, 1 - sd / 120)) * 900);
    }

    // ③ 최고 속도 보너스 / ④ 헛돌린 페달 감점
    var topSpeedBonus = Math.round(st.maxSpeedKmh * 12);
    var missPenalty   = st.missTaps * 15;

    var FINAL = Math.max(0, Math.round(distPts + rhythmBonus + topSpeedBonus - missPenalty));

    if (FINAL >= GOAL) { SNM.audio.sfx.clear(); SNM.ui.confetti(30); }
    SNM.mascot.setExpression(elRider, FINAL >= GOAL ? 'happy' : 'default');
    setHint('최종 ' + U.fmtNum(FINAL) + '점 · 주행거리 ' + st.distanceM.toFixed(1) + 'm');
    elLive.textContent = '주행 종료, 최종 ' + FINAL + '점';   // 종료 안내는 throttle 없이 1회

    SNM.ui.gameOver({
      gameId: 'tancheon-pedal',
      score: FINAL,
      meta: { bestDistanceM: Math.round(st.distanceM), topSpeedKmh: Math.round(st.maxSpeedKmh) },
      title: FINAL >= GOAL ? '🎉 탄천을 갈랐다!' : '게임 종료!',
      grade: gradeOf(FINAL),
      mascot: FINAL >= GOAL ? 'happy' : 'default',
      rows: [
        ['주행거리', st.distanceM.toFixed(1) + 'm × 26 = ' + U.fmtNum(distPts)],
        ['리듬 보너스', '+' + U.fmtNum(rhythmBonus) + (st.gaps.length >= 3 ? ' (편차 ' + sd.toFixed(0) + 'ms)' : ' (표본 부족)')],
        ['최고 속도', st.maxSpeedKmh.toFixed(1) + 'km/h → +' + U.fmtNum(topSpeedBonus)],
        ['헛돌린 페달', st.missTaps + '회 → -' + U.fmtNum(missPenalty)]
      ],
      retry: restart
    });
  }

  /* ───────────────────── 시작 / 재시작 ───────────────────── */

  function startGame() {
    ended = false;
    st = freshState();
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }

    elStart.hidden = true;
    elSign.hidden = true;
    elSign.classList.remove('is-in');
    elPedal.L.disabled = false;
    elPedal.R.disabled = false;
    elPedal.L.classList.remove('is-hit', 'is-miss');
    elPedal.R.classList.remove('is-hit', 'is-miss');
    elSkylines[0].setAttribute('opacity', '1');
    elSkylines[1].setAttribute('opacity', '0');
    elSkylines[2].setAttribute('opacity', '0');
    highlightNext(null);
    SNM.mascot.setExpression(elRider, 'default');

    renderWorld();
    renderHUD(0);
    setHint('첫 페달은 <b>좌·우 어느 쪽이든</b> OK — 이후에는 <b>교대</b>로만!');

    SNM.ui.countdown(elStage, function () {
      st.phase = 'RUN';
      st.startAt = performance.now();
      st.hudAcc = HUD_MS;
      highlightNext('BOTH');              // 첫 입력은 좌·우 어느 쪽이든 유효
      showSign(0);
      SNM.mascot.setExpression(elRider, 'surprised');
      setHint('좌 ↔ 우 <b>교대</b>로 밟으세요! 같은 쪽 연속은 헛돕니다.');
      gameLoop = U.loop(update, render);
    });
  }

  function restart() { U.after(60, startGame); }   // 모달 close 이후 틱으로 미룸

  /* ───────────────────────── 입력 바인딩 ───────────────────────── */

  function modalOpen() { return !!document.querySelector('.modal-backdrop'); }

  var KEY_SIDE = {
    ArrowLeft: 'L', a: 'L', A: 'L', z: 'L', Z: 'L',
    ArrowRight: 'R', d: 'R', D: 'R', m: 'R', M: 'R'
  };

  function bindInput() {
    U.onTap(elPedal.L, function (e) { if (e && e.preventDefault) e.preventDefault(); onPedal('L'); });
    U.onTap(elPedal.R, function (e) { if (e && e.preventDefault) e.preventDefault(); onPedal('R'); });
    U.onTap(elStartBtn, function (e) {
      if (e && e.preventDefault) e.preventDefault();
      SNM.audio.sfx.tap();
      startGame();
    });

    document.addEventListener('keydown', function (e) {
      if (e.repeat) return;                       // ★ OS 자동 반복 차단 (필수)
      if (modalOpen()) return;

      var side = KEY_SIDE[e.key];
      if (side) {
        if (heldKeys[e.key]) return;              // keyup 전까지 같은 키 무시
        heldKeys[e.key] = true;
        e.preventDefault();
        onPedal(side);
        return;
      }

      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        var ae = document.activeElement;
        var tag = ae && ae.tagName;
        if (tag === 'BUTTON' || tag === 'A') return;
        if (!st || st.phase === 'IDLE') { e.preventDefault(); SNM.audio.sfx.tap(); startGame(); }
      }
    });

    document.addEventListener('keyup', function (e) { delete heldKeys[e.key]; });
    window.addEventListener('blur', function () { heldKeys = {}; });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */

  function init() {
    SNM.ui.mountHeader('../..', '탄천 자전거 질주', true);

    elStage     = U.$('#stage');
    elScene     = U.$('#sceneSvg');
    elStart     = U.$('#startOverlay');
    elStartBtn  = U.$('#startBtn');
    elHint      = U.$('#hint');
    elLive      = U.$('#live');
    elTime      = U.$('#hudTime');
    elTimeItem  = U.$('#hudTimeItem');
    elTimeBar   = U.$('#timeBar');
    elSpeed     = U.$('#hudSpeed');
    elDist      = U.$('#hudDist');
    elCadBar    = U.$('#cadenceBar');
    elCadVal    = U.$('#cadenceVal');
    elSign      = U.$('#sign');
    elSignIcon  = U.$('#signIcon');
    elSignText  = U.$('#signText');
    elPedal.L   = U.$('#pedalL');
    elPedal.R   = U.$('#pedalR');

    elScene.innerHTML = buildSceneSVG();
    elRoad     = U.$('#road', elScene);
    elReeds    = U.$('#reeds', elScene);
    elStream   = U.$('#stream', elScene);
    elCrank    = U.$('#crank', elScene);
    elSkylines = [U.$('#skyline0', elScene), U.$('#skyline1', elScene), U.$('#skyline2', elScene)];
    elWheels   = [U.$('#wheel0', elScene), U.$('#wheel1', elScene)];

    elRider = U.$('#riderWrap');
    SNM.mascot.mount(elRider, 'default', 64, { idle: true });
    SNM.mascot.mount(U.$('#startMascot'), 'happy', 120, { idle: true, label: '성나미' });

    st = freshState();
    renderWorld();
    renderHUD(0);
    bindInput();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
