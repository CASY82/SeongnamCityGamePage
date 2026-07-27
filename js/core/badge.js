/* ============================================================
   SNM.badge — 뱃지 8종 정의 및 판정
   ============================================================ */
window.SNM = window.SNM || {};

SNM.badge = (function () {
  'use strict';

  var DEFS = [
    { id: 'first_play',    name: '첫걸음',        icon: '👟', desc: '아무 게임이나 1회 플레이',
      test: function (c) { return c.totalPlays >= 1; } },

    { id: 'all_games',     name: '성남 완주',      icon: '🗺️', desc: '5개 게임 전부 1회 이상 플레이',
      test: function (c) { return SNM.store.GAME_IDS.every(function (id) { return c.g(id).plays >= 1; }); } },

    { id: 'lucky_star',    name: '럭키스타',       icon: '⭐', desc: '행운 룰렛 2,500점 이상',
      test: function (c) { return c.g('roulette').best >= 2500; } },

    { id: 'bug_hunter',    name: '버그 헌터',      icon: '🐛', desc: '판교 버그 잡기 3,000점 이상',
      test: function (c) { return c.g('pangyo-bug').best >= 3000; } },

    { id: 'sharp_memory',  name: '기억의 달인',    icon: '🧠', desc: '모란시장 짝 맞추기 어려움 클리어',
      test: function (c) { return !!c.g('moran-memory').meta.clearedHard; } },

    { id: 'water_master',  name: '물길의 마스터',  icon: '💧', desc: '탄천 물길 잇기 3스테이지 전부 클리어',
      test: function (c) { return !!c.g('tancheon-pipe').meta.allStagesCleared; } },

    { id: 'wall_guardian', name: '수문장',         icon: '🏯', desc: '남한산성 성곽 달리기 2,000m 이상',
      test: function (c) { return (c.g('namhansan-run').meta.bestDistanceM || 0) >= 2000; } },

    { id: 'seongnam_hero', name: '성남 히어로',    icon: '👑', desc: '총 누적 점수 15,000점 이상',
      test: function (c) { return c.totalScore >= 15000; } }
  ];

  function buildCtx(st) {
    return {
      totalPlays: st.profile.totalPlays || 0,
      totalScore: st.profile.totalScore || 0,
      badges: st.profile.badges || [],
      g: function (id) {
        var x = (st.scores.games && st.scores.games[id]) || {};
        return { best: x.best || 0, last: x.last || 0, plays: x.plays || 0, meta: x.meta || {} };
      }
    };
  }

  /** 신규 획득 뱃지 배열 반환 (동시에 프로필에 저장) */
  function evaluate() {
    var st = SNM.store.getAll();
    var owned = {};
    (st.profile.badges || []).forEach(function (id) { owned[id] = true; });
    var ctx = buildCtx(st);

    var gained = DEFS.filter(function (d) {
      if (owned[d.id]) return false;
      try { return !!d.test(ctx); } catch (e) { return false; }
    });

    if (gained.length) {
      st.profile.badges = (st.profile.badges || []).concat(gained.map(function (d) { return d.id; }));
      SNM.store.saveProfile(st.profile);
    }
    return gained;
  }

  function owned() {
    var p = SNM.store.getProfile();
    return p.badges || [];
  }

  function byId(id) {
    for (var i = 0; i < DEFS.length; i++) if (DEFS[i].id === id) return DEFS[i];
    return null;
  }

  return { DEFS: DEFS, evaluate: evaluate, owned: owned, byId: byId, buildCtx: buildCtx };
})();
