/* ============================================================
   🎮 모드 선택 팝업 (#10673)
   ------------------------------------------------------------
   예전에는 캐릭터 선택 화면 아래에 «◆ 대전 방식» 블록과 «상대 선택» ·
   «2:2 편성» 칸이 늘 펼쳐져 있어서, 캐릭터를 고르려면 그만큼 스크롤을
   내려야 했다. 이제 그 칸들은 전부 이 팝업 안으로 들어갔고, 화면 아래
   «배틀 시작» 을 누를 때 한 번만 뜬다.
     · 1:1 대전  — 팝업 안에서 상대를 고르고 «전투 시작»
     · 2:2 팀전  — 팝업 안에서 네 자리를 짜고 «전투 시작»
     · 난투 · 대난투 · 연습 더미 — 누르면 바로 전투 (룰렛만 잠깐)
     · 🦇 뱀서류 — 팝업을 닫고 뱀서류 캐릭터·인원 선택(68-vspick.js)으로.
                   그다음 스테이지 선택(66-survive.js)은 원래 흐름 그대로.
   닫기는 ✕ · 바깥의 어두운 곳 누르기 · Esc. 닫으면 캐릭터를 다시 고를 수 있다.

   팝업은 «보이는 칸만 정한다». 모드 버튼·상대 목록·2:2 편성의 실제 내용은
   원래 주인(60-ui 의 setMode · buildOpponents, 64-part345 의 상대 목록)이
   그대로 채우고, 여기서는 필요 없는 칸에 .mp-off 를 붙여 감추기만 한다.
   (그래서 1부 화면과 전체·2~6부 화면이 같은 팝업을 함께 쓴다.)
   ============================================================ */
var MODEPICK = (function () {
  'use strict';

  var root = null, card = null, mrow = null, tipEl = null, foot = null;
  var isOpen = false;

  function $(id) { return document.getElementById(id); }

  /* 지금 화면이 «전체 · 2~6부» 탭인가 (그때는 상대 목록이 #p345-opp 쪽에 있다) */
  function partOn() {
    return (typeof P345 !== 'undefined' && P345 && P345.current) ? P345.current() : null;
  }
  function modeNow() { return (typeof GS !== 'undefined' && GS && GS.mode) || '1v1'; }
  function tip(html) { if (tipEl) tipEl.innerHTML = html; }

  /* 팝업의 세 칸(상대 선택 · 2:2 편성 · 전투 시작)을 지금 모드에 맞춘다 */
  function refresh() {
    if (!isOpen) return;
    var mode = modeNow(), part = partOn();
    var one = (mode === '1v1');
    var team = (mode === '2v2');
    var ow = $('opp-wrap'), p3 = $('p345-opp'), ts = $('team-setup');
    if (ow) ow.classList.toggle('mp-off', !one || !!part);
    if (p3) p3.classList.toggle('mp-off', !one || !part);
    if (ts) ts.classList.toggle('mp-off', !team);
    if (foot) foot.classList.toggle('hidden', !(one || team));
    if (one) tip(part ? '이 부에서 상대를 고르고 <b>전투 시작</b> · 랜덤도 된다'
      : '상대를 고르고 <b>전투 시작</b> · 랜덤도 된다');
    else if (team) tip('자리를 눌러 캐릭터를 바꾸고 <b>전투 시작</b> · 우리 팀은 서로 때리지 않는다');
    else tip('모드를 고르면 바로 시작한다');
  }

  /* 팝업을 열었을 때 — 아직 아무 모드도 고르지 않은 상태로 되돌린다 */
  function neutral() {
    if (mrow) {
      mrow.classList.remove('hidden');
      [...mrow.querySelectorAll('.mode-btn')].forEach(function (b) { b.classList.remove('active'); });
    }
    var ow = $('opp-wrap'), p3 = $('p345-opp'), ts = $('team-setup');
    if (ow) ow.classList.add('mp-off');
    if (p3) p3.classList.add('mp-off');
    if (ts) ts.classList.add('mp-off');
    if (foot) foot.classList.add('hidden');
    tip('모드를 고르면 바로 시작한다 · <b>1:1</b> 과 <b>2:2</b> 는 상대·편성을 고르고 <b>전투 시작</b>');
  }

  /* ---------------- 열기 / 닫기 ---------------- */
  function open() {
    if (!root) return false;
    if (typeof GS === 'undefined' || !GS) return false;
    if (GS.screen === 'battle') return false;          /* 전투 중에는 뜨지 않는다 */
    isOpen = true;
    root.classList.remove('hidden');
    neutral();
    if (card) {
      var body = card.querySelector('.mp-body');
      if (body) body.scrollTop = 0;
    }
    try { SFX.play('ui'); } catch (e) {}
    return true;
  }

  function close() {
    if (!root) return false;
    isOpen = false;
    root.classList.add('hidden');
    if (foot) foot.classList.add('hidden');
    return true;
  }

  /* «전투 시작» · 바로 시작하는 모드 — 지금 화면(1부 / 전체·2~6부)에 맞는 통로로 */
  function launch() {
    var part = partOn();
    close();
    if (part && typeof P345 !== 'undefined' && P345.start) { P345.start(); return true; }
    if (typeof UI === 'undefined' || !UI || typeof UI.startBattle !== 'function') return false;
    UI.startBattle(modeNow() === 'dummy' ? { rollDur: .95 } : undefined);
    return true;
  }

  /* 모드 버튼을 눌렀을 때 — 60-ui 의 setMode 가 이미 끝난 뒤에 불린다 */
  function onMode(mode) {
    if (!isOpen || !mode) return;
    if (mode === '1v1' || mode === '2v2') { refresh(); return; }   /* 상대·편성 고르는 칸을 펼친다 */
    /* 난투 · 대난투 · 연습 더미 · 🦇 뱀서류 — 누르면 바로. 뱀서류는 이 팝업을 닫고
       68-vspick.js 의 캐릭터·인원 선택이 이어진다. */
    launch();
  }

  /* ---------------- 연결 ---------------- */
  function bind() {
    root = $('mode-pick');
    if (!root) return;
    card = $('mp-card');
    mrow = $('mode-row');
    tipEl = $('mp-tip');
    foot = $('mp-foot');

    /* 모드 버튼 — 버튼 자신의 처리(60-ui 의 setMode)가 먼저 끝나고 나서 이어 받는다 */
    if (mrow && !mrow.__mpHooked) {
      mrow.__mpHooked = true;
      mrow.addEventListener('click', function (ev) {
        var b = (ev.target && ev.target.closest) ? ev.target.closest('.mode-btn') : null;
        if (!b) return;
        onMode(b.getAttribute('data-mode'));
      });
    }
    var st = $('mp-start');
    if (st) st.addEventListener('click', function (ev) { ev.preventDefault(); launch(); });
    var x = $('mp-close');
    if (x) x.addEventListener('click', function (ev) { ev.preventDefault(); close(); });
    /* 바깥(어두운 곳) 누르기 · Esc 로 닫기 */
    root.addEventListener('click', function (ev) { if (ev.target === root) close(); });
    document.addEventListener('keydown', function (ev) {
      if (isOpen && (ev.key === 'Escape' || ev.key === 'Esc')) close();
    });

    /* 어떤 통로로든 전투가 시작되면 팝업은 확실히 닫는다 (온라인 대전 포함) */
    if (typeof UI !== 'undefined' && UI && typeof UI._beginBattle === 'function' && !UI.__mpBeginHook) {
      var _begin = UI._beginBattle.bind(UI);
      UI._beginBattle = function (mapId, opts) { if (isOpen) close(); return _begin(mapId, opts); };
      UI.__mpBeginHook = true;
    }
    /* 대전 방식이 바뀌면(다른 코드가 setMode 를 불러도) 열려 있는 팝업의 칸을 따라 맞춘다 */
    if (typeof UI !== 'undefined' && UI && typeof UI.setMode === 'function' && !UI.__mpModeHook) {
      var _setMode = UI.setMode;
      UI.setMode = function (m) {
        var r = _setMode.call(UI, m);
        refresh();
        return r;
      };
      UI.__mpModeHook = true;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(bind, 0); });
  else setTimeout(bind, 0);

  return {
    open: open,
    close: close,
    launch: launch,
    refresh: refresh,
    isOn: function () { return isOpen; }
  };
})();
