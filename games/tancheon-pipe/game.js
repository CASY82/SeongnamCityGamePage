/* ============================================================
   탄천 물길 잇기 — tancheon-pipe
   파이프 타일을 90° 회전시켜 발원지(수정구) → 합류점(한강)까지 물길을 연결하는 논리 퍼즐.
   전역 오염 방지를 위해 IIFE 로 감쌈.
   ============================================================ */
(function () {
  'use strict';

  var U = SNM.util, UI = SNM.ui, AUD = SNM.audio;
  var GAME_ID = 'tancheon-pipe';

  /* ── 방향 비트마스크 ── */
  var N = 1, E = 2, S = 4, W = 8;
  var DIRS = [
    { b: N, dx: 0, dy: -1, opp: S },
    { b: E, dx: 1, dy: 0, opp: W },
    { b: S, dx: 0, dy: 1, opp: N },
    { b: W, dx: -1, dy: 0, opp: E }
  ];
  function rotCW(m)  { return ((m << 1) | (m >> 3)) & 15; }
  function rotCCW(m) { return ((m >> 1) | (m << 3)) & 15; }
  function rotN(m, n) { var r = m, i; for (i = 0; i < ((n % 4) + 4) % 4; i++) r = rotCW(r); return r; }
  function popcount(m) { return (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1); }

  /* 타입별 기본 마스크 (rot=0 기준) */
  var BASE = { end: N, straight: N | S, elbow: N | E, tee: N | E | W, cross: 15 };
  var TYPE_KO = { end: '끝단 파이프', straight: '직선 파이프', elbow: 'ㄱ자 파이프',
                  tee: 'T자 파이프', cross: '십자 파이프' };
  /* 회전 주기 (동일 마스크가 반복되는 간격) */
  var PERIOD = { end: 4, straight: 2, elbow: 4, tee: 4, cross: 1 };

  /* ══════════════════════════════════════════
     스테이지 정답(해답) 배치 — 하드코딩 상수
     각 값은 해당 칸의 정답 연결 마스크(N=1,E=2,S=4,W=8).
     출제는 이 배치를 각 타일마다 랜덤 회전시켜 만든다 → 항상 풀이 가능.
     (별도 검증 스크립트로 3스테이지 모두 src→sink BFS 연결 확인 완료)
     ══════════════════════════════════════════ */
  var STAGES = [
    {
      name: '수정구 상류', cols: 5, rows: 5, src: 5, sink: 18, time: 70, hints: 2,
      info: '탄천은 용인 법화산에서 발원해 성남 수정구로 흘러듭니다.',
      sol: [
         6, 10, 12, 10, 12,
         4,  6,  9,  6,  9,
         7,  9,  6, 15, 12,
         3, 10, 12,  1,  5,
         3, 10, 11, 10,  9
      ]
    },
    {
      name: '분당 중류', cols: 6, rows: 6, src: 7, sink: 33, time: 100, hints: 2,
      info: '분당 구간의 탄천 산책로는 벚꽃길과 자전거길로 유명합니다.',
      sol: [
         6, 10, 12,  6, 10, 12,
         5,  2, 11, 13,  6, 12,
         7, 10, 12,  3,  5,  5,
         5,  6,  3, 10,  9,  5,
         5,  7, 14, 10, 12,  5,
         3,  9,  9,  2, 10,  9
      ]
    },
    {
      name: '판교·야탑 하류', cols: 7, rows: 6, src: 8, sink: 40, time: 130, hints: 2,
      info: '판교·야탑을 지난 탄천은 이윽고 한강과 만납니다.',
      sol: [
         6, 14, 10, 12,  6, 14, 12,
         5,  1,  6, 10,  9,  7, 12,
         3, 10, 11, 12,  6,  5,  5,
         6, 10, 12,  6,  9,  6, 13,
         5, 12,  3,  9,  6,  9,  5,
         3, 11, 10, 10,  9,  2,  9
      ]
    }
  ];

  /* ══════════════════════════════════════════
     DOM
     ══════════════════════════════════════════ */
  var elBoard, elStage, elTime, elMoves, elMin, elHint, elScore, elHintCount,
      elStageName, elDots, elWave, elOverlay, elMsg, btnStart, btnHint, btnRetry;
  var tileEls = [];

  var G = null;
  var runId = 0;

  /* ══════════════════════════════════════════
     SVG 에셋
     ══════════════════════════════════════════ */
  var PIPE_PATH = {
    end:      'M50 50 L50 -3',
    straight: 'M50 -3 L50 103',
    elbow:    'M50 -3 L50 50 L103 50',
    tee:      'M-3 50 L103 50 M50 -3 L50 50',
    cross:    'M-3 50 L103 50 M50 -3 L50 103'
  };

  function pipeSvg(type) {
    var d = PIPE_PATH[type];
    return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
             '<path class="pipe-casing" d="' + d + '"/>' +
             '<path class="pipe-core" d="' + d + '"/>' +
             '<circle class="flow-mark" cx="50" cy="50" r="7" fill="#FFFFFF"/>' +
           '</svg>';
  }

  /** 발원지: 산 + 샘물 방울 */
  function sourceIcon() {
    return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
             '<circle cx="50" cy="50" r="44" fill="#FFFFFF" opacity=".88"/>' +
             '<path d="M12 76 L36 34 L52 60 L64 42 L88 76 Z" fill="#EAF3FB" stroke="#00417A" stroke-width="5" stroke-linejoin="round"/>' +
             '<path d="M50 14 Q62 30 62 40 A12 12 0 0 1 38 40 Q38 30 50 14 Z" fill="#4D96D6" stroke="#00417A" stroke-width="4"/>' +
           '</svg>';
  }

  /** 합류점: 물결 3줄 + 깃발 */
  function sinkIcon() {
    return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' +
             '<circle cx="50" cy="50" r="44" fill="#FFFFFF" opacity=".88"/>' +
             '<g stroke="#00417A" stroke-width="5" fill="none" stroke-linecap="round">' +
               '<path d="M14 58 q9 -9 18 0 t18 0 t18 0"/>' +
               '<path d="M14 72 q9 -9 18 0 t18 0 t18 0"/>' +
               '<path d="M14 86 q9 -9 18 0 t18 0 t18 0"/>' +
             '</g>' +
             '<path d="M30 62 L30 12" stroke="#00417A" stroke-width="5" stroke-linecap="round"/>' +
             '<path d="M30 14 L72 25 L30 36 Z" fill="#F6AB00" stroke="#C98A00" stroke-width="4" stroke-linejoin="round"/>' +
           '</svg>';
  }

  /* ══════════════════════════════════════════
     스테이지 구성
     ══════════════════════════════════════════ */
  function typeOfMask(m) {
    var p = popcount(m);
    if (p === 1) return 'end';
    if (p === 2) return (m === 5 || m === 10) ? 'straight' : 'elbow';
    if (p === 3) return 'tee';
    return 'cross';
  }
  function answerRot(type, mask) {
    for (var r = 0; r < 4; r++) if (rotN(BASE[type], r) === mask) return r;
    return 0;
  }
  function needOf(t) {
    var p = PERIOD[t.type];
    return ((t.rotAns - t.rot) % p + p) % p;
  }
  function maskOf(t) { return rotN(BASE[t.type], t.rot); }

  /** 정답 배치를 랜덤 회전시켜 출제 (항상 풀이 가능) */
  function makeTiles(spec) {
    var tiles = spec.sol.map(function (m, i) {
      var type = typeOfMask(m);
      return {
        type: type,
        rotAns: answerRot(type, m),
        rot: 0,
        visRot: 0,
        fixed: (i === spec.src || i === spec.sink)
      };
    });

    var tries = 0;
    do {
      tiles.forEach(function (t) {
        t.rot = t.fixed ? t.rotAns : U.randInt(0, 3);
        t.visRot = t.rot * 90;
      });
      tries++;
    } while (tries < 60 && (totalNeed(tiles) === 0 || isSolved(spec, tiles)));

    return tiles;
  }
  function totalNeed(tiles) {
    return tiles.reduce(function (s, t) { return s + needOf(t); }, 0);
  }

  /* ══════════════════════════════════════════
     BFS 연결 판정 — 발원지에서 물이 도달하는 타일 집합
     ══════════════════════════════════════════ */
  function computeFlow(cols, rows, tiles, srcIdx) {
    var seen = {}, order = [srcIdx], head = 0;
    seen[srcIdx] = true;
    while (head < order.length) {
      var i = order[head++];
      var x = i % cols, y = (i / cols) | 0, m = maskOf(tiles[i]);
      for (var k = 0; k < DIRS.length; k++) {
        var d = DIRS[k];
        if (!(m & d.b)) continue;
        var nx = x + d.dx, ny = y + d.dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        var j = ny * cols + nx;
        if (seen[j]) continue;
        if (!(maskOf(tiles[j]) & d.opp)) continue;   // 상대 타일도 이쪽을 향해야 연결
        seen[j] = true; order.push(j);
      }
    }
    return seen;
  }
  function isSolved(spec, tiles) {
    return !!computeFlow(spec.cols, spec.rows, tiles, spec.src)[spec.sink];
  }

  /* ══════════════════════════════════════════
     렌더링
     ══════════════════════════════════════════ */
  function buildBoard() {
    var spec = STAGES[G.stageIdx];
    elBoard.innerHTML = '';
    tileEls = [];
    elBoard.style.setProperty('--cols', spec.cols);
    elBoard.style.setProperty('--rows', spec.rows);

    for (var i = 0; i < G.tiles.length; i++) {
      var t = G.tiles[i];
      var btn = U.el('button', 'pipe-tile');
      btn.type = 'button';
      if (t.fixed) btn.setAttribute('data-fixed', '1');
      var icon = (i === spec.src) ? sourceIcon() : (i === spec.sink ? sinkIcon() : '');
      btn.innerHTML = '<span class="tile-pipe">' + pipeSvg(t.type) + '</span>' +
                      '<span class="tile-icon">' + icon + '</span>';
      bindTile(btn, i);
      elBoard.appendChild(btn);
      tileEls.push(btn);
    }
    paintAllTiles();
  }

  function bindTile(btn, i) {
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      G.cursor = i;
      rotate(i, 1);
    });
    btn.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      G.cursor = i;
      rotate(i, -1);
    });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        G.cursor = i;
        rotate(i, e.shiftKey ? -1 : 1);
      }
    });
    btn.addEventListener('focus', function () { if (G) G.cursor = i; });
  }

  function paintTile(i) {
    var t = G.tiles[i], btn = tileEls[i];
    if (!btn) return;
    btn.firstElementChild.style.transform = 'rotate(' + t.visRot + 'deg)';
  }

  function paintAllTiles() {
    for (var i = 0; i < G.tiles.length; i++) paintTile(i);
    paintFlow();
  }

  function paintFlow() {
    var spec = STAGES[G.stageIdx];
    var seen = computeFlow(spec.cols, spec.rows, G.tiles, spec.src);
    G.flow = seen;
    for (var i = 0; i < tileEls.length; i++) {
      var on = !!seen[i];
      tileEls[i].classList.toggle('is-flowing', on);
      var x = (i % spec.cols) + 1, y = ((i / spec.cols) | 0) + 1;
      var role = (i === spec.src) ? '발원지' : (i === spec.sink ? '합류점' : TYPE_KO[G.tiles[i].type]);
      tileEls[i].setAttribute('aria-label',
        y + '행 ' + x + '열, ' + role + ', ' + (on ? '물 흐름 있음' : '물 흐름 없음') +
        (G.tiles[i].fixed ? ', 회전 불가' : ''));
    }
    return !!seen[spec.sink];
  }

  function paintDots() {
    var html = '';
    for (var i = 0; i < STAGES.length; i++) {
      html += '<i class="' + (G.cleared[i] ? 'is-done' : (i === G.stageIdx ? 'is-active' : '')) + '"></i>';
    }
    elDots.innerHTML = html;
    elDots.setAttribute('aria-label', '스테이지 ' + (G.stageIdx + 1) + ' / ' + STAGES.length);
    elStageName.textContent = STAGES[G.stageIdx].name;
  }

  function paintHud() {
    elTime.textContent = U.formatTime(G.timeLeft);
    elTime.parentNode.classList.toggle('is-warning', G.timeLeft <= 15);
    elMoves.textContent = String(G.moves);
    elMin.textContent = String(G.minMoves);
    elHint.textContent = String(G.hintsLeft);
    elHintCount.textContent = String(G.hintsLeft);
    btnHint.disabled = (G.hintsLeft <= 0 || !G.playing);
    elScore.textContent = U.fmtNum(totalScore());
  }

  function totalScore() {
    return G.scores.reduce(function (a, b) { return a + b; }, 0);
  }

  function say(msg) { elMsg.textContent = msg; }

  /* ══════════════════════════════════════════
     조작
     ══════════════════════════════════════════ */
  function rotate(i, dir) {
    if (!G || !G.playing || G.ended) return;
    var t = G.tiles[i];
    if (t.fixed) { AUD.sfx.bad(); say('발원지와 합류점은 회전할 수 없어요.'); return; }

    t.rot = ((t.rot + dir) % 4 + 4) % 4;
    t.visRot += dir * 90;          // 누적 각도 → 360° 에서 튀지 않음
    G.moves++;
    AUD.sfx.tap();
    paintTile(i);
    paintHud();
    if (paintFlow()) clearStage();
  }

  function useHint() {
    if (!G || !G.playing || G.ended || G.hintsLeft <= 0) return;
    var best = -1, bestNeed = 0;
    for (var i = 0; i < G.tiles.length; i++) {
      var t = G.tiles[i];
      if (t.fixed) continue;
      var n = needOf(t);
      if (n > bestNeed) { bestNeed = n; best = i; }
    }
    if (best < 0) { say('이미 모든 타일이 정답 방향이에요.'); return; }

    var tile = G.tiles[best];
    tile.visRot += bestNeed * 90;
    tile.rot = tile.rotAns;
    G.hintsLeft--;
    G.hintsUsed++;
    AUD.sfx.good();
    paintTile(best);
    tileEls[best].classList.remove('is-hinted');
    void tileEls[best].offsetWidth;
    tileEls[best].classList.add('is-hinted');
    U.after(1000, function () { if (tileEls[best]) tileEls[best].classList.remove('is-hinted'); });
    say('힌트 사용 (-200점). 남은 힌트 ' + G.hintsLeft + '회');
    paintHud();
    if (paintFlow()) clearStage();
  }

  function moveCursor(dx, dy) {
    var spec = STAGES[G.stageIdx];
    var x = G.cursor % spec.cols, y = (G.cursor / spec.cols) | 0;
    x = U.clamp(x + dx, 0, spec.cols - 1);
    y = U.clamp(y + dy, 0, spec.rows - 1);
    G.cursor = y * spec.cols + x;
    if (tileEls[G.cursor]) tileEls[G.cursor].focus();
  }

  function onKey(e) {
    if (!G || !G.playing || G.ended) return;
    var k = e.key;
    if (k === 'ArrowLeft')       { e.preventDefault(); moveCursor(-1, 0); }
    else if (k === 'ArrowRight') { e.preventDefault(); moveCursor(1, 0); }
    else if (k === 'ArrowUp')    { e.preventDefault(); moveCursor(0, -1); }
    else if (k === 'ArrowDown')  { e.preventDefault(); moveCursor(0, 1); }
    else if (k === 'h' || k === 'H') { e.preventDefault(); useHint(); }
  }

  /* ══════════════════════════════════════════
     스테이지 진행
     ══════════════════════════════════════════ */
  function stopLoop() {
    if (G && G.loop) { G.loop.stop(); G.loop = null; }
  }

  function loadStage(idx) {
    var spec = STAGES[idx];
    G.stageIdx = idx;
    G.tiles = makeTiles(spec);
    G.minMoves = totalNeed(G.tiles);
    G.moves = 0;
    G.hintsLeft = spec.hints;
    G.hintsUsed = 0;
    G.timeLeft = spec.time;
    G.playing = false;
    G.cursor = 0;
    buildBoard();
    paintDots();
    paintHud();
  }

  function beginStage() {
    var myRun = runId;
    say(STAGES[G.stageIdx].name + ' — 물길을 이어주세요!');
    UI.countdown(elStage, function () {
      if (!G || G.ended || myRun !== runId) return;
      G.playing = true;
      paintHud();
      G.loop = U.loop(function (dt) {
        if (!G.playing || G.ended) return;
        G.timeLeft -= dt;
        if (G.timeLeft <= 0) { G.timeLeft = 0; paintHud(); failStage(); return; }
        paintHud();
      }, null, 1 / 30);
    });
  }

  function stageRows(remain, timeBonus, movePenalty, hintPenalty, perfect) {
    var rows = [
      ['남은 시간', remain + '초'],
      ['회전 / 최소', G.moves + ' / ' + G.minMoves],
      ['시간 보너스', '+' + U.fmtNum(timeBonus)]
    ];
    if (perfect) rows.push(['퍼펙트 보너스', '+' + U.fmtNum(perfect)]);
    if (movePenalty) rows.push(['회전 초과', '-' + U.fmtNum(movePenalty)]);
    if (hintPenalty) rows.push(['힌트 사용', '-' + U.fmtNum(hintPenalty)]);
    return rows;
  }

  function clearStage() {
    if (!G.playing || G.ended) return;
    G.playing = false;
    stopLoop();
    AUD.sfx.clear();
    UI.confetti(18);

    elWave.classList.remove('is-on');
    void elWave.offsetWidth;
    elWave.classList.add('is-on');
    U.after(1700, function () { elWave.classList.remove('is-on'); });

    var remain      = Math.floor(G.timeLeft);
    var timeBonus   = remain * 18;
    var movePenalty = Math.max(0, G.moves - G.minMoves) * 12;
    var hintPenalty = G.hintsUsed * 200;
    var perfect     = (G.moves === G.minMoves && G.hintsUsed === 0) ? 600 : 0;
    var sc = Math.max(150, Math.round(1000 + timeBonus + perfect - movePenalty - hintPenalty));

    G.scores[G.stageIdx] = sc;
    G.cleared[G.stageIdx] = true;
    paintDots();
    paintHud();
    say('구간 개통! 💧');

    var last = (G.stageIdx === STAGES.length - 1);
    U.after(1000, function () {
      if (!G || G.ended) return;
      UI.modal({
        title: '구간 개통! 💧',
        mascot: 'happy',
        score: sc,
        grade: STAGES[G.stageIdx].name,
        rows: stageRows(remain, timeBonus, movePenalty, hintPenalty, perfect),
        note: STAGES[G.stageIdx].info,
        dismissible: false,
        buttons: [{
          label: last ? '최종 결과 보기' : '다음 구간 →',
          variant: 'primary',
          // modal() 은 onClick 직후 close() 하므로, 다음 모달은 다음 틱에 열어야 한다
          onClick: function () { if (last) U.after(30, finish); else nextStage(); }
        }]
      });
    });
  }

  function failStage() {
    if (!G.playing || G.ended) return;
    G.playing = false;
    stopLoop();
    AUD.sfx.bad();
    G.scores[G.stageIdx] = 0;
    G.cleared[G.stageIdx] = false;
    paintHud();
    say('시간 초과…');

    var last = (G.stageIdx === STAGES.length - 1);
    UI.modal({
      title: '시간 초과!',
      mascot: 'sad',
      grade: STAGES[G.stageIdx].name,
      rows: [['이 구간 점수', '0점'], ['회전 / 최소', G.moves + ' / ' + G.minMoves]],
      note: last ? '아쉬워요. 최종 결과를 확인해 보세요.' : '다음 구간에서 만회해 봐요!',
      dismissible: false,
      buttons: [
        { label: last ? '최종 결과 보기' : '다음 구간 →', variant: 'primary',
          // modal() 은 onClick 직후 close() 하므로, 다음 모달은 다음 틱에 열어야 한다
          onClick: function () { if (last) U.after(30, finish); else nextStage(); } }
      ]
    });
  }

  function nextStage() {
    if (!G || G.ended) return;
    runId++;
    loadStage(G.stageIdx + 1);
    beginStage();
  }

  function restartStage() {
    if (!G || G.ended) return;
    runId++;
    stopLoop();
    G.scores[G.stageIdx] = 0;
    G.cleared[G.stageIdx] = false;
    loadStage(G.stageIdx);
    beginStage();
  }

  function gradeOf(s) {
    if (s < 1500) return '물방울';
    if (s < 3000) return '시냇물';
    if (s < 4500) return '탄천 지킴이';
    return '물길의 마스터';
  }

  function finish() {
    if (!G || G.ended) return;
    G.ended = true;              // ★ 중복 종료 방지 플래그
    G.playing = false;
    stopLoop();

    var all = G.cleared.every(function (c) { return c; });
    var sum = totalScore();
    var allBonus = all ? 1000 : 0;
    var finalScore = Math.max(0, Math.round(sum + allBonus));

    var rows = STAGES.map(function (sp, i) {
      return [(i + 1) + '. ' + sp.name, G.cleared[i] ? U.fmtNum(G.scores[i]) + '점' : '실패'];
    });
    if (allBonus) rows.push(['전 구간 개통 보너스', '+' + U.fmtNum(allBonus)]);

    UI.gameOver({
      gameId: GAME_ID,
      score: finalScore,
      meta: { allStagesCleared: all },     // ★ 뱃지 판정 키
      title: all ? '탄천 완주! 🌊' : '게임 종료!',
      grade: gradeOf(finalScore),
      mascot: all ? 'happy' : 'default',
      rows: rows,
      retry: function () { restartAll(); }
    });
  }

  function restartAll() {
    runId++;
    UI.close();
    G = newGame();
    loadStage(0);
    beginStage();
  }

  function newGame() {
    return {
      stageIdx: 0, tiles: [], flow: {},
      scores: [0, 0, 0], cleared: [false, false, false],
      moves: 0, minMoves: 0, hintsLeft: 0, hintsUsed: 0,
      timeLeft: 0, playing: false, paused: false, ended: false, loop: null, cursor: 0
    };
  }

  /* ══════════════════════════════════════════
     초기화
     ══════════════════════════════════════════ */
  function init() {
    UI.mountHeader('../..', '탄천 물길 잇기', true);

    elBoard     = U.$('#board');
    elStage     = U.$('#stage');
    elTime      = U.$('#hudTime');
    elMoves     = U.$('#hudMoves');
    elMin       = U.$('#hudMin');
    elHint      = U.$('#hudHint');
    elScore     = U.$('#hudScore');
    elHintCount = U.$('#hintCount');
    elStageName = U.$('#stageName');
    elDots      = U.$('#stageDots');
    elWave      = U.$('#waveOverlay');
    elOverlay   = U.$('#startOverlay');
    elMsg       = U.$('#hint');
    btnStart    = U.$('#btnStart');
    btnHint     = U.$('#btnHint');
    btnRetry    = U.$('#btnRetry');

    SNM.mascot.mount(U.$('#startMascot'), 'default', 120, { idle: true, label: '성나미' });
    SNM.mascot.mount(U.$('#guideMascot'), 'happy', 40, { label: '물뿌리개를 든 성나미' });

    G = newGame();
    loadStage(0);

    U.onTap(btnStart, function () {
      AUD.sfx.tap();
      elOverlay.hidden = true;
      beginStage();
    });
    U.onTap(btnHint, function () { AUD.sfx.tap(); useHint(); });
    U.onTap(btnRetry, function () {
      AUD.sfx.tap();
      if (G && G.playing) {
        UI.confirm({ title: '구간을 다시 시작할까요?', message: '퍼즐이 새로 섞이고 시간도 초기화됩니다.', yes: '다시 시작' },
          function () { restartStage(); });
      }
    });

    document.addEventListener('keydown', onKey);

    // 탭 전환 시 타이머 일시정지
    document.addEventListener('visibilitychange', function () {
      if (!G || G.ended) return;
      if (document.hidden) {
        if (G.playing) { G.paused = true; G.playing = false; paintHud(); say('일시정지 — 돌아오면 자동 재개'); }
      } else if (G.paused) {
        G.paused = false; G.playing = true; paintHud(); say('재개!');
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
