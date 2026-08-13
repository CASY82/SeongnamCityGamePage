/* ============================================================
   🚁 pangyo-drone — 판교 드론 배송
   - 왕복 드론에서 3회 투하 / 착지점은 투하 순간 해석적으로 확정
   - 낙하 0.800초는 물리 판정 구간 → reduce-motion 에서도 단축 금지
   - 캔버스 논리 좌표 640×560, DPR 대응은 U.fitCanvas 가 처리
   ============================================================ */
(function () {
  'use strict';

  var U = SNM.util;

  /* ───────────────────────── 상수 ───────────────────────── */

  var GAME_ID = 'pangyo-drone';

  var W = 640, H = 560;
  var DRONE_Y = 70, PAD_Y = 520;
  var GRAVITY = 1406;                                        // px/s²
  var FALL_T  = Math.sqrt(2 * (PAD_Y - DRONE_Y) / GRAVITY);  // = 0.800초
  var X_MIN = 60, X_MAX = 580;
  var AUTO_DROP_MS = 3000;                                   // 자동 투하 (15초 룰 보증)
  var FEEDBACK_MS  = 300;
  var GOAL = 4400;                                           // 최상위 등급 컷

  var ROUNDS = [
    { speed: 180, padX: 320, padW: 200, wind: 0,    roof: '판교 스타트업 캠퍼스 옥상' },
    { speed: 260, padX: 200, padW: 160, wind: 0,    roof: '판교역 광장 배송 데크' },
    { speed: 340, padX: 440, padW: 120, wind: null, roof: '제2테크노밸리 물류 허브' }   // null = 시작 시 추첨
  ];

  var GRADES = [
    { min: 4400, label: '판교 드론 마스터' },
    { min: 2800, label: '정밀 항법사' },
    { min: 1200, label: '판교 배송기사' },
    { min: 0,    label: '드론 수습생' }
  ];

  /* 캔버스 렌더용 색 상수 — 값은 css/tokens.css 와 동일하게 유지할 것 */
  var C = {
    skyTop:   '#BFE4FF',   // --g-sky
    skyMid:   '#E8F5FF',
    skyBot:   '#FFF6E3',
    gold:     '#F6AB00',   // --sn-gold
    goldL:    '#FFD466',   // --sn-gold-light
    goldD:    '#C98A00',   // --sn-gold-dark
    onGold:   '#2A1C00',   // --c-on-gold
    blue:     '#005BAC',   // --sn-blue
    blueD:    '#00417A',   // --sn-blue-dark
    blueL:    '#4D96D6',   // --sn-blue-light
    red:      '#DF003C',   // --sn-red
    white:    '#FFFFFF',
    g100:     '#EFF2F6',
    g200:     '#E1E6ED',
    g300:     '#C8D0DA',
    g400:     '#9AA6B4',
    g600:     '#5C6774',
    g800:     '#2E3742',
    g900:     '#1A2027'
  };

  /* 판교 스카이라인 실루엣 (정적) — [x, top, w] · 바닥은 옥상 데크에 가려진다 */
  var SKYLINE = [
    [-6, 372, 62], [62, 336, 54], [122, 396, 48], [174, 318, 66],
    [244, 380, 52], [300, 344, 58], [362, 400, 50], [416, 330, 64],
    [484, 372, 56], [544, 350, 60], [606, 392, 46]
  ];

  function gradeOf(score) {
    for (var i = 0; i < GRADES.length; i++) {
      if (score >= GRADES[i].min) return GRADES[i].label;
    }
    return GRADES[GRADES.length - 1].label;
  }

  /* ───────────────────────── DOM ───────────────────────── */

  var elStage, elWrap, cv, ctx;
  var elDrop, elScore, elBull, elWind, elWindItem, elLive, elHint;
  var elStart, elStartBtn, elDropBtn;

  /* ───────────────────────── 상태 ───────────────────────── */

  var st = null;
  var gameLoop = null;
  var ended = false;              // gameOver 중복 방지 플래그
  var scale = 1;
  var liveAt = 0;                 // aria-live 1초 throttle

  function freshState() {
    return {
      phase: 'IDLE',              // IDLE | AIM | FALL | FEEDBACK | DONE
      i: 0,
      speed: ROUNDS[0].speed,
      padX: ROUNDS[0].padX,
      padW: ROUNDS[0].padW,
      halfPad: ROUNDS[0].padW / 2,
      wind: 0,
      roof: ROUNDS[0].roof,
      droneX: X_MIN,
      dir: 1,
      aimLeft: AUTO_DROP_MS,
      paused: false,
      fallT: 0,
      fbT: 0,
      dropX: 0, boxVx: 0, landX: 0,
      cur: null,
      drops: [],
      trails: [],                 // [{dropX, boxVx}] — 학습용 잔상 궤적
      total: 0,
      bullseyes: 0,
      propT: 0, propFrame: 0
    };
  }

  /* ───────────────────── 캔버스 크기 대응 ───────────────────── */

  function fit() {
    var avail = elWrap ? elWrap.clientWidth : W;
    var cssW  = Math.max(240, Math.min(W, Math.floor(avail || W)));
    var cssH  = Math.round(cssW * H / W);
    ctx   = U.fitCanvas(cv, cssW, cssH);
    scale = cssW / W;
    ctx.scale(scale, scale);       // 이후 모든 그리기는 논리 좌표 640×560 기준
    draw();
  }

  /* ───────────────────────── 그리기 ───────────────────────── */

  function drawSky() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, C.skyTop);
    g.addColorStop(0.7, C.skyMid);
    g.addColorStop(1, C.skyBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 해 + 구름 (정적)
    ctx.fillStyle = C.goldL;
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(92, 78, 26, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = C.white;
    cloud(210, 132, 1);
    cloud(470, 168, 0.8);
    ctx.globalAlpha = 1;
  }

  function cloud(x, y, k) {
    ctx.beginPath();
    ctx.arc(x, y, 20 * k, 0, Math.PI * 2);
    ctx.arc(x + 24 * k, y + 6 * k, 15 * k, 0, Math.PI * 2);
    ctx.arc(x - 24 * k, y + 7 * k, 13 * k, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSkyline() {
    var i, r, c;
    for (i = 0; i < SKYLINE.length; i++) {
      var b = SKYLINE[i], x = b[0], top = b[1], w = b[2], h = PAD_Y + 8 - top;
      ctx.fillStyle = (i % 2) ? C.blueD : C.blue;
      U.roundRect(ctx, x, top, w, h, 5);
      ctx.fill();
      ctx.fillStyle = C.blueL;
      U.roundRect(ctx, x, top, w, 5, 2.5);
      ctx.fill();

      var cols = Math.max(1, Math.floor((w - 8) / 15));
      var rows = Math.max(1, Math.floor((h - 18) / 18));
      for (r = 0; r < rows; r++) {
        for (c = 0; c < cols; c++) {
          var lit = ((r * 7 + c * 3 + i * 5) % 4) !== 0;
          ctx.fillStyle = lit ? C.goldL : C.g800;
          ctx.globalAlpha = lit ? 0.9 : 0.5;
          U.roundRect(ctx, x + 7 + c * 15, top + 13 + r * 18, 8, 10, 1.5);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  /** 배송지 옥상 데크 + 라벨 */
  function drawRooftop() {
    ctx.fillStyle = C.g800;
    U.roundRect(ctx, 24, PAD_Y + 16, W - 48, H - PAD_Y - 16, 10);
    ctx.fill();
    ctx.fillStyle = C.g600;
    ctx.fillRect(24, PAD_Y + 16, W - 48, 4);

    ctx.fillStyle = C.white;
    ctx.font = '600 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.92;
    ctx.fillText('▓ ' + st.roof + ' ▓', W / 2, PAD_Y + 38);
    ctx.globalAlpha = 1;
  }

  /** 착륙 패드 — 색 + 중앙 십자 마커 + 폭 눈금 (색맹 대응) */
  function drawPad() {
    var x0 = st.padX - st.halfPad, padH = 16;

    // 안착 글로우
    if (st.phase === 'FEEDBACK' && st.cur && st.cur.onPad) {
      var k = 1 - (st.fbT / (FEEDBACK_MS / 1000));
      ctx.globalAlpha = Math.max(0, k) * 0.55;
      ctx.fillStyle = C.gold;
      U.roundRect(ctx, x0 - 12, PAD_Y - 12, st.padW + 24, padH + 24, 14);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = C.g900;
    U.roundRect(ctx, x0, PAD_Y, st.padW, padH, 6);
    ctx.fill();

    // 골드 스트라이프
    ctx.save();
    U.roundRect(ctx, x0, PAD_Y, st.padW, padH, 6);
    ctx.clip();
    ctx.fillStyle = C.gold;
    ctx.globalAlpha = 0.85;
    for (var sx = x0 - padH; sx < x0 + st.padW; sx += 18) {
      ctx.beginPath();
      ctx.moveTo(sx, PAD_Y + padH);
      ctx.lineTo(sx + padH, PAD_Y);
      ctx.lineTo(sx + padH + 7, PAD_Y);
      ctx.lineTo(sx + 7, PAD_Y + padH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // 폭 눈금 5개
    ctx.strokeStyle = C.white;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.9;
    var f = [-1, -0.5, 0, 0.5, 1], i;
    for (i = 0; i < f.length; i++) {
      var tx = st.padX + f[i] * st.halfPad;
      ctx.beginPath();
      ctx.moveTo(tx, PAD_Y);
      ctx.lineTo(tx, PAD_Y + (f[i] === 0 ? padH : 6));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // 중앙 십자 마커
    ctx.strokeStyle = C.white;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(st.padX, PAD_Y - 14);
    ctx.lineTo(st.padX, PAD_Y - 2);
    ctx.moveTo(st.padX - 10, PAD_Y - 8);
    ctx.lineTo(st.padX + 10, PAD_Y - 8);
    ctx.stroke();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(st.padX, PAD_Y - 8, 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  /** 낙하 궤적 — 확정된 boxVx 로 포물선을 샘플링 */
  function drawTrail(dropX, boxVx, alpha, upTo) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = C.g600;
    ctx.lineWidth = 2;
    if (ctx.setLineDash) ctx.setLineDash([3, 5]);
    ctx.beginPath();
    var steps = 24, i, t;
    for (i = 0; i <= steps; i++) {
      t = (upTo != null ? upTo : FALL_T) * (i / steps);
      var bx = dropX + boxVx * t;
      var by = DRONE_Y + 0.5 * GRAVITY * t * t;
      if (i === 0) ctx.moveTo(bx, by); else ctx.lineTo(bx, by);
    }
    ctx.stroke();
    if (ctx.setLineDash) ctx.setLineDash([]);
    ctx.restore();
  }

  function drawDrone() {
    var x = st.droneX, y = DRONE_Y;
    var tilt = (st.phase === 'AIM') ? st.dir * 8 * Math.PI / 180 : 0;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);

    // 프로펠러 암 + 블레이드 (2프레임 토글)
    ctx.strokeStyle = C.g800;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-26, -4); ctx.lineTo(-14, -2);
    ctx.moveTo(26, -4);  ctx.lineTo(14, -2);
    ctx.stroke();

    var bw = st.propFrame ? 15 : 6;
    ctx.fillStyle = C.g600;
    ctx.globalAlpha = 0.9;
    U.roundRect(ctx, -32 - bw / 2 + 6, -12, bw + 12, 4, 2); ctx.fill();
    U.roundRect(ctx, 20 - bw / 2 + 6, -12, bw + 12, 4, 2);  ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.g800;
    U.roundRect(ctx, -28, -10, 6, 8, 2); ctx.fill();
    U.roundRect(ctx, 22, -10, 6, 8, 2);  ctx.fill();

    // 바디
    ctx.fillStyle = C.blue;
    U.roundRect(ctx, -18, -8, 36, 18, 7);
    ctx.fill();
    ctx.fillStyle = C.goldL;
    U.roundRect(ctx, -13, -5, 26, 6, 3);
    ctx.fill();

    // 그래플러
    ctx.strokeStyle = C.g800;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-7, 10); ctx.lineTo(-9, 15);
    ctx.moveTo(7, 10);  ctx.lineTo(9, 15);
    ctx.stroke();

    // 진행 방향 표시 (색 외 형태 단서)
    ctx.fillStyle = C.red;
    ctx.beginPath();
    ctx.moveTo(st.dir * 24, 1);
    ctx.lineTo(st.dir * 15, -3);
    ctx.lineTo(st.dir * 15, 5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawBox(bx, by, rotDeg) {
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(rotDeg * Math.PI / 180);
    ctx.fillStyle = C.goldD;
    U.roundRect(ctx, -14, -14, 28, 28, 4);
    ctx.fill();
    ctx.fillStyle = C.goldL;
    U.roundRect(ctx, -12, -12, 24, 24, 3);
    ctx.fill();
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -12); ctx.lineTo(0, 12);
    ctx.moveTo(-12, 0); ctx.lineTo(12, 0);
    ctx.stroke();
    ctx.fillStyle = C.onGold;
    ctx.font = '700 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SN', 0, -6);
    ctx.restore();
  }

  /** 착탄 링 + 먼지 — reduce-motion 에서는 생략 */
  function drawImpact() {
    if (U.reduceMotion() || !st.cur) return;
    var k = U.clamp(st.fbT / (FEEDBACK_MS / 1000), 0, 1);
    var x = st.landX, y = PAD_Y;
    ctx.save();
    ctx.globalAlpha = (1 - k) * 0.9;
    ctx.strokeStyle = st.cur.onPad ? C.gold : C.g400;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 8 + k * 34, 0, Math.PI * 2);
    ctx.stroke();
    var d, dx;
    for (d = 0; d < 4; d++) {
      dx = (d < 2 ? -1 : 1) * (10 + k * 26) * (d % 2 ? 0.6 : 1);
      ctx.beginPath();
      ctx.arc(x + dx, y - 4 - k * 12, 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** 풍향계 — 값은 라운드 시작 시 확정되어 투하 전에 노출된다 */
  function drawWindVane() {
    var x = W - 62, y = 46;
    ctx.save();
    ctx.fillStyle = C.white;
    ctx.globalAlpha = 0.92;
    U.roundRect(ctx, x - 44, y - 22, 92, 44, 12);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = C.g200;
    ctx.lineWidth = 2;
    U.roundRect(ctx, x - 44, y - 22, 92, 44, 12);
    ctx.stroke();

    ctx.fillStyle = st.wind ? C.blue : C.g400;
    ctx.font = '800 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (!st.wind) {
      ctx.fillText('🌬 없음', x, y);
    } else {
      var dir = st.wind > 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(x - 30 * dir, y);
      ctx.lineTo(x + 6 * dir, y);
      ctx.strokeStyle = C.blue;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 18 * dir, y);
      ctx.lineTo(x + 2 * dir, y - 9);
      ctx.lineTo(x + 2 * dir, y + 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillText(String(Math.abs(st.wind)), x - 18 * dir, y - 1);
    }
    ctx.restore();
  }

  /** 자동 투하까지 남은 시간 게이지 */
  function drawAimBar() {
    if (st.phase !== 'AIM') return;
    var w = 200, x = (W - w) / 2, y = 24;
    var p = U.clamp(st.aimLeft / AUTO_DROP_MS, 0, 1);
    ctx.fillStyle = C.white;
    ctx.globalAlpha = 0.8;
    U.roundRect(ctx, x, y, w, 10, 5); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = (st.aimLeft <= 1000) ? C.red : C.gold;
    U.roundRect(ctx, x + 1, y + 1, Math.max(2, (w - 2) * p), 8, 4);
    ctx.fill();
  }

  function draw() {
    if (!ctx || !st) return;
    ctx.clearRect(0, 0, W, H);
    drawSky();
    drawSkyline();
    drawRooftop();
    drawPad();

    // 이전 투하 잔상 궤적 (선행거리 학습 장치)
    var i;
    for (i = 0; i < st.trails.length; i++) {
      drawTrail(st.trails[i].dropX, st.trails[i].boxVx, 0.3);
    }

    if (st.phase === 'FALL') {
      drawTrail(st.dropX, st.boxVx, 0.75, st.fallT);
      var bx = st.dropX + st.boxVx * st.fallT;
      var by = DRONE_Y + 0.5 * GRAVITY * st.fallT * st.fallT;
      drawBox(bx, by, U.reduceMotion() ? 0 : (st.fallT / FALL_T) * 12);
    }
    if (st.phase === 'FEEDBACK') {
      drawTrail(st.dropX, st.boxVx, 0.75);
      drawBox(st.landX, PAD_Y - 8, 0);
      drawImpact();
    }

    drawDrone();
    drawWindVane();
    drawAimBar();
  }

  /* ───────────────────────── HUD ───────────────────────── */

  function renderHUD() {
    elDrop.textContent = Math.min(st.i + 1, ROUNDS.length) + '/' + ROUNDS.length;
    U.bump(elScore, U.fmtNum(st.total));
    elBull.textContent = st.bullseyes + '회';
    if (st.wind) {
      elWind.textContent = (st.wind > 0 ? '→ ' : '← ') + Math.abs(st.wind);
      elWindItem.classList.add('is-wind');
    } else {
      elWind.textContent = '없음';
      elWindItem.classList.remove('is-wind');
    }
  }

  /** 스크린리더 안내 — 1초 throttle (매 프레임 갱신 금지) */
  function pushLive(txt) {
    var now = performance.now();
    if (now - liveAt < 1000) return;
    liveAt = now;
    elLive.textContent = txt;
  }

  function setHint(html) { elHint.innerHTML = html; }

  /* ───────────────────────── 루프 ───────────────────────── */

  function update(dt) {
    if (!st) return;

    // 프로펠러 2프레임 토글 (60ms)
    if (!U.reduceMotion()) {
      st.propT += dt * 1000;
      if (st.propT >= 60) { st.propT = 0; st.propFrame = st.propFrame ? 0 : 1; }
    }

    if (st.phase === 'AIM') {
      if (st.paused) return;
      // 등속 삼각파 왕복 — 벽에서 위치를 클램프해야 왕복 폭이 줄지 않는다
      st.droneX += st.dir * st.speed * dt;
      if (st.droneX >= X_MAX) { st.droneX = X_MAX; st.dir = -1; }
      if (st.droneX <= X_MIN) { st.droneX = X_MIN; st.dir = 1; }

      st.aimLeft -= dt * 1000;
      if (st.aimLeft <= 0) { st.aimLeft = 0; doDrop(); }
      return;
    }

    if (st.phase === 'FALL') {
      st.fallT += dt;                                   // 0.800초 — 단축 금지
      if (st.fallT >= FALL_T) { st.fallT = FALL_T; land(); }
      return;
    }

    if (st.phase === 'FEEDBACK') st.fbT += dt;
  }

  /* ───────────────────── 라운드 진행 ───────────────────── */

  function beginRound(i) {
    var R = ROUNDS[i];
    st.i       = i;
    st.speed   = R.speed;
    st.padX    = R.padX;
    st.padW    = R.padW;
    st.halfPad = R.padW / 2;
    st.wind    = (R.wind === null) ? U.pick([-60, -30, 30, 60]) : R.wind;
    st.roof    = R.roof;
    st.droneX  = X_MIN;
    st.dir     = 1;
    st.aimLeft = AUTO_DROP_MS;
    st.fallT   = 0;
    st.fbT     = 0;
    st.cur     = null;
    st.phase   = 'AIM';
    st.paused  = false;

    elDropBtn.disabled = false;
    elDropBtn.textContent = '투 하';
    renderHUD();                                        // ★ 바람은 투하 전에 반드시 노출

    var lead   = Math.round(st.speed * FALL_T);          // 진행 방향으로 미리 던져야 하는 거리
    var windPx = Math.round(Math.abs(st.wind) * FALL_T); // 바람이 상자를 흘려보내는 거리
    var msg = (i === 0)
      ? '드론은 <b>0.8초</b> 동안 약 <b>' + lead + 'px</b> 더 갑니다 — 미리 던지세요.'
      : (st.wind
          ? '선행 <b>' + lead + 'px</b> + 바람 <b>' + (st.wind > 0 ? '오른쪽 ' : '왼쪽 ') +
            windPx + 'px</b> 를 함께 계산하세요.'
          : '선행거리 약 <b>' + lead + 'px</b> — 패드보다 앞서 놓으세요.');
    setHint(msg);

    // 직전 착탄 안내와 겹치지 않도록 한 박자 뒤에 알린다 (aria-live 1초 throttle 준수)
    var say = (i + 1) + '라운드, ' + st.roof + ', 바람 ' +
              (st.wind ? (st.wind > 0 ? '오른쪽 ' : '왼쪽 ') + Math.abs(st.wind) : '없음');
    U.after(750, function () { if (st && st.i === i) pushLive(say); });
  }

  /* ★ 착지점은 투하 순간에 해석적으로 확정한다.
     낙하 애니메이션을 적분해서 구하면 프레임 드랍이 점수를 바꿔버린다. */
  function doDrop() {
    if (st.phase !== 'AIM') return;
    st.phase = 'FALL';

    var droneVx = st.dir * st.speed;
    st.dropX = st.droneX;
    st.boxVx = droneVx + st.wind;
    st.landX = st.dropX + st.boxVx * FALL_T;            // ← 확정. 이후 변하지 않는다.
    st.fallT = 0;

    var d = Math.abs(st.landX - st.padX);
    st.cur = (d <= st.halfPad)
      ? { d: d, onPad: true,
          score: Math.round(300 + 1400 * Math.pow(1 - d / st.halfPad, 1.6)) }
      : { d: d, onPad: false,
          score: Math.max(0, Math.round(180 - (d - st.halfPad) * 1.2)) };

    elDropBtn.disabled = true;
    elDropBtn.textContent = '낙하 중…';
    SNM.audio.sfx.tap();
    setHint('상자가 떨어집니다…');
  }

  function land() {
    st.phase = 'FEEDBACK';
    st.fbT = 0;
    st.drops.push(st.cur);
    st.total += st.cur.score;
    st.trails.push({ dropX: st.dropX, boxVx: st.boxVx });
    if (st.cur.d <= 3) st.bullseyes += 1;

    if (st.cur.d <= 3)      { SNM.ui.confetti(20); SNM.audio.sfx.good(); }
    else if (st.cur.onPad)  { SNM.audio.sfx.good(); }
    else                    { SNM.audio.sfx.bad(); }

    // 캔버스 논리 좌표 → 뷰포트 좌표 변환
    var r = cv.getBoundingClientRect();
    var clientX = r.left + (U.clamp(st.landX, 20, W - 20) / W) * r.width;
    var clientY = r.top + ((PAD_Y - 30) / H) * r.height;
    SNM.ui.floatText(clientX, clientY,
      '+' + U.fmtNum(st.cur.score) + ' (' + st.cur.d.toFixed(0) + 'px)',
      st.cur.onPad ? 'var(--sn-gold)' : 'var(--sn-gray-600)');

    renderHUD();
    pushLive((st.cur.onPad ? '패드 안착' : '패드 이탈') +
             ', 오차 ' + Math.round(st.cur.d) + '픽셀, ' + st.cur.score + '점');
    setHint(st.cur.d <= 3 ? '🎯 <b>정중앙 배송!</b>'
          : st.cur.onPad  ? '📦 패드 안착! 오차 ' + st.cur.d.toFixed(0) + 'px'
          : '💨 패드를 벗어났습니다 — 오차 ' + st.cur.d.toFixed(0) + 'px');

    U.after(FEEDBACK_MS, function () {
      if (st.i + 1 >= ROUNDS.length) finalize();
      else beginRound(st.i + 1);
    });
  }

  /* ───────────────────── 최종 정산 ───────────────────── */

  function finalize() {
    if (ended) return;              // gameOver 중복 방지
    ended = true;
    st.phase = 'DONE';
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }

    elDropBtn.disabled = true;
    elDropBtn.textContent = '배송 종료';

    var sum = st.drops.reduce(function (a, x) { return a + x.score; }, 0);
    var bullseyes = st.drops.filter(function (x) { return x.d <= 3; }).length;
    var BULLSEYE  = bullseyes * 200;
    var allOnPad  = st.drops.every(function (x) { return x.onPad; });
    var STREAK    = allOnPad ? 250 : 0;
    var FINAL     = Math.max(0, Math.round(sum + BULLSEYE + STREAK));

    var rows = st.drops.map(function (x, n) {
      return [(n + 1) + '라운드 · 오차 ' + x.d.toFixed(0) + 'px' + (x.onPad ? '' : ' (이탈)'),
              U.fmtNum(x.score) + '점'];
    });
    rows.push(['투하 합계', U.fmtNum(sum) + '점']);
    rows.push(['정중앙 보너스', BULLSEYE ? '+' + U.fmtNum(BULLSEYE) + ' (' + bullseyes + '회)' : '없음']);
    rows.push(['3연속 안착', STREAK ? '+' + U.fmtNum(STREAK) : '없음']);

    if (FINAL >= GOAL) SNM.ui.confetti(30);
    if (allOnPad) SNM.audio.sfx.clear();

    SNM.ui.gameOver({
      gameId: GAME_ID,
      score : FINAL,
      meta  : { bullseyes: bullseyes, allOnPad: allOnPad },
      title : FINAL >= GOAL ? '🎉 완벽한 배송!' : (allOnPad ? '📦 3연속 안착!' : '게임 종료!'),
      grade : gradeOf(FINAL),
      mascot: FINAL >= GOAL ? 'happy' : 'default',
      rows  : rows,
      retry : restart
    });
  }

  /* ───────────────────── 시작 / 재시작 ───────────────────── */

  function startGame() {
    ended = false;
    st = freshState();
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }

    elStart.hidden = true;
    elDropBtn.disabled = true;
    elDropBtn.textContent = '투 하';
    renderHUD();
    fit();

    gameLoop = U.loop(update, draw);
    SNM.ui.countdown(elStage, function () { beginRound(0); });
  }

  function restart() { U.after(60, startGame); }

  /* ───────────────────────── 입력 ───────────────────────── */

  function onDropInput(e) {
    if (!st || st.phase !== 'AIM') return;              // 낙하 중 입력 무시
    if (e && e.preventDefault) e.preventDefault();
    doDrop();
  }

  function modalOpen() { return !!document.querySelector('.modal-backdrop'); }

  function isEnterOrSpace(e) {
    return e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar';
  }

  function bindInput() {
    U.onTap(elStage, function (e) {
      if (st && st.phase === 'AIM') onDropInput(e);
    });
    U.onTap(elDropBtn, onDropInput);
    U.onTap(elStartBtn, function (e) {
      if (e && e.preventDefault) e.preventDefault();
      SNM.audio.sfx.tap();
      startGame();
    });

    // 키보드 대체 입력 (Space / Enter)
    document.addEventListener('keydown', function (e) {
      if (e.repeat) return;                             // 키 리피트 차단
      if (!isEnterOrSpace(e)) return;
      if (modalOpen()) return;
      var ae  = document.activeElement;
      var tag = ae && ae.tagName;
      if (tag === 'BUTTON' || tag === 'A') return;
      e.preventDefault();
      if (st && st.phase === 'AIM') onDropInput(e);
      else if (!elStart.hidden) { SNM.audio.sfx.tap(); startGame(); }
    });

    // 절대 시각 판정이 아니므로 탭 이탈은 무효가 아니라 일시정지가 맞다
    document.addEventListener('visibilitychange', function () {
      if (!st) return;
      st.paused = document.hidden;
    });

    var fitPending = 0;
    window.addEventListener('resize', function () {
      if (fitPending) clearTimeout(fitPending);
      fitPending = U.after(120, fit);          // pagehide 시 core 가 정리
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */

  function init() {
    SNM.ui.mountHeader('../..', '판교 드론 배송', true);

    elStage    = U.$('#stage');
    elWrap     = U.$('#drWrap');
    cv         = U.$('#drCanvas');
    elDrop     = U.$('#hudDrop');
    elScore    = U.$('#hudScore');
    elBull     = U.$('#hudBullseye');
    elWind     = U.$('#hudWind');
    elWindItem = U.$('#hudWindItem');
    elLive     = U.$('#drLive');
    elHint     = U.$('#hint');
    elStart    = U.$('#startOverlay');
    elStartBtn = U.$('#startBtn');
    elDropBtn  = U.$('#dropBtn');

    SNM.mascot.mount(U.$('#startMascot'), 'happy', 120, { idle: true, label: '성나미' });

    st = freshState();
    fit();
    renderHUD();
    bindInput();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
