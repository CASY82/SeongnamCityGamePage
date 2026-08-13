/* ============================================================
   🎲 lucky-dice — 성남 오복 주사위
   - 주사위 5개 / 최초 굴림 1회 + 리롤 2회 (총 3회)
   - 킵(잠금) 토글 → 리롤, 또는 [확정]으로 잔여 리롤을 점수로 환산
   - 판단 구간은 auto-lock (1차 4000ms / 2차 3200ms) — 15초 룰 보증
   - 족보 판정은 순수 함수 evaluate(dice) 하나로 처리
   ============================================================ */
(function () {
  'use strict';

  var U = SNM.util;

  /* ───────────────────────── 상수 ───────────────────────── */

  var DICE_N     = 5;
  var ROLL_MS    = 600;               // 굴림 애니메이션 (reduceMotion 시 200ms)
  var ROLL_QUICK = 200;
  var THINK_MS   = [4000, 3200];      // 1차 / 2차 판단 제한 (확정값)
  var REROLL_PTS = 250;
  var MAX_ROLLS  = 3;

  /* 족보 — 위에서부터 우선 판정 */
  var HAND = {
    FIVE:           { rank: 9, pts: 4900, name: '오복 성남' },
    LARGE_STRAIGHT: { rank: 8, pts: 3100, name: '라지 스트레이트' },
    FOUR:           { rank: 7, pts: 2900, name: '사복' },
    FULL_HOUSE:     { rank: 6, pts: 2200, name: '풀하우스' },
    SMALL_STRAIGHT: { rank: 5, pts: 1500, name: '스몰 스트레이트' },
    TRIPLE:         { rank: 4, pts: 1050, name: '삼복' },
    TWO_PAIR:       { rank: 3, pts:  620, name: '투페어' },
    ONE_PAIR:       { rank: 2, pts:  300, name: '원페어' },
    NONE:           { rank: 1, pts:  100, name: '무복' }
  };

  /* 주사위 6면 — 성남 상징 심볼 */
  var FACES = [
    null,
    { name: '물결',    place: '탄천 산책로',        color: 'var(--sn-blue-light)' },
    { name: '성곽',    place: '남한산성',            color: 'var(--sn-gray-600)' },
    { name: '반도체칩', place: '판교테크노밸리',      color: 'var(--sn-blue)' },
    { name: '꽃',      place: '신구대학교식물원',    color: 'var(--sn-red-light)' },
    { name: '가면',    place: '성남아트센터',        color: 'var(--sn-red)' },
    { name: '별',      place: '성남시 CI',           color: 'var(--sn-gold)' }
  ];

  var GRADES = [
    { min: 3600, label: '성남 오복(五福) 주인' },
    { min: 2300, label: '성남 삼복(三福)' },
    { min: 1000, label: '모란장 복주머니' },
    { min: 0,    label: '오복 초대장' }
  ];

  function gradeOf(score) {
    for (var i = 0; i < GRADES.length; i++) {
      if (score >= GRADES[i].min) return GRADES[i].label;
    }
    return GRADES[GRADES.length - 1].label;
  }

  /* ─────────────── 심볼 SVG 6종 (48×48 로컬 좌표) ─────────────── */

  function flowerSym() {
    var s = '', i;
    for (i = 0; i < 5; i++) {
      s += '<ellipse cx="24" cy="14" rx="5.5" ry="9" transform="rotate(' + (i * 72) + ' 24 24)"/>';
    }
    return s + '<circle cx="24" cy="24" r="4"/>';
  }

  var SYMBOLS = [
    null,
    /* 1 물결 — 탄천 */
    '<path d="M7 16q5.5-7 11 0t11 0 11 0"/>' +
    '<path d="M7 25q5.5-7 11 0t11 0 11 0"/>' +
    '<path d="M7 34q5.5-7 11 0t11 0 11 0"/>',
    /* 2 성곽 — 남한산성 */
    '<path d="M9 41V17h5v-5h6v5h6v-5h6v5h5v24z"/><path d="M9 29h28"/>',
    /* 3 반도체칩 — 판교 */
    '<rect x="15" y="15" width="18" height="18" rx="2.5"/>' +
    '<rect x="20.5" y="20.5" width="7" height="7" rx="1.5"/>' +
    '<path d="M15 19H8M15 24H8M15 29H8M33 19h7M33 24h7M33 29h7"/>' +
    '<path d="M19 15V9M29 15V9M19 33v6M29 33v6"/>',
    /* 4 꽃 — 신구대식물원 */
    flowerSym(),
    /* 5 가면 — 성남아트센터 */
    '<path d="M11 12h26v13a13 13 0 0 1-26 0z"/>' +
    '<circle cx="19" cy="22" r="2"/><circle cx="29" cy="22" r="2"/>' +
    '<path d="M18 30c4 3.2 8 3.2 12 0"/>',
    /* 6 별 — 성남시 CI (mascot.star 재사용) */
    null
  ];

  function faceSVG(v) {
    var inner;
    if (v === 6) {
      // 별은 채움 도형이므로 stroke 계열 속성을 끄고 그린다
      inner = '<g fill="currentColor" stroke="none">' + SNM.mascot.star(24, 24, 16, 'currentColor') + '</g>';
    } else {
      inner = SYMBOLS[v];
    }
    return '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" ' +
           'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
           inner + '</svg>';
  }

  /* 킵 마커 — SVG 압정 (이모지 렌더 편차 회피) */
  var PIN_SVG =
    '<svg viewBox="0 0 16 16" width="15" height="15" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
      '<path d="M5.6 1.6h4.8l-.7 4.3 2.5 2.4v1.4H3.8V8.3l2.5-2.4z" ' +
      'style="fill:var(--sn-gold);stroke:var(--sn-gold-dark)" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<path d="M8 9.7V14.4" style="stroke:var(--sn-gold-dark)" stroke-width="1.5" stroke-linecap="round"/>' +
    '</svg>';

  /* 복주머니 (40×46) */
  var POUCH_SVG =
    '<svg viewBox="0 0 40 46" width="40" height="46" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
      '<path d="M11 13h18l6 13c2.5 8-3.5 16-15 16S2.5 34 5 26z" ' +
      'style="fill:var(--sn-gold);stroke:var(--sn-gold-dark)" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M9 15c7 3 15 3 22 0" fill="none" style="stroke:var(--sn-gold-dark)" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M14 13V8a6 6 0 0 1 12 0v5" fill="none" style="stroke:var(--sn-red)" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="M20 4V1" fill="none" style="stroke:var(--sn-red)" stroke-width="2" stroke-linecap="round"/>' +
      SNM.mascot.star(20, 30, 7, 'var(--c-on-gold)', 0.85) +
    '</svg>';

  /* ───────────────────── 족보 판정 (순수 함수) ───────────────────── */

  /**
   * dice: [v1..v5] (각 1~6) → 족보 코드 문자열
   * ★ 판정 순서 주의: SMALL_STRAIGHT 는 TRIPLE/TWO_PAIR/ONE_PAIR 보다 먼저 검사해야 한다.
   *   예) [3,4,5,6,6] 은 스몰 스트레이트(1500)이자 원페어(300) — 높은 쪽을 줘야 한다.
   */
  function evaluate(dice) {
    var c = [0, 0, 0, 0, 0, 0, 0], i;          // c[1..6]
    for (i = 0; i < dice.length; i++) c[dice[i]]++;

    var counts = c.slice(1).sort(function (a, b) { return b - a; });   // 내림차순

    if (counts[0] === 5) return 'FIVE';

    // 존재 여부 비트마스크 (bit1..bit6)
    var m = 0;
    for (i = 0; i < dice.length; i++) m |= (1 << dice[i]);

    var LARGE = [0x3E, 0x7C];                  // {1,2,3,4,5} / {2,3,4,5,6}
    if (LARGE.indexOf(m) !== -1) return 'LARGE_STRAIGHT';

    if (counts[0] === 4) return 'FOUR';
    if (counts[0] === 3 && counts[1] === 2) return 'FULL_HOUSE';

    var SMALL = [0x1E, 0x3C, 0x78];            // {1,2,3,4} / {2,3,4,5} / {3,4,5,6}
    for (i = 0; i < SMALL.length; i++) {
      if ((m & SMALL[i]) === SMALL[i]) return 'SMALL_STRAIGHT';
    }

    if (counts[0] === 3) return 'TRIPLE';
    if (counts[0] === 2 && counts[1] === 2) return 'TWO_PAIR';
    if (counts[0] === 2) return 'ONE_PAIR';
    return 'NONE';
  }

  /** 점수 공식 — FINAL = 족보 + pip합×20 + 잔여리롤×250 */
  function scoreOf(dice, rerollsLeft) {
    var hand = evaluate(dice);
    var pipSum = 0, i;
    for (i = 0; i < dice.length; i++) pipSum += dice[i];
    return {
      hand: hand,
      pipSum: pipSum,
      handPts: HAND[hand].pts,
      pipBonus: pipSum * 20,
      rerollBonus: rerollsLeft * REROLL_PTS,
      final: Math.max(0, Math.round(HAND[hand].pts + pipSum * 20 + rerollsLeft * REROLL_PTS))
    };
  }

  /* ───────────────────────── DOM ───────────────────────── */

  var elStage, elBoard, elStart, elStartBtn, elRerollBtn, elConfirmBtn;
  var elRoll, elReroll, elTime, elTimerItem, elTimerFill;
  var elHandName, elHandPts, elNami, elHint, elLive;
  var elDice = [];

  /* ───────────────────────── 상태 ───────────────────────── */

  var st = null;
  var gameLoop = null;
  var ended = false;          // gameOver 중복 방지 플래그
  var rollTimer = 0;          // 굴림 중 심볼 셔플 인터벌

  function freshState() {
    return {
      phase: 'IDLE',          // IDLE | ROLLING | THINK | DONE
      dice: [1, 1, 1, 1, 1],
      keep: [false, false, false, false, false],
      rollsUsed: 0,
      rerollsLeft: 2,
      thinkEndAt: 0,
      thinkTotal: 0,
      warned: false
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

  /* ───────────────────────── 렌더 ───────────────────────── */

  function dieLabel(i) {
    var v = st.dice[i];
    return '주사위 ' + (i + 1) + ', ' + v + ' ' + FACES[v].name +
           ', ' + (st.keep[i] ? '킵 함' : '킵 안 함');
  }

  function buildBoard() {
    elBoard.innerHTML = '';
    elDice = [];
    for (var i = 0; i < DICE_N; i++) {
      var btn = U.el('button', 'dc-die');
      btn.type = 'button';
      btn.setAttribute('role', 'switch');
      btn.setAttribute('aria-checked', 'false');
      btn.setAttribute('aria-pressed', 'false');       // 토글 의미 이중 표기 (양쪽 값 동기 유지)
      btn.setAttribute('data-i', String(i));
      btn.innerHTML =
        '<span class="dc-die__pin" aria-hidden="true">' + PIN_SVG + '</span>' +
        '<span class="dc-die__face" id="dcFace' + i + '"></span>' +
        '<span class="dc-die__tag" aria-hidden="true"></span>';
      bindTap(btn, (function (n) { return function () { toggleKeep(n); }; })(i));
      elBoard.appendChild(btn);
      elDice.push(btn);
    }
  }

  /** 심볼만 교체 (굴림 중 셔플에도 사용) */
  function paintFace(i, v) {
    var face = U.$('#dcFace' + i, elBoard);
    if (!face) return;
    face.style.color = FACES[v].color;
    face.innerHTML = faceSVG(v);
  }

  function renderDice(rolling) {
    for (var i = 0; i < DICE_N; i++) {
      var n = elDice[i];
      paintFace(i, st.dice[i]);
      n.classList.toggle('is-kept', st.keep[i]);
      n.setAttribute('aria-checked', String(st.keep[i]));
      n.setAttribute('aria-pressed', String(st.keep[i]));
      n.setAttribute('aria-label', dieLabel(i));
      U.$('.dc-die__tag', n).textContent = st.keep[i] ? '킵' : '';

      n.classList.remove('is-rolling');
      if (rolling && !st.keep[i]) {
        void n.offsetWidth;                       // 애니메이션 재시작
        n.style.animationDelay = (i * 45) + 'ms';
        n.classList.add('is-rolling');
      }
    }
  }

  function renderHUD() {
    elRoll.textContent = U.clamp(st.rollsUsed, 1, MAX_ROLLS) + '/' + MAX_ROLLS;
    elReroll.textContent = st.rerollsLeft + ' (+' + (st.rerollsLeft * REROLL_PTS) + ')';
    elConfirmBtn.textContent = '확정 +' + (st.rerollsLeft * REROLL_PTS);
    elRerollBtn.textContent = '다시 굴리기 (' + st.rerollsLeft + '회 남음)';
  }

  function renderHand() {
    var s = scoreOf(st.dice, st.rerollsLeft);
    elHandName.textContent = HAND[s.hand].name;
    elHandPts.textContent = U.fmtNum(s.handPts) + ' + 심볼 ' + U.fmtNum(s.pipBonus);
  }

  function renderTimer() {
    var left = 0, ratio = 0;
    if (st.phase === 'THINK') {
      left = Math.max(0, st.thinkEndAt - performance.now());
      ratio = st.thinkTotal > 0 ? left / st.thinkTotal : 0;
    } else if (st.phase === 'IDLE') {
      left = THINK_MS[0];                       // 시작 전에는 1차 판단 시간을 안내
      ratio = 1;
    }
    elTime.textContent = (left / 1000).toFixed(1);
    elTimerFill.style.width = (U.clamp(ratio, 0, 1) * 100) + '%';
    elTimerItem.classList.toggle('is-warning', st.phase === 'THINK' && left <= 1000);
  }

  function setHint(html) { elHint.innerHTML = html; }

  /* ───────────────────────── 루프 ───────────────────────── */

  function update() {
    if (!st || st.phase !== 'THINK') return;
    var left = st.thinkEndAt - performance.now();      // ★ 시각 기준은 performance.now()
    if (left <= 1000 && !st.warned) {
      st.warned = true;
      SNM.audio.beep(440, 50);
      setHint('⏳ 곧 자동으로 다시 굴러갑니다!');
    }
    if (left <= 0) { doReroll(true); }
  }

  function render() {
    if (st && st.phase === 'THINK') renderTimer();
  }

  /* ───────────────────── 굴림 / 판단 ───────────────────── */

  function stopRollShuffle() {
    if (rollTimer) { clearInterval(rollTimer); rollTimer = 0; }
  }

  function rollDice() {
    st.phase = 'ROLLING';
    for (var i = 0; i < DICE_N; i++) {
      if (!st.keep[i]) st.dice[i] = U.randInt(1, 6);
    }
    st.rollsUsed++;

    elRerollBtn.disabled = true;
    elConfirmBtn.disabled = true;
    elHandName.textContent = '굴리는 중…';
    elHandPts.textContent = '';
    renderHUD();
    renderDice(true);
    renderTimer();
    SNM.audio.beep(300, 90, 'square', .6);
    setHint('주사위가 구르는 중…');

    var quick = U.reduceMotion();
    var dur = quick ? ROLL_QUICK : ROLL_MS;

    // 굴림 중에는 심볼을 빠르게 교체해 결과를 미리 노출하지 않는다
    stopRollShuffle();
    if (!quick) {
      rollTimer = U.every(80, function () {
        for (var k = 0; k < DICE_N; k++) {
          if (!st.keep[k]) paintFace(k, U.randInt(1, 6));
        }
      });
    }

    U.after(dur, function () {
      stopRollShuffle();
      if (!st || st.phase !== 'ROLLING') return;
      renderDice(false);
      beginThink();
    });
  }

  function beginThink() {
    renderHand();                                   // 족보는 굴림이 끝난 뒤에만 갱신

    var s = scoreOf(st.dice, st.rerollsLeft);
    announce(st.rollsUsed + '번째 굴림 결과, ' + st.dice.join(' ') + ', ' + HAND[s.hand].name);

    if (st.rerollsLeft <= 0) { finalize(); return; }

    st.phase = 'THINK';
    st.thinkTotal = THINK_MS[2 - st.rerollsLeft];   // 1차 4000 / 2차 3200
    st.thinkEndAt = performance.now() + st.thinkTotal;
    st.warned = false;

    var allKept = st.keep.every(function (k) { return k; });
    elRerollBtn.disabled = allKept;
    elConfirmBtn.disabled = false;
    renderTimer();

    setHint(allKept
      ? '모두 남겼습니다. <b>[확정]</b>으로 정산하세요.'
      : '남길 주사위를 탭하세요 (숫자키 <b>1~5</b>) · <b>[다시 굴리기]</b> 또는 <b>[확정]</b>');
  }

  function toggleKeep(i) {
    if (!st || st.phase !== 'THINK') return;
    st.keep[i] = !st.keep[i];

    var n = elDice[i];
    n.classList.toggle('is-kept', st.keep[i]);
    n.setAttribute('aria-checked', String(st.keep[i]));
    n.setAttribute('aria-pressed', String(st.keep[i]));
    n.setAttribute('aria-label', dieLabel(i));
    U.$('.dc-die__tag', n).textContent = st.keep[i] ? '킵' : '';

    var allKept = st.keep.every(function (k) { return k; });
    elRerollBtn.disabled = allKept;
    if (allKept) setHint('모두 남겼습니다. <b>[확정]</b>으로 정산하세요.');
    SNM.audio.sfx.tap();
  }

  function doReroll(auto) {
    if (!st || st.phase !== 'THINK' || st.rerollsLeft <= 0) return;
    st.rerollsLeft--;
    if (auto) {
      SNM.audio.sfx.bad();
      announce('시간 초과, 자동으로 다시 굴립니다');
    }
    renderHUD();
    rollDice();
  }

  function doConfirm() {
    if (!st || st.phase !== 'THINK') return;
    SNM.audio.sfx.tap();
    finalize();
  }

  /* ───────────────────── 최종 정산 ───────────────────── */

  function finalize() {
    if (ended) return;          // gameOver 중복 방지
    ended = true;
    st.phase = 'DONE';
    stopRollShuffle();
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }
    U.clearAll();

    elRerollBtn.disabled = true;
    elConfirmBtn.disabled = true;
    renderTimer();
    renderHand();

    var s = scoreOf(st.dice, st.rerollsLeft);
    var FINAL = s.final;
    var hi = FACES[U.clamp(mostSymbol(st.dice), 1, 6)];

    if (s.hand === 'FIVE') { SNM.ui.confetti(48); }
    else if (FINAL >= 3600) { SNM.ui.confetti(24); }
    SNM.mascot.setExpression(elNami, FINAL >= 2300 ? 'happy' : 'default');
    if (FINAL >= 2300) SNM.audio.sfx.clear();

    setHint('족보 <b>' + HAND[s.hand].name + '</b> · 심볼 합 ' + s.pipSum + ' · 잔여 리롤 ' + st.rerollsLeft + '회');

    SNM.ui.gameOver({
      gameId: 'lucky-dice',
      score: FINAL,
      meta: { bestHandRank: HAND[s.hand].rank, fiveOfKind: (s.hand === 'FIVE') },
      title: s.hand === 'FIVE' ? '🎉 오복 성남!' : (FINAL >= 3600 ? '🎉 복이 넘쳐요!' : '게임 종료!'),
      grade: gradeOf(FINAL),
      mascot: FINAL >= 3600 ? 'happy' : 'default',
      rows: [
        ['최종 눈', st.dice.join(' · ')],
        ['족보', HAND[s.hand].name + ' (' + U.fmtNum(s.handPts) + ')'],
        ['심볼 가치', 'pip ' + s.pipSum + ' × 20 = +' + U.fmtNum(s.pipBonus)],
        ['잔여 리롤', st.rerollsLeft + '회 × ' + REROLL_PTS + ' = +' + U.fmtNum(s.rerollBonus)]
      ],
      note: '가장 많이 나온 심볼: ' + hi.name + ' — ' + hi.place,
      retry: restart
    });
  }

  /** 가장 많이 나온 눈 (동수면 큰 값) — 결과 모달 명소 소개용 */
  function mostSymbol(dice) {
    var c = [0, 0, 0, 0, 0, 0, 0], i, best = 1;
    for (i = 0; i < dice.length; i++) c[dice[i]]++;
    for (i = 1; i <= 6; i++) { if (c[i] >= c[best]) best = i; }
    return best;
  }

  /* ───────────────────── 시작 / 재시작 ───────────────────── */

  function startGame() {
    ended = false;
    stopRollShuffle();
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }

    st = freshState();
    elStart.hidden = true;
    buildBoard();
    renderDice(false);
    renderHUD();
    renderTimer();
    SNM.mascot.setExpression(elNami, 'default');

    gameLoop = U.loop(update, render);
    SNM.ui.countdown(elStage, function () { rollDice(); });
  }

  function restart() { U.after(60, startGame); }

  /* ───────────────────────── 입력 ───────────────────────── */

  /** pointerdown + Enter/Space 활성화. core onTap 이 양쪽을 모두 처리한다 */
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
    bindTap(elRerollBtn, function () { if (st && st.phase === 'THINK') { SNM.audio.sfx.tap(); doReroll(false); } });
    bindTap(elConfirmBtn, doConfirm);

    document.addEventListener('keydown', function (e) {
      if (e.repeat) return;                       // 키 리피트 차단
      if (modalOpen()) return;
      if (!st) return;

      var k = e.key;
      if (k >= '1' && k <= '5') {                 // 숫자키 = 킵 토글
        if (st.phase !== 'THINK') return;
        e.preventDefault();
        toggleKeep(Number(k) - 1);
        return;
      }
      if (k === 'r' || k === 'R') {               // R = 다시 굴리기
        if (st.phase !== 'THINK' || elRerollBtn.disabled) return;
        e.preventDefault();
        SNM.audio.sfx.tap();
        doReroll(false);
        return;
      }
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        // 버튼/링크에 포커스가 있으면 해당 요소가 처리한다
        var ae = document.activeElement;
        var tag = ae && ae.tagName;
        if (tag === 'BUTTON' || tag === 'A') return;
        if (st.phase === 'IDLE') { e.preventDefault(); SNM.audio.sfx.tap(); startGame(); }
      }
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */

  function init() {
    SNM.ui.mountHeader('../..', '성남 오복 주사위', true);

    elStage      = U.$('#stage');
    elBoard      = U.$('#diceBoard');
    elStart      = U.$('#startOverlay');
    elStartBtn   = U.$('#startBtn');
    elRerollBtn  = U.$('#rerollBtn');
    elConfirmBtn = U.$('#confirmBtn');
    elRoll       = U.$('#hudRoll');
    elReroll     = U.$('#hudReroll');
    elTime       = U.$('#hudTime');
    elTimerItem  = U.$('#hudTimerItem');
    elTimerFill  = U.$('#hudTimerBar i');
    elHandName   = U.$('#handName');
    elHandPts    = U.$('#handPts');
    elNami       = U.$('#stageNami');
    elHint       = U.$('#hint');
    elLive       = U.$('#live');

    U.$('#pouchBox').innerHTML = POUCH_SVG;
    SNM.mascot.mount(elNami, 'default', 56, { idle: true });
    SNM.mascot.mount(U.$('#startMascot'), 'happy', 120, { idle: true, label: '성나미' });

    st = freshState();
    buildBoard();
    renderDice(false);
    renderHUD();
    renderTimer();
    elHandName.textContent = '대기 중';
    elHandPts.textContent = '';
    bindInput();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
