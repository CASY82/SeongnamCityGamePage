/* ============================================================
   SNM.ui — 모달 / 토스트 / 카운트다운 / 플로팅텍스트 / 컨페티 / 헤더
   ============================================================ */
window.SNM = window.SNM || {};

SNM.ui = (function () {
  'use strict';

  var U = SNM.util;
  var openModalEl = null, lastFocused = null, keyTrapHandler = null;

  /* ─────────────── 모달 ─────────────── */
  /**
   * @param {Object} o
   *   title, mascot('default'|'happy'|'sad'|'surprised'|null), score, isNewBest,
   *   rows:[[label,value],...], badges:[{icon,name}], grade, note,
   *   buttons:[{label, variant, onClick, href}], dismissible
   * @returns {{close:Function, el:Element}}
   */
  function modal(o) {
    o = o || {};
    close(); // 중복 방지

    lastFocused = document.activeElement;

    var backdrop = U.el('div', 'modal-backdrop');
    var panel = U.el('div', 'modal');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');

    var titleId = 'modalTitle_' + Date.now();
    var html = '';

    if (o.mascot) html += '<div class="modal__mascot">' + SNM.mascot.svg(o.mascot, 130) + '</div>';
    if (o.title)  html += '<h2 class="modal__title" id="' + titleId + '">' + o.title + '</h2>';
    if (o.grade)  html += '<div class="modal__grade">' + o.grade + '</div>';
    if (o.isNewBest) html += '<div class="modal__best-ribbon">🎉 신기록!</div>';
    if (o.score != null) {
      html += '<div class="modal__score"><span id="' + titleId + '_sc">0</span>' +
              '<span class="modal__score-unit">점</span></div>';
    }
    if (o.rows && o.rows.length) {
      html += '<div class="modal__rows">';
      o.rows.forEach(function (r) {
        html += '<div class="modal__row"><span>' + r[0] + '</span><b>' + r[1] + '</b></div>';
      });
      html += '</div>';
    }
    if (o.badges && o.badges.length) {
      html += '<div class="modal__badges">';
      o.badges.forEach(function (b, i) {
        html += '<span class="modal__badge" style="animation-delay:' + (i * 90 + 260) + 'ms">' +
                (b.icon || '🏅') + ' ' + (b.name || '') + '</span>';
      });
      html += '</div>';
    }
    if (o.note) html += '<p class="modal__note">' + o.note + '</p>';

    html += '<div class="modal__buttons"></div>';
    panel.innerHTML = html;
    if (o.title) panel.setAttribute('aria-labelledby', titleId);

    // 버튼 생성
    var btnWrap = panel.querySelector('.modal__buttons');
    (o.buttons || [{ label: '확인', variant: 'primary' }]).forEach(function (b) {
      var node;
      if (b.href) {
        node = U.el('a', 'btn btn--' + (b.variant || 'ghost'), b.label);
        node.href = b.href;
      } else {
        node = U.el('button', 'btn btn--' + (b.variant || 'ghost'), b.label);
        node.type = 'button';
      }
      node.addEventListener('click', function (e) {
        SNM.audio.sfx.tap();
        if (b.onClick) { b.onClick(e); }
        if (b.keepOpen !== true && !b.href) close();
      });
      btnWrap.appendChild(node);
    });

    backdrop.appendChild(panel);
    document.body.appendChild(backdrop);
    openModalEl = backdrop;

    // 점수 카운트업
    if (o.score != null) {
      var scEl = panel.querySelector('#' + titleId + '_sc');
      U.countUp(scEl, o.score, 900);
    }
    if (o.isNewBest) { confetti(28); SNM.audio.sfx.newBest(); }

    // 포커스 트랩
    var focusables = panel.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
    if (focusables.length) focusables[0].focus();

    keyTrapHandler = function (e) {
      if (e.key === 'Escape' && o.dismissible) { close(); return; }
      if (e.key !== 'Tab' || !focusables.length) return;
      var first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keyTrapHandler);

    if (o.dismissible) {
      backdrop.addEventListener('pointerdown', function (e) { if (e.target === backdrop) close(); });
    }

    return { close: close, el: panel };
  }

  function close() {
    if (!openModalEl) return;
    openModalEl.remove();
    openModalEl = null;
    if (keyTrapHandler) { document.removeEventListener('keydown', keyTrapHandler); keyTrapHandler = null; }
    if (lastFocused && lastFocused.focus) { try { lastFocused.focus(); } catch (e) {} }
    lastFocused = null;
  }

  /** 확인 모달 (Promise 없이 콜백 방식) */
  function confirm(opts, onYes) {
    return modal({
      title: opts.title || '확인',
      mascot: opts.mascot || 'surprised',
      note: opts.message,
      dismissible: true,
      buttons: [
        { label: opts.yes || '확인', variant: opts.danger ? 'danger' : 'primary', onClick: onYes },
        { label: opts.no || '취소', variant: 'ghost' }
      ]
    });
  }

  /* ─────────────── 토스트 ─────────────── */
  var toastWrap = null;
  function toast(msg, ms) {
    ms = ms || 1800;
    if (!toastWrap) {
      toastWrap = U.el('div', 'toast-wrap');
      toastWrap.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastWrap);
    }
    var t = U.el('div', 'toast', msg);
    toastWrap.appendChild(t);
    setTimeout(function () {
      t.classList.add('is-out');
      setTimeout(function () { t.remove(); }, 260);
    }, ms);
  }

  /* ─────────────── 카운트다운 ─────────────── */
  /** 3 → 2 → 1 → 시작! 후 cb 호출. container는 position:relative 여야 함 */
  function countdown(container, cb) {
    if (!container) { if (cb) cb(); return; }
    var overlay = U.el('div', 'countdown');
    var num = U.el('div', 'countdown__num');
    overlay.appendChild(num);
    overlay.setAttribute('aria-live', 'assertive');
    container.appendChild(overlay);

    var steps = ['3', '2', '1', '시작!'], i = 0;
    function tick() {
      if (i >= steps.length) {
        overlay.remove();
        if (cb) cb();
        return;
      }
      num.textContent = steps[i];
      num.style.animation = 'none';
      void num.offsetWidth;
      num.style.animation = '';
      if (i === steps.length - 1) { SNM.audio.sfx.start(); num.style.fontSize = '56px'; }
      else SNM.audio.sfx.tick();
      i++;
      setTimeout(tick, 700);
    }
    tick();
    return { cancel: function () { overlay.remove(); } };
  }

  /* ─────────────── 플로팅 점수 텍스트 ─────────────── */
  /** x,y 는 뷰포트 좌표 (clientX/clientY) */
  function floatText(x, y, text, color) {
    var n = U.el('div', 'float-text', text);
    n.style.left = x + 'px';
    n.style.top = y + 'px';
    n.style.color = color || 'var(--sn-gold)';
    document.body.appendChild(n);
    setTimeout(function () { n.remove(); }, 950);
  }

  /* ─────────────── 컨페티 ─────────────── */
  function confetti(n) {
    if (U.reduceMotion()) return;
    n = n || 24;
    var wrap = U.el('div', 'confetti-wrap');
    var colors = ['#F6AB00', '#FFD466', '#005BAC', '#4D96D6', '#DF003C', '#FF5C82'];
    for (var i = 0; i < n; i++) {
      var c = U.el('i', 'confetti');
      c.style.left = U.rand(0, 100).toFixed(1) + '%';
      c.style.background = U.pick(colors);
      c.style.animationDuration = U.rand(1.3, 2.2).toFixed(2) + 's';
      c.style.animationDelay = U.rand(0, 0.45).toFixed(2) + 's';
      c.style.transform = 'rotate(' + U.randInt(0, 360) + 'deg)';
      wrap.appendChild(c);
    }
    document.body.appendChild(wrap);
    setTimeout(function () { wrap.remove(); }, 2900);
  }

  /* ─────────────── 공통 헤더 ─────────────── */
  /**
   * 헤더 마크업 문자열 생성.
   * @param {String} base  루트까지의 상대경로 ('.' 또는 '../..')
   * @param {String} title 헤더 타이틀
   * @param {Boolean} showBack 뒤로가기(허브) 버튼 노출
   */
  function headerHTML(base, title, showBack) {
    return '' +
      '<header class="app-header"><div class="container app-header__inner">' +
        (showBack
          ? '<a class="btn btn--icon" href="' + base + '/index.html" aria-label="허브로 돌아가기" title="허브로">←</a>'
          : '') +
        '<a class="app-header__brand" href="' + base + '/index.html">' +
          '<img src="' + base + '/assets/seongnam-ci.svg" alt="성남시 CI">' +
          '<span>' + (title || '성남 미니게임 랜드') + '</span>' +
        '</a>' +
        '<div class="app-header__spacer"></div>' +
        '<div class="app-header__actions">' +
          '<button class="btn btn--icon" id="snmSoundBtn" type="button" aria-pressed="true" aria-label="소리 켜기/끄기" title="소리">🔊</button>' +
        '</div>' +
      '</div></header>';
  }

  /** 헤더의 사운드 토글 버튼 연결 (헤더 삽입 후 1회 호출) */
  function bindSoundToggle() {
    var btn = document.getElementById('snmSoundBtn');
    if (!btn) return;
    function paint() {
      var on = !!SNM.store.getSetting('sound');
      btn.textContent = on ? '🔊' : '🔇';
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기');
    }
    paint();
    btn.addEventListener('click', function () {
      var next = !SNM.store.getSetting('sound');
      SNM.store.setSetting('sound', next);
      paint();
      if (next) SNM.audio.sfx.tap();
    });
  }

  /** base 경로에 헤더를 body 최상단에 삽입 */
  function mountHeader(base, title, showBack) {
    var holder = document.getElementById('appHeader');
    if (holder) holder.outerHTML = headerHTML(base, title, showBack);
    else document.body.insertAdjacentHTML('afterbegin', headerHTML(base, title, showBack));
    bindSoundToggle();
  }

  /* ─────────────── 결과 모달 헬퍼 ─────────────── */
  /**
   * 게임 종료 공통 처리: 점수 제출 + 결과 모달.
   * @param {Object} o { gameId, score, meta, rows, grade, title, retry:Function }
   */
  function gameOver(o) {
    var res = SNM.store.submitScore(o.gameId, o.score, o.meta);
    var badgeDefs = res.gainedBadges.map(function (b) { return { icon: b.icon, name: b.name }; });

    if (res.isNewBest) { /* newBest 사운드는 modal() 내부에서 재생 */ }
    else SNM.audio.sfx.gameover();

    var rows = (o.rows || []).slice();
    rows.push(['최고 기록', SNM.util.fmtNum(res.best) + '점']);

    modal({
      title: o.title || '게임 종료!',
      mascot: res.isNewBest ? 'happy' : (o.mascot || 'default'),
      score: o.score,
      isNewBest: res.isNewBest,
      grade: o.grade,
      rows: rows,
      badges: badgeDefs,
      note: res.saved ? null : '이 브라우저에서는 기록이 저장되지 않습니다.',
      buttons: [
        { label: '다시하기', variant: 'primary', onClick: o.retry },
        { label: '허브로', variant: 'ghost', href: '../../index.html' }
      ],
      dismissible: false
    });
    return res;
  }

  return {
    modal: modal, close: close, confirm: confirm,
    toast: toast, countdown: countdown, floatText: floatText, confetti: confetti,
    headerHTML: headerHTML, mountHeader: mountHeader, bindSoundToggle: bindSoundToggle,
    gameOver: gameOver
  };
})();
