/* ============================================================
   ONLINE — Supabase Auth + Realtime
   · 호스트(P1)가 물리·판정·HP·파문·가드·벽꿍·궁극·승패를 담당하고
     상태 스냅샷(≈20Hz)과 이펙트/효과음/컷인 이벤트를 방송한다.
   · 게스트(P2)는 이동·조준·기술 입력을 보내고 화면을 부드럽게 그린다.
   ============================================================ */

/* ▼▼ 여기에 Supabase 프로젝트 값을 넣으세요 (Project Settings → API) ▼▼ */
const SUPABASE_URL = 'https://btgsoqirklllwpkcbzht.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_-rdl0eRbq03zj2IScRCjjQ_jC5vSjO7';
/* ▲▲ 값이 비어 있으면 오프라인 모드는 그대로 동작하고, 온라인 화면에는 안내가 뜹니다 ▲▲ */

const NET_DOMAIN = '@jojo.battle';
const NET_CFG = { snapHz: 20, inputHz: 20, joinWait: 3500, rematchWait: 6000 };

const NET = {
  sb: null, cdnOk: false, booted: false,
  user: null, id: '', name: '', wins: 0, losses: 0,
  role: null, ch: null, code: '', myKey: '',
  live: false, guestReady: false, hostSeen: false,
  room: {
    mode: 'coop',            /* 'coop' = 🦇 뱀서류 협동(최대 4인) · 'duel' = 1:1 대전(2인) · 'team' = ⚔️ 2:2 팀전(4인) */
    myChar: null, myReady: false, oppChar: null, oppReady: false, oppName: '',
    oppKey: null, joined: false, members: 0,
    /* ⚔️ 2:2 팀전 — 내가 고른 팀('blue'/'red') · null 이면 자리 순서대로 자동(1·2P BLUE, 3·4P RED) */
    myTeam: null,
    /* 방 멤버 — Presence + «pick» 방송을 합친 목록 (#8500) */
    peers: {}
  },
  fxQ: [], sparkQ: [], sfxQ: [], voQ: [], bannerQ: [],
  snapT: 0, inT: 0, tick: 0, joinTimer: 0, rematchTimer: 0,
  resultSent: false, statsDone: false, lastGuard: false, startedAnnounced: false,
  /* 상태 동기화·자동 복구용 */
  trackSig: '', trackAt: 0, trackTimer: 0, hbTimer: 0, watchTimer: 0,
  peerSeen: 0, peerWelcomeKey: null,
  startPack: null, startTimer: 0, guestAck: false, matchNo: 0,
  /* 연출 동기화 — 벽 균열은 처음 한 번만 모양을 보내고 그 뒤엔 남은 시간만 (#7280) */
  crackSeq: 0, crkIds: null, mudaSent: null,
  /* 결과 화면 «캐릭터 선택» — 한 번 보내고 잊지 않도록 확인(ack)받을 때까지 다시 보낸다 (#7280) */
  lobbyPack: null, lobbyTimer: 0, lobbyTries: 0, lobbyAckT: 0,
  /* 🎰 지금 슬롯머신 룰렛을 돌리고 있는 매치 번호 (0 = 없음) — start 재수신·스냅샷 복구를 막는다 (#7147) */
  starting: 0,
  reopening: false, reopenAt: 0,
  code_: ''
};

/* ------------------------------------------------------------
   준비 / 계정
   ------------------------------------------------------------ */
function netConfigured() { return !!(SUPABASE_URL && SUPABASE_ANON_KEY); }

function netEmailOf(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.indexOf('@') >= 0) return s.toLowerCase();
  const safe = s.toLowerCase().replace(/[^a-z0-9._-]/g, '');
  return safe ? safe + NET_DOMAIN : '';
}

function netBoot() {
  if (NET.booted) return netConfigured();
  NET.booted = true;
  NET.cdnOk = !!(window.supabase && window.supabase.createClient);
  if (!netConfigured() || !NET.cdnOk) return false;
  try {
    NET.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
    });
  } catch (e) { NET.sb = null; return false; }
  NET.sb.auth.getSession().then(({ data }) => {
    if (data && data.session && data.session.user) netSignedIn(data.session.user);
    else if (typeof NETUI !== 'undefined') NETUI.syncAccount();
  }).catch(() => {});
  NET.sb.auth.onAuthStateChange((ev, session) => {
    if (session && session.user) netSignedIn(session.user);
    else { netSignedOut(); }
  });
  return true;
}

function netSignedIn(user) {
  NET.user = user;
  const meta = user.user_metadata || {};
  NET.id = meta.username || (user.email || '').split('@')[0] || 'player';
  NET.name = meta.username || NET.id;
  NET.wins = meta.wins | 0;
  NET.losses = meta.losses | 0;
  if (NET.room && !NET.room.myChar) NET.room.myChar = ((typeof isUnlocked === 'function' && !isUnlocked(GS.playerId)) ? 'jonathan' : (GS.playerId || 'jonathan'));
  if (typeof NETUI !== 'undefined') {
    NETUI.syncAccount();
    if (NETUI.el && NETUI.el.authMsg) { NETUI.el.authMsg.textContent = ''; }
  }
  if (NET.ch) netTrack();
}

function netSignedOut() {
  NET.user = null; NET.id = ''; NET.name = ''; NET.wins = 0; NET.losses = 0;
  if (NET.ch) { try { NET.ch.untrack(); } catch (e) {} }
  if (typeof NETUI !== 'undefined') NETUI.syncAccount();
}

function netErrText(e) {
  const m = (e && (e.message || e.error_description || e.error)) || '';
  if (/invalid login credentials/i.test(m)) return '아이디 또는 비밀번호가 맞지 않습니다.';
  if (/already registered|user already exists/i.test(m)) return '이미 있는 아이디입니다. 로그인해 주세요.';
  if (/email_address_invalid|email address .*is invalid/i.test(m)) return '가입 확인 메일을 보낼 수 없는 주소라 거부되었습니다. Supabase → Authentication → Providers → Email 에서 "Confirm email"을 끄면 메일 없이 바로 가입·로그인됩니다.';
  if (/over_email_send_rate_limit|email rate limit/i.test(m)) return '확인 메일 발송 한도에 걸렸습니다. Supabase → Authentication → Providers → Email 에서 "Confirm email"을 끄면 메일 없이 바로 가입됩니다.';
  if (/email not confirmed/i.test(m)) return '이메일 확인이 켜져 있어 로그인할 수 없습니다. Supabase → Authentication → Providers → Email 에서 "Confirm email"을 끄면 바로 됩니다.';
  if (/password should be|at least 6|weak password/i.test(m)) return '비밀번호는 6자 이상으로 해주세요.';
  if (/rate limit|too many|over_email_send/i.test(m)) return '시도가 너무 잦습니다. 잠시 후 다시 시도해 주세요.';
  if (/invalid api key|no api key/i.test(m)) return 'Supabase 키가 올바르지 않습니다. anon public 키를 확인해 주세요.';
  if (/failed to fetch|networkerror|load failed/i.test(m)) return '서버에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.';
  return m || '연결에 실패했습니다.';
}

async function netAuth(mode, rawId, pw) {
  if (!netBoot()) {
    return { ok: false, msg: '온라인 서버(Supabase) 설정이 비어 있습니다. 아래 안내를 확인해 주세요.' };
  }
  const email = netEmailOf(rawId);
  if (!email) return { ok: false, msg: '아이디를 입력해 주세요.' };
  if (email.indexOf(NET_DOMAIN) < 0 && email.indexOf('@') < 0) return { ok: false, msg: '아이디 형식이 올바르지 않습니다.' };
  if ((pw || '').length < 6) return { ok: false, msg: '비밀번호는 6자 이상으로 해주세요.' };
  try {
    if (mode === 'signup') {
      const { data, error } = await NET.sb.auth.signUp({
        email, password: pw, options: { data: { username: String(rawId).trim().toLowerCase() } }
      });
      if (error) return { ok: false, msg: netErrText(error) };
      if (data && data.session) { netSignedIn(data.session.user); return { ok: true, msg: '가입 완료! 온라인 대전을 시작합니다.' }; }
      /* 이메일 확인이 켜져 있으면 세션이 없다 → 바로 로그인 재시도 */
      const r = await NET.sb.auth.signInWithPassword({ email, password: pw });
      if (r.error) return { ok: false, msg: netErrText(r.error) };
      if (r.data && r.data.user) netSignedIn(r.data.user);
      return { ok: true, msg: '가입 완료!' };
    }
    const { data, error } = await NET.sb.auth.signInWithPassword({ email, password: pw });
    if (error) return { ok: false, msg: netErrText(error) };
    if (data && data.user) netSignedIn(data.user);
    return { ok: true, msg: '로그인되었습니다.' };
  } catch (e) {
    return { ok: false, msg: netErrText(e) };
  }
}

async function netSignOut() {
  netLeaveRoom(true);
  if (NET.sb) { try { await NET.sb.auth.signOut(); } catch (e) {} }
  netSignedOut();
}

async function netRecordResult(won) {
  if (!NET.user || !NET.sb) return;
  const meta = NET.user.user_metadata || {};
  const wins = (meta.wins | 0) + (won ? 1 : 0);
  const losses = (meta.losses | 0) + (won ? 0 : 1);
  NET.wins = wins; NET.losses = losses;
  try {
    const { data } = await NET.sb.auth.updateUser({ data: { wins, losses } });
    if (data && data.user) NET.user = data.user;
  } catch (e) {}
  if (typeof NETUI !== 'undefined') { NETUI.syncAccount(); NETUI.flashMine(); }
}

/* ------------------------------------------------------------
   채널 / 방
   ------------------------------------------------------------ */
function netMyKey() {
  if (!NET.myKey) NET.myKey = 'p' + Math.random().toString(36).slice(2, 9);
  return NET.myKey;
}

function netMakeCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)];
  return s;
}

function netSend(event, payload) {
  if (NET.capture) { try { NET.capture(event, payload); } catch (e) {} }
  if (!NET.ch) return;
  try {
    const p = NET.ch.send({ type: 'broadcast', event, payload: payload || {} });
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}

/* Presence 는 서버가 초당 몇 회로 제한한다. 너무 자주 보내면
   "Client presence rate limit exceeded" 로 채널이 닫혀 매치 시작이 끊긴다.
   → 같은 값은 다시 보내지 않고, 최소 550ms 간격을 지킨다. */
function netTrack(force) {
  if (!NET.ch || !NET.ch.track) return;
  const r = NET.room;
  const sig = [NET.role || 'guest', NET.name || '', r.myChar || '', !!r.myReady ? 1 : 0, r.myTeam || '', r.mode || 'coop'].join('|');
  const now = Date.now();
  if (!force) {
    if (sig === NET.trackSig && now - (NET.trackAt || 0) < 8000) return;
    if (now - (NET.trackAt || 0) < 600) {
      clearTimeout(NET.trackTimer);
      NET.trackTimer = setTimeout(() => netTrack(true), 620);
      return;
    }
  }
  NET.trackSig = sig; NET.trackAt = now;
  try {
    const p = NET.ch.track({
      role: NET.role || 'guest',
      host: NET.role === 'host',
      name: NET.name || '플레이어',
      char: r.myChar || null,
      ready: !!r.myReady,
      mode: r.mode || 'coop',
      team: r.myTeam || ''
    });
    if (p && p.catch) p.catch(() => {});
  } catch (e) {}
}

/* 지금 방 상태(캐릭터·준비)를 방송으로도 알린다 — Presence 가 끊겨도 서로 맞춘다 */
function netPingState() {
  if (!NET.ch || !NET.room.joined) return;
  netSend('pick', {
    char: NET.room.myChar || null, name: NET.name || '플레이어',
    ready: !!NET.room.myReady, from: netMyKey(), host: NET.role === 'host',
    mode: NET.room.mode || 'coop', team: NET.room.myTeam || ''
  });
}

async function netOpenRoom(code, isHost, mode) {
  if (!netBoot()) return false;
  netCloseChannel();
  NET.code = code; NET.role = isHost ? 'host' : 'guest';
  NET.live = false; NET.hostSeen = false; NET.guestReady = false;
  const keepMode = (mode === 'duel' || mode === 'coop' || mode === 'team') ? mode
    : ((NET.room.mode === 'duel' || NET.room.mode === 'coop' || NET.room.mode === 'team') ? NET.room.mode : 'coop');
  const keepTeam = NET.room.myTeam;
  NET.room = {
    mode: keepMode,
    myTeam: keepTeam || null,
    myChar: NET.room.myChar || GS.playerId || 'jonathan',
    myReady: false, oppChar: null, oppReady: false, oppName: '', oppKey: null, joined: false, members: 0,
    peers: {}
  };
  NET.room.peers[netMyKey()] = {
    key: netMyKey(), name: NET.name || '나', char: NET.room.myChar, ready: false,
    host: !!isHost, mode: keepMode, team: NET.room.myTeam || '', at: Date.now(), seenAt: Date.now()
  };
  NET.peerSeen = 0; NET.peerWelcomeKey = null; NET.startPack = null; NET.guestAck = false;
  NET.trackSig = ''; NET.trackAt = 0;
  const ok = await netBindChannel(code);
  if (!ok) {
    NET.code = '';
    netCloseChannel();
    return false;
  }
  netTrack(true);
  netStartHeartbeat();
  netStartWatchdog();
  return true;
}

/* 채널을 만들고 모든 이벤트를 연결한다 (최초 접속·자동 복구 공용) */
async function netBindChannel(code) {
  const ch = NET.sb.channel('jojoball:' + code, {
    config: { broadcast: { self: true, ack: false }, presence: { key: netMyKey() } }
  });
  NET.ch = ch;
  ch.on('presence', { event: 'sync' }, () => netPresence());
  ch.on('presence', { event: 'join' }, () => netPresence());
  ch.on('presence', { event: 'leave' }, () => { NET.peerSeen = 0; netPresence(); });
  ch.on('broadcast', { event: 'hello' }, ({ payload }) => netOnHello(payload));
  ch.on('broadcast', { event: 'welcome' }, ({ payload }) => netOnWelcome(payload));
  ch.on('broadcast', { event: 'pick' }, ({ payload }) => netOnPick(payload));
  ch.on('broadcast', { event: 'full' }, ({ payload }) => netOnFull(payload));
  ch.on('broadcast', { event: 'start' }, ({ payload }) => netOnStart(payload));
  ch.on('broadcast', { event: 'go' }, () => { NET.guestAck = true; });
  ch.on('broadcast', { event: 'i' }, ({ payload }) => netOnInput(payload));
  ch.on('broadcast', { event: 'a' }, ({ payload }) => netOnAction(payload));
  ch.on('broadcast', { event: 's' }, ({ payload }) => netOnState(payload));
  ch.on('broadcast', { event: 'end' }, ({ payload }) => netOnEnd(payload));
  ch.on('broadcast', { event: 'rematch' }, ({ payload }) => netOnRematch(payload));
  /* 한쪽이 결과 화면에서 «캐릭터 선택» 을 누르면 둘 다 같은 방의 준비 화면으로 돌아온다 */
  ch.on('broadcast', { event: 'lobby' }, ({ payload }) => netOnLobby(payload));
  ch.on('broadcast', { event: 'lobbyAck' }, ({ payload }) => netOnLobbyAck(payload));
  ch.on('broadcast', { event: 'bye' }, ({ payload }) => netOnBye(payload));
  /* 서버가 채널을 닫으면(예: presence rate limit) 스스로 다시 붙는다 */
  try {
    ch.on('system', {}, msg => {
      const st = msg && (msg.status || (msg.payload && msg.payload.status));
      if (st === 'error' || st === 'closed') netKickRecover();
    });
  } catch (e) {}
  return await new Promise(res => {
    let done = false;
    const t = setTimeout(() => { if (!done) { done = true; res(false); } }, 6000);
    try {
      ch.subscribe(status => {
        if (!done && (status === 'SUBSCRIBED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED')) {
          done = true; clearTimeout(t); res(status === 'SUBSCRIBED');
        }
      });
    } catch (e) { done = true; clearTimeout(t); res(false); }
  });
}

/* 방 상태 하트비트 — 1.3초마다 캐릭터/준비 상태를 방송해 서로 놓치지 않게 */
function netStartHeartbeat() {
  clearInterval(NET.hbTimer);
  NET.hbTimer = setInterval(() => {
    if (!NET.room.joined || !NET.ch) return;
    if (NET.ch.state && NET.ch.state !== 'joined') return;
    if (NET.live) return;                 // 대전 중에는 스냅샷이 흐른다
    netPingState();
  }, 1300);
}

/* 채널 감시 — 닫혔으면 3초 안에 다시 붙인다 */
function netStartWatchdog() {
  clearInterval(NET.watchTimer);
  NET.watchTimer = setInterval(() => {
    if (!NET.code || !NET.sb) return;
    if (NET.reopening) return;
    const bad = !NET.ch || (NET.ch.state && NET.ch.state !== 'joined');
    if (bad) netKickRecover();
  }, 1800);
}

function netKickRecover() {
  if (NET.reopening || !NET.code || !NET.sb) return;
  if (Date.now() - (NET.reopenAt || 0) < 1500) return;
  netReopenChannel();
}

async function netReopenChannel() {
  if (NET.reopening || !NET.code || !NET.sb) return false;
  NET.reopening = true; NET.reopenAt = Date.now();
  const old = NET.ch;
  NET.ch = null;
  try { if (old) { try { old.unsubscribe(); } catch (e) {} try { NET.sb.removeChannel(old); } catch (e) {} } } catch (e) {}
  let ok = false;
  try { ok = await netBindChannel(NET.code); } catch (e) { ok = false; }
  NET.reopening = false;
  if (!ok) return false;
  netTrack(true);
  if (NET.room.joined) netPingState();
  if (NET.role === 'guest' && NET.room.joined) netSend('hello', { name: NET.name, from: netMyKey() });
  /* 방장이 이미 대전 중인데 게스트가 못 들어왔다면 시작 패킷을 다시 보낸다 */
  if (NET.live && NET.role === 'host' && NET.startPack && !NET.guestAck) netSend('start', NET.startPack);
  /* 방으로 돌아가는 중에 채널이 끊겼던 경우 — 그 «캐릭터 선택» 방송을 다시 알린다 (#7280) */
  if (!NET.live && NET.lobbyPack) netSend('lobby', NET.lobbyPack);
  return true;
}

function netCloseChannel() {
  clearInterval(NET.tick);
  NET.tick = 0;
  clearTimeout(NET.joinTimer); clearTimeout(NET.rematchTimer);
  clearInterval(NET.lobbyTimer); NET.lobbyTimer = 0; NET.lobbyPack = null;
  clearTimeout(NET.trackTimer); clearInterval(NET.hbTimer); clearInterval(NET.watchTimer);
  clearInterval(NET.startTimer); NET.startTimer = 0; NET.startPack = null; NET.guestAck = false;
  clearTimeout(NET.pruneT); NET.pruneT = 0;
  NET.hbTimer = 0; NET.watchTimer = 0; NET.trackSig = ''; NET.trackAt = 0;
  NET.peerSeen = 0; NET.peerWelcomeKey = null; NET.reopening = false;
  const ch = NET.ch;
  NET.ch = null;
  if (ch) {
    try { ch.untrack(); } catch (e) {}
    try { ch.unsubscribe(); } catch (e) {}
    try { if (NET.sb) NET.sb.removeChannel(ch); } catch (e) {}
  }
  NET.live = false;
}

function netCreateRoom() {
  if (!NET.user) return Promise.resolve({ ok: false, msg: '먼저 로그인해 주세요.' });
  if (!netConfigured()) return Promise.resolve({ ok: false, msg: 'Supabase 설정이 비어 있습니다.' });
  let code = netMakeCode(), tries = 0;
  NET.code = code;
  return { ok: true, code };
}

async function netHostRoom(mode) {
  const r = netCreateRoom();
  if (!r.ok) return r;
  const ok = await netOpenRoom(r.code, true, mode);
  if (!ok) return { ok: false, msg: '방을 열지 못했습니다. 네트워크를 확인해 주세요.' };
  NET.room.joined = true;
  return { ok: true, code: r.code, mode: NET.room.mode };
}

async function netJoinRoom(code) {
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  if (code.length !== 4) return { ok: false, msg: '4자리 방 코드를 입력해 주세요.' };
  if (!NET.user) return { ok: false, msg: '먼저 로그인해 주세요.' };
  const ok = await netOpenRoom(code, false);
  if (!ok) return { ok: false, msg: '방에 접속하지 못했습니다. 네트워크를 확인해 주세요.' };
  netSend('hello', { name: NET.name, from: netMyKey() });
  return new Promise(res => {
    NET.joinTimer = setTimeout(() => {
      if (NET.room.joined) return;
      netCloseChannel();
      res({ ok: false, msg: '그 코드의 방을 찾지 못했습니다. 코드를 확인하거나 방장에게 다시 물어봐 주세요.' });
    }, NET_CFG.joinWait);
    NET._joinResolve = res;
  });
}

function netLeaveRoom(silent) {
  if (NET.ch && !silent) netSend('bye', { name: NET.name, from: netMyKey() });
  netCloseChannel();
  const keepMode = NET.room.mode;
  NET.room.peers = {};
  NET.room.joined = false; NET.room.myReady = false; NET.room.oppReady = false;
  NET.room.oppChar = null; NET.room.oppName = ''; NET.room.oppKey = null; NET.room.members = 0;
  NET.room.mode = keepMode;
  NET.room.myTeam = null;
  NET.live = false; NET.guestReady = false; NET.hostSeen = false;
  NET.code = '';
  if (GS.B && GS.B.online) { GS.B = null; }
  if (typeof NETUI !== 'undefined') NETUI.syncRoom();
}

/* ------------------------------------------------------------
   방 멤버 (최대 4인) — Presence + «pick» 방송을 한 목록으로
   ------------------------------------------------------------ */
function netRoomCap() { return NET.room.mode === 'duel' ? 2 : 4; }

/* 지금 방에 있는 사람들 — 방장이 1P, 나머지는 들어온 순서. 내 값은 내 것으로 덮어쓴다. */
function netMembers() {
  const myKey = netMyKey();
  const peers = NET.room.peers || (NET.room.peers = {});
  const out = [];
  for (const k in peers) {
    const p = peers[k];
    if (!p) continue;
    out.push({
      key: k, name: p.name || '플레이어', char: p.char || null, ready: !!p.ready,
      host: !!p.host, mode: p.mode || '', team: (p.team === 'blue' || p.team === 'red') ? p.team : '',
      at: p.at || 0, me: k === myKey
    });
  }
  if (!out.some(m => m.me)) out.push({
    key: myKey, name: NET.name || '나', char: NET.room.myChar, ready: !!NET.room.myReady,
    host: NET.role === 'host', mode: NET.room.mode, team: NET.room.myTeam || '', at: 0, me: true
  });
  out.forEach(m => {
    if (!m.me) return;
    m.name = NET.name || m.name;
    m.char = NET.room.myChar || m.char;
    m.ready = !!NET.room.myReady;
    m.host = NET.role === 'host';
    m.mode = NET.room.mode;
  });
  out.sort((a, b) => (b.host ? 1 : 0) - (a.host ? 1 : 0) || (a.at - b.at) || (a.key < b.key ? -1 : 1));
  /* ⚔️ 팀 — 따로 고르지 않은 사람은 자리 순서대로 1·2P BLUE / 3·4P RED */
  out.forEach((m, i) => {
    if (m.me) m.team = NET.room.myTeam || (i < 2 ? 'blue' : 'red');
    else if (m.team !== 'blue' && m.team !== 'red') m.team = i < 2 ? 'blue' : 'red';
  });
  return out;
}

/* ------------------------------------------------------------
   방 종류 바꾸기 (#9508) — 방을 만든 뒤에도 방장이 대기실에서 모드를 바꾼다
   · 방장 : netSetRoomMode — 방 상태(mode)를 바꾸고 presence·pick 으로 알린 뒤
            새 모드 기준으로 준비 상태·정원을 다시 맞춘다
   · 게스트 : netAdoptMode — 방장이 알려 온 모드를 따라가고 자기 준비를 푼다
   ------------------------------------------------------------ */
function netModeName(m) {
  return m === 'duel' ? '1:1 대전' : m === 'team' ? '2:2 팀전' : '🦇 뱀서류 협동';
}
function netModeOK(m) { return m === 'coop' || m === 'duel' || m === 'team'; }

function netSetRoomMode(m) {
  if (!netModeOK(m)) return { ok: false, msg: '알 수 없는 방 종류입니다' };
  if (NET.role !== 'host') return { ok: false, msg: '방장만 방 종류를 바꿀 수 있습니다' };
  if (!NET.ch) return { ok: false, msg: '먼저 방을 만들어 주세요' };
  if (NET.live) return { ok: false, msg: '대전 중에는 바꿀 수 없습니다 — 끝난 뒤에 바꿔 주세요' };
  if (NET.room.mode === m) return { ok: true, mode: m, same: true };
  const list = netMembers();
  if (m === 'duel' && list.length > 2) {
    return { ok: false, msg: '1:1 대전은 2인까지입니다 — 지금 ' + list.length + '명 · 인원이 줄면 바꿀 수 있어요' };
  }
  const was = NET.room.mode;
  NET.room.mode = m;
  /* 모드가 바뀌면 준비 상태는 처음부터 — 시작 조건도 새 모드로 다시 센다 */
  NET.room.myReady = false;
  NET.room.oppReady = false;
  NET.guestReady = false;
  NET.startPack = null; NET.guestAck = false;
  if (NET.startTimer) { clearInterval(NET.startTimer); NET.startTimer = 0; }
  const me = NET.room.peers && NET.room.peers[netMyKey()];
  if (me) me.ready = false;
  netTrack(true);
  netPingState();
  /* 정원이 줄었으면 넘치는 사람에게 알린다 */
  const cap = netRoomCap();
  netMembers().filter(mm => !mm.me && !mm.host).slice(cap - 1).forEach(mm => netSend('full', { to: mm.key }));
  netSyncOpp();
  if (typeof NETUI !== 'undefined') {
    NETUI.syncRoom();
    NETUI.toast('방 종류를 «' + netModeName(m) + '» 로 바꿨습니다 — 전원 다시 준비해 주세요');
  }
  return { ok: true, mode: m, was: was };
}

/* 게스트 — 방장이 고른 모드를 따라간다 */
function netAdoptMode(m) {
  if (NET.role === 'host') return false;
  if (!netModeOK(m) || NET.room.mode === m) return false;
  NET.room.mode = m;
  NET.room.myReady = false;              /* 모드가 바뀌면 다시 «준비 완료» */
  NET.room.oppReady = false;
  const me = NET.room.peers && NET.room.peers[netMyKey()];
  if (me) me.ready = false;
  if (NET.startTimer) { clearInterval(NET.startTimer); NET.startTimer = 0; }
  if (typeof NETUI !== 'undefined') {
    NETUI.syncRoom();
    NETUI.toast('방 종류가 «' + netModeName(m) + '» 로 바뀌었습니다 — 다시 준비해 주세요');
  }
  /* 내 상태(모드·준비)도 방장에게 곧바로 — presence 는 초당 제한이 있어 잠깐 미룬다 */
  setTimeout(function () { try { netTrack(true); netPingState(); } catch (e) {} }, 40);
  return true;
}

/* 1:1 코드가 쓰는 «상대» 값을 멤버 목록에서 다시 채운다 (기존 로직 그대로 동작) */
function netSyncOpp() {
  const list = netMembers();
  const other = list.find(m => !m.me && m.host) || list.find(m => !m.me);
  const r = NET.room;
  if (other) {
    r.oppKey = other.key; r.oppName = other.name; r.oppChar = other.char;
    r.oppReady = !!other.ready;
  } else if (!NET.live) {
    r.oppKey = null; r.oppName = ''; r.oppChar = null; r.oppReady = false;
  }
}

/* 방송으로 받은 멤버 정보를 합친다 */
function netMemberPatch(key, patch) {
  if (!key) return;
  const peers = NET.room.peers || (NET.room.peers = {});
  const cur = peers[key] || (peers[key] = { key: key, at: Date.now(), name: '플레이어' });
  if (patch && patch.name) cur.name = patch.name;
  if (patch && 'char' in patch) cur.char = patch.char || cur.char;
  if (patch && typeof patch.ready === 'boolean') cur.ready = patch.ready;
  if (patch && patch.mode) cur.mode = patch.mode;
  if (patch && typeof patch.host === 'boolean') cur.host = patch.host;
  if (patch && (patch.team === 'blue' || patch.team === 'red')) cur.team = patch.team;
  cur.seenAt = Date.now();
}

/* 정원이 찬 방 — 늦게 온 사람에게 알린다 */
function netOnFull(p) {
  if (!p || p.to !== netMyKey()) return;
  const cap = netRoomCap();
  netLeaveRoom(true);
  if (typeof NETUI !== 'undefined') {
    NETUI.showRooms();
    NETUI.msg('방이 가득 찼습니다 (최대 ' + cap + '인)', 'err');
  }
  GS.screen = 'lobby';
}

/* ---- 채널 이벤트 ---- */
function netPresence() {
  const ch = NET.ch;
  if (!ch || !ch.presenceState) return;
  let state = {};
  try { state = ch.presenceState() || {}; } catch (e) { state = {}; }
  const myKey = netMyKey();
  const now = Date.now();
  const peers = NET.room.peers || (NET.room.peers = {});
  const seen = {};
  const fresh = [];
  Object.keys(state).forEach(k => {
    (state[k] || []).forEach(p => {
      seen[k] = 1;
      const cur = peers[k] || (peers[k] = { key: k, at: now });
      const isNew = !cur.seenAt;
      if (p.name) cur.name = p.name;
      if ('char' in p) cur.char = p.char || null;
      if (typeof p.ready === 'boolean') cur.ready = !!p.ready;
      if (p.mode) cur.mode = p.mode;
      if (p.team === 'blue' || p.team === 'red') cur.team = p.team;
      cur.host = !!(p.host || p.role === 'host');
      cur.at = cur.at || now;
      cur.seenAt = now;
      if (k === myKey && NET.role === 'host') cur.host = true;
      if (isNew) fresh.push(k);
    });
  });
  /* 잠깐 사라진 것(presence 지연)과 진짜 나간 것을 구분 — 6초 유예.
     leave 이벤트가 한 번만 오고 그 뒤로 아무 이벤트가 없을 수 있으므로,
     유예가 끝나는 시점에 한 번 더 확인한다 (나간 사람이 슬롯에 남지 않게) */
  let pendingLeft = 0;
  Object.keys(peers).forEach(k => {
    if (seen[k] || k === myKey) return;
    if (!peers[k].seenAt || now - peers[k].seenAt > 6000) { delete peers[k]; return; }
    pendingLeft++;
  });
  if (pendingLeft && !NET.pruneT) {
    NET.pruneT = setTimeout(() => {
      NET.pruneT = 0;
      if (NET.ch) netPresence();
    }, 6400);
  }
  const list = netMembers();
  NET.room.members = list.length;
  /* 게스트는 방장이 알려 준 방 종류(1:1 / 협동 / 팀전)를 따른다 — 방 만든 뒤에 바뀌면 여기서 따라간다 (#9508) */
  const hostM = list.find(m => m.host && !m.me);
  if (NET.role !== 'host' && hostM && netModeOK(hostM.mode) && hostM.mode !== NET.room.mode) {
    netAdoptMode(hostM.mode);
  }
  /* 방장 — 새로 들어온 사람에게만 welcome (매 sync 마다 보내면 rate limit) */
  if (NET.role === 'host' && !NET.live) {
    fresh.forEach(k => {
      if (k === myKey) return;
      netSend('welcome', { name: NET.name, char: NET.room.myChar, mode: NET.room.mode, from: netMyKey() });
    });
    if (fresh.some(k => k !== myKey)) netPingState();
  }
  /* 정원 초과 — 늦게 들어온 사람에게 «가득 찼다» 고 알린다 */
  if (NET.role === 'host' && list.length > netRoomCap()) {
    const extra = list.slice().sort((a, b) => (b.at - a.at))[0];
    if (extra && !extra.me && !extra.host) netSend('full', { to: extra.key });
  }
  netSyncOpp();
  NET.peerSeen = now;
  if (typeof NETUI !== 'undefined') NETUI.syncRoom();
  netMaybeStart();
}

function netOnHello(p) {
  if (NET.role !== 'host') return;
  if (!NET.room.joined) NET.room.joined = true;
  const key = (p && p.from) || null;
  if (key) netMemberPatch(key, { name: (p && p.name) || '친구' });
  if (!NET.room.oppName) NET.room.oppName = (p && p.name) || '상대';
  NET.peerSeen = Date.now();
  netSend('welcome', { name: NET.name, char: NET.room.myChar, mode: NET.room.mode, from: netMyKey() });
  netPingState();
  netTrack();
  netSyncOpp();
  if (typeof NETUI !== 'undefined') {
    NETUI.syncRoom();
    NETUI.toast(((p && p.name) || '친구') + '님이 입장했습니다');
  }
}

function netOnWelcome(p) {
  if (NET.role !== 'guest') return;
  if (p && (p.mode === 'coop' || p.mode === 'duel' || p.mode === 'team')) NET.room.mode = p.mode;
  const key = (p && p.from) || null;
  if (key) netMemberPatch(key, { name: (p && p.name) || '방장', char: (p && p.char) || null, host: true, mode: (p && p.mode) || NET.room.mode,
    team: (p && p.team) || '' });
  if (NET.room.joined) { netPingState(); return; }
  NET.room.joined = true;
  NET.room.oppName = (p && p.name) || '방장';
  NET.room.oppChar = (p && p.char) || NET.room.oppChar;
  NET.peerSeen = Date.now();
  NET.peerWelcomeKey = 'host';
  clearTimeout(NET.joinTimer);
  netTrack();
  netSend('pick', { char: NET.room.myChar, name: NET.name, from: netMyKey(), mode: NET.room.mode });
  netSyncOpp();
  if (NET._joinResolve) { const r = NET._joinResolve; NET._joinResolve = null; r({ ok: true, code: NET.code }); }
  if (typeof NETUI !== 'undefined') { NETUI.showRoom(); NETUI.toast('방에 입장했습니다 · 코드 ' + NET.code); }
}

function netOnPick(p) {
  if (!p) return;
  if (p.from && p.from === netMyKey()) return;    // 내가 보낸 것(self 브로드캐스트)은 무시
  netMemberPatch(p.from, { name: p.name, char: p.char, ready: p.ready, mode: p.mode, team: p.team });
  /* 방장이 방 종류를 바꿨다 — 게스트는 그대로 따라간다 (#9508) */
  if (NET.role !== 'host' && (p.host || (NET.room.peers[p.from] && NET.room.peers[p.from].host)) && netModeOK(p.mode)) {
    netAdoptMode(p.mode);
  }
  netSyncOpp();
  NET.peerSeen = Date.now();
  if (typeof NETUI !== 'undefined') NETUI.syncRoom();
  if (NET.live && NET.role === 'host' && NET.startPack && !NET.guestAck) {
    netSend('start', NET.startPack);    // 게스트가 아직 못 들어왔다 → 다시 알린다
    return;
  }
  netMaybeStart();
}

function netMaybeStart() {
  if (NET.role !== 'host' || NET.live) return;
  /* 🦇 협동 방은 «전원 준비 완료 → 방장이 게임 시작» 으로만 시작한다 (#8500) */
  if (NET.room.mode !== 'duel') return;
  const r = NET.room;
  if (!r.joined && !r.oppKey) return;
  if (!r.myReady || !r.oppReady) return;
  if (!r.myChar || !r.oppChar) return;
  if (NET.startTimer) return;               // 이미 시작 패킷을 돌리고 있다
  netStartMatch();
}

function netStartMatch(rematch) {
  if (NET.role !== 'host') return;
  /* ⚔️ 2:2 팀전 방 — 같은 방이라도 팀 편성으로 다시 시작한다 */
  if (NET.room.mode === 'team') { netStartTeamMatch(); return; }
  const h = NET.room.myChar, g = NET.room.oppChar;
  if (!h || !g) return;
  if (NET.live && !rematch) return;
  /* 재대전도 한 매치로 센다 — 게스트가 «이전 매치의 start 재전송» 과 «새 매치» 를 구분한다 */
  NET.matchNo = (NET.matchNo | 0) + 1;
  /* 🎰 이번 매치의 맵 — 방장이 뽑아 start 신호에 실어 보낸다.
     게스트도 같은 슬롯머신 연출을 거쳐 같은 맵에서 시작한다 (#7147) */
  const mapId = (typeof pickMapId === 'function') ? pickMapId() : 'normal';
  const pack = { host: h, guest: g, hostName: NET.name, guestName: NET.room.oppName, n: NET.matchNo, map: mapId };
  NET.startPack = pack; NET.guestAck = false;
  clearInterval(NET.startTimer);
  let tries = 0;
  const sendStart = () => { if (NET.startPack && NET.ch) netSend('start', NET.startPack); };
  sendStart();
  /* 게스트가 'go' 로 응답할 때까지 다시 보낸다 (놓친 방송 자동 복구) */
  NET.startTimer = setInterval(() => {
    tries++;
    if (NET.guestAck || tries > 90) { clearInterval(NET.startTimer); NET.startTimer = 0; return; }
    if (!NET.startPack) { clearInterval(NET.startTimer); NET.startTimer = 0; return; }
    if (NET.ch && NET.ch.state === 'joined') sendStart();
  }, tries < 10 ? 350 : 1200);
  netStartHost(h, g, mapId);
}

/* ------------------------------------------------------------
   매치 시작 (양쪽)
   ------------------------------------------------------------ */
function netStartHost(hc, gc, mapId) {
  if (typeof isUnlocked === 'function') { if (!isUnlocked(hc)) hc = 'jonathan'; if (!isUnlocked(gc)) gc = 'dio'; }
  GS.playerId = hc; GS.oppId = gc; UI.oppId = gc; GS.auto = false;
  GS.mode = '1v1';
  UI.el.autoCheck.checked = false;
  /* 🎰 방장이 뽑은 맵으로 — 슬롯머신 룰렛을 거친 뒤에 전투가 만들어진다 (#7147) */
  UI.startBattle({ mapId: mapId, onStart: () => {
    const B = GS.B;
    if (!B) return;
    B.online = true; B.host = true;
    NET.role = 'host';
    const guest = B.balls[1];
    if (guest) {
      guest.netCtl = { x: 0, y: 0, guard: false, ax: 0, ay: -1 };
      guest.isPlayer = false;
      guest.char = guest.char;
    }
    NET.live = true; NET.resultSent = false; NET.statsDone = false;
    NET.startedAnnounced = false;
    NET.fxQ = []; NET.sparkQ = []; NET.sfxQ = []; NET.voQ = []; NET.sentNums = new Set();
    if (typeof NETUI !== 'undefined') { NETUI.hideScreens(); NETUI.onlineTag(true); }
    clearInterval(NET.tick);
    NET.tick = setInterval(netHostTick, 1000 / NET_CFG.snapHz);
  }});
}

/* 지금 «판이 실제로 돌고 있나» — 결과 화면에서 재대전 start 를 받으면 다시 시작해야 한다 */
function netInLiveMatch() {
  return !!(NET.live && GS.B && GS.B.online && !GS.B.over);
}

function netStartGuest(p) {
  if (!p) return;
  const n = p.n | 0;
  /* 같은 매치의 중복 start 패킷 무시 — 룰렛이 도는 동안 다시 받은 것도 버린다 (#7147) */
  if (n <= (NET.matchNo | 0) && (netInLiveMatch() || NET.starting === n)) return;
  NET.matchNo = n;
  NET.starting = n;
  if (typeof isUnlocked === 'function') { if (!isUnlocked(p.host)) p.host = 'jonathan'; if (!isUnlocked(p.guest)) p.guest = 'dio'; }
  GS.playerId = p.host; GS.oppId = p.guest; UI.oppId = p.guest; GS.auto = false;
  GS.mode = '1v1';
  NET.room.oppReady = true;                 // 시작했다면 상대도 준비 완료였다
  UI.el.autoCheck.checked = false;
  /* 🎰 방장이 뽑은 맵(p.map)을 그대로 — 같은 룰렛 연출 뒤 같은 맵에서 시작한다 (#7147) */
  UI.startBattle({ mapId: p.map, onStart: () => {
    NET.starting = 0;
    const B = GS.B;
    if (!B) return;
    B.online = true; B.netGuest = true;
    NET.role = 'guest';
    const hostBall = B.balls[0], me = B.balls[1];
    if (me && hostBall) {
      me.isPlayer = true; me.netGuest = true;
      hostBall.isPlayer = false;
      B.player = me;
    }
    NET.live = true; NET.resultSent = false; NET.statsDone = false; NET.startedAnnounced = false;
    if (typeof NETUI !== 'undefined') {
      NETUI.hideScreens();
      UI.setupHud();
      NETUI.onlineTag(true);
    }
    clearInterval(NET.tick);
    NET.tick = setInterval(netGuestInputTick, 1000 / NET_CFG.inputHz);
  }});
  /* 호스트에게 "들어왔다"고 알려 start 재전송을 멈추게 한다 */
  netSend('go', { name: NET.name });
}

/* ------------------------------------------------------------
   ⚔️ 온라인 2:2 팀전 — 방장이 4인 시뮬레이션을 돌리고 스냅샷을 보낸다
   · 자리 순서는 언제나 [BLUE0, BLUE1, RED0, RED1].
   · 빈 자리는 AI 가 채워 2:2 로 맞춘다. 게스트는 자기 자리 공만 조종한다.
   ------------------------------------------------------------ */
function netTeamOf(m, i) {
  if (m && (m.team === 'blue' || m.team === 'red')) return m.team;
  return (typeof i === 'number' ? i : 0) < 2 ? 'blue' : 'red';
}

/* 방 멤버를 BLUE/RED 로 나누고, 한쪽에 둘 이상 몰리면 반대편으로 옮겨 2:2 로 맞춘다 */
function netTeamSides() {
  const list = netMembers().slice(0, 4);
  const blue = [], red = [];
  list.forEach((m, i) => { (netTeamOf(m, i) === 'red' ? red : blue).push(m); });
  while (blue.length > 2 && red.length < 2) red.push(blue.pop());
  while (red.length > 2 && blue.length < 2) blue.push(red.pop());
  return { blue, red };
}

/* 지금 방 인원으로 팀 편성 — 빈 자리는 해금 로스터에서 AI 로 채운다 */
function netTeamComp() {
  const sides = netTeamSides();
  const blue = sides.blue.slice(), red = sides.red.slice();
  /* 시작할 때 한쪽 팀이 비어 있으면 인원이 둘 이상인 쪽에서 한 명을 옮겨 2:2 로 맞춘다 */
  const moved = [];
  if (!red.length && blue.length >= 2) { const m = blue.pop(); red.push(m); moved.push({ name: m.name, to: 'red' }); }
  if (!blue.length && red.length >= 2) { const m = red.pop(); blue.push(m); moved.push({ name: m.name, to: 'blue' }); }
  const pool = ((typeof UNLOCKED_CHARS === 'function') ? UNLOCKED_CHARS() : CHARS).map(c => c.id);
  const used = [];
  const take = m => {
    if (!m) { used.push(null); return null; }
    const id = m.char && (typeof isUnlocked === 'function' ? isUnlocked(m.char) : true) ? m.char : null;
    if (id && used.indexOf(id) < 0) { used.push(id); return id; }
    used.push(id || null);
    return null;
  };
  const fill = arr => {
    const out = arr.map(take);
    for (let i = 0; i < 2; i++) {
      if (out[i]) continue;
      const pickId = pool.find(id => used.indexOf(id) < 0) || pool[0] || 'jonathan';
      used.push(pickId); out[i] = pickId;
    }
    return out;
  };
  const b = fill([blue[0], blue[1]]);
  const r = fill([red[0], red[1]]);
  const seats = {};
  [blue[0], blue[1]].forEach((m, i) => { if (m) seats[m.key] = i; });
  [red[0], red[1]].forEach((m, i) => { if (m) seats[m.key] = 2 + i; });
  return { comps: [b[0], b[1], r[0], r[1]], seats, blue, red, moved };
}

/* 방장 — 전원 준비 완료 + 양 팀에 최소 1명일 때만 시작한다 */
function netTeamCanStart() {
  if (NET.role !== 'host') return { ok: false, msg: '방장만 시작할 수 있습니다' };
  const list = netMembers().slice(0, 4);
  if (!list.length) return { ok: false, msg: '캐릭터를 골라 주세요' };
  const noChar = list.filter(m => !m.char);
  if (noChar.length) return { ok: false, msg: '모두 캐릭터를 골라야 합니다 — ' + noChar.map(m => m.name).join(', ') };
  const notReady = list.filter(m => !m.ready);
  if (notReady.length) return { ok: false, msg: '전원 «준비 완료» 해야 시작합니다 — 대기: ' + notReady.map(m => m.name).join(', ') };
  return { ok: true };
}

function netStartTeamMatch() {
  if (NET.role !== 'host' || !NET.ch) return { ok: false, msg: '방장만 시작할 수 있습니다' };
  /* 결과 화면에서 «다시 대전» 은 이미 끝난 판이므로 허용한다 */
  if (NET.live && !(GS.B && GS.B.over)) return { ok: false, msg: '이미 대전 중입니다' };
  const chk = netTeamCanStart();
  if (!chk.ok) { if (typeof NETUI !== 'undefined') NETUI.teamMsg(chk.msg); return chk; }
  const c = netTeamComp();
  NET.matchNo = (NET.matchNo | 0) + 1;
  const mapId = (typeof pickMapId === 'function') ? pickMapId() : 'normal';
  const pack = {
    mode: 'team', comps: c.comps, seats: c.seats, n: NET.matchNo, map: mapId,
    names: { blue: c.blue.map(m => m.name), red: c.red.map(m => m.name) }
  };
  NET.startPack = pack; NET.guestAck = false;
  clearInterval(NET.startTimer);
  const send = () => { if (NET.startPack && NET.ch) netSend('start', NET.startPack); };
  send();
  NET.startTimer = setInterval(() => { if (NET.guestAck || !NET.startPack || !NET.ch) { clearInterval(NET.startTimer); NET.startTimer = 0; return; } send(); }, 900);
  netStartTeamHost(pack);
  if (c.moved.length && typeof NETUI !== 'undefined') {
    NETUI.toast('⚔️ 2:2 로 맞추기 위해 ' + c.moved.map(m => m.name + '→' + (m.to === 'red' ? 'RED' : 'BLUE')).join(', '));
  }
  return { ok: true };
}

/* 방장 — 내 자리 공을 직접 조종하고, 나머지 자리는 입력·AI 로 움직인다 */
function netStartTeamHost(p) {
  const myKey = netMyKey();
  const seat = (p.seats && p.seats[myKey] != null) ? (p.seats[myKey] | 0) : 0;
  GS.mode = '2v2';
  GS.playerId = p.comps[seat] || GS.playerId || 'jonathan';
  GS.oppId = null; GS.auto = false;
  try { UI.el.autoCheck.checked = false; } catch (e) {}
  UI.startBattle({ mapId: p.map, teams: p.comps, seat: seat, onStart: () => {
    const B = GS.B;
    if (!B) return;
    B.online = true; B.host = true; B.teamOnline = true;
    B.netKeyAt = {};
    for (const k in (p.seats || {})) B.netKeyAt[k] = p.seats[k] | 0;
    B.netSeat = seat;
    NET.role = 'host';
    NET.live = true; NET.resultSent = false; NET.statsDone = false;
    NET.startedAnnounced = false;
    NET.fxQ = []; NET.sparkQ = []; NET.sfxQ = []; NET.voQ = []; NET.sentNums = new Set();
    if (typeof NETUI !== 'undefined') { NETUI.hideScreens(); NETUI.onlineTag(true); }
    clearInterval(NET.tick);
    NET.tick = setInterval(netHostTick, 1000 / NET_CFG.snapHz);
  }});
}

/* 게스트 — 방장이 보낸 편성으로 같은 4공을 세우고, 자기 자리만 조종한다 */
function netStartTeamGuest(p) {
  if (!p || !p.comps) return;
  /* 같은 매치의 start 재전송은 무시 (룰렛이 도는 동안 다시 받은 것도 버린다) */
  const pn = p.n | 0;
  if (pn && pn === (NET.matchNo | 0) && netInLiveMatch()) { netSend('go', {}); return; }
  if (pn && pn < (NET.matchNo | 0)) return;
  if (pn) NET.matchNo = pn;
  const myKey = netMyKey();
  const seat = (p.seats && p.seats[myKey] != null) ? (p.seats[myKey] | 0) : -1;
  if (seat < 0) {
    if (typeof NETUI !== 'undefined') NETUI.toast('이번 팀전 자리에 들어가지 못했습니다');
    return;
  }
  NET.room.myTeam = seat < 2 ? 'blue' : 'red';
  GS.mode = '2v2';
  GS.playerId = p.comps[seat] || GS.playerId || 'jonathan';
  GS.oppId = null; GS.auto = false;
  try { UI.el.autoCheck.checked = false; } catch (e) {}
  NET.room.oppReady = true;
  UI.startBattle({ mapId: p.map, teams: p.comps, seat: seat, onStart: () => {
    NET.starting = 0;
    const B = GS.B;
    if (!B) return;
    B.online = true; B.netGuest = true; B.teamOnline = true; B.netSeat = seat;
    if (B.player) B.player.netGuest = true;
    NET.role = 'guest';
    NET.live = true; NET.resultSent = false; NET.statsDone = false; NET.startedAnnounced = false;
    if (typeof NETUI !== 'undefined') {
      NETUI.hideScreens();
      UI.setupHud();
      NETUI.onlineTag(true);
    }
    clearInterval(NET.tick);
    NET.tick = setInterval(netGuestInputTick, 1000 / NET_CFG.inputHz);
  }});
  netSend('go', { name: NET.name });
}

/* 내 팀 바꾸기 — 방 전체에 알린다 (기본 1·2P BLUE / 3·4P RED) */
function netSetMyTeam(team) {
  if (team !== 'blue' && team !== 'red') return false;
  NET.room.myTeam = team;
  const me = NET.room.peers && NET.room.peers[netMyKey()];
  if (me) me.team = team;
  if (NET.ch) { netTrack(true); netPingState(); }
  if (typeof NETUI !== 'undefined') NETUI.syncRoom();
  return true;
}

/* 입력·기술이 어느 공의 것인가 — 보낸 사람의 자리로 찾는다 (1:1 은 예전처럼 1번 공) */
function netBallForKey(key) {
  const B = GS.B;
  if (!B) return null;
  if (key && B.netKeyAt && B.netKeyAt[key] != null) return B.balls[B.netKeyAt[key]] || null;
  return B.balls[1] || null;
}

/* ------------------------------------------------------------
   호스트 → 게스트 : 스냅샷 / 이펙트 / 효과음 / 음성
   ------------------------------------------------------------ */
const NR = v => Math.round(v * 10) / 10;
const NR2 = v => Math.round(v * 100) / 100;

/* ------------------------------------------------------------
   컷신 · 배너 · 말풍선 · 벽 균열 동기화 (#7280)
   호스트만 만들던 연출 상태를 스냅샷에 함께 담아 게스트도 같은 화면을 그린다.
   시간은 «지난 시간(elapsed)» 로 보낸다 — 두 기기의 시계가 달라도 같은 지점에서
   이어지고, 컷신의 음성·만화 칸 시각도 같이 맞는다.
   ------------------------------------------------------------ */
const NET_BODY_CINES = [
  ['zep-cine', 'zepCine'], ['dio-cine', 'dioCine'], ['jon-cine', 'jonCine'],
  ['zep-s2-cine', 'zepS2Cine'], ['dio-s1-cine', 'dioS1'], ['leaf-cine', 'leafS1']
];

function netCinePack(B, s) {
  if (!B) return;
  const idx = b => (b ? B.balls.indexOf(b) : -1);
  const now = B.now || 0;
  /* 화면 섬광 — 시간 정지·비트다운 마무리·필살 임팩트가 게스트 화면에도 번진다 */
  s.fl = B.flash > .004 ? NR2(Math.min(.55, B.flash)) : 0;
  if (s.fl) s.fc = B.flashColor || '#ffffff';
  /* 시간 정지 */
  s.ts = B.ts ? [NR2(B.ts.t), NR2(B.ts.dur), idx(B.ts.owner)] : null;
  /* 체페리 궁극기 — 만화 칸 컷신 (비트다운과 같이 그려진다) */
  s.zc = B.zepCine ? [idx(B.zepCine.b), B.zepCine.uiOff ? 1 : 0] : null;
  /* 죠나단 각성 2번 — 차오르고 빠지는 물 */
  s.jw = B.jonWater ? [idx(B.jonWater.b), B.jonWater.phase || '', NR2(B.jonWater.el || 0), NR2(B.jonWater.lvl || 0)] : null;
  /* 수중 컷신 · 체페리 각성 2번 · 생명 파문 · 디오 각성 1번 만화 칸 */
  s.jc = B.jonCine ? [idx(B.jonCine.b), NR2(now - B.jonCine.t0)] : null;
  s.zs2 = B.zepS2Cine ? [idx(B.zepS2Cine.b), NR2(now - B.zepS2Cine.t0)] : null;
  s.lf = B.leafS1 ? [idx(B.leafS1.b), B.leafS1.phase || '', NR2(now - B.leafS1.t0), idx(B.leafS1.tgt),
    (B.leafS1.g0 != null ? NR2(B.leafS1.g0) : -1), (B.leafS1.liftAt != null ? NR2(B.leafS1.liftAt) : -1),
    (B.leafS1.slamAt != null ? NR2(B.leafS1.slamAt) : -1), (B.leafS1.endAt != null ? NR2(B.leafS1.endAt) : -1),
    B.leafS1.fast ? 1 : 0] : null;
  s.d1 = B.dioS1 ? [idx(B.dioS1.b), NR2(now - B.dioS1.t0), B.dioS1.stage | 0,
    B.dioS1.hit ? 1 : 0, B.dioS1.shattered ? 1 : 0, idx(B.dioS1.tgt)] : null;
  /* 디오 각성 3번 만화 칸 — t0 가 performance.now() 기준 */
  s.dc = B.dioCine ? [NR2(Math.max(0, (performance.now() - B.dioCine.t0) / 1000))] : null;
  /* 궁극기 3단 만화 페이지 (하트·히트·비트) */
  s.up = B.ultPage ? [idx(B.ultPage.b), NR2(Math.max(0, ultNow(B.ultPage.b) - (B.ultPage.shownAt || 0))),
    B.ultPage.hits | 0] : null;
  /* 비트다운 시간표 — 컷인 배너·무다무다 자막·마무리 시각 (#7280) */
  s.bs = (B.bd && B.bd.sync) ? [NR2(B.bd.sync.flurryAt || 0), NR2(B.bd.sync.finAt || 0), NR2(B.bd.sync.endAt || 0),
    B.bd.sync.dio ? 1 : 0, B.bd.sync.zep ? 1 : 0, B.bd.sync.aw3 ? 1 : 0, B.bd.sync.aw3s ? 1 : 0,
    B.bd.sync.cine ? 1 : 0, B.bd.sync.noBand ? 1 : 0,
    (B.bd.sync.caps || []).map(k => [NR2(k.t), k.text, k.fin ? 1 : 0])] : null;
  s.bc = B.bd ? (B.bd.combo | 0) : 0;
  /* «무다!» 글씨 — 새로 생긴 것만 (객체 단위로 한 번) */
  if (!NET.mudaSent) NET.mudaSent = new WeakSet();
  const muda = [];
  for (const m of ((B.bd && B.bd.muda) || [])) {
    if (NET.mudaSent.has(m)) continue;
    NET.mudaSent.add(m);
    muda.push([NR(m.x), NR(m.y), NR2(now - (m.t || now)), NR2(m.life || .42), NR2(m.rot || 0), NR2(m.size || 14), m.col || '#ffffff']);
  }
  if (muda.length) s.bm = muda;
  /* 화면 가운데 콜아웃 — «벽꿍!» «반갈죽!!» «JUST GUARD!» «⚡ 각성!!» 등 */
  s.ca = (B.calls || []).map(cl => [cl.text, cl.color || '#ffe38a', cl.sub || '', NR2(cl.life), NR2(cl.max)]);
  /* 말풍선 대사 */
  s.bb = (B.bubbles || []).map(v => [idx(v.b), v.text, v.pri | 0, NR2(v.life), NR2(v.max), v.hurt ? 1 : 0]);
  /* ROUND n WIN / LOSE 배너 */
  s.rb = (B.roundBanner && B.roundBanner.t > 0)
    ? [B.roundBanner.text, B.roundBanner.sub || '', NR2(B.roundBanner.t), NR2(B.roundBanner.dur || 1.7), B.roundBanner.color || '#ffe38a']
    : null;
  /* 벽 균열 — 모양은 처음 한 번만, 그 뒤에는 남은 시간만 */
  if (!NET.crkIds) NET.crkIds = new WeakMap();
  const crk = [], crkL = [], ids = [];
  for (const k of (B.wallCracks || [])) {
    let id = NET.crkIds.get(k);
    if (!id) {
      id = ++NET.crackSeq;
      NET.crkIds.set(k, id);
      crk.push([id, NR(k.x), NR(k.y), NR2(k.scale || 1), NR2(k.life), NR2(k.max || k.life),
        (k.arms || []).map(a => a.map(p => [NR(p[0]), NR(p[1])])),
        (k.chips || []).map(ch => [NR(ch[0]), NR(ch[1]), NR2(ch[2])])]);
    } else crkL.push([id, NR2(k.life)]);
    ids.push(id);
  }
  if (crk.length) s.cr = crk;
  if (crkL.length) s.cl = crkL;
  s.ci = ids;
  /* 즉석 얼음·레이저 결장 */
  s.ic = (B.iceFields || []).map(f => [NR(f.x), NR(f.y), NR(f.r), NR2(f.t || 0)]);
  s.bf = (B.beamFields || []).map(f => [NR(f.x1), NR(f.y1), NR(f.x2), NR(f.y2), NR(f.halfW), NR2(f.t || 0)]);
  /* DOM 배너(UI.banner) — 호스트가 띄운 «파문!» «⚡ 각성!!» 문구들 */
  if (NET.bannerQ.length) { s.bn = NET.bannerQ.slice(0, 4); NET.bannerQ.length = 0; }
}

/* 게스트 : 받은 연출 상태를 내 전장에 그대로 세운다 */
function netCineApply(B, s) {
  if (!B || !s) return;
  const ball = i => (i >= 0 && i < B.balls.length ? B.balls[i] : null);
  const now = B.now || 0;
  /* 섬광 */
  if (s.fl) { B.flash = Math.max(B.flash || 0, s.fl); B.flashColor = s.fc || '#ffffff'; }
  /* 시간 정지 — 남은 시간은 호스트가 매번 보내 준다 */
  if (s.ts) B.ts = { t: s.ts[0], dur: s.ts[1] || s.ts[0], owner: ball(s.ts[2]) };
  else if (B.ts) B.ts = null;
  /* 체페리 궁극기 만화 칸 */
  if (s.zc) {
    const b = ball(s.zc[0]);
    B.zepCine = { b, v: (B.bd && B.bd.v) || null, t0: b && b.ultT0 ? b.ultT0 : performance.now(), uiOff: !!s.zc[1] };
  } else if (B.zepCine) B.zepCine = null;
  /* 물 차오름 */
  if (s.jw) {
    const b = ball(s.jw[0]), prev = B.jonWater;
    B.jonWater = { b, phase: s.jw[1] || 'rise', el: s.jw[2] || 0, lvl: s.jw[3] || 0,
      hit: !!(prev && prev.hit), t0: prev ? prev.t0 : now, face: b ? b.face : 0 };
  } else if (B.jonWater) B.jonWater = null;
  /* 만화 칸 컷신들 — 지난 시간만큼 t0 를 되돌려 세운다 */
  if (s.jc) {
    const b = ball(s.jc[0]);
    B.jonCine = { b, t0: now - (s.jc[1] || 0), hits: (B.jonCine && B.jonCine.hits) || 0, shownAt: 0 };
  } else if (B.jonCine) B.jonCine = null;
  if (s.zs2) {
    const b = ball(s.zs2[0]);
    B.zepS2Cine = { b, t0: now - (s.zs2[1] || 0), hit: !!(B.zepS2Cine && B.zepS2Cine.hit),
      launched: !!(B.zepS2Cine && B.zepS2Cine.launched), hold: (B.zepS2Cine && B.zepS2Cine.hold) || [] };
  } else if (B.zepS2Cine) B.zepS2Cine = null;
  if (s.lf) {
    const b = ball(s.lf[0]);
    const t0 = now - (s.lf[2] || 0);
    B.leafS1 = { b, tgt: ball(s.lf[3]), t0, phase: s.lf[1] || 'cine',
      hit: !!(B.leafS1 && B.leafS1.hit), g0: s.lf[4] >= 0 ? s.lf[4] : undefined,
      liftAt: s.lf[5] >= 0 ? s.lf[5] : undefined, slamAt: s.lf[6] >= 0 ? s.lf[6] : undefined,
      endAt: s.lf[7] >= 0 ? s.lf[7] : undefined, fast: !!s.lf[8] };
  } else if (B.leafS1) B.leafS1 = null;
  if (s.d1) {
    const b = ball(s.d1[0]);
    B.dioS1 = { b, tgt: ball(s.d1[5]), t0: now - (s.d1[1] || 0), stage: s.d1[2] | 0,
      hit: !!s.d1[3], shattered: !!s.d1[4] };
  } else if (B.dioS1) B.dioS1 = null;
  if (s.dc) B.dioCine = { t0: performance.now() - (s.dc[0] || 0) * 1000, stage: B.dioCine ? (B.dioCine.stage | 0) : 0 };
  else if (B.dioCine) B.dioCine = null;
  if (s.up) {
    const b = ball(s.up[0]);
    if (b) {
      const at = ultNow(b);
      B.ultPage = { b, t0: b.ultT0 || 0, shownAt: at - (s.up[1] || 0), hits: s.up[2] | 0 };
    }
  } else if (B.ultPage) B.ultPage = null;
  /* 비트다운 시간표 */
  if (s.bs && B.bd) {
    B.bd.sync = {
      t0: (B.bd.a && B.bd.a.ultT0) || 0,
      flurryAt: s.bs[0], finAt: s.bs[1], endAt: s.bs[2],
      dio: !!s.bs[3], zep: !!s.bs[4], aw3: !!s.bs[5], aw3s: !!s.bs[6],
      cine: !!s.bs[7], noBand: !!s.bs[8], soundOn: true,
      caps: (s.bs[9] || []).map(k => ({ t: k[0], text: k[1], fin: !!k[2] }))
    };
  } else if (B.bd && B.bd.sync) B.bd.sync = null;
  if (B.bd && typeof s.bc === 'number') B.bd.combo = s.bc | 0;
  if (s.bm && B.bd) {
    if (!B.bd.muda) B.bd.muda = [];
    for (const m of s.bm) B.bd.muda.push({ x: m[0], y: m[1], t: now - (m[2] || 0), life: m[3], rot: m[4], size: m[5], col: m[6] });
    if (B.bd.muda.length > 12) B.bd.muda.splice(0, B.bd.muda.length - 12);
  }
  /* 콜아웃 */
  if (Array.isArray(s.ca)) {
    B.calls = s.ca.map(cl => ({ text: cl[0], color: cl[1], sub: cl[2] || '', life: cl[3], max: cl[4] || cl[3] }));
  } else if (B.calls) B.calls.length = 0;
  /* 말풍선 */
  if (Array.isArray(s.bb)) {
    B.bubbles = s.bb.map(v => ({
      b: ball(v[0]), text: v[1], pri: v[2] | 0, life: v[3], max: v[4] || v[3], hurt: !!v[5],
      seed: (v[0] | 0) * 3.7 + ((v[1] || '').length || 1)
    })).filter(v => !!v.b);
  } else if (B.bubbles) B.bubbles.length = 0;
  /* ROUND n 배너 */
  if (s.rb) B.roundBanner = { text: s.rb[0], sub: s.rb[1], t: s.rb[2], dur: s.rb[3], color: s.rb[4] };
  /* 벽 균열 */
  if (s.cr || s.cl) {
    if (!B.wallCracks) B.wallCracks = [];
    const byId = {};
    for (const k of B.wallCracks) byId[k.nid] = k;
    for (const f of (s.cr || [])) {
      byId[f[0]] = { nid: f[0], x: f[1], y: f[2], side: '', scale: f[3], life: f[4], max: f[5],
        arms: f[6] || [], chips: f[7] || [] };
    }
    for (const u of (s.cl || [])) if (byId[u[0]]) byId[u[0]].life = u[1];
    const keep = Array.isArray(s.ci) ? s.ci : null;
    B.wallCracks = Object.keys(byId).map(id => byId[id])
      .filter(k => !keep || keep.indexOf(k.nid) >= 0)
      .sort((p, q) => p.nid - q.nid);
  } else if (B.wallCracks && B.wallCracks.length) B.wallCracks.length = 0;
  /* 얼음·레이저 결장 */
  if (Array.isArray(s.ic)) B.iceFields = s.ic.map(f => ({ x: f[0], y: f[1], r: f[2], t: f[3], owner: null }));
  else if (B.iceFields) B.iceFields.length = 0;
  if (Array.isArray(s.bf)) B.beamFields = s.bf.map(f => ({ x1: f[0], y1: f[1], x2: f[2], y2: f[3], halfW: f[4], t: f[5], owner: null }));
  else if (B.beamFields) B.beamFields.length = 0;
  /* DOM 배너 */
  if (Array.isArray(s.bn)) for (const bn of s.bn) { try { UI.banner(bn[0], bn[1]); } catch (e) {} }
  /* 컷신 동안 조작부·패널을 감추는 body 클래스도 같이 */
  for (const [cls, key] of NET_BODY_CINES) {
    let on = !!B[key];
    if (key === 'leafS1' && B.leafS1) on = B.leafS1.phase === 'cine';
    try { document.body.classList.toggle(cls, on); } catch (e) {}
  }
  try { ultPageUI(!!B.ultPage); } catch (e) {}
}

function netSnapshot(B) {
  const pack = b => ({
    x: NR(b.x), y: NR(b.y), vx: NR(b.vx), vy: NR(b.vy), r: NR(b.r),
    hp: Math.round(b.hp), fd: b.dead ? 1 : 0, ko: NR2(b.koT || 0),
    g: b.guard ? 1 : 0, gg: Math.round(b.guardG), gc: NR2(b.guardCd),
    st: NR2(b.stun), fc: NR2(b.face), hs: Math.round(b.hamon || 0),
    sp: NR2(b.specialT || 0), sc: NR2(b.specialCd || 0),
    ch: b.charge ? NR2(b.charge.t) : -1, m1: b.m1Step || 0, m1t: NR2(b.m1T || 0),
    tw: (b.tornado || b.tornadoView) ? 1 : 0,
    d2: b.dioS2 ? NR2(b.dioS2.el) : -1,
    /* 공열안자경 「윙~」 스윕 — 지금 빔의 각도까지 같이 보내 상대 화면도 같은 자리를 쓸게 한다 */
    bm: b.dioBeam ? [NR2(b.dioBeam.t), NR(b.dioBeam.ang)] : null,
    bc: NR2(b.cd.basic), s1: NR2(b.cd.s1), s2: NR2(b.cd.s2), u: NR2(b.cd.ult),
    df: Math.round(b.dmgDealt || 0), ep: NR2(b.empower || 0),
    aw: Math.round(b.awk || 0), awt: NR2(b.awkT || 0), ng: NR2(b.awNoGainT || 0),
    /* 궁극기 시계 — 게스트도 같은 순간에 같은 만화 칸·컷인 배너를 보도록 (#7280) */
    ut: b.ultT0 ? NR2(ultNow(b)) : -1,
    /* 이 매치의 몇 번째 각성인가 — 게스트도 두 번째 각성 «딩» 을 같이 듣는다 (#6259) */
    awc: b.awkCount | 0,
    /* 디오의 시생인 — 게스트가 같은 자리에 소환수를 세우도록 id·최대체력을 같이 보낸다.
       ORA 맵(#7410)의 해양생물은 «mar:<종류>», 폭주 앰뷸런스는 «amb» 로 알린다. */
    sm: b.isMarine ? ('mar:' + b.marineKey) : (b.isAmbulance ? 'amb' : (b.isSummon ? b.char.id : '')),
    /* 소환수의 주인 자리 — ⚔️ 팀전에서 게스트도 같은 팀(색·편)으로 세운다 */
    so: b.isSummon && b.owner ? B.balls.indexOf(b.owner) : -1,
    /* 스피드왜건 군단 분신이 주인과 함께 방패를 세웠는가 — 게스트도 같은 방패 테를 그린다 (#7958) */
    sg: b.isSwSquad ? (b.swGuard ? 1 : 0) : 0,
    /* 😭 훌륭한 경치 — 거대 죠셉이면 게스트도 같은 자리에 같은 체력으로 세운다 (#7460) */
    vj: b.isViewJos ? 1 : 0,
    /* 각성으로 바뀜 얼굴(늙은 스피드왜건) — 게스트 화면도 같은 초상을 쓴다 (#6284) */
    po: b.portrait || '',
    mh: Math.round(b.maxHp || b.char.hp || 0),
    /* ❄ 빙결 남은 시간 · 🔪 출혈 남은 시간 · ⚡ 감전 남은 시간 (#7327 · #7341 · #7388) */
    bt: NR2(b.freezeT || 0), bl: b.bleed ? NR2(b.bleed.t || 0) : 0, sk: NR2(b.shockT || 0)
  });
  const s = {
    t: NR2(B.t), cd: NR2(B.countdown), st: B.started ? 1 : 0, ov: B.over ? 1 : 0,
    /* 🎰 지금 싸우는 맵 — start 를 놓치고 스냅샷으로 뒤늦게 들어오는 게스트도 같은 맵 (#7147) */
    mp: GS.mapId,
    /* ORA 맵 — 두 버튼을 이미 눌렀는지 (게스트 화면도 «사용 완료» 로 보인다) (#7410) */
    ob: B.oraMap ? [B.oraMap.ora.used ? 1 : 0, B.oraMap.yare.used ? 1 : 0] : [0, 0],
    /* 3판 2선승 — 판 스코어·판 번호 (양쪽 HUD 가 같게 보이도록) */
    rw: [B.roundWins ? (B.roundWins[0] | 0) : 0, B.roundWins ? (B.roundWins[1] | 0) : 0],
    rd: B.round | 0,
    /* 호스트 아레나 — 게스트 화면 크기가 달라도 같은 비율로 옮겨 그리기 위해 보낸다 */
    bx: { x: Math.round(B.bounds.x), y: Math.round(B.bounds.y), w: Math.round(B.bounds.w), h: Math.round(B.bounds.h) },
    b: B.balls.map(pack),
    /* 스피드왜건 재단 — 게스트 화면에도 같은 자리에 같은 상태로 세운다 (#6295) */
    swf: (B.swFounds || []).map(f => ({ x: NR(f.x), y: NR(f.y), w: NR(f.w), h: NR(f.h),
      hi: f.hits | 0, ag: NR2(f.age || 0), br: NR2(f.brk), dr: f.brkDir | 0, sd: f.seed | 0, tm: f.team | 0 })),
    /* 스피드왜건 각성 2번 «재단 보급 투하» — 떨어지는 상자를 같은 자리·같은 높이로 (#6840) */
    /* 아직 하늘에서 출발하지 않은 상자(delay>0)는 보내지 않는다 — 게스트 화면에서
       시작과 동시에 떨어지고, 소리·4갈래 파편도 그때 게스트가 직접 낸다 (#6978)
       군단과 함께 쏟으면 한 번에 124개라 스냅샷이 무거워진다 — 최근 netMax 개까지만
       보내고 나머지는 게스트 화면에 그리지 않는다 (20Hz × 124개 = 초당 200KB) (#8197) */
    swb: (B.swBoxes || []).filter(f => !(f.delay > 0)).slice(-SW_BOX.netMax).map(f => ({ i: f.id | 0, x: NR(f.x), y: NR(f.y),
      t: NR2(f.t || 0), ft: NR2(f.ft || SW_BOX.fallT), ln: f.land ? 1 : 0, cr: NR2(f.crush || 0),
      sd: f.seed | 0, tm: f.team | 0 })),
    /* 🗺 맵 전용 이벤트 — 달리는 말 · 날아가는 책을 게스트 화면에도 같은 자리에 (#7298 · #7313) */
    jh: B.johnnyHorse ? {
      ph: B.johnnyHorse.phase, t: NR2(B.johnnyHorse.t || 0), a: NR2(B.johnnyHorse.age || 0),
      x: NR(B.johnnyHorse.x), y: NR(B.johnnyHorse.y), vx: NR(B.johnnyHorse.vx), vy: NR(B.johnnyHorse.vy),
      d: B.johnnyHorse.dir | 0,
      sx: NR(B.johnnyHorse.sx), sy: NR(B.johnnyHorse.sy),
      ex: NR(B.johnnyHorse.ex), ey: NR(B.johnnyHorse.ey)
    } : null,
    bk: (B.books || []).map(k => ({ i: k.id | 0, x: NR(k.x), y: NR(k.y), vx: NR(k.vx), vy: NR(k.vy),
      r: NR2(k.rot || 0), s: NR2(k.spin || 0), a: NR2(k.age || 0) })),
    /* ❄ 렛 잇 고 — 바닥에 관 피어난 눈꽃 (#7327) */
    sn: (B.snows || []).map(k => ({ i: k.id | 0, k: k.kind | 0, x: NR(k.x), y: NR(k.y),
      a: NR2(k.age || 0), r: NR2(k.rot || 0) })),
    /* 🔪 DIO — 벽에 박힌 칼 / 날아가는 칼 (#7341) */
    kn: (B.knives || []).map(k => ({ i: k.id | 0, m: k.mode === 'fly' ? 1 : 0, x: NR(k.x), y: NR(k.y),
      a: NR(k.ang || 0), ag: NR2(k.age || 0), lf: NR2(k.life || 0), vx: NR(k.vx || 0), vy: NR(k.vy || 0) })),
    /* ⚡ 피카츄 레퀴엠 — 불규칙하게 떠도는 전기 (#7388) */
    zp: (B.zaps || []).map(k => ({ i: k.id | 0, x: NR(k.x), y: NR(k.y), vx: NR(k.vx), vy: NR(k.vy),
      a: NR2(k.age || 0), s: NR2(k.seed || 0) })),
    pr: (B.projs || []).map(p => ({
      x: NR(p.x), y: NR(p.y), r: NR(p.r || 6), c: p.color || '#fff',
      k: p.kind || 'cutter', a: NR(p.rot || 0), li: NR2(p.life || 1),
      fz: p.frozen ? 1 : 0, hm: p.hamon ? 1 : 0   /* 파문 칼날(금빛 테) — 손님 화면도 같은 모양 (#10661) */
    })),
    bd: B.bd ? {
      ph: B.bd.phase, t: NR2(B.bd.t || 0), i: B.bd.i | 0, n: B.bd.n | 0,
      nx: NR2(B.bd.next || 0), sh: NR2(B.bd.shakeT || 0), po: NR2(B.bd.pop || 0),
      an: NR(B.bd.ang || 0), ln: B.bd.launched ? 1 : 0,
      a: B.balls.indexOf(B.bd.a), v: B.balls.indexOf(B.bd.v)
    } : null,
    cu: B.cutin ? { t: NR2(B.cutin.t), d: NR2(B.cutin.dur), ci: B.cutin.charId || '' } : null,
    /* ⚡ 각성 컷신 — 게스트 화면도 같은 순간에 같은 만화 칸을 보도록 남은 시간을 보낸다 (#4990) */
    ac: B.awkCine ? { ci: B.awkCine.id, t: NR2(Math.max(0, B.awkCine.dur - awkCineNow(B))), d: NR2(B.awkCine.dur) } : null
  };
  /* 컷신·배너·말풍선·벽 균열 — 예전에는 호스트 화면에서만 그려지던 «이것저것» (#7280) */
  netCinePack(B, s);
  /* 피해 숫자 — 아직 안 보낸 것만 */
  if (!NET.sentNums) NET.sentNums = new Set();
  const fresh = B.nums.filter(n => !NET.sentNums.has(n));
  if (fresh.length) {
    fresh.forEach(n => NET.sentNums.add(n));
    if (NET.sentNums.size > 400) NET.sentNums = new Set(B.nums);
    s.nm = fresh.slice(-8).map(n => ({ x: NR(n.x), y: NR(n.y), vx: NR(n.vx), vy: NR(n.vy),
      li: NR2(n.life), mx: NR2(n.max), tx: n.text, c: n.color, sz: n.size }));
  }
  if (B.comboDmg && B.comboDmg.t > 0) {
    s.cmb = { t: NR2(B.comboDmg.t), h: B.comboDmg.hits | 0, to: B.comboDmg.total | 0,
      de: B.comboDmg.delta | 0, pop: NR2(B.comboDmg.pop || 0) };
  }
  const fx = NET.fxQ.concat(NET.sparkQ);
  if (fx.length) s.fx = fx;
  if (NET.sfxQ.length) s.sf = NET.sfxQ.slice(0, 10);
  if (NET.voQ.length) s.vo = NET.voQ.slice(0, 8);
  NET.fxQ = []; NET.sparkQ = []; NET.sfxQ = []; NET.voQ = [];
  return s;
}

function netHostTick() {
  const B = GS.B;
  if (!B || !B.online || NET.role !== 'host' || !NET.ch) return;
  if (GS.screen !== 'battle' && GS.screen !== 'result') return;
  netSend('s', netSnapshot(B));
  if (B.over && B.result && !NET.resultSent) {
    NET.resultSent = true;
    const ranks = B.result.ranks.map(r => ({
      id: r.char.id, dmg: r.dmg, kills: r.kills, hp: r.hp,
      idx: (typeof r.idx === 'number') ? r.idx : B.balls.findIndex(b => b.char === r.char)
    }));
    /* ⚔️ 팀전 — 이긴 팀(wt)을 알려 게스트들이 자기 팀 기준으로 승패를 판정한다 */
    const wt = B.player ? (B.result.win ? B.player.team : 1 - B.player.team) : 0;
    netSend('end', { ranks, win: !!B.result.win, wt });
    if (!NET.statsDone) { NET.statsDone = true; netRecordResult(!!B.result.win); }
  }
}

/* 이펙트 — 호스트에서 생성된 것만 큐에 담아 게스트에 보낸다 */
function netFxNote(B, o) {
  if (!NET.live || NET.role !== 'host' || !NET.ch || !B || !B.online) return;
  if (o.t === 'trail' || o.t === 'hamonmote') return;
  const c = {};
  for (const k in o) {
    const v = o[k];
    if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') c[k] = v;
  }
  if (o.t === 'spark') { if (NET.sparkQ.length < 14) NET.sparkQ.push(c); return; }
  if (NET.fxQ.length < 24) NET.fxQ.push(c);
}

/* ------------------------------------------------------------
   게스트 : 입력 → 호스트
   ------------------------------------------------------------ */
function netGuestAim(B, p) {
  let ax = 0, ay = 0;
  if (AIM.active && AIM.dir) { ax = AIM.dir.x; ay = AIM.dir.y; }
  else if (Math.hypot(INPUT.x, INPUT.y) > .3) { const n = norm(INPUT.x, INPUT.y); ax = n.x; ay = n.y; }
  else {
    const q = UI.autoAimDir ? UI.autoAimDir(p) : null;
    if (q) { ax = q.x; ay = q.y; }
    else { ax = Math.cos(p.face); ay = Math.sin(p.face); }
  }
  return { ax: NR2(ax), ay: NR2(ay) };
}

function netGuestInputTick() {
  if (NET.role !== 'guest' || !NET.live || !NET.ch) return;
  const B = GS.B;
  if (!B || !B.netGuest) return;
  const p = B.player;
  if (!p) return;
  if (GS.screen === 'result') return;
  const a = netGuestAim(B, p);
  netSend('i', {
    x: NR2(INPUT.x), y: NR2(INPUT.y), g: INPUT.guard ? 1 : 0, ax: a.ax, ay: a.ay, k: netMyKey()
  });
  NET.lastGuard = !!INPUT.guard;
}

/* UI 가 부르는 기술 → 게스트는 판정 없이 입력만 보낸다 */
function netGuestCast(b, slot, o) {
  if (!NET.live) return false;
  const dir = (o && o.dir) ? { x: NR2(o.dir.x), y: NR2(o.dir.y) } : null;
  const K = netMyKey();
  if (slot === 'special') { netSend('a', { a: 'sp', k: K }); return false; }
  if (slot === 's1') {
    /* 재단 설치 지점 — 화면 크기가 달라도 같은 자리에 서도록 아레나 비율로 보낸다 (#6810) */
    const bd = GS.B && GS.B.bounds;
    const at = (o && o.at && bd) ? { fx: NR2((o.at.x - bd.x) / bd.w), fy: NR2((o.at.y - bd.y) / bd.h) } : null;
    if (o && o.holdT) netSend('a', { a: 's1rel', d: dir, h: NR2(o.holdT), at, k: K });
    else netSend('a', { a: 's1', d: dir, at, k: K });
    return false;
  }
  if (slot === 's2') {
    /* 보급 투하 지점 — 재단과 같은 방식으로 아레나 비율을 보낸다 (#6840) */
    const bd = GS.B && GS.B.bounds;
    const at = (o && o.at && bd) ? { fx: NR2((o.at.x - bd.x) / bd.w), fy: NR2((o.at.y - bd.y) / bd.h) } : null;
    netSend('a', { a: 's2', d: dir, at, k: K });
    UI.pulse(slot);
    return false;
  }
  netSend('a', { a: slot, d: dir, k: K });
  if (slot === 'basic') UI.pulse('s1');
  else UI.pulse(slot);
  return false;
}

function netGuestAwaken(b) {
  if (!NET.live) return false;
  netSend('a', { a: 'awk', k: netMyKey() });
  return true;
}

function netGuestCharge(b, on, dir) {
  if (!NET.live) return false;
  if (on) { netSend('a', { a: 'chg', k: netMyKey() }); return true; }
  netSend('a', { a: 's1rel', d: dir ? { x: NR2(dir.x), y: NR2(dir.y) } : null, k: netMyKey() });
  return true;
}

function netGuestTap(p, sx, sy) {
  if (!NET.live) return;
  const d = norm(sx - p.x, sy - p.y);
  netSend('a', { a: 'tap', d: { x: NR2(d.x), y: NR2(d.y) }, k: netMyKey() });
}

/* ------------------------------------------------------------
   호스트 : 게스트 입력 적용
   ------------------------------------------------------------ */
function netOnInput(p) {
  const B = GS.B;
  if (!B || !B.online || NET.role !== 'host' || !p) return;
  const g = netBallForKey(p.k);
  if (!g || g.dead) return;
  if (!g.netCtl) g.netCtl = { x: 0, y: 0, guard: false, ax: 0, ay: -1 };
  g.netCtl.x = clamp(+p.x || 0, -1, 1);
  g.netCtl.y = clamp(+p.y || 0, -1, 1);
  g.netCtl.guard = !!p.g;
  if (typeof p.ax === 'number' && typeof p.ay === 'number' && Math.hypot(p.ax, p.ay) > .05) {
    const n = norm(p.ax, p.ay);
    g.netCtl.ax = n.x; g.netCtl.ay = n.y;
  }
}

function netOnAction(p) {
  const B = GS.B;
  if (!B || !B.online || NET.role !== 'host' || !p) return;
  const g = netBallForKey(p.k);
  if (!g || g.dead) return;
  const dir = (p.d && typeof p.d.x === 'number') ? { x: p.d.x, y: p.d.y } : null;
  /* 게스트가 보낸 재단 설치 지점(아레나 비율) — 호스트 좌표로 되돌린다 (#6810) */
  const at = (p.at && typeof p.at.fx === 'number' && typeof p.at.fy === 'number')
    ? { x: B.bounds.x + p.at.fx * B.bounds.w, y: B.bounds.y + p.at.fy * B.bounds.h } : null;
  if (dir) { g.aim = { x: dir.x, y: dir.y }; g.forcedAimT = .45; }
  const S = GS.S;
  try {
    switch (p.a) {
      case 'basic': castBasic(B, g, dir ? { dir } : null); break;
      case 's1': castSkill(B, g, 's1', at ? { dir, at } : (dir ? { dir } : null)); break;
      case 's1rel':
        if (g.charge) releaseHamonCharge(B, g, dir);
        else castSkill(B, g, 's1', { stage: p.h ? hamonStageOf(+p.h) : 1, holdT: +p.h || 0, dir: dir || null, at });
        break;
      case 'chg': beginHamonCharge(B, g); break;
      case 'awk':
        if (typeof awaken === 'function') awaken(B, g);
        break;
      case 's2': castSkill(B, g, 's2', at ? { dir, at } : (dir ? { dir } : null)); break;
      case 'ult': castSkill(B, g, 'ult', dir ? { dir } : null); break;
      case 'sp': castSpecial(B, g); break;
      case 'tap': {
        if (g.stun > 0 || g.guard || (g.tapCd || 0) > 0) break;
        const n = dir ? norm(dir.x, dir.y) : { x: Math.cos(g.face), y: Math.sin(g.face) };
        g.vx = n.x * 880 * S; g.vy = n.y * 880 * S; g.tapCd = 1.15; g.squash = .16;
        addFx(B, { t: 'ring', x: g.x, y: g.y, r: g.r * .6, r2: g.r * 2.6, life: .32, dur: .32, color: g.char.color, w: 3 * S });
        SFX.play('hamon');
        break;
      }
    }
  } catch (e) {}
}

/* ------------------------------------------------------------
   게스트 : 스냅샷 적용 + 렌더 보간
   ------------------------------------------------------------ */
function netApplyState(B, s) {
  if (!B || !s) return;
  /* 좌표 변환 — 호스트 아레나 → 게스트 아레나 */
  const gb = B.bounds;
  const hb = s.bx || gb;
  const kx = hb.w > 10 ? gb.w / hb.w : 1;
  const ky = hb.h > 10 ? gb.h / hb.h : 1;
  const km = (kx + ky) / 2;
  const MX = x => gb.x + (x - hb.x) * kx;
  const MY = y => gb.y + (y - hb.y) * ky;
  /* 🗺 판이 넘어가며 호스트가 맵을 바꿨다 — 게스트도 같은 맵으로 배경을 다시 깐다 (#8799) */
  if (s.mp && s.mp !== GS.mapId) {
    GS.mapId = s.mp;
    try { if (typeof buildArenaBg === 'function') buildArenaBg(); } catch (e) {}
  }
  if (typeof s.t === 'number') B.t = s.t;
  if (typeof s.cd === 'number') B.countdown = s.cd;
  if (typeof s.st === 'number') {
    const was = B.started;
    B.started = !!s.st;
    if (B.started && !was && !NET.startedAnnounced) {
      NET.startedAnnounced = true;
      UI.banner('파문!', 560); SFX.play('go');
      B.shake = Math.max(B.shake, 8 * GS.S);
    }
  }
  if (typeof s.ov === 'number') B.over = !!s.ov;
  /* 3판 2선승 — 호스트의 판 스코어·판 번호를 그대로 따른다 */
  if (Array.isArray(s.rw)) {
    if (!B.roundWins) B.roundWins = { 0: 0, 1: 0 };
    const before = (B.roundWins[0] | 0) + ':' + (B.roundWins[1] | 0);
    B.roundWins[0] = s.rw[0] | 0; B.roundWins[1] = s.rw[1] | 0;
    const after = B.roundWins[0] + ':' + B.roundWins[1];
    if (before !== after && B.player) {
      const my = B.player.team | 0;
      B.roundBanner = { text: (B.roundWins[my] > (before.split(':')[my] | 0) ? 'ROUND ' + B.round + ' WIN!' : 'ROUND ' + B.round + ' LOSE…'),
        sub: B.roundWins[my] + ' : ' + B.roundWins[1 - my], t: 1.7, dur: 1.7,
        color: B.roundWins[my] > B.roundWins[1 - my] ? '#ffe38a' : '#ff8a8a' };
    }
  }
  if (typeof s.rd === 'number' && s.rd !== (B.round | 0)) {
    B.round = s.rd;
    B.roundPause = 0;
    /* 새 판 — 남은 소환수를 거둬내고 자리·체력을 스냅샷에 맞춘다 */
    if (B.balls.length > 2) {
      for (let i = B.balls.length - 1; i >= 2; i--) if (B.balls[i].isSummon) B.balls.splice(i, 1);
    }
    B.summons = [];
    /* 새 판 — 지난 판의 연출도 같이 거둔다 (#7280) */
    B.ts = null; B.zepCine = null; B.dioCine = null; B.jonCine = null; B.jonWater = null;
    B.zepS2Cine = null; B.leafS1 = null; B.dioS1 = null; B.ultPage = null;
    if (B.calls) B.calls.length = 0;
    if (B.bubbles) B.bubbles.length = 0;
    if (B.wallCracks) B.wallCracks.length = 0;
    if (B.iceFields) B.iceFields.length = 0;
    if (B.beamFields) B.beamFields.length = 0;
    try { ultPageUI(false); } catch (e) {}
    B.projs = []; B.fx = []; B.bd = null; B.cutin = null; B.comboDmg = null;
    B.swFounds = [];
    if (!B.roundWins) B.roundWins = { 0: 0, 1: 0 };
    const myT = B.player ? (B.player.team | 0) : 0;
    B.roundBanner = { text: 'ROUND ' + B.round, sub: (B.roundWins[myT] | 0) + ' : ' + (B.roundWins[1 - myT] | 0) + ' · 2선승',
      t: 1.7, dur: 1.7, color: '#ffe38a' };
  }
  /* ORA 맵 — 버튼 사용 여부를 호스트와 같게 (#7410) */
  if (Array.isArray(s.ob) && typeof oraState === 'function') {
    const st = oraState(B);
    st.ora.used = !!s.ob[0]; st.yare.used = !!s.ob[1];
  }
  (s.b || []).forEach((p, i) => {
    let b = B.balls[i];
    /* 디오의 시생인 — 호스트가 불려낸 소환수를 게스트도 같은 순서(잭·두비·왕첸)로 만든다.
       ORA 맵의 해양생물·앰뷸런스도 같은 방식으로 게스트 화면에 세운다 (#7410) */
    if (!b && p.sm) {
      if (p.sm.indexOf('mar:') === 0) {
        b = oraSpawnMarine(B, p.sm.slice(4), MX(p.x), MY(p.y), { hp: p.hp || undefined });
      } else if (p.sm === 'amb') {
        ambSpawn(B);
        b = B.amb;
        if (b) { b.x = MX(p.x); b.y = MY(p.y); }
      } else {
        const owner = (typeof p.so === 'number' && p.so >= 0) ? B.balls[p.so] : null;
        b = spawnSummonBall(B, p.sm, owner ? owner.team : 0, null, { maxHp: p.mh || undefined });
        B.summons = B.summons || [];
        B.summons.push(b);
      }
    }
    /* 😭 훌륭한 경치 — 호스트 화면의 거대 죠셉을 게스트도 같은 순서로 만든다 (#7460) */
    if (!b && p.vj) b = viewJosGuestSpawn(B);
    if (!b) return;
    p = Object.assign({}, p, { x: MX(p.x), y: MY(p.y), vx: (p.vx || 0) * kx, vy: (p.vy || 0) * ky, r: (p.r || b.r) * km });
    b.tgt = p;
    b.r = p.r;
    b.hp = p.hp; b.dead = !!p.fd; b.koT = p.ko || 0;
    if (p.mh) b.maxHp = p.mh;
    b.guard = !!p.g; b.guardG = p.gg; b.guardCd = p.gc;
    b.stun = p.st || 0; b.face = p.fc;
    b.hamon = p.hs || 0; b.specialT = p.sp || 0; b.specialCd = p.sc || 0;
    b.charge = p.ch >= 0 ? { t: p.ch } : null;
    b.m1Step = p.m1 || 0; b.m1T = p.m1t || 0;
    b.tornadoView = !!p.tw;   // 게스트 화면의 회오리 연출용
    b.dioS2 = (typeof p.d2 === 'number' && p.d2 >= 0) ? { el: p.d2, fired: false } : null;
    if (Array.isArray(p.bm)) {
      if (!b.dioBeam) b.dioBeam = { t: p.bm[0], dur: DIO_S2_BEAM.dur, base: p.bm[1], ang: p.bm[1],
        acc: 0, ticks: 0, hits: 0, sfx: 0, minA: p.bm[1], maxA: p.bm[1] };
      b.dioBeam.t = p.bm[0]; b.dioBeam.ang = p.bm[1];
      if (p.bm[1] < b.dioBeam.minA) b.dioBeam.minA = p.bm[1];
      if (p.bm[1] > b.dioBeam.maxA) b.dioBeam.maxA = p.bm[1];
    } else if (b.dioBeam) b.dioBeam = null;
    b.cd.basic = p.bc; b.cd.s1 = p.s1; b.cd.s2 = p.s2; b.cd.ult = p.u;
    b.dmgDealt = p.df || 0; b.empower = p.ep || 0;
    b.awk = p.aw || 0; b.awkT = p.awt || 0; b.awNoGainT = p.ng || 0;
    /* 궁극기 시계 — 호스트가 보낸 «지난 시간» 에 맞춰 다시 세운다.
       0.35초 넘게 벌어졌을 때만 (새 궁극기) 맞춘다 — 매번 맞추면 흠들린다 (#7280) */
    if (typeof p.ut === 'number' && p.ut >= 0) {
      const mine = b.ultT0 ? ultNow(b) : -1;
      if (Math.abs(mine - p.ut) > .35) b.ultT0 = performance.now() - p.ut * 1000;
    } else if (b.ultT0) b.ultT0 = 0;
    /* 두 번째 각성 «딩» (#6259) — 호스트의 각성 횟수가 늘었고 그게 2번째 이상이면 게스트 화면도 같은 소리를 튼다 */
    if (typeof p.awc === 'number') {
      const wasAwc = b.awkCount | 0;
      b.awkCount = p.awc | 0;
      if (b.awkCount > wasAwc && b.awkCount >= 2) { try { AWK2VOICE.play('ding'); } catch (e) {} }
    }
    b.maxHp = b.maxHp || b.char.hp;
    /* ❄ 빙결 · 🔪 출혈 — 게스트 화면도 같은 얼음·핏방울을 그린다 */
    b.freezeT = p.bt || 0;
    if (p.bl > 0) { if (!b.bleed) b.bleed = { t: p.bl, tick: 99, dmg: 0 }; b.bleed.t = p.bl; }
    else b.bleed = null;
    b.shockT = p.sk || 0;
    /* 각성으로 늙은 스피드왜건 — 게스트 화면의 공·HUD 도 같은 초상 (#6284) */
    b.portrait = (typeof p.po === 'string' && p.po) ? p.po : null;
    /* 군단 분신의 방패 상태 (#7958) — 게스트 화면도 같은 방패 테를 그린다 */
    if (b.isSwSquad) { b.swGuard = !!p.sg; b.takenMul = b.swGuard ? SW_SQUAD.guardTaken : 1; }
    if (!b.aim) b.aim = { x: Math.cos(b.face || 0), y: Math.sin(b.face || 0) };
    b.aim.x = Math.cos(b.face || 0); b.aim.y = Math.sin(b.face || 0);
  });
  /* 😭 거대 죠셉이 사라졌다 — 호스트 스냅샷에 없는 이벤트 공은 게스트 화면에서도 지운다 (#7460) */
  if (B.balls.length > (s.b || []).length) {
    for (let i = B.balls.length - 1; i >= (s.b || []).length; i--) {
      if (B.balls[i] && B.balls[i].isViewJos) B.balls.splice(i, 1);
    }
  }
  if (Array.isArray(s.pr)) {
    B.projs = s.pr.map(p => ({
      x: MX(p.x), y: MY(p.y), r: p.r * km, color: p.c, kind: p.k, rot: p.a, life: p.li,
      spin: p.a || 0, vx: 0, vy: 0, dmg: 0, pierce: 0, hamon: !!p.hm,
      frozen: !!p.fz, frozenT: p.fz ? 1 : 0
    }));
  }
  /* 스피드왜건 재단 — 호스트가 세운 건물을 같은 비율로 옴겨 그린다 (#6295) */
  if (Array.isArray(s.swf)) {
    B.swFounds = s.swf.map(f => ({
      x: MX(f.x), y: MY(f.y), w: f.w * km, h: f.h * km,
      hits: f.hi | 0, age: f.ag || 0, brk: (typeof f.br === 'number' ? f.br : -1),
      brkDir: f.dr || 1, seed: f.sd | 0, team: f.tm | 0, hitT: 0, shakeT: 0
    }));
  } else if (B.swFounds) B.swFounds.length = 0;
  /* 스피드왜건 각성 2번 «재단 보급 투하» — 호스트가 떨어뜨린 상자를 같은 진행도로 그린다 (#6840)
     상자 하나하나의 휘파람·충돌음과 4갈래 파편은 게스트가 여기서 직접 낸다 (#6965 #6978).
     id 로 «새 상자»와 «방금 착지한 상자»를 가려내 같은 소리가 두 번 나지 않게 한다. */
  if (Array.isArray(s.swb)) {
    const prevById = {};
    for (const p of (B.swBoxes || [])) prevById[p.id] = p;
    const out = [];
    for (const f of s.swb) {
      const nf = {
        id: f.i | 0, x: MX(f.x), y: MY(f.y), t: f.t || 0, ft: f.ft || SW_BOX.fallT,
        land: !!f.ln, crush: f.cr || 0, team: f.tm | 0, seed: f.sd | 0,
        owner: null, delay: 0, snd: true, voice: null
      };
      const old = prevById[nf.id];
      if (!old) {
        if (nf.land) { swBoxCueCrash(B, nf); swBoxFragAt(B, nf); }
        else nf.voice = swBoxCueFall(B, nf, nf.t);
      } else if (nf.land && !old.land) {
        swBoxVoiceStop(old);
        swBoxCueCrash(B, nf);
        swBoxFragAt(B, nf);
      } else if (old.voice) nf.voice = old.voice;
      out.push(nf);
    }
    B.swBoxes = out;
  } else if (B.swBoxes) B.swBoxes.length = 0;
  /* 🗺 맵 전용 이벤트 — 호스트의 말·책을 같은 비율로 옮겨 그린다 (#7298 · #7313).
     피해 판정은 호스트만 하고, 게스트는 보기만 한다(다음 스냅샷에 자리를 맞춘다). */
  if (s.jh) {
    const j = s.jh;
    const isNew = !B.johnnyHorse;
    const g = B.johnnyHorse || (B.johnnyHorse = { hit: {}, net: true, age: 0, t: 0 });
    g.phase = j.ph === 'run' ? 'run' : 'warn';
    g.t = j.t || 0; g.age = j.a || 0;
    g.x = MX(j.x); g.y = MY(j.y);
    g.vx = (j.vx || 0) * kx; g.vy = (j.vy || 0) * ky;
    g.dir = j.d < 0 ? -1 : 1;
    g.sx = MX(j.sx); g.sy = MY(j.sy); g.ex = MX(j.ex); g.ey = MY(j.ey);
    if (isNew) callout(B, '말이 달려온다!', '#8fc7ff', '웃는 죠니');
  } else if (B.johnnyHorse) B.johnnyHorse = null;
  if (Array.isArray(s.bk)) {
    const prev = {};
    for (const k of (B.books || [])) prev[k.id] = k;
    B.books = s.bk.map(k => {
      const old = prev[k.i | 0];
      return {
        id: k.i | 0, x: MX(k.x), y: MY(k.y),
        vx: (k.vx || 0) * kx, vy: (k.vy || 0) * ky,
        rot: k.r || 0, spin: k.s || 0, age: k.a || 0,
        hit: old ? old.hit : {}, gone: false
      };
    });
  } else if (B.books) B.books.length = 0;
  /* ❄ 렛 잇 고 — 바닥에 피어난 눈꽃을 같은 나이·같은 종류로 (#7327) */
  if (Array.isArray(s.sn)) {
    B.snows = s.sn.map(n => ({ id: n.i | 0, kind: n.k | 0, x: MX(n.x), y: MY(n.y),
      age: n.a || 0, rot: n.r || 0, gone: false }));
  } else if (B.snows) B.snows.length = 0;
  /* 🔪 DIO — 벽에 박힌 칼·날아가는 칼 (#7341) */
  if (Array.isArray(s.kn)) {
    B.knives = s.kn.map(n => ({ id: n.i | 0, mode: n.m ? 'fly' : 'wall', side: '',
      x: MX(n.x), y: MY(n.y), ang: n.a || 0,
      nx: Math.cos(n.a || 0), ny: Math.sin(n.a || 0),
      vx: (n.vx || 0) * kx, vy: (n.vy || 0) * ky,
      age: n.ag || 0, life: n.lf || 0 }));
  } else if (B.knives) B.knives.length = 0;
  /* ⚡ 피카츄 레퀴엠 — 떠도는 전기 (#7388) */
  if (Array.isArray(s.zp)) {
    B.zaps = s.zp.map(n => ({ id: n.i | 0, x: MX(n.x), y: MY(n.y),
      vx: (n.vx || 0) * kx, vy: (n.vy || 0) * ky, age: n.a || 0, seed: n.s || 0,
      r: PIKACHU_ZAP.r * GS.S, spin: 0, dirT: 9 }));
  } else if (B.zaps) B.zaps.length = 0;
  /* ⚡ 각성 컷신 — 호스트가 시작하면 게스트 화면도 같은 만화 칸과 음성으로 맞춘다 (#4990) */
  if (s.ac) {
    if (!B.awkCine || B.awkCine.id !== s.ac.ci) {
      const dur = s.ac.d || 3.76;
      const passed = clamp(dur - (s.ac.t != null ? s.ac.t : dur), 0, dur);
      B.awkCine = { b: B.player, id: s.ac.ci, t0: B.now - passed, dur, stage: -1 };
      try { if (typeof awkCineVoice === 'function') awkCineVoice(s.ac.ci).play('awk'); } catch (e) {}
      try { document.body.classList.add('awk-cine'); } catch (e) {}
    }
  } else if (B.awkCine) {
    const id = B.awkCine.id;
    B.awkCine = null;
    try { document.body.classList.remove('awk-cine'); } catch (e) {}
    try { if (typeof awkCineVoice === 'function') awkCineVoice(id).stop('awk', .2); } catch (e) {}
  }
  if (s.bd) {
    if (!B.bd) B.bd = {};
    const bd = B.bd;
    bd.phase = s.bd.ph; bd.t = s.bd.t; bd.i = s.bd.i; bd.n = s.bd.n;
    bd.next = s.bd.nx; bd.shakeT = s.bd.sh; bd.pop = s.bd.po;
    bd.ang = s.bd.an; bd.launched = !!s.bd.ln;
    bd.a = B.balls[s.bd.a] || null; bd.v = B.balls[s.bd.v] || null;
    if (!bd.a || !bd.v) B.bd = null;
  } else if (B.bd) B.bd = null;
  if (s.cu) {
    if (!B.cutin) B.cutin = { t: s.cu.t, dur: s.cu.d || .8 };
    B.cutin.t = s.cu.t; B.cutin.dur = s.cu.d || B.cutin.dur || .8;
    if (s.cu.ci) B.cutin.charId = s.cu.ci;
  } else if (B.cutin) B.cutin = null;
  if (Array.isArray(s.sf)) for (const n of s.sf) { try { SFX.play(n); } catch (e) {} }
  if (Array.isArray(s.vo)) for (const v of s.vo) { try { netPlayVoiceToken(v); } catch (e) {} }
  if (Array.isArray(s.fx)) {
    NET.fxIn = (NET.fxIn || 0) + s.fx.length;
    for (const f of s.fx) {
      try {
        const o = Object.assign({}, f);
        if (typeof o.x === 'number') o.x = MX(o.x);
        if (typeof o.y === 'number') o.y = MY(o.y);
        for (const k of ['r', 'r2', 'len', 'sr', 'w', 'size']) if (typeof o[k] === 'number') o[k] *= km;
        addFx(B, o);
      } catch (e) {}
    }
  }
  if (Array.isArray(s.nm)) {
    for (const n of s.nm) {
      B.nums.push({ x: MX(n.x), y: MY(n.y), vx: (n.vx || 0) * kx, vy: (n.vy || 0) * ky,
        life: n.li, max: n.mx, text: n.tx, color: n.c, size: (n.sz || 16) * km });
    }
    if (B.nums.length > 26) B.nums.splice(0, B.nums.length - 26);
  }
  if (s.cmb) {
    if (!B.comboDmg) B.comboDmg = { t: 0, hits: 0, total: 0, delta: 0, pop: 0, targetId: null };
    B.comboDmg.t = s.cmb.t; B.comboDmg.hits = s.cmb.h;
    B.comboDmg.total = s.cmb.to; B.comboDmg.delta = s.cmb.de; B.comboDmg.pop = s.cmb.pop;
  } else if (B.comboDmg) {
    B.comboDmg.t = 0; B.comboDmg.total = 0; B.comboDmg.hits = 0; B.comboDmg.delta = 0;
  }
  /* 컷신 · 배너 · 말풍선 · 벽 균열 — 호스트 화면에만 뜨던 연출을 게스트도 (#7280) */
  netCineApply(B, s);
}

function netOnState(payload) {
  /* 게스트가 start 방송을 놓쳤는데 대전은 이미 돌고 있다 → 스냅샷을 보고 바로 입장.
     단, 지금 내 슬롯머신 룰렛이 도는 중(NET.starting)이면 그 연출을 그대로 마친다 (#7147) */
  if (NET.role === 'guest' && !NET.live && !NET.starting) {
    /* ⚔️ 팀전 — 1:1 로 잘못 세우지 않는다. 방장이 start 를 다시 보낼 때까지 기다린다 */
    if (NET.room.mode === 'team') return;
    const s = payload && payload.s ? payload.s : payload;
    if (s && (s.st === 1 || (typeof s.cd === 'number' && s.cd > .15))) {
      const h = NET.room.oppChar, g = NET.room.myChar;
      /* 호스트가 어느 맵에서 싸우는지 스냅샷이 알려 준다 → 같은 맵으로 맞춘다 */
      if (h && g) { netStartGuest({ host: h, guest: g, hostName: NET.room.oppName, guestName: NET.name, map: s.mp }); return; }
    }
  }
  if (NET.role !== 'guest' || !NET.live) return;
  const B = GS.B;
  if (!B || !B.netGuest) return;
  /* 한 패킷이 이상해도 받기 통로가 멈추지 않게 — 오류는 세어 두고 다음 패킷을 계속 받는다 (#7280) */
  try {
    netApplyState(B, payload && payload.s ? payload.s : payload);
  } catch (e) {
    NET.applyErr = (NET.applyErr | 0) + 1;
    NET.lastApplyErr = String((e && e.message) || e);
  }
}

function netGuestStep(B, dt) {
  B.now += dt;
  if (B.roundBanner && B.roundBanner.t > 0) B.roundBanner.t = Math.max(0, B.roundBanner.t - dt);
  const me = B.player;
  for (const b of B.balls) {
    const t = b.tgt;
    if (!t) continue;
    const predict = (b === me && NET.predict !== false && !b.stun && !b.dead && !b.guard && B.started && !B.over);
    if (predict) {
      const spdMul = b.spdMul || 1;
      b.vx += INPUT.x * ACC * GS.S * spdMul * dt;
      b.vy += INPUT.y * ACC * GS.S * spdMul * dt;
      const damp = Math.exp(-DRAG * dt);
      b.vx *= damp; b.vy *= damp;
      const sp = Math.hypot(b.vx, b.vy), mx = MAXV * GS.S * spdMul;
      if (sp > mx) { b.vx *= mx / sp; b.vy *= mx / sp; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      const bx = B.bounds;
      b.x = clamp(b.x, bx.x + b.r, bx.x + bx.w - b.r);
      b.y = clamp(b.y, bx.y + b.r, bx.y + bx.h - b.r);
      const k = Math.min(1, dt * 4.5);
      b.x = lerp(b.x, t.x, k); b.y = lerp(b.y, t.y, k);
    } else {
      const k = Math.min(1, dt * 14);
      b.x = lerp(b.x, t.x + (t.vx || 0) * .03, k);
      b.y = lerp(b.y, t.y + (t.vy || 0) * .03, k);
      b.vx = t.vx || 0; b.vy = t.vy || 0;
    }
    if (Math.abs(b.vx) + Math.abs(b.vy) > 40 * GS.S) {
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 8) b.trail.shift();
    }
  }
  /* 🗺 맵 전용 이벤트 — 다음 스냅샷(20Hz)까지 말·책을 자기 속도로 미리 움짐여 부드럽게 (#7298 · #7313) */
  const jh = B.johnnyHorse;
  if (jh) {
    jh.age = (jh.age || 0) + dt;
    if (jh.phase === 'run') { jh.x += (jh.vx || 0) * dt; jh.y += (jh.vy || 0) * dt; }
    else jh.t = (jh.t || 0) + dt;
  }
  if (B.books) for (const k of B.books) {
    k.age = (k.age || 0) + dt;
    k.x += (k.vx || 0) * dt; k.y += (k.vy || 0) * dt; k.rot += (k.spin || 0) * dt;
  }
  /* ❄ 렛 잇 고 눈꽃 · 🔪 DIO 칼 — 다음 스냅샷까지 미리 움직인다 */
  if (B.snows) for (const n of B.snows) { n.age = (n.age || 0) + dt; n.rot += (n.spin || .9) * dt; }
  if (B.knives) for (const n of B.knives) {
    n.age = (n.age || 0) + dt;
    if (n.mode === 'fly') { n.x += (n.vx || 0) * dt; n.y += (n.vy || 0) * dt; }
  }
  if (B.zaps) for (const n of B.zaps) {
    n.age = (n.age || 0) + dt;
    n.x += (n.vx || 0) * dt; n.y += (n.vy || 0) * dt;
  }
  /* ❄ 빙결 · 🔪 출혈 남은 시간은 게스트도 흐른다 (피해 판정은 호스트만) */
  for (const b of B.balls) {
    if (b.freezeT > 0) b.freezeT = Math.max(0, b.freezeT - dt);
    if (b.bleed) { b.bleed.t = Math.max(0, b.bleed.t - dt); if (b.bleed.t <= 0) b.bleed = null; }
    if (b.shockT > 0) b.shockT = Math.max(0, b.shockT - dt);
  }
  if (B.cutin) {
    B.cutin.t = Math.max(0, B.cutin.t - dt);
    if (B.cutin.t <= 0) B.cutin = null;
  }
  /* ⚡ 각성 컷신 — 남은 시간이 다하면 걷는다 */
  if (B.awkCine && B.now - B.awkCine.t0 >= B.awkCine.dur - .02) {
    const id = B.awkCine.id;
    B.awkCine = null;
    try { document.body.classList.remove('awk-cine'); } catch (e) {}
    try { if (typeof awkCineVoice === 'function') awkCineVoice(id).stop('awk', .2); } catch (e) {}
  }
  if (B.bd) {
    B.bd.t += dt;
    if (B.bd.shakeT > 0) B.bd.shakeT = Math.max(0, B.bd.shakeT - dt);
    if (B.bd.pop > 0) B.bd.pop = Math.max(0, B.bd.pop - dt * 4.5);
  }
  updateVisuals(B, dt);
}

/* ------------------------------------------------------------
   매치 종료 / 재대전 / 퇴장
   ------------------------------------------------------------ */
function netOnEnd(p) {
  if (NET.role !== 'guest' || !NET.live || !p) return;
  const B = GS.B;
  if (!B) return;
  const mySeat = (typeof B.netSeat === 'number') ? B.netSeat : 1;
  const ranks = (p.ranks || []).map(r => ({
    char: CHAR_BY_ID[r.id], dmg: r.dmg, kills: r.kills, hp: r.hp,
    team: (r.idx === 0 || r.idx === 1) ? 0 : (r.idx === 2 || r.idx === 3) ? 1 : undefined,
    isPlayer: r.idx === mySeat
  })).filter(r => r.char);
  const myTeam = B.player ? (B.player.team | 0) : 0;
  /* ⚔️ 팀전 — 호스트가 알려 준 이긴 팀으로 내 승패를 정한다 */
  const guestWon = (typeof p.wt === 'number') ? (myTeam === p.wt) : !p.win;
  B.over = true;
  /* 3판 2선승 — 게스트 화면에도 마지막 판 스코어를 남긴다 */
  const w = B.roundWins || { 0: 0, 1: 0 };
  B.result = { win: guestWon, rank: guestWon ? 1 : 2, ranks,
    score: (w[myTeam] | 0) + ' : ' + (w[1 - myTeam] | 0) };
  B.shown = true;
  UI.showResult(B);
  if (!NET.statsDone) { NET.statsDone = true; netRecordResult(guestWon); }
}

function netOnRematch() {
  if (NET.role !== 'host') return;
  if (NET.room.mode === 'team') { netStartTeamMatch(); return; }   // ⚔️ 팀전 재대전
  if (NET.room.myChar && NET.room.oppChar) netStartMatch(true);   // 재대전은 즉시 다시 시작
}

/* «캐릭터 선택» · «다시 대전» · «나가기» 가 공통으로 하는 정리 —
   전투 루프·오버레이·컷신·음성·타이머를 한 번에 거둔다 (#7280) */
function netClearMatchUi() {
  clearInterval(NET.tick); NET.tick = 0;
  clearInterval(NET.lobbyTimer); NET.lobbyTimer = 0;
  clearInterval(NET.rematchTimer); NET.rematchTimer = 0;
  NET.live = false;
  NET.resultSent = false; NET.statsDone = false; NET.startedAnnounced = false;
  NET.room.myReady = false; NET.room.oppReady = false;
  if (GS.B && GS.B.online) { GS.B = null; }
  /* 다음 판이 깨끗하게 시작하도록 큐·번호표를 비운다 */
  NET.fxQ = []; NET.sparkQ = []; NET.sfxQ = []; NET.voQ = []; NET.bannerQ = [];
  NET.sentNums = new Set(); NET.crackSeq = 0; NET.crkIds = new WeakMap(); NET.mudaSent = new WeakSet();
  NET.startPack = null; NET.guestAck = false;
  /* 방으로 돌아가도 그 순간 울리던 캐릭터 음성·컷신 흔적은 남기지 않는다 */
  try { stopAllCharVoices(); } catch (e) {}
  netClearCineDom();
}

/* body 에 남은 컷신 클래스 · 화면 덮개 · 중앙 배너를 걷는다 */
function netClearCineDom() {
  try {
    ['awk-cine', 'zep-cine', 'dio-cine', 'jon-cine', 'zep-s2-cine', 'leaf-cine', 'dio-s1-cine', 'dio-s2-cine']
      .forEach(c => document.body.classList.remove(c));
  } catch (e) {}
  try { dimUltPageOff(); } catch (e) {}
  try { UI.banner('', 1); } catch (e) {}
  try { UI.el.hint.textContent = ''; UI.el.hint.classList.remove('on'); } catch (e) {}
}

function dimUltPageOff() {
  const hud = document.getElementById('hud');
  if (hud) hud.classList.remove('page-cine');
}

/* 결과 화면에서 «캐릭터 선택» — 방은 그대로 두고 같은 방의 준비 화면으로 돌아간다.
   방송은 한 번만 보내면 모바일 회선에서 유실될 수 있다. 그래서 상대가 «확인» 을
   보낼 때까지 몇 번 더 보낸다 — 예전에는 유실되면 상대가 멈춘 게임판에 갇혔다 (#7280). */
function netOnLobby(p) {
  /* 채널이 self:true 라 내가 보낸 방송도 되돌아온다 — 내 것은 무시 */
  if (p && p.from && p.from === netMyKey()) return;
  const m = (p && typeof p.m === 'number') ? p.m : -1;
  /* 이미 더 새로운 판을 하고 있으면 지난 판의 요청은 무시하고 확인만 해 준다 */
  if (m >= 0 && (NET.matchNo | 0) > m) { netSend('lobbyAck', { m, from: netMyKey() }); return; }
  netSend('lobbyAck', { m, from: netMyKey() });
  if (!NET.live && !(GS.B && GS.B.online)) { netResyncRoom(); return; }   // 이미 방 안이다
  netBackToRoom(true);          // 이미 방송을 받았으니 되보내지 않는다
}

function netOnLobbyAck(p) {
  /* 상대가 확인해 줘야만 재전송을 멈춘다 (내 방송이 되돌아온 것은 무시) */
  if (!p || !p.from || p.from === netMyKey()) return;
  clearInterval(NET.lobbyTimer); NET.lobbyTimer = 0;
  NET.lobbyPack = null;
}

/* «캐릭터 선택» 을 누른 쪽 — 확인이 올 때까지 재전송 */
function netStartLobbyBroadcast() {
  clearInterval(NET.lobbyTimer);
  NET.lobbyPack = { name: NET.name, char: NET.room.myChar, m: NET.matchNo | 0, from: netMyKey() };
  let tries = 0;
  const send = () => {
    if (!NET.ch) return;
    if (tries++ > 12) { clearInterval(NET.lobbyTimer); NET.lobbyTimer = 0; return; }
    netSend('lobby', NET.lobbyPack);
  };
  send();
  NET.lobbyTimer = setInterval(send, 450);
}

function netOnStart(p) {
  if (NET.role !== 'guest' || !p) return;
  const n = p.n | 0;
  /* 같은 매치의 start 재전송이면 «들어왔다» 만 알리고, 새 매치(재대전)면 다시 시작한다 */
  if (netInLiveMatch() && n <= (NET.matchNo | 0)) { netSend('go', {}); return; }
  if (typeof NETUI !== 'undefined') NETUI.hideScreens();
  if (p.mode === 'team') { netStartTeamGuest(p); return; }
  netStartGuest(p);
}

function netOnBye(p) {
  const nm = (p && p.name) || '상대';
  /* 🦇 협동 중에는 한 명이 나가도 판은 계속된다 — 그 사람만 목록에서 빼고 전원 정지도 풀린다 (#8550) */
  if (typeof VSURV !== 'undefined' && VSURV.coopOn && VSURV.coopOn()) {
    const wasHost = !!(p && p.from && NET.room.peers && NET.room.peers[p.from] && NET.room.peers[p.from].host);
    /* 방장이 나갔으면 게스트는 판을 이어 갈 수 없다 — 로비로 돌린다 */
    if (!wasHost) {
      if (p && p.from && NET.room.peers) delete NET.room.peers[p.from];
      try { VSURV.coopPeerLeft(p && p.from); } catch (e) {}
      netSyncOpp();
      if (typeof NETUI !== 'undefined') { NETUI.syncRoom(); NETUI.toast(nm + '님이 나갔습니다'); }
      return;
    }
    NET.hostLeft = true;
  }
  if (NET.ch) netLeaveRoom(true);
  try { if (typeof VSURV !== 'undefined' && VSURV.stop) VSURV.stop(); } catch (e) {}
  try { if (typeof VSURV !== 'undefined' && VSURV.coopLeave) VSURV.coopLeave(); } catch (e) {}
  netClearMatchUi();
  if (typeof NETUI !== 'undefined') {
    NETUI.endBattleUI();
    NETUI.toast(nm + '님이 나갔습니다');
  }
  GS.screen = 'lobby';
}

/* 결과 화면 «다시 대전» — 방을 나가지 않고 같은 방에서 한 판 더.
   · 방장 : 바로 새 판을 시작한다 (게스트에게 start 패킷이 다시 간다)
   · 게스트 : 방장에게 재대전을 요청한다 — 요청도 유실될 수 있어 새 판이 올 때까지 몇 번 보낸다 (#7280) */
function netRematchClick() {
  if (!NET.live) return false;
  if (!NET.room.oppChar && NET.room.mode !== 'team') {
    if (typeof NETUI !== 'undefined') NETUI.toast('상대가 없습니다 · 캐릭터 선택에서 새 상대를 기다려 주세요');
    return true;
  }
  if (NET.role === 'host') {
    if (NET.room.mode === 'team') netStartTeamMatch();
    else netStartMatch(true);
  } else {
    clearInterval(NET.rematchTimer);
    const from = NET.matchNo | 0;
    let tries = 0;
    const ask = () => {
      if ((NET.matchNo | 0) !== from || !NET.ch) { clearInterval(NET.rematchTimer); NET.rematchTimer = 0; return; }
      if (tries++ > 6) { clearInterval(NET.rematchTimer); NET.rematchTimer = 0; return; }
      netSend('rematch', { name: NET.name, m: from });
    };
    ask();
    NET.rematchTimer = setInterval(ask, 700);
    if (typeof NETUI !== 'undefined') NETUI.toast('재대전을 요청했습니다 · 방장이 시작하면 바로 이어집니다');
  }
  return true;
}

/* 결과 화면 «캐릭터 선택» — 방(코드)은 그대로 두고 같은 방의 캐릭터 선택 · 준비 화면으로 돌아간다.
   예전에는 방을 나가 버려서 방 코드를 다시 입력하는 화면으로 떨어졌다 (다시 플레이 → 코드 입력 버그) */
function netBackToRoom(silent) {
  if (!NET.live && !(GS.B && GS.B.online)) return false;
  netClearMatchUi();
  if (!silent) netStartLobbyBroadcast();
  if (typeof NETUI !== 'undefined') {
    try { UI.el.hud.classList.add('hidden'); } catch (e) {}
    try {
      UI.el.result.classList.add('hidden');
      UI.el.select.classList.remove('active');
      UI.el.select.style.display = 'none';
    } catch (e) {}
    NETUI.onlineTag(false);
    NETUI.showRoom();                                    // 같은 방의 준비 화면 (코드 입력 아님)
    NETUI.syncRoom();
    NETUI.roomMsg(silent ? '상대가 캐릭터 선택으로 돌아왔습니다 · 다시 준비해 주세요.'
                         : '같은 방입니다 · 다시 준비하면 한 판 더 시작합니다.', '');
  }
  /* 방 상태를 다시 방송해 서로의 캐릭터·준비 상태를 맞춘다 */
  netResyncRoom();
  return true;
}

function netResyncRoom() {
  try { netTrack(true); } catch (e) {}
  try { netPingState(); } catch (e) {}
}

function netExitMatch() {
  if (!NET.live) return false;
  netLeaveRoom(false);
  netClearMatchUi();
  /* ✕ 나가기 — 로비로 떨어지기 전에 그 순간 울리던 캐릭터 음성을 끊는다 */
  try { stopAllCharVoices(); } catch (e) {}
  if (typeof NETUI !== 'undefined') NETUI.endBattleUI();
  return true;
}

/* 모든 캐릭터 음성 플레이어(체페리·죠나단·디오 컷신·스피드왜건 …)를 한 번에 감싼다.
   20-audio.js 의 makeVoice 가 window.VOICE_BOX[prefix] 로 등록해 둔 것을 쓴다.
   → 호스트가 낸 음성은 게스트도 «같은 음원·같은 순간» 에 낸다 (#7280, 궁극기 음성이
     한쪽에서만 들리던 문제). 각성 컷신 음성('awk')과 보급 상자 음성은 게스트가
     이미 상태(ac · swb)를 보고 직접 내므로 중복되지 않게 건너뛴다. */
const NET_VOICE_SKIP = { swbox_: 1 };
const NET_VOICE_SKIP_KEYS = { awk: 1, ding: 1 };

function netHookVoices() {
  let box = null;
  try { box = window.VOICE_BOX || null; } catch (e) { box = null; }
  if (!box) return;
  for (const prefix in box) {
    if (NET_VOICE_SKIP[prefix]) continue;
    const v = box[prefix];
    if (!v || v.__netHooked || typeof v.play !== 'function') continue;
    v.__netHooked = true;
    const _play = v.play, _stopAll = v.stopAll;
    v.play = function (k) {
      const r = _play.apply(v, arguments);
      if (NET.live && NET.role === 'host' && NET.ch && !NET_VOICE_SKIP_KEYS[k] && NET.voQ.length < 8) {
        NET.voQ.push('@' + prefix + '|' + k);
      }
      return r;
    };
    v.stopAll = function () {
      const r = _stopAll.apply(v, arguments);
      if (NET.live && NET.role === 'host' && NET.ch && NET.voQ.length < 8) NET.voQ.push('@!' + prefix);
      return r;
    };
  }
}

/* 게스트 : 호스트가 보낸 음성 토큰을 그대로 재생 */
function netPlayVoiceToken(v) {
  if (!v) { try { VOICE.stopAll(); } catch (e) {} return; }
  if (v.indexOf('@!') === 0) {
    const box = window.VOICE_BOX || {};
    const inst = box[v.slice(2)];
    try { if (inst && inst.stopAll) inst.stopAll(); } catch (e) {}
    return;
  }
  if (v.indexOf('@') === 0) {
    const body = v.slice(1);
    const k = body.indexOf('|');
    if (k < 0) return;
    const box = window.VOICE_BOX || {};
    const inst = box[body.slice(0, k)];
    const key = body.slice(k + 1);
    try { if (inst && inst.play) inst.play(key); } catch (e) {}
    return;
  }
  /* 예전 형식 — 다른 기기와 섞여도 소리가 나도록 남겨 둔다 */
  try {
    if (v.indexOf('d:') === 0) DIOVOICE.play(v.slice(2));
    else if (v.indexOf('x:') === 0) SWBOXV.play(v.slice(2));
    else VOICE.play(v);
  } catch (e) {}
}

/* ------------------------------------------------------------
   효과음·애니 음성도 호스트 → 게스트로
   ------------------------------------------------------------ */
(function hookSoundStreaming() {
  try {
    const _sfx = SFX.play;
    SFX.play = function (n) {
      const r = _sfx.call(SFX, n);
      if (NET.live && NET.role === 'host' && NET.ch && NET.sfxQ.length < 12) NET.sfxQ.push(n);
      return r;
    };
  } catch (e) {}
  /* 화면 가운데 DOM 배너도 호스트에서 게스트로 — «파문!» «⚡ 각성!!» «쿨초기화» 같은 문구 (#7280) */
  try {
    const _bn = UI.banner;
    UI.banner = function (text, ms) {
      const r = _bn.call(UI, text, ms);
      if (NET.live && NET.role === 'host' && NET.ch && NET.bannerQ.length < 8) NET.bannerQ.push([text || '', ms || 600]);
      return r;
    };
  } catch (e) {}
  /* 스피드왜건 각성 2번 «재단 보급 투하» 소리는 «상자마다» 난다 (#6965 · #6978).
     호스트가 상자 22개의 휘파람·충돌음을 한 줄씩 보내면 음성 큐가 금방 차므로,
     게스트는 동기화된 상자 상태(swb)를 보고 자기 화면에서 같은 소리를 직접 낸다. */
  netHookVoices();
})();

/* ------------------------------------------------------------
   테스트 훅
   ------------------------------------------------------------ */
window.__net = {
  NET,
  members: netMembers,
  cap: netRoomCap,
  openRoom: (code, host, mode) => netOpenRoom(code, host, mode),
  /* 🏷 방 종류 바꾸기 (#9508) — 방을 만든 뒤에도 방장이 대기실에서 */
  setRoomMode: m => netSetRoomMode(m),
  roomMode: () => NET.room.mode,
  configured: netConfigured,
  snapshot: () => (GS.B ? netSnapshot(GS.B) : null),
  applyState: s => (GS.B ? netApplyState(GS.B, s) : null),
  startHost: (a, b) => { netStartHost(a || 'jonathan', b || 'dio'); return true; },
  /* ⚔️ 2:2 팀전 검증용 */
  teamSides: () => netTeamSides(),
  teamComp: () => netTeamComp(),
  teamCanStart: () => netTeamCanStart(),
  setTeam: t => netSetMyTeam(t),
  startTeam: () => netStartTeamMatch(),
  startTeamGuest: p => { netStartTeamGuest(p); return true; },
  ballFor: k => netBallForKey(k),
  startGuest: p => { netStartGuest(p || { host: 'jonathan', guest: 'dio' }); return true; },
  action: p => netOnAction(p),
  input: p => netOnInput(p),
  end: p => netOnEnd(p),
  state: p => netOnState(p),
  started: (h, g) => netStartGuest({ host: h || 'jonathan', guest: g || 'dio' }),
  endPayload: () => {
    const B = GS.B;
    if (!B || !B.result) return null;
    return {
      ranks: B.result.ranks.map(r => ({ id: r.char.id, dmg: r.dmg, kills: r.kills, hp: r.hp, idx: B.balls.findIndex(b => b.char === r.char) })),
      win: !!B.result.win
    };
  },
  fakeRoom(code) {
    NET.code = code || '7K2P';
    NET.role = 'host';
    NET.room.joined = true;
    NET.room.myChar = GS.playerId || 'jonathan';
    NET.room.myReady = true;
    NET.room.oppChar = 'dio';
    NET.room.oppReady = true;
    NET.room.oppName = '죠타로';
    NET.room.members = 2;
    NET.live = false;
    if (typeof NETUI !== 'undefined') { NETUI.showRoom(); NETUI.syncRoom(); }
    return true;
  }
};
