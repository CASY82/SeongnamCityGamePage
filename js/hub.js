/* ============================================================
   hub.js — 메인 허브 페이지 (index.html) 전용 스크립트
   core(util/storage/audio/mascot/ui/badge) 로드 이후에 실행됩니다.
   외부 리소스/fetch/module 없음 → file:// 로 바로 동작.
   ============================================================ */
(function () {
  'use strict';

  var U = SNM.util;

  /* ─────────────────────────────────────────────
     1. 정적 데이터
     ───────────────────────────────────────────── */

  /** 게임별 한 줄 설명 */
  var DESC = {
    'roulette':      '성남 8대 명소 룰렛을 돌려 행운의 점수를 노려보세요.',
    'pangyo-bug':    '판교 테크노밸리에 나타난 버그를 빠르게 잡아내세요.',
    'moran-memory':  '모란시장 먹거리 카드를 뒤집어 같은 짝을 찾아보세요.',
    'tancheon-pipe': '파이프를 돌려 탄천의 물길을 끝까지 이어주세요.',
    'namhansan-run': '남한산성 성곽길을 달리며 장애물을 피해 멀리 가세요.'
  };

  /** ⑦ 성남 소개 스트립 */
  var SPOTS = [
    { icon: '🏢', name: '판교',     desc: '대한민국 IT의 심장, 판교 테크노밸리' },
    { icon: '🌳', name: '분당',     desc: '공원과 카페가 어우러진 계획도시' },
    { icon: '🏯', name: '남한산성', desc: '유네스코 세계유산으로 등재된 산성' },
    { icon: '🛒', name: '모란시장', desc: '정이 넘치는 수도권 최대 전통 5일장' }
  ];

  /* ─────────────────────────────────────────────
     2. 게임 썸네일 SVG (16:10 = 320×200, 인라인 생성)
     ───────────────────────────────────────────── */

  function f1(n) { return Number(n).toFixed(1); }

  function frame(inner) {
    return '<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" ' +
           'aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">' +
           inner + '</svg>';
  }

  /* ── 🎡 성남 행운 룰렛 : 8분할 컬러 룰렛 + 중앙 포인터 ── */
  function thumbRoulette() {
    var cx = 160, cy = 116, r = 76, i, s = '';
    var cols = ['#F6AB00', '#005BAC', '#FFD466', '#4D96D6',
                '#F6AB00', '#00417A', '#FFD466', '#DF003C'];

    s += '<rect width="320" height="200" fill="#FFF6DF"/>';
    s += SNM.mascot.star(38, 44, 13, '#FFD466', 0.9);
    s += SNM.mascot.star(288, 36, 9, '#FFD466', 0.75);
    s += SNM.mascot.star(292, 150, 11, '#FFD466', 0.55);

    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 7) + '" fill="#FFFFFF"/>';

    for (i = 0; i < 8; i++) {
      var a0 = (-112.5 + i * 45) * Math.PI / 180;
      var a1 = (-112.5 + (i + 1) * 45) * Math.PI / 180;
      s += '<path d="M' + cx + ' ' + cy +
           ' L' + f1(cx + Math.cos(a0) * r) + ' ' + f1(cy + Math.sin(a0) * r) +
           ' A' + r + ' ' + r + ' 0 0 1 ' + f1(cx + Math.cos(a1) * r) + ' ' + f1(cy + Math.sin(a1) * r) +
           ' Z" fill="' + cols[i] + '"/>';
    }

    // 테두리 + 룰렛 전구
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#FFFFFF" stroke-width="4"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 7) + '" fill="none" stroke="#E1E6ED" stroke-width="4"/>';
    for (i = 0; i < 8; i++) {
      var ab = (-90 + i * 45) * Math.PI / 180;
      s += '<circle cx="' + f1(cx + Math.cos(ab) * (r + 7)) + '" cy="' + f1(cy + Math.sin(ab) * (r + 7)) +
           '" r="3.6" fill="#FFFFFF" stroke="#C8D0DA" stroke-width="1"/>';
    }

    // 허브 + 중앙 포인터
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="19" fill="#FFFFFF" stroke="#E1E6ED" stroke-width="3"/>';
    s += SNM.mascot.star(cx, cy, 11, '#F6AB00');
    s += '<path d="M160 50 L146 18 L174 18 Z" fill="#DF003C" stroke="#A8002D" stroke-width="2" stroke-linejoin="round"/>';
    s += '<circle cx="160" cy="20" r="7" fill="#A8002D"/>';

    return frame(s);
  }

  /* ── 🐛 판교 버그 잡기 : IT 빌딩 실루엣 + 창문 격자 + 벌레 ── */
  function ladybug(x, y, k) {
    return '<g transform="translate(' + x + ',' + y + ') scale(' + k + ') rotate(-12)">' +
      '<path d="M-21 -7 L-34 -15 M-23 3 L-37 3 M-19 12 L-31 21" stroke="#1A2027" stroke-width="3" stroke-linecap="round" fill="none"/>' +
      '<path d="M21 -7 L34 -15 M23 3 L37 3 M19 12 L31 21" stroke="#1A2027" stroke-width="3" stroke-linecap="round" fill="none"/>' +
      '<ellipse cx="0" cy="0" rx="22" ry="18" fill="#DF003C" stroke="#A8002D" stroke-width="2"/>' +
      '<path d="M0 -18 L0 18" stroke="#A8002D" stroke-width="2.5"/>' +
      '<circle cx="-10" cy="-6" r="4.2" fill="#1A2027"/>' +
      '<circle cx="9" cy="4" r="3.6" fill="#1A2027"/>' +
      '<circle cx="-7" cy="9" r="3.2" fill="#1A2027"/>' +
      '<circle cx="11" cy="-9" r="2.8" fill="#1A2027"/>' +
      '<circle cx="0" cy="-20" r="9.5" fill="#1A2027"/>' +
      '<circle cx="-3.4" cy="-22" r="2.1" fill="#FFFFFF"/>' +
      '<circle cx="3.4" cy="-22" r="2.1" fill="#FFFFFF"/>' +
      '<path d="M-5 -28 Q-11 -37 -18 -39" stroke="#1A2027" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M5 -28 Q11 -37 18 -39" stroke="#1A2027" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '</g>';
  }

  function thumbPangyo() {
    var s = '<defs><linearGradient id="snThPangyoSky" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#00417A"/><stop offset="1" stop-color="#4D96D6"/>' +
            '</linearGradient></defs>';
    s += '<rect width="320" height="200" fill="url(#snThPangyoSky)"/>';
    s += '<circle cx="278" cy="36" r="15" fill="#FFD466" opacity=".92"/>';
    s += SNM.mascot.star(232, 26, 6, '#FFFFFF', 0.7);
    s += SNM.mascot.star(196, 52, 5, '#FFFFFF', 0.5);

    // 빌딩 [x, top, w, h]
    var blds = [[10, 92, 50, 108], [66, 58, 44, 142], [116, 106, 38, 94],
                [160, 44, 56, 156], [222, 84, 44, 116], [272, 110, 40, 90]];
    var bi, r, c;
    for (bi = 0; bi < blds.length; bi++) {
      var b = blds[bi];
      s += '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] +
           '" rx="4" fill="' + (bi % 2 ? '#0E2C4A' : '#143A5E') + '"/>';
      s += '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="5" rx="2.5" fill="#005BAC"/>';
      var cols = Math.max(1, Math.floor((b[2] - 8) / 14));
      var rows = Math.max(1, Math.floor((b[3] - 16) / 16));
      for (r = 0; r < rows; r++) {
        for (c = 0; c < cols; c++) {
          var lit = ((r * 7 + c * 3 + bi * 5) % 4) !== 0;
          s += '<rect x="' + (b[0] + 7 + c * 14) + '" y="' + (b[1] + 12 + r * 16) +
               '" width="8" height="9" rx="1.5" fill="' + (lit ? '#FFD466' : '#2E3742') +
               '" opacity="' + (lit ? '.95' : '.55') + '"/>';
        }
      }
    }
    s += '<rect x="0" y="188" width="320" height="12" fill="#0B2540"/>';

    // 조준 링 + 벌레
    s += '<circle cx="92" cy="66" r="38" fill="none" stroke="#FFD466" stroke-width="3" stroke-dasharray="10 9" opacity=".85"/>';
    s += ladybug(92, 66, 1.05);

    return frame(s);
  }

  /* ── 🃏 모란시장 짝 맞추기 : 뒤집힌 카드 4장 부채꼴 ── */
  function thumbMoran() {
    var s = '<rect width="320" height="200" fill="#FFF6DF"/>';
    // 시장 차양 (스트라이프)
    s += '<path d="M0 0 h320 v22 h-320 z" fill="#FFFFFF"/>';
    for (var t = 0; t < 10; t++) {
      s += '<rect x="' + (t * 32) + '" y="0" width="16" height="22" fill="#DF003C" opacity=".8"/>';
    }
    s += '<path d="M0 22 q16 16 32 0 q16 16 32 0 q16 16 32 0 q16 16 32 0 q16 16 32 0 ' +
         'q16 16 32 0 q16 16 32 0 q16 16 32 0 q16 16 32 0 q16 16 32 0 v-6 h-320 z" fill="#FFFFFF"/>';
    s += SNM.mascot.star(28, 66, 10, '#FFD466', 0.7);
    s += SNM.mascot.star(296, 74, 9, '#FFD466', 0.6);

    var angs = [-27, -9, 9, 27], i;
    for (i = 0; i < angs.length; i++) {
      var faceUp = (i === 2);
      s += '<g transform="translate(160,206) rotate(' + angs[i] + ')">' +
             '<rect x="-44" y="-160" width="88" height="124" rx="11" fill="#FFFFFF" stroke="#E1E6ED" stroke-width="3"/>';
      if (faceUp) {
        // 앞면: 시장 먹거리(사과) 일러스트
        s += '<rect x="-36" y="-152" width="72" height="108" rx="8" fill="#FFF3D6"/>' +
             '<circle cx="0" cy="-96" r="26" fill="#DF003C"/>' +
             '<path d="M0 -120 q10 -12 22 -10 q-4 14 -18 14 z" fill="#14A44D"/>' +
             '<rect x="-2.5" y="-128" width="5" height="12" rx="2" fill="#7A5500"/>';
      } else {
        // 뒷면: 골드 패턴 + 성남 별
        s += '<rect x="-36" y="-152" width="72" height="108" rx="8" fill="#F6AB00"/>' +
             '<rect x="-28" y="-144" width="56" height="92" rx="6" fill="none" stroke="#FFD466" stroke-width="3"/>' +
             SNM.mascot.star(0, -98, 21, '#FFFFFF', 0.92) +
             '<circle cx="0" cy="-98" r="6" fill="#F6AB00"/>';
      }
      s += '</g>';
    }
    return frame(s);
  }

  /* ── 🌊 탄천 물길 잇기 : 파이프 타일 격자 + 흐르는 물길 ── */
  function thumbPipe() {
    var s = '<rect width="320" height="200" fill="#EFF2F6"/>';
    var tw = 68, th = 52, gap = 8, ox = 12, oy = 14, r, c;

    for (r = 0; r < 3; r++) {
      for (c = 0; c < 4; c++) {
        s += '<rect x="' + (ox + c * (tw + gap)) + '" y="' + (oy + r * (th + gap)) +
             '" width="' + tw + '" height="' + th + '" rx="8" fill="#FFFFFF" stroke="#C8D0DA" stroke-width="2"/>';
      }
    }

    var d = 'M0 40 L122 40 L122 100 L198 100 L198 160 L320 160';
    s += '<path d="' + d + '" fill="none" stroke="#00417A" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>';
    s += '<path d="' + d + '" fill="none" stroke="#4D96D6" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>';
    s += '<path d="' + d + '" fill="none" stroke="#BFE4FF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" ' +
         'stroke-dasharray="14 18" opacity=".95"/>';

    // 이음쇠
    var joints = [[122, 40], [122, 100], [198, 100], [198, 160]];
    for (r = 0; r < joints.length; r++) {
      s += '<circle cx="' + joints[r][0] + '" cy="' + joints[r][1] + '" r="12" fill="#005BAC"/>' +
           '<circle cx="' + joints[r][0] + '" cy="' + joints[r][1] + '" r="5" fill="#BFE4FF"/>';
    }
    // 물방울
    s += '<path d="M262 40 q9 12 9 18 a9 9 0 0 1 -18 0 q0 -6 9 -18 z" fill="#4D96D6" opacity=".75"/>';
    s += '<path d="M46 128 q7 9 7 14 a7 7 0 0 1 -14 0 q0 -5 7 -14 z" fill="#4D96D6" opacity=".5"/>';
    s += '<rect x="0" y="26" width="16" height="28" rx="4" fill="#5C6774"/>';
    s += '<rect x="304" y="146" width="16" height="28" rx="4" fill="#5C6774"/>';

    return frame(s);
  }

  /* ── 🏃 남한산성 성곽 달리기 : 성곽 능선 + 산 + 달리는 성나미 ── */
  function thumbRun() {
    var s = '<defs><linearGradient id="snThRunSky" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#BFE4FF"/><stop offset="1" stop-color="#FFF6E3"/>' +
            '</linearGradient></defs>';
    s += '<rect width="320" height="200" fill="url(#snThRunSky)"/>';
    s += '<circle cx="54" cy="42" r="20" fill="#FFD466" opacity=".95"/>';
    // 원경/근경 산
    s += '<path d="M-10 150 L48 78 L92 118 L146 62 L214 150 Z" fill="#9AA6B4" opacity=".5"/>';
    s += '<path d="M108 156 L184 84 L232 124 L286 88 L340 156 Z" fill="#5C6774" opacity=".42"/>';
    s += '<ellipse cx="236" cy="52" rx="26" ry="10" fill="#FFFFFF" opacity=".8"/>';
    s += '<ellipse cx="214" cy="58" rx="18" ry="8" fill="#FFFFFF" opacity=".7"/>';

    // 성곽 (좌하 → 우상 능선)
    var x0 = 0, y0 = 158, x1 = 320, y1 = 104;
    s += '<path d="M' + x0 + ' 200 L' + x0 + ' ' + y0 + ' L' + x1 + ' ' + y1 + ' L' + x1 + ' 200 Z" fill="#C8D0DA"/>';
    s += '<path d="M' + x0 + ' ' + y0 + ' L' + x1 + ' ' + y1 + '" stroke="#9AA6B4" stroke-width="4"/>';
    var i, px, py;
    for (i = 0; i < 9; i++) {
      px = 8 + i * 36;
      py = y0 + (y1 - y0) * (px / 320);
      s += '<rect x="' + px + '" y="' + f1(py - 20) + '" width="22" height="20" rx="3" fill="#C8D0DA" stroke="#9AA6B4" stroke-width="3"/>';
    }
    // 돌 이음새
    for (i = 0; i < 6; i++) {
      px = 24 + i * 54;
      py = y0 + (y1 - y0) * (px / 320);
      s += '<path d="M' + px + ' ' + f1(py + 8) + ' h30" stroke="#9AA6B4" stroke-width="2" opacity=".7"/>';
    }

    // 스피드 라인 + 달리는 성나미
    s += '<path d="M120 92 h34 M108 106 h26 M126 120 h22" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".9"/>';
    var rx = 186, ry = y0 + (y1 - y0) * (rx / 320);
    s += '<g transform="translate(' + rx + ',' + f1(ry - 74) + ') rotate(-9)">' +
           SNM.mascot.svg('happy', 76) +
         '</g>';
    s += '<ellipse cx="' + (rx + 38) + '" cy="' + f1(ry + 2) + '" rx="26" ry="6" fill="#5C6774" opacity=".22"/>';

    return frame(s);
  }

  var THUMBS = {
    'roulette': thumbRoulette,
    'pangyo-bug': thumbPangyo,
    'moran-memory': thumbMoran,
    'tancheon-pipe': thumbPipe,
    'namhansan-run': thumbRun
  };

  /* ─────────────────────────────────────────────
     3. 렌더링
     ───────────────────────────────────────────── */

  function starText(n) {
    var s = '', i;
    for (i = 1; i <= 5; i++) s += (i <= n ? '★' : '☆');
    return s;
  }

  /** ④ 통계 바 */
  function renderStats() {
    var wrap = U.$('#statsGrid');
    if (!wrap) return;

    var st = SNM.store.getAll();
    var played = 0;
    SNM.store.GAME_IDS.forEach(function (id) {
      if ((SNM.store.getGame(id).plays || 0) > 0) played++;
    });
    var badgeCount = SNM.badge.owned().length;
    var total = st.profile.totalScore || 0;

    wrap.innerHTML =
      '<li class="stat"><span class="stat__label">총 누적 점수</span>' +
        '<span class="stat__value num" id="statScore">0</span></li>' +
      '<li class="stat"><span class="stat__label">플레이한 게임</span>' +
        '<span class="stat__value num">' + played +
        '<span class="stat__unit">/' + SNM.store.GAME_IDS.length + '</span></span></li>' +
      '<li class="stat"><span class="stat__label">획득 뱃지</span>' +
        '<span class="stat__value num">' + badgeCount +
        '<span class="stat__unit">/' + SNM.badge.DEFS.length + '</span></span></li>';

    var scoreEl = U.$('#statScore');
    if (total > 0 && !U.reduceMotion()) U.countUp(scoreEl, total, 900);
    else scoreEl.textContent = U.fmtNum(total);
  }

  /** ⑤ 게임 카드 그리드 */
  function renderCards() {
    var grid = U.$('#gameGrid');
    if (!grid) return;

    var html = '';
    SNM.store.GAME_IDS.forEach(function (id) {
      var m = SNM.store.GAME_META[id];
      var g = SNM.store.getGame(id);
      var plays = g.plays || 0;
      var isNew = plays === 0;
      var record = isNew
        ? '아직 기록이 없어요 — 첫 플레이를 기다리는 중!'
        : '최고 <b class="num">' + U.fmtNum(g.best || 0) + '</b>점 · <b class="num">' + U.fmtNum(plays) + '</b>회 플레이';

      html +=
        '<li class="game-grid__cell">' +
          '<a class="game-card" href="games/' + id + '/index.html" aria-label="' + m.name + ' 플레이하기">' +
            (isNew ? '<span class="game-card__new">NEW</span>' : '') +
            '<span class="game-card__thumb">' + THUMBS[id]() + '</span>' +
            '<span class="game-card__body">' +
              '<span class="game-card__title">' +
                '<span class="game-card__icon" aria-hidden="true">' + m.icon + '</span>' + m.name +
              '</span>' +
              '<span class="game-card__meta">' +
                '<span class="chip chip--blue">' + m.genre + '</span>' +
                '<span class="game-card__stars" aria-label="난이도 5단계 중 ' + m.stars + '단계">' +
                  starText(m.stars) +
                '</span>' +
              '</span>' +
              '<span class="game-card__desc">' + DESC[id] + '</span>' +
              '<span class="game-card__record">' + record + '</span>' +
              '<span class="game-card__cta"><span class="btn btn--primary btn--sm" aria-hidden="true">플레이</span></span>' +
            '</span>' +
          '</a>' +
        '</li>';
    });
    grid.innerHTML = html;

    // 카드 진입 시 탭 사운드 (링크 이동 자체는 기본 동작)
    U.$$('.game-card', grid).forEach(function (card) {
      card.addEventListener('click', function () { SNM.audio.sfx.tap(); });
    });
  }

  /** ⑥ 뱃지 섹션 */
  function renderBadges() {
    var grid = U.$('#badgeGrid');
    if (!grid) return;

    var ownedIds = SNM.badge.owned();
    var html = '';
    SNM.badge.DEFS.forEach(function (d) {
      var has = ownedIds.indexOf(d.id) >= 0;
      html +=
        '<li class="badge-cell' + (has ? '' : ' is-locked') + '">' +
          '<button class="badge-cell__btn" type="button" aria-expanded="false" aria-describedby="tip_' + d.id + '">' +
            '<span class="badge-cell__medal" aria-hidden="true">' + d.icon + '</span>' +
            '<span class="badge-cell__name">' + d.name + '</span>' +
            '<span class="sr-only">' + (has ? '획득함' : '미획득') + '</span>' +
          '</button>' +
          '<span class="badge-cell__tip" id="tip_' + d.id + '" role="tooltip">' + d.desc + '</span>' +
        '</li>';
    });
    grid.innerHTML = html;

    U.$$('.badge-cell__btn', grid).forEach(function (btn) {
      U.onTap(btn, function () {
        var cell = btn.parentNode;
        var open = cell.classList.contains('is-open');
        closeTips();
        if (!open) {
          cell.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
          SNM.audio.sfx.tap();
        }
      });
    });
  }

  function closeTips() {
    U.$$('.badge-cell.is-open').forEach(function (c) {
      c.classList.remove('is-open');
      var b = U.$('.badge-cell__btn', c);
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  }

  /** ⑦ 성남 소개 스트립 (정적) */
  function renderSpots() {
    var strip = U.$('#spotStrip');
    if (!strip) return;
    var html = '';
    SPOTS.forEach(function (sp) {
      html +=
        '<li class="spot">' +
          '<span class="spot__icon" aria-hidden="true">' + sp.icon + '</span>' +
          '<span>' +
            '<span class="spot__name">' + sp.name + '</span>' +
            '<span class="spot__desc">' + sp.desc + '</span>' +
          '</span>' +
        '</li>';
    });
    strip.innerHTML = html;
  }

  /** 헤더 사운드 버튼 표시를 현재 설정과 동기화 (기록 초기화 후 필요) */
  function syncSoundBtn() {
    var btn = document.getElementById('snmSoundBtn');
    if (!btn) return;
    var on = !!SNM.store.getSetting('sound');
    btn.textContent = on ? '🔊' : '🔇';
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기');
  }

  /** 전체 재렌더 (초기 로드 / 기록 초기화 후 공통 진입점) */
  function render() {
    renderStats();
    renderCards();
    renderBadges();
    syncSoundBtn();
  }

  /* ─────────────────────────────────────────────
     4. 히어로 연출
     ───────────────────────────────────────────── */

  function mountHero() {
    var namiBox = U.$('#heroNami');
    if (namiBox) {
      SNM.mascot.mount(namiBox, 'default', 240, {
        idle: true,
        label: '성남시 마스코트 성나미'
      });
    }

    var starBox = U.$('#heroStars');
    if (starBox) {
      var html = '', i;
      for (i = 0; i < 5; i++) {
        html += '<svg class="hero__star" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
                  SNM.mascot.star(12, 12, 11, i % 2 ? '#FFD466' : '#F6AB00', 0.95) +
                '</svg>';
      }
      starBox.innerHTML = html;
    }
  }

  /* ─────────────────────────────────────────────
     5. 기록 초기화 (2단계 확인)
     ───────────────────────────────────────────── */

  function askReset() {
    SNM.ui.confirm({
      title: '기록을 초기화할까요?',
      message: '최고 점수, 플레이 횟수, 획득한 뱃지가 모두 사라집니다.',
      yes: '초기화하기',
      no: '취소',
      danger: true
    }, function () {
      // 모달은 onClick 직후 닫히므로 다음 확인창은 살짝 늦춰 띄운다
      U.after(240, function () {
        SNM.ui.confirm({
          title: '정말 삭제할까요?',
          message: '되돌릴 수 없습니다. 마지막 확인이에요.',
          yes: '네, 모두 삭제',
          no: '아니요',
          danger: true
        }, function () {
          SNM.store.resetAll();
          SNM.store.setSetting('sound', true);   // 오디오 모듈 상태까지 재동기화
          render();
          SNM.ui.toast('모든 기록을 초기화했습니다.');
        });
      });
    });
  }

  /* ─────────────────────────────────────────────
     6. 초기화
     ───────────────────────────────────────────── */

  function init() {
    SNM.ui.mountHeader('.', '성남 미니게임 랜드', false);
    mountHero();
    renderSpots();
    render();

    var resetBtn = U.$('#resetBtn');
    if (resetBtn) U.onTap(resetBtn, askReset);

    // 뱃지 툴팁: 바깥 탭 / ESC 로 닫기
    document.addEventListener('pointerdown', function (e) {
      if (!e.target || !e.target.closest || !e.target.closest('.badge-cell')) closeTips();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeTips();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
