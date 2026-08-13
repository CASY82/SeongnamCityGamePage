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
    'namhansan-run': '남한산성 성곽길을 달리며 장애물을 피해 멀리 가세요.',

    'stopwatch-919':  '정확히 9.19초. 숫자가 사라진 뒤에도 성남의 리듬을 셀 수 있나요?',
    'sanseong-throw': '각도와 힘, 두 번의 정지로 남한산성 성곽 너머 표적을 꿰뚫으세요.',
    'lucky-dice':     '주사위 다섯 개를 굴리고 남길 것만 남겨 성남의 오복을 완성하세요.',
    'tancheon-pedal': '10초 동안 좌우 교대 연타! 탄천 자전거길을 가장 멀리 달려보세요.',
    'pangyo-drone':   '왕복하는 드론에서 세 번 투하. 판교 옥상 착륙 패드 정중앙을 노리세요.',
    'star-count':     '0.5초의 반짝임. 성나미가 뿌린 별의 개수를 순간에 세어내세요.'
  };

  /** 퀵플레이 카드에 붙는 소요시간 배지 */
  var QUICK_TIME = {
    'stopwatch-919':  '약 10초',
    'sanseong-throw': '약 12초',
    'lucky-dice':     '약 10초',
    'tancheon-pedal': '약 10초',
    'pangyo-drone':   '약 12초',
    'star-count':     '약 13초'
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

  /* ══════════ 15초 퀵플레이 6종 썸네일 ══════════ */

  /* ── ⏱️ 9.19초 스톱워치 : 골드 링 게이지 + 마스킹된 숫자 + 안개 ──
     hub.js 로 병합될 썸네일 함수. frame() / f1() / SNM.mascot.star() 는
     hub.js 에 이미 정의되어 있으므로 여기서는 호출만 한다. */
  function thumbStopwatch919() {
    var cx = 160, cy = 108, r = 62;
    var len = 2 * Math.PI * r;
    var fill = 7000 / 9190;                 // BLIND 진입 시점(7.00초)까지 채워진 링
    var i, a, s = '';

    s += '<defs><linearGradient id="snThSwGold" x1="0" y1="0" x2="1" y2="1">' +
           '<stop offset="0" stop-color="#FFD466"/>' +
           '<stop offset="0.55" stop-color="#F6AB00"/>' +
           '<stop offset="1" stop-color="#C98A00"/>' +
         '</linearGradient>' +
         '<linearGradient id="snThSwFog" x1="0" y1="0" x2="0" y2="1">' +
           '<stop offset="0" stop-color="#5C6774" stop-opacity="0"/>' +
           '<stop offset="1" stop-color="#5C6774" stop-opacity="0.62"/>' +
         '</linearGradient></defs>';

    s += '<rect width="320" height="200" fill="#FFF6DF"/>';
    s += SNM.mascot.star(34, 40, 12, '#FFD466', 0.9);
    s += SNM.mascot.star(290, 32, 9, '#FFD466', 0.7);
    s += SNM.mascot.star(296, 146, 10, '#FFD466', 0.5);

    // 다이얼 판 + 트랙
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 12) + '" fill="#FFFFFF"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 12) + '" fill="none" stroke="#E1E6ED" stroke-width="3"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#E1E6ED" stroke-width="15"/>';

    // 1초 눈금 9개
    for (i = 1; i <= 9; i++) {
      a = ((i * 1000 / 9190) * 360 - 90) * Math.PI / 180;
      s += '<path d="M' + f1(cx + Math.cos(a) * (r - 11)) + ' ' + f1(cy + Math.sin(a) * (r - 11)) +
           'L' + f1(cx + Math.cos(a) * (r + 11)) + ' ' + f1(cy + Math.sin(a) * (r + 11)) +
           '" stroke="#C8D0DA" stroke-width="2" stroke-linecap="round"/>';
    }

    // 진행 링 (0 → 7.00초)
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" ' +
         'stroke="url(#snThSwGold)" stroke-width="15" stroke-linecap="round" ' +
         'stroke-dasharray="' + f1(len) + '" stroke-dashoffset="' + f1(len * (1 - fill)) + '" ' +
         'transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';

    // 구간 표식 3개 (판교 0s / 탄천 3s / 남한산성 6s)
    var segs = [0, 3000, 6000];
    for (i = 0; i < segs.length; i++) {
      a = ((segs[i] / 9190) * 360 - 90) * Math.PI / 180;
      s += '<circle cx="' + f1(cx + Math.cos(a) * r) + '" cy="' + f1(cy + Math.sin(a) * r) +
           '" r="7" fill="#FFFFFF" stroke="#C98A00" stroke-width="2.5"/>';
    }

    // 링 위를 도는 성나미 자리(별 토큰) — 7초 지점
    a = ((7000 / 9190) * 360 - 90) * Math.PI / 180;
    s += '<circle cx="' + f1(cx + Math.cos(a) * r) + '" cy="' + f1(cy + Math.sin(a) * r) +
         '" r="11" fill="#FFFFFF" stroke="#F6AB00" stroke-width="3"/>';
    s += SNM.mascot.star(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 7, '#F6AB00');

    // 목표(9.19초) 포인터
    s += '<path d="M160 30 L149 8 L171 8 Z" fill="#DF003C" stroke="#A8002D" stroke-width="2" stroke-linejoin="round"/>';

    // 중앙 판독부 — 마스킹된 숫자
    s += '<text x="160" y="104" text-anchor="middle" font-size="38" font-weight="800" ' +
         'font-family="monospace" fill="#1A2027" letter-spacing="1">09.19</text>';
    s += '<text x="160" y="128" text-anchor="middle" font-size="19" font-weight="800" ' +
         'font-family="monospace" fill="#9AA6B4" letter-spacing="1">██.██</text>';

    // 남한산성 안개 (BLIND 구간)
    s += '<rect x="0" y="118" width="320" height="82" fill="url(#snThSwFog)"/>';
    s += '<rect x="96" y="168" width="128" height="24" rx="12" fill="#F6AB00"/>';
    s += '<text x="160" y="185" text-anchor="middle" font-size="14" font-weight="800" ' +
         'font-family="sans-serif" fill="#2A1C00">BLIND 7.00s</text>';

    return frame(s);
  }

  /* ============================================================
     허브 카드 썸네일 — 🗡️ sanseong-throw / 남한산성 창 던지기
     js/hub.js 의 2절(게임 썸네일 SVG)에 그대로 병합합니다.
     frame() / f1() / SNM.mascot.* 는 hub.js 에 이미 존재하는 헬퍼입니다.
     ============================================================ */

  /* ── 🗡️ 남한산성 창 던지기 : 성곽 발사대 + 포물선 궤적 + 표적 3개 ── */
  function thumbSanseongThrow() {
    var s = '<defs><linearGradient id="snThThrowSky" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#BFE4FF"/><stop offset="1" stop-color="#FFF6E3"/>' +
            '</linearGradient></defs>';
    s += '<rect width="320" height="200" fill="url(#snThThrowSky)"/>';
    s += '<circle cx="44" cy="32" r="16" fill="#FFD466" opacity=".95"/>';
    s += SNM.mascot.star(292, 28, 8, '#FFD466', 0.7);
    s += SNM.mascot.star(268, 52, 5, '#FFD466', 0.5);

    // 원경 / 근경 능선
    s += '<path d="M-10 172 L58 96 L104 132 L158 78 L232 172 Z" fill="#9AA6B4" opacity=".5"/>';
    s += '<path d="M150 176 L214 104 L258 138 L296 108 L340 176 Z" fill="#5C6774" opacity=".42"/>';
    s += '<ellipse cx="118" cy="46" rx="24" ry="9" fill="#FFFFFF" opacity=".8"/>';
    s += '<ellipse cx="98" cy="52" rx="16" ry="7" fill="#FFFFFF" opacity=".65"/>';

    // 지면 + 거리 눈금자
    s += '<rect x="0" y="168" width="320" height="32" fill="#EFF2F6"/>';
    s += '<path d="M0 168 H320" stroke="#9AA6B4" stroke-width="2.5"/>';
    var i;
    for (i = 0; i < 8; i++) {
      s += '<path d="M' + (20 + i * 40) + ' 168 v7" stroke="#C8D0DA" stroke-width="2"/>';
    }

    // 소나무 실루엣
    for (i = 0; i < 2; i++) {
      var px = 92 + i * 44;
      s += '<g transform="translate(' + px + ',168)" opacity=".5">' +
             '<rect x="-2" y="-6" width="4" height="7" rx="1.5" fill="#C98A00"/>' +
             '<path d="M0 -30 L-10 -13 L-4.5 -13 L-12 -2 L12 -2 L4.5 -13 L10 -13 Z" fill="#14A44D"/>' +
           '</g>';
    }

    // 표적 3개 : 깃발(45m) · 현판(68m) · 종(88m) — 색 + 모양 + 거리 라벨
    s += '<path d="M214 168 V126" stroke="#5C6774" stroke-width="3"/>' +
         '<path d="M214 126 h24 l-6 8 6 8 h-24 z" fill="#F6AB00" stroke="#C98A00" stroke-width="1.5"/>' +
         SNM.mascot.star(223, 134, 6, '#FFFFFF', 0.95);
    s += '<path d="M251 168 V142 M265 168 V142" stroke="#C98A00" stroke-width="3.5"/>' +
         '<rect x="243" y="124" width="30" height="18" rx="3" fill="#DF003C" stroke="#005BAC" stroke-width="3"/>' +
         '<path d="M239 124 q19 -10 38 0" fill="none" stroke="#F6AB00" stroke-width="4"/>';
    s += '<path d="M292 168 V136 M312 168 V136" stroke="#C98A00" stroke-width="3.5"/>' +
         '<path d="M286 136 h32 l-4 -6 h-24 z" fill="#DF003C"/>' +
         '<path d="M294 160 v-9 a8 10 0 0 1 16 0 v9 z" fill="#9AA6B4" stroke="#5C6774" stroke-width="1.5"/>';
    var labels = [[214, '45m'], [258, '68m'], [302, '88m']];
    for (i = 0; i < labels.length; i++) {
      s += '<rect x="' + (labels[i][0] - 17) + '" y="176" width="34" height="15" rx="7.5" fill="#FFD466" stroke="#C98A00" stroke-width="1"/>' +
           '<text x="' + labels[i][0] + '" y="187" text-anchor="middle" font-size="10" font-weight="800" ' +
           'font-family="sans-serif" fill="#2A1C00">' + labels[i][1] + '</text>';
    }

    // 좌측 발사대 성곽 (석축 + 총안 3개 + 단청 처마)
    s += '<rect x="-4" y="166" width="62" height="38" rx="3" fill="#C8D0DA" stroke="#9AA6B4" stroke-width="2.5"/>';
    for (i = 0; i < 3; i++) {
      s += '<rect x="' + (-4 + i * 20) + '" y="146" width="15" height="20" rx="2.5" fill="#C8D0DA" stroke="#9AA6B4" stroke-width="2.5"/>';
    }
    s += '<path d="M-8 144 h70 l-7 -7 h-56 z" fill="#DF003C"/>';
    s += '<path d="M-8 144 h70" stroke="#005BAC" stroke-width="2.5"/>';

    // 포물선 궤적 (2차 베지에) + 창
    var p0x = 48, p0y = 138, cx = 152, cy = 18, p1x = 258, p1y = 124;
    s += '<path d="M' + p0x + ' ' + p0y + ' Q' + cx + ' ' + cy + ' ' + p1x + ' ' + p1y + '" ' +
         'fill="none" stroke="#C98A00" stroke-width="3" stroke-linecap="round" stroke-dasharray="5 8" opacity=".9"/>';

    var t = 0.74, it = 1 - t;
    var sx = it * it * p0x + 2 * it * t * cx + t * t * p1x;
    var sy = it * it * p0y + 2 * it * t * cy + t * t * p1y;
    var dx = 2 * it * (cx - p0x) + 2 * t * (p1x - cx);
    var dy = 2 * it * (cy - p0y) + 2 * t * (p1y - cy);
    var ang = Math.atan2(dy, dx) * 180 / Math.PI;
    s += '<g transform="translate(' + f1(sx) + ',' + f1(sy) + ') rotate(' + f1(ang) + ')">' +
           '<path d="M-24 0 l-7 -6 v12 z" fill="#DF003C"/>' +
           '<rect x="-24" y="-3" width="40" height="6" rx="2.6" fill="#C98A00"/>' +
           '<path d="M16 -6 L28 0 L16 6 Z" fill="#F6AB00" stroke="#C98A00" stroke-width="1.5"/>' +
         '</g>';

    // 성곽 위 성나미
    s += '<g transform="translate(2,88)">' + SNM.mascot.svg('happy', 58) + '</g>';

    return frame(s);
  }

  /* ── 🎲 성남 오복 주사위 : 모란장 천막 아래 주사위 3개 (가운데는 킵 상태) ──
     hub.js 로 병합되는 썸네일 함수. frame()/f1()/SNM.mascot.* 는 hub.js 의 기존 헬퍼를 그대로 호출한다. */
  function thumbLuckyDice() {
    var s = '<rect width="320" height="200" fill="#FFF6DF"/>';

    /* 좌판 천막 차양 (모란장) */
    var t;
    s += '<path d="M0 0 h320 v20 h-320 z" fill="#FFFFFF"/>';
    for (t = 0; t < 10; t++) {
      s += '<rect x="' + (t * 32) + '" y="0" width="16" height="20" fill="#F6AB00" opacity=".85"/>';
    }
    s += '<path d="M0 20 q16 15 32 0 q16 15 32 0 q16 15 32 0 q16 15 32 0 q16 15 32 0 ' +
         'q16 15 32 0 q16 15 32 0 q16 15 32 0 q16 15 32 0 q16 15 32 0 v-6 h-320 z" fill="#FFFFFF"/>';

    /* 반짝이 별 */
    s += SNM.mascot.star(30, 64, 11, '#FFD466', 0.75);
    s += SNM.mascot.star(292, 58, 9, '#FFD466', 0.6);
    s += SNM.mascot.star(276, 148, 8, '#FFD466', 0.45);

    /* 좌판 상판 */
    s += '<rect x="0" y="168" width="320" height="32" fill="#E1E6ED"/>';
    s += '<path d="M0 168 h320" stroke="#C8D0DA" stroke-width="4"/>';

    /* 주사위 : [cx, cy, 회전, 킵여부, 심볼종류] */
    var dice = [[80, 122, -9, false, 'wave'], [160, 112, 4, true, 'star'], [240, 126, 11, false, 'chip']];
    var i, d, half = 38;

    for (i = 0; i < dice.length; i++) {
      d = dice[i];
      s += '<g transform="translate(' + d[0] + ',' + d[1] + ') rotate(' + d[2] + ')">';

      /* 몸체 — 킵 상태는 골드 굵은 테두리 + 압정으로 형태까지 구분 */
      s += '<rect x="' + (-half) + '" y="' + (-half) + '" width="76" height="76" rx="14" ' +
           'fill="#FFFFFF" stroke="' + (d[3] ? '#F6AB00' : '#E1E6ED') + '" stroke-width="' + (d[3] ? 6 : 4) + '"/>';

      if (d[4] === 'star') {
        s += SNM.mascot.star(0, 0, 25, '#F6AB00');
      } else if (d[4] === 'wave') {
        s += '<g fill="none" stroke="#4D96D6" stroke-width="5" stroke-linecap="round">' +
               '<path d="M-22 -12 q8-10 16 0 t16 0"/>' +
               '<path d="M-22 2 q8-10 16 0 t16 0"/>' +
               '<path d="M-22 16 q8-10 16 0 t16 0"/>' +
             '</g>';
      } else {
        s += '<rect x="-15" y="-15" width="30" height="30" rx="4" fill="none" stroke="#005BAC" stroke-width="5"/>' +
             '<rect x="-6" y="-6" width="12" height="12" rx="2" fill="#005BAC"/>' +
             '<g stroke="#005BAC" stroke-width="4.5" stroke-linecap="round">' +
               '<path d="M-15 -7h-9M-15 7h-9M15 -7h9M15 7h9M-7 -15v-9M7 -15v-9M-7 15v9M7 15v9"/>' +
             '</g>';
      }

      if (d[3]) {
        /* 킵 압정 */
        s += '<g transform="translate(30,-34)">' +
               '<path d="M-7 -10h14l-2 12 7 7v4H-12v-4l7-7z" fill="#F6AB00" stroke="#C98A00" stroke-width="3" stroke-linejoin="round"/>' +
               '<path d="M0 13v11" stroke="#C98A00" stroke-width="4" stroke-linecap="round"/>' +
             '</g>';
      }
      s += '</g>';
    }

    /* 킵 라벨 (색이 아닌 텍스트로도 구분) */
    s += '<rect x="132" y="160" width="56" height="24" rx="12" fill="#F6AB00"/>';
    s += '<text x="160" y="177" text-anchor="middle" font-size="15" font-weight="800" ' +
         'font-family="sans-serif" fill="#2A1C00">KEEP</text>';

    return frame(s);
  }

  /* ============================================================
     허브 카드 썸네일 — 🚲 tancheon-pedal / 탄천 자전거 질주
     js/hub.js 의 2절(게임 썸네일 SVG)에 그대로 병합합니다.
     frame() / f1() / SNM.mascot.* 는 hub.js 에 이미 존재하는 헬퍼입니다.
     ============================================================ */

  /* ── 🚲 탄천 자전거 질주 : 판교 스카이라인 + 자전거길 + 달리는 성나미 ── */
  function thumbTancheonPedal() {
    var s = '<defs><linearGradient id="snThPedalSky" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#BFE4FF"/><stop offset="1" stop-color="#FFF6E3"/>' +
            '</linearGradient></defs>';
    s += '<rect width="320" height="200" fill="url(#snThPedalSky)"/>';
    s += '<circle cx="266" cy="32" r="16" fill="#FFD466" opacity=".95"/>';
    s += SNM.mascot.star(36, 30, 9, '#FFD466', 0.75);

    // 판교 스카이라인 실루엣
    var blds = [[4, 84], [34, 62], [66, 96], [96, 54], [134, 88], [172, 70],
                [206, 100], [238, 76], [274, 92], [302, 68]];
    var i;
    for (i = 0; i < blds.length; i++) {
      s += '<rect x="' + blds[i][0] + '" y="' + blds[i][1] + '" width="26" height="' + (132 - blds[i][1]) +
           '" rx="3" fill="#005BAC" opacity="' + (i % 2 ? '.28' : '.22') + '"/>';
    }

    // 억새 (패럴랙스 레이어)
    for (i = 0; i < 5; i++) {
      var rx = 16 + i * 66;
      s += '<g transform="translate(' + rx + ',132)" opacity=".7">' +
             '<path d="M0 0 C-2 -14 -4 -20 -8 -27" fill="none" stroke="#C98A00" stroke-width="2.4" stroke-linecap="round"/>' +
             '<path d="M4 0 C4 -13 6 -19 10 -25" fill="none" stroke="#C98A00" stroke-width="2.4" stroke-linecap="round"/>' +
             '<ellipse cx="-8" cy="-30" rx="3.4" ry="6.4" fill="#FFD466"/>' +
             '<ellipse cx="10" cy="-28" rx="3.2" ry="6" fill="#FFD466"/>' +
           '</g>';
    }

    // 노면 (아스팔트 + 중앙 점선)
    s += '<rect x="0" y="132" width="320" height="34" fill="#5C6774"/>';
    s += '<path d="M0 132 H320" stroke="#9AA6B4" stroke-width="3"/>';
    for (i = 0; i < 7; i++) {
      s += '<rect x="' + (6 + i * 48) + '" y="146" width="26" height="5" rx="2.5" fill="#FFFFFF" opacity=".9"/>';
    }

    // 탄천 물줄기
    s += '<rect x="0" y="166" width="320" height="34" fill="#4D96D6" opacity=".35"/>';
    s += '<path d="M0 176 q24 -7 48 0 t48 0 t48 0 t48 0 t48 0 t48 0" fill="none" stroke="#005BAC" stroke-width="2.6" opacity=".5"/>';
    s += '<path d="M-20 190 q24 -6 48 0 t48 0 t48 0 t48 0 t48 0 t48 0" fill="none" stroke="#FFFFFF" stroke-width="2.2" opacity=".6"/>';

    // 스피드 라인
    s += '<path d="M18 96 h34 M6 112 h26 M24 126 h20" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".9"/>';

    // 자전거 (프레임 + 바퀴 + 크랭크)
    var wy = 152, wl = 126, wr = 196, cx = 162;
    s += '<path d="M' + wl + ' ' + wy + ' L' + cx + ' ' + wy + ' L142 116 Z" fill="none" stroke="#005BAC" stroke-width="5" stroke-linejoin="round"/>';
    s += '<path d="M142 116 L' + cx + ' ' + wy + ' L' + wr + ' ' + wy + ' L186 110 L142 116" fill="none" stroke="#005BAC" stroke-width="5" stroke-linejoin="round"/>';
    s += '<path d="M134 112 h18 M180 106 h16" stroke="#1A2027" stroke-width="5" stroke-linecap="round"/>';
    var w, k;
    for (w = 0; w < 2; w++) {
      var wx = w ? wr : wl;
      s += '<circle cx="' + wx + '" cy="' + wy + '" r="18" fill="none" stroke="#1A2027" stroke-width="4"/>';
      for (k = 0; k < 3; k++) {
        var a = (k * 60 + 20) * Math.PI / 180;
        s += '<path d="M' + f1(wx - Math.cos(a) * 16) + ' ' + f1(wy - Math.sin(a) * 16) +
             ' L' + f1(wx + Math.cos(a) * 16) + ' ' + f1(wy + Math.sin(a) * 16) + '" stroke="#9AA6B4" stroke-width="1.8"/>';
      }
      s += '<circle cx="' + wx + '" cy="' + wy + '" r="3.6" fill="#1A2027"/>';
    }
    s += '<circle cx="' + cx + '" cy="' + wy + '" r="9" fill="none" stroke="#C98A00" stroke-width="2.5"/>';
    s += '<path d="M' + (cx - 14) + ' ' + (wy - 6) + ' L' + (cx + 14) + ' ' + (wy + 6) + '" stroke="#F6AB00" stroke-width="4.5" stroke-linecap="round"/>';

    // 라이더 성나미
    s += '<g transform="translate(130,58)">' + SNM.mascot.svg('happy', 62) + '</g>';

    // 구간 표지판 (골드 pill)
    s += '<rect x="188" y="14" width="118" height="28" rx="14" fill="#F6AB00" stroke="#C98A00" stroke-width="2"/>';
    s += '<text x="247" y="33" text-anchor="middle" font-size="14" font-weight="800" ' +
         'font-family="sans-serif" fill="#2A1C00">▼ 판교 내리막</text>';

    return frame(s);
  }

  /* ── 🚁 판교 드론 배송 : 스카이라인 + 왕복 드론 + 낙하 궤적 + 착륙 패드 ──
     hub.js 로 병합될 썸네일 함수. frame() / f1() / SNM.mascot.star() 는
     hub.js 에 이미 정의되어 있으므로 여기서는 호출만 한다. */
  function thumbPangyoDrone() {
    var s = '<defs><linearGradient id="snThDroneSky" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0" stop-color="#005BAC"/>' +
              '<stop offset="1" stop-color="#4D96D6"/>' +
            '</linearGradient></defs>';

    s += '<rect width="320" height="200" fill="url(#snThDroneSky)"/>';
    s += '<circle cx="42" cy="34" r="14" fill="#FFD466" opacity=".92"/>';
    s += SNM.mascot.star(266, 24, 6, '#FFFFFF', 0.7);
    s += SNM.mascot.star(300, 52, 5, '#FFFFFF', 0.5);

    // 판교 스카이라인 실루엣 [x, top, w]
    var blds = [[-4, 118, 46], [46, 96, 40], [90, 130, 34], [128, 86, 48],
                [180, 122, 38], [222, 104, 42], [268, 128, 40], [306, 110, 30]];
    var bi, r, c;
    for (bi = 0; bi < blds.length; bi++) {
      var b = blds[bi];
      s += '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + (176 - b[1]) +
           '" rx="4" fill="' + (bi % 2 ? '#0E2C4A' : '#143A5E') + '"/>';
      s += '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="4" rx="2" fill="#005BAC"/>';
      var cols = Math.max(1, Math.floor((b[2] - 6) / 13));
      var rows = Math.max(1, Math.floor((176 - b[1] - 14) / 15));
      for (r = 0; r < rows; r++) {
        for (c = 0; c < cols; c++) {
          var lit = ((r * 7 + c * 3 + bi * 5) % 4) !== 0;
          s += '<rect x="' + (b[0] + 5 + c * 13) + '" y="' + (b[1] + 10 + r * 15) +
               '" width="7" height="8" rx="1.5" fill="' + (lit ? '#FFD466' : '#2E3742') +
               '" opacity="' + (lit ? '.95' : '.55') + '"/>';
        }
      }
    }

    // 배송지 옥상 데크
    s += '<rect x="12" y="176" width="296" height="24" rx="6" fill="#1A2027"/>';
    s += '<rect x="12" y="176" width="296" height="3" fill="#5C6774"/>';

    // 착륙 패드 (골드 스트라이프 + 폭 눈금 + 중앙 십자 마커)
    var px = 196, pw = 96, py = 168;
    s += '<rect x="' + (px - pw / 2) + '" y="' + py + '" width="' + pw + '" height="14" rx="5" fill="#1A2027"/>';
    for (var t = 0; t < 6; t++) {
      s += '<rect x="' + (px - pw / 2 + 4 + t * 16) + '" y="' + (py + 3) +
           '" width="8" height="8" rx="2" fill="#F6AB00" opacity=".9"/>';
    }
    var fr = [-1, -0.5, 0, 0.5, 1];
    for (var k = 0; k < fr.length; k++) {
      s += '<path d="M' + f1(px + fr[k] * (pw / 2)) + ' ' + py +
           'v' + (fr[k] === 0 ? 14 : 5) + '" stroke="#FFFFFF" stroke-width="2" opacity=".9"/>';
    }
    s += '<path d="M' + px + ' ' + (py - 16) + 'v11 M' + (px - 9) + ' ' + (py - 10) + 'h18" ' +
         'stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>';
    s += '<circle cx="' + px + '" cy="' + (py - 10) + '" r="6" fill="none" stroke="#F6AB00" stroke-width="1.6"/>';

    // 낙하 궤적 (점선) + 배송 상자
    s += '<path d="M108 52 Q140 86 176 150" stroke="#FFFFFF" stroke-width="2.4" ' +
         'stroke-dasharray="3 6" fill="none" opacity=".75"/>';
    s += '<g transform="translate(160,124) rotate(10)">' +
           '<rect x="-13" y="-13" width="26" height="26" rx="4" fill="#C98A00"/>' +
           '<rect x="-11" y="-11" width="22" height="22" rx="3" fill="#FFD466"/>' +
           '<path d="M0 -11V11 M-11 0H11" stroke="#F6AB00" stroke-width="4"/>' +
         '</g>';

    // 드론 (좌→우 진행)
    s += '<g transform="translate(108,46)">' +
           '<path d="M-24 -4 -13 -2 M24 -4 13 -2" stroke="#1A2027" stroke-width="3" stroke-linecap="round"/>' +
           '<rect x="-34" y="-14" width="24" height="4" rx="2" fill="#5C6774"/>' +
           '<rect x="10" y="-14" width="24" height="4" rx="2" fill="#5C6774"/>' +
           '<rect x="-27" y="-12" width="6" height="8" rx="2" fill="#2E3742"/>' +
           '<rect x="21" y="-12" width="6" height="8" rx="2" fill="#2E3742"/>' +
           '<rect x="-17" y="-8" width="34" height="17" rx="7" fill="#005BAC"/>' +
           '<rect x="-12" y="-5" width="24" height="6" rx="3" fill="#FFD466"/>' +
           '<path d="M-7 9 -9 14 M7 9 9 14" stroke="#1A2027" stroke-width="2.5" stroke-linecap="round"/>' +
           '<path d="M24 1 15 -3 15 5Z" fill="#DF003C"/>' +
         '</g>';

    // 풍향계
    s += '<rect x="238" y="16" width="72" height="30" rx="10" fill="#FFFFFF" opacity=".92"/>';
    s += '<path d="M252 31h20 M280 31 268 24 268 38Z" stroke="#005BAC" stroke-width="3" ' +
         'fill="#005BAC" stroke-linejoin="round"/>';
    s += '<text x="292" y="36" text-anchor="middle" font-size="14" font-weight="800" ' +
         'font-family="sans-serif" fill="#005BAC">60</text>';

    return frame(s);
  }

  /* ── ⭐ 성나미 별 세기 : 성남 밤하늘에 뿌려진 골드 별 + 블루 창문 불빛(방해물) ──
     hub.js 로 병합되는 썸네일 함수. frame()/f1()/SNM.mascot.* 는 hub.js 의 기존 헬퍼를 그대로 호출한다. */
  function thumbStarCount() {
    var s = '<defs><linearGradient id="snThStarSky" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0" stop-color="#0F1A26"/>' +
            '<stop offset="0.6" stop-color="#00417A"/>' +
            '<stop offset="1" stop-color="#005BAC"/>' +
            '</linearGradient>' +
            '<radialGradient id="snThStarGlow" cx="0.5" cy="0.5" r="0.5">' +
            '<stop offset="0" stop-color="#FFD466" stop-opacity="0.55"/>' +
            '<stop offset="1" stop-color="#FFD466" stop-opacity="0"/>' +
            '</radialGradient></defs>';

    s += '<rect width="320" height="200" fill="url(#snThStarSky)"/>';

    /* 세는 대상 : 골드 5각 별 (글로우 + 별) */
    var stars = [[36, 34, 13], [78, 62, 10], [122, 28, 11], [166, 58, 9], [204, 30, 12],
                 [248, 62, 10], [286, 34, 11], [56, 100, 9], [104, 92, 12], [148, 116, 10],
                 [196, 96, 11], [238, 118, 9], [284, 100, 12]];
    var i, x, y, r;

    for (i = 0; i < stars.length; i++) {
      x = stars[i][0]; y = stars[i][1]; r = stars[i][2];
      s += '<circle cx="' + x + '" cy="' + y + '" r="' + f1(r * 2.2) + '" fill="url(#snThStarGlow)"/>';
    }
    for (i = 0; i < stars.length; i++) {
      s += SNM.mascot.star(stars[i][0], stars[i][1], stars[i][2], '#F6AB00');
    }

    /* 방해물 : 판교 창문 불빛 — 블루 원 + 십자 렌즈 플레어 (모양으로 구분) */
    var deco = [[92, 46], [178, 132], [262, 88]];
    for (i = 0; i < deco.length; i++) {
      x = deco[i][0]; y = deco[i][1];
      s += '<path d="M' + (x - 16) + ' ' + y + 'h32M' + x + ' ' + (y - 16) + 'v32" ' +
           'stroke="#4D96D6" stroke-width="2.5" opacity=".55"/>';
      s += '<circle cx="' + x + '" cy="' + y + '" r="9" fill="#4D96D6" opacity=".85"/>';
    }

    /* 지평선 : 판교 빌딩 + 남한산성 성곽 실루엣 */
    s += '<rect x="0" y="176" width="320" height="24" fill="#0B1520"/>';
    var blds = [[4, 148, 26], [36, 132, 22], [64, 158, 20], [252, 140, 24], [284, 156, 30]];
    for (i = 0; i < blds.length; i++) {
      s += '<rect x="' + blds[i][0] + '" y="' + blds[i][1] + '" width="' + blds[i][2] +
           '" height="' + (178 - blds[i][1]) + '" rx="2" fill="#0B1520"/>';
    }
    s += '<path d="M96 178v-22h96v22z" fill="#0B1520"/>';
    s += '<path d="M88 158h112l-16-12h-80z" fill="#0B1520"/>';
    s += '<path d="M132 178v-16a12 12 0 0 1 24 0v16z" fill="#00417A"/>';

    /* 별을 뿌리는 성나미 */
    s += '<g transform="translate(210,104)">' + SNM.mascot.svg('happy', 72) + '</g>';
    s += SNM.mascot.star(266, 112, 6, '#FFD466', 0.95);
    s += SNM.mascot.star(280, 130, 5, '#FFD466', 0.8);
    s += SNM.mascot.star(252, 138, 4, '#FFD466', 0.65);

    return frame(s);
  }

  var THUMBS = {
    'roulette': thumbRoulette,
    'pangyo-bug': thumbPangyo,
    'moran-memory': thumbMoran,
    'tancheon-pipe': thumbPipe,
    'namhansan-run': thumbRun,

    'stopwatch-919': thumbStopwatch919,
    'sanseong-throw': thumbSanseongThrow,
    'lucky-dice': thumbLuckyDice,
    'tancheon-pedal': thumbTancheonPedal,
    'pangyo-drone': thumbPangyoDrone,
    'star-count': thumbStarCount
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

  /** 카드 1장 마크업 */
  function cardHTML(id) {
    var m = SNM.store.GAME_META[id];
    if (!m) return '';
    var g = SNM.store.getGame(id);
    var plays = g.plays || 0;
    var isNew = plays === 0;
    var record = isNew
      ? '아직 기록이 없어요 — 첫 플레이를 기다리는 중!'
      : '최고 <b class="num">' + U.fmtNum(g.best || 0) + '</b>점 · <b class="num">' + U.fmtNum(plays) + '</b>회 플레이';
    var thumb = THUMBS[id] ? THUMBS[id]() : thumbFallback(m);

    return '' +
      '<li class="game-grid__cell">' +
        '<a class="game-card' + (m.quick ? ' game-card--quick' : '') + '" href="games/' + id + '/index.html" ' +
           'aria-label="' + m.name + ' 플레이하기">' +
          (isNew ? '<span class="game-card__new">NEW</span>' : '') +
          '<span class="game-card__thumb">' + thumb + '</span>' +
          '<span class="game-card__body">' +
            '<span class="game-card__title">' +
              '<span class="game-card__icon" aria-hidden="true">' + m.icon + '</span>' + m.name +
            '</span>' +
            '<span class="game-card__meta">' +
              '<span class="chip chip--blue">' + m.genre + '</span>' +
              (m.quick ? '<span class="chip chip--gold">⚡ ' + (QUICK_TIME[id] || '15초 컷') + '</span>' : '') +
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
  }

  /** 썸네일 함수가 아직 없는 게임용 안전 폴백 */
  function thumbFallback(m) {
    return frame(
      '<rect width="320" height="200" fill="#FFF6DF"/>' +
      SNM.mascot.star(48, 52, 14, '#FFD466', 0.8) +
      SNM.mascot.star(276, 158, 11, '#FFD466', 0.6) +
      '<text x="160" y="122" text-anchor="middle" font-size="72">' + m.icon + '</text>'
    );
  }

  /** ⑤ 게임 카드 그리드 (정규 / 퀵플레이 2개 그리드) */
  function renderCards() {
    var quickIds = SNM.store.QUICK_IDS || [];
    var mainIds = SNM.store.GAME_IDS.filter(function (id) { return quickIds.indexOf(id) < 0; });

    [['#quickGrid', quickIds], ['#gameGrid', mainIds]].forEach(function (pair) {
      var grid = U.$(pair[0]);
      if (!grid) return;
      grid.innerHTML = pair[1].map(cardHTML).join('');
      // 카드 진입 시 탭 사운드 (링크 이동 자체는 기본 동작)
      U.$$('.game-card', grid).forEach(function (card) {
        card.addEventListener('click', function () { SNM.audio.sfx.tap(); });
      });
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
