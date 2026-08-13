/* ============================================================
   🗡️ sanseong-throw — 남한산성 창 던지기
   - 각도 게이지(삼각파) → 1차 정지 → 파워 게이지(삼각파) → 2차 정지
   - 발사 시점에 물리를 "한 번에" 계산하고, 애니메이션은 재생만 한다
   - 3투척 합산 + 3연속 정밀 명중 시 수문장 보너스
   ============================================================ */
(function () {
  'use strict';

  var U = SNM.util;

  /* ───────────────────────── 상수 (기획서 확정값) ───────────────────────── */

  var THROWS       = 3;
  var GRAVITY      = 9.8;
  var TARGETS      = [45.0, 68.0, 88.0];          // m
  var ANGLE_PERIOD = [900, 800, 700];             // throwIndex 0,1,2
  var POWER_PERIOD = [700, 620, 540];
  var AUTO_LOCK_MS = 1800;                        // 각 게이지 자동 확정 (15초 룰 보증)
  var FLY_MS       = 900;
  var FLY_MS_RM    = 300;                         // reduceMotion
  var FEEDBACK_MS  = 300;                         // 인라인 오버레이 (모달 아님)
  var STREAK_PTS   = 550;
  var VIEW_M       = 100;                         // 화면 가로 = 100m

  /* 표적 랜드마크 소개 (명중 시 결과 모달에 노출) */
  var LANDMARKS = [
    { name: '🚩 수어장대 (45m)', desc: '서쪽 최고봉의 지휘소' },
    { name: '🏯 남문 지화문 (68m)', desc: '4대문 중 가장 큰 정문' },
    { name: '🔔 동장대 (88m)', desc: '성곽 동편 수비 본영 터' }
  ];

  var GRADES = [
    { min: 4200, label: '남한산성 창술 명인' },
    { min: 2600, label: '수어장대 사수' },
    { min: 1200, label: '남한산성 초병' },
    { min: 0,    label: '성곽 구경꾼' }
  ];
  var GOAL = 4200;

  function gradeOf(score) {
    for (var i = 0; i < GRADES.length; i++) {
      if (score >= GRADES[i].min) return GRADES[i].label;
    }
    return GRADES[GRADES.length - 1].label;
  }

  /* ── 씬 좌표계 (SVG viewBox 단위. 가로·세로 같은 배율을 쓴다) ── */
  var VB_W       = 560;
  var VB_H       = 300;
  var GROUND_Y   = 250;
  var ORIGIN_X   = 26;
  var PX_PER_M   = (VB_W - 40) / VIEW_M;    // 5.2 unit/m
  var H_FACTOR   = 0.7;                     // 표시 전용 높이 계수 (점수에는 절대 반영 금지)

  /* ───────────────────────── DOM ───────────────────────── */

  var elStage, elScene, elStart, elStartBtn, elStopBtn, elHint, elLive;
  var elThrow, elScore, elBestDist;
  var elAngleBox, elAngleFill, elAngleMarker, elAngleVal, elAngleTrack, elAngleLock;
  var elPowerBox, elPowerFill, elPowerMarker, elPowerVal, elPowerTrack, elPowerLock;
  var elSpear, elTrail, elGhosts, elImpact, elFeedback, elFbMain, elFbSub, elNami;
  var elBanners = [];

  /* ───────────────────────── 상태 ───────────────────────── */

  var st = null;
  var gameLoop = null;
  var ended = false;              // gameOver 중복 방지 플래그
  var trailD = '';
  var lastLiveAt = 0, livePending = null, liveTimer = null;

  function freshState() {
    return {
      phase: 'IDLE',              // IDLE | AIM_ANGLE | AIM_POWER | FLYING | FEEDBACK | DONE
      i: 0,                       // 투척 인덱스 0..2
      elapsed: 0,                 // 현재 게이지 경과 ms
      lockLeft: AUTO_LOCK_MS,
      theta: 15,
      power: 0,
      flyMs: 0,
      cur: null,
      throws: [],
      total: 0,
      bestDist: 0
    };
  }

  /* ───────────────────── 씬 SVG 생성 (최초 1회) ───────────────────── */

  function mx(m) { return ORIGIN_X + m * PX_PER_M; }        // m → viewBox x

  function pine(x, y, k) {
    return '<g transform="translate(' + x + ',' + y + ') scale(' + k + ')" opacity=".55">' +
             '<rect x="-2" y="-6" width="4" height="8" rx="1.5" style="fill:var(--sn-gold-dark)"/>' +
             '<path d="M0 -34 L-11 -14 L-5 -14 L-13 -2 L13 -2 L5 -14 L11 -14 Z" style="fill:var(--c-success)"/>' +
           '</g>';
  }

  function cloud(x, y, k) {
    return '<g transform="translate(' + x + ',' + y + ') scale(' + k + ')" opacity=".85">' +
             '<ellipse cx="0" cy="0" rx="26" ry="10" style="fill:var(--sn-white)"/>' +
             '<ellipse cx="-14" cy="4" rx="16" ry="8" style="fill:var(--sn-white)"/>' +
             '<ellipse cx="15" cy="4" rx="18" ry="8" style="fill:var(--sn-white)"/>' +
           '</g>';
  }

  /** 표적 3종 — 색 + 아이콘 모양 + 거리 숫자 라벨 (색만으로 정보 전달 금지) */
  function targetSVG(idx) {
    var x = mx(TARGETS[idx]);
    var s = '<g class="th-target" data-t="' + idx + '">';

    // 판정 기준선 (점선) — 어디가 정확히 표적인지 눈으로 확인 가능해야 한다
    s += '<path d="M' + x + ' ' + (GROUND_Y - 4) + ' V' + (GROUND_Y - 62) + '" ' +
         'style="stroke:var(--sn-gray-400)" stroke-width="1.5" stroke-dasharray="3 5" opacity=".8"/>';

    if (idx === 0) {
      // T1 수어장대 깃발 — 깃대 + 성남 CI 깃발
      s += '<path d="M' + x + ' ' + GROUND_Y + ' V' + (GROUND_Y - 46) + '" style="stroke:var(--sn-gray-600)" stroke-width="3"/>';
      s += '<path d="M' + x + ' ' + (GROUND_Y - 46) + ' h24 l-6 8 6 8 h-24 z" style="fill:var(--sn-gold);stroke:var(--sn-gold-dark)" stroke-width="1.5"/>';
      s += SNM.mascot.star(x + 9, GROUND_Y - 38, 6, 'var(--sn-white)', 0.95);
    } else if (idx === 1) {
      // T2 남문(지화문) 현판 — 단청 테두리 + 한자
      s += '<path d="M' + (x - 13) + ' ' + GROUND_Y + ' V' + (GROUND_Y - 30) + ' M' + (x + 13) + ' ' + GROUND_Y + ' V' + (GROUND_Y - 30) + '" ' +
           'style="stroke:var(--sn-gold-dark)" stroke-width="3.5"/>';
      s += '<rect x="' + (x - 18) + '" y="' + (GROUND_Y - 52) + '" width="36" height="22" rx="3" ' +
           'style="fill:var(--sn-red);stroke:var(--sn-blue)" stroke-width="3"/>';
      s += '<text x="' + x + '" y="' + (GROUND_Y - 36) + '" text-anchor="middle" font-size="12" font-weight="800" ' +
           'font-family="sans-serif" style="fill:var(--sn-white)">至和門</text>';
      s += '<path d="M' + (x - 24) + ' ' + (GROUND_Y - 52) + ' q24 -12 48 0" style="fill:none;stroke:var(--sn-gold)" stroke-width="4"/>';
    } else {
      // T3 동장대 종 — 종루 기둥 2개 + 종
      s += '<path d="M' + (x - 15) + ' ' + GROUND_Y + ' V' + (GROUND_Y - 44) + ' M' + (x + 15) + ' ' + GROUND_Y + ' V' + (GROUND_Y - 44) + '" ' +
           'style="stroke:var(--sn-gold-dark)" stroke-width="3.5"/>';
      s += '<path d="M' + (x - 22) + ' ' + (GROUND_Y - 44) + ' h44 l-5 -7 h-34 z" style="fill:var(--sn-red)"/>';
      s += '<path d="M' + (x - 11) + ' ' + (GROUND_Y - 12) + ' v-12 a11 13 0 0 1 22 0 v12 z" ' +
           'style="fill:var(--sn-gray-400);stroke:var(--sn-gray-600)" stroke-width="1.5"/>';
      s += '<rect x="' + (x - 13) + '" y="' + (GROUND_Y - 13) + '" width="26" height="4" rx="2" style="fill:var(--sn-gray-600)"/>';
    }

    // 거리 숫자 라벨 (골드 pill)
    s += '<rect x="' + (x - 19) + '" y="' + (GROUND_Y + 6) + '" width="38" height="16" rx="8" ' +
         'style="fill:var(--sn-gold-light);stroke:var(--sn-gold-dark)" stroke-width="1"/>';
    s += '<text x="' + x + '" y="' + (GROUND_Y + 18) + '" text-anchor="middle" font-size="11" font-weight="800" ' +
         'font-family="sans-serif" style="fill:var(--c-on-gold)">' + TARGETS[idx].toFixed(0) + 'm</text>';

    // 명중 배너 (기본 숨김)
    s += '<g class="th-banner" id="banner' + idx + '" opacity="0">' +
           '<rect x="' + (x - 30) + '" y="' + (GROUND_Y - 88) + '" width="60" height="20" rx="10" ' +
           'style="fill:var(--sn-gold);stroke:var(--sn-gold-dark)" stroke-width="1.5"/>' +
           '<text x="' + x + '" y="' + (GROUND_Y - 74) + '" text-anchor="middle" font-size="11" font-weight="800" ' +
           'font-family="sans-serif" style="fill:var(--c-on-gold)">명중!</text>' +
         '</g>';

    s += '</g>';
    return s;
  }

  function buildSceneSVG() {
    var s = '<svg viewBox="0 0 ' + VB_W + ' ' + VB_H + '" xmlns="http://www.w3.org/2000/svg" ' +
            'aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">';

    // 원경 / 근경 능선 (정적 배치)
    s += '<path d="M-10 ' + GROUND_Y + ' L70 148 L140 196 L210 128 L300 ' + GROUND_Y + ' Z" ' +
         'style="fill:var(--sn-blue-light)" opacity=".30"/>';
    s += '<path d="M180 ' + GROUND_Y + ' L280 156 L350 200 L430 140 L570 ' + GROUND_Y + ' Z" ' +
         'style="fill:var(--sn-blue)" opacity=".22"/>';

    s += cloud(120, 52, 1) + cloud(392, 38, .8) + cloud(268, 86, .6);

    // 지면 + 눈금자
    s += '<rect x="0" y="' + GROUND_Y + '" width="' + VB_W + '" height="' + (VB_H - GROUND_Y) + '" style="fill:var(--sn-gray-100)"/>';
    s += '<path d="M0 ' + GROUND_Y + ' H' + VB_W + '" style="stroke:var(--sn-gray-400)" stroke-width="2"/>';
    var m;
    for (m = 0; m <= VIEW_M; m += 20) {
      s += '<path d="M' + mx(m) + ' ' + GROUND_Y + ' v8" style="stroke:var(--sn-gray-400)" stroke-width="1.5"/>';
      s += '<text x="' + mx(m) + '" y="' + (GROUND_Y + 34) + '" text-anchor="middle" font-size="10" font-weight="700" ' +
           'font-family="sans-serif" style="fill:var(--c-text-sub)">' + m + 'm</text>';
    }
    for (m = 10; m < VIEW_M; m += 20) {
      s += '<path d="M' + mx(m) + ' ' + GROUND_Y + ' v4" style="stroke:var(--sn-gray-300)" stroke-width="1.2"/>';
    }

    // 소나무 (지면 장식)
    s += pine(mx(16), GROUND_Y, 1) + pine(mx(33), GROUND_Y, .78) + pine(mx(78), GROUND_Y, .9);

    // 표적 3개
    s += targetSVG(0) + targetSVG(1) + targetSVG(2);

    // 좌측 발사대 성곽 (석축 + 총안 3개 + 단청 처마)
    s += '<g>';
    s += '<rect x="-6" y="' + (GROUND_Y - 2) + '" width="58" height="' + (VB_H - GROUND_Y + 4) + '" rx="3" ' +
         'style="fill:var(--sn-gray-300);stroke:var(--sn-gray-400)" stroke-width="2"/>';
    s += '<path d="M-6 ' + (GROUND_Y + 16) + ' h58 M-6 ' + (GROUND_Y + 32) + ' h58" style="stroke:var(--sn-gray-400)" stroke-width="1.5" opacity=".8"/>';
    var c;
    for (c = 0; c < 3; c++) {
      s += '<rect x="' + (-6 + c * 18) + '" y="' + (GROUND_Y - 20) + '" width="13" height="18" rx="2" ' +
           'style="fill:var(--sn-gray-300);stroke:var(--sn-gray-400)" stroke-width="2"/>';
    }
    s += '<path d="M-10 ' + (GROUND_Y - 22) + ' h62 l-6 -6 h-50 z" style="fill:var(--sn-red)"/>';
    s += '<path d="M-10 ' + (GROUND_Y - 22) + ' h62" style="stroke:var(--sn-blue)" stroke-width="2"/>';
    s += '</g>';

    // 이전 투척 궤적(최대 2개) + 현재 궤적 — DOM 은 최초 1회만 만들고 d 만 갱신한다
    s += '<g id="ghosts" opacity=".35">' +
           '<path id="ghost0" d="" fill="none" style="stroke:var(--sn-gray-400)" stroke-width="2" stroke-dasharray="3 7"/>' +
           '<path id="ghost1" d="" fill="none" style="stroke:var(--sn-gray-400)" stroke-width="2" stroke-dasharray="3 7"/>' +
         '</g>';
    s += '<path id="trail" d="" fill="none" style="stroke:var(--sn-gold-dark)" stroke-width="2.4" ' +
         'stroke-linecap="round" stroke-dasharray="4 6"/>';

    // 착탄 이펙트
    s += '<g id="impact" opacity="0">' +
           '<circle cx="0" cy="0" r="9" style="fill:var(--sn-gray-400)" opacity=".55"/>' +
           '<circle cx="-9" cy="-4" r="6" style="fill:var(--sn-gray-300)" opacity=".7"/>' +
           '<circle cx="10" cy="-5" r="7" style="fill:var(--sn-gray-300)" opacity=".7"/>' +
           '<path d="M0 -12 v-10 M12 -8 l8 -7 M-12 -8 l-8 -7 M18 0 h10 M-18 0 h-10" ' +
           'style="stroke:var(--sn-gold-dark)" stroke-width="2.4" stroke-linecap="round"/>' +
         '</g>';

    // 창 (길이 44 × 두께 6) — 로컬 원점 = 창의 무게중심
    s += '<g id="spear" opacity="0">' +
           '<path d="M-22 0 l-6 -5 v10 z" style="fill:var(--sn-red)"/>' +
           '<rect x="-22" y="-2.4" width="36" height="4.8" rx="2.2" style="fill:var(--sn-gold-dark)"/>' +
           '<path d="M14 -5 L24 0 L14 5 Z" style="fill:var(--sn-gold);stroke:var(--sn-gold-dark)" stroke-width="1.2"/>' +
         '</g>';

    s += '</svg>';
    return s;
  }

  /* ───────────────────── 게이지 (삼각파) ───────────────────── */

  /** 0 ↔ 1 왕복 삼각파 — 룰렛의 파워 게이지와 동일 패턴 */
  function tri(elapsedMs, periodMs) {
    return Math.abs(((elapsedMs % periodMs) / periodMs) * 2 - 1);
  }

  /* ───────────────────────── 렌더 ───────────────────────── */

  function renderHUD() {
    elThrow.textContent = Math.min(st.i + 1, THROWS) + '/' + THROWS;
    U.bump(elScore, U.fmtNum(st.total));
    elBestDist.textContent = st.bestDist.toFixed(1) + 'm';
  }

  function renderAngle() {
    var p = (U.clamp(st.theta, 15, 75) - 15) / 60 * 100;
    elAngleFill.style.width = p.toFixed(1) + '%';
    elAngleMarker.style.left = p.toFixed(1) + '%';
    elAngleVal.textContent = st.theta.toFixed(1) + '°';
    elAngleTrack.setAttribute('aria-valuenow', st.theta.toFixed(1));
  }

  function renderPower() {
    var p = U.clamp(st.power, 0, 100);
    elPowerFill.style.width = p.toFixed(1) + '%';
    elPowerMarker.style.left = p.toFixed(1) + '%';
    elPowerVal.textContent = p.toFixed(0);
    elPowerTrack.setAttribute('aria-valuenow', p.toFixed(0));
  }

  /** 자동 잠금까지 남은 시간을 게이지 박스 아래 진행바로 */
  function renderLock() {
    var box = (st.phase === 'AIM_ANGLE') ? elAngleLock : (st.phase === 'AIM_POWER') ? elPowerLock : null;
    if (!box) return;
    var ratio = U.clamp(st.lockLeft / AUTO_LOCK_MS, 0, 1);
    box.firstElementChild.style.width = (ratio * 100).toFixed(1) + '%';
    box.classList.toggle('is-warning', st.lockLeft <= 500);
  }

  function setLockBar(box, ratio) {
    box.firstElementChild.style.width = (ratio * 100).toFixed(1) + '%';
    box.classList.remove('is-warning');
  }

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

  /* ───────────────────── 비행 렌더 ───────────────────── */

  function flyDuration() { return U.reduceMotion() ? FLY_MS_RM : FLY_MS; }

  /** 정규화 시간 u(0~1) 에서의 화면 좌표 */
  function pointAt(u) {
    var d    = st.cur.dist * u;
    var hMax = st.cur.dist * Math.tan(st.cur.theta * Math.PI / 180) / 4;   // m
    var h    = 4 * hMax * u * (1 - u);
    return {
      x: mx(d),
      y: GROUND_Y - h * PX_PER_M * H_FACTOR,
      // 창 기울기 = 속도벡터 각도 (표시 계수까지 반영해야 그려진 곡선과 접한다)
      a: -Math.atan(4 * hMax * (1 - 2 * u) / st.cur.dist * H_FACTOR) * 180 / Math.PI
    };
  }

  function placeSpear(u) {
    var p = pointAt(u);
    elSpear.setAttribute('transform',
      'translate(' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ') rotate(' + p.a.toFixed(1) + ')');
    return p;
  }

  function pushTrailPoint(x, y) {
    trailD += (trailD ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    elTrail.setAttribute('d', trailD);
  }

  /* reduceMotion: 프레임마다 점을 이어붙이는 "잔상"을 만들지 않고 전체 궤적을 즉시 1회만 그린다.
     (이전 투척 궤적 2개는 애니메이션이 아닌 학습 피드백 장치이므로 두 모드 모두 유지 — 2.2.9) */
  function drawWholeTrail() {
    var i, p;
    trailD = '';
    for (i = 0; i <= 24; i++) {
      p = pointAt(i / 24);
      trailD += (i ? ' L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
    }
    elTrail.setAttribute('d', trailD);
  }

  /* ───────────────────── 루프 ───────────────────── */

  function update(dt) {
    var ms = dt * 1000;

    if (st.phase === 'AIM_ANGLE') {
      st.elapsed  += ms;
      st.lockLeft -= ms;
      st.theta = 15 + tri(st.elapsed, ANGLE_PERIOD[st.i]) * 60;      // 15° ~ 75°
      if (st.lockLeft <= 0) { st.lockLeft = 0; lockAngle(); }
      return;
    }

    if (st.phase === 'AIM_POWER') {
      st.elapsed  += ms;
      st.lockLeft -= ms;
      st.power = tri(st.elapsed, POWER_PERIOD[st.i]) * 100;          // 0 ~ 100
      if (st.lockLeft <= 0) { st.lockLeft = 0; lockPower(); }
      return;
    }

    if (st.phase === 'FLYING') {
      st.flyMs += ms;
      if (st.flyMs >= flyDuration()) { st.flyMs = flyDuration(); land(); }
    }
  }

  function render() {
    if (st.phase === 'AIM_ANGLE') { renderAngle(); renderLock(); return; }
    if (st.phase === 'AIM_POWER') { renderPower(); renderLock(); return; }
    if (st.phase === 'FLYING') {
      var u = U.clamp(st.flyMs / flyDuration(), 0, 1);
      var p = placeSpear(u);
      if (!U.reduceMotion()) pushTrailPoint(p.x, p.y);
    }
  }

  /* ───────────────────── 2단 정지 상태 머신 ───────────────────── */

  function onStopInput() {
    if (!st) return;
    if (st.phase === 'AIM_ANGLE')      lockAngle();
    else if (st.phase === 'AIM_POWER') lockPower();
    // FLYING / FEEDBACK / DONE 은 무시
  }

  function lockAngle() {
    if (st.phase !== 'AIM_ANGLE') return;
    st.phase = 'AIM_POWER';
    st.theta = Math.round(st.theta * 10) / 10;      // 0.1° 해상도로 고정
    renderAngle();
    st.elapsed = 0;
    st.lockLeft = AUTO_LOCK_MS;
    elAngleBox.classList.add('is-locked');
    setLockBar(elAngleLock, 0);
    elPowerBox.classList.add('is-live');
    elStopBtn.textContent = '파워 정지';
    SNM.audio.sfx.tick();
    setHint('각도 <b>' + st.theta.toFixed(1) + '°</b> 확정 — 이제 <b>파워</b>를 멈추세요.');
    announce('각도 ' + st.theta.toFixed(1) + '도 확정');
  }

  function lockPower() {
    if (st.phase !== 'AIM_POWER') return;
    st.power = Math.round(st.power * 10) / 10;      // 0.1 해상도로 고정
    renderPower();
    elPowerBox.classList.remove('is-live');
    elPowerBox.classList.add('is-locked');
    setLockBar(elPowerLock, 0);
    elStopBtn.textContent = '비행 중…';
    elStopBtn.disabled = true;
    SNM.audio.sfx.start();
    beginFlight();
  }

  /* ★ 물리 계산은 발사 시점에 한 번에 끝낸다.
       애니메이션은 결과를 재생만 할 뿐 판정에 관여하지 않는다
       (프레임 드랍이 점수에 영향을 주면 안 되므로).                */
  function beginFlight() {
    var v    = 14 + st.power * 0.16;                          // 14 ~ 30 m/s
    var rad  = st.theta * Math.PI / 180;
    var dist = (v * v * Math.sin(2 * rad)) / GRAVITY;         // m — 절대 반올림하지 않는다

    var distPts = Math.round(dist * 16);
    var gap = Math.min.apply(null, TARGETS.map(function (t) { return Math.abs(dist - t); }));
    var hitBonus = gap <= 0.5 ? 400
                 : gap <= 1.2 ? 240
                 : gap <= 2.5 ? 120
                 : 0;
    var near = 0, k;
    for (k = 1; k < TARGETS.length; k++) {
      if (Math.abs(dist - TARGETS[k]) < Math.abs(dist - TARGETS[near])) near = k;
    }

    st.cur = {
      v: v, theta: st.theta, power: st.power, dist: dist, gap: gap,
      distPts: distPts, hitBonus: hitBonus, score: distPts + hitBonus, near: near
    };
    st.phase = 'FLYING';
    st.flyMs = 0;

    trailD = '';
    elTrail.setAttribute('d', '');
    elSpear.setAttribute('opacity', '1');
    elImpact.setAttribute('opacity', '0');
    if (U.reduceMotion()) drawWholeTrail();
    placeSpear(0);
    SNM.mascot.setExpression(elNami, 'surprised');
    setHint('창이 날아갑니다…');
  }

  function land() {
    st.phase = 'FEEDBACK';
    var p = placeSpear(1);
    var cur = st.cur;

    // 착탄 이펙트
    elImpact.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ',' + GROUND_Y + ')');
    elImpact.setAttribute('opacity', '1');
    elSpear.setAttribute('opacity', '.9');

    st.throws.push(cur);
    st.total += cur.score;
    if (cur.dist > st.bestDist) st.bestDist = cur.dist;

    // 착탄 지점 화면 좌표 → 플로팅 점수
    var r = elSpear.getBoundingClientRect();
    SNM.ui.floatText(r.left + r.width / 2, r.top,
      '+' + U.fmtNum(cur.score), cur.hitBonus ? 'var(--sn-gold)' : 'var(--c-text-sub)');

    if (cur.hitBonus) {
      var banner = elBanners[cur.near];
      banner.setAttribute('opacity', '1');
      U.after(FEEDBACK_MS + 260, function () { banner.setAttribute('opacity', '0'); });
    }
    if (cur.hitBonus >= 240) { SNM.audio.sfx.good(); SNM.ui.confetti(14); }
    else                       SNM.audio.sfx.tap();
    SNM.mascot.setExpression(elNami, cur.hitBonus ? 'happy' : 'default');

    renderHUD();
    showFeedback(cur);

    var msg = cur.dist.toFixed(2) + '미터, ' + cur.score + '점' + (cur.hitBonus ? ', 명중' : '');
    announce(msg);

    // 인라인 피드백 300ms (모달 아님 — 라운드 간 모달은 플레이 타임을 늘린다)
    U.after(FEEDBACK_MS, function () {
      hideFeedback();
      keepGhostTrail();
      st.i += 1;
      if (st.i >= THROWS) finalize();
      else beginThrow();
    });
  }

  function showFeedback(cur) {
    elFbMain.textContent = cur.dist.toFixed(2) + 'm';
    elFbSub.textContent = (cur.hitBonus ? '명중! +' + U.fmtNum(cur.hitBonus) + ' · ' : '') + '+' + U.fmtNum(cur.score);
    elFeedback.classList.toggle('is-hit', !!cur.hitBonus);
    elFeedback.hidden = false;
  }

  function hideFeedback() { elFeedback.hidden = true; }

  /** 직전 궤적을 최대 2개까지 남긴다 — 이 게임의 유일한 학습 피드백 장치 */
  function keepGhostTrail() {
    if (!trailD) return;
    elGhosts[1].setAttribute('d', elGhosts[0].getAttribute('d') || '');
    elGhosts[0].setAttribute('d', trailD);
    elTrail.setAttribute('d', '');
    trailD = '';
  }

  function clearGhostTrails() {
    elGhosts[0].setAttribute('d', '');
    elGhosts[1].setAttribute('d', '');
  }

  /* ───────────────────── 투척 진행 ───────────────────── */

  function beginThrow() {
    st.phase = 'AIM_ANGLE';
    st.elapsed = 0;
    st.lockLeft = AUTO_LOCK_MS;
    st.theta = 15;
    st.power = 0;

    elAngleBox.classList.remove('is-locked');
    elAngleBox.classList.add('is-live');
    elPowerBox.classList.remove('is-locked', 'is-live');
    setLockBar(elAngleLock, 1);
    setLockBar(elPowerLock, 1);
    elStopBtn.disabled = false;
    elStopBtn.textContent = '각도 정지';
    elSpear.setAttribute('opacity', '0');
    elImpact.setAttribute('opacity', '0');

    renderHUD();
    renderAngle();
    renderPower();
    SNM.mascot.setExpression(elNami, 'default');
    setHint('45m·68m·88m 표적을 노리세요 — <b>Space</b> 또는 <b>[각도 정지]</b>');
    announce((st.i + 1) + '번째 투척, 각도를 정하세요');
  }

  /* ───────────────────── 최종 정산 ───────────────────── */

  function finalize() {
    if (ended) return;              // gameOver 중복 방지
    ended = true;
    st.phase = 'DONE';
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }
    U.clearAll();                   // after/every 타이머 정리
    liveTimer = null;

    elStopBtn.disabled = true;
    elStopBtn.textContent = '게임 종료';

    var sum = st.throws.reduce(function (a, t) { return a + t.score; }, 0);
    var tripleHit = st.throws.length === THROWS && st.throws.every(function (t) { return t.gap <= 1.2; });
    var STREAK = tripleHit ? STREAK_PTS : 0;
    var FINAL = Math.max(0, Math.round(sum + STREAK));

    var longestThrowM = Math.round(Math.max.apply(null, st.throws.map(function (t) { return t.dist; })));

    var rows = st.throws.map(function (t, n) {
      return [
        (n + 1) + '투 · ' + t.theta.toFixed(1) + '° / 파워 ' + t.power.toFixed(0),
        t.dist.toFixed(2) + 'm · ' + U.fmtNum(t.score) + '점' + (t.hitBonus ? ' (명중 +' + t.hitBonus + ')' : '')
      ];
    });
    rows.push(['3투 합계', U.fmtNum(sum) + '점']);
    rows.push(['성곽 수문장 보너스', tripleHit ? '+' + U.fmtNum(STREAK_PTS) : '없음']);

    // 명중한 랜드마크 소개 (테마 연결고리) — gameOver 는 note 를 전달하지 않으므로 rows 로 노출
    var hit = [false, false, false], i;
    for (i = 0; i < st.throws.length; i++) {
      if (st.throws[i].hitBonus) hit[st.throws[i].near] = true;
    }
    for (i = 0; i < LANDMARKS.length; i++) {
      if (hit[i]) rows.push([LANDMARKS[i].name, LANDMARKS[i].desc]);
    }

    if (tripleHit) { SNM.audio.sfx.combo(3); SNM.ui.confetti(30); }
    else if (FINAL >= GOAL) SNM.ui.confetti(24);

    SNM.mascot.setExpression(elNami, FINAL >= GOAL ? 'happy' : 'default');
    setHint('최종 ' + U.fmtNum(FINAL) + '점 · 최고 비거리 ' + st.bestDist.toFixed(2) + 'm');
    elLive.textContent = '게임 종료, 최종 ' + FINAL + '점';   // 종료 안내는 throttle 없이 1회

    SNM.ui.gameOver({
      gameId: 'sanseong-throw',
      score: FINAL,
      meta: { longestThrowM: longestThrowM, tripleHit: tripleHit },
      title: FINAL >= GOAL ? '🎉 성곽을 꿰뚫었다!' : '게임 종료!',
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

    trailD = '';
    elTrail.setAttribute('d', '');
    clearGhostTrails();
    elSpear.setAttribute('opacity', '0');
    elImpact.setAttribute('opacity', '0');
    hideFeedback();
    elStart.hidden = true;

    renderHUD();
    renderAngle();
    renderPower();

    gameLoop = U.loop(update, render);
    SNM.ui.countdown(elStage, function () { beginThrow(); });
  }

  function restart() { U.after(60, startGame); }   // 모달 close 이후 틱으로 미룸

  /* ───────────────────────── 입력 ───────────────────────── */

  function modalOpen() { return !!document.querySelector('.modal-backdrop'); }

  function isEnterOrSpace(e) {
    return e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar';
  }

  function onActivate(node, fn) {
    U.onTap(node, function (e) {
      if (e && e.preventDefault) e.preventDefault();
      fn(e);
    });
  }

  function bindInput() {
    onActivate(elStopBtn, onStopInput);
    onActivate(elStartBtn, function () { SNM.audio.sfx.tap(); startGame(); });

    // 스테이지 전체가 넓은 판정 영역 (시작 오버레이 표시 중에는 IDLE 이라 무시된다)
    U.onTap(elStage, function () {
      if (st && (st.phase === 'AIM_ANGLE' || st.phase === 'AIM_POWER')) onStopInput();
    });

    // Space / Enter 전역 조작 (버튼/링크 포커스 시에는 해당 요소가 우선)
    document.addEventListener('keydown', function (e) {
      if (!isEnterOrSpace(e)) return;
      if (modalOpen()) return;
      var ae = document.activeElement;
      var tag = ae && ae.tagName;
      if (tag === 'BUTTON' || tag === 'A') return;
      e.preventDefault();
      if (!st || st.phase === 'IDLE') { SNM.audio.sfx.tap(); startGame(); }
      else onStopInput();
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */

  function init() {
    SNM.ui.mountHeader('../..', '남한산성 창 던지기', true);

    elStage       = U.$('#stage');
    elScene       = U.$('#sceneSvg');
    elStart       = U.$('#startOverlay');
    elStartBtn    = U.$('#startBtn');
    elStopBtn     = U.$('#stopBtn');
    elHint        = U.$('#hint');
    elLive        = U.$('#live');
    elThrow       = U.$('#hudThrow');
    elScore       = U.$('#hudScore');
    elBestDist    = U.$('#hudBestDist');
    elAngleBox    = U.$('#angleBox');
    elAngleFill   = U.$('#angleFill');
    elAngleMarker = U.$('#angleMarker');
    elAngleVal    = U.$('#angleVal');
    elAngleTrack  = U.$('#angleTrack');
    elAngleLock   = U.$('#angleLock');
    elPowerBox    = U.$('#powerBox');
    elPowerFill   = U.$('#powerFill');
    elPowerMarker = U.$('#powerMarker');
    elPowerVal    = U.$('#powerVal');
    elPowerTrack  = U.$('#powerTrack');
    elPowerLock   = U.$('#powerLock');
    elFeedback    = U.$('#feedback');
    elFbMain      = U.$('#feedbackMain');
    elFbSub       = U.$('#feedbackSub');

    elScene.innerHTML = buildSceneSVG();
    elSpear  = U.$('#spear', elScene);
    elTrail  = U.$('#trail', elScene);
    elGhosts = [U.$('#ghost0', elScene), U.$('#ghost1', elScene)];
    elImpact = U.$('#impact', elScene);
    elBanners = [U.$('#banner0', elScene), U.$('#banner1', elScene), U.$('#banner2', elScene)];

    SNM.mascot.mount(U.$('#startMascot'), 'happy', 120, { idle: true, label: '성나미' });
    elNami = U.$('#namiWrap');
    SNM.mascot.mount(elNami, 'default', 64, { idle: true });   // 성곽 위 투척수

    st = freshState();
    renderHUD();
    renderAngle();
    renderPower();
    setLockBar(elAngleLock, 1);
    setLockBar(elPowerLock, 1);
    bindInput();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
