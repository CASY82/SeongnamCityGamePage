/* ============================================================
   ⭐ star-count — 성나미 별 세기
   - 5라운드 / 노출 0.5~0.7초 → 응답 2.0초 → 인라인 피드백 0.2초
   - 세는 대상 = 골드 5각 별, 방해물 = 블루 원(판교 창문 불빛) — 색이 아닌 "모양"으로 구분
   - 노출/응답 시각은 전부 performance.now() 실측 (setTimeout 드리프트 미사용)
   - 별은 소멸 시 DOM 에서 완전 제거 (잔상·개발자도구 세기 방지)
   ============================================================ */
(function () {
  'use strict';

  var U = SNM.util;

  /* ───────────────────────── 상수 ───────────────────────── */

  var ANSWER_MS   = 2000;
  var FEEDBACK_MS = 200;
  var STAR_BASE   = 22;
  var PAD_CELLS   = 16;        // 숫자 그리드 고정 칸수 (4열 × 4행) — 레이아웃 안정

  var ROUNDS = [
    { min: 4,  max: 7,  ms: 700, vary: false, deco: [0, 0], overlap: false, btn: [2, 9],   mul: 1.00 },
    { min: 7,  max: 11, ms: 650, vary: false, deco: [0, 0], overlap: false, btn: [5, 13],  mul: 1.05 },
    { min: 10, max: 15, ms: 600, vary: true,  deco: [0, 0], overlap: true,  btn: [8, 17],  mul: 1.12 },
    { min: 13, max: 19, ms: 550, vary: true,  deco: [3, 5], overlap: true,  btn: [11, 21], mul: 1.20 },
    { min: 16, max: 24, ms: 500, vary: true,  deco: [5, 8], overlap: true,  btn: [14, 26], mul: 1.30 }
  ];

  var PLACES = [
    { name: '탄천 야경',     desc: '도심을 가로지르는 초록 물길, 탄천의 밤은 다리 조명으로 반짝입니다.' },
    { name: '판교 스카이라인', desc: '대한민국 IT의 심장 판교테크노밸리, 밤에도 창문 불빛이 꺼지지 않습니다.' },
    { name: '율동공원 호수',   desc: '분당 율동공원의 호수에는 별빛이 그대로 내려앉습니다.' },
    { name: '남한산성 남문',   desc: '유네스코 세계유산 남한산성. 성곽 위에서 보는 밤하늘이 가장 맑습니다.' },
    { name: '성남 전경',      desc: '판교·분당·수정을 한눈에. 성남의 밤은 별과 도시가 함께 빛납니다.' }
  ];

  var GRADES = [
    { min: 4700, label: '성나미 별 세기 달인' },
    { min: 3000, label: '남한산성 야경 관측자' },
    { min: 1400, label: '율동공원 별지기' },
    { min: 0,    label: '눈 비비는 시민' }
  ];

  function gradeOf(score) {
    for (var i = 0; i < GRADES.length; i++) {
      if (score >= GRADES[i].min) return GRADES[i].label;
    }
    return GRADES[GRADES.length - 1].label;
  }

  /* ─────────── 라운드별 지평선 실루엣 (viewBox 320×70) ─────────── */

  function skyline(inner) {
    return '<svg viewBox="0 0 320 70" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" ' +
           'aria-hidden="true" focusable="false">' +
           '<g style="fill:var(--sn-gray-900)" opacity="0.85">' + inner + '</g></svg>';
  }

  function silhouetteTancheon() {
    var s = '<path d="M0 46h320v24H0z"/>';
    s += '<path d="M8 44h304v5H8z"/>';
    s += '<path d="M40 44a34 20 0 0 1 68 0h-8a26 14 0 0 0-52 0z"/>';
    s += '<path d="M126 44a34 20 0 0 1 68 0h-8a26 14 0 0 0-52 0z"/>';
    s += '<path d="M212 44a34 20 0 0 1 68 0h-8a26 14 0 0 0-52 0z"/>';
    s += '<path d="M36 30h6v14h-6zM158 26h6v18h-6zM278 30h6v14h-6z"/>';
    s += '<circle cx="39" cy="27" r="4"/><circle cx="161" cy="23" r="4"/><circle cx="281" cy="27" r="4"/>';
    return skyline(s);
  }

  function silhouettePangyo() {
    var b = [[6, 30], [34, 16], [62, 38], [86, 8], [116, 26], [146, 34], [172, 14], [204, 30],
             [232, 20], [262, 36], [288, 24]];
    var s = '', i, x, top;
    for (i = 0; i < b.length; i++) {
      x = b[i][0]; top = b[i][1];
      s += '<rect x="' + x + '" y="' + top + '" width="24" height="' + (70 - top) + '" rx="2"/>';
    }
    s += '<path d="M0 62h320v8H0z"/>';
    return skyline(s);
  }

  function silhouetteYuldong() {
    var s = '<path d="M0 48q60-16 120-4t200-8v34H0z"/>';
    s += '<path d="M0 58h320v12H0z"/>';
    s += '<path d="M52 48V32M52 32l-16 8h32z"/>';
    s += '<path d="M52 34c-10 0-18-8-18-16 0-9 8-15 18-15s18 6 18 15c0 8-8 16-18 16z"/>';
    s += '<path d="M248 48V34"/><path d="M248 36c-8 0-14-7-14-14s6-13 14-13 14 6 14 13-6 14-14 14z"/>';
    s += '<rect x="46" y="34" width="6" height="16"/><rect x="245" y="34" width="6" height="16"/>';
    return skyline(s);
  }

  function silhouetteNamhansan() {
    var s = '<path d="M0 70V40h320v30z"/>';
    var i, x;
    for (i = 0; i < 12; i++) {
      x = 4 + i * 27;
      if (x > 120 && x < 200) continue;
      s += '<rect x="' + x + '" y="28" width="16" height="14" rx="2"/>';
    }
    /* 남문 문루 */
    s += '<path d="M120 40V22h80v18z"/>';
    s += '<path d="M110 24h100l-14-10h-72z"/>';
    s += '<path d="M104 14h112v6H104z"/>';
    s += '<path d="M148 70V48a12 12 0 0 1 24 0v22z" style="fill:var(--sn-gray-800)"/>';
    return skyline(s);
  }

  function silhouetteSeongnam() {
    var s = '<path d="M0 70V52h320v18z"/>';
    var b = [[10, 34, 22], [40, 22, 20], [66, 40, 18], [252, 26, 22], [284, 38, 24]];
    var i;
    for (i = 0; i < b.length; i++) {
      s += '<rect x="' + b[i][0] + '" y="' + b[i][1] + '" width="' + b[i][2] +
           '" height="' + (54 - b[i][1]) + '" rx="2"/>';
    }
    s += '<path d="M96 52V40h64v12z"/><path d="M88 42h80l-12-9h-56z"/>';
    s += '<path d="M180 52a30 16 0 0 1 60 0h-7a23 11 0 0 0-46 0z"/>';
    s += '<path d="M120 33h4v-8h-4z"/>';
    return skyline(s);
  }

  var SILHOUETTES = [silhouetteTancheon, silhouettePangyo, silhouetteYuldong,
                     silhouetteNamhansan, silhouetteSeongnam];

  /* ───────────────────────── DOM ───────────────────────── */

  var elStage, elSky, elStarLayer, elHorizon, elJudge, elPlace, elNami;
  var elStart, elStartBtn, elPad, elHint, elLive;
  var elRound, elScore, elAnswerBar, elAnswerText, elAnswerItem;
  var padBtns = [];

  /* ───────────────────────── 상태 ───────────────────────── */

  var st = null;
  var gameLoop = null;
  var ended = false;          // gameOver 중복 방지 플래그
  var bufTimer = 0;

  function freshState() {
    return {
      phase: 'IDLE',          // IDLE | FLASH | ANSWER | JUDGE | DONE
      r: 0,
      actual: 0,
      total: 0,
      rounds: [],
      flashAt: 0,
      answerAt: 0,
      lastKeyAt: 0,
      buf: '',
      shownTenth: -1
    };
  }

  /* ─────────────── aria-live (1초 throttle, 유실 없음) ─────────────── */

  var liveAt = 0, livePending = null, liveTimer = 0;

  function announce(msg) {
    var now = performance.now();
    if (now - liveAt >= 1000) {
      liveAt = now;
      livePending = null;
      if (elLive) elLive.textContent = msg;
      return;
    }
    livePending = msg;
    if (liveTimer) return;
    liveTimer = U.after(Math.max(0, 1000 - (now - liveAt)), function () {
      liveTimer = 0;
      if (livePending == null) return;
      liveAt = performance.now();
      if (elLive) elLive.textContent = livePending;
      livePending = null;
    });
  }

  /* ───────────────────── 별 / 방해물 배치 ───────────────────── */

  /** 겹침 불허 라운드는 리젝션 샘플링. 최대 40회 재시도 후 포기(무한루프 방지) */
  function samplePoint(placed, size, allowOverlap, pad, w, h) {
    var tries, x, y, ok, i, dx, dy, p;
    for (tries = 0; tries < 40; tries++) {
      x = U.rand(pad, w - pad);
      y = U.rand(pad, h - pad);
      if (allowOverlap) return { x: x, y: y };
      ok = true;
      for (i = 0; i < placed.length; i++) {
        p = placed[i];
        dx = p.x - x; dy = p.y - y;
        if (Math.sqrt(dx * dx + dy * dy) < (p.r + size) * 0.65) { ok = false; break; }
      }
      if (ok) return { x: x, y: y };
    }
    return { x: U.rand(pad, w - pad), y: U.rand(pad, h - pad) };
  }

  function renderStars(R, n) {
    var pad = 24;
    var w = elStarLayer.clientWidth || 320;
    var h = elStarLayer.clientHeight || 240;
    var placed = [], out = '', i, size, p, dp, decoN;
    var quick = U.reduceMotion();            // 페이드만 제거 — 노출 시간은 절대 불변

    for (i = 0; i < n; i++) {
      size = R.vary ? STAR_BASE * U.rand(0.7, 1.3) : STAR_BASE;
      p = samplePoint(placed, size, R.overlap, pad, w, h);
      placed.push({ x: p.x, y: p.y, r: size });

      out += '<span class="sc-glow" style="left:' + p.x.toFixed(1) + 'px;top:' + p.y.toFixed(1) +
             'px;width:' + (size * 2.2).toFixed(1) + 'px;height:' + (size * 2.2).toFixed(1) + 'px"></span>';
      out += '<svg class="sc-star' + (quick ? '' : ' is-in') + '" style="left:' + p.x.toFixed(1) +
             'px;top:' + p.y.toFixed(1) + 'px;animation-delay:' + (quick ? 0 : (i % 6) * 8) + 'ms" ' +
             'width="' + size.toFixed(1) + '" height="' + size.toFixed(1) + '" viewBox="0 0 24 24" ' +
             'xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
             SNM.mascot.star(12, 12, 12, 'var(--sn-gold)', 1) + '</svg>';
    }

    /* 방해물 = 판교 창문 불빛 (블루 원 + 십자 렌즈 플레어) — 별과 실루엣이 다르다 */
    decoN = U.randInt(R.deco[0], R.deco[1]);
    for (i = 0; i < decoN; i++) {
      dp = samplePoint(placed, 18, false, pad, w, h);
      placed.push({ x: dp.x, y: dp.y, r: 18 });
      out += '<svg class="sc-deco' + (quick ? '' : ' is-in') + '" style="left:' + dp.x.toFixed(1) +
             'px;top:' + dp.y.toFixed(1) + 'px" width="26" height="26" viewBox="0 0 26 26" ' +
             'xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
             '<path d="M13 1v24M1 13h24" style="stroke:var(--sn-blue-light)" stroke-width="1.6" opacity=".55"/>' +
             '<circle cx="13" cy="13" r="9" style="fill:var(--sn-blue-light)" opacity=".8"/>' +
             '</svg>';
    }

    elStarLayer.innerHTML = out;
  }

  /* ───────────────────────── 숫자 그리드 ───────────────────────── */

  function buildNumPad(min, max) {
    elPad.innerHTML = '';
    padBtns = [];
    var v, btn, i;
    for (v = min; v <= max; v++) {
      btn = U.el('button', 'sc-num');
      btn.type = 'button';
      btn.textContent = String(v);
      btn.setAttribute('aria-label', v + '개');
      btn.disabled = true;
      bindNumTap(btn, v);
      elPad.appendChild(btn);
      padBtns.push(btn);
    }
    for (i = padBtns.length; i < PAD_CELLS; i++) {
      elPad.appendChild(U.el('span', 'sc-num sc-num--ph'));   // 투명 플레이스홀더 (높이 고정)
    }
  }

  function bindNumTap(btn, v) {
    U.onTap(btn, function (e) {
      if (e && e.preventDefault) e.preventDefault();
      if (btn.disabled) return;
      submitAnswer(v, performance.now());     // ★ 응답 시각은 입력 순간에 캡처
    });
  }

  function setNumPadEnabled(on) {
    for (var i = 0; i < padBtns.length; i++) padBtns[i].disabled = !on;
    elPad.classList.toggle('is-live', !!on);
  }

  /* ───────────────────────── 렌더 ───────────────────────── */

  function renderHUD() {
    elRound.textContent = Math.min(st.r + 1, ROUNDS.length) + '/' + ROUNDS.length;
    U.bump(elScore, U.fmtNum(st.total));
  }

  function renderAnswerBar(leftMs) {
    var ratio = U.clamp(leftMs / ANSWER_MS, 0, 1);
    elAnswerBar.style.width = (ratio * 100) + '%';
    var tenth = Math.ceil(leftMs / 100);
    if (tenth !== st.shownTenth) {              // 매 프레임 텍스트 갱신 금지
      st.shownTenth = tenth;
      elAnswerText.textContent = (Math.max(0, leftMs) / 1000).toFixed(1);
    }
    elAnswerItem.classList.toggle('is-warning', st.phase === 'ANSWER' && leftMs <= 500);
  }

  function setBackdrop(r) {
    elHorizon.innerHTML = SILHOUETTES[r]();
    elPlace.textContent = PLACES[r].name;
  }

  function setHint(html) { elHint.innerHTML = html; }

  function showJudge(kind, actual, answer) {
    var body;
    if (kind === 'ok') {
      body = '<span class="sc-judge__ring"></span>' +
             '<span class="sc-judge__num num">' + actual + '</span>' +
             '<span class="sc-judge__tag">정답!</span>';
    } else {
      body = '<span class="sc-judge__ring"></span>' +
             '<span class="sc-judge__num num">' + actual + '</span>' +
             '<span class="sc-judge__tag">' +
             (answer === null ? '무응답 · 정답 ' + actual + '개' : '내 답 ' + answer + '개') + '</span>';
    }
    elJudge.className = 'sc-judge is-on ' + (kind === 'ok' ? 'is-ok' : 'is-bad');
    elJudge.innerHTML = body;
  }

  function clearJudge() {
    elJudge.className = 'sc-judge';
    elJudge.innerHTML = '';
  }

  /* ───────────────────────── 루프 ───────────────────────── */

  function update() {
    if (!st) return;
    var now = performance.now();

    if (st.phase === 'FLASH') {
      // ★ 노출 시간은 누적 dt 가 아니라 실제 경과시간으로 판정한다
      if (now - st.flashAt >= ROUNDS[st.r].ms) endFlash();
      return;
    }
    if (st.phase === 'ANSWER') {
      var left = ANSWER_MS - (now - st.answerAt);
      renderAnswerBar(left);
      if (left <= 0) submitAnswer(null, now);   // 무응답
    }
  }

  /* ───────────────────── 라운드 진행 ───────────────────── */

  function beginRound(r) {
    var R = ROUNDS[r];
    st.r = r;
    st.actual = U.randInt(R.min, R.max);
    st.buf = '';
    st.shownTenth = -1;
    clearBufTimer();
    clearJudge();

    setBackdrop(r);
    buildNumPad(R.btn[0], R.btn[1]);
    setNumPadEnabled(false);
    renderHUD();
    renderAnswerBar(ANSWER_MS);
    SNM.mascot.setExpression(elNami, 'surprised');
    setHint('⭐ <b>골드 별</b>만 세세요 — 파란 원은 창문 불빛입니다.');
    announce((r + 1) + '라운드, ' + PLACES[r].name + ', 별이 나타납니다');

    renderStars(R, st.actual);
    st.phase = 'FLASH';
    st.flashAt = performance.now();           // ← 노출 시작 기준점
    SNM.audio.beep(880, 60, 'sine');
  }

  function endFlash() {
    elStarLayer.innerHTML = '';               // ★ 즉시 전멸 (페이드아웃 금지)
    st.phase = 'ANSWER';
    st.answerAt = performance.now();          // ← 응답 시간 기준점
    st.shownTenth = -1;
    setNumPadEnabled(true);
    renderAnswerBar(ANSWER_MS);
    setHint('몇 개였나요? 숫자를 누르세요 (키보드 숫자키도 가능)');
    if (padBtns.length) {
      try { padBtns[0].focus({ preventScroll: true }); }
      catch (err) { padBtns[0].focus(); }
    }
  }

  function submitAnswer(answer, atMs) {
    if (!st || st.phase !== 'ANSWER') return;
    var responseMs = (answer === null)
      ? ANSWER_MS
      : U.clamp(atMs - st.answerAt, 0, ANSWER_MS);

    st.phase = 'JUDGE';
    setNumPadEnabled(false);
    clearBufTimer();
    st.buf = '';

    var diff = (answer === null) ? 99 : Math.abs(answer - st.actual);
    var base = diff === 0 ? 800 : diff === 1 ? 380 : diff === 2 ? 120 : 0;
    var speedRatio = Math.max(0, Math.min(1, 1 - responseMs / ANSWER_MS));
    var speedBonus = (diff === 0) ? Math.round(speedRatio * 220) : 0;
    var score = Math.round((base + speedBonus) * ROUNDS[st.r].mul);

    st.rounds.push({ diff: diff, actual: st.actual, answer: answer, score: score });
    st.total += score;
    renderHUD();
    renderAnswerBar(0);

    if (diff === 0) {
      SNM.audio.sfx.good();
      SNM.mascot.setExpression(elNami, 'happy');
      showJudge('ok', st.actual, answer);
    } else {
      SNM.audio.sfx.bad();
      SNM.mascot.setExpression(elNami, 'sad');
      showJudge('bad', st.actual, answer);
    }
    announce('정답 ' + st.actual + '개, 내 답 ' + (answer === null ? '없음' : answer + '개') +
             ', ' + U.fmtNum(score) + '점');

    U.after(FEEDBACK_MS, function () {          // 인라인 피드백 200ms (초과 금지)
      if (!st || st.phase !== 'JUDGE') return;
      if (st.r + 1 >= ROUNDS.length) finalize();
      else beginRound(st.r + 1);
    });
  }

  /** 노출 중 탭 이탈 → 해당 라운드 무효(0점) 처리 (별을 띄워둔 채 세는 부정 방지) */
  function voidRound() {
    if (!st || st.phase !== 'FLASH') return;
    elStarLayer.innerHTML = '';
    st.phase = 'JUDGE';
    setNumPadEnabled(false);
    st.rounds.push({ diff: 99, actual: st.actual, answer: null, score: 0 });
    renderHUD();
    showJudge('bad', st.actual, null);
    announce((st.r + 1) + '라운드 무효, 0점');
    U.after(FEEDBACK_MS, function () {
      if (!st || st.phase !== 'JUDGE') return;
      if (st.r + 1 >= ROUNDS.length) finalize();
      else beginRound(st.r + 1);
    });
  }

  /* ───────────────────── 최종 정산 ───────────────────── */

  function finalize() {
    if (ended) return;          // gameOver 중복 방지
    ended = true;
    st.phase = 'DONE';
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }
    U.clearAll();
    clearBufTimer();
    setNumPadEnabled(false);
    clearJudge();

    var sum = 0, perfect = true, perfectRounds = 0, maxStars = 0, i, x;
    for (i = 0; i < st.rounds.length; i++) {
      x = st.rounds[i];
      sum += x.score;
      if (x.diff === 0) {
        perfectRounds++;
        if (x.actual > maxStars) maxStars = x.actual;
      } else {
        perfect = false;
      }
    }
    if (st.rounds.length < ROUNDS.length) perfect = false;

    var PERFECT = perfect ? 200 : 0;
    var FINAL = Math.max(0, Math.round(sum + PERFECT));

    var rows = st.rounds.map(function (x, n) {
      var mine = (x.answer === null) ? '무응답' : x.answer + '개';
      return [(n + 1) + '라운드 · 별 ' + x.actual + '개',
              mine + ' → ' + U.fmtNum(x.score) + '점'];
    });
    rows.push(['정확히 맞힌 라운드', perfectRounds + ' / ' + ROUNDS.length]);
    rows.push(['퍼펙트 보너스', PERFECT ? '+' + PERFECT : '없음']);

    var bestIdx = 0;
    for (i = 0; i < st.rounds.length; i++) {
      if (st.rounds[i].score >= st.rounds[bestIdx].score) bestIdx = i;
    }

    if (perfect) SNM.ui.confetti(48);
    else if (FINAL >= 4700) SNM.ui.confetti(24);
    if (FINAL >= 3000) SNM.audio.sfx.clear();

    SNM.mascot.setExpression(elNami, FINAL >= 3000 ? 'happy' : 'default');
    setHint('정확히 맞힌 라운드 <b>' + perfectRounds + '/' + ROUNDS.length + '</b> · 최대 ' + maxStars + '개까지 맞혔어요.');

    SNM.ui.gameOver({
      gameId: 'star-count',
      score: FINAL,
      meta: { perfectRounds: perfectRounds, maxStars: maxStars },
      title: perfect ? '🎉 전 라운드 정답!' : (FINAL >= 4700 ? '🎉 대단해요!' : '게임 종료!'),
      grade: gradeOf(FINAL),
      mascot: FINAL >= 4700 ? 'happy' : 'default',
      rows: rows,
      note: PLACES[bestIdx].name + ' — ' + PLACES[bestIdx].desc,
      retry: restart
    });
  }

  /* ───────────────────── 시작 / 재시작 ───────────────────── */

  function startGame() {
    ended = false;
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }
    clearBufTimer();

    st = freshState();
    elStart.hidden = true;
    elStarLayer.innerHTML = '';
    clearJudge();
    setBackdrop(0);
    buildNumPad(ROUNDS[0].btn[0], ROUNDS[0].btn[1]);
    setNumPadEnabled(false);
    renderHUD();
    renderAnswerBar(ANSWER_MS);
    SNM.mascot.setExpression(elNami, 'default');

    gameLoop = U.loop(update);
    SNM.ui.countdown(elStage, function () { beginRound(0); });
  }

  function restart() { U.after(60, startGame); }

  /* ───────────────────── 키보드 두 자리 입력 ───────────────────── */

  function clearBufTimer() {
    if (bufTimer) { clearTimeout(bufTimer); bufTimer = 0; }
  }

  function renderBuf() {
    elPad.setAttribute('data-buf', st.buf);
    if (st.buf) setHint('입력 중: <b class="num">' + st.buf + '</b> — Enter 로 확정, Backspace 로 지우기');
    else setHint('몇 개였나요? 숫자를 누르세요 (키보드 숫자키도 가능)');
  }

  function pushDigit(d) {
    var R = ROUNDS[st.r];
    var next = st.buf + d;
    if (Number(next) > R.btn[1]) {          // 범위 최대값 초과 → 버퍼 비우기(오입력 복구)
      st.buf = '';
      renderBuf();
      return;
    }
    st.buf = next;
    st.lastKeyAt = performance.now();       // ★ 확정 시각이 아니라 마지막 키 입력 시각 기준
    renderBuf();
    clearBufTimer();

    var v = Number(st.buf);
    // 자릿수를 더 늘릴 수 없으면 즉시 확정 (버튼 사용자와 속도 형평 유지)
    if (v >= R.btn[0] && v * 10 > R.btn[1]) { commitBuf(); return; }
    bufTimer = U.after(300, commitBuf);
  }

  function commitBuf() {
    clearBufTimer();
    if (!st || st.phase !== 'ANSWER') { st.buf = ''; return; }
    var R = ROUNDS[st.r];
    var v = Number(st.buf);
    var at = st.lastKeyAt;
    st.buf = '';
    elPad.setAttribute('data-buf', '');
    if (!isFinite(v) || v < R.btn[0] || v > R.btn[1]) {
      setHint('범위 밖 숫자예요. 다시 눌러 주세요.');
      return;
    }
    submitAnswer(v, at);
  }

  /* ───────────────────────── 입력 ───────────────────────── */

  function bindTap(node, fn) {
    if (!node) return;
    U.onTap(node, function (e) {
      if (e && e.preventDefault) e.preventDefault();
      fn(e);
    });
  }

  function modalOpen() { return !!document.querySelector('.modal-backdrop'); }

  function bindInput() {
    bindTap(elStartBtn, function () { SNM.audio.sfx.tap(); startGame(); });

    document.addEventListener('keydown', function (e) {
      if (e.repeat) return;                    // 키 리피트 차단
      if (modalOpen()) return;
      var k = e.key;

      if (st && st.phase === 'ANSWER') {
        if (k >= '0' && k <= '9') { e.preventDefault(); pushDigit(k); return; }
        if (k === 'Backspace') {
          e.preventDefault();
          st.buf = st.buf.slice(0, -1);
          renderBuf();
          return;
        }
        if (k === 'Enter' && st.buf) { e.preventDefault(); commitBuf(); return; }
      }

      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        var ae = document.activeElement;
        var tag = ae && ae.tagName;
        if (tag === 'BUTTON' || tag === 'A') return;   // 포커스된 버튼이 우선
        if (!st || st.phase === 'IDLE') { e.preventDefault(); SNM.audio.sfx.tap(); startGame(); }
      }
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) voidRound();
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */

  function init() {
    SNM.ui.mountHeader('../..', '성나미 별 세기', true);

    elStage       = U.$('#stage');
    elSky         = U.$('#sky');
    elStarLayer   = U.$('#starLayer');
    elHorizon     = U.$('#horizon');
    elJudge       = U.$('#judge');
    elPlace       = U.$('#placeName');
    elNami        = U.$('#stageNami');
    elStart       = U.$('#startOverlay');
    elStartBtn    = U.$('#startBtn');
    elPad         = U.$('#numPad');
    elHint        = U.$('#hint');
    elLive        = U.$('#live');
    elRound       = U.$('#hudRound');
    elScore       = U.$('#hudScore');
    elAnswerBar   = U.$('#hudAnswer i');
    elAnswerText  = U.$('#hudAnswerText');
    elAnswerItem  = U.$('#hudAnswerItem');

    SNM.mascot.mount(elNami, 'happy', 48, { idle: true });
    SNM.mascot.mount(U.$('#startMascot'), 'happy', 120, { idle: true, label: '성나미' });

    st = freshState();
    setBackdrop(0);
    buildNumPad(ROUNDS[0].btn[0], ROUNDS[0].btn[1]);
    setNumPadEnabled(false);
    renderHUD();
    renderAnswerBar(ANSWER_MS);
    bindInput();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
