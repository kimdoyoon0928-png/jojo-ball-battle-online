/* ============================================================
   PART BAR — 전체 · 1 · 2 · 3 · 4 · 5 · 6부 · 특별 선택
   - 전체 : 1~6부 + 특별 캐릭터를 한 화면에 모아 보여 준다(카드마다 부 표시).
   - 1부는 이 화면(공 싸움) 그대로.
   - 2~6부는 이 화면 안에서 1부와 똑같은 캐릭터 그리드/디테일 카드로
     바뀐다(64-part345.js 의 P345). 그 캐릭터들도 같은 전투 무대(이 엔진)에서 싸운다.
   - 특별 : 죠죠가 아닌 캐릭터 자리. 아직 비어 있고(P345 가 빈 화면을 그린다),
     CHARS 에 part:'special' 캐릭터를 넣기만 하면 저절로 나타난다. (#5688)
   - 6부까지 전부 열려 있고, 고른 탭의 로스터만 그린다.
   ============================================================ */
(function () {
  'use strict';

  var PARTS = {
    'all': { name: '전체 · 1~6부 + 특별 전원', grid: true },
    '1': { name: '1부 · 팬텀 블러드' },
    '2': { name: '2부 · 전투조류', grid: true },
    '3': { name: '3부 · 스타더스트 크루세이더즈', grid: true },
    '4': { name: '4부 · 다이아몬드는 부서지지 않는다', grid: true },
    '5': { name: '5부 · 황금의 바람', grid: true },
    '6': { name: '6부 · 스톤 오션', grid: true },
    'special': { name: '특별 · 죠죠가 아닌 캐릭터', grid: true }
  };
  /* 주소 해시 — #partall · #partspecial 처럼 1~6부가 아닌 탭도 그대로 살린다 */
  var HASH_RE = /^#part(1|2|3|4|5|6|all|special)$/;

  var bar, toastEl;
  var cur = '1';
  var toastT = 0;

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

  function hashFor(k) {
    return location.pathname + location.search + (k && k !== '1' ? '#part' + k : '');
  }

  /* 부를 고른다 — 1부는 원래 화면, 2~6부는 이 화면 안의 통일 그리드 */
  function openPart(k) {
    var p = PARTS[k];
    if (!p) return;
    if (p.soon) { toast(p.soon); return; }
    /* #10813 — 부 선택은 이제 하단 5탭 로비의 «캐릭터» 탭이 맡는다.
       옛 주소(#part3 …)나 옛 부 선택 바가 오면 새 로비의 그 부로 보낸다. */
    if (typeof LOBBY !== 'undefined' && LOBBY && LOBBY.setPart) {
      if (k !== '1') { LOBBY.setPart(k); try { history.replaceState(null, '', hashFor(k)); } catch (e) {} return; }
    }
    if (k === '1') { showMain(); return; }
    if (p.grid && typeof P345 !== 'undefined' && P345) {
      setActive(k);
      P345.show(k);
      try { history.replaceState(null, '', hashFor(k)); } catch (e) {}
    }
  }

  function showMain() {
    if (typeof P345 !== 'undefined' && P345) P345.hide();
    setActive('1');
    try { history.replaceState(null, '', hashFor('1')); } catch (e) {}
    var scr = $('scr-select');
    if (scr) { try { scr.scrollTop = 0; } catch (e) {} }
    if (typeof NETUI !== 'undefined' && NETUI && typeof NETUI.show === 'function') {
      NETUI.show('scr-select');
    }
  }

  function bind() {
    bar = $('part-bar');
    toastEl = $('pb-toast');

    if (bar) {
      bar.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.pb') : null;
        if (!b) return;
        if (typeof SFX !== 'undefined' && SFX && SFX.play) { try { SFX.unlock(); SFX.play('ui'); } catch (e) {} }
        openPart(b.getAttribute('data-part'));
      });
    }

    // 주소에 #part3 처럼 남아 있으면 그 부를 바로 보여 준다
    var m = HASH_RE.exec(location.hash || '');
    if (m && PARTS[m[1]]) {
      if (PARTS[m[1]].soon) { try { history.replaceState(null, '', hashFor('1')); } catch (e) {} }
      else openPart(m[1]);
    }

    // 주소의 #partN 이 바뀌면 그 부로 따라간다 (직접 고치거나 남이 보낸 링크)
    window.addEventListener('hashchange', function () {
      var h = HASH_RE.exec(location.hash || '');
      if (!h || !PARTS[h[1]] || PARTS[h[1]].soon) return;
      openPart(h[1]);
    });
  }

  /* 다른 모듈이 쓰는 통로 */
  window.PARTUI = {
    openPart: openPart,
    backToMain: showMain,
    toast: toast,
    current: function () { return cur; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
})();
