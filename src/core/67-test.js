/* ============================================================
   🧪 TEST MODE 화면 (#9442)
   ------------------------------------------------------------
   66-survive 의 VSURV.test* 를 부르는 «화면» 만 맡는다.
     · 스테이지 선택 화면 맨 위 코드칸 — «test» 를 넣고 적용하면 켜진다
       (앞뒤 공백은 무시하고 대소문자도 가리지 않는다 · «off» 로 끈다)
     · 전투 화면 왼쪽 아래 🧪 TEST — 접었다 펴는 작은 패널
       대미지 배율 · 체력 · 웨이브 건너뛰기 · 레벨업 · 코인 무한
   테스트 모드는 이 브라우저 탭에서만 켜지고, 새로 고치면 꺼진다.
   ============================================================ */
(function () {
  'use strict';

  const $ = function (id) { return document.getElementById(id); };
  const TEST_CODE = 'test';
  const OFF_CODES = ['off', 'test off', '해제', '끄기'];

  function api() {
    const v = (typeof VSURV !== 'undefined') ? VSURV : null;
    return (v && typeof v.testOn === 'function') ? v : null;
  }
  function play(id) { try { SFX.play(id); } catch (e) {} }
  function num(el, dflt) {
    const v = el ? parseFloat(el.value) : NaN;
    return isFinite(v) ? v : dflt;
  }
  function fmtMul(m) {
    m = +m || 1;
    return (Math.abs(m - Math.round(m)) < .001) ? String(Math.round(m)) : String(+m.toFixed(1));
  }
  function say(t, kind) {
    const el = $('st-code-msg');
    if (!el) return;
    el.textContent = t || '';
    el.classList.remove('ok', 'bad');
    if (kind) el.classList.add(kind);
  }
  function bind(id, fn) {
    const el = $(id);
    if (!el || el.__vsTestHooked) return;
    el.__vsTestHooked = true;
    el.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      fn(ev);
    });
  }

  /* ---------------- 스테이지 선택 코드칸 ---------------- */
  function applyCode() {
    const v = api();
    if (!v) return;
    const inp = $('st-code-in');
    const code = inp ? String(inp.value || '').trim().toLowerCase() : '';
    if (!code) {
      say('코드를 입력해 주세요', 'bad');
      play('ui');
      return;
    }
    if (code === TEST_CODE) {
      v.testSet(true);
      if (inp) { inp.value = TEST_CODE; try { inp.blur(); } catch (e) {} }
      say('🧪 TEST MODE 활성화 — 전투 화면 왼쪽 아래 🧪 TEST', 'ok');
      play('buff');
    } else if (OFF_CODES.indexOf(code) >= 0) {
      v.testSet(false);
      if (inp) { inp.value = ''; try { inp.blur(); } catch (e) {} }
      say('테스트 모드를 껐습니다', 'ok');
      play('ui');
    } else {
      say('코드가 맞지 않습니다 — «test» 를 넣어 보세요', 'bad');
      play('ui');
    }
    sync();
  }

  /* ---------------- 전투 중 패널 ---------------- */
  function bodyOpen() {
    const b = $('vt-body');
    return !!b && !b.classList.contains('hidden');
  }
  function setBody(on) {
    const b = $('vt-body'), t = $('vt-toggle');
    if (b) b.classList.toggle('hidden', !on);
    if (t) {
      t.setAttribute('aria-expanded', on ? 'true' : 'false');
      t.textContent = on ? '🧪 TEST ▾' : '🧪 TEST';
    }
    if (on) {
      const v = api();
      const st = v ? v.testState() : null;
      /* 열 때만 입력칸을 지금 값으로 맞춘다 (타이핑 중에는 건드리지 않는다) */
      const hpIn = $('vt-hp');
      if (st && hpIn && document.activeElement !== hpIn) hpIn.value = String(st.maxHp);
      const dIn = $('vt-dmg');
      if (st && dIn && document.activeElement !== dIn) dIn.value = fmtMul(st.dmgMul);
      refresh();
    }
  }

  function refresh() {
    const v = api();
    if (!v) return;
    const st = v.testState();
    if (!st) return;
    const dEl = $('vt-dmg-now');
    if (dEl) dEl.textContent = '×' + fmtMul(st.dmgMul);
    const hEl = $('vt-hp-now');
    if (hEl) hEl.textContent = st.hp + ' / ' + st.maxHp;
    const wEl = $('vt-wave-now');
    if (wEl) wEl.textContent = String(st.wave) + ' / 30';
    document.querySelectorAll('.vt-p[data-mul]').forEach(function (el) {
      el.classList.toggle('on', Math.abs(+el.dataset.mul - st.dmgMul) < .001);
    });
    document.querySelectorAll('.vt-p[data-wave]').forEach(function (el) {
      el.classList.toggle('on', +el.dataset.wave === st.wave);
    });
    const cEl = $('vt-coin');
    if (cEl) {
      cEl.classList.toggle('on', !!st.coinInf);
      cEl.textContent = '🪙 코인 무한 ' + (st.coinInf ? '∞ ON' : 'OFF');
      cEl.setAttribute('aria-pressed', st.coinInf ? 'true' : 'false');
    }
  }

  /* 화면을 지금 상태에 맞춘다 — 스테이지 선택 배지 · 전투 패널 표시 */
  function sync() {
    const v = api();
    if (!v) return;
    const on = v.testOn();
    const badge = $('st-test-badge');
    if (badge) badge.classList.toggle('hidden', !on);
    const box = $('vs-test');
    if (!box) return;
    const inBattle = (typeof GS !== 'undefined' && GS && GS.mode === 'survive'
      && GS.screen === 'battle' && typeof v.isOn === 'function' && v.isOn());
    const show = !!(on && inBattle);
    box.classList.toggle('hidden', !show);
    if (!show) setBody(false);
    else if (bodyOpen()) refresh();
  }

  /* ---------------- 연결 ---------------- */
  function hook() {
    const v = api();
    if (!v) return;

    bind('st-code-go', applyCode);
    const inp = $('st-code-in');
    if (inp && !inp.__vsTestHooked) {
      inp.__vsTestHooked = true;
      inp.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.keyCode === 13) {
          ev.preventDefault();
          applyCode();
        }
      });
      /* 코드칸을 누르는 동안 캐릭터가 움직이지 않게 (전투 화면에서는 안 뜬다) */
      inp.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
    }

    const tog = $('vt-toggle');
    if (tog && !tog.__vsTestHooked) {
      tog.__vsTestHooked = true;
      tog.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        setBody(!bodyOpen());
        play('ui');
      });
    }

    bind('vt-off', function () {
      v.testSet(false);
      setBody(false);
      sync();
      play('ui');
    });

    /* 대미지 */
    bind('vt-dmg-go', function () {
      v.testSetDmg(num($('vt-dmg'), 10));
      play('select');
      refresh();
    });
    document.querySelectorAll('.vt-p[data-mul]').forEach(function (el) {
      if (el.__vsTestHooked) return;
      el.__vsTestHooked = true;
      el.addEventListener('click', function (ev) {
        ev.preventDefault();
        const m = +el.dataset.mul || 1;
        const dIn = $('vt-dmg');
        if (dIn) dIn.value = String(m);
        v.testSetDmg(m);
        play('select');
        refresh();
      });
    });

    /* 체력 */
    bind('vt-hp-go', function () {
      v.testSetHp(num($('vt-hp'), v.testState().maxHp), null);
      play('select');
      refresh();
    });
    bind('vt-max-go', function () {
      const m = num($('vt-hp'), 1000);
      v.testSetHp(null, m);
      v.testSetHp(m, null);
      play('select');
      refresh();
    });
    bind('vt-hp-full', function () { v.testHeal(); play('buff'); refresh(); });
    bind('vt-hp-god', function () { v.testGodHp(); play('buff'); refresh(); });

    /* 웨이브 */
    bind('vt-wave-next', function () {
      v.testNextWave();
      play('select');
      refresh();
    });
    bind('vt-wave-go', function () {
      v.testWave(num($('vt-wave'), 10));
      play('select');
      refresh();
    });
    document.querySelectorAll('.vt-p[data-wave]').forEach(function (el) {
      if (el.__vsTestHooked) return;
      el.__vsTestHooked = true;
      el.addEventListener('click', function (ev) {
        ev.preventDefault();
        const n = +el.dataset.wave || 1;
        const wIn = $('vt-wave');
        if (wIn) wIn.value = String(n);
        v.testWave(n);
        play('select');
        refresh();
      });
    });

    /* 레벨업 · 코인 무한 */
    bind('vt-lv', function () {
      v.testLevelUp();
      play('buff');
      refresh();
    });
    bind('vt-coin', function () {
      v.testCoinInf();
      play('buff');
      refresh();
    });

    /* Enter 로 숫자칸 적용 */
    [['vt-dmg', 'vt-dmg-go'], ['vt-hp', 'vt-hp-go'], ['vt-wave', 'vt-wave-go']].forEach(function (pair) {
      const el = $(pair[0]);
      if (!el || el.__vsTestHooked) return;
      el.__vsTestHooked = true;
      el.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Enter' && ev.keyCode !== 13) return;
        ev.preventDefault();
        const go = $(pair[1]);
        if (go) go.click();
      });
    });

    sync();
    setInterval(sync, 400);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(hook, 0); });
  else setTimeout(hook, 0);
})();
