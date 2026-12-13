/* ============================================================
   TITLE · SETTINGS · HUD 배치 편집  (사용자 요청 #6630)
   · 시작 화면 : 게임에 들어오면 캐릭터 선택 전에 PLAY / SETTINGS 두 글자 버튼
   · 설정      : 오디오(노래 · 스킬·음성 · 효과음) + 게임플레이(버튼 위치 수정)
   · 편집      : 전투 HUD 버튼(스킬1·스킬2·3번·공격·방어·각성)과 이동 패드를 끌어 옮기고
                 저장하면 1:1 · 연습 더미 · 난투 · 온라인 전투에 그대로 적용된다.
   ※ 기존 조작(드래그 조준 · 아이폰 연타 · 탭 대시)은 건드리지 않는다.
     버튼을 옮길 때는 «위치»만 바꾸고, 눌림 처리는 원래 버튼이 그대로 받는다.
   ============================================================ */
const TITLE = {
  el: {}, on: false,

  init() {
    const $ = id => document.getElementById(id);
    this.el = { scr: $('scr-title'), play: $('btn-play'), set: $('btn-set-title') };
    const p = this.el.play, s = this.el.set;
    if (p) p.addEventListener('click', () => { try { SFX.unlock(); SFX.play('go'); } catch (e) {} this.play(); });
    if (s) s.addEventListener('click', () => { try { SFX.play('ui'); } catch (e) {} SETTINGS.open('audio'); });
    /* 제목 화면에서 Enter / Space 로 바로 플레이 */
    window.addEventListener('keydown', ev => {
      if (!this.on) return;
      if (typeof SETTINGS !== 'undefined' && SETTINGS && SETTINGS.isOpen) return;
      if (typeof HUDEDIT !== 'undefined' && HUDEDIT && HUDEDIT.on) return;
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); this.play(); }
    });
    this.show();
    /* 온라인 UI 가 뒤늦게 선택창을 켜는 경우까지 한 번 더 덮는다 */
    setTimeout(() => { if (this.on) this.show(); }, 120);
  },

  show() {
    const $ = id => document.getElementById(id);
    ['scr-select', 'scr-auth', 'scr-lobby'].forEach(k => {
      const el = $(k);
      if (!el) return;
      el.classList.remove('active');
      el.style.display = 'none';
    });
    const sc = this.el.scr;
    if (sc) { sc.classList.add('active'); sc.style.display = ''; sc.scrollTop = 0; }
    this.on = true;
    GS.screen = 'title';
    /* 시작 화면에서는 전투 HUD·결과창이 떠 있지 않게 */
    const hud = $('hud'), res = $('scr-result');
    if (hud && GS.screen !== 'battle') hud.classList.add('hidden');
    if (res) res.classList.add('hidden');
  },

  hide() {
    const sc = this.el.scr;
    if (sc) { sc.classList.remove('active'); sc.style.display = 'none'; }
    this.on = false;
  },

  /* PLAY — 기존 캐릭터 선택창으로 */
  play() {
    this.hide();
    if (typeof NETUI !== 'undefined' && NETUI && NETUI.show) NETUI.show('scr-select');
    else {
      const sel = document.getElementById('scr-select');
      if (sel) { sel.classList.add('active'); sel.style.display = ''; sel.scrollTop = 0; }
      GS.screen = 'select';
    }
    try { SFX.play('select'); } catch (e) {}
  }
};

/* ============================================================
   SETTINGS — 오디오 · 게임플레이
   ============================================================ */
const SETTINGS = {
  el: {}, tabNow: 'audio', isOpen: false,

  init() {
    const $ = id => document.getElementById(id);
    this.el = {
      sheet: $('scr-settings'), close: $('set-close'),
      tabs: [...document.querySelectorAll('.set-tab')],
      panes: { audio: $('set-audio'), play: $('set-play') },
      ranges: { music: $('vol-music'), voice: $('vol-voice'), sfx: $('vol-sfx') },
      vals: { music: $('val-music'), voice: $('val-voice'), sfx: $('val-sfx') },
      mutes: [...document.querySelectorAll('.smute')],
      hud: $('set-hud'), hudReset: $('set-hud-reset'), hudState: $('set-hud-state')
    };
    const e = this.el;

    /* 여는 곳 — 제목 화면 SETTINGS · 선택창 ⚙ · 전투 HUD ⚙ */
    const gearIds = ['btn-set-select', 'btn-set-battle'];
    gearIds.forEach(id => {
      const b = $(id);
      if (b) b.addEventListener('click', () => { try { SFX.play('ui'); } catch (err) {} this.open('audio'); });
    });

    if (e.close) e.close.addEventListener('click', () => { try { SFX.play('ui'); } catch (err) {} this.close(); });
    if (e.sheet) e.sheet.addEventListener('pointerdown', ev => { if (ev.target === e.sheet) this.close(); });

    e.tabs.forEach(t => t.addEventListener('click', () => {
      try { SFX.play('ui'); } catch (err) {}
      this.setTab(t.dataset.tab);
    }));

    /* 오디오 슬라이더 — 움직이는 즉시 실제 게인에 반영 */
    ['music', 'voice', 'sfx'].forEach(ch => {
      const r = e.ranges[ch];
      if (!r) return;
      const on = () => {
        const v = +r.value;
        AUDIO_MIX.set(ch, v);
        this.paint(ch);
        try { if (ch === 'music') BGM.sync(); } catch (err) {}
        try { if (ch === 'voice') VOICE.play('s2'); } catch (err) {}   /* 미리듣기 — 짧은 외침 */
        try { if (ch === 'sfx') SFX.play('select'); } catch (err) {}
      };
      r.addEventListener('input', on);
      r.addEventListener('change', on);
    });

    /* 켜기/끄기 (음소거) */
    e.mutes.forEach(b => b.addEventListener('click', () => {
      const ch = b.dataset.ch;
      const offKey = 'off' + ch.charAt(0).toUpperCase() + ch.slice(1);
      const next = !AUDIO_MIX.v[offKey];
      AUDIO_MIX.set(offKey, next);
      this.paint(ch);
      try {
        if (ch === 'music') { if (next) BGM.stop(); else BGM.sync(); }
        if (ch === 'sfx' && !next) SFX.play('select');
      } catch (err) {}
    }));

    if (e.hud) e.hud.addEventListener('click', () => { try { SFX.play('ui'); } catch (err) {} HUDEDIT.open(); });
    /* 편집 툴바 — 저장 · 초기화 · 취소 · 선택한 버튼의 크기 슬라이더 */
    const heSave = $('he-save'), heReset = $('he-reset'), heCancel = $('he-cancel');
    if (heSave) heSave.addEventListener('click', () => HUDEDIT.save());
    if (heReset) heReset.addEventListener('click', () => HUDEDIT.reset());
    if (heCancel) heCancel.addEventListener('click', () => HUDEDIT.cancel());
    const heRange = $('he-scale-range');
    if (heRange) {
      const onScale = () => HUDEDIT.setScale(HUDEDIT.sel, (+heRange.value) / 100);
      heRange.addEventListener('input', onScale);
      heRange.addEventListener('change', onScale);
    }
    if (e.hudReset) e.hudReset.addEventListener('click', () => {
      try { SFX.play('ui'); } catch (err) {}
      HUDLAYOUT.clear();
      HUDLAYOUT.apply();
      this.syncState();
      HUDEDIT.toast('버튼을 기본 위치로 되돌렸습니다');
    });

    window.addEventListener('keydown', ev => {
      if (ev.key !== 'Escape') return;
      if (HUDEDIT.on) { HUDEDIT.cancel(); return; }
      if (this.isOpen) this.close();
    });
  },

  openTab(tab) { this.open(tab); },

  open(tab) {
    const e = this.el;
    if (!e.sheet) return;
    this.setTab(tab || this.tabNow || 'audio');
    this.sync();
    e.sheet.classList.remove('hidden');
    this.isOpen = true;
  },

  close() {
    if (this.el.sheet) this.el.sheet.classList.add('hidden');
    this.isOpen = false;
  },

  setTab(k) {
    if (!k) return;
    this.tabNow = k;
    this.el.tabs.forEach(t => t.classList.toggle('on', t.dataset.tab === k));
    Object.keys(this.el.panes).forEach(p => {
      const el = this.el.panes[p];
      if (el) el.classList.toggle('on', p === k);
    });
    if (k === 'play') this.syncState();
  },

  /* 슬라이더 · 버튼 · % 표시를 저장값과 맞춘다 */
  paint(ch) {
    const v = AUDIO_MIX.v[ch];
    const offKey = 'off' + ch.charAt(0).toUpperCase() + ch.slice(1);
    const r = this.el.ranges[ch], val = this.el.vals[ch];
    if (r) { r.value = v; r.style.setProperty('--p', v + '%'); }
    if (val) val.textContent = v + '%';
    const m = this.el.mutes.find(b => b.dataset.ch === ch);
    if (m) {
      const off = !!AUDIO_MIX.v[offKey];
      m.textContent = off ? '꺼짐' : '켜짐';
      m.classList.toggle('off', off);
      m.setAttribute('aria-pressed', off ? 'true' : 'false');
    }
    const row = document.querySelector('.srow[data-ch="' + ch + '"]');
    if (row) row.classList.toggle('muted', !!AUDIO_MIX.v[offKey] || v === 0);
  },

  sync() {
    ['music', 'voice', 'sfx'].forEach(ch => this.paint(ch));
    this.syncState();
  },

  syncState() {
    const el = this.el.hudState;
    if (!el) return;
    el.textContent = HUDLAYOUT.has()
      ? '저장된 배치 적용 중 · 버튼 위치와 크기를 다시 바꿀 수 있습니다'
      : '저장된 배치 없음 · 기본 배치';
  }
};

/* ============================================================
   HUDLAYOUT — 전투 버튼 배치(정규화 좌표) · 크기(scale) 저장 · 적용
   좌표는 «화면 크기 대비 비율(0~1)» 로 저장해서 360×640 · 375×812 · 412×915
   어디서 열어도 같은 자리에 놓인다.
   크기는 버튼 «중심» 기준 배율(0.6~1.6). CSS transform 이라서 버튼이 커지면
   터치 판정 영역과 조준 좌표도 같이 커지고, 작아져도 어긋나지 않는다.
   ============================================================ */
const HUDLAYOUT = (() => {
  const KEY = 'jojo_hud_layout_v1';
  const KEYS = ['s1', 's2', 'ult', 'basic', 'sp', 'guard'];
  const BASE = { s1: '', s2: '', ult: 'ult', basic: 'basic', sp: 'awk', guard: 'guard' };
  const NAME = { s1: '스킬1', s2: '스킬2', ult: '3번', basic: '공격', sp: '각성', guard: '방어' };
  const PAD_DEF = { x: .17, y: .62 };
  const SC_MIN = .6, SC_MAX = 1.6, SC_DEF = 1;
  let data = null;
  let padAt = null;          /* 실제로 놓인 이동 패드 중심(px) */

  /* 저장된 크기 값을 60~160% 로 다듬는다. 없으면 100%(기존 저장 데이터 호환) */
  function scaleOf(s) {
    s = +s;
    if (!isFinite(s) || s <= 0) return SC_DEF;
    return Math.max(SC_MIN, Math.min(SC_MAX, s));
  }

  function btn(k) {
    if (typeof UI === 'undefined' || !UI.el) return null;
    return UI.el[k] || null;
  }

  /* ⚔️ 뱀서류 «특수 능력»(#act-vsp)은 저장 배치의 여섯 버튼(KEYS)에 없는 일곱 번째 버튼이다 (#9963).
     저장 배치를 쓰면 .actions.custom 이 .act 를 position:absolute 로 바꾸는데,
     이 버튼만 left/top 이 없어서 화면 오른쪽 위(×·♪ 버튼 자리)로 튀어 올라갔다.
     그래서 저장 배치를 쓸 때도 «방어» 의 실제 자리에서 계산해 붙인다.
     놓는 자리(#9968)는 사용자가 스크린샷에 하얀 동그라미로 짚은 «방어 왼쪽 · 공격 왼쪽 위 대각선»:
     방어의 왼쪽 변에서 VSP_GAP 만큼 띄우고, 높이는 방어 중심보다 살짝 아래(VSP_DY × 방어 지름). */
  const VSP_GAP = 8;
  const VSP_DY = 0.27;

  /* 저장 배치에서 버튼 k 가 실제로 차지하는 사각형 (apply 의 클램프와 같은 계산) */
  function placedBox(k, W, H) {
    const el = btn(k), it = data && data.items ? data.items[k] : null;
    if (!el || !it) return null;
    const s = scaleOf(it.scale);
    const lw = el.offsetWidth || 60, lh = el.offsetHeight || 60;
    const w = lw * s, h = lh * s;
    const cx = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, it.x * W));
    const cy = Math.max(h / 2 + 4, Math.min(H - h / 2 - 4, it.y * H));
    return { l: cx - w / 2, t: cy - h / 2, r: cx + w / 2, b: cy + h / 2, cx: cx, cy: cy, w: w, h: h };
  }

  function placeVsp() {
    const vsp = document.getElementById('act-vsp');
    if (!vsp) return;
    /* 저장 배치가 없으면 CSS 그리드(.hud.vs .actions)가 제자리에 놓는다 */
    if (!data) {
      vsp.style.left = ''; vsp.style.top = ''; vsp.style.removeProperty('--hsc');
      return;
    }
    const W = window.innerWidth, H = window.innerHeight;
    const g = placedBox('guard', W, H);
    if (!g) return;
    /* 특수 버튼 크기 (짧은 화면은 CSS 가 52px 로 줄인다) */
    const short = H <= 700;
    const lw = vsp.offsetWidth || (short ? 52 : 60);
    const lh = vsp.offsetHeight || (short ? 52 : 60);
    /* 이 자리에 놓으면 안 되는 것 — 나머지 버튼 전부(둥근 버튼이라 «원»으로) + 위쪽 HUD 띠(×·♪·설정) · 이동 패드 */
    const avoid = [];
    const asCircle = b => ({ cx: b.cx, cy: b.cy, r: Math.min(b.w, b.h) / 2, circ: true });
    /* 방어도 피한다 — 화면 왼쪽 끝에 바짝 붙여 두었을 때 후보가 방어 위로 밀려 들어가지 않게 */
    avoid.push(asCircle(g));
    ['s1', 's2', 'ult', 'basic', 'sp'].forEach(k => {
      const el = btn(k);
      /* 뱀서류에서 감춘 스킬·각성 버튼은 화면에 없으니 피하지 않는다 (#9842) */
      if (!el || getComputedStyle(el).display === 'none') return;
      const b = placedBox(k, W, H);
      if (b) avoid.push(asCircle(b));
    });
    const top = document.querySelector('#hud .topbar');
    if (top) {
      const r = top.getBoundingClientRect();
      if (r.height > 0) avoid.push({ l: 0, t: 0, r: W, b: r.bottom, circ: false });
    }
    /* 이동 패드(조이스틱) 자리 — 저장 배치에서 패드를 옮겨 두었으면 그 위에 버튼을 놓지 않는다 */
    if (data.pad) {
      const pe = document.getElementById('stick-pad');
      const pr = ((pe && pe.offsetWidth) ? pe.offsetWidth / 2 : 59) * scaleOf(data.pad.scale);
      avoid.push({ l: data.pad.x * W - pr, t: data.pad.y * H - pr,
                   r: data.pad.x * W + pr, b: data.pad.y * H + pr, circ: true,
                   cx: data.pad.x * W, cy: data.pad.y * H, r: pr });
    }
    /* 반지름 vr 인 특수 버튼을 (cx,cy) 에 놓을 때 겹치는가 —
       버튼은 둥글어서 사각형 모서리끼리 스치는 건 겹침이 아니다(사진에서도 그렇게 놓여 있다) */
    const vr = Math.min(lw, lh) / 2;
    const blocked = (cx, cy) => avoid.some(a => a.circ
      ? Math.hypot(cx - a.cx, cy - a.cy) < vr + a.r - 0.5
      : !(cx + vr <= a.l || cx - vr >= a.r || cy + vr <= a.t || cy - vr >= a.b));
    /* 후보: 방어 왼쪽(공격 왼쪽 위 대각선 · 흰 동그라미 자리) → 방어 위 → 방어 아래 → 방어 왼쪽 위 */
    const dy = Math.round(g.h * VSP_DY);
    const cands = [
      { cx: g.l - VSP_GAP - lw / 2, cy: g.cy + dy },
      { cx: g.cx, cy: g.t - VSP_GAP - lh / 2 },
      { cx: g.cx, cy: g.b + VSP_GAP + lh / 2 },
      { cx: g.l - VSP_GAP - lw / 2, cy: g.t - VSP_GAP - lh / 2 }
    ];
    let pick = null;
    for (const c of cands) {
      const cx = Math.max(lw / 2 + 4, Math.min(W - lw / 2 - 4, c.cx));
      const cy = Math.max(lh / 2 + 4, Math.min(H - lh / 2 - 4, c.cy));
      if (!pick) pick = { cx: cx, cy: cy };          /* 다 막혀도 방어 왼쪽(흰 동그라미 자리)이 기본 */
      if (!blocked(cx, cy)) { pick = { cx: cx, cy: cy }; break; }
    }
    vsp.style.left = (pick.cx - lw / 2).toFixed(1) + 'px';
    vsp.style.top = (pick.cy - lh / 2).toFixed(1) + 'px';
    vsp.style.removeProperty('--hsc');
  }

  function load() {
    data = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const o = JSON.parse(raw);
        if (o && o.items && KEYS.every(k => o.items[k] && isFinite(o.items[k].x) && isFinite(o.items[k].y))) {
          data = { v: 2, items: {}, pad: o.pad && isFinite(o.pad.x) && isFinite(o.pad.y)
            ? { x: +o.pad.x, y: +o.pad.y, scale: scaleOf(o.pad.scale) } : null };
          KEYS.forEach(k => {
            data.items[k] = { x: +o.items[k].x, y: +o.items[k].y, scale: scaleOf(o.items[k].scale) };
          });
        }
      }
    } catch (e) { data = null; }
    return data;
  }

  function persist(d) {
    data = d;
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
  }

  function clear() {
    data = null;
    try { localStorage.removeItem(KEY); } catch (e) {}
    reset();
    if (typeof SETTINGS !== 'undefined' && SETTINGS) SETTINGS.syncState();
  }

  const has = () => !!data;

  /* 저장된 배치·크기를 실제 버튼에 입힌다 */
  function apply() {
    const row = document.getElementById('act-row');
    const padEl = document.getElementById('stick-pad');
    if (!row) return;
    if (!data) { reset(); return; }
    row.classList.add('custom');
    const W = window.innerWidth, H = window.innerHeight;
    for (const k of KEYS) {
      const el = btn(k);
      if (!el) continue;
      const it = data.items[k];
      const s = scaleOf(it.scale);
      el.style.setProperty('--hsc', s);
      const lw = el.offsetWidth || 60, lh = el.offsetHeight || 60;
      const w = lw * s, h = lh * s;          /* 화면에 보이는(확대된) 크기 */
      let cx = it.x * W, cy = it.y * H;
      cx = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, cx));
      cy = Math.max(h / 2 + 4, Math.min(H - h / 2 - 4, cy));
      el.style.left = (cx - lw / 2).toFixed(1) + 'px';
      el.style.top = (cy - lh / 2).toFixed(1) + 'px';
    }
    placeVsp();
    if (padEl) {
      if (data.pad) {
        const s = scaleOf(data.pad.scale);
        padEl.classList.remove('hidden');
        padEl.style.setProperty('--hsc', s);
        const pw = (padEl.offsetWidth || 118) * s;
        let cx = data.pad.x * W, cy = data.pad.y * H;
        cx = Math.max(pw / 2, Math.min(W - pw / 2, cx));
        cy = Math.max(pw / 2, Math.min(H - pw / 2, cy));
        padEl.style.left = cx.toFixed(1) + 'px';
        padEl.style.top = cy.toFixed(1) + 'px';
        padAt = { x: cx, y: cy };
      } else { padEl.classList.add('hidden'); padAt = null; }
    }
  }

  /* CSS 기본 배치로 되돌린다 (크기도 100%) */
  function reset() {
    const row = document.getElementById('act-row');
    if (row) row.classList.remove('custom');
    for (const k of KEYS) {
      const el = btn(k);
      if (!el) continue;
      el.style.left = '';
      el.style.top = '';
      el.style.removeProperty('--hsc');
    }
    const vsp = document.getElementById('act-vsp');
    if (vsp) {
      vsp.style.left = '';
      vsp.style.top = '';
      vsp.style.removeProperty('--hsc');
    }
    const padEl = document.getElementById('stick-pad');
    if (padEl) {
      padEl.classList.add('hidden');
      padEl.style.left = '';
      padEl.style.top = '';
      padEl.style.removeProperty('--hsc');
    }
    padAt = null;
  }

  /* 이동 패드 — 지금 화면에서의 중심 좌표(px)
     r  : 화면에 보이는 반지름(손가락 판정용, 크기 배율 포함)
     r0 : 배율 전 반지름(패드 안 손잡이가 움직일 거리 계산용) */
  function padBox() {
    if (!data || !data.pad) return null;
    const el = document.getElementById('stick-pad');
    const s = scaleOf(data.pad.scale);
    const r0 = (el && el.offsetWidth) ? el.offsetWidth / 2 : 59;
    const at = padAt || { x: data.pad.x * window.innerWidth, y: data.pad.y * window.innerHeight };
    return { x: at.x, y: at.y, r: r0 * s, r0, s };
  }

  /* 손가락이 패드 안에서 시작했나 — 그러면 패드 중심 기준으로 이동한다 */
  function padHit(x, y) {
    const p = padBox();
    if (!p) return null;
    const d = Math.hypot(x - p.x, y - p.y);
    return d <= p.r * 1.55 ? p : null;
  }

  /* 패드 손잡이를 입력에 맞춰 움직인다 (전투 중 시각 피드백) */
  function syncPad() {
    const p = padBox();
    if (!p) return;
    const el = document.getElementById('stick-pad');
    if (!el || el.classList.contains('hidden')) return;
    const knob = el.querySelector('.spk');
    if (!knob) return;
    const R = (p.r0 || p.r) * .78;      /* 손잡이는 배율이 곱해지기 전 좌표로 움직인다 */
    const dx = (INPUT.x || 0) * R, dy = (INPUT.y || 0) * R;
    knob.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
    el.classList.toggle('live', !!(INPUT.active && (INPUT.x || INPUT.y)));
  }

  function snapshot() { return data ? JSON.parse(JSON.stringify(data)) : null; }

  return {
    KEY, KEYS, BASE, NAME, PAD_DEF, SC_MIN, SC_MAX,
    load, persist, clear, apply, reset, has, padBox, padHit, syncPad, snapshot,
    clampScale: scaleOf,
    get data() { return data; },
    btnExists: k => !!btn(k)
  };
})();

/* ============================================================
   HUDEDIT — 버튼 위치·크기 편집 화면
   · 실제 전투 화면 위에 HUD 버튼들이 그대로 놓이고, 끌어서 옮긴다
   · 버튼을 탭하거나 끌면 그 버튼이 선택되고, 위 툴바의 슬라이더(60~160%)로
     크기를 바로 바꾼다
   · 저장 → localStorage, 초기화 → 기본 위치·100% 크기, 취소 → 열기 전 상태로
   ============================================================ */
const HUDEDIT = {
  on: false, items: {}, scales: {}, pad: null, padScale: 1,
  defaults: null, prev: null, sel: 'basic', _t: 0,

  open() {
    const $ = id => document.getElementById(id);
    const overlay = $('hud-edit');
    if (!overlay) return;
    SETTINGS.close();
    this.prev = HUDLAYOUT.snapshot();
    this.defaults = this.measureDefaults();
    this.build();
    overlay.classList.remove('hidden');
    document.body.classList.add('hud-editing');
    this.on = true;
    /* 슬라이더가 바로 보이게 하나를 선택해 둔다 — 마지막으로 만진 버튼, 없으면 공격 */
    const first = (this.sel && this.items[this.sel]) ? this.sel : (this.items.basic ? 'basic' : Object.keys(this.items)[0]);
    this.select(first);
    try { SFX.play('ui'); } catch (e) {}
  },

  /* 기본(CSS) 배치에서 각 버튼의 중심을 잰다 — HUD 가 숨어 있어도 잰다 */
  measureDefaults() {
    const hud = document.getElementById('hud');
    const row = document.getElementById('act-row');
    const wasHidden = !!(hud && hud.classList.contains('hidden'));
    const wasCustom = !!(row && row.classList.contains('custom'));
    const inline = [];
    /* 저장된 크기가 잰 값을 흐리지 않게 잠시 100% 로 되돌려 놓는다 */
    HUDLAYOUT.KEYS.forEach(k => {
      const el = HUDL_EL(k);
      if (el) inline.push([el, el.style.left, el.style.top, el.style.getPropertyValue('--hsc')]);
    });
    if (wasCustom) {
      row.classList.remove('custom');
      inline.forEach(([el]) => { el.style.left = ''; el.style.top = ''; el.style.removeProperty('--hsc'); });
    }
    if (wasHidden && hud) { hud.classList.remove('hidden'); hud.style.visibility = 'hidden'; }
    const W = window.innerWidth, H = window.innerHeight;
    const out = {};
    HUDLAYOUT.KEYS.forEach(k => {
      const el = HUDL_EL(k);
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return;
      out[k] = { x: (r.left + r.width / 2) / W, y: (r.top + r.height / 2) / H, w: r.width, h: r.height };
    });
    if (wasHidden && hud) { hud.classList.add('hidden'); hud.style.visibility = ''; }
    if (wasCustom) row.classList.add('custom');
    inline.forEach(([el, l, t, sc]) => {
      el.style.left = l; el.style.top = t;
      if (sc) el.style.setProperty('--hsc', sc);
    });
    return out;
  },

  build() {
    const wrap = document.getElementById('he-items');
    if (!wrap) return;
    wrap.innerHTML = '';
    this.items = {};
    this.scales = {};
    const W = window.innerWidth, H = window.innerHeight;
    const saved = HUDLAYOUT.data;
    HUDLAYOUT.KEYS.forEach(k => {
      const src = HUDL_EL(k);
      if (!src) return;
      const c = src.cloneNode(true);
      c.removeAttribute('id');
      c.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
      c.className = 'act ' + HUDLAYOUT.BASE[k] + ' he-item';
      c.dataset.key = k;
      c.setAttribute('role', 'button');
      c.setAttribute('aria-label', HUDLAYOUT.NAME[k] + ' 위치·크기');
      const badge = document.createElement('span');
      badge.className = 'he-lbl';
      badge.textContent = HUDLAYOUT.NAME[k];
      c.appendChild(badge);
      wrap.appendChild(c);
      const s = HUDLAYOUT.clampScale((saved && saved.items[k]) ? saved.items[k].scale : 1);
      this.scales[k] = s;
      c.style.setProperty('--hsc', s);
      const pos = (saved && saved.items[k]) ? saved.items[k] : (this.defaults[k] || { x: .8, y: .8 });
      this.place(c, pos.x * W, pos.y * H, s);
      this.items[k] = c;
      this.drag(c, k);
    });

    /* 이동 패드 */
    const pad = document.createElement('div');
    pad.className = 'he-pad';
    pad.innerHTML = '<span class="he-pad-base"></span><span class="he-pad-knob"></span><span class="he-lbl">이동 패드</span>';
    wrap.appendChild(pad);
    this.padScale = HUDLAYOUT.clampScale((saved && saved.pad) ? saved.pad.scale : 1);
    pad.style.setProperty('--hsc', this.padScale);
    const p = (saved && saved.pad) ? saved.pad : HUDLAYOUT.PAD_DEF;
    this.place(pad, p.x * W, p.y * H, this.padScale);
    this.pad = pad;
    this.drag(pad, 'pad');
  },

  /* (cx,cy) 를 중심으로 놓되, 키운 크기까지 포함해 화면 밖으로 나가지 않게 한다 */
  place(el, cx, cy, s) {
    if (!el) return;
    s = s || 1;
    const lw = el.offsetWidth || 60, lh = el.offsetHeight || 60;
    const w = lw * s, h = lh * s;
    cx = Math.max(w / 2 + 4, Math.min(window.innerWidth - w / 2 - 4, cx));
    cy = Math.max(h / 2 + 4, Math.min(window.innerHeight - h / 2 - 4, cy));
    el.style.left = (cx - lw / 2).toFixed(1) + 'px';
    el.style.top = (cy - lh / 2).toFixed(1) + 'px';
  },

  drag(el, key) {
    let pid = null, dx = 0, dy = 0;
    const sc = () => {
      const v = parseFloat(el.style.getPropertyValue('--hsc'));
      return (isFinite(v) && v > 0) ? v : 1;
    };
    el.addEventListener('pointerdown', ev => {
      ev.preventDefault();
      ev.stopPropagation();
      this.select(key);          /* 탭해도 선택된다 — 툴바 슬라이더가 이 버튼으로 */
      pid = ev.pointerId;
      try { el.setPointerCapture(pid); } catch (e) {}
      const r = el.getBoundingClientRect();
      dx = ev.clientX - (r.left + r.width / 2);
      dy = ev.clientY - (r.top + r.height / 2);
      el.classList.add('dragging');
      try { SFX.play('ui'); } catch (e) {}
    });
    el.addEventListener('pointermove', ev => {
      if (pid === null || ev.pointerId !== pid) return;
      ev.preventDefault();
      this.place(el, ev.clientX - dx, ev.clientY - dy, sc());
    });
    const end = () => { if (pid !== null) { pid = null; el.classList.remove('dragging'); } };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);
    el.addEventListener('contextmenu', e => e.preventDefault());
  },

  /* 선택 — 하이라이트 + 툴바(크기 슬라이더)를 이 버튼으로 바꿔 준다 */
  select(key) {
    if (!key) return;
    const el = key === 'pad' ? this.pad : this.items[key];
    if (!el) return;
    this.sel = key;
    Object.keys(this.items).forEach(k => this.items[k].classList.toggle('sel', k === key));
    if (this.pad) this.pad.classList.toggle('sel', key === 'pad');
    this.paintScale();
  },

  scaleOfKey(k) {
    if (k === 'pad') return this.padScale || 1;
    return this.scales[k] || 1;
  },

  /* 슬라이더 → 선택한 버튼 크기 (실시간) */
  setScale(key, s) {
    const k = key || this.sel;
    const el = k === 'pad' ? this.pad : this.items[k];
    if (!el) return;
    s = HUDLAYOUT.clampScale(s);
    if (k === 'pad') this.padScale = s; else this.scales[k] = s;
    el.style.setProperty('--hsc', s);
    /* 중심은 그대로 두고, 화면 밖으로 나가면 안쪽으로 밀어 넣는다 */
    const r = el.getBoundingClientRect();
    this.place(el, r.left + r.width / 2, r.top + r.height / 2, s);
    this.paintScale();
  },

  /* 슬라이더·이름·% 표시를 지금 선택한 버튼에 맞춘다 */
  paintScale() {
    const k = this.sel;
    const pct = Math.round(this.scaleOfKey(k) * 100);
    const nameEl = document.getElementById('he-sel-name');
    const range = document.getElementById('he-scale-range');
    const val = document.getElementById('he-scale-val');
    if (nameEl) nameEl.textContent = k === 'pad' ? '이동 패드' : (HUDLAYOUT.NAME[k] || '버튼');
    if (range) {
      range.value = pct;
      range.style.setProperty('--p', Math.max(0, Math.min(100, pct - 60)) + '%');
    }
    if (val) val.textContent = pct + '%';
  },

  /* 저장 — 지금 화면의 위치와 크기를 담는다 */
  save() {
    if (!this.on) return;
    const W = window.innerWidth, H = window.innerHeight;
    const items = {};
    HUDLAYOUT.KEYS.forEach(k => {
      const el = this.items[k];
      if (!el) return;
      const r = el.getBoundingClientRect();
      items[k] = {
        x: +(((r.left + r.width / 2) / W).toFixed(4)),
        y: +(((r.top + r.height / 2) / H).toFixed(4)),
        scale: +(this.scales[k] || 1).toFixed(3)
      };
    });
    let pad = null;
    if (this.pad) {
      const r = this.pad.getBoundingClientRect();
      pad = {
        x: +(((r.left + r.width / 2) / W).toFixed(4)),
        y: +(((r.top + r.height / 2) / H).toFixed(4)),
        scale: +(this.padScale || 1).toFixed(3)
      };
    }
    HUDLAYOUT.persist({ v: 2, items, pad });
    HUDLAYOUT.apply();
    this.close();
    SETTINGS.syncState();
    this.toast('버튼 위치·크기를 저장했습니다 — 전투에 그대로 적용됩니다');
  },

  /* 초기화 — 위치와 크기 모두 기본값(100%)으로 (저장된 배치도 지운다) */
  reset() {
    if (!this.on) return;
    HUDLAYOUT.clear();
    const W = window.innerWidth, H = window.innerHeight;
    HUDLAYOUT.KEYS.forEach(k => {
      const el = this.items[k];
      if (!el) return;
      this.scales[k] = 1;
      el.style.setProperty('--hsc', 1);
      const d = this.defaults[k];
      if (d) this.place(el, d.x * W, d.y * H, 1);
    });
    this.padScale = 1;
    if (this.pad) {
      this.pad.style.setProperty('--hsc', 1);
      this.place(this.pad, HUDLAYOUT.PAD_DEF.x * W, HUDLAYOUT.PAD_DEF.y * H, 1);
    }
    this.paintScale();
    try { SFX.play('select'); } catch (e) {}
    this.toast('기본 위치·크기(100%)로 되돌렸습니다 · 저장을 누르면 이대로 적용됩니다');
  },

  /* 취소 — 열기 전 배치로 되돌린다 */
  cancel() {
    if (!this.on) { return; }
    if (this.prev) HUDLAYOUT.persist(this.prev);
    else HUDLAYOUT.clear();
    HUDLAYOUT.apply();
    this.close();
    SETTINGS.syncState();
  },

  close() {
    const overlay = document.getElementById('hud-edit');
    if (overlay) overlay.classList.add('hidden');
    document.body.classList.remove('hud-editing');
    this.on = false;
    this.items = {};
    this.scales = {};
    this.pad = null;
    this.padScale = 1;
    const wrap = document.getElementById('he-items');
    if (wrap) wrap.innerHTML = '';
  },

  toast(msg) {
    const t = document.getElementById('pb-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(this._t);
    this._t = setTimeout(() => t.classList.remove('on'), 2000);
  }
};

/* 편집 화면의 버튼 id → HUD 버튼 요소 */
function HUDL_EL(k) {
  if (typeof UI === 'undefined' || !UI.el) return null;
  return UI.el[k] || null;
}

/* ============================================================
   연결 — 부팅 · 전투 시작/리사이즈 · 조이스틱 패드
   ============================================================ */
(function wireTitleSettings() {
  if (typeof UI === 'undefined') return;

  /* UI.init 이 끝나면 제목·설정을 붙인다 */
  const _init = UI.init;
  UI.init = function () {
    const r = _init.apply(this, arguments);
    try { HUDLAYOUT.load(); } catch (e) {}
    try { TITLE.init(); } catch (e) {}
    try { SETTINGS.init(); } catch (e) {}
    return r;
  };

  /* 전투에 들어갈 때 저장된 배지를 입힌다 (1:1 · 더미 · 난투 · 온라인 공통) */
  const _start = UI.startBattle;
  UI.startBattle = function () {
    const r = _start.apply(this, arguments);
    try { HUDLAYOUT.apply(); } catch (e) {}
    return r;
  };

  /* 화면 크기가 바뀌면 비율대로 다시 놓는다 */
  const _resize = UI.resize;
  UI.resize = function () {
    const r = _resize.apply(this, arguments);
    try { if (HUDLAYOUT.has()) HUDLAYOUT.apply(); } catch (e) {}
    return r;
  };

  /* HUD 갱신 끝에 이동 패드 손잡이도 맞춘다 */
  const _hud = UI.updateHud;
  UI.updateHud = function () {
    const r = _hud.apply(this, arguments);
    try { HUDLAYOUT.syncPad(); } catch (e) {}
    return r;
  };

})();
