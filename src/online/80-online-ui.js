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
      slotsBox: $('slots-box'), roomMode: $('room-mode'), roomWait: $('room-wait'),
      roomModeSw: $('room-mode-sw'), roomModeNote: $('room-mode-note'),
      rmsBtns: [...document.querySelectorAll('.rms')],
      lobModes: $('lob-modes'),
      coopBox: $('vs-coop'), coopGo: $('vs-coop-go'), coopNote: $('vs-coop-note'), coopMsg: $('vs-coop-msg'),
      teamBox: $('vs-team'), teamGo: $('vs-team-go'), teamNote: $('vs-team-note'), teamMsgEl: $('vs-team-msg'),
      teamBtns: [...document.querySelectorAll('.vt-btn')],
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
      const r = await netHostRoom(this.roomMode || 'coop');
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
    if (e.lobModes) e.lobModes.addEventListener('click', ev => {
      const b = ev.target && ev.target.closest ? ev.target.closest('.rmode') : null;
      if (!b) return;
      const m = b.getAttribute('data-rmode');
      if (m !== 'coop' && m !== 'duel' && m !== 'team') return;
      SFX.play('ui');
      this.roomMode = m;
      e.lobModes.querySelectorAll('.rmode').forEach(x => {
        const on = x === b;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (e.lobCreate) e.lobCreate.querySelector('span').textContent =
        m === 'duel' ? '1:1 대전 · 2인이 들어올 수 있습니다'
        : m === 'team' ? '⚔️ 2:2 팀전 · 4인 · BLUE vs RED (빈 자리는 AI)'
        : '최대 4인 · 각자 캐릭터를 고르고 전원 준비하면 시작';
    });
    if (e.teamBtns) e.teamBtns.forEach(btn => btn.addEventListener('click', () => {
      SFX.play('ui');
      if (typeof netSetMyTeam === 'function') netSetMyTeam(btn.dataset.team);
      this.syncRoom();
    }));
    /* 🏷 방 종류 바꾸기 (#9508) — 방장이 대기실에서도 모드를 바꿈 */
    if (e.rmsBtns) e.rmsBtns.forEach(btn => btn.addEventListener('click', () => {
      if (NET.role !== 'host') { this.roomModeMsg('방장만 방 종류를 바꿀 수 있습니다', 'err'); return; }
      const m = btn.getAttribute('data-rmode2');
      if (m === NET.room.mode) return;
      SFX.play('ui');
      const r = (typeof netSetRoomMode === 'function') ? netSetRoomMode(m) : { ok: false, msg: '지금은 바꿀 수 없습니다' };
      this.syncRoom();
      if (!r.ok) this.roomModeMsg(r.msg || '', 'err');
      else this.roomModeMsg('방 종류를 «' + (m === 'duel' ? '1:1 대전' : m === 'team' ? '2:2 팀전' : '뱀서류 협동') + '» 로 바꿨습니다 · 전원 다시 준비해 주세요', 'ok');
    }));
    if (e.teamGo) e.teamGo.addEventListener('click', () => {
      SFX.play('ui');
      if (typeof netStartTeamMatch !== 'function') return;
      const r = netStartTeamMatch();
      if (r && !r.ok) this.teamMsg(r.msg || '');
    });
    if (e.readyBtn) e.readyBtn.addEventListener('click', () => {
      SFX.play('ui');
      if (!NET.room.myChar) { this.roomMsg('캐릭터를 먼저 골라 주세요.', 'err'); return; }
      NET.room.myReady = !NET.room.myReady;
      netTrack(true);
      netPingState();
      this.syncRoom();
      netMaybeStart();
      if (NET.room.myReady) this.roomMsg(this.allReady() ? '준비 완료! 전원 준비 완료 — 시작할 수 있습니다.' : '준비 완료! 다른 사람도 준비하면 시작합니다.', 'ok');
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
     · 1부  — PART1_CHARS() : 죠나단·체페리·스피드왜건·디오·브루포드·타커스(6인 모두 해금)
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
        const wip = (typeof isWipChar === 'function') && isWipChar(id);
        return `<button class="pick${locked ? ' locked' : ''}${wip ? ' wip' : ''}" data-id="${id}" style="--c:${c.color}"` +
          ` title="${locked ? c.name + ' — 잠김' : (wip ? c.name + ' — 미완성' : nm)}"${locked ? ' disabled aria-disabled="true"' : ''}>` +
          `<img alt="${c.name}" src="${AVATARS[id]}"><span>${nm}</span>` +
          (wip ? `<i class="pwip">${(typeof WIP_TEXT !== 'undefined') ? WIP_TEXT : '미완성'}</i>` : '') +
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

  /* 라벨도 지금 탭의 실제 해금 상태를 따라간다 — 1부는 «6인 해금 · 잠김 없음» */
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

  /* 이 방의 멤버 목록 — 70-online.js 의 netMembers() (방장 1P, 나머지 입장 순) */
  roomList() {
    try { if (typeof netMembers === 'function') return netMembers(); } catch (e) {}
    return [];
  },

  roomCap() {
    try { if (typeof netRoomCap === 'function') return netRoomCap(); } catch (e) {}
    return NET.room.mode === 'duel' ? 2 : 4;
  },

  /* 지금 접속 중인 인원 전원이 캐릭터를 골랐고 준비 완료인가 (1인이면 1인 준비로 성립) #8537 */
  allReady() {
    const list = this.roomList();
    if (!list.length) return false;
    return list.every(m => !!m.char && !!m.ready);
  },

  waitingNames() {
    return this.roomList().filter(m => !m.char || !m.ready).map(m => m.name || '친구');
  },

  /* 1P~4P 슬롯 — 방 종류(협동 4인 · 1:1 2인)에 맞춰 만든다 (#8500) */
  buildSlots(n) {
    const box = this.el.slotsBox || document.getElementById('slots-box');
    if (!box) return;
    const cap = n || this.roomCap();
    if (this.slotCap === cap && box.children.length === cap) return;
    this.slotCap = cap;
    let html = '';
    for (let i = 0; i < cap; i++) {
      html += '<div class="slot p empty" id="slot-p' + (i + 1) + '">' +
        '<span class="st-tag">' + (i + 1) + 'P</span>' +
        '<button type="button" class="st-team" data-tslot="' + i + '">BLUE</button>' +
        '<span class="st-av">?</span>' +
        '<span class="st-nm">비어 있음</span>' +
        '<span class="st-sub"></span>' +
        '<span class="st-ready">대기</span>' +
        '</div>';
    }
    box.innerHTML = html;
    box.classList.toggle('duel', cap === 2);
    /* ⚔️ 팀전 — 내 자리의 팀 표시를 누르면 BLUE↔RED (남의 자리는 눌리지 않는다)
       방 종류를 바꾸면 슬롯을 다시 그리므로, 리스너는 한 번만 붙인다 (#9508) */
    if (!box.__teamHooked) {
      box.__teamHooked = true;
      box.addEventListener('click', ev => {
        const b = ev.target && ev.target.closest ? ev.target.closest('.st-team.mine') : null;
        if (!b || NET.room.mode !== 'team') return;
        const list = this.roomList();
        const idx = +b.dataset.tslot;
        const m = list[idx];
        const sd = (typeof netTeamSides === 'function') ? netTeamSides() : null;
        let cur = (m && m.team) || (idx < 2 ? 'blue' : 'red');
        if (sd && m) {
          if (sd.blue.some(x => x.key === m.key)) cur = 'blue';
          else if (sd.red.some(x => x.key === m.key)) cur = 'red';
        }
        SFX.play('ui');
        if (typeof netSetMyTeam === 'function') netSetMyTeam(cur === 'blue' ? 'red' : 'blue');
        this.syncRoom();
      });
    }
  },

  syncRoom() {
    const r = NET.room;
    const mode = r.mode === 'duel' ? 'duel' : r.mode === 'team' ? 'team' : 'coop';
    const cap = this.roomCap();
    this.buildSlots(cap);
    const list = this.roomList().slice(0, cap);
    /* ⚔️ 팀전 — 실제 편성(netTeamSides)과 같은 팀을 슬롯에 보여 준다 */
    const sideMap = {};
    if (mode === 'team' && typeof netTeamSides === 'function') {
      const sd = netTeamSides();
      sd.blue.forEach(m => { if (m) sideMap[m.key] = 'blue'; });
      sd.red.forEach(m => { if (m) sideMap[m.key] = 'red'; });
    }
    /* 슬롯 — 닉네임 · 고른 캐릭터 · 준비 상태 */
    for (let i = 0; i < cap; i++) {
      const el = document.getElementById('slot-p' + (i + 1));
      if (!el) continue;
      const m = list[i];
      const av = el.querySelector('.st-av'), nm = el.querySelector('.st-nm'),
        sub = el.querySelector('.st-sub'), rd = el.querySelector('.st-ready'),
        tag = el.querySelector('.st-tag');
      el.classList.toggle('me', !!m && !!m.me);
      el.classList.toggle('hosty', !!m && !!m.host);
      /* ⚔️ 팀전 — 자리마다 BLUE/RED (내 자리는 버튼) */
      const stTeam = el.querySelector('.st-team');
      if (stTeam) {
        const tm = (m && sideMap[m.key]) || ((m && (m.team === 'blue' || m.team === 'red')) ? m.team : (i < 2 ? 'blue' : 'red'));
        el.classList.toggle('blue', mode === 'team' && tm === 'blue');
        el.classList.toggle('red', mode === 'team' && tm === 'red');
        stTeam.textContent = tm === 'blue' ? 'BLUE' : 'RED';
        stTeam.className = 'st-team' + (tm === 'red' ? ' red' : '') + (m && m.me && mode === 'team' ? ' mine' : '');
        stTeam.style.display = mode === 'team' ? '' : 'none';
      }
      if (m) {
        const c = m.char ? CHAR_BY_ID[m.char] : null;
        el.classList.remove('empty');
        el.classList.toggle('ready', !!m.ready);
        el.style.setProperty('--c', c ? c.color : '#555');
        av.innerHTML = c ? ('<img alt="" src="' + AVATARS[c.id] + '">') : '?';
        nm.textContent = m.name + (m.me ? ' (나)' : '');
        sub.textContent = c ? c.name : '캐릭터 선택 중';
        if (rd) { rd.classList.toggle('on', !!m.ready); rd.textContent = m.ready ? '준비 완료' : '준비 중'; }
        if (tag) tag.textContent = (i + 1) + 'P' + (m.host ? ' · 방장' : '');
      } else {
        el.classList.add('empty'); el.classList.remove('ready');
        el.style.setProperty('--c', '#555');
        av.innerHTML = '?';
        nm.textContent = '친구를 기다리는 중';
        sub.textContent = '';
        if (rd) { rd.classList.remove('on'); rd.textContent = '대기'; }
        if (tag) tag.textContent = (i + 1) + 'P';
      }
    }
    /* 방 종류 */
    if (this.el.roomMode) {
      this.el.roomMode.textContent = mode === 'duel' ? '⚔ 1:1 대전 · 2인'
        : mode === 'team' ? '⚔️ 2:2 팀전 · 최대 4인 · BLUE vs RED' : '🦇 뱀서류 협동 · 최대 4인';
      this.el.roomMode.classList.toggle('duel', mode === 'duel');
      this.el.roomMode.classList.toggle('team', mode === 'team');
    }
    /* 🏷 방 종류 바꾸기 (#9508) — 방장은 누를 수 있고, 게스트는 보기만 */
    if (this.el.rmsBtns && this.el.rmsBtns.length) {
      const isHost = NET.role === 'host';
      this.el.rmsBtns.forEach(b => {
        const on = b.getAttribute('data-rmode2') === mode;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.classList.toggle('locked', !isHost);
        b.disabled = !isHost || !!NET.live;
      });
      if (this.el.roomModeSw) this.el.roomModeSw.classList.toggle('live', !!NET.live);
      if (this.el.roomModeNote) {
        this.el.roomModeNote.textContent = !isHost ? '방장만 바꿀 수 있습니다'
          : NET.live ? '대전이 끝난 뒤에 바꿀 수 있습니다'
          : '방장입니다 — 눌러서 방 종류를 바꿀 수 있습니다';
        this.el.roomModeNote.className = 'rms-note' + (isHost && !NET.live ? ' ok' : '');
      }
    }
    if (this.el.roomCode) this.el.roomCode.textContent = NET.code || '----';
    /* 준비 상태 요약 — 누구를 기다리는지 보여 준다 */
    const waiting = this.waitingNames();
    const all = this.allReady();
    const waitEl = this.el.roomWait;
    if (waitEl) {
      const meIn = list.some(m => m.me);
      if (!meIn) { waitEl.className = 'room-wait'; waitEl.textContent = ''; }
      else if (all) {
        waitEl.className = 'room-wait ok';
        waitEl.textContent = list.length === 1 ? '혼자 준비 완료 — 바로 시작할 수 있습니다'
          : list.length + '인 전원 준비 완료 — 시작할 수 있습니다';
      } else {
        waitEl.className = 'room-wait wait';
        waitEl.textContent = '전원 준비 완료해야 시작합니다 · 대기: ' + waiting.join(', ');
      }
    }
    /* 내 준비 버튼 */
    if (this.el.readyBtn) {
      this.el.readyBtn.classList.toggle('on', !!r.myReady);
      this.el.readyBtn.textContent = r.myReady ? '준비 완료 ✓ (누르면 취소)' : '준비 완료';
    }
    /* 뱀서류 협동 — 방장의 «게임 시작» 은 전원 준비 완료일 때만 (#8500) */
    const box = this.el.coopBox;
    if (box) {
      const on = mode === 'coop';
      box.classList.toggle('hidden', !on);
      if (on) {
        const isHost = NET.role === 'host';
        const go = this.el.coopGo;
        if (go) {
          go.disabled = !(isHost && all);
          go.textContent = isHost ? '🦇 게임 시작' : '🦇 방장이 시작하기를 기다리는 중';
        }
        if (this.el.coopNote) {
          this.el.coopNote.textContent = all
            ? (list.length === 1 ? '혼자서도 바로 시작할 수 있습니다 · 방장이 누르면 시작'
              : list.length + '인 전원 준비 완료 · 방장이 누르면 시작')
            : '방에 있는 인원 전원이 캐릭터를 고르고 «준비 완료» 를 눌러야 방장이 시작할 수 있습니다.';
        }
        /* 방장 — 전원 준비 완료로 바뀌는 순간 «게임 시작» 이 화면에 보이게 (아래에 깔려 찾기 어려웠다) */
        if (go) {
          const readyToGo = isHost && all;
          if (readyToGo && !this._startShown) {
            this._startShown = true;
            setTimeout(() => { try { go.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }, 80);
          } else if (!readyToGo) {
            this._startShown = false;
          }
        }
      }
    }
    /* ⚔️ 2:2 팀전 — 내 팀 · 인원 · 방장 시작 버튼 */
    const teamBox = this.el.teamBox;
    if (teamBox) {
      const on = mode === 'team';
      teamBox.classList.toggle('hidden', !on);
      if (on) {
        const me = list.find(m => m.me) || {};
        const myTeam = me.team === 'red' ? 'red' : 'blue';
        (this.el.teamBtns || []).forEach(b => {
          const sel = b.dataset.team === myTeam;
          b.classList.toggle('on', sel);
          b.setAttribute('aria-pressed', sel ? 'true' : 'false');
        });
        const isHost = NET.role === 'host';
        const chk = (typeof netTeamCanStart === 'function') ? netTeamCanStart() : { ok: false };
        if (this.el.teamGo) {
          this.el.teamGo.disabled = !(isHost && chk.ok);
          this.el.teamGo.textContent = isHost ? '⚔️ 팀전 시작' : '방장이 시작하기를 기다리는 중';
        }
        if (this.el.teamNote) {
          const sides = (typeof netTeamSides === 'function') ? netTeamSides() : { blue: [], red: [] };
          const sideMsg = 'BLUE ' + sides.blue.length + '명 · RED ' + sides.red.length + '명';
          const emptySide = (sides.blue.length + sides.red.length) >= 2 &&
            (!sides.blue.length || !sides.red.length);
          this.el.teamNote.textContent = isHost && !chk.ok
            ? (chk.msg || '전원 준비 완료하면 시작할 수 있습니다.')
            : sideMsg + (emptySide
              ? ' — 한쪽이 비어 시작할 때 한 명을 반대 팀으로 옮긴다 (나머지 빈 자리는 AI)'
              : ' — 빈 자리는 AI가 채운다');
        }
        /* 방장 — 전원 준비 완료로 바뀌면 시작 버튼이 화면에 보이게 */
        const readyGo = isHost && chk.ok;
        if (readyGo && !this._teamShown) {
          this._teamShown = true;
          const go = this.el.teamGo;
          setTimeout(() => { try { go.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {} }, 80);
        } else if (!readyGo) {
          this._teamShown = false;
        }
      }
    }
    /* 캐릭터 그리드 — 내가 고른 것 / 남이 고른 것 */
    const g = this.el.pickGrid;
    if (g) {
      const others = {};
      list.forEach(m => { if (!m.me && m.char) others[m.char] = (others[m.char] || 0) + 1; });
      g.querySelectorAll('.pick').forEach(b => {
        b.classList.toggle('sel', b.dataset.id === r.myChar);
        b.classList.toggle('opp', !!others[b.dataset.id] && b.dataset.id !== r.myChar);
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

  teamMsg(text, kind) {
    const el = this.el.teamMsgEl;
    if (!el) return;
    el.textContent = text || '';
    el.className = 'lob-msg' + (kind ? ' ' + kind : '');
  },

  roomMsg(text, kind) {
    const el = this.el.roomMsg;
    if (!el) return;
    el.textContent = text || '';
    el.className = 'lob-msg' + (kind ? ' ' + kind : '');
  },

  /* 🏷 방 종류 바꾸기 줄의 안내문 (#9508) */
  roomModeMsg(text, kind) {
    const el = this.el.roomModeNote;
    if (!el) return;
    el.textContent = text || '';
    el.className = 'rms-note' + (kind ? ' ' + kind : '');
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
    if (on) {
      const m = NET.room.mode;
      el.textContent = m === 'team' ? 'ONLINE 2:2 TEAM' : m === 'coop' ? 'ONLINE CO-OP' : 'ONLINE 1:1';
    }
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
