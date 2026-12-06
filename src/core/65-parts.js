/* ============================================================
   PART BAR — 1 · 2 · 3 · 4 · 5 · 6부 선택
   - 1부는 이 화면(공 싸움) 그대로. 누르면 그냥 1부로 돌아온다.
   - 3 · 4 · 5부는 part345.html?part=3|4|5 를 화면 전체에 덮어서 연다.
     왼쪽 위 "← 돌아가기" 를 누르면 이 화면으로 바로 돌아온다.
   - 2부 · 6부는 아직 비어 있어서 "준비 중" 만 알려 준다.
   ============================================================ */
(function () {
  'use strict';

  var PARTS = {
    '1': { name: '1부 · 팬텀 블러드', src: null },
    '2': { name: '2부 · 전투조류', src: null, soon: '2부(전투조류)는 준비 중이에요!' },
    '3': { name: '3부 · 스타더스트 크루세이더즈', src: 'part345.html?part=3&l=jotaro&r=dio' },
    '4': { name: '4부 · 다이아몬드는 부서지지 않는다', src: 'part345.html?part=4&l=josuke&r=jotaro' },
    '5': { name: '5부 · 황금의 바람', src: 'part345.html?part=5&l=giorno&r=giorno' },
    '6': { name: '6부 · 스톤 오션', src: null, soon: '6부(스톤 오션)는 준비 중이에요!' }
  };

  var bar, ov, frame, load, back, toastEl;
  var cur = '1';          // 지금 골라 둔 부
  var openKey = null;     // 오버레이로 열려 있는 부 (없으면 null)
  var toastT = 0, loadT = 0;

  function $(id) { return document.getElementById(id); }

  function setActive(k) {
    cur = k;
    if (!bar) return;
    bar.querySelectorAll('.pb').forEach(function (b) {
      var on = b.getAttribute('data-part') === k;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 1900);
  }

  function showLoad(on) {
    if (!load) return;
    clearTimeout(loadT);
    if (on) {
      load.classList.remove('hidden');
      // 오래 걸려도 로딩 화면에 갇히지 않게
      loadT = setTimeout(function () { load.classList.add('hidden'); }, 8000);
    } else {
      load.classList.add('hidden');
    }
  }

  function openPart(k) {
    var p = PARTS[k];
    if (!p) return;
    if (p.soon) { toast(p.soon); return; }
    if (!p.src) { showMain(); return; }        // 1부 = 이 화면
    openKey = k;
    setActive(k);
    if (!ov || !frame) return;
    showLoad(true);
    ov.classList.remove('hidden');
    ov.setAttribute('aria-hidden', 'false');
    frame.src = p.src;
    try { history.pushState({ part: k }, '', '#part' + k); } catch (e) {}
  }

  /* 오버레이를 닫고 1부(공 싸움) 화면으로 돌아온다.
     fromHistory: 뒤로가기(popstate)로 이미 주소가 바뀐 경우 */
  function closePart(fromHistory) {
    if (!ov || openKey === null) return;
    openKey = null;
    ov.classList.add('hidden');
    ov.setAttribute('aria-hidden', 'true');
    try { frame.src = 'about:blank'; } catch (e) {}
    showLoad(false);
    setActive('1');
    if (!fromHistory) {
      try {
        if (history.state && history.state.part) history.back();
        else history.replaceState(null, '', location.pathname + location.search);
      } catch (e) {}
    }
  }

  function showMain() {
    setActive('1');
    var scr = $('scr-select');
    if (scr) { try { scr.scrollTop = 0; } catch (e) {} }
    if (typeof NETUI !== 'undefined' && NETUI && typeof NETUI.show === 'function') {
      NETUI.show('scr-select');
    }
  }

  function bind() {
    bar = $('part-bar');
    ov = $('part-ov');
    frame = $('part-frame');
    load = $('part-load');
    back = $('part-back');
    toastEl = $('pb-toast');

    if (bar) {
      bar.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.pb') : null;
        if (!b) return;
        if (typeof SFX !== 'undefined' && SFX && SFX.play) { try { SFX.unlock(); SFX.play('ui'); } catch (e) {} }
        openPart(b.getAttribute('data-part'));
      });
    }
    if (back) back.addEventListener('click', function () {
      if (typeof SFX !== 'undefined' && SFX && SFX.play) { try { SFX.play('ui'); } catch (e) {} }
      closePart(false);
    });
    if (frame) frame.addEventListener('load', function () {
      if (frame.src && frame.src !== 'about:blank') showLoad(false);
    });
    window.addEventListener('popstate', function () {
      if (openKey !== null) closePart(true);
    });
    window.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && openKey !== null) closePart(false);
    });

    // 주소에 #part3 처럼 남아 있으면 그 부를 바로 열어 준다
    var m = /^#part([1-6])$/.exec(location.hash || '');
    if (m && PARTS[m[1]] && PARTS[m[1]].src) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
      openPart(m[1]);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
