/* ============================================================
   🎡 roulette — 성남 행운 룰렛
   - 성남 8대 명소 가중치 룰렛 / 3라운드 합산
   - 파워 게이지(삼각파) → 고득점 칸 확률 보정
   - 당첨 칸을 먼저 뽑고(weightedIndex) 목표 회전각을 역산
   ============================================================ */
(function () {
  'use strict';

  var U = SNM.util;

  /* ───────────────────────── 상수 ───────────────────────── */

  var SEG_N   = 8;
  var SEG_DEG = 360 / SEG_N;          // 45도
  var ROUNDS  = 3;
  var AIM_SEC = 10;                   // 라운드당 조준 제한시간
  var GOAL    = 2000;

  /* 성남 8대 명소 (시계방향 순서 고정) */
  var SEGMENTS = [
    { name: '판교테크노밸리',      short: '판교',   score: 1000, weight: 4,
      fill: 'var(--sn-gold)',   ink: 'var(--c-on-gold)',
      desc: '대한민국 IT의 심장, 판교테크노밸리!' },
    { name: '분당 정자동 카페거리', short: '정자동', score: 300,  weight: 14,
      fill: 'var(--sn-blue)',   ink: 'var(--sn-white)',
      desc: '커피 향 가득한 정자동 카페거리.' },
    { name: '탄천 산책로',         short: '탄천',   score: 150,  weight: 18,
      fill: 'var(--sn-white)',  ink: 'var(--c-text)',
      desc: '도심을 가로지르는 초록 물길, 탄천.' },
    { name: '남한산성',            short: '남한산성', score: 500, weight: 10,
      fill: 'var(--sn-red)',    ink: 'var(--sn-white)',
      desc: '세계문화유산 남한산성의 성곽길.' },
    { name: '모란민속5일장',       short: '모란장',  score: 200,  weight: 16,
      fill: 'var(--sn-gold)',   ink: 'var(--c-on-gold)',
      desc: '정이 넘치는 모란민속5일장!' },
    { name: '신구대식물원',        short: '식물원',  score: 250,  weight: 14,
      fill: 'var(--sn-blue)',   ink: 'var(--sn-white)',
      desc: '사계절 꽃이 피는 신구대학교식물원.' },
    { name: '성남아트센터',        short: '아트센터', score: 400, weight: 12,
      fill: 'var(--sn-red)',    ink: 'var(--sn-white)',
      desc: '문화가 흐르는 성남아트센터.' },
    { name: '위례신도시',          short: '위례',   score: 100,  weight: 12,
      fill: 'var(--sn-white)',  ink: 'var(--c-text)',
      desc: '새롭게 피어나는 위례신도시.' }
  ];

  /* 명소 아이콘 8종 — 로컬 좌표계 0..24, stroke=currentColor */
  var ICONS = [
    /* 0 판교: 빌딩군 */
    '<rect x="2" y="9" width="6" height="13" rx="1"/><rect x="9" y="3" width="6.5" height="19" rx="1"/>' +
    '<rect x="16.5" y="12" width="5.5" height="10" rx="1"/><path d="M11 7h2.5M11 11h2.5M11 15h2.5"/>',
    /* 1 정자동: 커피컵 */
    '<path d="M4 8h13v6a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 10h1.6a2.9 2.9 0 0 1 0 5.8H17"/>' +
    '<path d="M8 2.5v3M12 2.5v3"/>',
    /* 2 탄천: 물결 + 나무 */
    '<path d="M2 16.5c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 21c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>' +
    '<path d="M7 12.5V8"/><path d="M7 3.5 3.4 9.2h7.2z"/>',
    /* 3 남한산성: 성곽 */
    '<path d="M2 21V9h3V6h3v3h3V6h3v3h3v3h3v9z"/><path d="M2 15h20"/><path d="M10.5 21v-4h3v4"/>',
    /* 4 모란장: 천막 장터 */
    '<path d="M2.5 9.5 5.5 4h13l3 5.5z"/><path d="M4.5 9.5V21h15V9.5"/>' +
    '<path d="M2.5 9.5c1.6 2.4 3.2 2.4 4.8 0 1.6 2.4 3.2 2.4 4.8 0 1.6 2.4 3.2 2.4 4.8 0 1.6 2.4 3.2 2.4 4.8 0"/>',
    /* 5 신구대: 온실 + 꽃 */
    '<path d="M3 21V10l9-6.5L21 10v11z"/><path d="M12 3.5V21M3 14h18"/>' +
    '<circle cx="12" cy="11" r="2"/>',
    /* 6 아트센터: 공연 마스크 */
    '<path d="M3.5 4.5h17V12a8.5 8.5 0 0 1-17 0z"/><circle cx="9" cy="10" r="1.2"/><circle cx="15" cy="10" r="1.2"/>' +
    '<path d="M8.5 15.5c2.2 1.8 4.8 1.8 7 0"/>',
    /* 7 위례: 아파트 + 새싹 */
    '<rect x="3" y="6" width="7.5" height="15" rx="1"/><rect x="13" y="10.5" width="8" height="10.5" rx="1"/>' +
    '<path d="M5.2 9.5h3M5.2 13h3M5.2 16.5h3M15.3 14h3.4M15.3 17.5h3.4"/>'
  ];

  var GRADES = [
    { min: 2500, label: '성남 럭키스타' },
    { min: 1500, label: '행운의 성남시민' },
    { min: 800,  label: '행운의 새싹' },
    { min: 0,    label: '행운의 씨앗' }
  ];

  function gradeOf(score) {
    for (var i = 0; i < GRADES.length; i++) {
      if (score >= GRADES[i].min) return GRADES[i].label;
    }
    return GRADES[GRADES.length - 1].label;
  }

  /* ───────────────────────── DOM ───────────────────────── */

  var elStage, elRotor, elCap, elStart, elStartBtn, elSpinBtn;
  var elRound, elScore, elTime, elTimeItem;
  var elPowerBox, elPowerFill, elPowerMarker, elPowerVal, elPowerTrack;
  var elHint;

  /* ───────────────────────── 상태 ───────────────────────── */

  var st = null;
  var gameLoop = null;
  var ended = false;          // gameOver 중복 방지 플래그

  function freshState() {
    return {
      phase: 'IDLE',          // IDLE | AIM | SPIN | RESULT | DONE
      round: 1,
      total: 0,               // 라운드 점수 합계
      results: [],            // [{idx, roundScore, power}]
      aimMs: 0,
      aimLeft: AIM_SEC,
      power: 0,
      lockedPower: 0,
      angle: 0,               // 현재 휠 회전각(deg, 누적)
      from: 0, to: 0,
      spinMs: 0, dur: 0,
      idx: 0,
      lastSeg: 0,
      lastTickAt: 0
    };
  }

  /* ───────────────────── 룰렛 SVG 생성 ───────────────────── */

  function polar(cx, cy, r, deg) {
    var a = (deg - 90) * Math.PI / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  }

  function buildWheelSVG() {
    var cx = 160, cy = 160, r = 158;
    var out = '<svg viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">';

    // 바깥 테두리 링
    out += '<circle cx="160" cy="160" r="159" style="fill:var(--sn-gray-100)"/>';

    for (var i = 0; i < SEG_N; i++) {
      var s   = SEGMENTS[i];
      var a0  = i * SEG_DEG;
      var a1  = (i + 1) * SEG_DEG;
      var p0  = polar(cx, cy, r, a0);
      var p1  = polar(cx, cy, r, a1);
      var mid = a0 + SEG_DEG / 2;

      out += '<path d="M' + cx + ' ' + cy +
             ' L' + p0[0].toFixed(2) + ' ' + p0[1].toFixed(2) +
             ' A' + r + ' ' + r + ' 0 0 1 ' + p1[0].toFixed(2) + ' ' + p1[1].toFixed(2) + ' Z"' +
             ' style="fill:' + s.fill + ';stroke:var(--c-border)" stroke-width="2"/>';

      // 아이콘 (반지름 116 지점) — 세그먼트 중심각으로 회전 배치
      out += '<g transform="rotate(' + mid + ' ' + cx + ' ' + cy + ') translate(148 32)"' +
             ' style="color:' + s.ink + '" fill="none" stroke="currentColor" stroke-width="1.7"' +
             ' stroke-linecap="round" stroke-linejoin="round" opacity="0.92">' +
             ICONS[i] + '</g>';

      // 명소 이름 (반지름 90 지점)
      out += '<g transform="rotate(' + mid + ' ' + cx + ' ' + cy + ')">' +
               '<text x="160" y="76" text-anchor="middle" style="fill:' + s.ink + '"' +
               ' font-size="15" font-weight="800" font-family="sans-serif">' + s.short + '</text>' +
               '<text x="160" y="97" text-anchor="middle" style="fill:' + s.ink + '"' +
               ' font-size="14" font-weight="700" font-family="sans-serif" opacity="0.85">' +
               s.score + '</text>' +
             '</g>';
    }

    // 구분 눈금 + 안쪽 링
    for (var k = 0; k < SEG_N; k++) {
      var pk = polar(cx, cy, r - 4, k * SEG_DEG);
      out += '<circle cx="' + pk[0].toFixed(2) + '" cy="' + pk[1].toFixed(2) + '" r="4.5"' +
             ' style="fill:var(--sn-gold-light);stroke:var(--sn-gold-dark)" stroke-width="1.5"/>';
    }
    out += '<circle cx="160" cy="160" r="158" style="fill:none;stroke:var(--sn-gold)" stroke-width="4"/>';
    out += '<circle cx="160" cy="160" r="52" style="fill:var(--sn-white);stroke:var(--sn-gold)" stroke-width="3"/>';
    out += '</svg>';
    return out;
  }

  /* ─────────────────── 추첨 / 목표각 역산 ─────────────────── */

  /** 파워 보정 가중치로 당첨 칸을 먼저 결정한다 */
  function pickIndex(power) {
    var items = SEGMENTS.map(function (s) {
      return { weight: s.weight * (1 + (power / 100) * (s.score / 1000) * 0.8) };
    });
    return U.weightedIndex(items);
  }

  /** idx 칸이 12시 포인터에 오도록 목표 누적 회전각 계산 */
  function targetAngle(currentDeg, idx, power) {
    var turns  = 5 + Math.floor(power / 25);                  // 5~9바퀴
    var jitter = (Math.random() - 0.5) * (SEG_DEG * 0.6);     // ±13.5도
    var base   = 360 - (idx * SEG_DEG + SEG_DEG / 2) + jitter;
    var cur    = ((currentDeg % 360) + 360) % 360;
    return currentDeg + (360 - cur) + turns * 360 + base;
  }

  /* ───────────────────────── 렌더 ───────────────────────── */

  function renderHUD() {
    elRound.textContent = st.round + '/' + ROUNDS;
    U.bump(elScore, U.fmtNum(st.total));
  }

  function renderPower() {
    var p = U.clamp(st.power, 0, 100);
    elPowerFill.style.width = p + '%';
    elPowerMarker.style.left = p + '%';
    elPowerVal.textContent = Math.round(p);
    elPowerTrack.setAttribute('aria-valuenow', String(Math.round(p)));
  }

  function renderWheel() {
    elRotor.style.transform = 'rotate(' + st.angle.toFixed(2) + 'deg)';
  }

  function renderTime() {
    var left = Math.max(0, Math.ceil(st.aimLeft));
    elTime.textContent = left;
    elTimeItem.classList.toggle('is-warning', st.phase === 'AIM' && left <= 3);
  }

  function setHint(html) { elHint.innerHTML = html; }

  function placesHint() {
    if (!st.results.length) return;
    var chips = st.results.map(function (r) {
      return '<span class="chip chip--gold">' + SEGMENTS[r.idx].short + '</span>';
    }).join(' ');
    setHint('<span class="hint-places">획득 명소: ' + chips + '</span>');
  }

  /* ───────────────────────── 루프 ───────────────────────── */

  function periodMs() { return 1200 - (st.round - 1) * 250; }   // R1 1200 / R2 950 / R3 700

  function update(dt) {
    if (st.phase === 'AIM') {
      st.aimMs += dt * 1000;
      var per = periodMs();
      st.power = Math.abs(((st.aimMs % per) / per) * 200 - 100);   // 삼각파 0↔100
      st.aimLeft -= dt;
      if (st.aimLeft <= 0) { st.aimLeft = 0; doSpin(); }
      return;
    }

    if (st.phase === 'SPIN') {
      st.spinMs += dt * 1000;
      var t = U.clamp(st.spinMs / st.dur, 0, 1);
      st.angle = st.from + (st.to - st.from) * U.ease.outQuint(t);

      // 칸 경계 통과마다 틱 (감속하면 자연스럽게 간격이 벌어짐)
      var seg = Math.floor((((st.angle % 360) + 360) % 360) / SEG_DEG);
      if (seg !== st.lastSeg) {
        st.lastSeg = seg;
        var now = performance.now();
        if (now - st.lastTickAt >= 38) {
          SNM.audio.sfx.rouletteTick();
          st.lastTickAt = now;
        }
      }
      if (t >= 1) { st.angle = st.to; finishSpin(); }
    }
  }

  function render() {
    if (st.phase === 'AIM') { renderPower(); renderTime(); }
    if (st.phase === 'SPIN' || st.phase === 'RESULT') renderWheel();
  }

  /* ───────────────────── 라운드 진행 ───────────────────── */

  function beginAim() {
    st.phase = 'AIM';
    st.aimMs = 0;
    st.aimLeft = AIM_SEC;
    st.lastTickAt = 0;
    elSpinBtn.disabled = false;
    elSpinBtn.textContent = '돌리기';
    elPowerBox.classList.remove('is-locked');
    elCap.classList.remove('is-spinning');
    SNM.mascot.setExpression(elCap, 'default');
    renderHUD();
    renderTime();
    setHint('파워가 높을수록 고득점 명소 확률 ↑ — <b>Space</b> 또는 <b>[돌리기]</b>');
  }

  function doSpin() {
    if (st.phase !== 'AIM') return;

    st.phase = 'SPIN';
    st.lockedPower = Math.round(U.clamp(st.power, 0, 100));
    st.power = st.lockedPower;
    renderPower();
    elPowerBox.classList.add('is-locked');

    st.idx  = pickIndex(st.lockedPower);
    st.from = st.angle;
    st.to   = targetAngle(st.angle, st.idx, st.lockedPower);
    st.dur  = U.reduceMotion() ? 800 : (3200 + st.lockedPower * 12);
    st.spinMs = 0;
    st.lastSeg = Math.floor((((st.angle % 360) + 360) % 360) / SEG_DEG);

    elSpinBtn.disabled = true;
    elSpinBtn.textContent = '회전 중…';
    elCap.classList.add('is-spinning');
    SNM.mascot.setExpression(elCap, 'surprised');
    SNM.audio.sfx.start();
    setHint('룰렛이 돌아갑니다…');
  }

  function finishSpin() {
    st.phase = 'RESULT';
    renderWheel();
    elCap.classList.remove('is-spinning');

    var seg         = SEGMENTS[st.idx];
    var powerBonus  = Math.round(st.lockedPower * 1.5);
    var roundScore  = seg.score + powerBonus;

    st.results.push({ idx: st.idx, roundScore: roundScore, power: st.lockedPower });
    st.total += roundScore;

    SNM.mascot.setExpression(elCap, seg.score >= 400 ? 'happy' : 'default');
    SNM.audio.sfx.good();
    if (seg.score >= 500) SNM.ui.confetti(20);

    renderHUD();
    placesHint();

    var isLast = (st.round >= ROUNDS);
    SNM.ui.modal({
      title: '📍 ' + seg.name,
      mascot: seg.score >= 400 ? 'happy' : 'default',
      score: roundScore,
      grade: st.round + '라운드 결과',
      rows: [
        ['명소 점수', U.fmtNum(seg.score) + '점'],
        ['파워 보너스', '+' + U.fmtNum(powerBonus) + ' (파워 ' + st.lockedPower + ')'],
        ['누적 점수', U.fmtNum(st.total) + '점']
      ],
      note: seg.desc,
      dismissible: false,
      buttons: [{
        label: isLast ? '최종 결과 보기' : '다음 라운드 (' + (st.round + 1) + '/' + ROUNDS + ')',
        variant: 'primary',
        // ui.modal 은 onClick 직후 close() 를 호출하므로,
        // 콜백 안에서 새 모달(gameOver)을 열 때는 반드시 다음 틱으로 미룬다.
        onClick: isLast ? function () { U.after(30, finalize); } : nextRound
      }]
    });
  }

  function nextRound() {
    if (st.round >= ROUNDS) { finalize(); return; }
    st.round += 1;
    beginAim();
  }

  /* ───────────────────── 최종 정산 ───────────────────── */

  function finalize() {
    if (ended) return;          // gameOver 중복 방지
    ended = true;
    st.phase = 'DONE';
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }

    elSpinBtn.disabled = true;
    elSpinBtn.textContent = '게임 종료';

    // 동일 명소 최대 중복 횟수
    var counts = {}, maxSame = 1, i, k;
    for (i = 0; i < st.results.length; i++) {
      k = st.results[i].idx;
      counts[k] = (counts[k] || 0) + 1;
      if (counts[k] > maxSame) maxSame = counts[k];
    }

    var sum       = st.total;
    var comboMul  = (maxSame === 3) ? 3.0 : (maxSame === 2) ? 1.5 : 1.0;
    var diverse   = (maxSame === 1 && sum >= 1000) ? 300 : 0;
    var FINAL     = Math.round(sum * comboMul) + diverse;

    var rows = st.results.map(function (r, n) {
      return [(n + 1) + '라운드 · ' + SEGMENTS[r.idx].short, U.fmtNum(r.roundScore) + '점'];
    });
    rows.push(['라운드 합계', U.fmtNum(sum) + '점']);
    rows.push(['콤보 배수', '×' + comboMul.toFixed(1) + (maxSame > 1 ? ' (같은 명소 ' + maxSame + '회)' : '')]);
    rows.push(['다양성 보너스', diverse ? '+' + U.fmtNum(diverse) : '없음']);

    if (comboMul > 1) SNM.audio.sfx.combo(maxSame);
    if (FINAL >= GOAL) SNM.ui.confetti(30);

    SNM.mascot.setExpression(elCap, FINAL >= GOAL ? 'happy' : 'default');
    placesHint();

    SNM.ui.gameOver({
      gameId: 'roulette',
      score: Math.round(FINAL),
      meta: {},
      title: FINAL >= GOAL ? '🎉 행운 가득!' : '게임 종료!',
      grade: gradeOf(FINAL),
      mascot: FINAL >= GOAL ? 'happy' : 'default',
      rows: rows,
      retry: restart
    });
  }

  /* ───────────────────── 시작 / 재시작 ───────────────────── */

  function startGame() {
    ended = false;
    st = freshState();
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }

    elStart.hidden = true;
    st.angle = 0;
    renderWheel();
    renderPower();
    renderHUD();

    gameLoop = U.loop(update, render);
    SNM.ui.countdown(elStage, function () { beginAim(); });
  }

  function restart() {
    SNM.util.after(60, startGame);
  }

  /* ───────────────────────── 입력 ───────────────────────── */

  function onSpinInput() {
    if (st && st.phase === 'AIM') { doSpin(); }
  }

  function modalOpen() { return !!document.querySelector('.modal-backdrop'); }

  function isEnterOrSpace(e) {
    return e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar';
  }

  /** pointerdown + Enter/Space 활성화. core onTap 이 양쪽을 모두 처리한다 */
  function onActivate(node, fn) {
    U.onTap(node, function (e) {
      if (e && e.preventDefault) e.preventDefault();
      fn(e);
    });
  }

  function bindInput() {
    onActivate(elSpinBtn, onSpinInput);
    onActivate(elStartBtn, function () { SNM.audio.sfx.tap(); startGame(); });

    // Space / Enter 전역 조작 (버튼/링크 포커스 시에는 해당 요소가 우선)
    document.addEventListener('keydown', function (e) {
      if (!isEnterOrSpace(e)) return;
      if (modalOpen()) return;                        // 모달은 자체 버튼이 처리
      var ae = document.activeElement;
      var tag = ae && ae.tagName;
      if (tag === 'BUTTON' || tag === 'A') return;    // 헤더 사운드 토글 등 방해 금지
      e.preventDefault();
      if (!st || st.phase === 'IDLE') { SNM.audio.sfx.tap(); startGame(); }
      else onSpinInput();
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */

  function init() {
    SNM.ui.mountHeader('../..', '성남 행운 룰렛', true);

    elStage       = U.$('#stage');
    elRotor       = U.$('#wheelRotor');
    elCap         = U.$('#wheelCap');
    elStart       = U.$('#startOverlay');
    elStartBtn    = U.$('#startBtn');
    elSpinBtn     = U.$('#spinBtn');
    elRound       = U.$('#hudRound');
    elScore       = U.$('#hudScore');
    elTime        = U.$('#hudTime');
    elTimeItem    = U.$('#hudTimeItem');
    elPowerBox    = U.$('#powerBox');
    elPowerFill   = U.$('#powerFill');
    elPowerMarker = U.$('#powerMarker');
    elPowerVal    = U.$('#powerVal');
    elPowerTrack  = U.$('#powerTrack');
    elHint        = U.$('#hint');

    elRotor.innerHTML = buildWheelSVG();
    SNM.mascot.mount(elCap, 'default', 70, { idle: true });
    SNM.mascot.mount(U.$('#startMascot'), 'happy', 120, { idle: true, label: '성나미' });

    st = freshState();
    renderPower();
    renderHUD();
    renderTime();
    bindInput();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
