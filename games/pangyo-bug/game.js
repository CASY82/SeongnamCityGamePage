/* ============================================================
   판교 버그 잡기 — pangyo-bug
   3×3 판교 오피스 창문에서 튀어나오는 버그를 60초간 잡는 반응속도 게임.
   전역 오염 방지를 위해 IIFE 로 감쌈.
   ============================================================ */
(function () {
  'use strict';

  var U = SNM.util, UI = SNM.ui, AUD = SNM.audio;

  var GAME_ID   = 'pangyo-bug';
  var DURATION  = 60;   // 초
  var CELLS     = 9;
  var MAX_MISFIRE = 5;
  var COOLDOWN  = 120;  // ms — 연타 방지

  /* ── DOM 참조 ── */
  var elGrid, elTime, elScore, elCombo, elLives, elBar, elLvChip,
      elStage, elOverlay, elGlow, elHint, btnStart, btnRestart;
  var cellEls = [];

  var st = null;          // 게임 상태
  var glowTimer = 0;
  var runId = 0;          // 재시작 시 이전 판의 지연 콜백을 무효화

  /* ══════════════════════════════════════════
     SVG 에셋
     ══════════════════════════════════════════ */

  /** 버그 아이콘. gold=true 면 골든 버그 */
  function bugArt(gold) {
    var body   = gold ? '#F6AB00' : '#005BAC';
    var bodyHi = gold ? '#FFD466' : '#4D96D6';
    var line   = gold ? '#C98A00' : '#00417A';
    var s = '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">';
    // 다리 6개
    s += '<g stroke="' + line + '" stroke-width="5" stroke-linecap="round">' +
           '<path d="M32 44 L14 34"/><path d="M32 56 L12 56"/><path d="M32 68 L15 79"/>' +
           '<path d="M68 44 L86 34"/><path d="M68 56 L88 56"/><path d="M68 68 L85 79"/>' +
         '</g>';
    // 더듬이
    s += '<g stroke="' + line + '" stroke-width="4.5" stroke-linecap="round" fill="none">' +
           '<path d="M42 28 Q34 14 24 12"/><path d="M58 28 Q66 14 76 12"/>' +
         '</g>' +
         '<circle cx="23" cy="11" r="4.5" fill="' + body + '"/>' +
         '<circle cx="77" cy="11" r="4.5" fill="' + body + '"/>';
    // 몸통
    s += '<ellipse cx="50" cy="58" rx="24" ry="27" fill="' + body + '" stroke="' + line + '" stroke-width="3"/>' +
         '<path d="M26 52 Q50 44 74 52" stroke="' + line + '" stroke-width="3" fill="none"/>' +
         '<path d="M27 66 Q50 58 73 66" stroke="' + line + '" stroke-width="3" fill="none"/>' +
         '<ellipse cx="41" cy="52" rx="7" ry="9" fill="' + bodyHi + '" opacity=".65"/>';
    // 머리 + 눈
    s += '<circle cx="50" cy="31" r="15" fill="' + body + '" stroke="' + line + '" stroke-width="3"/>' +
         '<circle cx="44" cy="29" r="4" fill="#FFFFFF"/><circle cx="56" cy="29" r="4" fill="#FFFFFF"/>' +
         '<circle cx="44.8" cy="29.8" r="2" fill="#1A2027"/><circle cx="56.8" cy="29.8" r="2" fill="#1A2027"/>';
    if (gold) {
      s += SNM.mascot.star(16, 22, 7, '#FFF3D6') +
           SNM.mascot.star(86, 24, 6, '#FFF3D6') +
           SNM.mascot.star(20, 84, 5, '#FFF3D6') +
           SNM.mascot.star(84, 86, 6, '#FFF3D6');
    }
    return s + '</svg>';
  }

  /** 함정 — 성나미 (공용 마스코트 재사용) */
  function namiArt() {
    return SNM.mascot.svg('surprised', 100, { cls: 'nami-pop' });
  }

  /** 타격 이펙트 — 방사형 8선 + 링 */
  function splashArt(color) {
    var s = '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
            '<circle cx="50" cy="50" r="28" fill="none" stroke="' + color + '" stroke-width="6" opacity=".85"/>' +
            '<g stroke="' + color + '" stroke-width="6" stroke-linecap="round">';
    for (var i = 0; i < 8; i++) {
      var a = (Math.PI / 4) * i;
      s += '<path d="M' + (50 + Math.cos(a) * 32).toFixed(1) + ' ' + (50 + Math.sin(a) * 32).toFixed(1) +
           ' L' + (50 + Math.cos(a) * 46).toFixed(1) + ' ' + (50 + Math.sin(a) * 46).toFixed(1) + '"/>';
    }
    return s + '</g></svg>';
  }

  /* ══════════════════════════════════════════
     난이도 파라미터
     ══════════════════════════════════════════ */
  function currentLevel() {
    var elapsed = DURATION - st.timeLeft;
    return U.clamp(1 + Math.floor(elapsed / 10), 1, 6);
  }
  function spawnInterval(lv) { return Math.max(360, 1000 - (lv - 1) * 130); }
  function aliveDuration(lv) { return Math.max(560, 1400 - (lv - 1) * 170); }
  function simultaneousMax(lv) { return Math.min(3, 1 + Math.floor((lv - 1) / 2)); }
  function trapRate(lv) { return lv >= 4 ? 0.22 : 0.16; }

  /* ══════════════════════════════════════════
     상태
     ══════════════════════════════════════════ */
  function newState() {
    return {
      started: false, ended: false, paused: false,
      timeLeft: DURATION, shownSec: DURATION,
      score: 0, combo: 0, maxCombo: 0,
      hits: 0, misses: 0, misfire: 0, strays: 0,
      cells: [null, null, null, null, null, null, null, null, null],
      spawnId: 0, loop: null, cursor: 4
    };
  }

  /* ══════════════════════════════════════════
     렌더링
     ══════════════════════════════════════════ */
  function labelOf(i, c) {
    var n = (i + 1) + '번 창문, ';
    if (!c) return n + '비어 있음';
    if (c.kind === 'nami') return n + '성나미 — 치지 마세요';
    if (c.kind === 'gold') return n + '골든 버그';
    return n + '버그';
  }

  function renderCell(i) {
    var c = st.cells[i], btn = cellEls[i];
    var tgt = btn.querySelector('.win-cell__target');
    btn.className = 'win-cell' + (c ? ' is-' + c.kind : '');
    tgt.innerHTML = !c ? '' : (c.kind === 'nami' ? namiArt() : bugArt(c.kind === 'gold'));
    btn.setAttribute('aria-label', labelOf(i, c));
  }

  function paintHud() {
    var sec = Math.ceil(st.timeLeft);
    if (sec !== st.shownSec) {
      st.shownSec = sec;
      elTime.textContent = sec;
      elTime.parentNode.classList.toggle('is-warning', sec <= 10);
    }
    elBar.firstElementChild.style.width = (st.timeLeft / DURATION * 100).toFixed(2) + '%';
    elBar.classList.toggle('is-warning', st.timeLeft <= 10);
  }

  function paintLives() {
    var spans = elLives.children, i;
    for (i = 0; i < spans.length; i++) {
      spans[i].classList.toggle('is-lost', i < st.misfire);
    }
    elLives.setAttribute('aria-label', '성나미 오타격 ' + st.misfire + ' / ' + MAX_MISFIRE);
  }

  function pulseGlow() {
    if (U.reduceMotion()) return;
    elGlow.classList.add('is-on');
    clearTimeout(glowTimer);
    glowTimer = setTimeout(function () { elGlow.classList.remove('is-on'); }, 260);
  }

  /* ══════════════════════════════════════════
     스폰 / 디스폰
     ══════════════════════════════════════════ */
  function scheduleSpawn(myRun) {
    if (st.ended || myRun !== runId) return;
    var lv = currentLevel();
    var jitter = 0.8 + Math.random() * 0.4;
    st.spawnId = U.after(spawnInterval(lv) * jitter, function () {
      if (st.ended || myRun !== runId) return;
      if (!st.paused) spawnOne();
      scheduleSpawn(myRun);
    });
  }

  function spawnOne() {
    var lv = currentLevel();
    var alive = 0, free = [], i;
    for (i = 0; i < CELLS; i++) {
      if (st.cells[i]) alive++; else free.push(i);
    }
    if (alive >= simultaneousMax(lv) || !free.length) return;

    var idx = free[(Math.random() * free.length) | 0];
    var r = Math.random();
    var trap = trapRate(lv);
    var kind = r < 0.08 ? 'gold' : (r < 0.08 + trap ? 'nami' : 'bug');
    var dur = aliveDuration(lv);

    st.cells[idx] = {
      kind: kind,
      spawnAt: performance.now(),
      dur: dur,
      timerId: U.after(dur, function () { despawn(idx, true); })
    };
    renderCell(idx);
  }

  /** natural=true 이면 자연 소멸(놓침) */
  function despawn(i, natural) {
    var c = st.cells[i];
    if (!c) return;
    clearTimeout(c.timerId);
    st.cells[i] = null;
    renderCell(i);

    if (natural && c.kind !== 'nami') {
      st.misses++;
      if (st.combo > 0) { st.combo = 0; U.bump(elCombo, 'x0'); }
    }
  }

  function clearAllCells() {
    for (var i = 0; i < CELLS; i++) {
      var c = st.cells[i];
      if (c) clearTimeout(c.timerId);
      st.cells[i] = null;
      renderCell(i);
    }
  }

  /* ══════════════════════════════════════════
     타격 판정
     ══════════════════════════════════════════ */
  function centerOf(btn) {
    var r = btn.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.32 };
  }

  function cooldown(btn) {
    btn.disabled = true;
    U.after(COOLDOWN, function () { btn.disabled = false; });
  }

  function showSplash(btn, color) {
    if (U.reduceMotion()) return;
    var s = U.el('div', 'splash', splashArt(color));
    btn.appendChild(s);
    U.after(420, function () { if (s.parentNode) s.parentNode.removeChild(s); });
  }

  function hit(i) {
    if (!st.started || st.ended || st.paused) return;
    var btn = cellEls[i];
    if (btn.disabled) return;
    var c = st.cells[i];
    var p = centerOf(btn);
    cooldown(btn);

    /* 빈 셀 헛클릭 */
    if (!c) {
      st.strays++;
      st.score -= 20;
      AUD.sfx.bad();
      UI.floatText(p.x, p.y, '-20', 'var(--sn-gray-600)');
      U.bump(elScore, U.fmtNum(Math.max(0, st.score)));
      return;
    }

    /* 성나미 오타격 */
    if (c.kind === 'nami') {
      st.misfire++;
      st.score -= 150;
      st.combo = 0;
      despawn(i, false);
      btn.classList.add('is-wrong');
      U.after(300, function () { btn.classList.remove('is-wrong'); });
      AUD.sfx.bad();
      UI.floatText(p.x, p.y, '-150', 'var(--sn-red)');
      U.bump(elScore, U.fmtNum(Math.max(0, st.score)));
      U.bump(elCombo, 'x0');
      paintLives();
      say(st.misfire >= MAX_MISFIRE
        ? '빌드 실패…'
        : '성나미는 동료예요! (' + st.misfire + '/' + MAX_MISFIRE + ')');
      if (st.misfire >= MAX_MISFIRE) endGame('fail');
      return;
    }

    /* 버그 / 골든 버그 명중 */
    var gold = (c.kind === 'gold');
    var reactionMs = performance.now() - c.spawnAt;
    var ratio = 1 - (reactionMs / c.dur);
    var speedBonus = Math.round(Math.max(0, ratio) * 120) * (gold ? 2 : 1);
    var base = gold ? 300 : 100;

    st.hits++;
    st.combo++;
    if (st.combo > st.maxCombo) st.maxCombo = st.combo;

    var comboMul = Math.min(3.0, 1 + Math.floor(st.combo / 5) * 0.2);
    var gain = Math.round((base + speedBonus) * comboMul);
    st.score += gain;

    despawn(i, false);
    showSplash(btn, gold ? '#F6AB00' : '#005BAC');
    UI.floatText(p.x, p.y, '+' + gain, gold ? 'var(--sn-gold)' : 'var(--sn-blue)');
    U.bump(elScore, U.fmtNum(Math.max(0, st.score)));
    U.bump(elCombo, 'x' + st.combo);

    if (st.combo % 5 === 0) { AUD.sfx.combo(st.combo); pulseGlow(); say('콤보 x' + st.combo + '! 배수 ' + comboMul.toFixed(1)); }
    else AUD.sfx.good();
  }

  function say(msg) { elHint.textContent = msg; }

  /* ══════════════════════════════════════════
     시작 / 종료
     ══════════════════════════════════════════ */
  function startRun() {
    runId++;
    st = newState();
    clearAllCells();
    paintLives();
    elScore.textContent = '0';
    elCombo.textContent = 'x0';
    elTime.textContent = String(DURATION);
    elLvChip.textContent = 'Lv.1';
    paintHud();
    elOverlay.hidden = true;
    say('버그를 빠르게 잡을수록 고득점!');

    var myRun = runId;
    UI.countdown(elStage, function () {
      if (!st || st.ended || myRun !== runId) return;
      st.started = true;
      scheduleSpawn(myRun);
      st.loop = U.loop(function (dt) {
        if (!st.started || st.ended || st.paused) return;
        st.timeLeft -= dt;
        var lv = currentLevel();
        if (elLvChip.textContent !== 'Lv.' + lv) elLvChip.textContent = 'Lv.' + lv;
        if (st.timeLeft <= 0) { st.timeLeft = 0; paintHud(); endGame('time'); return; }
        paintHud();
      }, null, 1 / 60);
    });
  }

  function gradeOf(s) {
    if (s < 1500) return '판교 인턴';
    if (s < 3000) return '주니어 개발자';
    if (s < 5000) return '시니어 개발자';
    return '판교 테크리드';
  }

  function endGame(reason) {
    if (!st || st.ended) return;
    st.ended = true;          // ★ 중복 종료 방지 플래그
    st.started = false;

    if (st.loop) { st.loop.stop(); st.loop = null; }
    clearTimeout(st.spawnId);
    clearAllCells();

    var attempts = st.hits + st.misses + st.misfire;
    var accuracy = attempts > 0 ? (st.hits / attempts) : 0;
    var accuracyBonus = Math.round(accuracy * 600);
    var maxComboBonus = st.maxCombo * 15;
    var finalScore = Math.max(0, Math.round(st.score + accuracyBonus + maxComboBonus));

    var failed = (reason === 'fail');

    UI.gameOver({
      gameId: GAME_ID,
      score: finalScore,
      meta: { maxCombo: st.maxCombo },     // ★ 뱃지 판정 키
      title: failed ? '빌드 실패!' : '게임 종료!',
      grade: gradeOf(finalScore),
      mascot: failed ? 'sad' : 'default',
      rows: [
        ['잡은 버그', U.fmtNum(st.hits) + '마리'],
        ['놓친 버그', U.fmtNum(st.misses) + '마리'],
        ['성나미 오타격', st.misfire + '회'],
        ['최대 콤보', 'x' + st.maxCombo],
        ['정확도', Math.round(accuracy * 100) + '%'],
        ['정확도 보너스', '+' + U.fmtNum(accuracyBonus)],
        ['콤보 보너스', '+' + U.fmtNum(maxComboBonus)]
      ],
      retry: function () { startRun(); }
    });
  }

  /* ══════════════════════════════════════════
     입력
     ══════════════════════════════════════════ */
  function focusCell(i) {
    st.cursor = U.clamp(i, 0, CELLS - 1);
    cellEls[st.cursor].focus();
  }

  function onKey(e) {
    if (!st || !st.started || st.ended) return;
    var k = e.key, code = e.code || '';

    // 숫자키 1~9 / 넘패드 1~9 → 좌상=1 … 우하=9
    if (k >= '1' && k <= '9') {
      e.preventDefault();
      hit(parseInt(k, 10) - 1);
      return;
    }
    if (/^Numpad[1-9]$/.test(code)) {
      e.preventDefault();
      // 넘패드는 물리 배열이 아래에서 위 → 화면 3×3 로 매핑
      var np = parseInt(code.slice(6), 10);          // 1..9
      var row = 2 - Math.floor((np - 1) / 3);        // 넘패드 1~3 = 아래줄
      var col = (np - 1) % 3;
      hit(row * 3 + col);
      return;
    }
    // 방향키 커서 이동
    var cur = st.cursor, cx = cur % 3, cy = (cur / 3) | 0;
    if (k === 'ArrowLeft')      { e.preventDefault(); focusCell(cy * 3 + Math.max(0, cx - 1)); }
    else if (k === 'ArrowRight'){ e.preventDefault(); focusCell(cy * 3 + Math.min(2, cx + 1)); }
    else if (k === 'ArrowUp')   { e.preventDefault(); focusCell(Math.max(0, cy - 1) * 3 + cx); }
    else if (k === 'ArrowDown') { e.preventDefault(); focusCell(Math.min(2, cy + 1) * 3 + cx); }
  }

  function buildGrid() {
    var i;
    for (i = 0; i < CELLS; i++) {
      var btn = U.el('button', 'win-cell');
      btn.type = 'button';
      btn.dataset.i = String(i);
      btn.innerHTML = '<span class="win-cell__glass"></span><span class="win-cell__target"></span>';
      btn.setAttribute('aria-label', (i + 1) + '번 창문, 비어 있음');
      (function (idx, node) {
        // pointerdown 즉시 판정 (지연 최소화)
        node.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          st.cursor = idx;
          hit(idx);
        });
        // 키보드(Enter/Space)로도 동일 판정 — click 중복 방지를 위해 preventDefault
        node.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
            e.preventDefault();
            st.cursor = idx;
            hit(idx);
          }
        });
        node.addEventListener('focus', function () { if (st) st.cursor = idx; });
      })(i, btn);
      elGrid.appendChild(btn);
      cellEls.push(btn);
    }
  }

  /* ══════════════════════════════════════════
     초기화
     ══════════════════════════════════════════ */
  function init() {
    UI.mountHeader('../..', '판교 버그 잡기', true);

    elGrid     = U.$('#grid');
    elTime     = U.$('#hudTime');
    elScore    = U.$('#hudScore');
    elCombo    = U.$('#hudCombo');
    elLives    = U.$('#hudLives');
    elBar      = U.$('#timeBar');
    elLvChip   = U.$('#lvChip');
    elStage    = U.$('#stage');
    elOverlay  = U.$('#startOverlay');
    elGlow     = U.$('#edgeGlow');
    elHint     = U.$('#hint');
    btnStart   = U.$('#btnStart');
    btnRestart = U.$('#btnRestart');

    // 실수 카운터 5칸
    var lv = '';
    for (var i = 0; i < MAX_MISFIRE; i++) lv += '<span>⚠️</span>';
    elLives.innerHTML = lv;

    SNM.mascot.mount(U.$('#startMascot'), 'default', 120, { idle: true, label: '성나미' });

    buildGrid();
    st = newState();
    paintLives();
    paintHud();

    U.onTap(btnStart, function () { AUD.sfx.tap(); startRun(); });
    U.onTap(btnRestart, function () {
      AUD.sfx.tap();
      if (st && st.started && !st.ended) {
        UI.confirm({ title: '다시 시작할까요?', message: '진행 중인 기록은 사라집니다.', yes: '다시 시작' },
          function () { hardReset(); });
      } else { hardReset(); }
    });

    document.addEventListener('keydown', onKey);

    // 탭 전환 시 일시정지 (백그라운드 유령 스폰 방지)
    document.addEventListener('visibilitychange', function () {
      if (!st || !st.started || st.ended) return;
      if (document.hidden) {
        st.paused = true;
        clearAllCells();
        say('일시정지 — 돌아오면 자동으로 재개돼요.');
      } else if (st.paused) {
        st.paused = false;
        say('재개!');
      }
    });
  }

  function hardReset() {
    if (st) {
      st.ended = true;
      st.started = false;
      if (st.loop) { st.loop.stop(); st.loop = null; }
      clearTimeout(st.spawnId);
      clearAllCells();
    }
    UI.close();
    startRun();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
