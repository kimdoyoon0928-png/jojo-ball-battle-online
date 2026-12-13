/* ============================================================
   캐릭터 선택 — 전체 · 2 ~ 6부 · 특별 (1부는 60-ui.js 의 원래 화면)
   ------------------------------------------------------------
   예전에는 부 선택 바에서 3·4·5부를 고르면 part345.html 이 화면을 덮으면서
   어두운 '매치업' 팝업이 먼저 떴다. 이제는 이 화면(index.html) 안에서
   1부와 같은 카드 그리드·디테일 카드·1:1 상대 선택·관전(오토)·배틀 시작을
   그대로 쓰고, 배틀 시작을 누르면 같은 전투 무대(이 엔진)에서 바로 싸운다.

   캐릭터 데이터(기술·대사·능력치)는 10-data.js 의 CHARS 에 있다.
   여기서는 '그 탭에 누가 나오는가'와 화면 그리기만 맡는다.
   · 전체(all)   — 1~6부 + 특별 캐릭터를 한꺼번에. 카드마다 작은 부 표시를 달고,
                   잠긴 캐릭터는 1부 화면처럼 자물쇠로 보여 준다. (#5688)
   · 특별(special) — 죠죠가 아닌 캐릭터 자리. CHARS 에 part:'special' 인 캐릭터가
                   없으면 빈 화면 안내를 그리고, 넣으면 그대로 카드가 뜼다. (#5688)
   1부 화면은 건드리지 않는다 — 따로 만든 #p345-grid / #p345-detail / #p345-opp
   만 채우고 지우며, 잠깐 바꾸는 글자(섹션 라벨·팁)는 원래 값을 기억했다가 되돌린다.
   ============================================================ */
var P345 = (function () {
  'use strict';

  /* 2~6부 원형 초상을 AVATARS 에 합친다 — HUD·결과 화면·카드가 같은 표를 쓴다 */
  if (typeof P345_AVATARS !== 'undefined' && P345_AVATARS && typeof AVATARS !== 'undefined') {
    for (var _av in P345_AVATARS) {
      if (P345_AVATARS[_av] && !AVATARS[_av]) AVATARS[_av] = P345_AVATARS[_av];
    }
  }

  /* ---------------- 탭별 로스터 (10-data.js 의 part 값과 같다) ---------------- */
  var PARTS = {
    'all': {
      cap: '전체 캐릭터',
      sub: '1~6부 + 특별 전원',
      oppCap: '상대 선택',
      tip: '<b>🎮 조작</b> 드래그로 이동 · 오른쪽 버튼으로 스킬 · 🛡 길게 눌러 방어 · 위쪽 <b>AUTO</b> 로 관전',
      list: [], defL: 'jonathan', defR: 'zeppeli', all: true
    },
    '2': {
      cap: '2부 캐릭터 선택',
      sub: '전투조류 — 죠셉 죠스타 · 시저 A. 체페리 · 스트레이초 · 리사리사',
      oppCap: '상대 선택',
      tip: '<b>🎮 조작</b> 드래그로 이동 · 오른쪽 버튼으로 크랙커 볼리 / 토미건 난사 / 공열안자경 / 스네이크 머플러 · 🛡 길게 눌러 방어 · 위쪽 <b>AUTO</b> 로 관전',
      list: ['joseph2', 'caesar', 'straizo2', 'lisalisa'], defL: 'joseph2', defR: 'caesar'
    },
    '3': {
      cap: '3부 캐릭터 선택',
      sub: '스타더스트 크루세이더즈 — 쿠죠 죠타로 · 죠셉 죠스타 · DIO',
      oppCap: '상대 선택',
      tip: '<b>🎮 조작</b> 드래그로 이동 · 오른쪽 버튼으로 러시 / 스타 핑거 / 허밋 퍼플 · 🛡 길게 눌러 방어 · 위쪽 <b>AUTO</b> 로 관전',
      list: ['jotaro', 'joseph3', 'dio3'], defL: 'jotaro', defR: 'dio3'
    },
    '4': {
      cap: '4부 캐릭터 선택',
      sub: '다이아몬드는 부서지지 않는다 — 히가시카타 죠스케 · 쿠죠 죠타로 · 죠셉 죠스타',
      oppCap: '상대 선택',
      tip: '<b>🎮 조작</b> 드래그로 이동 · 오른쪽 버튼으로 도라라라 / 오라오라 / 허밋 퍼플 · 🛡 길게 눌러 방어 · 위쪽 <b>AUTO</b> 로 관전',
      list: ['josuke', 'jotaro4', 'joseph4'], defL: 'josuke', defR: 'jotaro4'
    },
    '5': {
      cap: '5부 캐릭터 선택',
      sub: '황금의 바람 — 죠르노 죠바나 · 쿠죠 죠타로',
      oppCap: '상대 선택',
      tip: '<b>🎮 조작</b> 드래그로 이동 · 오른쪽 버튼으로 무다러쉬 / 오라러쉬 / 필살기 · 🛡 길게 눌러 방어 · 위쪽 <b>AUTO</b> 로 관전',
      list: ['giorno', 'jotaro5'], defL: 'giorno', defR: 'jotaro5'
    },
    '6': {
      cap: '6부 캐릭터 선택',
      sub: '스톤 오션 — 쿠죠 죠린 · 쿠죠 죠타로 · DIO',
      oppCap: '상대 선택',
      tip: '<b>🎮 조작</b> 드래그로 이동 · 오른쪽 버튼으로 실 올가미 / 오라러쉬 / 시간 정지 · 🛡 길게 눌러 방어 · 위쪽 <b>AUTO</b> 로 관전',
      list: ['jolyne', 'jotaro6', 'dio6'], defL: 'jolyne', defR: 'jotaro6'
    },
    'special': {
      cap: '특별 캐릭터',
      sub: '죠죠가 아닌 캐릭터 — 아직 없음',
      oppCap: '상대 선택',
      tip: '<b>🎮 조작</b> 드래그로 이동 · 오른쪽 버튼으로 스킬 · 🛡 길게 눌러 방어 · 위쪽 <b>AUTO</b> 로 관전',
      list: [], defL: null, defR: null, special: true
    }
  };

  var active = null;                       // 지금 화면에 띄운 탭 ('all' · '2'~'6' · 'special'), 아니면 null
  var pick = {
    'all': { l: 'jonathan', r: 'zeppeli' },
    '2': { l: 'joseph2', r: 'caesar' },
    '3': { l: 'jotaro', r: 'dio3' },
    '4': { l: 'josuke', r: 'jotaro4' },
    '5': { l: 'giorno', r: 'jotaro5' },
    '6': { l: 'jolyne', r: 'jotaro6' },
    'special': { l: null, r: null }
  };
  var orig = null;                         // 1부 화면의 원래 글자(되돌릴 때 씀)
  var savedMode = null;                    // 1부 화면의 대전 방식(되돌릴 때 씀)

  function $(id) { return document.getElementById(id); }
  function av(id) { return (typeof AVATARS !== 'undefined' && AVATARS[id]) ? AVATARS[id] : ''; }
  function charOf(id) { return (typeof CHAR_BY_ID !== 'undefined') ? CHAR_BY_ID[id] : null; }

  /* ---------------- 탭 로스터 계산 ---------------- */
  /* 특별 캐릭터 — CHARS 에 part:'special' 로 등록된 사람들 (아직은 비어 있다) */
  function specialIds() {
    if (typeof SPECIAL_CHARS === 'function') return SPECIAL_CHARS().map(function (c) { return c.id; });
    return [];
  }
  /* 전체 — 1부 로스터 → 2·3·4·5·6부 → 특별 순서로 한 줄에 */
  function allIds() {
    var ids = [];
    function push(id) { if (id && ids.indexOf(id) < 0 && charOf(id)) ids.push(id); }
    if (typeof PART1_CHARS === 'function') PART1_CHARS().forEach(function (c) { push(c.id); });
    ['2', '3', '4', '5', '6'].forEach(function (p) { (PARTS[p].list || []).forEach(push); });
    specialIds().forEach(push);
    return ids;
  }
  function listOf(part) {
    if (part === 'all') return allIds();
    if (part === 'special') return specialIds();
    return (PARTS[part] && PARTS[part].list) || [];
  }
  function lockedOf(id) {
    return (typeof isUnlocked === 'function') && !isUnlocked(id);
  }

  /* 전체·특별 탭 카드에 붙는 작은 부 표시 */
  var PART_BADGE = {
    '1': ['1부', '#b8791f'], '2': ['2부', '#1f8f70'], '3': ['3부', '#6b46d6'],
    '4': ['4부', '#2f7cc0'], '5': ['5부', '#a8801e'], '6': ['6부', '#b64f83'],
    'special': ['특별', '#c24463']
  };
  function badgeOf(id) {
    var p = (typeof PART_OF === 'function') ? PART_OF(id) : 1;
    return PART_BADGE[p] || PART_BADGE['1'];
  }

  /* 부 선택 바의 토스트(#pb-toast)를 같이 쓴다 */
  function toast(msg) {
    var t = $('pb-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('on'); }, 2100);
  }

  function emptyHTML() {
    return '<div class="part-empty">' +
      '<span class="pe-ico">✨</span>' +
      '<b>아직 특별 캐릭터가 없어요</b>' +
      '<span>죠죠가 아닌 캐릭터가 여기에 모입니다.<br>곧 추가할 수 있어요.</span>' +
      '</div>';
  }

  /* 1부 화면에서 잠깐 바꾸는 글자를 처음 한 번만 기억해 둔다 */
  function capture() {
    if (orig) return;
    var sc = $('sec-chars'), sm = $('sec-mode'), tip = $('sel-tip');
    orig = {
      chars: sc ? [sc.querySelector('span').textContent, sc.querySelector('i').textContent] : null,
      mode: sm ? [sm.querySelector('span').textContent, sm.querySelector('i').textContent] : null,
      tip: tip ? tip.innerHTML : null
    };
  }

  function setLabel(id, cap, sub) {
    var el = $(id);
    if (!el) return;
    var sp = el.querySelector('span'), it = el.querySelector('i');
    if (sp && cap != null) sp.textContent = cap;
    if (it && sub != null) it.textContent = sub;
  }

  function cardHTML(c, sel, badge) {
    if (!c) return '';
    var isSel = c.id === sel, locked = lockedOf(c.id);
    var wip = (typeof isWipChar === 'function') && isWipChar(c.id);
    return '<button class="card' + (isSel ? ' sel' : '') + (locked ? ' locked' : '') + (wip ? ' wip' : '') + (badge ? ' chipped' : '') + '" type="button" data-id="' + c.id + '" ' +
      'style="--c:' + c.color + '" aria-pressed="' + (isSel ? 'true' : 'false') + '"' +
      (locked ? ' disabled aria-disabled="true"' : '') +
      ' title="' + c.name + (locked ? ' — 잠김' : (wip ? ' — 미완성' : '')) + '">' +
      '<span class="rolechip">' + c.role + '</span>' +
      '<span class="ring"><img alt="' + c.name + '" src="' + av(c.id) + '">' +
      (wip ? '<i class="wipbadge">' + ((typeof WIP_TEXT !== 'undefined') ? WIP_TEXT : '미완성') + '</i>' : '') +
      '</span>' +
      '<span class="nm">' + (c.short || c.name) + '</span><span class="tt">' + c.title + '</span>' +
      (locked ? '<span class="lockbadge">🔒</span><span class="locklb">잠김</span>' : '') +
      (badge ? '<span class="pchip" style="--pc:' + badge[1] + '">' + badge[0] + '</span>' : '') +
      '</button>';
  }

  function renderGrid(part) {
    var P = PARTS[part], grid = $('p345-grid');
    if (!P || !grid) return;
    var ids = listOf(part);
    grid.classList.toggle('p345-all', part === 'all');
    if (!ids.length) { grid.innerHTML = emptyHTML(); return; }
    var withBadge = (part === 'all' || part === 'special');
    grid.innerHTML = ids.map(function (id) {
      return cardHTML(charOf(id), pick[part].l, withBadge ? badgeOf(id) : null);
    }).join('');
    grid.querySelectorAll('.card').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-id');
        if (lockedOf(id)) return;              // 잠긴 캐릭터는 골라지지 않는다 (1부 화면과 같다)
        if (pick[part].l === id) return;
        pick[part].l = id;
        /* 상대가 나와 같은 캐릭터로 남지 않게 — 다른 캐릭터가 있으면 바꿔 준다 */
        if (pick[part].r === id) {
          var other = ids.filter(function (x) { return x !== id && !lockedOf(x); })[0] ||
                      ids.filter(function (x) { return x !== id; })[0];
          pick[part].r = other || id;
        }
        if (typeof SFX !== 'undefined' && SFX && SFX.play) { try { SFX.play('select'); } catch (e) {} }
        renderGrid(part);
        renderDetail(part);
        renderOpp(part);
      });
    });
  }

  function renderDetail(part) {
    var d = $('p345-detail'), ids = listOf(part), c = charOf(pick[part].l);
    if (!d) return;
    /* 특별 탭이 비어 있으면 상세 카드도 비운다 */
    if (!ids.length || !c) { d.innerHTML = ''; d.classList.add('hidden'); return; }
    d.classList.remove('hidden');
    if (typeof UI !== 'undefined' && UI.pauseDetailVideos) UI.pauseDetailVideos();
    d.style.setProperty('--c', c.color);
    /* 1부 화면과 같은 상세 카드(능력치 · 기본 공격 · 패시브 · S1 · S2 · 필살기) */
    d.innerHTML = (typeof UI !== 'undefined' && UI.detailMarkup) ? UI.detailMarkup(c.id) : '';
  }

  function renderOpp(part) {
    var P = PARTS[part], wrap = $('p345-opp'), ids = listOf(part);
    if (!P || !wrap) return;
    if (!ids.length) { wrap.innerHTML = ''; wrap.classList.remove('on'); wrap.classList.add('hidden'); return; }
    /* 상대는 이 탭에서 고를 수 있는(해금된) 캐릭터 중 나를 뺀 사람들 */
    var pool = ids.filter(function (id) { return id !== pick[part].l && !lockedOf(id); });
    if (pick[part].r !== 'random' &&
        (ids.indexOf(pick[part].r) < 0 || lockedOf(pick[part].r) || pick[part].r === pick[part].l)) {
      pick[part].r = (P.defR && ids.indexOf(P.defR) >= 0 && P.defR !== pick[part].l) ? P.defR : (pool[0] || pick[part].l);
    }
    wrap.innerHTML = '<p class="opp-title">' + P.oppCap + '</p><div class="opp-grid">' +
      pool.map(function (id) {
        var c = charOf(id);
        if (!c) return '';
        return '<button class="opp' + (pick[part].r === id ? ' active' : '') + '" type="button" data-id="' + id +
          '" style="--c:' + c.color + '"><img alt="' + c.name + '" src="' + av(id) + '"><span>' + (c.short || c.name) + '</span>' +
          (((typeof isWipChar === 'function') && isWipChar(id)) ? '<i class="pwip">' + ((typeof WIP_TEXT !== 'undefined') ? WIP_TEXT : '미완성') + '</i>' : '') +
          '</button>';
      }).join('') +
      '<button class="opp rand' + (pick[part].r === 'random' ? ' active' : '') + '" type="button" data-id="random" style="--c:#f2c230">' +
      '<span class="q">?</span><span>랜덤</span></button></div>';
    wrap.querySelectorAll('.opp').forEach(function (el) {
      el.addEventListener('click', function () {
        pick[part].r = el.getAttribute('data-id');
        if (typeof SFX !== 'undefined' && SFX && SFX.play) { try { SFX.play('ui'); } catch (e) {} }
        renderOpp(part);
      });
    });
  }

  /* 탭 화면에서는 1:1 대전 · 연습 더미 · 🦇 뱀서류 — 6인·12인 난투 버튼은 숨긴다.
     특별 탭이 비어 있으면 대전 방식 줄까지 숨긴다. */
  function syncModeUI() {
    if (!active) return;
    var mrow = $('mode-row'), opp = $('p345-opp'), sec = $('sec-mode');
    var mode = (typeof GS !== 'undefined' && GS.mode) || '1v1';
    var empty = listOf(active).length === 0;
    if (mrow) {
      mrow.classList.toggle('hidden', empty);
      mrow.classList.toggle('p345', !empty);
      if (!empty) mrow.querySelectorAll('.mode-btn').forEach(function (b) {
        var m = b.getAttribute('data-mode');
        b.classList.toggle('hidden', m !== '1v1' && m !== 'dummy' && m !== 'survive');
      });
    }
    if (sec) sec.classList.toggle('hidden', empty);
    if (opp) {
      opp.classList.toggle('hidden', empty || mode !== '1v1');
      opp.classList.toggle('on', !empty && mode === '1v1');
    }
    var setup = $('vs-setup');
    if (setup && typeof VSURV !== 'undefined') { try { VSURV.syncSetup(); } catch (e) {} }
    setLabel('sec-mode', '대전 방식', mode === 'dummy' ? '1 : 1 · 연습 더미'
      : mode === 'survive' ? '🦇 뱀서류 서바이벌 (1~4인)' : '1 : 1 대전');
  }

  /* ---------------- 보이기 / 숨기기 ---------------- */
  function show(part) {
    part = String(part);
    var P = PARTS[part];
    if (!P) return false;
    if (typeof UI !== 'undefined' && UI.pauseDetailVideos) UI.pauseDetailVideos();
    capture();
    active = part;

    /* 탭 로스터는 그때그때 다시 계산한다 — 특별 캐릭터를 나중에 넣어도 바로 나타난다 */
    if (!pick[part]) pick[part] = { l: null, r: null };
    var ids = listOf(part);
    if (ids.indexOf(pick[part].l) < 0) {
      var firstPick = (typeof GS !== 'undefined' && GS.playerId && ids.indexOf(GS.playerId) >= 0) ? GS.playerId : (ids[0] || null);
      pick[part].l = firstPick;
      pick[part].r = (P.defR && ids.indexOf(P.defR) >= 0 && P.defR !== firstPick) ? P.defR
        : (ids.filter(function (id) { return id !== firstPick; })[0] || firstPick);
    }

    var grid = $('p345-grid'), det = $('p345-detail'), opp = $('p345-opp');
    var mrow = $('mode-row'), owrap = $('opp-wrap'), tip = $('sel-tip');
    var talk = document.querySelector('.talk-tg');

    setLabel('sec-chars', P.cap, P.all ? ('1~6부 + 특별 — ' + ids.length + '인 전부')
      : (P.special ? (ids.length ? ('죠죠가 아닌 캐릭터 ' + ids.length + '인') : '죠죠가 아닌 캐릭터 — 아직 없음') : P.sub));
    if (tip) tip.innerHTML = P.tip;

    /* 이 화면의 대전 방식은 1:1 / 연습 더미 / 뱀서류 — 난투 중이었으면 1:1 로 돌린다 */
    if (typeof GS !== 'undefined') {
      if (savedMode === null) savedMode = GS.mode || '1v1';
      if (GS.mode !== '1v1' && GS.mode !== 'dummy' && GS.mode !== 'survive') {
        if (typeof UI !== 'undefined' && UI.setMode) UI.setMode('1v1'); else GS.mode = '1v1';
      }
    }

    if (grid) { grid.classList.remove('hidden'); grid.classList.toggle('p345-all', part === 'all'); }
    if (det) det.classList.remove('hidden');
    var base = $('char-grid'), baseDet = $('detail');
    if (base) base.classList.add('hidden');
    if (baseDet) baseDet.classList.add('hidden');
    if (owrap) owrap.classList.add('hidden');
    syncModeUI();

    var bar = $('part-bar');
    if (bar) bar.querySelectorAll('.pb').forEach(function (b) {
      var on = b.getAttribute('data-part') === part;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    renderGrid(part);
    renderDetail(part);
    renderOpp(part);

    var sel = $('scr-select');
    if (sel) { try { sel.scrollTop = 0; } catch (e) {} }
    return true;
  }

  /* 1부 화면으로 되돌린다 (1부 그리드는 손대지 않았으므로 다시 보이기만 하면 된다) */
  function hide() {
    if (!active) return false;
    if (typeof UI !== 'undefined' && UI.pauseDetailVideos) UI.pauseDetailVideos();
    var wasPart = active;
    active = null;
    var grid = $('p345-grid'), det = $('p345-detail'), opp = $('p345-opp');
    var mrow = $('mode-row'), owrap = $('opp-wrap'), tip = $('sel-tip');
    var talk = document.querySelector('.talk-tg');
    if (grid) { grid.classList.add('hidden'); grid.classList.remove('p345-all'); }
    if (det) det.classList.add('hidden');
    if (opp) { opp.classList.add('hidden'); opp.classList.remove('on'); }
    var secMode = $('sec-mode');
    if (secMode) secMode.classList.remove('hidden');
    var base = $('char-grid'), baseDet = $('detail');
    if (base) base.classList.remove('hidden');
    if (baseDet) baseDet.classList.remove('hidden');
    if (mrow) {
      mrow.classList.remove('hidden', 'p345');
      mrow.querySelectorAll('.mode-btn').forEach(function (b) { b.classList.remove('hidden'); });
    }
    if (owrap) owrap.classList.remove('hidden');
    if (talk) talk.classList.remove('hidden');
    if (orig) {
      if (orig.chars) setLabel('sec-chars', orig.chars[0], orig.chars[1]);
      if (orig.mode) setLabel('sec-mode', orig.mode[0], orig.mode[1]);
      if (tip && orig.tip != null) tip.innerHTML = orig.tip;
    }
    /* 1부 화면의 대전 방식을 떠날 때 그대로 되돌린다 */
    if (savedMode !== null && typeof UI !== 'undefined' && UI.setMode) {
      UI.setMode(savedMode);
      savedMode = null;
    }
    /* 1부 화면이 그린 선택과 지금 고른 캐릭터를 맞춘다
       — 전체·2~6부에서 1부에 있는 캐릭터를 골랐으면 1부에서도 그 카드를 선택해 두고,
         1부에 없는 캐릭터였으면 1부에서 고를 수 있는 첫 캐릭터로 돌려 둔다
         (화면에 보이는 선택과 실제 배틀 캐릭터가 어긋나지 않게) */
    if (typeof UI !== 'undefined' && UI.selectChar && typeof GS !== 'undefined' && typeof PART1_CHARS === 'function') {
      var in1 = PART1_CHARS();
      var usable = function (id) { return id && in1.some(function (c) { return c.id === id; }) && !lockedOf(id); };
      var want = (pick[wasPart] && pick[wasPart].l) || null;
      var target = usable(want) ? want : (usable(GS.playerId) ? GS.playerId : (in1.filter(function (c) { return !lockedOf(c.id); })[0] || {}).id);
      if (target) { try { UI.selectChar(target); } catch (e) {} }
    }
    return true;
  }

  function current() { return active; }

  /* 배틀 시작 — 같은 화면의 전투 무대로 바로 들어간다 (1:1 · 연습 더미 · 뱀서류) */
  function start() {
    var part = active;
    if (!part) return false;
    var P = PARTS[part], ids = listOf(part);
    /* 특별 탭이 아직 비어 있으면 시작하지 않고 알려 준다 */
    if (!ids.length) { toast('아직 특별 캐릭터가 없어요 — 곧 추가할 수 있어요'); return true; }
    var gm = (typeof GS !== 'undefined' && GS.mode) || '1v1';
    var mode = gm === 'dummy' ? 'dummy' : gm === 'survive' ? 'survive' : '1v1';
    var l = pick[part].l;
    if (!l || !charOf(l) || lockedOf(l)) {
      l = ids.filter(function (id) { return !lockedOf(id); })[0] || ids[0];
      pick[part].l = l;
    }
    var r = pick[part].r;
    if (mode === 'dummy') {
      r = 'dummy';
    } else if (mode === 'survive') {
      r = l;                       /* 뱀서류는 상대가 없다 — 고른 캐릭터로 혼자/동료와 싸운다 */
    } else if (!r || r === 'random' || r === l || ids.indexOf(r) < 0 || lockedOf(r)) {
      var cand = ids.filter(function (id) { return id !== l && !lockedOf(id); });
      if (!cand.length) cand = ids.filter(function (id) { return id !== l; });
      r = cand[Math.floor(Math.random() * cand.length)] || l;
    }
    if (typeof UI === 'undefined' || !UI.startBattleWith) return false;
    UI.startBattleWith(l, r, mode);
    return true;
  }

  /* #btn-start 를 가로챈다 — 2~6부 화면일 때만 */
  function interceptStart() {
    if (!active) return false;
    return start();
  }

  /* 부 화면에서 대전 방식을 바꾸면 상대 고르기/라벨도 같이 따라간다 */
  if (typeof UI !== 'undefined' && UI && typeof UI.setMode === 'function' && !UI.__p345ModeHook) {
    var _setMode = UI.setMode;
    UI.setMode = function (m) {
      _setMode.call(UI, m);
      if (active) syncModeUI();
    };
    UI.__p345ModeHook = true;
  }

  return {
    show: show, hide: hide, start: start, current: current,
    interceptStart: interceptStart,
    parts: PARTS,
    pick: function (part) { return pick[String(part)]; },
    setPick: function (part, l, r) {
      part = String(part);
      if (!pick[part]) return;
      if (l && charOf(l)) pick[part].l = l;
      if (r && (charOf(r) || r === 'random')) pick[part].r = r;
      if (active === part) { renderGrid(part); renderDetail(part); renderOpp(part); }
    }
  };
})();
