/* ============================================================
   ONLINE UI — 로그인 · 로비 · 방 화면
   ============================================================ */
const NETUI = {
  el: {}, picksBuilt: false, toastT: 0,

  init() {
    const $ = id => document.getElementById(id);
    this.el = {
      select: $('scr-select'), auth: $('scr-auth'), lobby: $('scr-lobby'),
      btnOnline: $('btn-online'), btnAccount: $('btn-account'),
      authBack: $('auth-back'), tabs: [...document.querySelectorAll('.auth-tab')],
      form: $('auth-form'), meBox: $('auth-me'), meCard: $('auth-me-card'), authId: $('auth-id'), authPw: $('auth-pw'),
      authGo: $('auth-submit'), authMsg: $('auth-msg'), authCfg: $('auth-config'),
      authOffline: $('auth-offline'), authGo2: $('auth-tolobby'), authOut: $('auth-signout'),
      lobBack: $('lob-back'), lobAcct: $('lob-acct'),
      lobMain: $('lob-main'), lobGuest: $('lob-guest'), lobLogin: $('lob-login'),
      lobCreate: $('lob-create'), lobCode: $('lob-code'), lobJoin: $('lob-join'),
      lobMsg: $('lob-msg'), lobNote: $('lob-note'), rooms: $('lob-rooms'), room: $('lob-room'),
      roomCode: $('room-code'), roomCopy: $('room-copy'), roomLeave: $('room-leave'),
      slotMe: $('slot-me'), slotThem: $('slot-them'), pickGrid: $('pick-grid'), pickBar: $('pick-bar'), pickCount: $('pick-count'),
      readyBtn: $('ready-btn'), roomMsg: $('room-msg'),
      tag: $('online-tag'), toast: $('net-toast')
    };
    this.bind();
    this.buildPicks();
    this.buildSlots();
    this.syncAccount();
    this.syncConfig();
    this.show('scr-select');
  },

  bind() {
    const e = this.el;
    if (e.btnOnline) e.btnOnline.addEventListener('click', () => {
      SFX.play('ui');
      if (!netConfigured()) { this.showLobby(); this.showRooms(); return; }
      if (!NET.user) { this.showAuth('login'); return; }
      this.showLobby(); this.showRooms();
    });
    if (e.btnAccount) e.btnAccount.addEventListener('click', () => {
      SFX.play('ui');
      if (NET.user) { this.showLobby(); this.showRooms(); }
      else this.showAuth('login');
    });
    if (e.authBack) e.authBack.addEventListener('click', () => { SFX.play('ui'); this.show('scr-select'); });
    if (e.authOffline) e.authOffline.addEventListener('click', () => { SFX.play('ui'); this.show('scr-select'); });
    if (e.authGo2) e.authGo2.addEventListener('click', () => { SFX.play('ui'); this.showLobby(); this.showRooms(); });
    if (e.authOut) e.authOut.addEventListener('click', async () => {
      SFX.play('ui');
      await netSignOut();
      this.showAuth('login');
      this.toast('로그아웃했습니다');
    });
    e.tabs.forEach(t => t.addEventListener('click', () => {
      SFX.play('ui');
      this.setTab(t.dataset.atab);
    }));
    if (e.authGo) e.authGo.addEventListener('click', () => this.submitAuth());
    [e.authId, e.authPw].forEach(inp => {
      if (!inp) return;
      inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') this.submitAuth(); });
    });
    if (e.lobBack) e.lobBack.addEventListener('click', () => {
      SFX.play('ui');
      if (NET.live) { netExitMatch(); this.show('scr-select'); return; }
      if (NET.ch) netLeaveRoom(false);
      this.show('scr-select');
    });
    if (e.lobLogin) e.lobLogin.addEventListener('click', () => { SFX.play('ui'); this.showAuth('login'); });
    if (e.lobCreate) e.lobCreate.addEventListener('click', async () => {
      SFX.play('ui');
      e.lobCreate.disabled = true;
      this.msg('방을 만드는 중…', '');
      const r = await netHostRoom();
      e.lobCreate.disabled = false;
      if (!r.ok) { this.msg(r.msg, 'err'); return; }
      this.msg('', '');
      this.showRoom();
      this.toast('방이 만들어졌습니다 · 코드 ' + r.code);
    });
    if (e.lobJoin) e.lobJoin.addEventListener('click', () => this.joinRoom());
    if (e.lobCode) {
      e.lobCode.addEventListener('input', () => {
        e.lobCode.value = e.lobCode.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
      });
      e.lobCode.addEventListener('keydown', ev => { if (ev.key === 'Enter') this.joinRoom(); });
    }
    if (e.roomCopy) e.roomCopy.addEventListener('click', () => this.copyCode());
    if (e.roomLeave) e.roomLeave.addEventListener('click', () => {
      SFX.play('ui');
      netLeaveRoom(false);
      this.showRooms();
      this.msg('방에서 나왔습니다.', '');
    });
    if (e.readyBtn) e.readyBtn.addEventListener('click', () => {
      SFX.play('ui');
      if (!NET.room.myChar) { this.roomMsg('캐릭터를 먼저 골라 주세요.', 'err'); return; }
      NET.room.myReady = !NET.room.myReady;
      netTrack(true);
      netPingState();
      this.syncRoom();
      netMaybeStart();
      if (NET.room.myReady) this.roomMsg('준비 완료! 상대도 준비하면 바로 시작합니다.', 'ok');
      else this.roomMsg('준비를 취소했습니다.', '');
    });
  },

  /* ---------------- 화면 ---------------- */
  show(id) {
    ['scr-select', 'scr-auth', 'scr-lobby'].forEach(k => {
      const el = document.getElementById(k);
      if (!el) return;
      const on = k === id;
      el.classList.toggle('active', on);
      el.style.display = on ? '' : 'none';
      if (on) { el.scrollTop = 0; }
    });
    GS.screen = id === 'scr-select' ? (GS.B ? 'battle' : 'select') : 'lobby';
    const e = this.el;
    if (e.tag) e.tag.classList.toggle('on', id === 'scr-select' && NET.live);
  },

  hideScreens() {
    ['scr-select', 'scr-auth', 'scr-lobby'].forEach(k => {
      const el = document.getElementById(k);
      if (el) { el.classList.remove('active'); el.style.display = 'none'; }
    });
  },

  showAuth(tab) {
    this.show('scr-auth');
    this.syncAccount();
    this.setTab(tab || 'login');
  },

  showLobby() { this.show('scr-lobby'); this.syncAccount(); this.syncConfig(); },

  showRooms() {
    this.showLobby();
    if (this.el.rooms) this.el.rooms.classList.remove('hidden');
    if (this.el.room) this.el.room.classList.add('hidden');
    this.syncAccount();
        this.msg('', '');
  },

  showRoom() {
    this.showLobby();
    if (this.el.rooms) this.el.rooms.classList.add('hidden');
    if (this.el.room) this.el.room.classList.remove('hidden');
    this.syncRoom();
  },

  setTab(which) {
    this.el.tabs.forEach(t => t.classList.toggle('active', t.dataset.atab === which));
    this.authMode = which === 'signup' ? 'signup' : 'login';
    if (this.el.authGo) this.el.authGo.textContent = this.authMode === 'signup' ? '가입하고 시작' : '로그인';
    if (this.el.authPw) this.el.authPw.setAttribute('autocomplete', this.authMode === 'signup' ? 'new-password' : 'current-password');
    this.authMsg('', '');
  },

  /* ---------------- 계정 ---------------- */
  syncAccount() {
    const e = this.el, on = !!NET.user;
    if (e.btnAccount) {
      e.btnAccount.classList.toggle('on', on);
      e.btnAccount.innerHTML = on
        ? `<span>${this.esc(NET.name)}</span><span class="wa">${NET.wins}승 ${NET.losses}패</span>`
        : `<span>로그인</span><span class="wa">온라인</span>`;
    }
    if (e.form) e.form.classList.toggle('hidden', on);
    if (e.meBox) e.meBox.classList.toggle('hidden', !on);
    if (on && e.meCard) {
      e.meCard.innerHTML =
        `<div class="me-card">
           <div class="me-av">🥊</div>
           <div class="me-tx">
             <b>${this.esc(NET.name)}</b>
             <span>로그인됨 · 온라인 1:1</span>
             <div class="me-record"><i>${NET.wins}승</i><i class="l">${NET.losses}패</i></div>
           </div>
         </div>`;
    }
    if (e.lobAcct) {
      e.lobAcct.innerHTML = on
        ? `<b>${this.esc(NET.name)}</b><span>${NET.wins}승 ${NET.losses}패</span>`
        : `<span>로그인 필요</span>`;
    }
    if (e.lobMain) e.lobMain.classList.toggle('hidden', !(on || !netConfigured()));
    if (e.lobGuest) e.lobGuest.classList.toggle('hidden', on || !netConfigured());
    if (e.tabs) e.tabs.forEach(t => t.parentElement && (t.parentElement.style.display = on ? 'none' : ''));
  },

  syncConfig() {
    const bad = !netConfigured();
    const cdnBad = netConfigured() && !!(window.supabase === undefined);
    const html =
      `<b>⚠ 온라인 서버 설정이 아직 비어 있습니다.</b><br>` +
      `이 파일 위쪽의 <code>SUPABASE_URL</code> 과 <code>SUPABASE_ANON_KEY</code> 에 ` +
      `Supabase 프로젝트의 값(Project Settings → API)을 넣으면 로그인과 실시간 대전이 켜집니다. ` +
      `Supabase → Authentication → Providers → Email 에서 <b>Confirm email</b> 을 꺼야 아이디만으로 가입·로그인이 됩니다. ` +
      `지금도 <b>오프라인 1:1 · 난투 · 연습 더미</b>는 그대로 즐길 수 있습니다.`;
    const htmlCdn = `<b>⚠ Supabase 라이브러리를 불러오지 못했습니다.</b><br>인터넷 연결을 확인한 뒤 새로고침해 주세요. 지금도 <b>오프라인 1:1 · 난투 · 연습 더미</b>는 그대로 즐길 수 있습니다.`;
    if (this.el.authCfg) {
      this.el.authCfg.classList.toggle('hidden', !(bad || cdnBad));
      this.el.authCfg.innerHTML = cdnBad ? htmlCdn : html;
    }
    if (this.el.lobNote) {
      this.el.lobNote.classList.toggle('hidden', !(bad || cdnBad));
      this.el.lobNote.innerHTML = cdnBad ? htmlCdn : html;
    }
    if (bad) {
      if (this.el.lobCreate) this.el.lobCreate.disabled = true;
      if (this.el.lobJoin) this.el.lobJoin.disabled = true;
      if (this.el.lobCode) this.el.lobCode.disabled = true;
    }
  },

  async submitAuth() {
    const e = this.el;
    const id = (e.authId && e.authId.value || '').trim();
    const pw = (e.authPw && e.authPw.value) || '';
    if (e.authGo) { e.authGo.disabled = true; }
    this.msg(this.authMode === 'signup' ? '가입하는 중…' : '로그인하는 중…', 'tip');
    const r = await netAuth(this.authMode || 'login', id, pw);
    if (e.authGo) e.authGo.disabled = false;
    this.authMsg(r.msg, r.ok ? 'ok' : 'err');
    if (r.ok) {
      if (e.authPw) e.authPw.value = '';
      this.syncAccount();
      setTimeout(() => { if (NET.user) { this.showLobby(); this.showRooms(); } }, 520);
    }
  },

  /* ---------------- 방 ---------------- */
  /* 오프라인 선택창과 똑같은 탭별 로스터 (#7243)
     · 전체 — ALL_CHARS() : 1~6부 + 특별 전원(21인)
     · 1부  — PART1_CHARS() : 죠나단·체페리·스피드왜건·디오·브루포드·타커스(잠김)
     · 2~6부 — 오프라인 탭(P345.parts)이 쓰는 목록 그대로
     · 특별  — SPECIAL_CHARS() : 아직 비어 있음
     소환 전용 5인(잭·두비·왕첸·타투·아마토)과 1부에서 뺀 3인(스트레이초·다이어·통페티)은
     어느 탭에도 나오지 않는다. */
  pickIds(part) {
    /* 목록은 캐릭터 객체(CHARS)일 수도, id 문자열(P345 탭 목록)일 수도 있다 */
    const toIds = list => (list || []).map(x => (typeof x === 'string' ? x : (x && x.id))).filter(id => !!CHAR_BY_ID[id]);
    const all = (typeof ALL_CHARS === 'function') ? ALL_CHARS() : CHARS;
    if (part === 'all') {
      /* 오프라인 «전체» 탭과 같은 순서 — 1부 → 2·3·4·5·6부 → 특별 */
      const seq = [];
      const push = id => { if (id && seq.indexOf(id) < 0 && CHAR_BY_ID[id]) seq.push(id); };
      toIds((typeof PART1_CHARS === 'function') ? PART1_CHARS() : all).forEach(push);
      ['2', '3', '4', '5', '6'].forEach(p => toIds(this.pickIds(p)).forEach(push));
      toIds((typeof SPECIAL_CHARS === 'function') ? SPECIAL_CHARS() : []).forEach(push);
      toIds(all).forEach(push);          // 목록에 빠진 캐릭터가 있으면 뒤에 붙인다
      return seq;
    }
    if (part === '1') return toIds((typeof PART1_CHARS === 'function') ? PART1_CHARS() : all);
    if (part === 'special') return toIds((typeof SPECIAL_CHARS === 'function') ? SPECIAL_CHARS() : []);
    let list = [];
    try {
      if (typeof P345 !== 'undefined' && P345 && P345.parts && P345.parts[part]) {
        list = (P345.parts[part].list || []).slice();
      }
    } catch (e) {}
    if (!list.length) {
      const of = (typeof PART_OF === 'function') ? PART_OF : (id => (CHAR_BY_ID[id] || {}).part || 1);
      list = all.filter(c => String(of(c.id)) === String(part)).map(c => c.id);
    }
    return toIds(list);
  },

  pickName(c) {
    const p = (typeof PART_OF === 'function') ? PART_OF(c.id) : (c.part || 1);
    return (p === 'special' ? '특별 ' : (p !== 1 ? p + '부 ' : '')) + (c.short || c.name);
  },

  renderPicks() {
    const g = this.el.pickGrid;
    if (!g) return;
    const part = this.pickPart || 'all';
    const ids = this.pickIds(part);
    if (!ids.length) {
      g.innerHTML = '<div class="pick-empty">' +
        (part === 'special' ? '아직 특별 캐릭터가 없어요' : '이 부에 고를 수 있는 캐릭터가 없어요') +
        '</div>';
    } else {
      g.innerHTML = ids.map(id => {
        const c = CHAR_BY_ID[id];
        const locked = (typeof isUnlocked === 'function') && !isUnlocked(id);
        const nm = this.pickName(c);
        return `<button class="pick${locked ? ' locked' : ''}" data-id="${id}" style="--c:${c.color}"` +
          ` title="${locked ? c.name + ' — 잠김' : nm}"${locked ? ' disabled aria-disabled="true"' : ''}>` +
          `<img alt="${c.name}" src="${AVATARS[id]}"><span>${nm}</span>` +
          (locked ? '<i class="plock">🔒</i>' : '') +
          `</button>`;
      }).join('');
      g.querySelectorAll('.pick').forEach(btn => btn.addEventListener('click', () => {
        if (btn.disabled || ((typeof isUnlocked === 'function') && !isUnlocked(btn.dataset.id))) return;
        SFX.play('select');
        NET.room.myChar = btn.dataset.id;
        GS.playerId = btn.dataset.id;
        if (NET.ch) { netTrack(true); netPingState(); }
        this.syncRoom();
        netMaybeStart();
      }));
    }
    this.syncPickBar();
    this.syncPickLabel(ids);
    this.syncRoom();
  },

  syncPickBar() {
    const bar = this.el.pickBar;
    if (!bar) return;
    const part = this.pickPart || 'all';
    bar.querySelectorAll('.pb').forEach(b => {
      const on = b.getAttribute('data-ppart') === part;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  },

  /* 라벨도 지금 탭의 실제 해금 상태를 따라간다 — 1부는 «5인 해금 · 타커스 잠김» */
  syncPickLabel(ids) {
    const el = this.el.pickCount;
    if (!el) return;
    const list = ids || [];
    if (!list.length) {
      el.textContent = (this.pickPart === 'special') ? '아직 특별 캐릭터 없음' : '고를 캐릭터 없음';
      return;
    }
    const lock = id => (typeof isUnlocked === 'function') && !isUnlocked(id);
    const locked = list.filter(lock);
    const n = list.length - locked.length;
    const names = locked.map(id => (CHAR_BY_ID[id] && (CHAR_BY_ID[id].short || CHAR_BY_ID[id].name)) || id);
    el.textContent = n + '인 해금 · ' + (names.length ? names.join('·') + ' 잠김' : '잠김 없음');
  },

  buildPicks() {
    if (this.picksBuilt) return;
    this.picksBuilt = true;
    if (!this.pickPart) this.pickPart = 'all';
    if (this.el.pickBar) this.el.pickBar.addEventListener('click', ev => {
      const b = ev.target && ev.target.closest ? ev.target.closest('.pb') : null;
      if (!b) return;
      const p = b.getAttribute('data-ppart'), next = p === 'all' || p === 'special' ? p : String(p | 0);
      if (!p || next === this.pickPart) return;
      SFX.play('ui');
      this.pickPart = next;
      this.renderPicks();
    });
    this.renderPicks();
    /* 잠긴 캐릭터가 기본값으로 잡혔으면 해금된 캐릭터로 되돌린다 */
    if ((typeof isUnlocked === 'function') && !isUnlocked(NET.room.myChar || GS.playerId)) {
      NET.room.myChar = 'jonathan'; GS.playerId = 'jonathan';
      if (NET.ch) { netTrack(true); netPingState(); }
      this.syncRoom();
    }
  },

  buildSlots() {
    const mk = (cls, tag) =>
      `<div class="slot ${cls}" id="slot-${cls}">
         <span class="st-tag">${tag}</span>
         <span class="st-av"></span>
         <span class="st-nm">—</span>
         <span class="st-sub"></span>
         <span class="st-ready">대기</span>
       </div>`;
    if (this.el.pickGrid && this.el.pickGrid.parentElement) {
      const box = document.getElementById('slots-box');
      if (box) box.innerHTML = mk('me', '나') + mk('them', '상대');
    }
  },

  syncRoom() {
    const r = NET.room;
    const meC = CHAR_BY_ID[r.myChar || GS.playerId || 'jonathan'];
    const oppC = r.oppChar ? CHAR_BY_ID[r.oppChar] : null;
    const setSlot = (id, char, name, ready, emptyTxt) => {
      const el = document.getElementById(id);
      if (!el) return;
      const av = el.querySelector('.st-av'), nm = el.querySelector('.st-nm'),
        sub = el.querySelector('.st-sub'), rd = el.querySelector('.st-ready');
      if (char) {
        el.classList.remove('empty');
        el.style.setProperty('--c', char.color);
        av.innerHTML = `<img alt="" src="${AVATARS[char.id]}" style="width:100%;height:100%;border-radius:50%;display:block">`;
        av.style.background = 'transparent';
        nm.textContent = name || char.name;
        sub.textContent = char.name;
      } else {
        el.classList.add('empty');
        el.style.setProperty('--c', '#555');
        av.innerHTML = '?';
        av.style.background = 'rgba(255,255,255,.05)';
        nm.textContent = emptyTxt || '기다리는 중';
        sub.textContent = '';
      }
      if (rd) {
        rd.classList.toggle('on', !!ready);
        rd.textContent = ready ? '준비 완료' : '대기';
      }
    };
    setSlot('slot-me', meC, NET.name || '나', r.myReady);
    setSlot('slot-them', oppC, r.oppName, r.oppReady, r.oppKey ? '상대 정보 없음' : '친구를 기다리는 중');
    if (this.el.roomCode) this.el.roomCode.textContent = NET.code || '----';
    if (this.el.readyBtn) {
      this.el.readyBtn.classList.toggle('on', !!r.myReady);
      this.el.readyBtn.textContent = r.myReady ? '준비 완료 ✓ (누르면 취소)' : '준비 완료';
    }
    const g = this.el.pickGrid;
    if (g) {
      g.querySelectorAll('.pick').forEach(b => {
        b.classList.toggle('sel', b.dataset.id === r.myChar);
        b.classList.toggle('opp', !!r.oppChar && b.dataset.id === r.oppChar && b.dataset.id !== r.myChar);
      });
    }
  },

  copyCode() {
    const code = NET.code || '';
    const done = () => this.toast('방 코드 ' + code + ' 를 복사했습니다');
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = code; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy');
        document.body.removeChild(ta); done();
      } catch (e) { this.toast('코드: ' + code); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(done).catch(fallback);
    } else fallback();
  },

  async joinRoom() {
    const e = this.el;
    const code = (e.lobCode && e.lobCode.value || '').toUpperCase().trim();
    if (code.length !== 4) { this.msg('4자리 방 코드를 입력해 주세요.', 'err'); return; }
    if (e.lobJoin) e.lobJoin.disabled = true;
    this.msg('방에 접속하는 중…', '');
    const r = await netJoinRoom(code);
    if (e.lobJoin) e.lobJoin.disabled = false;
    if (!r.ok) { this.msg(r.msg, 'err'); return; }
    this.msg('', '');
    this.showRoom();
  },

  msg(text, kind) {
    const el = this.el.lobMsg;
    if (!el) return;
    el.textContent = text || '';
    el.className = 'lob-msg' + (kind ? ' ' + kind : '');
  },

  authMsg(text, kind) {
    const el = this.el.authMsg;
    if (!el) return;
    el.textContent = text || '';
    el.className = 'auth-msg' + (kind ? ' ' + kind : '');
  },

  roomMsg(text, kind) {
    const el = this.el.roomMsg;
    if (!el) return;
    el.textContent = text || '';
    el.className = 'lob-msg' + (kind ? ' ' + kind : '');
  },

  toast(text) {
    const el = this.el.toast;
    if (!el) return;
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(this.toastT);
    this.toastT = setTimeout(() => el.classList.remove('on'), 2400);
  },

  onlineTag(on) {
    const el = this.el.tag;
    if (!el) return;
    clearTimeout(this._tagT);
    el.classList.toggle('on', !!on);
    /* 매치 시작 직후에만 잠깐 보여 주고 사라진다 (HUD 를 가리지 않게) */
    if (on) this._tagT = setTimeout(() => el.classList.remove('on'), 6000);
  },

  endBattleUI() {
    try {
      UI.el.hud.classList.add('hidden');
      UI.el.result.classList.add('hidden');
      UI.el.select.classList.remove('active');
      UI.el.select.style.display = 'none';
    } catch (e) {}
    this.onlineTag(false);
    this.showRooms();
  },

  flashMine() { if (this.el.btnAccount) this.el.btnAccount.animate(
    [{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); },

  esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
};

document.addEventListener('DOMContentLoaded', () => {
  NETUI.init();
  netBoot();
});
