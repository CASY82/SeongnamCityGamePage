/* ============================================================
   ⏱️ stopwatch-919 — 9.19초 스톱워치
   - 목표 9,190ms 에 단 한 번 정지 / 1플레이 = 1시도
   - 5.00s 소수 마스킹 → 7.00s 완전 블라인드 → 12.00s 자동 정지
   - 판정 시각은 rAF 가 아니라 입력 이벤트 안에서 performance.now() 로 캡처
   ============================================================ */
(function () {
  'use strict';

  var U = SNM.util;

  /* ───────────────────────── 상수 ───────────────────────── */

  var GAME_ID      = 'stopwatch-919';
  var TARGET_MS    = 9190;          // 목표 9.19초 (고정 · 변경 금지)
  var AUTO_STOP_MS = 12000;         // 자동 정지
  var MAX_ERR      = 1600;          // 이 이상 벗어나면 정밀 점수 0
  var HALF_AT_MS   = 5000;          // 소수점 마스킹 시작
  var BLIND_AT_MS  = 7000;          // 완전 마스킹 시작
  var LOCK_MS      = 200;           // 정지 직후 입력 무시 구간
  var GOAL         = 4500;          // 최상위 등급 컷

  var RING_R   = 140;
  var RING_LEN = 2 * Math.PI * RING_R;      // 879.6459…
  var CX = 160, CY = 160;

  /* 링 위 구간 표식 — 판교(0s) → 탄천(3s) → 남한산성(6s) */
  var SEGS = [
    { at: 0,    name: '판교',
      icon: '<rect x="-9" y="-3" width="6" height="11" rx="1"/>' +
            '<rect x="-2" y="-8" width="6" height="16" rx="1"/>' +
            '<rect x="5" y="0" width="5" height="8" rx="1"/>',
      desc: '판교 구간 — 대한민국 IT의 심장, 판교테크노밸리를 지났습니다.' },
    { at: 3000, name: '탄천',
      icon: '<path d="M-10 1c3-3 5-3 8 0s5 3 8 0"/>' +
            '<path d="M-10 6c3-3 5-3 8 0s5 3 8 0"/>' +
            '<path d="M-4 -3 -7 -8 -1 -8Z"/>',
      desc: '탄천 구간 — 도심을 가로지르는 초록 물길, 탄천을 지났습니다.' },
    { at: 6000, name: '남한산성',
      icon: '<path d="M-10 8V-2h3v-3h3v3h3v-3h3v3h3v10Z"/>' +
            '<path d="M-10 3h20"/>',
      desc: '남한산성 구간 — 안개 낀 세계유산 성곽길에서 멈췄습니다.' }
  ];

  var GRADES = [
    { min: 4500, label: '9.19 초정밀러' },
    { min: 2800, label: '판교 정시 출근러' },
    { min: 1200, label: '성남 시계탑 견습생' },
    { min: 0,    label: '어림짐작 시민' }
  ];

  function gradeOf(score) {
    for (var i = 0; i < GRADES.length; i++) {
      if (score >= GRADES[i].min) return GRADES[i].label;
    }
    return GRADES[GRADES.length - 1].label;
  }

  /** 정지 시각이 속한 구간 정보 */
  function segOf(ms) {
    var s = SEGS[0];
    for (var i = 0; i < SEGS.length; i++) {
      if (ms >= SEGS[i].at) s = SEGS[i];
    }
    return s;
  }

  /* ───────────────────────── DOM ───────────────────────── */

  var elStage, elClock, elRingSvg, elRingFill, elRunner;
  var elBig, elSeg, elRibbon;
  var elPhase, elBest, elLive, elHint;
  var elStart, elStartBtn, elStopBtn;

  /* ───────────────────────── 상태 ───────────────────────── */

  var phase    = 'IDLE';       // IDLE | RUN | DONE
  var startAt  = 0;            // performance.now() 기준 시작 시각
  var stopMs   = 0;
  var ended    = false;        // gameOver 중복 방지 플래그
  var voided   = false;        // 탭 이탈로 무효 처리된 플레이
  var gameLoop = null;
  var tickDone = 0;            // 마지막으로 울린 1초 틱
  var lastPhaseLabel = '';
  var lastSegLabel   = '';
  var liveAt   = 0;            // aria-live 1초 throttle

  /* ───────────────────── 시계 SVG 생성 ───────────────────── */

  function polar(cx, cy, r, deg) {
    var a = (deg - 90) * Math.PI / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  }

  /** 성남시청 시계탑 실루엣 (폭 64 × 높이 92, 로컬 원점 = 좌상단) */
  function clockTower() {
    return '<g transform="translate(128 40)" stroke-linejoin="round">' +
             // 3갈래 골드 날개 장식
             '<path d="M32 2 22 -6 32 -10 42 -6Z" style="fill:var(--sn-gold-light)"/>' +
             '<path d="M32 2 14 4 20 -4Z" style="fill:var(--sn-gold)"/>' +
             '<path d="M32 2 50 4 44 -4Z" style="fill:var(--sn-gold)"/>' +
             // 시계판
             '<circle cx="32" cy="22" r="17" style="fill:var(--sn-white);stroke:var(--sn-gold-dark)" stroke-width="3"/>' +
             '<path d="M32 22V12M32 22h7" style="stroke:var(--c-text)" stroke-width="2.6" stroke-linecap="round" fill="none"/>' +
             // 탑신
             '<path d="M18 42h28l-4 8H22Z" style="fill:var(--sn-gold-dark)"/>' +
             '<rect x="23" y="50" width="18" height="42" rx="3" style="fill:var(--sn-gray-300)"/>' +
             '<path d="M27 58h10M27 68h10M27 78h10" style="stroke:var(--sn-gray-400)" stroke-width="2.4" stroke-linecap="round" fill="none"/>' +
           '</g>';
  }

  function buildClockSVG() {
    var out = '<defs><linearGradient id="swGGold" x1="0" y1="0" x2="1" y2="1">' +
                '<stop offset="0" style="stop-color:var(--sn-gold-light)"/>' +
                '<stop offset="0.55" style="stop-color:var(--sn-gold)"/>' +
                '<stop offset="1" style="stop-color:var(--sn-gold-dark)"/>' +
              '</linearGradient></defs>';

    // 판 + 트랙
    out += '<circle cx="160" cy="160" r="152" style="fill:var(--sn-white);stroke:var(--sn-gray-100)" stroke-width="2"/>';
    out += '<circle cx="160" cy="160" r="' + RING_R + '" fill="none" ' +
           'style="stroke:var(--sn-gray-200)" stroke-width="18" stroke-linecap="round"/>';

    // 1초 눈금 (0~9초)
    var i, p0, p1;
    for (i = 1; i <= 9; i++) {
      var deg = (i * 1000 / TARGET_MS) * 360;
      p0 = polar(CX, CY, RING_R - 12, deg);
      p1 = polar(CX, CY, RING_R + 12, deg);
      out += '<path d="M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) +
             'L' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + '" ' +
             'style="stroke:var(--sn-gray-300)" stroke-width="2" stroke-linecap="round"/>';
    }

    // 진행 링 (JS 로 dashoffset 갱신)
    out += '<circle id="swRingFill" cx="160" cy="160" r="' + RING_R + '" fill="none" ' +
           'stroke="url(#swGGold)" stroke-width="18" stroke-linecap="round" ' +
           'stroke-dasharray="' + RING_LEN.toFixed(2) + '" ' +
           'stroke-dashoffset="' + RING_LEN.toFixed(2) + '" ' +
           'transform="rotate(-90 160 160)"/>';

    // 구간 표식 3개 (색 + 모양 + 텍스트 라벨)
    for (i = 0; i < SEGS.length; i++) {
      var s  = SEGS[i];
      var a  = (s.at / TARGET_MS) * 360;
      var pm = polar(CX, CY, RING_R, a);
      var pl = polar(CX, CY, RING_R - 34, a);
      out += '<circle cx="' + pm[0].toFixed(1) + '" cy="' + pm[1].toFixed(1) + '" r="12" ' +
             'style="fill:var(--sn-white);stroke:var(--sn-gold-dark)" stroke-width="2.5"/>';
      out += '<g transform="translate(' + pm[0].toFixed(1) + ' ' + pm[1].toFixed(1) + ') scale(0.8)" ' +
             'style="fill:var(--sn-blue-dark);stroke:var(--sn-blue-dark)" stroke-width="1.6" ' +
             'stroke-linecap="round" stroke-linejoin="round">' + s.icon + '</g>';
      out += '<text x="' + pl[0].toFixed(1) + '" y="' + (pl[1] + 4).toFixed(1) + '" text-anchor="middle" ' +
             'style="fill:var(--c-text-sub)" font-size="11" font-weight="700" font-family="sans-serif">' +
             s.name + '</text>';
    }

    // 목표 지점(12시 = 9.19초) 포인터
    out += '<path d="M160 6 L151 -6 L169 -6 Z" transform="translate(0 12)" ' +
           'style="fill:var(--sn-red);stroke:var(--sn-red-dark)" stroke-width="2" stroke-linejoin="round"/>';

    out += clockTower();
    return out;
  }

  /* ───────────────────────── 렌더 ───────────────────────── */

  function setRing(p) {
    if (U.reduceMotion()) { elRingFill.setAttribute('stroke-dashoffset', RING_LEN.toFixed(2)); return; }
    elRingFill.setAttribute('stroke-dashoffset', (RING_LEN * (1 - p)).toFixed(2));
  }

  /** 링 위 성나미 위치 — 링이 소거되는 BLIND 구간에서는 함께 숨긴다(정보 누출 방지) */
  function setRunner(p, visible) {
    if (!visible || U.reduceMotion()) { elRunner.hidden = true; return; }
    elRunner.hidden = false;
    var deg = p * 360 - 90;
    var rad = deg * Math.PI / 180;
    elRunner.style.left = (50 + Math.cos(rad) * 43.75) + '%';
    elRunner.style.top  = (50 + Math.sin(rad) * 43.75) + '%';
  }

  function setPhaseLabel(txt) {
    if (txt === lastPhaseLabel) return;      // aria-live 가 매 프레임 읽는 사고 방지
    lastPhaseLabel = txt;
    elPhase.textContent = txt;
  }

  function setSegLabel(txt) {
    if (txt === lastSegLabel) return;
    lastSegLabel = txt;
    elSeg.textContent = txt;
  }

  /** 스크린리더 안내 — 1초 throttle · 마스킹된 문자열만 전달 */
  function pushLive(txt) {
    var now = performance.now();
    if (now - liveAt < 1000) return;
    liveAt = now;
    elLive.textContent = txt;
  }

  function renderBest() {
    var g = SNM.store.getGame(GAME_ID);
    elBest.textContent = U.fmtNum(g.best || 0);
  }

  function setHint(html) { elHint.innerHTML = html; }

  /* ───────────────────────── 루프 ───────────────────────── */

  /* 루프는 "보여주기"만 담당한다. 판정에는 관여하지 않는다. */
  function update() {
    if (phase !== 'RUN') return;
    var t = performance.now() - startAt;     // 누적 dt 합산 금지 — 절대 시각 차이

    // 1초 틱은 OPEN 구간(≤5000ms)에서만 — 5초 이후 지지대를 걷어내는 것이 설계
    var whole = Math.floor(t / 1000);
    if (whole > tickDone && whole <= 5) {
      tickDone = whole;
      SNM.audio.beep(440, 45, 'triangle');
    }

    if (t >= AUTO_STOP_MS) { stopMs = AUTO_STOP_MS; finishRun(true); }
  }

  function render() {
    if (phase !== 'RUN') return;
    var t   = performance.now() - startAt;
    var sec = t / 1000;
    var p   = Math.min(1, t / TARGET_MS);

    if (t < HALF_AT_MS) {
      /* OPEN — 전체 표시 */
      elBig.textContent = U.pad2(Math.floor(sec)) + '.' + U.pad2(Math.floor((t % 1000) / 10));
      setPhaseLabel('계측 중');
      setRing(p);
      setRunner(p, true);
      elClock.classList.remove('is-half', 'is-blind');
      elStage.classList.remove('is-blind');
      pushLive(Math.floor(sec) + '초대');
    } else if (t < BLIND_AT_MS) {
      /* HALF — 소수 2자리 마스킹 (DOM 에서 실제로 지운다) */
      elBig.textContent = U.pad2(Math.floor(sec)) + '.██';
      setPhaseLabel('숫자 가림');
      setRing(p);
      setRunner(p, true);
      elClock.classList.add('is-half');
      elClock.classList.remove('is-blind');
      elStage.classList.remove('is-blind');
      pushLive(Math.floor(sec) + '초대');
    } else {
      /* BLIND — 완전 마스킹 + 링 소거 + 안개 */
      elBig.textContent = '██.██';
      setPhaseLabel('완전 블라인드');
      setRing(0);
      setRunner(0, false);
      elClock.classList.remove('is-half');
      elClock.classList.add('is-blind');
      elStage.classList.add('is-blind');
      pushLive('측정 중, 숫자 가려짐');
    }

    setSegLabel(segOf(t).name + ' 구간');
  }

  /* ───────────────────── 계측 시작 / 정지 ───────────────────── */

  function beginRun() {
    phase    = 'RUN';
    startAt  = performance.now();          // ★ 이후 절대 재계산하지 않는다
    tickDone = 0;
    liveAt   = 0;
    elStopBtn.disabled = false;
    elStopBtn.textContent = '정 지';
    setHint('지금! <b>9.19초</b>라고 느껴지는 순간 화면을 탭하거나 <b>Space</b>를 누르세요.');
    gameLoop = U.loop(update, render);     // 표시 전용 루프
  }

  function finishRun(timedOut) {
    if (phase !== 'RUN') return;
    phase = 'DONE';
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }

    var errMs = Math.abs(stopMs - TARGET_MS);
    var r     = Math.max(0, Math.min(1, 1 - errMs / MAX_ERR));
    var PREC  = Math.round(4600 * r * r * r);                     // 0 ~ 4600
    var ZONE  = errMs <= 5   ? 1400
              : errMs <= 30  ? 600
              : errMs <= 80  ? 350
              : errMs <= 200 ? 180
              : errMs <= 400 ? 80
              : 0;
    var FINAL = Math.max(0, PREC + ZONE);                          // 이론상 최대 6000

    // 정지 후에는 실제 값 공개
    elClock.classList.remove('is-half', 'is-blind');
    elStage.classList.remove('is-blind');
    elRunner.hidden = true;
    // 표기 폭(5자)을 유지해야 화면이 덜컹거리지 않는다
    elBig.textContent = U.pad2(Math.floor(stopMs / 1000)) + '.' + U.pad2(Math.floor((stopMs % 1000) / 10));
    setPhaseLabel(timedOut ? '시간 초과' : '정지');
    setSegLabel(segOf(stopMs).name + ' 구간');
    elLive.textContent = '정지 ' + (stopMs / 1000).toFixed(2) + '초, 오차 ' + Math.round(errMs) + '밀리초';
    elStopBtn.disabled = true;
    elStopBtn.textContent = timedOut ? '시간 초과' : '정지됨';

    if (!U.reduceMotion() && !timedOut) setRing(Math.min(1, stopMs / TARGET_MS));

    if (errMs === 0) perfectShow();
    else if (errMs <= 30) { SNM.audio.sfx.good(); SNM.ui.confetti(20); }
    else if (timedOut || FINAL === 0) SNM.audio.sfx.bad();
    else SNM.audio.sfx.tick();

    // 더블 탭으로 결과 모달을 스킵하는 사고 방지 — 200ms 잠금
    U.after(LOCK_MS, function () { finalize(FINAL, PREC, ZONE, errMs, timedOut); });
  }

  /** 0ms 완벽 정지 연출 */
  function perfectShow() {
    elBig.textContent = '09.19';
    elBig.classList.add('is-perfect');
    elRibbon.hidden = false;
    SNM.ui.confetti(48);
    // 성나미를 결승선(12시)에 세우고 표정 전환
    elRunner.hidden = false;
    elRunner.style.left = '50%';
    elRunner.style.top  = '6.25%';
    SNM.mascot.setExpression(elRunner, 'happy');
    // gameOver 가 신기록일 때 newBest 를 다시 울리므로, 갱신되지 않는 경우에만 여기서 재생
    var g = SNM.store.getGame(GAME_ID);
    if ((g.best || 0) >= 6000) SNM.audio.sfx.newBest();
    setHint('⭐ <b>완벽합니다!</b> 오차 0ms — 9.19 PERFECT!');
  }

  /* ───────────────────── 최종 정산 ───────────────────── */

  function finalize(FINAL, PREC, ZONE, errMs, timedOut) {
    if (ended) return;              // gameOver 중복 방지
    ended = true;
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }

    var seg   = segOf(stopMs);
    var sign  = (stopMs > TARGET_MS) ? '+' : '-';
    var rows  = [
      ['정지 시각',     (stopMs / 1000).toFixed(3) + '초'],
      ['목표 시각',     '9.190초'],
      ['오차',          sign + U.fmtNum(Math.round(errMs)) + 'ms'],
      ['정밀 점수',     U.fmtNum(PREC)],
      ['정확도 보너스', ZONE ? '+' + U.fmtNum(ZONE) : '없음'],
      ['정지 구간',     seg.name]
    ];

    // gameOver 의 note 는 core 가 저장 실패 안내로 사용하므로, 명소 소개는 힌트 영역에 남긴다
    setHint((errMs === 0 ? '⭐ <b>9.19 PERFECT!</b> ' : '') + seg.desc);

    var title = timedOut ? '⏰ 시간 초과!'
              : (errMs === 0) ? '🏆 9.19 PERFECT!'
              : (FINAL >= GOAL) ? '🎉 대단해요!'
              : (FINAL <= 0) ? '😵 아쉬워요'
              : '게임 종료!';

    SNM.ui.gameOver({
      gameId: GAME_ID,
      score : FINAL,
      meta  : {
        bestAccuracyPct: Math.round(Math.max(0, Math.min(1, 1 - errMs / MAX_ERR)) * 100),
        perfectStop    : (errMs <= 5)
      },
      title : title,
      grade : gradeOf(FINAL),
      mascot: FINAL >= GOAL ? 'happy' : (FINAL <= 0 ? 'sad' : 'default'),
      rows  : rows,
      retry : restart
    });

    renderBest();
  }

  /** 탭 이탈 — 절대 시각 판정이므로 일시정지가 아니라 무효 처리가 옳다 */
  function voidRun() {
    if (phase !== 'RUN') return;
    phase  = 'DONE';
    voided = true;
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }
    elStopBtn.disabled = true;
    elStopBtn.textContent = '무효';
    elBig.textContent = '--.--';
    setPhaseLabel('무효');
    elClock.classList.remove('is-half', 'is-blind');
    elStage.classList.remove('is-blind');
    elRunner.hidden = true;
    setHint('다른 화면으로 이동해 계측이 무효 처리되었습니다.');

    SNM.ui.modal({
      title: '⚠️ 무효 플레이',
      mascot: 'sad',
      note: '계측 중 화면을 벗어나 시간이 어긋났습니다. 점수는 기록되지 않습니다.',
      dismissible: false,
      buttons: [
        { label: '다시하기', variant: 'primary', onClick: restart },
        { label: '허브로',   variant: 'ghost',   href: '../../index.html' }
      ]
    });
  }

  /* ───────────────────── 시작 / 재시작 ───────────────────── */

  function startGame() {
    ended  = false;
    voided = false;
    phase  = 'IDLE';
    stopMs = 0;
    tickDone = 0;
    lastPhaseLabel = '';
    lastSegLabel   = '';
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }

    elStart.hidden = true;
    elRibbon.hidden = true;
    elBig.classList.remove('is-perfect');
    elBig.textContent = '00.00';
    elClock.classList.remove('is-half', 'is-blind');
    elStage.classList.remove('is-blind');
    elStopBtn.disabled = true;
    elStopBtn.textContent = '정 지';
    setRing(0);
    setRunner(0, false);
    setPhaseLabel('준비');
    setSegLabel('출발선');
    setHint('카운트다운이 끝나면 바로 계측이 시작됩니다.');
    renderBest();

    SNM.ui.countdown(elStage, function () { beginRun(); });
  }

  function restart() { U.after(60, startGame); }

  /* ───────────────────────── 입력 ───────────────────────── */

  /* ★ 정지 시각은 이벤트 핸들러 안에서 즉시 읽는다.
     rAF 루프에서 읽으면 최대 16.7ms 의 양자화 오차로 0ms(만점)가 불가능해진다. */
  function onStopInput(e) {
    if (phase !== 'RUN') return;
    var now = performance.now();            // ← 어떤 처리보다 먼저 캡처
    if (e && e.preventDefault) e.preventDefault();
    stopMs = now - startAt;
    finishRun(false);
  }

  function modalOpen() { return !!document.querySelector('.modal-backdrop'); }

  function isEnterOrSpace(e) {
    return e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar';
  }

  function bindInput() {
    // 스테이지 전체가 정지 버튼 — pointerdown 기준
    U.onTap(elStage, function (e) {
      if (phase === 'RUN') onStopInput(e);
    });
    U.onTap(elStopBtn, onStopInput);
    U.onTap(elStartBtn, function (e) {
      if (e && e.preventDefault) e.preventDefault();
      SNM.audio.sfx.tap();
      startGame();
    });

    // 키보드 대체 입력 (Space / Enter)
    document.addEventListener('keydown', function (e) {
      if (e.repeat) return;                            // 키 리피트 차단
      if (!isEnterOrSpace(e)) return;
      if (modalOpen()) return;                         // 모달은 자체 버튼이 처리
      var ae  = document.activeElement;
      var tag = ae && ae.tagName;
      if (tag === 'BUTTON' || tag === 'A') return;     // 헤더 사운드 토글 등 방해 금지
      e.preventDefault();
      if (phase === 'RUN') onStopInput(e);
      else if (phase === 'IDLE' && !elStart.hidden) { SNM.audio.sfx.tap(); startGame(); }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) voidRun();
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */

  function init() {
    SNM.ui.mountHeader('../..', '9.19초 스톱워치', true);

    elStage    = U.$('#stage');
    elClock    = U.$('#swClock');
    elRingSvg  = U.$('#swRing');
    elRunner   = U.$('#swRunner');
    elBig      = U.$('#swBig');
    elSeg      = U.$('#swSeg');
    elRibbon   = U.$('#swRibbon');
    elPhase    = U.$('#hudPhase');
    elBest     = U.$('#hudBest');
    elLive     = U.$('#swLive');
    elHint     = U.$('#hint');
    elStart    = U.$('#startOverlay');
    elStartBtn = U.$('#startBtn');
    elStopBtn  = U.$('#stopBtn');

    elRingSvg.innerHTML = buildClockSVG();
    elRingFill = U.$('#swRingFill', elRingSvg);

    SNM.mascot.mount(elRunner, 'default', 26, { idle: false });
    SNM.mascot.mount(U.$('#startMascot'), 'happy', 120, { idle: true, label: '성나미' });

    setRing(0);
    setRunner(0, false);
    setPhaseLabel('대기');
    setSegLabel('대기 중');
    renderBest();
    bindInput();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
