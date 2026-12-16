/* ============================================================
   🏺 RELICS — 유물 레지스트리 · 보관함 (#11604 · #11533 · #11589)
   ------------------------------------------------------------
   사용자: «유물은 내가 추가할거고» — 유물을 더할 때는 아래 LIST 에
   한 줄만 넣으면 등급·확률·효과·로비 표시·뽑기 풀이 전부 따라온다.

   한 줄의 모양
     { id:'r_boss', r:'rare', nm:'보스 사냥꾼', ico:'💀',
       d:'보스·중간보스에게 주는 피해 +35%', fx:{ bossAtk:.35 } }

   등급 r — common(일반) · rare(희귀) · hero(영웅)  → 그 판에서만
             legend(전설) · myth(신화)              → 보관함에 남아 모든 판
             divine(신성)                           → 뽑히면 전설~신화 전부

   효과 fx — 66-survive.js 의 VSURV.applyRelic 이 해석한다 (한 글자도 안 틀리게)
     atk       피해 +비율              as      평타 쿨 ×(1-비율)
     hp        최대 체력 +비율          range   사거리 +비율
     bossAtk   보스·중간보스에게 +비율   mobAtk  잡몹에게 +비율
     token     즉시 토큰 +n            awaken  이번 판 각성 해금
     killStack 처치마다 공격력·체력 누적 상승
     dash      이번 판 대시 해금        vamp    뱀파이어 — 흡혈 비율
     rage      분노 — 체력이 낮을수록 강해진다
     summon    1판 1회 역대 죠죠 소환   creature 1회용 완전생물
   ============================================================ */
var RELICS = (function () {
  'use strict';

  /* 등급 — w 는 뽑기 무게(합 100). UI 에 그대로 % 로 보여 준다.
     #11762 — 확률 변경: 일반 60 · 희귀 20 · 영웅 16 · 전설 3.5 · 신화 0.49 · 신성 0.01 */
  var RARITY = {
    common: { k: 'common', nm: '일반', col: '#b9c6d4', w: 60,    keep: false },
    rare:   { k: 'rare',   nm: '희귀', col: '#6fc2ff', w: 20,    keep: false },
    hero:   { k: 'hero',   nm: '영웅', col: '#b98cff', w: 16,    keep: false },
    legend: { k: 'legend', nm: '전설', col: '#ffb84d', w: 3.5,   keep: true },
    myth:   { k: 'myth',   nm: '신화', col: '#ff7aa8', w: .49,   keep: true },
    divine: { k: 'divine', nm: '신성', col: '#ffe98a', w: .01,   keep: true }
  };
  var ORDER = ['common', 'rare', 'hero', 'legend', 'myth', 'divine'];

  /* ---------------- 유물 목록 ---------------- */
  var LIST = [
    /* ── 일반 (그 판만) ── */
    { id: 'c_atk',   r: 'common', nm: '공격의 부적',   ico: '🔥', d: '공격력 +18%',        fx: { atk: .18 } },
    { id: 'c_as',    r: 'common', nm: '빠른 손놀림',   ico: '⚡', d: '공격 속도 +12%',      fx: { as: .12 } },
    { id: 'c_hp',    r: 'common', nm: '강인한 심장',   ico: '❤', d: '최대 체력 +15%',      fx: { hp: .15 } },
    { id: 'c_range', r: 'common', nm: '긴 팔',         ico: '📏', d: '사거리 +15%',         fx: { range: .15 } },

    /* ── 희귀 (그 판만) ── */
    { id: 'r_boss',  r: 'rare', nm: '보스 사냥꾼',     ico: '💀', d: '보스·중간보스에게 주는 피해 +35%', fx: { bossAtk: .35 } },
    { id: 'r_mob',   r: 'rare', nm: '잡몹 청소부',     ico: '🧹', d: '잡몹에게 주는 피해 +25%', fx: { mobAtk: .25 } },
    { id: 'r_token', r: 'rare', nm: '토큰 주머니',     ico: '🎟', d: '지금 토큰 2개를 받는다', fx: { token: 2 } },

    /* ── 영웅 (그 판만) ── */
    { id: 'h_awake', r: 'hero', nm: '이번 판 각성',    ico: '⚡', d: '이번 판 한정 각성 해금 — 게이지를 채워 15초 모든 능력치 상승', fx: { awaken: 1 } },
    { id: 'h_stack', r: 'hero', nm: '처치의 쾌감',     ico: '🩸', d: '적을 처치할 때마다 공격력·최대 체력이 영구히 오른다', fx: { killStack: 1 } },
    { id: 'h_dash',  r: 'hero', nm: '이번 판 대시',    ico: '💨', d: '이번 판 한정 대시 해금 — 짧게 무적이 되며 빠르게 빠져나간다', fx: { dash: 1 } },

    /* ── 전설 (보관 · 모든 판) ── */
    { id: 'l_atk',   r: 'legend', nm: '죠스타의 핏줄', ico: '🔥', d: '모든 판 — 데미지가 훨씬 강해진다 (+60%)', fx: { atk: .60 } },
    { id: 'l_as',    r: 'legend', nm: '파문의 호흡',   ico: '⚡', d: '모든 판 — 공격 속도가 훨씬 빨라진다 (+30%)', fx: { as: .30 } },
    { id: 'l_hp',    r: 'legend', nm: '불굴의 육체',   ico: '❤', d: '모든 판 — 최대 체력이 훨씬 높아진다 (+50%)', fx: { hp: .50 } },
    { id: 'l_dash',  r: 'legend', nm: '공간의 틈',     ico: '💨', d: '모든 판 — 대시가 열린다 (무적 회피)', fx: { dash: 1 } },
    { id: 'l_awake', r: 'legend', nm: '각성의 인자',   ico: '⚡', d: '모든 판 — 각성이 열린다 (게이지를 채워 15초 모든 능력치 상승)', fx: { awaken: 1 } },

    /* ── 신화 (보관 · 모든 판 · 장착 1개) ── */
    {
      id: 'm_mask', r: 'myth', nm: '수상한 돌가면', ico: '🎭',
      d: '사용하면 뱀파이어 — 데미지·공격 속도가 오르고 흡혈이 생긴다. 죠스타 가문의 증표와 함께 쓸 수 없다',
      fx: { vamp: .12, atk: .25, as: .15 }, tags: ['mask']
    },
    {
      id: 'm_aja', r: 'myth', nm: '에이자의 적석', ico: '💎',
      d: '돌가면을 얻은 뒤에만 얻을 수 있다 · 1회용 — 사용하면 완전생물이 되어 모든 능력치 100배 + 주변의 적을 아군으로',
      fx: { creature: 1 }, tags: ['aja'], need: 'm_mask'
    },
    {
      id: 'm_star', r: 'myth', nm: '죠스타 가문의 증표', ico: '⭐',
      d: '공격력이 오르고 분노가 붙는다 · 1판에 한 번 역대 죠죠들을 소환한다. 돌가면과 함께 쓸 수 없다',
      fx: { atk: .40, rage: 1, summon: 1 }, tags: ['star']
    }
  ];

  var BY_ID = {};
  LIST.forEach(function (r) { BY_ID[r.id] = r; });

  function get(id) { return BY_ID[id] || null; }
  function rarityOf(id) { var r = get(id); return (r && RARITY[r.r]) || RARITY.common; }
  function byRarity(k) { return LIST.filter(function (r) { return r.r === k; }); }
  function isKeep(id) { var r = get(id); return !!(r && RARITY[r.r] && RARITY[r.r].keep); }
  /* 신화끼리 함께 쓸 수 없는 짝 (돌가면 ↔ 죠스타 증표) */
  function clash(a, b) {
    var A = get(a), B = get(b);
    if (!A || !B) return false;
    var ta = A.tags || [], tb = B.tags || [];
    var pair = function (x, y) { return x.indexOf('mask') >= 0 && y.indexOf('star') >= 0; };
    return pair(ta, tb) || pair(tb, ta);
  }

  /* ---------------- 보관함 (localStorage) ----------------
     { own:{id:개수}, eq:{legend:[id,id], myth:id}, maskUse:false, aja:1 }
     · 신성(divine) 효과 중에는 own() 이 전설~신화를 전부 «가진 것» 으로 본다.
       (실제로 저장하지는 않는다 — 30분이 지나면 원래대로) */
  var KEY = 'jojo_relics';
  var DKEY = 'jojo_divine_until';

  function blank() { return { own: {}, eq: { legend: [], myth: null }, maskUse: false, aja: 1 }; }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!o || typeof o !== 'object') return blank();
      var s = blank();
      s.own = (o.own && typeof o.own === 'object') ? o.own : {};
      if (o.eq && typeof o.eq === 'object') {
        s.eq.legend = Array.isArray(o.eq.legend) ? o.eq.legend.filter(function (id) { return !!get(id); }).slice(0, 2) : [];
        s.eq.myth = get(o.eq.myth) ? o.eq.myth : null;
      }
      s.maskUse = !!o.maskUse;
      s.aja = (typeof o.aja === 'number') ? Math.max(0, o.aja | 0) : 1;
      return s;
    } catch (e) { return blank(); }
  }
  var S = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
  }
  /* 신성 30분 — «테스트» 코드로도, 신성 뽑기로도 켜진다.
     뽑기로 켜진 신성은 «영구 획득» 이라 저장까지 하지만, 코드로 켠 것은
     시간만 남긴다 (만료되면 원상 복구). */
  function divineUntil() { try { return +(localStorage.getItem(DKEY) || 0) || 0; } catch (e) { return 0; } }
  function divineLeft() { return Math.max(0, divineUntil() - Date.now()); }
  function divineOn() { return divineLeft() > 0; }
  function setDivine(ms) {
    try { localStorage.setItem(DKEY, String(Date.now() + Math.max(0, ms | 0))); } catch (e) {}
  }

  function own(id) {
    if (!get(id)) return false;
    if (S.own[id]) return true;
    return divineOn() && isKeep(id);
  }
  function ownCount(id) { return S.own[id] | 0; }
  function grant(id, n) {
    if (!get(id)) return false;
    var had = own(id);
    S.own[id] = (S.own[id] | 0) + (n == null ? 1 : Math.max(1, n | 0));
    if (id === 'm_aja' && !had) S.aja = Math.max(1, S.aja | 0);
    save();
    return true;
  }
  /* 뽑기 풀 — «에이자의 적석» 은 돌가면을 가진 뒤에만 나온다 */
  function canAppear(id) {
    var r = get(id);
    if (!r) return false;
    if (r.need && !own(r.need)) return false;
    return true;
  }
  function poolOf(k) { return byRarity(k).filter(function (r) { return canAppear(r.id); }); }

  function equippedLegend() { return S.eq.legend.filter(function (id) { return own(id) && get(id) && get(id).r === 'legend'; }); }
  function equippedMyth() {
    var id = S.eq.myth;
    if (!id || !own(id) || !get(id) || get(id).r !== 'myth') return null;
    return id;
  }
  /* 돌가면 «사용» — 장착된 신화가 돌가면일 때만 켤 수 있다. 증표와 동시 사용 금지. */
  function maskOn() {
    if (equippedMyth() !== 'm_mask') return false;
    return !!S.maskUse;
  }
  function setMaskUse(on) {
    if (on) {
      if (equippedMyth() !== 'm_mask') return { ok: false, msg: '돌가면을 신화 칸에 장착해야 사용할 수 있습니다' };
      if (equippedMyth() === 'm_star' || S.eq.myth === 'm_star') return { ok: false, msg: '죠스타 가문의 증표와는 함께 쓸 수 없습니다' };
    }
    S.maskUse = !!on;
    save();
    return { ok: true };
  }
  /* 1회용 — 판 안에서 한 번 쓰면 사라진다 */
  function ajaCharges() { return own('m_aja') ? Math.max(0, (S.own.m_aja ? (S.aja | 0) : 1)) : 0; }
  function useAja() {
    if (!own('m_aja')) return { ok: false, msg: '에이자의 적석이 없습니다' };
    if (ajaCharges() <= 0) return { ok: false, msg: '에이자의 적석은 1회용 — 이미 사용했습니다' };
    if (!S.own.m_aja) { S.own.m_aja = 1; S.aja = 1; }   /* 신성 효과로 빌려 쓰는 중 — 한 번 쓰면 소모 */
    S.aja = Math.max(0, (S.aja | 0) - 1);
    save();
    return { ok: true, left: S.aja };
  }
  /* 장착 — 전설 2칸 · 신화 1칸. 자리가 없으면 바꿀지 물어보지 않고 거절한다(로비가 안내). */
  function equip(id) {
    var r = get(id);
    if (!r) return { ok: false, msg: '없는 유물입니다' };
    if (!own(id)) return { ok: false, msg: '아직 가지지 못한 유물입니다' };
    if (r.r === 'legend') {
      var L = S.eq.legend.filter(function (x) { return x !== id; });
      if (S.eq.legend.indexOf(id) >= 0) { S.eq.legend = L; save(); return { ok: true, off: true }; }
      if (L.length >= 2) return { ok: false, msg: '전설은 2개까지 장착할 수 있습니다 — 하나를 해제하세요' };
      S.eq.legend = L.concat([id]);
      save();
      return { ok: true };
    }
    if (r.r === 'myth') {
      var cur = S.eq.myth;
      if (cur === id) { S.eq.myth = null; S.maskUse = false; save(); return { ok: true, off: true }; }
      if (cur && clash(cur, id)) {
        return { ok: false, msg: '🎭 돌가면과 ⭐ 죠스타 가문의 증표는 함께 쓸 수 없습니다' };
      }
      if (maskOn() && id === 'm_star') return { ok: false, msg: '돌가면 사용 중 — 증표와는 함께 쓸 수 없습니다' };
      S.eq.myth = id;
      if (id !== 'm_mask') S.maskUse = false;
      save();
      return { ok: true };
    }
    return { ok: false, msg: '일반·희귀·영웅 유물은 그 판에서만 쓰는 유물입니다' };
  }
  function unequip(id) {
    var r = get(id);
    if (!r) return null;
    if (r.r === 'legend') S.eq.legend = S.eq.legend.filter(function (x) { return x !== id; });
    else if (r.r === 'myth' && S.eq.myth === id) { S.eq.myth = null; S.maskUse = false; }
    save();
    return equipped();
  }
  /* 로비·판이 함께 보는 «지금 장착» 목록 */
  function equipped() {
    var out = equippedLegend().slice();
    var m = equippedMyth();
    if (m) out.push(m);
    return out;
  }
  /* 신성 효과 — «모든 전설~신화를 가진 것» 으로 만든다 (저장은 안 함) */
  function grantAll() {
    var got = [];
    LIST.forEach(function (r) {
      if (!RARITY[r.r].keep || r.r === 'divine') return;
      if (S.own[r.id]) return;
      S.own[r.id] = 1;
      if (r.id === 'm_aja') S.aja = Math.max(1, S.aja | 0);
      got.push(r.id);
    });
    save();
    return got;
  }
  function reset() { S = blank(); save(); try { localStorage.removeItem(DKEY); } catch (e) {} }
  function raw() { return S; }
  function odds() {
    var out = [], sum = 0;
    ORDER.forEach(function (k) { sum += RARITY[k].w; });
    ORDER.forEach(function (k) {
      /* 작은 확률(신화 0.49 · 신성 0.01)도 잘리지 않게 소수 둘째 자리까지 — 값은 가중치 그대로 */
      var pct = +(RARITY[k].w / sum * 100).toFixed(2);
      out.push({ k: k, nm: RARITY[k].nm, col: RARITY[k].col, pct: pct, w: RARITY[k].w });
    });
    return out;
  }
  /* 한 번 뽑기 — 등급을 뽑고 그 등급의 유물 하나 (신성은 목록 대신 «전부») */
  function roll() {
    var sum = 0, i;
    for (i = 0; i < ORDER.length; i++) sum += RARITY[ORDER[i]].w;
    var x = Math.random() * sum, pick = ORDER[0];
    for (i = 0; i < ORDER.length; i++) {
      x -= RARITY[ORDER[i]].w;
      if (x <= 0) { pick = ORDER[i]; break; }
    }
    if (pick === 'divine') return { r: 'divine', divine: true };
    var pool = poolOf(pick);
    if (!pool.length) {
      /* 그 등급에서 나올 게 없다 (에이자의 적석 잠김 등) — 영웅 → 희귀 → 일반 순으로 내려간다 */
      var fallback = ['hero', 'rare', 'common'];
      for (var j = 0; j < fallback.length && !pool.length; j++) pool = poolOf(fallback[j]);
      if (!pool.length) pool = LIST.slice();
    }
    var r = pool[(Math.random() * pool.length) | 0];
    return { r: r.r, id: r.id };
  }

  return {
    RARITY: RARITY, ORDER: ORDER, LIST: LIST,
    get: get, rarityOf: rarityOf, byRarity: byRarity, isKeep: isKeep, canAppear: canAppear, poolOf: poolOf,
    own: own, ownCount: ownCount, grant: grant, grantAll: grantAll,
    equipped: equipped, equippedLegend: equippedLegend, equippedMyth: equippedMyth,
    equip: equip, unequip: unequip,
    maskOn: maskOn, setMaskUse: setMaskUse, ajaCharges: ajaCharges, useAja: useAja,
    divineOn: divineOn, divineLeft: divineLeft, divineUntil: divineUntil, setDivine: setDivine,
    odds: odds, roll: roll, reset: reset, raw: raw, clash: clash
  };
})();
