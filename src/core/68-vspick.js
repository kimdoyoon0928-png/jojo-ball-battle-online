/* ============================================================
   🦇 뱀서류 — 전용 캐릭터 · 인원 선택 화면 (#9477)
   ------------------------------------------------------------
   예전에는 메인 화면(대전 방식 아래)에 «뱀서류 서바이벌» 인원 상자가 펼쳐져 있었다.
   이제 그 상자는 없앴고, 흐름은 세 단계다.
     ① 메인 화면에서 🦇 뱀서류를 고르면 맨 아래 버튼이 «뱀서류 가기» 로 바뀐다
     ② «뱀서류 가기» → 이 화면 — 부 탭(전체 · 1~6부 · 특별) + 캐릭터 그리드,
        그 아래 인원(1~4인)과 «시작»
     ③ «시작» → 스테이지 선택(1부~6부 + 상단 «test» 코드칸, 66-survive.js) → 1부 전투
   로스터는 오프라인 선택창과 같은 표를 쓴다 (P345 의 부별 목록 · PART1_CHARS ·
   SPECIAL_CHARS). 그래서 탭을 늘리거나 캐릭터를 넣으면 이 화면에도 그대로 나온다.
   실제 전투 시작은 부르는 쪽(66-survive.js 의 스테이지 선택 콜백)이 맡는다 —
   여기서는 «누가 · 몇 인으로» 만 정해 GS.playerId · VSURV.setCount 로 넘긴다.
   ============================================================ */
var VSPICK = (function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function charOf(id) { return (typeof CHAR_BY_ID !== 'undefined') ? CHAR_BY_ID[id] : null; }
  function av(id) { return (typeof AVATARS !== 'undefined' && AVATARS[id]) ? AVATARS[id] : ''; }
  function lockedOf(id) { return (typeof isUnlocked === 'function') && !isUnlocked(id); }
  function partOf(id) { return (typeof PART_OF === 'function') ? PART_OF(id) : 1; }

  var TABS = ['all', '1', '2', '3', '4', '5', '6', 'special'];
  var cur = 'all';            /* 지금 보고 있는 탭 */
  var sel = null;             /* 고른 캐릭터 id */
  var onDone = null;          /* «시작» 을 눌렀을 때 부를 함수 */
  var isOpen = false;

  /* ---------------- 탭별 로스터 ---------------- */
  var SKIP = { dummy: 1, marine: 1, ambulance: 1 };   /* 고를 수 없는 것 — 연습 더미 · 맵 전용 */

  function partList(k) {
    /* 2~6부는 캐릭터 선택창(P345)과 같은 목록을 그대로 쓴다 */
    if (typeof P345 !== 'undefined' && P345 && P345.parts && P345.parts[k] &&
        P345.parts[k].list && P345.parts[k].list.length) {
      return P345.parts[k].list.slice();
    }
    var all = (typeof ALL_CHARS === 'function') ? ALL_CHARS() : (typeof CHARS !== 'undefined' ? CHARS : []);
    return all.filter(function (c) { return String(partOf(c.id)) === String(k); })
      .map(function (c) { return c.id; });
  }

  function tabIds(k) {
    var out = [];
    function push(id) {
      if (id && !SKIP[id] && out.indexOf(id) < 0 && charOf(id)) out.push(id);
    }
    if (k === 'all') {
      if (typeof PART1_CHARS === 'function') PART1_CHARS().forEach(function (c) { push(c.id); });
      ['2', '3', '4', '5', '6'].forEach(function (p) { partList(p).forEach(push); });
      if (typeof SPECIAL_CHARS === 'function') SPECIAL_CHARS().forEach(function (c) { push(c.id); });
      return out;
    }
    if (k === '1') {
      if (typeof PART1_CHARS === 'function') {
        PART1_CHARS().forEach(function (c) { push(c.id); });
        return out;
      }
      return partList('1');
    }
    if (k === 'special') {
      if (typeof SPECIAL_CHARS === 'function') SPECIAL_CHARS().forEach(function (c) { push(c.id); });
      return out;
    }
    return partList(k).filter(function (id) { return !SKIP[id] && charOf(id); });
  }

  /* 전체 탭에서는 «2부 죠셉» 처럼 부를 붙여 같은 이름과 구분한다 */
  function labelOf(c) {
    var p = partOf(c.id);
    var nm = c.short || c.name;
    if (p === 'special') return '특별 ' + nm;
    return (p !== 1 ? p + '부 ' : '') + nm;
  }

  /* ---------------- 그리기 ---------------- */
  function renderBar() {
    var bar = $('vsp-bar');
    if (!bar) return;
    bar.querySelectorAll('.pb').forEach(function (b) {
      var on = b.getAttribute('data-vpart') === cur;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function renderGrid() {
    var grid = $('vsp-grid');
    if (!grid) return;
    var ids = tabIds(cur);
    if (!ids.length) {
      grid.innerHTML = '<div class="vp-empty"><b>아직 특별 캐릭터가 없어요</b>' +
        '<span>죠죠가 아닌 캐릭터가 여기에 모입니다</span></div>';
      return;
    }
    grid.innerHTML = ids.map(function (id) {
      var c = charOf(id);
      if (!c) return '';
      var locked = lockedOf(id), on = id === sel;
      var wip = (typeof isWipChar === 'function') && isWipChar(id);
      return '<button type="button" class="card' + (on ? ' sel' : '') + (locked ? ' locked' : '') + (wip ? ' wip' : '') + '"' +
        ' data-id="' + id + '" style="--c:' + c.color + '" aria-pressed="' + (on ? 'true' : 'false') + '"' +
        ' title="' + c.name + (locked ? ' — 잠김' : (wip ? ' — 미완성' : '')) + '"' +
        (locked ? ' disabled aria-disabled="true"' : '') + '>' +
        '<span class="ring"><img alt="' + c.name + '" src="' + av(id) + '">' +
        (wip ? '<i class="wipbadge">' + ((typeof WIP_TEXT !== 'undefined') ? WIP_TEXT : '미완성') + '</i>' : '') +
        '</span>' +
        '<span class="nm">' + labelOf(c) + '</span>' +
        (locked ? '<span class="lockbadge">🔒</span><span class="locklb">잠김</span>' : '') +
        '</button>';
    }).join('');
  }

  function firstPickable() {
    var ids = tabIds('all');
    for (var i = 0; i < ids.length; i++) if (!lockedOf(ids[i])) return ids[i];
    return ids[0] || null;
  }

  /* 지금 고른 캐릭터가 이 탭에 있나 — 탭을 바꿔도 고른 사람은 그대로 둔다 */
  function ensureSel() {
    if (sel && charOf(sel) && !lockedOf(sel)) return;
    sel = firstPickable();
  }

  /* 시작 버튼 글자 — 뱀서류를 고른 동안만 «뱀서류 가기» (#9477 ①) */
  function syncStart() {
    var b = $('btn-start');
    if (!b) return;
    var on = (typeof GS !== 'undefined') && GS.mode === 'survive';
    if (on) {
      if (b.dataset.vsBase == null) b.dataset.vsBase = (b.textContent || '배틀 시작').trim();
      b.textContent = '뱀서류 가기';
      b.classList.add('vs-go');
    } else {
      if (b.dataset.vsBase != null) b.textContent = b.dataset.vsBase;
      b.classList.remove('vs-go');
    }
  }

  /* ---------------- 열기 / 닫기 ---------------- */
  function open(cb) {
    var box = $('vs-pick');
    if (!box) { if (typeof cb === 'function') cb(); return; }
    onDone = (typeof cb === 'function') ? cb : null;
    /* 열 때마다 «지금 고른 캐릭터» 에서 시작한다 (1부 화면에서 고른 사람) */
    cur = 'all';
    sel = (typeof GS !== 'undefined') ? GS.playerId : null;
    ensureSel();
    renderBar();
    renderGrid();
    var g = $('vsp-grid');
    if (g) g.scrollTop = 0;
    box.classList.remove('hidden');
    isOpen = true;
    try { if (typeof VSURV !== 'undefined' && VSURV.syncSetup) VSURV.syncSetup(); } catch (e) {}
    try { SFX.play('ui'); } catch (e) {}
  }

  function close() {
    var box = $('vs-pick');
    if (box) box.classList.add('hidden');
    isOpen = false;
    onDone = null;
  }

  /* ---------------- «시작» — 고른 캐릭터·인원으로 ③ 스테이지 선택 ---------------- */
  function start() {
    ensureSel();
    if (!sel || lockedOf(sel)) { try { UI.banner('캐릭터를 먼저 골라 주세요', 1000); } catch (e) {} return; }
    try { SFX.unlock(); SFX.play('select'); } catch (e) {}
    if (typeof GS !== 'undefined') GS.playerId = sel;
    /* 1부 캐릭터면 메인 선택창의 카드·상세도 같이 맞춘다 (2~6부는 그 화면에 없다) */
    try {
      if (String(partOf(sel)) === '1' && typeof UI !== 'undefined' && UI.selectChar) UI.selectChar(sel);
    } catch (e) {}
    var cb = onDone;
    onDone = null;
    if (cb) { try { cb(sel); return; } catch (e) {} }
    /* 안전망 — 콜백이 없으면 바로 1부로 (검증·내부 호출) */
    try { UI.startBattle({ skipRoll: true, mapId: 'normal', stageSkip: true }); } catch (e) {}
  }

  /* ---------------- 연결 ---------------- */
  function bind() {
    var bar = $('vsp-bar');
    if (bar && !bar.__vsHooked) {
      bar.__vsHooked = true;
      bar.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.pb') : null;
        if (!b) return;
        var k = b.getAttribute('data-vpart');
        if (TABS.indexOf(k) < 0) return;
        try { SFX.play('ui'); } catch (e) {}
        cur = k;
        ensureSel();
        renderBar();
        renderGrid();
        var g = $('vsp-grid');
        if (g) g.scrollTop = 0;
      });
    }
    var grid = $('vsp-grid');
    if (grid && !grid.__vsHooked) {
      grid.__vsHooked = true;
      grid.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.card') : null;
        if (!b) return;
        var id = b.getAttribute('data-id');
        if (!id || lockedOf(id) || id === sel) return;
        sel = id;
        try { SFX.play('select'); } catch (e) {}
        renderGrid();
      });
    }
    var st = $('vp-start');
    if (st && !st.__vsHooked) {
      st.__vsHooked = true;
      st.addEventListener('click', function (ev) { ev.preventDefault(); start(); });
    }
    var x = $('vp-close');
    if (x && !x.__vsHooked) {
      x.__vsHooked = true;
      x.addEventListener('click', function (ev) {
        ev.preventDefault();
        try { SFX.play('ui'); } catch (e) {}
        close();
      });
    }

    /* 대전 방식을 바꾸면 시작 버튼 글자도 따라간다 */
    if (typeof UI !== 'undefined' && UI && typeof UI.setMode === 'function' && !UI.__vsPickModeHook) {
      var _setMode = UI.setMode;
      UI.setMode = function (m) {
        var r = _setMode.call(UI, m);
        syncStart();
        if (typeof GS !== 'undefined' && GS.mode !== 'survive' && isOpen) close();
        return r;
      };
      UI.__vsPickModeHook = true;
    }
    syncStart();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(bind, 0); });
  else setTimeout(bind, 0);

  return {
    open: open,
    close: close,
    start: start,
    syncStart: syncStart,
    tab: function (k) { if (TABS.indexOf(k) >= 0) { cur = k; renderBar(); renderGrid(); } return cur; },
    setPick: function (id) {
      if (!id || !charOf(id) || lockedOf(id)) return sel;
      sel = id; renderGrid(); return sel;
    },
    pick: function () { return sel; },
    count: function () { return tabIds(cur).length; },
    ids: function (k) { return tabIds(k || cur); },
    isOn: function () { return isOpen; }
  };
})();
