/* ============================================================
   🧭 하단 5탭 로비 (#10813)
   ------------------------------------------------------------
   사용자 요청: "플래이버튼을 누르면 나오는 화면 아래쪽에 5개의 버튼 만든다음
     첫번째버튼은 상점{내용은 나중에추가} 두번째버튼은 캐릭터{일반모드와
     뱀서류모드의 캐릭터 설명,나중에 만들 없는지 있는지 유무} 세번째 중앙은
     모드선택{맨 위에 일반,뱀서류 …반반 나눈뒤 내캐릭터와 상대캐릭터 보여주는 거}
     네번째,다섯번째는 잠궈놓자"
   그리고 이어서: "뱀서류 모드 누르면 지금 스태이지 보이는거와 바꿀수있는거
     그리고 플래이 버튼 넣어줘" (#10825)

   ① 🛒 상점   — 준비 중 안내만 (내용은 나중에)
   ② 👤 캐릭터 — 부별 필터 + 보유/미보유 배지 + «일반 모드 / 뱀서류» 두 설명
   ③ ⚔️ 모드선택 (가운데 · 기본 탭)
        · 맨 위 일반 | 🦇 뱀서류 전환
        · 일반   : 몇 대 몇 → 좌우 반반(우리팀 / 상대팀) → 캐릭터 그리드 →
                   관전(오토) · 말풍선 · 배틀 시작
        · 뱀서류 : 지금 스테이지 카드 + «스테이지 바꾸기»(1~6부 · test 코드) →
                   캐릭터 · 인원(1~4인) → PLAY
   ④ 🔒 ⑤ 🔒 — 잠김 (누르면 «추후 오픈» 토스트)

   ※ 이 파일은 화면만 그린다. 실제 상태(GS.playerId · UI.oppId · UI.team ·
     VSURV.SETUP · 스테이지)는 지금까지의 주인이 그대로 들고 있고, 여기서는
     그 값을 읽어 보여 주고 그 주인의 함수(UI.selectChar · UI.setTeamChar ·
     UI.setMode · UI.startBattle · VSURV.setCount · VSURV.openStages)를 부른다.
   ※ 옛 «배틀 시작 → 모드 선택 팝업»(#10673 · 69-modepick.js)은 이 로비로
     흡수됐다. #btn-start 는 60-ui 가 LOBBY.onStart() 를 먼저 물어본다.
   ============================================================ */
var LOBBY = (function () {
  'use strict';

  /* ④ 는 2026-12-15 «🏺 유물» 로 열렸다 (#11522 · #11533). ⑤ 는 계속 잠금 —
     대신 탭 맨 아래에 코드칸이 있어 «테스트» 로 30분 신성 효과를 켤 수 있다. */
  var TABS = ['shop', 'char', 'mode', 'relic', 'lock2'];
  var PARTS = ['all', '1', '2', '3', '4', '5', '6', 'special'];

  var TAB = 'mode';          /* 지금 탭 */
  var SUB = 'duel';          /* 모드선택 안: duel(일반) | survive(뱀서류) */
  var duelMode = '1v1';      /* 일반에서 마지막으로 고른 몇 대 몇 */
  var target = 'me';         /* 캐릭터를 넣을 자리 — 'me' | 'opp' | '0'~'3' */
  /* 1:1 상대 — 로비가 직접 들고 있다. 옛 상대 목록(buildOpponents)은 1부 로스터만
     알아서 2~6부 상대를 고르면 모드를 바꿀 때 UI.oppId 를 1부로 되돌려 놓는다.
     그래서 «배틀 시작» 직전에 이 값을 UI.oppId 로 밀어 넣는다. */
  var oppSel = null;
  var part = 'all';          /* 모드선택 일반 그리드 부 필터 */
  var cpart = 'all';         /* 캐릭터 탭 부 필터 */
  var vpart = 'all';         /* 뱀서류 탭 부 필터 */
  var charSel = null;        /* 캐릭터 탭에서 펼쳐 볼 캐릭터 */
  var detailOn = false;      /* 캐릭터 탭이 목록이 아니라 설명을 보고 있나 */
  var pendingPart = null;    /* 로비가 준비되기 전에 온 부 지정(#part3 …) */
  var charTab = 'duel';      /* 캐릭터 상세: duel | survive */
  var vsSel = null;          /* 뱀서류에서 고른 캐릭터 */
  var syncing = false, ready = false, toastT = 0, boots = 0;

  function $(id) { return document.getElementById(id); }
  function ch(id) { return (typeof CHAR_BY_ID !== 'undefined') ? CHAR_BY_ID[id] : null; }
  function av(id) { return (typeof AVATARS !== 'undefined' && AVATARS[id]) || ''; }
  function lockedOf(id) { return (typeof isUnlocked === 'function') && !isUnlocked(id); }
  function partOf(id) { return (typeof PART_OF === 'function') ? PART_OF(id) : 1; }
  function wipOf(id) { return (typeof isWipChar === 'function') && isWipChar(id); }
  function wipText() { return (typeof WIP_TEXT !== 'undefined') ? WIP_TEXT : '미완성'; }
  function sfx(k) { try { if (typeof SFX !== 'undefined' && SFX.play) SFX.play(k); } catch (e) {} }

  function labelOf(id) {
    var c = ch(id);
    if (!c) return '';
    var p = partOf(id), nm = c.short || c.name;
    if (p === 'special') return '특별 ' + nm;
    return (p !== 1 ? p + '부 ' : '') + nm;
  }

  function allIds() {
    var list = (typeof ALL_CHARS === 'function') ? ALL_CHARS() : ((typeof CHARS !== 'undefined') ? CHARS : []);
    return list.map(function (c) { return c.id; });
  }
  function idsFor(k) {
    var all = allIds();
    if (!k || k === 'all') return all;
    return all.filter(function (id) { return String(partOf(id)) === String(k); });
  }

  /* ---------------- 토스트 ---------------- */
  function toast(msg) {
    var el = $('lob-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.remove('on'); }, 1900);
  }

  /* ---------------- 부 로고 (#10854) ----------------
     사용자가 보낸 1~6부 로고를 부 선택 칩 위에 작게 얹는다. 로고는 빌드가
     PART_LOGO(투명 WebP data URI)로 심어 둔다 — 없으면 글자만 남는다. */
  function injectPartLogos() {
    if (typeof PART_LOGO === 'undefined' || !PART_LOGO) return;
    [['data-lpart', '.lob-bar'], ['data-lcpart', '.lob-bar'], ['data-lvpart', '.lob-bar'],
     ['data-ppart', '#pick-bar'], ['data-vpart', '#vsp-bar']
    ].forEach(function (spec) {
      document.querySelectorAll(spec[1] + ' .pb[' + spec[0] + ']').forEach(function (b) {
        var k = b.getAttribute(spec[0]);
        if (!PART_LOGO[k] || b.querySelector('.pbl')) return;
        var img = document.createElement('img');
        img.className = 'pbl';
        img.alt = '';
        img.setAttribute('aria-hidden', 'true');
        img.src = PART_LOGO[k];
        b.insertBefore(img, b.firstChild);
        b.classList.add('has-logo');
      });
    });
  }

  /* ---------------- 카드 한 장 ---------------- */
  function cardHTML(id, sel, own) {
    var c = ch(id);
    if (!c) return '';
    var locked = lockedOf(id), wip = wipOf(id);
    return '<button type="button" class="card' + (sel ? ' sel' : '') + (locked ? ' locked' : '') + (wip ? ' wip' : '') + '"' +
      ' data-id="' + id + '" style="--c:' + (c.color || '#888') + '"' +
      ' aria-pressed="' + (sel ? 'true' : 'false') + '" title="' + c.name + (locked ? ' — 잠김' : (wip ? ' — ' + wipText() : '')) + '"' +
      (locked ? ' disabled aria-disabled="true"' : '') + '>' +
      '<span class="rolechip">' + (c.role || '') + '</span>' +
      '<span class="ring"><img alt="' + c.name + '" src="' + av(id) + '">' +
      (wip ? '<i class="wipbadge">' + wipText() + '</i>' : '') + '</span>' +
      '<span class="nm">' + labelOf(id) + '</span>' +
      '<span class="tt lob-own' + (own && locked ? ' off' : '') + '">' +
      (own ? (locked ? '🔒 미보유' : '✔ 보유') : (c.title || '')) + '</span>' +
      (locked ? '<span class="lockbadge">🔒</span><span class="locklb">잠김</span>' : '') +
      '</button>';
  }

  function paintBar(barId, attr, k) {
    var bar = $(barId);
    if (!bar) return;
    bar.querySelectorAll('.pb').forEach(function (b) {
      var on = b.getAttribute(attr) === k;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ---------------- 탭 ---------------- */
  function showTab(k, quiet) {
    if (TABS.indexOf(k) < 0) return;
    TAB = k;
    var panes = { shop: $('lob-shop'), char: $('lob-char'), mode: $('lob-mode'),
      relic: $('lob-relic'), lock2: $('lob-lock') };
    Object.keys(panes).forEach(function (n) {
      if (panes[n]) panes[n].classList.toggle('hidden', n !== k);
    });
    var nav = $('lob-nav');
    if (nav) nav.querySelectorAll('.ln-btn').forEach(function (b) {
      var on = b.getAttribute('data-ltab') === k;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (k === 'char') { renderCharTab(); }
    if (k === 'mode') { renderDuel(); renderSurvive(); }
    if (k === 'relic') { try { if (typeof PORTAL_UI !== 'undefined' && PORTAL_UI.relicTab) PORTAL_UI.relicTab.render(); } catch (e) {} }
    if (k === 'lock2') { try { if (typeof PORTAL_UI !== 'undefined' && PORTAL_UI.lockTab) PORTAL_UI.lockTab.bind(); } catch (e) {} }
    if (!quiet) { var s = $('scr-select'); if (s) s.scrollTop = 0; }
  }

  /* ---------------- 일반 | 뱀서류 전환 ---------------- */
  function setSub(k, quiet) {
    if (k !== 'duel' && k !== 'survive') return;
    SUB = k;
    var duel = $('lob-duel'), sur = $('lob-survive');
    if (duel) duel.classList.toggle('hidden', k !== 'duel');
    if (sur) sur.classList.toggle('hidden', k !== 'survive');
    var sw = document.querySelector('.lob-switch');
    if (sw) sw.querySelectorAll('.ls-tab').forEach(function (b) {
      var on = b.getAttribute('data-lobmode') === k;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    /* 모드도 같이 맞춘다 — 뱀서류면 GS.mode='survive', 일반이면 마지막 대전 방식 */
    if (typeof UI !== 'undefined' && UI && UI.setMode) {
      syncing = true;
      try { UI.setMode(k === 'survive' ? 'survive' : duelMode); } catch (e) {} finally { syncing = false; }
    }
    if (k === 'survive') renderSurvive(); else renderDuel();
    if (!quiet) { var s = $('scr-select'); if (s) s.scrollTop = 0; }
  }

  /* ---------------- 일반: 좌우 반반 팀 뷰 ---------------- */
  function teamNow() {
    if (typeof UI === 'undefined' || !UI || !UI.ensureTeam) return null;
    try { return UI.ensureTeam(); } catch (e) { return null; }
  }

  function slotTag(t) {
    if (t === 'me' || t === '0') return '나';
    if (t === '1') return 'AI 동료';
    if (t === '2') return 'RED 1';
    if (t === '3') return 'RED 2';
    if (t === 'opp') return '상대';
    return '자리';
  }

  function slotHTML(id, tgt, tag) {
    var on = String(target) === String(tgt);
    if (!id || id === 'random') {
      return '<button type="button" class="lslot q' + (on ? ' on' : '') + '" data-target="' + tgt + '">' +
        '<span class="lsav">?</span>' +
        '<span class="lsmeta"><b>' + tag + '</b><span>무작위</span></span></button>';
    }
    var c = ch(id) || { name: '?', color: '#8d7aa3' };
    return '<button type="button" class="lslot' + (on ? ' on' : '') + '" data-target="' + tgt + '"' +
      ' style="--c:' + (c.color || '#8d7aa3') + '" title="' + slotTag(tgt) + ' — ' + (c.name || '') + '">' +
      '<span class="lsav"><img alt="' + (c.name || '') + '" src="' + av(id) + '"></span>' +
      '<span class="lsmeta"><b>' + tag + '</b><span>' + labelOf(id) + '</span></span></button>';
  }

  function infoSlot(ico, tag, txt) {
    return '<div class="lslot info"><span class="lsav q">' + ico + '</span>' +
      '<span class="lsmeta"><b>' + tag + '</b><span>' + txt + '</span></span></div>';
  }

  function curIdForTarget(mode) {
    if (mode === '2v2') {
      var t = teamNow();
      if (!t) return null;
      var i = (target === 'me' || target === 'opp') ? 0 : (+target | 0);
      return t[i] || null;
    }
    if (mode === '1v1' && target === 'opp') {
      return (typeof UI !== 'undefined' && UI.oppId && UI.oppId !== 'random') ? UI.oppId : null;
    }
    return (typeof GS !== 'undefined' && GS.playerId) || null;
  }

  function hint(txt) { var el = $('lob-hint'); if (el) el.innerHTML = txt; }
  function who(txt) { var el = $('lob-pick-who'); if (el) el.textContent = txt; }

  function renderDuel() {
    if (!ready) return;
    var mode = (typeof GS !== 'undefined' && GS.mode) || '1v1';
    if (mode !== 'survive') duelMode = mode;
    var my = $('lob-my'), op = $('lob-op');
    if (!my || !op) return;

    var team = (mode === '2v2') ? teamNow() : null;
    if (mode === '2v2' && team) {
      if (target === 'me' || target === 'opp') target = '0';
      if (!(target === '0' || target === '1' || target === '2' || target === '3')) target = '0';
      my.innerHTML = slotHTML(team[0], '0', '나') + slotHTML(team[1], '1', 'AI 동료');
      op.innerHTML = slotHTML(team[2], '2', 'RED 1') + slotHTML(team[3], '3', 'RED 2');
      hint('네 자리 중 하나를 눌러 고르고, 아래 캐릭터를 누르면 그 자리에 들어간다 · 우리 팀은 서로 때리지 않는다');
    } else if (mode === 'ffa' || mode === 'ffa12') {
      target = 'me';
      var n = (typeof UNLOCKED_CHARS === 'function') ? UNLOCKED_CHARS().length : 6;
      var nm = mode === 'ffa12' ? n + '인 대난투' : n + '인 난투';
      my.innerHTML = slotHTML((typeof GS !== 'undefined' && GS.playerId) || 'jonathan', 'me', '나');
      op.innerHTML = infoSlot('⚔', '참가', nm + ' · 전원 무작위');
      hint('해금 로스터 전원이 무작위로 참전한다 — 내 캐릭터만 고르면 된다');
    } else if (mode === 'dummy') {
      target = 'me';
      my.innerHTML = slotHTML((typeof GS !== 'undefined' && GS.playerId) || 'jonathan', 'me', '나');
      op.innerHTML = infoSlot('🎯', '연습', '더미 · 고정');
      hint('연습 더미는 상대를 고르지 않는다 — 내 캐릭터만 고르고 스킬을 시험한다');
    } else {
      target = (target === 'opp') ? 'opp' : 'me';
      if (!oppSel) oppSel = (typeof UI !== 'undefined' && UI.oppId) ? UI.oppId : 'random';
      var oid = oppSel;
      my.innerHTML = slotHTML((typeof GS !== 'undefined' && GS.playerId) || 'jonathan', 'me', '나');
      op.innerHTML = slotHTML(oid, 'opp', '상대') +
        '<button type="button" class="lslot-rand" data-rand="1" title="상대를 무작위로 정한다">🎲 상대 랜덤</button>';
      hint('상대 칸을 눌러 <b>상대팀</b>을 편집 대상으로 잡고, 아래 캐릭터를 누르면 상대가 바뀐다 · <b>🎲</b> 는 무작위');
    }
    who(slotTag(String(target)));
    renderGrid();
  }

  function renderGrid() {
    var g = $('lob-grid');
    if (!g) return;
    var mode = (typeof GS !== 'undefined' && GS.mode) || '1v1';
    var cur = curIdForTarget(mode);
    var ids = idsFor(part);
    if (!ids.length) {
      g.innerHTML = '<div class="vp-empty"><b>아직 이 부에 캐릭터가 없어요</b><span>다른 부를 골라 보세요</span></div>';
    } else {
      g.innerHTML = ids.map(function (id) { return cardHTML(id, id === cur, false); }).join('');
    }
    paintBar('lob-bar', 'data-lpart', part);
  }

  /* 캐릭터를 지금 자리에 넣는다 */
  function pickDuel(id) {
    if (!id || !ch(id) || lockedOf(id)) return;
    var mode = (typeof GS !== 'undefined' && GS.mode) || '1v1';
    sfx('select');
    if (mode === '2v2' && target !== 'me' && target !== 'opp') {
      try { UI.setTeamChar(+target | 0, id); } catch (e) {}
    } else if (mode === '1v1' && target === 'opp') {
      oppSel = id;
      try { UI.oppId = id; } catch (e) {}
    } else {
      try { UI.selectChar(id); } catch (e) { GS.playerId = id; }
    }
    renderDuel();
  }

  /* ---------------- ② 캐릭터 탭 ---------------- */
  function renderCharTab() {
    if (!ready) return;
    var g = $('lobc-grid');
    if (!g) return;
    if (!charSel || !ch(charSel)) charSel = (typeof GS !== 'undefined' && GS.playerId) || allIds()[0];
    var ids = idsFor(cpart);
    if (!ids.length) {
      g.innerHTML = '<div class="vp-empty"><b>아직 특별 캐릭터가 없어요</b><span>죠죠가 아닌 캐릭터가 여기에 모입니다</span></div>';
    } else {
      g.innerHTML = ids.map(function (id) { return cardHTML(id, id === charSel && !detailOn, true); }).join('');
    }
    paintBar('lobc-bar', 'data-lcpart', cpart);

    var all = allIds(), lk = all.filter(lockedOf).length;
    var cnt = $('lobc-count');
    if (cnt) cnt.innerHTML = all.length + '인 · 보유 <b>' + (all.length - lk) + '</b> / 잠김 <b>' + lk + '</b>';

    var list = $('lobc-list'), det = $('lobc-detail');
    if (list && det) {
      list.classList.toggle('hidden', detailOn);
      det.classList.toggle('hidden', !detailOn);
    }
    /* 설명을 보고 있을 때는 목록용 부 필터도 감춘다 (뒤로 가면 다시 나온다) */
    var cbar = $('lobc-bar');
    if (cbar) cbar.classList.toggle('hidden', detailOn);
    if (detailOn) renderCharDetail();
  }

  /* 캐릭터 탭 — 목록 ⇄ 설명 (전화 화면에서 21장 + 긴 설명을 한 화면에 밀어 넣지 않는다) */
  function openChar(id) {
    if (!id || !ch(id)) return;
    charSel = id;
    detailOn = true;
    charTab = 'duel';
    sfx('select');
    renderCharTab();
    var s = $('scr-select');
    if (s) s.scrollTop = 0;
  }
  function closeChar() {
    detailOn = false;
    sfx('ui');
    renderCharTab();
  }

  /* 뱀서류 특수 능력 — 실제 구현(66-survive.js 의 VS_SP)에서 이름·쿨을 읽고,
     동작 종류(kind)를 사람 말로 풀어 쓴다. */
  var SV_KIND = {
    pluck: '내 앞 넓은 반원을 한 번에 벤다 — 늘어선 적을 통째로',
    nova: '내 몸 둘레 원 안의 적을 한꺼번에 밀어낸다',
    rush: '전방의 적에게 연속 타격을 퍼붓는다',
    shot: '부채꼴로 여러 발을 던진다',
    beam: '직선으로 길게 뻗어 지나가는 적을 관통한다',
    heavy: '전방에 묵직한 한 방',
    tornado: '게이지를 쓰며 «꾹 누르면» 회오리 — 게이지가 차면 다시',
    hatglaive: '톱니 모자를 던져 적에게 붙여 돌리고, 다른 적이 닿으면 옮겨붙는다',
    dioeye: '눈에서 끊기지 않는 관통 빔 — 처음 맞은 적을 죽을 때까지 따라간다',
    bind: '내 둘레 «큰 원» 안의 적을 흑발로 칭칭 묶는다',
    leap: '붕 날아가 착지점을 내려찍는다'
  };
  /* 캐릭터별 한 줄 보충 — 구현 그대로(30-engine · 66-survive) */
  var SV_EXTRA = {
    jonathan: 'PLUCK 검으로 앞쪽 넓은 반원을 한 번에 벤다 (4.6배 · 쿨 7초)',
    zeppeli: '쿨 대신 게이지로 — 꾹 누르는 동안 회오리가 돌고 게이지가 30씩 준다 (초당 19 회복)',
    speedwagon: '모자가 적에게 붙어 3초 돌고, 다른 적이 닿으면 옮겨붙는다 (쿨 5.5초)',
    dio: '3.8초 동안 끊기지 않는 빔, 처음 맞은 적을 집중해 따라간다 (쿨 6.5초)',
    bruford: '큰 원(반경 190) 안의 적을 2.9초 묶는다 — 보이는 원 = 맞는 원 (쿨 6.5초)',
    tarkus: '최대 320 거리까지 날아가 착지 원의 적을 0.9초 얼린다 (쿨 7.5초)'
  };
  /* 뱀서류 평타 4타 — 구현된 캐릭터만 따로 (30-engine castBasic) */
  var SV_M1 = {
    jonathan: '콤보 막타만 «주변 내려찍기» — 자기 발밑 360° 원, 1타의 1.75배 + 사방 넉백',
    zeppeli: '콤보 막타는 «관통 파문 커터 3발» — 부채꼴 초승달 칼날이 적을 뚫고 날아간다',
    speedwagon: '콤보 막타는 «대형 망치 내려찍기» — 조준 방향 앞바닥, 1타의 1.9배'
  };

  function spInfo(id) {
    try {
      if (typeof VSURV !== 'undefined' && VSURV && VSURV.specialInfo) return VSURV.specialInfo(id) || {};
    } catch (e) {}
    return {};
  }

  function svMarkup(id) {
    var c = ch(id) || {};
    var sp = spInfo(id);
    var kind = sp.kind || 'heavy';
    var m1 = SV_M1[id] || '4연타 콤보 — 1~3타 경직, 4타 강하게 날리기';
    var extra = SV_EXTRA[id] || SV_KIND[kind] || '';
    return '<div class="sv-intro">뱀서류에는 <b>스킬 · 각성</b>이 없다. <b>기본 공격 4연타</b>와 ' +
      '<b>특수 능력</b> 하나, 레벨업 3택 카드와 코인 상점으로 30 웨이브를 버틴다.</div>' +
      '<ul class="skills">' +
        '<li class="basicatk"><span class="kk">👊</span><span class="tx">' +
          '<b>기본 공격 4연타<em>뱀서류 평타 · 자동 조준</em></b>' +
          '<p>' + m1 + ' 걸어가며 누르면 가장 가까운 적을 향해 나간다.</p></span></li>' +
        '<li class="special"><span class="kk">' + (sp.ico || '⚔️') + '</span><span class="tx">' +
          '<b>' + (sp.nm || '특수 능력') + '<em>특수 · ' +
            (sp.kind === 'tornado' ? '게이지' : (sp.cd != null ? sp.cd + '초' : '쿨')) + '</em></b>' +
          '<p>' + extra + '</p></span></li>' +
        '<li class="passive"><span class="kk">🌊</span><span class="tx">' +
          '<b>웨이브 생존<em>30 웨이브 · 최종보스 DIO</em></b>' +
          '<p>웨이브를 넘길 때마다 레벨업 3택 카드로 강화를 고르고, 코인으로 기본 능력치를 올린다. ' +
          '죽으면 결과 화면에서 «다시 하기».</p></span></li>' +
        '<li class="awk"><span class="kk">✨</span><span class="tx">' +
          '<b>일반 모드와 다른 점<em>1:1 · 2:2 와 비교</em></b>' +
          '<p>일반 모드의 S1 · S2 · 3번 · 각성 자리는 뱀서류에서 쓰지 않는다. 대신 👊 평타 · ' +
          '⚔️ 특수 · 🛡 방어 세 버튼과 이동만 쓴다. 캐릭터의 성격은 평타 4타와 특수 능력으로 남는다.</p></span></li>' +
      '</ul>' +
      '<p class="sv-note">※ 카드 · 특수 · 수치는 실제 전투 코드(66-survive.js · 30-engine.js)에서 읽은 값이다. ' +
      '<b>' + (c.name || id) + '</b>의 뱀서류 4타 · 특수는 이 화면과 전투에서 같다.</p>';
  }

  function renderCharDetail() {
    var d = $('lobc-detail');
    if (!d) return;
    var id = charSel, c = ch(id);
    if (!c) { d.innerHTML = ''; return; }
    d.style.setProperty('--c', c.color || '#888');
    var own = lockedOf(id)
      ? '<span class="lob-ownb off">🔒 미보유</span>'
      : '<span class="lob-ownb">✔ 보유</span>';
    var wip = wipOf(id) ? '<span class="lob-ownb wip">' + wipText() + '</span>' : '';
    d.innerHTML =
      '<button type="button" class="lob-back" id="lobc-back">← 캐릭터 목록</button>' +
      '<div class="lob-dtabs">' +
        '<button type="button" class="ld-tab' + (charTab === 'duel' ? ' on' : '') + '" data-dtab="duel">⚔️ 일반 모드</button>' +
        '<button type="button" class="ld-tab' + (charTab === 'survive' ? ' on' : '') + '" data-dtab="survive">🦇 뱀서류</button>' +
        '<span class="lob-ownwrap">' + own + wip + '</span>' +
      '</div>' +
      '<div id="lobc-duel" class="ld-pane' + (charTab === 'duel' ? '' : ' hidden') + '">' +
        ((typeof UI !== 'undefined' && UI.detailMarkup) ? UI.detailMarkup(id) : '') +
      '</div>' +
      '<div id="lobc-vs" class="ld-pane' + (charTab === 'survive' ? '' : ' hidden') + '">' + svMarkup(id) + '</div>';
    if (charTab !== 'duel') {
      /* 숨긴 칸의 명장면 영상이 계속 돌지 않게 */
      try { UI.pauseDetailVideos(); } catch (e) {}
      var v = d.querySelector('#lobc-duel video');
      if (v) { try { v.pause(); } catch (e) {} }
    }
  }

  function setCharTab(k) {
    if (k !== 'duel' && k !== 'survive') return;
    charTab = k;
    var d = $('lobc-detail');
    if (!d) return;
    d.querySelectorAll('.ld-tab').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-dtab') === k);
    });
    var a = d.querySelector('#lobc-duel'), b2 = d.querySelector('#lobc-vs');
    if (a) a.classList.toggle('hidden', k !== 'duel');
    if (b2) b2.classList.toggle('hidden', k !== 'survive');
    var v = d.querySelector('#lobc-duel video');
    if (v && k !== 'duel') { try { v.pause(); } catch (e) {} }
    sfx('ui');
  }

  /* ---------------- ③ 뱀서류 탭 ---------------- */
  function stageNow() {
    try {
      if (typeof VSURV !== 'undefined' && VSURV && VSURV.stage) return VSURV.stage() || null;
    } catch (e) {}
    return { no: 1, part: '1부', nm: '팬텀 블러드', en: 'PHANTOM BLOOD', tag: '30 웨이브 · 최종보스 DIO', open: true };
  }

  function renderStage() {
    var el = $('lob-stage');
    if (!el) return;
    var st = stageNow() || { no: 1, part: '1부', nm: '팬텀 블러드', en: 'PHANTOM BLOOD', tag: '30 웨이브 · 최종보스 DIO' };
    var logo = (typeof PART_LOGO !== 'undefined' && PART_LOGO && PART_LOGO[st.no])
      ? '<img class="stk-logo" alt="" aria-hidden="true" src="' + PART_LOGO[st.no] + '">' : '';
    el.innerHTML =
      logo +
      '<span class="stk-no">STAGE ' + st.no + ' · ' + st.part + '</span>' +
      '<b class="stk-nm">' + st.nm + '</b>' +
      '<span class="stk-en">' + st.en + '</span>' +
      '<span class="stk-tag">' + st.tag + '</span>' +
      '<button type="button" id="lob-stage-go" class="lob-stage-go">🗺 스테이지 바꾸기</button>';
  }

  function vsCount() {
    var n = 1;
    try { if (typeof VSURV !== 'undefined' && VSURV && VSURV.partyN) n = VSURV.partyN() || 1; } catch (e) {}
    return Math.max(1, Math.min(4, n | 0));
  }

  function syncCount() {
    var n = vsCount();
    var nEl = $('lobvs-n');
    if (nEl) nEl.textContent = n + '인';
    var row = $('lobvs-count');
    if (row) row.querySelectorAll('button').forEach(function (b) {
      var on = (+b.getAttribute('data-n') | 0) === n;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var al = $('lobvs-allies');
    if (!al) return;
    if (n <= 1) { al.innerHTML = ''; al.classList.add('hidden'); return; }
    al.classList.remove('hidden');
    var pool = [];
    try { pool = (VSURV.playableIds ? VSURV.playableIds() : allIds()).filter(function (id) { return id !== vsSel; }); } catch (e) { pool = []; }
    var cur = [];
    try { cur = (VSURV._setup && VSURV._setup.allies) ? VSURV._setup.allies : []; } catch (e) { cur = []; }
    var html = '';
    for (var i = 0; i < n - 1; i++) {
      var id = cur[i] || pool[i % Math.max(1, pool.length)];
      var c = ch(id);
      if (!c) continue;
      html += '<button type="button" class="vsa" data-i="' + i + '" style="--c:' + c.color + '" title="눌러서 AI 동료 바꾸기">' +
        '<span class="vsa-av"><img alt="" src="' + av(id) + '"></span>' +
        '<span class="vsa-nm">' + (c.short || c.name) + '</span><i>AI</i></button>';
    }
    al.innerHTML = html || '<span class="vsa-empty">AI 동료가 자동으로 채워진다</span>';
  }

  function firstVsPick() {
    var ids = idsFor(vpart);
    var id = null;
    try { id = (typeof GS !== 'undefined' && GS.playerId) || null; } catch (e) {}
    if (id && ch(id) && !lockedOf(id) && ids.indexOf(id) >= 0) return id;
    for (var i = 0; i < ids.length; i++) if (!lockedOf(ids[i])) return ids[i];
    return id || (ids[0] || null);
  }

  function renderSurvive() {
    if (!ready) return;
    var g = $('lobvs-grid');
    if (!g) return;
    if (!vsSel || !ch(vsSel)) vsSel = firstVsPick();
    var ids = idsFor(vpart);
    if (!ids.length) {
      g.innerHTML = '<div class="vp-empty"><b>아직 이 부에 캐릭터가 없어요</b><span>다른 부를 골라 보세요</span></div>';
    } else {
      g.innerHTML = ids.map(function (id) { return cardHTML(id, id === vsSel, false); }).join('');
    }
    paintBar('lobvs-bar', 'data-lvpart', vpart);
    renderStage();
    syncCount();
  }

  function pickVs(id) {
    if (!id || !ch(id) || lockedOf(id)) return;
    vsSel = id;
    sfx('select');
    try { GS.playerId = id; } catch (e) {}
    renderSurvive();
  }

  function cycleAlly(i) {
    if (typeof VSURV === 'undefined' || !VSURV || !VSURV._setup) return;
    var pool = [];
    try { pool = (VSURV.playableIds ? VSURV.playableIds() : allIds()).filter(function (id) { return id !== vsSel; }); } catch (e) {}
    if (!pool.length) return;
    var cur = VSURV._setup.allies || (VSURV._setup.allies = []);
    var at = pool.indexOf(cur[i]);
    cur[i] = pool[(at + 1 + pool.length) % pool.length];
    sfx('ui');
    syncCount();
  }

  function setCount(n) {
    try { if (typeof VSURV !== 'undefined' && VSURV.setCount) VSURV.setCount(n); } catch (e) {}
    syncCount();
  }

  /* 🗺 스테이지 바꾸기 — 66-survive 의 스테이지 판(1~6부 · test 코드)을 «고르기만» 으로 연다 */
  function openStages() {
    if (typeof VSURV === 'undefined' || !VSURV || !VSURV.openStages) { toast('스테이지 판을 열 수 없어요'); return; }
    sfx('ui');
    try { VSURV.openStages(function () { renderStage(); syncCount(); }, true); } catch (e) {}
  }

  /* ▶ PLAY — 고른 캐릭터 · 인원 · 스테이지로 바로 뱀서류 전투 */
  function play() {
    var id = vsSel || firstVsPick();
    if (!id || !ch(id) || lockedOf(id)) { toast('캐릭터를 먼저 골라 주세요'); return true; }
    var n = vsCount();
    sfx('select');
    syncing = true;
    try {
      GS.playerId = id;
      if (typeof UI !== 'undefined' && UI.setMode) UI.setMode('survive');
      if (typeof VSURV !== 'undefined' && VSURV && VSURV.setCount) VSURV.setCount(n);
      UI.startBattle({ stageSkip: true });
    } catch (e) {
      toast('시작하지 못했어요');
    } finally { syncing = false; }
    return true;
  }

  /* ---------------- ▶ 배틀 시작 (일반) ----------------
     60-ui 의 #btn-start 처리에서 팝업보다 먼저 물어본다. true 를 돌려주면
     그쪽은 더 하지 않는다. */
  function onStart() {
    if (!ready) return false;
    if (TAB !== 'mode') return false;
    if (SUB === 'survive') return play();
    var mode = (typeof GS !== 'undefined' && GS.mode) || duelMode;
    if (mode === 'survive') mode = duelMode;
    if (['1v1', '2v2', 'ffa', 'ffa12', 'dummy'].indexOf(mode) < 0) mode = '1v1';
    syncing = true;
    try {
      if (GS.mode !== mode) UI.setMode(mode);
      /* 1:1 상대 — 로비에서 고른 상대를 그대로 쓴다 (2~6부 포함) */
      if (mode === '1v1' && oppSel && ch(oppSel) && !lockedOf(oppSel)) { try { UI.oppId = oppSel; } catch (e) {} }
      UI.startBattle(mode === 'dummy' ? { rollDur: .95 } : undefined);
    } catch (e) {
      syncing = false;
      return false;
    } finally { syncing = false; }
    return true;
  }

  /* ---------------- 연결 ---------------- */
  function bind() {
    var nav = $('lob-nav');
    if (nav && !nav.__lobHooked) {
      nav.__lobHooked = true;
      nav.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.ln-btn') : null;
        if (!b) return;
        var k = b.getAttribute('data-ltab');
        sfx('ui');
        showTab(k);
      });
    }

    var sw = document.querySelector('.lob-switch');
    if (sw && !sw.__lobHooked) {
      sw.__lobHooked = true;
      sw.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.ls-tab') : null;
        if (!b) return;
        sfx('ui');
        setSub(b.getAttribute('data-lobmode'));
      });
    }

    /* 부 필터 3개 — 모드선택 일반 · 캐릭터 · 뱀서류 */
    [['lob-bar', 'data-lpart', function (k) { part = k; renderGrid(); }],
     ['lobc-bar', 'data-lcpart', function (k) { cpart = k; renderCharTab(); }],
     ['lobvs-bar', 'data-lvpart', function (k) { vpart = k; renderSurvive(); }]
    ].forEach(function (spec) {
      var bar = $(spec[0]);
      if (!bar || bar.__lobHooked) return;
      bar.__lobHooked = true;
      bar.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.pb') : null;
        if (!b) return;
        var k = b.getAttribute(spec[1]);
        if (PARTS.indexOf(k) < 0) return;
        sfx('ui');
        spec[2](k);
      });
    });

    /* 일반 그리드 — 지금 자리에 넣는다 */
    var grid = $('lob-grid');
    if (grid && !grid.__lobHooked) {
      grid.__lobHooked = true;
      grid.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.card') : null;
        if (!b || b.disabled) return;
        pickDuel(b.getAttribute('data-id'));
      });
    }

    /* 캐릭터 탭 그리드 + 상세 탭 */
    var cgrid = $('lobc-grid');
    if (cgrid && !cgrid.__lobHooked) {
      cgrid.__lobHooked = true;
      cgrid.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.card') : null;
        if (!b || b.disabled) return;
        openChar(b.getAttribute('data-id'));
      });
    }
    var cdet = $('lobc-detail');
    if (cdet && !cdet.__lobHooked) {
      cdet.__lobHooked = true;
      cdet.addEventListener('click', function (ev) {
        var back = ev.target && ev.target.closest ? ev.target.closest('#lobc-back') : null;
        if (back) { closeChar(); return; }
        var b = ev.target && ev.target.closest ? ev.target.closest('.ld-tab') : null;
        if (!b) return;
        setCharTab(b.getAttribute('data-dtab'));
      });
    }

    /* 좌우 반반 — 자리 고르기 · 상대 랜덤 */
    var vs = $('lob-vs');
    if (vs && !vs.__lobHooked) {
      vs.__lobHooked = true;
      vs.addEventListener('click', function (ev) {
        var r = ev.target && ev.target.closest ? ev.target.closest('[data-rand]') : null;
        if (r) {
          oppSel = 'random';
          try { UI.oppId = 'random'; } catch (e) {}
          sfx('ui');
          renderDuel();
          return;
        }
        var s = ev.target && ev.target.closest ? ev.target.closest('.lslot[data-target]') : null;
        if (!s) return;
        target = s.getAttribute('data-target');
        sfx('ui');
        renderDuel();
      });
    }

    /* 뱀서류 그리드 · 인원 · 동료 · PLAY */
    var vg = $('lobvs-grid');
    if (vg && !vg.__lobHooked) {
      vg.__lobHooked = true;
      vg.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.card') : null;
        if (!b || b.disabled) return;
        pickVs(b.getAttribute('data-id'));
      });
    }
    var vc = $('lobvs-count');
    if (vc && !vc.__lobHooked) {
      vc.__lobHooked = true;
      vc.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('button[data-n]') : null;
        if (!b) return;
        sfx('ui');
        setCount(+b.getAttribute('data-n') | 0);
      });
    }
    var va = $('lobvs-allies');
    if (va && !va.__lobHooked) {
      va.__lobHooked = true;
      va.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.vsa') : null;
        if (!b) return;
        cycleAlly(+b.getAttribute('data-i') | 0);
      });
    }
    /* 스테이지 카드는 다시 그려지므로 판에 위임한다 */
    var stBox = $('lob-stage');
    if (stBox && !stBox.__lobHooked) {
      stBox.__lobHooked = true;
      stBox.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('#lob-stage-go') : null;
        if (!b) return;
        ev.preventDefault();
        openStages();
      });
    }
    var pb = $('lob-play');
    if (pb && !pb.__lobHooked) {
      pb.__lobHooked = true;
      pb.addEventListener('click', function (ev) { ev.preventDefault(); play(); });
    }

    /* 다른 곳에서 모드가 바뀌어도(온라인 · 옛 통로) 이 화면이 따라간다 */
    if (typeof UI !== 'undefined' && UI && typeof UI.setMode === 'function' && !UI.__lobModeHook) {
      var _setMode = UI.setMode;
      UI.setMode = function (m) {
        var r = _setMode.apply(UI, arguments);
        if (!syncing) {
          if (m && m !== 'survive') duelMode = m;
          if (TAB === 'mode' && SUB !== 'survive') renderDuel();
          else if (TAB === 'mode') renderSurvive();
        }
        return r;
      };
      UI.__lobModeHook = true;
    }
    /* 전투에서 돌아오면 로비를 새로 그린다 */
    if (typeof UI !== 'undefined' && UI && typeof UI.toSelect === 'function' && !UI.__lobBackHook) {
      var _toSelect = UI.toSelect;
      UI.toSelect = function () {
        var r = _toSelect.apply(UI, arguments);
        try { refresh(); } catch (e) {}
        return r;
      };
      UI.__lobBackHook = true;
    }
  }

  /* ---------------- 새로 그리기 ---------------- */
  function refresh() {
    if (!ready) return;
    if (TAB === 'char') renderCharTab();
    else if (TAB === 'mode') { renderDuel(); renderSurvive(); }
  }

  function init() {
    ready = true;
    injectPartLogos();
    vsSel = vsSel || firstVsPick();
    charSel = charSel || (typeof GS !== 'undefined' && GS.playerId) || allIds()[0];
    bind();
    setSub('duel', true);
    if (pendingPart) { showTab('char', true); pendingPart = null; }
    else showTab('mode', true);
    renderDuel();
    renderSurvive();
  }

  function boot() {
    if (typeof UI !== 'undefined' && UI && UI.el && UI.el.grid) {
      try { init(); } catch (e) { try { console.warn('[LOBBY] init', e); } catch (e2) {} }
      return;
    }
    if (boots++ > 300) return;
    setTimeout(boot, 120);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  else setTimeout(boot, 0);

  return {
    show: showTab,
    tab: function () { return TAB; },
    sub: function () { return SUB; },
    setSub: setSub,
    start: onStart,
    play: play,
    refresh: refresh,
    stage: renderStage,
    openStages: openStages,
    pick: function (id) { pickDuel(id); return (typeof GS !== 'undefined') ? GS.playerId : null; },
    /* 옛 부 선택 바·#part3 같은 주소가 오면 캐릭터 탭의 그 부로 (65-parts 가 부른다) */
    setPart: function (k) {
      if (PARTS.indexOf(k) < 0) return;
      cpart = k;
      detailOn = false;
      if (!ready) { pendingPart = k; return; }
      showTab('char');
      renderCharTab();
    },
    part: function () { return cpart; },
    target: function () { return target; },
    setTarget: function (t) { target = String(t); renderDuel(); },
    isReady: function () { return ready; }
  };
})();
