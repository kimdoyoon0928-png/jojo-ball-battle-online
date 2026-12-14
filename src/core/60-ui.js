/* ============================================================
   UI — screens, controls, HUD, loop
   ============================================================ */
/* 🎬 캐릭터 상세 시트의 명장면 영상 — assets/ 의 실제 애니 클립
   (빌드 HTML 안에 심지 않고 파일로 두고, Pages 에서 상대 경로로 불러온다) */
const CHAR_CLIPS = {
  jonathan: {
    src: 'assets/jon_awk.mp4', dur: '50초',
    title: '딥 패스 오버드라이브 — 생명 파문의 계승',
    cap: '체페리 「내 궁극의 오의! 죠죠에게 바친다!」 → 딥 패스 오버드라이브. 이어서 죠죠가 생명 파문을 이어받는 장면.'
  },
  zeppeli: {
    src: 'assets/zep_awk.mp4', dur: '25초',
    title: '「그런 불안정한 곳에서 싸울 셈이냐」',
    cap: '달빛 아래에서 디오와 돌가면을 이야기하며 파문 전사로서의 각오를 다지는 장면 — 「그런 불안정한 곳에서 싸울 셈이냐」.'
  }
};

/* ============================================================
   PTR — 지금 화면에 눌려 있는 손가락 추적
   iOS Safari 는 빠른 연타에서 pointerup/pointercancel 을 잃거나 순서를 바꿔 보낸다.
   버튼마다 «이 손가락이 아직 살아 있나» 를 물어볼 수 있게 전역으로 세어 둔다.
   (캡처 단계로 먼저 받아서 버튼 핸들러보다 먼저 갱신된다)
   ============================================================ */
const PTR = { down: new Set() };
(function trackPointers() {
  const add = ev => { PTR.down.add(ev.pointerId); };
  const del = ev => { PTR.down.delete(ev.pointerId); };
  window.addEventListener('pointerdown', add, true);
  window.addEventListener('pointerup', del, true);
  window.addEventListener('pointercancel', del, true);
  /* 앱 전환·화면 잠금 등으로 이벤트가 끊기면 눌림 상태를 비운다 (버튼이 죽지 않게) */
  window.addEventListener('blur', () => { PTR.down.clear(); clearMove(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { PTR.down.clear(); clearMove(); } }, true);
  /* 이동 입력도 함께 푼다 — 키를 누른 채 창을 벗어나면 keyup 이 오지 않아
     캐릭터가 영원히 걸어간다 (#8786) */
  function clearMove() {
    try { INPUT.x = 0; INPUT.y = 0; INPUT.active = false; } catch (e) {}
  }
})();

/* ============================================================
   🎰 MAPSLOT — 배틀 시작 전 슬롯머신 랜덤 맵 룰렛 (#7147)
   · 가운데 릴 창에 맵 미리보기 + 이름이 위아래로 돌다가 당첨 맵에 딱 멈춘다.
   · 오른쪽 빨간 레버가 툭 당겨졌다 올라오고, 멈출 때 «틱-틱-틱-띵!» + 플래시.
     소리는 SFX 로 나므로 «효과음» 볼륨 슬라이더를 그대로 따라간다.
   · 온라인 2P — 방장이 뽑은 mapId 를 게스트도 같은 연출로 거쳐 같은 맵에서 시작한다.
   ============================================================ */
const MAPSLOT = {
  root: null, cv: null, nameEl: null, flashEl: null,
  busy: false, _raf: 0, _timers: [], _cx: null, _w: 0, _h: 0, _dpr: 1,
  _thumbs: null, _thumbKey: '',

  init() {
    const $ = id => document.getElementById(id);
    this.root = $('map-slot');
    if (!this.root) return;
    this.cv = $('ms-cv');
    this.nameEl = $('ms-name');
    this.flashEl = $('ms-flash');
  },

  /* 릴 창의 캔버스를 화면 배율에 맞춰 잡는다 (숨김 상태에서는 크기가 0 이라 표시한 뒤에 부른다) */
  _size() {
    const cv = this.cv;
    if (!cv) return;
    const w = cv.clientWidth || 300, h = cv.clientHeight || 130;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    this._cx = cv.getContext('2d');
    this._w = w; this._h = h; this._dpr = dpr;
    /* 같은 크기면 지난번에 줄여 둔 그림을 그대로 — 룰렛을 여러 번 돌려도 캔버스를 새로 만들지 않는다 */
    const key = w + 'x' + h + 'x' + dpr;
    if (this._thumbKey !== key) {
      this._thumbs = this._buildThumbs(w, h, dpr);
      this._thumbKey = key;
    }
  },

  /* 맵 그림을 릴 크기로 «한 번만» 줄여 둔다 — 매 프레임 큰 원본을 축소해 그리면
     소프트웨어 렌더러(저사양 폰 포함)에서 메모리가 터진다 */
  _buildThumbs(w, h, dpr) {
    const out = {};
    if (typeof MAP_IMG === 'undefined') return out;
    const cw = Math.max(2, Math.round(w * dpr)), ch = Math.max(2, Math.round(h * dpr));
    MAPS.forEach(m => {
      const im = m.img ? MAP_IMG[m.id] : null;
      if (!im || !im.complete || !im.naturalWidth) return;
      const cv = document.createElement('canvas');
      cv.width = cw; cv.height = ch;
      const g = cv.getContext('2d');
      const k = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
      const dw = im.naturalWidth * k, dh = im.naturalHeight * k;
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(im, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      out[m.id] = cv;
    });
    return out;
  },

  /* 릴 한 칸 — 그림(있으면) 꽉 채우고(cover) 아래에 맵 이름 */
  _drawItem(m, y, H) {
    const g = this._cx, W = this._w;
    if (!g) return;
    g.save();
    g.beginPath(); g.rect(0, y, W, H); g.clip();
    const img = (m.img && this._thumbs) ? this._thumbs[m.id] : null;
    if (img) {
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, y, W, H);
    } else {
      const rg = g.createRadialGradient(W / 2, y + H * .4, 4, W / 2, y + H * .4, Math.max(W, H) * .7);
      rg.addColorStop(0, '#3a1957'); rg.addColorStop(1, '#0c0514');
      g.fillStyle = rg; g.fillRect(0, y, W, H);
      g.fillStyle = 'rgba(242,194,48,.52)';
      g.font = `900 ${Math.round(H * .2)}px system-ui,sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('ゴゴゴ', W / 2, y + H * .42);
    }
    /* 이름이 묻히지 않게 아래를 어둡게 */
    const lg = g.createLinearGradient(0, y + H * .42, 0, y + H);
    lg.addColorStop(0, 'rgba(4,2,8,0)');
    lg.addColorStop(1, 'rgba(4,2,8,.86)');
    g.fillStyle = lg; g.fillRect(0, y, W, H);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const nf = Math.round(H * .105);
    g.font = `900 ${nf}px 'Pretendard','Apple SD Gothic Neo','Malgun Gothic',system-ui,sans-serif`;
    g.fillStyle = m.accent || '#f2c230';
    g.fillText(m.name, 9, y + H - 10);
    const nw = g.measureText(m.name).width;
    g.font = `700 ${Math.round(H * .072)}px 'Pretendard',system-ui,sans-serif`;
    /* 이름과 겹치면 설명은 건너뛴다 — 좁은 칸에서 글자가 포개지지 않게 */
    if (9 + nw + 7 + g.measureText(m.sub).width <= W - 8) {
      g.fillStyle = 'rgba(236,222,250,.82)';
      g.fillText(m.sub, 9 + nw + 7, y + H - 11);
    }
    g.restore();
    /* 칸 구분선 */
    g.save();
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, y + H - .5); g.lineTo(W, y + H - .5); g.stroke();
    g.restore();
  },

  /* p = 지금 몇 번째 칸인가 (소수) — 가운데 칸이 정확히 창에 앉는다 */
  _paint(p) {
    const g = this._cx;
    if (!g) return;
    const H = this._h, W = this._w;
    g.setTransform(this._dpr, 0, 0, this._dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const fl = Math.floor(p);
    const frac = p - fl;
    const n = MAPS.length;
    for (let j = -1; j <= 1; j++) {
      const idx = fl + j;
      const y = (j - frac) * H;
      this._drawItem(MAPS[((idx % n) + n) % n], y, H);
    }
  },

  _after(ms, fn) {
    const id = setTimeout(fn, ms);
    this._timers.push(id);
    return id;
  },

  /* spin(mapId, {dur:초, hold:멈춘 뒤 머무는 ms}, done(mapId)) */
  spin(mapId, opts, done) {
    opts = opts || {};
    if (!this.root || this.busy) {
      if (!this.busy) done && done(mapId);       /* 룰렛이 없으면 그냥 시작 */
      return;                                    /* 이미 도는 중이면 한 번만 */
    }
    const dur = Math.max(.6, +opts.dur || 2.0);
    const n = MAPS.length;
    const target = (typeof mapById === 'function')
      ? mapById(mapId)
      : { id: mapId, name: String(mapId), sub: '', accent: '#f2c230', img: '' };
    const tid = MAPS.findIndex(m => m.id === target.id);
    const F = n * 3 + (tid < 0 ? 0 : tid);       /* 세 바퀴 돌고 당첨 칸에 선다 */

    this.busy = true;
    if (this.nameEl) this.nameEl.textContent = '? ? ?';
    this.root.classList.remove('hidden');
    this.root.classList.remove('win');
    this._size();
    this._paint(0);
    /* 화면에 나타난 다음 프레임에 당겨야 transition 이 산다 */
    requestAnimationFrame(() => requestAnimationFrame(() => {
      this.root.classList.add('pull');                 /* 레버 당김 */
      this._after(430, () => this.root.classList.remove('pull'));
      SFX.play('lever');
    }));

    const land = () => {
      const b0 = performance.now();
      const bounce = now => {
        const u = Math.min(1, (now - b0) / 170);
        /* 살짝 튕겼다 돌아온다 — 당첨 칸이 창 안에서 위아래로 한 번 흔들린다 */
        if (u < 1) this.cv.style.transform = `translateY(${(Math.sin(Math.PI * u) * 6).toFixed(2)}px)`;
        if (u < 1) { this._raf = requestAnimationFrame(bounce); return; }
        this.cv.style.transform = '';
        this.root.classList.add('win');
        if (this.nameEl) this.nameEl.textContent = target.name;
        if (this.flashEl) {
          this.flashEl.classList.remove('on');
          void this.flashEl.offsetWidth;
          this.flashEl.classList.add('on');
        }
        SFX.play('slotStop');
        this._after(Math.max(240, +opts.hold || 620), () => {
          this.root.classList.remove('win');
          this.root.classList.add('hidden');
          this.busy = false;
          done && done(target.id);
        });
      };
      this._raf = requestAnimationFrame(bounce);
    };

    const t0 = performance.now();
    let lastIdx = 0;
    const step = now => {
      const t = Math.min(1, (now - t0) / 1000 / dur);
      /* 슬롯 감속 — 처음엔 빠르게, 끝으로 갈수록 한 칸씩 또각 */
      const e = 1 - Math.pow(1 - t, 4.6);
      const p = F * e;
      const k = Math.floor(p);
      if (k !== lastIdx) { lastIdx = k; SFX.play('slotTick'); }
      this._paint(p);
      if (t < 1) this._raf = requestAnimationFrame(step);
      else land();
    };
    this._raf = requestAnimationFrame(step);
  },
};

  /* ------------------------------------------------------------
     스킬 버튼 입력 정리 (#9216 «스킬 여러 개가 한 번에 눌리는 버그»)
     · GATE — 스킬 버튼(1·2·3번·각성)은 «한 번에 하나» 만. 손가락이 구르거나
       두 손가락이 거의 동시에 닿아 두 버튼이 모두 pointerdown 을 받아도,
       130ms 안에 두 번째로 들어온 다른 스킬은 무시한다.
       (👊 평타·🛡 방어는 여기에 넣지 않는다 — 스킬과 동시에 눌러도 된다)
     · NEAREST — 버튼을 키우면(설정 → 버튼 크기) 겹치는 자리가 생긴다. 그때
       화면에 «더 가까운» 버튼이 있으면 그 버튼의 눌림으로 넘긴다 —
       겹친 자리를 눌렀을 때 엉뚱한 스킬이 나가지 않게.
     ------------------------------------------------------------ */
  const PRESS = { t: 0, slot: null };
  const SKILL_SLOTS = { s1: 1, s2: 1, ult: 1, sp: 1 };
  function pressGate(slot, now) {
    if (!SKILL_SLOTS[slot]) return true;                 /* 평타·방어는 통과 */
    if (PRESS.slot && PRESS.slot !== slot && now - PRESS.t < 130) return false;
    PRESS.t = now; PRESS.slot = slot;
    return true;
  }
  /* (x,y) 에서 «가장 가까운» 다른 스킬 버튼 — 그 버튼의 원 안에 들어 있을 때만.
     겹친 자리를 눌렀을 때 «화면에서 더 가까운» 버튼 하나만 받게 하려고 쓴다. */
  function nearestAct(ui, x, y, except) {
    let best = null, bd = Infinity;
    const list = [ui.el.s1, ui.el.s2, ui.el.ult, ui.el.basic];
    for (const el of list) {
      if (!el || el === except || !el.__press) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) continue;
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const rad = Math.min(r.width, r.height) / 2;
      const d = Math.hypot(x - cx, y - cy);
      if (d > rad) continue;                             /* 그 원 밖이면 후보 아님 */
      if (d < bd) { bd = d; best = el; }
    }
    return best ? { el: best, d: bd } : null;
  }
  /* 이 버튼의 중심까지의 거리 */
  function actDist(el, x, y) {
    const r = el.getBoundingClientRect();
    return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
  }

const UI = {
  el: {},
  emyEls: [],
  teamChips: [],
  team: null,
  tsSlot: 0,
  opp: null,
  _bt: 0,
  oppId: null,

  init() {
    const $ = id => document.getElementById(id);
    this.el = {
      select: $('scr-select'), grid: $('char-grid'), detail: $('detail'),
      modeRow: $('mode-row'), oppWrap: $('opp-wrap'), startBtn: $('btn-start'),
      autoCheck: $('auto-check'), talkCheck: $('talk-check'),
      hud: $('hud'), hudAv: $('hud-av'), hudName: $('hud-name'), hudHp: $('hud-hp'),
      hudHpText: $('hud-hptext'), hudTime: $('hud-time'), hudEnemies: $('hud-enemies'),
      hudRounds: $('hud-rounds'), rdMe: $('rd-me'), rdOp: $('rd-op'),
      hudTeams: $('hud-teams'), htBlue: $('ht-blue'), htRed: $('ht-red'), htB: $('ht-b'), htR: $('ht-r'),
      teamSetup: $('team-setup'), tsBlue: $('ts-blue'), tsRed: $('ts-red'), tsPick: $('ts-pick'),
      stick: $('stick'), stickBase: document.querySelector('.stick-base'),
      stickKnob: document.querySelector('.stick-knob'),
      banner: $('banner'), hint: $('hint'), result: $('scr-result'), resTitle: $('res-title'),
      resSub: $('res-sub'), resRanks: $('res-ranks'), resQuote: $('res-quote'),
      btnAuto: $('btn-auto'), btnSound: $('btn-sound'), btnQuit: $('btn-quit'), btnTalk: $('btn-talk'),
      btnRematch: $('btn-rematch'), btnToSelect: $('btn-toselect'),
      s1: $('act-s1'), s2: $('act-s2'), ult: $('act-ult'), guard: $('act-guard'), basic: $('act-basic'), sp: $('act-sp'),
      vsp: $('act-vsp'),
      m1pips: [...document.querySelectorAll('#act-basic .m1pip b')],
      hudGuard: $('hud-guard'), gdWrap: document.querySelector('.gdwrap'),
      awkRow: $('hud-awk'), awkBar: $('hud-awk-bar'), awkTxt: $('hud-awk-txt'),
      oppCard: $('hud-opp'), oppAv: $('opp-av'), oppName: $('opp-name'),
      oppHp: $('opp-hp'), oppHpText: $('opp-hptext'), oppGuard: $('opp-guard'),
      oppGdWrap: $('opp-gdwrap'), oppAwk: $('opp-awk'), oppAwkBar: $('opp-awk-bar'),
      oppAwkTxt: $('opp-awk-txt'),
      dpPanel: $('dummy-panel'), dpMode: $('dp-mode'), dpStat: $('dp-stat'), dpReset: $('dp-reset'), dpAwk: $('dp-awk'),
      dpBtns: [...document.querySelectorAll('.dp-mode')]
    };
    GS.cv = document.getElementById('cv');
    GS.ctx = GS.cv.getContext('2d');
    try { MAPSLOT.init(); } catch (e) {}      /* 🎰 맵 룰렛 (#7147) */

    this.buildSelect();
    this.bind();
    this.resize();
    // 말풍선 설정 복원 (기본 켜짐)
    try { if (localStorage.getItem('jojo_bubbles') === '0') GS.bubbles = false; } catch (e) {}
    this.syncTalk();
    // 첫 터치/클릭에서 오디오를 확실히 깨운다
    const unlock = () => SFX.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true, passive: true });
    window.addEventListener('click', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    window.addEventListener('resize', () => this.resize());
    if (window.visualViewport) window.visualViewport.addEventListener('resize', () => this.resize());

    GS.lastT = performance.now();
    requestAnimationFrame(t => this.loop(t));
  },

  /* ---------------- select screen ---------------- */
  buildSelect() {
    const grid = this.el.grid;
    grid.innerHTML = '';
    /* 1부 화면은 1부 로스터 6인(전원 해금 · 타커스는 «미완성» 배지)만 보여 준다.
       3·4·5부 캐릭터는 부를 골랐을 때 P345 가 따로 그린다. */
    const roster = (typeof PART1_CHARS === 'function') ? PART1_CHARS() : CHARS;
    roster.forEach(c => {
      const btn = document.createElement('button');
      const locked = (typeof isUnlocked === 'function') && !isUnlocked(c.id);
      const wip = (typeof isWipChar === 'function') && isWipChar(c.id);
      btn.className = 'card' + (locked ? ' locked' : '') + (wip ? ' wip' : '');
      btn.dataset.id = c.id;
      btn.style.setProperty('--c', c.color);
      btn.title = locked ? c.name + ' — 잠김' : (wip ? c.name + ' — 미완성' : c.name);
      btn.innerHTML =
        `<span class="rolechip">${c.role}</span>` +
        `<span class="ring"><img alt="${c.name}" src="${AVATARS[c.id]}">${wip ? `<i class="wipbadge">${WIP_TEXT}</i>` : ''}</span>` +
        `<span class="nm">${c.short || c.name}</span><span class="tt">${c.title}</span>` +
        (locked ? `<span class="lockbadge">🔒</span><span class="locklb">잠김</span>` : '');
      if (locked) {
        btn.disabled = true;
        btn.setAttribute('aria-disabled', 'true');
      } else {
        btn.addEventListener('click', () => { SFX.play('select'); this.selectChar(c.id); });
      }
      grid.appendChild(btn);
    });
    this.syncModeLabels();
    this.selectChar((typeof isUnlocked === 'function' && !isUnlocked(GS.playerId)) ? 'jonathan' : GS.playerId);
  },

  /* 해금된 캐릭터 수에 맞춰 난투 버튼 설명을 바꿔 준다 */
  syncModeLabels() {
    const n = (typeof UNLOCKED_CHARS === 'function') ? UNLOCKED_CHARS().length : CHARS.length;
    const fa = document.querySelector('.mode-btn[data-mode="ffa"]');
    if (fa) {
      const b = fa.querySelector('b'), s = fa.querySelector('span');
      if (b) b.textContent = n + '인 난투';
      if (s) s.textContent = '해금 로스터 배틀로얄 · 최후의 1인';
    }
    const fb = document.querySelector('.mode-btn[data-mode="ffa12"]');
    if (fb) {
      const b = fb.querySelector('b'), s = fb.querySelector('span');
      if (b) b.textContent = n + '인 대난투';
      if (s) s.textContent = '해금된 캐릭터 전원 참전';
    }
  },

  /* 캐릭터 상세 카드 HTML — 1부 화면과 3·4·5부 화면이 같은 모양을 쓴다 */
  detailMarkup(id) {
    const c = CHAR_BY_ID[id];
    if (!c) return '';
    const wip = (typeof isWipChar === 'function') && isWipChar(c.id);
    return `
      <div class="d-head">
         <div class="d-face"><img alt="${c.name}" src="${AVATARS[c.id]}"></div>
         <div class="d-id">
           <h3 class="d-name">${c.name}<small>${c.en}</small></h3>
           ${wip ? `<span class="dwip">${WIP_TEXT}</span>` : ''}
           <p class="d-quote">${c.quote}</p>
         </div>
       </div>
       <div class="stats">
         ${Object.keys(c.stats).map(k =>
           `<div class="stat"><b>${k}</b><div class="bar"><i style="width:${c.stats[k] * 20}%"></i></div></div>`).join('')}
       </div>
       ${CHAR_CLIPS[c.id] ? `
       <div class="d-clip">
         <div class="d-clip-head"><span>🎬 명장면 · 각성 영상</span><i>${CHAR_CLIPS[c.id].dur}</i></div>
         <video class="d-clip-v" controls playsinline preload="metadata" disablepictureinpicture
                src="${CHAR_CLIPS[c.id].src}" data-clip="${c.id}"></video>
         <p class="d-clip-cap"><b>${CHAR_CLIPS[c.id].title}</b>${CHAR_CLIPS[c.id].cap}</p>
       </div>` : ''}
       <ul class="skills">
         <li class="basicatk"><span class="kk">${basicOf(c.id).ico}</span><span class="tx"><b>${basicOf(c.id).name}<em>기본 공격 · ${basicOf(c.id).cd}초</em></b><p>${basicOf(c.id).kind === 'melee' ? (c.id === 'zeppeli' ? '팔을 고무처럼 늘려 먼 거리까지 뻗는 파문 줌 펀치. 4연타 콤보(1~3타 경직 · 4타 강제 날리기)로 이어진다. 길게 누르고 끌면 방향을 정해 발동한다.' : (c.stand ? '스탠드가 대신 주먹을 내지르는 4연타 콤보(1~3타 경직 · 4타 강제 날리기). 길게 누르고 끌면 방향을 정해 발동한다.' : (c.id === 'joseph2' || c.id === 'joseph3' || c.id === 'joseph4' || c.id === 'caesar' ? '파문을 두른 주먹으로 때리는 4연타 콤보(1~3타 경직 · 4타 강제 날리기). 길게 누르고 끌면 방향을 정해 발동한다.' : (c.id === 'jolyne' ? '스톤 프리의 실·주먹으로 때리는 4연타 콤보(1~3타 경직 · 4타 강제 날리기). 길게 누르고 끌면 방향을 정해 발동한다.' : '전방 가까운 거리를 때리는 짧은 공격. 길게 누르고 끌면 방향을 정해 발동한다.')))) : (c.id === 'dio' ? '흡혈귀의 주먹으로 때리는 4연타 콤보(1~3타 경직 · 4타 강제 날리기). 길게 누르고 끌면 방향을 정해 발동한다.' : '짧은 견제탄을 발사한다. 길게 누르고 끌면 방향을 정해 발동한다.')}</p></span></li>
         ${c.passive ?
           `<li class="passive"><span class="kk">${c.passive.ico}</span><span class="tx"><b>${c.passive.name}<em>패시브</em></b><p>${c.passive.desc}</p></span></li>` : ''}
         <li class="awk"><span class="kk">⚡</span><span class="tx"><b>각성<em>게이지 100% · 20초</em></b><p>싸우면서 게이지가 차오른다. 100%에서 ⚡ 각성을 쓰면 20초 동안 피해 +25% · 이동 +18% · 쿨다운 1.5배. 각성하는 순간 3번 자리가 원래 궁극기로 바뀌고, 각성이 끝나면 다시 3번 스킬로 돌아간다.</p></span></li>
         ${specialOf(c.id) ?
           `<li class="special"><span class="kk">${specialOf(c.id).ico}</span><span class="tx"><b>${specialOf(c.id).name}<em>각성하면 함께 발동 · 각성 20초 동안</em></b><p>${specialOf(c.id).desc}</p></span></li>` : ''}
         ${c.awS1 ?
           `<li class="ult"><span class="kk">${c.awS1.ico}</span><span class="tx"><b>${c.awS1.name}<em>각성 중 1번 · ${c.awS1.cd}초</em></b><p>${c.awS1.desc}</p></span></li>` : ''}
         ${c.awS2 ?
           `<li class="ult"><span class="kk">${c.awS2.ico}</span><span class="tx"><b>${c.awS2.name}<em>각성 중 2번 · ${c.awS2.cd}초</em></b><p>${c.awS2.desc}</p></span></li>` : ''}
         ${c.skills.map(s =>
           `<li><span class="kk">${s.ico}</span><span class="tx"><b>${s.name}<em>${s.k} · ${s.cd}초${s.hold ? ' · 길게 눌러 충전' : ''}</em></b><p>${s.desc}</p></span></li>`).join('')}
         <li class="s3"><span class="kk">${c.s3 ? c.s3.ico : '③'}</span><span class="tx"><b>${c.s3 ? c.s3.name : '3번 스킬'}<em>S3${c.s3 ? ' · ' + c.s3.cd + '초' : ' · 준비중'}</em></b><p>${c.s3 ? c.s3.desc : '각성 전 3번 자리. 이 캐릭터의 3번 스킬은 아직 준비 중이다. ⚡ 각성하면 이 자리가 원래 궁극기로 바뀐다.'}</p>${c.s3 && c.s3.cry ? `<p class="cry">“${c.s3.cry}”</p>` : ''}</span></li>
         <li class="ult"><span class="kk">${c.ult.ico}</span><span class="tx"><b>${c.ult.name}<em>3번 · 각성 후 원래 궁극기 · ${c.ult.tag || '비트다운'} · ${c.ult.cd}초</em></b><p>${c.ult.desc}</p>${c.ult.cry ? `<p class="cry">“${c.ult.cry}”</p>` : ''}</span></li>
       </ul>`;
  },

  selectChar(id) {
    if ((typeof isUnlocked === 'function') && !isUnlocked(id)) return;   // 잠긴 캐릭터는 선택되지 않는다
    GS.playerId = id;
    const c = CHAR_BY_ID[id];
    [...this.el.grid.children].forEach(el => el.classList.toggle('sel', el.dataset.id === id));

    const d = this.el.detail;
    /* 카드를 바꿀 때 이전 카드의 명장면 영상이 계속 재생되지 않게 멈춘다 */
    this.pauseDetailVideos();
    d.style.setProperty('--c', c.color);
    d.innerHTML = this.detailMarkup(id);
    this.buildOpponents();
  },

  /* 각성 컷신 소리를 전투를 나갈 때 함께 끊는다 (디오 각성 궁극기) */
  stopCineVoices() {
    try { DIOCINEVOICE.stopAll(); } catch (e) {}
    try { document.body.classList.remove('dio-cine'); } catch (e) {}
  },

  /* 🎬 상세 시트의 영상을 닫을 때 확실히 멈춘다 (카드 교체·화면 전환에서도 소리가 남지 않게) */
  pauseDetailVideos() {
    ['detail', 'p345-detail'].forEach(id => {
      const d = document.getElementById(id);
      if (!d) return;
      d.querySelectorAll('video').forEach(v => { try { v.pause(); } catch (e) {} });
    });
  },

  buildOpponents() {
    const wrap = this.el.oppWrap;
    if (GS.mode !== '1v1') { wrap.classList.remove('on'); wrap.innerHTML = ''; return; }
    wrap.classList.add('on');
    const roster = (typeof PART1_CHARS === 'function') ? PART1_CHARS() : CHARS;
    const others = roster.filter(c => c.id !== GS.playerId && ((typeof isUnlocked !== 'function') || isUnlocked(c.id)));
    if (!this.oppId || this.oppId === GS.playerId || !others.some(c => c.id === this.oppId)) this.oppId = others[0].id;

    wrap.innerHTML = `<p class="opp-title">상대 선택</p><div class="opp-grid">
      ${others.map(c => `<button class="opp ${c.id === this.oppId ? 'active' : ''}" data-id="${c.id}" style="--c:${c.color}">
          <img alt="${c.name}" src="${AVATARS[c.id]}"><span>${c.short || c.name}</span>` +
          (((typeof isWipChar === 'function') && isWipChar(c.id)) ? `<i class="pwip">${WIP_TEXT}</i>` : '') +
          `</button>`).join('')}
      <button class="opp rand ${this.oppId === 'random' ? 'active' : ''}" data-id="random" style="--c:#f2c230">
        <span class="q">?</span><span>랜덤</span></button>
    </div>`;
    wrap.querySelectorAll('.opp').forEach(el => {
      el.addEventListener('click', () => {
        this.oppId = el.dataset.id;
        SFX.play('ui');
        wrap.querySelectorAll('.opp').forEach(x => x.classList.toggle('active', x === el));
      });
    });
  },

  setMode(mode) {
    GS.mode = mode;
    [...this.el.modeRow.children].forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
    this.buildOpponents();
    this.syncTeamSetup();
    /* 2:2 팀전을 고르면 편성 패널이 화면에 들어오게 */
    if (mode === '2v2' && this.el.teamSetup) {
      try { this.el.teamSetup.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    }
  },

  /* ============ ⚔️ 2:2 팀전 — 자리별 편성 ============
     slots = [BLUE0(나), BLUE1(AI 동료), RED0, RED1] — 기본값은 해금 로스터에서 자동 배정.
     자리를 누르면 아래에 그 자리의 캐릭터 목록이 열리고, 누르면 바로 바뀐다. */
  teamDefault() {
    const pool = ((typeof UNLOCKED_CHARS === 'function') ? UNLOCKED_CHARS() : CHARS).map(c => c.id);
    const okMe = GS.playerId && CHAR_BY_ID[GS.playerId] &&
      !((typeof isUnlocked === 'function') && !isUnlocked(GS.playerId));
    const me = okMe ? GS.playerId : (pool[0] || 'jonathan');
    const rest = pool.filter(id => id !== me);
    const a = rest[0] || me, b = rest[1] || a, c = rest[2] || b;
    return [me, a, b, c];
  },

  /* 자리 캐릭터 이름 — 3~6부는 «3부 죠타로» 처럼 부를 붙여 같은 이름과 구분한다 */
  teamCharName(c) {
    if (!c) return '';
    const p = (typeof PART_OF === 'function') ? PART_OF(c.id) : (c.part || 1);
    return (p === 'special' ? '특별 ' : (p !== 1 ? p + '부 ' : '')) + (c.short || c.name);
  },

  ensureTeam() {
    const ok = id => !!CHAR_BY_ID[id] && !((typeof isUnlocked === 'function') && !isUnlocked(id));
    const def = this.teamDefault();
    if (!this.team || this.team.length !== 4) this.team = def.slice();
    this.team = this.team.map((id, i) => ok(id) ? id : def[i]);
    /* 0번 자리는 언제나 «캐릭터 선택» 에서 고른 내 캐릭터와 같다 */
    this.team[0] = ok(GS.playerId) ? GS.playerId : this.team[0];
    return this.team;
  },

  /* 2:2 편성 — 패널과 자리 목록을 그린다 */
  syncTeamSetup() {
    const box = this.el.teamSetup;
    if (!box) return;
    const on = GS.mode === '2v2';
    box.classList.toggle('hidden', !on);
    if (!on) { if (this.el.tsPick) this.el.tsPick.innerHTML = ''; return; }
    this.ensureTeam();
    if (this.tsSlot > 3) this.tsSlot = 0;
    const mk = (id, slot) => {
      const c = CHAR_BY_ID[id] || CHARS[0];
      return `<button type="button" class="ts-slot${this.tsSlot === slot ? ' sel' : ''}" data-slot="${slot}" style="--c:${c.color}"` +
        ` aria-label="${slot === 0 ? 'BLUE 내 자리' : slot === 1 ? 'BLUE AI 동료' : slot === 2 ? 'RED 적 1' : 'RED 적 2'} — ${c.name}">` +
        (slot === 0 ? '<i class="ts-me">나</i>' : '') +
        `<img alt="${c.name}" src="${AVATARS[c.id] || ''}"><span class="ts-nm">${this.teamCharName(c)}</span></button>`;
    };
    if (this.el.tsBlue) this.el.tsBlue.innerHTML = [0, 1].map(i => mk(this.team[i], i)).join('');
    if (this.el.tsRed) this.el.tsRed.innerHTML = [2, 3].map(i => mk(this.team[i], i)).join('');
    box.querySelectorAll('.ts-slot').forEach(el => el.addEventListener('click', () => {
      SFX.play('ui');
      this.tsSlot = +el.dataset.slot || 0;
      this.syncTeamSetup();
      const pk = this.el.tsPick;
      if (pk) { try { pk.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
    }));
    this.renderTeamPicker();
  },

  /* 고른 자리에 넣을 캐릭터 목록 */
  renderTeamPicker() {
    const pick = this.el.tsPick;
    if (!pick) return;
    if (GS.mode !== '2v2') { pick.innerHTML = ''; return; }
    this.ensureTeam();
    const slot = this.tsSlot | 0;
    /* 자리 캐릭터는 1~6부 해금 로스터 전원에서 고를 수 있다 (1부 화면 그리드와 별개) */
    const roster = ((typeof ALL_CHARS === 'function') ? ALL_CHARS() : CHARS)
      .filter(c => !((typeof isUnlocked === 'function') && !isUnlocked(c.id)));
    const label = slot === 0 ? 'BLUE · 나' : slot === 1 ? 'BLUE · AI 동료' : slot === 2 ? 'RED · 적 1' : 'RED · 적 2';
    pick.innerHTML = `<div class="ts-pick-top"><b>${label} 자리 캐릭터</b>` +
      `<button type="button" id="ts-rand">🎲 자동 배정</button></div><div class="ts-pick-grid">` +
      roster.map(c => `<button type="button" class="ts-p${this.team[slot] === c.id ? ' on' : ''}" data-id="${c.id}" style="--c:${c.color}">` +
        `<img alt="${c.name}" src="${AVATARS[c.id] || ''}"><span>${this.teamCharName(c)}</span>` +
        (((typeof isWipChar === 'function') && isWipChar(c.id)) ? `<i class="pwip">${WIP_TEXT}</i>` : '') + '</button>').join('') +
      '</div>';
    pick.querySelectorAll('.ts-p').forEach(b => b.addEventListener('click', () => {
      this.setTeamChar(slot, b.dataset.id);
    }));
    const rb = pick.querySelector('#ts-rand');
    if (rb) rb.addEventListener('click', () => {
      SFX.play('ui');
      this.team = this.teamDefault();
      this.selectChar(this.team[0]);
      this.syncTeamSetup();
    });
  },

  setTeamChar(slot, id) {
    if (!id || !CHAR_BY_ID[id]) return;
    if ((typeof isUnlocked === 'function') && !isUnlocked(id)) return;
    this.ensureTeam();
    this.team[slot | 0] = id;
    SFX.play('select');
    if ((slot | 0) === 0) {
      this.selectChar(id);            /* 0번 자리 = 내 캐릭터 — 위 캐릭터 선택도 같이 바뀐다 */
      /* selectChar 는 편성 칸을 다시 그리지 않는다 — 0번 자리 카드·목록도 같이 새로 그린다 */
      this.syncTeamSetup();
    } else {
      this.syncTeamSetup();
    }
  },

  syncTeamPicker() { this.renderTeamPicker(); },

  /* ---------------- battle start ----------------
     🎰 배틀 시작 전에 슬롯머신 룰렛이 맵을 뽑는다 (#7147).
       opts.mapId    — 이미 정해진 맵 (온라인 방장이 뽑은 맵 · 게스트가 받은 맵)
       opts.skipRoll — 룰렛 없이 바로 (검증·내부 호출용)
       opts.rollDur  — 룰렛이 도는 시간(초). 연습 더미는 짧게
       opts.onStart  — 전투가 실제로 만들어진 직후 (B) 로 부른다
     판이 넘어가도 맵은 그대로이고, 새 경기(배틀 시작 · 다시 대전)마다 다시 돌린다. */
  startBattle(opts) {
    opts = opts || {};
    if (this._starting) return;                       /* 룰렛이 도는 중 — 한 번만 */
    const begin = id => { this._starting = false; return this._beginBattle(id, opts); };
    if (opts.skipRoll || typeof MAPSLOT === 'undefined' || !MAPSLOT.root) {
      return begin(opts.mapId || GS.mapId || 'normal');
    }
    const mapId = opts.mapId || ((typeof pickMapId === 'function') ? pickMapId() : 'normal');
    const dur = opts.rollDur || (GS.mode === 'dummy' ? .95 : 2.0);
    this._starting = true;
    MAPSLOT.spin(mapId, { dur }, begin);
  },

  _beginBattle(mapId, opts) {
    opts = opts || {};
    /* 뽑힌 맵 — 아레나 배경은 buildArenaBg 가 이 값으로 그린다 */
    GS.mapId = (typeof mapById === 'function') ? mapById(mapId).id : (mapId || 'normal');
    let opp = this.oppId;
    if (!opp || opp === 'random' || ((typeof isUnlocked === 'function') && !isUnlocked(opp))) {
      const others = UNLOCKED_CHARS().filter(c => c.id !== GS.playerId);
      opp = others[Math.floor(Math.random() * others.length)].id;
    }
    GS.auto = this.el.autoCheck.checked;
    INPUT.guard = false;
    AIM.active = false; AIM.dir = null; AIM.pid = null; AIM.slot = null;
    this.el.select.classList.remove('active');
    this.el.select.style.display = 'none';
    this.el.result.classList.add('hidden');
    this.el.hud.classList.remove('hidden');

    GS.B = newBattle(GS.mode, GS.playerId, opp, GS.mode === '2v2'
      ? { teams: (opts && opts.teams) || this.ensureTeam(), seat: (opts && typeof opts.seat === 'number') ? opts.seat : 0 }
      : null);
    GS.screen = 'battle';
    /* 새 경기 — 결과·선택 화면에서 이미 멈췄어도 한 번 더 */
    try { stopAllCharVoices(); } catch (e) {}
    this.pauseDetailVideos();
    GS.S = worldScale(GS.W, GS.H);
    for (const b of GS.B.balls) b.r = b.char.r * GS.S;
    placeBalls(GS.B);
    buildArenaBg();
    this.setupHud();
    try { HUDLAYOUT.apply(); } catch (e) {}     /* 저장한 버튼 배치를 새 전투에 */
    SFX.unlock();
    SFX.play('ui');
    if (typeof opts.onStart === 'function') opts.onStart(GS.B);
    return GS.B;
  },

  startBattleWith(playerId, oppId, mode) {
    /* 3·4·5부 그리드에서 바로 1:1 대전을 시작할 때 쓰는 통로 */
    const m = mode || '1v1';
    GS.playerId = playerId;
    GS.oppId = oppId;
    this.oppId = oppId;
    GS.mode = m;
    [...this.el.modeRow.children].forEach(b => b.classList.toggle('active', b.dataset.mode === m));
    this.startBattle(m === 'dummy' ? { rollDur: .95 } : null);
  },

  setupHud() {
    const B = GS.B, p = B.player;
    this.el.hudName.textContent = p.char.name;
    this.el.hudAv.style.setProperty('--c', p.char.color);
    this.el.hudAv.innerHTML = `<img alt="" src="${AVATARS[p.portrait || p.char.id] || AVATARS[p.char.id]}">`;
    this._hudAvId = p.portrait || p.char.id;
    this.el.btnAuto.classList.toggle('on', GS.auto);

    // 연습 더미 전용 패널
    const isDummy = B.mode === 'dummy';
    this.el.dpPanel.classList.toggle('hidden', !isDummy);
    this.el.dpPanel.classList.remove('cine');
    if (isDummy) {
      B.dummyMode = 'idle';
      B.dummyState = { total: 0, combo: 0, comboMax: 0, lastHitT: -9, lastDmg: 0, fireT: 1.2 };
      this.syncDummyPanel();
      this.el.dpStat.innerHTML = '최근 콤보 <b>0</b>타<br>누적 피해 <b>0</b>';
    }
    this.el.dpReset.disabled = false;

    /* ⚔️ 2:2 팀전 — 상단 팀 HUD (BLUE 2 · RED 2 · 판 스코어) */
    const teamOn = B.mode === '2v2';
    this.el.hud.classList.toggle('team', teamOn);
    if (this.el.hudTeams) this.el.hudTeams.classList.toggle('hidden', !teamOn);
    if (teamOn) this.buildTeamHud();

    const labels = SKILL_LABELS[p.char.id] || ['스킬1', '스킬2'];
    const bc = basicOf(p.char.id);
    this.el.s1.querySelector('.ico').textContent = p.char.skills[0].ico;
    this.el.s2.querySelector('.ico').textContent = p.char.skills[1].ico;
    this.el.s1.querySelector('.lbl').textContent = labels[0];
    this.el.s2.querySelector('.lbl').textContent = labels[1];
    /* 3번 자리 — 각성 전에는 3번 스킬, 각성하면 원래 궁극기 */
    this.syncUltSlot(p);
    this.el.basic.querySelector('.ico').textContent = bc.ico;
    this.el.basic.querySelector('.lbl').textContent = bc.label;
    this.el.basic.style.setProperty('--c', p.char.color);
    [this.el.s1, this.el.s2, this.el.ult, this.el.basic].forEach(el => {
      el.style.setProperty('--c', p.char.color);
      el.querySelector('.cool').style.opacity = '0';
      el.querySelector('.cdn').textContent = '';
    });
    this.el.guard.classList.remove('on', 'broken');
    this.el.guard.style.setProperty('--gg', '100');
    this.el.awkRow.classList.remove('full', 'on');
    this.el.awkBar.style.width = '0%';
    this.el.awkTxt.textContent = '각성';
    this.el.sp.classList.remove('full', 'on', 'soon', 'ready', 'used', 'nope');
    this.el.sp.style.setProperty('--chg', '0');
    this.el.sp.querySelector('.cdn').textContent = '';
    this.el.sp.querySelector('.lbl').textContent = '각성';
    this.el.s1.classList.remove('charging', 'recast');
    this.el.s2.classList.remove('recast');
    /* 2번 자리가 아직 비어 있는 캐릭터 — 점선 '준비중' 버튼 (디오는 이제 공열안자경이라 해당 없음) */
    this.el.s2.classList.toggle('s2soon', !!(p.char.skills[1] && p.char.skills[1].soon));
    this.el.s1.style.setProperty('--chg', '0');

    // enemy chips
    this.el.hudEnemies.innerHTML = '';
    const foes = B.balls.filter(b => b !== p && !b.isSummon && !b.isViewJos && !b.vsFoe);
    this.el.hudEnemies.classList.toggle('many', foes.length > 8);
    this.emyEls = foes.map(b => {
      const el = document.createElement('div');
      el.className = 'emy';
      el.style.setProperty('--c', b.char.color);
      el.innerHTML = `<img alt="" src="${AVATARS[b.char.id]}"><div class="eb"><i></i></div>`;
      this.el.hudEnemies.appendChild(el);
      return { el, bar: el.querySelector('.eb i'), ball: b };
    });
    this.el.result.classList.add('hidden');
    this.banner('', 1);
    /* 3판 2선승 — 판 스코어 0 : 0 */
    if (this.el.hudRounds) {
      this.el.hudRounds.classList.toggle('on', !!(B.bestOf && B.mode === '1v1'));
      if (this.el.rdMe) { this.el.rdMe.textContent = '0'; this.el.rdMe.classList.remove('win'); }
      if (this.el.rdOp) { this.el.rdOp.textContent = '0'; this.el.rdOp.classList.add('op'); }
      if (this.el.hudTime) this.el.hudTime.parentNode.classList.toggle('bo3', !!(B.bestOf && B.mode === '1v1'));
    }

    /* ⚔️ 2:2 팀전 — 팀 HUD 갱신 (칩 체력·각성 · 판 스코어) */
    if (B.mode === '2v2') this.syncTeamHud();

    /* 1:1 · 연습 더미 — 상대 카드 (체력 위 · 각성 중간 · 가드 아래).
       소환수가 불려나와도 진짜 상대(Dio/P1) 카드는 그대로 유지된다 */
    const solo = (B.mode === '1v1' || B.mode === 'dummy') && B.balls.filter(b => !b.isSummon && !b.isViewJos).length === 2;
    this.opp = solo ? (B.balls.find(b => b !== p && !b.isSummon && !b.isViewJos) || null) : null;
    this.el.oppCard.classList.toggle('hidden', !solo);
    /* 🦇 뱀서류 — 동료는 «파티 칩 줄» 에 이미 있으니 적 칩 줄은 감춘다 (#9026)
       (미니맵이 들어가는 오른쪽 위가 칩으로 가려지지 않게) */
    const vsOn = (typeof VSURV !== 'undefined' && VSURV.isOn && VSURV.isOn());
    this.el.hudEnemies.classList.toggle('hidden', !!solo || vsOn || B.mode === '2v2');
    this.el.oppCard.classList.remove('dead');
    if (this.opp) {
      const oc = this.opp.char;
      this.el.oppName.textContent = oc.name;
      this.el.oppAv.style.setProperty('--c', oc.color);
      this.el.oppAv.innerHTML = `<img alt="" src="${AVATARS[this.opp.portrait || oc.id] || AVATARS[oc.id]}">`;
      this._oppAvId = this.opp.portrait || oc.id;
      this.el.oppHp.style.width = '100%';
      this.el.oppHp.style.background = '';
      this.el.oppHpText.textContent = Math.max(0, Math.ceil(this.opp.hp));
      this.el.oppGuard.style.width = '100%';
      this.el.oppGdWrap.classList.remove('low', 'brk');
      this.el.oppAwkBar.style.width = '0%';
      this.el.oppAwk.classList.remove('full', 'on');
      this.el.oppAwkTxt.textContent = '각성';
    }
    if (isDummy) {
      // 연습 모드: 안내는 HUD 패널이 대신한다 (아레나를 가리지 않게)
      clearTimeout(this._ht);
      this.el.hint.textContent = '';
      this.el.hint.classList.remove('on');
    } else {
      this.el.hint.textContent = p.char.id === 'jonathan'
        ? '👊 기본 공격 · ☀ 누르고 끌면 파문 조준(놓으면 돌진) · 🛡 길게 = 방어'
        : p.char.id === 'zeppeli'
        ? '✊ 줌 펀치 · 버튼을 누르고 끌면 궤적이 보이고, 놓으면 발동 · 🛡 길게 = 방어'
        : p.char.id === 'dio'
        ? '👊 주먹 4연타 · 1번 = 나이프 3자루(WRYYYYYY) · 🛡 길게 = 방어'
        : '👊 기본 공격 · 버튼을 누르고 끌면 조준, 놓으면 발동 · 🛡 길게 = 방어';
      this.el.hint.classList.remove('on');
      clearTimeout(this._ht);
      this._ht = setTimeout(() => {
        if (GS.B && GS.B.ultPage) return;   // 궁극기 만화 페이지 중에는 안내를 띄우지 않는다
        this.el.hint.classList.add('on');
      }, 3400);
      setTimeout(() => this.el.hint.classList.remove('on'), 9000);
    }
  },

  /* ⚔️ 2:2 팀전 — 상단 팀 HUD 칩 네 개(BLUE 2 · RED 2) */
  buildTeamHud() {
    const B = GS.B;
    this.teamChips = [];
    if (!B || !this.el.htBlue || !this.el.htRed) return;
    const mk = b => {
      const el = document.createElement('div');
      el.className = 'ht-chip' + (b === B.player ? ' me' : '');
      el.style.setProperty('--c', b.char.color);
      el.title = b.char.name;
      el.innerHTML = `<span class="ht-av"><img alt="" src="${AVATARS[b.portrait || b.char.id] || AVATARS[b.char.id] || ''}"></span>` +
        `<span class="ht-meta"><b class="ht-nm">${b.char.short || b.char.name}</b>` +
        `<i class="ht-hp"><b></b></i><i class="ht-ak"><b></b></i></span>`;
      return { el, hp: el.querySelector('.ht-hp b'), ak: el.querySelector('.ht-ak b'), ball: b };
    };
    this.el.htBlue.innerHTML = ''; this.el.htRed.innerHTML = '';
    for (const b of B.balls) {
      if (b.isSummon || b.isViewJos || b.isMarine || b.isAmbulance) continue;
      const chip = mk(b);
      (b.team === 0 ? this.el.htBlue : this.el.htRed).appendChild(chip.el);
      this.teamChips.push(chip);
    }
    this.syncTeamHud();
  },

  syncTeamHud() {
    const B = GS.B;
    if (!B || B.mode !== '2v2') return;
    for (const c of this.teamChips) {
      const b = c.ball;
      if (!b) continue;
      const f = clamp(b.hp / b.maxHp, 0, 1) * 100;
      c.hp.style.width = f.toFixed(1) + '%';
      c.hp.style.background = f > 55 ? '' : f > 28 ? 'linear-gradient(90deg,#e8cf4a,#ffb03a)' : 'linear-gradient(90deg,#ff5d5d,#ff8a3a)';
      c.ak.style.width = (clamp(b.awk / AWK.max, 0, 1) * 100).toFixed(1) + '%';
      c.el.classList.toggle('full', b.awkT <= 0 && b.awk >= AWK.max - .01);
      c.el.classList.toggle('dead', !!b.dead);
      /* 각성으로 초상이 바뀌는 캐릭터(늙은 스피드왜건) */
      const av = b.portrait || b.char.id;
      if (c.el.dataset.av !== av) {
        c.el.dataset.av = av;
        const im = c.el.querySelector('.ht-av img');
        if (im) im.src = AVATARS[av] || AVATARS[b.char.id] || '';
      }
    }
    const w = B.roundWins || { 0: 0, 1: 0 };
    const my = B.player ? (B.player.team | 0) : 0;
    if (this.el.htB) this.el.htB.textContent = String(w[my] | 0);
    if (this.el.htR) this.el.htR.textContent = String(w[1 - my] | 0);
  },

  syncDummyPanel() {
    const m = (GS.B && GS.B.dummyMode) || 'idle';
    this.el.dpBtns.forEach(b => b.classList.toggle('active', b.dataset.dmode === m));
    if (this.el.dpMode) this.el.dpMode.textContent = m === 'guard' ? '가드' : m === 'shoot' ? '탄 발사' : '고정';
    /* ⚡ 각성 100% — 이미 가득 찼거나 각성 중이면 버튼이 금빛으로 빛난다 */
    if (this.el.dpAwk && GS.B && GS.B.player) {
      const p = GS.B.player;
      this.el.dpAwk.classList.toggle('full', p.awkT > 0 || p.awk >= AWK.max - .01);
    }
  },

  /* ⚡ 각성 100% — 연습 더미에서 각성 게이지를 한 번에 가득 채운다 (쿨다운은 그대로) */
  fillAwakening() {
    const B = GS.B;
    if (!B || !B.player) return false;
    const p = B.player;
    p.awk = AWK.max;
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r * .8, r2: p.r * 3.6, life: .5, dur: .5, color: '#d9b3ff', w: 3.4 * GS.S });
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r * .4, r2: p.r * 2.2, life: .42, dur: .42, color: '#ffe38a', w: 2.4 * GS.S });
    sparks(B, p.x, p.y, 18, '#d9b3ff', 1.5);
    if (B.nums.length < 18) B.nums.push({ x: p.x, y: p.y - p.r - 22 * GS.S, vx: 0, vy: -54, life: .9, max: .9, text: '각성 100%', color: '#d9b3ff', size: 13 });
    this.banner('⚡ 각성 100%', 720);
    SFX.play('buff');
    this.syncDummyPanel();
    return true;
  },

  /* ⚡ 쿨초기화 — S1·S2·궁극기(각성 1·2·3번) 쿨다운 0, 파문 세팅, 가드 회복
     각성 중이면 각성 시계(awkT)와 게이지는 손대지 않는다 (#7088) —
     예전에는 awkT 를 0 으로 밀어 «쿨초기화» 를 누르면 각성이 끝나 버렸다. */
  resetCooldowns() {
    const B = GS.B;
    if (!B || !B.player) return;
    const p = B.player;
    /* 각성 중이거나 끝나는 연출(각성 스킬 컷신)이 남아 있으면 각성 상태를 유지한다 */
    const awkLive = p.awkT > 0 || p.awkEndPend;
    p.cd.s1 = 0; p.cd.s2 = 0; p.cd.ult = 0; p.cd.basic = 0;
    p.specialCd = 0;
    p.charge = null;
    p.stun = 0;
    p.guardG = GUARD_MAX; p.guardCd = 0; p.guardBrokenT = 0; p.guardRegenDelay = 0;
    /* 각성 전 — 연습용으로 게이지를 100%로 채운다. 각성 중에는 게이지·남은 시간 그대로 */
    if (!awkLive) p.awk = AWK.max;
    if (isHamon(p)) { p.hamon = HAMON.max; p.hamonIdle = 0; }
    [this.el.s1, this.el.s2, this.el.ult, this.el.basic].forEach(el => {
      el.classList.remove('used'); el.classList.add('ready');
      el.querySelector('.cool').style.opacity = '0';
      const cdn = el.querySelector('.cdn'); if (cdn) cdn.textContent = '';
      this.pulse(el === this.el.ult ? 'ult' : el === this.el.s2 ? 's2' : 's1');
    });
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r, r2: p.r * 3.2, life: .45, dur: .45, color: '#8fe9ff', w: 3 * GS.S });
    if (B.nums.length < 18) B.nums.push({ x: p.x, y: p.y - p.r - 22 * GS.S, vx: 0, vy: -54, life: .9, max: .9, text: '쿨초기화', color: '#8fe9ff', size: 13 });
    this.banner(awkLive ? '⚡ 쿨초기화 · 각성 유지' : '⚡ 쿨초기화 · 각성 100%', 780);
    SFX.play('buff');
  },

  banner(text, ms) {
    const el = this.el.banner;
    if (!text) { el.classList.remove('on'); return; }
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(this._bt);
    this._bt = setTimeout(() => el.classList.remove('on'), ms || 600);
  },

  /* ---------------- controls ---------------- */
  /* 버튼 하나를 "누르고 끌어 조준 · 놓으면 발동" 패드로 만든다.
     포인터를 버튼 단위로 잡으므로 왼쪽 이동 조이스틱과 동시에 쓸 수 있다. */
  /* ⚔️ 뱀서류 «특수 능력» 버튼 (#9842 · #9855 · #10108)
     · 방향이 있는 능력은 «누르고 끌어 조준 · 떼면 발동» (다른 스킬 버튼과 같은 조작).
     · 체페리 «토네이도» 는 «누르는 동안» 게이지를 쓰며 회오리가 돈다 — 예전 그대로.
     · 왼손 조이스틱과 동시에 쓸 수 있도록 포인터를 이 버튼에만 묶는다. */
  bindSpecialButton(el) {
    if (!el) return;
    if (el.__spBound) return;
    el.__spBound = 1;
    const call = (fn, ...a) => {
      if (typeof VSURV === 'undefined' || !VSURV || typeof VSURV[fn] !== 'function') return false;
      try { return VSURV[fn](...a); } catch (e) { return false; }
    };
    let pid = null;
    el.addEventListener('pointerdown', ev => {
      ev.preventDefault();
      if (GS.screen !== 'battle' || !GS.B || GS.mode !== 'survive') return;
      try { el.setPointerCapture(ev.pointerId); } catch (e) {}
      SFX.unlock();
      /* 앞 손가락의 pointerup 을 놓쳤으면(iOS 연타) 그 자리에서 정리하고 새로 시작한다 */
      if (pid !== null && ev.pointerId !== pid) call('specialUp', pid, false);
      pid = ev.pointerId;
      const ok = call('specialDown', ev.pointerId, ev.clientX, ev.clientY);
      el.classList.toggle('aiming', !!ok);
    });
    el.addEventListener('pointermove', ev => {
      if (pid === null || ev.pointerId !== pid) return;
      call('specialMove', ev.pointerId, ev.clientX, ev.clientY);
    });
    /* cancel=false : 손을 뗐다 → 발동 | cancel=true : 취소(드래그 중이면 버린다) */
    const up = (ev, canceled) => {
      if (pid === null) return;
      if (ev && typeof ev.pointerId === 'number' && ev.pointerId !== pid) return;
      const id = pid;
      pid = null;
      el.classList.remove('aiming');
      call('specialUp', id, !!canceled);
    };
    el.addEventListener('pointerup', ev => up(ev, false));
    el.addEventListener('pointercancel', ev => up(ev, true));
    el.addEventListener('lostpointercapture', ev => {
      if (pid !== null && PTR.down.has(pid)) return;      /* 캐처만 풀린 것 — 계속 조준 */
      up(ev, true);
    });
    /* 포인터 캐처가 안 걸린 환경에서도 버튼 밖에서 뗀 손을 반드시 정리한다 */
    window.addEventListener('pointerup', ev => { if (pid !== null && ev.pointerId === pid) up(ev, false); });
    window.addEventListener('pointercancel', ev => { if (pid !== null && ev.pointerId === pid) up(ev, true); });
    el.addEventListener('contextmenu', e => e.preventDefault());
  },

  bindAimButton(el, slot) {
    if (!el) return;
    if (el.__aimBound) return;                           /* 두 번 붙지 않게 */
    el.__aimBound = 1;
    const DEAD = 9;      // 이보다 적게 움직이면 "짧은 탭" (자동 조준)
    const PULL = 16;     // 버튼 안 조준 스틱이 움직이는 최대 거리(px)
    const knob = el.querySelector('.aimknob');
    let pid = null, ox = 0, oy = 0, dir = null, charging = false;
    let downAt = 0, lastSeqAt = 0;

    const knobTo = (dx, dy) => {
      if (knob) knob.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
    };

    /* 🦇 뱀서류 — 👊 평타는 «누르고 있으면 쿨마다 계속» 나간다 (#8929).
       다른 모드(1:1·연습·난투)의 평타는 예전 그대로 «떼면 한 번» 이다. */
    const vsHold = () => (slot === 'basic' && GS.mode === 'survive' &&
      typeof VSURV !== 'undefined' && VSURV && typeof VSURV.holdStart === 'function');
    const vsHoldStart = (d, id) => { if (vsHold()) { try { VSURV.holdStart(d || null, id); } catch (e) {} } };
    const vsHoldAim = (d) => { if (vsHold()) { try { VSURV.holdAim(d || null); } catch (e) {} } };
    const vsHoldEnd = () => {
      if (slot !== 'basic' || typeof VSURV === 'undefined' || !VSURV || typeof VSURV.holdEnd !== 'function') return;
      try { VSURV.holdEnd(); } catch (e) {}
    };

    /* 이 버튼의 눌림 상태를 발동 없이 처음으로 되돌린다 */
    const resetState = () => {
      if (slot === 'basic') vsHoldEnd();
      pid = null; charging = false; dir = null;
      el.classList.remove('aiming', 'charging');
      knobTo(0, 0);
      AIM.active = false; AIM.pid = null; AIM.slot = null; AIM.dir = null;
      SWF_AIM.on = false; SWF_AIM.drag = false;
      SWB_AIM.on = false; SWB_AIM.drag = false;
    };

    const press = (ev, routed) => {
      if (GS.screen !== 'battle' || !GS.B) return;
      const p = GS.B.player;
      if (!p || p.dead || GS.B.over) return;
      ev.preventDefault();
      lastSeqAt = performance.now();
      /* 겹쳐 있는 버튼 중 «화면에서 더 가까운» 버튼이 있으면 그 버튼의 눌림으로 넘긴다.
         (한 번만 넘긴다 — 서로 넘기며 빙빙 돌지 않게 routed 로 막는다) */
      if (!routed) {
        const near = nearestAct(this, ev.clientX, ev.clientY, el);
        if (near && near.d + 4 < actDist(el, ev.clientX, ev.clientY)) {
          try { near.el.__press(ev, true); } catch (e) {}
          return;
        }
      }
      /* 한 번에 스킬 하나 — 손가락이 굴러 두 버튼에 닿은 경우 두 번째는 버린다 */
      if (!pressGate(slot, performance.now())) return;   /* 다른 스킬이 방금 눌렸다 — 버린다 */
      /* 연타 — iOS Safari 는 빠른 탭에서 앞 손가락의 pointerup 을 놓칠 수 있다.
         그때 예전 코드는 pid 가 계속 잡혀 있어 이 버튼이 영영 죽었다(연타해도 스킬 안 나감).
         이제는 «마지막 손가락이 이긴다» — 새 탭이 오면 죽은 상태를 버리고 새로 시작한다. */
      if (pid !== null) {
        if (ev.pointerId === pid) return;        // 같은 손가락의 중복 down 은 무시
        /* 새 손가락이 왔다 = 앞 손가락은 이미 끝났는데 pointerup 을 못 받은 것.
           그 상태로 두면 이 버튼이 영영 죽으므로(연타 무시), 앞 탭은 짧은 탭이면 발동시키고 정리한다 */
        finish(null, true);
      }
      SFX.unlock();
      pid = ev.pointerId;
      ox = ev.clientX; oy = ev.clientY;
      dir = null; charging = false;
      downAt = performance.now();
      try { el.setPointerCapture(pid); } catch (err) {}
      el.classList.add('aiming');
      knobTo(0, 0);
      AIM.active = true; AIM.pid = pid; AIM.slot = slot; AIM.dir = null;
      AIM.ox = ox; AIM.oy = oy;
      /* 🦇 뱀서류 — 누른 그 순간부터 평타가 나가고, 누르고 있는 동안 계속 나간다 */
      if (slot === 'basic') vsHoldStart(null, ev.pointerId);
      // 죠나단 S1 — 누르는 순간부터 파문을 모으고, 놓을 때 조준 방향으로 돌진
      if (slot === 's1' && p.char.id === 'jonathan' && !GS.auto && p.awkT <= 0) {
        if (beginHamonCharge(GS.B, p)) { charging = true; el.classList.add('charging'); }
      }
      /* 스피드왜건 각성 1번 «스피드왜건 군단»(#7958) — 스피드왜건 둘레에 분신 5마리가 서는 기술이라
         따로 설치할 자리가 없다. 누르고 끌면 예전처럼 방향만 잡아 준다(재단 미리보기는 띄우지 않는다). */
      /* 스피드왜건 각성 3번(궁) «스피드왜건 재단»(#8197) — 누르고 끄는 동안 설치 범위 원과
         재단 미리보기가 따라오고, 떼면 그 자리에 건물이 솟아오른다 (예전 각성 1번과 같은 조작). */
      if (slot === 'ult' && p.char.id === 'speedwagon' && p.awkT > 0 && !GS.auto) {
        const a = swFoundAutoPoint(GS.B, p);
        SWF_AIM.on = true; SWF_AIM.ox = 0; SWF_AIM.oy = 0;
        SWF_AIM.ax = a.x; SWF_AIM.ay = a.y; SWF_AIM.drag = false;
      }
      /* 스피드왜건 각성 2번 «재단 보급 투하» — 누르고 끄는 동안 투하 지점(표적 원)이
         따라다니고, 떼면 그 자리에 상자가 떨어진다 (#6840) */
      if (slot === 's2' && p.char.id === 'speedwagon' && p.awkT > 0 && !GS.auto) {
        const a = swBoxAutoPoint(GS.B, p);
        SWB_AIM.on = true; SWB_AIM.ox = 0; SWB_AIM.oy = 0;
        SWB_AIM.ax = a.x; SWB_AIM.ay = a.y; SWB_AIM.drag = false;
      }
    };
    /* 넘겨받기(nearestAct)를 위해 버튼마다 눌림 함수를 들고 있는다 */
    el.__press = (ev, routed) => press.call(this, ev, routed);
    el.addEventListener('pointerdown', press);

    el.addEventListener('pointermove', ev => {
      if (pid === null || ev.pointerId !== pid) return;
      const dx = ev.clientX - ox, dy = ev.clientY - oy;
      const d = Math.hypot(dx, dy);
      if (d > DEAD) {
        dir = { x: dx / d, y: dy / d };
        AIM.dir = dir;
        if (slot === 'basic') vsHoldAim(dir);
        /* 재단 설치 · 보급 투하 — 손가락이 움직인 만큼 자리가 따라온다 */
        if (SWF_AIM.on) { SWF_AIM.ox = dx; SWF_AIM.oy = dy; SWF_AIM.drag = true; }
        if (SWB_AIM.on) { SWB_AIM.ox = dx; SWB_AIM.oy = dy; SWB_AIM.drag = true; }
      } else {
        dir = null; AIM.dir = null;
        if (slot === 'basic') vsHoldAim(null);
        if (SWF_AIM.on) { SWF_AIM.ox = 0; SWF_AIM.oy = 0; SWF_AIM.drag = false; }
        if (SWB_AIM.on) { SWB_AIM.ox = 0; SWB_AIM.oy = 0; SWB_AIM.drag = false; }
      }
      const k = Math.min(PULL, d);
      knobTo(d > .01 ? dx / d * k : 0, d > .01 ? dy / d * k : 0);
    });

    /* cancel=false : 손을 뗐다 → 발동   |   cancel=true : 취소
       iOS 는 빠른 탭에 pointerup 대신 pointercancel 을 보내기도 한다.
       짧게 눌렀다 뗀 탭이면 cancel 이라도 발동시킨다 — 안 그러면 연타가 통째로 먹힌다. */
    const finish = (ev, cancel) => {
      if (pid === null) return;
      if (ev && ev.pointerId !== pid && PTR.down.has(pid)) return;   // 다른 손가락의 이벤트
      const held = performance.now() - downAt;
      const wasTap = held < 420 && !dir;                             // 끌지 않은 짧은 탭
      const usedDir = dir, wasCharging = charging;
      /* 재단 설치 — 떼는 순간의 설치 지점을 먼저 붙잡아 둔다 (#6810) */
      let placeAt = null;
      if (SWF_AIM.on && GS.B && GS.B.player) placeAt = swFoundAimPoint(GS.B, GS.B.player);
      /* 보급 투하 — 떼는 순간의 투하 지점 (#6840) */
      if (SWB_AIM.on && GS.B && GS.B.player) placeAt = swBoxAimPoint(GS.B, GS.B.player);
      resetState();

      if (!GS.B || GS.screen !== 'battle') return;
      const p = GS.B.player;
      if (!p || p.dead) { if (p && p.charge) p.charge = null; return; }
      if (cancel && !wasTap) {
        if (wasCharging && p.charge) { p.charge = null; }
        return;
      }
      const aimDir = usedDir || this.autoAimDir(p);
      if (wasCharging) {
        if (aimDir) { p.aim = { x: aimDir.x, y: aimDir.y }; p.forcedAimT = .32; }
        releaseHamonCharge(GS.B, p, aimDir);
        this.pulse('s1');
        return;
      }
      /* drag — 손가락으로 직접 끌어 정한 방향인지 (#10223: 체페리 3번이 이 방향으로 나간다) */
      castSkill(GS.B, p, slot, placeAt ? { dir: aimDir, at: placeAt, drag: !!usedDir } : { dir: aimDir, drag: !!usedDir });
      if (p.cd[slot] > 0) this.pulse(slot);
    };

    el.addEventListener('pointerup', ev => { lastSeqAt = performance.now(); finish(ev, false); });
    /* pointercancel = iOS 가 제스처를 가져간 경우 · lostpointercapture = 캡처가 풀린 경우
       → 손가락이 아직 눌려 있으면 조준을 이어 가고, 이미 사라졌으면 탭으로 처리한다 */
    el.addEventListener('pointercancel', ev => { lastSeqAt = performance.now(); finish(ev, true); });
    el.addEventListener('lostpointercapture', ev => {
      if (pid !== null && PTR.down.has(pid)) return;      // 캡처만 풀린 것 — 계속 조준
      finish(ev, true);
    });
    el.addEventListener('contextmenu', e => e.preventDefault());
    // 포인터 캡처가 안 걸린 환경에서도 버튼 밖에서 손을 떼면 반드시 발동/정리된다
    window.addEventListener('pointerup', ev => { if (pid !== null && ev.pointerId === pid) { lastSeqAt = performance.now(); finish(ev, false); } });
    window.addEventListener('pointercancel', ev => { if (pid !== null && ev.pointerId === pid) { lastSeqAt = performance.now(); finish(ev, true); } });
    /* 마지막 보루 — pointer 이벤트가 아예 안 오는 환경(옛 WebView·스크린리더)에서도 탭은 살린다.
       정상 pointer 흐름에서 온 click 은 방금 처리했으므로 건너뛴다. */
    el.addEventListener('click', ev => {
      if (performance.now() - lastSeqAt < 450) return;
      if (GS.screen !== 'battle' || !GS.B) return;
      const p = GS.B.player;
      if (!p || p.dead || GS.B.over) return;
      ev.preventDefault();
      const aimDir = this.autoAimDir(p);
      castSkill(GS.B, p, slot, { dir: aimDir });
      if (p.cd[slot] > 0) this.pulse(slot);
    });
  },

  /* 짧은 탭이면 가장 가까운 적을 향해 (없으면 보던 방향으로) */
  autoAimDir(p) {
    const B = GS.B;
    let best = null, bd = Infinity;
    if (B) {
      for (const o of B.balls) {
        if (o.dead || o.team === p.team) continue;
        const d = dist2(p.x, p.y, o.x, o.y);
        if (d < bd) { bd = d; best = o; }
      }
    }
    if (best) { const n = norm(best.x - p.x, best.y - p.y); return { x: n.x, y: n.y }; }
    const a = norm(p.aim.x || 0, p.aim.y || -1);
    return { x: a.x, y: a.y };
  },

  bind() {
    this.el.modeRow.querySelectorAll('.mode-btn').forEach(b => {
      b.addEventListener('click', () => { SFX.play('ui'); this.setMode(b.dataset.mode); });
    });

    // 연습 더미 패널 — 고정 / 가드 / 탄 발사 · ⚡ 쿨초기화
    this.el.dpBtns.forEach(b => {
      b.addEventListener('click', () => {
        if (!GS.B || GS.B.mode !== 'dummy') return;
        SFX.play('ui');
        GS.B.dummyMode = b.dataset.dmode;
        if (GS.B.dummyMode === 'guard') {
          const d = GS.B.balls.find(x => x.isDummy);
          if (d) { d.guardCd = 0; d.guardG = GUARD_MAX; }
        }
        this.syncDummyPanel();
      });
    });
    this.el.dpReset.addEventListener('pointerdown', ev => {
      ev.preventDefault();
      if (!GS.B || GS.B.mode !== 'dummy') return;
      this.resetCooldowns();
    });
    /* ⚡ 각성 100% — 쿨다운은 건드리지 않고 각성 게이지만 채운다 */
    if (this.el.dpAwk) this.el.dpAwk.addEventListener('pointerdown', ev => {
      ev.preventDefault();
      if (!GS.B || GS.B.mode !== 'dummy') return;
      this.fillAwakening();
    });
    this.el.startBtn.addEventListener('click', () => {
      SFX.unlock();
      /* 🧭 하단 5탭 로비(#10813) — «모드선택» 탭에서 이미 몇 대 몇 · 상대 · 편성을
         정했으므로 팝업 없이 바로 시작한다. 로비가 맡았으면(true) 여기서 끝. */
      if (typeof LOBBY !== 'undefined' && LOBBY && LOBBY.start && LOBBY.start()) return;
      /* 🎮 «배틀 시작» 은 바로 싸우지 않고 모드 선택 팝업을 먼저 연다 (#10673).
         예전에는 이 화면 아래에 «대전 방식» 칸이 늘 펼쳐져 있었다. */
      if (typeof MODEPICK !== 'undefined' && MODEPICK && MODEPICK.open && MODEPICK.open()) return;
      // 3·4·5부 화면이면 그 캐릭터로 같은 전투 무대에서 바로 시작한다 (1부 대전은 그대로)
      if (typeof P345 !== 'undefined' && P345 && P345.interceptStart()) return;
      this.startBattle();
    });
    this.el.btnRematch.addEventListener('click', () => { SFX.play('ui'); if (typeof netRematchClick === 'function' && netRematchClick()) return; this.startBattle(); });
    this.el.btnToSelect.addEventListener('click', () => { SFX.play('ui'); if (typeof netBackToRoom === 'function' && netBackToRoom()) return; this.toSelect(); });
    this.el.btnQuit.addEventListener('click', () => { SFX.play('ui'); if (typeof netExitMatch === 'function' && netExitMatch()) return; this.toSelect(); });

    this.el.btnAuto.addEventListener('click', () => {
      GS.auto = !GS.auto;
      this.el.autoCheck.checked = GS.auto;
      this.el.btnAuto.classList.toggle('on', GS.auto);
      SFX.play('ui');
      /* 🦇 뱀서류 — AUTO 는 «모두 자동(관전)». 스킬자동 칩도 그 상태를 보여 준다 (#9001) */
      try { if (typeof VSURV !== 'undefined' && VSURV.syncSkillToggle) VSURV.syncSkillToggle(); } catch (e) {}
    });
    this.el.btnSound.addEventListener('click', () => {
      const m = SFX.toggle();
      this.el.btnSound.classList.toggle('off', m);
    });
    this.el.btnTalk.addEventListener('click', () => {
      GS.bubbles = GS.bubbles === false;
      if (!GS.bubbles && GS.B) GS.B.bubbles.length = 0;
      this.syncTalk();
      SFX.play('ui');
      try { localStorage.setItem('jojo_bubbles', GS.bubbles ? '1' : '0'); } catch (e) {}
    });

    this.el.talkCheck.addEventListener('change', () => {
      GS.bubbles = !!this.el.talkCheck.checked;
      if (!GS.bubbles && GS.B) GS.B.bubbles.length = 0;
      this.syncTalk();
      try { localStorage.setItem('jojo_bubbles', GS.bubbles ? '1' : '0'); } catch (e) {}
    });
    // 기본·S1·S2·궁극 = 누르고 끌면 조준, 놓으면 그 방향으로 발동 (짧게 탭하면 자동 조준)
    this.bindAimButton(this.el.basic, 'basic');
    this.bindAimButton(this.el.s1, 's1');
    this.bindAimButton(this.el.s2, 's2');
    this.bindAimButton(this.el.ult, 'ult');
    /* ⚔️ 뱀서류 «특수 능력» 버튼 (#9842 · #9855) — 뱀서류에서만 보인다.
       대부분은 누르면 바로 발동하고, 체페리만 «꾹 누르는 동안» 회오리가 돈다. */
    this.bindSpecialButton(this.el.vsp);

    // 각성 — 원래 '특별' 버튼 자리. 게이지 100%에서 발동 (20초 강화 + 그 캐릭터의 특별 버프)
    const spEl = this.el.sp;
    spEl.addEventListener('pointerdown', ev => {
      ev.preventDefault();
      if (GS.screen !== 'battle' || !GS.B) return;
      if (!pressGate('sp', performance.now())) return;    /* 방금 다른 스킬이 눌렸다 */
      SFX.unlock();
      const p = GS.B.player;
      if (tryAwaken(GS.B, p)) return;
      spEl.classList.add('nope');
      setTimeout(() => spEl.classList.remove('nope'), 220);
      if (p && p.awkT <= 0 && p.awk < AWK.max - .01 && GS.B.nums.length < 20) {
        GS.B.nums.push({ x: p.x, y: p.y - p.r - 14, vx: 0, vy: -50, life: .8, max: .8, text: '각성 ' + Math.floor(p.awk) + '%', color: '#c9a6ff', size: 12 });
      }
    });
    spEl.addEventListener('contextmenu', e => e.preventDefault());

    // 방어 — 누르고 있는 동안 가드
    const gEl = this.el.guard;
    const gDown = ev => {
      ev.preventDefault();
      if (GS.screen !== 'battle' || !GS.B) return;
      SFX.unlock();
      INPUT.guard = true;
      this._guardPid = ev.pointerId;
      gEl.classList.add('on');
      try { gEl.setPointerCapture(ev.pointerId); } catch (err) {}
    };
    const gUp = ev => {
      INPUT.guard = false;
      this._guardPid = null;
      gEl.classList.remove('on');
    };
    gEl.addEventListener('pointerdown', gDown);
    gEl.addEventListener('pointerup', gUp);
    gEl.addEventListener('pointercancel', gUp);
    gEl.addEventListener('lostpointercapture', gUp);
    gEl.addEventListener('contextmenu', e => e.preventDefault());

    // joystick
    const st = this.el.stick;
    let pid = null, cx = 0, cy = 0, tStart = 0, moved = false;
    const R = 46;
    const start = e => {
      if (GS.screen !== 'battle') return;
      SFX.unlock();
      pid = e.pointerId;
      this._stickPid = pid;
      cx = e.clientX; cy = e.clientY;
      /* 설정에서 «이동 패드»를 저장했다면, 그 패드 안에서 시작한 손가락은
         패드 중심을 축으로 삼는다 (패드 밖에서 시작하면 예전처럼 누른 지점이 축). */
      try {
        const pad = (typeof HUDLAYOUT !== 'undefined' && HUDLAYOUT && HUDLAYOUT.padHit)
          ? HUDLAYOUT.padHit(e.clientX, e.clientY) : null;
        if (pad) { cx = pad.x; cy = pad.y; }
      } catch (err) {}
      tStart = performance.now(); moved = false;
      st.classList.add('active');
      this.el.stickBase.style.left = cx + 'px';
      this.el.stickBase.style.top = cy + 'px';
      this.el.stickKnob.style.left = cx + 'px';
      this.el.stickKnob.style.top = cy + 'px';
      INPUT.active = true; INPUT.x = 0; INPUT.y = 0;
      try { st.setPointerCapture(pid); } catch (err) {}
    };
    const move = e => {
      if (pid === null || e.pointerId !== pid) return;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > 16) moved = true;
      if (d > R) { dx = dx / d * R; dy = dy / d * R; }
      INPUT.x = dx / R; INPUT.y = dy / R;
      if (Math.hypot(INPUT.x, INPUT.y) < .14) { INPUT.x = 0; INPUT.y = 0; }
      this.el.stickKnob.style.left = (cx + dx) + 'px';
      this.el.stickKnob.style.top = (cy + dy) + 'px';
    };
    const end = e => {
      if (pid === null || (e && e.pointerId !== pid)) return;
      const quick = performance.now() - tStart < 280;
      const wasMoved = moved;
      pid = null;
      this._stickPid = null;
      INPUT.x = 0; INPUT.y = 0; INPUT.active = false;
      st.classList.remove('active');
      // quick tap on the arena = flick dash toward that point
      if (quick && !wasMoved && GS.B && GS.B.started && !GS.auto)
        this.tapDash(cx, cy);
    };
    st.addEventListener('pointerdown', start);
    st.addEventListener('pointermove', move);
    st.addEventListener('pointerup', end);
    st.addEventListener('pointercancel', end);
    st.addEventListener('lostpointercapture', end);

    // keyboard (desktop)
    const keys = {};
    const applyKeys = () => {
      let x = 0, y = 0;
      if (keys['a'] || keys['arrowleft']) x -= 1;
      if (keys['d'] || keys['arrowright']) x += 1;
      if (keys['w'] || keys['arrowup']) y -= 1;
      if (keys['s'] || keys['arrowdown']) y += 1;
      const l = Math.hypot(x, y);
      INPUT.x = l ? x / l : 0; INPUT.y = l ? y / l : 0;
      INPUT.active = !!(l || this._stickPid != null);
    };
    window.addEventListener('keydown', e => {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        if (GS.screen === 'battle') { keys[k] = true; applyKeys(); e.preventDefault(); }
      } else if (k === 'j' || k === '1') {
        if (GS.B && GS.screen === 'battle') {
          const p = GS.B.player;
          if (p.char.id === 'jonathan' && !GS.auto && p.awkT <= 0 && beginHamonCharge(GS.B, p)) {
            this.el.s1.classList.add('charging');
          } else {
            castSkill(GS.B, p, 's1');
          }
        }
      } else if (k === ' ' || k === 'shift' || k === 'u') {
        if (GS.B && GS.screen === 'battle') { INPUT.guard = true; this.el.guard.classList.add('on'); e.preventDefault(); }
      } else if (k === 'z' || k === 'f') {
        if (GS.B && GS.screen === 'battle') castSkill(GS.B, GS.B.player, 'basic');
      } else if (k === 'k' || k === '2') {
        if (GS.B && GS.screen === 'battle') castSkill(GS.B, GS.B.player, 's2');
      } else if (k === 'l' || k === '3') {
        if (GS.B && GS.screen === 'battle') castSkill(GS.B, GS.B.player, 'ult');
      } else if (k === 'x' || k === '4') {
        if (GS.B && GS.screen === 'battle') castSpecial(GS.B, GS.B.player);
      } else if (k === 'e') {
        if (GS.B && GS.screen === 'battle') tryAwaken(GS.B, GS.B.player);
      } else if (k === 'm') {
        const m = SFX.toggle();
        this.el.btnSound.classList.toggle('off', m);
      } else if (k === 'enter' && GS.screen === 'select') {
        this.startBattle();
      }
    });
    window.addEventListener('keyup', e => {
      const k = e.key.toLowerCase();
      if (keys[k] !== undefined) { keys[k] = false; applyKeys(); }
      if (k === ' ' || k === 'shift' || k === 'u') { INPUT.guard = false; this.el.guard.classList.remove('on'); }
      if (k === 'j' || k === '1') {
        this.el.s1.classList.remove('charging');
        if (GS.B && GS.screen === 'battle' && GS.B.player.charge) releaseHamonCharge(GS.B, GS.B.player);
      }
    });

    // prevent scroll bounce on battle
    document.addEventListener('gesturestart', e => e.preventDefault());
  },

  syncTalk() {
    const on = GS.bubbles !== false;
    this.el.btnTalk.classList.toggle('off', !on);
    this.el.btnTalk.setAttribute('aria-pressed', on ? 'true' : 'false');
    this.el.btnTalk.title = on ? '말풍선 끄기' : '말풍선 켜기';
    if (this.el.talkCheck) this.el.talkCheck.checked = on;
  },

  tapDash(sx, sy) {
    const B = GS.B, p = B.player;
    /* 🦇 뱀서류(#8786) — 화면을 톡 치면 그쪽으로 «휙» 날아가던 1:1 용 동작은 끈다.
       뱀서류는 패드로만 움직인다 — 화면을 잘못 눌렀을 때 제멋대로 날아가지 않게. */
    if (GS.mode === 'survive') return;
    if (p && p.netGuest && typeof netGuestTap === 'function') { netGuestTap(p, sx, sy); return; }
    if (!p || p.dead || p.stun > 0) return;
    if (p.guard) return;
    if ((p.tapCd || 0) > 0) return;
    const dir = norm(sx - p.x, sy - p.y);
    p.vx = dir.x * 880 * GS.S;
    p.vy = dir.y * 880 * GS.S;
    p.tapCd = 1.15;
    p.squash = .16;
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r * .6, r2: p.r * 2.6, life: .32, dur: .32, color: p.char.color, w: 3 * GS.S });
    addFx(B, { t: 'trail', x: p.x, y: p.y, r: p.r * .9, life: .25, dur: .25, color: p.char.color });
    SFX.play('hamon');
  },

  pulse(slot) {
    const el = this.el[slot === 's1' ? 's1' : slot === 's2' ? 's2' : 'ult'];
    if (!el) return;
    el.animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'ease-out' });
  },

  toSelect() {
    GS.screen = 'select';
    GS.B = null;
    this.stopCineVoices();
    /* ✕ 나가기는 그 순간 울리던 캐릭터 음성까지 끊는다 */
    try { stopAllCharVoices(); } catch (e) {}
    GS.auto = false;
    this.el.autoCheck.checked = false;
    this.el.btnAuto.classList.remove('on');
    this.el.hud.classList.add('hidden');
    this.el.result.classList.add('hidden');
    this.el.select.style.display = '';
    this.el.select.classList.add('active');
    this.el.select.scrollTop = 0;
    INPUT.x = 0; INPUT.y = 0; INPUT.active = false; INPUT.guard = false;
    AIM.active = false; AIM.dir = null; AIM.pid = null; AIM.slot = null;
    this.el.guard.classList.remove('on', 'broken');
    this.el.sp.classList.remove('full', 'on', 'nope', 'num');
    this.el.hud.classList.remove('team');
    if (this.el.hudTeams) this.el.hudTeams.classList.add('hidden');
    this.teamChips = [];
    this.opp = null;
  },

  /* ---------------- HUD refresh ---------------- */
  updateHud() {
    const B = GS.B;
    if (!B) return;
    const p = B.player;

    const pct = clamp(p.hp / p.maxHp, 0, 1) * 100;
    /* 각성으로 외형이 바뀌는 캐릭터(늙은 스피드왜건) — 초상도 따라 바뀐다 (#6284) */
    {
      const avId = p.portrait || p.char.id;
      if (this._hudAvId !== avId) {
        this._hudAvId = avId;
        this.el.hudAv.innerHTML = `<img alt="" src="${AVATARS[avId] || AVATARS[p.char.id]}">`;
      }
    }
    this.el.hudHp.style.width = pct + '%';
    const hpCol = pct > 55 ? '' : pct > 28 ? 'linear-gradient(90deg,#e8cf4a,#ffb03a)' : 'linear-gradient(90deg,#ff5d5d,#ff8a3a)';
    this.el.hudHp.style.background = hpCol || 'linear-gradient(90deg,#59e08a,#d8f06a 60%,#f2c230)';
    this.el.hudHpText.textContent = Math.max(0, Math.ceil(p.hp));

    // 가드 게이지 (HUD 바 + 버튼 링)
    const gf = clamp(p.guardG / GUARD_MAX, 0, 1);
    this.el.hudGuard.style.width = (gf * 100).toFixed(1) + '%';
    const broken = p.guardCd > .25 && p.guardG <= .5;
    if (this.el.gdWrap) {
      this.el.gdWrap.classList.toggle('low', gf < .32 && !broken);
      this.el.gdWrap.classList.toggle('brk', broken);
    }
    this.el.guard.style.setProperty('--gg', (gf * 100).toFixed(1));
    this.el.guard.classList.toggle('on', !!p.guard);
    this.el.guard.classList.toggle('broken', broken);

    const t = Math.floor(B.t);
    this.el.hudTime.textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');

    /* 3판 2선승 — 판 스코어 (내 판 : 상대 판) */
    if (this.el.hudRounds) {
      const best = !!(B.bestOf && B.mode === '1v1');
      this.el.hudRounds.classList.toggle('on', best);
      if (best) {
        const w = B.roundWins || { 0: 0, 1: 0 };
        const my = p.team | 0;
        const mine = w[my] | 0, opp = w[1 - my] | 0;
        if (this.el.rdMe.textContent !== String(mine)) this.el.rdMe.textContent = String(mine);
        if (this.el.rdOp.textContent !== String(opp)) this.el.rdOp.textContent = String(opp);
        this.el.rdMe.classList.toggle('win', mine >= 2);
        this.el.rdOp.classList.toggle('op', true);
      }
    }

    for (const it of this.emyEls) {
      const f = clamp(it.ball.hp / it.ball.maxHp, 0, 1) * 100;
      it.bar.style.width = f + '%';
      it.el.classList.toggle('dead', it.ball.dead);
    }

    // 각성 게이지 · 각성 버튼 · 충전 · 재시전 표시
    const labels = SKILL_LABELS[p.char.id] || ['스킬1', '스킬2'];
    const awOn = p.awkT > 0;
    /* 각성 — 체력 아래 · 가드 위 */
    {
      const ap = awkPct(p);
      this.el.awkBar.style.width = ap.toFixed(1) + '%';
      const full = !awOn && p.awk >= AWK.max - .01;
      this.el.awkRow.classList.toggle('full', full);
      this.el.awkRow.classList.toggle('on', awOn);
      const wantTxt = awOn ? '각성 ' + Math.ceil(p.awkT) : full ? '각성!' : '각성';
      if (this.el.awkTxt.textContent !== wantTxt) this.el.awkTxt.textContent = wantTxt;
    }
    /* ⚔️ 2:2 팀전 — 팀 HUD 칩(체력·각성)과 판 스코어 */
    if (B.mode === '2v2') this.syncTeamHud();
    /* 상대 카드 — 체력 · 각성 · 가드 */
    if (this.opp && !this.el.oppCard.classList.contains('hidden')) {
      const o = this.opp;
      const of = clamp(o.hp / o.maxHp, 0, 1) * 100;
      this.el.oppHp.style.width = of.toFixed(1) + '%';
      this.el.oppHp.style.background = of > 55 ? '' : of > 28 ? 'linear-gradient(90deg,#e8cf4a,#ffb03a)' : 'linear-gradient(90deg,#ff5d5d,#ff8a3a)';
      this.el.oppHpText.textContent = Math.max(0, Math.ceil(o.hp));
      const ogf = clamp(o.guardG / GUARD_MAX, 0, 1) * 100;
      this.el.oppGuard.style.width = ogf.toFixed(1) + '%';
      const obrk = o.guardCd > .25 && o.guardG <= .5;
      this.el.oppGdWrap.classList.toggle('low', ogf < 32 && !obrk);
      this.el.oppGdWrap.classList.toggle('brk', obrk);
      const oap = awkPct(o);
      /* 상대 카드 초상 — 각성으로 늙은 스피드왜건이면 그 얼굴로 (#6284) */
      {
        const oav = o.portrait || o.char.id;
        if (this._oppAvId !== oav) {
          this._oppAvId = oav;
          this.el.oppAv.innerHTML = `<img alt="" src="${AVATARS[oav] || AVATARS[o.char.id]}">`;
        }
      }
      this.el.oppAwkBar.style.width = oap.toFixed(1) + '%';
      const ofull = o.awkT <= 0 && o.awk >= AWK.max - .01;
      this.el.oppAwk.classList.toggle('full', ofull);
      this.el.oppAwk.classList.toggle('on', o.awkT > 0);
      const oTxt = o.awkT > 0 ? '각성 ' + Math.ceil(o.awkT) : ofull ? '각성!' : '각성';
      if (this.el.oppAwkTxt.textContent !== oTxt) this.el.oppAwkTxt.textContent = oTxt;
      this.el.oppCard.classList.toggle('dead', !!o.dead);
    }
    /* 각성 중 스킬 버튼 — 이름이 각성기로 바뀌고 금빛으로 빛난다 */
    /* 각성 1번 — 죠나단·체페리는 「생명 파문 오버드라이브」로 바뀐다 */
    const awS1 = awOn && p.char.awS1 ? p.char.awS1 : null;
    const s1Lbl = p.charge ? '' : awS1 ? (awS1.short || awkSkillLabel(p, 's1')) : awOn ? awkSkillLabel(p, 's1') : labels[0];
    /* 각성 2번 — 각성기(디오 시생인 소환 · 죠나단 수중파문 등)로 바뀐다 */
    const awS2 = awOn && p.char.awS2 ? p.char.awS2 : null;
    const s2Lbl = awS2 ? (awS2.short || awkSkillLabel(p, 's2')) : awOn ? awkSkillLabel(p, 's2') : labels[1];
    [this.el.s1, this.el.s2].forEach(el => el.classList.toggle('awaken', awOn));
    /* 각성 스킬은 각자의 쿨다운마다 계속 쓸 수 있다 — «사용 완료» 잠금 없음 (#5648) */
    this.el.s1.classList.remove('awused');
    this.el.s2.classList.remove('awused');
    if (awS1) {
      const i1 = this.el.s1.querySelector('.ico');
      if (i1.textContent !== awS1.ico) i1.textContent = awS1.ico;
      this.el.s1.setAttribute('aria-label', awS1.name + ' (각성 중 1번 자리 · 나뭇잎 내리꽂기)');
    } else if (!p.charge) {
      const i1 = this.el.s1.querySelector('.ico');
      const baseIco1 = (p.char.skills[0] || {}).ico || '☀';
      if (i1.textContent !== baseIco1) i1.textContent = baseIco1;
      this.el.s1.setAttribute('aria-label', ((p.char.skills[0] || {}).name || '스킬1') + ' (스킬1 · 길게 눌러 조준)');
    }
    if (awS2) {
      const i2 = this.el.s2.querySelector('.ico');
      if (i2.textContent !== awS2.ico) i2.textContent = awS2.ico;
      this.el.s2.setAttribute('aria-label', awS2.name + ' (각성 중 2번 자리)');
    } else {
      const i2 = this.el.s2.querySelector('.ico');
      const baseIco = (p.char.skills[1] || {}).ico || '⚔';
      if (i2.textContent !== baseIco) i2.textContent = baseIco;
      const soon2 = !!(p.char.skills[1] && p.char.skills[1].soon);
      this.el.s2.setAttribute('aria-label', ((p.char.skills[1] || {}).name || '스킬2') +
        (soon2 ? ' (2번 스킬 · 준비중)' : ' (스킬2 · 길게 눌러 조준)'));
    }
    this.el.s2.classList.toggle('s2soon', !awOn && !!(p.char.skills[1] && p.char.skills[1].soon));
    /* 3번 자리 — 각성 전 '선도파문/3번', 각성 중 '선라이트' 등 원래 궁극기 */
    this.syncUltSlot(p);
    if (!p.charge) {
      const e1 = this.el.s1.querySelector('.lbl');
      if (e1.textContent !== s1Lbl) e1.textContent = s1Lbl;
    }
    {
      const e2 = this.el.s2.querySelector('.lbl');
      if (e2.textContent !== s2Lbl) e2.textContent = s2Lbl;
    }
    if (p.char.id === 'jonathan') {
      const chg = p.charge ? clamp(p.charge.t / HAMON_S1.maxHold, 0, 1) * 100 : 0;
      this.el.s1.style.setProperty('--chg', chg.toFixed(1));
      this.el.s1.classList.toggle('charging', !!p.charge);
      if (p.charge) {
        const st = hamonStageOf(p.charge.t);
        const s1lbl = this.el.s1.querySelector('.lbl');
        const wantLbl = st + '단';
        if (s1lbl.textContent !== wantLbl) s1lbl.textContent = wantLbl;
      }
    }
    const rcOn = !!p.recast && !p.dead;
    this.el.s2.classList.toggle('recast', rcOn);

    /* 기본 공격 4연타 — 콤보 피프 · 타수 라벨 */
    {
      const stepN = p.m1Step || 0, live = p.m1T > 0 && stepN > 0;
      const fin = live && stepN >= 4;
      this.el.basic.classList.toggle('combo', live);
      this.el.basic.classList.toggle('fin', fin);
      this.el.m1pips.forEach((d, i) => d.classList.toggle('on', live && i < stepN));
      const blbl = this.el.basic.querySelector('.lbl');
      const bcfg = basicOf(p.char.id);
      const idleLbl = bcfg.kind === 'melee' ? '공격' : (bcfg.label || '공격');
      const wantB = fin ? '막타!' : live ? stepN + '타' : idleLbl;
      if (blbl.textContent !== wantB) blbl.textContent = wantB;
    }

    if (B.mode === 'dummy' && this.el.dpStat) {
      const st = B.dummyState || { combo: 0, total: 0 };
      this.el.dpStat.innerHTML = `최근 콤보 <b>${st.combo || 0}</b>타<br>누적 피해 <b>${Math.round(st.total || 0).toLocaleString('ko-KR')}</b>`;
      /* ⚡ 각성 100% 버튼 — 이미 가득 찼거나 각성 중이면 금빛으로 */
      if (this.el.dpAwk) this.el.dpAwk.classList.toggle('full', p.awkT > 0 || p.awk >= AWK.max - .01);
    }

    this.cdVisual(this.el.s1, p.cd.s1, (awS1 || p.char.skills[0]).cd);
    this.cdVisual(this.el.s2, rcOn ? 0 : p.cd.s2, (awS2 || p.char.skills[1]).cd);
    {
      const meta = awOn ? p.char.ult : p.char.s3;
      this.cdVisual(this.el.ult, meta ? p.cd.ult : 0, meta ? meta.cd : 1);
    }
    this.cdVisual(this.el.basic, p.cd.basic, basicOf(p.char.id).cd);

    /* ---- 각성 버튼 (원래 '특별' 버튼 자리) ---- */
    {
      const spEl = this.el.sp;
      spEl.classList.remove('soon', 'used', 'ready');
      const full = !awOn && p.awk >= AWK.max - .01;
      spEl.classList.toggle('full', full);
      spEl.classList.toggle('on', awOn);
      spEl.style.setProperty('--chg', awkPct(p).toFixed(1));
      const l0 = spEl.querySelector('.lbl');
      const wantL = awOn ? '각성중' : full ? '각성!' : '각성';
      if (l0.textContent !== wantL) l0.textContent = wantL;
      const cd0 = spEl.querySelector('.cdn');
      const wantCd = awOn ? Math.ceil(p.awkT) + '' : full ? '' : Math.floor(p.awk) + '%';
      if (cd0.textContent !== wantCd) cd0.textContent = wantCd;
      spEl.classList.toggle('num', !!wantCd);
      const durEl = spEl.querySelector('.dur');
      if (awOn) {
        durEl.style.setProperty('--dur', (clamp(p.awkT / AWK.dur, 0, 1) * 100).toFixed(1));
        durEl.style.opacity = '1';
      } else durEl.style.opacity = '0';
      const cool0 = spEl.querySelector('.cool');
      if (cool0) cool0.style.opacity = '0';
    }
  },

  /* #act-ult(3번) 자리 — 각성 전에는 3번 스킬, 각성 중에는 원래 궁극기.
     3번 스킬이 아직 없는 캐릭터는 '3번 · 준비중'으로 보인다. */
  syncUltSlot(p) {
    const el = this.el.ult;
    if (!el || !p) return;
    const aw = p.awkT > 0;
    const s3 = p.char.s3;
    const ico = aw ? p.char.ult.ico : (s3 ? s3.ico : '③');
    const lbl = aw ? ultLabel(p.char) : s3Label(p.char);
    const i0 = el.querySelector('.ico');
    if (i0.textContent !== ico) i0.textContent = ico;
    const l0 = el.querySelector('.lbl');
    if (l0.textContent !== lbl) l0.textContent = lbl;
    el.classList.toggle('awaken', aw);
    el.classList.remove('awused');   /* 3번 자리도 각성 스킬 잠금 없음 (#5648) */
    el.classList.toggle('s3soon', !aw && !s3);
    el.setAttribute('aria-label', aw
      ? p.char.ult.name + (p.char.id === 'dio'
          ? ' (각성 중 3번 자리 · 「인간의 노력엔 한계가 있다」 컷신 뒤 무다무다 연타)'
          : ' (각성 중 3번 자리 · 원래 궁극기)')
      : (s3 ? s3.name + ' (3번 스킬)' : '3번 스킬 (준비중)'));
  },

  cdVisual(el, cd, max) {
    const cool = el.querySelector('.cool');
    const txt = el.querySelector('.cdn');
    if (cd > 0.05) {
      const frac = clamp(cd / max, 0, 1);
      el.classList.add('used'); el.classList.remove('ready');
      cool.style.opacity = '1';
      cool.style.background = `conic-gradient(rgba(0,0,0,.62) ${frac * 360}deg, rgba(0,0,0,0) 0deg)`;
      txt.textContent = cd >= 1 ? Math.ceil(cd) : cd.toFixed(1);
    } else {
      el.classList.remove('used');
      if (!el.classList.contains('ready')) el.classList.add('ready');
      cool.style.opacity = '0';
      txt.textContent = '';
    }
  },

  /* ---------------- result ---------------- */
  showResult(B) {
    const R = B.result;
    if (!R) return;
    /* 결과 화면 — 마지막 판의 긴 음성(브루포드 카브르·죠나단 수중·스피드왜건 각성)도 멈춘다 */
    try { stopAllCharVoices(); } catch (e) {}
    this.stopCineVoices();
    const win = R.win;
    this.el.resTitle.textContent = win ? '승리!' : '패배…';
    this.el.resTitle.className = win ? 'win' : 'lose';
    const me = R.ranks.find(r => r.isPlayer);
    this.el.resSub.textContent = win
      ? (B.mode === 'ffa' ? '6인 난투에서 최후의 생존자가 되었다.' : B.mode === 'ffa12' ? '12인 대난투를 전부 제압했다.' : B.mode === '2v2' ? 'RED 팀을 전멸시켰다.' : '상대를 K.O.했다.')
      : (B.mode === 'ffa' || B.mode === 'ffa12' ? `생존 순위 ${R.rank}위` : B.mode === '2v2' ? '우리 팀이 전멸했다.' : '상대에게 K.O.당했다.');
    /* 3판 2선승 — 최종 판 스코어를 결과 화면에 남긴다 */
    if (B.bestOf && R.score) this.el.resSub.textContent = `3판 2선승 · ${R.score}  ·  ` + this.el.resSub.textContent;
    this.el.resRanks.innerHTML = R.ranks.map((r, i) =>
      `<div class="rr ${r.isPlayer ? 'me' : ''}" style="--c:${r.char.color}">
        <span class="rk">${i + 1}</span>
        <img alt="" src="${AVATARS[r.portrait || r.char.id] || AVATARS[r.char.id]}">
        <span class="rn"><b class="rnm">${r.char.name}${r.isPlayer ? ' (나)' : ''}</b>${B.mode === '2v2' && (r.team === 0 || r.team === 1) ? `<i class="rt ${r.team === 0 ? 'b' : 'r'}">${r.team === 0 ? 'BLUE' : 'RED'}</i>` : ''}</span>
        <span class="rd">${r.dmg} DMG${r.kills ? ` · ${r.kills} K.O.` : ''}</span>
      </div>`).join('');
    // 우승자(패배 시에는 나를 이긴 상대)의 승리 대사
    const champ = R.ranks[0];
    const q = champ && ((champ.char.lines && champ.char.lines.win) || champ.char.quote);
    if (champ && q) {
      this.el.resQuote.style.setProperty('--c', champ.char.color);
      this.el.resQuote.innerHTML =
        `<img alt="" src="${AVATARS[champ.portrait || champ.char.id] || AVATARS[champ.char.id]}">` +
        `<span class="rq-tx"><b>${champ.char.name}${champ.isPlayer ? ' (나)' : ''} · 승리</b>` +
        `<em>“${q}”</em></span>`;
      this.el.resQuote.classList.remove('hidden');
    } else {
      this.el.resQuote.classList.add('hidden');
      this.el.resQuote.innerHTML = '';
    }
    if (B.bubbles) B.bubbles.length = 0;
    this.el.result.classList.remove('hidden');
    this.el.hud.classList.add('hidden');
    GS.screen = 'result';
  },

  /* ---------------- sizing ---------------- */
  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth, H = window.innerHeight;
    GS.dpr = dpr; GS.W = W; GS.H = H;
    const cv = GS.cv;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';

    if (GS.B) {
      const old = GS.B.bounds;
      const oldS = GS.S;
      GS.S = worldScale(W, H);
      const ratio = GS.S / (oldS || GS.S);
      /* 🦇 뱀서류는 인원 표대로 — 창을 돌렸다고 적 숫자(소환수 포함)로 배율을 다시 잡지 않는다 (#9026) */
      const vopt = (typeof VSURV !== 'undefined' && VSURV.isOn && VSURV.isOn())
        ? { survive: true, partyN: (VSURV.partyN ? VSURV.partyN() : 1) } : null;
      const nb = computeBounds(GS.B.balls.filter(b => !b.isSummon && !b.isViewJos).length, vopt);
      if (old && old.w > 10 && old.h > 10) {
        for (const b of GS.B.balls) {
          b.x = nb.x + (b.x - old.x) / old.w * nb.w;
          b.y = nb.y + (b.y - old.y) / old.h * nb.h;
          b.r = b.char.r * GS.S * (b.rMul || 1);
        }
        for (const p of GS.B.projs) {
          p.x = nb.x + (p.x - old.x) / old.w * nb.w;
          p.y = nb.y + (p.y - old.y) / old.h * nb.h;
          p.r = p.r * ratio;
        }
      }
      GS.B.bounds = nb;
      buildArenaBg();
    }
  },

  loop(ts) {
    /* 다음 프레임을 «먼저» 예약한다 — 이번 프레임에서 예외가 나도 화면이 그대로
       얼어붙지 않는다 (온라인 대전 중 한 번의 오류로 «멈춘 게임판» 이 남던 문제, #7280) */
    requestAnimationFrame(t => this.loop(t));
    try {
      this.step(ts);
    } catch (e) {
      GS.frameErr = (GS.frameErr | 0) + 1;
      GS.lastFrameErr = String((e && e.message) || e);
    }
  },

  step(ts) {
    const dt = Math.min(.05, Math.max(0, (ts - GS.lastT) / 1000)) || .016;
    GS.lastT = ts;
    /* 검증용 일시정지 — 화면을 멈춘 채 한 프레임을 찍을 수 있게 한다 */
    if (GS.freeze) {
      render();
      return;
    }
    if (GS.screen === 'battle' && GS.B) {
      /* 방어 버튼 — 손가락이 사라졌는데 pointerup 을 못 받았으면 가드를 풀어 준다 */
      if (INPUT.guard && this._guardPid !== null && !PTR.down.has(this._guardPid)) {
        INPUT.guard = false; this._guardPid = null; this.el.guard.classList.remove('on');
      }
      /* 이동 패드 — 손가락이 사라졌는데 pointerup 을 못 받았으면(앱 전환·화면 잠금·
         브라우저가 이벤트를 삼킨 경우) 이동 입력을 0 으로 푼다.
         안 그러면 손을 뗏는데도 캐릭터가 그 방향으로 계속 걸어간다 (#8786) */
      if ((INPUT.x || INPUT.y) && this._stickPid != null && !PTR.down.has(this._stickPid)) {
        INPUT.x = 0; INPUT.y = 0; INPUT.active = false;
        this._stickPid = null;
        try { this.el.stick.classList.remove('active'); } catch (e) {}
      }
      let rem = dt;
      let guard = 0;
      while (rem > 0.0001 && guard++ < 5) {
        const s = Math.min(rem, 1 / 60);
        if (GS.B.netGuest && typeof netGuestStep === 'function') netGuestStep(GS.B, s);
        else updateBattle(GS.B, s);
        rem -= s;
      }
      this.updateHud();
    }
    render();
  }
};

/* debug / test hook */
window.__game = {
  GS, UI, CHARS,
  /* 검증 훅 — mapId 를 주면 그 맵으로, 안 주면 룰렛 없이 지금 맵 그대로 바로 시작한다 */
  start(mode, player, opp, mapId) {
    GS.playerId = player || 'jonathan';
    if ((typeof isUnlocked === 'function') && !isUnlocked(GS.playerId)) GS.playerId = 'jonathan';
    GS.mode = mode || '1v1';
    UI.oppId = opp || null;
    if (!UI.oppId) {
      const others = CHARS.filter(c => c.id !== GS.playerId && ((typeof isUnlocked !== 'function') || isUnlocked(c.id)));
      UI.oppId = others[0].id;
    }
    UI.startBattle({ skipRoll: true, mapId: mapId || GS.mapId });
    return this.state();
  },
  cast(slot) { if (GS.B) castSkill(GS.B, GS.B.player, slot); },
  /* 🗺 맵 전용 이벤트를 지금 바로 한 번 — 검증용 (#7298 · #7313) */
  horseNow() { if (!GS.B) return false; johnnyHorseSpawn(GS.B); return true; },
  bookNow() { return GS.B ? rohanBookSpawn(GS.B) : null; },
  snowNow() { return GS.B ? letitgoSnowSpawn(GS.B) : null; },
  knifeNow() { return GS.B ? dioKnifeSpawn(GS.B) : null; },
  zapNow() { return GS.B ? pikachuZapSpawn(GS.B) : null; },
  /* 확률 훅 — 책 판정만 n번 굴려 몇 번 나오는지 (검증용) */
  bookRoll(n) { let c = 0; for (let i = 0; i < (n || 100); i++) if (rohanBookRoll()) c++; return c; },
  castStage(stage) { if (GS.B) castSkill(GS.B, GS.B.player, 's1', { stage }); },
  chargeStart() { return !!(GS.B && beginHamonCharge(GS.B, GS.B.player)); },
  chargeRelease() { return !!(GS.B && releaseHamonCharge(GS.B, GS.B.player)); },
  setHamon(v) {
    const b = GS.B && GS.B.balls.find(x => x.char.id === 'jonathan');
    if (!b) return null;
    b.hamon = v;
    return b.hamon;
  },
  hamon() {
    const b = GS.B && GS.B.balls.find(x => x.char.id === 'jonathan' && !x.dead);
    if (!b) return null;
    return {
      v: +b.hamon.toFixed(1), emp: +b.empower.toFixed(2),
      charge: b.charge ? +b.charge.t.toFixed(2) : null,
      recast: b.recast ? +b.recast.t.toFixed(2) : null,
      domain: b.domain ? +b.domain.t.toFixed(2) : null,
      mark: b.swordMark ? +b.swordMark.t.toFixed(2) : null
    };
  },
  cutin() { return GS.B && GS.B.cutin ? { t: +GS.B.cutin.t.toFixed(2) } : null; },
  /* 검증용 — 시간을 멈춘다(렌더는 계속). 해제하면 그대로 이어진다 */
  freeze(on) {
    if (on) { GS.freezeAt = performance.now(); GS.freeze = true; }
    else { GS.freeze = false; GS.freezeAt = null; }
    return !!GS.freeze;
  },
  guard(on) { INPUT.guard = !!on; return INPUT.guard; },
  dummyMode(m) {
    if (GS.B && GS.B.mode === 'dummy') { GS.B.dummyMode = m; UI.syncDummyPanel(); }
    return GS.B ? GS.B.dummyMode : null;
  },
  resetCd() { UI.resetCooldowns(); return this.state(); },
  /* 연습 더미 전용 — 각성 게이지만 100% 로 채운다 */
  fillAwk() { return UI.fillAwakening(); },
  /* 죠나단 각성 2번 «터콰이즈 블루 오버 드라이브» 검증 */
  jonAwS2() {
    const B = GS.B; if (!B) return null;
    const b = B.balls.find(x => x.char.id === 'jonathan' && !x.dead);
    const W = B.jonWater, C = B.jonCine;
    const t = B.balls.find(o => o.team !== (b ? b.team : 0));
    const at = +jonCineNow(B).toFixed(3);
    let idx = -1;
    for (let i = 0; i < JON_CINE.cuts.length; i++) if (at >= JON_CINE.cuts[i].t) idx = i;
    return {
      casting: !!W, phase: W ? W.phase : null, lvl: W ? +W.lvl.toFixed(3) : 0,
      hit: W ? !!W.hit : false, el: W ? +W.el.toFixed(2) : null,
      playing: JONAWVOICE.isPlaying('aws2'), at: +JONAWVOICE.time('aws2').toFixed(3),
      dur: +JONAWVOICE.duration('aws2').toFixed(3),
      sync: { rise: JONAWS2.rise, shoutAt: JONAWS2.shoutAt, hitAt: JONAWS2.hitAt, endAt: JONAWS2.endAt, drain: JONAWS2.drain },
      cine: C ? { at, idx, cap: idx >= 0 ? JON_CINE.cuts[idx].cap : null,
                  imgs: JONW_IMG.length,
                  loaded: JONW_IMG.map(im => !!(im && im.complete && im.naturalWidth)) } : null,
      label: UI.el.s2.querySelector('.lbl').textContent,
      ico: UI.el.s2.querySelector('.ico').textContent,
      awake: b ? b.awkT > 0 : null, awkT: b ? +b.awkT.toFixed(2) : null,
      cd: b ? +b.cd.s2.toFixed(2) : null,
      enemy: t ? { x: Math.round(t.x), y: Math.round(t.y), hp: Math.round(t.hp), dead: !!t.dead,
                   dist: b ? Math.round(dist(b.x, b.y, t.x, t.y)) : null,
                   spd: Math.round(Math.hypot(t.vx, t.vy)), knockT: +(t.knockT || 0).toFixed(2) } : null,
      water: B.jonWater ? { x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r), bounds: B.bounds } : null,
      nums: B.nums.map(n => n.text)
    };
  },
  /* 각성 1번 «생명 파문 오버드라이브» 검증 — 단계 · 음원 시각 · 더미 위치 · 피해 */
  leaf() {
    const B = GS.B; if (!B) return null;
    const C = B.leafS1;
    const b = C && C.b;
    const t = (C && C.tgt) ? C.tgt : (b ? B.balls.find(o => o.team !== b.team) : null);
    return {
      active: !!C, phase: C ? C.phase : null, hit: C ? !!C.hit : false,
      at: +leafCineNow(B).toFixed(3),
      playing: b ? leafVoiceOf(b).isPlaying('leaf') : false,
      dur: b ? +leafVoiceOf(b).duration('leaf').toFixed(3) : null,
      sync: { shoutAt: LEAF_S1.shoutAt, liftAt: LEAF_S1.liftAt, slamAt: LEAF_S1.slamAt, endAt: LEAF_S1.endAt, dmg: LEAF_S1.dmg },
      imgs: LEAFCINE_IMG.length, loaded: LEAFCINE_IMG.map(im => !!(im && im.complete && im.naturalWidth)),
      pile: !!(LEAFPILE_IMG && LEAFPILE_IMG.complete && LEAFPILE_IMG.naturalWidth),
      label: UI.el.s1.querySelector('.lbl').textContent,
      ico: UI.el.s1.querySelector('.ico').textContent,
      cd: b ? +b.cd.s1.toFixed(2) : null,
      tgt: t ? { x: Math.round(t.x), y: Math.round(t.y), hp: Math.round(t.hp), dead: !!t.dead,
                 spd: Math.round(Math.hypot(t.vx, t.vy)), stun: +(t.stun || 0).toFixed(2) } : null,
      cracks: (B.wallCracks || []).length,
      nums: B.nums.map(n => n.text)
    };
  },
  /* 디오 각성 1번 «얼빠진 놈들!» → 기화냉동법 검증 */
  dioAwS1() {
    const B = GS.B; if (!B) return null;
    const a = B.balls.find(x => x.char.id === 'dio' && !x.dead);
    const C = B.dioS1;
    const o = B.balls.find(x => !x.dead && x.team !== (a ? a.team : 0));
    const at = +dioS1CineNow(B).toFixed(3);
    return {
      cine: C ? { at, panels: DIO_AWS1.panels, hit: !!C.hit, shattered: !!C.shattered,
                  imgs: DIOA1_IMG.length,
                  loaded: DIOA1_IMG.map(im => !!(im && im.complete && im.naturalWidth)) } : null,
      voice: DIOVOICE.isPlaying('aws1'), vat: +DIOVOICE.time('aws1').toFixed(3),
      vdur: +DIOVOICE.duration('aws1').toFixed(3),
      sync: { iceAt: DIO_AWS1.iceAt, shatterAt: DIO_AWS1.shatterAt, endAt: DIO_AWS1.endAt, radius: DIO_AWS1.radius },
      caught: C && C.caught ? C.caught.length : 0,
      enemy: o ? { hp: Math.round(o.hp), dead: !!o.dead, slow: o.slow ? +o.slow.t.toFixed(2) : 0,
                   spd: Math.round(Math.hypot(o.vx, o.vy)), knockT: +(o.knockT || 0).toFixed(2),
                   x: Math.round(o.x), y: Math.round(o.y),
                   d: a ? Math.round(dist(o.x, o.y, a.x, a.y)) : null } : null,
      iceFields: (B.iceFields || []).length,
      label: UI.el.s1.querySelector('.lbl').textContent,
      nums: B.nums.map(n => n.text).slice(-4)
    };
  },
  /* 디오 각성 3번 «인간의 노력엔 한계가 있다» 컷신 + 무다무다 연타 검증 */
  dioAwS3() {
    const B = GS.B; if (!B) return null;
    const a = B.balls.find(x => x.char.id === 'dio' && !x.dead);
    const C = B.dioCine, bd = B.bd;
    const o = B.balls.find(x => !x.dead && x.team !== (a ? a.team : 0));
    const at = +dioCineNow(B).toFixed(3);
    return {
      cine: C ? { at, stage: dioCineStage(at), panels: DIO_AWS3.panels,
                  imgs: DIOCINE_IMG.length,
                  loaded: DIOCINE_IMG.map(im => !!(im && im.complete && im.naturalWidth)) } : null,
      playing: DIOCINEVOICE.isPlaying('aw3'), at: +DIOCINEVOICE.time('aw3').toFixed(3),
      dur: +DIOCINEVOICE.duration('aw3').toFixed(3),
      sync: { mudaAt: DIO_AWS3.mudaAt, finAt: DIO_AWS3.finAt, endAt: DIO_AWS3.endAt, hits: DIO_AWS3.hits },
      bd: bd ? { phase: bd.phase, i: bd.i, n: bd.n, gap: +(bd.gap || 0).toFixed(3),
                 finT: (bd.finT != null ? +bd.finT.toFixed(3) : null),
                 muda: (bd.muda || []).length } : null,
      awake: a ? a.awkT > 0 : null, awkT: a ? +a.awkT.toFixed(2) : null,
      label: UI.el.ult.querySelector('.lbl').textContent,
      enemy: o ? { hp: Math.round(o.hp), dead: !!o.dead, knockT: +(o.knockT || 0).toFixed(2),
                   spd: Math.round(Math.hypot(o.vx, o.vy)), x: Math.round(o.x), y: Math.round(o.y) } : null,
      cracks: (B.wallCracks || []).length,
      nums: B.nums.map(n => n.text).slice(-5)
    };
  },
  /* 체페리 유도 파문 커터 — 칼날이 실제로 적을 따라가는지 */
  zepHoming() {
    const B = GS.B; if (!B) return null;
    const b = B.balls.find(x => x.char.id === 'zeppeli');
    const blades = B.projs.filter(p => p.kind === 'wine').map(p => {
      const t = B.balls.find(o => !o.dead && b && o.team !== b.team);
      return { x: Math.round(p.x), y: Math.round(p.y), home: p.home,
               bounces: p.bounces, spd: Math.round(Math.hypot(p.vx, p.vy)),
               dist: t ? Math.round(dist(p.x, p.y, t.x, t.y)) : null };
    });
    return { blades, base: b ? { x: Math.round(b.x), y: Math.round(b.y) } : null };
  },
  /* 스피드왜건 각성 1번 «스피드왜건 재단» 검증 (#6295) */
  swFound() {
    const B = GS.B; if (!B) return null;
    const b = B.balls.find(x => x.char.id === 'speedwagon' && !x.dead);
    const o = B.balls.find(x => !x.dead && b && x.team !== b.team);
    const hud = UI.el.hudAv.querySelector('img');
    return {
      img: !!(typeof SWFOUND_IMG !== 'undefined' && SWFOUND_IMG && SWFOUND_IMG.complete && SWFOUND_IMG.naturalWidth),
      list: (B.swFounds || []).map(f => ({ x: Math.round(f.x), y: Math.round(f.y), w: Math.round(f.w), h: Math.round(f.h),
        hits: f.hits, age: +(f.age || 0).toFixed(2), brk: +(f.brk == null ? -1 : f.brk).toFixed(2), team: f.team })),
      portrait: b ? (b.portrait || null) : null,
      aim: { on: !!SWF_AIM.on, drag: !!SWF_AIM.drag, ox: Math.round(SWF_AIM.ox || 0), oy: Math.round(SWF_AIM.oy || 0),
        at: b ? (() => { const p = swFoundAimPoint(B, b); return { x: Math.round(p.x), y: Math.round(p.y), far: !!p.far }; })() : null,
        auto: b ? (() => { const p = swFoundAutoPoint(B, b); return { x: Math.round(p.x), y: Math.round(p.y) }; })() : null },
      me: b ? { x: Math.round(b.x), y: Math.round(b.y), awk: b.awkT > 0 } : null,
      hudOld: !!(hud && typeof AVATARS.speedwagon_old === 'string' && hud.src === AVATARS.speedwagon_old),
      label: UI.el.s1.querySelector('.lbl').textContent,
      ico: UI.el.s1.querySelector('.ico').textContent,
      ultName: CHAR_BY_ID.speedwagon.ult.name,
      ultIco: (UI.el.ult ? UI.el.ult.querySelector('.ico').textContent : null),
      ultLabel: (UI.el.ult ? UI.el.ult.querySelector('.lbl').textContent : null),
      enemy: o ? { hp: Math.round(o.hp), dead: !!o.dead, x: Math.round(o.x), y: Math.round(o.y),
        spd: Math.round(Math.hypot(o.vx, o.vy)), knockT: +(o.knockT || 0).toFixed(2) } : null,
      cracks: (B.wallCracks || []).length,
      nums: B.nums.map(n => n.text).slice(-5)
    };
  },
  awaken() { const B = GS.B; if (!B) return false; return tryAwaken(B, B.player); },
  /* 스피드왜건 각성 2번 «재단 보급 투하» 검증 (#6840) */
  swBox() {
    const B = GS.B; if (!B) return null;
    const b = B.balls.find(x => x.char.id === 'speedwagon' && !x.dead);
    const o = B.balls.find(x => !x.dead && b && x.team !== b.team);
    return {
      img: !!(typeof SWBOX_IMG !== 'undefined' && SWBOX_IMG && SWBOX_IMG.complete && SWBOX_IMG.naturalWidth),
      fallT: SW_BOX.fallT, r: +((SW_BOX.r * GS.S).toFixed(1)),
      count: SW_BOX.count, spread: +(SW_BOX.spread * GS.S).toFixed(1), pour: SW_BOX.pour, dmg: SW_BOX.dmg,
      size: +(SW_BOX.w * GS.S).toFixed(1),
      frags: (B.swFrags || []).length, fragMax: SW_BOX.fragMax,
      keep: SW_BOX.keep, squadCount: SW_BOX.squadCount, voxSoft: SW_BOX.voxSoft,
      n: (B.swBoxes || []).length, lite: (B.swBoxes || []).filter(f => f.lite).length,
      list: (B.swBoxes || []).map(f => ({ id: f.id, x: Math.round(f.x), y: Math.round(f.y), t: +(f.t || 0).toFixed(2),
        p: +(clamp(f.t / (f.ft || SW_BOX.fallT), 0, 1)).toFixed(2), delay: +(f.delay || 0).toFixed(2),
        ft: +(f.ft || SW_BOX.fallT).toFixed(2), land: !!f.land, crush: +(f.crush || 0).toFixed(2),
        flying: !!f.voice, team: f.team })),
      aim: { on: !!SWB_AIM.on, drag: !!SWB_AIM.drag, ox: Math.round(SWB_AIM.ox || 0), oy: Math.round(SWB_AIM.oy || 0),
        at: b ? (() => { const p = swBoxAimPoint(B, b); return { x: Math.round(p.x), y: Math.round(p.y), far: !!p.far }; })() : null,
        auto: b ? (() => { const p = swBoxAutoPoint(B, b); return { x: Math.round(p.x), y: Math.round(p.y) }; })() : null },
      me: b ? { x: Math.round(b.x), y: Math.round(b.y), awk: b.awkT > 0, cd2: +(b.cd.s2 || 0).toFixed(2) } : null,
      audio: {
        fall: (() => { try { return +SWBOXV.duration('fall').toFixed(2); } catch (e) { return null; } })(),
        crash: (() => { try { return +SWBOXV.duration('crash').toFixed(2); } catch (e) { return null; } })(),
        playing: (() => { try { return SWBOXV.playing; } catch (e) { return null; } })(),
        last: (() => { try { return SWBOXV.lastStart(); } catch (e) { return null; } })(),
        /* 상자마다 겹쳐 울리는 폴리포닉 목소리 (#6965) */
        poly: (() => { try { return SWBOXVOX.counts(); } catch (e) { return null; } })(),
        bufs: (() => { try { return SWBOXVOX.buffers(); } catch (e) { return null; } })()
      },
      label: UI.el.s2.querySelector('.lbl').textContent,
      ico: UI.el.s2.querySelector('.ico').textContent,
      enemy: o ? { hp: Math.round(o.hp), dead: !!o.dead, x: Math.round(o.x), y: Math.round(o.y),
        spd: Math.round(Math.hypot(o.vx, o.vy)), knockT: +(o.knockT || 0).toFixed(2), stun: +(o.stun || 0).toFixed(2) } : null,
      nums: B.nums.map(n => n.text).slice(-5)
    };
  },
  setAwk(v) {
    const B = GS.B; const b = B && B.player; if (!b) return null;
    b.awk = clamp(+v || 0, 0, AWK.max);
    return +b.awk.toFixed(1);
  },
  awkInfo() {
    const B = GS.B; if (!B) return null;
    const p = B.player;
    return {
      awk: +p.awk.toFixed(1), awkT: +p.awkT.toFixed(2), active: p.awkT > 0,
      noGain: +(p.awNoGainT || 0).toFixed(2),
      labels: {
        s1: UI.el.s1.querySelector('.lbl').textContent,
        s2: UI.el.s2.querySelector('.lbl').textContent,
        ult: UI.el.ult.querySelector('.lbl').textContent,
        sp: UI.el.sp.querySelector('.lbl').textContent
      },
      button: { full: UI.el.sp.classList.contains('full'), on: UI.el.sp.classList.contains('on'),
        cdn: UI.el.sp.querySelector('.cdn').textContent },
      bars: {
        player: [...document.querySelectorAll('#hud .ptag .hpwrap, #hud .ptag .akwrap, #hud .ptag .gdwrap')].map(e => e.className),
        opp: [...document.querySelectorAll('#hud-opp .hpwrap, #hud-opp .akwrap, #hud-opp .gdwrap')].map(e => e.className)
      },
      special: { t: +p.specialT.toFixed(2), healT: +(p.healHoT ? p.healHoT.t : 0).toFixed(2) }
    };
  },
  setGuardFor(id, on) {
    const B = GS.B; if (!B) return false;
    const b = B.balls.find(x => x.char.id === id && !x.dead);
    if (!b) return false;
    if (on) raiseGuard(B, b); else lowerGuard(b);
    return true;
  },
  castFor(id, slot) {
    const b = GS.B && GS.B.balls.find(x => x.char.id === id && !x.dead);
    if (b) castSkill(GS.B, b, slot);
  },
  /* 디오 검증 — 냉기 결장·광선 소거 경로, 얼어붙은 탄환, 나이프 평타 */
  fields() { const B = GS.B; return B ? { ice: (B.iceFields || []).length, beam: (B.beamFields || []).length } : null; },
  projs() {
    const B = GS.B; if (!B) return [];
    return B.projs.map(p => ({ kind: p.kind, x: Math.round(p.x), y: Math.round(p.y),
      vx: Math.round(p.vx), vy: Math.round(p.vy), frozen: !!p.frozen,
      ft: +(p.frozenT || 0).toFixed(2), team: p.owner ? p.owner.team : null }));
  },
  /* 공열안자경 차징 상태 — 차징 중인지, 음원 어디쯤인지, 레이저가 나갔는지 */
  dioS2() {
    const B = GS.B; const b = B && B.balls.find(x => x.char.id === 'dio');
    const st = b && b.dioS2;
    const bm = b && b.dioBeam;
    return { charging: !!st, el: st ? +st.el.toFixed(3) : null, aw: !!(st && st.aw),
             dur: DIO_S2_SYNC.dur, fireAt: DIO_S2_SYNC.fireAt,
             playing: DIOVOICE.isPlaying('s2'), at: +DIOVOICE.time('s2').toFixed(3),
             beam: bm ? {
               t: +bm.t.toFixed(3), dur: +bm.dur.toFixed(2), aw: !!bm.aw,
               base: +bm.base.toFixed(3), ang: +bm.ang.toFixed(3),
               sweep: +(bm.ang - bm.base).toFixed(3),
               span: +(bm.maxA - bm.minA).toFixed(3),
               ticks: bm.ticks, hits: bm.hits
             } : null,
             sync: { dur: DIO_S2_BEAM.dur, sweep: DIO_S2_BEAM.sweep, cycle: DIO_S2_BEAM.cycle,
                     tick: DIO_S2_BEAM.tick, dmg: DIO_S2_BEAM.dmg, dmgBase: DIO_S2_BEAM.dmgBase,
                     len: DIO_S2_BEAM.len },
             lasers: B ? B.fx.filter(f => f.t === 'laser').length : 0,
             beams: B ? (B.beamFields || []).length : 0 };
  },
  /* 디오 각성 2번 시생인 소환 검증 — 셋의 체력·기술·생존 상태 */
  summons() {
    const B = GS.B;
    if (!B) return null;
    const list = (B.summons || []).map(s => ({
      id: s.char.id, sumId: s.sumId || '', cast: s.sumCast || 1,
      name: s.char.short, hp: Math.round(s.hp), maxHp: s.maxHp,
      dead: !!s.dead, cd: +(s.sumCd || 0).toFixed(2), spd: +(s.spdMul || 1).toFixed(2),
      x: Math.round(s.x), y: Math.round(s.y), ui: B.balls.indexOf(s)
    }));
    const alive = list.filter(s => !s.dead);
    const byKind = alive.reduce((m, s) => (m[s.id] = (m[s.id] || 0) + 1, m), {});
    const projs = B.projs.reduce((m, p) => (m[p.kind] = (m[p.kind] || 0) + 1, m), {});
    return { list, count: list.length, alive: alive.length, byKind,
             cast: B.dioSummonCast || 0,
             team: list.length ? B.summons[0].team : null, projs,
             cfg: DIO_SUMMONS.map(s => ({ id: s.id, hp: s.hp, spd: s.spd, cd: s.cd })) };
  },
  /* 스피드왜건 3번 «오거 스트리트 소환» 검증 — 타투·아마토의 상태와 타격 (#5158) */
  swS3() {
    const B = GS.B; if (!B) return null;
    const list = (B.summons || []).filter(s => s.char.id === 'tattoo' || s.char.id === 'amato').map(s => ({
      id: s.char.id, hp: Math.round(s.hp), maxHp: s.maxHp, dead: !!s.dead, gone: !!s.poofGone,
      state: s.swState || null, hit: s.swHit || 0, age: +(s.swAge || 0).toFixed(2),
      x: Math.round(s.x), y: Math.round(s.y), spd: Math.round(Math.hypot(s.vx, s.vy))
    }));
    const e = B.balls.find(o => !o.isSummon && !o.isViewJos && o.team !== (B.player ? B.player.team : 0));
    return {
      summons: list, count: list.length, alive: list.filter(s => !s.dead).length,
      /* 소환 순서·음성 (#5991 · #6023) — 통짜 소리(sw_s3) 한 벌의 박자 위를 따라간다 */
      seq: B.player && B.player.swS3 ? { t: +(B.player.swS3.t || 0).toFixed(3), phase: B.player.swS3.phase,
            tattooAt: B.player.swS3.tattooAt, amatoAt: B.player.swS3.amatoAt,
            tattoo: B.player.swS3.tattoo, amato: B.player.swS3.amatoAtT,
            done: !!B.player.swS3.done } : null,
      /* 타격·등장 시각 검증용 — 시전 경과와 음원 위치를 같이 남긴다 */
      cues: (GS.swLog || []).slice(-12),
      vo: (typeof SPEEDWAGONVOICE !== 'undefined') ? (['s3'].reduce((o, k) => {
        o[k] = { playing: SPEEDWAGONVOICE.isPlaying(k), time: +SPEEDWAGONVOICE.time(k).toFixed(3),
                 dur: +SPEEDWAGONVOICE.duration(k).toFixed(3) };
        return o;
      }, {})) : null,
      label: UI.el.ult.querySelector('.lbl').textContent,
      name: (B.player && B.player.char.s3) ? B.player.char.s3.name : null,
      cd: B.player ? +B.player.cd.ult.toFixed(2) : null,
      enemy: e ? { hp: Math.round(e.hp), dead: !!e.dead, stun: +(e.stun || 0).toFixed(2),
                   knockT: +(e.knockT || 0).toFixed(2), spd: Math.round(Math.hypot(e.vx, e.vy)),
                   x: Math.round(e.x), y: Math.round(e.y) } : null,
      cracks: (B.wallCracks || []).length,
      /* 3번 음성이 언제 울렸는지 (#6023) — 검증용 (이제 «s3» 한 벌뿐) */
      log: (GS.swLog || []).filter(x => x.key === 's3').slice(-12),
      nums: B.nums.map(n => n.text).slice(-8)
    };
  },
  /* 🎩 스피드왜건 군단 검증 (#7958 · #8197) — 마리수·중첩·체력·대형·방어·따라 치기 */
  swSquad() {
    const B = GS.B; if (!B) return null;
    const b = B.balls.find(x => x.char.id === 'speedwagon' && !x.dead);
    const list = (B.balls || []).filter(s => s.isSwSquad && s.summonOwner === b);
    const e = B.balls.find(o => !o.dead && b && o.team !== b.team);
    return {
      meta: (() => { const m = CHAR_BY_ID.speedwagon.awS1; return { ico: m.ico, short: m.short, name: m.name, cd: m.cd }; })(),
      cap: SW_SQUAD.max, slotsUsed: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => (list.find(s => (s.swSlot | 0) === k && !s.dead) ? 1 : 0)),
      label: UI.el.s1.querySelector('.lbl').textContent,
      ico: UI.el.s1.querySelector('.ico').textContent,
      count: list.length, alive: list.filter(s => !s.dead).length,
      list: list.map(s => ({
        id: s.char.id, short: s.char.short, hp: Math.round(s.hp), maxHp: s.maxHp, dead: !!s.dead,
        r: +s.r.toFixed(1), x: Math.round(s.x), y: Math.round(s.y), slot: s.swSlot,
        guard: !!s.swGuard, taken: s.takenMul, face: +(s.face || 0).toFixed(2),
        img: !!(IMG[s.char.id] && IMG[s.char.id].complete && IMG[s.char.id].naturalWidth),
        dist: b ? Math.round(dist(s.x, s.y, b.x, b.y)) : null
      })),
      me: b ? { x: Math.round(b.x), y: Math.round(b.y), awk: b.awkT > 0, guard: !!b.guard,
        hp: Math.round(b.hp), cd1: +(b.cd.s1 || 0).toFixed(2) } : null,
      enemy: e ? { hp: Math.round(e.hp), dead: !!e.dead, x: Math.round(e.x), y: Math.round(e.y) } : null,
      projs: (B.projs || []).filter(p => p.kind === 'minihat').length,
      boxes: (B.swBoxes || []).filter(f => f.quiet).length,
      ring: list.filter(s => !s.dead).map(s => ({ slot: s.swSlot, ring: swSquadRing(s.swSlot || 0).ring, R: Math.round(swSquadRing(s.swSlot || 0).R), a: +swSquadRing(s.swSlot || 0).a.toFixed(2) })),
      ult: (() => { const m = CHAR_BY_ID.speedwagon.ult; return { ico: m.ico, name: m.name, cd: m.cd, cry: m.cry || null, tag: m.tag || null }; })(),
      ultLabel: UI.el.ult ? UI.el.ult.querySelector('.lbl').textContent : null,
      ultIco: UI.el.ult ? UI.el.ult.querySelector('.ico').textContent : null,
      dmgLog: (GS.dmgLog || []).filter(x => /^swsq/.test(x[2])).slice(-40),
      nums: B.nums.map(n => n.text).slice(-6)
    };
  },
  /* 스피드왜건 1번 «톱니 모자» 검증 — 붙어서 도는 중인지, 몇 타 남았는지 (#5170 · #5184) */
  hat() {
    const B = GS.B; if (!B) return null;
    const p = B.projs.find(x => x.kind === 'hat');
    const e = p && p.spinTgt;
    return p ? {
      phase: p.phase, latched: !!p.latched, ticks: p.ticks || 0,
      orbitT: +(p.orbitT || 0).toFixed(2), spin: +p.spin.toFixed(1),
      x: Math.round(p.x), y: Math.round(p.y),
      dist: e ? Math.round(dist(p.x, p.y, e.x, e.y)) : null,
      orbitR: e ? Math.round(e.r + SW_S1.orbitR * GS.S) : null,
      dmg: p.dmg, ticksLeft: p.ticks || 0,
      target: e ? { hp: Math.round(e.hp), dead: !!e.dead } : null,
      life: +p.life.toFixed(2),
      /* #5761 — 클립 소리 네 토막의 진행 상태 */
      aPart: p.aPart, aT: +(p.aT || 0).toFixed(3),
      tearAt: p.aTearAt != null ? +p.aTearAt.toFixed(3) : null
    } : null;
  },
  /* #5761 — 스피드왜건 모자 소리 네 토막의 상태(길이·재생 여부·현재 위치) */
  swAudio() {
    const B = GS.B; if (!B) return null;
    const p = B.projs.find(x => x.kind === 'hat');
    const keys = ['throw', 'wind', 'tear', 'line'];
    const o = { playing: SWVOICE.playing, playingWind: SWWINDVOICE.playing,
      hat: p ? { phase: p.phase, aPart: p.aPart, aT: +(p.aT || 0).toFixed(3), windOn: !!p.windOn } : null, keys: {} };
    for (const k of keys) {
      const V = k === 'wind' ? SWWINDVOICE : SWVOICE;
      o.keys[k] = { dur: +V.duration(k).toFixed(3), on: V.isPlaying(k), at: +V.time(k).toFixed(3) };
    }
    o.log = (GS.swLog || []).filter(x => ['throw', 'wind', 'tear', 'line', 'wind-stop'].indexOf(x.key) >= 0).slice(-14);
    o.cd = B.player ? +B.player.cd.s1.toFixed(2) : null;
    return o;
  },
  /* 디오 각성 2번 «시생인 소환» 검증 — 이름이 불린 시각에 하나씩 튀어나왔는지 */
  dioSummon() {
    const B = GS.B;
    if (!B) return null;
    const Q = B.dioSummonSeq;
    const vkey = Q ? (Q.key || 'aws2') : 'aws2';
    const plan = Q && Q.pops ? Q.pops : DIO_AWS2.pops;
    return {
      active: !!Q,
      cast: Q ? (Q.cast || 1) : null,
      casts: B.dioSummonCast || 0,
      first: Q ? !!Q.first : null,
      voiceKey: vkey,
      at: Q ? +(Q.at || 0).toFixed(3) : null,
      voice: DIOVOICE.isPlaying(vkey),
      voiceAt: +DIOVOICE.time(vkey).toFixed(3),
      dur: +DIOVOICE.duration(vkey).toFixed(3),
      endAt: Q && Q.endAt != null ? Q.endAt : DIO_AWS2.endAt,
      cineClass: document.body.classList.contains('dio-s2-cine'),
      plan: plan.map(p => ({ id: p.id, at: p.at })),
      log: Q ? (Q.log || {}) : {},
      spawned: (B.summons || []).filter(s => !s.dead).map(s => ({ id: s.char.id, x: Math.round(s.x), y: Math.round(s.y), hp: Math.round(s.hp) }))
    };
  },
  dioVoice() {
    const b = GS.B && GS.B.balls.find(x => x.char.id === 'dio');
    return { pending: !!(b && b.dioUltPending), playing: DIOVOICE.isPlaying('ult'),
      t: +DIOVOICE.time('ult').toFixed(2), dur: +DIOVOICE.duration('ult').toFixed(2),
      basicDur: +DIOVOICE.duration('basic').toFixed(2) };
  },
  /* 파문 커터 검증 — 음원의 "파우!" 네 번에 칼날이(막타는 세 자루가) 그 시각에 나갔는지 */
  zepS1() {
    const B = GS.B; const b = B && B.balls.find(x => x.char.id === 'zeppeli');
    const st = b && b.zepS1;
    return { casting: !!st, i: st ? st.i : null, el: st ? +st.el.toFixed(3) : null,
             playing: ZEPVOICE.isPlaying('s1'), at: +ZEPVOICE.time('s1').toFixed(3),
             dur: +ZEPVOICE.duration('s1').toFixed(3),
             sync: { skip: ZEP_S1_SYNC.skip, onsets: ZEP_S1_SYNC.onsets, shots: ZEP_S1_SYNC.shots, dmg: ZEP_S1_SYNC.dmg },
             totalDmg: ZEP_S1_SYNC.dmg * ZEP_S1_SYNC.blades,
             blades: B ? B.projs.filter(p => p.kind === 'wine').length : 0,
             log: (b && b.zepLog) || [] };
  },
  /* 토네이도 오버 드라이브 검증 — 음원의 회오리 소리·마무리 폭발 시각에 맞았는지 */
  zepS2() {
    const B = GS.B; const b = B && B.balls.find(x => x.char.id === 'zeppeli');
    const st = b && b.zepS2;
    const tn = b && b.tornado;
    return { pending: !!st, el: st ? +st.el.toFixed(3) : null,
             playing: ZEPVOICE.isPlaying('s2'), at: +ZEPVOICE.time('s2').toFixed(3),
             dur: +ZEPVOICE.duration('s2').toFixed(3),
             sync: { skip: ZEP_S2_SYNC.skip, dashAt: ZEP_S2_SYNC.dashAt, endAt: ZEP_S2_SYNC.endAt },
             tornado: tn ? { t: +tn.t.toFixed(3), hits: tn.n, sync: tn.sync } : null,
             dashT: b && b.dash ? +b.dash.t.toFixed(3) : null,
             log: (b && b.zepS2Log) || [] };
  },
  zepVoice() {
    return { s1: { playing: ZEPVOICE.isPlaying('s1'), t: +ZEPVOICE.time('s1').toFixed(3),
                   dur: +ZEPVOICE.duration('s1').toFixed(3), last: ZEPVOICE.lastStart() },
             s2: { playing: ZEPVOICE.isPlaying('s2'), t: +ZEPVOICE.time('s2').toFixed(3),
                   dur: +ZEPVOICE.duration('s2').toFixed(3) } };
  },
  /* #act-ult(3번) 자리 검증 — 각성 전 '선도파문/3번', 각성 후 원래 궁극기 */
  s3() {
    const B = GS.B; const b = B && B.player;
    if (!b) return null;
    const el = UI.el.ult;
    const meta = b.awkT > 0 ? b.char.ult : b.char.s3;
    return {
      id: b.char.id, awake: b.awkT > 0, awkT: +b.awkT.toFixed(2),
      label: el.querySelector('.lbl').textContent,
      ico: el.querySelector('.ico').textContent,
      soon: el.classList.contains('s3soon'), awaken: el.classList.contains('awaken'),
      cd: +b.cd.ult.toFixed(2),
      has: !!b.char.s3, name: meta ? meta.name : null,
      playing: VOICE.isPlaying('s3'), at: +VOICE.time('s3').toFixed(3), dur: +VOICE.duration('s3').toFixed(3),
      stage: b.jonS3 ? b.jonS3.step : null,
      sync: { thrust: JON_S3.thrust, hit: JON_S3.hit, fist: JON_S3.fist, dmg: JON_S3.dmg },
      /* 조준 표시가 지금 무엇을 그리고 있는지 — 실제 판정값과 같이 돌려준다 */
      aim: {
        active: AIM.active, slot: AIM.slot,
        shape: AIM.active && AIM.slot === 'ult'
          ? (b.awkT > 0 ? ((AIM_SKILL_SHAPE[b.char.id] || {}).ult || {}).t : ((AIM_S3_SHAPE[b.char.id] || {}).t || null))
          : null,
        hitbox: { radius: JON_S3.radius, half: JON_S3.half, center: JON_S3.center }
      },
      nums: B.nums.map(n => n.text)
    };
  },
  /* 체페리 3번(각성 전) 검증 — 방전 단계 · 붙은 전류(감전) · 조준 표시 */
  zepS3() {
    const B = GS.B;
    const b = B && B.balls.find(x => x.char.id === 'zeppeli');
    if (!b) return null;
    const st = b.zepS3, tt = b.zepTether;
    return {
      casting: !!st, step: st ? st.step : null, el: st ? +st.el.toFixed(3) : null,
      playing: ZEPVOICE.isPlaying('s3'), at: +ZEPVOICE.time('s3').toFixed(3),
      dur: +ZEPVOICE.duration('s3').toFixed(3),
      sync: { thrust: ZEP_S3.thrust, strike: ZEP_S3.strike, flash: ZEP_S3.flash,
              dmg: ZEP_S3.dmg, tether: ZEP_S3.tether },
      tether: tt ? { t: +tt.t.toFixed(2), n: tt.n || 0, dmg: tt.dmg,
                     dist: Math.round(dist(b.x, b.y, tt.tgt.x, tt.tgt.y)),
                     tgtHp: Math.round(tt.tgt.hp), tgtDead: !!tt.tgt.dead } : null,
      hp: Math.round(b.hp),
      aim: {
        active: AIM.active, slot: AIM.slot,
        shape: AIM.active && AIM.slot === 'ult'
          ? (isAwakened(b) ? ((AIM_SKILL_SHAPE[b.char.id] || {}).ult || {}).t : ((AIM_S3_SHAPE[b.char.id] || {}).t || null))
          : null,
        hitbox: { radius: ZEP_S3.radius, half: ZEP_S3.half, center: ZEP_S3.center }
      }
    };
  },
  /* 체페리 궁극기 검증 — 음원 시각 · 비트다운 단계 · 날아갔는지 */
  zepUlt() {
    const B = GS.B;
    const b = B && B.balls.find(x => x.char.id === 'zeppeli');
    if (!b) return null;
    const bd = B.bd;
    const v = bd && bd.v;
    return {
      playing: ZEPVOICE.isPlaying('ult'), at: +ZEPVOICE.time('ult').toFixed(3),
      dur: +ZEPVOICE.duration('ult').toFixed(3), ultT0: !!b.ultT0,
      sync: ZEP_ULT_SYNC,
      phase: bd ? bd.phase : null, i: bd ? bd.i : null, n: bd ? bd.n : null,
      launched: bd ? !!bd.launched : null,
      finT: bd && bd.finT != null ? bd.finT : null,
      /* 체페리 컷신 검증 — 몇 번째 칸이 떠 있는지 · 그림이 로드됐는지 */
      cine: (() => {
        const C = B.zepCine;
        if (!C) return null;
        const at = +ultNow(b).toFixed(3);
        let idx = -1;
        for (let i = 0; i < ZEP_CINE.cuts.length; i++) if (at >= ZEP_CINE.cuts[i].t) idx = i;
        return {
          at, idx, cuts: ZEP_CINE.cuts.map(k => k.t), cap: idx >= 0 ? ZEP_CINE.cuts[idx].cap : null,
          imgs: ZEPCINE_IMG.length,
          loaded: ZEPCINE_IMG.map(im => !!(im && im.complete && im.naturalWidth)),
          grab: !!(bd && bd.zepGrab), zepFx: bd ? +(bd.zepFx || 0).toFixed(2) : null
        };
      })(),
      victim: v ? { x: Math.round(v.x), y: Math.round(v.y), dead: !!v.dead,
                    knockT: +(v.knockT || 0).toFixed(2), spd: Math.round(Math.hypot(v.vx, v.vy)),
                    hp: Math.round(v.hp) } : null,
      label: UI.el.ult.querySelector('.lbl').textContent,
      name: b.char.ult.name
    };
  },
  /* 기본 공격 1~3타 주먹 소리 검증 */
  punch() {
    return {
      last: PUNCHVOICE.lastStart(),
      durs: { p1: PUNCHVOICE.duration('p1'), p2: PUNCHVOICE.duration('p2'), p3: PUNCHVOICE.duration('p3') },
      muted: !!(typeof SFX !== 'undefined' && SFX && SFX.muted)
    };
  },
  /* 스칼렛 오버드라이브 명중 "팡" 검증 — 1·2단 / 3단 */
  bang() {
    return { last: BANGVOICE.lastStart(),
             durs: { bang12: BANGVOICE.duration('bang12'), bang3: BANGVOICE.duration('bang3') },
             playing: BANGVOICE.isPlaying('bang12') || BANGVOICE.isPlaying('bang3') };
  },
  /* 벽꿍 소리 검증 */
  wall() {
    return { last: WALLVOICE.lastStart(), dur: WALLVOICE.duration('crash'), playing: WALLVOICE.isPlaying('crash') };
  },
  /* 파문 커터 칼날 소리 검증 */
  knife() {
    return { last: KNIFEVOICE.lastStart(),
             durs: { draw: KNIFEVOICE.duration('draw'), slice: KNIFEVOICE.duration('slice') } };
  },
  audio() {
    return {
      state: AUDIO_ENGINE.state(),
      bufs: AUDIO_ENGINE.info(),
      voice: VOICE.lastStart(), dio: DIOVOICE.lastStart(), zep: ZEPVOICE.lastStart(),
      durs: { s1: DIOVOICE.duration('s1'), s2: DIOVOICE.duration('s2'),
              basic: DIOVOICE.duration('basic'), ult: DIOVOICE.duration('ult'),
              zepS1: ZEPVOICE.duration('s1'), zepS2: ZEPVOICE.duration('s2'),
              jonS3: VOICE.duration('s3') }
    };
  },
  basicInfo(id) { const c = basicOf(id); return { name: c.name, dmg: c.dmg, cd: c.cd, proj: c.proj || null, kind: c.kind }; },
  basicCd() { const b = GS.B && GS.B.player; return b ? +b.cd.basic.toFixed(2) : null; },
  special() {
    const B = GS.B; if (!B) return null;
    const p = B.player;
    return {
      id: p.char.id, has: !!specialOf(p.char.id), t: +p.specialT.toFixed(2), cd: +p.specialCd.toFixed(2),
      active: p.specialT > 0, buttonOn: UI.el.sp ? UI.el.sp.classList.contains('on') : null,
      buttonSoon: UI.el.sp ? UI.el.sp.classList.contains('soon') : null,
      label: UI.el.sp ? UI.el.sp.querySelector('.lbl').textContent : null,
      healT: +(p.healHoT ? p.healHoT.t : 0).toFixed(2),
      hp: Math.round(p.hp), max: p.maxHp,
      guard: { on: !!p.guard, g: +p.guardG.toFixed(1) },
      m1Mul: +specialM1Mul(p).toFixed(2), skillMul: +spSkillMul(p).toFixed(2)
    };
  },
  roster() { return { unlocked: (typeof UNLOCKED_IDS !== 'undefined' ? UNLOCKED_IDS.slice() : []), locked: (typeof LOCKED_IDS !== 'undefined' ? LOCKED_IDS.slice() : []) }; },
  pressSpecial() { return GS.B ? castSpecial(GS.B, GS.B.player) : false; },
  bd() { const b = GS.B; return b && b.bd ? { a: b.bd.a.char.id, v: b.bd.v.char.id, phase: b.bd.phase, i: b.bd.i, n: b.bd.n,
    sync: b.bd.sync ? { flurryAt: b.bd.sync.flurryAt, finAt: b.bd.sync.finAt, endAt: b.bd.sync.endAt, dio: !!b.bd.sync.dio, gap: b.bd.gap } : null } : null; },
  bubbles() {
    const B = GS.B;
    if (!B) return [];
    return B.bubbles.map(x => ({
      id: x.b.char.id, player: !!x.b.isPlayer, text: x.text, pri: x.pri,
      life: +x.life.toFixed(2), x: Math.round(x.rx || 0), y: Math.round(x.ry || 0),
      w: Math.round(x.rw || 0), h: Math.round(x.rh || 0)
    }));
  },
  talk(id, text) {
    const b = GS.B && GS.B.balls.find(x => x.char.id === id);
    if (!b) return false;
    say(GS.B, b, text, { force: true, pri: 99 });
    return true;
  },
  state() {
    const B = GS.B;
    if (!B) return { screen: GS.screen, battle: null };
    return {
      screen: GS.screen, mode: B.mode, started: B.started, over: B.over,
      t: +B.t.toFixed(2), countdown: +B.countdown.toFixed(2),
      player: { id: B.player.char.id, hp: Math.round(B.player.hp), max: B.player.maxHp, cd: { ...B.player.cd },
        awk: +B.player.awk.toFixed(1), awkT: +B.player.awkT.toFixed(2), awkNoGain: +(B.player.awNoGainT || 0).toFixed(2),
        hamon: +B.player.hamon.toFixed(1), empower: +B.player.empower.toFixed(2),
        healT: +(B.player.healHoT ? B.player.healHoT.t : 0).toFixed(2),
        tornado: B.player.tornado ? +B.player.tornado.t.toFixed(2) : 0,
        charge: B.player.charge ? +B.player.charge.t.toFixed(2) : null,
        m1Step: B.player.m1Step || 0, m1T: +(B.player.m1T || 0).toFixed(2),
        specialT: +(B.player.specialT || 0).toFixed(2), specialCd: +(B.player.specialCd || 0).toFixed(2),        recast: B.player.recast ? +B.player.recast.t.toFixed(2) : null,
        domain: B.player.domain ? +B.player.domain.t.toFixed(2) : null,
        stun: +(B.player.stun || 0).toFixed(2),
        guard: { on: !!B.player.guard, g: +B.player.guardG.toFixed(1), t: +B.player.guardT.toFixed(2), cd: +B.player.guardCd.toFixed(2) } },
      balls: B.balls.map(b => ({ id: b.char.id, hp: Math.round(b.hp), dead: b.dead, x: Math.round(b.x), y: Math.round(b.y), dmg: Math.round(b.dmgDealt),
        guard: !!b.guard, g: Math.round(b.guardG), mark: b.swordMark ? +b.swordMark.t.toFixed(2) : 0, dot: b.dot ? +b.dot.t.toFixed(2) : 0, dummy: !!b.isDummy,
        /* 🩸 출혈 남은 시간 (#10447) — 검증용 */
        bl: b.bleed ? +Math.max(0, b.bleed.t || 0).toFixed(2) : 0,
        blDmg: b.bleed ? Math.round(b.bleed.dmg || 0) : 0,
        stun: +(b.stun || 0).toFixed(2), gb: +(b.guardBrokenT || 0).toFixed(2),
        healT: +(b.dummyRegenDelay || 0).toFixed(2) })),
      projs: B.projs.length, fx: B.fx.length, result: B.result,
      /* 🗺 맵 전용 이벤트 검증용 (#7298 · #7313) */
      mapEv: {
        map: GS.mapId,
        jhT: +(B.jhT || 0).toFixed(2), rbT: +(B.rbT || 0).toFixed(2),
        lgT: +(B.lgT || 0).toFixed(2), dkT: +(B.dkT || 0).toFixed(2), pkT: +(B.pkT || 0).toFixed(2),
        rolls: B.evRolls | 0, fired: B.evFired | 0,
        snowN: B.evSnow | 0, knifeN: B.evKnife | 0, zapN: B.evZap | 0,
        horse: B.johnnyHorse ? { phase: B.johnnyHorse.phase, x: Math.round(B.johnnyHorse.x), y: Math.round(B.johnnyHorse.y),
          sx: Math.round(B.johnnyHorse.sx), sy: Math.round(B.johnnyHorse.sy),
          ex: Math.round(B.johnnyHorse.ex), ey: Math.round(B.johnnyHorse.ey),
          vx: Math.round(B.johnnyHorse.vx), vy: Math.round(B.johnnyHorse.vy) } : null,
        books: (B.books || []).map(k => ({ x: Math.round(k.x), y: Math.round(k.y), rot: +k.rot.toFixed(2),
          sx: Math.round(k.sx), sy: Math.round(k.sy), ex: Math.round(k.ex), ey: Math.round(k.ey),
          vx: Math.round(k.vx), vy: Math.round(k.vy) })),
        snows: (B.snows || []).map(k => ({ x: Math.round(k.x), y: Math.round(k.y), kind: k.kind | 0,
          age: +(k.age || 0).toFixed(2), rot: +(k.rot || 0).toFixed(2) })),
        knives: (B.knives || []).map(k => ({ id: k.id | 0, x: Math.round(k.x), y: Math.round(k.y), mode: k.mode || 'wall',
          ang: +(k.ang || 0).toFixed(2), age: +(k.age || 0).toFixed(2), life: +(k.life || 0).toFixed(2) })),
        zaps: (B.zaps || []).map(k => ({ x: Math.round(k.x), y: Math.round(k.y),
          age: +(k.age || 0).toFixed(2) }))
      },
      dummy: B.mode === 'dummy' ? { mode: B.dummyMode, ...(B.dummyState || {}) } : null,
      bd: B.bd ? { a: B.bd.a.char.id, v: B.bd.v.char.id, phase: B.bd.phase, combo: B.bd.i, n: B.bd.n } : null
    };
  },
  /* ============================================================
     😭 «훌륭한 경치» 거대 죠셉 검증 훅 (#7460 · #7482)
     ============================================================ */
  viewJos() {
    const B = GS.B;
    if (!B) return null;
    /* 호스트는 B.viewJos, 게스트는 스냅샷으로 받은 이벤트 공(#7460) */
    const j = B.viewJos || B.balls.find(b => b.isViewJos) || null;
    const v = (typeof VIEWVOICE !== 'undefined') ? VIEWVOICE : null;
    return {
      mapId: GS.mapId, fired: !!B.viewJosFired, roll: B.viewJosRoll,
      live: !!j, leaving: !!(j && j.leaving), koed: !!(j && j.koed),
      x: j ? Math.round(j.x) : null, y: j ? Math.round(j.y) : null, r: j ? +j.r.toFixed(1) : null,
      hp: j ? Math.round(j.hp) : null, maxHp: j ? Math.round(j.maxHp) : null,
      dead: j ? !!j.dead : null, spd: j ? Math.round(Math.hypot(j.vx, j.vy)) : null,
      vt: j ? +(j.vt || 0).toFixed(2) : null,
      playerR: B.player ? +B.player.r.toFixed(1) : null,
      ratio: (j && B.player) ? +(j.r / B.player.r).toFixed(2) : null,
      voice: v ? { playing: v.isPlaying('shiza'), time: +v.time('shiza').toFixed(2), dur: +v.duration('shiza').toFixed(2) } : null,
      hits: GS.viewJosHits || 0, log: (GS.viewJosLog || []).slice(-3), rolls: (GS.viewJosRolls || []).slice(-6),
      end: GS.viewJosEnd || null,
      balls: B.balls.map(b => ({ id: b.char.id, hp: Math.round(b.hp), dead: !!b.dead,
        x: Math.round(b.x), y: Math.round(b.y), spd: Math.round(Math.hypot(b.vx, b.vy)),
        knockT: +(b.knockT || 0).toFixed(2), stun: +(b.stun || 0).toFixed(2) })),
      nums: B.nums.map(n => n.text).slice(-6)
    };
  },
  /* 시험용 — 30초·50% 판정을 건너뛰고 바로 세운다 */
  viewJosForce() {
    const B = GS.B;
    if (!B) return null;
    if (!B.viewJos) viewJosSpawn(B);
    return this.viewJos();
  },
  /* 시험용 — 다음 30초 판정에 쓸 난수(0~1)를 미리 정한다. null 이면 진짜 난수 */
  viewJosRoll(v) {
    if (v === null || v === undefined) delete GS.viewJosRollOv;
    else GS.viewJosRollOv = +v;
    return GS.viewJosRollOv;
  }
};

document.addEventListener('DOMContentLoaded', () => {
  loadImages().then(() => {
    UI.init();
  });
});
