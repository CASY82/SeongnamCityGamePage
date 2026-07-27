/* ============================================================
   namhansan-run — 남한산성 성곽 달리기
   사이드스크롤 엔드리스 러너 (canvas 2D)
   · 논리 해상도 960×540 고정 좌표계 + DPR 대응(SNM.util.fitCanvas)
   · 3중 패럴랙스 / 가변 점프 / 슬라이드 / 회피가능성 보장 스포너
   ============================================================ */
(function () {
  'use strict';

  var U = SNM.util;

  /* ══════════════════════════════════════════════════════════
     1. 상수 — /scratchpad/runner_physics.py 와 동일 값
     ══════════════════════════════════════════════════════════ */
  var LOGICAL_W = 960, LOGICAL_H = 540;
  var GROUND_Y  = 430;                 // 지면 y (플레이어 발끝)
  var PLAYER_X  = 150;

  /* 물리 */
  var GRAVITY   = 2600;                // px/s^2
  var JUMP_V0   = -960;                // px/s
  var JUMP_CUT  = 0.42;                // 버튼 뗄 때 상승속도 배율 (가변 점프)
  var MAX_HOLD  = 0.22;                // s  최대 홀드
  var MIN_HOLD  = 0.06;                // s  짧은 탭도 최소 이만큼은 홀드로 인정
                                       //    (tc=0.06 → 정점 74.8px > rock 52px 보장)
  var COYOTE_S  = 0.09;
  var BUFFER_S  = 0.12;
  var SLIDE_S   = 0.55;
  var HURT_S    = 1.20;                // 피격 무적

  /* 히트박스 */
  var P_STAND_W = 46, P_STAND_H = 64;
  var P_SLIDE_W = 62, P_SLIDE_H = 34;
  var P_W_MAX   = 62;

  /* 속도 곡선  speed = 300 + min(320, elapsed*7)  → 300 ~ 620 */
  var SPEED_BASE = 300, SPEED_ADD_MAX = 320, SPEED_ADD_RATE = 7;

  var SPAWN_X   = LOGICAL_W + 40;      // 1000
  var DESPAWN_X = -200;

  /* ── 회피 가능성(fairness) 파라미터 ──
     G_req = P_W_MAX + speed × (FALLOUT + REACT + RISE)   (×SAFETY)
     FALLOUT : 최대점프에서 장애물 상단 아래로 내려온 뒤 착지까지 = T - u2 = 0.0589s
     RISE    : 점프 시작 후 장애물 상단을 넘어서기까지        = u1     = 0.0589s
     REACT   : 사람 반응 여유                                          = 0.30s     */
  var REACT_S   = 0.30;
  var FALLOUT_S = 0.0589;
  var RISE_S    = 0.0589;
  var BIRD_MARGIN = 110;               // 새는 앞 장애물 쪽으로 접근하므로 추가 여유
  var SAFETY    = 1.08;
  var COMBO_GAP = 260;                 // 콤보 내부 기본 간격 (아래 minGap 으로 클램프)

  /* 장애물 정의 */
  var OBS = {
    rock: { w: 44, h: 52, bottom: 0,  need: 'jump'  },
    cart: { w: 76, h: 44, bottom: 0,  need: 'jump'  },
    arch: { w: 60, h: 52, bottom: 44, need: 'slide' },
    bird: { w: 40, h: 32, bottom: 86, need: 'none'  }
  };
  var BIRD_BOB = 8, BIRD_EXTRA = 40;

  /* 스폰 패턴 (unlock: 등장 시작 초) */
  var PATTERNS = [
    { id: 'rock',  types: ['rock'],         unlock: 0,  w: 30 },
    { id: 'arch',  types: ['arch'],         unlock: 12, w: 26 },
    { id: 'bird',  types: ['bird'],         unlock: 25, w: 18 },
    { id: 'cart',  types: ['cart'],         unlock: 35, w: 14 },
    { id: 'combo', types: ['rock', 'arch'], unlock: 45, w: 20 },
    { id: 'twin',  types: ['rock', 'rock'], unlock: 60, w: 14 }
  ];

  /* 구간 표지판 */
  var SIGN_NAMES = ['남문', '수어장대', '북문', '동문', '서문'];

  /* 점수 */
  var PT_STAR = 50, PT_COIN = 150, PT_NOHIT = 1500, PT_LIFE = 300, PT_MILE = 100;

  /* ══════════════════════════════════════════════════════════
     2. 팔레트 (CSS 변수에서 1회 추출)
     ══════════════════════════════════════════════════════════ */
  var C = {};
  function cssVar(name, fb) {
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fb;
    } catch (e) { return fb; }
  }
  function readPalette() {
    C.gold      = cssVar('--sn-gold', '#F6AB00');
    C.goldDark  = cssVar('--sn-gold-dark', '#C98A00');
    C.goldLight = cssVar('--sn-gold-light', '#FFD466');
    C.blue      = cssVar('--sn-blue', '#005BAC');
    C.blueDark  = cssVar('--sn-blue-dark', '#00417A');
    C.blueLight = cssVar('--sn-blue-light', '#4D96D6');
    C.red       = cssVar('--sn-red', '#DF003C');
    C.redLight  = cssVar('--sn-red-light', '#FF5C82');
    C.white     = cssVar('--sn-white', '#FFFFFF');
    C.g100      = cssVar('--sn-gray-100', '#EFF2F6');
    C.g200      = cssVar('--sn-gray-200', '#E1E6ED');
    C.g300      = cssVar('--sn-gray-300', '#C8D0DA');
    C.g400      = cssVar('--sn-gray-400', '#9AA6B4');
    C.g600      = cssVar('--sn-gray-600', '#5C6774');
    C.g800      = cssVar('--sn-gray-800', '#2E3742');
    C.g900      = cssVar('--sn-gray-900', '#1A2027');
    C.onGold    = cssVar('--c-on-gold', '#2A1C00');

    /* 매 프레임 mix() 를 호출하지 않도록 파생 색상을 1회만 계산 (GC 압박 최소화) */
    C.outline   = mix(C.g300, C.g600, 0.25);
    C.legCol    = mix(C.g800, C.blue, 0.35);
    C.rock1     = mix(C.g400, C.g900, 0.22);
    C.rock2     = mix(C.g400, C.white, 0.10);
    C.rock3     = mix(C.g600, C.g900, 0.10);
    C.rockCols  = [C.rock1, C.rock2, C.rock3];
    C.wood      = mix('#8A5A22', C.g900, 0.18);
    C.woodLite  = mix('#B57A33', C.white, 0.10);
    C.wheel     = mix(C.g800, C.g900, 0.40);
    C.stoneLite = mix(C.g400, C.white, 0.20);
    C.archIn    = mix(C.g900, C.blue, 0.25);
    C.birdBody  = mix(C.g900, C.blue, 0.18);
    C.groundTop = mix(C.g400, C.white, 0.62);
    C.pebble    = mix(C.g600, C.g900, 0.40);
    C.grassCol  = mix('#4F8A3D', C.g900, 0.25);
    C.signPost  = mix(C.g800, '#7A4A18', 0.55);
    C.roofCol   = mix(C.g800, C.blue, 0.20);
    C.roofBand  = mix(C.red, C.g800, 0.20);
  }

  function hex2rgb(h) {
    h = String(h).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    var A = hex2rgb(a), B = hex2rgb(b);
    return 'rgb(' + Math.round(U.lerp(A[0], B[0], t)) + ',' +
                    Math.round(U.lerp(A[1], B[1], t)) + ',' +
                    Math.round(U.lerp(A[2], B[2], t)) + ')';
  }

  /* ══════════════════════════════════════════════════════════
     3. DOM & 캔버스
     ══════════════════════════════════════════════════════════ */
  var stage, canvas, ctx, dpr = 1, viewScale = 1;
  var elLives, elDist, elStars, elCoins, elScore, elHint;
  var btnJump, btnSlide, btnPause, btnTapMode, btnStart, btnResume;
  var startOverlay, pauseOverlay;

  /* 오프스크린 패럴랙스 레이어 */
  var LAYER_S = 2;                       // 오프스크린 배율(선명도)
  var FAR_W = 960, FAR_H = 250;
  var MID_W = 1440, MID_H = 320;
  var farC = null, midC = null;

  /* ══════════════════════════════════════════════════════════
     4. 게임 상태
     ══════════════════════════════════════════════════════════ */
  var S = null;
  var obstacles = [], items = [], particles = [], signs = [];
  var pool = [];
  var loopHandle = null;
  var overDone = false;                  // gameOver 중복 방지 플래그
  var started = false;
  var countdownHandle = null;

  /* 입력 상태 */
  var jumpHeld = false, jumpBuffer = 0, slideBuffer = 0;
  var pointerId = null, pDownX = 0, pDownY = 0, pSwiped = false;
  var tapMode = 'half';

  function alloc() { return pool.length ? pool.pop() : {}; }
  function free(o) { if (pool.length < 96) pool.push(o); }
  function clearArr(arr) {
    for (var i = 0; i < arr.length; i++) free(arr[i]);
    arr.length = 0;
  }

  function newState() {
    return {
      elapsed: 0, distancePx: 0, speed: SPEED_BASE,
      lives: 3, stars: 0, coins: 0, hits: 0,
      running: false, paused: false,
      hurtFlash: 0, shake: 0,
      spawnCursor: SPAWN_X + 300,
      lastNeed: 'none',
      pending: null,
      nextSignM: 500, signIndex: 0,
      nextHeartAt: 90, heartQueued: false,
      farOff: 0, midOff: 0, groundOff: 0, cloudOff: 0,
      dayT: 0, skyKey: -1, skyGrad: null, sunCol: '#FFF4C8',
      fpsAcc: 0, fpsFrames: 0, lowSpec: U.reduceMotion(),
      lowTimer: 0,
      player: {
        y: GROUND_Y, vy: 0, onGround: true, coyote: 0,
        sliding: false, slideT: 0, invT: 0,
        jumpActive: false, holdT: 0, runPhase: 0, squash: 0
      },
      hud: { dist: -1, stars: -1, coins: -1, score: -1, lives: -1 }
    };
  }

  /* ══════════════════════════════════════════════════════════
     5. 회피 가능성 보장 — 최소 스폰 간격
     ══════════════════════════════════════════════════════════ */
  function minGapPx(prevNeedsJump, speed, nextIsBird) {
    var fall = prevNeedsJump ? FALLOUT_S : 0;   // 슬라이드는 점프 입력으로 즉시 취소 가능
    var g = P_W_MAX + speed * (fall + REACT_S + RISE_S);
    if (nextIsBird) g += BIRD_MARGIN;
    return g * SAFETY;
  }

  function desiredGapPx() {
    var f = 0.95 - Math.min(0.22, S.elapsed * 0.0035);
    return S.speed * f + U.rand(0, 140);
  }

  function speedAt(elapsed) {
    return SPEED_BASE + Math.min(SPEED_ADD_MAX, elapsed * SPEED_ADD_RATE);
  }

  /* ══════════════════════════════════════════════════════════
     6. 스포너
     ══════════════════════════════════════════════════════════ */
  function decidePending() {
    var cands = [], i, p, w;
    for (i = 0; i < PATTERNS.length; i++) {
      p = PATTERNS[i];
      if (S.elapsed < p.unlock) continue;
      w = p.w;
      if (p.id === 'combo' && S.elapsed >= 60) w = 30;   // 60초 이후 콤보 빈도 상승
      if (p.id === 'rock'  && S.elapsed >= 60) w = 22;
      cands.push({ ref: p, weight: w });
    }
    if (!cands.length) cands.push({ ref: PATTERNS[0], weight: 1 });

    var pat = cands[U.weightedIndex(cands)].ref;
    var firstIsBird = (pat.types[0] === 'bird');
    var gap = Math.max(desiredGapPx(), minGapPx(S.lastNeed === 'jump', S.speed, firstIsBird));

    S.pending = { pat: pat, gapPx: gap };
    planItems(gap);
  }

  function spawnPattern() {
    var pat = S.pending.pat;
    var x = SPAWN_X, i, def, prevNeedsJump, inner, t;

    for (i = 0; i < pat.types.length; i++) {
      t = pat.types[i];
      def = OBS[t];
      if (i > 0) {
        prevNeedsJump = (OBS[pat.types[i - 1]].need === 'jump');
        inner = Math.max(COMBO_GAP, minGapPx(prevNeedsJump, S.speed, t === 'bird'));
        x += inner;
      }
      var o = alloc();
      o.kind = 'obs'; o.type = t;
      o.x = x; o.w = def.w; o.h = def.h; o.bottom = def.bottom;
      o.need = def.need;
      o.phase = U.rand(0, Math.PI * 2);
      o.wing = 0;
      o.seed = U.rand(0, 1000);
      obstacles.push(o);
      x += def.w;
    }
    S.spawnCursor = x;
    S.lastNeed = OBS[pat.types[pat.types.length - 1]].need;
    decidePending();
  }

  /* 아이템은 "다음 패턴까지의 복도" 안에만 배치 → 강제 충돌 불가 */
  function planItems(gap) {
    var base = S.spawnCursor;             // 방금 스폰한 패턴의 오른쪽 끝
    var from = base + gap * 0.26;
    var span = gap * 0.60;
    var i, n, x, y;

    if (S.heartQueued && span >= 60) {
      S.heartQueued = false;
      pushItem('heart', base + gap * 0.5, GROUND_Y - 104);
      return;
    }
    if (span >= 236 && Math.random() < 0.55) {
      // 별 5개 아치형 (최고점 GROUND_Y-132 → 점프 정점 177px 안쪽)
      for (i = 0; i < 5; i++) {
        x = from + 14 + i * 46;
        y = GROUND_Y - (58 + 74 * Math.sin(Math.PI * i / 4));
        pushItem('star', x, y);
      }
      return;
    }
    if (span >= 110 && Math.random() < 0.38) {
      pushItem('coin', from + span * 0.5, GROUND_Y - U.rand(96, 150));
      return;
    }
    if (span >= 130) {
      n = 3;
      for (i = 0; i < n; i++) {
        pushItem('star', from + 16 + i * 44, GROUND_Y - U.rand(52, 96));
      }
    }
  }

  function pushItem(type, x, y) {
    var it = alloc();
    it.kind = 'item'; it.type = type;
    it.x = x; it.y = y;
    it.r = (type === 'coin') ? 16 : (type === 'heart' ? 15 : 14);
    it.phase = U.rand(0, Math.PI * 2);
    it.gone = false;
    items.push(it);
  }

  /* ══════════════════════════════════════════════════════════
     7. 입력
     ══════════════════════════════════════════════════════════ */
  function requestJump() {
    if (!S || !S.running) return;
    jumpBuffer = BUFFER_S;
    jumpHeld = true;
    if (btnJump) btnJump.classList.add('is-held');
  }
  function releaseJump() {
    jumpHeld = false;
    if (btnJump) btnJump.classList.remove('is-held');
  }
  function requestSlide() {
    if (!S || !S.running) return;
    slideBuffer = BUFFER_S;
  }

  function doJump() {
    var p = S.player;
    p.vy = JUMP_V0;
    p.onGround = false;
    p.coyote = 0;
    p.jumpActive = true;
    p.holdT = 0;
    p.sliding = false;                 // 점프는 슬라이드를 즉시 취소
    p.slideT = 0;
    p.squash = -0.22;
    jumpBuffer = 0;
    SNM.audio.beep(720, 70, 'triangle', 0.55);
    puff(PLAYER_X + 23, GROUND_Y, 5);
  }

  function doSlide() {
    var p = S.player;
    if (!p.onGround) { p.vy = Math.max(p.vy, 980); return; }   // 공중이면 빠른 하강
    p.sliding = true;
    p.slideT = SLIDE_S;
    slideBuffer = 0;
    SNM.audio.beep(300, 90, 'sawtooth', 0.4);
    puff(PLAYER_X + 10, GROUND_Y, 6);
  }

  function bindInput() {
    /* 버튼/링크에 포커스가 있을 때의 Enter/Space 는 그 요소(onTap)가 처리한다 */
    function onWidget() {
      var a = document.activeElement;
      return !!a && (a.tagName === 'BUTTON' || a.tagName === 'A');
    }

    /* ── 키보드 ── */
    window.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === ' ' || k === 'Spacebar' || k === 'ArrowUp' || k === 'w' || k === 'W') {
        if ((k === ' ' || k === 'Spacebar') && onWidget()) return;
        e.preventDefault();
        if (!started) { startGame(); return; }
        if (!e.repeat) requestJump();
        return;
      }
      if (k === 'ArrowDown' || k === 's' || k === 'S') {
        e.preventDefault();
        requestSlide();
        return;
      }
      if (k === 'p' || k === 'P' || k === 'Escape') {
        e.preventDefault();
        togglePause();
      }
    });
    window.addEventListener('keyup', function (e) {
      var k = e.key;
      if (k === ' ' || k === 'Spacebar' || k === 'ArrowUp' || k === 'w' || k === 'W') releaseJump();
    });

    /* 점프 버튼은 홀드(가변 점프) 때문에 down/up 쌍을 직접 다룬다 → onTap 미사용 */

    /* ── 포인터 (스테이지) ── */
    stage.addEventListener('pointerdown', function (e) {
      if (!started || !S || !S.running) return;
      if (e.button === 2) { requestSlide(); return; }
      pointerId = e.pointerId; pSwiped = false;
      pDownX = e.clientX; pDownY = e.clientY;
      var r = stage.getBoundingClientRect();
      if (tapMode === 'half') {
        if (e.clientX - r.left < r.width * 0.5) requestJump();
        else requestSlide();
      } else {
        requestJump();
      }
    });
    stage.addEventListener('pointermove', function (e) {
      if (pointerId === null || e.pointerId !== pointerId || pSwiped) return;
      var dx = e.clientX - pDownX, dy = e.clientY - pDownY;
      if (dy > 32 && Math.abs(dy) > Math.abs(dx)) {
        pSwiped = true; releaseJump(); requestSlide();
      }
    });
    function up(e) {
      if (pointerId !== null && e.pointerId === pointerId) pointerId = null;
      releaseJump();
    }
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      requestSlide();
    });

    /* ── 하단 버튼 ── */
    btnJump.addEventListener('pointerdown', function (e) { e.preventDefault(); requestJump(); });
    btnJump.addEventListener('pointerup', releaseJump);
    btnJump.addEventListener('pointerleave', releaseJump);
    btnJump.addEventListener('pointercancel', releaseJump);
    btnJump.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
      e.preventDefault();
      if (!e.repeat) requestJump();
    });
    btnJump.addEventListener('keyup', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') releaseJump();
    });

    U.onTap(btnSlide, function (e) { if (e && e.preventDefault) e.preventDefault(); requestSlide(); });
    U.onTap(btnPause, function () { togglePause(); });
    U.onTap(btnStart, function () { startGame(); });
    U.onTap(btnResume, function () { resumeGame(); });
    U.onTap(btnTapMode, function () {
      tapMode = (tapMode === 'half') ? 'tap' : 'half';
      SNM.store.setSetting('runnerTapMode', tapMode);
      SNM.audio.sfx.tap();
      paintTapMode();
    });

    /* ── 자동 일시정지 ── */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) autoPause();
    });
    window.addEventListener('blur', autoPause);
  }

  function paintTapMode() {
    btnTapMode.textContent = (tapMode === 'half') ? '탭: 좌/우' : '탭: 전체';
    btnTapMode.setAttribute('aria-pressed', tapMode === 'half' ? 'true' : 'false');
    elHint.textContent = (tapMode === 'half')
      ? '화면 왼쪽 탭 = 점프(길게 누르면 높이 점프), 오른쪽 탭 = 슬라이드. 아래로 스와이프해도 슬라이드!'
      : '화면 아무 곳이나 탭 = 점프(길게 누르면 높이 점프), 아래로 스와이프 = 슬라이드.';
  }

  /* ══════════════════════════════════════════════════════════
     8. 일시정지 / 시작 / 종료
     ══════════════════════════════════════════════════════════ */
  function autoPause() {
    if (!started || overDone || !S || !S.running || S.paused) return;
    pauseGame();
  }

  function togglePause() {
    if (!started || overDone) return;
    if (S.paused) resumeGame(); else pauseGame();
  }

  function pauseGame() {
    if (!S || S.paused || overDone) return;
    S.paused = true;
    S.running = false;
    releaseJump();
    pauseOverlay.hidden = false;
    btnPause.textContent = '▶ 이어하기';
    SNM.mascot.mount(U.$('#pauseMascot'), 'surprised', 110, { idle: true });
  }

  function resumeGame() {
    if (!S || !S.paused || overDone) return;
    pauseOverlay.hidden = true;
    btnPause.textContent = '⏸ 일시정지';
    if (countdownHandle && countdownHandle.cancel) countdownHandle.cancel();
    countdownHandle = SNM.ui.countdown(stage, function () {
      countdownHandle = null;
      if (overDone) return;
      S.paused = false;
      S.running = true;
    });
  }

  function startGame() {
    if (started) return;
    started = true;
    overDone = false;
    startOverlay.hidden = true;
    SNM.audio.sfx.tap();

    S = newState();
    clearArr(obstacles); clearArr(items); clearArr(particles); clearArr(signs);
    decidePending();
    paintHUD(true);

    if (loopHandle) loopHandle.stop();
    loopHandle = U.loop(update, render, 1 / 120);

    countdownHandle = SNM.ui.countdown(stage, function () {
      countdownHandle = null;
      if (overDone) return;
      S.running = true;
    });
  }

  function restart() {
    started = false;
    overDone = false;
    if (loopHandle) { loopHandle.stop(); loopHandle = null; }
    pauseOverlay.hidden = true;
    btnPause.textContent = '⏸ 일시정지';
    startGame();
  }

  function computeScore() {
    var dist = Math.floor(S.distancePx / 12);
    var star = S.stars * PT_STAR;
    var coin = S.coins * PT_COIN;
    var noHit = (S.hits === 0) ? PT_NOHIT : 0;
    var life = S.lives * PT_LIFE;
    var mile = Math.floor(S.distancePx / 500 / 12) * PT_MILE;
    return {
      distM: dist, dist: dist, star: star, coin: coin,
      noHit: noHit, life: life, mile: mile,
      live: dist + star + coin + mile,
      total: Math.round(dist + star + coin + noHit + life + mile)
    };
  }

  function gradeOf(total) {
    if (total >= 5000) return '수어장대 수문장';
    if (total >= 2500) return '남한산성 순찰대';
    if (total >= 1000) return '성곽 산책러';
    return '등산 초보';
  }

  function endGame() {
    if (overDone) return;
    overDone = true;
    S.running = false;
    S.paused = false;
    releaseJump();
    if (loopHandle) { loopHandle.stop(); loopHandle = null; }
    if (countdownHandle && countdownHandle.cancel) { countdownHandle.cancel(); countdownHandle = null; }

    var sc = computeScore();
    var rows = [
      ['달린 거리', U.fmtNum(sc.distM) + 'm'],
      ['거리 점수', U.fmtNum(sc.dist) + '점'],
      ['별 ×' + S.stars, '+' + U.fmtNum(sc.star)],
      ['코인 ×' + S.coins, '+' + U.fmtNum(sc.coin)],
      ['구간 보너스', '+' + U.fmtNum(sc.mile)],
      ['남은 생명 ×' + S.lives, '+' + U.fmtNum(sc.life)]
    ];
    if (sc.noHit) rows.push(['무피격 보너스', '+' + U.fmtNum(sc.noHit)]);

    SNM.ui.gameOver({
      gameId: 'namhansan-run',
      score: sc.total,
      meta: { bestDistanceM: sc.distM },
      title: '성곽 완주 종료!',
      grade: gradeOf(sc.total),
      mascot: 'sad',
      rows: rows,
      /* modal 은 onClick 직후 close() 하므로 다음 틱에 재시작 */
      retry: function () { U.after(30, restart); }
    });
  }

  /* ══════════════════════════════════════════════════════════
     9. 업데이트
     ══════════════════════════════════════════════════════════ */
  function update(dt) {
    if (!S) return;

    /* 배경은 정지 중에도 미세하게 흐르지 않음 — 완전 정지 */
    if (!S.running) return;

    var p = S.player, i, o, it;

    S.elapsed += dt;
    S.speed = speedAt(S.elapsed);
    S.distancePx += S.speed * dt;

    /* ── 패럴랙스 오프셋 ── */
    S.farOff    = (S.farOff    + S.speed * 0.12 * dt) % FAR_W;
    S.midOff    = (S.midOff    + S.speed * 0.42 * dt) % MID_W;
    S.groundOff = (S.groundOff + S.speed * dt) % 120;
    S.cloudOff  = (S.cloudOff  + S.speed * 0.05 * dt) % 1200;
    S.dayT      = U.clamp(S.distancePx / 12 / 2600, 0, 1);

    /* ── 입력 버퍼 ── */
    if (jumpBuffer > 0)  jumpBuffer  -= dt;
    if (slideBuffer > 0) slideBuffer -= dt;

    /* ── 점프 ── */
    if (p.coyote > 0) p.coyote -= dt;
    if (jumpBuffer > 0 && (p.onGround || p.coyote > 0)) doJump();

    if (p.jumpActive) {
      p.holdT += dt;
      if (p.holdT >= MIN_HOLD && (!jumpHeld || p.holdT >= MAX_HOLD) && p.vy < 0) {
        p.vy *= JUMP_CUT;                 // 가변 점프 컷
        p.jumpActive = false;
      } else if (p.vy >= 0) {
        p.jumpActive = false;
      }
    }

    /* ── 슬라이드 ── */
    if (slideBuffer > 0 && p.onGround) doSlide();
    if (p.sliding) {
      p.slideT -= dt;
      if (p.slideT <= 0) { p.sliding = false; p.slideT = 0; }
    }

    /* ── 중력 / 착지 ── */
    var wasAir = !p.onGround;
    p.vy += GRAVITY * dt;
    p.y  += p.vy * dt;
    if (p.y >= GROUND_Y) {
      p.y = GROUND_Y;
      if (wasAir) {
        p.squash = 0.24;
        puff(PLAYER_X + 23, GROUND_Y, 6);
        SNM.audio.beep(220, 40, 'sine', 0.25);
      }
      p.vy = 0;
      p.onGround = true;
      p.coyote = COYOTE_S;
      p.jumpActive = false;
    } else {
      if (!wasAir) p.coyote = COYOTE_S;
      p.onGround = false;
    }
    p.squash += (0 - p.squash) * Math.min(1, dt * 12);
    p.runPhase += dt * (p.onGround ? S.speed * 0.032 : 6);

    if (p.invT > 0) p.invT -= dt;
    if (S.hurtFlash > 0) S.hurtFlash = Math.max(0, S.hurtFlash - dt * 2.2);
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 3.2);

    /* ── 스폰 ── */
    S.spawnCursor -= S.speed * dt;
    if (S.pending) {
      var firstIsBird = (S.pending.pat.types[0] === 'bird');
      var need = Math.max(S.pending.gapPx,
                          minGapPx(S.lastNeed === 'jump', S.speed, firstIsBird));
      if (SPAWN_X - S.spawnCursor >= need) spawnPattern();
    }

    /* ── 구간 표지판 ── */
    var distM = S.distancePx / 12;
    if (distM >= S.nextSignM) {
      var sg = alloc();
      sg.kind = 'sign';
      sg.x = SPAWN_X + 30;
      sg.label = SIGN_NAMES[S.signIndex % SIGN_NAMES.length];
      sg.meter = S.nextSignM;
      sg.notified = false;
      signs.push(sg);
      S.signIndex++;
      S.nextSignM += 500;
    }

    /* ── 하트 등장 스케줄 ── */
    if (S.elapsed >= S.nextHeartAt) {
      S.nextHeartAt += 45;
      if (S.lives < 3 && Math.random() < 0.25) S.heartQueued = true;
    }

    /* ── 오브젝트 이동 & 충돌 ── */
    var pb = playerBox(p);

    for (i = obstacles.length - 1; i >= 0; i--) {
      o = obstacles[i];
      o.x -= S.speed * dt;
      if (o.type === 'bird') {
        o.x -= BIRD_EXTRA * dt;
        o.phase += dt * 6;
        o.wing += dt * 16;
      }
      if (o.x + o.w < DESPAWN_X) { swapRemove(obstacles, i); continue; }
      if (p.invT > 0) continue;
      var ob = obstacleBox(o);
      if (aabb(pb, ob)) hitPlayer();
    }

    for (i = items.length - 1; i >= 0; i--) {
      it = items[i];
      it.x -= S.speed * dt;
      it.phase += dt * 4;
      if (it.x + it.r < DESPAWN_X) { swapRemove(items, i); continue; }
      if (it.x - it.r > LOGICAL_W + 40) continue;
      if (Math.abs(it.x - (pb.x + pb.w * 0.5)) < it.r + pb.w * 0.5 &&
          Math.abs(it.y - (pb.y + pb.h * 0.5)) < it.r + pb.h * 0.5) {
        collect(it);
        swapRemove(items, i);
      }
    }

    for (i = signs.length - 1; i >= 0; i--) {
      var s2 = signs[i];
      s2.x -= S.speed * dt;
      if (!s2.notified && s2.x < PLAYER_X) {
        s2.notified = true;
        floatAt(PLAYER_X + 30, GROUND_Y - 190, s2.label + ' 통과 +' + PT_MILE, C.blue);
        SNM.audio.sfx.combo(S.signIndex);
      }
      if (s2.x < DESPAWN_X) swapRemove(signs, i);
    }

    for (i = particles.length - 1; i >= 0; i--) {
      var pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { swapRemove(particles, i); continue; }
      pt.x += (pt.vx - S.speed) * dt;
      pt.y += pt.vy * dt;
      pt.vy += 520 * dt;
    }
  }

  function swapRemove(arr, i) {
    free(arr[i]);
    arr[i] = arr[arr.length - 1];
    arr.pop();
  }

  function playerBox(p) {
    if (p.sliding) {
      return { x: PLAYER_X - 8, y: p.y - P_SLIDE_H, w: P_SLIDE_W, h: P_SLIDE_H };
    }
    return { x: PLAYER_X, y: p.y - P_STAND_H, w: P_STAND_W, h: P_STAND_H };
  }

  function obstacleBottom(o) {
    return o.bottom + (o.type === 'bird' ? Math.sin(o.phase) * BIRD_BOB : 0);
  }

  function obstacleBox(o) {
    var b = obstacleBottom(o);
    return { x: o.x, y: GROUND_Y - b - o.h, w: o.w, h: o.h };
  }

  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function hitPlayer() {
    var p = S.player;
    S.lives--;
    S.hits++;
    p.invT = HURT_S;
    S.hurtFlash = 1;
    S.shake = 1;
    SNM.audio.sfx.bad();
    floatAt(PLAYER_X + 24, GROUND_Y - 110, '-1 ❤', C.red);
    puff(PLAYER_X + 23, GROUND_Y - 30, 10);
    if (S.lives <= 0) {
      S.lives = 0;
      paintHUD(true);
      endGame();
    }
  }

  function collect(it) {
    if (it.type === 'star') {
      S.stars++;
      SNM.audio.sfx.good();
      floatAt(it.x, it.y, '+' + PT_STAR, C.gold);
    } else if (it.type === 'coin') {
      S.coins++;
      SNM.audio.sfx.combo(S.coins);
      floatAt(it.x, it.y, '+' + PT_COIN, C.goldDark);
    } else {
      if (S.lives < 3) S.lives++;
      SNM.audio.sfx.clear();
      floatAt(it.x, it.y, '생명 +1', C.red);
    }
    sparkle(it.x, it.y);
  }

  /* 논리좌표 → 뷰포트좌표 후 floatText */
  function floatAt(lx, ly, text, color) {
    if (!canvas) return;
    var r = canvas.getBoundingClientRect();
    var sx = r.width / LOGICAL_W, sy = r.height / LOGICAL_H;
    SNM.ui.floatText(Math.round(r.left + lx * sx), Math.round(r.top + ly * sy), text, color);
  }

  function puff(x, y, n) {
    if (S.lowSpec) n = Math.min(n, 3);
    for (var i = 0; i < n && particles.length < 90; i++) {
      var pt = alloc();
      pt.kind = 'p'; pt.x = x + U.rand(-10, 10); pt.y = y - U.rand(0, 8);
      pt.vx = U.rand(-40, 90); pt.vy = U.rand(-160, -40);
      pt.r = U.rand(2.5, 6); pt.life = U.rand(0.25, 0.5); pt.max = pt.life;
      pt.col = C.g300;
      particles.push(pt);
    }
  }

  function sparkle(x, y) {
    if (S.lowSpec) return;
    for (var i = 0; i < 7 && particles.length < 90; i++) {
      var pt = alloc();
      pt.kind = 'p'; pt.x = x; pt.y = y;
      pt.vx = U.rand(-140, 220); pt.vy = U.rand(-220, 60);
      pt.r = U.rand(2, 4.5); pt.life = U.rand(0.3, 0.55); pt.max = pt.life;
      pt.col = C.goldLight;
      particles.push(pt);
    }
  }

  /* ══════════════════════════════════════════════════════════
     10. HUD
     ══════════════════════════════════════════════════════════ */
  function paintHUD(force) {
    /* 프레임마다 호출되므로 객체 할당 없이 계산 (GC 압박 최소화) */
    var distM = Math.floor(S.distancePx / 12);
    var live  = distM + S.stars * PT_STAR + S.coins * PT_COIN +
                Math.floor(S.distancePx / 500 / 12) * PT_MILE;
    var h = S.hud;
    if (force || distM !== h.dist) {
      h.dist = distM;
      elDist.textContent = U.fmtNum(distM) + 'm';
    }
    if (force || S.stars !== h.stars) {
      h.stars = S.stars; U.bump(elStars, String(S.stars));
    }
    if (force || S.coins !== h.coins) {
      h.coins = S.coins; U.bump(elCoins, String(S.coins));
    }
    if (force || live !== h.score) {
      h.score = live;
      elScore.textContent = U.fmtNum(live);
    }
    if (force || S.lives !== h.lives) {
      h.lives = S.lives;
      var spans = elLives.children;
      for (var i = 0; i < spans.length; i++) {
        spans[i].classList.toggle('is-lost', i >= S.lives);
      }
      elLives.parentNode.classList.toggle('is-warning', S.lives <= 1);
    }
  }

  /* ══════════════════════════════════════════════════════════
     11. 배경 레이어 프리렌더
     ══════════════════════════════════════════════════════════ */
  function ridgeY(x, w, base, cfg) {
    var y = base, k = Math.PI * 2 / w, i;
    for (i = 0; i < cfg.length; i++) {
      y += Math.sin(x * k * cfg[i][0] + cfg[i][2]) * cfg[i][1];
    }
    return y;
  }

  function buildFarLayer() {
    var c = document.createElement('canvas');
    c.width = FAR_W * LAYER_S; c.height = FAR_H * LAYER_S;
    var g = c.getContext('2d');
    g.setTransform(LAYER_S, 0, 0, LAYER_S, 0, 0);

    var ridges = [
      { base: 118, cfg: [[1, 26, 0.4], [2, 14, 1.9], [4, 7, 3.1]], col: mix(C.blueLight, C.white, 0.62) },
      { base: 152, cfg: [[1, 22, 2.3], [3, 15, 0.7], [5, 6, 4.4]], col: mix(C.blueLight, C.white, 0.40) },
      { base: 188, cfg: [[2, 18, 1.1], [3, 10, 3.6], [6, 5, 2.2]], col: mix(C.blue, C.white, 0.52) }
    ];
    for (var r = 0; r < ridges.length; r++) {
      var R = ridges[r];
      g.beginPath();
      g.moveTo(0, FAR_H);
      for (var x = 0; x <= FAR_W; x += 8) g.lineTo(x, ridgeY(x, FAR_W, R.base, R.cfg));
      g.lineTo(FAR_W, FAR_H);
      g.closePath();
      g.fillStyle = R.col;
      g.fill();
      /* 능선 위 잔설/하이라이트 */
      if (r === 0) {
        g.globalAlpha = 0.5;
        g.strokeStyle = C.white; g.lineWidth = 2;
        g.beginPath();
        for (var x2 = 0; x2 <= FAR_W; x2 += 8) {
          var yy = ridgeY(x2, FAR_W, R.base, R.cfg);
          if (x2 === 0) g.moveTo(x2, yy); else g.lineTo(x2, yy);
        }
        g.stroke();
        g.globalAlpha = 1;
      }
    }
    farC = c;
  }

  function pine(g, x, baseY, h, col, colDark) {
    var w = h * 0.42;
    g.fillStyle = colDark;
    g.fillRect(x - 3, baseY - h * 0.22, 6, h * 0.22);
    g.fillStyle = col;
    for (var i = 0; i < 3; i++) {
      var t = i / 3;
      var yTop = baseY - h + h * 0.30 * i;
      var half = w * (0.62 + t * 0.38);
      g.beginPath();
      g.moveTo(x, yTop);
      g.lineTo(x + half, yTop + h * 0.40);
      g.lineTo(x - half, yTop + h * 0.40);
      g.closePath();
      g.fill();
    }
  }

  function buildMidLayer() {
    var c = document.createElement('canvas');
    c.width = MID_W * LAYER_S; c.height = MID_H * LAYER_S;
    var g = c.getContext('2d');
    g.setTransform(LAYER_S, 0, 0, LAYER_S, 0, 0);

    var WALL_TOP = MID_H - 96;            // 성곽 상단
    var pineCol = mix(C.blue, C.g900, 0.42);
    var pineDark = mix(C.g900, C.blue, 0.25);
    var stone = mix(C.g400, C.white, 0.30);
    var stoneDark = mix(C.g600, C.g900, 0.18);

    /* 소나무 숲 (성곽 뒤) — 주기 경계(0/1440) 근처는 비워 타일 이음새를 감춤 */
    var pines = [80, 150, 205, 300, 360, 520, 600, 660, 760, 840, 1090, 1160, 1240, 1330];
    for (var i = 0; i < pines.length; i++) {
      var hh = 70 + ((i * 37) % 46);
      pine(g, pines[i], WALL_TOP + 6, hh, pineCol, pineDark);
    }

    /* 수어장대 (2층 누각) */
    drawPavilion(g, 980, WALL_TOP + 4);

    /* 성문 (아치 + 단청 지붕) */
    drawGate(g, 420, WALL_TOP + 4);

    /* 성곽 벽 본체 */
    var grd = g.createLinearGradient(0, WALL_TOP, 0, MID_H);
    grd.addColorStop(0, stone);
    grd.addColorStop(1, stoneDark);
    g.fillStyle = grd;
    g.fillRect(0, WALL_TOP, MID_W, MID_H - WALL_TOP);

    /* 총안(여장) — 주기 60px → 1440 에서 정확히 반복 */
    g.fillStyle = stone;
    for (var x = 0; x < MID_W; x += 60) {
      g.fillRect(x, WALL_TOP - 22, 38, 22);
      g.fillStyle = stoneDark;
      g.fillRect(x + 12, WALL_TOP - 16, 12, 9);      // 총안 구멍
      g.fillStyle = stone;
    }
    /* 돌 줄눈 */
    g.strokeStyle = 'rgba(255,255,255,.28)';
    g.lineWidth = 1.5;
    for (var y = WALL_TOP + 16; y < MID_H; y += 22) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(MID_W, y); g.stroke();
    }
    g.strokeStyle = 'rgba(0,0,0,.10)';
    for (var yy = WALL_TOP + 16, row = 0; yy < MID_H; yy += 22, row++) {
      for (var xx = (row % 2) * 34; xx < MID_W; xx += 68) {
        g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy + 22); g.stroke();
      }
    }
    midC = c;
  }

  function drawGate(g, cx, baseY) {
    var w = 150, h = 96;
    var body = mix(C.g400, C.white, 0.18);
    g.fillStyle = body;
    U.roundRect(g, cx - w / 2, baseY - h, w, h, 6);
    g.fill();
    /* 아치 통로 */
    g.fillStyle = mix(C.g900, C.blue, 0.30);
    g.beginPath();
    g.moveTo(cx - 26, baseY);
    g.lineTo(cx - 26, baseY - 40);
    g.arc(cx, baseY - 40, 26, Math.PI, 0);
    g.lineTo(cx + 26, baseY);
    g.closePath();
    g.fill();
    /* 단청 지붕 */
    roofDancheong(g, cx, baseY - h, 96, 26);
  }

  function drawPavilion(g, cx, baseY) {
    var body = mix(C.g400, C.white, 0.22);
    /* 1층 */
    g.fillStyle = body;
    g.fillRect(cx - 58, baseY - 54, 116, 54);
    g.fillStyle = mix(C.red, C.g900, 0.35);
    for (var i = -2; i <= 2; i++) g.fillRect(cx + i * 24 - 4, baseY - 52, 8, 52);
    roofDancheong(g, cx, baseY - 54, 82, 22);
    /* 2층 */
    g.fillStyle = body;
    g.fillRect(cx - 40, baseY - 118, 80, 46);
    g.fillStyle = mix(C.red, C.g900, 0.35);
    for (var j = -1; j <= 1; j++) g.fillRect(cx + j * 26 - 4, baseY - 116, 8, 44);
    roofDancheong(g, cx, baseY - 118, 62, 20);
  }

  /* 단청 팔작지붕 */
  function roofDancheong(g, cx, y, half, h) {
    g.fillStyle = C.roofCol;
    g.beginPath();
    g.moveTo(cx - half - 12, y);
    g.quadraticCurveTo(cx - half * 0.5, y - h * 0.55, cx, y - h);
    g.quadraticCurveTo(cx + half * 0.5, y - h * 0.55, cx + half + 12, y);
    g.quadraticCurveTo(cx, y - h * 0.18, cx - half - 12, y);
    g.closePath();
    g.fill();
    /* 단청 띠 */
    g.fillStyle = C.gold;
    g.fillRect(cx - half - 6, y - 4, (half + 6) * 2, 4);
    g.fillStyle = C.roofBand;
    g.fillRect(cx - half - 6, y, (half + 6) * 2, 3);
  }

  /* ══════════════════════════════════════════════════════════
     12. 렌더
     ══════════════════════════════════════════════════════════ */
  function skyGradient() {
    var key = Math.round(S.dayT * 40);
    if (key === S.skyKey && S.skyGrad) return S.skyGrad;
    S.skyKey = key;
    var t = key / 40;
    var g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    g.addColorStop(0.00, mix('#7EC8F5', '#2F5E96', t));
    g.addColorStop(0.48, mix('#BFE4FF', '#F0954E', t));
    g.addColorStop(1.00, mix('#EAF6FF', '#FFD9A0', t));
    S.skyGrad = g;
    S.sunCol = mix('#FFF4C8', '#FF9A4D', t);
    return g;
  }

  var lastFrameTs = 0;
  function trackFps() {
    var now = performance.now();
    if (lastFrameTs) {
      var d = now - lastFrameTs;
      if (d > 0 && d < 500) { S.fpsAcc += d; S.fpsFrames++; }
    }
    lastFrameTs = now;
    if (S.fpsFrames >= 30) {
      var fps = 1000 / (S.fpsAcc / S.fpsFrames);
      S.fpsAcc = 0; S.fpsFrames = 0;
      if (fps < 40) {
        S.lowTimer += 0.5;
        if (S.lowTimer >= 3 && !S.lowSpec) S.lowSpec = true;   // 저사양 폴백: 원경 레이어 off
      } else {
        S.lowTimer = 0;
      }
    }
  }

  function render() {
    if (!S || !ctx) return;
    trackFps();
    paintHUD(false);

    /* 논리 좌표계 재설정 (DPR × 뷰스케일) */
    var sh = S.shake > 0 && !S.lowSpec ? S.shake : 0;
    var ox = sh ? U.rand(-5, 5) * sh : 0;
    var oy = sh ? U.rand(-4, 4) * sh : 0;
    ctx.setTransform(dpr * viewScale, 0, 0, dpr * viewScale, ox * dpr * viewScale, oy * dpr * viewScale);

    /* ── 하늘 ── */
    ctx.fillStyle = skyGradient();
    ctx.fillRect(-8, -8, LOGICAL_W + 16, GROUND_Y + 8);

    /* 해 / 노을 */
    var sunY = 90 + S.dayT * 210;
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = S.sunCol;
    ctx.beginPath(); ctx.arc(770, sunY, 34, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;

    drawClouds();

    /* ── 원경 (레이어 1) ── */
    if (farC && !S.lowSpec) {
      var fy = GROUND_Y - FAR_H + 34;
      var fo = S.farOff;
      ctx.globalAlpha = 0.92;
      ctx.drawImage(farC, -fo, fy, FAR_W, FAR_H);
      ctx.drawImage(farC, -fo + FAR_W, fy, FAR_W, FAR_H);
      ctx.globalAlpha = 1;
    }

    /* ── 중경 (레이어 2): 성곽 + 성문 + 수어장대 ── */
    if (midC) {
      var my = GROUND_Y - MID_H + 26;
      var mo = S.midOff;
      ctx.drawImage(midC, -mo, my, MID_W, MID_H);
      if (mo > MID_W - LOGICAL_W) ctx.drawImage(midC, -mo + MID_W, my, MID_W, MID_H);
    }

    drawSigns();
    drawGround();

    drawItems();
    drawObstacles();
    drawPlayer();
    drawParticles();

    /* ── 피격 플래시 ── */
    if (S.hurtFlash > 0) {
      ctx.globalAlpha = S.hurtFlash * 0.34;
      ctx.fillStyle = C.red;
      ctx.fillRect(-8, -8, LOGICAL_W + 16, LOGICAL_H + 16);
      ctx.globalAlpha = 1;
    }

    /* ── 속도 표시 (우상단 미니 게이지) ── */
    drawSpeedGauge();

    /* ── 일시정지 베일 ── */
    if (S.paused) {
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = C.g900;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
      ctx.globalAlpha = 1;
    }
  }

  /* 프레임마다 재생성하지 않도록 상수로 보관 (GC 압박 최소화) */
  var CLOUDS = [[60, 92, 1.0], [280, 62, 0.75], [520, 118, 1.15],
                [700, 70, 0.85], [880, 104, 0.95], [1080, 84, 0.7]];
  function drawClouds() {
    var base = CLOUDS;
    ctx.fillStyle = 'rgba(255,255,255,' + (0.55 + (1 - S.dayT) * 0.32) + ')';
    for (var i = 0; i < base.length; i++) {
      var x = base[i][0] - S.cloudOff;
      while (x < -180) x += 1200;
      if (x > LOGICAL_W + 180) continue;
      cloud(x, base[i][1], base[i][2]);
    }
  }
  function cloud(x, y, s) {
    ctx.beginPath();
    ctx.arc(x, y, 20 * s, 0, Math.PI * 2);
    ctx.arc(x + 24 * s, y - 10 * s, 26 * s, 0, Math.PI * 2);
    ctx.arc(x + 52 * s, y + 2 * s, 19 * s, 0, Math.PI * 2);
    ctx.arc(x + 26 * s, y + 12 * s, 22 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  var groundGrad = null;
  function drawGround() {
    var top = GROUND_Y;
    if (!groundGrad) {
      /* 그라디언트 좌표는 유저 공간(논리 960×540) 기준이라 리사이즈와 무관 → 1회만 생성 */
      groundGrad = ctx.createLinearGradient(0, top, 0, LOGICAL_H);
      groundGrad.addColorStop(0, mix(C.g300, C.white, 0.45));
      groundGrad.addColorStop(1, mix(C.g600, C.g900, 0.25));
    }
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, top, LOGICAL_W, LOGICAL_H - top);

    /* 상단 라인 */
    ctx.fillStyle = C.groundTop;
    ctx.fillRect(0, top - 3, LOGICAL_W, 5);

    /* 성곽 바닥 돌 타일 (주기 120) */
    var off = S.groundOff;
    ctx.strokeStyle = 'rgba(26,32,39,.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (var x = -off; x < LOGICAL_W + 120; x += 120) {
      ctx.moveTo(x, top + 4); ctx.lineTo(x, LOGICAL_H);
      ctx.moveTo(x + 60, top + 40); ctx.lineTo(x + 60, LOGICAL_H);
    }
    ctx.moveTo(0, top + 40); ctx.lineTo(LOGICAL_W, top + 40);
    ctx.moveTo(0, top + 80); ctx.lineTo(LOGICAL_W, top + 80);
    ctx.stroke();

    /* 풀·돌 디테일 (주기 240) */
    var off2 = (S.groundOff * 1) % 240;
    ctx.fillStyle = C.pebble;
    for (var x2 = -off2; x2 < LOGICAL_W + 240; x2 += 240) {
      ctx.beginPath(); ctx.ellipse(x2 + 40, top + 22, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x2 + 168, top + 58, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = C.grassCol;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (var x3 = -off2; x3 < LOGICAL_W + 240; x3 += 240) {
      grass(x3 + 96, top + 2);
      grass(x3 + 212, top + 4);
    }
    ctx.stroke();
  }
  function grass(x, y) {
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 5, y - 9, x - 9, y - 13);
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 1, y - 10, x, y - 16);
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 6, y - 8, x + 10, y - 12);
  }

  function drawSigns() {
    for (var i = 0; i < signs.length; i++) {
      var s2 = signs[i];
      if (s2.x < -120 || s2.x > LOGICAL_W + 120) continue;
      var x = s2.x, base = GROUND_Y - 2;
      ctx.fillStyle = C.signPost;
      ctx.fillRect(x - 4, base - 132, 8, 132);
      ctx.fillStyle = C.gold;
      U.roundRect(ctx, x - 58, base - 178, 116, 48, 8);
      ctx.fill();
      ctx.strokeStyle = C.goldDark; ctx.lineWidth = 3;
      U.roundRect(ctx, x - 58, base - 178, 116, 48, 8);
      ctx.stroke();
      ctx.fillStyle = C.onGold;
      ctx.textAlign = 'center';
      ctx.font = '700 19px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.fillText(s2.label, x, base - 156);
      ctx.font = '600 13px system-ui, -apple-system, "Malgun Gothic", sans-serif';
      ctx.fillText(Math.round(s2.meter) + 'm', x, base - 139);
      ctx.textAlign = 'left';
    }
  }

  function drawObstacles() {
    for (var i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      if (o.x > LOGICAL_W + 60 || o.x + o.w < -60) continue;
      var b = obstacleBottom(o);
      var y = GROUND_Y - b - o.h;
      if (o.type === 'rock')      drawRock(o.x, y, o.w, o.h);
      else if (o.type === 'cart') drawCart(o.x, y, o.w, o.h);
      else if (o.type === 'arch') drawArch(o.x, y, o.w, o.h);
      else                        drawBird(o.x, y, o.w, o.h, o.wing);
    }
  }

  function drawRock(x, y, w, h) {
    ctx.fillStyle = 'rgba(26,32,39,.18)';
    ctx.beginPath(); ctx.ellipse(x + w / 2, GROUND_Y + 3, w * 0.62, 6, 0, 0, Math.PI * 2); ctx.fill();
    var cols = C.rockCols;
    var hs = [h * 0.40, h * 0.32, h * 0.28];
    var yy = y + h;
    for (var i = 0; i < 3; i++) {
      var bw = w * (i === 1 ? 0.86 : 1.0);
      var bx = x + (w - bw) / 2 + (i === 1 ? 4 : 0);
      yy -= hs[i];
      ctx.fillStyle = cols[i];
      U.roundRect(ctx, bx, yy, bw, hs[i] + 2, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.24)';
      ctx.fillRect(bx + 4, yy + 3, bw - 12, 2.5);
    }
  }

  function drawCart(x, y, w, h) {
    ctx.fillStyle = 'rgba(26,32,39,.18)';
    ctx.beginPath(); ctx.ellipse(x + w / 2, GROUND_Y + 3, w * 0.55, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.wood;
    U.roundRect(ctx, x, y + 4, w, h - 14, 5); ctx.fill();
    ctx.fillStyle = C.woodLite;
    for (var i = 0; i < 4; i++) ctx.fillRect(x + 5 + i * (w - 10) / 4, y + 8, (w - 10) / 4 - 4, h - 22);
    /* 짐 (골드 자루) */
    ctx.fillStyle = C.goldLight;
    U.roundRect(ctx, x + 12, y + 2, w - 24, 15, 7); ctx.fill();
    /* 바퀴 */
    ctx.fillStyle = C.wheel;
    for (var k = 0; k < 2; k++) {
      var wx = x + 16 + k * (w - 32);
      ctx.beginPath(); ctx.arc(wx, y + h - 8, 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = C.g300; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(wx, y + h - 8, 5, 0, Math.PI * 2); ctx.stroke();
    }
  }

  function drawArch(x, y, w, h) {
    /* 기둥 2개 + 단청 처마 (지면 위 44px 띄움) */
    var top = y, bottom = y + h;
    ctx.fillStyle = C.stoneLite;
    ctx.fillRect(x + 2, top + 14, 12, h - 14);
    ctx.fillRect(x + w - 14, top + 14, 12, h - 14);
    /* 아치 안쪽 */
    ctx.fillStyle = C.archIn;
    ctx.beginPath();
    ctx.moveTo(x + 14, bottom);
    ctx.lineTo(x + 14, top + 26);
    ctx.arc(x + w / 2, top + 26, w / 2 - 14, Math.PI, 0);
    ctx.lineTo(x + w - 14, bottom);
    ctx.closePath();
    ctx.fill();
    /* 처마 */
    roofDancheong(ctx, x + w / 2, top + 14, w / 2 + 6, 18);
    /* 경고 표시 (슬라이드) */
    ctx.fillStyle = C.red;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, bottom + 14);
    ctx.lineTo(x + w / 2 - 8, bottom + 4);
    ctx.lineTo(x + w / 2 + 8, bottom + 4);
    ctx.closePath();
    ctx.fill();
  }

  function drawBird(x, y, w, h, wing) {
    var cx = x + w / 2, cy = y + h / 2;
    var flap = Math.sin(wing) * 0.9;
    /* 몸통(까치: 검정 + 흰 배) */
    ctx.fillStyle = C.birdBody;
    ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.38, h * 0.32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.white;
    ctx.beginPath(); ctx.ellipse(cx + 2, cy + 4, w * 0.22, h * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    /* 꼬리 */
    ctx.fillStyle = C.birdBody;
    ctx.beginPath();
    ctx.moveTo(cx + w * 0.3, cy);
    ctx.lineTo(cx + w * 0.62, cy - 6 + flap * 3);
    ctx.lineTo(cx + w * 0.58, cy + 6);
    ctx.closePath(); ctx.fill();
    /* 날개 */
    ctx.beginPath();
    ctx.moveTo(cx - 2, cy - 2);
    ctx.quadraticCurveTo(cx - 12, cy - 16 - flap * 9, cx - w * 0.5, cy - 6 - flap * 12);
    ctx.quadraticCurveTo(cx - 14, cy + 2, cx - 2, cy + 4);
    ctx.closePath(); ctx.fill();
    /* 부리 */
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.36, cy - 1);
    ctx.lineTo(cx - w * 0.52, cy + 2);
    ctx.lineTo(cx - w * 0.36, cy + 4);
    ctx.closePath(); ctx.fill();
    /* 눈 */
    ctx.fillStyle = C.white;
    ctx.beginPath(); ctx.arc(cx - w * 0.2, cy - 3, 2.4, 0, Math.PI * 2); ctx.fill();
  }

  function drawItems() {
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.x < -40 || it.x > LOGICAL_W + 40) continue;
      var bob = Math.sin(it.phase) * 4;
      if (it.type === 'star') drawStar(it.x, it.y + bob, it.r);
      else if (it.type === 'coin') drawCoin(it.x, it.y + bob, it.r, it.phase);
      else drawHeart(it.x, it.y + bob, it.r);
    }
  }

  function drawStar(cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = C.goldLight;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    for (var i = 0; i < 5; i++) {
      var a1 = -Math.PI / 2 + i * Math.PI * 2 / 5;
      var a2 = a1 + Math.PI / 5;
      ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
      ctx.lineTo(Math.cos(a2) * r * 0.46, Math.sin(a2) * r * 0.46);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = C.goldDark; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }

  function drawCoin(cx, cy, r, phase) {
    var sx = Math.abs(Math.cos(phase * 1.6));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(Math.max(0.18, sx), 1);
    ctx.fillStyle = C.gold;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.goldDark; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = C.onGold;
    ctx.textAlign = 'center';
    ctx.font = '800 15px system-ui, -apple-system, sans-serif';
    ctx.fillText('S', 0, 5);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function drawHeart(cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = C.red;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.85);
    ctx.bezierCurveTo(-r * 1.35, -r * 0.15, -r * 0.5, -r * 1.2, 0, -r * 0.4);
    ctx.bezierCurveTo(r * 0.5, -r * 1.2, r * 1.35, -r * 0.15, 0, r * 0.85);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.4, r * 0.2, r * 0.3, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* ── 성나미 (캔버스 2D path 직접 렌더) ── */
  function drawPlayer() {
    var p = S.player;
    var blink = (p.invT > 0 && Math.floor(performance.now() / 80) % 2 === 0);
    var alpha = blink ? 0.35 : 1;

    /* 그림자 */
    var h = GROUND_Y - p.y;
    var sc = U.clamp(1 - h / 260, 0.35, 1);
    ctx.globalAlpha = 0.22 * sc;
    ctx.fillStyle = C.g900;
    ctx.beginPath();
    ctx.ellipse(PLAYER_X + 23, GROUND_Y + 4, 26 * sc, 7 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.globalAlpha = alpha;

    if (p.sliding) drawNamiSlide(PLAYER_X + 23, p.y);
    else if (!p.onGround) drawNamiJump(PLAYER_X + 23, p.y, p.vy);
    else drawNamiRun(PLAYER_X + 23, p.y, p.runPhase, p.squash);

    ctx.restore();
  }

  function namiBody(cx, cy, rx, ry) {
    ctx.fillStyle = C.white;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  function namiCrown(cx, topY, scale) {
    var w = 45 * scale, h = 40 * scale;
    /* 둥근 노란 후드 */
    ctx.fillStyle = C.goldLight;
    ctx.beginPath();
    ctx.ellipse(cx, topY + h * 0.45, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
    /* 얼굴 창 */
    ctx.fillStyle = C.white;
    ctx.beginPath();
    ctx.ellipse(cx, topY + h * 0.52, w * 0.34, h * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    /* 정수리 세로 3줄 */
    ctx.fillStyle = C.goldDark;
    for (var i = -1; i <= 1; i++) {
      U.roundRect(ctx, cx + i * 6 * scale - 2 * scale, topY - 1, 4 * scale, 11 * scale, 2 * scale);
      ctx.fill();
    }
    /* 케이프와 별 브로치 */
    ctx.fillStyle = C.goldLight; ctx.strokeStyle = C.outline; ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(cx, topY + h * 0.82); ctx.lineTo(cx - 17 * scale, topY + h * 0.72);
    ctx.lineTo(cx - 14 * scale, topY + h * 1.08); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, topY + h * 0.82); ctx.lineTo(cx + 17 * scale, topY + h * 0.72);
    ctx.lineTo(cx + 14 * scale, topY + h * 1.08); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.goldDark;
    ctx.beginPath(); ctx.arc(cx, topY + h * 0.82, 3.5 * scale, 0, Math.PI * 2); ctx.fill();
  }

  function namiFace(cx, cy, mouthOpen) {
    ctx.fillStyle = C.g900;
    ctx.beginPath(); ctx.arc(cx - 7, cy, 2.9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 7, cy, 2.9, 0, Math.PI * 2); ctx.fill();
    /* 볼 */
    ctx.fillStyle = 'rgba(255,140,160,.45)';
    ctx.beginPath(); ctx.ellipse(cx - 13, cy + 6, 4.2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 13, cy + 6, 4.2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
    /* 입 */
    ctx.strokeStyle = C.g900; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    if (mouthOpen) {
      ctx.arc(cx, cy + 7, 4.5, 0, Math.PI);
    } else {
      ctx.moveTo(cx - 4, cy + 8); ctx.quadraticCurveTo(cx, cy + 12, cx + 4, cy + 8);
    }
    ctx.stroke();
  }

  function namiHand(x, y, r) {
    ctx.fillStyle = C.white;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.outline; ctx.lineWidth = 2; ctx.stroke();
  }

  function namiLeg(x, topY, len, angle) {
    ctx.save();
    ctx.translate(x, topY);
    ctx.rotate(angle);
    ctx.fillStyle = C.legCol;
    U.roundRect(ctx, -4.5, 0, 9, len, 4.5);
    ctx.fill();
    ctx.fillStyle = C.white;
    U.roundRect(ctx, -6, len - 5, 13, 6, 3);
    ctx.fill();
    ctx.restore();
  }

  function drawNamiRun(cx, feetY, phase, squash) {
    var sq = U.clamp(squash, -0.3, 0.35);
    var ry = 23 * (1 - sq * 0.5), rx = 21 * (1 + sq * 0.35);
    var bob = Math.sin(phase * 2) * 2.2;
    var bodyCy = feetY - 16 - ry + bob;

    var sw = Math.sin(phase);
    namiLeg(cx - 8, feetY - 20 + bob, 20, sw * 0.7);
    namiLeg(cx + 8, feetY - 20 + bob, 20, -sw * 0.7);

    namiBody(cx, bodyCy, rx, ry);
    namiCrown(cx, bodyCy - ry + 2, 1);
    namiFace(cx, bodyCy - 2, true);
    namiHand(cx - rx - 4, bodyCy + 6 - sw * 7, 7);
    namiHand(cx + rx + 4, bodyCy + 6 + sw * 7, 7);
  }

  function drawNamiJump(cx, feetY, vy) {
    var up = vy < 0;
    var ry = 23 * (up ? 1.1 : 0.94), rx = 21 * (up ? 0.94 : 1.08);
    var bodyCy = feetY - 16 - ry;

    namiLeg(cx - 8, feetY - 22, 17, up ? -0.85 : 0.35);
    namiLeg(cx + 8, feetY - 22, 17, up ? -0.45 : 0.75);

    namiBody(cx, bodyCy, rx, ry);
    namiCrown(cx, bodyCy - ry + 2, 1);
    namiFace(cx, bodyCy - 2, true);
    namiHand(cx - rx - 6, bodyCy - (up ? 14 : 2), 7);
    namiHand(cx + rx + 6, bodyCy - (up ? 14 : 2), 7);
  }

  function drawNamiSlide(cx, feetY) {
    var cyc = feetY - 17;
    /* 스피드 라인 */
    ctx.strokeStyle = 'rgba(0,91,172,.35)';
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    for (var i = 0; i < 3; i++) {
      var ly = feetY - 8 - i * 10;
      ctx.moveTo(cx - 34 - i * 8, ly); ctx.lineTo(cx - 54 - i * 12, ly);
    }
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cyc);
    ctx.rotate(-0.20);
    namiBody(0, 0, 28, 15);
    ctx.restore();

    /* 슬라이드 중 왕관이 아치(지면 위 44px)에 시각적으로 걸리지 않도록 낮게 */
    namiCrown(cx - 8, cyc - 13, 0.7);
    namiFace(cx + 4, cyc - 2, false);
    /* 앞으로 뻗은 다리 */
    ctx.save();
    ctx.translate(cx + 22, cyc + 6);
    ctx.rotate(1.35);
    ctx.fillStyle = C.legCol;
    U.roundRect(ctx, -4.5, 0, 9, 18, 4.5); ctx.fill();
    ctx.fillStyle = C.gold;
    U.roundRect(ctx, -6, 13, 13, 6, 3); ctx.fill();
    ctx.restore();
    namiHand(cx - 22, cyc + 8, 6.5);
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var pt = particles[i];
      ctx.globalAlpha = U.clamp(pt.life / pt.max, 0, 1) * 0.85;
      ctx.fillStyle = pt.col;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSpeedGauge() {
    var t = (S.speed - SPEED_BASE) / SPEED_ADD_MAX;
    var x = LOGICAL_W - 168, y = 22, w = 146, h = 12;
    ctx.fillStyle = 'rgba(255,255,255,.72)';
    U.roundRect(ctx, x - 8, y - 16, w + 16, h + 26, 10); ctx.fill();
    ctx.fillStyle = C.g600;
    ctx.font = '700 11px system-ui, -apple-system, sans-serif';
    ctx.fillText('속도', x, y - 4);
    ctx.fillStyle = C.g200;
    U.roundRect(ctx, x, y + 2, w, h, 6); ctx.fill();
    ctx.fillStyle = t > 0.85 ? C.red : C.gold;
    U.roundRect(ctx, x, y + 2, Math.max(6, w * U.clamp(t, 0, 1)), h, 6); ctx.fill();
  }

  /* ══════════════════════════════════════════════════════════
     13. 리사이즈 (상태 유지)
     ══════════════════════════════════════════════════════════ */
  var resizeTimer = 0;
  function applySize() {
    if (!canvas || !stage) return;
    var avail = stage.clientWidth || canvas.parentNode.clientWidth || LOGICAL_W;
    var cssW = U.clamp(avail, 280, LOGICAL_W);
    var cssH = cssW * LOGICAL_H / LOGICAL_W;
    var maxH = Math.max(200, window.innerHeight * 0.66);
    if (cssH > maxH) { cssH = maxH; cssW = cssH * LOGICAL_W / LOGICAL_H; }
    cssW = Math.round(cssW); cssH = Math.round(cssW * LOGICAL_H / LOGICAL_W);

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx = U.fitCanvas(canvas, cssW, cssH);        // DPR 대응 (CSS 픽셀 좌표계)
    viewScale = cssW / LOGICAL_W;                 // → 논리 960×540 좌표계로 재스케일
    /* fitCanvas 가 넣은 인라인 height 는 CSS(height:auto !important)가 무시 →
       폭이 줄어도 16:9 가 깨지지 않는다. 게임 상태는 논리좌표라 리사이즈에 무관. */
    groundGrad = null;
    if (S) { S.skyKey = -1; S.skyGrad = null; }
    if (!S || !S.running) render();
  }
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(applySize, 120);
  }

  /* ══════════════════════════════════════════════════════════
     14. 부팅
     ══════════════════════════════════════════════════════════ */
  function boot() {
    SNM.ui.mountHeader('../..', '남한산성 성곽 달리기', true);
    readPalette();

    stage      = U.$('#stage');
    canvas     = U.$('#runCanvas');
    elLives    = U.$('#hudLives');
    elDist     = U.$('#hudDist');
    elStars    = U.$('#hudStars');
    elCoins    = U.$('#hudCoins');
    elScore    = U.$('#hudScore');
    elHint     = U.$('#hint');
    btnJump    = U.$('#btnJump');
    btnSlide   = U.$('#btnSlide');
    btnPause   = U.$('#btnPause');
    btnTapMode = U.$('#btnTapMode');
    btnStart   = U.$('#btnStart');
    btnResume  = U.$('#btnResume');
    startOverlay = U.$('#startOverlay');
    pauseOverlay = U.$('#pauseOverlay');

    tapMode = SNM.store.getSetting('runnerTapMode') || 'half';
    if (tapMode !== 'half' && tapMode !== 'tap') tapMode = 'half';
    paintTapMode();

    SNM.mascot.mount(U.$('#startMascot'), 'default', 120, { idle: true, label: '성나미' });

    buildFarLayer();
    buildMidLayer();

    S = newState();                 // 시작 전 프리뷰용 상태
    decidePending();
    applySize();
    render();

    bindInput();

    if (window.ResizeObserver) {
      var ro = new ResizeObserver(onResize);
      ro.observe(stage);
    }
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
