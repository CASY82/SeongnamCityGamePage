/* ============================================================
   SNM.store — localStorage 래퍼 (스키마 v1)
   키: snm_v1_scores / snm_v1_profile / snm_v1_settings
   ============================================================ */
window.SNM = window.SNM || {};

SNM.store = (function () {
  'use strict';

  var K_SCORES   = 'snm_v1_scores';
  var K_PROFILE  = 'snm_v1_profile';
  var K_SETTINGS = 'snm_v1_settings';

  // 정규 게임 5종 + 15초 퀵플레이 6종
  var GAME_IDS = [
    'roulette', 'pangyo-bug', 'moran-memory', 'tancheon-pipe', 'namhansan-run',
    'stopwatch-919', 'sanseong-throw', 'lucky-dice', 'tancheon-pedal', 'pangyo-drone', 'star-count'
  ];

  /** 15초 안에 끝나는 퀵플레이 게임 ID (허브에서 별도 섹션으로 노출) */
  var QUICK_IDS = ['stopwatch-919', 'sanseong-throw', 'lucky-dice', 'tancheon-pedal', 'pangyo-drone', 'star-count'];

  var GAME_META = {
    'roulette':       { name: '성남 행운 룰렛',     icon: '🎡', genre: '운/추첨',  stars: 2 },
    'pangyo-bug':     { name: '판교 버그 잡기',     icon: '🐛', genre: '반응속도', stars: 2 },
    'moran-memory':   { name: '모란시장 짝 맞추기', icon: '🃏', genre: '기억력',   stars: 2 },
    'tancheon-pipe':  { name: '탄천 물길 잇기',     icon: '🌊', genre: '퍼즐',     stars: 4 },
    'namhansan-run':  { name: '남한산성 성곽 달리기', icon: '🏃', genre: '액션/회피', stars: 5 },

    'stopwatch-919':  { name: '9.19초 스톱워치',    icon: '⏱️', genre: '정밀 타이밍', stars: 3, quick: true },
    'sanseong-throw': { name: '남한산성 창 던지기', icon: '🗡️', genre: '파워/각도',   stars: 2, quick: true },
    'lucky-dice':     { name: '성남 오복 주사위',   icon: '🎲', genre: '운/선택',     stars: 2, quick: true },
    'tancheon-pedal': { name: '탄천 자전거 질주',   icon: '🚲', genre: '연타',        stars: 1, quick: true },
    'pangyo-drone':   { name: '판교 드론 배송',     icon: '🚁', genre: '정밀 조준',   stars: 3, quick: true },
    'star-count':     { name: '성나미 별 세기',     icon: '⭐', genre: '순간 관찰',   stars: 3, quick: true }
  };

  var MEM = {};            // localStorage 실패 시 메모리 폴백
  var storageOK = true;    // 저장 가능 여부 (결과 모달 안내용)

  function safeGet(k) {
    try {
      var raw = localStorage.getItem(k);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      storageOK = false;
      return MEM[k] || null;
    }
  }

  function safeSet(k, v) {
    MEM[k] = v;
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch (e) {
      storageOK = false;
      return false;
    }
  }

  function defaultScores() {
    var games = {};
    GAME_IDS.forEach(function (id) {
      games[id] = { best: 0, last: 0, plays: 0, lastPlayedAt: 0, meta: {} };
    });
    return { schema: 1, games: games };
  }

  function defaultProfile() {
    return {
      schema: 1, nickname: '성남시민',
      totalScore: 0, totalPlays: 0,
      badges: [], createdAt: Date.now()
    };
  }

  function defaultSettings() {
    return { schema: 1, sound: true, reduceMotion: false, runnerTapMode: 'half' };
  }

  /** 저장된 값에 기본 스키마를 덮어씌워 누락 필드를 보정 */
  function merge(base, saved) {
    if (!saved || typeof saved !== 'object') return base;
    Object.keys(saved).forEach(function (k) { base[k] = saved[k]; });
    return base;
  }

  function getScores() {
    var s = merge(defaultScores(), safeGet(K_SCORES));
    var d = defaultScores();
    // 신규 게임 추가 시에도 안전하도록 게임별 기본값 보정
    GAME_IDS.forEach(function (id) {
      s.games[id] = merge(d.games[id], s.games && s.games[id]);
    });
    return s;
  }
  function getProfile()  { return merge(defaultProfile(),  safeGet(K_PROFILE)); }
  function getSettings() { return merge(defaultSettings(), safeGet(K_SETTINGS)); }

  function getAll() {
    return { scores: getScores(), profile: getProfile(), settings: getSettings() };
  }

  function getGame(id) { return getScores().games[id] || { best: 0, last: 0, plays: 0, lastPlayedAt: 0, meta: {} }; }

  function saveScores(s)   { return safeSet(K_SCORES, s); }
  function saveProfile(p)  { return safeSet(K_PROFILE, p); }
  function saveSettings(s) { return safeSet(K_SETTINGS, s); }

  /**
   * 게임 종료 시 유일한 점수 진입점.
   * @param {String} id    게임 ID
   * @param {Number} score 정수 점수
   * @param {Object} meta  게임별 부가 기록 (maxCombo, bestDistanceM 등) — 기존 meta에 병합
   * @returns {{isNewBest:Boolean, best:Number, prevBest:Number, gainedBadges:Array, saved:Boolean}}
   */
  function submitScore(id, score, meta) {
    score = Math.max(0, Math.round(Number(score) || 0));

    var scores = getScores();
    var g = scores.games[id] || (scores.games[id] = { best: 0, last: 0, plays: 0, lastPlayedAt: 0, meta: {} });
    var prevBest = g.best || 0;
    var isNewBest = score > prevBest;

    g.last = score;
    g.plays = (g.plays || 0) + 1;
    g.lastPlayedAt = Date.now();
    if (isNewBest) g.best = score;

    if (meta && typeof meta === 'object') {
      g.meta = g.meta || {};
      Object.keys(meta).forEach(function (k) {
        var v = meta[k], cur = g.meta[k];
        // 수치형 meta는 최고값 유지, boolean 은 true 우선
        if (typeof v === 'number')       g.meta[k] = Math.max(cur || 0, v);
        else if (typeof v === 'boolean') g.meta[k] = !!(cur || v);
        else                             g.meta[k] = v;
      });
    }

    var profile = getProfile();
    profile.totalScore = (profile.totalScore || 0) + score;
    profile.totalPlays = (profile.totalPlays || 0) + 1;

    var okA = saveScores(scores);
    var okB = saveProfile(profile);

    var gained = (SNM.badge && SNM.badge.evaluate) ? SNM.badge.evaluate() : [];

    return {
      isNewBest: isNewBest,
      best: Math.max(prevBest, score),
      prevBest: prevBest,
      gainedBadges: gained,
      saved: okA && okB
    };
  }

  function getSetting(k) {
    var s = getSettings();
    return s[k];
  }
  function setSetting(k, v) {
    var s = getSettings();
    s[k] = v;
    saveSettings(s);
    if (k === 'sound' && SNM.audio && SNM.audio.setEnabled) SNM.audio.setEnabled(!!v);
    return v;
  }

  function resetAll() {
    [K_SCORES, K_PROFILE, K_SETTINGS].forEach(function (k) {
      try { localStorage.removeItem(k); } catch (e) { /* noop */ }
      delete MEM[k];
    });
  }

  /** 저장이 실제로 가능한 환경인지 (결과 모달 안내 문구용) */
  function isPersistent() {
    try {
      var t = '__snm_probe__';
      localStorage.setItem(t, '1');
      localStorage.removeItem(t);
      return storageOK;
    } catch (e) { return false; }
  }

  return {
    GAME_IDS: GAME_IDS,
    QUICK_IDS: QUICK_IDS,
    GAME_META: GAME_META,
    getAll: getAll,
    getScores: getScores,
    getProfile: getProfile,
    getSettings: getSettings,
    getGame: getGame,
    saveProfile: saveProfile,
    saveScores: saveScores,
    submitScore: submitScore,
    getSetting: getSetting,
    setSetting: setSetting,
    resetAll: resetAll,
    isPersistent: isPersistent
  };
})();
