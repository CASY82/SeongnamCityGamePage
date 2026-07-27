/* ============================================================
   🃏 moran-memory — 모란시장 짝 맞추기
   - 난이도 3단계 (4×3 / 4×4 / 6×4), 오프닝 프리뷰 후 뒤집기
   - 카드 앞면은 모란시장 품목 12종 인라인 SVG
   - 어려움 클리어 시 meta { clearedHard:true } 제출
   ============================================================ */
(function () {
  'use strict';

  var U = SNM.util;

  /* ───────────────────────── 난이도 ───────────────────────── */

  var DIFF = {
    easy:   { label: '쉬움',   cols: 4, pairs: 6,  time: 90,  mul: 1.0, preview: 2000 },
    normal: { label: '보통',   cols: 4, pairs: 8,  time: 110, mul: 1.5, preview: 2000 },
    hard:   { label: '어려움', cols: 6, pairs: 12, time: 150, mul: 2.2, preview: 1500 }
  };

  var GRADES = [
    { min: 3000, label: '기억의 달인' },
    { min: 1800, label: '모란시장 왕' },
    { min: 800,  label: '단골손님' },
    { min: 0,    label: '시장 구경꾼' }
  ];

  function gradeOf(score) {
    for (var i = 0; i < GRADES.length; i++) {
      if (score >= GRADES[i].min) return GRADES[i].label;
    }
    return GRADES[GRADES.length - 1].label;
  }

  /* ─────────────── 모란시장 품목 아이콘 12종 (48×48) ─────────────── */

  function chrysanthemum() {
    var s = '<g>';
    for (var i = 0; i < 8; i++) {
      s += '<ellipse cx="24" cy="13" rx="5" ry="10.5" style="fill:var(--m-gold2)"' +
           ' transform="rotate(' + (i * 45) + ' 24 24)" opacity="0.95"/>';
    }
    for (var j = 0; j < 8; j++) {
      s += '<ellipse cx="24" cy="17" rx="3.6" ry="7" style="fill:var(--sn-gold-light)"' +
           ' transform="rotate(' + (j * 45 + 22.5) + ' 24 24)"/>';
    }
    s += '<circle cx="24" cy="24" r="5.5" style="fill:var(--m-brown-d)"/></g>';
    return s;
  }

  var ITEMS = [
    { key: 'tteok', name: '가래떡', svg:
      '<g style="stroke:var(--m-line)" stroke-width="2">' +
      '<rect x="7"  y="12" width="10" height="28" rx="5" style="fill:var(--m-cream)"/>' +
      '<rect x="19" y="7"  width="10" height="34" rx="5" style="fill:var(--sn-white)"/>' +
      '<rect x="31" y="14" width="10" height="26" rx="5" style="fill:var(--m-cream)"/></g>' },

    { key: 'oil', name: '참기름병', svg:
      '<path d="M20 9h8v5l6 8v19a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V22l6-8z"' +
      ' style="fill:var(--m-oil);stroke:var(--m-brown-d)" stroke-width="2" stroke-linejoin="round"/>' +
      '<rect x="18" y="4" width="12" height="6" rx="2" style="fill:var(--m-brown-d)"/>' +
      '<rect x="17" y="27" width="14" height="10" rx="2" style="fill:var(--m-cream)" opacity="0.9"/>' },

    { key: 'chili', name: '붉은 고추', svg:
      '<path d="M31 13c7 5 8 15 3 22-5 8-15 10-21 5-4-4-2-9 3-11 6-3 11-8 15-16z"' +
      ' style="fill:var(--m-red2)"/>' +
      '<path d="M27 14c1-6 5-8 9-8" fill="none" style="stroke:var(--m-green-d)"' +
      ' stroke-width="3.4" stroke-linecap="round"/>' },

    { key: 'pot', name: '화분', svg:
      '<path d="M24 20c0-7-5-11-11-12 1 7 5 11 11 12z" style="fill:var(--m-green)"/>' +
      '<path d="M24 20c0-7 5-11 11-12-1 7-5 11-11 12z" style="fill:var(--m-green-d)"/>' +
      '<path d="M24 21V9" fill="none" style="stroke:var(--m-green-d)" stroke-width="2.4"/>' +
      '<rect x="9" y="21" width="30" height="7" rx="2" style="fill:var(--m-terra-d)"/>' +
      '<path d="M12 28h24l-3 14a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3z" style="fill:var(--m-terra)"/>' },

    { key: 'foxtail', name: '강아지풀', svg:
      '<path d="M24 44V24" fill="none" style="stroke:var(--m-green-d)" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="24" cy="15" rx="7" ry="12" style="fill:var(--m-green)"/>' +
      '<g fill="none" style="stroke:var(--m-green-d)" stroke-width="2" stroke-linecap="round">' +
      '<path d="M17 8 13 5M17 15l-5-2M17 22l-5 2M31 8l4-3M31 15l5-2M31 22l5 2"/></g>' },

    { key: 'onggi', name: '옹기', svg:
      '<path d="M24 10c9 0 15 7 15 16s-6 16-15 16S9 35 9 26s6-16 15-16z" style="fill:var(--m-brown)"/>' +
      '<ellipse cx="24" cy="11" rx="9" ry="3.6" style="fill:var(--m-brown-d)"/>' +
      '<path d="M12 24c8 3.5 16 3.5 24 0" fill="none" style="stroke:var(--m-brown-d)" stroke-width="2.2"/>' },

    { key: 'namul', name: '나물바구니', svg:
      '<ellipse cx="17" cy="18" rx="7" ry="4.5" style="fill:var(--m-green)"/>' +
      '<ellipse cx="31" cy="18" rx="7" ry="4.5" style="fill:var(--m-green-d)"/>' +
      '<path d="M15 22c-2-8 4-13 9-13s11 5 9 13" fill="none" style="stroke:var(--m-green-d)" stroke-width="3"/>' +
      '<path d="M7 23h34l-4 18a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2z" style="fill:var(--m-terra)"/>' +
      '<path d="M7 23h34" fill="none" style="stroke:var(--m-brown-d)" stroke-width="3.2" stroke-linecap="round"/>' },

    { key: 'fish', name: '붕어빵', svg:
      '<path d="M15 24c5-9 13-13 20-13 6 0 10 5 10 13s-4 13-10 13c-7 0-15-4-20-13z"' +
      ' style="fill:var(--m-gold2);stroke:var(--m-brown-d)" stroke-width="2" stroke-linejoin="round"/>' +
      '<path d="M15 24 4 14v20z" style="fill:var(--m-gold2);stroke:var(--m-brown-d)"' +
      ' stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="37" cy="20" r="2.2" style="fill:var(--m-brown-d)"/>' +
      '<path d="M22 18c2 3 2 9 0 12" fill="none" style="stroke:var(--m-brown-d)" stroke-width="1.8"/>' },

    { key: 'injeolmi', name: '인절미', svg:
      '<rect x="8" y="18" width="26" height="22" rx="4" style="fill:var(--m-bean)"/>' +
      '<rect x="14" y="10" width="26" height="22" rx="4" style="fill:var(--m-bean-l)"/>' +
      '<g style="fill:var(--m-brown-d)" opacity="0.75">' +
      '<circle cx="20" cy="17" r="1.5"/><circle cx="28" cy="15" r="1.3"/><circle cx="34" cy="21" r="1.5"/>' +
      '<circle cx="22" cy="26" r="1.3"/><circle cx="31" cy="27" r="1.5"/>' +
      '<circle cx="14" cy="30" r="1.3"/><circle cx="24" cy="35" r="1.4"/></g>' },

    { key: 'berry', name: '딸기', svg:
      '<path d="M24 44c-8-5-13-12-13-20 0-5 5-8 13-8s13 3 13 8c0 8-5 15-13 20z" style="fill:var(--m-red2)"/>' +
      '<path d="M24 17c-4-5-9-6-14-5 2 5 7 7 14 7s12-2 14-7c-5-1-10 0-14 5z" style="fill:var(--m-green)"/>' +
      '<g style="fill:var(--m-cream)">' +
      '<ellipse cx="19" cy="24" rx="1.5" ry="2"/><ellipse cx="29" cy="24" rx="1.5" ry="2"/>' +
      '<ellipse cx="24" cy="30" rx="1.5" ry="2"/><ellipse cx="17" cy="32" rx="1.4" ry="1.9"/>' +
      '<ellipse cx="31" cy="32" rx="1.4" ry="1.9"/><ellipse cx="24" cy="38" rx="1.3" ry="1.8"/></g>' },

    { key: 'corn', name: '옥수수', svg:
      '<path d="M15 15c-7 5-9 14-6 25 7-2 10-9 10-18z" style="fill:var(--m-green)"/>' +
      '<path d="M33 15c7 5 9 14 6 25-7-2-10-9-10-18z" style="fill:var(--m-green-d)"/>' +
      '<ellipse cx="24" cy="26" rx="9" ry="18" style="fill:var(--m-gold2)"/>' +
      '<g fill="none" style="stroke:var(--m-brown-d)" stroke-width="1.4" opacity="0.6">' +
      '<path d="M16 19h16M15 26h18M16 33h16M24 9v34"/></g>' },

    { key: 'flower', name: '국화', svg: chrysanthemum() }
  ];

  function iconSVG(key) {
    var it = null;
    for (var i = 0; i < ITEMS.length; i++) { if (ITEMS[i].key === key) { it = ITEMS[i]; break; } }
    if (!it) return '';
    return '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
           it.svg + '</svg>';
  }

  /* 카드 뒷면: 성나미 실루엣 (경량 — 카드마다 반복되므로 노드 수 최소화) */
  var BACK_SVG =
    '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
      '<g style="fill:var(--c-on-gold)">' +
        '<path d="M13 20q-2-9 4-13 4-3 6 3l1 9z"/>' +
        '<path d="M35 20q2-9-4-13-4-3-6 3l-1 9z"/>' +
        '<path d="M24 3q5.5 4 5.5 11.5V20h-11v-5.5Q18.5 7 24 3z"/>' +
        '<ellipse cx="24" cy="32" rx="14" ry="12.5"/>' +
        '<ellipse cx="9"  cy="36" rx="4.5" ry="3.6"/>' +
        '<ellipse cx="39" cy="36" rx="4.5" ry="3.6"/>' +
      '</g>' +
    '</svg>';

  function nameOf(key) {
    for (var i = 0; i < ITEMS.length; i++) { if (ITEMS[i].key === key) return ITEMS[i].name; }
    return '물건';
  }

  /* ───────────────────────── DOM ───────────────────────── */

  var elStage, elBoard, elStart, elStartBtn, elRestart, elDiffRow, elNami, elHint;
  var elTime, elTimeItem, elPairs, elTries, elStreak;

  /* ───────────────────────── 상태 ───────────────────────── */

  var diffKey = 'easy';
  var st = null;
  var gameLoop = null;
  var ended = false;          // gameOver 중복 방지 플래그
  var paused = false;

  function freshState(cfg) {
    return {
      cfg: cfg,
      phase: 'PREVIEW',       // PREVIEW | PLAY | DONE
      deck: [],
      nodes: [],
      first: null,
      lock: true,
      pairs: 0,
      tries: 0,
      misses: 0,
      streak: 0,
      maxStreak: 0,
      timeLeft: cfg.time,
      lastBeepSec: -1,
      hintTimer: 0
    };
  }

  /* ───────────────────────── 입력 헬퍼 ───────────────────────── */

  /** pointerdown + Enter/Space 활성화. core onTap 이 양쪽을 모두 처리한다 */
  function onActivate(node, fn) {
    if (!node) return;
    U.onTap(node, function (e) {
      if (e && e.preventDefault) e.preventDefault();
      fn(e);
    });
  }

  /* ───────────────────────── 덱 ───────────────────────── */

  function buildDeck(pairCount) {
    var keys = ITEMS.map(function (it) { return it.key; });
    var picked = U.shuffle(keys).slice(0, pairCount);
    return U.shuffle(picked.concat(picked)).map(function (key, i) {
      return { id: i, key: key, flipped: false, matched: false };
    });
  }

  /* ───────────────────────── 렌더 ───────────────────────── */

  function cardLabel(c, i) {
    if (c.matched)  return '카드 ' + (i + 1) + ', ' + nameOf(c.key) + ' 짝 완성';
    if (c.flipped)  return '카드 ' + (i + 1) + ', ' + nameOf(c.key);
    return '카드 ' + (i + 1) + ', 뒤집히지 않음';
  }

  function buildBoard() {
    elBoard.innerHTML = '';
    elBoard.style.setProperty('--cols', String(st.cfg.cols));
    elBoard.classList.toggle('is-hard', diffKey === 'hard');
    st.nodes = [];

    st.deck.forEach(function (c, i) {
      var btn = U.el('button', 'mcard');
      btn.type = 'button';
      btn.setAttribute('data-i', String(i));
      btn.setAttribute('aria-label', cardLabel(c, i));
      btn.innerHTML =
        '<span class="mcard__inner">' +
          '<span class="mcard__face mcard__face--back">' + BACK_SVG + '</span>' +
          '<span class="mcard__face mcard__face--front">' + iconSVG(c.key) + '</span>' +
        '</span>';

      onActivate(btn, function () { onFlip(i); });

      elBoard.appendChild(btn);
      st.nodes.push(btn);
    });
  }

  function paintCard(i) {
    var c = st.deck[i], n = st.nodes[i];
    if (!n) return;
    n.classList.toggle('is-flipped', c.flipped || c.matched);
    n.classList.toggle('is-matched', c.matched);
    n.setAttribute('aria-label', cardLabel(c, i));
  }

  function paintAll() {
    for (var i = 0; i < st.deck.length; i++) paintCard(i);
  }

  function renderHUD() {
    U.bump(elPairs,  st.pairs + '/' + st.cfg.pairs);
    U.bump(elTries,  String(st.tries));
    U.bump(elStreak, String(st.streak));
  }

  function renderTime() {
    var left = Math.max(0, st.timeLeft);
    elTime.textContent = U.formatTime(left);
    elTimeItem.classList.toggle('is-warning', st.phase === 'PLAY' && left <= 20);
  }

  function setHint(html) { elHint.innerHTML = html; }
  function namiFace(expr) { SNM.mascot.setExpression(elNami, expr); }

  /* ───────────────────────── 루프 ───────────────────────── */

  function update(dt) {
    if (!st || st.phase !== 'PLAY' || paused) return;

    st.timeLeft -= dt;

    // 20초 이하 경고 비프 (초당 1회)
    if (st.timeLeft <= 20 && st.timeLeft > 0) {
      var sec = Math.ceil(st.timeLeft);
      if (sec !== st.lastBeepSec) {
        st.lastBeepSec = sec;
        SNM.audio.sfx.tick();
        if (sec === 20) namiFace('surprised');
      }
    }

    // 잔여 짝 2개 이하 → 8초마다 힌트 흔들림
    if (st.cfg.pairs - st.pairs <= 2 && st.cfg.pairs - st.pairs > 0) {
      st.hintTimer += dt;
      if (st.hintTimer >= 8) { st.hintTimer = 0; hintShake(); }
    }

    if (st.timeLeft <= 0) {
      st.timeLeft = 0;
      finish(false);
    }
  }

  function render() {
    if (st && st.phase === 'PLAY') renderTime();
  }

  function hintShake() {
    if (U.reduceMotion()) return;
    st.nodes.forEach(function (n, i) {
      if (st.deck[i].matched) return;
      n.classList.remove('is-hint');
      void n.offsetWidth;
      n.classList.add('is-hint');
    });
    U.after(700, function () {
      st.nodes.forEach(function (n) { n.classList.remove('is-hint'); });
    });
  }

  /* ───────────────────────── 카드 뒤집기 ───────────────────────── */

  function onFlip(i) {
    if (!st || st.phase !== 'PLAY' || st.lock) return;
    var card = st.deck[i];
    if (!card || card.flipped || card.matched) return;

    card.flipped = true;
    paintCard(i);
    SNM.audio.beep(660, 60, 'triangle');

    if (st.first === null) { st.first = i; return; }

    var a = st.first, b = i;
    st.first = null;
    st.lock = true;
    st.tries += 1;

    var isMatch = (st.deck[a].key === st.deck[b].key);

    U.after(isMatch ? 350 : 750, function () {
      if (!st || st.phase !== 'PLAY') return;

      if (isMatch) {
        st.deck[a].matched = st.deck[b].matched = true;
        st.pairs += 1;
        st.streak += 1;
        if (st.streak > st.maxStreak) st.maxStreak = st.streak;
        SNM.audio.sfx.good();
        if (st.streak >= 2) SNM.audio.sfx.combo(st.streak);
        namiFace('happy');
        setHint('<b>' + nameOf(st.deck[a].key) + '</b> 짝 완성! 연속 ' + st.streak + '회');
      } else {
        st.deck[a].flipped = st.deck[b].flipped = false;
        st.streak = 0;
        st.misses += 1;
        SNM.audio.sfx.bad();
        namiFace('sad');
        st.nodes[a].classList.add('is-wrong');
        st.nodes[b].classList.add('is-wrong');
        U.after(450, function () {
          if (st.nodes[a]) st.nodes[a].classList.remove('is-wrong');
          if (st.nodes[b]) st.nodes[b].classList.remove('is-wrong');
        });
        setHint('아쉬워요! 위치를 기억해 두세요.');
      }

      paintCard(a); paintCard(b);
      renderHUD();
      st.lock = false;

      if (st.pairs >= st.cfg.pairs) finish(true);
      else U.after(900, function () { if (st && st.phase === 'PLAY') namiFace('default'); });
    });
  }

  /* ───────────────────────── 종료 ───────────────────────── */

  function finish(cleared) {
    if (ended) return;          // gameOver 중복 방지
    ended = true;
    st.phase = 'DONE';
    st.lock = true;
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }

    var cfg          = st.cfg;
    var remainSec    = cleared ? Math.floor(Math.max(0, st.timeLeft)) : 0;
    var basePoints   = st.pairs * 120;
    var timeBonus    = remainSec * 15;
    var missPenalty  = st.misses * 25;
    var perfectBonus = (st.misses === 0 && cleared) ? 800 : 0;
    var streakBonus  = st.maxStreak * 60;

    var raw   = basePoints + timeBonus + perfectBonus + streakBonus - missPenalty;
    var FINAL = Math.max(0, Math.round(raw * cfg.mul * (cleared ? 1 : 0.5)));

    renderTime();
    namiFace(cleared ? 'happy' : 'sad');

    if (cleared) { SNM.audio.sfx.clear(); SNM.ui.confetti(28); }

    var rows = [
      ['난이도', cfg.label + ' (×' + cfg.mul.toFixed(1) + ')'],
      ['맞춘 짝', st.pairs + ' / ' + cfg.pairs + '  (' + U.fmtNum(basePoints) + '점)'],
      ['남은 시간', U.formatTime(remainSec) + '  (+' + U.fmtNum(timeBonus) + ')'],
      ['최대 연속', st.maxStreak + '회  (+' + U.fmtNum(streakBonus) + ')'],
      ['실패 시도', st.misses + '회  (-' + U.fmtNum(missPenalty) + ')']
    ];
    if (perfectBonus) rows.push(['퍼펙트 보너스', '+' + U.fmtNum(perfectBonus)]);
    if (!cleared)     rows.push(['시간 초과', '점수 ×0.5']);

    SNM.ui.gameOver({
      gameId: 'moran-memory',
      score: Math.round(FINAL),
      meta: { clearedHard: (diffKey === 'hard' && cleared) },
      title: cleared ? '🎉 모두 찾았어요!' : '장이 파했어요!',
      grade: gradeOf(FINAL),
      mascot: cleared ? 'happy' : 'sad',
      rows: rows,
      retry: function () { U.after(60, function () { startGame(diffKey); }); }
    });

    setHint(cleared
      ? '모란민속5일장은 매월 4·9일에 열리는 성남의 대표 전통시장입니다.'
      : '다시 도전해 보세요! 카드 위치를 소리 내어 외우면 기억에 오래 남아요.');
  }

  /* ───────────────────────── 시작 / 재시작 ───────────────────────── */

  function startGame(key) {
    diffKey = (DIFF[key] ? key : 'easy');
    var cfg = DIFF[diffKey];

    ended = false;
    paused = false;
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }

    st = freshState(cfg);
    st.deck = buildDeck(cfg.pairs);
    buildBoard();

    elStart.hidden = true;
    elBoard.hidden = false;
    renderHUD();
    renderTime();
    namiFace('surprised');
    setHint('👀 위치를 기억하세요! 잠시 후 카드가 뒤집힙니다.');

    // 오프닝 프리뷰: 전체 공개
    st.deck.forEach(function (c) { c.flipped = true; });
    paintAll();

    gameLoop = U.loop(update, render);

    U.after(cfg.preview, function () {
      if (!st || st.phase !== 'PREVIEW') return;
      st.deck.forEach(function (c) { c.flipped = false; });
      paintAll();
      st.phase = 'PLAY';
      st.lock = false;
      namiFace('default');
      setHint('같은 물건 두 장을 찾아 짝을 맞추세요!');
      SNM.audio.sfx.start();
    });
  }

  function toStartScreen() {
    if (gameLoop) { gameLoop.stop(); gameLoop = null; }
    ended = true;                 // 진행 중 취소는 점수 미제출
    if (st) { st.phase = 'DONE'; st.lock = true; }
    elBoard.innerHTML = '';
    elBoard.hidden = true;
    elStart.hidden = false;
    elTime.textContent = U.formatTime(DIFF[diffKey].time);
    elPairs.textContent = '0/' + DIFF[diffKey].pairs;
    elTries.textContent = '0';
    elStreak.textContent = '0';
    elTimeItem.classList.remove('is-warning');
    namiFace('default');
    setHint('난이도를 고르고 [시작하기]를 누르세요.');
  }

  /* ───────────────────────── 입력 ───────────────────────── */

  function selectDiff(key, node) {
    if (!DIFF[key]) return;
    diffKey = key;
    U.$$('.diff-btn', elDiffRow).forEach(function (b) {
      b.classList.remove('is-active');
      b.setAttribute('aria-pressed', 'false');
    });
    if (node) { node.classList.add('is-active'); node.setAttribute('aria-pressed', 'true'); }
    SNM.audio.sfx.tap();
    var cfg = DIFF[key];
    setHint(cfg.label + ' · ' + cfg.pairs + '쌍 · ' + cfg.time + '초 · 점수 ×' + cfg.mul.toFixed(1));
  }

  function onRestart() {
    SNM.audio.sfx.tap();
    if (st && st.phase === 'PLAY') {
      SNM.ui.confirm({
        title: '진행을 그만둘까요?',
        message: '지금까지의 점수는 저장되지 않습니다.',
        yes: '난이도 다시 선택', no: '계속하기', danger: true
      }, toStartScreen);
    } else {
      toStartScreen();
    }
  }

  function bindInput() {
    U.$$('.diff-btn', elDiffRow).forEach(function (btn) {
      onActivate(btn, function () { selectDiff(btn.getAttribute('data-diff'), btn); });
    });

    onActivate(elStartBtn, function () { SNM.audio.sfx.tap(); startGame(diffKey); });
    onActivate(elRestart, onRestart);

    // 방향키로 카드 간 이동
    elBoard.addEventListener('keydown', function (e) {
      var map = { ArrowLeft: -1, ArrowRight: 1 };
      var cols = st ? st.cfg.cols : 4;
      var delta = map[e.key];
      if (e.key === 'ArrowUp')   delta = -cols;
      if (e.key === 'ArrowDown') delta = cols;
      if (delta == null) return;
      var cur = st ? st.nodes.indexOf(document.activeElement) : -1;
      if (cur < 0) return;
      e.preventDefault();
      var next = U.clamp(cur + delta, 0, st.nodes.length - 1);
      st.nodes[next].focus();
    });

    // 탭 전환 시 타이머 일시정지
    document.addEventListener('visibilitychange', function () {
      paused = document.hidden;
    });
  }

  /* ───────────────────────── 초기화 ───────────────────────── */

  function init() {
    SNM.ui.mountHeader('../..', '모란시장 짝 맞추기', true);

    elStage    = U.$('#stage');
    elBoard    = U.$('#board');
    elStart    = U.$('#startOverlay');
    elStartBtn = U.$('#startBtn');
    elRestart  = U.$('#restartBtn');
    elDiffRow  = U.$('#diffRow');
    elNami     = U.$('#stageNami');
    elHint     = U.$('#hint');
    elTime     = U.$('#hudTime');
    elTimeItem = U.$('#hudTimeItem');
    elPairs    = U.$('#hudPairs');
    elTries    = U.$('#hudTries');
    elStreak   = U.$('#hudStreak');

    SNM.mascot.mount(elNami, 'default', 52, { idle: true });
    SNM.mascot.mount(U.$('#startMascot'), 'happy', 120, { idle: true, label: '성나미' });

    elBoard.hidden = true;
    elTime.textContent = U.formatTime(DIFF.easy.time);
    elPairs.textContent = '0/' + DIFF.easy.pairs;

    bindInput();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
