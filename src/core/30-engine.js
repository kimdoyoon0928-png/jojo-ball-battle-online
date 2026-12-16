/* ============================================================
   ENGINE — battle simulation
   ============================================================ */
const GS = {
  screen: 'select', mode: '1v1', playerId: 'jonathan', oppId: null, auto: false,
  bubbles: true,
  /* 🎰 지금 싸우는 맵 — 배틀 시작 전 슬롯머신 룰렛이 정한다 (#7147). 판이 넘어가도 그대로다 */
  mapId: 'normal',
  cv: null, ctx: null, dpr: 1, W: 0, H: 0, S: 1,
  B: null, raf: 0, lastT: 0
};

const INPUT = { x: 0, y: 0, active: false, guard: false };
/* 드래그 조준 상태 — 버튼을 누르고 끄는 동안의 조준 (UI · 렌더가 함께 본다) */
const AIM = { pid: null, slot: null, dir: null, active: false, ox: 0, oy: 0 };
const UID = { n: 0 };
const TAU = Math.PI * 2;

/* ---------- helpers ---------- */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const dist2 = (ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay; return dx * dx + dy * dy; };
const dist = (ax, ay, bx, by) => Math.sqrt(dist2(ax, ay, bx, by));

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const L = dx * dx + dy * dy;
  if (L === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / L;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (x1 + dx * t), py - (y1 + dy * t));
}
function norm(x, y) { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l, l }; }

/* ---------- 아레나 배율 (#5596) ----------
   화면 크기로 정해지던 세계 배율(GS.S)에 아레나 배율을 한 번 더 나눈다.
   1.38 이면 공·기술·이동이 모두 그만큼 작아져, 같은 화면 안에서
   '공 반지름 기준' 아레나가 약 1.38배 넓어진다(1:1 · 연습 · 난투 · 온라인 공통). */
const ARENA_ZOOM = 1.38;
const worldScale = (W, H) => clamp(Math.min(W, H) / 430 / ARENA_ZOOM, .52, 1.2);

/* ---------- 무대 크기 — 사람이 많을수록 넓어진다 (#9001 → #9026) ----------
   화면(뷰포트)은 그대로 두고 «세계» 만 키운다. 세계가 화면보다 커지면
   cameraFor · tickCamera 가 내 공을 따라가며 보여 준다 (#9001).
     · 1:1(2공) · 연습 더미 = 1.0배 — 지금까지와 똑같다
     · 2:2(4공) = 1.9배 · 5인 난투 = 2.05배 · 6인 ≈ 2.2배 · 대난투(12인) = 3.0배(상한)
     · 🦇 뱀서류는 인원 표대로 2.4 · 2.8 · 3.1 · 3.4배 — 탕탕특공대처럼 넓은 필드 (#9026)
   벽·스폰·보석 자석·벽꿍 판정은 모두 B.bounds 를 쓰므로 세계가 커지면
   그대로 같이 커진다. */
const WORLD_MAX_K = 3.0;
const WORLD_GROW = { 2: 1, 3: 1.15, 4: 1.9, 5: 2.05, 6: 2.2, 7: 2.35, 8: 2.5, 9: 2.65, 10: 2.8, 11: 2.9, 12: 3.0 };
const VS_WORLD_K = { 1: 2.4, 2: 2.8, 3: 3.1, 4: 3.4 };
function worldGrowFor(n) {
  const c = Math.max(1, n | 0);
  if (c <= 2) return 1;
  return clamp(WORLD_GROW[c] || (1.15 + .19 * c), 1, WORLD_MAX_K);
}
function surviveWorldK(n) { return VS_WORLD_K[clamp(n | 0, 1, 4)] || 2.4; }

/* HUD 가 덮는 위쪽 높이 — 무대는 이 아래에서 시작한다 */
function hudSafeTop(partyN) {
  let top = 68;
  try {
    const tb = document.querySelector('.topbar');
    if (tb) { const r = tb.getBoundingClientRect(); if (r.height > 0) top = Math.max(top, r.bottom); }
  } catch (e) {}
  if (partyN > 0) {
    /* 뱀서류 — vs-hud(위 70 · 높이 31) 아래에 파티 칩 줄(104 · 높이 29)이 온다 */
    top = Math.max(top, 70 + 31);
    if (partyN > 1) top = Math.max(top, 104 + 29);
  }
  return top + 6;
}

/* ---------- battle construction ---------- */
function computeBounds(count, opts) {
  opts = opts || {};
  const W = GS.W, H = GS.H;
  const land = W > H * 1.18;
  let n = count === undefined ? (GS.B && GS.B.balls ? GS.B.balls.length : 0) : count;
  const survive = !!opts.survive;
  let k = 1, partyN = 0;
  if (survive) {
    partyN = opts.partyN || n;
    k = surviveWorldK(partyN);
  } else {
    k = worldGrowFor(n);
  }
  let base = (land ? 74 : 88) + (n > 8 ? 16 : 0);
  /* 다인전(2:2·난투)은 위쪽에 팀/명단 HUD 줄이 더 있다 — 무대가 그 밑에서 시작하게 (#9001) */
  if (!survive && n > 2) base = Math.max(base, land ? 96 : 140);
  const top = survive ? hudSafeTop(partyN) : base;
  const bottom = (land ? 82 : 106);
  const ww = Math.round(W * k), wh = Math.round(H * k);
  return {
    x: 8, y: top, w: Math.max(120, ww - 16), h: Math.max(120, wh - top - bottom),
    k: k, ww: ww, wh: wh, n: n
  };
}

function newBattle(mode, playerId, oppId, opts) {
  opts = opts || {};
  const teamMode = mode === '2v2';
  const B = {
    mode, balls: [], projs: [], fx: [], nums: [], calls: [], timers: [],
    t: 0, hitStop: 0, shake: 0, flash: 0, flashColor: '#fff',
    countdown: 3.4, started: false, over: false, endDelay: 0, result: null, shown: false,
    /* 3판 2선승 — 1:1 대전 · ⚔️ 2:2 팀전 (연습 더미·난투는 한 판) */
    bestOf: (mode === '1v1' || teamMode) ? 3 : 0, round: 1, roundWins: { 0: 0, 1: 0 },
    /* ⚔️ 2:2 팀전 — BLUE(0) 나+AI 동료 vs RED(1) 적 2. 아군끼리는 피해가 없다 */
    teamMode, seat: opts.seat | 0, teams: opts.teams || null, netKeyAt: null,
    roundPause: 0, roundWinner: null, roundBanner: null,
    bubbles: [], now: 0, lastSayT: -9,
    bounds: computeBounds(), player: null, lastCount: 4, ramCd: {},
    dmgScale: mode === 'ffa12' ? .55 : mode === 'ffa' ? .55 : mode === 'dummy' ? 1 : .8,
    bd: null,
    zepCine: null,        /* 체페리 궁극기 — 영상에서 뽑은 만화 컷신 */
    jonWater: null,       /* 죠나단 각성 2번 — 차오르는 물 · 수중 컷신 */
    jonCine: null,
    zepS2Cine: null,      /* 체페리 각성 2번 — 선도 웨이브 킥 전체 클립 컷신 */
    leafS1: null,         /* 각성 1번 — 생명 파문 오버드라이브 (컷신 → 나뭇잎 내리꽂기) */
    dioS1: null,          /* 디오 각성 1번 — 「얼빠진 놈들!」 컷신 → 기화냉동법 얼음 */
    dioCine: null,        /* 디오 각성 3번 — 「인간의 노력엔 한계가 있다」 컷신 → 무다무다 */
    wallCracks: [],
    ultPage: null,
    comboDmg: null,
    iceFields: [],        /* 기화냉동법 냉기 결장 */
    beamFields: [],       /* 공열안자경 소거 경로 */
    summons: [],          /* 디오 각성 2번 시생인 소환 — 잭 · 두비 · 왕첸 */
    swFounds: [],         /* 스피드왜건 각성 1번 «스피드왜건 재단» — 아레나 중앙에 서는 건물 (#6295) */
    swBoxes: [],          /* 스피드왜건 각성 2번 «재단 보급 투하» — 비처럼 쏟아지는 작은 상자 (#6840 #6978) */
    swFrags: [],          /* 그 상자가 착지하며 4갈래로 쪼개진 조각 (#6955) */
    swBoxSeq: 0,          /* 시전마다 올라가는 상자 id 번호 — 게스트 화면의 소리·파편 중복을 막는다 */
    dioSummonSeq: null,   /* 디오 각성 2번 — 이름을 부를 때마다 «똭!» 하고 하나씩 세우는 중 */
    /* 🗺 맵 전용 이벤트 (#7298 · #7313 · #7327 · #7341) */
    johnnyHorse: null,    /* 웃는 죠니 — 지금 달리는 말 */
    jhT: 0,               /* 다음 말까지 남은 시간(초) — 첫 말은 카운트다운 뒤 20초 */
    books: [],            /* 로한 집 앞 — 지금 날아가는 책 */
    rbT: 0,               /* 다음 «날아올까?» 판정까지 남은 시간(초) */
    snows: [],            /* 렛 잇 고 — 바닥에 피어난 눈꽃 */
    lgT: 0,               /* 다음 눈꽃까지 남은 시간(초) */
    knives: [],           /* DIO — 벽에 박힌 나이프 */
    dkT: 0,               /* 다음 나이프까지 남은 시간(초) */
    zaps: [],             /* 피카츄 레퀴엠 — 떠도는 전기 */
    pkT: 0,               /* 다음 전기까지 남은 시간(초) */
    bookSeq: 0, evRolls: 0, evFired: 0,
    snowSeq: 0, evSnow: 0, knifeSeq: 0, evKnife: 0, zapSeq: 0, evZap: 0,
    /* ORA 맵 (#7410) — 빨간 버튼 두 개를 이 경기에서 이미 눌렀는지 · 폭주 앰뷸런스 */
    oraMap: null, amb: null,
    /* 😭 훌륭한 경치의 «거대 죠셉» — 판마다 30초에 한 번 50% 확률 (#7460 · #7482) */
    viewJos: null, viewJosFired: false, viewJosRoll: null, vjT: 0,
    dummyMode: 'idle', dummyState: null
  };
  GS.S = worldScale(GS.W, GS.H);
  /* 🗺 맵 이벤트 시계 — 첫 말은 카운트다운이 끝나고 20초, 첫 책 판정은 5초 (#7298 · #7313) */
  B.jhT = (typeof JOHNNY_HORSE !== 'undefined') ? JOHNNY_HORSE.interval : 20;
  B.rbT = (typeof ROHAN_BOOK !== 'undefined') ? ROHAN_BOOK.every : 5;
  B.lgT = (typeof LETITGO_SNOW !== 'undefined') ? LETITGO_SNOW.every : 5;
  B.dkT = (typeof DIO_KNIFE !== 'undefined') ? DIO_KNIFE.every : 4;
  B.pkT = (typeof PIKACHU_ZAP !== 'undefined') ? PIKACHU_ZAP.every : 7.5;
  /* 😭 훌륭한 경치 — 거대 죠셉은 판 시작 30초 뒤 한 번 (#7460) */
  B.vjT = (typeof VIEW_JOS !== 'undefined') ? VIEW_JOS.at : 30;
  /* 새 대전 — 이전 판의 컷신 흔적을 지운다 */
  try { document.body.classList.remove('zep-cine'); } catch (e) {}
  try { document.body.classList.remove('jon-cine'); } catch (e) {}
  try { document.body.classList.remove('zep-s2-cine'); } catch (e) {}
  try { document.body.classList.remove('leaf-cine'); } catch (e) {}
  try { document.body.classList.remove('dio-cine'); } catch (e) {}
  try { document.body.classList.remove('dio-s1-cine'); } catch (e) {}
  try { document.body.classList.remove('dio-esc-cine'); } catch (e) {}
  B.zepCine = null;
  B.jonWater = null; B.jonCine = null;
  B.zepS2Cine = null;
  B.leafS1 = null;
  B.dioS1 = null;
  B.dioSummonSeq = null;
  try { document.body.classList.remove('dio-s2-cine'); } catch (e) {}

  const list = [];
  const uid = id => (typeof isUnlocked === 'function' ? (isUnlocked(id) ? id : null) : id);
  const pool = () => (typeof UNLOCKED_CHARS === 'function' ? UNLOCKED_CHARS().map(c => c.id) : CHARS.map(c => c.id));
  if (mode === 'dummy') {
    list.push(uid(playerId) || 'jonathan');
    list.push('dummy');
  } else if (mode === '2v2') {
    /* 자리 순서는 언제나 [BLUE0, BLUE1, RED0, RED1] — 온라인 스냅샷도 이 순서로 돈다 */
    const comps = opts.teams ? opts.teams.slice(0, 4) : [];
    const me = uid(playerId) || 'jonathan';
    const used = [];
    for (let i = 0; i < 4; i++) {
      let id = uid(comps[i]);
      if (!id) {
        const rest = pool().filter(x => x !== me && used.indexOf(x) < 0);
        id = rest[0] || pool()[i % Math.max(1, pool().length)] || 'dio';
      }
      if (i === 0 && !uid(comps[0])) id = me;
      used.push(id);
      list.push(id);
    }
  } else if (mode === '1v1') {
    list.push(uid(playerId) || 'jonathan');
    const op = uid(oppId) || pool().find(id => id !== (uid(playerId) || 'jonathan')) || 'dio';
    list.push(op);
  } else if (mode === 'ffa12') {
    list.push(uid(playerId) || 'jonathan');
    pool().forEach(id => { if (id !== (uid(playerId) || 'jonathan')) list.push(id); });
  } else {
    // 6인 난투: 고른 캐릭터 + 해금 로스터에서 무작위로 (잠긴 캐릭터는 나오지 않는다)
    const me = uid(playerId) || 'jonathan';
    list.push(me);
    const rest = pool().filter(id => id !== me);
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = rest[i]; rest[i] = rest[j]; rest[j] = t; }
    rest.slice(0, 5).forEach(id => list.push(id));
  }
  const n = list.length;
  const seat = teamMode ? clamp(opts.seat | 0, 0, 3) : 0;
  list.forEach((cid, i) => {
    const team = mode === '1v1' ? (i === 0 ? 0 : 1) : teamMode ? (i < 2 ? 0 : 1) : i;
    const b = spawnBall(B, cid, { team, isPlayer: i === seat });
    if (i === seat) B.player = b;
  });
  B.bounds = computeBounds(B.balls.length);
  placeBalls(B);
  snapCamera(B);
  return B;
}

function spawnBall(B, charId, opt) {
  const c = CHAR_BY_ID[charId];
  const b = {
    id: ++UID.n, char: c, team: opt.team, isPlayer: !!opt.isPlayer, isDummy: c.id === 'dummy',
    x: 0, y: 0, vx: 0, vy: 0, r: c.r * GS.S,
    hp: c.hp, maxHp: c.hp, dead: false, koT: 0,
    atkMul: c.atk, takenMul: c.taken, mass: c.mass, spdMul: c.spd,
    cd: { s1: 0, s2: 0, ult: 0, basic: 0, vsp: 0 },
    aim: { x: 0, y: -1 }, face: -Math.PI / 2,
    lean: 0, squash: 0, hitFlash: 0, castFlash: 0,
    stun: 0, slowT: 0, buffAtkT: 0, buffSpdT: 0,
    m1Step: 0, m1T: 0,
    reflectT: 0, reflectCd: 0, dash: null, orbit: null, dot: null,
    invulnT: 0, bdLock: false, bdSeek: null, ultWind: false, ultPhase: null, ultT0: 0,
    wallSlamCd: 0, slamDampT: 0, lastHitBy: null, lastHitT: -9, knockT: 0, knockSpd: 0, kickFly: 0,
    guard: false, guardT: 0, guardG: 100, guardCd: 0, guardFlash: 0,
    guardRegenDelay: 0, guardBrokenT: 0, guardKind: null, gKnockMul: 1,
    dmgDealt: 0, kills: 0, hitCd: {}, ramCd: {}, move: { x: 0, y: 0 },
    trail: [], spawnT: .55,
    hamon: 0, hamonIdle: 0, hamonReadyT: 0, empower: 0, charge: null, recast: null, domain: null, swordMark: null,
    awk: 0, awkT: 0, awkMoteT: 0,
    /* 이 «한 판(3판 2선승 매치)» 에서 이미 컷신을 본 각성 스킬 — 두 번째부터는 컷신 없이 바로 나간다 (#5648 · #5722) */
    awkCutinSeen: null, /* { awS1: true, awS2: true, ult: true } — 라운드가 바뀌어도 그대로 이어진다 */
    awkCineSeen: false, /* 각성 컷신을 이 매치에서 이미 봤는가 — 첫 각성에서만 재생 (#5722) */
    awkCount: 0,        /* 이 매치에서 몇 번째 각성인가 — 두 번째부터 «딩» (#6259) */
    awkEndPend: false,  /* 각성 시간이 다 됐지만 각성 스킬 연출이 아직 도는 중 (#5584) */
    awNoGainT: 0,       /* 궁 자리·각성 스킬이 게이지를 막고 있는 남은 시간 (#5483) */
    forcedAimT: 0, atkAnimT: 0, dioS2: null, dioBeam: null, dioS3: null, dioS3Root: false,
    specialT: 0, specialCd: 0, specialFlash: 0,
    dummyRegenDelay: 0, dummyHealing: false, regenAcc: 0,
    ai: {
      think: .3 + Math.random() * .4, mag: .55 + Math.random() * .45,
      err: rnd(-.22, .22), aggr: rnd(.4, 1), target: null,
      castGap: rnd(1.2, 2.6), dodgeT: 0, drift: rnd(0, TAU),
      guardWant: false, guardHold: 0, guardCd: rnd(.6, 1.8)
    }
  };
  B.balls.push(b);
  return b;
}

function placeBalls(B) {
  const bx = B.bounds, S = GS.S, list = B.balls;
  if (B.mode === 'dummy') {
    list[0].x = bx.x + bx.w * .5; list[0].y = bx.y + bx.h * .74;
    list[0].vx = 0; list[0].vy = 0;
    if (list[1]) {
      list[1].x = bx.x + bx.w * .5; list[1].y = bx.y + bx.h * DUMMY.homeY;
      list[1].vx = 0; list[1].vy = 0;
    }
  } else if (B.mode === '1v1') {
    list[0].x = bx.x + bx.w * .5; list[0].y = bx.y + bx.h * .76;
    if (list[1]) { list[1].x = bx.x + bx.w * .5; list[1].y = bx.y + bx.h * .22; }
    list[0].vx = rnd(-60, 60) * S; list[0].vy = -80 * S;
    if (list[1]) { list[1].vx = rnd(-60, 60) * S; list[1].vy = 80 * S; }
  } else if (B.mode === '2v2') {
    /* ⚔️ 2:2 — BLUE 둘은 아래, RED 둘은 위. 같은 편끼리 나란히 선다 */
    const side = (arr, y) => arr.forEach((b, i) => {
      b.x = bx.x + bx.w * (arr.length < 2 ? .5 : (i === 0 ? .34 : .66));
      b.y = bx.y + bx.h * y;
      b.vx = rnd(-50, 50) * S;
      b.vy = (y > .5 ? -85 : 85) * S;
    });
    side(list.filter(b => b.team === 0), .76);
    side(list.filter(b => b.team === 1), .24);
  } else {
    const cx = bx.x + bx.w / 2, cy = bx.y + bx.h / 2;
    const R = Math.min(bx.w, bx.h) * (list.length > 8 ? .40 : .33);
    const pi = list.findIndex(b => b.isPlayer);
    list.forEach((b, i) => {
      const a = Math.PI / 2 + ((i - pi + list.length) % list.length) * (TAU / list.length);
      b.x = cx + Math.cos(a) * R;
      b.y = cy + Math.sin(a) * R;
      b.vx = -Math.cos(a) * 40 * S; b.vy = -Math.sin(a) * 40 * S;
    });
  }
}

/* ---------- 카메라 — 세계가 화면보다 큰 판에서 내 공을 따라간다 (#9001) ---------- */
/* 🎥 뱀서류 «5웨이브마다 한 단계씩 멀어지는» 카메라 (#10956)
   처음엔 화면이 가깝고(1.26배 확대), 웨이브가 5씩 오를 때마다 한 단계씩 시야가 넓어진다.
   1~4w 1.26 → 5~9w 1.16 → 10~14w 1.06 → 15~19w .96 → 20~24w .88 → 25~29w .81 → 30w .75
   배율은 B.camZ 에 살아 있고, 웨이브가 바뀌면 tickCamera 가 «뚝» 이 아니라 부드럽게 따라간다. */
const VS_CAM_ZOOM = [1.26, 1.16, 1.06, .96, .88, .81, .75];
function vsCamTargetZoom(wave) {
  const i = clamp(Math.floor((Math.max(1, wave | 0) || 1) / 5), 0, VS_CAM_ZOOM.length - 1);
  return VS_CAM_ZOOM[i];
}
/* 지금 도는 뱀서류 판의 웨이브 — 뱀서류가 아니면 0 */
function vsWaveOf(B) {
  if (typeof VSURV === 'undefined' || !VSURV.isOn || !VSURV.isOn()) return 0;
  if (GS.mode !== 'survive') return 0;                  /* 뱀서류 판이 아니면 줌 없음 */
  const V = (VSURV._V && VSURV._V()) || null;
  if (!V) return 0;
  /* 지난 뱀서류 판이 남아 있어도 «이번 판» 이 아니면 안 건드린다 (1:1 · 2:2 무영향) */
  if (B && V.B && V.B !== B) return 0;
  /* 🌀 유물의 방 (#11728) — 방 안에서는 카메라를 1:1 (줌 없음) 로 둔다 */
  if (V.room === 'relic') return 0;
  return V.wave | 0;
}
/* 지금 화면에 적용할 배율 — 다른 모드는 언제나 1 */
function camZoomOf(B) {
  if (B && typeof B.camZ === 'number' && B.camZ > 0) return B.camZ;
  return 1;
}
/* 지금 카메라가 비출 공 — 뱀서류는 «나», 죽었으면 살아 있는 동료 / 다른 모드도 같다 */
function camFocusBall(B) {
  if (!B) return null;
  if (typeof VSURV !== 'undefined' && VSURV.isOn && VSURV.isOn()) {
    const V = VSURV._V && VSURV._V();
    if (V && V.party && V.party.length) {
      /* 🏛 30웨이브 최종보스 DIO — 탑이 솟는 동안은 «탑» 을 비춘다 (#11281).
         아직 적도 없는 연출 구간이라 화면이 잠시 DIO 에게 가도 문제없다. */
      if (V.dio && V.dio.ph === 0 && V.dio.b && !V.dio.b.dead) return V.dio.b;
      const me = V.me || V.party[0];
      if (me && !me.dead) return me;
      for (const a of V.party) if (!a.dead) return a;
      return me || V.party[0];
    }
  }
  const p = B.player;
  if (p && !p.dead) return p;
  if (p) {
    for (const b of B.balls) if (!b.dead && b.team === p.team && !b.isSummon) return b;
  }
  return p || null;
}

function camTargetOf(B) {
  const bx = B.bounds || {};
  const W = GS.W, H = GS.H;
  const ww = bx.ww || W, wh = bx.wh || H;
  const big = ww > W + .5 || wh > H + .5;
  if (!big) return { x: W / 2, y: H / 2, big: false };
  const f = camFocusBall(B);
  let fx = f ? f.x : ww / 2;
  let fy = f ? f.y : wh / 2;
  /* 배율이 1 보다 작으면(멀어지면) 화면이 담는 세계가 넓어진다 — 그만큼 덜 조인다 (#10956) */
  const z = camZoomOf(B);
  const vx = W / z, vy = H / z;
  fx = clamp(fx, Math.min(ww / 2, vx / 2), Math.max(ww / 2, ww - vx / 2));
  fy = clamp(fy, Math.min(wh / 2, vy / 2), Math.max(wh / 2, wh - vy / 2));
  return { x: fx, y: fy, big: true };
}

/* 판을 열 때는 한 번에 붙인다 (부드럽게 따라오면 처음에 엉뚱한 곳을 비춘다) */
function snapCamera(B) {
  if (!B) return;
  /* 판을 열 때는 배율도 목표값으로 한 번에 맞춘다 — 첫 프레임부터 «가까운» 시점 */
  const wz = vsWaveOf(B);
  B.camZ = wz > 0 ? vsCamTargetZoom(wz) : 1;
  const t = camTargetOf(B);
  B.cam = { x: t.x, y: t.y };
}

function tickCamera(B, dt) {
  if (!B) return;
  /* 🎥 뱀서류 카메라 줌 (#10956) — 웨이브에 맞춘 목표 배율로 부드럽게 다가간다.
     test 코드로 웨이브를 건너뛰어도 «뚝» 끊기지 않고 이 보간을 타고 따라온다. */
  const wz = vsWaveOf(B);
  if (wz > 0) {
    const tz = vsCamTargetZoom(wz);
    if (!(B.camZ > 0)) B.camZ = tz;
    else {
      B.camZ += (tz - B.camZ) * Math.min(1, Math.max(0, dt) * 2.4);
      if (Math.abs(B.camZ - tz) < .0015) B.camZ = tz;
    }
  } else B.camZ = 1;
  const t = camTargetOf(B);
  if (!B.cam) { B.cam = { x: t.x, y: t.y }; return; }
  if (!t.big) { B.cam.x = t.x; B.cam.y = t.y; return; }
  const k = Math.min(1, Math.max(0, dt) * 8);
  B.cam.x += (t.x - B.cam.x) * k;
  B.cam.y += (t.y - B.cam.y) * k;
  /* 카메라가 세계 밖을 비추지 않게 한 번 더 조인다 */
  const bx = B.bounds || {};
  const W = GS.W, H = GS.H, ww = bx.ww || W, wh = bx.wh || H;
  const z = camZoomOf(B), vx = W / z, vy = H / z;
  B.cam.x = clamp(B.cam.x, Math.min(ww / 2, vx / 2), Math.max(ww / 2, ww - vx / 2));
  B.cam.y = clamp(B.cam.y, Math.min(wh / 2, vy / 2), Math.max(wh / 2, wh - vy / 2));
}

/* ---------- fx / text ---------- */
function addFx(B, o) {
  o.life = o.life || .4; o.dur = o.dur || o.life;
  /* 🧱 #11512 — 뱀서류에서 화면 효과가 무한히 쌓여 프레임이 죽던 것.
     300 마리가 죽고 맞는 동안 B.fx 는 수천 개까지 자랐다(하나도 안 버려졌다).
     상한을 넘으면 «오래된 것» 부터 꾸러미로 버린다 (splice 한 번에 → GC 도 한 번에). */
  if (B.mode === 'survive' && B.fx.length >= 300) B.fx.splice(0, 60);
  B.fx.push(o);
  /* 온라인 대전 — 호스트가 낸 이펙트를 게스트 화면으로도 보낸다 (오프라인에는 없는 함수) */
  if (typeof netFxNote === 'function') netFxNote(B, o);
}
function popDamage(B, target, amount, src, kind) {
  if (B.nums.length > 22) B.nums.shift();
  B.nums.push({
    x: target.x + rnd(-16, 16), y: target.y - target.r * .4 + rnd(-10, 8),
    vx: rnd(-34, 34), vy: -95 - rnd(0, 25), life: .85, max: .85,
    text: String(amount),
    color: kind === 'heal' ? '#7bf5a0' : kind === 'bleed' ? '#ff4d5e'
      : kind === 'fire' ? '#ff9a3a' : kind === 'poison' ? '#b6ff6a' : kind === 'zap' ? '#8fe9ff'
      : (src && src.isPlayer ? '#fff0a8' : '#ffd9d9'),
    size: (kind === 'bleed' || kind === 'fire' || kind === 'poison' || kind === 'zap') ? (amount >= 22 ? 18 : 15) : amount >= 40 ? 26 : amount >= 22 ? 20 : 16
  });
}
function callout(B, text, color, sub) {
  const last = B.calls[B.calls.length - 1];
  if (last && last.max - last.life < .26) return;
  B.calls.push({ text, color: color || '#ffe38a', life: 1.05, max: 1.05, sub: sub || '' });
  while (B.calls.length > 1) B.calls.shift();
}
function schedule(B, delay, fn) { B.timers.push({ t: delay, fn }); }

/* ============================================================
   말풍선 (manga speech bubbles)
   한 공에 하나, 화면 전체 갯수 제한, 우선순위로 밀어내기.
   ============================================================ */
const PRI = {
  win: 100, fin: 96, intro: 94, ko: 92, playerSkill: 90,
  ultCry: 88, justGuard: 84, playerGuard: 80, aiJust: 72,
  hurt: 66, brk: 62, aiSkill: 30, aiBreak: 46
};
const BUBBLE = {
  life: 1.75, longLife: 2.6, fade: .32, perBallCd: 1.15, globalCd: .14
};

function bubbleCap(B) {
  const wide = GS.W > GS.H * 1.15 && GS.W > 560;
  return wide ? 3 : 2;
}

/* b 캐릭터가 text 를 말한다. opt: {pri, dur, cd, force, allowDead} */
function say(B, b, text, opt) {
  if (!B || !b || !text) return null;
  if (GS.bubbles === false) return null;
  opt = opt || {};
  const L = b.char.lines || {};
  if (b.dead && !opt.allowDead && !opt.force) return null;
  const pri = opt.pri === undefined ? (b.isPlayer ? PRI.playerSkill : PRI.aiSkill) : opt.pri;
  const dur = opt.dur || BUBBLE.life;

  // 비트다운 중에는 당사자 외에는 입을 열지 않는다
  if (B.bd && b !== B.bd.a && b !== B.bd.v && !opt.allowInBd) return null;

  // 이미 말하고 있으면 내용만 갈아끼운다 (한 공에 풍선 하나)
  const same = B.bubbles.find(x => x.b === b);
  if (same) {
    if (same.pri > pri && !opt.force) return same;
    same.text = text; same.pri = pri; same.max = dur; same.life = Math.max(same.life, dur * .8);
    same.hurt = !!opt.hurt;
    return same;
  }
  // 같은 공이 연달아 떠들지 않게 / 전체 연사 제한
  if (!opt.force) {
    if ((b.sayCd || 0) > B.now) return null;
    if (B.now - (B.lastSayT || -9) < BUBBLE.globalCd) return null;
    // 6인·12인 난투에서는 AI 잡담을 확률적으로 줄인다
    if (!b.isPlayer && B.balls.length > 5 && Math.random() > .45) return null;
  }

  const cap = bubbleCap(B);
  if (B.bubbles.length >= cap) {
    let idx = -1, low = Infinity;
    for (let i = 0; i < B.bubbles.length; i++) {
      if (B.bubbles[i].pri < low) { low = B.bubbles[i].pri; idx = i; }
    }
    if (idx < 0 || low >= pri) return null;
    B.bubbles.splice(idx, 1);
  }

  const item = {
    b, text, pri, life: dur, max: dur, hurt: !!opt.hurt,
    seed: b.id * 3.7 + (text.length || 1)
  };
  B.bubbles.push(item);
  b.sayCd = B.now + (opt.cd === undefined ? BUBBLE.perBallCd : opt.cd);
  B.lastSayT = B.now;
  return item;
}

/* 인트로 / 승리처럼 연출상 반드시 보여야 하는 대사 */
function sayIntro(B) {
  const p = B.player;
  if (!p) return;
  const pl = p.char.lines || {};
  say(B, p, pl.intro, { pri: PRI.intro, dur: BUBBLE.longLife + .5, force: true });
  if (B.mode === '1v1') {
    const o = B.balls.find(b => b !== p);
    if (o) schedule(B, 1.15, () => {
      if (B.over || B.bd || !B.balls.includes(o)) return;
      say(B, o, (o.char.lines || {}).intro, { pri: PRI.intro - 6, dur: BUBBLE.longLife, force: true });
    });
  }
}

function sparks(B, x, y, n, color, power) {
  power = power || 1;
  /* 🧱 #11512 — 적이 300 마리 몰린 뱀서류에서는 스파크를 절반으로 (시각은 거의 같고 부하는 절반) */
  if (B.mode === 'survive' && B.balls.length > 70) n = Math.max(1, Math.ceil(n * .5));
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), sp = rnd(60, 260) * power;
    B.fx.push({
      t: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: rnd(.18, .42), dur: .42, color, size: rnd(1.6, 3.4) * (GS.S)
    });
  }
}

/* ================= 방어 / 가드 시스템 ================= */
const GUARD = {
  max: 100, drain: 8.5, regen: 24, regenDelay: .5,
  just: .25,            // 가드를 올린 뒤 이 시간 안에 맞으면 저스트 가드
  reduce: .25,          // 일반 가드 피해 배율 (75% 경감)
  knock: .26,           // 일반 가드 넉백 배율
  speed: .58,           // 가드 중 이동 속도 배율
  costMul: .9, costAdd: 4,   // 맞을 때 가드 게이지 소모
  justGain: 16,         // 저스트 가드 시 게이지 회복
  breakStun: 1.2,       // 가드 브레이크 기절 (초)
  breakStunDummy: .9,   // 연습 더미는 테스트가 끊기지 않게 조금 짧게
  breakCd: 2.4, exhaustCd: .55
};
const GUARD_MAX = GUARD.max;

function raiseGuard(B, b) {
  if (b.dead || b.guard || b.guardCd > 0 || b.guardG <= 5 || b.stun > 0) return false;
  b.guard = true; b.guardT = 0; b.guardFlash = .3;
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * 1.02, r2: b.r * 2.35, life: .3, dur: .3, color: b.char.color, w: 3 * GS.S });
  SFX.play('guardUp');
  return true;
}
function lowerGuard(b) { b.guard = false; b.guardT = 0; }
function isJustGuard(b) { return !!b.guard && b.guardT <= GUARD.just; }

/* 저스트 가드 — 완전 방어 + 근접 공격자 경직 */
function justGuardFx(B, b, src) {
  b.guardT = 1;                                             // 이번 가드의 저스트 창은 닫는다
  b.guardG = Math.min(GUARD_MAX, b.guardG + GUARD.justGain);
  if (b.char.id === 'jonathan') addHamon(B, b, HAMON.onJust);
  b.guardFlash = .45;
  B.flash = Math.max(B.flash, .18); B.flashColor = '#ffe9a8';
  B.hitStop = Math.max(B.hitStop, .09);
  B.shake = Math.max(B.shake, 7 * GS.S);
  addFx(B, { t: 'justguard', x: b.x, y: b.y, r: b.r, life: .55, dur: .55, color: '#ffe9a8' });
  sparks(B, b.x, b.y, 24, '#ffe9a8', 2.0);
  sparks(B, b.x, b.y, 12, '#9ff5ff', 1.4);
  callout(B, 'JUST GUARD!', '#ffe9a8', '');
  say(B, b, (b.char.lines || {}).guard, { pri: b.isPlayer ? PRI.playerGuard : PRI.aiJust, dur: 1.5, cd: .45, force: b.isPlayer });
  SFX.play('justGuard');
  if (src && src !== b && !src.dead) {
    const n = norm(src.x - b.x, src.y - b.y);
    src.dash = null; src.bdSeek = null;
    if (src.bdLock) src.bdLock = false;
    src.stun = Math.max(src.stun, .55);
    src.vx = n.x * 640 * GS.S; src.vy = n.y * 640 * GS.S;
    addFx(B, { t: 'ring', x: src.x, y: src.y, r: src.r * .7, r2: src.r * 3, life: .35, dur: .35, color: '#ffe9a8', w: 3 * GS.S });
  }
}

/* 가드 브레이크 — 게이지 0, 기절(이동·가드·공격 불가), 회복 지연 */
function guardBroken(B, b, opts) {
  opts = opts || {};
  lowerGuard(b);
  b.dash = null; b.charge = null; b.bdSeek = null;
  b.guardG = 0; b.guardCd = GUARD.breakCd; b.guardRegenDelay = GUARD.regenDelay;
  b.guardKind = 'block';
  b.stun = Math.max(b.stun, b.isDummy ? GUARD.breakStunDummy : GUARD.breakStun);
  b.guardBrokenT = 1.0;
  b.move.x = 0; b.move.y = 0;
  B.hitStop = Math.max(B.hitStop, .07);
  B.shake = Math.max(B.shake, 15 * GS.S);
  addFx(B, { t: 'guardbreak', x: b.x, y: b.y, r: b.r, life: .8, dur: .8, color: '#bfefff', color2: b.char.color });
  sparks(B, b.x, b.y, 24, '#dff6ff', 1.9);
  callout(B, opts.crush ? 'GUARD CRUSH!' : 'GUARD BREAK!', opts.crush ? '#ffe9a8' : '#9fe8ff', '기절!');
  say(B, b, (b.char.lines || {}).brk, { pri: b.isPlayer ? PRI.brk + 8 : PRI.aiBreak, dur: 1.35, cd: .35, force: b.isPlayer });
  B.nums.push({ x: b.x, y: b.y - b.r - 26, vx: 0, vy: -62, life: .95, max: .95, text: '기절!', color: '#bfefff', size: 15 });
  SFX.play('guardBreak');
}

/* ================= 콤보 대미지 카운터 =================
   같은 상대를 계속 때리면 "지금까지 누적"이 쌓이고, 마지막 타격에서
   1초가 지나면 사라진다. 사라진 뒤 다시 때리면 처음부터 다시 센다. */
const COMBO_DMG = { hold: 1.0 };
function comboState(B) {
  if (!B.comboDmg) B.comboDmg = { total: 0, delta: 0, hits: 0, t: 0, pop: 0, targetId: null, lastT: -99 };
  return B.comboDmg;
}
function addComboDamage(B, src, target, dmg) {
  if (!src || !src.isPlayer || !target || target === src || !(dmg > 0)) return;
  const C = comboState(B);
  const stale = C.t <= 0 || (C.targetId != null && C.targetId !== target.id && B.now - C.lastT > COMBO_DMG.hold);
  if (stale) { C.total = 0; C.hits = 0; C.delta = 0; }
  C.targetId = target.id;
  C.total += dmg;
  C.delta = dmg;
  C.hits++;
  C.lastT = B.now;
  C.t = COMBO_DMG.hold;
  C.pop = 1;
}

/* ---------- damage ---------- */
function dealDamage(B, target, amount, src, opt) {
  opt = opt || {};
  if (B.over) return 0;
  if (!target || target.dead || target.hp <= 0) return 0;
  // 비트다운 연출 중에는 두 당사자가 다른 공격에 휘말리지 않는다
  if (B.bd && !opt.bd && (target === B.bd.a || target === B.bd.v)) return 0;
  if (target.invulnT > 0) return 0;
  /* ⚔️ 2:2 팀전 — 아군끼리는 공격·스킬·상태이상 피해가 들어가지 않는다 (아군 오폭 금지) */
  if (B.mode === '2v2' && src && src !== target && src.team === target.team && !opt.allyHit) return 0;
  /* ORA 맵 — 해양생물 · 앰뷸런스는 일반 공과 다른 규칙으로 맞는다 (#7410) */
  if (target.isMarine) return marineHurt(B, target, amount, src, opt);
  if (target.isAmbulance) return ambHurt(B, target, amount, src, opt);
  let dmg = amount;
  if (opt.exact) {
    /* 정확히 이만큼 — 배율·경감 없이 (해양생물이 닿을 때의 2 피해 · 앰뷸런스의 1 피해) */
    dmg = Math.max(1, Math.round(amount));
  } else {
    if (!opt.raw && src) {
      dmg *= src.atkMul;
      if (src.buffAtkT > 0) dmg *= 1.25;
      if (src.awkT > 0) dmg *= AWK.atk;          /* 각성 — 피해 +25% */
    }
    dmg *= target.takenMul;
    const awkPierce = (!opt.raw && src && src !== target && src.awkT > 0) ? AWK.pierce : 0;
    if (opt.defPierce || awkPierce) dmg *= 1 + (opt.defPierce || 0) + awkPierce;
    dmg *= (B.dmgScale || 1);
    dmg = Math.max(1, Math.round(dmg));
  }

  /* ---- 파문 개화 — 가드를 뚫는다 (저스트 가드는 예외) ---- */
  const hamonBoost = !!(src && src !== target && src.empower > 0 && !opt.noHamon);
  /* ---- 각성 — 가드 압박(가드 소모 +45%)과 화상 ---- */
  const awkBoost = !!(src && src !== target && src.awkT > 0 && !opt.noHamon);
  if (hamonBoost && target.guard && !target.dead && isJustGuard(target)) {
    justGuardFx(B, target, src);
    target.gKnockMul = 0;
    return 0;
  }
  if (hamonBoost && !opt.ignoreGuard) { opt = Object.assign({}, opt); opt.ignoreGuard = true; }

  /* ---- 방어 판정 ---- */
  target.guardKind = null;
  target.gKnockMul = 1;
  if (target.guard && !target.dead && !opt.ignoreGuard) {
    if (opt.breakGuard) {
      guardBroken(B, target);
      addFx(B, { t: 'cross', x: target.x, y: target.y, ang: rnd(0, TAU), len: target.r * 2.2, life: .3, dur: .3, color: '#ffe9a8' });
      SFX.play('guardCrush');
    } else if (isJustGuard(target)) {
      justGuardFx(B, target, src);
      target.gKnockMul = 0;
      addAwk(B, target, AWK.onJust);
      return 0;
    } else {
      target.guardKind = 'block';
      /* 파문 방어(특별 중) — 피해 88% 경감 · 가드 소모도 적다 */
      const hamonGuard = isSpecial(target) && target.char.id === 'jonathan';
      target.guardG = Math.max(0, target.guardG - (dmg * GUARD.costMul + GUARD.costAdd) * (opt.guardMul || 1) * (hamonGuard ? .6 : 1) * (awkBoost ? 1.45 : 1));
      target.guardRegenDelay = GUARD.regenDelay;
      target.guardFlash = .2;
      dmg = Math.max(1, Math.round(dmg * (hamonGuard ? .12 : GUARD.reduce)));
      target.gKnockMul = GUARD.knock;
      const guardBroke = target.guardG <= 0;
      if (guardBroke) {
        guardBroken(B, target);
      } else {
        // 방패 파문 + GUARD 표시
        if (target.char.id === 'jonathan') addHamon(B, target, HAMON.onBlock * (hamonGuard ? 1.5 : 1));
        addAwk(B, target, AWK.onBlock);
        const ang = src ? Math.atan2(src.y - target.y, src.x - target.x) : rnd(0, TAU);
        addFx(B, { t: 'guardripple', x: target.x, y: target.y, ang, r: target.r + 11 * GS.S, life: .42, dur: .42, color: hamonGuard ? '#ffe9a8' : '#dff6ff', color2: hamonGuard ? '#ffd23f' : target.char.color });
        if (B.nums.length < 14) B.nums.push({ x: target.x + rnd(-10, 10), y: target.y - target.r - 22, vx: rnd(-12, 12), vy: -52, life: .55, max: .55, text: hamonGuard ? '파문 방어' : 'GUARD', color: hamonGuard ? '#ffe9a8' : '#bfeaff', size: hamonGuard ? 11 : 12 });
        /* 파문 방어 — 근접으로 때린 상대를 파문으로 튕겨낸다 */
        if (hamonGuard && src && src !== target && !src.dead && src.team !== target.team) {
          const dh = dist(src.x, src.y, target.x, target.y);
          if (dh < (src.r + target.r) * 2.4) {
            pushBall(src, Math.cos(ang), Math.sin(ang), 620 * GS.S);
            src.dot = { t: 2.6, tick: .55, dmg: 3, src: target, hamon: 1 };
            addFx(B, { t: 'ring', x: target.x, y: target.y, r: target.r, r2: target.r * 3.4, life: .45, dur: .45, color: '#ffe9a8', w: 4 * GS.S });
            addFx(B, { t: 'justguard', x: target.x, y: target.y, r: target.r, life: .4, dur: .4, color: '#ffe9a8' });
            sparks(B, target.x, target.y, 16, '#ffe9a8', 1.7);
            B.hitStop = Math.max(B.hitStop, .05);
            B.shake = Math.max(B.shake, 5 * GS.S);
            if (B.nums.length < 18) B.nums.push({ x: src.x, y: src.y - src.r - 6, vx: 0, vy: -48, life: .8, max: .8, text: '파문 반격', color: '#ffb03a', size: 12 });
          }
        }
      }
      B.hitStop = Math.max(B.hitStop, .028);
      B.shake = Math.max(B.shake, 3.4 * GS.S);
    }
  }

  if (window.__DEBUG_LOG) { (GS.dmgLog = GS.dmgLog || []).push([+B.t.toFixed(2), target.char.id, src ? src.char.id : '-', dmg, opt.tag || '']); }
  target.hp -= dmg;
  addComboDamage(B, src, target, dmg);
  if (src && src !== target) { target.lastHitBy = src; target.lastHitT = B.now; }
  /* 연습 더미 — 죽지 않고, 맞은 만큼 기록해 두었다가 스스로 회복한다 */
  if (target.isDummy) {
    const st = dummyState(B);
    if (src && src !== target) {
      st.total += dmg; st.lastDmg = dmg;
      st.combo = (B.now - st.lastHitT <= 1.3) ? st.combo + 1 : 1;
      st.lastHitT = B.now;
      if (st.combo > st.comboMax) st.comboMax = st.combo;
    }
    if (target.hp < 1) target.hp = 1;
    target.dummyRegenDelay = target.hp <= 1.5 ? .6 : DUMMY.regenDelay;
  } else if (B.mode === 'dummy' && target.isPlayer && target.hp < 1) {
    target.hp = 1;      // 연습 모드에서는 플레이어도 K.O. 되지 않는다
  }
  target.hitFlash = .16;
  target.squash = Math.min(.3, .12 + dmg / 220);
  if (src && src !== target) src.dmgDealt += dmg;
  if (src && src !== target && !opt.noHamon) addHamon(B, src, clamp(dmg * HAMON.perDmg, 1, HAMON.perDmgCap));
  /* 각성 게이지 — 내가 준 피해 · 내가 받은 피해 (지속 피해는 제외)
     궁·각성 스킬이 쏜 탄(p.noAwk)은 준 피해 게이지를 채우지 않는다 (#5483) */
  if (!opt.raw) {
    if (src && src !== target && !opt.noAwk) addAwk(B, src, clamp(dmg * AWK.perDeal, 1, AWK.capDeal));
    addAwk(B, target, clamp(dmg * AWK.perTaken, 1.2, AWK.capTaken));
  }
  /* 각성 중 타격 — 화상 압박 */
  if (awkBoost && !hamonBoost && !target.dead && (!target.dot || target.dot.dmg <= AWK.burn.dmg)) {
    target.dot = { t: AWK.burn.dur, tick: AWK.burn.tick, dmg: AWK.burn.dmg, src, burn: true };
    addFx(B, { t: 'burnmark', x: target.x, y: target.y, r: target.r, life: .5, dur: .5, color: '#b478ff' });
  }
  if (hamonBoost && !target.dead) {
    target.dot = { t: HAMON.burn.dur, tick: HAMON.burn.tick, dmg: HAMON.burn.dmg, src, burn: true };
    addFx(B, { t: 'burnmark', x: target.x, y: target.y, r: target.r, life: .55, dur: .55, color: '#ff7a3a' });
    sparks(B, target.x, target.y, 9, '#ff9a3a', 1.2);
    if (B.nums.length < 18) B.nums.push({ x: target.x + rnd(-14, 14), y: target.y - target.r - 4, vx: 0, vy: -42, life: .9, max: .9, text: '화상', color: '#ffa04a', size: 12 });
  }
  if (!opt.noNum) popDamage(B, target, dmg, src, opt.numKind);
  /* 🦇 뱀서류 — ⚸🔥☠ 속성 적중 효과 (#11509). 실제로 피해가 들어간 직후에만 부른다.
     (가드·무적·아군은 위에서 return 되었으므로 «맞았을 때» 만 여기 온다) */
  if (target.vsFoe && !target.dead && src && src !== target && !opt.noElem
      && typeof VSURV !== 'undefined' && VSURV && VSURV.onHit) {
    try { VSURV.onHit(B, target, src, dmg, opt); } catch (e) {}
  }
  const guarded = target.guardKind === 'block';
  if (opt.stun) target.stun = Math.max(target.stun, opt.stun * (guarded ? .2 : 1));
  if (opt.slow && !guarded) { target.slowT = Math.max(target.slowT, opt.slow); }
  if (!opt.silent) {
    if (guarded) {
      SFX.play('guardHit');
      sparks(B, target.x, target.y, 5, '#cfefff', .8);
    } else {
      if (dmg >= 40) SFX.play('clash');
      else if (dmg >= 30) SFX.play('heavy');
      else if (dmg >= 22) SFX.play('impact');
      else SFX.play('hit');
      sparks(B, target.x, target.y, dmg >= 30 ? 12 : 6, src ? src.char.color : '#fff', dmg >= 30 ? 1.5 : 1);
      if (dmg >= 22) addFx(B, { t: 'impact', x: target.x, y: target.y, r: target.r, life: .3, dur: .3, color: src ? src.char.color : '#fff' });
    }
  }
  if (target.hp <= 0) killBall(B, target, src);
  return dmg;
}

function killBall(B, b, src) {
  if (B.mode === 'survive' && typeof VSURV !== 'undefined' && VSURV.onKill(B, b, src)) return;
  if (b.isDummy) { b.hp = 1; b.dummyRegenDelay = .6; return; }   // 더미는 절대 죽지 않는다
  if (b.dead) return;
  /* 스피드왜건 군단의 분신(#7958) — K.O. 콜아웃·화면 플래시 없이 그 자리에서 연기로 사라진다 */
  if (b.isSwSquad) {
    b.dead = true; b.hp = 0; b.koT = 0; b.vx *= .3; b.vy *= .3;
    b.dash = null; b.orbit = null;
    addFx(B, { t: 'poof', x: b.x, y: b.y, r: b.r * 2.6, life: .34, dur: .34, color: '#ffe0b8' });
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: b.r * 2.4, life: .32, dur: .32, color: '#ffcf8a', w: 2.4 * GS.S });
    sparks(B, b.x, b.y, 10, '#ffe9a8', 1.2);
    SFX.play('whiff');
    return;
  }
  b.dead = true; b.hp = 0; b.koT = 0; b.vx *= .3; b.vy *= .3; b.pendCast = null;
  b.dash = null; b.orbit = null;
  b.bleed = null;                     /* 쓰러진 공에 출혈 틱이 남지 않게 (#10447) */
  B.fx.push({ t: 'ko', x: b.x, y: b.y, life: .9, dur: .9, color: b.char.color, r: b.r });
  sparks(B, b.x, b.y, 26, b.char.color, 2.2);
  sparks(B, b.x, b.y, 14, '#fff', 1.4);
  B.shake = Math.max(B.shake, 18 * GS.S);
  B.hitStop = Math.max(B.hitStop, .11);
  B.flash = Math.max(B.flash, .28); B.flashColor = b.char.color;
  SFX.play('ko');
  if (src && src !== b) { if (!b.isViewJos) src.kills++; }
  callout(B, 'K.O.', '#ff5d5d');
  say(B, b, (b.char.lines || {}).ko, { pri: PRI.ko, dur: 1.5, cd: 0, force: true, allowDead: true });
  checkEnd(B);
}

/* ---------- collisions ---------- */
function pushBall(b, nx, ny, force) {
  const m = b.gKnockMul === undefined ? 1 : b.gKnockMul;
  b.gKnockMul = 1;
  b.vx += nx * force * m; b.vy += ny * force * m;
  /* 벽꿍 판정용 — 강한 넉백을 기억해 둔다 (속도 상한에 걸려도 판정) */
  const f = Math.abs(force);
  if (f > 360 * GS.S) { b.knockT = .9; b.knockSpd = Math.max(b.knockSpd || 0, f); }
}

function ballCollide(B, a, b) {
  /* ☄️ 뱀서류 — 도약으로 날아가는 중인 공은 적 «머리 위» 를 지나간다 (충돌 없음 · #10606) */
  if (a.leap || b.leap) return;
  const dx = b.x - a.x, dy = b.y - a.y;
  let d = Math.hypot(dx, dy);
  if (d <= 0) { d = .001; }
  const min = a.r + b.r;
  if (d >= min) return;
  const nx = dx / d, ny = dy / d;
  /* 🦇 뱀서류 — 시생인은 상대를 «밀지» 않고 자기만 밀려난다.
     플레이어·동료는 무리에 밀려 굴러다니지 않고, 적끼리는 반씩 자리를 다툰다. */
  if (a.vsFoe || b.vsFoe) {
    const over = min - d, fa = !!a.vsFoe, fb = !!b.vsFoe;
    /* 🏛 탑 위의 DIO — «완전 무적» 인 동안은 어떤 공·적과 부딪혀도 밀려나지 않는다 (#11370).
       당겨지는 자리도 속도도 건드리지 않고, 겹친 만큼은 «상대만» 비켜 준다. */
    const pa = !!a.dioGuard, pb = !!b.dioGuard;
    if (pa || pb) {
      if (pa && pb) return;
      if (pa) { b.x += nx * over; b.y += ny * over; a.vx = 0; a.vy = 0; }
      else { a.x -= nx * over; a.y -= ny * over; b.vx = 0; b.vy = 0; }
      return;
    }
    if (fa && fb) {
      a.x -= nx * over * .5; a.y -= ny * over * .5;
      b.x += nx * over * .5; b.y += ny * over * .5;
    } else if (fa) { a.x -= nx * over; a.y -= ny * over; }
    else { b.x += nx * over; b.y += ny * over; }
    return;
  }
  const ima = 1 / a.mass, imb = 1 / b.mass, sum = ima + imb;
  const over = min - d;
  a.x -= nx * over * (ima / sum); a.y -= ny * over * (ima / sum);
  b.x += nx * over * (imb / sum); b.y += ny * over * (imb / sum);

  /* 😭 거대 죠셉은 밀리지 않는다 — 자리만 벌리고 속도는 그대로 둔다.
     몸으로 박는 피해·넉백은 viewJosControl 이 직접 낸다 (#7460) */
  if (a.isViewJos || b.isViewJos) return;

  const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
  const vn = rvx * nx + rvy * ny;
  if (vn > 0) return;
  const e = .95;
  const j = -(1 + e) * vn / sum;
  a.vx -= j * nx * ima; a.vy -= j * ny * ima;
  b.vx += j * nx * imb; b.vy += j * ny * imb;

  const impact = -vn;
  if (impact > 40) {
    SFX.play('bounce');
    sparks(B, (a.x + b.x) / 2, (a.y + b.y) / 2, 4, '#ffe9c0', .8);
  }
  if (!B.started) return;
  /* ORA 맵 (#7410) — 해양생물은 서로·앰뷸런스와 부딪혀도 피해가 없다.
     생물끼리는 서로 밀어내며 자리만 다툰다(사용자 정정: "생물끼리 충돌은 가능, 데미지는 불가능"). */
  if (a.isMarine || b.isMarine) { marineTouch(B, a.isMarine ? a : b, a.isMarine ? b : a); return; }
  if (a.isAmbulance || b.isAmbulance) return;      /* 앰뷸런스 타격은 updateAmbulance 가 낸다 */
  /* 같은 편(디오와 그의 시생인)끼리는 부딪혀도 물리 반동만 하고 피해는 없다 */
  if (a.team === b.team) return;
  // dash bonus
  if (a.dash && impact > 30) dashBonus(B, a, b, nx, ny);
  if (b.dash && impact > 30) dashBonus(B, b, a, -nx, -ny);
  if (a.dead || b.dead) return;

  // plain ram damage
  if (impact > 200) {
    // 파문 오버드라이브 돌진은 접촉 자체로 이미 큰 피해를 준다 (중복 피해 방지)
    if ((a.dash && (a.dash.hamonStage || a.dash.noHit)) || (b.dash && (b.dash.hamonStage || b.dash.noHit))) return;
    /* 오거 스트리트의 두 건달은 몸으로 부대끼는 피해를 따로 내지 않는다 —
       타투 40 · 아마토 6·7·8·15 가 이 기술의 딜 전부다 (#5991) */
    if (a.sumKind === 'tattoo' || a.sumKind === 'amato' || b.sumKind === 'tattoo' || b.sumKind === 'amato') return;
    const key = a.id + '_' + b.id;
    if ((B.ramCd[key] || 0) > B.t) return;
    B.ramCd[key] = B.t + .4;
    const rawA = (impact - 190) * .022;
    ramDamage(B, a, b, rawA, nx, ny, impact);
    ramDamage(B, b, a, rawA, -nx, -ny, impact);
  }
}

function dashBonus(B, dasher, target, nx, ny) {
  if (dasher.dash.noHit && !dasher.dash.zeppUlt) return;   // 토네이도 — 판정은 회오리가 낸다
  if (dasher.dash.hit[target.id]) return;
  dasher.dash.hit[target.id] = 1;
  const dcfg = dasher.dash;
  const nx2 = -nx, ny2 = -ny;
  if (dcfg.ult) {                     // 몸이 부딪힌 경우도 반드시 붙잡기로 넘어간다
    ultLatchContact(B, dasher, target);
    return;                           // (예지 반격·다른 연출 중에는 일반 피해도 주지 않는다)
  }
  if (dcfg.zeppUlt) {                 // 체페리 ULT — 몸으로 부딪혀도 붙잡기
    zeppLatch(B, dasher, target);
    return;
  }
  if (target.reflectT > 0) {
    foresightCounter(B, target, dasher, nx2, ny2);
    return;
  }
  if (dcfg.hamonStage) { hamonImpact(B, dasher, target, nx2, ny2, dcfg.hamonStage); return; }
  const d = dealDamage(B, target, dcfg.dmg, dasher, { defPierce: dcfg.pierce || 0, breakGuard: !!dcfg.breakGuard });
  /* ⚔ 검을 휘두르며 파고드는 돌진(흑기사 검격 · 파문 찌르기) — 베인 상대는 출혈 (#10447) */
  if (d > 0 && dcfg.bleed) applyBleed(B, target, dasher, { hit: d });
  pushBall(target, nx2, ny2, dcfg.knock || 480 * GS.S);
  B.hitStop = Math.max(B.hitStop, .075);
  B.shake = Math.max(B.shake, 12 * GS.S);
  addFx(B, { t: 'ring', x: target.x, y: target.y, r: target.r * .6, r2: target.r * 3.2, life: .4, dur: .4, color: dasher.char.color, w: 4 * GS.S });
}

function ramDamage(B, attacker, target, raw, nx, ny, impact) {
  if (target.reflectT > 0) {
    foresightCounter(B, target, attacker, -nx, -ny);
    return;
  }
  const amount = raw * attacker.atkMul * (attacker.buffAtkT > 0 ? 1.25 : 1);
  if (amount < 1) return;
  dealDamage(B, target, amount, attacker, { raw: true, silent: impact < 220 });
  pushBall(target, nx, ny, 30 * GS.S);
  if (impact > 320) { B.shake = Math.max(B.shake, 8 * GS.S); B.hitStop = Math.max(B.hitStop, .035); }
}

function foresightCounter(B, seer, attacker, nx, ny) {
  if (seer.reflectCd > 0) return;
  seer.reflectCd = .5;
  pushBall(attacker, nx, ny, 420 * GS.S);
  addFx(B, { t: 'ring', x: seer.x, y: seer.y, r: seer.r, r2: seer.r * 3.4, life: .45, dur: .45, color: '#ffe38a', w: 3.5 * GS.S });
  B.nums.push({ x: seer.x, y: seer.y - seer.r - 8, vx: 0, vy: -60, life: .8, max: .8, text: '예지!', color: '#ffe38a', size: 16 });
  SFX.play('zap');
  dealDamage(B, attacker, 16, seer, { raw: true, ignoreGuard: true });
  B.hitStop = Math.max(B.hitStop, .06);
}

/* ---------- skills ---------- */
/* ---------- 기본 공격 4연타 (대전격투 M1 콤보) ----------
   1타 좌 잽 → 2타 우 크로스 → 3타 스핀 어퍼 → 4타 막타(강제 날리기)
   근접 기본 공격에만 적용되고, 원거리 기본 공격은 단발 유지. */
const M1 = {
  window: .95,     // 다음 타를 잇는 콤보 입력 창 (초)
  cd: .42,         // 1→2→3 타 간격 — 전 캐릭터 체페리 «줌 펀치» 기준 (#10160)
  finCd: .58       // 막타 후 회복 (같은 기준)
};
/* 캐릭터별 4연타 타격 간격 — 이제 전 캐릭터가 위 M1.cd/M1.finCd(= 체페리 0.42/0.58초)를 쓴다.
   BASIC_INFO.cd 와 같은 값이라 HUD 에 보이는 기본 공격 쿨과 실제 타 간격이 일치한다.
   (#10160 으로 전원 통일 · 예전에는 체페리만 M1_STEP_CD 에 느리게 잡아 두었고
    나머지는 M1 기본값 0.24/0.66초로 더 빨랐다)
   특정 캐릭터만 다르게 할 일이 생기면 여기에 { cd, finCd } 를 적어 덮어쓴다. */
const M1_STEP_CD = {};
function m1NextStep(b) {
  return (b.m1T > 0 && b.m1Step >= 1 && b.m1Step < 4) ? b.m1Step + 1 : 1;
}
function m1Params(cfg, step, mul) {
  const reachK = [0, .90, .96, 1.04, 1.16][step] || .90;
  const halfK = [0, .88, .94, 1.02, 1.20][step] || .88;
  const dmgK = [0, 1, 1, 1.45, 2.3][step] || 1;
  const knock = [0, 80, 80, 190, 1000][step] || 80;
  /* 기본 4연타 경직 — 4연타가 이어지는 동안 콤보 락이 되게 잡아 둔다.
     (#10160 이후 타 간격이 0.42초 — 1~3타 경직 0.35초는 그보다 짧아서
      딱 붙는 락은 아니고, 한 대 맞고 0.07초 틈이 생긴다. 타격감·피해는 그대로.) */
  const stun = [0, .35, .36, .36, .34][step] || .35;
  const lunge = [0, 160, 180, 220, 330][step] || 160;
  /* mul — 🦇 뱀서류 «사거리» 업그레이드 배율 (#9558). 실제 판정과 화면의 사거리 표시가
     같은 값을 쓴다 (30-engine 의 평타 판정 · 50-render 의 조준 안내). */
  const rm = (isFinite(mul) && mul > 0) ? mul : 1;
  return {
    step,
    reach: (cfg.reach || 115) * reachK * rm,
    halfW: (cfg.halfW || 30) * halfK,
    dmgMul: dmgK, knock, stun, lunge
  };
}

/* 🦇 뱀서류 — «사거리» 업그레이드(레벨업 «긴 팔» · 상점 «사거리») 배율.
   이 모드의 공은 b.vs.reach 를 들고 있다 (없으면 1). 다른 모드는 늘 1. */
function vsReachMul(b) {
  const m = (b && b.vs && +b.vs.reach) ? +b.vs.reach : 1;
  return (isFinite(m) && m > 0) ? m : 1;
}
/* 🦇 뱀서류 — «특수 능력 · 4타 특수기» 위력 배율 (#11512).
   66-survive 가 b.vs.spPow 에 넣어 두고(기본 2.6 · «특수 강화» 카드마다 +15%),
   여기서는 4타 특수기(죠나단 내리찍기 · 스피드왜건 망치)가 같은 값을 곱한다. */
function vsSkillMul(b) {
  const m = (b && b.vs && +b.vs.spPow) ? +b.vs.spPow : 1;
  return (isFinite(m) && m > 0) ? m : 1;
}

/* 죠나단·디오·스탠드·파문 전사·죠린·리사리사의 기본 공격 — 주먹이 나간다.
   1~3타는 잽·스트레이트·훅의 각도만 살짝 달라지고, 4타 막타는 한 단계 큰 주먹.
   2026-12-13 #9429 — 주먹 그림은 모두 체페리 주먹(위에서 본 👊)으로 통일했다. */
function m1FistFx(B, b, ang, step, L, S, pow) {
  const fin = step >= 4;
  const hamon = pow > 0;                    // 파문 펀치 (특별 중)
  const dur = fin ? .30 : .19;
  const tipX = b.x + Math.cos(ang) * L, tipY = b.y + Math.sin(ang) * L;
  /* 충격 연출을 먼저 깔고, 주먹을 마지막에 올려서 가려지지 않게 한다 */
  {
    const rd = hamon ? .26 : fin ? .3 : .21;
    addFx(B, {
      t: 'ring', x: tipX, y: tipY, r: (fin ? 9 : 5) * S, r2: (fin ? 54 : 30) * S * (hamon ? 1.35 : 1),
      life: rd, dur: rd, color: hamon ? '#ffd23f' : '#ffe9a8', w: (fin ? 4.2 : 2.6) * S
    });
  }
  if (hamon) {
    addFx(B, { t: 'ring', x: tipX, y: tipY, r: 6 * S, r2: 72 * S, life: .35, dur: .35, color: '#ffb03a', w: 3.2 * S });
    addFx(B, { t: 'aura', x: tipX, y: tipY, r: 34 * S, life: .28, dur: .28, color: '#ffb03a' });
  }
  if (fin) {
    addFx(B, { t: 'shockwave', x: tipX, y: tipY, r: (hamon ? 120 : 94) * S, life: .44, dur: .44, color: hamon ? '#ffb03a' : '#ffe38a' });
    addFx(B, { t: 'aura', x: tipX, y: tipY, r: 30 * S, life: .26, dur: .26, color: '#ffb03a' });
  }
  sparks(B, tipX, tipY, (fin ? 16 : 6) * (hamon ? 2 : 1), hamon ? '#ffb03a' : '#ffe9a8', fin ? 1.6 : 1.0);
  if (hamon) sparks(B, tipX, tipY, 10, '#fff6cf', 1.6);
  /* 주먹은 맨 마지막에 — 이펙트에 가리지 않게 */
  addFx(B, {
    t: 'fist', x: b.x, y: b.y, ang, len: L, sr: b.r,
    step, fin: fin ? 1 : 0, hamon: hamon ? 1 : 0,
    life: dur, dur, color: fin ? '#ffe38a' : '#ffd23f'
  });
  /* 1·2·3타는 사용자가 보낸 주먹 소리, 4타(마지막 강타)는 아직 비어 있다 */
  m1HitSound(step);
}

/* 🦇 뱀서류 — 죠나단 평타 4타 «주변 내려찍기» (#9828 · #10285)
   콤보 막타만 주먹 찌르기 대신, 몸을 띄워 «자기 발밑»을 내리친다.
   · 죠나단 자신 (b.x, b.y) 을 중심으로 360° 원 안의 적을 한꺼번에
     (기본 1타의 1.75배 · 방사형 넉백 · 짧은 경직)
   · 바닥 균열 + 황금 파문 충격파 + 무거운 타격음
   · 사거리(vs.reach) — P.reach 에 이미 곱해져 반경이 그대로 넓어진다
   · 갈래 주먹(vs.fork) — 갈래가 늘어난 만큼 반경 보너스 (한 점을 부채꼴로 나눠 찍던
     예전 방식보다 좁아지지 않게). 조준 미리보기도 같은 반경을 쓴다
   · 공격력(atkMul)·방어 관통·화상은 dealDamage 가 그대로 처리한다
   · 연격(vs.multi) — 평타 뒤 manualBasic/autoBasic 의 extraHits 가 따로 붙는다 */

/* 4타 «주변 내려찍기» 반경 — 판정(30-engine)과 조준 미리보기(50-render)가 «같은 함수»를 쓴다.
   사거리 업그레이드(vs.reach)는 P.reach 에 이미 곱해져 들어 온다. */
function vsJonSlamRadius(b, P, S) {
  const n = (b && b.vs && (b.vs.fork | 0)) || 0;
  const forkBonus = n >= 2 ? 1.28 : n >= 1 ? 1.14 : 1;   /* 3갈래 +28% · 2갈래 +14% */
  const reach = (P && P.reach) ? P.reach : 115;
  return Math.max(96 * S, reach * S * .92) * forkBonus;
}

function vsJonSlam(B, b, ang, P, cfg, hp) {
  const S = GS.S;
  const R = vsJonSlamRadius(b, P, S);
  /* #11512 — 4타 특수기 위력 상향 (1.75 → 2.2 배 · 특수 강화 카드 배율까지) */
  const dmg0 = Math.round(cfg.dmg * 2.2 * vsSkillMul(b) * (hp ? specialM1Mul(b) : 1));
  const forkN = (b && b.vs && (b.vs.fork | 0)) || 0;

  /* ---- 판정 : 죠나단 자신을 중심으로 한 원 안의 적 «전부» ---- */
  let hits = 0;
  for (const t of enemiesOf(B, b)) {
    const d = dist(t.x, t.y, b.x, b.y);
    if (d > R + t.r) continue;
    dealDamage(B, t, dmg0, b, { stun: .42, defPierce: .25, tag: 'vsslam' });
    /* 방사형 넉백 — 중심에서 바깥으로 밀려난다. 중심에 정확히 겹친 적은 조준 방향으로 */
    let n = norm(t.x - b.x, t.y - b.y);
    if (!n.x && !n.y) n = { x: Math.cos(ang), y: Math.sin(ang) };
    pushBall(t, n.x, n.y, 170 * S);
    hits++;
  }

  /* ---- 연출 : 균열 · 충격파 · 황금 파문 모두 죠나단 발밑 (b.x, b.y) 에 크게 ---- */
  addFx(B, { t: 'slam', x: b.x, y: b.y, r: R, life: .5, dur: .5, color: '#ffe38a' });
  addFx(B, { t: 'shockwave', x: b.x, y: b.y, r: R * 2.1, life: .46, dur: .46, color: '#ffb03a' });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: R * .3, r2: R * 1.95, life: .34, dur: .34, color: '#ffe38a', w: 3.6 * S });
  /* 사방으로 퍼지는 황금 테 — 360° 라는 것을 한눈에 */
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: R * .55, r2: R * 1.15, life: .42, dur: .42, color: '#fff6cf', w: 2.8 * S });
  addFx(B, { t: 'aura', x: b.x, y: b.y, r: R * .72, life: .26, dur: .26, color: '#ffb03a' });
  addFx(B, { t: 'burnmark', x: b.x, y: b.y, r: R * .6, life: .55, dur: .55, color: '#ffd23f' });
  /* 갈래 주먹 — 다른 갈래의 충격도 같은 자리에서 한 번 더 (반경 보너스와 함께) */
  if (forkN > 0) addFx(B, { t: 'shockwave', x: b.x, y: b.y, r: R * 1.7, life: .5, dur: .5, color: '#ffe38a' });
  sparks(B, b.x, b.y, 26, '#ffd23f', 2.1);
  sparks(B, b.x, b.y, 12, '#fff6cf', 1.6);
  /* #10481 — 내리치는 «주먹 그림» 은 뺐다. 충격파·링·피해·넉백은 그대로. */
  /* 내려오는 자취 — 위에서 발밑까지 수직으로 */
  for (let i = 1; i <= 5; i++) {
    const q = i / 6;
    addFx(B, { t: 'trail', x: b.x, y: b.y - 54 * S - q * 46 * S,
      r: b.r * (.85 - q * .35), life: .2 + q * .12, dur: .34, color: '#ffe38a' });
  }
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: b.r * 2.0, life: .24, dur: .24, color: '#ffe38a', w: 2.6 * S });

  B.hitStop = Math.max(B.hitStop, .1);
  B.shake = Math.max(B.shake, 14 * S);
  B.flash = Math.max(B.flash, .12); B.flashColor = '#fff6cf';
  SFX.play('heavy');
  if (hits) {
    SFX.play('clash');
    if (B.nums.length < 18) {
      B.nums.push({ x: b.x, y: b.y - 24 * S, vx: 0, vy: -30, life: .7, max: .7,
        text: '내려찍기!', color: '#ffe38a', size: 13 });
    }
  }
  return hits;
}

/* 🦇 뱀서류 — 스피드왜건 평타 4타 «대형 망치 내려찍기» (#10629)
   돌가면을 깨부수던 묵직한 철망치를 조준 방향 «앞 바닥» 에 쾅 내려찍는다.
   · 판정 : (b.x,b.y) + 조준 * d 를 중심으로 한 원(R) 안의 적 «전부»
           기본 1타의 1.9배 · 전방 넉백 · 0.4초 경직
   · 사거리(vs.reach) — 중심 거리와 R 이 같이 늘어난다
   · 갈래 주먹(vs.fork) — 갈래가 늘어난 만큼 R 보너스 (2갈래 +14% · 3갈래 +28%)
   · 공격력(atkMul)·방어 관통은 dealDamage 가 그대로 처리한다
   · 조준 미리보기(50-render)가 «같은 함수»(vsSwHammerGeom)로 원을 그린다 */

/* 4타 «망치 내려찍기» 의 찍히는 자리 — 판정과 조준 미리보기가 «같은 함수»를 쓴다.
   d : 스피드왜건 몸 중심에서 찍히는 점까지의 거리
   R : 찍히는 점을 중심으로 한 판정 반경
   P.reach 는 4타 기준(speedwagon 평타 116 × 1.16 × 사거리 배율)이 들어 온다. */
function vsSwHammerGeom(b, P, S) {
  const n = (b && b.vs && (b.vs.fork | 0)) || 0;
  const forkBonus = n >= 2 ? 1.28 : n >= 1 ? 1.14 : 1;   /* 3갈래 +28% · 2갈래 +14% */
  /* P.reach 를 «기본 4타 사거리» 로 나눠 사거리 업그레이드 배율만 뽑는다 */
  const base4 = 134.6;                                   /* 116 × 1.16 */
  let k = (P && isFinite(P.reach) && P.reach > 0) ? P.reach / base4 : 1;
  k = (k < .85) ? .85 : (k > 1.7 ? 1.7 : k);
  const r = (b && b.r) ? b.r : 26;
  return { d: (r + 50 * S) * k, R: 85 * S * k * forkBonus };
}

/* 망치가 내려찍는 순간 — 바닥에 닿는 0.16초 뒤에 피해·균열이 터진다 */
function vsSwHammerImpact(B, b, ang, cx, cy, R, dmg0) {
  const S = GS.S;
  let hits = 0;
  for (const t of enemiesOf(B, b)) {
    if (t.dead) continue;
    if (dist(t.x, t.y, cx, cy) > R + t.r) continue;
    dealDamage(B, t, dmg0, b, { stun: .4, tag: 'vshammer' });
    /* 넉백 — 찍힌 자리에서 바깥으로, «앞» 쪽으로 조금 더 실어서 전방으로 날린다.
       정확히 찍힌 점 위에 선 적은 방향이 없으니 조준 방향으로 날린다 */
    const ox = t.x - cx, oy = t.y - cy, od = Math.hypot(ox, oy);
    let n = (od < 5) ? { x: Math.cos(ang), y: Math.sin(ang) } : norm(ox, oy);
    if (!n.x && !n.y) n = { x: Math.cos(ang), y: Math.sin(ang) };
    const nx = n.x * .68 + Math.cos(ang) * .32, ny = n.y * .68 + Math.sin(ang) * .32;
    const ln = Math.hypot(nx, ny) || 1;
    pushBall(t, nx / ln, ny / ln, 320 * S);
    hits++;
  }

  /* ---- 연출 : 대지 균열 · 흙먼지 · 충격파 링 ---- */
  addFx(B, { t: 'slam', x: cx, y: cy, r: R, life: .5, dur: .5, color: '#e6d3ab' });
  addFx(B, { t: 'burnmark', x: cx, y: cy, r: R * .62, life: .55, dur: .55, color: '#8a7a5a' });
  addFx(B, { t: 'shockwave', x: cx, y: cy, r: R * 2.05, life: .46, dur: .46, color: '#ffd889' });
  addFx(B, { t: 'ring', x: cx, y: cy, r: R * .3, r2: R * 1.95, life: .34, dur: .34, color: '#ffe9a8', w: 3.6 * S });
  addFx(B, { t: 'ring', x: cx, y: cy, r: R * .55, r2: R * 1.15, life: .42, dur: .42, color: '#fff6cf', w: 2.6 * S });
  addFx(B, { t: 'aura', x: cx, y: cy, r: R * .72, life: .26, dur: .26, color: '#ffd889' });
  sparks(B, cx, cy, 24, '#c9b48a', 2.2);
  sparks(B, cx, cy, 14, '#ffe9a8', 1.7);
  /* 사방으로 튀는 파편 · 흙덩이 */
  for (let i = 0; i < 14; i++) {
    const a2 = i / 14 * TAU + rnd(-.18, .18), sp = rnd(130, 340) * S;
    addFx(B, {
      t: 'spark', x: cx + Math.cos(a2) * R * .5, y: cy + Math.sin(a2) * R * .5,
      vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp, life: rnd(.26, .5), dur: .5,
      color: (i % 3) ? '#a98f66' : '#e6d3ab', size: rnd(2.2, 4.6) * S
    });
  }

  B.hitStop = Math.max(B.hitStop, .11);
  B.shake = Math.max(B.shake, 16 * S);
  B.flash = Math.max(B.flash, .12); B.flashColor = '#fff2cf';
  SFX.play('slam');
  SFX.play('heavy');
  if (hits) SFX.play('clash');
  return hits;
}

function vsSpeedwagonHammerSlam(B, b, ang, P, cfg, hp) {
  const S = GS.S;
  const G = vsSwHammerGeom(b, P, S);
  /* #11512 — 망치 4타도 특수기라 같은 배율을 받는다 (2.0 → 2.5 배) */
  const dmg0 = Math.max(1, Math.round(cfg.dmg * 2.5 * vsSkillMul(b) * (hp ? specialM1Mul(b) : 1)));
  const cx = b.x + Math.cos(ang) * G.d, cy = b.y + Math.sin(ang) * G.d;
  /* 1) 망치가 뒤 위에서 묵직하게 호를 그리며 내려온다 (찍히는 순간 = 0.16초 뒤) */
  const hamFx = {
    t: 'hammer', x: cx, y: cy, ang, r: G.R,
    life: .36, dur: .36, color: '#dfe7f0'
  };
  addFx(B, hamFx);
  if (typeof VSURV !== 'undefined' && VSURV.noteHammer) VSURV.noteHammer(B, cx, cy, ang, G.R, 0, b);
  addFx(B, { t: 'ring', x: cx, y: cy, r: G.R * .95, r2: G.R * .4, life: .3, dur: .3, color: '#ffe9a8', w: 1.8 * S });
  SFX.play('whiff');
  /* 2) 바닥에 닿는 순간 — 균열 · 파편 · 충격파 · 피해 */
  const dieAng = ang, dieX = cx, dieY = cy, dieR = G.R;
  schedule(B, .16, function () {
    if (!B.started || B.over || !b || b.dead) return;
    /* 내려오던 망치는 치우고 — 바닥 연출을 깐 «뒤에» 박혀 있는 망치를 다시 올린다 */
    const i = B.fx.indexOf(hamFx);
    if (i >= 0) B.fx.splice(i, 1);
    vsSwHammerImpact(B, b, dieAng, dieX, dieY, dieR, dmg0);
    addFx(B, { t: 'hammer', x: dieX, y: dieY, ang: dieAng, r: dieR, stuck: 1,
      life: .24, dur: .24, color: '#dfe7f0' });
    if (typeof VSURV !== 'undefined' && VSURV.noteHammer) VSURV.noteHammer(B, dieX, dieY, dieAng, dieR, 1, b);
  });
  return 1;
}

/* 체페리의 기본 공격 — 줌 펀치.
   팔을 고무처럼 늘려 판정 끝까지 뻗는 파문 펀치. 1~3타는 왼/오른 주먹과 각도만 다르고,
   4타 막타는 팔이 한 단계 더 길게 뻗으며 황금 파문이 크게 터진다. */
function m1ZoomFx(B, b, ang, step, L, S, pow) {
  const fin = step >= 4;
  const ham = pow > 0;
  const dur = fin ? .30 : .21;
  const tipX = b.x + Math.cos(ang) * L, tipY = b.y + Math.sin(ang) * L;
  /* 뻗는 팔 */
  addFx(B, {
    t: 'zoompunch', x: b.x, y: b.y, ang, len: L, sr: b.r,
    step, fin: fin ? 1 : 0, hamon: ham ? 1 : 0, life: dur, dur,
    color: ham ? '#ffd23f' : '#e5d8ff'
  });
  /* 주먹 앞 파문 섬광 */
  addFx(B, {
    t: 'ring', x: tipX, y: tipY, r: (fin ? 9 : 5) * S, r2: (fin ? 62 : 34) * S * (ham ? 1.3 : 1),
    life: fin ? .34 : .24, dur: fin ? .34 : .24, color: ham ? '#ffe38a' : '#e5d8ff', w: (fin ? 4.4 : 2.6) * S
  });
  if (ham) {
    addFx(B, { t: 'ring', x: tipX, y: tipY, r: 6 * S, r2: 76 * S, life: .35, dur: .35, color: '#ffb03a', w: 3.4 * S });
    addFx(B, { t: 'aura', x: tipX, y: tipY, r: 34 * S, life: .28, dur: .28, color: '#ffb03a' });
  }
  if (fin) {
    addFx(B, { t: 'shockwave', x: tipX, y: tipY, r: (ham ? 124 : 100) * S, life: .46, dur: .46, color: ham ? '#ffb03a' : '#e5d8ff' });
    addFx(B, { t: 'aura', x: tipX, y: tipY, r: 32 * S, life: .26, dur: .26, color: '#ffe38a' });
    /* 팔을 따라 흐르는 파문 */
    for (let i = 1; i <= 3; i++) {
      const p = i / 4;
      addFx(B, { t: 'spark', x: b.x + Math.cos(ang) * L * p, y: b.y + Math.sin(ang) * L * p,
        vx: Math.cos(ang + 1.4) * 90, vy: Math.sin(ang + 1.4) * 90 - 20, life: rnd(.2, .38), dur: .38,
        color: '#ffe38a', size: 2.6 * S });
    }
  }
  sparks(B, tipX, tipY, (fin ? 15 : 5) * (ham ? 1.8 : 1), ham ? '#ffb03a' : '#e5d8ff', fin ? 1.5 : .9);
  m1HitSound(step);
}

/* 주먹 계열 기본 공격을 쓰는 캐릭터 (#9429) — 이들은 모두 체페리 주먹 그림으로 나간다.
   스탠드 사용자(3·4·5·6부)는 b.char.stand 로 한 번에 걸러낸다. */
const M1_FIST_IDS = ['jonathan', 'dio', 'joseph2', 'joseph3', 'joseph4', 'caesar', 'jolyne', 'lisalisa'];

/* 🦇 뱀서류 — «갈래 주먹» (#9792)
   vs.fork 0 = 1갈래(그대로) · 1 = 2갈래(조준 좌우) · 2 = 3갈래(중앙 + 양옆).
   갈래마다 판정·주먹 효과를 따로 내고, 쿨·콤보 스텝은 한 번만 오른다. */
function vsForkArcs(b) {
  const n = (b && b.vs && (b.vs.fork | 0)) || 0;
  if (n <= 0) return [0];
  return n >= 2 ? [-.28, 0, .28] : [-.22, .22];
}

function m1SwingFx(B, b, ang, step, L, S, pow) {
  const col = b.char.color;
  /* 주먹 — 죠나단·디오·스탠드·파문 전사·죠린·리사리사 */
  if (b.char.stand || M1_FIST_IDS.indexOf(b.char.id) >= 0) {
    /* 파문(특별) 강화는 죠나단만 — 나머지는 평소 주먹 그대로 */
    m1FistFx(B, b, ang, step, L, S, b.char.id === 'jonathan' ? (pow || 0) : 0); return;
  }
  if (b.char.id === 'zeppeli') { m1ZoomFx(B, b, ang, step, L, S, pow || 0); return; }
  if (step === 1) {
    addFx(B, { t: 'bigslash', x: b.x, y: b.y, ang: ang - .5, len: L * .82, life: .15, dur: .15, color: col });
    m1HitSound(1);
  } else if (step === 2) {
    addFx(B, { t: 'bigslash', x: b.x, y: b.y, ang: ang + .5, len: L * .86, life: .15, dur: .15, color: col });
    m1HitSound(2);
  } else if (step === 3) {
    addFx(B, { t: 'bigslash', x: b.x, y: b.y, ang: ang - .36, len: L, life: .19, dur: .19, color: col });
    addFx(B, { t: 'bigslash', x: b.x, y: b.y, ang: ang + .36, len: L * .9, life: .17, dur: .17, color: '#fff6cf' });
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 2.1, life: .24, dur: .24, color: col, w: 2.4 * S });
    m1HitSound(3);
  } else {
    addFx(B, { t: 'bigslash', x: b.x, y: b.y, ang, len: L * 1.12, life: .26, dur: .26, color: '#ffe38a' });
    addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 2.2, life: .3, dur: .3, color: '#ffe38a' });
    /* 4타 마무리 강타 — 사용자가 소리를 가져올 자리라 일부러 비워 둔다 */
    m1HitSound(4);
  }
}

/* 기본 공격 — 쿨 짧은 견제기. dir을 주면 그 방향으로 정확히 나간다. */
function castBasic(B, b, o) {
  /* 온라인 — 게스트 화면에서는 판정을 돌리지 않고 입력만 호스트로 보낸다 */
  if (b && b.netGuest && typeof netGuestCast === 'function') return netGuestCast(b, 'basic', o);
  if (b.dead || !B.started || B.over || B.cutin || B.awkCine) return false;
  if (b.stun > 0 || b.bdLock) return false;
  if (b.dioS3Root) return false;                              /* 3번 럿시 중에는 주먹만 나간다 */
  if (B.bd && (b === B.bd.a || b === B.bd.v)) return false;   // 비트다운 연출 중에는 다른 기술을 못 쓴다
  const cfg = basicOf(b.char.id);
  if (b.cd.basic > 0) return false;
  /* 🦇 뱀서류 — 기본 공격 속도 업그레이드 */
  const vsCd = (B.mode === 'survive' && b.vs && b.vs.cdMul) ? b.vs.cdMul.basic : 1;
  const S = GS.S;
  if (o && o.dir) { b.aim = { x: o.dir.x, y: o.dir.y }; b.forcedAimT = .3; }
  else tapAutoAim(B, b);          /* 끌지 않고 탭했으면 가장 가까운 적을 향해 (모든 캐릭터) */
  const a = aimOf(b);
  const ang = Math.atan2(a.y, a.x);
  b.cd.basic = cfg.cd * vsCd;
  b.face = ang;
  b.castFlash = Math.max(b.castFlash, .16);
  b.atkAnimT = .2;
  if (b.guard) lowerGuard(b);          // 공격을 시작하면 가드가 풀린다

  if (cfg.kind === 'melee') {
    /* ---- 4연타 콤보 ---- */
    const step = m1NextStep(b);
    const P = m1Params(cfg, step, vsReachMul(b));
    /* 죠나단 기본 공격 — 사용자가 보낸 «흣!» 소리. 4타(마지막 강타)에서만 낸다.
       1~3타는 주먹 소리(punch1~3)만, 4타는 주먹 소리가 비어 있어 이 «흣!» 이 그 자리를 채운다. */
    if (b.char.id === 'jonathan' && step >= 4) {
      try { JONM1VOICE.play('m1', .95); } catch (e) {}
    }
    /* 체페리 4타 — "받아라, 타커스!" (🦇 뱀서류에서는 4타가 선라이트라 소리를 내지 않는다) */
    if (b.char.id === 'zeppeli' && step >= 4 && B.mode !== 'survive') {
      try { ZEPVOICE.play('m1', .95); } catch (e) {}
    }
    /* 🦇 뱀서류 — 체페리 4타는 «관통 파문 커터 3발» (#10661)
       1~3타는 기존 주먹이고, 막타에서 와인을 파문으로 응축한 초승달 칼날 세 자루를
       조준 방향 부채꼴로 던진다. 칼날은 적을 뚫고 지나 뒤쪽까지 베므로,
       한 줄로 늘어선 적을 한 번에 쓸어버린다. 막타 쿨은 다른 캐릭터 막타와 같은 0.58초.
       (예전 이 자리의 «선라이트 옐로우 오버 드라이브» #9874 · #10172 는 1:1 의 3번 스킬로 남는다) */
    if (B.mode === 'survive' && b.char.id === 'zeppeli' && step >= 4) {
      b.m1Step = step;
      b.m1T = .5;
      b.cd.basic = M1.finCd * vsCd;      /* 막타 회복 0.58초 — 콤보가 끊기지 않게 */
      b.atkAnimT = .28;
      /* #10223 — 이번 타에 정해진 조준 각도(끌어서 조준한 손가락 방향 · 탭이면 가장 가까운 적)를
         그대로 쓴다. 던지는 칼날도 이 각도를 중심으로 부채꼴로 나간다. */
      vsZepCutter3(B, b, ang, P, cfg, specialHamonM1(b) ? 1 : 0);
      if (isHamon(b)) addHamon(B, b, (cfg.hamon || 4) * (isSpecial(b) ? 1.8 : 1));
      return true;
    }
    /* 디오 4타 — 사용자가 보낸 클립의 외침. 마지막 강타에서만, 누른 그 프레임에 0ms 로 */
    if (b.char.id === 'dio' && step >= 4) {
      try { DIOVOICE.play('m1', .95); } catch (e) {}
    }
    /* 🦇 뱀서류 — 죠나단 4타 «주변 내려찍기» (#9828 · #10285)
       1~3타는 그대로 주먹이고, 콤보 막타만 «자기 발밑»을 내려찍는다.
       1:1·2:2 등 다른 모드의 죠나단은 이 길로 오지 않는다 (B.mode 로 가른다). */
    if (B.mode === 'survive' && b.char.id === 'jonathan' && step >= 4) {
      b.m1Step = step;
      b.m1T = .5;
      b.cd.basic = M1.finCd * vsCd;
      b.atkAnimT = .34;
      b.squash = Math.max(b.squash, .13);
      /* 제자리에서 발밑을 내리친다 — 앞으로 튀면 원의 중심이 미리보기와 어긋난다 */
      vsJonSlam(B, b, ang, P, cfg, specialHamonM1(b) ? 1 : 0);
      if (isHamon(b)) addHamon(B, b, (cfg.hamon || 4) * (isSpecial(b) ? 1.8 : 1));
      return true;
    }
    /* 🦇 뱀서류 — 스피드왜건 4타 «대형 망치 내려찍기» (#10629)
       1~3타는 그대로 모자 치기이고, 콤보 막타만 조준 방향 앞 바닥을 철망치로 찍는다.
       1:1·2:2 등 다른 모드의 스피드왜건은 이 길로 오지 않는다 (B.mode 로 가른다). */
    if (B.mode === 'survive' && b.char.id === 'speedwagon' && step >= 4) {
      b.m1Step = step;
      b.m1T = .5;
      b.cd.basic = M1.finCd * vsCd;
      b.atkAnimT = .34;
      b.squash = Math.max(b.squash, .14);
      /* 제자리에서 찍는다 — 앞으로 튀면 찍히는 자리가 조준 미리보기와 어긋난다 */
      vsSpeedwagonHammerSlam(B, b, ang, P, cfg, specialHamonM1(b) ? 1 : 0);
      if (isHamon(b)) addHamon(B, b, (cfg.hamon || 4) * (isSpecial(b) ? 1.8 : 1));
      return true;
    }
    b.m1Step = step;
    b.m1T = step >= 4 ? .5 : M1.window;      // 막타 뒤에는 핍 표시만 잠깐 유지
    const stepCd = M1_STEP_CD[b.char.id];
    b.cd.basic = (stepCd ? (step >= 4 ? stepCd.finCd : stepCd.cd)
                        : (step >= 4 ? M1.finCd : M1.cd)) * vsCd;
    b.vx += a.x * P.lunge * S; b.vy += a.y * P.lunge * S;
    b.squash = Math.max(b.squash, .06 + step * .02);
    const L = P.reach * S;
    /* 죠나단의 주먹은 판정 끝(캡슐 두께)까지 뻗는다 — 맞는 지점과 보이는 주먹이 같아지게 */
    /* 체페리의 줌 펀치도 팔이 판정 끝까지 뻗는다 */
    const LV = (b.char.id === 'jonathan' || b.char.id === 'zeppeli') ? L + P.halfW * .7 * S : L;
    /* 특별 중의 기본 공격은 「파문 펀치 / 파문 줌 펀치」 — 피해 증가 + 화상 */
    const hp = specialHamonM1(b) ? 1 : 0;
    const dmg = Math.round(cfg.dmg * P.dmgMul * (hp ? specialM1Mul(b) : 1));
    const hx = b.x + a.x * L * .7, hy = b.y + a.y * L * .7;
    /* #9792 — 갈래 주먹: 한 번의 평타가 부채꼴 여러 갈래로 나간다.
       Lv.1 = ang±0.22 두 갈래 · Lv.2(최대) = ang-0.28 · ang · ang+0.28 세 갈래.
       쿨·콤보 스텝·돌진은 한 번만, 판정·주먹 효과는 갈래마다 따로. */
    const arcs = vsForkArcs(b);
    const hasCenter = arcs.indexOf(0) >= 0;
    let hits = 0;
    if (hasCenter) {
      hits = lineHit(B, b, b.x + a.x * b.r * .45, b.y + a.y * b.r * .45,
        b.x + a.x * L, b.y + a.y * L, P.halfW * S, dmg,
        { knock: P.knock * (hp ? 1.15 : 1), stun: P.stun, defPierce: step >= 4 ? .25 : 0 });
      m1SwingFx(B, b, ang, step, LV, S, hp ? cfg.dmg * P.dmgMul * .6 : 0);
    }
    const fd = Math.max(1, Math.round(dmg * .8));
    for (const off of arcs) {
      if (!off) continue;                      /* 중앙 갈래는 위에서 나갔다 */
      const aa = ang + off, ca = Math.cos(aa), sa = Math.sin(aa);
      hits += lineHit(B, b, b.x + ca * b.r * .45, b.y + sa * b.r * .45,
        b.x + ca * L, b.y + sa * L, P.halfW * S, fd,
        { knock: P.knock * (hp ? 1.15 : 1), stun: P.stun, defPierce: step >= 4 ? .25 : 0 });
      m1SwingFx(B, b, aa, step, LV, S, 0);
    }
    if (hits && hp) {
      /* 파문 화상 — 맞은 적에게 지속 피해를 남긴다 */
      for (const t of enemiesOf(B, b)) {
        if (dist(t.x, t.y, b.x, b.y) > L + t.r) continue;
        if (Math.abs(angDiff(Math.atan2(t.y - b.y, t.x - b.x), ang)) > Math.PI / 2 + .12) continue;
        t.dot = { t: Math.max(3, (t.dot && t.dot.t) || 0), tick: .55, dmg: 3, src: b, hamon: 1 };
        addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .7, r2: t.r * 2.4, life: .35, dur: .35, color: '#ffb03a', w: 2.6 * S });
        sparks(B, t.x, t.y, 6, '#ffb03a', 1.1);
      }
    }
    if (hits) {
      B.hitStop = Math.max(B.hitStop, step >= 4 ? .11 : .045);
      B.shake = Math.max(B.shake, (step >= 4 ? 15 : 4 + step) * S);
      addFx(B, { t: 'ring', x: hx, y: hy, r: 4, r2: (step >= 4 ? 64 : 26 + step * 6) * S, life: .24, dur: .24, color: b.char.color, w: (2 + step * .7) * S });
      sparks(B, hx, hy, 4 + step * 3, b.char.color, .8 + step * .12);
      if (step >= 4) {
        B.flash = Math.max(B.flash, .14); B.flashColor = '#fff6cf';
        addFx(B, { t: 'shockwave', x: hx, y: hy, r: 96 * S, life: .5, dur: .5, color: b.char.color });
        sparks(B, hx, hy, 22, '#ffe38a', 1.8);
        SFX.play('heavy');
        if (b.isPlayer) callout(B, '막타!', '#ffe38a', '');
      } else SFX.play('impact');
    } else SFX.play('whiff');
  } else if (b.char.id === 'dio') {
    /* ---- (예전 디오 평타) — 나이프 3자루 부채꼴 투척은 이제 1번 스킬(SKILLS.dio.s1)이다.
       BASIC_INFO.dio 가 melee 로 바뀌어 여기로는 오지 않지만, 옛 세이브·모드 대비 남겨 둔다 ---- */
    b.m1Step = 0; b.m1T = 0;
    const hx = b.x + a.x * (b.r + 8), hy = b.y + a.y * (b.r + 8);
    [-1, 0, 1].forEach(k => {
      const aa = ang + k * .14;
      addProj(B, {
        kind: 'knife', x: hx, y: hy,
        vx: Math.cos(aa) * (cfg.speed || 780) * S, vy: Math.sin(aa) * (cfg.speed || 780) * S,
        dmg: cfg.dmg, owner: b, color: '#e6eef8', life: cfg.life || 1.05,
        r: (cfg.r || 9) * S, pierce: 0, bounces: 0, knock: 130, spin: aa
      });
    });
    addFx(B, { t: 'ring', x: hx, y: hy, r: 3, r2: 22 * S, life: .18, dur: .18, color: '#e6eef8', w: 2.2 * S });
    sparks(B, hx, hy, 6, '#dfe9f5', .85);
    SFX.play('shoot');
    DIOVOICE.play('basic', .95);       /* WRYYYYYY — 누른 그 프레임에 0ms 로 */
  } else {
    b.m1Step = 0; b.m1T = 0;
    /* 🦇 뱀서류 — «사거리» 업그레이드는 날아가는 평타의 비행 거리도 늘린다 (#9558) */
    const rm = vsReachMul(b);
    /* #9792 — 날아가는 평타도 «갈래 주먹» 처럼 부채꼴로 나간다 */
    const arcs = vsForkArcs(b);
    for (const off of arcs) {
      const aa = ang + off;
      addProj(B, {
        kind: cfg.proj || 'cutter', x: b.x + Math.cos(aa) * (b.r + 6), y: b.y + Math.sin(aa) * (b.r + 6),
        vx: Math.cos(aa) * (cfg.speed || 760) * S, vy: Math.sin(aa) * (cfg.speed || 760) * S,
        dmg: off ? Math.max(1, Math.round(cfg.dmg * .8)) : cfg.dmg, owner: b, color: b.char.color,
        life: (cfg.life || 1.05) * rm,
        r: (cfg.r || 8) * S, pierce: 0, bounces: 0, knock: 130
      });
    }
    addFx(B, { t: 'ring', x: b.x + a.x * b.r, y: b.y + a.y * b.r, r: 3, r2: 17 * S, life: .15, dur: .15, color: b.char.color, w: 2 * S });
    SFX.play('shoot');
  }
  // 죠나단은 기본 공격으로도 파문 게이지가 찬다 (파문 펀치 중에는 두 배)
  if (isHamon(b)) addHamon(B, b, (cfg.hamon || 4) * (isSpecial(b) ? 1.8 : 1));
  /* 스피드왜건 군단(#7958) — 주인이 주먹을 내지르면 5마리가 같은 방향으로 따라 친다 */
  if (b.char.id === 'speedwagon') swSquadMirrorBasic(B, b, ang);
  return true;
}

/* 짧은 연출 잠금 때문에 못 나간 스킬을 기억해 두는 시간(초) */
const PEND_CAST_T = 1.1;

/* 연타 대응 — 컷인·비트다운·디오 3번 러시가 끝나는 첫 프레임에 예약된 스킬을 발동한다.
   (잠금 중에 눌린 탭을 그냥 버리면 «연타했더니 스킬이 안 나간다» 가 된다) */
function flushPendCasts(B) {
  for (const b of B.balls) {
    const pc = b.pendCast;
    if (!pc) continue;
    if (b.dead || b.stun > 0 || B.over || !B.started || pc.t <= 0) { b.pendCast = null; continue; }
    if (b.bdLock || b.dioS3Root) continue;                                  // 아직 잠김 — 다음 프레임에
    if (B.bd && (b === B.bd.a || b === B.bd.v)) continue;
    if (b.cd[pc.slot] > 0) { b.pendCast = null; continue; }                 // 쿨다운이면 버린다
    b.pendCast = null;
    castSkill(B, b, pc.slot, pc.opts || undefined);
  }
}

function castSkill(B, b, slot, opts) {
  if (b && b.netGuest && typeof netGuestCast === 'function') return netGuestCast(b, slot, opts);
  /* 🦇 뱀서류 — 캐릭터별 «특수 능력» 한 버튼 (#9842).
     이 모드의 유일한 1버튼 특수기라 스킬 잠금보다 먼저 처리한다. */
  if (B.mode === 'survive' && slot === 'vsp' && typeof VSURV !== 'undefined' && VSURV.specialCast) {
    return VSURV.specialCast(B, b, opts);
  }
  /* 🦇 뱀서류 — 이 모드에는 캐릭터 고유 스킬·각성이 없다 (#9130).
     고른 캐릭터의 초상과 기본 공격(👊)·방어(🛡)만 쓴다 — 어떤 길로 들어와도 막는다. */
  if (B.mode === 'survive' && slot !== 'basic') return;
  /* 🦇 뱀서류 온라인 협동 — 게스트의 평타는 방장이 판정한다 (#8929) */
  if (B.mode === 'survive' && b && b.isPlayer &&
      typeof VSURV !== 'undefined' && VSURV.remoteCast && VSURV.remoteCast(b, slot, opts)) return;
  if (slot === 'basic') return castBasic(B, b, opts);
  if (b.dead || !B.started || B.over) return;
  if (b.stun > 0) return;
  /* 연출 잠금 — 연타로 누른 스킬은 버리지 않고 «예약» 해 두었다가 잠금이 풀리면 발동한다 */
  if (B.cutin || b.bdLock || b.dioS3Root || (B.bd && (b === B.bd.a || b === B.bd.v))) {
    b.pendCast = { slot, opts: opts || null, t: PEND_CAST_T };
    return;
  }
  const impl = SKILLS[b.char.id];
  if (!impl) return;
  /* ---- #act-ult(3번) 자리 —— 각성 전에는 3번 스킬, 각성 중에는 원래 궁극기 ---- */
  const aw = slot === 'ult' && isAwakened(b);
  /* ---- #act-s2(2번) 자리 —— 각성 중 죠나단은 2번이 「터콰이즈 블루 오버 드라이브」로 바뀐다 ---- */
  const awS2 = slot === 's2' && isAwakened(b) && !!b.char.awS2 && !!impl.awS2;
  /* ---- #act-s1(1번) 자리 —— 각성 중에는 1번도 각성기로 바뀐다 (죠나단·체페리 = 생명 파문 오버드라이브) ---- */
  const awS1 = slot === 's1' && !b.charge && isAwakened(b) && !!b.char.awS1 && !!impl.awS1;
  const meta = slot === 'ult' ? (aw ? b.char.ult : b.char.s3)
    : awS1 ? b.char.awS1
    : awS2 ? b.char.awS2
    : b.char.skills[slot === 's1' ? 0 : 1];
  const run = slot === 'ult' ? (aw ? impl.ult : impl.s3)
    : awS1 ? impl.awS1
    : awS2 ? impl.awS2 : impl[slot];
  if (!meta || !run || meta.soon) {
    /* 아직 비어 있는 자리 — 3번(각성 전) — 버튼만 있고 능력은 없다 */
    if (b.isPlayer && (slot === 'ult' || slot === 's2')) {
      const txt = slot === 'ult' ? '3번 스킬 준비중!' : '2번 스킬 준비중!';
      if (B.nums.length < 20) B.nums.push({ x: b.x, y: b.y - b.r - 14, vx: 0, vy: -52, life: .8, max: .8, text: txt, color: '#cbb8de', size: 13 });
      SFX.play('ui');
    }
    return;
  }
  /* ⚡ 각성 스킬은 자기 쿨다운(각성 1·2번 8초 · 3번·궁 18초)대로 계속 쓸 수 있다 (#5648 · #9130).
     컷신은 «한 판» 에 스킬마다 한 번만 보고(라운드가 바뀌어도 그대로), 그 뒤에는
     컷신 없이 곧바로 기술만 나간다 (각 스킬 구현 안에서 awkCineDone/markAwkCine 로 판단한다 · #5722). */
  // PLUCK 재시전은 쿨다운 중에도 가능 (표식이 살아 있을 때만) — 각성 2번(수중 파문)에는 없다
  const recast = slot === 's2' && !awS2 && isHamon(b) && b.recast && markedTarget(B, b);
  if (b.cd[slot] > 0 && !recast) return;
  // 다른 비트다운 연출 중이면 쿨다운을 쓰지 않고 무른다
  if (aw && meta.cry && B.bd) {
    if (b.isPlayer) B.nums.push({ x: b.x, y: b.y - b.r - 12, vx: 0, vy: -50, life: .7, max: .7, text: '비트다운 연출 중!', color: '#cbb8de', size: 12 });
    return;
  }
  b.cd[slot] = meta.cd;
  /* 🦇 뱀서류 — 업그레이드로 줄어든 쿨타임 */
  if (B.mode === 'survive' && b.isPlayer && b.vs && typeof VSURV !== 'undefined') b.cd[slot] = VSURV.tuneCd(b, slot, b.cd[slot]);
  b.castFlash = .28;
  if (b.guard) lowerGuard(b);   // 공격 모션을 잡으면 가드가 풀린다
  // 드래그로 정해진 방향 — 이번 스킬은 그 방향을 따른다
  if (opts && opts.dir) { b.aim = { x: opts.dir.x, y: opts.dir.y }; b.forcedAimT = .32; }
  /* 끌지 않고 탭했으면 가장 가까운 적을 향해 — 체페리처럼 모든 캐릭터 공통 */
  else tapAutoAim(B, b);
  // 파문 호흡 100% — 이번 스킬이 게이지를 태운다
  const hamonSkill = isHamon(b) && !recast;
  const boosted = hamonSkill && b.hamon >= HAMON.max - .01;
  if (boosted) consumeHamon(b, HAMON.empower);
  const ok = run(B, b, opts || {});
  if (ok === false) { b.cd[slot] = 0; return; }   // 발동하지 못했으면 쿨다운을 돌려준다
  /* 스피드왜건 군단(#7958) — 주인이 다른 스킬을 쓰면 5마리가 미니 판으로 따라 한다 */
  if (b.char.id === 'speedwagon') swSquadMirrorSkill(B, b, slot, { aw, awS1, awS2 });
  if (hamonSkill) addHamon(B, b, HAMON.onSkill);
  /* 궁 자리(3번) · 각성 스킬은 발동으로도 각성 게이지가 차지 않는다 (#5483) */
  const noAwkSkill = slot === 'ult' || aw || awS1 || awS2;
  if (noAwkSkill) markAwkNoGain(b, Math.max(AWK_NG_MIN, Math.max(0, b.awkT || 0) + AWK_NG_TAIL));
  else addAwk(B, b, AWK.onSkill);        /* 기술을 하나 성공시켰다 */
  if (boosted) {
    addFx(B, { t: 'hamonmax', x: b.x, y: b.y, r: b.r * 1.2, life: .7, dur: .7, color: '#ffb03a' });
    if (b.isPlayer) callout(B, '파문 개화!', '#ffb03a', '화상 + 가드 관통');
    SFX.play('buff');
  }
  const LN = b.char.lines || {};
  if (slot === 'ult') {
    if (aw) {
      if (!meta.cry) callout(B, meta.name, b.char.color, b.char.name);
      if (b.char.id !== 'dio') SFX.play('ult');   /* 디오는 명중할 때 러시 음원으로 대신한다 */
      say(B, b, meta.cry || LN.fin || meta.name, { pri: PRI.ultCry, dur: 1.5 });
    } else {
      /* 각성 전 3번 — 외침은 그 기술의 대사, 소리는 애니 음원이 직접 낸다 */
      if (b.isPlayer) callout(B, meta.name, b.char.color, meta.short || '');
      say(B, b, LN.s3 || meta.name, { pri: PRI.ultCry, dur: 1.8 });
      if (b.char.id !== 'dio') SFX.play('hamon');   /* 디오는 러시 음원이 직접 난다 */
    }
  } else {
    if (b.isPlayer && !awS2) callout(B, meta.name, '#fff', '');
    /* 디오 각성 2번 «시생인 소환» 은 애니 음성이 직접 말한다 — 말풍선은 띄우지 않는다 */
    if (!(awS2 && b.char.id === 'dio')) say(B, b, awS2 ? (LN.aws2 || LN.s2 || meta.name)
          : awS1 ? (LN.aws1 || LN.s1 || meta.name)
          : (slot === 's1' ? LN.s1 : LN.s2), { pri: b.isPlayer ? PRI.playerSkill : PRI.aiSkill, dur: 1.6 });
  }
}

/* ---- 특별 : 파문 개화 — 10초 동안 기본 공격·방어가 강화된다 ---- */
function castSpecial(B, b) {
  if (b && b.netGuest && typeof netGuestCast === 'function') return netGuestCast(b, 'special', null);
  if (b.dead || !B.started || B.over || B.cutin || B.awkCine) return false;
  if (b.stun > 0 || b.bdLock) return false;
  if (B.bd && (b === B.bd.a || b === B.bd.v)) return false;
  const sp = specialOf(b.char.id);
  if (!sp) {                           // 아직 준비 중인 캐릭터 — 버튼만 있고 능력은 없다
    if (b.isPlayer) {
      if (B.nums.length < 20) B.nums.push({ x: b.x, y: b.y - b.r - 14, vx: 0, vy: -52, life: .8, max: .8, text: '준비중!', color: '#cbb8de', size: 13 });
      SFX.play('ui');
    }
    return false;
  }
  if (b.specialT > 0 || b.specialCd > 0) return false;
  const S = GS.S;
  b.specialT = sp.dur;
  b.specialCd = sp.cd;
  b.specialFlash = .5;
  b.castFlash = Math.max(b.castFlash, .34);
  if (b.guard) lowerGuard(b);

  addFx(B, { t: 'hamonmax', x: b.x, y: b.y, r: b.r * 1.25, life: .8, dur: .8, color: '#ffb03a' });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: b.r * 3.6, life: .6, dur: .6, color: '#ffe9a8', w: 4.4 * S });
  addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 2.4, life: .5, dur: .5, color: '#ffb03a' });
  sparks(B, b.x, b.y, 26, '#ffe9a8', 2.2);
  B.flash = Math.max(B.flash, .2); B.flashColor = '#ffe9a8';
  B.shake = Math.max(B.shake, 9 * S);
  B.hitStop = Math.max(B.hitStop, .05);

  if (b.char.id === 'zeppeli') {
    /* 파문 특별 — 파문 강화 (방어는 평소 그대로). 회복은 없다 — 체페리는 각성해도 HP가 차지 않는다 */
    b.hamonIdle = 0;
    /* 황금 파문이 몸을 감싸는 연출 */
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .5, r2: b.r * 4.2, life: .8, dur: .8, color: '#ffe38a', w: 4 * S });
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: b.r * 3.1, life: .95, dur: .95, color: '#fff6cf', w: 2.6 * S });
    for (let i = 0; i < 10; i++) {
      const a = rnd(0, TAU), rr = b.r * rnd(.5, 1.4);
      addFx(B, { t: 'hamonmote', x: b.x + Math.cos(a) * rr, y: b.y + Math.sin(a) * rr,
        vx: Math.cos(a) * 24, vy: -40 - rnd(0, 50), life: rnd(.4, .7), dur: .7, color: i % 3 ? '#ffe38a' : '#fff6cf' });
    }
    callout(B, '파문 강화', '#ffe38a', '파문 공격 · ' + sp.dur + '초');
    say(B, b, (b.char.lines || {}).sp || '파문은… 생명의 에너지다!', { pri: PRI.playerSkill, dur: 1.6 });
  } else {
    callout(B, sp.name, '#ffe38a', '파문 개화 · ' + sp.dur + '초');
    if (B.nums.length < 20) B.nums.push({ x: b.x, y: b.y - b.r - 26 * S, vx: 0, vy: -58, life: 1, max: 1, text: '파문 개화!', color: '#ffe9a8', size: 15 });
  }
  SFX.play('buff');
  return true;
}

/* 특별 상태인가 (죠나단의 파문 특별 · 체페리의 파문 특별) */
function isSpecial(b) { return !!(b && b.specialT > 0); }
/* 특별 중 기본 공격이 파문 펀치/파문 줌 펀치로 강화되는 캐릭터 */
function specialHamonM1(b) { return isSpecial(b) && (b.char.id === 'jonathan' || b.char.id === 'zeppeli'); }
/* 그 강화 배율 — 죠나단 1.6 / 체페리 1.4 */
function specialM1Mul(b) { return b && b.char.id === 'zeppeli' ? 1.4 : 1.6; }
/* 체페리 특별 중 스킬(파문 커터 · 토네이도) 피해 배율 */
function spSkillMul(b) { return (b && b.char.id === 'zeppeli' && isSpecial(b)) ? 1.35 : 1; }

function aimOf(b) { return norm(b.aim.x, b.aim.y); }
function enemiesOf(B, b) { return B.balls.filter(o => !o.dead && o.team !== b.team); }
function nearestEnemy(B, b, maxD) {
  let best = null, bd = maxD ? maxD * maxD : Infinity;
  for (const o of B.balls) {
    /* 해양생물 · 앰뷸런스는 «조준 대상»이 아니다 — 맞기는 하지만(auto aim·궁 타깃은 진짜 상대) */
    if (o.dead || o.team === b.team || o.isMarine || o.isAmbulance) continue;
    const d = dist2(b.x, b.y, o.x, o.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

/* ---- 탭 자동 조준 — 모든 캐릭터 공통 (#4958) ----
   버튼을 끌지 않고 «짧게 탭»해 기술을 내면 가장 가까운 살아 있는 적을 바라본다.
   끌어서 조준한 방향(AIM.dir · opts.dir)과 방금 정한 방향(forcedAimT)은 그대로 둔다.
   조준 벡터(b.aim)와 얼굴(b.face)을 함께 맞춰두므로, 이어지는 기술·연출도 그 쪽을 본다. */
function tapAutoAim(B, b) {
  if (!b || !B || !b.isPlayer) return null;
  if (typeof GS !== 'undefined' && GS.auto) return null;            /* 자동 플레이 중에는 AI 조준을 따른다 */
  if (b.forcedAimT > 0) return null;                               /* 방금 드래그로 정한 방향 유지 */
  if (typeof AIM !== 'undefined' && AIM.active && AIM.dir) return null;   /* 드래그 조준 중 */
  const t = nearestEnemy(B, b);
  if (!t) return null;
  const n = norm(t.x - b.x, t.y - b.y);
  if (!n.x && !n.y) return null;
  b.aim = { x: n.x, y: n.y };
  b.face = Math.atan2(n.y, n.x);
  return n;
}

function lineHit(B, owner, x1, y1, x2, y2, halfW, dmg, opt) {
  opt = opt || {};
  let hits = 0;
  const a = norm(x2 - x1, y2 - y1);
  for (const t of enemiesOf(B, owner)) {
    const d = distToSegment(t.x, t.y, x1, y1, x2, y2);
    if (d < t.r + halfW) {
      if (t.reflectT > 0 && !opt.noReflect) { foresightCounter(B, t, owner, -a.x, -a.y); continue; }
      dealDamage(B, t, dmg, owner, opt);
      if (opt.pull) pushBall(t, -a.x, -a.y, opt.pull * GS.S);
      else pushBall(t, a.x, a.y, (opt.knock || 300) * GS.S);
      hits++;
    }
  }
  return hits;
}

function ringHit(B, owner, radius, dmg, opt) {
  opt = opt || {};
  let hits = 0;
  for (const t of enemiesOf(B, owner)) {
    const d = dist(t.x, t.y, owner.x, owner.y);
    if (d < radius + t.r) {
      const n = norm(t.x - owner.x, t.y - owner.y);
      if (t.reflectT > 0 && !opt.noReflect) { foresightCounter(B, t, owner, n.x, n.y); continue; }
      dealDamage(B, t, dmg, owner, opt);
      pushBall(t, n.x, n.y, (opt.knock || 320) * GS.S);
      hits++;
    }
  }
  return hits;
}

function healBall(B, b, amount) {
  if (b.dead) return;
  const before = b.hp;
  b.hp = Math.min(b.maxHp, b.hp + amount);
  const gained = Math.round(b.hp - before);
  if (gained > 0) popDamage(B, b, '+' + gained, null, 'heal');
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: b.r * 2.8, life: .6, dur: .6, color: '#7bf5a0', w: 3 * GS.S });
}

function addProj(B, o) {
  const p = Object.assign({
    kind: 'cutter', x: 0, y: 0, vx: 0, vy: 0, r: 11 * GS.S, dmg: 9,
    life: 2.4, bounces: 1, pierce: 0, hitcd: {}, spin: 0, color: '#dff6ff', trail: [],
    phase: 'out', t: 0, range: 240 * GS.S, knock: 180
  }, o);
  /* 궁·각성 스킬이 쏜 탄은 나는 동안에도 게이지를 채우지 않는다 (#5483) */
  if (p.noAwk == null && p.owner && (p.owner.awkT > 0 || p.owner.awNoGainT > 0)) p.noAwk = true;
  B.projs.push(p);
  return p;
}

/* ================= 비트다운 궁극기 (Beatdown Ultimate) ================= */
const BD_GRAB_R = 440;      // 잡기 판정 반경 (×S)
const BD_OUT = .4;          // 마무리 후 카메라 복귀 시간

function beatdownUlt(B, b) {
  if (B.bd) return;
  const aimed = b.forcedAimT > 0;      // 드래그로 방향을 정했으면 그 쪽으로 돌진
  const tgt = aimed ? null : nearestEnemy(B, b, BD_GRAB_R * GS.S);
  b.bdSeek = { t: tgt ? .32 : .26, sp: (tgt ? 1650 : 1180) * GS.S, target: tgt || null };
  b.bdLock = true;
  b.invulnT = .6;
  b.castFlash = .55;
  addFx(B, { t:'ring', x:b.x, y:b.y, r:b.r * .8, r2:b.r * 4.6, life:.55, dur:.55, color:b.char.color, w:5 * GS.S });
  addFx(B, { t:'aura', x:b.x, y:b.y, r:b.r * 2.3, life:.5, dur:.5, color:b.char.color });
  B.shake = Math.max(B.shake, 9 * GS.S);
  if (!b.silentBdStart) SFX.play('bdstart');
}

function updateSeek(B, b, dt) {
  const s = b.bdSeek;
  if (!s) return;
  s.t -= dt;
  let ang;
  if (s.target && !s.target.dead) ang = Math.atan2(s.target.y - b.y, s.target.x - b.x);
  else ang = Math.atan2(b.aim.y, b.aim.x);
  b.vx = Math.cos(ang) * s.sp; b.vy = Math.sin(ang) * s.sp;
  if (Math.random() < .75) addFx(B, { t:'trail', x:b.x, y:b.y, r:b.r * .88, life:.25, dur:.25, color:b.char.color });

  for (const o of enemiesOf(B, b)) {
    if (dist(b.x, b.y, o.x, o.y) < b.r + o.r + 12 * GS.S) {
      if (guardGrab(B, b, o)) beginBeatdown(B, b, o);
      return;
    }
  }
  if (s.t <= 0) {
    if (s.target && !s.target.dead && dist(b.x, b.y, s.target.x, s.target.y) < 340 * GS.S) {
      if (guardGrab(B, b, s.target)) beginBeatdown(B, b, s.target);
      return;
    }
    b.bdSeek = null; b.bdLock = false; b.dioUltPending = false;
    addFx(B, { t:'ring', x:b.x, y:b.y, r:b.r * .6, r2:b.r * 2.4, life:.3, dur:.3, color:'#fff', w:2 * GS.S });
    B.nums.push({ x:b.x, y:b.y - b.r - 10, vx:0, vy:-50, life:.7, max:.7, text:'빗나감', color:'#cbb8de', size:13 });
    SFX.play('whiff');
  }
}

/* 비트다운 잡기 앞에 가드 판정 — 저스트 가드는 잡기를 튕겨내고, 일반 가드는 가드 크러시 */
function guardGrab(B, b, o) {
  if (!o || o.dead || !o.guard) return true;
  if (isJustGuard(o)) {
    justGuardFx(B, o, b);
    o.gKnockMul = 1;
    b.bdSeek = null; b.bdLock = false; b.dioUltPending = false;
    b.stun = Math.max(b.stun, .9);
    const n = norm(b.x - o.x, b.y - o.y);
    b.vx = n.x * 900 * GS.S; b.vy = n.y * 900 * GS.S;
    addFx(B, { t: 'ring', x: o.x, y: o.y, r: o.r * 1.1, r2: o.r * 4.2, life: .5, dur: .5, color: '#ffe9a8', w: 5 * GS.S });
    B.nums.push({ x: o.x, y: o.y - o.r - 24, vx: 0, vy: -55, life: .95, max: .95, text: '잡기 파훼!', color: '#ffe9a8', size: 16 });
    return false;
  }
  guardBroken(B, o, { crush: true });
  addFx(B, { t: 'guardcrush', x: o.x, y: o.y, r: o.r * 1.15, life: .8, dur: .8, color: '#ffe9a8' });
  return true;
}

function beginBeatdown(B, a, v) {  a.bdSeek = null; a.vx = 0; a.vy = 0;
  v.dash = null; v.orbit = null; v.vx = 0; v.vy = 0;
  v.stun = 5;
  let ang = Math.atan2(v.y - a.y, v.x - a.x);
  if (!isFinite(ang)) ang = a.face || 0;
  // 연출 무대를 아레나 안쪽으로 당겨 카메라에 잘 담기게 한다
  const bx = B.bounds;
  const midX = (a.x + v.x) / 2, midY = (a.y + v.y) / 2;
  const stageX = clamp(midX, bx.x + bx.w * .24, bx.x + bx.w * .76);
  const stageY = clamp(midY, bx.y + bx.h * .30, bx.y + bx.h * .70);
  B.bd = {
    a, v, ang, t: 0, i: 0, phase: 'intro', next: .42,
    /* hits:0 은 '연타 없음'으로 존중한다 (예전엔 0 이면 10으로 떨어졌다) */
    n: (a.char.ult.hits != null ? a.char.ult.hits : 10), gap: a.char.ult.hitGap || .095, combo: 0, pop: 0, shakeT: 0,
    a0x: a.x, a0y: a.y, shiftX: stageX - midX, shiftY: stageY - midY
  };
  B.hitStop = .12; B.shake = 17 * GS.S; B.flash = .26; B.flashColor = a.char.color;
  B.lastBdT = B.t;
  // 컷인 띠가 공격자 대사를 보여주므로 풍선은 피해자 반응으로 바꾼다
  B.bubbles.length = 0;
  say(B, v, (v.char.lines || {}).hurt, { pri: PRI.hurt, dur: 1.2, cd: .2, force: true, allowInBd: true });
  SFX.play('bdgrab');
  /* 디오 무다러시 — 잡았다. 첫 주먹이 실제로 들어가는 프레임에 음원을 켠다(updateBeatdown) */
  if (a.char.id === 'dio' && a.dioUltPending) {
    a.dioUltPending = false;
    B.bd.gap = DIO_ULT_SYNC.gap;
    B.bd.sync = {
      t0: 0, flurryAt: 0, finAt: DIO_ULT_SYNC.finAt, endAt: DIO_ULT_SYNC.endAt,
      dio: true, caps: [], gap: DIO_ULT_SYNC.gap, soundOn: false
    };
    /* 각성 중에 맞힌 궁극기 — 1번은 「노력 따윈…」 컷신이 먼저 흐르고,
       «무다무다!» 가 터지는 시각부터 연타가 이어진다 (소리는 같은 음원을 계속 쓴다) */
    if (isAwakened(a)) {
      const first = !awkCineDone(a, 'ult');
      markAwkCine(a, 'ult');
      B.bd.sync.aw3 = true;
      B.bd.sync.hitDmg = DIO_AWS3.hitDmg;
      B.bd.gap = DIO_AWS3.gap;
      B.bd.n = DIO_AWS3.hits;
      if (first) {
        dioCineStart(B, a, v);
        B.bd.sync.flurryAt = DIO_AWS3.mudaAt;
        B.bd.sync.finAt = DIO_AWS3.finAt;
        B.bd.sync.endAt = DIO_AWS3.endAt;
        B.bd.sync.cine = true;
        B.bd.sync.noBand = true;   /* 컷신이 화면을 덮는 동안 위쪽 컷인 배너는 접어 둔다 */
      } else {
        /* #6209 — 두 번째 궁은 「인간의 노력엔 한계가 있다」 컷신도, 「노력 따윈」도 없다.
           첫 주먹이 들어가는 프레임에 «무다무다» 소리(5.00초)만 켜고 바로 24연타. */
        B.bd.sync.aw3s = true;
        B.bd.sync.flurryAt = 0;
        B.bd.sync.finAt = DIO_AWS3.shortFinAt;
        B.bd.sync.endAt = DIO_AWS3.shortEndAt;
      }
    }
  }
}

/* 디오 러시 음원 — 히트스톱이 풀리고 첫 타격이 들어가는 순간에 맞춰 시작한다 */
function dioRushStart(bd) {
  if (!bd || !bd.sync || !bd.sync.dio || bd.sync.soundOn) return;
  bd.sync.soundOn = true;
  /* 각성 첫 궁(aft3) — 컷신 음원이 «무다무다» 대목을 지나고 있으므로
     새로 걸지 않고 그 음원에 그대로 맞춘다. 시계도 컷신 시작 그대로 둔다. */
  if (bd.sync.aw3 && !bd.sync.aw3s) return;
  bd.a.ultT0 = performance.now();
  bd.sync.t0 = bd.a.ultT0;
  /* 각성 컷신을 기다린 뒤라면 연타 시간표를 여기서부터 다시 센다 (0 부터) */
  bd.sync.flurryAt = 0;
  if (bd.sync.aw3s) {
    /* #6209 — 두 번째 궁: «무다무다»만 담은 짧은 음원을 처음부터 */
    bd.sync.finAt = DIO_AWS3.shortFinAt;
    bd.sync.endAt = DIO_AWS3.shortEndAt;
    DIOCINEVOICE.play('aw3s');
    return;
  }
  bd.sync.finAt = DIO_ULT_SYNC.finAt;
  bd.sync.endAt = DIO_ULT_SYNC.endAt;
  DIOVOICE.play('ult', .95, { offset: DIO_ULT_SYNC.offset });
}

function bdHit(B, bd) {
  const a = bd.a, v = bd.v, cfg = a.char.ult, S = GS.S;
  const mul = a.atkMul * (a.buffAtkT > 0 ? 1.25 : 1) * v.takenMul * (B.dmgScale || 1) *
    ((a.char.id === 'zeppeli' && isSpecial(a)) ? 1.2 : 1);   // 체페리 파문 공격 중 연격 강화
  let base = (bd.sync && bd.sync.hitDmg) || cfg.hitDmg || 6;
  if (base * mul >= v.hp - 1) base = Math.max(.6, (v.hp - 1) / mul);   // 마무리 일격 몫을 남긴다
  const dmg = dealDamage(B, v, base, a, { bd: true, silent: true });
  bd.i++; bd.combo = bd.i; bd.pop = 1; bd.shakeT = .13;
  v.x += rnd(-3, 3) * S; v.y += rnd(-3, 3) * S;
  B.hitStop = Math.max(B.hitStop, .03);
  B.shake = Math.max(B.shake, 7.5 * S);
  sparks(B, v.x, v.y, 7, '#fff', 1.15);
  sparks(B, v.x, v.y, 6, a.char.color, .95);
  addFx(B, { t:'bdimpact', x:v.x, y:v.y, ang: bd.ang + rnd(-.6, .6), life:.22, dur:.22, color:a.char.color, style: cfg.style, dmg });
  /* 황금 파문 난타 — 금빛 파문이 터지고 주기적으로 충격 링 */
  if (cfg.style === 'hamon') {
    sparks(B, v.x, v.y, 4, '#ffe38a', 1.35);
    if (bd.i % 3 === 0) addFx(B, { t:'ring', x:v.x, y:v.y, r:v.r * .5, r2:v.r * 2.7, life:.26, dur:.26, color:'#ffe38a', w: 2.8 * S });
  }
  SFX.play(bd.i % 2 ? 'bdhit' : 'bdhit2');
  /* 무다무다 연타 — 피해자 주변에 «무다!» 글씨가 튀어 오른다 */
  if (bd.sync && bd.sync.aw3) {
    if (!bd.muda) bd.muda = [];
    const side = bd.i % 2 ? 1 : -1;
    bd.muda.push({
      x: v.x + side * rnd(18, 62) * S, y: v.y - rnd(6, 40) * S,
      t: B.now, life: .42, rot: rnd(-.28, .28) * side,
      size: rnd(13, 21) * S, col: bd.i % 3 ? '#ffffff' : '#ffb9ee'
    });
    if (bd.muda.length > 10) bd.muda.shift();
  }
}

function bdFinisher(B, bd) {
  const a = bd.a, v = bd.v, cfg = a.char.ult, S = GS.S;
  if (bd.sync) bd.finT = +ultNow(a).toFixed(3);   /* 실제로 마무리가 터진 음원 시각 (검증용) */
  dealDamage(B, v, cfg.finDmg || 34, a, { bd: true, defPierce: .4, silent: true });
  bd.combo = bd.n;
  addFx(B, { t:'bdfin', x:v.x, y:v.y, ang: bd.ang, life:.75, dur:.75, color:a.char.color, style: cfg.style, dir: bd.ang });
  sparks(B, v.x, v.y, 46, a.char.color, 2.5);
  sparks(B, v.x, v.y, 24, '#fff', 1.9);
  addFx(B, { t:'ring', x:v.x, y:v.y, r:v.r, r2:v.r * 8.5, life:.75, dur:.75, color:'#efe0ff', w:10 * S });
  B.hitStop = .18; B.shake = 34 * S; B.flash = .5; B.flashColor = '#fff';
  bd.launched = true;
  v.vx = Math.cos(bd.ang) * 1500 * S; v.vy = Math.sin(bd.ang) * 1500 * S;
  v.knockT = 1.2; v.knockSpd = Math.max(v.knockSpd || 0, 1500 * S);   // 벽꿍 판정
  /* 체페리 — “오버 드라이브!” 한 방. 연타 대신 황금 파문 충격파를 한꺼번에 터뜨린다 */
  if (a.char.id === 'zeppeli') {
    addFx(B, { t: 'shockwave', x: v.x, y: v.y, r: v.r * 9.5, life: .62, dur: .62, color: '#ffe38a' });
    addFx(B, { t: 'shockwave', x: v.x, y: v.y, r: v.r * 6.2, life: .48, dur: .48, color: '#fff6cf' });
    addFx(B, { t: 'zapburst', x: v.x, y: v.y, r: v.r * 6.8, life: .6, dur: .6, color: '#fff6cf', ang: bd.ang });
    addFx(B, { t: 'ring', x: v.x, y: v.y, r: v.r * .6, r2: v.r * 7.4, life: .62, dur: .62, color: '#ffd23f', w: 7 * S });
    addFx(B, { t: 'ring', x: v.x, y: v.y, r: v.r * .4, r2: v.r * 4.6, life: .4, dur: .4, color: '#fff', w: 4 * S });
    sparks(B, v.x, v.y, 34, '#ffe38a', 2.4);
    sparks(B, v.x, v.y, 20, '#fff6cf', 2.0);
    B.hitStop = .22; B.shake = 40 * S; B.flash = .62; B.flashColor = '#fffbe8';
    v.knockT = 1.35; v.knockSpd = Math.max(v.knockSpd || 0, 1620 * S);
    v.vx = Math.cos(bd.ang) * 1620 * S; v.vy = Math.sin(bd.ang) * 1620 * S;
  }
  if (!v.dead) v.stun = Math.max(v.stun, .9);
  SFX.play('bdfin');
  callout(B, cfg.finCall || 'FINAL HIT!', cfg.finCall ? a.char.color : '#fff', '');
  say(B, a, (a.char.lines || {}).fin, { pri: PRI.fin, dur: 1.7, cd: 0, force: true, allowInBd: true });
}

function updateBeatdown(B, dt) {
  const bd = B.bd;
  if (!bd) return;
  updateDioCine(B);
  const a = bd.a, v = bd.v, S = GS.S;
  if (!a || !v || a.dead) { endBeatdown(B); return; }
  if (v.dead && bd.phase !== 'outro') { bd.phase = 'outro'; bd.next = BD_OUT; }
  bd.t += dt;
  if (bd.shakeT > 0) bd.shakeT = Math.max(0, bd.shakeT - dt);
  if (bd.pop > 0) bd.pop = Math.max(0, bd.pop - dt * 4.5);
  /* 임팩트 칸이 걷히면 HUD를 되돌린다 */
  if (B.zepCine && !B.zepCine.uiOff && ultNow(a) >= ZEP_ULT_SYNC.uiOffAt) { B.zepCine.uiOff = true; zepCineUI(false); }

  // 피해자를 공격자 정면에 고정 (마무리 일격 뒤에는 날아가게 풀어 준다 → 벽꿍 연결)
  if (!v.dead && !bd.launched) {
    const holdR = a.r + v.r + 14 * S;
    const hx = a.x + Math.cos(bd.ang) * holdR, hy = a.y + Math.sin(bd.ang) * holdR;
    const k = Math.min(1, dt * (bd.phase === 'intro' ? 10 : 17));
    v.x = lerp(v.x, hx, k); v.y = lerp(v.y, hy, k);
    v.vx = 0; v.vy = 0; v.stun = Math.max(v.stun, .4);
  }

  if (bd.phase === 'intro') {
    /* 디오 — 잡은 자리에서 곧바로 때리지 않고, 무대 가운데로 당겨 오는 짧은 틈을 준다 */
    if (bd.sync && bd.sync.dio && bd.t < DIO_ULT_SYNC.warm) {
      const k0 = Math.min(1, dt * 8);
      a.x = lerp(a.x, bd.a0x + bd.shiftX, k0);
      a.y = lerp(a.y, bd.a0y + bd.shiftY, k0);
      return;
    }
    // 공격자를 무대 중앙 쪽으로 미끄러뜨린다
    const k = Math.min(1, dt * 8);
    a.x = lerp(a.x, bd.a0x + bd.shiftX, k);
    a.y = lerp(a.y, bd.a0y + bd.shiftY, k);
    /* 음성 동기화 — 클립의 주먹 연타가 시작되는 4.70초까지 잡고 버틴다 */
    if (bd.sync) {
      if (ultNow(a) >= bd.sync.flurryAt) { bd.phase = 'hits'; bd.next = 0; }
      return;
    }
    if (bd.t >= .42) { bd.phase = 'hits'; bd.next = .02; }
    return;
  }
  if (bd.phase === 'hits') {
    /* 디오 — 첫 주먹이 들어가는 이 프레임에 러시 음원을 켠다 */
    dioRushStart(bd);
    /* 음성 동기화 — 애니 음성의 실제 시간으로 타격 수를 맞춘다 (히트스톱·프레임 드랍에도 밀리지 않음) */
    if (bd.sync) {
      const t = ultNow(a);
      /* 체페리 — 연타 없이 잡은 채로 컷신만 흐른다. 0.15 “팍!” 한 방과 결박 연출만. */
      if (bd.sync.zep) {
        if (!bd.zepGrab && t >= bd.sync.flurryAt) { bd.zepGrab = true; zepGrabHit(B, bd); }
        if (!bd.launched) {
          bd.zepFx = (bd.zepFx || 0) - dt;
          if (bd.zepFx <= 0) { bd.zepFx = .26; zepBindFx(B, bd); }
        }
      }
      const want = Math.min(bd.n, Math.floor((t - bd.sync.flurryAt) / (bd.gap || .15)) + 1);
      let guard = 0;
      while (bd.i < want && guard++ < 3) bdHit(B, bd);
      if (bd.i >= bd.n && t >= bd.sync.finAt) { bdFinisher(B, bd); bd.phase = 'outro'; bd.next = 0; }
      return;
    }
    bd.next -= dt;
    if (bd.next <= 0) {
      bdHit(B, bd);
      bd.next = bd.gap || .095;
      if (bd.i >= bd.n) { bd.phase = 'fin'; bd.next = .14; }
    }
    return;
  }
  if (bd.phase === 'fin') {
    bd.next -= dt;
    if (bd.next <= 0) { bdFinisher(B, bd); bd.phase = 'outro'; bd.next = BD_OUT; }
    return;
  }
  if (bd.sync) {
    if (ultNow(a) >= (bd.sync.endAt || 0)) endBeatdown(B);
    return;
  }
  bd.next -= dt;
  if (bd.next <= 0) endBeatdown(B);
}

function endBeatdown(B) {
  const bd = B.bd;
  if (!bd) return;
  if (typeof UI !== 'undefined' && UI.el && UI.el.dpPanel) UI.el.dpPanel.classList.remove('cine');
  if (bd.a) {
    bd.a.bdLock = false; bd.a.invulnT = Math.max(bd.a.invulnT, .25);
    bd.a.ultPhase = null; bd.a.ultWind = false; bd.a.ultT0 = 0;
    if (bd.sync) {
      if (bd.sync.dio) DIOVOICE.stop('ult', .12);
      else if (bd.sync.zep) ZEPVOICE.stop('ult', .12);
      else { VOICE.stop('ult'); VOICE.stop('ults'); }
      /* 각성 3번 — 컷신·무다무다가 한 음원으로 이어지므로 그것도 끊는다 */
      if (bd.sync.aw3) DIOCINEVOICE.stop('aw3', .12);
      if (bd.sync.aw3s) DIOCINEVOICE.stop('aw3s', .12);
    }
  }
  if (bd.v) {
    bd.v.bdLock = false;
    // 연습 더미는 비트다운이 끝나면 바로 다시 맞을 수 있게 한다
    if (bd.v.isDummy) bd.v.stun = Math.min(bd.v.stun, .3);
  }
  /* 체페리 컷신도 함께 걷힌다 */
  if (B.zepCine && B.zepCine.b === bd.a) B.zepCine = null;
  zepCineUI(false);
  /* 디오 각성 컷신도 함께 걷힌다 */
  if (B.dioCine) { B.dioCine = null; dioCineUI(false); DIOCINEVOICE.stopAll(); }
  B.bd = null;
}

/* ============================================================
   JONATHAN — 파문 호흡 패시브 / 충전 S1 / PLUCK S2 / 스칼렛 결계 ULT
   ============================================================ */
const HAMON = {
  max: 100,
  perDmg: .2, perDmgCap: 8,     // 피해를 줄 때 차오르는 양
  onSkill: 7, onBlock: 6, onJust: 12,
  idleDelay: 4.5, decay: 4.5,   // 가만히 있으면 천천히 식는다
  empower: 1.5,                 // 100% 소모 후 강화 유지 시간
  burn: { dur: 3.0, tick: .6, dmg: 4 }
};
const HAMON_S1 = {
  maxHold: 1.2, stage2: .25, stage3: .7,
  gainPerSec: 19,
  s: {
    1: { dmg: 26, knock: 560, sp: 1080, dur: .34, pierce: .2, shock: 0, flurry: 0, shockR: 0 },
    2: { dmg: 32, knock: 720, sp: 1180, dur: .40, pierce: .3, shock: 14, flurry: 1, shockR: 118 },
    3: { dmg: 38, knock: 900, sp: 1300, dur: .46, pierce: .42, shock: 18, flurry: 2, shockR: 148 }
  }
};
const SCARLET = { dur: 4.0, r: 258, tick: .5, tickDmg: 9, maxDmg: 46 };

/* ============================================================
   각성 (Awakening) — 12인 전원 공통 게이지
   피해를 주고받고 기술을 쓰고 막으면 차오른다. 100%에서 발동하면
   20초 동안 피해 +25% · 이동 +18% · 쿨다운 1.5배 · 가드 압박 + 화상.
   ============================================================ */
const AWK = {
  max: 100,
  /* 2026-12-08(#4759) — 체력 1000 · 3판 2선승에 맞춰 각성이 너무 빨리 차지 않게
     예전 값의 약 55%(= 45% 감소)로 낮췄다 */
  /* 2026-12-09(#5584) — “각성 차는 속도를 훨씬 줄여라” → 그 값의 절반으로 또 낮췄다.
     기본 공격만으로는 100%까지 꽤 오래 걸린다 */
  perDeal: .05, capDeal: 1.7,       // 내가 준 피해 1당 (예전 .18 / 6 → .10 / 3.3)
  perTaken: .065, capTaken: 2.2,    // 내가 받은 피해 1당 (예전 .24 / 8 → .13 / 4.4)
  onSkill: 2.0,                     // 기술 발동 (3.8)
  onBlock: 1.7, onJust: 3.5,        // 방어 · 저스트 가드 (3.3 / 6.6)
  dur: 20,                         // 지속 시간(초) — 12 → 20 (#5584)
  atk: 1.25,                       // 피해 배율
  spd: 1.18,                       // 이동 배율
  cdRate: 1.5,                     // 쿨다운 회전 배율
  pierce: .28,                     // 가드 압박(방어 중 피해 증가)
  burn: { dur: 2.6, tick: .6, dmg: 3 }
};

const awkPct = b => !b ? 0 : (b.awkT > 0 ? clamp(b.awkT / AWK.dur, 0, 1) * 100 : clamp(b.awk / AWK.max, 0, 1) * 100);
/* 각성 중인가 — #act-ult(3번) 자리가 '3번 스킬'과 '원래 궁극기' 사이를 오가는 기준 */
const isAwakened = b => !!b && b.awkT > 0;
const canAwaken = b => !!b && !b.dead && !b.isDummy && b.awkT <= 0 && b.awk >= AWK.max - .01 && b.stun <= 0;

function addAwk(B, b, amt) {
  if (!b || b.dead || b.isDummy || b.awkT > 0 || amt <= 0) return;
  if (b.awNoGainT > 0) return;        /* 궁 자리·각성 스킬이 도는 중 — 게이지가 차지 않는다 */
  if (b.awk >= AWK.max) return;
  b.awk = Math.min(AWK.max, b.awk + amt);
  if (b.awk >= AWK.max) awkReadyFx(B, b);
}

/* ---- 궁 자리(3번) · 각성 스킬은 각성 게이지를 채우지 않는다 (#5483) ----
   게이지는 기본 공격 · 1·2번 스킬 · 방어 · 주고받은 피해로만 찬다.
   궁 자리(각성 전 3번 스킬 / 각성 중 원래 궁극기)와 각성 1·2번 스킬은
   발동할 때도, 그 피해가 들어갈 때도 게이지를 채우지 않는다.
   각성 20초가 긴 컷신·연타 도중에 먼저 끝나도, 남은 타격이 게이지를 채우지 않도록
   그 연출이 살아 있는 동안은 매 프레임 막는 시간(b.awNoGainT)을 다시 세운다. */
const AWK_NG_TAIL = .5;      /* 연출이 걷힌 뒤에도 남은 타격을 막아 두는 여유(초) */
const AWK_NG_MIN = 1.2;      /* 발동 순간에 최소한 이만큼은 막는다 (지연 타격 대비) */
function markAwkNoGain(b, t) {
  if (!b || b.dead) return;
  b.awNoGainT = Math.max(b.awNoGainT || 0, t > 0 ? t : AWK_NG_MIN);
}
/* 이 공이 지금 궁 자리 · 각성 스킬 연출 중인가 */
function inAwkNoGainSkill(B, b) {
  if (!b) return false;
  if (b.awkT > 0) return true;                                       /* 각성 중 */
  if (b.ultPhase || b.ultWind || b.bdSeek || b.bdLock) return true;   /* 궁극기 돌진·컷신·잡기 */
  if (b.jonS3 || b.zepS3 || b.dioS3) return true;                    /* 각성 전 3번(궁) 스킬 */
  if (B.bd && B.bd.a === b) return true;                             /* 비트다운 연타·마무리 */
  if (B.ultPage && B.ultPage.b === b) return true;
  if (B.dioCine && B.dioCine.a === b) return true;
  const seq = [B.leafS1, B.jonWater, B.jonCine, B.zepS2Cine, B.dioS1, B.zepCine, B.dioSummonSeq];
  for (let i = 0; i < seq.length; i++) if (seq[i] && seq[i].b === b) return true;
  return false;
}

/* ---- ⚡ 각성 시계 (#5584) ----
   각성 20초는 컷신·비트다운·각성 스킬 연출로 전장이 멈춰 있는 동안에도 실제 시간대로 흐른다.
   시간이 다 됐을 때 각성 스킬 연출이 아직 돌고 있으면, 그 연출은 끊지 않고 끝까지
   재생한 뒤에 각성을 마무리한다. */
function awkSeqBusy(B, b) {
  if (!B || !b) return false;
  if (B.awkCine && B.awkCine.b === b) return true;      /* 각성 컷신 */
  if (B.bd && B.bd.a === b) return true;                /* 비트다운 연타·마무리 */
  if (B.cutin) return true;                             /* 만화 컷인 — 전장이 멈춘다 */
  if (B.ultPage && B.ultPage.b === b) return true;      /* 궁극기 만화 페이지 */
  if (B.dioCine && B.dioCine.a === b) return true;      /* 디오 「인간의 노력엔」 */
  if (B.dioSummonSeq && B.dioSummonSeq.b === b) return true;
  const seq = [B.leafS1, B.jonWater, B.jonCine, B.zepS2Cine, B.dioS1, B.zepCine];
  for (let i = 0; i < seq.length; i++) if (seq[i] && seq[i].b === b) return true;
  return false;
}

/* 각성 종료 처리 — 연출이 다 끝난 뒤에 한 번만 불린다 */
function finishAwakening(B, b) {
  b.awkEndPend = false;
  /* 컷신 기록(각성 컷신 · 각성 스킬 컷신)은 여기서 지우지 않는다 —
     한 판(3판 2선승)이 끝날 때까지 «한 번» 이다 (#5722) */
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * 1.1, r2: b.r * 2.6, life: .45, dur: .45, color: '#b478ff', w: 2.4 * GS.S });
  /* 각성 종료 — 3번 자리는 다시 3번 스킬로 돌아간다 (남은 궁극기 쿨다운도 지운다) */
  if (b.cd) b.cd.ult = 0;
  if (b.isPlayer && B.nums.length < 20) B.nums.push({ x: b.x, y: b.y - b.r - 18, vx: 0, vy: -50, life: .9, max: .9, text: '각성 종료', color: '#cbb8de', size: 12 });
}

/* ---- 전장을 멈추는 연출의 «주인공» (#5648) ----
   컷신·비트다운·시간 정지가 도는 동안 그 연출의 주인공이 아닌 쪽은 아무것도 할 수 없다.
   그 사이 상대의 각성 시간(·특별 버프 시간)은 흘러가면 안 된다 —
   사용자 요청 「상대가 각성 스킬 쓸 때는 시간 안 흐르게 해 주고」.
   (전장이 살아 움직이는 연출 — 나뭇잎이 모이는 페이즈·수중 파문이 빠지는 페이즈 — 은 여기 넣지 않는다) */
function awkFreezeCaster(B) {
  if (!B || !B.balls) return null;
  let c = null;
  if (B.awkCine && B.awkCine.b) c = B.awkCine.b;                    /* 각성 컷신 */
  else if (B.cutin && B.cutin.a) c = B.cutin.a;                     /* 만화 컷인(궁극기) */
  else if (B.jonWater && !B.jonWater.hit) c = B.jonWater.b;         /* 수중 파문 — 물이 차고 컷신이 도는 동안 */
  else if (B.zepS2Cine && !B.zepS2Cine.hit) c = B.zepS2Cine.b;      /* 선도 웨이브 킥 컷신 */
  else if (B.leafS1 && B.leafS1.phase === 'cine') c = B.leafS1.b;   /* 생명 파문 컷신 */
  else if (B.dioS1 && !B.dioS1.hit) c = B.dioS1.b;                  /* 기화냉동법 컷신 */
  else if (B.bd && B.bd.a) c = B.bd.a;                              /* 비트다운 연타·마무리 */
  else if (B.ts && B.ts.owner) c = B.ts.owner;                      /* 시간 정지 */
  if (!c || c.dead) return null;
  return c;
}

/* 이 공의 각성 시계가 지금 흘러도 되는가 — 남의 연출이 전장을 멈춰 두었으면 멈춘다 */
function awkClockRuns(B, b) {
  const c = awkFreezeCaster(B);
  return !c || c === b;
}

/* 전장이 «멈춘» 자기 연출의 주인공 — simulate 가 통째로 건너뛰어 쿨다운이 서는 연출만 (#5648) */
function awkStoppedCaster(B) {
  if (!B || !B.balls) return null;
  let c = null;
  if (B.awkCine && B.awkCine.b) c = B.awkCine.b;                 /* 각성 컷신 */
  else if (B.cutin && B.cutin.a) c = B.cutin.a;                  /* 만화 컷인 */
  else if (B.jonWater && !B.jonWater.hit) c = B.jonWater.b;      /* 수중 파문 컷신 */
  else if (B.zepS2Cine && !B.zepS2Cine.hit) c = B.zepS2Cine.b;   /* 선도 웨이브 킥 컷신 */
  else if (B.leafS1 && B.leafS1.phase === 'cine') c = B.leafS1.b; /* 생명 파문 컷신 */
  if (!c || c.dead) return null;
  return c;
}

/* 자기 컷신이 도는 동안에도 그 주인공의 스킬 쿨다운은 흐른다 —
   각성 20초 안에서 8초·18초 쿨다운을 여러 번 쓰기 위해서다 (#5648 · #9130).
   (전장이 살아 있는 연출 — 비트다운·기화냉동법 — 은 simulate 가 이미 쿨다운을 돌린다) */
function tickStoppedCasterCds(B, dt) {
  const c = awkStoppedCaster(B);
  if (!c) return;
  const rate = c.awkT > 0 ? AWK.cdRate : 1;
  for (const k in c.cd) c.cd[k] = Math.max(0, c.cd[k] - dt * rate);
}

/* ---- 각성 스킬 컷신은 «한 판» 에 한 번씩 (#5648 → #5722) ----
   같은 매치(3판 2선승)에서 같은 기술을 두 번째로 쓰면 컷신은 건너뛰고
   곧바로 그 기술의 공격만 나간다. 라운드가 바뀌어도 기록은 이어진다. */
/* 🦇 뱀서류(#8764) — 이 공은 컷신 없이 싸운다.
   뱀서류 판(VSURV 가 만든 공)은 만화 칸·집중선·화면 정지 연출을 모두 건너뛰고
   효과·피해·소리만 즉시 낸다. 1:1 · 난투 · 2:2 · 연습 모드의 공은 그대로다. */
function vsNoCine(b) {
  if (!b) return false;
  if (b.noCine) return true;
  return !!(b.vs && typeof GS !== 'undefined' && GS && GS.mode === 'survive');
}

function awkCineDone(b, key) {
  if (vsNoCine(b)) return true;      /* 뱀서류 — 모든 스킬 컷신을 "이미 본" 것으로 친다 */
  return !!(b && b.awkCutinSeen && b.awkCutinSeen[key]);
}
function markAwkCine(b, key) {
  if (!b) return;
  if (!b.awkCutinSeen) b.awkCutinSeen = {};
  b.awkCutinSeen[key] = true;
}

/* updateBattle 이 매 프레임 부른다 — 히트스톱·컷인·각성 컷신·전장 정지와 상관없이 흐른다 */
function tickAwkClock(B, dt) {
  if (!B || !B.balls || dt <= 0) return;
  if (B.roundPause > 0 || B.over) return;      /* 판 사이 멈춤·결과 화면에서는 시간을 재지 않는다 */
  for (const b of B.balls) {
    if (!b) continue;
    /* 남의 컷신·비트다운이 전장을 멈춰 두었다 — 상대의 각성 시계는 재워 둔다 (#5648) */
    if (!awkClockRuns(B, b)) continue;
    if (b.awkT > 0) {
      b.awkT = Math.max(0, b.awkT - dt);
      if (b.awkT <= 0) {
        if (awkSeqBusy(B, b)) b.awkEndPend = true;      /* 연출이 끝날 때까지 종료를 미룬다 */
        else finishAwakening(B, b);
      }
    } else if (b.awkEndPend && !awkSeqBusy(B, b)) {
      finishAwakening(B, b);
    }
  }
}

function awkReadyFx(B, b) {
  const S = GS.S;
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * 1.05, r2: b.r * 3.1, life: .5, dur: .5, color: '#c9a6ff', w: 3 * S });
  sparks(B, b.x, b.y, 22, '#d9b3ff', 1.5);
  sparks(B, b.x, b.y, 10, '#ffe38a', 1.2);
  if (B.nums.length < 20) B.nums.push({ x: b.x, y: b.y - b.r - 24 * S, vx: 0, vy: -56, life: 1.0, max: 1.0, text: '각성 100%', color: '#d9b3ff', size: 14 });
  /* 🦇 뱀서류에는 스킬·각성이 없다 (#9130) — «각성 준비» 안내도 띄우지 않는다 */
  if (b.isPlayer && B.mode !== 'survive') callout(B, '⚡ 각성 준비!', '#d9b3ff', '⚡ 버튼을 누르세요');
  SFX.play('buff');
}

function awaken(B, b) {
  if (!canAwaken(b)) return false;
  const S = GS.S;
  /* 이 매치의 몇 번째 각성인가 — 두 번째부터는 컷신 대신 «딩» 이 울린다 (#6259).
     라운드가 바뀌어도 이어지고, 새 경기(newBattle)에서 새 공을 만들면 0 으로 돌아간다. */
  b.awkCount = (b.awkCount | 0) + 1;
  const awk2nd = b.awkCount >= 2;
  b.awk = 0; b.awkT = AWK.dur; b.awkMoteT = 0; b.awkEndPend = false;
  /* 각성 스킬 컷신 기록(b.awkCutinSeen)은 여기서 비우지 않는다 —
     각성 · 라운드가 몇 번 바뀌어도 «한 판에 한 번» 이다 (#5722) */
  /* 각성과 동시에 3번 자리가 원래 궁극기로 바뀐다 — 쿨다운을 0으로 돌려 바로 쓸 수 있게 */
  if (b.cd) b.cd.ult = 0;
  b.hitFlash = .2; b.squash = .2;
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 5.4, life: .62, dur: .62, color: '#d9b3ff', w: 5 * S });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * 1.2, r2: b.r * 3.6, life: .46, dur: .46, color: '#ffe38a', w: 3 * S });
  addFx(B, { t: 'shockwave', x: b.x, y: b.y, r: 150 * S, life: .5, dur: .5, color: '#c9a6ff' });
  addFx(B, { t: 'impact', x: b.x, y: b.y, r: b.r, life: .5, dur: .5, color: '#e6d2ff' });
  sparks(B, b.x, b.y, 34, '#d9b3ff', 1.9);
  sparks(B, b.x, b.y, 18, '#fff6cf', 1.4);
  B.shake = Math.max(B.shake, 10 * S);
  B.flash = Math.max(B.flash, .12); B.flashColor = '#efe0ff';
  /* 원래 '특별' 버튼이 주던 버프를 그대로 — 각성 지속 시간만큼 함께 켠다 */
  const sp = awakenSpecial(B, b);
  /* 두 번째 각성부터는 모든 캐릭터에게 «딩» — 첫 각성(컷신 있는 캐릭터의 컷신 포함)에는 울리지 않는다 (#6259).
     컷신과 상관없이 «각성이 켜지는 그 프레임» 에 울리도록 컷신 분기보다 먼저 둔다. */
  if (awk2nd) { try { AWK2VOICE.play('ding'); } catch (e) {} }
  /* 스피드왜건 — 각성하면 노년의 모습으로 바뀐다. 각성이 풀려도 나이는 되돌아오지 않는다 (#6284) */
  if (b.char.id === 'speedwagon' && b.portrait !== 'speedwagon_old') {
    b.portrait = 'speedwagon_old';
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: b.r * 3.4, life: .5, dur: .5, color: '#ffe9a8', w: 3.4 * S });
    addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 2.2, life: .4, dur: .4, color: '#ffb03a' });
    sparks(B, b.x, b.y, 18, '#ffe9a8', 1.5);
  }
  /* ⚡ 각성 컷신 — 디오·죠나단은 만화 칸 + 실제 애니 음성이 먼저 흐른다 (#4990 · #5028) */
  const cine = startAwkCine(B, b);
  if (cine) {
    if (typeof UI !== 'undefined' && UI.banner) UI.banner('', 1);
    try { B.bubbles.length = 0; } catch (e) {}
    if (typeof UI !== 'undefined' && UI.el && UI.el.hint) UI.el.hint.classList.remove('on');
    return true;
  }
  if (b.isPlayer) {
    callout(B, '⚡ 각성!!', '#ffe38a', sp ? sp.punchName + ' · 공격 +25%' : '공격 +25% · 이동 +18%');
    if (typeof UI !== 'undefined' && UI.banner) UI.banner('⚡ 각성!!', 900);
  }
  say(B, b, '각성!!', { pri: PRI.ultCry, dur: 1.6, force: true, allowInBd: true });
  SFX.play('ult');
  return true;
}

/* 각성은 특별 버프를 함께 발동한다 (죠나단 파문 펀치·파문 방어 / 체페리 파문 강화·파문 줌 펀치) *//* ============================================================
   ⚡ 각성 컷신 — 디오 · 죠나단 · 체페리 · 스피드왜건 (#4990 · #5028 · #5054 · #6092)
   각성 버튼을 누른 그 순간, 만화 칸과 실제 애니 음성이 흐른 뒤에 각성이 이어진다.
   · dio      : 사용자가 보낸 3.764초 클립 — 「나는 인간을 그만두겠다!」→「죠죠!!」→ 돌가면
   · jonathan : 사용자가 보낸 7.71초 클립 — 「죠조에게 바친다!」→「죠조, 계승해 주게!」→「나의 의지를!」
   · speedwagon: 5.059초 — 「석유왕이 된 스피드왜건」(2.444초까지) → 「참 경사스러운 일이야」
   컷신이 흐르는 동안에는 전장이 멈춘다 — 맞지도 않는다.
   각성 20초는 이 컷신 동안에도 그대로 흐른다 (#5584).
   ============================================================ */
const AWK_CINE = {
  dio: {
    dur: 3.764, tone: '#ff5a6a', bg: '#150509',
    cuts: [
      { t: 0.00, img: 0, cap: '나는 인간을 그만두겠다!', kata: 'ゴゴゴ', rot: -.035, until: 1.42 },
      { t: 1.42, img: 1, cap: '죠죠!!',                 kata: 'ドン',  rot: .028, until: 2.52, impact: true },
      { t: 2.52, img: 2, cap: '',                       kata: 'ズドン', rot: -.026, until: 3.20 },
      { t: 3.20, img: 3, cap: '',                       kata: 'ゴゴゴ', rot: .020, until: 3.764 }
    ]
  },
  jonathan: {
    dur: 7.71, tone: '#ffd23f', bg: '#120b03',
    cuts: [
      { t: 0.00, img: 0, cap: '죠조에게 바친다!',     kata: 'ゴゴゴ', rot: -.030, until: 2.30 },
      { t: 2.30, img: 2, cap: '죠조, 계승해 주게!',   kata: 'ザワ',  rot: .026, until: 6.40 },
      { t: 6.40, img: 3, cap: '나의 의지를!',         kata: 'ズドン', rot: .018, until: 7.71, impact: true }
    ]
  },
  zeppeli: {
    dur: 11.444, tone: '#c9a6ff', bg: '#100713',
    cuts: [
      { t: 0.00, img: 0, cap: '가겠네, 죠죠!', kata: 'ゴゴゴ', rot: -.030, until: 2.30 },
      { t: 2.30, img: 1, cap: '',              kata: 'ザワ',  rot: .024, until: 5.95 },
      { t: 5.95, img: 2, cap: '사슬에 묶인 젊은 사자를|미래로 해방시키기 위해!', kata: 'ズドン', rot: -.020, until: 11.444, impact: true }
    ]
  },
  /* 스피드왜건(#6092) — 사용자가 보낸 클립 두 개의 소리를 «한 파일» 로 이어 붙였다.
     ① 0.000~2.444 「석유왕이 된 스피드왜건」(프로펠러) ② 2.444~5.059 「참 경사스러운 일이야」(비행기 앞 스피드왜건)
     컷신 칸도 사용자가 고른 두 장(3번째·4번째 사진) 그대로 — 소리가 바뀌는 그 순간에 두 번째 칸이 꽂힌다. */
  speedwagon: {
    dur: 5.059, tone: '#ff9b3d', bg: '#140a03',
    cuts: [
      { t: 0.00,  img: 0, cap: '석유왕이 된 스피드왜건', kata: 'ゴゴゴ', rot: -.028, until: 2.444 },
      { t: 2.444, img: 1, cap: '참 경사스러운 일이야',   kata: 'ドン',  rot: .022, until: 5.059, impact: true }
    ]
  }
};

/* 각성 컷신 음성 — 캐릭터마다 다른 음성 세트를 쓴다 (모두 'awk' 키) */
function awkCineVoice(id) {
  if (id === 'dio') return DIOVOICE;
  if (id === 'zeppeli') return ZEPVOICE;
  if (id === 'speedwagon') return SWAWKVOICE;
  return VOICE;
}

/* 그 캐릭터의 각성 컷신 시작 — 없으면 아무것도 하지 않는다.
   각성 컷신은 «한 판에 한 번» — 이 매치에서 이미 봤으면(b.awkCineSeen) 건너뛰고
   곧바로 각성 상태로 들어간다 (#5722). 라운드가 바뀌어도 다시 보지 않는다. */
function startAwkCine(B, b) {
  const cfg = b && AWK_CINE[b.char.id];
  if (!cfg || !B || b.dead) return false;
  if (vsNoCine(b)) return false;   /* 🦇 뱀서류 — 각성 컷신도 없다 (#8764) */
  if (b.awkCineSeen) return false; /* 이번 판에서 이미 각성 컷신을 봤다 */
  if (B.bd) return false;          /* 비트다운 연출 중이면 컷신을 끼워 넣지 않는다 */
  b.awkCineSeen = true;
  const S = GS.S;
  B.awkCine = { b, id: b.char.id, t0: B.now, dur: cfg.dur, stage: -1 };
  /* 컷신 내내 무적 — 각성 직후에 맞고 시작하지 않게 */
  b.invulnT = Math.max(b.invulnT, cfg.dur + .35);
  b.vx = 0; b.vy = 0; b.charge = null; b.tornado = null;
  b.castFlash = Math.max(b.castFlash, .6);
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: b.r * 5.2, life: .7, dur: .7, color: cfg.tone, w: 5 * S });
  addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 3, life: .7, dur: .7, color: cfg.tone });
  sparks(B, b.x, b.y, 30, cfg.tone, 1.8);
  B.flash = Math.max(B.flash, .18); B.flashColor = cfg.tone;
  B.shake = Math.max(B.shake, 10 * S);
  try { awkCineVoice(b.char.id).play('awk'); } catch (e) {}
  try { document.body.classList.add('awk-cine'); } catch (e) {}
  return true;
}

/* 컷신 시각 — 음원이 흐르는 동안은 음원 위치를 그대로 따라간다 */
function awkCineNow(B) {
  const C = B && B.awkCine;
  if (!C) return 0;
  const el = Math.max(0, B.now - C.t0);
  try {
    const voice = awkCineVoice(C.id);
    if (voice && voice.isPlaying && voice.isPlaying('awk')) {
      const at = voice.time('awk');
      if (at >= 0 && Math.abs(at - el) < 1.5) return at;
    }
  } catch (e) {}
  return el;
}

/* 컷신 진행 — 끝나면 스스로 걷힌다 */
function updateAwkCine(B, dt) {
  const C = B.awkCine;
  if (!C) return false;
  const b = C.b;
  if (!b || b.dead || B.over) { endAwkCine(B); return false; }
  b.invulnT = Math.max(b.invulnT, .2);
  const at = awkCineNow(B);
  const cfg = AWK_CINE[C.id];
  const cuts = cfg ? cfg.cuts : null;
  if (cuts) {
    let idx = 0;
    for (let i = 0; i < cuts.length; i++) if (at >= cuts[i].t) idx = i;
    if (idx > C.stage) {
      C.stage = idx;
      const cut = cuts[idx];
      B.flash = Math.max(B.flash, cut.impact ? .2 : .12); B.flashColor = cut.impact ? '#fff6cf' : cfg.tone;
      if (cut.impact) { B.shake = Math.max(B.shake, 12 * GS.S); SFX.play('heavy'); }
      else SFX.play('hit');
    }
  }
  if (at >= C.dur - .02) { endAwkCine(B); return false; }
  return true;
}

function endAwkCine(B) {
  const C = B && B.awkCine;
  B.awkCine = null;
  try { document.body.classList.remove('awk-cine'); } catch (e) {}
  if (!C) return;
  try {
    const voice = awkCineVoice(C.id);
    if (voice && voice.stop) voice.stop('awk', .22);
  } catch (e) {}
}

function awakenSpecial(B, b) {
  const sp = specialOf(b.char.id);
  if (!sp || b.dead) return null;
  const keepCd = b.specialCd, keepT = b.specialT;
  b.specialCd = 0; b.specialT = 0;           /* 쿨다운과 무관하게 각성과 함께 켜 진다 */
  const ok = castSpecial(B, b);
  if (!ok) { b.specialCd = keepCd; b.specialT = keepT; return null; }
  b.specialT = Math.max(b.specialT, AWK.dur);  /* 지속 시간을 각성에 맞춤 */
  b.specialCd = Math.min(b.specialCd, sp.cd);
  return sp;
}

/* UI · AI · 온라인 공용 — 게스트는 판정 없이 호스트에 입력만 보낸다 */
function tryAwaken(B, b) {
  if (!B || !b) return false;
  if (b.netGuest && typeof netGuestAwaken === 'function') return netGuestAwaken(b);
  return awaken(B, b);
}

/* 각성 중 스킬 이름 — 버튼 라벨이 이 이름으로 바뀐다 */
const AWK_SKILLS = {
  jonathan: { s1: '진·스칼렛', s2: '진·PLUCK' },
  zeppeli:  { s1: '초·파문커터', s2: '황금토네이도' },
  dio:      { s1: '절대영도', s2: '시생인 소환' },
  jotaro:   { s1: '초·오라러쉬', s2: '더블핑거', ult: '4초 정지' },
  jotaro4:  { s1: '초·오라러쉬', s2: '더블핑거', ult: '4초 정지' },
  jotaro5:  { s1: '초·오라러쉬', s2: '더블핑거', ult: '4초 정지' },
  jotaro6:  { s1: '초·오라러쉬', s2: '더블핑거', ult: '4초 정지' },
  dio3:     { s1: '최고무다', s2: '9연 나이프' },
  dio6:     { s1: '최고무다', s2: '9연 나이프' },
  joseph2:  { s1: '초·크랙커', s2: '기관총폭주' },
  caesar:   { s1: '샤본폭풍', s2: '초·샤본커터' },
  joseph3:  { s1: '초·허밋채찍', s2: '태양결계' },
  joseph4:  { s1: '초·허밋채찍', s2: '태양결계' },
  josuke:   { s1: '초·도라라라', s2: '연쇄수복강타' },
  giorno:   { s1: '초·무다러쉬', s2: '초·감각폭주' },
  jolyne:   { s1: '거미줄올가미', s2: '초·오라러쉬' }
};
function awkSkillLabel(b, slot) {
  const m = b && AWK_SKILLS[b.char.id];
  if (m && m[slot]) return m[slot];
  const meta = !b ? null : (slot === 'ult' ? b.char.ult : b.char.skills[slot === 's1' ? 0 : 1]);
  return meta ? '진·' + meta.name : '';
}

const isHamon = b => !!b && b.char.id === 'jonathan';
const hamonStageOf = t => (t >= HAMON_S1.stage3 ? 3 : t >= HAMON_S1.stage2 ? 2 : 1);

function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= TAU;
  while (d < -Math.PI) d += TAU;
  return d;
}

function addHamon(B, b, amt) {
  if (!isHamon(b) || b.dead) return;
  b.hamonIdle = 0;
  if (b.hamon >= HAMON.max) return;
  b.hamon = Math.min(HAMON.max, b.hamon + amt);
  if (b.hamon >= HAMON.max) hamonMaxFx(B, b);
}

function hamonMaxFx(B, b) {
  const S = GS.S;
  b.hamonReadyT = 1.0;
  addFx(B, { t: 'hamonmax', x: b.x, y: b.y, r: b.r, life: 1.0, dur: 1.0, color: '#ffe38a' });
  sparks(B, b.x, b.y, 26, '#ffe38a', 1.7);
  sparks(B, b.x, b.y, 14, '#ff7a3a', 1.25);
  if (B.nums.length < 20) B.nums.push({ x: b.x, y: b.y - b.r - 26 * S, vx: 0, vy: -58, life: 1.05, max: 1.05, text: '파문 100%', color: '#ffe38a', size: 14 });
  if (b.isPlayer) callout(B, '파문 호흡 MAX!', '#ffe38a', '다음 스킬 강화');
  SFX.play('hamon');
}

function consumeHamon(b, dur) {
  b.hamon = 0; b.hamonIdle = 0;
  b.empower = Math.max(b.empower, dur);
}

/* ---- S1 : 제자리 충전 ---- */
function beginHamonCharge(B, b) {
  if (b && b.netGuest && typeof netGuestCharge === 'function') return netGuestCharge(b, true);
  if (!isHamon(b) || b.dead || !B.started || B.over || B.cutin) return false;
  if (b.charge || b.cd.s1 > 0 || b.stun > 0 || b.bdLock || b.bdSeek || b.dash) return false;
  b.charge = { t: 0 };
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: b.r * 1.7, life: .26, dur: .26, color: '#ffe38a', w: 2.5 * GS.S });
  SFX.play('buff');
  return true;
}

function releaseHamonCharge(B, b, dir) {
  if (b && b.netGuest && typeof netGuestCharge === 'function') return netGuestCharge(b, false, dir);
  const c = b.charge;
  if (!c) return false;
  b.charge = null;
  if (b.ai) b.ai.chargeHold = 0;
  castSkill(B, b, 's1', { stage: hamonStageOf(c.t), holdT: c.t, dir: dir || null });
  return true;
}

function updateHamonCharge(B, b, dt) {
  const c = b.charge;
  if (!c) return;
  if (!B.started || B.over || b.dead || b.stun > 0 || b.bdLock || B.cutin) { b.charge = null; return; }
  c.t = Math.min(HAMON_S1.maxHold, c.t + dt);
  addHamon(B, b, HAMON_S1.gainPerSec * dt);
  if (Math.random() < dt * 26) {
    const a = rnd(0, TAU), r = b.r * rnd(1.05, 1.95);
    addFx(B, {
      t: 'spark', x: b.x + Math.cos(a) * r, y: b.y + Math.sin(a) * r,
      vx: -Math.cos(a) * 70, vy: -Math.sin(a) * 70 - 40, life: rnd(.24, .5), dur: .5,
      color: Math.random() < .35 ? '#ff7a3a' : '#ffe38a', size: rnd(1.6, 3) * GS.S
    });
  }
  const limit = (b.isPlayer && !GS.auto)
    ? (AIM.active && AIM.dir ? 99 : HAMON_S1.maxHold)   // 끌어서 조준 중이면 손을 뗀 때까지 3단계 유지
    : Math.min(HAMON_S1.maxHold, (b.ai && b.ai.chargeHold) || HAMON_S1.maxHold);
  if (c.t >= limit) releaseHamonCharge(B, b);
}

/* ---- S1 접촉 — 연격 + 충광파 ---- */
function hamonImpact(B, b, t, nx, ny, stage) {
  const S = GS.S, cfg = HAMON_S1.s[stage];
  dealDamage(B, t, cfg.dmg, b, { defPierce: cfg.pierce });
  pushBall(t, nx, ny, cfg.knock * S);
  B.hitStop = Math.max(B.hitStop, .09);
  B.shake = Math.max(B.shake, (9 + stage * 4) * S);
  if (stage >= 3) { B.flash = Math.max(B.flash, .10); B.flashColor = '#fff6cf'; }
  addFx(B, { t: 'impact', x: t.x, y: t.y, r: t.r, life: .3, dur: .3, color: '#ffe38a' });
  sparks(B, t.x, t.y, 12 + stage * 6, '#ffe38a', 1.4 + stage * .3);
  sparks(B, t.x, t.y, 8, '#ff7a3a', 1.2);
  SFX.play('clash');
  addHamon(B, b, 3 + stage);
  if (cfg.flurry) {
    for (let i = 1; i <= cfg.flurry; i++) {
      schedule(B, .1 * i, () => {
        if (b.dead || !t || t.dead || B.over) return;
        dealDamage(B, t, 6 + stage * 3, b, { defPierce: .1 });
        const d2 = norm(t.x - b.x, t.y - b.y);
        pushBall(t, d2.x, d2.y, 240 * S);
        addFx(B, { t: 'bdimpact', x: t.x, y: t.y, ang: Math.atan2(t.y - b.y, t.x - b.x), life: .22, dur: .22, color: '#ffe38a', style: 'hamon', dmg: 8 });
        sparks(B, t.x, t.y, 6, '#fff', 1.1);
        B.hitStop = Math.max(B.hitStop, .03);
        SFX.play('bdhit2');
      });
    }
  }
  if (cfg.shock) {
    schedule(B, .05, () => {
      if (b.dead) return;
      hamonShockwave(B, b, t.x, t.y, cfg.shockR * S, cfg.shock, 420 + stage * 220, stage >= 3 ? '#ffb03a' : '#ffe38a', null);
    });
  }
}

function hamonShockwave(B, owner, cx, cy, R, dmg, knock, color, skip) {
  const S = GS.S;
  addFx(B, { t: 'shockwave', x: cx, y: cy, r: R, life: .6, dur: .6, color: color || '#ffe38a' });
  addFx(B, { t: 'ring', x: cx, y: cy, r: R * .2, r2: R * 1.5, life: .55, dur: .55, color: color || '#ffe38a', w: 6 * S });
  sparks(B, cx, cy, 18, color || '#ffe38a', 1.8);
  B.shake = Math.max(B.shake, 13 * S);
  for (const e of enemiesOf(B, owner)) {
    if (e === skip) continue;
    if (dist(e.x, e.y, cx, cy) > R + e.r) continue;
    dealDamage(B, e, dmg, owner, { defPierce: .2 });
    const n = norm(e.x - cx, e.y - cy);
    pushBall(e, n.x, n.y, knock * S);
  }
  SFX.play('heavy');
}

/* ---- S1 : 스칼렛 오버드라이브 — 전방 진홍 파문 폭발 (충전 3단계) ---- */
const SCARLET_PUNCH = {
  s: {
    1: { dmg: 22, r: 150, half: .72, knock: 420, pierce: .10, guardMul: 1.8, lunge: 120, burnDur: 2.4, burnDmg: 3 },
    2: { dmg: 28, r: 180, half: .84, knock: 520, pierce: .18, guardMul: 2.2, lunge: 150, burnDur: 3.0, burnDmg: 4 },
    3: { dmg: 36, r: 210, half: .96, knock: 640, pierce: .30, guardMul: 2.9, lunge: 180, burnDur: 3.4, burnDmg: 5, crush: true }
  }
};

/* ---- S1 : 스칼렛 오버드라이브 ----
   클립(2.63초) 타임라인:
     0.00 외침 "스칼렛 오버드라이브!" · 몸에 파문이 감긴다
     0.30 "두샤아" 첫 타격 — 진홍빛 파문 폭발 (클립의 가장 큰 타격음과 일치)
     1.25 / 2.05 이어지는 참격 잔향 */
function scarletOverdrive(B, b, o) {
  const S = GS.S;
  b.charge = null;
  const stage = clamp((o && o.stage) || 1, 1, 3);
  const cfg = SCARLET_PUNCH.s[stage];
  const a = aimOf(b), ang = Math.atan2(a.y, a.x);
  const R = cfg.r * S;
  b.face = ang;
  b.castFlash = Math.max(b.castFlash, .3 + stage * .1);
  b.vx += a.x * cfg.lunge * S; b.vy += a.y * cfg.lunge * S;
  VOICE.play('s1');

  /* 0.00 — 파문이 몸에 감긴다 (외침과 동시) */
  addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * (1.5 + stage * .5), life: .34, dur: .34, color: '#ff5a3a' });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 1.9, life: .26, dur: .26, color: '#ffb03a', w: 2.6 * S });
  sparks(B, b.x, b.y, 8 + stage * 3, '#ff9a3a', 1.1);

  /* 0.30 — 클립의 첫 타격음에 맞춰 폭발 */
  schedule(B, .30, () => {
    if (b.dead || B.over || !B.started) return;
    scarletBurst(B, b, stage, cfg, a, ang, R);
  });
  /* 1.25 / 2.05 — 잔여 참격 (클립의 이어지는 타격음) */
  [1.25, 2.05].forEach((d, i) => schedule(B, d, () => {
    if (b.dead || B.over) return;
    const cx = b.x + a.x * R * .45, cy = b.y + a.y * R * .45;
    addFx(B, { t: 'grandslash', x: cx, y: cy, ang: ang + (i ? -.42 : .38), len: R * .85, life: .3, dur: .3, color: '#ff7a3a', thick: .9 });
    addFx(B, { t: 'ring', x: cx, y: cy, r: b.r * .5, r2: R * .9, life: .28, dur: .28, color: '#ffb03a', w: 2.2 * S });
    sparks(B, cx, cy, 6 + stage * 2, '#ff9a3a', 1.05);
    SFX.play('slash');
  }));
}

/* 0.30초 — 진홍빛 파문 폭발과 피해 */
function scarletBurst(B, b, stage, cfg, a, ang, R) {
  const S = GS.S;
  addFx(B, { t: 'shockwave', x: b.x + a.x * b.r, y: b.y + a.y * b.r, r: R * .92, life: .5, dur: .5, color: '#ff5a3a' });
  addFx(B, { t: 'grandslash', x: b.x + a.x * R * .42, y: b.y + a.y * R * .42, ang, len: R * 1.05, life: .38, dur: .38, color: '#ff7a3a', thick: 1.2 });
  addFx(B, { t: 'ring', x: b.x + a.x * b.r * .5, y: b.y + a.y * b.r * .5, r: b.r * .7, r2: R * 1.35, life: .5, dur: .5, color: stage >= 3 ? '#ffb03a' : '#ff8a5a', w: (3 + stage) * S });
  sparks(B, b.x + a.x * R * .5, b.y + a.y * R * .5, 10 + stage * 6, '#ffb03a', 1.3 + stage * .25);
  sparks(B, b.x + a.x * R * .5, b.y + a.y * R * .5, 6 + stage * 3, '#ff5a3a', 1.1);
  B.flash = Math.max(B.flash, .12 + stage * .05); B.flashColor = '#ff7a3a';
  B.shake = Math.max(B.shake, (7 + stage * 4) * S);
  B.hitStop = Math.max(B.hitStop, .05 + stage * .015);

  let hit = 0;
  for (const t of enemiesOf(B, b)) {
    const d = dist(b.x, b.y, t.x, t.y);
    if (d > R + t.r) continue;
    if (Math.abs(angDiff(Math.atan2(t.y - b.y, t.x - b.x), ang)) > cfg.half) continue;
    dealDamage(B, t, cfg.dmg, b, { defPierce: cfg.pierce, guardMul: cfg.guardMul, breakGuard: !!cfg.crush && !!t.guard });
    hit++;
    if (t.dead) continue;
    /* 화상 지속 피해 */
    t.dot = { t: cfg.burnDur, tick: .5, dmg: cfg.burnDmg, src: b, burn: true };
    addFx(B, { t: 'burnmark', x: t.x, y: t.y, r: t.r, life: .55, dur: .55, color: '#ff7a3a' });
    sparks(B, t.x, t.y, 10 + stage * 4, '#ff9a3a', 1.2);
    const n = norm(t.x - b.x, t.y - b.y);
    pushBall(t, n.x, n.y, cfg.knock * S);
    if (B.nums.length < 18) B.nums.push({ x: t.x + rnd(-12, 12), y: t.y - t.r - 6, vx: 0, vy: -46, life: .85, max: .85, text: '화상', color: '#ffa04a', size: 12 });
  }
  if (hit) {
    SFX.play('heavy');
    /* 스칼렛 오버드라이브 명중 — 3단(최대 충전)은 큰 "팡", 1·2단은 짧은 "팡" */
    BANGVOICE.play(stage >= 3 ? 'bang3' : 'bang12');
  }
  SFX.play('hamon');
  if (b.isPlayer) callout(B, '스칼렛 오버드라이브', '#ff7a3a', stage >= 2 ? stage + '단' : '');
}

/* ============================================================
   S3 (각성 전 3번 자리) : 선도 파문 오버 드라이브
   사용자가 보낸 실제 애니 클립(3.74초)의 소리·화면에 그대로 맞춘다:
     0.00  “선도 파문 오버 드라이브!!” — 파문이 황금 소용돌이로 감긴다
     0.30  주먹을 내지른다 (클립의 소용돌이가 붉게 타오르는 장면)
     0.35  “팡!!” — 주먹이 터지며 황금 파문 충격파 · 피해 30 · 벽꿍 · 화상
     3.10  클립 마지막의 파문 주먹 클로즈업 — 손등에 황금 고리가 맺힌다
   음원 위치(VOICE.time)를 그대로 재서 맞추고, 음소거면 경과 시간으로 같은 시각을 지킨다.
   ============================================================ */
const JON_S3 = {
  skip: .024,            /* 음원 앞 디코더 프라이밍 무음 */
  thrust: .30,           /* 주먹이 나가는 시각 */
  hit: .35,              /* “팡!!” — 여기서 터진다 */
  fist: 3.10,            /* 클립 마지막 주먹 클로즈업 */
  dmg: 49, radius: 170, knock: 1080,      /* 한 방 피해 — 배율(1.06)을 거쳐 52 */
  /* --- 판정 모양 (조준 표시와 판정이 같은 값을 쓴다) ---
     center : 충격파 중심 = 몸 중심에서 바라보는 방향으로 r * center
     half   : 앞 132°(±1.15rad) 부채꼴 — 이 각도 밖은 맞지 않는다
     lunge  : 0.30초 주먹이 나갈 때 앞으로 밀치는 힘(속도). 0.35초 “팡!!”까지
              남는 거리만큼 중심이 더 앞으로 간다 */
  center: 1.1, half: 1.15, lunge: 460,
  burn: { dur: 2.6, tick: .55, dmg: 4 }
};

/* 조준 표시용 — 0.35초 “팡!!”이 터질 그 자리(중심)를 미리 계산한다.
   판정(s3Pang)은 그 순간의 실제 몸 위치로 중심을 잡고, 표시는 이 함수의 예상
   위치를 쓴다. 같은 center·lunge 값을 쓰므로 둘이 어긋나지 않는다. */
function jonS3AimCenter(b, ang) {
  const S = GS.S;
  const dt = Math.max(0, JON_S3.hit - JON_S3.thrust);
  const travel = (JON_S3.lunge * S / DRAG) * (1 - Math.exp(-DRAG * dt));
  const d = b.r * JON_S3.center + travel;
  return { x: b.x + Math.cos(ang) * d, y: b.y + Math.sin(ang) * d, d, travel };
}

function sendoOverdrive(B, b) {
  const S = GS.S, a = aimOf(b), ang = Math.atan2(a.y, a.x);
  b.face = ang;
  b.castFlash = Math.max(b.castFlash, .34);
  if (b.guard) lowerGuard(b);
  VOICE.play('s3');                       /* 0ms — 외침과 소용돌이가 같이 시작 */
  b.jonS3 = { el: 0, step: 0, spin: 0, ang, dir: { x: a.x, y: a.y } };
  /* 0.00 — 황금 파문이 몸을 감고 소용돌이가 돌기 시작한다 */
  addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 2.6, life: .55, dur: .55, color: '#ffd23f' });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 3.0, life: .34, dur: .34, color: '#ffe38a', w: 3.2 * S });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * 1.1, r2: b.r * 2.2, life: .28, dur: .28, color: '#fff6cf', w: 2.2 * S });
  sparks(B, b.x, b.y, 16, '#ffe38a', 1.5);
  B.shake = Math.max(B.shake, 4 * S);
  SFX.play('buff');
}

/* 진행 — 음원 위치를 그대로 재서 0.30 · 0.35 · 3.10초를 맞춘다 */
function updateJonS3(B, dt) {
  for (const b of B.balls) {
    const st = b.jonS3;
    if (!st) continue;
    if (b.dead || B.over) {                /* 죽거나 라운드가 끝나면 깔끔히 취소 */
      if (b.char.id === 'jonathan') VOICE.stop('s3', 90);
      b.jonS3 = null;
      continue;
    }
    st.el += dt;
    const at = VOICE.isPlaying('s3') ? VOICE.time('s3') : -1;
    const t = at >= 0 ? at : st.el + JON_S3.skip;
    /* 주먹이 나가기 전까지 — 클립처럼 황금 고리가 계속 돈다 */
    if (st.step === 0 && t < JON_S3.thrust) {
      st.spin -= dt;
      if (st.spin <= 0) {
        st.spin = .07;
        const S = GS.S, rr = b.r * rnd(1.0, 1.75), aa = rnd(0, TAU);
        addFx(B, { t: 'ring', x: b.x + Math.cos(aa) * rr, y: b.y + Math.sin(aa) * rr, r: b.r * 1.5, r2: b.r * 2.8,
          life: .2, dur: .2, color: Math.random() < .35 ? '#fff6cf' : '#ffd23f', w: 2.2 * S });
        addFx(B, { t: 'hamonmote', x: b.x + rnd(-b.r, b.r), y: b.y + rnd(-b.r, b.r),
          vx: rnd(-40, 40), vy: -rnd(40, 90), life: .4, dur: .4, color: '#ffe38a' });
      }
    }
    if (st.step < 1 && t >= JON_S3.thrust) { st.step = 1; s3Thrust(B, b, st); }
    if (st.step < 2 && t >= JON_S3.hit) { st.step = 2; s3Pang(B, b, st); }
    if (st.step < 3 && t >= JON_S3.fist) { st.step = 3; s3FistTip(B, b, st); }
    if (st.step >= 3 && (!VOICE.isPlaying('s3') || t > JON_S3.fist + .8)) b.jonS3 = null;
  }
}

/* 0.30 — 클립의 소용돌이가 붉게 타오르며 주먹이 나간다 */
function s3Thrust(B, b, st) {
  const S = GS.S, a = st.dir, ang = st.ang, L = 112 * S;
  b.vx += a.x * JON_S3.lunge * S; b.vy += a.y * JON_S3.lunge * S;
  const tx = b.x + Math.cos(ang) * L, ty = b.y + Math.sin(ang) * L;
  addFx(B, { t: 'aura', x: tx, y: ty, r: 46 * S, life: .26, dur: .26, color: '#ff7a3a' });
  addFx(B, { t: 'ring', x: tx, y: ty, r: b.r * .4, r2: b.r * 2.4, life: .22, dur: .22, color: '#ffb03a', w: 2.6 * S });
  addFx(B, { t: 'fist', x: b.x, y: b.y, ang, len: L, sr: b.r, step: 4, fin: 1, hamon: 1, life: .3, dur: .3, color: '#ffe38a' });
  sparks(B, tx, ty, 12, '#ffe38a', 1.4);
  B.shake = Math.max(B.shake, 6 * S);
}

/* 0.35 — “팡!!” 황금 파문 충격파 · 피해 30 · 벽꿍 · 화상 */
function s3Pang(B, b, st) {
  const S = GS.S, a = st.dir, ang = st.ang;
  const cx = b.x + a.x * b.r * JON_S3.center, cy = b.y + a.y * b.r * JON_S3.center;
  const R = JON_S3.radius * S;
  addFx(B, { t: 'shockwave', x: cx, y: cy, r: R * .95, life: .55, dur: .55, color: '#ffb03a' });
  addFx(B, { t: 'ring', x: cx, y: cy, r: b.r * .8, r2: R * 1.45, life: .55, dur: .55, color: '#ffe38a', w: 7 * S });
  addFx(B, { t: 'ring', x: cx, y: cy, r: b.r * .5, r2: R * .95, life: .34, dur: .34, color: '#fff6cf', w: 3.6 * S });
  addFx(B, { t: 'impact', x: cx, y: cy, r: b.r * 1.3, life: .32, dur: .32, color: '#ffe38a' });
  addFx(B, { t: 'aura', x: cx, y: cy, r: 68 * S, life: .3, dur: .3, color: '#ffd23f' });
  sparks(B, cx, cy, 30, '#ffe38a', 2.2);
  sparks(B, cx, cy, 14, '#fff6cf', 1.7);
  B.flash = Math.max(B.flash, .22); B.flashColor = '#fff3c4';
  B.shake = Math.max(B.shake, 16 * S);
  B.hitStop = Math.max(B.hitStop, .09);
  if (B.nums.length < 16) B.nums.push({ x: cx, y: cy - b.r - 18, vx: 0, vy: -56, life: 1.0, max: 1.0, text: '팡!!', color: '#ffe38a', size: 22 });
  let hit = 0;
  for (const t of enemiesOf(B, b)) {
    if (t.dead) continue;
    if (dist(cx, cy, t.x, t.y) > R + t.r) continue;
    if (Math.abs(angDiff(Math.atan2(t.y - cy, t.x - cx), ang)) > JON_S3.half) continue;
    dealDamage(B, t, JON_S3.dmg, b, { defPierce: .3, stun: .18 });
    hit++;
    if (t.dead) continue;
    /* 파문 화상 */
    t.dot = { t: JON_S3.burn.dur, tick: JON_S3.burn.tick, dmg: JON_S3.burn.dmg, src: b, hamon: 1, burn: true };
    addFx(B, { t: 'burnmark', x: t.x, y: t.y, r: t.r, life: .55, dur: .55, color: '#ffb03a' });
    const n = norm(t.x - cx || a.x, t.y - cy || a.y);
    /* 무거운 넉백 — 벽에 닿으면 벽꿍까지 이어진다 */
    pushBall(t, n.x, n.y, JON_S3.knock * S);
    t.knockT = Math.max(t.knockT || 0, 1.1);
    t.knockSpd = Math.max(t.knockSpd || 0, JON_S3.knock * S);
    sparks(B, t.x, t.y, 8, '#ffb03a', 1.3);
  }
  if (hit) {
    SFX.play('impact');
    SFX.play('heavy');
  } else SFX.play('whiff');
  if (b.isPlayer) callout(B, '팡!!', '#ffe38a', hit ? '선도 파문 오버 드라이브' : '빗나갔다!');
}

/* 3.10 — 클립 마지막의 파문 주먹: 손등에 황금 고리가 맺힌다 */
function s3FistTip(B, b, st) {
  const S = GS.S, ang = st.ang;
  const fx = b.x + Math.cos(ang) * b.r * 1.15, fy = b.y + Math.sin(ang) * b.r * 1.15;
  addFx(B, { t: 'ring', x: fx, y: fy, r: b.r * .45, r2: b.r * 2.1, life: .5, dur: .5, color: '#ffe38a', w: 3 * S });
  addFx(B, { t: 'ring', x: fx, y: fy, r: b.r * .3, r2: b.r * 1.2, life: .3, dur: .3, color: '#fff6cf', w: 2 * S });
  sparks(B, fx, fy, 8, '#fff6cf', 1.1);
}

/* ---- ULT : 선라이트 옐로우 오버드라이브 ----
   실제 애니 클립(16.24초)의 소리·화면에 그대로 맞춘다:
     0.00  발동 · 벽튕김 돌진 (클립 도입부의 화염/폭발)
     ~0.6  붙잡기 → 3단 만화 컷인 페이지가 화면을 덮는다
     0.15+ 하트(ハート) 패널 — "떨린다, 하트!"
     3.05  히트(ヒート) 패널 — "불타버릴 만큼 히트!"
     7.65  비트(ビート) 패널 — "새긴다, 비트!"
     9.95  페이지가 걷히며 "선라이트 옐로우 오버드라이브!!"
    10.00  35연격 시작 (클립의 주먹 연타 10.0~15.2초)
    15.20  마무리 일격 → 적이 벽으로 날아가 벽꿍
    16.10  연출 종료 */
const ULT_DASH = { sp: 1330, dur: .55 };   // 조준 미리보기와 실제 돌진 거리가 같아야 한다

/* 체페리 궁극기(각성 S3) — 사용자가 보낸 게임 클립 13.66초 전체.
   예전엔 앞 5.95초(디오와 주고받는 대사)를 잘라 냈지만, 사용자가 “대사도 내가 준 영상에
   일부분만 나와”라고 해서 대사까지 전부 살렸다.
     0.15  “팍!” 첫 주먹 — 잡은 적을 놓지 않고 파문으로 묶어 둔다 (날아가지 않는다)
     0.15~10.45  연타 없음. 클립에서 뽑은 만화 칸(컷신)이 차례로 꽂히며 음성만 흐른다
     6.10  「공포」를 내 것으로… → 파문을 모은다
    10.45  “오버 드라이브!” 외침 — 화면이 갈라지고 주먹 한 방에 극딜 + 멀리 날리기 + 벽꿍
    13.60  카메라 복귀 */
const ZEP_ULT_SYNC = { flurryAt: .15, finAt: 10.45, endAt: 13.60, gap: .30, offset: .01, uiOffAt: 10.92 };

/* 컷신 칸 — 전체 클립에서 뽑은 여섯 장면(① 갈라지는 만화 페이지 ② 「공포」를… 얼굴
   ③ 파문을 모으는 얼굴 ④ 황금 파문 전신 ⑤ 선라이트 옐로우 — 주먹 ⑥ 명치에 박히는 주먹)을
   음성 시각에 맞춰 꽂는다. 마지막 칸(impact)만 10.45초 “오버 드라이브!” 순간에 짧게 터지고 걷힌다. */
const ZEP_CINE = {
  cuts: [
    { t: 0.10, img: 0, cap: '「용기」란 과연 무엇일까!', kata: 'ドン',  rot: -.055, aps: 1.72, dy: -.01 },
    { t: 3.10, img: 1, cap: '「공포」를 내 것으로 삼하라는 뜻일세!', kata: 'ゴゴゴ', rot: .045, aps: 1.72, dy: -.01 },
    { t: 6.10, img: 2, cap: '크으으으으으!!', kata: 'ズズズ', rot: -.040, aps: 1.72, dy: -.01 },
    { t: 7.50, img: 3, cap: '태양의 파문!', kata: 'ゴォォ', rot: .030, aps: 1.72, dy: -.01 },
    { t: 9.75, img: 4, cap: '선라이트 옐로우…', kata: 'ズバッ', rot: -.030, aps: 1.72, dy: -.01 },
    { t: 10.45, img: 5, cap: '오버 드라이브!!', kata: '빡!!', rot: -.020, impact: true, until: ZEP_ULT_SYNC.uiOffAt }
  ]
};

const ULT_SYNC = {
  pageHit: [0.15, 3.05, 7.65],   // 하트 · 히트 · 비트 패널이 꽂히는 음성 시각
  pageWord: ['ハート', 'ヒート', 'ビート'],
  /* 클립에 실제로 깔린 대사 자막의 시각 — 컷인 배너 글씨가 이 시간표를 따라 바뀐다 */
  caps: [
    { t: 0.00, text: '떨린다, 하트!' },
    { t: 3.05, text: '불타버릴 만큼 히트!' },
    { t: 5.60, text: '오오오오오!!' },
    { t: 7.65, text: '새긴다, 혈액의 비트!' },
    { t: 9.95, text: '선라이트 옐로우 오버드라이브!!' },
    { t: 15.20, fin: true, text: '이걸로… 끝이다!' }
  ],
  dashGrace: .20,                // 돌진이 끝난 뒤 이 시간 안이면 남은 접촉을 인정한다
  closeAt: 9.95,                 // 만화 페이지가 걷히는 시각
  flurryAt: 10.00,               // 첫 타 (클립: "선라이트 옐로우 오버드라이브!!")
  hits: 35,                      // 연격 수 (10-data.js 의 ult.hits 와 같게)
  finAt: 15.20,                  // 마무리 일격
  endAt: 16.10,                  // 카메라 복귀
  clip: 16.24                    // 음성 클립 길이
};
const ultNow = b => (b && b.ultT0
  ? (((GS.freeze && GS.freezeAt != null) ? GS.freezeAt : performance.now()) - b.ultT0) / 1000
  : 0);

/* 디오 무다무다 러시 음원 시간표 — gap 간격으로 12연타, finAt 마무리, endAt 카메라 복귀
   offset 만큼 건너뛰고 재생하므로 타격·마무리 시각도 그만큼 당긴다 */
const DIO_ULT_SYNC = { gap: .14, finAt: 1.638, endAt: 1.808, offset: .042, dur: 1.808, warm: .12 };

/* ============================================================
   디오 각성 3번 — 「인간의 노력엔 한계가 있다」 컷신 → 무다무다 연타
   사용자가 보낸 19초 애니 영상 한 편과 컷신 사진 세 장으로 만든다
   (그림은 50-render.js 의 drawDioCine, 소리는 assets/vo/dio_aw_s3.m4a).
     0.00  죠나단이 주먹을 세우고 디오를 노려본다            (사진 ①)
     6.55  「아무리 발버둥 쳐도 인간의 노력엔 한계가 있다」   (사진 ②)
    10.68  「파문법의 수행 노력 따윈」                        (사진 ③)
    13.85  「무다 무다 무다 무다!」 — 컷신을 걷고 무다무다 연타로 넘어간다
    18.30  마무리 일격(크게 날려 벽꿍) · 19.00 카메라 복귀
   컷신 사진은 양옆 레터박스만 잘라 16:9 로 맞춰 두어 자막이 잘리지 않는다.
   ============================================================ */
const DIO_AWS3 = {
  panels: [0, 6.55, 10.68],   /* 사진 ①·②·③ 이 바뀌는 시각 */
  mudaAt: 13.85,              /* «무다무다!» 시작 — 여기서 컷신을 걷는다 */
  finAt: 18.30,               /* 마무리 일격 */
  endAt: 19.00,               /* 카메라 복귀 (음원 길이) */
  /* #6209 — 두 번째부터는 컷신 없이 «무다무다»(14.00~19.00)만 5.00초짜리로 틀고
     그 소리 위에서 같은 24연타를 처음부터 다시 센다 */
  shortStart: 14.00,          /* 짧은 음원이 시작되는 원본 시각 */
  shortFinAt: 4.30,           /* 18.30 - 14.00 */
  shortEndAt: 5.00,           /* 19.00 - 14.00 */
  hits: 24, hitDmg: 3,        /* 컷신 뒤 무다무다 연타 — 24타 × 3 + 마무리 36 */
  gap: .175
};

/* 컷신 시계 — 소리가 흐르는 동안에는 음원 위치를 믿는다 (그림과 소리가 어긋나지 않는다) */
function dioCineNow(B) {
  const C = B && B.dioCine;
  if (!C) return 0;
  const el = Math.max(0, (performance.now() - C.t0) / 1000);
  let at = -1;
  if (DIOCINEVOICE.isPlaying('aw3')) at = DIOCINEVOICE.time('aw3');
  if (at >= 0 && Math.abs(at - el) < 1.2) return at;
  return el;
}

/* 0 죠나단 → 1 인간의 한계 → 2 노력 따윈 (사진 순서 그대로) */
function dioCineStage(at) {
  const P = DIO_AWS3.panels;
  return at >= P[2] ? 2 : at >= P[1] ? 1 : 0;
}

function dioCineUI(on) {
  try { document.body.classList.toggle('dio-cine', !!on); } catch (e) {}
}

/* 각성한 디오의 궁극기가 상대를 붙잡은 순간 — 컷신을 켠다 */
function dioCineStart(B, a, v) {
  const S = GS.S;
  B.dioCine = { a, v, t0: performance.now(), stage: 0 };
  dioCineUI(true);
  a.ultT0 = performance.now();          /* 비트다운 시계를 컷신 시작에 맞춘다 */
  DIOCINEVOICE.play('aw3');
  B.flash = Math.max(B.flash, .30); B.flashColor = '#ffd7f0';
  B.shake = Math.max(B.shake, 13 * S);
  B.bubbles.length = 0;
  /* 방금 뜬 콜아웃(「각성!!」 같은 것)이 만화 칸 위로 비치지 않게 지운다 */
  if (B.calls) B.calls.length = 0;
  /* 컷신 위로 지난 안내 띠(「각성!!」 같은 것)가 겹치지 않게 비운다 */
  try { if (typeof UI !== 'undefined' && UI.banner) UI.banner('', 1); } catch (e) {}
  try { if (typeof UI !== 'undefined' && UI.el && UI.el.hint) UI.el.hint.classList.remove('on'); } catch (e) {}
  SFX.play('bdstart');
}

/* 매 프레임 — 소리 시각에 맞춰 칸을 넘긴다 */
function updateDioCine(B) {
  const C = B && B.dioCine;
  if (!C) return;
  const a = C.a, S = GS.S;
  if (!a || a.dead || B.over) { B.dioCine = null; dioCineUI(false); DIOCINEVOICE.stopAll(); return; }
  const at = dioCineNow(B);

  const st = dioCineStage(at);
  if (st > C.stage) {
    C.stage = st;
    /* 사진이 넘어갈 때 — 종이가 꽂히는 느낌의 섬광과 흔들림 */
    B.flash = Math.max(B.flash, .22); B.flashColor = '#ffffff';
    B.shake = Math.max(B.shake, (st === 2 ? 13 : 9) * S);
    SFX.play(st === 2 ? 'impact' : 'bdhit2');
  }

  /* «무다무다!» 가 터지는 순간 — 컷신을 걷고 연타로 넘긴다 (소리는 그대로 이어진다) */
  if (at >= DIO_AWS3.mudaAt) {
    B.dioCine = null;
    dioCineUI(false);
    B.flash = Math.max(B.flash, .20); B.flashColor = '#ffd7f0';
    B.shake = Math.max(B.shake, 12 * S);
  }
}

/* 컷인 배너 글씨 — 음성 클립의 대사 자막 시간표를 따라간다 */
function ultCaptionFor(a, bd) {
  const cfg = a.char.ult;
  if (bd && bd.sync) {
    const at = ultNow(a);
    let txt = null;
    for (const k of (bd.sync.caps || ULT_SYNC.caps)) {
      if (at >= k.t) txt = k.fin ? (((a.char.lines || {}).fin) || k.text) : k.text;
    }
    if (txt) return txt;
  }
  return cfg.cry || cfg.name;
}

/* 발동 즉시 조준 방향 근처의 적에게 살짝 붙여 준다.
   조준 미리보기도 같은 함수를 쓰므로 화면의 궤적과 실제 돌진이 어긋나지 않는다. */
function ultAimSnap(B, b, dir) {
  const S = GS.S;
  const base = dir ? norm(dir.x, dir.y) : aimOf(b);
  const ang = Math.atan2(base.y, base.x);
  let best = null, bs = Infinity;
  for (const o of enemiesOf(B, b)) {
    const d = dist(b.x, b.y, o.x, o.y);
    if (d > 1000 * S) continue;
    const da = Math.abs(angDiff(Math.atan2(o.y - b.y, o.x - b.x), ang));
    if (da > 1.25) continue;                 // 조준에서 ±72° 안쪽만
    const sc = d + da * 260 * S;
    if (sc < bs) { bs = sc; best = o; }
  }
  if (!best) return { x: base.x, y: base.y };
  const n = norm(best.x - b.x, best.y - b.y);
  return { x: n.x, y: n.y };
}
function homeUltAim(B, b) {
  const n = ultAimSnap(B, b, aimOf(b));
  b.aim = { x: n.x, y: n.y };
  b.face = Math.atan2(n.y, n.x);
}

function sunlightOverdrive(B, b) {
  /* 다른 비트다운 연출 중에는 발동하지 않는다 — castSkill 이 쿨다운을 돌려준다 */
  if (B.bd) return false;
  const S = GS.S;
  b.charge = null;
  /* 진행 중이던 일반 돌진(스칼렛 오버드라이브 등)은 ULT 돌진으로 덮어쓴다.
     예전에는 여기서 그냥 return 해서 쿨다운만 날아갔다. */
  b.dash = null; b.bdSeek = null; b.orbit = null;
  b.ultT0 = performance.now();
  b.ultPhase = 'dash';
  b.castFlash = .7;
  b.invulnT = Math.max(b.invulnT, 1.2);
  VOICE.play(awkCineDone(b, 'ult') ? 'ults' : 'ult');   /* 두 번째부터는 «선라이트 옐로우 오버 드라이브!» 외침만 (#6117) */
  homeUltAim(B, b);
  const a = aimOf(b);
  b.face = Math.atan2(a.y, a.x);
  b.vx = a.x * ULT_DASH.sp * S; b.vy = a.y * ULT_DASH.sp * S;
  b.dash = { t: ULT_DASH.dur, dmg: 38, hit: {}, knock: 900 * S, pierce: .4, hamonStage: 3, ult: true };
  addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 2.6, life: .5, dur: .5, color: '#ffe38a' });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: b.r * 4.4, life: .55, dur: .55, color: '#ffe38a', w: 5 * S });
  sparks(B, b.x, b.y, 26, '#ffe38a', 1.9);
  B.flash = Math.max(B.flash, .2); B.flashColor = '#fff6cf';
  B.shake = Math.max(B.shake, 12 * S);
  SFX.play('bdstart');
  if (b.isPlayer) callout(B, 'SUNLIGHT YELLOW OVERDRIVE!', '#ffe38a', '벽튕김 돌진');
  return true;
}

/* ULT 돌진이 적과 닿았을 때 — 돌진 판정(dashCheck)과 몸 충돌(ballCollide)이
   같은 결과를 내도록 한 곳으로 모은다. 예지 반격만은 그대로 통한다. */
function ultLatchContact(B, b, t) {
  if (!b || !t || b.dead || t.dead) return false;
  if (!B.started || B.over || B.bd) return false;
  /* 😭 거대 죠셉은 잡아 던질 수 없다 — 큰 피해만 주고 궁극기 돌진은 지나간다 (#7460) */
  if (t.isViewJos) {
    if (b.dash) b.dash.hit[t.id] = 1;
    dealDamage(B, t, 34, b, { defPierce: .2, tag: 'ult' });
    B.hitStop = Math.max(B.hitStop, .06);
    SFX.play('heavy');
    return false;
  }
  if (t.reflectT > 0) {
    const n = norm(b.x - t.x, b.y - t.y);
    foresightCounter(B, t, b, n.x, n.y);
    return false;
  }
  if (b.dash) b.dash.hit[t.id] = 1;
  /* 가드 중이어도 잡는다 — 가드를 부수고 연격으로 들어간다 */
  if (t.guard && !t.dead) {
    guardBroken(B, t, { crush: true });
    addFx(B, { t: 'guardcrush', x: t.x, y: t.y, r: t.r * 1.15, life: .8, dur: .8, color: '#ffe9a8' });
    if (B.nums.length < 18) B.nums.push({ x: t.x, y: t.y - t.r - 18, vx: 0, vy: -58, life: .9, max: .9, text: '가드 브레이크!', color: '#ffe9a8', size: 14 });
  }
  sunlightLatch(B, b, t);
  return true;
}

function abortUlt(B, b) {
  if (!b) return;
  b.ultPhase = null; b.ultWind = false; b.bdLock = false; b.ultT0 = 0;
  VOICE.stop('ult');
  if (B.ultPage && B.ultPage.b === b) { B.ultPage = null; ultPageUI(false); }
  if (typeof UI !== 'undefined' && UI.el && UI.el.dpPanel) UI.el.dpPanel.classList.remove('cine');
}

/* 궁극기 3단 만화 페이지 동안 조작부를 가린다 */
function ultPageUI(on) {
  try {
    const hud = document.getElementById('hud');
    if (hud) hud.classList.toggle('page-cine', !!on);
  } catch (e) {}
}

/* 매 프레임(히트스톱·컷인 중에도) 음성 시간을 기준으로 ULT 단계를 넘긴다 */
function updateUltSeq(B) {
  for (const b of B.balls) {
    if (!b.ultPhase) continue;
    if (b.dead || B.over) { abortUlt(B, b); continue; }
    const t = ultNow(b);

    if (b.ultPhase === 'dash') {
      if (B.bd) { b.ultPhase = 'cine'; continue; }
      /* 돌진이 끝난 직후 아주 잠깐은 근접 접촉을 인정한다
         (벽튕김·프레임 드랍으로 마지막 한 걸음이 잘린 경우 구제) */
      if (!b.dash && t <= ULT_DASH.dur + ULT_SYNC.dashGrace && B.started && !B.over) {
        for (const o of enemiesOf(B, b)) {
          if (o.dead) continue;
          if (dist(b.x, b.y, o.x, o.y) <= b.r + o.r + 10 * GS.S) { if (ultLatchContact(B, b, o)) break; }
        }
        if (b.ultPhase !== 'dash') continue;                  // 방금 붙잡았다
      }
      if (!b.dash && t >= ULT_DASH.dur + .3) abortUlt(B, b);   // 빗나감 — 음성도 멈춘다
      continue;
    }

    if (b.ultPhase === 'cine') {
      const pg = B.ultPage;
      if (pg && pg.b === b) {
        /* 패널이 꽂히는 순간의 충격 */
        for (let i = pg.hits || 0; i < 3; i++) {
          const t0 = Math.max(ULT_SYNC.pageHit[i], pg.shownAt + (i ? 0 : .06));
          if (t >= t0) {
            pg.hits = i + 1;
            B.shake = Math.max(B.shake, (i === 0 ? 15 : 11) * GS.S);
            B.flash = Math.max(B.flash, i === 2 ? .16 : .09); B.flashColor = '#fff6cf';
            SFX.play(i === 2 ? 'heavy' : 'impact');
          } else break;
        }
      }
      if (t >= ULT_SYNC.closeAt) {
        b.ultPhase = 'bd';
        B.shake = Math.max(B.shake, 13 * GS.S);
        B.flash = Math.max(B.flash, .2); B.flashColor = '#fff6cf';
        if (b.isPlayer) callout(B, '선라이트 옐로우 오버드라이브!!', '#ffe38a', '');
      }
      continue;
    }

    if (b.ultPhase === 'bd' && !B.bd) {
      b.ultPhase = null; b.ultT0 = 0;
      VOICE.stop('ult');
    }
  }
}

/* 돌진이 적과 닿는 순간 — 붙잡기 → (이미 컷인이 끝난 상태) → 음성 시간에 맞춘 연격 */
function sunlightLatch(B, b, t) {
  const S = GS.S;
  b.dash = null; b.vx *= .12; b.vy *= .12;
  b.bdSeek = null;
  b.ultPhase = 'cine';
  t.dash = null; t.orbit = null; t.bdSeek = null;
  t.vx = 0; t.vy = 0;
  B.hitStop = Math.max(B.hitStop, .12);
  B.shake = Math.max(B.shake, 15 * S);
  B.flash = Math.max(B.flash, .3); B.flashColor = '#fff6cf';
  sparks(B, t.x, t.y, 28, '#ffe38a', 2.0);
  sparks(B, t.x, t.y, 12, '#ff7a3a', 1.4);
  addFx(B, { t: 'impact', x: t.x, y: t.y, r: t.r, life: .3, dur: .3, color: '#ffe38a' });
  addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .7, r2: t.r * 3.8, life: .45, dur: .45, color: '#ffe38a', w: 5 * S });
  SFX.play('bdgrab');
  B.bubbles.length = 0;
  if (typeof UI !== 'undefined' && UI.el && UI.el.dpPanel) UI.el.dpPanel.classList.add('cine');
  beginBeatdown(B, b, t);
  if (B.bd) {
    if (awkCineDone(b, 'ult')) {
      /* 두 번째부터 — 3단 만화 컷신(하트·히트·비트)을 건너뛰고 곧 35연격으로 (#5648) */
      B.bd.sync = { t0: b.ultT0, flurryAt: 0, finAt: 5.35, endAt: 5.85 };
      b.ultPhase = 'bd';
    } else {
      markAwkCine(b, 'ult');
      /* 클립 시간표 — 10.00초 첫 타, 15.20초 마무리 일격 */
      B.bd.sync = { t0: b.ultT0, flurryAt: ULT_SYNC.flurryAt, finAt: ULT_SYNC.finAt, endAt: ULT_SYNC.endAt };
      /* 3단 만화 컷인 페이지 — 하트/히트/비트 패널이 음성에 맞춰 꽃힌다 */
      B.ultPage = { b, t0: b.ultT0, shownAt: ultNow(b), hits: 0 };
      ultPageUI(true);
    }
    if (typeof UI !== 'undefined' && UI.el) {
      try {
        clearTimeout(UI._ht);
        UI.el.hint.textContent = '';
        UI.el.hint.classList.remove('on');
      } catch (e) {}
    }
  }
}

/* ============================================================
   ZEPPELI — 선라이트 옐로우 오버드라이브
   벽에 튕기며 돌진 → “팍!” 붙잡기 → (영상 컷신 3칸) →
   “오버 드라이브!” 한 방 극딜 → 1500 속도로 날려 벽꿍.
   ============================================================ */
function zeppeliUlt(B, b) {
  if (B.bd) return false;
  const S = GS.S;
  b.charge = null;
  b.dash = null; b.bdSeek = null; b.orbit = null; b.tornado = null;
  b.zepS1 = null; b.zepS2 = null;
  /* 컷신은 붙잡은 뒤에 시작한다 — 돌진 중에는 화면을 가리지 않는다 */
  B.bubbles.length = 0;
  try {
    if (typeof UI !== 'undefined') { UI.banner('', 1); if (UI.el && UI.el.hint) UI.el.hint.classList.remove('on'); }
  } catch (e) {}
  b.castFlash = .7;
  b.invulnT = Math.max(b.invulnT, 1.25);
  homeUltAim(B, b);
  const a = aimOf(b);
  b.face = Math.atan2(a.y, a.x);
  b.vx = a.x * ULT_DASH.sp * S; b.vy = a.y * ULT_DASH.sp * S;
  b.dash = { t: ULT_DASH.dur, dmg: 0, hit: {}, knock: 0, pierce: .4, noHit: true, zeppUlt: true };
  addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 2.6, life: .5, dur: .5, color: '#ffe38a' });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: b.r * 4.6, life: .55, dur: .55, color: '#ffe38a', w: 5 * S });
  sparks(B, b.x, b.y, 28, '#ffe38a', 1.9);
  B.flash = Math.max(B.flash, .2); B.flashColor = '#fff6cf';
  B.shake = Math.max(B.shake, 12 * S);
  SFX.play('bdstart');
  /* 컷신이 곧 이어지므로 큰 콜아웃 없이 외침 말풍선만 남긴다 */
  say(B, b, b.char.ult.cry || '선라이트 옐로우 오버드라이브!!', { pri: PRI.ultCry, dur: 1.7, force: true });
  return true;
}

function zeppLatch(B, b, t) {
  if (!b || !t || b.dead || t.dead) return false;
  if (!B.started || B.over || B.bd) return false;
  /* 😭 거대 죠셉은 붙잡을 수 없다 — 큰 피해만 준다 (#7460) */
  if (t.isViewJos) {
    if (b.dash) b.dash.hit[t.id] = 1;
    dealDamage(B, t, 34, b, { defPierce: .2, tag: 'ult' });
    B.hitStop = Math.max(B.hitStop, .06);
    SFX.play('heavy');
    return false;
  }
  if (t.reflectT > 0) {
    const n = norm(b.x - t.x, b.y - t.y);
    foresightCounter(B, t, b, n.x, n.y);
    return false;
  }
  if (b.dash) b.dash.hit[t.id] = 1;
  b.dash = null; b.vx *= .1; b.vy *= .1;
  t.dash = null; t.orbit = null; t.bdSeek = null; t.tornado = null;
  t.zepS1 = null; t.zepS2 = null;
  t.vx = 0; t.vy = 0;
  t.stun = Math.max(t.stun, 1.3);
  if (t.guard && !t.dead) {
    guardBroken(B, t, { crush: true });
    addFx(B, { t: 'guardcrush', x: t.x, y: t.y, r: t.r * 1.15, life: .8, dur: .8, color: '#ffe9a8' });
    if (B.nums.length < 18) B.nums.push({ x: t.x, y: t.y - t.r - 18, vx: 0, vy: -58, life: .9, max: .9, text: '가드 브레이크!', color: '#ffe9a8', size: 14 });
  }
  B.hitStop = Math.max(B.hitStop, .1);
  B.shake = Math.max(B.shake, 14 * GS.S);
  B.flash = Math.max(B.flash, .2); B.flashColor = '#fff6cf';
  addFx(B, { t: 'impact', x: t.x, y: t.y, r: t.r, life: .3, dur: .3, color: '#ffe38a' });
  sparks(B, t.x, t.y, 22, '#ffe38a', 1.9);
  SFX.play('bdgrab');
  /* 바로 붙잡고 컷신을 시작한다 (돌진 연출에 컷인을 끼워 넣지 않는다) */
  const go = () => {
    if (!b || !t || b.dead || t.dead || !B.started || B.over || B.bd) return;
    beginBeatdown(B, b, t);
    if (B.bd) {
      /* 실제 게임 클립(13.66초 → 5.95초부터 7.7초 사용) 시간표.
         0.15 “팍!” 한 방으로 붙잡아 묶어 둔다 (연타 없음)
         0.15~4.5 클립에서 뽑은 만화 칸(컷신)이 차례로 꽂힌다
         4.50 “오버 드라이브!” 외침 — 여기서 한 방 극딜 + 멀리 날리기(벽꿍)
         7.60 카메라 복귀 */
      b.ultT0 = performance.now();
      B.bd.n = 0;                       /* 연타 없음 — 한 방만 */
      B.bd.gap = ZEP_ULT_SYNC.gap;
      if (awkCineDone(b, 'ult')) {
        /* 두 번째부터 — 13.6초 클립 컷신 없이 “팍!” → 곧 한 방 극딜 (#5648)
           컷신 대신 「선라이트 옐로우 오버 드라이브!」 외침만 짧게 튼다 (3.92초 · #6190) */
        B.bd.sync = { flurryAt: .15, finAt: .75, endAt: 1.2,
                      zep: true, gap: ZEP_ULT_SYNC.gap, caps: [], noBand: true };
        ZEPVOICE.play('ults');
      } else {
        markAwkCine(b, 'ult');
        B.bd.sync = { flurryAt: ZEP_ULT_SYNC.flurryAt, finAt: ZEP_ULT_SYNC.finAt,
                      endAt: ZEP_ULT_SYNC.endAt, zep: true, gap: ZEP_ULT_SYNC.gap,
                      caps: [
                        { t: 0.00, text: '「용기」란 과연 무엇일까!' },
                        { t: 3.10, text: '「공포」를 내 것으로 삼하라는 뜻일세!' },
                        { t: 7.50, text: '태양의 파문!' },
                        { t: 9.75, text: '선라이트 옐로우…' },
                        { t: 10.45, text: '오버 드라이브!!' }
                      ], noBand: true };
        B.zepCine = { b, v: t, t0: b.ultT0 };
        zepCineUI(true);
        ZEPVOICE.play('ult');
      }
    }
    SFX.play('bdstart');
  };
  const wait = B.cutin ? Math.max(.05, B.cutin.t + .04) : 0;
  if (wait > 0) schedule(B, wait, go); else go();
  return true;
}

/* ============================================================
   체페리 컷신 — “팍!” 순간의 한 방(피해 없음)과, 묶어 둔 동안의 파문 결박.
   실제 피해는 4.50초 마무리 한 방에서만 들어간다.
   ============================================================ */
function zepCineUI(on) {
  try { document.body.classList.toggle('zep-cine', !!on); } catch (e) {}
}

function zepGrabHit(B, bd) {
  const v = bd.v, S = GS.S;
  B.hitStop = Math.max(B.hitStop, .06);
  B.shake = Math.max(B.shake, 16 * S);
  B.flash = Math.max(B.flash, .22); B.flashColor = '#fff6cf';
  addFx(B, { t: 'impact', x: v.x, y: v.y, r: v.r * 1.05, life: .26, dur: .26, color: '#ffe38a' });
  addFx(B, { t: 'ring', x: v.x, y: v.y, r: v.r * .5, r2: v.r * 3.2, life: .38, dur: .38, color: '#ffd23f', w: 4 * S });
  sparks(B, v.x, v.y, 18, '#fff6cf', 1.8);
  SFX.play('bdhit');
  if (B.nums.length < 18) B.nums.push({ x: v.x, y: v.y - v.r - 22, vx: 0, vy: -64, life: .7, max: .7, text: '팍!', color: '#ffe38a', size: 18 });
  callout(B, '팍!', '#ffe38a', '');
}
/* 묶어 둔 동안 — 황금 파문이 두 사람을 이어 조이고, 불티가 튄다 */
function zepBindFx(B, bd) {
  const a = bd.a, v = bd.v, S = GS.S;
  addFx(B, { t: 'ring', x: v.x, y: v.y, r: v.r * .55, r2: v.r * 1.9, life: .34, dur: .34, color: '#ffe38a', w: 2.4 * S });
  for (let i = 0; i < 2; i++) {
    const k = rnd(.25, .75);
    addFx(B, { t: 'hamonmote', x: lerp(a.x, v.x, k) + rnd(-10, 10) * S, y: lerp(a.y, v.y, k) + rnd(-14, 14) * S,
      vx: rnd(-24, 24), vy: -rnd(20, 60), life: .4, dur: .4, color: Math.random() < .35 ? '#fff' : '#ffe38a' });
  }
  if (Math.random() < .5) sparks(B, v.x + rnd(-v.r, v.r) * .7, v.y + rnd(-v.r, v.r) * .7, 1, '#fff6cf', .9);
}

/* ============================================================
   S3 (각성 전 3번 자리) : 체페리 — 선라이트 옐로우 오버 드라이브
   사용자가 보낸 실제 애니 클립(3.83초)의 소리·화면에 맞춘다:
     0.00  “선라이트 옐로우 오버 드라이브!” — 손끝에 황금 파문이 모인다
     2.25  손을 앞으로 내지른다 (클립의 검은 실루엣 + 불꽃)
     2.32  파문 방전 — 근거리 판정 · 피해 34 · 몸에 파문 전류가 붙는다
     2.4~  “푸화악” 황금 번개 — 붙은 전류가 3.6초 동안 0.45초마다 감전 피해
           체페리와 적이 아무리 멀어져도 황금빛 번개가 둘을 이어 끊기지 않는다
     3.45  클립 마지막 “번쩍!” 섬광
   ============================================================ */
const ZEP_S3 = {
  skip: .024,           /* 음원 앞 디코더 프라이밍 무음 */
  thrust: 2.25,         /* 손을 내지르는 시각 */
  strike: 2.32,         /* 방전 — 여기서 판정이 들어간다 */
  flash: 3.45,          /* 클립 마지막 “번쩍!” */
  end: 3.78,            /* 음원 길이(3.83초)에 맞춰 끝 */
  /* 🦇 뱀서류 기본 4타(#10172) — 성우 음성 없이 쓰는 «빠른 발동» 박자.
     원작 2.25초 모으기를 기다리면 4타가 뒤늦게 터져 앞 타와 겹쳤다.
     0.16초에 손을 내지르고 0.22초에 방전 — 선딜 0.22초 안에 찌르기+황금 파문. */
  fast: { thrust: .16, strike: .22, flash: .5, end: .9 },
  /* --- 판정 모양 (조준 표시와 판정이 같은 값을 쓴다) --- */
  radius: 124, half: 1.02, center: .92,
  lunge: 260,            /* 2.25초 손을 내지를 때 앞으로 밀리는 힘 — 2.32초 판정 때까지 앞으로 ~16px */
  dmg: 34, stun: .24,
  /* 붙은 전류 — 거리와 상관없이 계속 들어가는 감전 피해 */
  tether: { dur: 3.6, tick: .45, dmg: 6 }
};

/* 조준 표시용 — 방전이 터질 자리(손끝 앞)의 중심. 내지르며 앞으로 미끄러지는 거리까지 더한다 */
function zepS3AimCenter(b, ang, fast) {
  const S = GS.S, T = fast ? ZEP_S3.fast : ZEP_S3;
  const dt = Math.max(0, T.strike - T.thrust);
  const travel = (ZEP_S3.lunge * S / DRAG) * (1 - Math.exp(-DRAG * dt));
  const d = b.r * ZEP_S3.center + travel;
  return { x: b.x + Math.cos(ang) * d, y: b.y + Math.sin(ang) * d, d, travel };
}

/* ============================================================
   🦇 뱀서류 — 체페리 4타 «관통 파문 커터 3발» (#10661)
   막타에서 와인을 파문으로 응축한 초승달 칼날 세 자루를 조준 방향 부채꼴로 던진다.
   칼날은 적에 닿아도 사라지지 않고 그대로 뚫고 날아가 뒤쪽 적까지 벤다(pierceAll).
   한 발이 같은 적을 여러 프레임에 걸쳐 두 번 베지 않게 투사체마다 hitSet 을 들고 다니다.
   세 발이 겹쳐 맞으면 세 번 맞는다 — 한 발당 적 한 번.
   사거리 업그레이드(vs.reach)는 칼날의 «비행 거리» 를 그대로 늘린다.
   갈래 주먹(vs.fork)은 부채꼴을 조금씩 더 벌려 여러 적을 향해 열린다.
   ============================================================ */
const VS_ZEP_CUT = {
  spread: .20,                     /* 가운데 칼날에서 양옆 칼날까지 벌어지는 각도(rad) */
  dmgCenter: 1.1,                  /* 가운데 칼날 — 기본 공격(4타) 피해의 1.1배 */
  dmgSide: .9,                     /* 양옆 칼날 — 0.9배 */
  speed: 760,                      /* 비행 속도(px/s, ×S) */
  life: .80,                       /* 기본 비행 시간(초) — 사거리 업그레이드가 곱해진다 (760×.8 ≈ 420px) */
  r: 10.5,                         /* 칼날 반지름(×S) */
  knock: 190,                      /* 맞은 적을 밀어내는 힘 */
  forkAdd: .06                     /* 갈래 주먹 1단계마다 부채꼴이 더 벌어지는 각도 */
};

function vsZepCutter3(B, b, ang, P, cfg, special) {
  const S = GS.S;
  const rm = vsReachMul(b);                             /* 사거리 업그레이드 → 비행 거리 */
  const fork = (b.vs && (b.vs.fork | 0)) || 0;
  const spread = VS_ZEP_CUT.spread + (fork > 0 ? VS_ZEP_CUT.forkAdd * fork : 0);
  /* 기본 공격(4타) 피해를 그대로 기준으로 삼는다 — 0.9~1.1배 × 3발 */
  const base = (cfg.dmg || 10) * (P ? P.dmgMul : 1) * vsSkillMul(b) * (special ? specialM1Mul(b) : 1);
  for (const k of [-1, 0, 1]) {
    const aa = ang + k * spread;
    const dmg = Math.max(1, Math.round(base * (k ? VS_ZEP_CUT.dmgSide : VS_ZEP_CUT.dmgCenter)));
    const mx = b.x + Math.cos(aa) * (b.r + 8), my = b.y + Math.sin(aa) * (b.r + 8);
    addProj(B, {
      kind: 'wine', x: mx, y: my,
      vx: Math.cos(aa) * VS_ZEP_CUT.speed * S, vy: Math.sin(aa) * VS_ZEP_CUT.speed * S,
      dmg: dmg, owner: b, color: '#ffd76a', life: VS_ZEP_CUT.life * rm,
      r: VS_ZEP_CUT.r * S, bounces: 0, pierce: 0, pierceAll: true, hitSet: {},
      knock: VS_ZEP_CUT.knock, spin: aa, hamon: 1
    });
    /* 던지는 순간의 파문 와인 물보라 — 칼날마다 한 번씩 튄다 */
    addFx(B, { t: 'ring', x: mx, y: my, r: 4 * S, r2: 26 * S, life: .22, dur: .22, color: '#ffe38a', w: 2.4 * S });
    sparks(B, mx, my, 5, '#ffd23f', .9);
  }
  /* 손끝에서 와인이 파문으로 응축되는 한 번의 섬광 */
  const ox = b.x + Math.cos(ang) * b.r, oy = b.y + Math.sin(ang) * b.r;
  addFx(B, { t: 'aura', x: ox, y: oy, r: 30 * S, life: .26, dur: .26, color: '#ffe38a' });
  addFx(B, { t: 'ring', x: ox, y: oy, r: b.r * .5, r2: b.r * 3.1, life: .3, dur: .3, color: '#fff6cf', w: 3 * S });
  for (let i = 0; i < 6; i++) {
    const a2 = ang + rnd(-.55, .55);
    addFx(B, { t: 'hamonmote', x: ox + rnd(-8, 8) * S, y: oy + rnd(-8, 8) * S,
      vx: Math.cos(a2) * rnd(60, 170), vy: Math.sin(a2) * rnd(60, 170), life: .3, dur: .3, color: '#ffe38a' });
  }
  B.shake = Math.max(B.shake, 5 * S);
  SFX.play('slash');
}

/* aimAng — 발동 시점에 정해 둔 조준 각도(라디안). 넘기면 그 각도로 «고정» 하고
   안에서 적을 다시 찾지 않는다 (#10223 뱀서류 4타 · 드래그 조준). 넘기지 않으면
   예전처럼 누른 순간 가장 가까운 적을 향한다. */
function zeppeliS3(B, b, noVoice, fast, aimAng) {
  const S = GS.S, a = aimOf(b);
  const lock = isFinite(aimAng);
  /* 자동 조준 — 누른 순간 가장 가까운 적을 향해 손끝 파문을 모은다 */
  const tgt = lock ? null : nearestEnemy(B, b, 1000 * S);
  const ang = lock ? aimAng : (tgt ? Math.atan2(tgt.y - b.y, tgt.x - b.x) : Math.atan2(a.y, a.x));
  b.face = ang;
  b.castFlash = Math.max(b.castFlash, .34);
  if (b.guard) lowerGuard(b);
  b.zepS3 = { el: 0, step: 0, ang, lock, dir: { x: a.x, y: a.y }, spin: 0, hits: 0, fast: !!fast };
  /* 🦇 뱀서류 평타 4타(#9874) — 성우 음성만 빼고 그대로 쓴다.
     소리가 없으면 updateZepS3 이 경과 시간으로 2.25/2.32/3.45초를 잰다. */
  if (!noVoice) ZEPVOICE.play('s3');     /* 0ms — “선라이트 옐로우 오버 드라이브!” */
  /* 손끝에 파문이 모이기 시작한다 */
  const cx = b.x + Math.cos(ang) * b.r * .92, cy = b.y + Math.sin(ang) * b.r * .92;
  addFx(B, { t: 'aura', x: cx, y: cy, r: 40 * S, life: .5, dur: .5, color: '#ffe38a' });
  addFx(B, { t: 'ring', x: cx, y: cy, r: b.r * .3, r2: b.r * 1.5, life: .34, dur: .34, color: '#fff6cf', w: 2.6 * S });
  sparks(B, cx, cy, 10, '#ffe38a', 1.2);
  SFX.play('hamon');
}

/* 진행 — 음원 위치를 그대로 재서 2.25 · 2.32 · 3.45초를 맞춘다 */
function updateZepS3(B, dt) {
  for (const b of B.balls) {
    const st = b.zepS3;
    if (!st) continue;
    if (b.dead || B.over) { b.zepS3 = null; continue; }
    st.el += dt;
    /* 뱀서류 4타(fast)는 음성 없이 경과 시간으로만 잰다 */
    const T = st.fast ? ZEP_S3.fast : ZEP_S3;
    const at = (!st.fast && ZEPVOICE.isPlaying('s3')) ? ZEPVOICE.time('s3') : -1;
    const t = at >= 0 ? at : st.el + (st.fast ? 0 : ZEP_S3.skip);
    const S = GS.S;
    /* 🦇 뱀서류 4타(#10223) — 발동 각도를 고정했더라도, 손을 내지르기 전(0.16초)까지는
       손가락이 끌고 있는 방향을 따라간다. 4타는 누른 «그 순간» 나가므로 조준을 끌기
       시작하는 몇십 ms 사이에 각도가 굳어 버리면 조준 표시와 실제 방전이 어긋난다.
       (원격 동료의 공은 내 손가락을 따라가면 안 된다) */
    if (st.lock && st.step === 0 && b.isPlayer && !(b.vs && b.vs.remote) &&
        typeof VSURV !== 'undefined' && VSURV && typeof VSURV.holdDir === 'function') {
      const d = VSURV.holdDir();
      if (d) { st.ang = Math.atan2(d.y, d.x); b.face = st.ang; }
    }
    /* 손끝에 모이는 황금 파문 — 내지르기 전까지 계속 튄다 */
    if (st.step === 0 && t < T.thrust) {
      st.spin -= dt;
      if (st.spin <= 0) {
        st.spin = .07;
        const cx = b.x + Math.cos(st.ang) * b.r * .92, cy = b.y + Math.sin(st.ang) * b.r * .92;
        addFx(B, { t: 'ring', x: cx + rnd(-10, 10) * S, y: cy + rnd(-10, 10) * S, r: b.r * .5, r2: b.r * 1.3,
          life: .18, dur: .18, color: Math.random() < .4 ? '#fff' : '#ffd23f', w: 2 * S });
        addFx(B, { t: 'hamonmote', x: cx + rnd(-14, 14) * S, y: cy + rnd(-14, 14) * S,
          vx: rnd(-40, 40), vy: -rnd(30, 80), life: .34, dur: .34, color: '#ffe38a' });
      }
    }
    if (st.step < 1 && t >= T.thrust) { st.step = 1; zepS3Thrust(B, b, st); }
    if (st.step < 2 && t >= T.strike) { st.step = 2; zepS3Strike(B, b, st); }
    if (st.step < 3 && t >= T.flash) { st.step = 3; zepS3Flash(B, b, st); }
    if (st.step >= 3 && (st.fast || !ZEPVOICE.isPlaying('s3') || t > T.end)) b.zepS3 = null;
  }
}

/* 2.25 — 손을 앞으로 내지른다 */
function zepS3Thrust(B, b, st) {
  const S = GS.S, ang = st.ang, L = 86 * S;
  b.vx += Math.cos(ang) * ZEP_S3.lunge * S; b.vy += Math.sin(ang) * ZEP_S3.lunge * S;
  const cx = b.x + Math.cos(ang) * (b.r * .92 + L * .6), cy = b.y + Math.sin(ang) * (b.r * .92 + L * .6);
  addFx(B, { t: 'fist', x: b.x, y: b.y, ang, len: b.r * .92 + L, sr: b.r, step: 4, fin: 1, hamon: 1, life: .3, dur: .3, color: '#ffe38a' });
  addFx(B, { t: 'aura', x: cx, y: cy, r: 34 * S, life: .24, dur: .24, color: '#ffd23f' });
  sparks(B, cx, cy, 10, '#fff6cf', 1.3);
  B.shake = Math.max(B.shake, 5 * S);
}

/* 2.32 — 파문 방전 · 근거리 판정 · 맞은 적에게 전류가 붙는다 */
function zepS3Strike(B, b, st) {
  const S = GS.S;
  /* 내지르는 순간에도 적 쪽으로 다시 조준 — 그 사이 적이 움직였어도 따라간다.
     단, 조준 각도를 넘겨받아 «고정» 한 발(뱀서류 4타 · 드래그 조준)은 다시 찾지 않는다 (#10223) */
  if (!st.lock) {
    const tgt = nearestEnemy(B, b, 1000 * S);
    if (tgt) { st.ang = Math.atan2(tgt.y - b.y, tgt.x - b.x); b.face = st.ang; }
  }
  const ang = st.ang;
  const ctr = zepS3AimCenter(b, ang, st.fast);
  const R = ZEP_S3.radius * S * vsReachMul(b);   /* 🦇 뱀서류 «사거리» 업그레이드 반영 (#9874) */
  /* “푸화악” 황금 번개 */
  addFx(B, { t: 'shockwave', x: ctr.x, y: ctr.y, r: R * .95, life: .5, dur: .5, color: '#ffe38a' });
  addFx(B, { t: 'ring', x: ctr.x, y: ctr.y, r: b.r * .5, r2: R * 1.25, life: .5, dur: .5, color: '#fff6cf', w: 6 * S });
  addFx(B, { t: 'impact', x: ctr.x, y: ctr.y, r: b.r * 1.2, life: .3, dur: .3, color: '#ffe38a' });
  addFx(B, { t: 'zapburst', x: ctr.x, y: ctr.y, r: R, life: .55, dur: .55, color: '#fff6cf', ang });
  sparks(B, ctr.x, ctr.y, 26, '#fff6cf', 2);
  sparks(B, ctr.x, ctr.y, 16, '#ffd23f', 1.6);
  B.flash = Math.max(B.flash, .18); B.flashColor = '#fffbe8';
  B.shake = Math.max(B.shake, 12 * S);
  B.hitStop = Math.max(B.hitStop, .06);
  SFX.play('zap');
  /* 근거리 판정 — 손끝 중심 R, 앞 117° 부채꼴 (조준 표시와 같은 값) */
  let hit = 0;
  for (const t of enemiesOf(B, b)) {
    if (t.dead) continue;
    if (dist(ctr.x, ctr.y, t.x, t.y) > R + t.r) continue;
    if (Math.abs(angDiff(Math.atan2(t.y - ctr.y, t.x - ctr.x), ang)) > ZEP_S3.half) continue;
    dealDamage(B, t, ZEP_S3.dmg, b, { defPierce: .2, stun: ZEP_S3.stun });
    hit++;
    if (t.dead) continue;
    /* 붙은 전류 — 이제 거리와 상관없이 따라다니며 감전된다 */
    b.zepTether = { tgt: t, t: ZEP_S3.tether.dur, tick: ZEP_S3.tether.tick, dmg: ZEP_S3.tether.dmg, n: 0 };
    addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .6, r2: t.r * 2.4, life: .4, dur: .4, color: '#ffe38a', w: 3 * S });
    sparks(B, t.x, t.y, 10, '#fff6cf', 1.5);
    if (B.nums.length < 18) B.nums.push({ x: t.x, y: t.y - t.r - 8, vx: 0, vy: -46, life: .8, max: .8, text: '전류 부착!', color: '#ffe38a', size: 12 });
  }
  st.hits = hit;
  if (hit) { SFX.play('heavy'); }
  if (b.isPlayer) callout(B, '푸화악!!', '#ffe38a', hit ? '선라이트 옐로우 오버 드라이브' : '빗나갔다!');
}

/* 3.45 — 클립 마지막 “번쩍!” 섬광 */
function zepS3Flash(B, b, st) {
  const S = GS.S, ang = st.ang;
  const cx = b.x + Math.cos(ang) * b.r * .92, cy = b.y + Math.sin(ang) * b.r * .92;
  addFx(B, { t: 'ring', x: cx, y: cy, r: b.r * .4, r2: b.r * 2.6, life: .45, dur: .45, color: '#fff', w: 3.4 * S });
  sparks(B, cx, cy, 12, '#fffbe8', 1.4);
  B.flash = Math.max(B.flash, .12); B.flashColor = '#fffbe8';
}

/* 붙은 전류 — 0.45초마다 감전 피해. 거리·벽과 상관없이 끊기지 않는다 */
function updateZepTethers(B, dt) {
  for (const b of B.balls) {
    const tt = b.zepTether;
    if (!tt) continue;
    if (b.dead || B.over) { b.zepTether = null; continue; }
    const tgt = tt.tgt;
    if (!tgt || tgt.dead) { b.zepTether = null; continue; }
    tt.t -= dt; tt.tick -= dt;
    if (tt.tick <= 0) {
      tt.tick += ZEP_S3.tether.tick;
      tt.n = (tt.n || 0) + 1;
      dealDamage(B, tgt, tt.dmg, b, { raw: true, silent: true, ignoreGuard: true, noHamon: true });
      sparks(B, tgt.x, tgt.y, 6, '#fff6cf', 1.4);
      sparks(B, tgt.x, tgt.y, 3, '#ffd23f', 1);
      SFX.play('zap');
      if (B.nums.length < 18) B.nums.push({ x: tgt.x + rnd(-12, 12), y: tgt.y - tgt.r - 6, vx: 0, vy: -44, life: .72, max: .72, text: '감전', color: '#ffe38a', size: 12 });
    }
    if (tt.t <= 0) b.zepTether = null;
  }
}

/* 토네이도 오버 드라이브 — 돌진하는 동안 회오리 다중 타격 */
function updateTornado(B, b, dt) {
  const tn = b.tornado;
  if (!tn) return;
  const S = GS.S;
  tn.t -= dt;
  /* 유도 — 회오리가 도는 동안에도 적 쪽으로 부드럽게 꺾어 간다.
     🦇 뱀서류 꾹 누르기(tn.hold) 는 내가 조이스틱으로 끌고 가므로 유도하지 않는다 (#9855). */
  if (tn.t > 0 && !tn.hold) {
    const tgt = nearestEnemy(B, b, 900 * S);
    if (tgt) {
      const cur = Math.atan2(b.vy, b.vx);
      const want = Math.atan2(tgt.y - b.y, tgt.x - b.x);
      const da = ((want - cur + Math.PI * 3) % TAU) - Math.PI;
      const na = cur + clamp(da, -2.2 * dt, 2.2 * dt);
      const sp = Math.hypot(b.vx, b.vy) || (300 * S / .6);
      b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
      tn.ang = na; b.face = na;
    }
  }
  /* 음원이 돌고 있으면 그 위치를 기준으로 마지막 한 바퀴 시각을 잡는다
     (음원은 실시간으로 흐르므로 히트스톱·프레임 밀림과 상관없이 정확하다) */
  if (tn.sync && ZEPVOICE.isPlaying('s2')) {
    const rem = tn.sync - ZEPVOICE.time('s2');
    if (rem < tn.t) tn.t = Math.max(0, rem);
  }
  /* 회오리 줄기는 drawTornadoBody 가 공에 붙어 그린다 — 여기서는 바닥에서 흩날리는 조각만 */
  if (Math.random() < dt * 22) {
    const a = rnd(0, TAU), rr = b.r * rnd(1.0, 1.7);
    addFx(B, {
      t: 'tornado', x: b.x + Math.cos(a) * rr, y: b.y + Math.sin(a) * rr * .55,
      r: rnd(.28, .5) * b.r, life: rnd(.16, .26), dur: .26, color: Math.random() < .3 ? '#fff6cf' : '#ffd23f', spin: rnd(0, TAU)
    });
  }
  if (Math.random() < dt * 30) {
    addFx(B, { t: 'hamonmote', x: b.x + rnd(-b.r, b.r), y: b.y + rnd(-b.r, b.r),
      vx: rnd(-30, 30), vy: -rnd(50, 110), life: .42, dur: .42, color: '#ffe38a' });
  }
  const px = b.x, py = b.y;
  if (tn.tick > 0) tn.tick -= dt;
  if (tn.tick <= 0) {
    tn.tick = tn.hold ? (tn.gap || .26) : .082;
    for (const t of enemiesOf(B, b)) {
      if (t.dead) continue;
      if (dist(t.x, t.y, b.x, b.y) > tn.R + t.r) continue;
      const have = tn.hits[t.id] || 0;
      if (have >= (tn.hold ? 9999 : 5)) continue;
      tn.hits[t.id] = have + 1; tn.n++;
      const n = norm(t.x - b.x || rnd(-1, 1), t.y - b.y || rnd(-1, 1));
      dealDamage(B, t, Math.round(tn.dmg * tn.mul), b, { defPierce: .1, stun: tn.hold ? .38 : .12 });
      if (have === 0 && !tn.hold) {
        /* 회오리가 처음 닿은 순간 — “팡!!!” 황금 파문 폭발 (맞은 적 하나당 한 번) */
        zepTornadoPang(B, b, t, n);
      } else if (tn.hold) {
        /* 🦇 꾹 누르기(#9855) — 적을 회오리 «안에» 붙잡아 두고 계속 돌린다.
           바깥으로 날려 버리면 회전이 의미가 없으니 살짝만 안쪽으로 끌어당긴다. */
        pushBall(t, -n.x, -n.y, 80 * S);
      } else {
        pushBall(t, n.x, n.y, 230 * S);
      }
      addFx(B, { t: 'bdimpact', x: t.x, y: t.y, ang: Math.atan2(n.y, n.x), life: .2, dur: .2, color: '#ffe38a', style: 'hamon', dmg: 7 });
      if (tn.ham) {
        t.dot = { t: Math.max(2.4, (t.dot && t.dot.t) || 0), tick: .6, dmg: 3, src: b, hamon: 1 };
        sparks(B, t.x, t.y, 5, '#ffb03a', 1.1);
      }
      B.hitStop = Math.max(B.hitStop, .028);
      B.shake = Math.max(B.shake, 4 * S);
      SFX.play(tn.n % 2 ? 'bdhit' : 'bdhit2');
    }
  }
  if (tn.t <= 0) {
    /* 마지막 한 바퀴 — 주변을 강하게 날려 벽꿍으로 이어진다 */
    addFx(B, { t: 'tornado', x: b.x, y: b.y, r: b.r * 1.6, life: .4, dur: .4, color: '#fff6cf', big: 1 });
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r, r2: b.r * 5.2, life: .5, dur: .5, color: '#ffe38a', w: 6 * S });
    addFx(B, { t: 'shockwave', x: b.x, y: b.y, r: 130 * S, life: .5, dur: .5, color: '#ffb03a' });
    sparks(B, b.x, b.y, 30, '#ffe38a', 2.1);
    B.shake = Math.max(B.shake, 13 * S);
    B.hitStop = Math.max(B.hitStop, .06);
    for (const t of enemiesOf(B, b)) {
      if (t.dead) continue;
      if (dist(t.x, t.y, b.x, b.y) > (tn.R + 26 * S) + t.r) continue;
      const n = norm(t.x - b.x || rnd(-1, 1), t.y - b.y || rnd(-1, 1));
      pushBall(t, n.x, n.y, (tn.hold ? 380 : 980) * S);
      if (!tn.hold) {
        t.knockT = Math.max(t.knockT || 0, 1.0);
        t.knockSpd = Math.max(t.knockSpd || 0, 980 * S);
      }
    }
    if (b.isPlayer && !tn.hold) callout(B, '토네이도 오버 드라이브!', '#ffe38a', '파문 회오리');
    SFX.play('heavy');
    /* 검토용 — 음원 어느 시각에 마지막 한 바퀴를 쳤는지 */
    try {
      if (b.isPlayer && tn.sync) {
        b.zepS2Log = (b.zepS2Log || []).concat([
          { end: +(ZEPVOICE.time('s2') || 0).toFixed(3),
            el: +(ZEP_S2_SYNC.skip + (b.zepS2El0 || 0) + (B.now - (b.zepDashNow || B.now))).toFixed(3),
            hits: tn.n }]).slice(-6);
      }
    } catch (e) {}
    b.tornado = null;
    b.dash = null;
    b.vx *= .35; b.vy *= .35;
  }
  void px; void py;
}

/* 토네이도가 적에게 처음 닿는 순간의 “팡!!!” — 황금 파문 폭발과 무거운 넉백 (벽꿍까지) */
function zepTornadoPang(B, b, t, n) {
  const S = GS.S;
  addFx(B, { t: 'shockwave', x: t.x, y: t.y, r: 150 * S, life: .55, dur: .55, color: '#ffb03a' });
  addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .8, r2: t.r * 5.4, life: .5, dur: .5, color: '#ffe38a', w: 6 * S });
  addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .5, r2: t.r * 3.2, life: .32, dur: .32, color: '#fff6cf', w: 3.4 * S });
  addFx(B, { t: 'impact', x: t.x, y: t.y, r: t.r * 1.2, life: .3, dur: .3, color: '#ffe38a' });
  sparks(B, t.x, t.y, 26, '#ffe38a', 2.1);
  sparks(B, t.x, t.y, 12, '#fff6cf', 1.6);
  B.flash = Math.max(B.flash, .2); B.flashColor = '#fff6cf';
  B.shake = Math.max(B.shake, 15 * S);
  B.hitStop = Math.max(B.hitStop, .07);
  if (B.nums.length < 16) B.nums.push({ x: t.x, y: t.y - t.r - 16, vx: 0, vy: -52, life: .95, max: .95, text: '팡!!', color: '#ffe38a', size: 20 });
  if (!t.dead) {
    /* 무거운 넉백 — 벽꿍 판정까지 이어진다 */
    pushBall(t, n.x, n.y, 900 * S);
    t.knockT = Math.max(t.knockT || 0, 1.0);
    t.knockSpd = Math.max(t.knockSpd || 0, 900 * S);
  }
  SFX.play('impact');
  SFX.play('heavy');
  if (b.isPlayer) callout(B, '팡!!', '#ffe38a', '토네이도 오버 드라이브');
}

/* ---- S2 : 180° 베기 + 탄 쳐내기 + 표식 ----
   클립(1.03초): 0.12초에 검 광택(발동) → 0.5초 파문이 차오른다
   검을 뽑는 반짝임과 함께 베기가 나가도록 0.12초만 늦춘다. */
function pluckCleave(B, b) {
  const S = GS.S;
  const ang = Math.atan2(b.aim.y, b.aim.x);
  VOICE.play('s2');
  /* 0.00 — 검을 뽑아 드는 반짝임 */
  addFx(B, { t: 'grandslash', x: b.x + Math.cos(ang) * b.r * .9, y: b.y + Math.sin(ang) * b.r * .9, ang, len: 40 * S, life: .16, dur: .16, color: '#fff6cf', thick: .8 });
  sparks(B, b.x + Math.cos(ang) * b.r, b.y + Math.sin(ang) * b.r, 5, '#fff6cf', .9);
  /* 0.12 — 클립의 검 광택과 같은 순간에 베기 */
  schedule(B, .12, () => {
    if (b.dead || B.over || !B.started) return;
    pluckCleaveHit(B, b, ang);
  });
}

function pluckCleaveHit(B, b, ang) {
  const S = GS.S, R = 152 * S;
  addFx(B, { t: 'cleave', x: b.x, y: b.y, ang, r: R, life: .45, dur: .45, color: '#fff6cf' });
  B.shake = Math.max(B.shake, 8 * S);
  B.hitStop = Math.max(B.hitStop, .04);

  // 날아오는 탄을 쳐낸다 — 지우지 않고, 검으로 되받아쳐 쏜 쪽으로 돌려보낸다
  let parried = 0;
  for (let i = B.projs.length - 1; i >= 0; i--) {
    const p = B.projs[i];
    if (p.owner && p.owner.team === b.team) continue;      // 내 탄·이미 반사한 탄은 건드리지 않는다
    if (p.noPluck || p.pluckReflectT > 0) continue;
    if (dist(p.x, p.y, b.x, b.y) > R + p.r) continue;
    if (Math.abs(angDiff(Math.atan2(p.y - b.y, p.x - b.x), ang)) > Math.PI / 2) continue;
    pluckReflect(B, b, p, ang, S);
    parried++;
  }
  if (parried) {
    addHamon(B, b, 5 + parried * 2);
    if (B.nums.length < 20) B.nums.push({ x: b.x, y: b.y - b.r - 28 * S, vx: 0, vy: -56, life: .95, max: .95, text: '탄 반사 ×' + parried, color: '#ffe38a', size: 13 });
    if (b.isPlayer) callout(B, 'PLUCK REFLECT!', '#ffe38a', '');
    SFX.play('justGuard');
    B.flash = Math.max(B.flash, .12); B.flashColor = '#fff6cf';
  }

  // 전방 180° 베기
  let hit = 0;
  for (const t of enemiesOf(B, b)) {
    if (dist(t.x, t.y, b.x, b.y) > R + t.r) continue;
    if (Math.abs(angDiff(Math.atan2(t.y - b.y, t.x - b.x), ang)) > Math.PI / 2 + .12) continue;
    const d = dealDamage(B, t, 20, b, { defPierce: .15 });
    if (d > 0) applyBleed(B, t, b, { hit: d });      /* ⚔ 검에 베였다 — 출혈 (#10447) */
    const n = norm(t.x - b.x, t.y - b.y);
    pushBall(t, n.x, n.y, 520 * S);
    t.swordMark = { t: 3.0, srcId: b.id };
    addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .8, r2: t.r * 2.6, life: .45, dur: .45, color: '#ffe38a', w: 3.5 * S });
    hit++;
  }
  b.recast = hit ? { t: 3.0 } : null;
  if (hit) { SFX.play('heavy'); B.hitStop = Math.max(B.hitStop, .03); }
  SFX.play('slash');
}

/* PLUCK으로 탄을 되받아친다 — 소유권을 죠나단에게 넘기고, 맞은 각도 그대로 되돌려보낸다 */
function pluckReflect(B, b, p, ang, S) {
  /* 되돌아갈 방향 — 들어온 속도를 그대로 뒤집어 쏜 쪽으로 */
  let vx = -p.vx, vy = -p.vy;
  const sp0 = Math.hypot(p.vx, p.vy);
  if (sp0 < 1) { vx = Math.cos(ang); vy = Math.sin(ang); }   // 멈춰 있던 탄은 베기 방향으로
  const sp = Math.max(620 * S, sp0 * 1.45);
  const n = norm(vx, vy);
  p.vx = n.x * sp; p.vy = n.y * sp;
  p.owner = b;                       // 이제 죠나단의 탄 — 원래 쏜 쪽을 맞힌다
  p.dmg = Math.max(6, Math.round(p.dmg * 1.35));
  p.knock = Math.max(p.knock || 0, 260);
  p.bounces = Math.max(p.bounces || 0, 1);
  p.hitcd = {};
  p.life = Math.max(p.life, 1.8);
  p.color = '#ffe9a8';
  if (p.kind === 'hat' || p.kind === 'rose') p.kind = 'cutter';   // 되돌아가는 탄은 주인을 따라가지 않는다
  if (p.home) p.home = 0;
  p.pluckReflectT = .25;             // 곧바로 다시 반사되지 않도록 잠깐 표시

  /* 반사 연출 — 황금 파문 섬광 + 튕겨 나가는 궤적 */
  const a2 = Math.atan2(p.vy, p.vx);
  addFx(B, { t: 'ring', x: p.x, y: p.y, r: 4 * S, r2: 32 * S, life: .3, dur: .3, color: '#ffe38a', w: 3 * S });
  addFx(B, { t: 'bigslash', x: p.x - Math.cos(a2) * 6 * S, y: p.y - Math.sin(a2) * 6 * S, ang: a2, len: 34 * S, life: .18, dur: .18, color: '#fff6cf' });
  sparks(B, p.x, p.y, 9, '#fff6cf', 1.35);
  if (B.nums.length < 20) B.nums.push({ x: p.x, y: p.y - p.r - 15 * S, vx: 0, vy: -58, life: .8, max: .8, text: '반사!', color: '#ffe9a8', size: 14 });
  SFX.play('zap');
}

function markedTarget(B, b) {
  let best = null, bd = Infinity;
  for (const o of B.balls) {
    if (o.dead || o.team === b.team || !o.swordMark || o.swordMark.t <= 0) continue;
    if (o.swordMark.srcId !== b.id) continue;
    const d = dist2(b.x, b.y, o.x, o.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

function pluckRecast(B, b, tgt) {
  const S = GS.S, bx = B.bounds;
  const from = { x: b.x, y: b.y };
  const ang = Math.atan2(tgt.y - b.y, tgt.x - b.x);
  let tx = tgt.x - Math.cos(ang) * (tgt.r + b.r + 8 * S);
  let ty = tgt.y - Math.sin(ang) * (tgt.r + b.r + 8 * S);
  // 표식이 벽에 붙어 있으면 반대편으로
  if (tx < bx.x + b.r || tx > bx.x + bx.w - b.r || ty < bx.y + b.r || ty > bx.y + bx.h - b.r) {
    tx = tgt.x + Math.cos(ang) * (tgt.r + b.r + 8 * S);
    ty = tgt.y + Math.sin(ang) * (tgt.r + b.r + 8 * S);
  }
  b.x = clamp(tx, bx.x + b.r, bx.x + bx.w - b.r);
  b.y = clamp(ty, bx.y + b.r, bx.y + bx.h - b.r);
  b.vx = 0; b.vy = 0; b.dash = null;
  b.invulnT = Math.max(b.invulnT, .28);
  b.face = ang;
  addFx(B, { t: 'blink', x: from.x, y: from.y, r: b.r, life: .5, dur: .5, color: '#ffe38a' });
  addFx(B, { t: 'blink', x: b.x, y: b.y, r: b.r, life: .4, dur: .4, color: '#fff6cf' });
  addFx(B, { t: 'grandslash', x: tgt.x, y: tgt.y, ang: Math.PI / 2, len: 210 * S, life: .5, dur: .5, color: '#ffe38a' });
  B.flash = Math.max(B.flash, .2); B.flashColor = '#fff6cf';
  B.hitStop = Math.max(B.hitStop, .14);
  B.shake = Math.max(B.shake, 22 * S);
  const d = dealDamage(B, tgt, 34, b, { defPierce: .45 });
  if (d > 0) applyBleed(B, tgt, b, { hit: d });       /* 내려찍는 검날 — 출혈 (#10447) */
  const n = norm(tgt.x - b.x, tgt.y - b.y);
  pushBall(tgt, n.x, n.y, 1150 * S);
  if (!tgt.dead) tgt.stun = Math.max(tgt.stun, .35);
  hamonShockwave(B, b, tgt.x, tgt.y, 112 * S, 12, 620, '#ffe38a', null);
  tgt.swordMark = null;
  b.recast = null;
  SFX.play('bdfin');
  say(B, b, (b.char.lines || {}).s2, { pri: PRI.playerSkill + 2, dur: 1.4, cd: 0, force: true });
}

/* ---- ULT : 만화 컷인 → 스칼렛 파문 결계 → 황금 일도양단 ---- */
function scarletUlt(B, b) {
  const S = GS.S;
  if (b.domain) return;
  B.cutin = { t: .92, dur: .92, a: b, charId: b.char.id };
  B.bubbles.length = 0;
  if (typeof UI !== 'undefined') {
    try { UI.banner('', 1); UI.el.hint.classList.remove('on'); } catch (e) {}
  }
  b.invulnT = Math.max(b.invulnT, 1.1);
  b.castFlash = .7;
  b.dash = null;
  b.vx *= .3; b.vy *= .3;
  B.shake = Math.max(B.shake, 8 * S);
  SFX.play('ult');
  say(B, b, b.char.ult.cry || '스칼렛 오버드라이브!!', { pri: PRI.ultCry, dur: 1.8, force: true });
}

function startScarletDomain(B, a) {
  const S = GS.S, R = SCARLET.r * S;
  a.domain = { t: SCARLET.dur, r: R, tick: 0, x: a.x, y: a.y, spin: 0 };
  a.buffSpdT = Math.max(a.buffSpdT, SCARLET.dur + .4);
  addFx(B, { t: 'domainrise', x: a.x, y: a.y, r: R, life: .7, dur: .7, color: '#ff5a3a' });
  addFx(B, { t: 'ring', x: a.x, y: a.y, r: R * .3, r2: R, life: .8, dur: .8, color: '#ffb03a', w: 8 * S });
  sparks(B, a.x, a.y, 40, '#ffb03a', 2.2);
  sparks(B, a.x, a.y, 20, '#ffe38a', 1.6);
  B.flash = Math.max(B.flash, .3); B.flashColor = '#ff9a5a';
  B.shake = Math.max(B.shake, 16 * S);
  if (a.isPlayer) callout(B, '스칼렛 오버드라이브', '#ffb03a', '진홍빛 파문 결계');
  SFX.play('bdstart');
}

function updateScarletDomain(B, a, dt) {
  const d = a.domain;
  if (!d) return;
  if (a.dead) { a.domain = null; return; }
  d.t -= dt; d.spin += dt * .7;
  d.x = a.x; d.y = a.y;
  a.buffSpdT = Math.max(a.buffSpdT, .35);
  if (Math.random() < dt * 34) {
    const ang = rnd(0, TAU), rr = d.r * rnd(.2, 1);
    addFx(B, {
      t: 'hamonmote', x: d.x + Math.cos(ang) * rr, y: d.y + Math.sin(ang) * rr,
      vx: rnd(-22, 22), vy: -rnd(30, 80), life: rnd(.5, 1.0), dur: 1.0,
      color: Math.random() < .5 ? '#ffb03a' : '#ffe38a'
    });
  }
  d.tick -= dt;
  if (d.tick <= 0) {
    d.tick += SCARLET.tick;
    for (const e of enemiesOf(B, a)) {
      if (dist(e.x, e.y, d.x, d.y) > d.r + e.r) continue;
      dealDamage(B, e, SCARLET.tickDmg, a, { defPierce: .25 });
      if (e.dead) continue;
      e.slowT = Math.max(e.slowT, .62);
      e.dot = { t: 1.1, tick: .55, dmg: 3, src: a, burn: true };
      addFx(B, { t: 'burnmark', x: e.x, y: e.y, r: e.r, life: .5, dur: .5, color: '#ff7a3a' });
    }
  }
  if (d.t <= 0) {
    a.domain = null;
    goldenGrandSlash(B, a, d);
  }
}

function goldenGrandSlash(B, a, d) {
  const S = GS.S, R = d.r, ang = -.16;
  addFx(B, { t: 'grandslash', x: d.x, y: d.y, ang, len: R * 2.05, life: .8, dur: .8, color: '#ffe38a', thick: 1.4 });
  addFx(B, { t: 'ring', x: d.x, y: d.y, r: R * .4, r2: R * 1.75, life: .75, dur: .75, color: '#fff6cf', w: 12 * S });
  addFx(B, { t: 'shockwave', x: d.x, y: d.y, r: R * 1.3, life: .7, dur: .7, color: '#ffb03a' });
  sparks(B, d.x, d.y, 60, '#ffe38a', 2.6);
  sparks(B, d.x, d.y, 30, '#ff7a3a', 2.0);
  B.hitStop = Math.max(B.hitStop, .16);
  B.shake = Math.max(B.shake, 32 * S);
  B.flash = Math.max(B.flash, .45); B.flashColor = '#fff6cf';
  for (const e of enemiesOf(B, a)) {
    if (dist(e.x, e.y, d.x, d.y) > R + e.r) continue;
    dealDamage(B, e, SCARLET.maxDmg, a, { defPierce: .4 });
    const n = norm(e.x - d.x, e.y - d.y);
    pushBall(e, n.x, n.y, 1500 * S);
    if (!e.dead) e.stun = Math.max(e.stun, .55);
    addFx(B, { t: 'bdimpact', x: e.x, y: e.y, ang, life: .3, dur: .3, color: '#ffe38a', style: 'hamon', dmg: 40 });
  }
  callout(B, '황금 일도양단!!', '#ffe38a', '');
  if (a.char.lines && a.char.lines.fin) say(B, a, a.char.lines.fin, { pri: PRI.fin, dur: 1.8, cd: 0, force: true });
  SFX.play('bdfin');
}

/* ============================================================
   공열안자경(S2) — "위요잉~"(차징) → "삐용!"(발사)
     dio_s2 음원(2.12초)을 파형·RMS·스펙트로그램으로 재어 보면
       0.12초 ~ 1.11초 : "위요잉~" — 목소리가 올라가며 차징하는 구간
       1.12초 ~ 1.32초 : 숨이 빠지는 짧은 틈
       1.33초 ~        : "삐용!" — 레이저가 터지는 어택(5~8kHz 대역이 확 올라간다)
     재생은 앞 무음 0.119초를 건너뛰고(SKIP) 시작하므로,
     버튼을 누른 순간부터 1.211초( = 1.330 - 0.119 ) 뒤가 "삐용!" 시각이다.
   ============================================================ */
const DIO_S2_SYNC = {
  skip: .119,        /* makeVoice 의 SKIP.s2 와 같은 값 */
  fireAt: 1.330,     /* 음원 안에서 "삐용!" 이 시작되는 시각(초) */
  dur: 1.211         /* 버튼을 누른 뒤 발사까지 = fireAt - skip */
};

/* ============================================================
   공열안자경 — «삐용!» 과 함께 시작해 2.45초 동안 좌우로 «윙~» 쓸어내는 두 줄기
   사용자 요청(#4330): "공열안자경 지속시간 버프&옆으로 윙 하고 쏘기"
   · 예전   : 0.42초짜리 광선 한 번 · 26 피해 한 방 · 각도 고정
   · 지금   : 2.45초 동안 계속 나가며 0.1초마다 판정(피해·넉백·화상),
              조준(조이스틱) 쪽으로 천천히 돌면서 그 위에 좌우 ±0.78rad 사인 스윕이 얹힌다.
              (자동으로 한 번 왕복에 1.22초 — 2.45초 동안 «윙~» 두 번)
   사용자 요청(#4407) "디오의 공열안자경을 일반공격 2번에 넣어줘" —
     이 광선이 각성 전 2번 자리(공열안자경)로 내려왔다. 그 뒤 #4421 에서
     각성 2번 자리는 «시생인 소환»이 되었으므로, 지금 레이저를 쏘는 자리는 기본 2번 하나다.
     (aw 플래그는 옛 각성판 수치를 남겨 둔 것으로, 스냅샷에 함께 실려 온라인에서도 유지된다)
   ============================================================ */
const DIO_S2_BEAM = {
  dur: 2.45,        /* 레이저가 계속 나가는 시간 (초) */
  sweep: .78,       /* 좌우로 쓸어내는 각도(rad) — ±45° */
  cycle: 1.22,      /* 한 번 왕복(좌→우→좌)에 걸리는 시간 (초) */
  tick: .1,         /* 판정 주기 (초) */
  dmg: 5.5,         /* 옛 각성판 한 틱 피해 (지금은 기본판만 쓴다) */
  knock: 48,        /* 한 틱 넉백 */
  dmgBase: 3.6,     /* 각성 전 2번(공열안자경) 한 틱 피해 — 같은 광선의 기본판 */
  knockBase: 44,    /* 각성 전 한 틱 넉백 */
  len: 540,         /* 사거리 */
  halfW: 27,        /* 광선 한 줄기 폭 */
  follow: 3.4       /* 조이스틱·조준 방향을 따라 도는 각속도 (rad/s) */
};
/* 지금 광선이 기본판인지 각성판인지에 따른 한 틱 수치 */
const dioBeamCfg = st => (st && st.aw)
  ? { dmg: DIO_S2_BEAM.dmg, knock: DIO_S2_BEAM.knock }
  : { dmg: DIO_S2_BEAM.dmgBase, knock: DIO_S2_BEAM.knockBase };

/* 차징 시작 — 각성 전 2번(aw=false)과 각성 2번(aw=true)이 같은 차징을 쓴다 */
function dioS2Start(B, b, aw) {
  if (b.dioS2) return false;                 /* 이미 차징 중이면 쿨다운을 쓰지 않는다 */
  b.dioS2 = { el: 0, fired: false, aw: !!aw };
  DIOVOICE.play('s2');                       /* 0ms — 차징 소리부터 */
  const S = GS.S;
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 1.7, life: .32, dur: .32, color: '#c4000e', w: 2.2 * S });
  return true;
}

/* 실제 레이저 발사 — 진한 빨간 레이저 두 줄기 (여기서 «삐용!» 과 함께 빔이 켜진다) */
function dioS2Fire(B, b, aw) {
  const S = GS.S;
  const a = aimOf(b), ang0 = Math.atan2(a.y, a.x), L = DIO_S2_BEAM.len * S;
  b.face = ang0;
  b.dioBeam = {
    t: 0, dur: DIO_S2_BEAM.dur, base: ang0, ang: ang0, aw: !!aw,
    acc: 0, ticks: 0, hits: 0, sfx: 0, minA: ang0, maxA: ang0
  };
  const px = Math.cos(ang0 + Math.PI / 2), py = Math.sin(ang0 + Math.PI / 2);
  [-1, 1].forEach(sg => {
    const ox = b.x + px * 13 * S * sg + a.x * b.r * .55;
    const oy = b.y + py * 13 * S * sg + a.y * b.r * .55;
    addFx(B, {
      t: 'laser', x: ox, y: oy, ang: ang0 + .075 * sg, len: L,
      life: .26, dur: .26, w: 10 * S,
      color: '#c4000e', core: '#ff4a24', glow: '#5a0006'
    });
    /* 눈에서 터지는 작은 섬광 */
    addFx(B, { t: 'spark', x: ox, y: oy, vx: 0, vy: 0, size: 18 * S, life: .22, dur: .22, color: '#ff6a3c' });
    addFx(B, { t: 'ring', x: ox, y: oy, r: 4 * S, r2: 34 * S, life: .26, dur: .26, color: '#ff4a24', w: 2.8 * S });
  });
  sparks(B, b.x + a.x * b.r, b.y + a.y * b.r, 12, '#ff9a6a', 1.3);
  B.shake = Math.max(B.shake, 13 * S); B.flash = Math.max(B.flash, .22); B.flashColor = '#e0000e';
  SFX.play('zap'); SFX.play('beam');
  pushBall(b, -a.x, -a.y, 110 * S);      /* 발사 반동 */
  dioBeamTick(B, b, b.dioBeam);          /* «삐용!» 나는 그 프레임에 바로 한 번 */
}

/* 빔 진행 — 히트스톱·컷인과 상관없이 실제 시간으로 흐른다 */
function updateDioBeam(B, dt) {
  for (const b of B.balls) {
    const st = b.dioBeam;
    if (!st) continue;
    if (b.dead || B.over || !B.started) { b.dioBeam = null; continue; }
    st.t += dt;
    if (st.t >= st.dur) { b.dioBeam = null; continue; }
    /* 쏘는 동안에도 조이스틱·조준 방향으로 천천히 따라 돈다 */
    const a = aimOf(b);
    let d = Math.atan2(a.y, a.x) - st.base;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    const mx = DIO_S2_BEAM.follow * dt;
    st.base += clamp(d, -mx, mx);
    /* 그 위에 좌우 «윙~» */
    st.ang = st.base + Math.sin(st.t / DIO_S2_BEAM.cycle * TAU) * DIO_S2_BEAM.sweep;
    if (st.ang < st.minA) st.minA = st.ang;
    if (st.ang > st.maxA) st.maxA = st.ang;
    b.face = st.ang;
    /* 빔이 도는 동안 계속 들리는 «윙~» */
    st.sfx += dt;
    if (st.sfx >= .55) { st.sfx = 0; SFX.play('beam'); }
    st.acc += dt;
    let guard = 0;
    while (st.acc >= DIO_S2_BEAM.tick && guard++ < 4) { st.acc -= DIO_S2_BEAM.tick; dioBeamTick(B, b, st); }
  }
}

/* 한 틱 — 지금 각도의 광선 경로에 있는 적에게 피해·넉백(각성판이면 화상도 붙는다) */
function dioBeamTick(B, b, st) {
  const S = GS.S, L = DIO_S2_BEAM.len * S, ang = st.ang;
  const cfgTick = dioBeamCfg(st);
  const x0 = b.x + Math.cos(ang) * b.r * .5, y0 = b.y + Math.sin(ang) * b.r * .5;
  const x1 = b.x + Math.cos(ang) * L, y1 = b.y + Math.sin(ang) * L;
  st.ticks++;
  /* 온라인 게스트는 판정을 내지 않는다 — 피해는 호스트가 정하고 스냅샷으로 받는다 */
  const guest = (typeof NET !== 'undefined' && NET && NET.live && NET.role === 'guest');
  /* 피해 숫자는 세 틱에 한 번만 — 0.1초마다 숫자가 쏟아지지 않게 */
  const n = guest ? 0 : lineHit(B, b, x0, y0, x1, y1, DIO_S2_BEAM.halfW * S, cfgTick.dmg,
    { knock: cfgTick.knock, pierce: 1, silent: true, noNum: st.ticks % 3 !== 1, tag: 'dio_s2' });
  if (n) {
    st.hits++;
    for (const e of enemiesOf(B, b)) {
      if (distToSegment(e.x, e.y, x0, y0, x1, y1) > e.r + DIO_S2_BEAM.halfW * S) continue;
      sparks(B, e.x, e.y, 4, '#ff7a3c', 1.0);
      addFx(B, { t: 'ring', x: e.x, y: e.y, r: e.r * .6, r2: e.r * 2.1, life: .2, dur: .2, color: '#ff4a24', w: 2.4 * S });
    }
    B.shake = Math.max(B.shake, 2.6 * S);
    B.hitStop = Math.max(B.hitStop, .012);
    if (st.hits % 3 === 0) SFX.play('hit');
  }
  /* 레이저 경로에 닿는 원거리 무기·탄환은 그 자리에서 사라진다 (관통 포함) */
  B.beamFields.push({
    x1: b.x, y1: b.y, x2: x1, y2: y1, halfW: 36 * S, t: .22, owner: b
  });
}

/* ============================================================
   디오 · 각성 전 3번 «WRYYYY!» — 디오를 중심으로 한 360° 원 안을
   칼날 같은 참격선이 «싱싱싱» 교차한다 (사용자 요청 #4793)
     "무다러쉬 아니고 wryyy고 주먹 없에고 범위 이것처럼 해서
      스쿠나 영역전개 참격마냥 선이 싱싱싱 하는걸로 해주고
      따라라라라 하면서 해달라그랬다고 진짜 자막으로 넣냐"
   소리 — assets/vo/dio_s3.m4a (1.95초). 사용자가 보낸 클립의 «WRYYYYY!» 그대로.
     (모노 AAC 44.1kHz 112kbps · −16 LUFS · 앞 45ms 무음)
     0.045  «WRYYYYY!»
     0.130  첫 참격 — 여기서부터 0.078초마다 한 번, 스무 번(합계 120 피해)
     1.612  스무 번째 — 마지막에 장미꽃잎이 흩날린다
     1.950  클립 끝 — 제자리 고정이 풀린다
   판정 — 디오 몸 중심 반지름 175 의 **360° 원**.
          원 안의 적은 매 타격마다 맞고, 넉백은 0 이라 한 발짝도 밀리지 않는다.
   조준 표시(50-render.js 의 'rushcircle')가 이 원을 그대로 그린다.
   ============================================================ */
const DIO_S3 = {
  skip: .045,           /* 음원 앞 무음 — 이 자리부터 재생 (DIOVOICE.s3 와 같은 값) */
  rushAt: .130,         /* 첫 참격 (음원 안 시각) */
  gap: .078,            /* 타격 간격 — 초당 12.8대 */
  hits: 20,             /* 스무 번 */
  dmg: 5.6,             /* 한 대 피해 — 배율을 거쳐 6씩, 합계 120 */
  stun: .06,            /* 한 대마다 아주 짧게 움찔 — 밀려나지는 않는다 */
  finAt: 1.70,          /* 장미꽃잎 */
  end: 1.98,            /* 제자리 고정 해제 (음원 길이) */
  /* --- 판정 모양 (조준 표시와 판정이 같은 값을 쓴다) --- */
  radius: 175,          /* 디오 몸 중심 원의 반지름 */
  center: 0             /* 중심은 디오 자신 (예전 부채꼴의 몸 앞 중심은 없어졌다) */
};

/* 원의 중심 — 이제 디오 몸 자체다 (조준 표시도 이 함수를 쓴다) */
function dioS3AimCenter(b, ang) {
  return { x: b.x, y: b.y, d: 0 };
}

/* 누른 순간 — 원을 펼치고 제자리에 못 박은 뒤 «WRYYYYY!» 부터 튼다 */
function dioS3Start(B, b) {
  const S = GS.S, a = aimOf(b);
  /* 자동 조준 — 누른 순간 사거리 안에서 가장 가까운 적 쪽을 본다 */
  const tgt = nearestEnemy(B, b, 460 * S);
  const ang = tgt ? Math.atan2(tgt.y - b.y, tgt.x - b.x) : Math.atan2(a.y, a.x);
  b.face = ang;
  b.castFlash = Math.max(b.castFlash, .36);
  b.vx = 0; b.vy = 0;
  b.dioS3Root = true;                    /* 참격이 끝날 때까지 제자리 */
  b.dioS3 = { el: 0, ang, n: 0, on: 0, fin: false };
  DIOVOICE.play('s3');                   /* 0ms — «WRYYYYY!» 가 누른 그 프레임에 */
  /* 영역 원 — 참격이 도는 동안 계속 떠 있는 보랏빛 원 */
  addFx(B, { t: 'diocircle', x: b.x, y: b.y, r: DIO_S3.radius * S, life: DIO_S3.end, dur: DIO_S3.end,
    color: '#ff2e5b', color2: '#b259ff', w: 3.2 * S });
  addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 2.6, life: .5, dur: .5, color: '#b259ff' });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 4.2, life: .42, dur: .42, color: '#e9b7ff', w: 3.6 * S });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .5, r2: DIO_S3.radius * S, life: .38, dur: .38, color: '#ff2e5b', w: 2.6 * S });
  sparks(B, b.x, b.y, 14, '#e9c8ff', 1.4);
  B.shake = Math.max(B.shake, 6 * S);
  return true;
}

/* 매 프레임 — 음원 위치를 그대로 재서 스무 대를 같은 간격으로 넣는다 */
function updateDioS3(B, dt) {
  for (const b of B.balls) {
    const st = b.dioS3;
    if (!st) continue;
    if (b.dead || B.over) {               /* 죽거나 라운드가 끝나면 깔끔히 취소 */
      b.dioS3 = null; b.dioS3Root = false;
      try { DIOVOICE.stop('s3', .1); } catch (e) {}
      continue;
    }
    st.el += dt;
    const at = DIOVOICE.isPlaying('s3') ? DIOVOICE.time('s3') : -1;
    const t = at >= 0 ? at : st.el + DIO_S3.skip;   /* 음소거·디코딩 전이면 경과 시간으로 */
    b.face = st.ang;                      /* 러시 중에는 겨눈 쪽을 계속 본다 */
    /* 타격 — 늦게 도착한 프레임에서도 밀린 대수를 한꺼번에 따라잡는다 */
    while (st.n < DIO_S3.hits && t >= DIO_S3.rushAt + st.n * DIO_S3.gap) {
      st.n++;
      st.on += dioS3Hit(B, b, st, st.n);
    }
    if (!st.fin && t >= DIO_S3.finAt && st.n >= DIO_S3.hits) { st.fin = true; dioS3Finish(B, b, st); }
    if (t >= DIO_S3.end || st.el > DIO_S3.end + .6) {
      if (!st.fin) dioS3Finish(B, b, st);
      b.dioS3 = null; b.dioS3Root = false;
    }
  }
}

/* 한 번 — 원 안의 적 모두에게 넉백 0 으로 들어가고, 사방으로 참격선이 교차한다 */
function dioS3Hit(B, b, st, i) {
  const S = GS.S, R = DIO_S3.radius * S;
  const inRing = [];
  for (const t of enemiesOf(B, b)) {
    if (t.dead) continue;
    if (dist(b.x, b.y, t.x, t.y) > R + t.r) continue;      /* 360° 원 — 각도 제한 없음 */
    inRing.push(t);
  }
  inRing.sort((p, q) => dist(b.x, b.y, p.x, p.y) - dist(b.x, b.y, q.x, q.y));
  let hit = 0;
  /* 원 안에 여러 명이 있으면 가까운 셋까지 함께 맞는다 (넉백은 모두 0) */
  for (const t of inRing.slice(0, 3)) {
    const d = dealDamage(B, t, DIO_S3.dmg, b, { silent: true, noNum: true, stun: DIO_S3.stun, tag: 'dio_s3' });
    if (!d) continue;
    /* 사방으로 지나가는 참격선에 베인 상대 — 출혈 (#10447) */
    applyBleed(B, t, b, { hit: d });
    hit++;
    /* 맞은 적을 가로지르는 참격 — 몸집보다 길게 그어 «싹» 베인 느낌 */
    dioSlash(B, b, t.x, t.y, t.r * 3.0, i, true);
    if (i % 2 === 0) dioSlash(B, b, t.x, t.y, t.r * 2.2, i + 3, true);
  }
  /* 원 안 허공 — 맞는 상대가 없어도 칼날은 계속 사방으로 «싱싱싱».
     한 대에 세 줄: 원을 가로지르는 긴 선 둘과 짧은 선 하나 */
  for (let k = 0; k < 3; k++) {
    const long = k < 2;
    const aa = rnd(0, TAU), rr = rnd(.10, long ? .55 : .92) * R;
    dioSlash(B, b, b.x + Math.cos(aa) * rr, b.y + Math.sin(aa) * rr,
      long ? R * rnd(1.55, 2.05) : R * rnd(.35, .7), i + k * 2, false);
  }
  if (hit) {
    B.hitStop = Math.max(B.hitStop, .012);
    B.shake = Math.max(B.shake, 2.8 * S);
    SFX.play('slash');
  }
  return hit;
}

/* 참격선 한 줄 — 스쿠나 영역전개 참격처럼 원을 비스듬히 가로지르는 칼날 */
function dioSlash(B, b, x, y, len, i, onHit) {
  const S = GS.S;
  /* 사선 위주로 각도를 골라 서로 크게 교차하게 한다 */
  const base = (i % 6) * (Math.PI / 3) + (i % 2 ? .34 : -.22);
  const ang = base + rnd(-.16, .16);
  const col = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ff2e5b' : '#d9aaff';
  addFx(B, { t: 'dioslash', x, y, ang, len: Math.max(46 * S, len), w: (1.5 + (i % 3) * .7) * S,
    life: onHit ? .24 : .2, dur: onHit ? .24 : .2, color: col });
  /* «싱» 하고 칼날이 지나간 자리에 남는 흰 섬광 한 줄 */
  if (onHit || i % 3 === 0) {
    addFx(B, { t: 'dioslash', x, y, ang: ang + rnd(-.05, .05), len: Math.max(40 * S, len * .82),
      w: .9 * S, life: .12, dur: .12, color: '#ffffff' });
  }
  if (onHit) {
    addFx(B, { t: 'spark', x: x + rnd(-7, 7), y: y + rnd(-7, 7), vx: 0, vy: 0,
      size: (7 + (i % 3) * 3) * S, life: .15, dur: .15, color: '#fff0ff' });
    sparks(B, x, y, 3, '#ffd7f0', .85);
    if (i % 4 === 0) addFx(B, { t: 'ring', x, y, r: 6 * S, r2: Math.max(22 * S, len * .42),
      life: .22, dur: .22, color: '#ff2e5b', w: 2.2 * S });
  }
}

/* 스무 번째 참격 뒤 — 장미꽃잎이 흩날린다 (클립 마지막의 장미) */
function dioS3Finish(B, b, st) {
  const S = GS.S, R = DIO_S3.radius * S, ctr = { x: b.x, y: b.y };
  addFx(B, { t: 'ring', x: ctr.x, y: ctr.y, r: b.r * .6, r2: R * .95, life: .45, dur: .45, color: '#ff9ae4', w: 4 * S });
  sparks(B, ctr.x, ctr.y, 16, '#ffd7f0', 1.6);
  for (let i = 0; i < 18; i++) {
    const aa = rnd(0, TAU), rr = rnd(.25, 1) * R;
    addFx(B, { t: 'petal', x: ctr.x + Math.cos(aa) * rr, y: ctr.y + Math.sin(aa) * rr,
      vx: Math.cos(aa) * rnd(20, 90) * S, vy: -rnd(30, 90) * S + rnd(-20, 20) * S,
      rot: rnd(0, TAU), spin: rnd(-2.6, 2.6), size: rnd(6, 12) * S,
      life: rnd(.55, 1.05), dur: 1.05, color: i % 3 ? '#e0234a' : '#b259ff' });
  }
  if (st.on) B.shake = Math.max(B.shake, 5 * S);
  if (b.isPlayer) callout(B, 'WRYYYY!!', '#f3d6ff', st.on ? 'WRYYYY · ' + st.on + '대 명중' : 'WRYYYY · 빗나갔다');
}

/* ============================================================
   디오 각성 2번 «시생인 소환» — 잭 · 두비 · 왕첸 (사용자 요청 #4421)
   "잭, 두비, 왕첸을 캐릭터 선택창에서 빼고 디오 각성 2번 스킬에 이 세명을
    소환하는걸로 바꿔줘"
     · 셋은 디오와 같은 편(team)으로 B.balls 에 들어가므로 적 AI·탄의 대상이 된다.
     · B.summons 에 담아 두어 소환수를 관리한다.
     · 죽으면 dead 로 남아 KO 연출만 하고, 다시 쓰면 그 자리를 새로 세운다.
   사용자 요청(#4509) — "한번 소환하고 다음소환할때 부하들이 살아있어도 또 소환할수 있게".
     이제 다시 쓸 때 앞서 세운 시생인이 살아 있어도 그대로 두고 **한 세트(3명)를 더** 세운다.
     두 번 쓰면 두비·왕첸·잭이 각각 둘씩, 여섯이 함께 싸운다.
     · 새로 세우는 소환수마다 고유 번호(sumId = sum_<디오id>_<종류>_<seq>)를 붙인다.
     · 죽어 있는 같은 종류의 소환수가 있으면 그 자리(공 목록의 같은 칸)를 다시 써서
       무한정 쌓이지 않게 한다 — 살아 있는 수만큼만 늘어난다.
   사용자 요청(#4465) — 이제 셋을 한꺼번에 세우지 않고, 디오가 이름을 부르는
   그 순간에 하나씩 «똭!» 하고 세운다. 소리는 사용자가 보낸 네 클립을 이어 붙인
   dio_aw_s2.m4a(6.33초)이고, 아래 DIO_AWS2 가 그 시간표다.
   사용자 요청(#4545) — "복종해라 하고 진짜 약간의 텀을 두고 그다음에 소환하게 해줘".
     「이 디오에게 복종해라!」가 끝난 2.13초 자리에 0.55초 무음을 끼워 넣어,
     다음 대사(「그 친구의 이름은 괴인 두비」)가 2.82초에 시작한다.
   사용자 요청(#6209) — "2번스킬은 그냥 아예 컷신 없에자".
     디오 얼굴 만화 칸·자막·HUD 가림을 모두 걷어 내고, 누르는 순간 셋이 한꺼번에 나온다.
     소리는 이름 부르는 대목을 떼고 「이 디오에게 복종해라!」(0~2.13초)만 쓴다.
   사용자 요청(#6745) — "각성 2번스킬 두번째로 썼을때 한번에 소환하지말고
     원래처럼 소환하는데 이 디오에게 복종해라 대사 빼줘".
     · 한 판의 **첫 시전** — 만화 칸은 그대로 없이 아레나가 보이는 채로, 예전처럼
       디오가 이름을 부르는 순서대로 두비(3.39초) → 왕첸(4.58초) → 잭(5.64초) «똭!».
       소리는 dio_aw_s2(6.33초)를 처음부터 끝까지 그대로 쓴다.
     · **두 번째부터** — 한꺼번에 세우지 않고 똑같이 두비 → 왕첸 → 잭 순서로 세우되,
       앞의 「이 디오에게 복종해라!」(0~2.13초)와 그 뒤 0.55초 텀을 덜어 낸
       dio_aw_s2_short(2.68~6.33초를 잘라 낸 3.65초, −16 LUFS)에 맞춰 세운다
       → 0.71초 두비 · 1.90초 왕첸 · 2.96초 잭.
   ============================================================ */
const DIO_AWS2 = {
  /* 첫 시전 — 이름을 부르는 대목이 그대로 들어 있는 긴 음원(dio_aw_s2)의 시각표.
     #6209 로 만화 칸은 없어졌지만 소리·소환 순서는 예전 그대로다. */
  pops: [
    { id: 'doobie',   at: 3.39, label: '괴인 두비' },   /* 「그 친구의 이름은 괴인 두비」 */
    { id: 'wangchan', at: 4.58, label: '왕첸' },        /* 「이봐, 왕첸」 */
    { id: 'jack',     at: 5.64, label: '어둠의 잭' }     /* 「마음에 들었다, 어둠의 잭」 */
  ],
  cmdAt: 0,         /* 만화 칸이 없다 — 시작부터 아레나가 그대로 보인다 */
  endAt: 6.33,      /* 긴 음원 길이 — 마지막 대사가 끝나는 시각 */
  /* 두 번째부터 — 「이 디오에게 복종해라!」와 0.55초 텀을 덜어 낸 짧은 음원의 시각표.
     shortAt 은 긴 음원에서 잘라 낸 자리(2.68초)이고, 아래 시각은 그만큼 당긴 값이다
     (3.39-2.68 · 4.58-2.68 · 5.64-2.68). 소리 내용은 잘라 내기 전과 같은 대사다. */
  shortAt: 2.68,
  shortPops: [
    { id: 'doobie',   at: 0.71, label: '괴인 두비' },
    { id: 'wangchan', at: 1.90, label: '왕첸' },
    { id: 'jack',     at: 2.96, label: '어둠의 잭' }
  ],
  shortEndAt: 3.65, /* 짧은 음원 길이 (6.33 - 2.68) */
  hold: .10,
  lead: 0
};
/* 셋이 뭉치지 않게 — 디오가 보는 쪽을 기준으로 두비는 정면, 잭은 왼쪽, 왕첸은 오른쪽 */
const DIO_AWS2_SLOT = { doobie: 0, jack: -1.15, wangchan: 1.15 };
/* 소환수마다 붙는 고유 번호 — 같은 종류를 여러 번 불러도 서로 구별된다 */
const DIO_SUMMON_SEQ = { n: 0 };

/* 소리 시계 — 음원이 흐르는 동안에는 음원 위치를 믿는다 */
function dioSummonNow(B) {
  const Q = B && B.dioSummonSeq;
  if (!Q) return 0;
  const el = Math.max(0, (performance.now() - Q.t0) / 1000);
  let at = -1;
  const key = Q.key || 'aws2';
  if (DIOVOICE.isPlaying(key)) at = DIOVOICE.time(key);
  if (at >= 0 && Math.abs(at - el) < 1.2) return at;
  return el;
}

function spawnSummonBall(B, charId, team, owner, opt) {
  const cfg = DIO_SUMMON_CFG[charId] || { hp: 50, rMul: .78, spd: 1, cd: 3 };
  const o = opt || {};
  const s = spawnBall(B, charId, { team: team, isPlayer: false });
  s.isSummon = true;
  /* 스피드왜건 군단 분신(#7958)은 어느 화면에서 만들어져도 같은 표시·방패를 쓴다 (온라인 게스트 포함) */
  if (/^swsq\d$/.test(charId)) s.isSwSquad = true;
  s.summonOwner = owner || null;
  s.sumKind = charId;
  s.sumId = 'sum_' + (owner ? owner.id : 0) + '_' + charId + '_' + (++DIO_SUMMON_SEQ.n);
  s.maxHp = o.maxHp || cfg.hp;
  s.hp = o.hp === undefined ? s.maxHp : Math.min(s.maxHp, o.hp);
  s.r = s.char.r * GS.S * (o.rMul || cfg.rMul || .78);
  s.rMul = o.rMul || cfg.rMul || .78;
  s.spdMul = o.spd || cfg.spd || 1;
  s.mass = .5;
  s.guard = false; s.guardG = 0; s.guardCd = 999; s.guardBrokenT = 0;
  s.awk = 0; s.awkT = 0; s.hamon = 0; s.empower = 0; s.specialT = 0; s.specialCd = 99;
  s.sumCd = o.sumCd === undefined ? .55 + Math.random() * .5 : o.sumCd;
  s.sumShot = 0;
  s.spawnT = .4;
  return s;
}

/* 소환 — 디오가 이름을 부를 때마다 한 명씩 «똭!» 하고 세운다.
   살아 있는 같은 종류가 있어도 새로 한 명 더 세우고(#4509), 죽어 있는 자리가
   있으면 그 자리를 다시 쓴다(무한정 쌓이지 않게). */
function dioSummonSpawn(B, b, id, idx, label) {
  const S = GS.S, cfg = DIO_SUMMON_CFG[id];
  if (!cfg) return null;
  let s = B.summons.find(x => x.char.id === id && x.dead);
  const isNew = !s;
  if (isNew) {
    s = spawnSummonBall(B, id, b.team, b, { sumCd: .45 + idx * .35 });
    B.summons.push(s);
  }
  s.summonOwner = b;                 /* 다시 쓴 자리도 지금 디오를 주인으로 */
  s.team = b.team;
  s.sumCast = (B.dioSummonSeq && B.dioSummonSeq.cast) || 1;
  /* 이번에 부른 소환수로서 새 고유 번호 — 자리를 다시 써도 번호는 새로 붙인다 */
  s.sumId = 'sum_' + b.id + '_' + id + '_' + (++DIO_SUMMON_SEQ.n);
  const a0 = aimOf(b), base = Math.atan2(a0.y, a0.x);
  const ang = base + (DIO_AWS2_SLOT[id] || 0), rr = b.r + s.r + 36 * S;
  s.x = clamp(b.x + Math.cos(ang) * rr, B.bounds.x + s.r, B.bounds.x + B.bounds.w - s.r);
  s.y = clamp(b.y + Math.sin(ang) * rr, B.bounds.y + s.r, B.bounds.y + B.bounds.h - s.r);
  s.vx = 0; s.vy = 0;
  s.dead = false; s.koT = 0; s.hp = s.maxHp;
  s.spawnT = 0;                    /* 흐릿하게 나타나지 않는다 — 튀어나오는 순간이 곧 등장 */
  s.hitFlash = 0; s.stun = 0; s.dot = null; s.slowT = 0; s.knockT = 0;
  s.sumCd = .45 + idx * .35;
  s.face = ang; s.nameT = 1.25;   /* 이름 띠가 떠 있는 동안은 작은 체력 핑을 감춘다 */
  /* «똭!» — 사방으로 뻗는 만화식 방사선 + 흰 섬광 + 반짝이 */
  addFx(B, { t: 'summonpop', x: s.x, y: s.y, r: s.r * 4.4, life: .30, dur: .30,
    color: '#f0dcff', seed: idx * 1.7 + .4 });
  addFx(B, { t: 'ring', x: s.x, y: s.y, r: s.r * .5, r2: s.r * 4.0, life: .34, dur: .34, color: '#ffffff', w: 3.6 * S });
  addFx(B, { t: 'ring', x: s.x, y: s.y, r: s.r * .3, r2: s.r * 2.6, life: .5, dur: .5, color: '#b259ff', w: 2.6 * S });
  addFx(B, { t: 'aura', x: s.x, y: s.y, r: s.r * 1.55, life: .30, dur: .30, color: s.char.color });
  sparks(B, s.x, s.y, 16, '#fff2b0', 1.7);
  /* 이름을 부른 그 순간 — 캐릭터 위에 만화 명패가 «톡» */
  addFx(B, { t: 'summonname', x: s.x, y: s.y - s.r * 3.2, id, name: label || s.char.short || s.char.name,
    life: 1.15, dur: 1.15 });
  if (B.nums.length <= 22) B.nums.push({
    x: s.x, y: s.y - s.r * 1.25, vx: 0, vy: -18, life: .52, max: .52,
    text: '똭!', color: '#fffbc2', size: 29
  });
  B.shake = Math.max(B.shake, 9 * S);
  B.hitStop = Math.max(B.hitStop, .045);
  B.flash = Math.max(B.flash, .16); B.flashColor = '#ffffff';
  SFX.play('impact');
  /* 검증용 — 어느 시각에 누가 튀어나왔는지 */
  if (B.dioSummonSeq) {
    B.dioSummonSeq.log = B.dioSummonSeq.log || {};
    B.dioSummonSeq.log[id] = { at: +(B.dioSummonSeq.at || 0).toFixed(3), x: Math.round(s.x), y: Math.round(s.y),
      sumId: s.sumId, cast: s.sumCast || 1 };    /* 같은 종류를 여러 번 불러도 기록이 겹치지 않게 */
  }
  return s;
}

/* 발동 — 소리부터 틀고, updateDioSummonSeq 가 이름이 불리는 시각마다 하나씩 세운다.
   #6745 — 이 판의 첫 시전은 「이 디오에게 복종해라!」부터 담긴 긴 음원(aws2),
   두 번째부터는 그 대사만 덜어 낸 짧은 음원(aws2s)을 쓰되 소환 순서는 같다. */
function dioSummonStart(B, b) {
  if (!b || b.dead || !B.started || B.over) return false;
  if (B.dioSummonSeq) return false;       /* 이미 부르는 중 — 쿨다운을 쓰지 않는다 */
  B.summons = B.summons || [];
  /* 몇 번째 소환인지 — 두 번째부터는 앞서 세운 시생인이 살아 있어도 한 세트 더 세운다 */
  B.dioSummonCast = (B.dioSummonCast || 0) + 1;
  /* «한 판에 한 번» 기록 — 각성 스킬 컷신과 같은 규칙(b.awkCutinSeen)을 쓴다.
     라운드가 바뀌어도 이어지고, 새 경기에서 새 공을 만들면 처음으로 돌아간다. */
  const first = !awkCineDone(b, 'awS2');
  markAwkCine(b, 'awS2');
  const key = first ? 'aws2' : 'aws2s';
  B.dioSummonSeq = { b, t0: performance.now(), at: 0, popped: {}, lastId: null,
    cast: B.dioSummonCast, first, key,
    pops: first ? DIO_AWS2.pops : DIO_AWS2.shortPops,
    endAt: first ? DIO_AWS2.endAt : DIO_AWS2.shortEndAt };
  DIOVOICE.play(key);                     /* 0ms — 첫 시전은 「이 디오에게 복종해라!」부터 */
  /* 이전 안내 띠·말풍선이 소환 연출 위로 비치지 않게 */
  try { if (typeof UI !== 'undefined' && UI.el && UI.el.hint) UI.el.hint.classList.remove('on'); } catch (e) {}
  B.bubbles.length = 0;
  B.flash = Math.max(B.flash, .18); B.flashColor = '#b259ff';
  B.shake = Math.max(B.shake, 8 * GS.S);
  SFX.play('impact');
  return true;
}

/* 매 프레임 — 음원의 이름 시각에 맞춰 한 명씩 세운다 */
function updateDioSummonSeq(B) {
  const Q = B && B.dioSummonSeq;
  if (!Q) return;
  const b = Q.b;
  if (!b || b.dead || B.over) {
    B.dioSummonSeq = null;
    try { document.body.classList.remove('dio-s2-cine'); } catch (e) {}
    try { DIOVOICE.stop('aws2s', .12); DIOVOICE.stop('aws2', .12); } catch (e) {}
    return;
  }
  const at = dioSummonNow(B);
  Q.at = at;
  /* #6209 — 만화 칸이 없어졌으므로 HUD 를 가리지 않는다 (아레나는 처음부터 그대로) */
  const pops = Q.pops || DIO_AWS2.pops;
  pops.forEach((p, i) => {
    if (Q.popped[p.id] == null && at >= p.at) {
      Q.popped[p.id] = at;
      Q.lastId = p.id;
      Q.lastAt = at;
      dioSummonSpawn(B, b, p.id, i, p.label);
    }
  });
  const endAt = Q.endAt == null ? DIO_AWS2.endAt : Q.endAt;
  if (at >= endAt + DIO_AWS2.hold) {
    B.dioSummonSeq = null;
    try { document.body.classList.remove('dio-s2-cine'); } catch (e) {}
  }
}

/* 소환수 조종 — 적에게 다가가 저마다의 기술을 쓴다 (일반 AI와 다른 전용 동작) */
function summonControl(B, b, dt) {
  b.sumCd = Math.max(0, (b.sumCd || 0) - dt);
  /* 디오가 쓰러지면 시생인도 함께 무너진다 */
  if (!b.summonOwner || b.summonOwner.dead) {
    b.hp = 0; b.dead = true; b.koT = 0;
    b.move.x = 0; b.move.y = 0;
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: b.r * 2.4, life: .4, dur: .4, color: b.char.color, w: 2.4 * GS.S });
    return;
  }
  const t = nearestEnemy(B, b);
  b.ai.target = t;
  /* 스피드왜건 군단(#7958) — 적을 쫓지 않고 주인 대형을 지키며 따라온다 */
  if (b.isSwSquad) { swSquadCloneControl(B, b, dt); return; }
  if (!t) { b.move.x *= .7; b.move.y *= .7; return; }
  const S = GS.S, d = dist(b.x, b.y, t.x, t.y) || 1;
  const nx = (t.x - b.x) / d, ny = (t.y - b.y) / d;
  if (b.char.id === 'tattoo') {
    /* 스피드왜건의 건달 — 돌진해서 박치기 (#5158) */
    swTattooMove(B, b, dt, t, d, nx, ny);
    if (b.dead) return;
  } else if (b.char.id === 'amato') {
    /* 스피드왜건의 건달 — 붙어서 4연타 (#5158) */
    swAmatoMove(B, b, dt, t, d, nx, ny);
    if (b.dead) return;
  } else if (b.char.id === 'wangchan') {
    /* 왕첸 — 디오 곁을 따라다니며 힐한다 (적과는 거리를 둔다) */
    const o = b.summonOwner;
    const dx = o.x - b.x, dy = o.y - b.y, dd = Math.hypot(dx, dy) || 1;
    const want = o.r + b.r + 46 * S;
    const k = dd > want ? 1 : (dd < want * .6 ? -.6 : 0);
    b.move.x = dx / dd * k - ny * .22;
    b.move.y = dy / dd * k + nx * .22;
    if (b.sumCd <= 0) summonHeal(B, b);
  } else {
    /* 잭·두비 — 적에게 다가가서 기술. 서로 다른 거리를 유지해 한덩어리로 뭉치지 않는다 */
    const near = (b.char.id === 'doobie' ? 285 : 205) * S;
    const drift = (b.char.id === 'doobie' ? .34 : -.3);
    const k = d > near ? 1 : (d < near * .6 ? -.45 : 0);
    b.move.x = nx * k - ny * drift;
    b.move.y = ny * k + nx * drift;
    if (b.char.id === 'jack') { if (b.sumCd <= 0 && d < 520 * S) summonJackKnives(B, b); }
    else if (b.char.id === 'doobie') { if (b.sumCd <= 0 && d < 620 * S) summonDoobieSnakes(B, b); }
  }
  /* 동료끼리 겹치지 않게 — 가까우면 서로 밀아낸다 (디오와도 붙지 않는다) */
  for (const o of B.balls) {
    if (o === b || o.dead || o.team !== b.team) continue;
    const dx = b.x - o.x, dy = b.y - o.y, dd = Math.hypot(dx, dy) || 1;
    const want = b.r + o.r + (o.isSummon ? 24 * S : 20 * S);
    if (dd < want) {
      const kk = (want - dd) / want;
      b.move.x += dx / dd * kk * 2.2;
      b.move.y += dy / dd * kk * 2.2;
    }
  }
  /* 벽에 몰리지 않게 안쪽으로 살짝 민다 */
  const bx = B.bounds, m = 60 * S;
  if (b.x < bx.x + m) b.move.x += .9;
  if (b.x > bx.x + bx.w - m) b.move.x -= .9;
  if (b.y < bx.y + m) b.move.y += .9;
  if (b.y > bx.y + bx.h - m) b.move.y -= .9;
}

/* 잭 — 사방 360°로 나이프 12자루를 뿌린다 */
function summonJackKnives(B, b) {
  const S = GS.S, n = 12;
  b.sumCd = DIO_SUMMON_CFG.jack.cd;
  b.castFlash = .3;
  const off = (b.sumShot || 0) * .13;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + off;
    addProj(B, {
      kind: 'knife', x: b.x + Math.cos(a) * (b.r + 4), y: b.y + Math.sin(a) * (b.r + 4),
      vx: Math.cos(a) * 620 * S, vy: Math.sin(a) * 620 * S,
      dmg: 6, owner: b, color: '#e6eef8', life: .95, r: 8 * S,
      pierce: 0, bounces: 0, knock: 110, spin: a
    });
  }
  b.sumShot = (b.sumShot || 0) + 1;
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 3.2, life: .35, dur: .35, color: '#dbe9ff', w: 3 * S });
  sparks(B, b.x, b.y, 8, '#dbe9ff', 1);
  SFX.play('shoot');
  B.shake = Math.max(B.shake, 3 * S);
}

/* 두비 — 자루(머리)에서 독사 3마리. 뱀은 적을 물면 그 자리에서 사라진다(pierce 0) */
function summonDoobieSnakes(B, b) {
  const S = GS.S;
  b.sumCd = DIO_SUMMON_CFG.doobie.cd;
  b.castFlash = .3;
  const t = (b.ai.target && !b.ai.target.dead) ? b.ai.target : nearestEnemy(B, b);
  const base = t ? Math.atan2(t.y - b.y, t.x - b.x) : Math.atan2(b.aim.y, b.aim.x);
  for (let i = -1; i <= 1; i++) {
    const ang = base + i * .34;
    addProj(B, {
      kind: 'snake', x: b.x + Math.cos(ang) * (b.r + 5), y: b.y + Math.sin(ang) * (b.r + 5),
      vx: Math.cos(ang) * 380 * S, vy: Math.sin(ang) * 380 * S,
      dmg: 9, owner: b, color: '#c06bd8', life: 2.8, r: 9.5 * S, home: 3.4,
      poison: { dur: 2.6, dmg: 2 }, knock: 40, pierce: 0, bounces: 0
    });
  }
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: b.r * 2.6, life: .3, dur: .3, color: '#c06bd8', w: 2.6 * S });
  SFX.play('hiss');
}

/* 왕첸 — 반경 안의 아군(디오 · 다른 시생인 · 자기)을 회복. 다친 아군이 없으면 쿨만 조금 흘린다 */
function summonHeal(B, b) {
  const S = GS.S, R = 300 * S;
  const mates = B.balls.filter(o => !o.dead && o.team === b.team && dist(b.x, b.y, o.x, o.y) <= R + o.r);
  const hurt = mates.filter(o => o.hp < o.maxHp - .5);
  if (!hurt.length) { b.sumCd = .35; return; }
  b.sumCd = DIO_SUMMON_CFG.wangchan.cd;
  b.castFlash = .32;
  hurt.forEach(o => healBall(B, o, 9));
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: R, life: .55, dur: .55, color: '#7bf5a0', w: 4 * S });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .5, r2: R * .7, life: .7, dur: .7, color: '#ffe38a', w: 2.4 * S });
  sparks(B, b.x, b.y, 14, '#b6ffca', 1.2);
  SFX.play('buff');
}

/* ============================================================
   스피드왜건 3번(각성 전) «오거 스트리트 소환» — 타투 · 아마토 (사용자 요청 #5158)
   "타투는 돌진해서 박치기해 40데미지에 벽꿍까지 하고 박치기해서 맞췄을때 사라지게
    아마토는 일반공격 4타를 다 때리고 사라지게 해줘 딜은 6-7-8-15로"
   · 둘은 디오의 시생인과 같은 소환수(isSummon)라 적 AI·탄의 대상이 되고,
     체력 80을 다 잃거나 주인이 쓰러지면 함께 사라진다.
   · 타투 — 가장 가까운 적에게 돌진 → 박치기(40) → 크게 날려 벽꿍 → 그 자리에서 연기로 사라짐
   · 아마토 — 적에게 붙어 4연타(6 · 7 · 8 · 15) → 마지막 타 뒤 연기로 사라짐
   ============================================================ */
const SW_SUMMON_SEQ = { n: 0 };

/* 한 명을 부른다 — 죽어 있는 같은 건달이 있으면 그 자리를 다시 쓴다(계속 쌓이지 않게).
   다시 쓰기로 이미 서 있는 같은 건달이 있으면 그도 그 자리에서 다시 부른다(둘이 겹치지 않게). */
function swSummonOne(B, charId, owner, idx) {
  const S = GS.S, cfg = SW_SUMMON_CFG[charId];
  if (!cfg) return null;
  B.summons = B.summons || [];
  let s = B.summons.find(x => x.char.id === charId && x.summonOwner === owner && x.dead)
       || B.summons.find(x => x.char.id === charId && x.dead);
  if (!s) s = B.summons.find(x => x.char.id === charId && x.summonOwner === owner);
  if (!s) {
    s = spawnSummonBall(B, charId, owner.team, owner, { maxHp: cfg.hp, rMul: cfg.rMul, spd: cfg.spd });
    B.summons.push(s);
  }
  s.summonOwner = owner;
  s.team = owner.team;
  s.sumKind = charId;
  s.sumId = 'sum_' + owner.id + '_' + charId + '_' + (++SW_SUMMON_SEQ.n);
  s.sumCast = (s.sumCast || 0) + 1;
  /* 주인 앞쪽 좌우에 나란히 — 두 건달이 서로 붙지 않게 */
  const a0 = aimOf(owner), base = Math.atan2(a0.y, a0.x);
  const ang = base + (idx ? .95 : -.95), rr = owner.r + s.r + 26 * S;
  s.x = clamp(owner.x + Math.cos(ang) * rr, B.bounds.x + s.r, B.bounds.x + B.bounds.w - s.r);
  s.y = clamp(owner.y + Math.sin(ang) * rr, B.bounds.y + s.r, B.bounds.y + B.bounds.h - s.r);
  s.vx = 0; s.vy = 0;
  s.dead = false; s.koT = 0; s.hp = s.maxHp;
  s.spawnT = 0; s.hitFlash = 0; s.stun = 0; s.dot = null; s.slowT = 0;
  s.knockT = 0; s.knockSpd = 0; s.kickFly = 0; s.wallSlamCd = 0; s.slamDampT = 0;
  s.guard = false; s.guardG = 0; s.guardCd = 999; s.guardBrokenT = 0;
  s.poofGone = false; s.sumCd = 0; s.sumShot = 0;
  /* 전용 동작 상태 — rush(달려든다) → hit/combo → 사라짐.
     swT0·swClk — 주인의 3번 시계(음원 위치) 위에서 «언제 때릴지»를 잰다 (#6023) */
  s.swState = 'rush'; s.swT = 0; s.swHit = 0; s.swAge = 0; s.swDash = false;
  s.swT0 = (owner && owner.swS3) ? (owner.swS3.t || 0) : 0; s.swClk = 0;
  s.face = base; s.nameT = 1.05;
  /* «똭!» — 디오의 시생인과 같은 등장 연출 */
  addFx(B, { t: 'summonpop', x: s.x, y: s.y, r: s.r * 4.0, life: .28, dur: .28, color: '#ffe6c4', seed: idx * 1.9 + .6 });
  addFx(B, { t: 'ring', x: s.x, y: s.y, r: s.r * .5, r2: s.r * 3.6, life: .32, dur: .32, color: '#ffffff', w: 3.4 * S });
  addFx(B, { t: 'aura', x: s.x, y: s.y, r: s.r * 1.5, life: .3, dur: .3, color: s.char.color });
  sparks(B, s.x, s.y, 12, '#fff2b0', 1.5);
  addFx(B, { t: 'summonname', x: s.x, y: s.y - s.r * 3.2, id: charId,
    name: cfg.label || s.char.short, life: 1.05, dur: 1.05 });
  if (B.nums.length <= 22) B.nums.push({
    x: s.x, y: s.y - s.r * 1.25, vx: 0, vy: -18, life: .5, max: .5,
    text: '똭!', color: '#fffbc2', size: 26
  });
  return s;
}

/* 3번 발동 — 소리(sw_s3, 4.85초 통짜)를 한 번 틀고, 그 소리 위의 박자마다 동작이 따라온다 (#6023).
   0.00 «가진 걸 몽땅 빼앗게!» + 주먹 → 1.44 타투 «으가아아!» → 2.10 박치기(40 + 벽꿍)
   → 3.30 아마토 «이뵤오—!» → 3.98 첫 주먹 → 4.76 마지막 15 대(«이거나 먹어라!»). */
function speedwagonS3(B, b) {
  if (!b || b.dead || !B.started || B.over) return false;
  if (!SW_SUMMON_CFG.tattoo) return false;
  /* 다시 쓰면 이전 예약을 버리고(= 새 seq) 소리를 처음부터 다시 튼다 */
  b.swS3 = { seq: (b.swS3 ? (b.swS3.seq || 0) + 1 : 1), t: 0, phase: 'cast',
             tattooAt: SW_S3.cue.tattoo, amatoAt: SW_S3.cue.amato,
             tattoo: 0, amatoAtT: 0, done: false };
  /* 소리는 한 번만, 통째로 — 토막 사이를 잇던 «끊김»도, 앞 소리를 자르던 곳도 없다 */
  swCueSum(B, b, 's3');
  /* 주먹 — 앞으로 내지르는 동작 + 맞는 자리의 충격 */
  const a = aimOf(b);
  const ang = Math.atan2(a.y, a.x);
  b.face = ang;
  b.atkAnimT = Math.max(b.atkAnimT || 0, .26);
  b.castFlash = Math.max(b.castFlash || 0, .3);
  addFx(B, { t: 'cross', x: b.x + a.x * b.r * 1.5, y: b.y + a.y * b.r * 1.5, ang,
    len: 78 * GS.S, life: .26, dur: .26, color: '#ffe9a8' });
  addFx(B, { t: 'ring', x: b.x + a.x * b.r, y: b.y + a.y * b.r, r: b.r * .4, r2: b.r * 2.6,
    life: .3, dur: .3, color: '#ffffff', w: 3 * GS.S });
  B.shake = Math.max(B.shake, 5 * GS.S);
  SFX.play('whirl');
  return true;
}

/* ============================================================
   스피드왜건 각성 1번 — 「스피드왜건 재단」 (#6295)
   사용자 요청: "스피드왜건 각성 1번스킬로 맵 중앙에 이 스피드왜건 제단 만든다음
   상대가 3번 부딪치면 제단이 반갈죽 나게해주고 1번째는 20딜 두번째는 30딜
   마지막은 반갈죽나면서 터지면서 50딜에 벽꿍까지 해줘"

   · 누르면 아레나 한가운데에 재단 건물이 솟아올라 길을 막는 기둥이 된다(공은 튕겨 나간다).
   · 상대 공이 부딪힐 때마다 균열이 늘어난다 — 1타 20 · 2타 30 · 3타 반갈죽(50 + 벽꿍).
   · 한 번 부딪힌 뒤 0.42초는 다시 세지 않는다(한 번 스치는 동안 3타가 다 들어가지 않게).
   · 다시 누르면 새로 갈아 세운다 — 여러 채가 겹쳐 쌓이지 않는다.
   ============================================================ */
const SW_FOUND = {
  /* 건물 너비 (× GS.S). 315 → 441 (×1.4) — 사용자 요청 "스피드왜건 제단크기 늘려줘" (#6697).
     412 화면에서 219px → 306px 로 커져 아레나 폭(396px)의 77%를 차지하고, 그래도 양옆에
     공 지름(≈40px)보다 넓은 통로가 남는다. 그리는 크기·충돌 박스·반갈죽 조각이 모두 이 값을 쓴다. */
  w: 441,
  aspect: 345 / 764,      /* 그림 원본 비율 */
  dmg: [20, 30, 50],      /* 1타 · 2타 · 3타(반갈죽) */
  hitCd: .42,             /* 한 공이 연달아 세는 것을 막는 간격 */
  knock: [300, 340, 1180],/* 튕겨 나가는 힘 — 3타만 «로켓» 비행으로 벽까지 */
  riseT: .42,             /* 솟아오르는 시간 */
  breakT: 1.05,           /* 반갈죽 조각이 흩어져 사라지는 시간 */
  /* 판정 상자 = 그리는 그림의 가장자리 (#6810). 예전에는 .44/.42 로 안쪽으로 줄여 두어
     그림에 공이 절반 넘게 파고들어도 안 맞았다(412 화면에서 좌우 18px · 위아래 10px 틈).
     이제 그림 윤곽과 같은 .49 로 두어 «닿으면 맞는다». 그래도 건물(306px)과 아레나(396px)
     사이 통로는 48px 로 공 지름(≈40px)보다 넓게 남는다. */
  boxW: .49, boxH: .49,
  /* 설치 — 스피드왜건 둘레 «설치 반경» 안에서 원하는 자리에 세운다 (#6810) */
  range: 275,             /* 스피드왜건 중심에서 설치 지점까지 최대 거리 (× GS.S).
                             412 화면에서 191px — 설치 범위 원(지름 382px)이 아레나 폭(396px)
                             안에 들어와 어디까지 놓을 수 있는지 한눈에 보인다. */
  edge: 5                 /* 건물이 아레나 벽에서 떨어지는 최소 간격 (× GS.S) */
};

/* 조준 중인 설치 지점 — 버튼을 누르고 끄는 동안의 손가락 이동량(월드 px).
   UI(60-ui)가 채우고, 그리기(50-render)가 읽어 «설치 범위 원 + 재단 미리보기»를 그린다. */
const SWF_AIM = { on: false, ox: 0, oy: 0, ax: 0, ay: 0, drag: false };

/* 설치 지점을 아레나 안으로 당긴다 — 건물이 벽 밖으로 삐져나가지 않게 (#6810) */
function swFoundPlace(B, x, y) {
  const S = GS.S, bx = B.bounds;
  const w = SW_FOUND.w * S, h = w * SW_FOUND.aspect;
  const hw = w * SW_FOUND.boxW, hh = h * SW_FOUND.boxH, m = SW_FOUND.edge * S;
  const cx = clamp(x, bx.x + hw + m, bx.x + bx.w - hw - m);
  const cy = clamp(y, bx.y + hh + m, bx.y + bx.h - hh - m);
  return { x: cx, y: cy, clamped: (Math.abs(cx - x) > .5 || Math.abs(cy - y) > .5) };
}

/* 조준 중인 설치 지점 — 버튼을 누를 때 잡아 둔 자리(ax·ay) 에서 손가락이 움직인 만큼
   옮기고, 스피드왜건 둘레 «설치 반경» 안 · 아레나 안쪽으로 당긴다 (#6810).
   자리는 누를 때 한 번만 잡으므로, 조준 중에 적이 움직여도 미리보기가 저 혼자 흘러가지 않는다. */
function swFoundAimPoint(B, b) {
  const S = GS.S, R = SW_FOUND.range * S;
  let x = SWF_AIM.ax + (SWF_AIM.ox || 0);
  let y = SWF_AIM.ay + (SWF_AIM.oy || 0);
  const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy);
  if (d > R) { x = b.x + dx / d * R; y = b.y + dy / d * R; }
  const far = d > R + .5;
  const p = swFoundPlace(B, x, y);
  p.far = far;
  return p;
}

/* 끌지 않고 짧게 탭했을 때 — 가장 가까운 적 쪽, 스피드왜건과 적 사이 적당한 거리 (#6810) */
function swFoundAutoPoint(B, b) {
  const S = GS.S, R = SW_FOUND.range * S;
  const t = nearestEnemy(B, b, 0);
  let dx = 0, dy = -1, d = R * .62;
  if (t) {
    const n = norm(t.x - b.x, t.y - b.y);
    if (n.l > .01) { dx = n.x; dy = n.y; }
    d = clamp(dist(b.x, b.y, t.x, t.y) * .55, R * .3, R);
  } else {
    const a = norm(b.aim.x || 0, b.aim.y || -1);
    if (a.l > .01) { dx = a.x; dy = a.y; }
  }
  return swFoundPlace(B, b.x + dx * d, b.y + dy * d);
}

/* ============================================================
   스피드왜건 각성 1번 — 「스피드왜건 군단」 (#7958 → #8197)
   사용자 요청: "스피드왜건 각성 1번 스킬을 이 밈 5마리 따라하기로 해줘"
             → "각성 1번 중첩되게 해줘 — 5 → 10 → 15…" (#8197)
   (예전 «스피드왜건 재단» 건물 소환은 이제 각성 3번(궁)이 맡는다)

   · 누르면 스피드왜건 둘레 오각형으로 밈 얼굴 분신 5마리가 «뽁!» 하고 선다 — 체력 100씩.
   · 다시 누르면 살아 있는 분신은 그대로 두고 5마리가 «더» 생긴다 (5 → 10 → 15 … 최대 30).
     겹이 늘 때마다 한 겹 바깥 링으로 퍼지고 각도가 비켜 앞 겹 사이에 서서, 겹쳐도 서로 가리지 않는다.
   · 5마리는 주인이 걷는 대로 대형을 지키며 따라오고(아레나 벽 안쪽으로 당김), 대형에서
     멀어지면 더 빠르게 따라잡는다.
   · 주인이 기본 공격을 하면 같은 방향으로 함께 주먹을 뻗는다 — 한 마리당 2(본체의 25%).
   · 주인이 방어를 올리면 다 같이 방패를 세운다 — 받는 피해 65% 경감(takenMul).
   · 주인이 다른 스킬을 쓰면 미니 판으로 따라 한다 — 작은 톱니 모자 · 작은 보급 상자 ·
     작은 치유 · «뽁!» 연기. 자기 자신(awS1)은 절대 따라 하지 않는다(무한 증식 금지).
   · 적의 공격·스킬·맵 기믹에 맞아 체력이 0이 되면 그 자리에서 사라지고,
     주인이 쓰러지거나 판이 끝나면 함께 걷힌다.
   ============================================================ */

/* 지금 살아 있는 분신 (군단) */
function swSquadList(B, owner) {
  const out = [];
  for (const s of B.balls) if (s.isSwSquad && s.summonOwner === owner) out.push(s);
  return out;
}

/* 대형 자리 — 5마리씩 한 겹. 겹이 늘면 바깥 링으로 퍼지고,
   링마다 각도를 «비켜» 앞 링 분신 사이에 서게 한다 (#8197). */
function swSquadRing(slot) {
  const i = Math.max(0, slot | 0);
  const ring = Math.floor(i / SW_SQUAD.n);
  const k = i % SW_SQUAD.n;
  const a = -Math.PI / 2 + (k / SW_SQUAD.n) * TAU + ring * SW_SQUAD.ringTurn;
  const R = SW_SQUAD.orbitR * (1 + ring * SW_SQUAD.ringStep) * GS.S;
  return { ring, a, R };
}

/* 한 마리 만들기 — 이미 있던 자리(번호)는 그대로 쓰고 체력·자리만 새로 잡는다 */
function swSquadSummon(B, b, s, i) {
  const S = GS.S, bx = B.bounds;
  s.isSwSquad = true;
  s.summonOwner = b;
  s.team = b.team;
  s.sumKind = s.char.id;
  s.swSlot = i;
  s.maxHp = SW_SQUAD.hp; s.hp = SW_SQUAD.hp;
  s.dead = false; s.koT = 0;
  s.stun = 0; s.freezeT = 0; s.shockT = 0; s.bleed = null; s.dot = null;
  s.slowT = 0; s.knockT = 0; s.knockSpd = 0; s.kickFly = 0; s.slamDampT = 0;
  s.swGuard = false; s.swAtkCd = 0; s.takenMul = 1;
  s.spdMul = SW_SQUAD.spd;
  s.guard = false; s.guardCd = 999; s.guardG = 0;
  s.aim = { x: Math.cos(b.face || 0), y: Math.sin(b.face || 0) };
  /* 오각형 자리 — 주인 앞(+)에서 시작해 시계방향. 겹이 쌓이면 바깥 링으로 (#8197) */
  const ring = swSquadRing(i);
  const a = ring.a, R = ring.R;
  s.x = clamp(b.x + Math.cos(a) * R, bx.x + s.r, bx.x + bx.w - s.r);
  s.y = clamp(b.y + Math.sin(a) * R, bx.y + s.r, bx.y + bx.h - s.r);
  s.vx = 0; s.vy = 0; s.face = Math.atan2(b.y - s.y, b.x - s.x);
  s.spawnT = 0; s.hitFlash = 0; s.nameT = .35;
  s.atkAnimT = .22; s.squash = Math.max(s.squash || 0, .1);
  /* ⏱ 살아 있는 시간 (#9130) — «자기 소환 시점» 부터 10초. 다시 소환하면 새로 10초.
     시계는 B.t(전장 시계)로 재므로 기절·경직으로 제어가 멈춰도 그대로 흘러간다. */
  s.swBorn = B.t;
  s.swLife = SW_SQUAD.life;
  /* «뽁!» — 만화식 방사선 + 흰 테 + 복숭아빛 연기 */
  addFx(B, { t: 'summonpop', x: s.x, y: s.y, r: s.r * 3.4, life: .26, dur: .26,
    color: '#ffe6c4', seed: i * 1.9 + .6 });
  addFx(B, { t: 'ring', x: s.x, y: s.y, r: s.r * .5, r2: s.r * 3.2, life: .3, dur: .3, color: '#ffffff', w: 3 * S });
  addFx(B, { t: 'aura', x: s.x, y: s.y, r: s.r * 1.6, life: .28, dur: .28, color: '#ffcf8a' });
  addFx(B, { t: 'poof', x: s.x, y: s.y, r: s.r * 2.6, life: .34, dur: .34, color: '#ffe0b8' });
  sparks(B, s.x, s.y, 9, '#fff2b0', 1.3);
  return s;
}

/* 발동 — 5마리를 «더» 세운다(살아 있는 분신은 그대로 둔다) → 5 · 10 · 15 … 최대 30 (#8197) */
function speedwagonAwS1(B, b, o) {
  if (!b || b.dead || !B.started || B.over) return false;
  const S = GS.S;
  const all = swSquadList(B, b);
  const alive = all.filter(s => !s.dead);
  /* 안전 상한 — 브라우저가 버티는 30마리에서 멈춘다 (더 눌러도 쿨만 돌고 늘지 않는다) */
  if (alive.length >= SW_SQUAD.max) {
    if (b.isPlayer) callout(B, '스피드왜건 군단 최대!', '#ffd27a', SW_SQUAD.max + '마리');
    return true;
  }
  /* 자리 번호 — 살아 있는 분신이 쓰지 않는 가장 작은 자리부터 채운다.
     쓰러진 분신의 자리는 새 분신이 이어받으므로 ball 배열이 무한정 늘지 않는다. */
  const used = {};
  for (const s of alive) used[s.swSlot | 0] = 1;
  const slots = [];
  for (let k = 0; k < SW_SQUAD.max && slots.length < SW_SQUAD.n; k++) if (!used[k]) slots.push(k);
  const dead = all.filter(s => s.dead);
  for (const slot of slots) {
    let s = dead.pop();
    if (!s) {
      s = spawnSummonBall(B, SW_SQUAD_CHARS[slot % SW_SQUAD_CHARS.length].id, b.team, b,
        { maxHp: SW_SQUAD.hp, rMul: SW_SQUAD.rMul, spd: SW_SQUAD.spd });
      B.summons = B.summons || [];
      B.summons.push(s);
    }
    swSquadSummon(B, b, s, slot);
  }
  const total = alive.length + slots.length;
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: SW_SQUAD.orbitR * S * (1 + Math.floor((total - 1) / SW_SQUAD.n) * SW_SQUAD.ringStep) * 1.6, life: .5, dur: .5, color: '#ffd27a', w: 4 * S });
  sparks(B, b.x, b.y, 18, '#ffe9a8', 1.6);
  B.shake = Math.max(B.shake, 7 * S);
  B.flash = Math.max(B.flash, .12); B.flashColor = '#ffe6c4';
  SFX.play('whirl');
  if (b.isPlayer) callout(B, '스피드왜건 군단!', '#ffd27a', '밈 ' + total + '마리가 따라 한다');
  return true;
}

/* ⏱ 분신 수명 — 소환된 순간부터 10초 (#9130)
   전장이 컷신·히트스톱으로 멈춰 있어도, 아니면 분신이 기절·경직으로 제어를 못 받아도
   시계는 B.t 로 계속 간다. 만료된 분신은 먼저 나온 순서대로 연기로 사라지고,
   그 자리는 다시 쓸 때 새 분신이 이어받는다(swSlot 재사용). */
function tickSwSquadLife(B) {
  const S = GS.S;
  for (const s of B.balls) {
    if (!s.isSwSquad || s.dead) continue;
    if (typeof s.swBorn !== 'number') s.swBorn = B.t;
    const left = SW_SQUAD.life - (B.t - s.swBorn);
    s.swLife = left;
    if (left > 0) continue;
    s.dead = true; s.hp = 0; s.koT = 0;
    s.move.x = 0; s.move.y = 0;
    addFx(B, { t: 'poof', x: s.x, y: s.y, r: s.r * 2.6, life: .32, dur: .32, color: '#ffe0b8' });
    addFx(B, { t: 'ring', x: s.x, y: s.y, r: s.r * .6, r2: s.r * 2.2, life: .3, dur: .3, color: '#ffcf8a', w: 2 * S });
    sparks(B, s.x, s.y, 6, '#ffe9a8', .9);
  }
}

/* 주인을 따라오는 분신 한 마리 — 대형 유지 · 방어 미러 · 주인 없으면 소멸 */
function swSquadCloneControl(B, s, dt) {
  const S = GS.S, o = s.summonOwner, bx = B.bounds;
  s.swAtkCd = Math.max(0, (s.swAtkCd || 0) - dt);
  /* 분신은 각성하지 않는다 — 각성 오라·게이지가 붙지 않게 */
  s.awkT = 0; s.awk = 0; s.specialT = 0;
  /* 주인이 쓰러지면 분신도 함께 연기로 사라진다 */
  if (!o || o.dead) {
    if (!s.dead) {
      s.dead = true; s.hp = 0; s.koT = 0;
      addFx(B, { t: 'poof', x: s.x, y: s.y, r: s.r * 2.6, life: .32, dur: .32, color: '#ffe0b8' });
      addFx(B, { t: 'ring', x: s.x, y: s.y, r: s.r * .6, r2: s.r * 2.2, life: .3, dur: .3, color: '#ffcf8a', w: 2 * S });
    }
    s.move.x = 0; s.move.y = 0;
    return;
  }
  /* 방어 미러 — 주인이 방패를 세우면 다 같이 방패를 세운다 */
  const g = !!o.guard;
  if (g !== !!s.swGuard) {
    s.swGuard = g;
    s.guardFlash = g ? .3 : 0;
    if (g) addFx(B, { t: 'ring', x: s.x, y: s.y, r: s.r * 1.05, r2: s.r * 2.1, life: .26, dur: .26, color: '#9fe8ff', w: 2.6 * S });
  }
  s.takenMul = g ? SW_SQUAD.guardTaken : 1;
  /* 대형 자리 — 주인 중심 오각형(겹이 쌓이면 바깥 링), 아레나 벽 안쪽으로 당긴다 */
  const slot = swSquadRing(s.swSlot || 0);
  const a = slot.a, R = slot.R;
  const tx = clamp(o.x + Math.cos(a) * R, bx.x + s.r, bx.x + bx.w - s.r);
  const ty = clamp(o.y + Math.sin(a) * R, bx.y + s.r, bx.y + bx.h - s.r);
  const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
  /* 대형에서 벌어진 만큼 더 빨리 달려 따라잡는다 */
  const lag = clamp((d - 60 * S) / (SW_SQUAD.far * S), 0, 1);
  s.spdMul = SW_SQUAD.spd * (1 + lag * 1.5);
  if (d > SW_SQUAD.leash * S) {
    s.move.x = dx / d; s.move.y = dy / d;
  } else {
    s.move.x *= .6; s.move.y *= .6;
  }
  /* 동료 분신끼리 겹치지 않게 살짝 밀어낸다 */
  for (const m of swSquadList(B, o)) {
    if (m === s || m.dead) continue;
    const mx = s.x - m.x, my = s.y - m.y, md = Math.hypot(mx, my) || 1;
    const want = s.r + m.r + 4 * S;
    if (md < want) {
      const k = (want - md) / want;
      s.move.x += mx / md * k * 1.6; s.move.y += my / md * k * 1.6;
    }
  }
  /* 벽에 몰리지 않게 안쪽으로 */
  const m60 = 40 * S;
  if (s.x < bx.x + m60) s.move.x += .7;
  if (s.x > bx.x + bx.w - m60) s.move.x -= .7;
  if (s.y < bx.y + m60) s.move.y += .7;
  if (s.y > bx.y + bx.h - m60) s.move.y -= .7;
}

/* 주인이 기본 공격 — 5마리가 같은 방향으로 함께 주먹을 뻗는다 (한 마리당 2)
   주인이 노린 적이 분신의 팔길이 안에 있으면 그 적을 향해 (같은 적에게 다 같이 달라붙어 연타),
   아니면 주인과 같은 방향으로 허공을 친다. */
function swSquadMirrorBasic(B, owner, ang) {
  if (!owner || owner.dead) return;
  const S = GS.S;
  const list = swSquadList(B, owner).filter(s => !s.dead);
  if (!list.length) return;
  const L = SW_SQUAD.basicReach * S;
  const tgt = nearestEnemy(B, owner, 0);
  for (const s of list) {
    let a0 = ang;
    if (tgt && !tgt.dead) {
      const da = Math.atan2(tgt.y - s.y, tgt.x - s.x);
      if (dist(s.x, s.y, tgt.x, tgt.y) < L + tgt.r + 10 * S) a0 = da;
    }
    const ax = Math.cos(a0), ay = Math.sin(a0);
    s.face = a0; s.atkAnimT = .2; s.squash = Math.max(s.squash || 0, .07);
    const hx0 = s.x + ax * s.r * .45, hy0 = s.y + ay * s.r * .45;
    const hx1 = s.x + ax * L, hy1 = s.y + ay * L;
    const hits = lineHit(B, s, hx0, hy0, hx1, hy1, SW_SQUAD.basicHalfW * S, SW_SQUAD.basicDmg,
      { knock: 80, stun: .02 });
    addFx(B, { t: 'cross', x: hx0 + ax * L * .5, y: hy0 + ay * L * .5, ang: a0,
      len: 46 * S, life: .18, dur: .18, color: '#ffe9a8' });
    if (!hits) continue;
    addFx(B, { t: 'ring', x: hx1, y: hy1, r: 3, r2: 18 * S, life: .2, dur: .2, color: '#ffcf8a', w: 2 * S });
    sparks(B, hx1, hy1, 4, '#ffe0a8', .8);
  }
}

/* 주인이 스킬 — 미니 판으로 따라 한다 */
function swSquadMirrorSkill(B, owner, slot, st) {
  if (!owner || owner.dead || !st) return;
  if (st.awS1) return;                    /* 자기 자신은 따라 하지 않는다 */
  const S = GS.S;
  const list = swSquadList(B, owner).filter(s => !s.dead);
  if (!list.length) return;
  const a = aimOf(owner), base = Math.atan2(a.y, a.x);
  /* 각성 2번 «재단 보급 투하» — 분신들이 같이 투하하는 것은 이제 speedwagonAwS2 안에서
     한 번에 처리한다 (#8197). 여기서 상자를 또 떨어뜨리면 두 번 세어지므로 비워 둔다. */
  if (st.awS2) return;
  /* 1번 톱니 모자 — 작은 모자를 같은 방향으로 던진다 */
  if (slot === 's1') {
    list.forEach((s, i) => {
      const ang = base + rnd(-.12, .12);
      s.face = ang; s.atkAnimT = Math.max(s.atkAnimT || 0, .18);
      addProj(B, {
        kind: 'minihat', x: s.x + Math.cos(ang) * (s.r + 4), y: s.y + Math.sin(ang) * (s.r + 4),
        vx: Math.cos(ang) * 470 * S, vy: Math.sin(ang) * 470 * S,
        dmg: SW_SQUAD.hatDmg, owner: s, color: '#ffcf8a', life: .95, r: 8 * S,
        pierce: 0, bounces: 1, knock: 90, spin: i * 1.2
      });
    });
    return;
  }
  /* 2번 재단 응급키트 — 자기만 조금 회복하며 같은 회복 연출 */
  if (slot === 's2') {
    list.forEach(s => {
      s.hp = Math.min(s.maxHp, s.hp + SW_SQUAD.healSelf);
      addFx(B, { t: 'ring', x: s.x, y: s.y, r: s.r * .7, r2: s.r * 2.4, life: .5, dur: .5, color: '#ffcf8a', w: 2.4 * S });
      addFx(B, { t: 'hamonmote', x: s.x, y: s.y, vx: 0, vy: -60, life: .5, dur: .5, color: '#ffe9a8' });
    });
    return;
  }
  /* 3번 자리 — 각성 전 동료 소환은 «뽁!» 연기, 각성 중 궁(이제 «스피드왜건 재단»)은
     건물을 세우지 않고 주인 곁에서 같이 땅을 치며 «재단 세우기» 를 흥내 낸다 (#8197) */
  if (slot === 'ult') {
    list.forEach(s => {
      s.atkAnimT = Math.max(s.atkAnimT || 0, .24);
      s.squash = Math.max(s.squash || 0, .08);
      const gx = s.x + Math.cos(base) * s.r * .8, gy = s.y + Math.sin(base) * s.r * .8;
      addFx(B, { t: 'poof', x: gx, y: gy, r: s.r * 1.9, life: .3, dur: .3, color: '#ffe0b8' });
      addFx(B, { t: 'ring', x: gx, y: gy, r: 2, r2: s.r * 1.6, life: .26, dur: .26, color: '#ffcf8a', w: 2 * S });
    });
  }
}

/* 분신의 작은 보급 상자 하나 — 소리·파편 소동 없이 조용히 떨어진다 (프레임 보호) */
function swSquadDropBox(B, s, cx, cy, i) {
  const S = GS.S, list = B.swBoxes || (B.swBoxes = []);
  if (list.length >= SW_BOX.keep) return;
  const ang = i * TAU / SW_SQUAD.n + rnd(-.35, .35);
  const rad = rnd(20, 70) * S;
  const pt = swBoxWrap(B, cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
  const seed = (Math.random() * 1e9) | 0;
  list.push({
    id: -1 - (list.length + ((B.t * 1000) | 0)), owner: s, team: s.team,
    x: pt.x, y: pt.y, t: 0, delay: .04 + i * .05, ft: SW_BOX.fallT,
    land: false, crush: 0, seed, snd: false, voice: null,
    quiet: true, dmg: SW_SQUAD.boxDmg
  });
}

/* «스피드왜건 재단» — 이제 각성 3번(궁극기, ult)이 이 함수를 부른다 (#6295 → #8197).
   사용자 요청(#8197): "스피드왜건 각성 3번(궁극기)에 기존 «스피드왜건 재단» 연결해줘"
   각성 1번이 군단이 되며 쓰이지 않던 재단을 궁 자리로 옮겼다 — 솟아오르기·3타 반갈죽
   판정·그리기·끌어서 조준하는 미리보기(SWF_AIM)까지 예전 코드를 그대로 쓴다. */
function speedwagonUltFoundation(B, b, o) {
  if (!b || b.dead || !B.started || B.over) return false;
  const S = GS.S;
  const w = SW_FOUND.w * S, h = w * SW_FOUND.aspect;
  /* 드래그로 지정한 자리(opts.at) — 없으면(탭·AI) 가장 가까운 적 쪽에 자동으로 (#6810) */
  const at = (o && o.at && isFinite(o.at.x) && isFinite(o.at.y)) ? swFoundPlace(B, o.at.x, o.at.y) : swFoundAutoPoint(B, b);
  const cx = at.x, cy = at.y;
  const list = B.swFounds || (B.swFounds = []);
  /* 이미 세운 재단이 있으면 그 자리를 새로 갈아 세운다 (겹쳐 쌓이지 않는다) */
  let f = null;
  for (const o2 of list) if (o2.owner === b && o2.brk < 0) { f = o2; break; }
  if (!f) { f = { owner: b, team: b.team, seed: (Math.random() * 1e9) | 0 }; list.push(f); }
  f.x = cx; f.y = cy; f.w = w; f.h = h;
  f.hits = 0; f.age = 0; f.hitT = 0; f.shakeT = 0; f.brk = -1; f.brkDir = 1; f.marks = [];
  const gy = cy + h * .34;               /* 건물이 땅에 닿는 자리 */
  addFx(B, { t: 'shockwave', x: cx, y: gy, r: w * .62, life: .55, dur: .55, color: '#ffd27a' });
  addFx(B, { t: 'ring', x: cx, y: gy, r: w * .16, r2: w * .7, life: .55, dur: .55, color: '#ffe9a8', w: 5 * S });
  addFx(B, { t: 'impact', x: cx, y: gy, r: w * .34, life: .4, dur: .4, color: '#ffe9a8' });
  sparks(B, cx, gy, 30, '#ffe9a8', 1.7);
  sparks(B, cx, gy, 22, '#cfc6b8', 1.35);      /* 솟아오르며 떨어진 흙 */
  B.shake = Math.max(B.shake, 9 * S);
  SFX.play('slam');
  if (b.isPlayer) callout(B, '스피드왜건 재단!', '#ffd27a', '3번 부딪히면 반갈죽!');
  return true;
}

/* 재단의 시계 — 솟아오르기 · 맞은 자리의 흔들림 · 반갈죽 조각이 흘어지는 시간 */
function updateSwFound(B, dt) {
  /* 손가락이 이미 떨어졌는데 pointerup 을 놓친 경우 — 조준 표시가 남지 않게 (#6810) */
  if (SWF_AIM.on && !AIM.active) { SWF_AIM.on = false; SWF_AIM.drag = false; }
  const list = B.swFounds;
  if (!list || !list.length) return;
  for (let i = list.length - 1; i >= 0; i--) {
    const f = list[i];
    f.age += dt;
    if (f.hitT > 0) f.hitT = Math.max(0, f.hitT - dt);
    if (f.shakeT > 0) f.shakeT = Math.max(0, f.shakeT - dt);
    if (f.brk >= 0) {
      f.brk += dt;
      if (f.brk >= SW_FOUND.breakT) list.splice(i, 1);
    }
  }
}

/* 재단의 판정 상자 — «그리는 그림»과 같은 자리·같은 크기 (#6810).
   솟아오르는 0.42초에는 그림이 아래에서 올라오며 86%→100% 로 커지므로,
   판정도 똑같이 따라간다 (그림에 안 닿았는데 맞거나, 닿았는데 안 맞는 일이 없다). */
function swFoundBox(f) {
  let dy = 0, k = 1;
  if (f.brk < 0) {
    const rise = Math.min(1, (f.age || 0) / SW_FOUND.riseT);
    const ease = 1 - Math.pow(1 - rise, 3);
    dy = (1 - ease) * f.h * .55;
    k = .86 + .14 * ease;
  }
  return { cx: f.x, cy: f.y + dy, hw: f.w * SW_FOUND.boxW * k, hh: f.h * SW_FOUND.boxH * k, k, dy };
}

/* 공이 이번 스텝에 지나온 길(prev → 지금)이 상자를 «스쳐 지나갔는지».
   빠른 공·모서리 스침에서 한 프레임 건너뛰는 것을 막는다 (#6810).
   들어온 면(nx,ny)과 그 지점의 t(0~1)을 돌려준다. */
function swFoundSweep(x0, y0, x1, y1, HX, HY) {
  const dx = x1 - x0, dy = y1 - y0;
  let tIn = 0, tOut = 1, nx = 0, ny = 0;
  /* x 축 */
  if (Math.abs(dx) < 1e-7) {
    if (Math.abs(x0) > HX) return null;
  } else {
    let a = (-HX - x0) / dx, bb = (HX - x0) / dx, n = -1;
    if (a > bb) { const t = a; a = bb; bb = t; n = 1; }
    if (a > tIn) { tIn = a; nx = n; ny = 0; }
    if (bb < tOut) tOut = bb;
    if (tIn > tOut) return null;
  }
  /* y 축 */
  if (Math.abs(dy) < 1e-7) {
    if (Math.abs(y0) > HY) return null;
  } else {
    let a = (-HY - y0) / dy, bb = (HY - y0) / dy, n = -1;
    if (a > bb) { const t = a; a = bb; bb = t; n = 1; }
    if (a > tIn) { tIn = a; nx = 0; ny = n; }
    if (bb < tOut) tOut = bb;
    if (tIn > tOut) return null;
  }
  if (tIn <= 0 || tIn > 1) return null;
  return { t: tIn, nx, ny };
}

/* 재단과 공의 충돌 — 건물은 움직이지 않는 벽이고, 상대 공은 부딪힐 때마다 3타까지 센다 */
function collideSwFound(B) {
  const list = B.swFounds;
  if (!list || !list.length || !B.started || B.over) return;
  for (const f of list) {
    if (f.brk >= 0) continue;
    const box = swFoundBox(f);
    for (const b of B.balls) {
      if (!b || b.dead) continue;
      const hw = box.hw + b.r, hh = box.hh + b.r;
      const dx = b.x - box.cx, dy = b.y - box.cy;
      const ox = hw - Math.abs(dx), oy = hh - Math.abs(dy);
      if (ox > 0 && oy > 0) {
        /* 겹쳤다 — 짧은 축으로 밀어낸다 */
        if (oy < ox) {
          b.y = box.cy + (dy >= 0 ? hh : -hh);
          if ((dy >= 0 && b.vy < 0) || (dy < 0 && b.vy > 0)) b.vy *= -.62;
          b.vx *= .82;
        } else {
          b.x = box.cx + (dx >= 0 ? hw : -hw);
          if ((dx >= 0 && b.vx < 0) || (dx < 0 && b.vx > 0)) b.vx *= -.62;
          b.vy *= .82;
        }
      } else if (b.swPrevX != null) {
        /* 이번 프레임에 건물을 «건너뛰었는지» — 들어온 면에 세우고 튕긴다 */
        const sw = swFoundSweep(b.swPrevX - box.cx, b.swPrevY - box.cy, dx, dy, hw, hh);
        if (!sw) continue;
        const ix = b.swPrevX + (b.x - b.swPrevX) * sw.t;
        const iy = b.swPrevY + (b.y - b.swPrevY) * sw.t;
        if (sw.ny) {
          b.y = box.cy + (sw.ny > 0 ? hh : -hh) + sw.ny * .6;
          b.x = ix;
          if ((sw.ny > 0 && b.vy < 0) || (sw.ny < 0 && b.vy > 0)) b.vy *= -.62;
          b.vx *= .82;
        } else {
          b.x = box.cx + (sw.nx > 0 ? hw : -hw) + sw.nx * .6;
          b.y = iy;
          if ((sw.nx > 0 && b.vx < 0) || (sw.nx < 0 && b.vx > 0)) b.vx *= -.62;
          b.vy *= .82;
        }
      } else continue;
      if (b.team === f.team || b.isDummy || b.isSummon) continue;
      if ((b.swFHitAt || -9) > B.t) continue;
      b.swFHitAt = B.t + SW_FOUND.hitCd;
      swFoundHit(B, f, b);
      if (f.brk >= 0) break;
    }
  }
}

/* 한 타 — 20 → 30 → 반갈죽 50 + 벽꿍 */
function swFoundHit(B, f, b) {
  const S = GS.S;
  const i = Math.min(2, f.hits | 0);
  const dmg = SW_FOUND.dmg[i];
  const owner = (f.owner && !f.owner.dead) ? f.owner : null;
  let out = norm(b.x - f.x, b.y - f.y);
  if (out.l < .01) out = { x: 0, y: b.y >= f.y ? 1 : -1, l: 1 };
  /* 상대가 부딪혀 온 자리 — 금이 그 자리에서 번진다 */
  if (!f.marks) f.marks = [];
  f.marks.push({ x: (b.x - f.x) / (f.w || 1), y: (b.y - f.y) / (f.h || 1) });

  if (i < 2) {
    /* 1·2타 — 튕겨 나가며 건물에 금이 간다 */
    dealDamage(B, b, dmg, owner, { stun: .3 });
    if (!b.dead) {
      pushBall(b, out.x, out.y, SW_FOUND.knock[i] * S);
      b.stun = Math.max(b.stun, .26);
    }
    f.hits = i + 1; f.hitT = .22; f.shakeT = .26;
    addFx(B, { t: 'impact', x: b.x, y: b.y, r: b.r * 1.5, life: .26, dur: .26, color: '#ffe0a0' });
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .5, r2: b.r * 2.6, life: .3, dur: .3, color: '#ffe9a8', w: 3 * S });
    sparks(B, b.x, b.y, i ? 20 : 15, '#ffe9a8', 1.3);
    sparks(B, b.x, b.y, i ? 16 : 10, '#cfc6b8', 1.15);     /* 부서진 외벽 가루 */
    B.shake = Math.max(B.shake, (i ? 11 : 7) * S);
    B.hitStop = Math.max(B.hitStop, .045);
    SFX.play(i ? 'heavy' : 'impact');
    if (B.nums.length < 20) B.nums.push({ x: f.x, y: f.y - f.h * .5 - 6 * S, vx: 0, vy: -44, life: .85, max: .85,
      text: (2 - i) + '타 남음', color: '#ffd27a', size: 13 });
    return;
  }

  /* 3타 — 반갈죽: 반으로 갈라져 터지고, 상대는 벽까지 날아가 벽꿍 */
  f.hits = 3; f.brk = 0; f.brkDir = out.x >= 0 ? 1 : -1;
  dealDamage(B, b, dmg, owner, { defPierce: .15 });
  if (!b.dead) {
    /* 가장 가까운 벽 쪽으로 «로켓» 비행 — 중간에 멈춰도 그대로 벽까지 간다 */
    const bd = B.bounds;
    const dl = b.x - bd.x, dr = bd.x + bd.w - b.x, dtp = b.y - bd.y, dbt = bd.y + bd.h - b.y;
    const mn = Math.min(dl, dr, dtp, dbt);
    const dir = (mn === dl) ? { x: -1, y: 0 } : (mn === dr) ? { x: 1, y: 0 }
      : (mn === dtp) ? { x: 0, y: -1 } : { x: 0, y: 1 };
    b.kickFly = Math.max(b.kickFly || 0, KICK_FLY.t);
    b.kickFlyPow = 1.35;
    pushBall(b, dir.x, dir.y, SW_FOUND.knock[2] * S);
    b.stun = Math.max(b.stun, .95);
    b.knockT = Math.max(b.knockT || 0, 1.2);
    b.knockSpd = Math.max(b.knockSpd || 0, SW_FOUND.knock[2] * S);
    /* 벽꿍은 한 비행에 한 번 — 방금 박혔으면 이번 비행도 한 번은 박히게 풀어 준다 */
    b.wallSlamCd = 0;
  }
  B.flash = Math.max(B.flash, .2); B.flashColor = '#fff0cf';
  B.shake = Math.max(B.shake, 26 * S);
  B.hitStop = Math.max(B.hitStop, .09);
  addFx(B, { t: 'shockwave', x: f.x, y: f.y, r: f.w * .95, life: .6, dur: .6, color: '#ffe0a0' });
  addFx(B, { t: 'ring', x: f.x, y: f.y, r: f.w * .2, r2: f.w * .95, life: .55, dur: .55, color: '#ffe9a8', w: 6 * S });
  addFx(B, { t: 'impact', x: f.x, y: f.y, r: f.w * .48, life: .45, dur: .45, color: '#fff4d0' });
  sparks(B, f.x, f.y, 46, '#ffe9a8', 2.3);
  sparks(B, f.x, f.y, 34, '#cfc6b8', 1.9);                 /* 무너진 벽돌 조각 */
  sparks(B, f.x, f.y, 18, '#8f8578', 1.5);
  for (let k = 0; k < 14; k++) {
    const a = rnd(0, TAU), sp = rnd(150, 460) * S;
    addFx(B, { t: 'spark', x: f.x + rnd(-f.w * .3, f.w * .3), y: f.y + rnd(-f.h * .3, f.h * .3),
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70 * S,
      life: rnd(.4, .8), dur: .8, color: k % 3 ? '#cfc6b8' : '#fff0cf', size: rnd(2.4, 5.2) * S });
  }
  SFX.play('crunch'); SFX.play('clash');
  if (B.nums.length < 20) B.nums.push({ x: f.x, y: f.y - f.h * .5 - 4 * S, vx: 0, vy: -52, life: 1.1, max: 1.1,
    text: '반갈죽!!', color: '#ffd27a', size: 20 });
  if (owner && owner.isPlayer) callout(B, '반갈죽!!', '#ffd27a', '50 + 벽꿍!');
}

/* ============================================================
   스피드왜건 각성 2번 «재단 보급 투하»
   #6840 상자를 떨군다 → #6955 작게 · 비처럼 · 4갈래 파괴
   → #6965 상자 하나마다 소리 → #6978 겁나 많이, 난장판
   · 사용자가 보낸 상자 그림(sw_box.png)을 작게(약 49%) 줄여 24개씩 쏟아 붓는다
   · 상자마다 자기 휘파람(sw_box_fall)과 자기 충돌음(sw_box_crash)을 따로 낸다
     — SWBOXVOX 가 같은 소리를 겹쳐서(폴리포닉) 울린다
   · 착지하면 sw_box.png 를 4조각(좌상·우상·좌하·우하)으로 쪼개 사방으로 튕겨 보낸다
   · 맞는 것은 «적»뿐 — 스피드왜건과 아군은 맞지 않는다
   ============================================================ */
const SW_BOX = {
  /* 상자 그림(투명 PNG 561×540) 한 변 (× GS.S).
     172 → 84 (#6955). 412 화면에서 약 58px — 공 지름(약 40px)보다 조금 큰 «작은 상자»다. */
  w: 84,
  aspect: 540 / 561,     /* 그림 원본 비율 */
  fallH: 640,            /* 처음 보이는 높이 (× GS.S) — 아레나 위 화면 밖에서 들어온다 */
  fallT: 1.02,           /* 상자 하나가 하늘에서 바닥까지 떨어지는 시간(초) */
  fallJit: .2,           /* 상자마다 낙하 시간이 조금씩 다르다 — 착지가 한꺼번에 겹치지 않게 */
  dmg: 5,                /* 상자 하나당 피해 — 24개가 쏟아지므로 하나는 약하게 */
  r: 78,                 /* 상자 하나의 착지 피해 반경 (× GS.S) — 상자 폭보다 조금 넓게 */
  knock: 150,            /* 상자 하나의 넉백 (× GS.S) — 24개가 스택되므로 하나는 가볍게(많이 맞게) */
  stun: .2,
  crushT: .3,            /* 착지 뒤 상자가 사라지는 시간 — 그 자리를 4갈래 파편이 이어받는다 */
  edge: 4,               /* 착지 지점이 아레나 벽에서 떨어지는 최소 간격 (× GS.S) */
  /* ---- 비처럼 쏟아지는 «보급 폭격» (#6978) ---- */
  count: 24,             /* 한 번에 떨어지는 상자 수 */
  pour: 1.2,             /* 첫 상자부터 마지막 상자까지 쏟아지는 시간(초) */
  spread: 300,           /* 조준점에서 퍼지는 반경 (× GS.S) — 아레나 절반을 덮는다 */
  core: .44,             /* 짝수 상자는 조준점 가까이 — 맞히기 쉽게 */
  keep: 200,             /* 하늘에 떠 있을 수 있는 상자 최대 수 — 군단 5마리와 함께 투하하면
                            한 번에 124개가 뜨므로 48 → 200 으로 넓혔다 (#8197) */
  fragMax: 140,          /* 동시에 튀는 4갈래 파편 최대 수 — 프레임 드랍 방지 */
  /* ---- 군단과 «함께» 투하 (#8197) ----
     각성 1번 분신이 살아 있으면 분신들도 자기 몫을 쏟아 붓는다 — 분신 한 마리당 20개.
     5마리가 다 살아 있으면 24 + 100 = 124개(단일 시전의 약 5배). */
  squadCount: 20,        /* 분신 한 마리 몫 상자 수 */
  squadSpread: 210,      /* 분신 몫이 퍼지는 반경 (× GS.S) — 본체보다 좁게, 조준점을 둘러싸고 덮는다 */
  squadRing: 90,         /* 분신들이 조준점 둘레에 둘러서는 반경 (× GS.S) */
  squadDmg: 5,           /* 분신 몫 상자 하나의 피해 — 본체와 같은 상자다 */
  squadVol: .5,          /* 분신 몫 상자 소리 크기 배율 — 5배 물량에도 전체 음량이 터지지 않게 */
  /* 동시에 울릴 수 있는 «부드러운» 보이스 수 — 넘으면 새 소리를 내지 않고 넘긴다 (#8197).
     보이스 풀이 차서 앞소리를 잘라 버리면 «작작» 끊기는 소리가 나기 때문. */
  voxSoft: { fall: 18, crash: 16 },
  netMax: 72,            /* 온라인 스냅샷에 실어 보내는 상자 최대 수 (#8197) — 124개를 다 보내면
                            초당 200KB 가 넘어 모바일 회선이 버티지 못한다. 최근 것부터 보낸다. */
};

/* 조준 중인 투하 지점 — 버튼을 누르고 끄는 동안의 손가락 이동량(월드 px).
   UI(60-ui)가 채우고, 그리기(50-render)가 읽어 «표적 원 + 착지 범위»를 그린다. */
const SWB_AIM = { on: false, ox: 0, oy: 0, ax: 0, ay: 0, drag: false };

/* 투하 지점을 아레나 안으로 당긴다 — 상자가 벽 밖으로 떨어지지 않게 */
function swBoxPlace(B, x, y) {
  const S = GS.S, bx = B.bounds;
  const hw = SW_BOX.w * S * .42, hh = SW_BOX.w * SW_BOX.aspect * S * .42, m = SW_BOX.edge * S;
  const cx = clamp(x, bx.x + hw + m, bx.x + bx.w - hw - m);
  const cy = clamp(y, bx.y + hh + m, bx.y + bx.h - hh - m);
  return { x: cx, y: cy, clamped: (Math.abs(cx - x) > .5 || Math.abs(cy - y) > .5) };
}

/* 아레나 밖으로 나간 자리를 «반사»해 안으로 접는다 — 아레나 가장자리를 조준해도
   24개가 한 꼭짓점에 겹쳐 쌓이지 않고, 퍼진 모양 그대로 안쪽으로 접혀 들어온다. */
function swBoxReflect(v, a, b) {
  const w = b - a;
  if (w <= 0) return (a + b) * .5;
  let t = (v - a) % (2 * w);
  if (t < 0) t += 2 * w;
  return a + (t <= w ? t : 2 * w - t);
}
function swBoxWrap(B, x, y) {
  const S = GS.S, bx = B.bounds;
  const hw = SW_BOX.w * S * .42, hh = SW_BOX.w * SW_BOX.aspect * S * .42, m = SW_BOX.edge * S;
  return {
    x: swBoxReflect(x, bx.x + hw + m, bx.x + bx.w - hw - m),
    y: swBoxReflect(y, bx.y + hh + m, bx.y + bx.h - hh - m)
  };
}

/* 조준 중인 투하 지점 — 누를 때 잡아 둔 자리(ax·ay) 에서 손가락이 움직인 만큼 옮긴다.
   재단(#6810)과 달리 «아레나 어디든» 놓을 수 있다 — 하늘에서 떨어지는 상자라 거리 제한이 없다. */
function swBoxAimPoint(B, b) {
  const x = SWB_AIM.ax + (SWB_AIM.ox || 0);
  const y = SWB_AIM.ay + (SWB_AIM.oy || 0);
  const p = swBoxPlace(B, x, y);
  p.far = p.clamped;
  return p;
}

/* 끌지 않고 짧게 탭했을 때 — 가장 가까운 적의 자리로 떨어뜨린다.
   상자가 오는 동안 적이 걸어가 버리므로, 지금 속도만큼 «살짝 앞»을 잡아 준다
   (앞잡는 거리는 착지 반경의 1.2배까지만 — 상자가 엉뚱한 데 떨어져 보이지 않게). */
function swBoxAutoTarget(B, b) {
  const t = nearestEnemy(B, b, 0);
  if (t) {
    let px = t.x, py = t.y;
    const vx = t.vx || 0, vy = t.vy || 0, sp = Math.hypot(vx, vy);
    if (sp > 40 * GS.S) {
      const lead = Math.min(sp * SW_BOX.fallT * .35, SW_BOX.r * GS.S * 1.2);
      px += vx / sp * lead; py += vy / sp * lead;
    }
    return { x: px, y: py };
  }
  const a = norm(b.aim.x || 0, b.aim.y || -1);
  return { x: b.x + a.x * 200 * GS.S, y: b.y + a.y * 200 * GS.S };
}
function swBoxAutoPoint(B, b) {
  const a = swBoxAutoTarget(B, b);
  return swBoxPlace(B, a.x, a.y);
}

/* ---- 상자 소리 (#6965) ----
   상자 하나하나가 자기 휘파람과 자기 충돌음을 낸다. SWBOXVOX 가 «같은 소리도 겹쳐서»
   울리는 폴리포닉 플레이어라, 24개가 한꺼번에 떨어져도 앞 상자 소리가 끊기지 않는다. */
function swBoxAudioDur() {
  try {
    const d = (typeof SWBOXV !== 'undefined') ? SWBOXV.duration('fall') : 0;
    return d > .2 ? d : 2.88;
  } catch (e) { return 2.88; }
}
/* 상자마다 다른 음높이·좌우 위치 — 같은 소리 24개가 «한 덩어리 굉음»이 되지 않게 */
function swBoxVoiceParams(seed) {
  const s = (seed | 0) >>> 0;
  const r = ((s >>> 3) % 13) / 13;
  const p = (((s >>> 7) % 21) / 21) * 2 - 1;
  return { rate: .93 + r * .14, pan: p * .45 };
}
function swBoxPan(B, x) {
  const bx = B.bounds;
  return clamp((x - (bx.x + bx.w * .5)) / (bx.w * .5), -1, 1) * .5;
}
function swBoxVoiceStop(f) {
  if (!f || !f.voice) return;
  try { f.voice.stop(.05); } catch (e) {}
  f.voice = null;
}
/* 떨어지기 시작한 상자의 휘파람 — 이 상자가 바닥에 닿는 순간 휘파람 끝도 같이 끝나게
   음원의 뒷부분만 잘라 쓴다(offset). at = 이미 흐른 낙하 시간(게스트가 중간에 받았을 때).
   ★ 5배 물량 보호 (#8197): 이미 불고 있는 휘파람이 voxSoft.fall 보다 많으면 새로 부르지 않는다.
     보이스 풀이 차서 앞소리를 «빡»하고 잘라 버리는 대신, 남은 상자는 조용히 떨어진다. */
function swBoxCueFall(B, f, at) {
  if (!f || typeof SWBOXVOX === 'undefined') return null;
  try {
    const c = SWBOXVOX.counts();
    if (c && c.fall >= SW_BOX.voxSoft.fall) return null;
  } catch (e) {}
  const vp = swBoxVoiceParams(f.seed | 0);
  const dur = swBoxAudioDur();
  const left = Math.max(.12, (f.ft || SW_BOX.fallT) - (at || 0));
  const off = Math.max(0, dur - left * vp.rate - .05);
  try {
    return SWBOXVOX.play('fall', .5 * (f.vol == null ? 1 : f.vol), { offset: off, rate: vp.rate, pan: swBoxPan(B, f.x) });
  } catch (e) { return null; }
}
function swBoxCueCrash(B, f) {
  if (!f || typeof SWBOXVOX === 'undefined') return;
  try {
    const c = SWBOXVOX.counts();
    if (c && c.crash >= SW_BOX.voxSoft.crash) return;
  } catch (e) {}
  const vp = swBoxVoiceParams(((f.seed | 0) ^ 0x5f3a) >>> 0);
  try { SWBOXVOX.play('crash', .7 * (f.vol == null ? 1 : f.vol), { rate: vp.rate, pan: swBoxPan(B, f.x) }); } catch (e) {}
}

/* 조준점 둘레로 상자를 비처럼 쏟는다 — 짝수는 조준점 가까이(맞히기 쉽게),
   홀수는 아레나 절반을 덮는 넓은 살포(난장판). 상자마다 시작 시각과 낙하 시간이 다르다.
   opt (#8197): { count, spread, dmg, vol, lite } — 군단 분신이 «자기 몫» 을 쏟을 때 쓴다.
     lite = true 이면 착지 연출(링·불꽃)을 줄이고 파편도 2개만 — 124개가 터져도 프레임이 버틴다. */
function swBoxRain(B, b, cx, cy, opt) {
  const S = GS.S, list = B.swBoxes || (B.swBoxes = []);
  const o = opt || {};
  const n = Math.max(1, o.count || SW_BOX.count);
  const spread = (o.spread || SW_BOX.spread) * S;
  while (list.length && list.length + n > SW_BOX.keep) swBoxVoiceStop(list.shift());
  B.swBoxSeq = ((B.swBoxSeq | 0) + 1) % 900;
  for (let i = 0; i < n; i++) {
    const seed = (Math.imul(B.swBoxSeq * 977 + i * 7919, 2654435761) ^ Math.imul(i + 1, 2246822519)) >>> 0;
    /* 황금각으로 흩뿌린다 — 같은 자리에 겹치지 않고 고르게 퍼진다 */
    const ang = i * 2.3999632 + ((seed >>> 4) % 100) / 100 * .45;
    const near = (i % 2 === 0);
    const k = near ? SW_BOX.core * Math.sqrt(((seed >>> 8) % 97) / 97)
                   : Math.sqrt(((seed >>> 8) % 211) / 211);
    const rad = spread * k;
    const pt = swBoxWrap(B, cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
    const ft = SW_BOX.fallT + ((((seed >>> 11) % 100) / 100) - .5) * 2 * SW_BOX.fallJit;
    list.push({
      id: B.swBoxSeq * 1000 + i, owner: b, team: b.team,
      x: pt.x, y: pt.y, t: 0,
      /* 쏟아지는 간격 — 마지막 상자가 pour 초에 떨어지기 시작한다 */
      delay: SW_BOX.pour * (i / Math.max(1, n - 1)) * (.82 + ((seed >>> 17) % 36) / 100),
      ft, land: false, crush: 0, seed, snd: false, voice: null,
      dmg: o.dmg || SW_BOX.dmg, vol: o.vol == null ? 1 : o.vol, lite: !!o.lite
    });
  }
}

/* 각성 2번 — 하늘에서 상자를 비처럼 쏟는다. 군단이 살아 있으면 분신들도 «함께» 투하 (#8197) */
function speedwagonAwS2(B, b, o) {
  if (!b || b.dead || !B.started || B.over) return false;
  const S = GS.S;
  const at = (o && o.at && isFinite(o.at.x) && isFinite(o.at.y))
    ? swBoxPlace(B, o.at.x, o.at.y) : swBoxAutoPoint(B, b);
  /* 본체 몫 — 늘 그대로 24개 */
  swBoxRain(B, b, at.x, at.y);
  /* 군단이 살아 있으면 분신들이 조준점 둘레에 둘러서서 자기 몫(20개씩)을 쏟아 붓는다.
     ※ 상자 물량은 «5배까지» — 겹이 아무리 쌓여도(최대 30마리) 상자는 분신 5마리 몫까지만
       쏟는다. 30마리를 다 치면 624개가 되어 브라우저가 버티지 못하기 때문 (#8197).
     첫 링(자리 0~4)이 주인 바로 곁의 분신이라 그 다섯이 먼저 쏟는다. */
  const squad = swSquadList(B, b).filter(s => !s.dead).sort((x, y) => (x.swSlot | 0) - (y.swSlot | 0)).slice(0, SW_SQUAD.n);
  if (squad.length) {
    for (let i = 0; i < squad.length; i++) {
      const s = squad[i];
      const a = (i / squad.length) * TAU + .6;
      const rad = SW_BOX.squadRing * S;
      const pt = swBoxWrap(B, at.x + Math.cos(a) * rad, at.y + Math.sin(a) * rad);
      swBoxRain(B, s, pt.x, pt.y, {
        count: SW_BOX.squadCount, spread: SW_BOX.squadSpread,
        dmg: SW_BOX.squadDmg, vol: SW_BOX.squadVol, lite: true
      });
      /* 분신이 «먹척» 하고 상자를 던지는 시늉 */
      s.atkAnimT = Math.max(s.atkAnimT || 0, .22);
      addFx(B, { t: 'poof', x: s.x, y: s.y - s.r * .3, r: s.r * 1.7, life: .28, dur: .28, color: '#ffe0b8' });
    }
    if (b.isPlayer) callout(B, '군단 보급 투하!!', '#ffcf8a', '상자 ' + (SW_BOX.count + squad.length * SW_BOX.squadCount) + '개');
  } else if (b.isPlayer) {
    callout(B, '재단 보급 투하!', '#ffcf8a', '상자가 비처럼 쏟아진다!');
  }
  return true;
}

/* 낙하 자세 — 점점 빨라지는 낙하(p^1.55)와, 멀리서 오는 상자가 가까워지며 커지는 크기.
   떨어지는 거리는 «기본 높이»와 «아레나 위쪽 끝까지의 거리» 중 짧은 쪽 — 목표가 아레나
   위쪽이어도 상자가 화면 밖에서 오래 기다리지 않고 위에서 바로 보인다. */
function swBoxPose(B, f) {
  const p = clamp(f.t / (f.ft || SW_BOX.fallT), 0, 1);
  const drop = Math.pow(p, 1.55);
  const S = GS.S, h = SW_BOX.w * SW_BOX.aspect * S;
  const top = (B && B.bounds) ? B.bounds.y - h * .15 : 0;
  const lift0 = clamp(f.y - top, SW_BOX.fallH * S * .34, SW_BOX.fallH * S);
  return { p, drop, k: .46 + .54 * Math.pow(p, 1.3), lift: lift0 * (1 - drop) };
}

/* 상자의 시계 — 대기 → 낙하(상자마다 자기 휘파람) → 착지(4갈래 파괴·피해) → 눌려 사라짐 */
function updateSwBoxes(B, dt) {
  /* 손가락이 이미 떨어졌는데 pointerup 을 놓친 경우 — 조준 표시가 남지 않게 */
  if (SWB_AIM.on && !AIM.active) { SWB_AIM.on = false; SWB_AIM.drag = false; }
  const list = B.swBoxes;
  if (!list || !list.length) return;
  for (let i = list.length - 1; i >= 0; i--) {
    const f = list[i];
    if (!f.land) {
      if (f.delay > 0) {
        f.delay -= dt;
        if (f.delay > 0) continue;
        f.delay = 0;
      }
      if (!f.snd) {
        f.snd = true;
        /* 판이 끝난 뒤 남은 상자, 그리고 군단 분신이 떨어뜨린 작은 상자(quiet)는 소리 없이 떨어진다 */
        f.voice = (B.over || f.quiet) ? null : swBoxCueFall(B, f, 0);
      }
      f.t += dt;
      if (f.t >= f.ft) { f.t = f.ft; f.land = true; f.crush = 0; swBoxLand(B, f); }
      continue;
    }
    f.crush += dt;
    if (f.crush >= SW_BOX.crushT) {
      swBoxVoiceStop(f);
      list.splice(i, 1);
    }
  }
}

/* 착지 — 상자마다 자기 충돌음과 함께 4갈래로 부서지고, 반경 안의 적을 때린다 */
function swBoxLand(B, f) {
  swBoxVoiceStop(f);
  /* 판이 이미 끝났으면(결과 화면) 소리·피해 없이 상자만 사라진다 */
  if (!B.started || B.over) return;
  const S = GS.S, R = SW_BOX.r * S;
  const owner = (f.owner && !f.owner.dead) ? f.owner : null;
  /* 군단과 함께 쏟은 상자(lite)는 124개까지 뜨므로 착지 연출을 줄인다 — 프레임 보호 (#8197) */
  const lite = !!f.lite;
  if (!f.quiet) swBoxCueCrash(B, f);
  swBoxShatter(B, f);
  const boxDmg = f.dmg || SW_BOX.dmg;
  /* 충격파 — 상자가 24개라 한 개당은 가볍게 */
  if (!lite) {
    addFx(B, { t: 'ring', x: f.x, y: f.y, r: R * .22, r2: R * .9, life: .3, dur: .3, color: '#ffe9c0', w: 3 * S });
    sparks(B, f.x, f.y, 7, '#ffe0a8', 1.5);
    sparks(B, f.x, f.y, 5, '#c69a63', 1.25);       /* 뜯겨 나간 골판지 조각 */
    B.shake = Math.max(B.shake, 7 * S);
  } else {
    sparks(B, f.x, f.y, 2, '#ffe0a8', 1.1);
    if (((f.id | 0) & 3) === 0) B.shake = Math.max(B.shake, 4 * S);
  }
  let hit = false;
  /* 반경 안의 적만 — 같은 팀(스피드왜건·아군·자기 소환수)은 맞지 않는다 */
  for (const b of B.balls) {
    if (!b || b.dead || b.team === f.team) continue;
    const d = dist(f.x, f.y, b.x, b.y);
    if (d > R + b.r) continue;
    dealDamage(B, b, boxDmg, owner, {});
    hit = true;
    if (b.dead) continue;
    let out = norm(b.x - f.x, b.y - f.y);
    if (out.l < .01) out = { x: 0, y: b.y >= f.y ? 1 : -1, l: 1 };
    pushBall(b, out.x, out.y, SW_BOX.knock * S);
    b.stun = Math.max(b.stun, SW_BOX.stun);
  }
  if (hit) {
    B.hitStop = Math.max(B.hitStop, .03);
    if (owner && owner.isPlayer) B.flash = Math.max(B.flash, .07);
    if (B.flash > 0) B.flashColor = '#fff4d8';
  }
}

/* ---- 4갈래 파편 (#6955) ----
   착지한 상자의 그림(sw_box.png)을 좌상·우상·좌하·우하 네 조각으로 잘라
   사방 대각선으로 회전하며 튕겨 날린다. 조각은 B.swFrags 에만 쌓고(이펙트 큐에 넣지 않는다)
   최대 140개까지만 남긴다 — 24개가 터져도 프레임이 버틴다. */
function swBoxShatter(B, f, pieces) {
  const S = GS.S, w = SW_BOX.w * S, h = w * SW_BOX.aspect;
  const seed = (f.seed | 0) >>> 0;
  const np = pieces || 4;
  for (let q = 0; q < np; q++) {
    const rx = (q % 2) ? 1 : -1, ry = (q > 1) ? 1 : -1;      /* 조각이 날아갈 대각선 방향 */
    const rr = (seed >>> (q * 5 + 3)) >>> 0;
    const sp = (140 + (rr % 110)) * S;
    const arr = B.swFrags || (B.swFrags = []);
    arr.push({
      q, x: f.x + rx * w * .2, y: f.y - h * .32 + ry * h * .16,
      vx: rx * sp * (.75 + (rr % 45) / 100) + rnd(-26, 26) * S,
      vy: ry * sp * .8 - (90 + (rr % 70)) * S,
      rot: 0, spin: (rx * ry) * (3.6 + (rr % 60) / 10),
      floor: f.y - 2 * S,
      w: w * .5, h: h * .5,
      life: .8 + (rr % 32) / 100, dur: 1
    });
    while (arr.length > SW_BOX.fragMax) arr.shift();
  }
}

/* 게스트 화면 — 호스트가 착지시킨 상자를 같은 4갈래로 부순다 (호스트 피해·소리는 따로) */
function swBoxFragAt(B, f) { swBoxShatter(B, f); }

/* 4갈래 파편의 시계 — 중력 · 바닥 튕김 · 회전 · 수명 */
function updateSwDebris(B, dt) {
  const arr = B.swFrags;
  if (!arr || !arr.length) return;
  const S = GS.S;
  for (let i = arr.length - 1; i >= 0; i--) {
    const d = arr[i];
    d.life -= dt;
    if (d.life <= 0) { arr.splice(i, 1); continue; }
    d.x += d.vx * dt; d.y += d.vy * dt;
    d.vy += 1500 * S * dt;
    d.rot += d.spin * dt;
    if (d.y > d.floor && d.vy > 0) {
      d.y = d.floor; d.vy *= -.42; d.vx *= .7; d.spin *= .72;
      if (Math.abs(d.vy) < 30 * S) d.vy = 0;
    }
  }
}

/* ============================================================
   🗺 맵 전용 이벤트 (#7298 · #7313 · #7327 · #7341)
     · 웃는 죠니(johnny) — 20초마다 «말을 탄 죠니»가 아레나를 가로질러 달린다 (정확히 30 피해)
     · 로한 집 앞(rohan) — 1초마다 50% 확률로 책 한 권이 아무 데서나 날아온다 (정확히 22 피해 · #7663)
     · 렛 잇 고(letitgo) — 5초마다 눈꽃이 바닥에서 피어오르고, 밟으면 1초 빙결
     · DIO(dio) — 3.5~4초마다 벽에서 나이프가 날아온다 (정확히 10 피해 + 출혈)
   모두 그 맵에서만, 카운트다운이 끝난 뒤에만 돈다. 컷신·시간 정지·판 종료에는 멈춘다.
   피해는 피아 구분 없이(난투 포함) 들어가고, 한 번 지나가는 동안 같은 공은 한 번만 맞는다.
   ============================================================ */
const MAPEV_SIDES = ['top', 'bottom', 'left', 'right'];

function updateMapEvents(B, dt) {
  updateJohnnyHorse(B, dt);
  updateRohanBooks(B, dt);
  updateLetitgoSnows(B, dt);
  updateDioKnives(B, dt);
  updatePikachuZaps(B, dt);
  /* 🚑 ORA — 그림 속 빨간 버튼 벽꿍 · 해양생물 떼 · 폭주 앰뷸런스 (#7410) */
  updateOraMap(B, dt);
  updateViewJosEvent(B, dt);        /* 😭 훌륭한 경치 — 판에 한 번 «거대 죠셉» (#7460) */
}

/* 한 변에서 떨어진 한 점 — 모서리는 피해서 (말·책이 아레나를 확실히 가로지르게) */
function mapEvSidePoint(bx, side, off) {
  const t = rnd(.16, .84);
  if (side === 'top') return { x: bx.x + bx.w * t, y: bx.y - off };
  if (side === 'bottom') return { x: bx.x + bx.w * t, y: bx.y + bx.h + off };
  if (side === 'left') return { x: bx.x - off, y: bx.y + bx.h * t };
  return { x: bx.x + bx.w + off, y: bx.y + bx.h * t };
}

/* 아레나 네 면 중 랜덤한 한 면 밖 → «다른» 랜덤한 면 밖으로 지나는 길.
   한가운데를 충분히 스치는 길만 고른다 — 모서리만 스치고 지나가지 않게. */
function mapEvPath(bx, off) {
  const cx = bx.x + bx.w / 2, cy = bx.y + bx.h / 2;
  const minD = Math.min(bx.w, bx.h) * .28;
  let fallback = null;
  for (let i = 0; i < 24; i++) {
    const from = MAPEV_SIDES[(Math.random() * 4) | 0];
    const rest = MAPEV_SIDES.filter(s => s !== from);
    const to = rest[(Math.random() * rest.length) | 0];
    const p0 = mapEvSidePoint(bx, from, off), p1 = mapEvSidePoint(bx, to, off);
    const p = { from, to, sx: p0.x, sy: p0.y, ex: p1.x, ey: p1.y };
    if (!fallback) fallback = p;
    if (distToSegment(cx, cy, p0.x, p0.y, p1.x, p1.y) > minD) continue;
    return p;
  }
  return fallback;
}

/* ---------- 🐴 웃는 죠니 — 말을 탄 죠니의 돌진 ---------- */

/* 20초 시계 — 말이 달리는 중에는 시계가 멈춰 있다가, 말이 빠져나가면 다시 20초 */
function updateJohnnyHorse(B, dt) {
  if (GS.mapId !== 'johnny') { if (B.johnnyHorse) B.johnnyHorse = null; return; }
  if (!B.started || B.over || B.ts) return;
  if (B.johnnyHorse) { johnnyHorseAdvance(B, dt); return; }
  B.jhT = (typeof B.jhT === 'number') ? B.jhT - dt : JOHNNY_HORSE.interval;
  if (B.jhT > 0) return;
  B.jhT = JOHNNY_HORSE.interval;
  johnnyHorseSpawn(B);
}

function johnnyHorseSpawn(B) {
  const bx = B.bounds, S = GS.S;
  const p = mapEvPath(bx, JOHNNY_HORSE.off * S);
  const n = norm(p.ex - p.sx, p.ey - p.sy);
  const sp = JOHNNY_HORSE.speed * S;
  B.johnnyHorse = {
    phase: 'warn', t: 0, age: 0,
    sx: p.sx, sy: p.sy, ex: p.ex, ey: p.ey, x: p.sx, y: p.sy,
    vx: n.x * sp, vy: n.y * sp, dir: n.x < 0 ? -1 : 1,
    from: p.from, to: p.to, hit: {}
  };
  /* 온라인 게스트 — 호스트가 보낸 말을 그대로 그린다 */
  if (!B.netGuest) callout(B, '말이 달려온다!', '#8fc7ff', '웃는 죠니');
  return B.johnnyHorse;
}

function johnnyHorseAdvance(B, dt) {
  const h = B.johnnyHorse;
  h.age += dt; h.t += dt;
  if (h.phase === 'warn') {
    if (h.t < JOHNNY_HORSE.warn) return;
    h.phase = 'run'; h.t = 0;
    SFX.play('whirl');
  }
  h.x += h.vx * dt; h.y += h.vy * dt;
  johnnyHorseHits(B, h);
  /* 도착점을 지나면 아레나 밖으로 빠져나간 것으로 본다 */
  if ((h.x - h.ex) * h.vx + (h.y - h.ey) * h.vy > 0) B.johnnyHorse = null;
}

function johnnyHorseHits(B, h) {
  const S = GS.S, R = JOHNNY_HORSE.hitR * S, half = JOHNNY_HORSE.hitHalf * S;
  const n = norm(h.vx, h.vy);
  const x0 = h.x - n.x * half, y0 = h.y - n.y * half;
  const x1 = h.x + n.x * half, y1 = h.y + n.y * half;
  for (const b of B.balls) {
    if (!b || b.dead || h.hit[b.id]) continue;
    if (distToSegment(b.x, b.y, x0, y0, x1, y1) > R + b.r) continue;
    h.hit[b.id] = 1;            /* 한 번 지나가는 동안 같은 공은 한 번만 */
    /* 정확히 30 — 아레나 피해 배율(dmgScale)과 그 캐릭터의 피해 배율(takenMul)을 미리 나눠 둔다 */
    const mul = (B.dmgScale || 1) * (b.takenMul || 1);
    dealDamage(B, b, JOHNNY_HORSE.dmg / mul, null, { raw: true, ignoreGuard: true, tag: 'horse' });
    if (!b.dead) {
      let out = norm(b.x - h.x, b.y - h.y);
      if (out.l < .01) out = { x: h.dir, y: 0, l: 1 };
      const p = norm(out.x * .55 + n.x * .8, out.y * .55 + n.y * .8);
      pushBall(b, p.x, p.y, JOHNNY_HORSE.knock * S);
      b.stun = Math.max(b.stun, JOHNNY_HORSE.stun);
    }
    addFx(B, { t: 'ring', x: h.x, y: h.y, r: R * .5, r2: R * 2.6, life: .32, dur: .32, color: '#8fc7ff', w: 3 * S });
    B.hitStop = Math.max(B.hitStop, .05);
    B.shake = Math.max(B.shake, 8 * S);
  }
}

/* ---------- 📖 로한 집 앞 — 책이 날아온다 ---------- */

function rohanBookRoll() { return Math.random() < ROHAN_BOOK.chance; }

function updateRohanBooks(B, dt) {
  if (GS.mapId !== 'rohan') { if (B.books && B.books.length) B.books.length = 0; return; }
  if (!B.started || B.over || B.ts) return;
  /* 1초마다 한 번, 50% 확률로 책 한 권 (#7663) */
  B.rbT = (typeof B.rbT === 'number') ? B.rbT - dt : ROHAN_BOOK.every;
  if (B.rbT <= 0) {
    B.rbT = ROHAN_BOOK.every + Math.min(0, B.rbT);
    if (B.rbT <= 0) B.rbT = ROHAN_BOOK.every;
    B.evRolls = (B.evRolls | 0) + 1;
    if (rohanBookRoll()) {
      B.evFired = (B.evFired | 0) + 1;
      rohanBookSpawn(B);
    }
  }
  const list = B.books;
  if (!list || !list.length) return;
  for (let i = list.length - 1; i >= 0; i--) {
    const k = list[i];
    k.age += dt;
    k.x += k.vx * dt; k.y += k.vy * dt;
    k.rot += k.spin * dt;
    rohanBookHits(B, k);
    if (k.gone) { list.splice(i, 1); continue; }
    if ((k.x - k.ex) * k.vx + (k.y - k.ey) * k.vy > 0) list.splice(i, 1);
  }
}

function rohanBookSpawn(B) {
  const bx = B.bounds, S = GS.S;
  const p = mapEvPath(bx, ROHAN_BOOK.off * S);
  const n = norm(p.ex - p.sx, p.ey - p.sy);
  const sp = ROHAN_BOOK.speed * S;
  B.books = B.books || [];
  const k = {
    id: (B.bookSeq = ((B.bookSeq | 0) + 1) % 900),
    x: p.sx, y: p.sy, sx: p.sx, sy: p.sy, ex: p.ex, ey: p.ey,
    vx: n.x * sp, vy: n.y * sp,
    rot: rnd(-.5, .5), spin: rnd(1.1, 2.4) * (Math.random() < .5 ? -1 : 1),
    age: 0, hit: {}, gone: false
  };
  B.books.push(k);
  while (B.books.length > 6) B.books.shift();
  if (!B.netGuest) SFX.play('whiff');
  return k;
}

function rohanBookHits(B, k) {
  const S = GS.S, R = ROHAN_BOOK.r * S;
  for (const b of B.balls) {
    if (!b || b.dead || k.hit[b.id]) continue;
    if (dist(b.x, b.y, k.x, k.y) > R + b.r) continue;
    k.hit[b.id] = 1;
    /* 정확히 22 — 배율을 미리 나눠 두고 raw 로 넣는다 */
    const mul = (B.dmgScale || 1) * (b.takenMul || 1);
    dealDamage(B, b, ROHAN_BOOK.dmg / mul, null, { raw: true, ignoreGuard: true, tag: 'book' });
    if (!b.dead) {
      let out = norm(b.x - k.x, b.y - k.y);
      if (out.l < .01) out = { x: k.vx, y: k.vy, l: 1 };
      const p = norm(out.x * .7 + k.vx / (Math.hypot(k.vx, k.vy) || 1) * .5,
                     out.y * .7 + k.vy / (Math.hypot(k.vx, k.vy) || 1) * .5);
      pushBall(b, p.x, p.y, ROHAN_BOOK.knock * S);
      b.stun = Math.max(b.stun, ROHAN_BOOK.stun);
    }
    /* 맞은 책은 종이 조각을 흩뿌리며 펄럭 사라진다 */
    sparks(B, k.x, k.y, 12, '#f6e6c2', 1.3);
    sparks(B, k.x, k.y, 6, '#b08250', 1.1);
    addFx(B, { t: 'ring', x: k.x, y: k.y, r: R * .5, r2: R * 2.4, life: .3, dur: .3, color: '#f6e6c2', w: 2.6 * S });
    B.shake = Math.max(B.shake, 6 * S);
    k.gone = true;
    return;
  }
}

/* ---------- ❄ 렛 잇 고 — 바닥에서 피어오르는 눈꽃 ---------- */

function updateLetitgoSnows(B, dt) {
  if (GS.mapId !== 'letitgo') { if (B.snows && B.snows.length) B.snows.length = 0; return; }
  if (!B.started || B.over || B.ts) return;
  B.lgT = (typeof B.lgT === 'number') ? B.lgT - dt : LETITGO_SNOW.every;
  if (B.lgT <= 0) {
    B.lgT = LETITGO_SNOW.every + Math.min(0, B.lgT);
    if (B.lgT <= 0) B.lgT = LETITGO_SNOW.every;
    B.evSnow = (B.evSnow | 0) + 1;
    letitgoSnowSpawn(B);
  }
  const list = B.snows;
  if (!list || !list.length) return;
  const keep = LETITGO_SNOW.rise + LETITGO_SNOW.life;
  for (let i = list.length - 1; i >= 0; i--) {
    const k = list[i];
    k.age += dt; k.rot += k.spin * dt;
    /* 피어오른 뒤에만 밟을 수 있다 */
    if (!k.gone && k.age >= LETITGO_SNOW.rise && k.age <= keep) letitgoSnowStep(B, k);
    if (k.gone || k.age >= keep + LETITGO_SNOW.fade) list.splice(i, 1);
  }
}

function letitgoSnowSpawn(B) {
  const bx = B.bounds, S = GS.S, m = LETITGO_SNOW.margin * S;
  B.snows = B.snows || [];
  const k = {
    id: (B.snowSeq = ((B.snowSeq | 0) + 1) % 900),
    kind: (Math.random() * LETITGO_SNOW.kinds) | 0,     /* 12종 중 랜덤 하나 */
    x: rnd(bx.x + m, bx.x + bx.w - m),
    y: rnd(bx.y + m, bx.y + bx.h - m),
    age: 0, rot: rnd(0, TAU), spin: rnd(.9, 1.8) * (Math.random() < .5 ? -1 : 1),
    gone: false
  };
  B.snows.push(k);
  while (B.snows.length > 4) B.snows.shift();
  /* 바닥에서 솟구치는 얼음 가루 */
  for (let i = 0; i < 10; i++) {
    const a = rnd(0, TAU), rr = rnd(6, LETITGO_SNOW.r * .8) * S;
    addFx(B, { t: 'spark', x: k.x + Math.cos(a) * rr, y: k.y + Math.sin(a) * rr,
      vx: Math.cos(a) * rnd(10, 40) * S, vy: -rnd(30, 90) * S,
      size: rnd(1.6, 3.2) * S, life: rnd(.35, .6), dur: .6, color: i % 3 ? '#8fd8ff' : '#e8faff' });
  }
  SFX.play('freeze');
  return k;
}

/* 밟았다 — 눈꽃이 얼음 파편과 함께 터지고 그 공이 1초 동안 얼어붙는다 */
function letitgoSnowStep(B, k) {
  const S = GS.S, R = LETITGO_SNOW.r * S;
  let stepped = null;
  for (const b of B.balls) {
    if (!b || b.dead) continue;
    if (dist(b.x, b.y, k.x, k.y) > R + b.r * .82) continue;
    stepped = stepped || [];
    stepped.push(b);
  }
  if (!stepped) return;
  k.gone = true;
  for (const b of stepped) {
    /* 정확히 1초 빙결 — 이동·공격·스킬이 모두 멈춘다 */
    b.freezeT = LETITGO_SNOW.freeze;
    b.stun = Math.max(b.stun, LETITGO_SNOW.freeze);
    b.vx *= .18; b.vy *= .18;
    b.charge = null; b.dash = null;
    addFx(B, { t: 'ice', x: b.x, y: b.y, r: b.r * 1.1, r2: b.r * 1.9, life: 1.0, dur: 1.0, color: '#bfe9ff' });
    if (B.nums.length < 18) B.nums.push({ x: b.x, y: b.y - b.r - 8, vx: 0, vy: -52, life: .9, max: .9,
      text: '빙결!', color: '#9fe0ff', size: 13 });
  }
  /* 눈꽃이 터진다 */
  addFx(B, { t: 'ring', x: k.x, y: k.y, r: R * .35, r2: R * 2.2, life: .4, dur: .4, color: '#9fe0ff', w: 3.4 * S });
  addFx(B, { t: 'shockwave', x: k.x, y: k.y, r: R * 2.4, life: .35, dur: .35, color: '#cdefff' });
  sparks(B, k.x, k.y, 18, '#d8f2ff', 1.8);
  sparks(B, k.x, k.y, 10, '#6fd0ff', 1.5);
  B.shake = Math.max(B.shake, 5 * S);
  SFX.play('icebreak');
}

/* ---------- 🔪 DIO — 벽에 꽂히는 나이프 / 벽이 차면 날아오는 나이프 ---------- */

function updateDioKnives(B, dt) {
  if (GS.mapId !== 'dio') { if (B.knives && B.knives.length) B.knives.length = 0; return; }
  if (!B.started || B.over || B.ts) return;
  B.dkT = (typeof B.dkT === 'number') ? B.dkT - dt : DIO_KNIFE.every;
  if (B.dkT <= 0) {
    B.dkT = DIO_KNIFE.every + rnd(-DIO_KNIFE.jitter, DIO_KNIFE.jitter);
    B.evKnife = (B.evKnife | 0) + 1;
    dioKnifeSpawn(B);
  }
  const list = B.knives;
  if (!list || !list.length) return;
  const bx = B.bounds, S = GS.S;
  for (let i = list.length - 1; i >= 0; i--) {
    const k = list[i];
    k.age += dt;
    if (k.mode === 'fly') {
      /* 벽이 꽉 차서 날아오는 칼 — 아레나를 가로질러 날아간다 */
      k.x += k.vx * dt; k.y += k.vy * dt;
      if (dioKnifeHits(B, k)) { list.splice(i, 1); continue; }
      if (k.age > DIO_KNIFE.flyLife ||
          k.x < bx.x - 40 * S || k.x > bx.x + bx.w + 40 * S ||
          k.y < bx.y - 40 * S || k.y > bx.y + bx.h + 40 * S) list.splice(i, 1);
      continue;
    }
    /* 벽에 박힌 칼 — 15~20초 유지, 바든 공이 있으면 사라진다 */
    if (dioKnifeHits(B, k)) { list.splice(i, 1); continue; }
    if (k.age >= k.life) list.splice(i, 1);
  }
}

/* 기존에 꽂혀 있는 칼과 «겹치지 않는» 자리 — 최소 gap 만큼 떨어져야 한다 (#7362) */
function dioKnifeFreeSpot(B, x, y) {
  const gap = DIO_KNIFE.gap * GS.S;
  for (const k of (B.knives || [])) {
    if (k.mode === 'fly') continue;
    if (dist(k.x, k.y, x, y) < gap) return false;
  }
  return true;
}

/* 벽의 한 자리를 골라 안쪽을 향해 꽂는다. 자리가 없으면 null (#7362) */
function dioKnifeWall(B) {
  const bx = B.bounds, S = GS.S;
  const wallCount = (B.knives || []).filter(k => k.mode !== 'fly').length;
  if (wallCount >= DIO_KNIFE.max) return null;
  for (let tries = 0; tries < 24; tries++) {
    const side = MAPEV_SIDES[(Math.random() * 4) | 0];
    let x, y, ang;
    const t = rnd(.08, .92);
    if (side === 'top') { x = bx.x + bx.w * t; y = bx.y + 2 * S; ang = Math.PI / 2; }
    else if (side === 'bottom') { x = bx.x + bx.w * t; y = bx.y + bx.h - 2 * S; ang = -Math.PI / 2; }
    else if (side === 'left') { x = bx.x + 2 * S; y = bx.y + bx.h * t; ang = 0; }
    else { x = bx.x + bx.w - 2 * S; y = bx.y + bx.h * t; ang = Math.PI; }
    if (!dioKnifeFreeSpot(B, x, y)) continue;
    ang += rnd(-DIO_KNIFE.spread, DIO_KNIFE.spread);   /* 벽에서 안쪽을 향해 박힌다 */
    const k = {
      id: (B.knifeSeq = ((B.knifeSeq | 0) + 1) % 900),
      mode: 'wall', x, y, side, ang,
      nx: Math.cos(ang), ny: Math.sin(ang),
      age: 0, life: DIO_KNIFE.wallLife + rnd(-DIO_KNIFE.wallLifeJit, DIO_KNIFE.wallLifeJit)
    };
    B.knives.push(k);
    /* 박힐 때 «쨍그랑» 번쩍임 */
    addFx(B, { t: 'spark', x: k.x + k.nx * 8 * S, y: k.y + k.ny * 8 * S, vx: 0, vy: 0,
      size: 5 * S, life: .22, dur: .22, color: '#eaf4ff' });
    addFx(B, { t: 'ring', x: k.x, y: k.y, r: 2 * S, r2: DIO_KNIFE.len * S, life: .3, dur: .3, color: '#cfe4ff', w: 2.2 * S });
    if (!B.netGuest) SFX.play('shoot');
    return k;
  }
  return null;      /* 빈 자리가 없다 — 이번엔 벽에 생기지 않는다 */
}

/* 벽에 빈 자리가 없을 때 — 벽에서 안쪽으로 날아가는 칼 (#7375) */
function dioKnifeThrow(B) {
  const bx = B.bounds, S = GS.S;
  const side = MAPEV_SIDES[(Math.random() * 4) | 0];
  let x, y, ang;
  const t = rnd(.10, .90);
  if (side === 'top') { x = bx.x + bx.w * t; y = bx.y - 6 * S; ang = Math.PI / 2; }
  else if (side === 'bottom') { x = bx.x + bx.w * t; y = bx.y + bx.h + 6 * S; ang = -Math.PI / 2; }
  else if (side === 'left') { x = bx.x - 6 * S; y = bx.y + bx.h * t; ang = 0; }
  else { x = bx.x + bx.w + 6 * S; y = bx.y + bx.h * t; ang = Math.PI; }
  ang += rnd(-DIO_KNIFE.spread * .7, DIO_KNIFE.spread * .7);
  const sp = DIO_KNIFE.flySpeed * S;
  const k = {
    id: (B.knifeSeq = ((B.knifeSeq | 0) + 1) % 900),
    mode: 'fly', x, y, side, ang,
    nx: Math.cos(ang), ny: Math.sin(ang),
    vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
    age: 0, life: DIO_KNIFE.flyLife
  };
  B.knives = B.knives || [];
  B.knives.push(k);
  if (!B.netGuest) SFX.play('whiff');
  return k;
}

function dioKnifeSpawn(B) {
  B.knives = B.knives || [];
  const wall = dioKnifeWall(B);
  if (wall) return wall;
  return dioKnifeThrow(B);      /* 벽이 다 찼다 — 이제는 날아온다 */
}

function dioKnifeHits(B, k) {
  const S = GS.S, R = DIO_KNIFE.r * S, L = DIO_KNIFE.len * S;
  /* 날아가는 칼은 짧은 날 하나, 벽칼은 벽에서 안쪽으로 뻗은 날 */
  const x0 = k.x, y0 = k.y;
  const x1 = k.x + k.nx * L, y1 = k.y + k.ny * L;
  for (const b of B.balls) {
    if (!b || b.dead) continue;
    if (distToSegment(b.x, b.y, x0, y0, x1, y1) > R + b.r * .92) continue;
    /* 베였다 — 즉시 정확히 10 피해 */
    const mul = (B.dmgScale || 1) * (b.takenMul || 1);
    dealDamage(B, b, DIO_KNIFE.dmg / mul, null, { raw: true, ignoreGuard: true, tag: 'knife' });
    if (!b.dead) {
      /* 출혈 — 0.5초마다 2씩 3초 (#7341) */
      applyBleed(B, b, null, { dur: DIO_KNIFE.bleedT, tick: DIO_KNIFE.bleedTick, dmg: DIO_KNIFE.bleedDmg });
      let out = norm(b.x - k.x, b.y - k.y);
      if (out.l < .01) out = { x: k.nx, y: k.ny, l: 1 };
      pushBall(b, out.x * .6 + k.nx * .6, out.y * .6 + k.ny * .6, 150 * S);
      b.stun = Math.max(b.stun, .12);
    }
    /* 피가 튀기며 칼은 뽑힌 듯 사라진다 */
    sparks(B, x1, y1, 14, '#d5252f', 1.5);
    sparks(B, x1, y1, 8, '#ff9a9a', 1.1);
    addFx(B, { t: 'impact', x: x1, y: y1, r: R * 1.6, life: .26, dur: .26, color: '#ff8a8a' });
    B.shake = Math.max(B.shake, 5 * S);
    return true;
  }
  return false;
}

/* ============================================================
   🩸 출혈 — 「한 번 베인 적은 도트딜」 (#10447)
   ------------------------------------------------------------
   applyBleed(B, 맞은 공, 때린 공, {dmg}) — 베기·칼날·참격이 «실제로 들어간» 직후 부른다.
     · dealDamage 가 0 을 돌려준 경우(가드·무적·아군)에는 부르지 않는다.
     · 한 번에 하나만 — 다시 베이면 «지속 시간만» 새로 채우고 피해는 센 쪽을 남긴다.
       (중첩해서 3.5초 × 여러 번 쌓이면 도트딜이 폭주한다)
   ============================================================ */
function bleedTickFor(target, hitDmg) {
  /* 🦇 뱀서류 적 — 맞은 타격의 12%, 최소 3. 웨이브가 올라가 적 체력이 커져도
     묻히지 않고, 상점·카드로 올린 공격력도 그대로 따라온다. */
  if (target && target.vsFoe) return Math.max(BLEED.foeMin, Math.round((hitDmg || 0) * BLEED.foeRatio));
  /* 1:1 · 2:2 · 난투 — 체력 1000 에 틱당 4 (총 28). 밸런스를 해치지 않는 선 */
  return BLEED.dmgDuel;
}

function applyBleed(B, target, src, opt) {
  opt = opt || {};
  if (!B || !target || target.dead || target.hp <= 0 || B.over) return null;
  const S = GS.S;
  const dur = opt.dur || BLEED.dur;
  const step = opt.tick || BLEED.tick;
  const dmg = Math.max(1, Math.round(opt.dmg != null ? opt.dmg : bleedTickFor(target, opt.hit)));
  const cur = target.bleed;
  target.bleed = {
    t: Math.max(dur, cur ? Math.max(0, cur.t || 0) : 0),   /* 다시 베이면 시간만 새로 */
    tick: (cur && cur.tick > 0 && cur.tick < 9) ? Math.min(cur.tick, step) : step,
    step: (cur && cur.step) ? Math.min(cur.step, step) : step,
    dmg: Math.max(dmg, (cur && cur.dmg) || 0),
    src: src || (cur && cur.src) || null,
    n: 0
  };
  if (!cur) {
    /* 처음 걸렸다 — 베인 자국(붉은 사선)과 «출혈» 표시 */
    addFx(B, { t: 'cross', x: target.x, y: target.y, ang: rnd(-.7, .7), len: target.r * 1.9, life: .22, dur: .22, color: '#ff4d5e' });
    sparks(B, target.x, target.y, 7, '#d5252f', 1.15);
    if (BLEED.label && B.nums && B.nums.length < 18) {
      B.nums.push({ x: target.x + rnd(-10, 10), y: target.y - target.r - 8 * S, vx: 0, vy: -46,
        life: .75, max: .75, text: '출혈', color: '#ff5d6a', size: 11 });
    }
  } else {
    sparks(B, target.x, target.y, 3, '#d5252f', .85);
  }
  return target.bleed;
}

/* 출혈 틱 — 0.5초마다 피해, 붉은 핏방울과 함께 (호스트만 판정 · 맞은 순간 때린 쪽이 막타) */
function tickBleed(B, b, dt) {
  const bl = b.bleed;
  if (!bl) return;
  bl.t -= dt; bl.tick -= dt;
  if (bl.tick <= 0) {
    const step = (bl.step || bl.tick || BLEED.tick);
    bl.tick += step;
    bl.n = (bl.n | 0) + 1;
    const dmg = bl.dmg || 0, src = bl.src || null;
    if (!B.netGuest && dmg > 0) {
      const mul = (B.dmgScale || 1) * (b.takenMul || 1);
      /* 이 틱으로 죽으면 killBall → (뱀서류) VSURV.onKill 이 b.dot 을 지운다.
         출혈은 b.bleed 라 따로 살지만, 죽은 뒤에는 아무것도 더 건드리지 않고 나간다 — TypeError 방지 */
      dealDamage(B, b, dmg / mul, src, {
        raw: true, silent: true, ignoreGuard: true, noHamon: true, tag: 'bleed', numKind: 'bleed'
      });
    }
    if (b.dead) { if (b.bleed === bl) b.bleed = null; return; }
    sparks(B, b.x, b.y, 3, '#c81e2a', .9);
    addFx(B, { t: 'spark', x: b.x + rnd(-6, 6) * GS.S, y: b.y + rnd(-4, 8) * GS.S,
      vx: rnd(-20, 20) * GS.S, vy: rnd(20, 60) * GS.S, size: 2.4 * GS.S, life: .45, dur: .45, color: '#e0323c' });
  }
  if (b.bleed === bl && bl.t <= 0) b.bleed = null;
}

/* ---------- ⚡ 피카츄 레퀴엠 — 불규칙하게 떠도는 전기 ---------- */

function updatePikachuZaps(B, dt) {
  if (GS.mapId !== 'pikachu') { if (B.zaps && B.zaps.length) B.zaps.length = 0; return; }
  if (!B.started || B.over || B.ts) return;
  B.pkT = (typeof B.pkT === 'number') ? B.pkT - dt : PIKACHU_ZAP.every;
  if (B.pkT <= 0) {
    B.pkT = PIKACHU_ZAP.every + rnd(-PIKACHU_ZAP.jitter, PIKACHU_ZAP.jitter);
    B.evZap = (B.evZap | 0) + 1;
    pikachuZapSpawn(B);
  }
  const list = B.zaps;
  if (!list || !list.length) return;
  const bx = B.bounds, S = GS.S;
  for (let i = list.length - 1; i >= 0; i--) {
    const k = list[i];
    k.age += dt;
    /* 패턴 없이 — 짧은 간격으로 방향을 껴고, 벽에 부딪히면 튕긴다 */
    k.dirT -= dt;
    if (k.dirT <= 0) {
      k.dirT = rnd(PIKACHU_ZAP.turn[0], PIKACHU_ZAP.turn[1]);
      const sp = PIKACHU_ZAP.speed * S;
      const a = rnd(0, TAU);
      k.vx = Math.cos(a) * sp; k.vy = Math.sin(a) * sp;
      k.spin = rnd(-4, 4);
    }
    k.x += k.vx * dt; k.y += k.vy * dt;
    const m = k.r + 2 * S;
    if (k.x < bx.x + m) { k.x = bx.x + m; k.vx = Math.abs(k.vx); }
    if (k.x > bx.x + bx.w - m) { k.x = bx.x + bx.w - m; k.vx = -Math.abs(k.vx); }
    if (k.y < bx.y + m) { k.y = bx.y + m; k.vy = Math.abs(k.vy); }
    if (k.y > bx.y + bx.h - m) { k.y = bx.y + bx.h - m; k.vy = -Math.abs(k.vy); }
    if (pikachuZapHits(B, k)) { list.splice(i, 1); continue; }
    if (k.age >= PIKACHU_ZAP.life) list.splice(i, 1);
  }
}

function pikachuZapSpawn(B) {
  const bx = B.bounds, S = GS.S;
  B.zaps = B.zaps || [];
  if (B.zaps.length >= PIKACHU_ZAP.max) B.zaps.shift();
  const m = (PIKACHU_ZAP.r + 24) * S;
  const sp = PIKACHU_ZAP.speed * S;
  const a = rnd(0, TAU);
  const k = {
    id: (B.zapSeq = ((B.zapSeq | 0) + 1) % 900),
    x: rnd(bx.x + m, bx.x + bx.w - m),
    y: rnd(bx.y + m, bx.y + bx.h - m),
    vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
    dirT: rnd(PIKACHU_ZAP.turn[0], PIKACHU_ZAP.turn[1]),
    age: 0, r: PIKACHU_ZAP.r * S, spin: rnd(-4, 4), seed: rnd(0, TAU)
  };
  B.zaps.push(k);
  /* 생길 때 — 지직 */
  addFx(B, { t: 'ring', x: k.x, y: k.y, r: k.r * .3, r2: k.r * 2.2, life: .3, dur: .3, color: '#ffe86a', w: 2.6 * S });
  sparks(B, k.x, k.y, 12, '#ffe86a', 1.4);
  if (!B.netGuest) SFX.play('zap');
  return k;
}

function pikachuZapHits(B, k) {
  const S = GS.S;
  for (const b of B.balls) {
    if (!b || b.dead) continue;
    if (dist(b.x, b.y, k.x, k.y) > k.r + b.r * .92) continue;
    /* 감전 — 즉시 정확히 15 피해 */
    const mul = (B.dmgScale || 1) * (b.takenMul || 1);
    dealDamage(B, b, PIKACHU_ZAP.dmg / mul, null, { raw: true, ignoreGuard: true, tag: 'zap' });
    if (!b.dead) {
      b.stun = Math.max(b.stun, PIKACHU_ZAP.shock);
      b.shockT = PIKACHU_ZAP.shock;         /* 지직거리는 감전 그림 */
      b.vx *= .35; b.vy *= .35;
    }
    /* 전기가 터진다 */
    addFx(B, { t: 'ring', x: k.x, y: k.y, r: k.r * .4, r2: k.r * 2.6, life: .32, dur: .32, color: '#ffe86a', w: 3 * S });
    sparks(B, k.x, k.y, 18, '#ffe86a', 1.8);
    sparks(B, k.x, k.y, 10, '#fff8c0', 1.4);
    B.shake = Math.max(B.shake, 6 * S);
    B.flash = Math.max(B.flash, .1); B.flashColor = '#ffe86a';
    if (!B.netGuest) SFX.play('zap');
    return true;
  }
  return false;
}

/* 3번 소환 음성 — 실패해도 게임은 그대로 흘러간다 */
function swVoice(key, vol) { try { SPEEDWAGONVOICE.play(key, vol == null ? 1 : vol); } catch (e) {} }/* 음원이 지금 어디까지 흘렀는지(초) — 소리를 껐거나 아직 디코딩 전이면 0 */
function swVoiceTime(key) {
  try { return swVoiceOn(key) ? (SPEEDWAGONVOICE.time(key) || 0) : 0; } catch (e) { return 0; }
}
/* 검증용 — «언제 울렸는지»(게임 시각 · 시전 경과 · 음원 위치) 기록 */
function swCueSum(B, b, key) {
  swVoice(key, 1);
  if (window.__DEBUG_LOG && GS) {
    (GS.swLog = GS.swLog || []).push({ key, t: +(((B && B.t) || 0)).toFixed(3),
      seqT: +(((b && b.swS3 && b.swS3.t) || 0)).toFixed(3),
      at: +((SPEEDWAGONVOICE.time(key)) || 0).toFixed(3),
      dur: +SPEEDWAGONVOICE.duration(key).toFixed(3) });
  }
}
function swVoiceStop(key, ms) { try { SPEEDWAGONVOICE.stop(key, ms || 0); } catch (e) {} }
function swVoiceStopAll(ms) { try { SPEEDWAGONVOICE.stopAll(); } catch (e) {} }
function swVoiceOn(key) {
  try { return !!(typeof SPEEDWAGONVOICE !== 'undefined') && SPEEDWAGONVOICE.isPlaying(key); } catch (e) { return false; }
}

/* 소환 순서 — 통짜 소리(sw_s3)의 박자를 따라간다 (#6023).
   음원이 흐르는 동안에는 음원 위치를 그대로 시계로 써서, 히트스톱·프레임 흔들림과 상관없이
   화면의 동작이 소리와 같은 순간에 맞는다. 소리를 껐거나 디코딩 전이면 경과 시간으로 같은 박자를 지킨다.
   중간에 소리를 끊지 않는다 — 끝까지 흘려보내고, 주인이 쓰러지거나 판이 끝날 때만 부드럽게 접는다. */
function updateSwS3(B, dt) {
  for (const b of B.balls) {
    const st = b.swS3;
    if (!st) continue;
    if (b.dead || B.over) {
      b.swS3 = null;
      swVoiceStopAll(200);
      continue;
    }
    st.t += dt;
    if (swVoiceOn('s3')) { const at = swVoiceTime('s3'); if (at > 0) st.t = at; }
    if (st.phase === 'cast') {
      /* 1.44초 — 타투가 «으가아아!» 포효와 함께 튀어나온다 */
      if (st.t < st.tattooAt) continue;
      const t = swSummonOne(B, 'tattoo', b, 0);
      if (!t) { st.phase = 'done'; st.done = true; continue; }
      st.phase = 'tattoo';
      st.tattoo = +st.t.toFixed(3);
      continue;
    }
    if (st.phase === 'tattoo') {
      /* 3.30초 — 초록 오라와 «이뵤오—!» 에 맞춰 아마토가 «똭!» 하고 나온다 */
      if (st.t < st.amatoAt) continue;
      const a = swSummonOne(B, 'amato', b, 1);
      if (!a) { st.phase = 'done'; st.done = true; continue; }
      st.phase = 'amato';
      st.amatoAtT = +st.t.toFixed(3);
      continue;
    }
    if (st.phase === 'amato' && st.t >= SW_S3.dur + .25) { st.phase = 'done'; st.done = true; }
  }
}

/* 소환수의 시계 — 주인의 3번이 아직 돌고 있으면 그 시계(음원 위치)를 그대로 쓰고,
   3번이 끝난 뒤에는 자기 나이로 마저 잰다. 두 건달이 «소리 위의 박자»에 맞춰 움직인다. */
function swSumAt(b) {
  const own = b && b.summonOwner;
  const st = own && own.swS3;
  if (st) return st.t;
  return (b.swT0 || 0) + (b.swClk || 0);
}

/* 사라진다 — 연기·반짝이와 함께 그 자리에서 즉시 (KO 연출 없이) */
function swPoof(B, b) {
  if (b.dead) return;
  b.dead = true; b.hp = 0; b.koT = 0; b.poofGone = true;  b.move.x = 0; b.move.y = 0; b.vx = 0; b.vy = 0;
  b.swState = 'gone'; b.swDash = false;
  addFx(B, { t: 'poof', x: b.x, y: b.y, r: b.r * 2.0, life: .46, dur: .46, color: '#e8ddf2', seed: b.id });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: b.r * 2.6, life: .32, dur: .32, color: '#ffffff', w: 2.6 * GS.S });
  sparks(B, b.x, b.y, 10, '#efe8f8', 1.1);
  SFX.play('hiss');
  SFX.play('whiff');
  /* 소리는 건드리지 않는다 (#6023) — 통짜로 흐르는 3번 음성은 마지막까지 이어지고,
     주인이 쓰러지거나 판이 끝날 때(updateSwS3 · 라운드 정리)에만 부드럽게 접힌다. */
}

/* 타투 — 2.10초 박치기(«バキッ»)에 맞춰 적에게 곧장 돌진한다.
   가까우면 곁을 돌며 박자를 기다리고, 멀면 남은 시간에 맞춰 속도를 올려 달린다 (#6023). */
function swTattooMove(B, b, dt, t, d, nx, ny) {
  const S = GS.S, cfg = SW_S3.tattoo;
  b.swClk = (b.swClk || 0) + dt; b.swAge = (b.swAge || 0) + dt;
  b.swDash = false;
  if (b.swState === 'hit' || b.swState === 'gone') {
    b.move.x = 0; b.move.y = 0;
    b.swT -= dt;
    if (b.swT <= 0) swPoof(B, b);
    return;
  }
  if (!t) { b.move.x *= .6; b.move.y *= .6; return; }
  const at = swSumAt(b);
  b.face = Math.atan2(t.y - b.y, t.x - b.x);
  const reach = b.r + t.r + cfg.reach * S;
  /* 박치기 박자 — 닿아 있으면 그 순간 들어간다(조금 못 미쳤으면 닿는 대로) */
  if (at >= SW_S3.cue.crash) {
    if (d <= reach + 60 * S) { swHeadbutt(B, b, t, nx, ny); return; }
  } else if (d <= reach) {
    /* «으가아아!» 포효가 아직 흐르는 동안에는 적 곁을 겨눈 채 돈다 */
    const k = d < reach * .84 ? -.4 : 0;
    b.move.x = nx * k - ny * .4; b.move.y = ny * k + nx * .4;
    return;
  }
  /* 돌진 — 남은 시간에 맞춰 속도를 스스로 정한다(가속 램프를 기다리지 않는다) */
  const rem = Math.max(.05, SW_S3.cue.crash - at);
  const v = Math.min(Math.max(d / rem * 1.05, 300 * S), 2600 * S);
  b.swDash = true; b.vx = nx * v; b.vy = ny * v;
  b.move.x = nx; b.move.y = ny;
  if (Math.random() < .5) addFx(B, { t: 'trail', x: b.x, y: b.y, r: b.r * .8, life: .2, dur: .2, color: b.char.color });
  if (b.swAge > cfg.rushMax) swPoof(B, b);
}

function swHeadbutt(B, b, t, nx, ny) {
  const S = GS.S, cfg = SW_S3.tattoo;
  b.swState = 'hit'; b.swT = cfg.poof; b.swDash = false;
  b.hitFlash = .22; b.vx = 0; b.vy = 0;
  dealDamage(B, t, cfg.dmg, b, { raw: true, tag: 'tattoo' });
  addFx(B, { t: 'impact', x: t.x, y: t.y, r: t.r * 1.15, life: .32, dur: .32, color: '#ffd27a' });
  addFx(B, { t: 'ring', x: t.x, y: t.y, r: b.r * .5, r2: b.r * 3.4, life: .42, dur: .42, color: '#ffe38a', w: 4 * S });
  sparks(B, t.x, t.y, 18, '#ffe38a', 1.8);
  B.shake = Math.max(B.shake, 11 * S);
  B.hitStop = Math.max(B.hitStop, .06);
  if (B.nums.length < 16) B.nums.push({ x: t.x, y: t.y - t.r - 18, vx: 0, vy: -60, life: .9, max: .9, text: '박치기!', color: '#ffd27a', size: 17 });
  SFX.play('crunch');
  if (!t.dead) {
    /* 무거운 넉백 — 로켓 비행으로 아레나 끝 벽까지 날아가 벽꿍 */
    t.kickFly = Math.max(t.kickFly || 0, KICK_FLY.t);
    pushBall(t, nx, ny, cfg.launch * S);
    t.stun = Math.max(t.stun, .6);
    t.knockT = Math.max(t.knockT || 0, 1.25);
    t.knockSpd = Math.max(t.knockSpd || 0, cfg.launch * S);
  }
}

/* 아마토 — 3.98초부터 0.26초 간격으로 6 · 7 · 8 · 15, 마지막 타 뒤 사라진다.
   네 방은 모두 소리 위의 박자(SW_S3.cue.first + 0.26·i)에 맞춰 들어간다 (#6023). */
function swAmatoMove(B, b, dt, t, d, nx, ny) {
  const S = GS.S, cfg = SW_S3.amato;
  b.swClk = (b.swClk || 0) + dt; b.swAge = (b.swAge || 0) + dt;
  b.swDash = false;
  if (b.swState === 'hit' || b.swState === 'gone') {
    b.move.x = 0; b.move.y = 0;
    b.swT -= dt;
    if (b.swT <= 0) swPoof(B, b);
    return;
  }
  if (!t) { b.move.x *= .6; b.move.y *= .6; return; }
  const at = swSumAt(b);
  b.face = Math.atan2(t.y - b.y, t.x - b.x);
  const reach = b.r + t.r + cfg.reach * S;
  if (b.swState === 'combo') {
    /* 붙어서 계속 따라가며 때린다 — 적이 밀려나도 놓치지 않게 */
    const want = b.r + t.r + 4 * S;
    const k = d > want ? 1 : (d < want * .72 ? -.4 : 0);
    b.move.x = nx * k; b.move.y = ny * k;
    if (at >= SW_S3.cue.first + cfg.gap * b.swHit) {
      swAmatoHit(B, b, t, b.swHit);
      b.swHit++;
      if (b.swState === 'hit') return;              /* 적이 쓰러졌다 → 곧 사라진다 */
      if (b.swHit >= cfg.dmg.length) { b.swState = 'hit'; b.swT = cfg.poof; }
    }
    return;
  }
  if (at >= SW_S3.cue.first) {
    /* 첫 주먹 박자 — 닿아 있으면 그 자리에서 난타로 들어간다 */
    if (d <= reach + 60 * S) { b.swState = 'combo'; b.swHit = 0; b.move.x = 0; b.move.y = 0; return; }
  } else if (d <= reach) {
    /* «이뵤오—!» 외침이 흐르는 동안에는 주먹을 내지 않고 적을 에워싸듯 돈다 */
    const k = d < reach * .84 ? -.4 : 0;
    b.move.x = nx * k - ny * .4; b.move.y = ny * k + nx * .4;
    return;
  }
  /* 돌진 — 첫 주먹 박자(3.98초)에 닿도록 남은 시간에 맞춰 속도를 정한다 */
  const rem = Math.max(.05, SW_S3.cue.first - at);
  const v = Math.min(Math.max(d / rem * 1.05, 300 * S), 2600 * S);
  b.swDash = true; b.vx = nx * v; b.vy = ny * v;
  b.move.x = nx; b.move.y = ny;
  if (Math.random() < .5) addFx(B, { t: 'trail', x: b.x, y: b.y, r: b.r * .8, life: .2, dur: .2, color: b.char.color });
  if (b.swAge > cfg.rushMax) swPoof(B, b);
}

function swAmatoHit(B, b, t, i) {
  const S = GS.S, cfg = SW_S3.amato, last = i >= cfg.dmg.length - 1;
  const dmg = cfg.dmg[i] || 0;
  b.hitFlash = .14; b.atkAnimT = .12;
  dealDamage(B, t, dmg, b, { raw: true, tag: 'amato' });
  const fx = Math.cos(b.face) * t.r * .55, fy = Math.sin(b.face) * t.r * .55;
  addFx(B, { t: 'impact', x: t.x + fx, y: t.y + fy, r: (last ? 30 : 20) * S, life: .24, dur: .24, color: '#ffe38a' });
  sparks(B, t.x + fx, t.y + fy, last ? 14 : 7, '#fff2c0', last ? 1.6 : 1.0);
  B.shake = Math.max(B.shake, (last ? 9 : 3.5) * S);
  B.hitStop = Math.max(B.hitStop, last ? .05 : .022);
  SFX.play(last ? 'heavy' : 'hit');
  if (t.dead) { b.swState = 'hit'; b.swT = cfg.poof; return; }
  if (!last) pushBall(t, Math.cos(b.face), Math.sin(b.face), 55 * S);
  if (last) {
    t.stun = Math.max(t.stun, .45);
    /* 막타 15 — «살살 벽꿍» (#6171). 사용자: "동양인 4타에 좀 살살 벽꿍 넣어줘".
       타투 박치기(launch 1620 · 2.1배)처럼 아레나 끝까지 로켓으로 날리지 않고,
       가까운 벽에 닿을 만큼만 밀어 붙인다(launch 860). 벽에 박히는 순간의 힘은
       slamPow 0.6배 — 잔피해 약 5 · 짧은 기절 · 작은 균열로 «살살» 끝난다. */
    t.kickFly = Math.max(t.kickFly || 0, KICK_FLY.t);
    t.kickFlyPow = Math.min(t.kickFlyPow == null ? 99 : t.kickFlyPow, cfg.slamPow);
    pushBall(t, Math.cos(b.face), Math.sin(b.face), (cfg.launch || 0) * S);
    t.knockT = Math.max(t.knockT || 0, .9);
    /* 이전에 얻어맞은 기억(예: 타투 박치기 1620)이 남아 있으면 벽꿍이 그만큼 세진다.
       지금 넣은 넉백의 세기로 바꿔 줘야 «살살»이 지켜진다. */
    t.knockSpd = (cfg.launch || 0) * S;
    addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .6, r2: t.r * 3.2, life: .4, dur: .4, color: '#ffe38a', w: 4 * S });
  }
}

/* ============================================================
   체페리 S1 — 파문 커터 (실제 애니 음성 동기화)
   음원은 "파문 커터!" 외침 뒤 네 번의 "파우!"로 된 2.75초짜리다.
   네 번의 "파우"는 디코딩된 버퍼에서 1.944 · 2.106 · 2.328 · 2.548초에 터진다.
   조준에 보이는 세 갈래 선(1번선 −.18 · 2번선 0 · 3번선 +.18)을 그대로 써서,
   앞의 세 번은 1 → 2 → 3번선으로 한 자루씩, 마지막 네 번째 "파우!"에서는 세 선에서 한꺼번에 나간다(1·1·1·3 = 6자루).
   소리가 나는 동안에는 음원 위치(ZEPVOICE.time)를 그대로 재서 그 순간 칼날을 내보내고,
   음소거·디코딩 전처럼 소리를 못 내는 상태면 경과 시간으로 같은 시각을 지킨다.
   ============================================================ */
const ZEP_S1_SYNC = {
  skip: .024,                            /* 음원 앞 디코더 프라이밍 무음 */
  onsets: [1.944, 2.106, 2.328, 2.548],  /* "파우!" 네 번의 어택 — 버퍼 시각(초) */
  /* 각 "파우!"마다 나가는 칼날의 조준 기준 각도(rad).
     조준에 보이는 세 갈래 선을 그대로 쓴다 — 1번선 −.18 · 2번선 0 · 3번선 +.18.
     앞 세 번은 1 → 2 → 3번선으로 한 자루씩, 마지막 "파우!"는 세 선에서 한꺼번에. */
  shots: [[-.18], [0], [.18], [-.18, 0, .18]],
  dmg: 6,                                /* 한 자루 피해 — 6×6=36 (앞 세 발 6+6+6, 막타 세 자루 18) */
  blades: 6,                             /* 총 칼날 수 */
  home: 3.1                              /* 유도 각속도(rad/s) — 벽에 튕겨도 적을 따라간다 */
};

/* 칼날 한 자루 — 음원의 "파우!"가 들리는 그 프레임에 나간다.
   칼날은 적을 스스로 찾아가는 유도탄이다(updateProjs 의 p.home).
   발사 각도도 그 순간 가장 가까운 적을 향해 잡고, 1·2·3번 갈래 오프셋만 그대로 더한다. */
function zepCutterAimAng(B, b, st, off) {
  const t = nearestEnemy(B, b, 2000 * GS.S);
  const base = t ? Math.atan2(t.y - b.y, t.x - b.x) : st.base;
  if (t) b.face = base;
  return base + off;
}

function zepCutterBlade(B, b, st, off, i) {
  if (b.dead || B.over || !B.started) return;
  const S = GS.S, ang = zepCutterAimAng(B, b, st, off);
  const ham = st.ham;
  const mx = b.x + Math.cos(ang) * (b.r + 8), my = b.y + Math.sin(ang) * (b.r + 8);
  addProj(B, {
    kind: 'wine', x: mx, y: my,
    vx: Math.cos(ang) * 660 * S, vy: Math.sin(ang) * 660 * S,
    dmg: Math.round(ZEP_S1_SYNC.dmg * st.mul), bounces: 2, pierce: 1, owner: b,
    home: ZEP_S1_SYNC.home,        /* 유도 — 벽에 튕긴 뒤에도 적을 계속 따라간다 */
    color: ham ? '#ffd76a' : '#f4b8e6', life: 1.9, r: 9.5 * S, knock: 150, spin: ang
  });
  /* 쏘는 순간의 파문 와인 물보라 */
  addFx(B, { t: 'ring', x: mx, y: my, r: 4, r2: (ham ? 30 : 22) * S, life: .22, dur: .22,
    color: ham ? '#ffe38a' : '#f0a8d8', w: 2.4 * S });
  sparks(B, mx, my, ham ? 8 : 4, ham ? '#ffd23f' : '#f0a8d8', .9);
  B.shake = Math.max(B.shake, 3.5 * S);
  /* 1·2·3번째는 칼을 뽑는 소리, 마지막(네 번째)은 세 자루가 베는 소리 (비트마다 한 번 — updateZepS1) */
  /* 검토용 — 어느 시각에 나갔는지 (음원 위치 / 경과 시간 / 칼날 소리) */
  try {
    if (b.isPlayer) {
      b.zepLog = (b.zepLog || []).concat([{ i, off: +off.toFixed(3), at: +(ZEPVOICE.time('s1') || 0).toFixed(3),
        el: +st.el.toFixed(3), x: Math.round(mx), y: Math.round(my), snd: i >= 3 ? 'slice' : 'draw' }]).slice(-12);
    }
  } catch (e) {}
}

/* 파문 커터 진행 — 히트스톱·컷인과 상관없이 실제 시간(음원)으로 흘러간다 */
function updateZepS1(B, dt) {
  for (const b of B.balls) {
    const st = b.zepS1;
    if (!st) continue;
    if (b.dead || B.over) {                  /* 죽거나 라운드가 끝나면 깔끔히 취소 */
      b.zepS1 = null;
      if (b.char.id === 'zeppeli') ZEPVOICE.stop('s1', 90);
      continue;
    }
    st.el += dt;
    const at = ZEPVOICE.isPlaying('s1') ? ZEPVOICE.time('s1') : -1;
    const t = at >= 0 ? at : st.el + ZEP_S1_SYNC.skip;
    while (st.i < ZEP_S1_SYNC.onsets.length && t >= ZEP_S1_SYNC.onsets[st.i]) {
      /* 그 "파우!"에 정해진 각도들 — 앞 세 번은 한 자루, 마지막은 세 자루 */
      const fan = ZEP_S1_SYNC.shots[st.i];
      /* 비트마다 칼날 소리 — 1·2·3번째는 뽑는 소리, 마지막은 베는 소리 */
      KNIFEVOICE.play(st.i >= 3 ? 'slice' : 'draw');
      for (let k = 0; k < fan.length; k++) zepCutterBlade(B, b, st, fan[k], st.i);
      /* 막타 세 자루 — 부챗살로 한꺼번에 터지는 물보라 한 번 */
      if (fan.length > 1 && !b.dead && !B.over && B.started) {
        const S = GS.S, ox = b.x + Math.cos(st.base) * (b.r + 10), oy = b.y + Math.sin(st.base) * (b.r + 10);
        addFx(B, { t: 'ring', x: ox, y: oy, r: 5 * S, r2: (st.ham ? 46 : 38) * S, life: .3, dur: .3,
          color: st.ham ? '#ffe38a' : '#f0a8d8', w: 3 * S });
        sparks(B, ox, oy, st.ham ? 12 : 7, st.ham ? '#ffd23f' : '#f0a8d8', 1.1);
        B.shake = Math.max(B.shake, 7 * S);
      }
      st.i++;
    }
    if (st.i >= ZEP_S1_SYNC.onsets.length) b.zepS1 = null;
  }
}

/* ============================================================
   체페리 S2 — 토네이도 오버 드라이브 (실제 애니 음성 동기화)
   음원은 "토네이도 오버 드라이브!" 외침 1.86초짜리다.
   버퍼 1.06초에 회오리 소리가 터지고 1.65초에 마무리 폭발이 난다.
   그 두 시각에 맞춰 돌진을 시작하고 회오리의 마지막 한 바퀴를 친다.
   ============================================================ */
const ZEP_S2_SYNC = {
  skip: .010,                  /* 음원 앞 디코더 프라이밍 무음 */
  dashAt: 1.06,                /* 회오리 소리와 동시에 돌진 시작 (버퍼 시각) */
  endAt: 1.65,                 /* 마지막 한 바퀴 — 강한 넉백 (버퍼 시각) */
  dmg: 8                       /* 한 바퀴 피해 — 8×5연타 = 40 */
};

/* 회오리 돌진 시작 — 예전 s2 본체. 음원의 회오리 소리 시각에 불린다 */
function zepTornadoStart(B, b, st) {
  const S = GS.S;
  /* 자동 조준 — 조준이 어긋나 있어도 가장 가까운 적을 향해 회오리를 내지른다 */
  const tgt = nearestEnemy(B, b, 1200 * S);
  if (tgt) { st.ang = Math.atan2(tgt.y - b.y, tgt.x - b.x); b.face = st.ang; }
  const ang = st.ang;
  const dur = Math.max(.2, ZEP_S2_SYNC.endAt - ZEP_S2_SYNC.dashAt), D = 300 * S;
  b.face = ang;
  b.dash = null; b.vx = Math.cos(ang) * D / dur; b.vy = Math.sin(ang) * D / dur;
  b.tornado = {
    t: dur, tick: .02, ang, hits: {}, n: 0,
    mul: st.mul, ham: st.ham, R: 78 * S, dmg: ZEP_S2_SYNC.dmg,
    sync: ZEP_S2_SYNC.endAt      /* 음원이 돌고 있으면 이 시각에 마지막 한 바퀴 */
  };
  b.dash = { t: dur, dmg: 0, hit: {}, knock: 0, pierce: 0, noHit: true, spin: 1 };
  /* 검토용 — 음원 어느 시각에 돌진을 시작했는지 */
  b.zepDashNow = B.now; b.zepS2El0 = st.el || 0;
  try {
    if (b.isPlayer) {
      b.zepS2Log = (b.zepS2Log || []).concat([
        { dash: +(ZEPVOICE.time('s2') || 0).toFixed(3),
          el: +(ZEP_S2_SYNC.skip + (st.el || 0)).toFixed(3) }]).slice(-6);
    }
  } catch (e) {}
  b.squash = Math.max(b.squash, .1);
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 3.6, life: .42, dur: .42, color: '#ffe38a', w: 4.4 * S });
  addFx(B, { t: 'shockwave', x: b.x, y: b.y, r: b.r * 2.1, life: .34, dur: .34, color: '#ffb03a' });
  sparks(B, b.x, b.y, 18, '#ffe38a', 1.7);
  B.shake = Math.max(B.shake, 8 * S);
  SFX.play('whirl');
}

/* 외침이 끝나고 회오리가 시작되는 순간까지 기다렸다가 돌진을 건다 */
function updateZepS2(B, dt) {
  for (const b of B.balls) {
    const st = b.zepS2;
    if (!st) continue;
    if (b.dead || B.over) {
      b.zepS2 = null;
      if (b.char.id === 'zeppeli') ZEPVOICE.stop('s2', 90);
      continue;
    }
    st.el += dt;
    const at = ZEPVOICE.isPlaying('s2') ? ZEPVOICE.time('s2') : -1;
    const t = at >= 0 ? at : st.el + ZEP_S2_SYNC.skip;
    if (t >= ZEP_S2_SYNC.dashAt) {
      b.zepS2 = null;
      zepTornadoStart(B, b, st);
    }
  }
}

/* 차징 진행 — 히트스톱·컷인과 상관없이 실제 시간으로 흐른다.
   소리가 재생 중이면 음원 위치(초)를 그대로 재어 "삐용!" 어택에 정확히 맞추고,
   소리를 못 내는 상태(음소거·디코딩 전·오디오 미지원)면 경과 시간으로 대신한다. */
function updateDioS2(B, dt) {
  for (const b of B.balls) {
    const st = b.dioS2;
    if (!st || st.fired) continue;
    if (b.dead || B.over) {                     /* 죽거나 라운드가 끝나면 깔끔히 취소 */
      b.dioS2 = null;
      if (b.char.id === 'dio') DIOVOICE.stop('s2', 90);
      continue;
    }
    st.el += dt;
    const at = DIOVOICE.isPlaying('s2') ? DIOVOICE.time('s2') : -1;
    const due = at >= 0 ? at >= DIO_S2_SYNC.fireAt : st.el >= DIO_S2_SYNC.dur;
    if (due || st.el >= DIO_S2_SYNC.dur + .35) {
      st.fired = true;
      const aw = !!st.aw;
      b.dioS2 = null;
      /* 차징 중 다른 소리에 밀려 음원이 끊겼으면 "삐용!" 부분만 다시 얻는다 */
      if (at < 0 || at < DIO_S2_SYNC.fireAt - .30) {
        try { DIOVOICE.play('s2', .95, { offset: DIO_S2_SYNC.fireAt }); } catch (e) {}
      }
      dioS2Fire(B, b, aw);
    }
  }
}

/* ============================================================
   3·4·5부 — 스탠드 사수 공용 동작
   (part345.html 의 기술을 이 엔진의 판정·연출로 옮긴 것)
   ============================================================ */

/* 러시(오라/무다/도라) — 앞으로 붙어서 9연타를 퍼붓는다 */
function standRush(B, b, opt) {
  const S = GS.S, o = opt || {};
  const t0 = nearestEnemy(B, b, 300 * S);
  const a0 = (b.forcedAimT > 0 || !t0) ? aimOf(b) : norm(t0.x - b.x, t0.y - b.y);
  const startAng = Math.atan2(a0.y, a0.x);
  b.face = startAng;
  b.castFlash = Math.max(b.castFlash, .24);
  const L = (o.reach || 150) * S;
  const hits = o.hits || 9, gap = o.gap || .07;
  const dmg = o.dmg || 2.4;
  if (t0) {
    const d0 = dist(b.x, b.y, t0.x, t0.y);
    if (d0 > L * .8) { b.vx += Math.cos(startAng) * 520 * S; b.vy += Math.sin(startAng) * 520 * S; }
  }
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 2.7, life: .34, dur: .34, color: b.char.color, w: 3.4 * S });
  addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 1.9, life: .3, dur: .3, color: b.char.color });
  sparks(B, b.x + Math.cos(startAng) * b.r, b.y + Math.sin(startAng) * b.r, 8, b.char.color, 1.1);
  for (let i = 0; i < hits; i++) {
    schedule(B, i * gap, () => {
      if (b.dead || B.over || !B.started) return;
      const tt = nearestEnemy(B, b, L + 90 * S);
      const ang = tt ? Math.atan2(tt.y - b.y, tt.x - b.x) : startAng;
      b.face = ang;
      const n = lineHit(B, b, b.x + Math.cos(ang) * b.r * .4, b.y + Math.sin(ang) * b.r * .4,
        b.x + Math.cos(ang) * L, b.y + Math.sin(ang) * L, 30 * S, dmg, { knock: 55 });
      const fx = b.x + Math.cos(ang) * L * .72, fy = b.y + Math.sin(ang) * L * .72;
      addFx(B, { t: 'fist', x: b.x, y: b.y, ang, len: L * .95, sr: b.r, step: 2 + (i % 2), fin: 0, hamon: 0,
        life: .16, dur: .16, color: b.char.color });
      addFx(B, { t: 'spark', x: fx, y: fy, vx: 0, vy: 0, size: (5 + (i % 3) * 2) * S, life: .18, dur: .18, color: '#fff6cf' });
      if (n) {
        B.hitStop = Math.max(B.hitStop, .022);
        B.shake = Math.max(B.shake, 3.4 * S);
        SFX.play(['m1a', 'm1b', 'm1c'][i % 3]);
      }
    });
  }
  B.shake = Math.max(B.shake, 4 * S);
}

/* 스타 핑거 — 손끝에 응축한 파문을 직선으로 쏜다 (관통) */
function starFinger(B, b) {
  const S = GS.S, a = aimOf(b), ang = Math.atan2(a.y, a.x);
  b.face = ang;
  const hx = b.x + Math.cos(ang) * (b.r + 10), hy = b.y + Math.sin(ang) * (b.r + 10);
  addProj(B, {
    kind: 'finger', x: hx, y: hy,
    vx: Math.cos(ang) * 900 * S, vy: Math.sin(ang) * 900 * S,
    dmg: 22, owner: b, color: '#d8b6ff', life: 1.05, r: 13 * S,
    pierce: 1, bounces: 0, knock: 430, spin: ang
  });
  addFx(B, { t: 'ring', x: hx, y: hy, r: 4, r2: 30 * S, life: .24, dur: .24, color: '#e6d4ff', w: 2.8 * S });
  sparks(B, hx, hy, 8, '#e6d4ff', 1.2);
  B.shake = Math.max(B.shake, 5 * S);
  SFX.play('beam');
}

/* 허밋 퍼플 채찍 — 가시덩굴을 뻗어 감고 끌어당긴다 */
function hermitWhip(B, b, opt) {
  const S = GS.S, o = opt || {}, a = aimOf(b), ang = Math.atan2(a.y, a.x), L = 330 * S;
  b.face = ang;
  b.castFlash = Math.max(b.castFlash, .24);
  const col = o.color || '#b98cff';
  addFx(B, { t: 'hair', x: b.x, y: b.y, ang, len: L, life: .36, dur: .36, color: col });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .5, r2: b.r * 2.2, life: .3, dur: .3, color: col, w: 2.6 * S });
  const n = lineHit(B, b, b.x, b.y, b.x + a.x * L, b.y + a.y * L, 22 * S, o.dmg || 16, { pull: o.pull || 880 });
  sparks(B, b.x + a.x * L * .82, b.y + a.y * L * .82, 9, '#e2c8ff', 1.2);
  if (n) { B.hitStop = Math.max(B.hitStop, .045); B.shake = Math.max(B.shake, 6.5 * S); }
  B.shake = Math.max(B.shake, 4 * S);
  SFX.play('whip');
}

/* 파문 결계 방출 — 몸 주위로 허밋 퍼플 + 파문 전류를 터뜨린다 */
function hamonBurst(B, b, opt) {
  const S = GS.S, o = opt || {}, R = o.r || 150, col = o.color || '#b98cff';
  b.castFlash = Math.max(b.castFlash, .3);
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: R * S, life: .5, dur: .5, color: col, w: 4.4 * S });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .4, r2: R * .75 * S, life: .4, dur: .4, color: '#ffe38a', w: 3 * S });
  addFx(B, { t: 'aura', x: b.x, y: b.y, r: R * .55 * S, life: .45, dur: .45, color: '#ffb03a' });
  sparks(B, b.x, b.y, 20, '#ffe9a8', 1.7);
  sparks(B, b.x, b.y, 10, col, 1.3);
  const n = ringHit(B, b, R * S, o.dmg || 14, { knock: 520 });
  for (const t of enemiesOf(B, b)) {
    if (t.dead) continue;
    if (dist(t.x, t.y, b.x, b.y) > R * S + t.r) continue;
    t.dot = { t: o.burnDur || 3, tick: .55, dmg: o.burnDmg || 3, src: b, burn: true };
    addFx(B, { t: 'burnmark', x: t.x, y: t.y, r: t.r, life: .55, dur: .55, color: '#ff7a3a' });
    if (B.nums.length < 18) B.nums.push({ x: t.x + rnd(-12, 12), y: t.y - t.r - 6, vx: 0, vy: -44, life: .85, max: .85, text: '화상', color: '#ffa04a', size: 12 });
  }
  if (n) { B.hitStop = Math.max(B.hitStop, .05); B.shake = Math.max(B.shake, 9 * S); }
  SFX.play('hamon');
}

/* 시간 정지 — dur 초 동안 주인공만 움직인다 (simulate 가 다른 공을 멈춘다) */
function timeStopOn(B, owner, dur, opt) {
  const o = opt || {}, S = GS.S;
  B.ts = { t: dur, dur, owner };
  addFx(B, { t: 'timestopwave', x: owner.x, y: owner.y, r: owner.r, life: .9, dur: .9, color: '#dff4ff' });
  addFx(B, { t: 'ring', x: owner.x, y: owner.y, r: owner.r * .8, r2: Math.max(GS.W, GS.H) * .9, life: dur + .2, dur: dur + .2, color: '#cfe9ff', w: 3 * S });
  B.flash = Math.max(B.flash, .52); B.flashColor = '#eaf6ff';
  B.shake = Math.max(B.shake, 7 * S);
  callout(B, o.name || '시간 정지', '#dff4ff', o.sub || '');
  SFX.play('tsFreeze');
}

/* 유리병 — 던져 맞으면 작은 피해, 잠시 뒤 수복으로 끌어와 강타 */
function bottleSmash(B, b) {
  const S = GS.S, a = aimOf(b), ang = Math.atan2(a.y, a.x);
  b.face = ang;
  addProj(B, {
    kind: 'bottle', x: b.x + Math.cos(ang) * (b.r + 12), y: b.y + Math.sin(ang) * (b.r + 12),
    vx: Math.cos(ang) * 780 * S, vy: Math.sin(ang) * 780 * S,
    dmg: 6, owner: b, color: '#9df8e8', life: .95, r: 10 * S, knock: 60, spin: ang
  });
  SFX.play('shoot');
  /* 수복 — 파편이 박힌 적을 끌어와 "도라!" */
  schedule(B, .62, () => {
    if (b.dead || B.over || !B.started) return;
    const tt = nearestEnemy(B, b, 560 * S);
    if (!tt) return;
    const n = norm(b.x - tt.x, b.y - tt.y);
    addFx(B, { t: 'ring', x: tt.x, y: tt.y, r: tt.r, r2: tt.r * 3.2, life: .45, dur: .45, color: '#b6fff2', w: 3.6 * S });
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: b.r * 3.4, life: .45, dur: .45, color: '#ff9fd2', w: 2.4 * S });
    pushBall(tt, n.x, n.y, 900 * S);
    schedule(B, .34, () => {
      if (b.dead || B.over || tt.dead) return;
      if (dist(b.x, b.y, tt.x, tt.y) > 280 * S) return;
      const ang2 = Math.atan2(tt.y - b.y, tt.x - b.x);
      addFx(B, { t: 'fist', x: b.x, y: b.y, ang: ang2, len: 120 * S, sr: b.r, step: 4, fin: 1, hamon: 0,
        life: .24, dur: .24, color: '#b6fff2' });
      addFx(B, { t: 'shockwave', x: tt.x, y: tt.y, r: 96 * S, life: .4, dur: .4, color: '#b6fff2' });
      dealDamage(B, tt, 16, b, { knock: 620 });
      const nn = norm(tt.x - b.x, tt.y - b.y);
      pushBall(tt, nn.x, nn.y, 620 * S);
      B.hitStop = Math.max(B.hitStop, .06); B.shake = Math.max(B.shake, 10 * S);
      SFX.play('heavy');
    });
  });
}

/* 감각 폭주 강펀치 — 맞으면 상대가 굳고, 영혼이 돌아오는 순간 12 피해 */
function senseBurstPunch(B, b) {
  const S = GS.S, a = aimOf(b);
  const t = nearestEnemy(B, b, 230 * S);
  const ang = t ? Math.atan2(t.y - b.y, t.x - b.x) : Math.atan2(a.y, a.x);
  b.face = ang;
  addFx(B, { t: 'fist', x: b.x, y: b.y, ang, len: (t ? Math.min(dist(b.x, b.y, t.x, t.y) + 20 * S, 230 * S) : 150 * S),
    sr: b.r, step: 4, fin: 1, hamon: 0, life: .26, dur: .26, color: '#ffd3ea' });
  if (!t) {
    B.nums.push({ x: b.x, y: b.y - b.r - 14, vx: 0, vy: -50, life: .8, max: .8, text: '빗나갔다!', color: '#d8c8ff', size: 13 });
    SFX.play('whiff');
    return;
  }
  t.stun = Math.max(t.stun, 1.6);
  t.vx = 0; t.vy = 0;
  addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r, r2: t.r * 3.4, life: .55, dur: .55, color: '#ffd3ea', w: 4 * S });
  addFx(B, { t: 'aura', x: t.x, y: t.y, r: t.r * 2.2, life: .55, dur: .55, color: '#ffe9a8' });
  B.hitStop = Math.max(B.hitStop, .08); B.shake = Math.max(B.shake, 11 * S);
  SFX.play('impact');
  schedule(B, 1.6, () => {
    if (B.over || t.dead) return;
    dealDamage(B, t, 12, b, { raw: true, knock: 420 });
    addFx(B, { t: 'bdimpact', x: t.x, y: t.y, ang: 0, r: t.r * 2.2, color: '#ffd3ea', life: .5, dur: .5, style: 'punch' });
    addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .5, r2: t.r * 4, life: .5, dur: .5, color: '#ffe9a8', w: 4.4 * S });
    B.shake = Math.max(B.shake, 12 * S); B.hitStop = Math.max(B.hitStop, .06);
    SFX.play('heavy');
  });
}

/* 로드롤러 — 시간을 멈추고 하늘에서 떨어뜨린다 */
function roadRoller(B, b) {
  const S = GS.S;
  timeStopOn(B, b, 1.7, { name: '로드롤러다!', sub: '시간아 멈춰라' });
  const t = nearestEnemy(B, b, 900 * S);
  const tx = t ? t.x : b.x + b.aim.x * 220 * S;
  const ty = t ? t.y : b.y + b.aim.y * 220 * S;
  addFx(B, { t: 'roller', x: tx, y: ty, r: 150 * S, life: 1.15, dur: 1.15, color: '#ffd35c' });
  schedule(B, 1.15, () => {
    if (B.over) return;
    B.flash = Math.max(B.flash, .5); B.flashColor = '#ffe9a8';
    B.shake = Math.max(B.shake, 22 * S);
    addFx(B, { t: 'shockwave', x: tx, y: ty, r: 210 * S, life: .7, dur: .7, color: '#ffd35c' });
    addFx(B, { t: 'bdimpact', x: tx, y: ty, ang: 0, r: 170 * S, color: '#ffe9a8', life: .6, dur: .6, style: 'punch' });
    sparks(B, tx, ty, 34, '#ffe9a8', 2.4);
    for (const o of enemiesOf(B, b)) {
      if (dist(o.x, o.y, tx, ty) > 175 * S + o.r) continue;
      dealDamage(B, o, 30, b, { knock: 900 });
      const n = norm(o.x - tx, o.y - ty);
      pushBall(o, n.x, n.y, 900 * S);
    }
    SFX.play('heavy');
  });
}

/* ============================================================
   죠나단 각성 2번 — 터콰이즈 블루 오버 드라이브  (사용자 영상 ?6777)
   사용자가 보낸 수중 파문 영상(16.29초)의 0 ~ 13.60초를 그대로 쓴다.
     0.00  「파문은 물속에서 쉽게 전해진다!」 — 물이 가득 찬 뒤 컷신 시작
     3.45  「수중의…」 — 파문이 감도는 손
     7.50  「터콰이즈 블루 오버 드라이브!!」 — 외침 · 물결이 모인다
     12.22 「프으어억!」 — 물결이 상대를 덮치고 멀리 날아간다 · 물이 빠진다
     13.60 컷신 종료
   누르면 바로 물이 차오르고(약 1초), 다 차면 음성이 시작된다. 컷신 동안 전장은 멈춘다.
   ============================================================ */
const JONAWS2 = {
  rise: 1.05,            /* 물이 바닥부터 끝까지 차오르는 시간 */
  drain: 1.55,           /* 퍼억 이후 물이 아래로 빠지는 시간 */
  hitAt: 12.22,          /* 「프으어억!」 — 버퍼 시각 */
  swellAt: 11.68,        /* 「슈우욱」 — 물결이 상대 쪽으로 휩쓸려 간다 */
  drainFrom: 12.60,      /* 임팩트 칸이 걷히는 즈음부터 물이 빠지기 시작 */
  shoutAt: 7.50,         /* 「터콰이즈 블루 오버 드라이브!!」 */
  endAt: 14.15,          /* 음원(13.60초)이 끝나고 물까지 다 빠진 뒤 걷는다 */
  dmg: 46,               /* 한 방 피해 */
  launch: 1620,          /* 멀리 날리는 힘 (벽꿍 판정) */
  radius: 210            /* 물결이 닿는 거리 */
};

/* 컷신 칸 — 영상에서 뽑은 네 장면을 음성 시각에 맞춰 꽂는다 */
const JON_CINE = {
  cuts: [
    { t: 0.00, img: 0, cap: '파문은 물속에서 쉽게 전해진다!', kata: 'ドドド', rot: -.045, dy: -.10, aps: 2.26 },
    { t: 3.45, img: 1, cap: '수중의…', kata: 'ゴゴゴ', rot: .040, dy: -.02, aps: 2.26 },
    { t: JONAWS2.shoutAt, img: 2, cap: '터콰이즈 블루 오버 드라이브!!', kata: 'ズドン', rot: -.030, dy: -.03, until: 10.40, aps: 2.26 },
    { t: JONAWS2.hitAt, img: 3, cap: '퍼억!!', kata: 'ドン', rot: .020, impact: true, until: 12.74, aps: 1.91 }
  ]
};

/* 컷신 동안 조작부·연습 패널을 비켜 준다 */
function jonCineUI(on) {
  try { document.body.classList.toggle('jon-cine', !!on); } catch (e) {}
}

function jonCineNow(B) {
  const C = B && B.jonCine;
  if (!C) return 0;
  const el = Math.max(0, B.now - C.t0);
  const at = JONAWVOICE.isPlaying('aws2') ? JONAWVOICE.time('aws2') : -1;
  /* 오디오가 흐르고 있으면 그 시각을 믿는다. 음원이 끝난 뒤에는 벽시계로 이어 간다 */
  if (at >= 0 && Math.abs(at - el) < 1.5) return at;
  return el;
}

/* 1) 누르는 순간 — 물이 차오르기 시작한다 */
function jonathanAwS2(B, b) {
  if (!b || b.dead || !B.started || B.over) return false;
  if (B.bd) return false;                    /* 다른 비트다운 연출 중에는 겹치지 않는다 */
  if (B.jonWater) return false;              /* 이미 물이 차오르는 중 */
  const S = GS.S;
  b.charge = null; b.dash = null; b.bdSeek = null; b.orbit = null;
  b.vx = 0; b.vy = 0;
  b.castFlash = .6;
  b.stun = 0;

  /* 두 번째부터 — 물이 차오르는 13초 컷신 없이 곧 터콰이즈 물결이 나간다 (#5648) */
  if (awkCineDone(b, 'awS2')) {
    const t = nearestEnemy(B, b, 2000 * S);
    if (t) b.face = Math.atan2(t.y - b.y, t.x - b.x);
    /* 컷신 대신 「터콰이즈 블루 오버 드라이브!」 외침만 짧게 (#6117) */
    try { JONAWVOICE.play('aws2s'); } catch (e) {}
    b.invulnT = Math.max(b.invulnT, .6);
    B.bubbles.length = 0;
    B.shake = Math.max(B.shake, 7 * S);
    addFx(B, { t: 'waterrise', x: b.x, y: b.y, r: b.r * 1.7, life: .5, dur: .5, color: '#8ff3ff' });
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 4.6, life: .5, dur: .5, color: '#7ef2ea', w: 4 * S });
    sparks(B, b.x, b.y, 20, '#aef7ff', 1.7);
    SFX.play('whirl');
    if (b.isPlayer) callout(B, '터콰이즈 블루 오버 드라이브', '#8ff3ff', '퍼억!!');
    /* 바로 물결 — 피해 46 · 멀리 날리기 그대로 */
    jonWaterImpact(B, { b, hit: true });
    return true;
  }

  markAwkCine(b, 'awS2');
  b.invulnT = Math.max(b.invulnT, JONAWS2.rise + .4);
  B.jonWater = { b, phase: 'rise', el: 0, lvl: 0, hit: false, t0: B.now, face: b.face };
  B.bubbles.length = 0;
  try {
    if (typeof UI !== 'undefined') {
      if (UI.banner) UI.banner('', 1);
      if (UI.el && UI.el.hint) UI.el.hint.classList.remove('on');
    }
  } catch (e) {}
  B.shake = Math.max(B.shake, 7 * S);
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: b.r * 3.4, life: .5, dur: .5, color: '#7ef2ea', w: 4 * S });
  sparks(B, b.x, b.y, 16, '#aef7ff', 1.5);
  SFX.play('whirl');
  if (b.isPlayer) callout(B, '터콰이즈 블루 오버 드라이브', '#8ff3ff', '물이 차오른다…');
  return true;
}

/* 물이 다 찼을 때 — 음성과 컷신을 켠다 */
function jonWaterStartCine(B, W) {
  const b = W.b, S = GS.S;
  W.phase = 'cine'; W.el = 0;
  B.jonCine = { b, t0: B.now, hits: 0, shownAt: 0 };
  jonCineUI(true);
  try { JONAWVOICE.play('aws2'); } catch (e) {}
  B.flash = Math.max(B.flash, .2); B.flashColor = '#d8fffb';
  B.shake = Math.max(B.shake, 9 * S);
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r, r2: Math.max(GS.W, GS.H) * .8, life: .55, dur: .55, color: '#aef7ff', w: 4 * S });
  SFX.play('buff');
}

/* 매 프레임 — 음원 위치로 단계를 넘긴다 (히트스톱·컷인과 상관없이 실제 시간) */
function updateJonAwS2(B, dt) {
  const W = B.jonWater;
  if (!W) return;
  const b = W.b, S = GS.S;
  if (!b || b.dead || B.over) { B.jonWater = null; B.jonCine = null; jonCineUI(false); return; }
  W.el += dt;

  if (W.phase === 'rise') {
    const k = Math.min(1, W.el / JONAWS2.rise);
    W.lvl = 1 - Math.pow(1 - k, 2.2);          /* 처음엔 빠르게, 끝에서 부드럽게 */
    /* 차오르는 물결 — 수면 근처에서 거품이 튄다 */
    if (Math.random() < dt * 34) {
      const bx = B.bounds, wy = bx.y + bx.h * (1 - W.lvl);
      addFx(B, { t: 'spark', x: rnd(0, GS.W), y: wy + rnd(-4, 10), vx: rnd(-26, 26), vy: -rnd(30, 90),
        life: rnd(.3, .6), dur: .6, color: Math.random() < .5 ? '#d8fffb' : '#7ef2ea', size: rnd(1.6, 3.2) * S });
    }
    if (W.lvl >= 1) { W.lvl = 1; jonWaterStartCine(B, W); }
    return;
  }

  if (W.phase === 'cine') {
    const at = jonCineNow(B);
    /* 물 아래 — 계속 올라오는 거품 */
    if (Math.random() < dt * 16) {
      const bx = B.bounds;
      addFx(B, { t: 'spark', x: rnd(bx.x, bx.x + bx.w), y: rnd(bx.y, bx.y + bx.h), vx: rnd(-10, 10), vy: -rnd(20, 60),
        life: rnd(.4, .8), dur: .8, color: '#c9fbff', size: rnd(1.2, 2.6) * S });
    }
    /* 「터콰이즈 블루 오버 드라이브!!」 외침 순간 — 물기둥이 솟는다 */
    if (!W.shouted && at >= JONAWS2.shoutAt) {
      W.shouted = true;
      B.flash = Math.max(B.flash, .18); B.flashColor = '#eafffe';
      B.shake = Math.max(B.shake, 12 * S);
      addFx(B, { t: 'waterrise', x: b.x, y: b.y, r: b.r * 2.2, life: .7, dur: .7, color: '#8ff3ff' });
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 5.6, life: .6, dur: .6, color: '#d8fffb', w: 5 * S });
      sparks(B, b.x, b.y, 26, '#d8fffb', 2.0);
      SFX.play('hamon');
    }
    /* 「프으어억!」 — 물결이 상대를 덮치고, 그 뒤로 물이 빠진다 */
    if (!W.swell && at >= JONAWS2.swellAt) { W.swell = true; jonWaterSwell(B, W); }
    if (!W.hit && at >= JONAWS2.hitAt) { W.hit = true; W.hitAt = at; jonWaterImpact(B, W); }
    if (W.hit) {
      const dk = clamp((at - JONAWS2.drainFrom) / JONAWS2.drain, 0, 1);
      W.lvl = Math.max(0, 1 - Math.pow(dk, .72));
    }
    if (at >= JONAWS2.endAt) {
      B.jonWater = null; B.jonCine = null; jonCineUI(false);
      try { JONAWVOICE.stop('aws2', 160); } catch (e) {}
      b.invulnT = Math.max(b.invulnT, .3);
    }
    return;
  }
}

/* 「슈우욱…」 — 물이 몰려들어 상대 쪽으로 휩쓸려 간다 (맞기 직전) */
function jonWaterSwell(B, W) {
  const b = W.b, S = GS.S;
  const t = nearestEnemy(B, b, 2000 * S);
  const ang = t ? Math.atan2(t.y - b.y, t.x - b.x) : Math.atan2(b.aim.y, b.aim.x);
  b.face = ang;
  const reach = t ? Math.min(dist(b.x, b.y, t.x, t.y) + 70 * S, Math.max(GS.W, GS.H) * .95) : JONAWS2.radius * 2.4 * S;
  addFx(B, { t: 'waterwave', x: b.x, y: b.y, ang, len: reach, life: .56, dur: .56, color: '#5fe9ef' });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: b.r * 4.4, life: .42, dur: .42, color: '#d8fffb', w: 4 * S });
  addFx(B, { t: 'waterrise', x: b.x, y: b.y, r: b.r * 1.7, life: .5, dur: .5, color: '#8ff3ff' });
  sparks(B, b.x, b.y, 22, '#d8fffb', 1.8);
  B.shake = Math.max(B.shake, 10 * S);
  if (b.isPlayer) callout(B, '슈우욱…!', '#8ff3ff', '물이 몰려든다');
  SFX.play('whirl');
}

/* 「프으어억!」 — 터콰이즈 파문 물결이 앞을 쓸고 지나가 상대를 멀리 날린다 */
function jonWaterImpact(B, W) {
  const b = W.b, S = GS.S, bx = B.bounds;
  const t = nearestEnemy(B, b, 2000 * S);
  const ang = t ? Math.atan2(t.y - b.y, t.x - b.x) : Math.atan2(b.aim.y, b.aim.x);
  b.face = ang;

  /* 슈욱 — 물결 기둥이 앞으로 훑고 지나간다 */
  const reach = t ? Math.min(dist(b.x, b.y, t.x, t.y) + 90 * S, Math.max(GS.W, GS.H) * .95) : JONAWS2.radius * 2.4 * S;
  addFx(B, { t: 'waterwave', x: b.x, y: b.y, ang, len: reach, life: .42, dur: .42, color: '#5fe9ef' });
  addFx(B, { t: 'waterwave', x: b.x, y: b.y, ang, len: reach * .82, life: .34, dur: .34, color: '#fff6cf' });
  B.flash = Math.max(B.flash, .42); B.flashColor = '#eafffe';
  B.shake = Math.max(B.shake, 20 * S);
  B.hitStop = Math.max(B.hitStop, .07);
  SFX.play('clash');
  if (b.isPlayer) callout(B, '퍼억!!', '#8ff3ff', '터콰이즈 블루 오버 드라이브');

  /* 퍼억!! — 맞은 상대는 물보라에 싸여 멀리 날아간다 */
  let hit = 0;
  for (const o of enemiesOf(B, b)) {
    if (o.dead) continue;
    const d = dist(o.x, o.y, b.x, b.y);
    if (d > reach + o.r + 40 * S) continue;
    if (Math.abs(angDiff(Math.atan2(o.y - b.y, o.x - b.x), ang)) > 1.35) continue;
    hit++;
    dealDamage(B, o, JONAWS2.dmg, b, { defPierce: .35, stun: 1.1 });
    addFx(B, { t: 'waterburst', x: o.x, y: o.y, r: o.r * 2.6, life: .6, dur: .6, color: '#8ff3ff' });
    addFx(B, { t: 'ring', x: o.x, y: o.y, r: o.r * .5, r2: o.r * 5.2, life: .55, dur: .55, color: '#d8fffb', w: 5 * S });
    addFx(B, { t: 'impact', x: o.x, y: o.y, r: o.r * 1.1, life: .3, dur: .3, color: '#bffcff' });
    sparks(B, o.x, o.y, 30, '#d8fffb', 2.2);
    sparks(B, o.x, o.y, 16, '#ffe38a', 1.6);
    if (o.dead) continue;
    const n = norm(o.x - b.x || rnd(-1, 1), o.y - b.y || rnd(-1, 1));
    o.stun = Math.max(o.stun, .9);
    pushBall(o, n.x, n.y, JONAWS2.launch * S);
    o.knockT = Math.max(o.knockT || 0, 1.2);
    o.knockSpd = Math.max(o.knockSpd || 0, JONAWS2.launch * S);
    if (B.nums.length < 18) B.nums.push({ x: o.x, y: o.y - o.r - 10, vx: 0, vy: -66, life: .95, max: .95, text: '퍼억!!', color: '#8ff3ff', size: 20 });
  }
  if (!hit) B.nums.push({ x: b.x + Math.cos(ang) * 120 * S, y: b.y + Math.sin(ang) * 120 * S, vx: 0, vy: -50, life: .9, max: .9, text: '빗나갔다!', color: '#cbb8de', size: 13 });
  W.hitAt = JONAWVOICE.isPlaying('aws2') ? JONAWVOICE.time('aws2') : JONAWS2.hitAt;
}

/* ============================================================
   체페리 각성 2번 — 선도 웨이브 킥  (사용자 영상 ?6786, 17.25초 전체)
   사용자가 보낸 클립을 자르지 않고 그대로 쓴다. 앞 대사까지 전부 나온다.
     0.00 「파문법의 극의는 용기의 찬가」
     3.25 「인간 찬가는 용기의 찬가!」
     5.10 「인간의 존엄성은 용기의 존엄함!」
     9.15 「아무리 강해도 이 좀비들은 용기를 모르네!」
    12.10 「벼륙이나 마찬가지야!」
    14.25 「선도 웨이브 킥!」 — 발차기가 터진다 (마지막 만화 칸이 화면을 덮는다)
    15.70 마지막 칸이 걷히는 순간 상대가 금빛 잔상을 끌며 아레나 끝 벽까지 날아가 박힌다
    16.80 카메라 복귀
   누를 때 적 앞으로 블링크해 들어가 마주 선 뒤 컷신이 시작된다.
   ============================================================ */
const ZEP_AWS2 = {
  hitAt: 14.25,          /* 「선도 웨이브 킥!」 — 발차기 판정 */
  launchAt: 15.70,       /* 마지막 칸이 걷히는 순간 — 화면이 열리며 상대가 실제로 날아간다 */
  endAt: 16.80,          /* 음성 끝(17.25초) 직전에 걷는다 */
  dmg: 52,               /* 한 방 피해 */
  launch: 2600,          /* 멀리 날리는 힘 (벽꿍) — KICK_FLY 상한까지 그대로 낸다 */
  radius: 250            /* 발차기가 닿는 거리 */
};

/* 차인 공만 쓰는 «로켓» 비행.
   평소 이동 속도 상한(MAXV=760)이 넉백에도 걸려서, 아무리 세게 차도 똑같은 속도로만
   날아갔다. 이 상태로 날아가는 동안만 상한을 KICK_FLY.max로 올리고 감쇠를 약하게 둬
   아레나 반대편 벽까지 실제로 날아가 박히게 한다. */
const KICK_FLY = {
  t: .95,         /* 이 상태로 날아가는 시간 */
  drag: .85,      /* 비행 중 감쇠 (평소 DRAG 2.05 보다 훨씬 약하다) */
  max: 2900,      /* 이 상태에서 허용하는 최대 속도 */
  slamPow: 2.1,   /* 벽꿍 배율 — 피해 · 균열 · 흔들림 · 히트스톱 */
  rebound: .34    /* 벽에 박은 뒤 살짝 튕겨 나오는 비율 */
};

/* 이 공이 벽에 박힐 때의 «벽꿍 배율».
   대부분은 그대로 KICK_FLY.slamPow(2.1)지만, 아마토 막타처럼 살살 넣는 벽꿍은
   그 공에 kickFlyPow 를 직접 적어 둔다(#6171). kickFly 가 0이 되면 같이 지운다. */
function slamPowOf(b) {
  if (!b || (b.kickFly || 0) <= 0) return 1;
  return (b.kickFlyPow != null) ? b.kickFlyPow : KICK_FLY.slamPow;
}

const ZEP_S2_CINE = {
  cuts: [
    { t: 0.10, img: 0, cap: '파문법의 극의는 용기의 찬가', kata: 'ゴゴゴ', rot: -.040, aps: 2.31, until: 3.25 },
    { t: 3.25, img: 1, cap: '인간 찬가는 용기의 찬가!', kata: 'ドン', rot: .040, aps: 2.31, until: 5.10 },
    { t: 5.10, img: 2, cap: '인간의 존엄성은 용기의 존엄함!', kata: 'ズズズ', rot: -.030, aps: 2.31, until: 9.15 },
    { t: 9.15, img: 3, cap: '아무리 강해도 이 좀비들은 용기를 모르네!', kata: 'ゴォォ', rot: .030, aps: 2.31, until: 12.10 },
    { t: 12.10, img: 4, cap: '벼륙이나 마찬가지야!', kata: 'ズバッ', rot: -.030, aps: 2.31, until: 14.10 },
    { t: ZEP_AWS2.hitAt, img: 5, cap: '선도 웨이브 킥!', kata: '빡!!', rot: .020, aps: 2.31, impact: true, until: 15.70 }
  ]
};

function zepS2CineUI(on) {
  try { document.body.classList.toggle('zep-s2-cine', !!on); } catch (e) {}
}

function zepS2CineNow(B) {
  const C = B && B.zepS2Cine;
  if (!C) return 0;
  const el = Math.max(0, B.now - C.t0);
  const at = ZEPVOICE.isPlaying('aws2') ? ZEPVOICE.time('aws2') : -1;
  if (at >= 0 && Math.abs(at - el) < 1.5) return at;
  return el;
}

function zeppeliAwS2(B, b) {
  if (!b || b.dead || !B.started || B.over) return false;
  if (B.bd || B.zepS2Cine) return false;
  const S = GS.S, bx = B.bounds;
  const t = nearestEnemy(B, b, 1600 * S);
  const from = { x: b.x, y: b.y };
  if (t) {
    /* 적앞으로 블링크 — 발차기 거리(몸통 맞닿는 거리 + 30)까지 파고들어 마주 본다 */
    const n = norm(b.x - t.x || rnd(-1, 1), b.y - t.y || rnd(-1, 1));
    const d = b.r + t.r + 30 * S;
    b.x = clamp(t.x + n.x * d, bx.x + b.r, bx.x + bx.w - b.r);
    b.y = clamp(t.y + n.y * d, bx.y + b.r, bx.y + bx.h - b.r);
    b.face = Math.atan2(t.y - b.y, t.x - b.x);
  }
  b.vx = 0; b.vy = 0; b.charge = null; b.dash = null; b.bdSeek = null;
  b.castFlash = .6;
  b.squash = Math.max(b.squash, .12);

  /* 두 번째부터 — 17초 컷신 없이 곧 파문 발차기 한 방 (#5648) */
  if (awkCineDone(b, 'awS2')) {
    b.invulnT = Math.max(b.invulnT, .7);
    /* 컷신 대신 「선도 웨이브 킥!」 외침만 짧게 (2.66초 · #6190) */
    ZEPVOICE.play('aws2s');
    addFx(B, { t: 'blink', x: from.x, y: from.y, r: b.r, life: .5, dur: .5, color: '#ffe38a' });
    addFx(B, { t: 'blink', x: b.x, y: b.y, r: b.r, life: .4, dur: .4, color: '#fff6cf' });
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 3.2, life: .42, dur: .42, color: '#ffe38a', w: 4 * S });
    sparks(B, b.x, b.y, 22, '#ffe38a', 1.8);
    B.flash = Math.max(B.flash, .16); B.flashColor = '#fff6cf';
    B.shake = Math.max(B.shake, 9 * S);
    SFX.play('whirl');
    if (b.isPlayer) callout(B, '선도 웨이브 킥', '#ffe38a', '파문 발차기');
    /* 발차기(52) → 곧 로켓 비행으로 벽꿍까지 — 컷신만 통째로 건너뜁니다 */
    const C = { b, t0: B.now, hit: false, launched: false, hold: [], fast: true };
    zepS2WaveKick(B, C);
    zepS2WaveLaunch(B, C);
    return true;
  }

  markAwkCine(b, 'awS2');
  b.invulnT = Math.max(b.invulnT, 1.1);
  B.zepS2Cine = { b, t0: B.now, hit: false, launched: false, hold: [] };
  B.bubbles.length = 0;
  try {
    if (typeof UI !== 'undefined') {
      if (UI.banner) UI.banner('', 1);
      if (UI.el && UI.el.hint) UI.el.hint.classList.remove('on');
    }
  } catch (e) {}
  addFx(B, { t: 'blink', x: from.x, y: from.y, r: b.r, life: .5, dur: .5, color: '#ffe38a' });
  addFx(B, { t: 'blink', x: b.x, y: b.y, r: b.r, life: .4, dur: .4, color: '#fff6cf' });
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 3.2, life: .42, dur: .42, color: '#ffe38a', w: 4 * S });
  sparks(B, b.x, b.y, 22, '#ffe38a', 1.8);
  B.flash = Math.max(B.flash, .22); B.flashColor = '#fff6cf';
  B.shake = Math.max(B.shake, 11 * S);
  ZEPVOICE.play('aws2');       /* 전체 클립 — 「파문법의 극의는…」부터 */
  zepS2CineUI(true);
  if (b.isPlayer) callout(B, '선도 웨이브 킥', '#ffe38a', '용기의 찬가');
  return true;
}

function updateZepAwS2(B, dt) {
  const C = B.zepS2Cine;
  if (!C) return;
  const b = C.b;
  if (!b || b.dead || B.over) { B.zepS2Cine = null; zepS2CineUI(false); return; }
  const at = zepS2CineNow(B);
  if (!C.hit && at >= ZEP_AWS2.hitAt) { C.hit = true; zepS2WaveKick(B, C); }
  if (!C.launched && at >= ZEP_AWS2.launchAt) { C.launched = true; zepS2WaveLaunch(B, C); }
  if (at >= ZEP_AWS2.endAt) {
    B.zepS2Cine = null; zepS2CineUI(false);
    try { ZEPVOICE.stop('aws2', 170); } catch (e) {}
    b.invulnT = Math.max(b.invulnT, .3);
  }
}

/* 「선도 웨이브 킥!」 — 파문 발차기가 터지고 상대가 멀리 날아간다 (벽꿍) */
function zepS2WaveKick(B, C) {
  const b = C.b, S = GS.S;
  const at0 = zepS2CineNow(B);
  const t = nearestEnemy(B, b, 700 * S);
  const ang = t ? Math.atan2(t.y - b.y, t.x - b.x) : b.face;
  b.face = ang;
  /* 발차기 궤적 — 금빛 파문이 앞으로 크게 갈라진다 */
  addFx(B, { t: 'grandslash', x: b.x, y: b.y, ang, len: 190 * S, thick: 1, life: .34, dur: .34, color: '#ffe38a' });
  addFx(B, { t: 'shockwave', x: b.x + Math.cos(ang) * 70 * S, y: b.y + Math.sin(ang) * 70 * S, r: 120 * S, life: .5, dur: .5, color: '#ffd23f' });
  addFx(B, { t: 'ring', x: b.x + Math.cos(ang) * 60 * S, y: b.y + Math.sin(ang) * 60 * S, r: 8 * S, r2: 150 * S, life: .5, dur: .5, color: '#fff6cf', w: 6 * S });
  sparks(B, b.x + Math.cos(ang) * 70 * S, b.y + Math.sin(ang) * 70 * S, 30, '#ffe38a', 2.2);
  B.flash = Math.max(B.flash, .4); B.flashColor = '#fff6cf';
  B.shake = Math.max(B.shake, 22 * S);
  B.hitStop = Math.max(B.hitStop, .07);
  SFX.play('clash');

  let hits = 0;
  C.hold = [];
  for (const o of enemiesOf(B, b)) {
    if (o.dead) continue;
    const d = dist(o.x, o.y, b.x, b.y);
    if (d > ZEP_AWS2.radius * S + o.r) continue;
    if (Math.abs(angDiff(Math.atan2(o.y - b.y, o.x - b.x), ang)) > 1.3) continue;
    hits++;
    dealDamage(B, o, ZEP_AWS2.dmg, b, { defPierce: .35, stun: 1.0 });
    addFx(B, { t: 'bdimpact', x: o.x, y: o.y, ang, r: o.r * 2.4, life: .5, dur: .5, color: '#ffe38a', style: 'kick', dmg: ZEP_AWS2.dmg });
    addFx(B, { t: 'shockwave', x: o.x, y: o.y, r: o.r * 3.4, life: .5, dur: .5, color: '#fff6cf' });
    addFx(B, { t: 'ring', x: o.x, y: o.y, r: o.r * .5, r2: o.r * 5.4, life: .55, dur: .55, color: '#ffe38a', w: 5 * S });
    sparks(B, o.x, o.y, 30, '#fff6cf', 2.2);
    sparks(B, o.x, o.y, 16, '#ffd23f', 1.6);
    if (o.dead) continue;
    /* 마지막 만화 칸이 화면을 덮고 있는 동안은 발차기에 붙잡힌 그대로 —
       칸이 걷히는 15.70초에 zepS2WaveLaunch 가 실제로 날려 보낸다.
       컷신을 건너뛰는 두 번째 판(C.fast)은 곧 날아간다 (#5648) */
    const holdFor = C.fast ? .12 : (ZEP_AWS2.launchAt - at0);
    o.vx = 0; o.vy = 0;
    o.stun = Math.max(o.stun, holdFor + .55);
    o.knockT = 0; o.knockSpd = 0;
    C.hold.push(o);
    if (B.nums.length < 18) B.nums.push({ x: o.x, y: o.y - o.r - 10, vx: 0, vy: -66, life: .95, max: .95, text: '선도 웨이브 킥!', color: '#ffe38a', size: 18 });
  }
  if (b.isPlayer) callout(B, '선도 웨이브 킥!!', '#ffe38a', hits ? '파문 발차기' : '빗나갔다!');
}

/* 15.70초 — 발차기 임팩트 칸이 걷히는 순간, 차인 상대가 금빛 잔상을 끌며 벽까지 날아간다 */
function zepS2WaveLaunch(B, C) {
  const b = C.b, S = GS.S;
  const list = C.hold || [];
  let n = 0;
  for (const o of list) {
    if (!o || o.dead || o.hp <= 0) continue;
    const nx = o.x - b.x, ny = o.y - b.y;
    const d = Math.hypot(nx, ny) || 1;
    const ux = nx / d, uy = ny / d;
    o.kickFly = KICK_FLY.t;
    pushBall(o, ux, uy, ZEP_AWS2.launch * S);
    o.stun = Math.max(o.stun, 1.15);
    o.knockT = Math.max(o.knockT || 0, 1.3);
    o.knockSpd = Math.max(o.knockSpd || 0, ZEP_AWS2.launch * S);
    addFx(B, { t: 'ring', x: o.x, y: o.y, r: o.r * .6, r2: o.r * 3.6, life: .34, dur: .34, color: '#ffe38a', w: 4 * S });
    sparks(B, o.x, o.y, 14, '#fff6cf', 1.8);
    n++;
  }
  C.hold = [];
  if (n) {
    SFX.play('whirl');
    B.shake = Math.max(B.shake, 14 * S);
    B.flash = Math.max(B.flash, .16); B.flashColor = '#ffe38a';
  }
}

/* ============================================================
   각성 1번 — 「생명 파문 오버드라이브」 (죠나단 · 체페리 공용)
   사용자가 보낸 클립(6793, 9.48초)을 두 단계로 나눠 쓴다.
     0.00 ~ 8.10   컷신 — 클립에서 뽑은 만화 칸 여섯 장 + 자막이 음성 시각을 따라간다
     8.10          「오버 드라이브!」 외침 — 컷신이 걷히고 아레나가 다시 열린다
     8.10 ~ 8.55   나뭇잎이 상대 주위로 몰려들어 소용돌이치며 한데 모인다
     8.55 ~ 9.02   나뭇잎 더미가 황금 파문을 두르고 상대 위로 떠오른다
     9.02          내리꽂기 — 피해 54 · 황금빛 초록 충격파 · 화면 흔들림 · 벽꿍
     9.95          카메라 복귀
   클립의 실제 외침은 8.10초부터다 — 「생명 자기에 보내는 / 오버 드라이브!」 자막이
   7.00초에 뜨고 음성이 8.14~8.70초에 몰려 있어, 마지막 단어가 시작되는 8.10초를
   컷신 종료·내리꽂기 준비의 기준으로 삼았다.
   ============================================================ */
const LEAF_S1 = {
  shoutAt: 8.10,       /* 「오버 드라이브!」 — 컷신 종료 */
  liftAt: 8.55,        /* 나뭇잎 더미가 상대 위로 떠오르기 시작 */
  slamAt: 9.02,        /* 내리꽂기 판정 */
  endAt: 9.95,         /* 카메라 복귀 · 상태 정리 */
  radius: 240,         /* 내리꽂기가 덮는 거리 */
  dmg: 54,             /* 한 방 피해 */
  lift: 150,           /* 더미가 뜨는 높이 */
  knock: 1600          /* 내리꽂은 뒤 날려 보내는 힘 (벽꿍) */
};

const LEAF_CINE = {
  cuts: [
    { t: 0.10, img: 0, cap: '', kata: 'ゴゴゴ', rot: -.045, aps: 2.23, until: 1.55 },
    { t: 1.55, img: 1, cap: '생명 자기에 보내는…', kata: 'ゴゴゴ', rot: .035, aps: 2.23, until: 3.65 },
    { t: 3.65, img: 2, cap: '', kata: 'ズズズ', rot: -.030, aps: 2.23, until: 5.15 },
    { t: 5.15, img: 3, cap: '', kata: 'ゴォォ', rot: .028, aps: 2.23, until: 5.95 },
    { t: 5.95, img: 4, cap: '', kata: 'ゴォォ', rot: -.020, aps: 2.23, until: 7.25 },
    { t: 7.25, img: 5, cap: '오버 드라이브!!', kata: '빡!!', rot: .020, aps: 2.23, impact: true, until: LEAF_S1.shoutAt }
  ]
};

function leafS1CineUI(on) {
  try { document.body.classList.toggle('leaf-cine', !!on); } catch (e) {}
}

function leafVoiceOf(b) {
  return (b && b.char && b.char.id === 'zeppeli') ? ZEPVOICE : VOICE;
}

function leafCineNow(B) {
  const C = B && B.leafS1;
  if (!C) return 0;
  const el = Math.max(0, B.now - C.t0);
  const V = leafVoiceOf(C.b);
  const at = V.isPlaying('leaf') ? V.time('leaf') : -1;
  if (at >= 0 && Math.abs(at - el) < 1.6) return at;
  return el;
}

/* 같은 각성에서 두 번째로 쓸 때의 «빠른» 시간표 — 컷신은 건너뛰고 약 0.6초 만에 내리꽂기 (#5648) */
const LEAF_S1_FAST = {
  shoutAt: 0,          /* 컷신 없음 */
  liftAt: .22,         /* 나뭇잎이 곧 모인다 */
  slamAt: .55,         /* 내리꽂기 판정 */
  endAt: 1.05
};

function leafAwS1(B, b) {
  if (!b || b.dead || !B.started || B.over) return false;
  if (B.bd || B.zepS2Cine || B.leafS1) return false;
  const S = GS.S;
  const t = nearestEnemy(B, b, 2200 * S);
  b.vx = 0; b.vy = 0; b.charge = null; b.dash = null; b.bdSeek = null;
  b.castFlash = .6;
  if (t) b.face = Math.atan2(t.y - b.y, t.x - b.x);

  /* 두 번째부터 — 만화 컷신 없이 곧 나뭇잎을 모아 내리꽂는다 (피해 54 · 벽꿍 그대로) */
  if (awkCineDone(b, 'awS1')) {
    try { leafVoiceOf(b).stop('leaf', 60); } catch (e) {}
    /* 죠나단은 두 번째부터 긴 컷신 음원 대신 기술 이름만 부르는 짧은 외침을 튼다 (#6117)
       체페리도 같은 자리에서 자기 목소리(«생명 에네르기의 오버 드라이브!»)를 튼다 (#6190) */
    if (b.char && b.char.id === 'jonathan') { try { VOICE.play('aws1s'); } catch (e) {} }
    else if (b.char && b.char.id === 'zeppeli') { try { ZEPVOICE.play('aws1s'); } catch (e) {} }
    b.invulnT = Math.max(b.invulnT, .55);
    B.leafS1 = { b, tgt: t || null, t0: B.now, phase: 'gather', hit: false, fast: true,
      g0: LEAF_S1_FAST.shoutAt, liftAt: LEAF_S1_FAST.liftAt, slamAt: LEAF_S1_FAST.slamAt, endAt: LEAF_S1_FAST.endAt };
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 3.4, life: .4, dur: .4, color: '#c9f7a2', w: 4 * S });
    addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 2.6, life: .4, dur: .4, color: '#a8f06a' });
    sparks(B, b.x, b.y, 20, '#c9f7a2', 1.6);
    B.flash = Math.max(B.flash, .14); B.flashColor = '#e9ffd0';
    B.shake = Math.max(B.shake, 6 * S);
    SFX.play('hamon');
    say(B, b, (b.char.lines || {}).aws1 || '오버 드라이브!!', { pri: b.isPlayer ? PRI.playerSkill : PRI.aiSkill, dur: 1.1 });
    if (b.isPlayer) callout(B, '생명 파문 오버드라이브', '#c9f7a2', '나뭇잎이 내리꽂힌다!');
    return true;
  }

  markAwkCine(b, 'awS1');
  b.invulnT = Math.max(b.invulnT, 1.2);
  B.leafS1 = { b, tgt: t || null, t0: B.now, phase: 'cine', hit: false };
  B.bubbles.length = 0;
  try {
    if (typeof UI !== 'undefined') {
      if (UI.banner) UI.banner('', 1);
      if (UI.el && UI.el.hint) UI.el.hint.classList.remove('on');
    }
  } catch (e) {}
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 3.4, life: .5, dur: .5, color: '#c9f7a2', w: 4 * S });
  addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 2.6, life: .6, dur: .6, color: '#a8f06a' });
  sparks(B, b.x, b.y, 26, '#c9f7a2', 1.9);
  B.flash = Math.max(B.flash, .2); B.flashColor = '#e9ffd0';
  B.shake = Math.max(B.shake, 8 * S);
  leafVoiceOf(b).play('leaf');        /* 클립 전체 — 컷신 8.10초 + 「오버 드라이브!」 */
  leafS1CineUI(true);
  SFX.play('hamon');
  if (b.isPlayer) callout(B, '생명 파문 오버드라이브', '#c9f7a2', '나뭇잎을 모은다…');
  return true;
}

function updateLeafS1(B, dt) {
  const C = B.leafS1;
  if (!C) return;
  const b = C.b;
  if (!b || b.dead || B.over) { B.leafS1 = null; leafS1CineUI(false); return; }
  const at = leafCineNow(B);
  /* 컷신이 있는 보통 판과, 컷신을 건너뛰는 «빠른» 판의 시간표를 함께 쓴다 (#5648) */
  const shout = C.g0 != null ? C.g0 : LEAF_S1.shoutAt;
  const liftAt = C.liftAt != null ? C.liftAt : LEAF_S1.liftAt;
  const slamAt = C.slamAt != null ? C.slamAt : LEAF_S1.slamAt;
  const endAt = C.endAt != null ? C.endAt : LEAF_S1.endAt;
  if (C.phase === 'cine' && at >= shout) {
    C.phase = 'gather';
    leafS1CineUI(false);
    b.invulnT = Math.max(b.invulnT, .35);
    SFX.play('whirl');
  }
  if (C.phase === 'gather' && at >= liftAt) C.phase = 'lift';
  if (!C.hit && at >= slamAt) { C.hit = true; leafS1Slam(B, C); }
  if (at >= endAt) {
    B.leafS1 = null; leafS1CineUI(false);
    try { leafVoiceOf(b).stop('leaf', 200); } catch (e) {}
  }
}

/* 내리꽂기 — 모인 나뭇잎 더미가 상대를 덮치고, 황금파문 충격파로 멀리 날려 벽꿍 */
function leafS1Slam(B, C) {
  const b = C.b, S = GS.S;
  let t = (C.tgt && !C.tgt.dead) ? C.tgt : nearestEnemy(B, b, 2600 * S);
  if (!t) return;
  const ang = Math.atan2(t.y - b.y, t.x - b.x);
  const cx = t.x, cy = t.y;

  /* 황금빛 초록 충격파 — 세 겹 파문 + 잎사귀 파편 */
  addFx(B, { t: 'leafshock', x: cx, y: cy, r: t.r * 5.2, life: .6, dur: .6 });
  addFx(B, { t: 'ring', x: cx, y: cy, r: t.r * .5, r2: t.r * 7.2, life: .6, dur: .6, color: '#a8f06a', w: 7 * S });
  addFx(B, { t: 'ring', x: cx, y: cy, r: t.r * .3, r2: t.r * 4.4, life: .45, dur: .45, color: '#ffe38a', w: 4 * S });
  addFx(B, { t: 'impact', x: cx, y: cy, r: t.r * 2.6, life: .4, dur: .4, color: '#e9ffd0' });
  sparks(B, cx, cy, 44, '#c9f7a2', 2.6);
  sparks(B, cx, cy, 24, '#ffe38a', 1.9);
  sparks(B, cx, cy, 14, '#8a5a2a', 1.4);        /* 마른 잎 부스러기 */
  for (let i = 0; i < 16; i++) {
    const a = rnd(0, TAU), sp = rnd(160, 420) * S;
    addFx(B, { t: 'leafbit', x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60 * S,
      rot: rnd(0, TAU), spin: rnd(-9, 9), life: rnd(.5, .95), dur: .95,
      color: i % 3 ? '#c9a84a' : '#a8d95e', size: rnd(5, 9) * S });
  }
  B.flash = Math.max(B.flash, .46); B.flashColor = '#e9ffd0';
  B.shake = Math.max(B.shake, 27 * S);
  B.hitStop = Math.max(B.hitStop, .10);
  SFX.play('crunch'); SFX.play('clash');

  dealDamage(B, t, LEAF_S1.dmg, b, { defPierce: .35, stun: 1.25 });
  if (!t.dead) {
    /* 날려 보내기 — 차인 공과 같은 «로켓» 비행으로 벽꿍까지 */
    t.kickFly = Math.max(t.kickFly || 0, .6);
    pushBall(t, Math.cos(ang), Math.sin(ang), LEAF_S1.knock * S);
    t.stun = Math.max(t.stun, 1.2);
    t.knockT = Math.max(t.knockT || 0, 1.2);
    t.knockSpd = Math.max(t.knockSpd || 0, LEAF_S1.knock * S);
  }
  if (B.nums.length < 18) B.nums.push({ x: cx, y: cy - t.r - 12, vx: 0, vy: -64, life: 1, max: 1, text: '생명 파문 오버드라이브!', color: '#c9f7a2', size: 17 });
  if (b.isPlayer) callout(B, '오버 드라이브!!', '#c9f7a2', '나뭇잎이 내리꽂힌다!');
}

/* ============================================================
   디오 각성 1번 — 「얼빠진 놈들!」 → 기화냉동법
   사용자가 보낸 클립(6848, 9.27초)에서 뽑은 네 칸을 음성 시각에 맞춰 꽂는다.
     0.00  디오의 눈 — 「얼빠진 놈들!」               (칸 ①)
     1.25  스피드왜건이 얼어붙은 손을 보고 놀란다       (칸 ②)
     1.90  죠나단과 스피드왜건 — 「이건…」              (칸 ③)
     3.65  얼음이 덮인 팔 — 「얼었어!」                 (칸 ④)
     4.30  컷신을 걷고 상대를 얼려 붙잡는다 (18 피해 · 3초 이동 60% 감소 · 탄환 결장)
     6.55  얼음이 깨지며 한 번 더 (12 피해 · 날려 벽꿍)
     7.95  카메라 복귀
   ============================================================ */
const DIO_AWS1 = {
  panels: [0, 1.25, 1.90, 3.65],
  iceAt: 4.30,          /* 컷신 종료 · 얼음이 덮인다 */
  shatterAt: 6.55,      /* 얼음이 깨진다 */
  endAt: 7.95,          /* 카메라 복귀 */
  radius: 290,          /* 얼음이 덮는 거리 (상대 중심) — 범위 버프: 175 → 290 (약 1.65배) */
  dmg: 18,              /* 얼려 붙잡을 때 피해 */
  shatterDmg: 12,       /* 얼음이 깨질 때 피해 */
  slow: 3,              /* 이동 60% 감소 시간 */
  knock: 1000           /* 깨질 때 날려 보내는 힘 (벽꿍) */
};

const DIO_S1_CUTS = [
  { t: 0.00, img: 0, cap: '얼빠진 놈들!', kata: 'ゴゴゴ', rot: -.040, aps: 2.16, until: 1.25 },
  { t: 1.25, img: 1, cap: '',           kata: 'ドン',  rot: .030, aps: 2.16, until: 1.90 },
  { t: 1.90, img: 2, cap: '이건…',       kata: 'ザワ',  rot: -.028, aps: 2.16, until: 3.65 },
  { t: 3.65, img: 3, cap: '얼었어!',      kata: 'ズドン', rot: .020, aps: 2.16, impact: true, until: DIO_AWS1.iceAt }
];

function dioS1CineUI(on) {
  try { document.body.classList.toggle('dio-s1-cine', !!on); } catch (e) {}
}

function dioS1CineNow(B) {
  const C = B && B.dioS1;
  if (!C) return 0;
  const el = Math.max(0, B.now - C.t0);
  const at = DIOVOICE.isPlaying('aws1') ? DIOVOICE.time('aws1') : -1;
  if (at >= 0 && Math.abs(at - el) < 1.6) return at;
  return el;
}

function dioAwS1(B, b) {
  if (!b || b.dead || !B.started || B.over) return false;
  if (B.bd || B.leafS1 || B.dioS1 || B.zepS2Cine) return false;
  const S = GS.S;
  const t = nearestEnemy(B, b, 2200 * S);
  b.vx = 0; b.vy = 0; b.charge = null; b.dash = null; b.bdSeek = null;
  b.castFlash = .6;
  if (t) b.face = Math.atan2(t.y - b.y, t.x - b.x);

  /* 두 번째부터 — 「얼빠진 놈들!」 컷신 없이 곧 얼리고 깨부순다 (#5648) */
  if (awkCineDone(b, 'awS1')) {
    b.invulnT = Math.max(b.invulnT, .55);
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 3.4, life: .4, dur: .4, color: '#8fd8ff', w: 4 * S });
    addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 2.6, life: .4, dur: .4, color: '#6cc9ff' });
    sparks(B, b.x, b.y, 18, '#cdefff', 1.6);
    B.flash = Math.max(B.flash, .14); B.flashColor = '#bdeaff';
    B.shake = Math.max(B.shake, 6 * S);
    SFX.play('freeze');
    if (b.isPlayer) callout(B, '기화냉동법', '#8fd8ff', '얼었어!');
    /* #6209 — 컷신이 없는 두 번째부터는 «얼었어! 빈약해 빈약해!» 짧은 소리만 */
    DIOVOICE.play('aws1s');
    /* 바로 얼려 붙잡고(18) 0.45초 뒤에 깨부순다(12 + 벽꿍) */
    const C = { b, tgt: t || null, t0: B.now, stage: 3, hit: true, shattered: false, fast: true };
    dioS1Freeze(B, C);
    schedule(B, .45, () => {
      if (B.over || b.dead || C.shattered) return;
      if (!C.caught || !C.caught.length) return;
      C.shattered = true;
      dioS1Shatter(B, C);
    });
    return true;
  }

  markAwkCine(b, 'awS1');
  b.invulnT = Math.max(b.invulnT, 1.2);
  B.dioS1 = { b, tgt: t || null, t0: B.now, stage: -1, hit: false, shattered: false };
  B.bubbles.length = 0;
  try {
    if (typeof UI !== 'undefined') {
      if (UI.banner) UI.banner('', 1);
      if (UI.el && UI.el.hint) UI.el.hint.classList.remove('on');
    }
  } catch (e) {}
  addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 3.4, life: .5, dur: .5, color: '#8fd8ff', w: 4 * S });
  addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 2.6, life: .6, dur: .6, color: '#6cc9ff' });
  sparks(B, b.x, b.y, 22, '#cdefff', 1.8);
  B.flash = Math.max(B.flash, .2); B.flashColor = '#bdeaff';
  B.shake = Math.max(B.shake, 8 * S);
  DIOVOICE.play('aws1');          /* 「얼빠진 놈들!」부터 얼음이 깨질 때까지 한 음원 */
  dioS1CineUI(true);
  SFX.play('freeze');
  if (b.isPlayer) callout(B, '기화냉동법', '#8fd8ff', '얼빠진 놈들!');
  return true;
}

function updateDioS1(B, dt) {
  const C = B.dioS1;
  if (!C) return;
  const b = C.b;
  if (!b || b.dead || B.over) { B.dioS1 = null; dioS1CineUI(false); return; }
  const at = dioS1CineNow(B);
  const st = at >= DIO_AWS1.panels[3] ? 3 : at >= DIO_AWS1.panels[2] ? 2 : at >= DIO_AWS1.panels[1] ? 1 : 0;
  if (st > C.stage) {
    C.stage = st;
    /* 칸이 넘어갈 때 종이가 꽂히는 느낌 */
    B.flash = Math.max(B.flash, .16); B.flashColor = '#cfefff';
    if (st === 3) { B.shake = Math.max(B.shake, 10 * GS.S); SFX.play('hiss'); }
  }
  if (!C.hit && at >= DIO_AWS1.iceAt) { C.hit = true; dioS1Freeze(B, C); }
  if (!C.shattered && at >= DIO_AWS1.shatterAt) { C.shattered = true; dioS1Shatter(B, C); }
  if (at >= DIO_AWS1.endAt) {
    B.dioS1 = null; dioS1CineUI(false);
    /* 「빈약! 빈약! 빈약!」 — 음원 6.96~9.20초. 카메라가 돌아온 7.95초에도 아직 말하는 중이라
       여기서 stop('aws1') 하면 «빈약»이 잘린다(사용자 #4342 "디오 빈약해가 끊겨").
       음원 끝까지 그대로 들려준 뒤에 끈다. */
    const dur = DIOVOICE.duration('aws1') || 0;
    const left = dur > 0 ? dur - at : 0;
    if (left > .04) {
      schedule(B, left + .18, () => { try { DIOVOICE.stop('aws1', .28); } catch (e) {} });
    } else {
      try { DIOVOICE.stop('aws1', .2); } catch (e) {}
    }
  }
}

/* 얼음이 덮인다 — 상대를 중심으로 넓게 얼려 붙잡는다 */
function dioS1Freeze(B, C) {
  const b = C.b, S = GS.S;
  let t = (C.tgt && !C.tgt.dead) ? C.tgt : nearestEnemy(B, b, 2600 * S);
  C.tgt = t || null;
  const R = DIO_AWS1.radius * S;
  const cx = t ? t.x : b.x, cy = t ? t.y : b.y;
  const tr = t ? t.r : b.r * 2;
  /* 결정(얼음 기둥)은 상대를 감싸고, 넓어진 범위는 바닥의 육각 얼음 결장이 보여 준다 */
  const cr = Math.max(tr * 1.35, R * .32);

  addFx(B, { t: 'ice', x: cx, y: cy, r: tr * 1.15, r2: cr, life: 2.4, dur: 2.4, color: '#bdeaff' });
  /* 넓어진 얼음 범위를 그대로 보여 주는 바닥 링 */
  addFx(B, { t: 'ring', x: cx, y: cy, r: tr * .5, r2: R * 1.02, life: .55, dur: .55, color: '#6cc9ff', w: 6 * S });
  addFx(B, { t: 'ring', x: cx, y: cy, r: tr * .3, r2: R * .66, life: .42, dur: .42, color: '#e8faff', w: 3.4 * S });
  addFx(B, { t: 'impact', x: cx, y: cy, r: tr * 2.4, life: .35, dur: .35, color: '#d8f2ff' });
  for (let i = 0; i < 46; i++) {
    const a0 = Math.random() * TAU, rr = Math.sqrt(Math.random()) * R;
    const lf = rnd(1.0, 1.6);
    addFx(B, {
      t: 'snow', x: cx + Math.cos(a0) * rr, y: cy - tr * .4 - rnd(20, 240) * S,
      vy: rnd(100, 200) * S, sway: rnd(.8, 2.1), ph: Math.random() * TAU,
      size: rnd(6, 13) * S, rot: Math.random() * TAU, spin: rnd(-2.4, 2.4),
      life: lf, dur: lf, color: i % 3 ? '#6fd0ff' : '#c8ecff'
    });
  }
  sparks(B, cx, cy, 30, '#cdefff', 2.0);
  B.flash = Math.max(B.flash, .12); B.flashColor = '#8fd8ff';
  B.shake = Math.max(B.shake, 9 * S);
  SFX.play('freeze'); SFX.play('impact');

  /* 범위 안의 적은 모두 얼어붙는다 (예전엔 가장 가까운 한 명만) */
  const caught = B.balls.filter(e => e !== b && !e.dead && e.team !== b.team &&
    dist(e.x, e.y, cx, cy) <= R + e.r);
  C.caught = caught;
  for (const e of caught) {
    dealDamage(B, e, DIO_AWS1.dmg, b, { stun: .6 });
    if (!e.dead) {
      e.slow = { t: DIO_AWS1.slow, mul: .4 };
      e.stun = Math.max(e.stun, .6);
    }
  }
  /* 발밑 냉기 결장 — 범위가 넓어진 만큼 오래 남아 들어오는 탄환을 얼린다 */
  B.iceFields.push({ x: cx, y: cy, r: R * 1.05, t: 2.4, owner: b });
  if (B.nums.length < 18) B.nums.push({ x: cx, y: cy - tr - 12, vx: 0, vy: -60, life: .95, max: .95, text: '기화냉동법!', color: '#8fd8ff', size: 16 });
  if (b.isPlayer) callout(B, '얼었어!', '#8fd8ff', '기화냉동법');
}

/* 얼음이 깨진다 — 두 번째 피해 + 날려 벽꿍 (범위 안에서 얼어붙은 적 모두) */
function dioS1Shatter(B, C) {
  const b = C.b, S = GS.S;
  const list = (C.caught && C.caught.length ? C.caught : [C.tgt]).filter(x => x && !x.dead);
  if (!list.length) return;
  B.flash = Math.max(B.flash, .34); B.flashColor = '#e8faff';
  B.shake = Math.max(B.shake, 24 * S);
  B.hitStop = Math.max(B.hitStop, .08);
  SFX.play('icebreak'); SFX.play('crunch');
  for (const t of list) {
    const tr = t.r;
    const ang = Math.atan2(t.y - b.y, t.x - b.x);
    addFx(B, { t: 'ice', x: t.x, y: t.y, r: tr * 1.25, r2: tr * 1.9, life: .5, dur: .5, color: '#e8faff' });
    addFx(B, { t: 'ring', x: t.x, y: t.y, r: tr * .6, r2: tr * 6.4, life: .55, dur: .55, color: '#9fe0ff', w: 7 * S });
    addFx(B, { t: 'shockwave', x: t.x, y: t.y, r: tr * 7.0, life: .5, dur: .5, color: '#cdefff' });
    sparks(B, t.x, t.y, 40, '#d8f2ff', 2.4);
    sparks(B, t.x, t.y, 22, '#6fd0ff', 1.8);
    for (let i = 0; i < 14; i++) {
      const a = rnd(0, TAU), sp = rnd(200, 520) * S;
      addFx(B, { t: 'spark', x: t.x, y: t.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80 * S,
        life: rnd(.35, .7), dur: .7, color: i % 2 ? '#e8faff' : '#8fd8ff', size: rnd(2.4, 5) * S });
    }
    dealDamage(B, t, DIO_AWS1.shatterDmg, b, { defPierce: .3 });
    if (!t.dead) {
      t.kickFly = Math.max(t.kickFly || 0, .45);
      pushBall(t, Math.cos(ang), Math.sin(ang), DIO_AWS1.knock * S);
      t.stun = Math.max(t.stun, .9);
      t.knockT = Math.max(t.knockT || 0, 1.0);
      t.knockSpd = Math.max(t.knockSpd || 0, DIO_AWS1.knock * S);
    }
  }
  if (b.isPlayer) callout(B, '빈약해, 빈약해!', '#8fd8ff', '얼음이 깨진다');
}

const SKILLS = {
  /* ---------------- JONATHAN ---------------- */
  jonathan: {
    s1(B, b, o) { scarletOverdrive(B, b, o); },
    /* 각성 1번 — 생명 파문 오버드라이브 (나뭇잎 더미 내리꽂기) */
    awS1(B, b) { return leafAwS1(B, b); },
    s2(B, b) {
      if (b.recast) {
        const tgt = markedTarget(B, b);
        if (tgt) { pluckRecast(B, b, tgt); return; }
        b.recast = null;
      }
      pluckCleave(B, b);
    },
    /* S3 — 각성 전 3번 자리 : 선도 파문 오버 드라이브 */
    s3(B, b) { sendoOverdrive(B, b); },
    /* S2 (각성 중) — 터콰이즈 블루 오버 드라이브 : 물 차오름 → 수중 컷신 → 퍼억 → 물 빠짐 */
    awS2(B, b) { return jonathanAwS2(B, b); },
    ult(B, b) { return sunlightOverdrive(B, b); }
  },
  /* ---------------- ZEPPELI ---------------- */
  zeppeli: {
    /* S1 — 파문 커터: 실제 애니 음성(2.75초)에 맞춰 와인 칼날 6자루를 던진다.
       누른 프레임에 "파문 커터!" 외침이 시작되고, 음원의 네 번의 "파우!"
       (버퍼 시각 1.944 · 2.106 · 2.328 · 2.548초)에 앞 세 번은 한 자루씩,
       마지막 "파우!"에서는 세 자루가 부챗살로 한꺼번에 날아간다.
       발사 시각은 updateZepS1 이 음원 위치를 그대로 재서 맞춘다. */
    s1(B, b) {
      const a = aimOf(b), base = Math.atan2(a.y, a.x);
      const S = GS.S, ham = isSpecial(b);
      b.face = base;
      b.castFlash = Math.max(b.castFlash, .34);
      /* 이번 스킬은 누른 순간의 조준 방향으로 — 세 자루가 차례로, 마지막에 세 자루가 한꺼번에 */
      b.zepS1 = { i: 0, el: 0, base, ham, mul: spSkillMul(b) };
      /* "파문 커터!" — 와인을 파문으로 응축하는 물보라 */
      addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * (ham ? 2.6 : 2.1), life: .52, dur: .52, color: ham ? '#ffe38a' : '#f0a8d8' });
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: (ham ? 34 : 26) * S, life: .3, dur: .3, color: ham ? '#ffe38a' : '#f0a8d8', w: 2.6 * S });
      sparks(B, b.x, b.y, ham ? 10 : 6, ham ? '#ffd23f' : '#f0a8d8', 1);
      SFX.play('buff');
      ZEPVOICE.play('s1');                     /* 0ms — 외침부터 바로 */
    },
    /* S2 — 토네이도 오버 드라이브: 실제 애니 음성(1.86초)에 맞춰 돌진한다.
       누른 프레임에 "토네이도 오버 드라이브!" 외침이 시작되고,
       음원의 회오리 소리(버퍼 1.06초)에 황금 회오리를 두르고 돌진을 시작해
       마무리 폭발(버퍼 1.65초)에 상대를 강하게 날린다. */
    s2(B, b) {
      const a = aimOf(b), ang = Math.atan2(a.y, a.x), S = GS.S;
      b.face = ang;
      b.zepS2 = { el: 0, ang, mul: spSkillMul(b), ham: isSpecial(b) };
      /* 외침 — 회오리를 감기 시작하는 파문 */
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 2.2, life: .38, dur: .38, color: '#ffe38a', w: 3 * S });
      addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 2.2, life: .45, dur: .45, color: '#ffb03a' });
      sparks(B, b.x, b.y, 12, '#ffe38a', 1.3);
      SFX.play('whirl');
      ZEPVOICE.play('s2');                     /* 0ms — 외침부터 바로 */
    },
    /* 3번 (각성 전) — 선라이트 옐로우 오버 드라이브 (근거리 방전 + 감전 연결) */
    /* 1:1 3번 — 끌어서 조준했으면(opts.drag) 그 방향으로 고정, 탭이면 가장 가까운 적 (#10223) */
    s3(B, b, opts) {
      const drag = !!(opts && opts.drag && opts.dir && (opts.dir.x || opts.dir.y));
      zeppeliS3(B, b, false, false, drag ? Math.atan2(opts.dir.y, opts.dir.x) : NaN);
    },
    /* 각성 1번 — 생명 파문 오버드라이브 (나뭇잎 더미 내리꽂기) */
    awS1(B, b) { return leafAwS1(B, b); },
    /* S2 (각성 중) — 선도 웨이브 킥 : 전체 클립 컷신 → 발차기 한 방 */
    awS2(B, b) { return zeppeliAwS2(B, b); },
    /* ULT — 선라이트 옐로우 오버드라이브 · 파문 연격: 벽튕김 돌진 → “팍!” 붙잡기 → 연격 → “오버 드라이브!” 폭발 */
    ult(B, b) { return zeppeliUlt(B, b); }
  },
  /* ---------------- SPEEDWAGON ---------------- */
  speedwagon: {
    /* S1 — 톱니 모자 투척. 사용자가 보낸 애니 클립의 소리 네 토막에 대사를 맞춘다 (#5761):
       «읏!»(던지기) → 바람소리(날아가는 중) → 뜯어지는 소리(붙어서 도는 1.9초) → «날이 뼈까지 들어간 소리!»
       소리 진행·끊기는 updateProjs 의 hat 부분이 맡는다(맞는 순간 바람을 끊고 뜯어지는 소리로). */
    s1(B, b) {
      const a = aimOf(b);
      addProj(B, {
        kind: 'hat', x: b.x + a.x * (b.r + 10), y: b.y + a.y * (b.r + 10),
        vx: a.x * 560 * GS.S, vy: a.y * 560 * GS.S, dmg: SW_S1.latch, owner: b,
        color: '#ffcf8a', life: 5.2, r: 15 * GS.S, range: 380 * GS.S, knock: 240,
        phase: 'out', latched: false, ticks: 0,
        aT: 0, aPart: 'throw'        /* 0ms — «읏!» 이 누른 그 프레임에 터진다 */
      });
      try { swCue(B, null, 'throw'); } catch (e) {}
    },
    s2(B, b) {
      healBall(B, b, 100);
      b.buffAtkT = 5; b.buffSpdT = 5;
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: b.r * 3.4, life: .7, dur: .7, color: '#ffcf8a', w: 4 * GS.S });
      B.nums.push({ x: b.x, y: b.y - b.r - 14, vx: 0, vy: -50, life: 1, max: 1, text: '해설 개시!', color: '#ffcf8a', size: 15 });
      /* 사용자가 고른 회복 음성 (#5857) — 합성 힐·버프 소리 대신 이 소리 하나로 낸다.
         3번 소환 음성과 다른 벌(SWHEALVOICE)이라 서로 끊지 않는다. */
      try { SWHEALVOICE.play('heal', 1); } catch (e) {}
    },
    /* 3번 (각성 전) — 오거 스트리트 소환 : 타투 · 아마토 (#5158) */
    s3(B, b) { return speedwagonS3(B, b); },
    /* 각성 1번 — 스피드왜건 재단 : 스피드왜건 둘레 원하는 자리에 세운다 (#6295 · #6810) */
    awS1(B, b, o) { return speedwagonAwS1(B, b, o); },
    /* 각성 2번 — 재단 보급 투하 : 하늘에서 상자가 떨어진다 (#6840) */
    awS2(B, b, o) { return speedwagonAwS2(B, b, o); },
    /* 각성 3번(궁) — «스피드왜건 재단» : 둘레 원하는 자리에 건물을 세운다 (#6295 · #8197) */
    ult(B, b, o) { return speedwagonUltFoundation(B, b, o); }
  },
  /* ---------------- DIRE ---------------- */
  dire: {
    s1(B, b) {
      const t = b.forcedAimT > 0 ? null : nearestEnemy(B, b, 380 * GS.S);
      let ang;
      if (t) ang = Math.atan2(t.y - b.y, t.x - b.x);
      else { const a = aimOf(b); ang = Math.atan2(a.y, a.x); }
      const d = t ? Math.min(dist(b.x, b.y, t.x, t.y) + 60 * GS.S, 420 * GS.S) : 300 * GS.S;
      const dur = .16;
      b.vx = Math.cos(ang) * d / dur; b.vy = Math.sin(ang) * d / dur;
      b.dash = { t: dur, dmg: 26, hit: {}, knock: 640 * GS.S, pierce: .5, invuln: .18, breakGuard: true, bleed: 1 };
      addFx(B, { t: 'cross', x: b.x, y: b.y, ang, len: 150 * GS.S, life: .4, dur: .4, color: '#ff6b7a' });
      SFX.play('slash');
    },
    s2(B, b) {
      const a = aimOf(b);
      addProj(B, {
        kind: 'rose', x: b.x + a.x * (b.r + 8), y: b.y + a.y * (b.r + 8),
        vx: a.x * 520 * GS.S, vy: a.y * 520 * GS.S, dmg: 8, owner: b,
        color: '#ff5d7a', life: 2.4, r: 9 * GS.S, knock: 120
      });
      SFX.play('shoot');
    },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- STRAIZO ---------------- */
  straizo: {
    s1(B, b) {
      for (let i = 0; i < 3; i++) {
        schedule(B, i * .16, () => {
          if (b.dead) return;
          ringHit(B, b, 96 * GS.S, 8, { knock: 420 });
          addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: b.r * 3.6, life: .34, dur: .34, color: '#4fd6c0', w: 5 * GS.S });
          B.shake = Math.max(B.shake, 5 * GS.S);
          SFX.play('zap');
        });
      }
    },
    s2(B, b) {
      const a = aimOf(b), ang = Math.atan2(a.y, a.x), L = 520 * GS.S;
      const px = Math.cos(ang + Math.PI / 2), py = Math.sin(ang + Math.PI / 2);
      [-10, 10].forEach(off => {
        addFx(B, {
          t: 'beam', x: b.x + px * off * GS.S, y: b.y + py * off * GS.S, ang, len: L,
          life: .34, dur: .34, color: '#7ff0dd'
        });
      });
      lineHit(B, b, b.x, b.y, b.x + a.x * L, b.y + a.y * L, 30 * GS.S, 26, { knock: 260, pierce: 1 });
      B.shake = Math.max(B.shake, 11 * GS.S); B.flash = Math.max(B.flash, .18); B.flashColor = '#7ff0dd';
      SFX.play('beam');
    },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- TONPETTY ---------------- */
  tonpetty: {
    s1(B, b) {
      b.reflectT = 1.9;
      addFx(B, { t: 'foresee', x: b.x, y: b.y, r: b.r, life: 2.2, dur: 2.2, color: '#b6d46a' });
      B.nums.push({ x: b.x, y: b.y - b.r - 12, vx: 0, vy: -50, life: .9, max: .9, text: '미래 예지', color: '#d8f09a', size: 15 });
      SFX.play('buff');
    },
    s2(B, b) {
      ringHit(B, b, 158 * GS.S, 15, { knock: 460 });
      healBall(B, b, 14);
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r, r2: 210 * GS.S, life: .5, dur: .5, color: '#b6d46a', w: 6 * GS.S });
      B.shake = Math.max(B.shake, 8 * GS.S);
      SFX.play('hamon');
    },
    ult(B, b) { beatdownUlt(B, b); }
  },

  /* ================= 흡혈귀 · 좀비 ================= */
  /* ---------------- DIO ---------------- */
  dio: {
    /* S1 나이프 투척 — 예전 평타. 나이프 3자루를 부채꼴로 던지고
       던지는 그 프레임에 WRYYYYYY! 가 바로 터진다 (쿨은 외침이 끝날 때까지 2.72초). */
    s1(B, b) {
      const S = GS.S;
      const a = aimOf(b), ang = Math.atan2(a.y, a.x);
      b.m1Step = 0; b.m1T = 0;
      b.face = ang;
      const hx = b.x + a.x * (b.r + 8), hy = b.y + a.y * (b.r + 8);
      [-1, 0, 1].forEach(k => {
        const aa = ang + k * .14;
        addProj(B, {
          kind: 'knife', x: hx, y: hy,
          vx: Math.cos(aa) * 780 * S, vy: Math.sin(aa) * 780 * S,
          dmg: 28, owner: b, color: '#e6eef8', life: 1.05,
          r: 9 * S, pierce: 0, bounces: 0, knock: 130, spin: aa
        });
      });
      addFx(B, { t: 'ring', x: hx, y: hy, r: 3, r2: 22 * S, life: .18, dur: .18, color: '#e6eef8', w: 2.2 * S });
      sparks(B, hx, hy, 6, '#dfe9f5', .85);
      SFX.play('shoot');
      DIOVOICE.play('basic', .95);       /* WRYYYYYY — 누른 그 프레임에 0ms 로 */
    },
    /* ⚡ 각성 1번 기화냉동법 — 「얼빠진 놈들!」 컷신 뒤 얼려 붙잡고, 얼음이 깨진다 */
    awS1(B, b) { return dioAwS1(B, b); },
    /* ⚡ 각성 2번 시생인 소환 — 사용자 요청(#4421). 잭·두비·왕첸을 디오 편으로 불러낸다.
       (공열안자경은 이제 각성 전 2번 자리로 내려갔다) */
    awS2(B, b) { return dioSummonStart(B, b); },
    /* S2 공열안자경 — 사용자 요청(#4407) "디오의 공열안자경을 일반공격 2번에 넣어줘".
       각성 전에는 이 자리가 비어 있었는데, 같은 차징·광선을 기본판 수치로 쓴다. */
    s2(B, b) { return dioS2Start(B, b, false); },
    /* S3 (각성 전 3번) — «WRYYYY!». 사용자 요청(#4793) "무다러쉬 아니고 wryyy고 주먹 없에고
       범위 이것처럼 해서 스쿠나 영역전개 참격마냥 선이 싱싱싱 하는걸로" */
    s3(B, b) { return dioS3Start(B, b); },
    /* ULT 무다무다 러시 — 첫 타격이 들어간 순간부터 소리가 난다 (헛치면 무음) */
    ult(B, b) {
      if (B.bd) return;
      b.silentBdStart = true;              /* 기본 비트다운 시작음을 끄고 러시 음원을 쓴다 */
      b.dioUltPending = true;              /* 명중해야 소리를 켠다 */
      try { beatdownUlt(B, b); } finally { b.silentBdStart = false; }
      /* 잡지 못하고 끝났을 때를 대비한 안전장치 — 1.2초 뒤에는 무장 해제 */
      schedule(B, 1.2, () => { b.dioUltPending = false; });
    }
  },
  /* ---------------- BRUFORD ---------------- */
  bruford: {
    s1(B, b) {
      /* 민준 님이 보낸 영상 소리 — 누르는 그 프레임에 「네놈의 피를 가져가겠다!」부터.
         머리카락이 뻗는 «휘익» 과 3.70초의 «콱» 붙잡는 소리가 음원에 그대로 들어 있다. */
      try { BRUFORDVOICE.play('s1'); } catch (e) {}
      const a = aimOf(b), base = Math.atan2(a.y, a.x), L = 260 * GS.S;
      for (let i = -1; i <= 1; i++) {
        const ang = base + i * .32;
        addFx(B, { t: 'hair', x: b.x, y: b.y, ang, len: L * (i === 0 ? 1.05 : .86), life: .34, dur: .34, color: b.char.color });
        lineHit(B, b, b.x, b.y, b.x + Math.cos(ang) * L, b.y + Math.sin(ang) * L, 13 * GS.S, 10, { pull: 640 * GS.S, noReflect: true });
      }
      B.shake = Math.max(B.shake, 4 * GS.S);
      SFX.play('whip');
    },
    s2(B, b) {
      const t = b.forcedAimT > 0 ? null : nearestEnemy(B, b, 400 * GS.S);
      let ang;
      if (t) ang = Math.atan2(t.y - b.y, t.x - b.x);
      else { const a = aimOf(b); ang = Math.atan2(a.y, a.x); }
      const d = t ? Math.min(dist(b.x, b.y, t.x, t.y) + 50 * GS.S, 380 * GS.S) : 280 * GS.S;
      const dur = .2;
      b.vx = Math.cos(ang) * d / dur; b.vy = Math.sin(ang) * d / dur;
      b.dash = { t: dur, dmg: 22, hit: {}, knock: 560 * GS.S, pierce: .35, bleed: 1 };
      addFx(B, { t: 'bigslash', x: b.x, y: b.y, ang, len: 170 * GS.S, life: .38, dur: .38, color: b.char.color });
      SFX.play('slash');
    },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- TARKUS ---------------- */
  tarkus: {
    s1(B, b) {
      const t = b.forcedAimT > 0 ? null : nearestEnemy(B, b, 430 * GS.S);
      const ang = t ? Math.atan2(t.y - b.y, t.x - b.x) : Math.atan2(b.aim.y, b.aim.x);
      const L = t ? Math.min(dist(b.x, b.y, t.x, t.y), 430 * GS.S) : 300 * GS.S;
      addFx(B, { t: 'chain', x: b.x, y: b.y, ang, len: L, life: .36, dur: .36, color: b.char.color });
      if (t) {
        dealDamage(B, t, 18, b, { stun: 1.3 });
        const n = norm(b.x - t.x, b.y - t.y);
        pushBall(t, n.x, n.y, 980 * GS.S);
        addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r, r2: t.r * 3.2, life: .4, dur: .4, color: b.char.color, w: 4 * GS.S });
      } else {
        lineHit(B, b, b.x, b.y, b.x + Math.cos(ang) * L, b.y + Math.sin(ang) * L, 22 * GS.S, 18, { stun: 1 });
      }
      B.shake = Math.max(B.shake, 10 * GS.S); B.hitStop = Math.max(B.hitStop, .05);
      SFX.play('chain');
    },
    s2(B, b) {
      const n = 190 * GS.S;
      ringHit(B, b, n, 26, { knock: 620 });
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: n * 1.15, life: .5, dur: .5, color: '#ffd7a8', w: 7 * GS.S });
      addFx(B, { t: 'slam', x: b.x, y: b.y, r: b.r, life: .5, dur: .5, color: b.char.color });
      B.shake = Math.max(B.shake, 18 * GS.S); B.hitStop = Math.max(B.hitStop, .07);
      SFX.play('heavy');
    },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- JACK ---------------- */
  jack: {
    s1(B, b) {
      const a = aimOf(b), base = Math.atan2(a.y, a.x);
      for (let i = -2; i <= 2; i++) {
        const ang = base + i * .13;
        addProj(B, {
          kind: 'scalpel', x: b.x + Math.cos(ang) * (b.r + 6), y: b.y + Math.sin(ang) * (b.r + 6),
          vx: Math.cos(ang) * 760 * GS.S, vy: Math.sin(ang) * 760 * GS.S,
          dmg: 7, owner: b, color: '#dbe6f0', life: 1.7, r: 8 * GS.S, pierce: 1, knock: 90
        });
      }
      SFX.play('shoot');
    },
    s2(B, b) {
      const t = b.forcedAimT > 0 ? null : nearestEnemy(B, b, 420 * GS.S);
      let ang;
      if (t) ang = Math.atan2(t.y - b.y, t.x - b.x) + (Math.random() < .5 ? .35 : -.35);
      else { const a = aimOf(b); ang = Math.atan2(a.y, a.x); }
      const d = t ? Math.min(dist(b.x, b.y, t.x, t.y) + 40 * GS.S, 400 * GS.S) : 300 * GS.S;
      const dur = .14;
      b.vx = Math.cos(ang) * d / dur; b.vy = Math.sin(ang) * d / dur;
      b.dash = { t: dur, dmg: 24, hit: {}, knock: 600 * GS.S, pierce: .3, invuln: .16 };
      addFx(B, { t: 'cross', x: b.x, y: b.y, ang, len: 120 * GS.S, life: .35, dur: .35, color: '#e8f2fa' });
      SFX.play('slash');
    },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- WANG CHAN ---------------- */
  wangchan: {
    s1(B, b) {
      const a = aimOf(b);
      addProj(B, {
        kind: 'needle', x: b.x + a.x * (b.r + 6), y: b.y + a.y * (b.r + 6),
        vx: a.x * 660 * GS.S, vy: a.y * 660 * GS.S, dmg: 9, owner: b,
        color: '#7bf5a0', life: 2.2, r: 7.5 * GS.S, poison: { dur: 4, dmg: 3 }, knock: 100
      });
      SFX.play('shoot');
    },
    s2(B, b) {
      for (let i = 0; i < 3; i++) {
        schedule(B, i * .13, () => {
          if (b.dead) return;
          const t = nearestEnemy(B, b, 330 * GS.S);
          if (t) {
            const ang = Math.atan2(t.y - b.y, t.x - b.x);
            b.vx = Math.cos(ang) * 780 * GS.S; b.vy = Math.sin(ang) * 780 * GS.S;
          }
          addFx(B, { t: 'claw', x: b.x, y: b.y, ang: Math.atan2(b.aim.y, b.aim.x), len: 76 * GS.S, life: .3, dur: .3, color: b.char.color });
          ringHit(B, b, 86 * GS.S, 9, { knock: 320 });
          B.shake = Math.max(B.shake, 4 * GS.S);
          SFX.play('slash');
        });
      }
    },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- DOOBIE ---------------- */
  doobie: {
    s1(B, b) {
      const a = aimOf(b), base = Math.atan2(a.y, a.x);
      for (let i = -1; i <= 1; i++) {
        const ang = base + i * .28;
        addProj(B, {
          kind: 'snake', x: b.x + Math.cos(ang) * (b.r + 6), y: b.y + Math.sin(ang) * (b.r + 6),
          vx: Math.cos(ang) * 400 * GS.S, vy: Math.sin(ang) * 400 * GS.S,
          dmg: 8, owner: b, color: '#c06bd8', life: 2.6, r: 10 * GS.S, home: 1.9,
          poison: { dur: 3, dmg: 2 }, knock: 0
        });
      }
      SFX.play('hiss');
    },
    s2(B, b) {
      const a = aimOf(b), ang = Math.atan2(a.y, a.x), L = 320 * GS.S;
      addFx(B, { t: 'hair', x: b.x, y: b.y, ang, len: L, life: .34, dur: .34, color: '#e27ad2', tongue: 1 });
      lineHit(B, b, b.x, b.y, b.x + a.x * L, b.y + a.y * L, 16 * GS.S, 24, { pull: 760 * GS.S });
      B.shake = Math.max(B.shake, 7 * GS.S); B.hitStop = Math.max(B.hitStop, .05);
      SFX.play('whip');
    },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ================= 3 · 4 · 5부 — 스탠드 사수 ================= */
  /* ---------------- 쿠죠 죠타로 ---------------- */
  jotaro: {
    /* S1 오라러쉬 */
    s1(B, b) { standRush(B, b, { reach: 150, dmg: 2.4, hits: 9, gap: .07 }); },
    /* S2 스타 핑거 — 직선 관통 */
    s2(B, b) { starFinger(B, b); },
    /* ULT 스타 플래티나 더 월드 — 시간 정지 2.6초 → 30연격 */
    ult(B, b) {
      if (B.bd) return;
      b.invulnT = Math.max(b.invulnT, 2.7);
      timeStopOn(B, b, 2.6, { name: '스타 플래티나 더 월드', sub: '시간이 멈춘다' });
      say(B, b, '스타 플래티나! 더 월드!', { pri: PRI.ultCry, dur: 2, force: true });
      schedule(B, 2.55, () => {
        if (b.dead || B.over) return;
        beatdownUlt(B, b);
      });
    }
  },
  /* ---------------- DIO (3부) ---------------- */
  dio3: {
    s1(B, b) { standRush(B, b, { reach: 150, dmg: 2.3, hits: 9, gap: .07 }); },
    /* S2 시간정지 · 나이프 부채꼴 — 1초 정지 뒤 나이프 5자루 */
    s2(B, b) {
      const S = GS.S;
      timeStopOn(B, b, 1.0, { name: '더 월드', sub: '시간아 멈춰라!' });
      say(B, b, '더 월드! 시간아 멈춰라!', { pri: PRI.playerSkill, dur: 1.4, force: true });
      schedule(B, .45, () => {
        if (b.dead || B.over) return;
        const t = nearestEnemy(B, b, 760 * S);
        const base = t ? Math.atan2(t.y - b.y, t.x - b.x) : Math.atan2(b.aim.y, b.aim.x);
        for (let i = -2; i <= 2; i++) {
          const aa = base + i * .13;
          addProj(B, {
            kind: 'knife', x: b.x + Math.cos(aa) * (b.r + 8), y: b.y + Math.sin(aa) * (b.r + 8),
            vx: Math.cos(aa) * 820 * S, vy: Math.sin(aa) * 820 * S,
            dmg: 7, owner: b, color: '#e6eef8', life: 1.15, r: 9 * S, knock: 150, spin: aa
          });
        }
        sparks(B, b.x, b.y, 10, '#dfe9f5', 1.2);
        SFX.play('shoot');
      });
    },
    /* ULT 로드롤러다! */
    ult(B, b) { if (B.bd) return; roadRoller(B, b); }
  },
  /* ---------------- 히가시카타 죠스케 ---------------- */
  josuke: {
    s1(B, b) { standRush(B, b, { reach: 150, dmg: 2.5, hits: 9, gap: .07 }); },
    s2(B, b) { bottleSmash(B, b); },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- 죠르노 죠바나 ---------------- */
  giorno: {
    s1(B, b) { standRush(B, b, { reach: 150, dmg: 2.4, hits: 9, gap: .07 }); },
    s2(B, b) { senseBurstPunch(B, b); },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- 4부 쿠죠 죠타로 ---------------- */
  jotaro4: {
    s1(B, b) { standRush(B, b, { reach: 150, dmg: 2.4, hits: 9, gap: .07 }); },
    s2(B, b) { starFinger(B, b); },
    ult(B, b) {
      if (B.bd) return;
      b.invulnT = Math.max(b.invulnT, 2.7);
      timeStopOn(B, b, 2.6, { name: '스타 플래티나 더 월드', sub: '시간이 멈춘다' });
      say(B, b, '스타 플래티나! 더 월드!', { pri: PRI.ultCry, dur: 2, force: true });
      schedule(B, 2.55, () => {
        if (b.dead || B.over) return;
        beatdownUlt(B, b);
      });
    }
  },
  /* ---------------- 5부 쿠죠 죠타로 ---------------- */
  jotaro5: {
    s1(B, b) { standRush(B, b, { reach: 150, dmg: 2.4, hits: 9, gap: .07 }); },
    s2(B, b) { starFinger(B, b); },
    ult(B, b) {
      if (B.bd) return;
      b.invulnT = Math.max(b.invulnT, 2.7);
      timeStopOn(B, b, 2.6, { name: '스타 플래티나 더 월드', sub: '시간이 멈춘다' });
      say(B, b, '스타 플래티나! 더 월드!', { pri: PRI.ultCry, dur: 2, force: true });
      schedule(B, 2.55, () => {
        if (b.dead || B.over) return;
        beatdownUlt(B, b);
      });
    }
  },
  /* ---------------- 6부 쿠죠 죠타로 ---------------- */
  jotaro6: {
    s1(B, b) { standRush(B, b, { reach: 150, dmg: 2.4, hits: 9, gap: .07 }); },
    s2(B, b) { starFinger(B, b); },
    ult(B, b) {
      if (B.bd) return;
      b.invulnT = Math.max(b.invulnT, 2.7);
      timeStopOn(B, b, 2.6, { name: '스타 플래티나 더 월드', sub: '시간이 멈춘다' });
      say(B, b, '스타 플래티나! 더 월드!', { pri: PRI.ultCry, dur: 2, force: true });
      schedule(B, 2.55, () => {
        if (b.dead || B.over) return;
        beatdownUlt(B, b);
      });
    }
  },
  /* ---------------- 6부 DIO ---------------- */
  dio6: {
    s1(B, b) { standRush(B, b, { reach: 150, dmg: 2.3, hits: 9, gap: .07 }); },
    s2(B, b) {
      const S = GS.S;
      timeStopOn(B, b, 1.0, { name: '더 월드', sub: '시간아 멈춰라!' });
      say(B, b, '더 월드! 시간아 멈춰라!', { pri: PRI.playerSkill, dur: 1.4, force: true });
      schedule(B, .45, () => {
        if (b.dead || B.over) return;
        const t = nearestEnemy(B, b, 760 * S);
        const base = t ? Math.atan2(t.y - b.y, t.x - b.x) : Math.atan2(b.aim.y, b.aim.x);
        for (let i = -2; i <= 2; i++) {
          const aa = base + i * .13;
          addProj(B, {
            kind: 'knife', x: b.x + Math.cos(aa) * (b.r + 8), y: b.y + Math.sin(aa) * (b.r + 8),
            vx: Math.cos(aa) * 820 * S, vy: Math.sin(aa) * 820 * S,
            dmg: 7, owner: b, color: '#e6eef8', life: 1.15, r: 9 * S, knock: 150, spin: aa
          });
        }
        sparks(B, b.x, b.y, 10, '#dfe9f5', 1.2);
        SFX.play('shoot');
      });
    },
    ult(B, b) { if (B.bd) return; roadRoller(B, b); }
  },
  /* ---------------- 6부 쿠죠 죠린 (스톤 프리) ---------------- */
  jolyne: {
    /* S1 실 올가미 — 실을 뻗어 묶고 끌어당긴다 */
    s1(B, b) {
      const S = GS.S, a = aimOf(b), ang = Math.atan2(a.y, a.x), L = 340 * S;
      b.face = ang;
      addFx(B, { t: 'hair', x: b.x, y: b.y, ang, len: L, life: .34, dur: .34, color: '#9dff7a' });
      const n = lineHit(B, b, b.x, b.y, b.x + a.x * L, b.y + a.y * L, 20 * S, 16, { pull: 880 });
      addFx(B, { t: 'ring', x: b.x + a.x * L, y: b.y + a.y * L, r: 6 * S, r2: 34 * S, life: .3, dur: .3, color: '#9dff7a', w: 3 * S });
      sparks(B, b.x + a.x * L * .8, b.y + a.y * L * .8, 8, '#d6ffc4', 1.1);
      if (n) { B.hitStop = Math.max(B.hitStop, .04); B.shake = Math.max(B.shake, 6 * S); }
      SFX.play('whip');
    },
    s2(B, b) { standRush(B, b, { reach: 150, dmg: 2.5, hits: 9, gap: .07 }); },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- 2부 죠셉 죠스타 (파문) ---------------- */
  joseph2: {
    /* S1 크랙커 볼리 — 쇠구슬 2발, 벽에 튕긴다 */
    s1(B, b) {
      const S = GS.S, a = aimOf(b), base = Math.atan2(a.y, a.x);
      b.face = base;
      b.castFlash = Math.max(b.castFlash, .2);
      for (let i = 0; i < 2; i++) {
        const aa = base + (i ? .13 : -.05);
        addProj(B, {
          kind: 'clacker', x: b.x + Math.cos(aa) * (b.r + 8), y: b.y + Math.sin(aa) * (b.r + 8),
          vx: Math.cos(aa) * 760 * S, vy: Math.sin(aa) * 760 * S,
          dmg: 14, owner: b, color: '#d8e2ee', life: 2.2, r: 11 * S, bounces: 2, knock: 360, spin: aa
        });
      }
      addFx(B, { t: 'ring', x: b.x + a.x * b.r, y: b.y + a.y * b.r, r: 4 * S, r2: 26 * S, life: .25, dur: .25, color: '#ffe9a8', w: 2.6 * S });
      sparks(B, b.x + a.x * b.r, b.y + a.y * b.r, 6, '#ffe9a8', 1);
      SFX.play('shoot');
    },
    /* S2 토미건 난사 — 탄환 8발 고속 연사 */
    s2(B, b) {
      const S = GS.S, a = aimOf(b), base = Math.atan2(a.y, a.x);
      b.face = base;
      b.castFlash = Math.max(b.castFlash, .24);
      for (let i = 0; i < 8; i++) {
        schedule(B, i * .075, () => {
          if (b.dead || B.over || !B.started) return;
          const aa = base + rnd(-.07, .07);
          addProj(B, {
            kind: 'bullet', x: b.x + Math.cos(aa) * (b.r + 10), y: b.y + Math.sin(aa) * (b.r + 10),
            vx: Math.cos(aa) * 1080 * S, vy: Math.sin(aa) * 1080 * S,
            dmg: 4, owner: b, color: '#ffe38a', life: .85, r: 5 * S, bounces: 0, knock: 70, spin: aa
          });
          addFx(B, { t: 'spark', x: b.x + Math.cos(aa) * (b.r + 4), y: b.y + Math.sin(aa) * (b.r + 4), vx: Math.cos(aa) * 120, vy: Math.sin(aa) * 120, size: 4 * S, life: .12, dur: .12, color: '#ffe9a8' });
          SFX.play('shoot');
        });
      }
      B.shake = Math.max(B.shake, 3 * S);
    },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- 2부 시저 A. 체페리 (샤본 파문) ---------------- */
  caesar: {
    /* S1 샤본 런처 — 파문 비눗방울 5발 부채꼴 + 지속 파문 피해 */
    s1(B, b) {
      const S = GS.S, a = aimOf(b), base = Math.atan2(a.y, a.x);
      b.face = base;
      b.castFlash = Math.max(b.castFlash, .22);
      for (let i = -2; i <= 2; i++) {
        const aa = base + i * .17;
        addProj(B, {
          kind: 'bubble', x: b.x + Math.cos(aa) * (b.r + 10), y: b.y + Math.sin(aa) * (b.r + 10),
          vx: Math.cos(aa) * 430 * S, vy: Math.sin(aa) * 430 * S,
          dmg: 6, owner: b, color: '#c9b4ff', life: 1.9, r: 14 * S, bounces: 0, knock: 80,
          poison: { dur: 3, dmg: 3 }
        });
      }
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .5, r2: b.r * 2.4, life: .35, dur: .35, color: '#d8c4ff', w: 2.8 * S });
      SFX.play('zap');
    },
    /* S2 샤본 커터 — 회전 원반 비눗방울 3개 관통 */
    s2(B, b) {
      const S = GS.S, a = aimOf(b), base = Math.atan2(a.y, a.x);
      b.face = base;
      b.castFlash = Math.max(b.castFlash, .22);
      for (let i = -1; i <= 1; i++) {
        const aa = base + i * .1;
        addProj(B, {
          kind: 'bubblecutter', x: b.x + Math.cos(aa) * (b.r + 12), y: b.y + Math.sin(aa) * (b.r + 12),
          vx: Math.cos(aa) * 820 * S, vy: Math.sin(aa) * 820 * S,
          dmg: 10, owner: b, color: '#e6d8ff', life: 1.05, r: 15 * S, bounces: 0, pierce: 2, knock: 260, spin: aa
        });
      }
      sparks(B, b.x, b.y, 8, '#e6d8ff', 1.1);
      SFX.play('slash');
    },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- 2부 흡혈귀 스트레이초 (#5075) ---------------- */
  straizo2: {
    /* S1 공열안자경 — 눈에서 시공을 가르는 압축 액체 광선 (관통 + 탄 소거) */
    s1(B, b) {
      const S = GS.S, a = aimOf(b), ang = Math.atan2(a.y, a.x), L = 540 * S;
      b.face = ang;
      b.castFlash = Math.max(b.castFlash, .26);
      const px = Math.cos(ang + Math.PI / 2), py = Math.sin(ang + Math.PI / 2);
      [-10, 10].forEach(off => {
        addFx(B, { t: 'beam', x: b.x + px * off * S, y: b.y + py * off * S, ang, len: L,
          life: .36, dur: .36, color: '#ff5d7a' });
      });
      lineHit(B, b, b.x, b.y, b.x + a.x * L, b.y + a.y * L, 26 * S, 26, { knock: 300, pierce: 1 });
      /* 지나간 자리의 탄환을 지운다 */
      B.beamFields.push({ x1: b.x, y1: b.y, x2: b.x + a.x * L, y2: b.y + a.y * L, halfW: 40 * S, t: .2, owner: b });
      B.shake = Math.max(B.shake, 11 * S); B.flash = Math.max(B.flash, .18); B.flashColor = '#ff7a8a';
      sparks(B, b.x + a.x * b.r, b.y + a.y * b.r, 12, '#ffb3c0', 1.3);
      SFX.play('beam'); SFX.play('zap');
    },
    /* S2 수류탄 함정 — 파문을 봉인한 수류탄. 0.85초 뒤 그 자리에서 터진다 */
    s2(B, b) {
      const S = GS.S, a = aimOf(b);
      const t = nearestEnemy(B, b, 620 * S);
      const ang = t ? Math.atan2(t.y - b.y, t.x - b.x) : Math.atan2(a.y, a.x);
      const d = t ? Math.min(dist(b.x, b.y, t.x, t.y), 460 * S) : 320 * S;
      const tx = b.x + Math.cos(ang) * d, ty = b.y + Math.sin(ang) * d;
      b.face = ang;
      b.castFlash = Math.max(b.castFlash, .2);
      /* 날아가는 수류탄 — 던진 방향으로 0.85초 동안 날아가 그 자리에서 터진다 */
      addFx(B, { t: 'spark', x: b.x + Math.cos(ang) * b.r, y: b.y + Math.sin(ang) * b.r,
        vx: (tx - b.x) / .85, vy: (ty - b.y) / .85, size: 13 * S, life: .85, dur: .85, color: '#cfd6e2' });
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .4, r2: b.r * 1.8, life: .26, dur: .26, color: '#ffd76a', w: 2.4 * S });
      SFX.play('shoot');
      schedule(B, .85, () => {
        if (!B.started || B.over || b.dead) return;
        const R = 130 * S;
        addFx(B, { t: 'shockwave', x: tx, y: ty, r: R * 1.15, life: .5, dur: .5, color: '#ff9a3a' });
        addFx(B, { t: 'ring', x: tx, y: ty, r: 8 * S, r2: R * 1.3, life: .45, dur: .45, color: '#ffd76a', w: 6 * S });
        addFx(B, { t: 'impact', x: tx, y: ty, r: R * .5, life: .35, dur: .35, color: '#fff0c0' });
        sparks(B, tx, ty, 26, '#ffb04a', 2);
        B.flash = Math.max(B.flash, .2); B.flashColor = '#ffd28a';
        B.shake = Math.max(B.shake, 12 * S);
        SFX.play('heavy'); SFX.play('clash');
        for (const e of enemiesOf(B, b)) {
          if (e.dead || dist(e.x, e.y, tx, ty) > R + e.r) continue;
          dealDamage(B, e, 24, b, { knock: 640, breakGuard: true });
        }
      });
    },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- 2부 리사리사 (#5075) ---------------- */
  lisalisa: {
    s1(B, b) { hermitWhip(B, b, { dmg: 18, pull: 940, color: '#ff6a9a' }); },
    s2(B, b) { hamonBurst(B, b, { r: 158, dmg: 14, burnDur: 3, burnDmg: 3, color: '#ff8fb0' }); },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- 3부 죠셉 죠스타 (허밋 퍼플) ---------------- */
  joseph3: {
    s1(B, b) { hermitWhip(B, b, { dmg: 16, pull: 900, color: '#b98cff' }); },
    s2(B, b) { hamonBurst(B, b, { r: 158, dmg: 14, burnDur: 3, burnDmg: 3, color: '#b98cff' }); },
    ult(B, b) { beatdownUlt(B, b); }
  },
  /* ---------------- 4부 죠셉 죠스타 (허밋 퍼플) ---------------- */
  joseph4: {
    s1(B, b) { hermitWhip(B, b, { dmg: 15, pull: 880, color: '#c8a86a' }); },
    s2(B, b) { hamonBurst(B, b, { r: 152, dmg: 13, burnDur: 3, burnDmg: 3, color: '#c8a86a' }); },
    ult(B, b) { beatdownUlt(B, b); }
  }
};

/* ============================================================
   연습 더미 모드 — 표적은 절대 죽지 않고, 2.5초 뒤 스스로 회복한다
   ============================================================ */
const DUMMY = {
  regenDelay: 2.5,   // 마지막 피격 후 회복 시작까지
  regenTime: .9,     // 만피까지 차오르는 시간
  homeY: .30,        // 아레나 위쪽 기준 위치 (가로 비율)
  fireGap: 1.8,      // 탄 발사 간격
  projSpeed: 245,    // 아주 느린 시험용 탄
  projDmg: 7
};

function dummyState(B) {
  if (!B.dummyState) B.dummyState = { total: 0, combo: 0, comboMax: 0, lastHitT: -9, lastDmg: 0, fireT: 1.2 };
  return B.dummyState;
}

function updateDummy(B, b, dt) {
  const S = GS.S, bx = B.bounds, st = dummyState(B);
  const bdLocked = !!(B.bd && (b === B.bd.a || b === B.bd.v)) && !(B.bd.launched && b === B.bd.v);
  const mode = B.dummyMode || 'idle';

  /* ---- 자동 회복 (절대 죽지 않는다) ---- */
  if (b.dummyRegenDelay > 0) b.dummyRegenDelay = Math.max(0, b.dummyRegenDelay - dt);
  if (!(b.dummyRegenDelay > 0) && b.hp < b.maxHp) {
    if (!b.dummyHealing) {
      b.dummyHealing = true; b.regenAcc = 0;
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: b.r * 2.9, life: .6, dur: .6, color: '#7bf5a0', w: 3 * S });
      if (B.nums.length < 18) B.nums.push({ x: b.x, y: b.y - b.r - 16 * S, vx: 0, vy: -48, life: .95, max: .95, text: '+회복', color: '#7bf5a0', size: 13 });
    }
    const before = b.hp;
    b.hp = Math.min(b.maxHp, b.hp + (b.maxHp / DUMMY.regenTime) * dt);
    b.regenAcc = (b.regenAcc || 0) + (b.hp - before);
    if (b.regenAcc >= b.maxHp * .22) {
      popDamage(B, b, '+' + Math.round(b.regenAcc), null, 'heal');
      b.regenAcc = 0;
    }
  } else if (b.hp >= b.maxHp) {
    b.dummyHealing = false; b.regenAcc = 0;
  }

  /* ---- 플레이어가 1방에 죽지 않게 (연습 모드) ---- */
  const pl = B.player;
  if (pl && pl !== b && !pl.dead) {
    if (pl.hp <= 1) {
      pl.dummyDownT = (pl.dummyDownT || 0) + dt;
      if (pl.dummyDownT > 1.6) {
        pl.dummyDownT = 0; pl.hp = pl.maxHp;
        addFx(B, { t: 'ring', x: pl.x, y: pl.y, r: pl.r, r2: pl.r * 3, life: .55, dur: .55, color: '#7bf5a0', w: 3.5 * S });
        if (B.nums.length < 18) B.nums.push({ x: pl.x, y: pl.y - pl.r - 14 * S, vx: 0, vy: -50, life: .9, max: .9, text: '체력 회복', color: '#7bf5a0', size: 13 });
      }
    } else pl.dummyDownT = 0;
  }

  if (bdLocked) return;   // 비트다운 연출 중에는 위치·가드를 만지지 않는다

  /* ---- 위치: 맞아서 멀리 밀려나면 중심으로 부드럽게 돌아온다 ---- */
  const hx = bx.x + bx.w * .5, hy = bx.y + bx.h * DUMMY.homeY;
  const dh = Math.hypot(hx - b.x, hy - b.y);
  const flySpd = Math.hypot(b.vx, b.vy);
  if (flySpd > 140 * S) {
    /* 강하게 날아가는 중 — 실제로 밀려나 벽에 박을 수 있게 한다 */
    b.x += b.vx * dt; b.y += b.vy * dt;
    const flyD = (b.kickFly || 0) > 0 ? KICK_FLY.drag : 2.1;
    b.vx *= Math.exp(-flyD * dt); b.vy *= Math.exp(-flyD * dt);
  } else if (dh > 26 * S) {
    const k = Math.min(1, dt * (1.5 + dh / (260 * S)));
    b.x = lerp(b.x, hx, k); b.y = lerp(b.y, hy, k);
    b.vx *= Math.exp(-5 * dt); b.vy *= Math.exp(-5 * dt);
  } else {
    b.vx *= Math.exp(-8 * dt); b.vy *= Math.exp(-8 * dt);
  }
  b.x = clamp(b.x, bx.x + b.r, bx.x + bx.w - b.r);
  b.y = clamp(b.y, bx.y + b.r, bx.y + bx.h - b.r);

  /* ---- 더미도 벽꿍 — 벽에 박히면 추가 타격 ---- */
  if (b.wallSlamCd <= 0 && b.knockT > 0) {
    const need = (b.knockSpd || 0) > 360 * S, lim = 170 * S;
    if (need && b.x <= bx.x + b.r + .6 && b.vx < -lim) wallSlam(B, b, -b.vx, 'l', slamPowOf(b));
    else if (need && b.x >= bx.x + bx.w - b.r - .6 && b.vx > lim) wallSlam(B, b, b.vx, 'r', slamPowOf(b));
    else if (need && b.y <= bx.y + b.r + .6 && b.vy < -lim) wallSlam(B, b, -b.vy, 't', slamPowOf(b));
    else if (need && b.y >= bx.y + bx.h - b.r - .6 && b.vy > lim) wallSlam(B, b, b.vy, 'b', slamPowOf(b));
  }

  /* ---- 모드: 고정 / 가드 / 탄 발사 ---- */
  if (mode === 'guard') {
    if (b.stun > 0) {
      // 가드 브레이크 기절 — 풀릴 때까지 가드를 못 올린다
      if (b.guard) lowerGuard(b);
      b.guardRegenDelay = .2;
    } else {
      b.guardCd = 0; b.guardRegenDelay = 0;
      if (!b.guard) {
        // 기절이 끝나면 게이지를 빠르게 채워 다시 완전한 가드로
        if (b.guardG < GUARD_MAX) b.guardG = Math.min(GUARD_MAX, b.guardG + GUARD_MAX * 2.6 * dt);
        if (b.guardG >= 30 && B.started) raiseGuard(B, b);
      }
    }
  } else if (b.guard) {
    lowerGuard(b);
  }

  if (mode === 'shoot' && B.started && !B.over) {
    st.fireT -= dt;
    if (st.fireT <= 0) {
      st.fireT = DUMMY.fireGap;
      if (pl && !pl.dead) {
        const n = norm(pl.x - b.x, pl.y - b.y);
        addProj(B, {
          kind: 'test', x: b.x + n.x * (b.r + 12 * S), y: b.y + n.y * (b.r + 12 * S),
          vx: n.x * DUMMY.projSpeed * S, vy: n.y * DUMMY.projSpeed * S,
          dmg: DUMMY.projDmg, owner: b, color: '#8fe9ff', life: 4.4, r: 11 * S,
          bounces: 0, pierce: 0, knock: 150
        });
        addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 1.95, life: .3, dur: .3, color: '#8fe9ff', w: 2.5 * S });
        SFX.play('shoot');
      }
    }
  } else if (st.fireT < .6) {
    st.fireT = .6;
  }
}

/* ---------- simulate ---------- */
const ACC = 1560, DRAG = 2.05, MAXV = 760;

function updateBattle(B, dt) {
  B.now += dt;
  /* 🎥 인원이 많아 무대가 화면보다 큰 판 — 내 공을 따라가는 카메라 (#9001) */
  tickCamera(B, dt);
  /* ⚡ 각성 시계 — 등장 컷신·히트스톱·비트다운 등으로 전장이 멈춰도 각성 시간은 흐른다 (#5584) */
  tickAwkClock(B, dt);
  /* 자기 컷신으로 전장이 멈춘 동안에도 그 주인공의 쿨다운은 돈다 (#5648) */
  tickStoppedCasterCds(B, dt);
  /* ⏱ 스피드왜건 군단 분신 수명 — 소환 10초가 지나면 걷힌다 (#9130) */
  tickSwSquadLife(B);
  // 궁극기 음성 동기화 — 히트스톱·컷인 중에도 실제 시간으로 단계를 넘긴다
  updateUltSeq(B);
  // 공열안자경 차징 → 발사 — 음원의 "삐용!" 시각에 맞춰 레이저가 나간다
  updateDioS2(B, dt);
  /* 3번 «WRYYYY!» — 음원에 맞춰 0.078초마다 원 안을 한 번씩 벤다 (넉백 0) */
  updateDioS3(B, dt);
  // 공열안자경 — 나간 레이저가 2.45초 동안 좌우로 «윙~» 쓸며 계속 판정한다
  updateDioBeam(B, dt);
  /* 시생인 소환 — 「괴인 두비」·「왕첸」·「어둠의 잭」이 들리는 그 시각에 하나씩 «똭!» */
  updateDioSummonSeq(B);
  /* 파문 커터 — 음원의 "파우!" 네 번에 맞춰 칼날 여섯 자루가 나간다 (1·1·1·3) */
  updateZepS1(B, dt);
  /* 토네이도 오버 드라이브 — 음원의 회오리 소리 시각에 돌진을 시작한다 */
  updateZepS2(B, dt);
  /* 선라이트 옐로우 오버 드라이브(체페리 3번) — 음원 2.25/2.32/3.45초에 맞춰 내지르기·방전·섬광 */
  updateZepS3(B, dt);
  /* 붙은 파문 전류 — 거리와 상관없이 0.45초마다 감전 피해 */
  updateZepTethers(B, dt);
  /* 선도 파문 오버 드라이브 — 음원 0.30/0.35/3.10초에 맞춰 주먹·팡!!·파문 주먹 */
  updateJonS3(B, dt);
  /* 오거 스트리트 소환 — 클립 박자대로 타투(1.38초) 다음 아마토(3.16초) (#5991) */
  updateSwS3(B, dt);
  /* 스피드왜건 재단 — 솟아오르는 시간 · 맞은 자리의 흔들림 · 반갈죽이 흩어지는 시간 (#6295) */
  updateSwFound(B, dt);
  /* 스피드왜건 각성 2번 — 떨어지는 상자의 낙하·착지·눌려 사라지는 시간 (#6840) */
  updateSwBoxes(B, dt);
  /* 터콰이즈 블루 오버 드라이브 — 물 차오름 → 수중 컷신 → 퍼억 → 물 빠짐 */
  updateJonAwS2(B, dt);
  /* 선도 웨이브 킥(체페리 각성 2번) — 전체 클립 컷신 → 발차기 */
  updateZepAwS2(B, dt);
  /* 생명 파문 오버드라이브(각성 1번 · 죠나단·체페리) — 컷신 → 나뭇잎이 모여 내리꽂기 */
  updateLeafS1(B, dt);
  /* 디오 각성 1번 「얼빠진 놈들!」 — 컷신 → 기화냉동법(얼리기 → 깨기) */
  updateDioS1(B, dt);
  /* ⚡ 각성 컷신 — 만화 칸 + 실제 애니 음성. 연출이 끝날 때까지 전장을 멈춘다
     (그 사이에는 아무도 맞지 않는다 — 각성 시간은 tickAwkClock 이 계속 잰다) */
  if (B.awkCine) {
    updateAwkCine(B, dt);
    updateVisuals(B, dt);
    return;
  }
  /* 연타로 눌렀지만 잠금(컷인·비트다운·디오 3번 러시) 때문에 못 나간 스킬의 남은 시간 */
  for (const b of B.balls) if (b.pendCast) b.pendCast.t -= dt;
  // 만화 컷인 — 연출이 끝날 때까지 전장을 멈춘다
  if (B.cutin) {
    B.cutin.t -= dt;
    updateVisuals(B, dt);
    if (B.cutin.t <= 0) {
      const cu = B.cutin;
      B.cutin = null;
      if (cu.then) cu.then();
    }
    return;
  }
  /* 잠금이 풀렸다 — 예약해 둔 스킬(연타)을 여기서 한 번 발동한다 */
  flushPendCasts(B);
  // countdown (runs on real time, not hitstop)
  if (B.countdown > 0) {
    B.countdown -= dt;
    const c = Math.ceil(B.countdown);
    if (c !== B.lastCount && c > 0) {
      B.lastCount = c;
      SFX.play('count');
    }
    if (B.countdown <= 0 && !B.started) {
      B.started = true;
      UI.banner('파문!', 560);
      SFX.play('go');
      B.shake = Math.max(B.shake, 8 * GS.S);
      sayIntro(B);
    }
  } else {
    B.t += dt;
  }

  // scheduled skill steps
  for (let i = B.timers.length - 1; i >= 0; i--) {
    B.timers[i].t -= dt;
    if (B.timers[i].t <= 0) {
      const fn = B.timers[i].fn;
      B.timers.splice(i, 1);
      try { fn(); } catch (e) {}
    }
  }

  const frozen = B.hitStop > 0;
  if (frozen) B.hitStop -= dt;
  else simulate(B, dt);

  updateVisuals(B, dt);

  if (B.over && !B.shown) {
    B.endDelay -= dt;
    if (B.endDelay <= 0) { B.shown = true; UI.showResult(B); }
  }

  /* 3판 2선승 — 판 사이 멈춤이 끝나면 다음 판을 세팅한다 */
  if (B.roundPause > 0) {
    B.roundPause -= dt;
    if (B.roundPause <= 0) nextRound(B);
  }
}

function updateVisuals(B, dt) {
  B.shake = Math.max(0, B.shake - dt * 46);
  B.flash = Math.max(0, B.flash - dt * 2.4);
  /* ROUND n WIN / LOSE 배너 */
  if (B.roundBanner && B.roundBanner.t > 0) B.roundBanner.t = Math.max(0, B.roundBanner.t - dt);
  /* 콤보 대미지 카드 — 마지막 타격에서 1초가 지나면 사라진다 */
  if (B.comboDmg) {
    const C = B.comboDmg;
    if (C.t > 0) {
      C.t = Math.max(0, C.t - dt);
      if (C.t <= 0) { C.total = 0; C.hits = 0; C.delta = 0; C.targetId = null; }
    }
    C.pop = Math.max(0, C.pop - dt * 4.6);
  }
  /* 스피드왜건 보급 상자의 4갈래 파편 — 중력·바닥 튕김·회전 (#6955) */
  updateSwDebris(B, dt);
  /* 벽꿍 균열 — 서서히 사라진다 */
  if (B.wallCracks && B.wallCracks.length) {
    for (let i = B.wallCracks.length - 1; i >= 0; i--) {
      B.wallCracks[i].life -= dt;
      if (B.wallCracks[i].life <= 0) B.wallCracks.splice(i, 1);
    }
  }
  for (let i = B.fx.length - 1; i >= 0; i--) {
    const f = B.fx[i];
    f.life -= dt;
    if (f.life <= 0) { B.fx.splice(i, 1); continue; }
    if (f.t === 'spark') {
      f.x += f.vx * dt; f.y += f.vy * dt;
      f.vx *= .95; f.vy *= .95;
    } else if (f.t === 'hamonmote') {
      f.x += f.vx * dt; f.y += f.vy * dt;
      f.vx *= .98; f.vy *= .995;
    } else if (f.t === 'leafbit') {
      /* 내리꽂기 — 튀어 오른 나뭇잎 파편 */
      f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt;
      f.vy += 620 * GS.S * dt;
      f.vx *= .985; f.rot = (f.rot || 0) + (f.spin || 0) * dt;
    } else if (f.t === 'petal') {
      /* 장미꽃잎 — 흘러가다 살포시 내려앉는다 (디오 3번 럿시 마지막) */
      f.x += (f.vx || 0) * dt; f.y += (f.vy || 0) * dt;
      f.vy += 210 * GS.S * dt;
      f.vx *= .985; f.vy *= .99;
      f.rot = (f.rot || 0) + (f.spin || 0) * dt;
    } else if (f.t === 'snow') {
      /* 위에서 아래로 내려오며 좌우로 살랑인다 */
      f.y += (f.vy || 0) * dt;
      f.x += Math.sin((f.ph || 0) + B.t * (f.sway || 1)) * 42 * GS.S * dt;
      f.rot = (f.rot || 0) + (f.spin || 0) * dt;
    }
  }
  for (let i = B.nums.length - 1; i >= 0; i--) {
    const n = B.nums[i];
    n.life -= dt; n.x += n.vx * dt; n.y += n.vy * dt; n.vy += 120 * dt;
    if (n.life <= 0) B.nums.splice(i, 1);
  }
  for (let i = B.calls.length - 1; i >= 0; i--) {
    B.calls[i].life -= dt;
    if (B.calls[i].life <= 0) B.calls.splice(i, 1);
  }
  for (let i = B.bubbles.length - 1; i >= 0; i--) {
    const bub = B.bubbles[i];
    bub.life -= dt;
    if (bub.life <= 0) B.bubbles.splice(i, 1);
  }
  for (const b of B.balls) {
    b.hitFlash = Math.max(0, b.hitFlash - dt * 4);
    b.castFlash = Math.max(0, b.castFlash - dt * 4);
    if (b.dead) b.koT += dt;
    if (b.trail.length > 8) b.trail.splice(0, b.trail.length - 8);
  }
}

function simulate(B, dt) {
  const bx = B.bounds;

  /* 수중 파문 컷신 — 물이 다 차고 「퍼억!」이 터지기 전까지 전장을 멈춘다 */
  if (B.jonWater && !B.jonWater.hit && (B.jonWater.phase === 'rise' || B.jonWater.phase === 'cine')) {
    const b = B.jonWater.b;
    if (b && !b.dead) { b.vx = 0; b.vy = 0; b.face = b.face; }
    return;
  }
  /* 선도 웨이브 킥 컷신 — 발차기가 터지기 전까지 전장을 멈춘다 */
  if (B.zepS2Cine && !B.zepS2Cine.hit) {
    const b = B.zepS2Cine.b;
    if (b && !b.dead) { b.vx = 0; b.vy = 0; }
    return;
  }
  /* 각성 1번 컷신 — 「오버 드라이브!」까지 전장을 멈춘다 (그 뒤 나뭇잎 페이즈는 전장이 살아 움직인다) */
  if (B.leafS1 && B.leafS1.phase === 'cine') {
    const b = B.leafS1.b;
    if (b && !b.dead) { b.vx = 0; b.vy = 0; }
    return;
  }

  /* 🗺 맵 전용 이벤트 — 웃는 죠니의 말 · 로한 집 앞의 책 (#7298 · #7313)
     컷신·시간 정지에는 멈춰야 해서, 전장이 멈추는 자리(이 함수 앞의 early return) 뒤에 둔다 */
  updateMapEvents(B, dt);

  /* 시간 정지 — 시간이 흐르는 동안 멈췄던 세계가 다시 움직인다 */
  if (B.ts) {
    B.ts.t -= dt;
    if (B.ts.t <= 0) {
      const o = B.ts.owner;
      B.ts = null;
      if (o && !o.dead) {
        addFx(B, { t: 'ring', x: o.x, y: o.y, r: o.r * .6, r2: Math.max(GS.W, GS.H) * .9, life: .5, dur: .5, color: '#dff4ff', w: 2.4 * GS.S });
        B.shake = Math.max(B.shake, 5 * GS.S);
      }
    }
  }

  if (B.bd) updateBeatdown(B, dt);

  /* 남의 컷신·비트다운이 전장을 멈춰 두었다 — 상대의 «특별» 버프 시간도 재운다 (#5648) */
  const freezeC = awkFreezeCaster(B);

  for (const b of B.balls) {
    if (b.dead) continue;
    /* ORA 맵 — 해양생물은 자기 사냥감만 쫓는다 (플레이어 AI·스킬·가드 계산을 타지 않는다) */
    if (b.isMarine) { updateMarine(B, b, dt); continue; }
    /* 폭주 앰뷸런스도 일반 공의 이동·감쇠·AI를 타지 않는다 — 자기 속도로만 달린다 */
    if (b.isAmbulance) { if (B.amb === b) updateAmbulance(B, dt); continue; }
    /* 재단 판정용 — 이번 스텝에 움직이기 전 자리 (#6810) */
    b.swPrevX = b.x; b.swPrevY = b.y;

    /* 궁 자리·각성 스킬이 도는 동안 — 각성 게이지를 막는 시간을 계속 되살린다 (#5483) */
    b.awNoGainT = Math.max(0, (b.awNoGainT || 0) - dt);
    if (inAwkNoGainSkill(B, b)) markAwkNoGain(b, AWK_NG_TAIL);

    // cooldowns / status — 각성 중에는 쿨다운이 1.5배 빨리 돈다
    const cdk = b.awkT > 0 ? AWK.cdRate : 1;
    for (const k in b.cd) b.cd[k] = Math.max(0, b.cd[k] - dt * cdk);
    b.invulnT = Math.max(0, b.invulnT - dt);
    b.stun = Math.max(0, b.stun - dt);
    /* ❄ 렛 잇 고 — 밟은 눈꽃에 얼어붙은 시간 (#7327) */
    b.freezeT = Math.max(0, (b.freezeT || 0) - dt);
    /* ⚡ 피카츄 레퀴엠 — 감전으로 지직거리는 시간 (#7388) */
    b.shockT = Math.max(0, (b.shockT || 0) - dt);
    /* 🔪 DIO — 출혈 지속 피해 (#7341) */
    if (b.bleed) tickBleed(B, b, dt);
    b.slowT = Math.max(0, b.slowT - dt);
    b.buffAtkT = Math.max(0, b.buffAtkT - dt);
    b.buffSpdT = Math.max(0, b.buffSpdT - dt);
    b.reflectT = Math.max(0, b.reflectT - dt);
    b.reflectCd = Math.max(0, b.reflectCd - dt);
    if (b.m1T > 0) {
      b.m1T = Math.max(0, b.m1T - dt);
      if (b.m1T <= 0) b.m1Step = 0;     // 콤보 입력 창 종료 → 1타로 리셋
    }
    b.spawnT = Math.max(0, b.spawnT - dt);
    if (b.nameT > 0) b.nameT = Math.max(0, b.nameT - dt);
    /* 특별 — 10초 지속 · 쿨다운 (남의 연출이 전장을 멈춘 동안은 상대 쪽 시간이 재워진다) */
    b.specialFlash = Math.max(0, b.specialFlash - dt);
    if (b.specialT > 0 && !(freezeC && freezeC !== b)) {
      const before = b.specialT;
      b.specialT = Math.max(0, b.specialT - dt);
      b.specialMoteT = (b.specialMoteT || 0) - dt;
      if (b.specialMoteT <= 0) {
        b.specialMoteT = .28;
        const a = rnd(0, TAU), rr = b.r * rnd(1.05, 1.5);
        addFx(B, { t: 'hamonmote', x: b.x + Math.cos(a) * rr, y: b.y + Math.sin(a) * rr,
          vx: Math.cos(a) * 20, vy: -40 - rnd(0, 30), life: .55, dur: .55, color: '#ffe9a8' });
      }
      if (b.specialT <= 0 && before > 0) {          // 10초 종료
        addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * 1.1, r2: b.r * 2.8, life: .45, dur: .45, color: '#cbb8de', w: 2.6 * GS.S });
        if (b.isPlayer) {
          if (B.nums.length < 20) B.nums.push({ x: b.x, y: b.y - b.r - 18, vx: 0, vy: -50, life: .9, max: .9, text: '특별 종료', color: '#cbb8de', size: 12 });
          if (b.guard && b.char.id === 'jonathan') lowerGuard(b);
        }
      }
    }
    b.specialCd = Math.max(0, b.specialCd - dt);
    b.guardCd = Math.max(0, b.guardCd - dt);
    b.guardFlash = Math.max(0, b.guardFlash - dt);
    b.guardBrokenT = Math.max(0, b.guardBrokenT - dt);
    b.guardRegenDelay = Math.max(0, b.guardRegenDelay - dt);
    if (b.guard) {
      b.guardT += dt;
      /* 파문 방어 — 죠나단만 가드 게이지가 천천히 줄어든다 (체페리는 평소 방어 그대로) */
      const drainMul = (isSpecial(b) && b.char.id === 'jonathan') ? .45 : 1;
      b.guardG -= GUARD.drain * drainMul * dt;
      if (b.guardG <= 0) {            // 게이지 소진 — 맞지 않아도 가드가 풀린다
        b.guardG = 0; lowerGuard(b);
        b.guardRegenDelay = GUARD.regenDelay;
        b.guardCd = Math.max(b.guardCd, GUARD.exhaustCd);
        B.nums.push({ x: b.x, y: b.y - b.r - 6, vx: 0, vy: -55, life: .8, max: .8, text: '가드 소진', color: '#cbb8de', size: 12 });
      }
    } else if (b.guardCd <= 0 && b.guardRegenDelay <= 0) {
      b.guardG = Math.min(GUARD_MAX, b.guardG + GUARD.regen * dt);
    }
    b.tapCd = Math.max(0, (b.tapCd || 0) - dt);
    b.wallSlamCd = Math.max(0, (b.wallSlamCd || 0) - dt);
    b.knockT = Math.max(0, (b.knockT || 0) - dt);
    b.kickFly = Math.max(0, (b.kickFly || 0) - dt);
    if (b.kickFly <= 0) b.kickFlyPow = null;   /* 살살 벽꿍 배율은 비행이 끝나면 같이 지운다 */
    b.forcedAimT = Math.max(0, (b.forcedAimT || 0) - dt);
    b.atkAnimT = Math.max(0, (b.atkAnimT || 0) - dt);
    b.squash = lerp(b.squash, 0, Math.min(1, dt * 9));

    /* 😭 훌륭한 경치 — 거대 죠셉은 AI·기술 없이 제 돌진만 한다 (#7460) */
    if (b.isViewJos) { viewJosControl(B, b, dt); continue; }

    /* ---- 각성 오라 ----
       각성 시간(b.awkT)은 여기서 줄이지 않는다 — 전장이 멈추는 연출(컷신·비트다운·
       각성 스킬)에서도 시간이 흘러야 하므로 updateBattle 의 tickAwkClock 이 맡는다 (#5584) */
    if (b.awkT > 0) {
      b.awkMoteT = (b.awkMoteT || 0) - dt;
      if (b.awkMoteT <= 0) {
        b.awkMoteT = .11;
        const aa = rnd(0, TAU), rr = b.r * rnd(1.15, 1.95);
        addFx(B, { t: 'hamonmote', x: b.x + Math.cos(aa) * rr, y: b.y + Math.sin(aa) * rr,
          vx: Math.cos(aa) * 18, vy: -46 - rnd(0, 26), life: .5, dur: .5, color: '#d9b3ff' });
      }
    }

    /* 시간 정지 중 — 주인공이 아닌 공은 그 자리에 굳는다 (맞을 수는 있다) */
    if (B.ts && b !== B.ts.owner) {
      b.vx = 0; b.vy = 0; b.move.x = 0; b.move.y = 0;
      continue;
    }

    // ---- 파문 호흡 / 충전 / 결계 (죠나단) ----
    if (isHamon(b)) {
      b.hamonIdle += dt;
      if (b.hamonIdle > HAMON.idleDelay && b.hamon < HAMON.max) b.hamon = Math.max(0, b.hamon - HAMON.decay * dt);
      b.empower = Math.max(0, b.empower - dt);
      b.hamonReadyT = Math.max(0, b.hamonReadyT - dt);
      updateHamonCharge(B, b, dt);
      updateScarletDomain(B, b, dt);
      if (b.dead) continue;
    }
    // ---- 검기 표식 ----
    if (b.swordMark) {
      b.swordMark.t -= dt;
      if (b.swordMark.t <= 0) b.swordMark = null;
    }

    if (b.dot) {
      b.dot.t -= dt; b.dot.tick -= dt;
      if (b.dot.tick <= 0) {
        const burnFx = !!b.dot.burn;
        const dotDmg = b.dot.dmg, dotSrc = b.dot.src;
        b.dot.tick += .6;
        /* 이 피해로 적이 죽으면 killBall 이 b.dot 을 null 로 지운다 —
           그 뒤에 b.dot.burn 을 읽어 TypeError 가 나고, 그 프레임의 simulate 가
           통째로 중단됐다(그래서 판이 순간순간 멈추고 적이 쌓였다 · #8764). */
        dealDamage(B, b, dotDmg, dotSrc, { raw: true, silent: true, ignoreGuard: true, noHamon: true });
        if (burnFx) sparks(B, b.x, b.y, 2, '#ff8a3a', .7);
        if (b.dead) continue;
      }
      if (b.dot && b.dot.t <= 0) b.dot = null;
    }

    /* ---- 체페리 토네이도 오버 드라이브 ---- */
    if (b.tornado) {
      updateTornado(B, b, dt);
      if (b.dead) continue;
    }

    /* 🦇 뱀서류 — 적 시생인은 전용 이동·접촉 피해만 한다 (AI·가드·스킬·벽꿍 계산을 타지 않는다) */
    if (b.vsFoe) {
      if (typeof VSURV !== 'undefined') VSURV.foeStep(B, b, dt);
      continue;
    }

    // ---- 연습 더미 ----
    if (b.isDummy) {
      updateDummy(B, b, dt);
      continue;
    }

    // 비트다운 돌진 (궁극기 발동 직후 잡기)
    if (b.bdSeek) {
      updateSeek(B, b, dt);
      if (b.bdSeek) {
        b.x += b.vx * dt; b.y += b.vy * dt;
        b.x = clamp(b.x, bx.x + b.r, bx.x + bx.w - b.r);
        b.y = clamp(b.y, bx.y + b.r, bx.y + bx.h - b.r);
      }
      continue;
    }

    // 궁극기 충전(0~1.9초) 중에는 제자리에 못 박힌다 (조준은 계속 바꿀 수 있다)
    // 마무리 일격으로 날아가는 피해자는 벽까지 날아갈 수 있게 풀어 준다 (벽꿍 연결)
    const flyOut = !!(B.bd && B.bd.launched && b === B.bd.v);
    const bdLocked = ((B.bd && (b === B.bd.a || b === B.bd.v)) && !flyOut) || !!b.ultWind || !!b.dioS3Root;

    // aim + control
    updateAim(B, b, dt);
    if (bdLocked) { b.move.x = 0; b.move.y = 0; }
    else if (!B.started) { b.move.x = 0; b.move.y = 0; }
    else if (b.stun > 0) { b.move.x = 0; b.move.y = 0; b.swDash = false; }
    else if (b.isPlayer && !GS.auto) {
      b.move.x = INPUT.x; b.move.y = INPUT.y;
    } else if (b.netCtl) {
      /* 온라인 — 게스트가 보낸 이동 입력 (호스트가 물리·판정을 담당) */
      b.move.x = b.netCtl.x; b.move.y = b.netCtl.y;
    } else if (b.isSummon) {
      /* 디오의 시생인 — 일반 AI 대신 전용 동작(접근 · 360° 나이프 · 독사 · 힐) */
      summonControl(B, b, dt);
    } else if (b.vsAlly && typeof VSURV !== 'undefined') {
      /* 🦇 뱀서류 — AI 동료의 이동 (물리·벽·연출은 엔진 그대로) */
      VSURV.allyThink(B, b, dt);
    } else {
      aiControl(B, b, dt);
    }

    // look direction
    if (Math.abs(b.move.x) + Math.abs(b.move.y) > .25) b.face = Math.atan2(b.move.y, b.move.x);

    // ---- 가드 입력 ----
    const wantGuard = (b.isPlayer && !GS.auto) ? (!!INPUT.guard && !b.charge)
      : (b.netCtl ? (!!b.netCtl.guard && !b.charge) : !!b.ai.guardWant);
    if (B.started && !bdLocked && !b.bdSeek && b.stun <= 0 && wantGuard) {
      if (!b.guard) raiseGuard(B, b);
    } else if (b.guard) {
      lowerGuard(b);
    }

    if (bdLocked) { b.vx = 0; b.vy = 0; }

    const px = b.x, py = b.y;
    const spdMul = b.spdMul * (b.slowT > 0 ? .55 : 1) * (b.buffSpdT > 0 ? 1.22 : 1) * (b.awkT > 0 ? AWK.spd : 1) * (b.guard ? GUARD.speed : 1) * (b.charge ? .34 : 1);
    /* 소환수의 «정해진 시각에 닿는» 돌진(swDash)은 가속 램프를 기다리지 않고 속도를 직접 준다 (#6023) */
    if (!b.dash && !b.swDash) {
      b.vx += b.move.x * ACC * GS.S * spdMul * dt;
      b.vy += b.move.y * ACC * GS.S * spdMul * dt;
      /* 차여서 날아가는 중(KICK_FLY)에는 상한을 풀고 감쇠를 약하게 — 벽까지 실제로 날아간다 */
      const rocket = (b.kickFly || 0) > 0;
      const damp = Math.exp(-(rocket ? KICK_FLY.drag : DRAG) * dt);
      b.vx *= damp; b.vy *= damp;
      const sp = Math.hypot(b.vx, b.vy), mx = (rocket ? KICK_FLY.max : MAXV) * GS.S * spdMul;
      if (sp > mx) { b.vx *= mx / sp; b.vy *= mx / sp; }
    }

    b.x += b.vx * dt; b.y += b.vy * dt;
    /* 로켓 비행 잔상 — 금빛 궤적이 남아 날아가는 속도가 보이게 */
    if ((b.kickFly || 0) > 0 && Math.hypot(b.vx, b.vy) > 420 * GS.S) {
      addFx(B, { t: 'trail', x: b.x, y: b.y, r: b.r * 1.02, life: .3, dur: .3, color: '#ffe38a' });
    }

    // dash trail + hit
    if (b.dash) {
      b.dash.t -= dt;
      dashCheck(B, b, px, py);
      addFx(B, { t: 'trail', x: b.x, y: b.y, r: b.r * .9, life: .22, dur: .22, color: b.char.color });
      if (b.dash && b.dash.t <= 0) b.dash = null;
    }

    // sword orbit
    if (b.orbit) {
      b.orbit.t -= dt;
      b.orbit.a += dt * 9.5;
      if (b.orbit.t <= 0) b.orbit = null;
      else {
        const ox = b.x + Math.cos(b.orbit.a) * b.orbit.r;
        const oy = b.y + Math.sin(b.orbit.a) * b.orbit.r;
        for (const t of enemiesOf(B, b)) {
          if (dist(ox, oy, t.x, t.y) < t.r + 16 * GS.S) {
            const key = t.id;
            if ((b.orbit.hit[key] || 0) > B.t) continue;
            b.orbit.hit[key] = B.t + .45;
            dealDamage(B, t, b.orbit.dmg, b, { knock: 260 });
            pushBall(t, norm(t.x - b.x, t.y - b.y).x, norm(t.x - b.x, t.y - b.y).y, 260 * GS.S);
            B.hitStop = Math.max(B.hitStop, .03);
            SFX.play('slash');
          }
        }
      }
    }

    // walls — 돌진 중에는 속도를 잃지 않고 그대로 반사(조준 미리보기의 벽튕김과 같은 궤적)
    const r = b.r, wallK = b.dash ? 1 : ((b.kickFly || 0) > 0 ? 1 - KICK_FLY.rebound : .88);
    if (b.x - r < bx.x) { b.x = bx.x + r; if (b.vx < 0) { wallBounce(B, b, -b.vx, 'l'); b.vx = -b.vx * wallK; } }
    if (b.x + r > bx.x + bx.w) { b.x = bx.x + bx.w - r; if (b.vx > 0) { wallBounce(B, b, b.vx, 'r'); b.vx = -b.vx * wallK; } }
    if (b.y - r < bx.y) { b.y = bx.y + r; if (b.vy < 0) { wallBounce(B, b, -b.vy, 't'); b.vy = -b.vy * wallK; } }
    if (b.y + r > bx.y + bx.h) { b.y = bx.y + bx.h - r; if (b.vy > 0) { wallBounce(B, b, b.vy, 'b'); b.vy = -b.vy * wallK; } }
    /* 벽꿍 후잔 — 벽에 박힌 공은 잠깐 힘없이 떨어진다 */
    if (b.slamDampT > 0) { b.slamDampT = Math.max(0, b.slamDampT - dt); b.vx *= .5; b.vy *= .5; }

    // lean / roll
    const vxN = clamp(b.vx / (900 * GS.S), -1, 1);
    b.lean = lerp(b.lean, vxN * .26, Math.min(1, dt * 8));

    // trail
    if (Math.hypot(b.vx, b.vy) > 300 * GS.S && Math.random() < .4) {
      b.trail.push({ x: b.x, y: b.y, r: b.r * .82, life: .3 });
    }
    for (let i = b.trail.length - 1; i >= 0; i--) {
      b.trail[i].life -= dt;
      if (b.trail[i].life <= 0) b.trail.splice(i, 1);
    }
  }

  // ball-ball
  collideBalls(B);

  if (!B.ts) updateProjs(B, dt);

  /* 스피드왜건 재단 — 움직이지 않는 건물과 공의 충돌 판정 (#6295) */
  collideSwFound(B);

  // dead balls stay (faded) so the result screen can rank everyone
}

/* ================= 벽꿍 — 벽에 박히는 타격 연출 =================
   강하게 날아간 공이 아레나 벽에 부딪히면 추가 피해 + 균열 + 파편 */
const WALLSLAM = {
  minSpeed: 540,   // 이 속도(×S) 이상으로 박혀야 벽꿍
  cd: .4,          // 한 비행에서 중복 판정 방지
  dmg: 8,          // 기본 추가 피해 8~12
  crackLife: 7.0,  // 균열이 남아 있는 시간
  maxCracks: 14    // 동시에 남는 균열 수 상한 (아레나가 지저분해지지 않게)
};

/* ================= 공-공 충돌 =================
   예전에는 B.balls 를 그대로 «모든 쌍» 으로 돌렸다 (O(N²)). 대전 모드에서는 공이
   서너 개라 문제가 없었지만, 뱀서류는 30웨이브에 130~300 마리가 한 판에 산다 —
   300² ≈ 45,000 쌍을 매 프레임 재다가 폰이 멈췄다 (#11512).
   → 뱀서류에서 공이 많을 때만 «공간 격자» 로 이웃 칸끼리만 본다.
     칸 크기 = 가장 큰 공의 지름이라, 겹칠 수 있는 두 공은 반드시 이웃 칸(3×3)에 있다. */
let _gridBins = null;
function collideBalls(B) {
  const balls = B.balls, n = balls.length;
  if (B.mode !== 'survive' || n <= 40) {
    for (let i = 0; i < n; i++) {
      const a = balls[i];
      if (a.dead) continue;
      for (let j = i + 1; j < n; j++) {
        const c = balls[j];
        if (c.dead) continue;
        ballCollide(B, a, c);
      }
    }
    return;
  }
  let maxR = 0;
  for (const b of balls) if (!b.dead && b.r > maxR) maxR = b.r;
  const cell = Math.max(48, maxR * 2 + 8);
  const grid = new Map();
  for (const b of balls) {
    if (b.dead) continue;
    if (!isFinite(b.x) || !isFinite(b.y)) continue;
    const key = (Math.floor(b.x / cell) + 4096) * 8192 + (Math.floor(b.y / cell) + 4096);
    let arr = grid.get(key);
    if (!arr) { arr = []; grid.set(key, arr); }
    arr.push(b);
  }
  for (const arr of grid.values()) {
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        if (arr[i].id < arr[j].id) ballCollide(B, arr[i], arr[j]);
        else ballCollide(B, arr[j], arr[i]);
      }
    }
  }
  /* 이웃 칸 — 오른쪽·아래·대각선 네 칸만 (한 쌍을 두 번 안 보게) */
  const NEI = [[1, 0], [-1, 1], [0, 1], [1, 1]];
  for (const [key, arr] of grid) {
    const cx = Math.floor(key / 8192) - 4096, cy = (key % 8192) - 4096;
    for (const d of NEI) {
      const k2 = (cx + d[0] + 4096) * 8192 + (cy + d[1] + 4096);
      const other = grid.get(k2);
      if (!other) continue;
      for (const a of arr) {
        for (const c of other) {
          if (a.id < c.id) ballCollide(B, a, c);
          else ballCollide(B, c, a);
        }
      }
    }
  }
}

function wallSlam(B, b, speed, side, pow) {
  const S = GS.S, bx = B.bounds;
  pow = pow || 1;
  b.wallSlamCd = WALLSLAM.cd;
  b.knockT = 0;            // 한 번의 넉백으로 두 번 박히지 않게
  b.lastHitT = -9;
  const px = side === 'l' ? bx.x + 5 : side === 'r' ? bx.x + bx.w - 5 : b.x;
  const py = side === 't' ? bx.y + 5 : side === 'b' ? bx.y + bx.h - 5 : b.y;
  const k = clamp(((b.knockSpd || 0) / (620 * S) - 1) / 1.4, 0, 1);
  const dmg = Math.round((WALLSLAM.dmg + Math.round(k * 4)) * pow);   // 8 ~ 12 (선도 웨이브 킥은 2.1배)

  dealDamage(B, b, dmg, b.lastHitBy || null, { raw: true, silent: true, bd: true, tag: 'wall' });
  b.stun = Math.max(b.stun, .5 * pow);
  b.slamDampT = .3;
  B.hitStop = Math.max(B.hitStop, .085 + .035 * (pow - 1));
  B.shake = Math.max(B.shake, 26 * S * Math.min(pow, 1.7));
  B.flash = Math.max(B.flash, .12); B.flashColor = '#fff2cf';

  /* 충격 + 돌가루/파편 */
  addFx(B, { t: 'ring', x: px, y: py, r: 6 * S, r2: 62 * S, life: .42, dur: .42, color: '#ffe9a8', w: 4 * S });
  addFx(B, { t: 'impact', x: px, y: py, r: 26 * S, life: .34, dur: .34, color: '#ffd77a' });
  sparks(B, px, py, Math.round(16 * pow), '#ffe9a8', 1.7);
  sparks(B, px, py, Math.round(14 * pow), '#cfc6b8', 1.4);      // 콘크리트 가루
  sparks(B, px, py, Math.round(9 * pow), '#8f8578', 1.15);
  sparks(B, px, py, Math.round(7 * pow), '#ffffff', 1.1);
  addWallCrack(B, px, py, side, clamp(speed / (760 * S), .95, 1.7 * pow));

  if (B.nums.length < 16) B.nums.push({ x: px, y: py - 12 * S, vx: 0, vy: -74, life: .95, max: .95, text: '벽꿍!', color: '#ffd23f', size: 18 });
  callout(B, (b.id % 2) ? 'ドン!' : '벽꿍!', '#ffd23f', 'WALL SLAM');
  SFX.play('crunch');
  WALLVOICE.play('crash');       /* 철벽에 박히는 소리 (사용자가 보낸 음원) */
}

/* 균열 모양을 미리 만들어 두고 서서히 지운다 */
function addWallCrack(B, x, y, side, scale) {
  if (!B.wallCracks) B.wallCracks = [];
  let seed = (Math.random() * 1e9) | 0;
  const rr = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const inward = side === 'l' ? 0 : side === 'r' ? Math.PI : side === 't' ? Math.PI / 2 : -Math.PI / 2;
  const arms = [];
  const n = 4 + Math.floor(rr() * 3);
  for (let i = 0; i < n; i++) {
    let ang = inward + (rr() - .5) * 2.0;
    let px = 0, py = 0;
    const len = (16 + rr() * 26) * scale;
    const pts = [];
    for (let s = 0; s < 3; s++) {
      ang += (rr() - .5) * .85;
      const seg = len * (.42 + rr() * .52);
      px += Math.cos(ang) * seg; py += Math.sin(ang) * seg;
      pts.push([px, py]);
    }
    arms.push(pts);
  }
  const chips = [];
  for (let i = 0; i < 5; i++) {
    const a = rr() * TAU, d = (6 + rr() * 16) * scale;
    chips.push([Math.cos(a) * d, Math.sin(a) * d, (1.6 + rr() * 2.6) * scale]);
  }
  B.wallCracks.push({ x, y, side, arms, chips, scale, life: WALLSLAM.crackLife, max: WALLSLAM.crackLife });
  while (B.wallCracks.length > WALLSLAM.maxCracks) B.wallCracks.shift();
}

function wallBounce(B, b, speed, side) {
  if (speed > 170 * GS.S) {
    SFX.play('wall');
    sparks(B, b.x, b.y, 4, '#ffffff', .7);
    b.squash = Math.min(b.squash, .1);
  }
  /* 벽꿍 — 방금 강하게 얻어맞고 날아와 벽에 박으면 추가 타격 */
  if (!b.dash && !b.dead && b.wallSlamCd <= 0 && b.knockT > 0 &&
      (b.knockSpd || 0) > 360 * GS.S && speed > 170 * GS.S) {
    wallSlam(B, b, speed, side, slamPowOf(b));
  }
  // 선라이트 옐로우 오버드라이브 — 벽에 튕겨도 돌진은 이어진다 (브롤스타즈 대릴 슈퍼식 벽튕김).
  // 실제 궤적이 드래그 미리보기의 반사 경로와 같아지도록 여기서 돌진을 취소하지 않는다.
  if (b.dash && b.dash.hamonStage) {
    const stage = b.dash.hamonStage, cfg = HAMON_S1.s[stage];
    b.dash.bounce = (b.dash.bounce || 0) + 1;
    if (speed > 150 * GS.S) {
      sparks(B, b.x, b.y, 12 + stage * 4, '#ffe38a', 1.3 + stage * .25);
      sparks(B, b.x, b.y, 6, '#ff7a3a', 1.05);
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * (2.3 + stage * .35), life: .4, dur: .4, color: '#ffe38a', w: 3 * GS.S });
      B.shake = Math.max(B.shake, (5 + stage * 2) * GS.S);
      SFX.play('bounce');
      // 3단계는 첫 벽튕김에 황금 충격파 — 튕긴 뒤에도 돌진은 계속된다
      if (stage >= 3 && !b.dash.wallShock) {
        b.dash.wallShock = true;
        hamonShockwave(B, b, b.x, b.y, (cfg.shockR || 100) * GS.S, cfg.shock || 12, 320 + stage * 180, '#ffb03a', null);
      }
    }
    return;
  }
}

function dashCheck(B, b, px, py) {
  const dcfg = b.dash;
  for (const t of enemiesOf(B, b)) {
    if (dcfg.hit[t.id]) continue;
    const d = distToSegment(t.x, t.y, px, py, b.x, b.y);
    /* ULT 돌진은 판정을 공처럼 꼭 맞추지 않아도 된다 — 살짝 스치기만 해도 잡는다 */
    const graze = dcfg.ult ? 6 * GS.S : 0;
    if (d < t.r + b.r * .92 + graze) {
      dcfg.hit[t.id] = 1;
      if (t.reflectT > 0) { foresightCounter(B, t, b, norm(b.x - t.x, b.y - t.y).x, norm(b.x - t.x, b.y - t.y).y); continue; }
      /* 선라이트 옐로우 오버드라이브(체페리) — 닿으면 붙잡고 연격 */
      if (dcfg.zeppUlt) {
        if (zeppLatch(B, b, t)) return;
        continue;
      }
      /* 선라이트 옐로우 오버드라이브 — 닿으면 붙잡고 연격으로 넘어간다 */
      if (dcfg.ult) {
        if (ultLatchContact(B, b, t)) return;   // 붙잡았다 — 돌진 끝
        continue;                               // 예지 반격/다른 연출 중 — 돌진은 계속
      }
      if (dcfg.hamonStage) {
        const hn = norm(t.x - b.x, t.y - b.y);
        hamonImpact(B, b, t, hn.x, hn.y, dcfg.hamonStage);
        continue;
      }
      dealDamage(B, t, dcfg.dmg, b, { defPierce: dcfg.pierce || 0, breakGuard: !!dcfg.breakGuard });
      const n = norm(t.x - b.x, t.y - b.y);
      pushBall(t, n.x, n.y, (dcfg.knock || 480 * GS.S));
      B.hitStop = Math.max(B.hitStop, .07);
      B.shake = Math.max(B.shake, 11 * GS.S);
      addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .5, r2: t.r * 3.4, life: .4, dur: .4, color: b.char.color, w: 4 * GS.S });
      SFX.play('heavy');
    }
  }
}

/* ============================================================
   원거리 대응 — 기화냉동법(냉기 결장) · 공열안자경(광선 소거)
     B.iceFields  : 잠시 남는 냉기 결장. 안에 들어온 적 탄환을 얼려 멈춘다
     B.beamFields : 레이저 경로. 지나가는 적 탄환·원거리 무기를 태워 없앤다
   ============================================================ */
function freezeProj(B, p) {
  if (!p || p.frozen) return;
  const S = GS.S;
  p.frozen = true;
  p.frozenT = 2.2;                 /* 2.2초 얼어붙은 뒤 깨져 사라진다 */
  p.vx = 0; p.vy = 0;
  addFx(B, { t: 'ice', x: p.x, y: p.y, r: p.r * 1.2, r2: p.r * 1.6, life: .8, dur: .8, color: '#bdeaff' });
  addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r, r2: p.r * 3.4, life: .45, dur: .45, color: '#8fe4ff', w: 2.4 * S });
  sparks(B, p.x, p.y, 6, '#dff6ff', .9);
  SFX.play('icebreak');
}

function shatterProj(B, p) {
  const S = GS.S;
  sparks(B, p.x, p.y, 10, '#cdefff', 1.1);
  addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r, r2: p.r * 3.2, life: .3, dur: .3, color: '#9fe8ff', w: 2 * S });
  addFx(B, { t: 'ice', x: p.x, y: p.y, r: p.r * 1.4, r2: p.r * 1.9, life: .38, dur: .38, color: '#e6fbff' });
  SFX.play('icebreak');
}

function eraseProj(B, p) {
  const S = GS.S;
  sparks(B, p.x, p.y, 11, '#ffb08a', 1.4);
  sparks(B, p.x, p.y, 5, '#efefef', 1.1);
  addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r, r2: p.r * 5.6, life: .34, dur: .34, color: '#ff5a2e', w: 3 * S });
  addFx(B, { t: 'spark', x: p.x, y: p.y, vx: 0, vy: 0, size: 20 * S, life: .26, dur: .26, color: '#ffd0a8' });
  addFx(B, { t: 'impact', x: p.x, y: p.y, r: p.r * 2.1, life: .22, dur: .22, color: '#ff6a3c' });
}

function updateProjFields(B, dt) {
  /* 기화냉동법 — 결장 안의 적 탄환·원거리 무기는 그 자리에서 얼어붙는다 */
  const ice = B.iceFields;
  if (ice && ice.length) {
    for (let i = ice.length - 1; i >= 0; i--) {
      const f = ice[i];
      f.t -= dt;
      if (f.t <= 0) { ice.splice(i, 1); continue; }
      for (const p of B.projs) {
        if (p.frozen) continue;
        if (p.owner && f.owner && p.owner.team === f.owner.team) continue;
        if (dist(p.x, p.y, f.x, f.y) > f.r + p.r) continue;
        freezeProj(B, p);
      }
    }
  }
  /* 공열안자경 — 레이저 경로에 닿은 적 탄환·원거리 무기는 사라진다 */
  const beams = B.beamFields;
  if (beams && beams.length) {
    for (let i = beams.length - 1; i >= 0; i--) {
      const f = beams[i];
      f.t -= dt;
      if (f.t <= 0) { beams.splice(i, 1); continue; }
      for (let j = B.projs.length - 1; j >= 0; j--) {
        const p = B.projs[j];
        if (p.owner && f.owner && p.owner.team === f.owner.team) continue;
        if (distToSegment(p.x, p.y, f.x1, f.y1, f.x2, f.y2) > f.halfW + p.r) continue;
        eraseProj(B, p);
        B.projs.splice(j, 1);
        SFX.play('zap');
      }
    }
  }
}

/* 칼날이 박히는 탄 — 나이프 · 메스 · 톱니 모자 (#10447) */
const BLADE_PROJ = { knife: 1, scalpel: 1, hat: 1 };
function isBladeProj(p) { return !!(p && BLADE_PROJ[p.kind]); }

function updateProjs(B, dt) {
  const bx = B.bounds;
  updateProjFields(B, dt);
  for (let i = B.projs.length - 1; i >= 0; i--) {
    const p = B.projs[i];
    if (p.frozen) {                        /* 얼어붙은 탄환 — 속도 0, 그 자리에 멈춘다 */
      p.frozenT -= dt;
      if (p.frozenT <= 0) { shatterProj(B, p); B.projs.splice(i, 1); }
      continue;
    }
    p.life -= dt; p.t += dt; p.spin += dt * 16;
    if (p.pluckReflectT > 0) p.pluckReflectT = Math.max(0, p.pluckReflectT - dt);
    if (p.life <= 0) { B.projs.splice(i, 1); continue; }

    if (p.kind === 'hat') {
      const own = p.owner;
      if (!own || own.dead) {
        /* 던진 쪽이 쓰러지면 모자 소리도 그 자리에서 끊는다 (#5761) */
        try { swStopAll(); } catch (e) {}
        B.projs.splice(i, 1); continue;
      }
      /* #5761 — 사용자가 보낸 클립 소리에 맞춘 진행
         «읏!» 0~0.19 → 바람 0.12~ (날아가는 중) → 뜯어짐 1.90초(붙어서 도는 동안) → «날이 뼈까지 들어간 소리!»
         · 바람소리는 따로 한 벌(SWWINDVOICE) — «읏!» 밑에서 먼저 돌기 시작하고, 맞으면 그 자리에서 끊는다
         · 아주 가까운 적은 0.12초 전에 맞는다 — «읏» 을 자르지 않고 그게 끝나는 순간(0.19) 뜯어지는 소리로 넘어간다
         · 뜯어지는 소리가 끝나는 순간 회전도 끝나 있어서 마지막 대사가 곧바로 이어진다 */
      p.aT = (p.aT || 0) + dt;
      if (p.aPart === 'throw') {
        if (!p.windOn && p.aT >= SW_S1.aWindAt && p.phase === 'out') { p.windOn = true; swCue(B, p, 'wind'); }
        if (p.aT >= SW_S1.aThrow) {
          if (p.aWantTear) { p.aWantTear = false; swHatTear(B, p); }
          else p.aPart = p.phase === 'out' ? 'fly' : 'none';
        }
      } else if (p.aPart === 'tear' && p.aT >= (p.aTearAt || 0) + SW_S1.aTear) {
        p.aPart = 'line';
        swCue(B, p, 'line');
        /* 클립의 자막처럼 «날이 뼈까지 들어간 소리!» 를 띄운다 */
        try { say(B, own, '날이 뼈까지 들어간 소리!', { pri: PRI.playerSkill, dur: 1.9, force: true }); } catch (e) {}
      }
      if (p.phase === 'spin') {
        /* 적에게 붙어 빙글빙글 돌며 톱니를 갈아 넣는다 (#5170) */
        const tg = p.spinTgt;
        if (!tg || tg.dead) { p.phase = 'back'; }
        else {
          p.orbitT -= dt;
          p.orbitA += dt * SW_S1.orbitSpin;
          p.spin += dt * SW_S1.orbitSpin * 5.2;
          const R = tg.r + SW_S1.orbitR * GS.S;
          p.x = tg.x + Math.cos(p.orbitA) * R;
          p.y = tg.y + Math.sin(p.orbitA) * R;
          p.vx = 0; p.vy = 0;
          p.tickT -= dt;
          /* 정확히 7타만 — 뜯어지는 소리가 끝날 때(1.90초)까지 돈다 (#5761) */
          if (p.tickT <= 0) { p.tickT += SW_S1.gap; if (p.ticks > 0) hatSpinTick(B, p, tg); }
          if (p.orbitT <= 0) p.phase = 'back';       /* 회전이 끝나면 주인에게 되돌아간다 */
        }
      } else if (p.phase === 'out') {
        const d = dist(p.x, p.y, own.x, own.y);
        /* 나가서 0.70초(약 380px) 안에 못 붙으면 그대로 되돌아온다 — 붙으면 그 자리에서 회전 */
        if (p.t > .70 || d > p.range) { swHatStopWind(B, p); p.phase = 'back'; }
      } else {
        const dx = own.x - p.x, dy = own.y - p.y, d = Math.hypot(dx, dy) || 1;
        const sp = Math.max(520 * GS.S, d * 5);
        p.vx = lerp(p.vx, dx / d * sp, Math.min(1, dt * 8));
        p.vy = lerp(p.vy, dy / d * sp, Math.min(1, dt * 8));
        if (d < own.r + 8) { B.projs.splice(i, 1); continue; }
      }
    }

    // 유도 (독사)
    if (p.home && p.owner) {
      let best = null, bd = Infinity;
      for (const o of B.balls) {
        if (o.dead || o.team === p.owner.team) continue;
        const d2 = dist2(p.x, p.y, o.x, o.y);
        if (d2 < bd) { bd = d2; best = o; }
      }
      if (best) {
        const want = Math.atan2(best.y - p.y, best.x - p.x);
        const cur = Math.atan2(p.vy, p.vx);
        let da = ((want - cur + Math.PI * 3) % TAU) - Math.PI;
        const na = cur + clamp(da, -p.home * dt, p.home * dt);
        const sp = Math.hypot(p.vx, p.vy);
        p.vx = Math.cos(na) * sp; p.vy = Math.sin(na) * sp;
      }
    }

    p.x += p.vx * dt; p.y += p.vy * dt;

    // walls
    if (p.x - p.r < bx.x) { p.x = bx.x + p.r; if (p.bounces > 0 && p.kind !== 'hat') { p.vx = -p.vx; p.bounces--; sparks(B, p.x, p.y, 3, p.color, .6); } else { B.projs.splice(i, 1); continue; } }
    else if (p.x + p.r > bx.x + bx.w) { p.x = bx.x + bx.w - p.r; if (p.bounces > 0 && p.kind !== 'hat') { p.vx = -p.vx; p.bounces--; sparks(B, p.x, p.y, 3, p.color, .6); } else { B.projs.splice(i, 1); continue; } }
    if (p.y - p.r < bx.y) { p.y = bx.y + p.r; if (p.bounces > 0 && p.kind !== 'hat') { p.vy = -p.vy; p.bounces--; sparks(B, p.x, p.y, 3, p.color, .6); } else { B.projs.splice(i, 1); continue; } }
    else if (p.y + p.r > bx.y + bx.h) { p.y = bx.y + bx.h - p.r; if (p.bounces > 0 && p.kind !== 'hat') { p.vy = -p.vy; p.bounces--; sparks(B, p.x, p.y, 3, p.color, .6); } else { B.projs.splice(i, 1); continue; } }

    // hit balls
    for (const t of B.balls) {
      if (p.kind === 'hat' && p.phase === 'spin') break;   /* 도는 동안은 회전 타격만 들어간다 */
      if (t.dead || t.team === p.owner.team) continue;
      if (dist(p.x, p.y, t.x, t.y) > p.r + t.r) continue;
      /* 관통 칼날(#10661) — 한 발이 같은 적을 여러 프레임에 걸쳐 두 번 베지 않는다 */
      if (p.hitSet && p.hitSet[t.id]) continue;
      if ((p.hitcd[t.id] || 0) > B.t) continue;
      p.hitcd[t.id] = B.t + .32;
      if (p.hitSet) p.hitSet[t.id] = 1;

      if (t.reflectT > 0) {
        const n = norm(p.x - t.x, p.y - t.y);
        p.vx = -p.vx * 1.15; p.vy = -p.vy * 1.15;
        p.owner = t;
        p.noAwk = false;              /* 반사되면 이제 상대(맞은 쪽)의 탄이다 */
        p.bounces = Math.max(p.bounces, 1);
        p.hitcd = {};
        if (p.hitSet) p.hitSet = {};   /* 반사되면 관통 기록도 리셋 — 이제 반대편이 맞는다 */
        addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r, r2: t.r * 3, life: .4, dur: .4, color: '#ffe38a', w: 3.5 * GS.S });
        B.nums.push({ x: t.x, y: t.y - t.r - 8, vx: 0, vy: -60, life: .8, max: .8, text: '반사!', color: '#ffe38a', size: 15 });
        SFX.play('zap');
        break;
      }

      // 저스트 가드 — 투사체를 발사한 쪽으로 되돌려 보낸다
      if (t.guard && isJustGuard(t) && p.kind !== 'hat' && p.owner) {
        const n = norm(p.x - t.x, p.y - t.y);
        const sp = Math.max(560 * GS.S, Math.hypot(p.vx, p.vy) * 1.2);
        justGuardFx(B, t, null);
        p.vx = n.x * sp; p.vy = n.y * sp;
        p.owner = t;
        p.noAwk = false;              /* 저스트 가드로 되돌아간 탄은 이제 막은 쪽의 것이다 */
        p.dmg = Math.max(6, Math.round(p.dmg * 1.3));
        p.knock = Math.max(p.knock || 0, 240);
        p.bounces = Math.max(p.bounces, 1);
        p.hitcd = {};
        if (p.hitSet) p.hitSet = {};
        p.color = '#ffe9a8';
        if (p.kind === 'rose') p.kind = 'cutter';
        addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r, r2: t.r * 3.2, life: .4, dur: .4, color: '#ffe9a8', w: 4 * GS.S });
        B.nums.push({ x: t.x, y: t.y - t.r - 8, vx: 0, vy: -60, life: .85, max: .85, text: '반사!', color: '#ffe9a8', size: 15 });
        break;
      }

      const blocked = t.guard && t.guardT > GUARD.just;
      const hitDmg = dealDamage(B, t, p.dmg, p.owner, { knock: 0, noAwk: p.noAwk });
      const n = norm(t.x - p.x, t.y - p.y);
      pushBall(t, n.x, n.y, (p.knock || 180) * GS.S);
      sparks(B, p.x, p.y, 5, p.color, .9);
      if (blocked) {                 // 가드로 막힌 탄은 독·둔화를 남기지 않는다
        if (p.kind === 'hat') { swHatStopWind(B, p); p.phase = 'back'; p.vx = -p.vx * .6; p.vy = -p.vy * .6; break; }  // 막히면 그대로 돌아온다
        if (p.pierceAll) continue;          /* 관통 칼날은 가드에 막혀도 계속 날아간다 */
        if (p.pierce > 0) p.pierce--;
        else B.projs.splice(i, 1);
        break;
      }
      /* 🔪 칼날이 박혔다 — 나이프 · 메스 · 톱니 모자에 베인 상대는 출혈 (#10447) */
      if (hitDmg > 0 && isBladeProj(p)) applyBleed(B, t, p.owner, { hit: hitDmg });

      if (p.poison) {
        t.dot = { t: p.poison.dur, tick: .6, dmg: p.poison.dmg, src: p.owner };
        addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r, r2: t.r * 2.6, life: .45, dur: .45, color: '#7bf5a0', w: 3 * GS.S });
      }
      if (p.kind === 'rose') {
        t.slowT = Math.max(t.slowT, 2.5);
        t.dot = { t: 2.4, tick: .6, dmg: 2, src: p.owner };
        addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r, r2: t.r * 2.6, life: .5, dur: .5, color: '#ff5d7a', w: 3 * GS.S });
        B.projs.splice(i, 1);
        break;
      }
      if (p.kind === 'hat') {
        B.hitStop = Math.max(B.hitStop, .025);
        /* 처음 맞힌 순간 — 그 적에게 붙어 빙글빙글 돌기 시작한다 */
        if (p.phase === 'out' && !p.latched) {
          p.latched = true;
          p.phase = 'spin';
          p.spinTgt = t;
          /* 맞은 그 자리에서 바람소리를 끊고 뜯어지는 소리로 — «읏» 이 아직 남아 있으면 그게 끝나고 나서 */
          if (p.aPart === 'throw') p.aWantTear = true;
          else swHatTear(B, p);
          p.orbitA = Math.atan2(p.y - t.y, p.x - t.x);
          p.orbitT = SW_S1.spinDur;
          p.ticks = SW_S1.ticks;
          p.tickT = SW_S1.gap;
          const R = t.r + SW_S1.orbitR * GS.S;
          p.x = t.x + Math.cos(p.orbitA) * R;
          p.y = t.y + Math.sin(p.orbitA) * R;
          p.vx = 0; p.vy = 0;
          /* 붙은 상대에게는 되돌아오는 길에 또 맞지 않게 — 회전 타격만 들어간다 */
          p.hitcd = {}; p.hitcd[t.id] = 1e9;
          addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .7, r2: t.r * 2.8, life: .3, dur: .3, color: '#ffcf8a', w: 3 * GS.S });
          sparks(B, t.x, t.y, 8, '#ffe0a8', 1.2);
          SFX.play('slash');
        }
        continue;
      }
      if (p.pierceAll) continue;            /* 끝까지 관통 — 적을 지나도 사라지지 않는다 (#10661) */
      if (p.pierce > 0) { p.pierce--; continue; }
      B.projs.splice(i, 1);
      break;
    }
  }
}

/* #5761 — 톱니 모자 소리 상태 — 클립 네 토막(읏·바람·뜯어짐·대사)을 잇는다 */
function swHatTear(B, p) {
  p.aPart = 'tear';
  p.aTearAt = p.aT || 0;
  swHatStopWind(B, p);
  swCue(B, p, 'tear');
}
function swHatStopWind(B, p) {
  if (!p.windOn) return;
  p.windOn = false;
  try { SWWINDVOICE.stop('wind', SW_S1.windFade); } catch (e) {}
  if (window.__DEBUG_LOG && GS) {
    (GS.swLog = GS.swLog || []).push({ key: 'wind-stop', t: +((B && B.t) || 0).toFixed(3),
      aT: +(p.aT || 0).toFixed(3), phase: p.phase, at: 0 });
  }
}
/* 소리 한 토막을 재생하고, 검증용으로 «언제(게임 시각·aT) 울렸는지» 기록한다 */
function swCue(B, p, key) {
  try { (key === 'wind' ? SWWINDVOICE : SWVOICE).play(key); } catch (e) {}
  if (window.__DEBUG_LOG && GS) {
    (GS.swLog = GS.swLog || []).push({ key, t: +(((B && B.t) || 0)).toFixed(3),
      aT: +(((p && p.aT) || 0)).toFixed(3), phase: p ? p.phase : 'cast',
      at: +((key === 'wind' ? SWWINDVOICE : SWVOICE).time(key) || 0).toFixed(3) });
  }
}

/* 톱니 모자가 적에게 붙어 도는 동안의 한 타 — 10씩, 8타 합계 80 (#5184) */
function hatSpinTick(B, p, t) {
  const S = GS.S, own = p.owner;
  if (!t || t.dead || !own) return;
  if (p.ticks > 0) p.ticks--;
  dealDamage(B, t, SW_S1.tick, own, { knock: 0, tag: 'hatSpin' });
  applyBleed(B, t, own);            /* 톱날이 갈리는 동안 계속 베인다 — 출혈 (#10447) */
  if (!t.dead) pushBall(t, Math.cos(p.orbitA), Math.sin(p.orbitA), 46 * S);
  /* 금속이 갈리는 불티 — 톱날이 돌아가는 느낌 */
  sparks(B, p.x, p.y, 5, '#ffe0a8', 1.1);
  sparks(B, p.x, p.y, 3, '#ffffff', .85);
  addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r * .45, r2: p.r * 1.7, life: .16, dur: .16, color: '#ffcf8a', w: 1.8 * S });
  B.hitStop = Math.max(B.hitStop, .016);
  B.shake = Math.max(B.shake, 2.2 * S);
  SFX.play('slash');
}

function updateAim(B, b, dt) {
  let tx = null, ty = null, speed = 16;
  if (b.isPlayer && !GS.auto) {
    if (AIM.active && AIM.dir) {           // 드래그 조준 중 — 손가락 방향을 그대로 따른다
      tx = b.x + AIM.dir.x * 120; ty = b.y + AIM.dir.y * 120; speed = 34;
    } else if (INPUT.active && Math.hypot(INPUT.x, INPUT.y) > .32) {
      tx = b.x + INPUT.x * 100; ty = b.y + INPUT.y * 100; speed = 20;
    } else if (b.forcedAimT > 0) {
      tx = null;                            // 방금 조준한 방향을 유지
    } else {
      const t = nearestEnemy(B, b);
      if (t) { tx = t.x; ty = t.y; speed = 9; }
    }
  } else if (b.netCtl) {
    /* 온라인 게스트 — 보내온 조준 방향을 그대로 따른다 */
    if (Math.hypot(b.netCtl.ax || 0, b.netCtl.ay || 0) > .2) {
      tx = b.x + b.netCtl.ax * 120; ty = b.y + b.netCtl.ay * 120; speed = 26;
    }
  } else {
    const t = b.ai.target && !b.ai.target.dead ? b.ai.target : nearestEnemy(B, b);
    if (t) {
      const lead = .13;
      tx = t.x + t.vx * lead; ty = t.y + t.vy * lead; speed = 12;
    }
  }
  if (tx !== null) {
    const n = norm(tx - b.x, ty - b.y);
    b.aim.x = lerp(b.aim.x, n.x, Math.min(1, dt * speed));
    b.aim.y = lerp(b.aim.y, n.y, Math.min(1, dt * speed));
    const l = Math.hypot(b.aim.x, b.aim.y) || 1;
    b.aim.x /= l; b.aim.y /= l;
  }
}

/* ============================================================
   3판 2선승제 (2026-12-08 #4759)
   · 1:1 대전(1P vs AI · 2P 온라인)은 먼저 2판을 이기면 매치 승리.
   · 한 판이 끝나면 ROUND n WIN/LOSE 를 띄우고 잠깐 멈춘 뒤, 체력 1000 으로
     자리·쿨다운·투사체·소환수·컷신을 모두 되돌려 다음 판을 시작한다.
   · 각성 게이지(b.awk)는 판이 넘어가도 그대로 이어진다.
   · 연습 더미 · 6인/12인 난투는 그대로 한 판이다.
   ============================================================ */
const ROUND = {
  wins: 2,            /* 먼저 2판 = 매치 승리 */
  total: 3,           /* 최대 3판 */
  gap: 1.9,           /* 판이 끝난 뒤 다음 판까지 멈추는 시간(초) */
  countdown: 3.6,     /* 새 판 카운트다운 */
  banner: 1.7         /* ROUND n 배너가 떠 있는 시간 */
};

function isBestOf(B) { return !!(B && B.bestOf && (B.mode === '1v1' || B.mode === '2v2')); }
function roundScoreText(B) {
  const w = B.roundWins || { 0: 0, 1: 0 };
  const my = B.player ? B.player.team : 0;
  return (w[my] | 0) + ' : ' + (w[1 - my] | 0);
}

/* ---------- end of battle ---------- */
function checkEnd(B) {
  if (B.over || B.roundPause > 0) return;
  if (B.mode === 'survive') return;      /* 🦇 뱀서류 — 승패는 VSURV 가 따로 판단한다 */
  /* 소환수(디오의 시생인)는 승패 계산에서 뺍다 — 디오가 죽으면 소환수가 남아 있어도 판은 끝난다 */
  const alive = B.balls.filter(b => !b.dead && !b.isSummon && !b.isViewJos);
  const player = B.player;
  if (!player) return;
  if (B.mode === 'dummy') return;      // 연습 모드에는 승패가 없다 — ✕ 로 직접 나간다
  if (isBestOf(B)) {
    /* 3판 2선승 — 한 쪽 팀이 전부 쓰러지면 그 판은 끝난다 */
    const t0 = alive.some(b => b.team === 0), t1 = alive.some(b => b.team === 1);
    if (t0 && t1) return;
    let winner;
    if (t0 !== t1) winner = t0 ? 0 : 1;
    else {
      /* 동시에 쓰러짐 — 늦게 쓰러진 쪽(koT 가 작은 쪽)이 그 판을 가져간다 */
      const d0 = B.balls.find(b => b.team === 0), d1 = B.balls.find(b => b.team === 1);
      winner = (d0 && d1 && d0.koT > d1.koT) ? 1 : 0;
    }
    roundWon(B, winner);
    return;
  }
  if (B.mode === '1v1') {
    if (player.dead) endBattle(B, false, 2);
    else if (alive.length <= 1) endBattle(B, true, 1);
  } else {
    if (alive.length <= 1) endBattle(B, !player.dead, player.dead ? 0 : 1);
    else if (player.dead) endBattle(B, false, alive.length + 1);
  }
}

/* 한 판이 끝났다 — 판 스코어를 올리고, 2판째면 매치 종료 · 아니면 잠시 뒤 다음 판 */
function roundWon(B, team) {
  if (!B.roundWins) B.roundWins = { 0: 0, 1: 0 };
  B.roundWins[team] = (B.roundWins[team] | 0) + 1;
  const myTeam = B.player ? B.player.team : 0;
  const iWon = team === myTeam;
  const S = GS.S;
  B.roundWinner = team;
  B.flash = Math.max(B.flash, iWon ? .16 : .1); B.flashColor = iWon ? '#ffe38a' : '#ff7a7a';
  B.shake = Math.max(B.shake, (iWon ? 11 : 7) * S);

  if (B.roundWins[team] >= ROUND.wins) {
    /* 매치 종결 */
    B.roundBanner = { text: iWon ? 'MATCH WIN!' : 'MATCH LOSE…', sub: roundScoreTextMatch(B),
                      t: ROUND.banner, dur: ROUND.banner, color: iWon ? '#ffe38a' : '#ff8a8a' };
    endBattle(B, iWon, iWon ? 1 : 2);
    if (B.result) B.result.score = roundScoreTextMatch(B);
    return;
  }
  /* 다음 판 — 결과 화면 없이 잠깐 멈춘다 (B.over 로 아무도 못 움직이게) */
  B.roundPause = ROUND.gap;
  B.over = true; B.endDelay = 1e9; B.shown = false; B.result = null;
  B.roundBanner = { text: 'ROUND ' + B.round + (iWon ? ' WIN!' : ' LOSE…'),
                    sub: roundScoreTextMatch(B), t: ROUND.gap, dur: ROUND.gap,
                    color: iWon ? '#ffe38a' : '#ff8a8a' };
  if (iWon) SFX.play('win'); else SFX.play('lose');
  if (B.player) say(B, B.player, iWon ? (B.player.char.lines || {}).win : (B.player.char.lines || {}).lose,
                    { pri: PRI.win, dur: 1.6, cd: 0, force: true, allowDead: true, allowInBd: true });
}

/* 판 스코어를 팀 0 · 팀 1 순서로 (결과·스냅샷용) */
function roundScoreTextMatch(B) {
  const w = B.roundWins || { 0: 0, 1: 0 };
  return (w[0] | 0) + ' : ' + (w[1] | 0);
}

/* 다음 판 맵 — 직전 판과 겹치지 않는 다른 맵 (#8799) */
function pickNextMapId(cur) {
  const ids = (typeof MAPS !== 'undefined' && MAPS.length) ? MAPS.map(m => m.id) : ['normal'];
  const pool = ids.filter(id => id !== cur);
  if (!pool.length) return cur || 'normal';
  return pool[Math.floor(Math.random() * pool.length)];
}

/* 다음 판 시작 — 체력·자리·쿨다운·연출을 모두 되돌리고 각성 게이지만 이어 간다 */
function nextRound(B) {
  B.roundPause = 0;
  B.round = (B.round | 0) + 1;
  /* 🗺 판이 넘어갈 때마다 맵이 바뀐다 (#8799) — 직전과 다른 맵을 뽑아 배경·기믹을 새로 깐다.
     각성 게이지·각성 지속·스피드왜건 노년 같은 «판을 넘기는 규칙» 은 resetRoundState 그대로다. */
  const prevMap = GS.mapId || 'normal';
  const nextMap = pickNextMapId(prevMap);
  GS.mapId = nextMap;
  B.roundMap = { from: prevMap, to: nextMap, changed: nextMap !== prevMap };
  resetRoundState(B);
  /* 배경 그림을 새 맵으로 다시 깐다 (그림이 아직 안 읽혔다면 일반 아레나로 그려진다) */
  try { if (typeof buildArenaBg === 'function') buildArenaBg(); } catch (e) {}
  const m = (typeof mapById === 'function') ? mapById(nextMap) : null;
  const mapName = m ? m.name : nextMap;
  /* 판 배너에 새 맵 이름을 함께 띄운다 («즉시 전환 + 배너») — 맵이 바뀐 판은 조금 더 오래 보인다 */
  const bDur = B.roundMap.changed ? 2.3 : ROUND.banner;
  B.roundBanner = { text: 'ROUND ' + B.round, sub: roundScoreText(B) + ' · 2선승 · 🗺 ' + mapName,
                    t: bDur, dur: bDur, color: '#ffe38a' };
}

function resetRoundState(B) {
  const S = GS.S;
  /* 소환수는 거둬들이고, 날아가던 것·연출은 전부 지운다 */
  B.balls = B.balls.filter(b => !b.isSummon && !b.isViewJos);
  /* 😭 거대 죠셉 — 새 판에는 남지 않고, 30초를 처음부터 다시 잰다 (#7460) */
  B.viewJos = null; B.viewJosFired = false; B.viewJosRoll = null;
  B.vjT = (typeof VIEW_JOS !== 'undefined') ? VIEW_JOS.at : 30;
  B.balls.forEach(b => { b.pendCast = null; });
  B.projs.length = 0; B.fx.length = 0; B.nums.length = 0; B.calls.length = 0; B.timers.length = 0;
  B.bubbles.length = 0;
  B.bd = null; B.cutin = null; B.ultPage = null; B.comboDmg = null;
  B.zepCine = null; B.jonWater = null; B.jonCine = null; B.zepS2Cine = null;
  B.leafS1 = null; B.dioS1 = null; B.dioCine = null; B.dioSummonSeq = null; B.awkCine = null;
  B.iceFields.length = 0; B.beamFields.length = 0; B.wallCracks.length = 0; B.summons.length = 0;
  /* 새 판 — 지난 판의 스피드왜건 재단은 거둔다 (#6295) */
  if (B.swFounds) B.swFounds.length = 0;
  SWF_AIM.on = false; SWF_AIM.ox = 0; SWF_AIM.oy = 0; SWF_AIM.drag = false;
  /* 새 판 — 지난 판에 떨어지고 있던 상자와 4갈래 파편도 거둔다 (#6840 #6955) */
  if (B.swBoxes) B.swBoxes.length = 0;
  if (B.swFrags) B.swFrags.length = 0;
  /* 🗺 새 판 — 달리던 말과 날아가던 책도 거두고 20초·5초 시계를 되돌린다 (#7298 · #7313) */
  B.johnnyHorse = null; B.jhT = JOHNNY_HORSE.interval;
  if (B.books) B.books.length = 0; B.rbT = ROHAN_BOOK.every;
  /* 새 판 — 피어난 눈꽃과 벽에 박힌 나이프도 거둔다 (#7327 · #7341) */
  if (B.snows) B.snows.length = 0; B.lgT = LETITGO_SNOW.every;
  if (B.knives) B.knives.length = 0; B.dkT = DIO_KNIFE.every;
  /* 새 판 — 떠돌던 전기도 거둔다 (#7388) */
  if (B.zaps) B.zaps.length = 0; B.pkT = PIKACHU_ZAP.every;
  /* 새 판 — 지난 판의 폭주 앰뷸런스는 거둔다 (해양생물은 isSummon 이라 위에서 함께 걷힌다) (#7410) */
  B.amb = null;
  /* 🗺 맵이 판마다 바뀌므로 ORA 버튼 «사용 완료» 도 새 판마다 처음으로 (#8799) */
  B.oraMap = null;
  SWB_AIM.on = false; SWB_AIM.ox = 0; SWB_AIM.oy = 0; SWB_AIM.drag = false;
  B.hitStop = 0; B.shake = 0; B.flash = 0; B.ts = null;  B.t = 0; B.over = false; B.shown = false; B.result = null; B.endDelay = 0;
  B.started = false; B.countdown = ROUND.countdown; B.lastCount = 9;
  B.roundWinner = null;
  /* 만화 컷신 DOM·음성 정리 */
  try {
    ['zep-cine', 'jon-cine', 'zep-s2-cine', 'leaf-cine', 'dio-cine', 'dio-s1-cine', 'dio-s2-cine', 'dio-esc-cine']
      .forEach(k => document.body.classList.remove(k));
  } catch (e) {}
  try { if (typeof zepCineUI === 'function') zepCineUI(false); } catch (e) {}
  try { if (typeof jonCineUI === 'function') jonCineUI(false); } catch (e) {}
  try { if (typeof zepS2CineUI === 'function') zepS2CineUI(false); } catch (e) {}
  try { if (typeof leafS1CineUI === 'function') leafS1CineUI(false); } catch (e) {}
  try { if (typeof dioCineUI === 'function') dioCineUI(false); } catch (e) {}
  try { if (typeof dioS1CineUI === 'function') dioS1CineUI(false); } catch (e) {}
  /* 캐릭터 음성은 한 곳에서 — 새 판·결과 화면·나가기·새 대전이 같은 목록을 쓴다 */
  try { stopAllCharVoices(); } catch (e) {}
  for (const b of B.balls) resetBallForRound(b);
  B.bounds = computeBounds(B.balls.length, B.mode === 'survive' ? { survive: true, partyN: (typeof VSURV !== 'undefined' && VSURV.partyN) ? VSURV.partyN() : 1 } : null);
  placeBalls(B);
  snapCamera(B);
  /* HUD(상대 카드·체력 바·각성 바)를 새 판 상태로 */
  try { if (typeof UI !== 'undefined' && UI && UI.setupHud) UI.setupHud(); } catch (e) {}
}

/* 한 공을 새 판 상태로 — 각성 게이지(b.awk)만 그대로 들고 간다 */
function resetBallForRound(b) {
  const c = b.char;
  b.hp = b.maxHp = c.hp;
  b.dead = false; b.koT = 0;
  b.vx = 0; b.vy = 0;
  b.atkMul = c.atk; b.takenMul = c.taken; b.mass = c.mass; b.spdMul = c.spd;
  b.cd = { s1: 0, s2: 0, ult: 0, basic: 0 };
  b.aim = { x: 0, y: -1 }; b.face = -Math.PI / 2;
  b.lean = 0; b.squash = 0; b.hitFlash = 0; b.castFlash = 0;
  b.stun = 0; b.slowT = 0; b.buffAtkT = 0; b.buffSpdT = 0;
  b.m1Step = 0; b.m1T = 0; b.reflectT = 0; b.reflectCd = 0;
  b.invulnT = 0; b.bdLock = false; b.bdSeek = null;
  b.ultWind = false; b.ultPhase = null; b.ultT0 = 0;
  b.wallSlamCd = 0; b.slamDampT = 0; b.lastHitBy = null; b.lastHitT = -9;
  b.knockT = 0; b.knockSpd = 0; b.kickFly = 0; b.tapCd = 0;
  b.guard = false; b.guardT = 0; b.guardG = GUARD_MAX; b.guardCd = 0; b.guardFlash = 0;
  b.guardRegenDelay = 0; b.guardBrokenT = 0; b.guardKind = null; b.gKnockMul = 1;
  b.hitCd = {}; b.ramCd = {}; b.trail = []; b.spawnT = .55;
  b.hamon = 0; b.hamonIdle = 0; b.hamonReadyT = 0; b.empower = 0;
  /* 각성 — 판이 끝날 때 각성 중이었다면 그 각성은 깔끔히 끝내고, 게이지는 그대로 이어진다 */
  b.awkT = 0; b.awkMoteT = 0; b.awNoGainT = 0; b.awkEndPend = false;
  /* b.awkCutinSeen(각성 스킬 컷신) · b.awkCineSeen(각성 컷신) · b.awkCount(몇 번째 각성) 는 «한 판» 기록이다 —
     새 라운드에서도 지우지 않는다 (#5722 · #6259). 새 경기(newBattle)에서 새 공을 만들 때 초기화된다. */
  b.forcedAimT = 0; b.atkAnimT = 0;
  b.freezeT = 0; b.bleed = null;      /* ❄ 빙결 · 🔪 출혈 — 새 판에는 이어 가지 않는다 (#7327 · #7341) */
  b.shockT = 0;                       /* ⚡ 감전 (#7388) */
  b.specialT = 0; b.specialCd = 0; b.specialFlash = 0; b.specialMoteT = 0;
  b.dummyRegenDelay = 0; b.dummyHealing = false; b.regenAcc = 0;
  /* 기술 진행 상태 */
  b.dash = null; b.orbit = null; b.dot = null; b.charge = null; b.recast = null;
  b.freezeT = 0; b.bleed = null; b.shockT = 0;
  b.domain = null; b.swordMark = null; b.dioS2 = null; b.dioBeam = null; b.dioS3 = null;
  b.dioS3Root = false; b.dioUltPending = false;
  b.jonS3 = null; b.zepS1 = null; b.zepS2 = null; b.zepS3 = null; b.zepTether = null;
  b.zepS2El0 = 0; b.zepDashNow = 0; b.zepS2Log = null; b.zepLog = null;
  b.dioS1 = null; b.leafS1 = null;
  b.swS3 = null;                       /* 오거 스트리트 소환 예약 (#5991) — 새 판엔 이어 가지 않는다 */
  b.swFHitAt = -9;                     /* 스피드왜건 재단 3타 판정 간격 (#6295) */
  b.tornado = null; b.tornadoView = false;
  b.sumCd = null; b.sumShot = 0;
  b.sayCd = 0; b.nameT = 0;
  b.ai = {
    think: .3 + Math.random() * .4, mag: .55 + Math.random() * .45,
    err: rnd(-.22, .22), aggr: rnd(.4, 1), target: null,
    castGap: rnd(1.2, 2.6), dodgeT: 0, drift: rnd(0, TAU),
    guardWant: false, guardHold: 0, guardCd: rnd(.6, 1.8)
  };
  if (b.netCtl) b.netCtl = { x: 0, y: 0, guard: false, ax: 0, ay: -1 };
}


function endBattle(B, win, rank) {
  if (B.over) return;
  B.over = true; B.endDelay = 1.05;
  const ranks = B.balls.filter(b => !b.isSummon && !b.isViewJos).sort((a, b) => {
    if (a.dead !== b.dead) return a.dead ? 1 : -1;
    if (a.dead && b.dead) return b.koT - a.koT;
    return b.hp - a.hp;
  });
  B.result = { win, rank, ranks: ranks.map(b => ({ char: b.char, portrait: b.portrait || null, dmg: Math.round(b.dmgDealt), kills: b.kills, isPlayer: b.isPlayer, team: b.team, idx: B.balls.indexOf(b), hp: Math.max(0, Math.round(b.hp)) })) };
  if (win) SFX.play('win'); else SFX.play('lose');
  B.shake = Math.max(B.shake, win ? 10 : 6);
  const champ = ranks[0];
  if (champ) {
    say(B, champ, (champ.char.lines || {}).win, { pri: PRI.win, dur: 2.4, cd: 0, force: true, allowDead: true, allowInBd: true });
  }
}

/* ============================================================
   ORA 맵 (#7410) — 배경 그림 속 빨간 버튼 두 개
   사용자 요청: "죠타로 버튼 그거에는 벽처럼 버튼도 벽꿍할수 있게 하는데 그냥
   지나갈땐 통과돼게 해줘 그리고 오라 버튼에 벽꿍하면 첫번째 사진에있는
   해양생물들 다 따로따로 짤라서 다 플레이어를 쫒아가게 해주고 한마리마다 체력 10
   닿으면 2딜주게 해줘 그리고 해양생물끼린 못때리게, 야래야래에 벽꿍하면
   2번째사진에있는 앰뷸런스가 겁나 빠르게 여기저기로 돌진해서 부딧치면 1데미지에
   쌘 벽꿍돼게 해줘 그리고 3번 때리면 사라지게
   버튼은 게임당 오라랑 야래 한번씩만"

   · 버튼은 «평소 이동»에는 완전히 통과한다(충돌 판정 없음). 강하게 날아가는
     중(넉백 · 벽꿍 판정이 살아 있는 상태)에만 벽처럼 박혀 «벽꿍» 이 난다.
   · 버튼마다 이 경기에서 한 번만 — 새 경기(newBattle)에서 다시 눌린다.
   ============================================================ */
function oraMapOn() { return typeof GS !== 'undefined' && GS.mapId === 'ora'; }

function oraState(B) {
  if (!B.oraMap) B.oraMap = { ora: { used: false, press: 0, t: 0 }, yare: { used: false, press: 0, t: 0 } };
  return B.oraMap;
}

/* 그림 맵은 아레나에 cover 로 깔린다 — 그릴 때(50-render)와 똑같은 식으로 환산해
   버튼의 «실제 아레나 좌표»를 구한다. 화면 크기가 달라도 그림 속 버튼 위에 놓인다. */
function oraGeom(B) {
  const bd = B.bounds;
  let iw = ORA_MAP.imgW, ih = ORA_MAP.imgH;
  if (typeof MAP_IMG !== 'undefined' && MAP_IMG && MAP_IMG.ora && MAP_IMG.ora.naturalWidth > 0) {
    iw = MAP_IMG.ora.naturalWidth; ih = MAP_IMG.ora.naturalHeight;
  }
  const k = Math.max(bd.w / iw, bd.h / ih);
  return { k, iw, ih, x0: bd.x + (bd.w - iw * k) / 2, y0: bd.y + (bd.h - ih * k) / 2 };
}

function oraButton(B, key) {
  const g = oraGeom(B);
  const c = key === 'yare' ? ORA_MAP.btnYare : ORA_MAP.btnOra;
  return { key, x: g.x0 + c.u * g.iw * g.k, y: g.y0 + c.v * g.ih * g.k, r: c.r * g.iw * g.k };
}

/* 매 프레임 — 날아가는 공이 버튼에 박히면 벽꿍 + 발동, 그 뒤 앰뷸런스 폭주 갱신 */
function updateOraMap(B, dt) {
  /* 판이 끝났거나 · 시간 정지 · 컷신으로 전장이 멈춘 동안에는 버튼도 앰뷸런스도 움직이지 않는다 */
  if (!oraMapOn() || B.over || B.ts) return;

  const S = GS.S, st = oraState(B);
  for (const key of ['ora', 'yare']) {
    const q = st[key];
    if (q.press > 0) q.press = Math.max(0, q.press - dt);
    q.t = (q.t || 0) + dt;
  }
  for (const key of ['ora', 'yare']) {
    if (st[key].used) continue;
    const btn = oraButton(B, key);
    for (const b of B.balls) {
      if (b.dead || b.isMarine || b.isAmbulance || b.dash) continue;
      if (b.wallSlamCd > 0) continue;
      if (!((b.knockT || 0) > 0 && (b.knockSpd || 0) >= 360 * S)) continue;   /* 벽꿍 판정이 살아 있는 비행만 */
      const sp = Math.hypot(b.vx, b.vy);
      if (sp < 170 * S) continue;
      if (dist(b.x, b.y, btn.x, btn.y) > btn.r + b.r) continue;
      oraButtonSlam(B, b, key, sp);
      break;
    }
  }
}

/* 버튼에 «벽꿍» — 벽에 박힌 것과 같은 피해·연출을 버튼 자리에서 내고, 공을 튕겨 보낸다 */
function oraButtonSlam(B, b, key, speed) {
  const S = GS.S, st = oraState(B), btn = oraButton(B, key);
  const k = clamp(((b.knockSpd || 0) / (620 * S) - 1) / 1.4, 0, 1);
  const pow = slamPowOf(b);
  st[key].used = true; st[key].press = .55;
  b.wallSlamCd = WALLSLAM.cd;
  b.knockT = 0; b.knockSpd = 0; b.slamDampT = .3;
  const dmg = Math.round((WALLSLAM.dmg + Math.round(k * 4)) * pow);
  dealDamage(B, b, dmg, b.lastHitBy || null, { raw: true, silent: true, bd: true, tag: 'wall' });
  b.stun = Math.max(b.stun, .5 * pow);
  /* 버튼에서 튕겨 나간다 (버튼 한가운데에 정통으로 박았으면 온 방향으로 되돌린다) */
  let nx = b.x - btn.x, ny = b.y - btn.y;
  const nl = Math.hypot(nx, ny);
  if (nl < .001) { nx = -b.vx; ny = -b.vy; }
  const n = norm(nx, ny);
  b.vx = n.x * speed * .78; b.vy = n.y * speed * .78;
  B.hitStop = Math.max(B.hitStop, .09);
  B.shake = Math.max(B.shake, 26 * S);
  B.flash = Math.max(B.flash, .14); B.flashColor = '#ffd9d9';
  addFx(B, { t: 'ring', x: btn.x, y: btn.y, r: btn.r * .4, r2: btn.r * 3.4, life: .45, dur: .45, color: '#ffe9a8', w: 5 * S });
  addFx(B, { t: 'impact', x: btn.x, y: btn.y, r: btn.r * 1.4, life: .32, dur: .32, color: '#ff6b5a' });
  sparks(B, btn.x, btn.y, 22, '#ffe9a8', 1.8);
  sparks(B, btn.x, btn.y, 12, '#ff6b5a', 1.5);
  if (B.nums.length < 16) B.nums.push({ x: btn.x, y: btn.y - btn.r, vx: 0, vy: -78, life: 1, max: 1, text: '벽꿍!', color: '#ffd23f', size: 18 });
  callout(B, '벽꿍!', '#ffd23f', key === 'ora' ? 'ORA BUTTON' : 'YARE YARE DAZE');
  SFX.play('crunch');
  try { WALLVOICE.play('crash'); } catch (e) {}
  if (key === 'ora') oraSpawnMarines(B); else ambSpawn(B);
}

/* ---------- ORA — 해양생물 떼 ---------- */
function oraSpawnMarines(B) {
  const S = GS.S, bd = B.bounds, n = MARINE_LIST.length;
  for (let i = 0; i < n; i++) {
    const def = MARINE_LIST[i];
    const a = (i / n) * TAU + rnd(-.18, .18);
    const rr = rnd(.58, .92);
    const x = clamp(bd.x + bd.w / 2 + Math.cos(a) * bd.w * .46 * rr, bd.x + 16 * S, bd.x + bd.w - 16 * S);
    const y = clamp(bd.y + bd.h / 2 + Math.sin(a) * bd.h * .46 * rr, bd.y + 16 * S, bd.y + bd.h - 16 * S);
    oraSpawnMarine(B, def.k, x, y);
  }
  addFx(B, { t: 'ring', x: bd.x + bd.w / 2, y: bd.y + bd.h / 2, r: 10 * S, r2: Math.max(bd.w, bd.h) * .62, life: .7, dur: .7, color: '#8fe4ff', w: 6 * S });
  callout(B, 'ORA ORA ORA!', '#bfeaff', '해양생물 ' + n + '마리');
  B.shake = Math.max(B.shake, 12 * S);
  B.flash = Math.max(B.flash, .18); B.flashColor = '#bfeaff';
  SFX.play('buff');
}

function oraSpawnMarine(B, key, x, y, opt) {
  const def = MARINE_BY_KEY[key] || MARINE_LIST[0];
  const S = GS.S;
  const m = spawnBall(B, 'marine', { team: -1, isPlayer: false });
  m.isSummon = true; m.isMarine = true; m.marineKey = def.k;
  m.sumId = 'mar_' + def.k + '_' + Math.round(rnd(0, 9999));
  /* 크기는 잘라 낸 그림의 면적에서 — 큰 고래·범고래는 크고 조개·해마는 작다 */
  m.r = clamp(10 + Math.sqrt(def.w * def.h) * .055, 11, 20) * S;
  m.rMul = 1;
  m.maxHp = ORA_MAP.marineHp;
  m.hp = (opt && opt.hp != null) ? Math.max(1, opt.hp) : m.maxHp;
  m.mass = .35; m.spdMul = 1;
  m.guard = false; m.guardG = 0; m.guardCd = 999; m.guardBrokenT = 0;
  m.awk = 0; m.awkT = 0; m.hamon = 0; m.empower = 0;
  m.cd = { s1: 999, s2: 999, ult: 999, basic: 999 };
  m.spawnT = 0; m.nameT = 0; m.hitCd = .25; m.moT = rnd(0, TAU);
  m.face = Math.atan2(B.bounds.y + B.bounds.h / 2 - y, B.bounds.x + B.bounds.w / 2 - x);
  m.aim = { x: Math.cos(m.face), y: Math.sin(m.face) };
  m.x = x; m.y = y; m.vx = 0; m.vy = 0;
  addFx(B, { t: 'summonpop', x, y, r: m.r * 3.4, life: .28, dur: .28, color: '#bfeaff', seed: rnd(0, 6) });
  addFx(B, { t: 'ring', x, y, r: m.r * .5, r2: m.r * 3.2, life: .34, dur: .34, color: '#ffffff', w: 2.6 * S });
  return m;
}

/* 생물 한 마리 — 가장 가까운 플레이어 공을 쫓아 헤엄친다 */
function updateMarine(B, m, dt) {
  const S = GS.S, bd = B.bounds;
  m.moT = (m.moT || 0) + dt;
  m.hitCd = Math.max(0, (m.hitCd || 0) - dt);
  m.hitFlash = Math.max(0, (m.hitFlash || 0) - dt * 4);
  let best = null, b2 = Infinity;
  for (const o of B.balls) {
    if (o.dead || o.isMarine || o.isAmbulance) continue;
    const d = dist2(m.x, m.y, o.x, o.y);
    if (d < b2) { b2 = d; best = o; }
  }
  if (best) {
    const d = Math.sqrt(b2) || 1;
    const nx = (best.x - m.x) / d, ny = (best.y - m.y) / d;
    const wob = Math.sin(m.moT * 3.2 + m.id * 1.7) * .34;      /* 물결치며 헤엄 */
    const sp = ORA_MAP.marineSpeed * S;
    const k = Math.min(1, dt * 4.5);
    m.vx = lerp(m.vx, (nx - ny * wob) * sp, k);
    m.vy = lerp(m.vy, (ny + nx * wob) * sp, k);
    if (Math.abs(m.vx) + Math.abs(m.vy) > 1) m.face = Math.atan2(m.vy, m.vx);
  }
  m.x += m.vx * dt; m.y += m.vy * dt;
  const r = m.r;
  if (m.x - r < bd.x) { m.x = bd.x + r; m.vx = Math.abs(m.vx) * .7; }
  if (m.x + r > bd.x + bd.w) { m.x = bd.x + bd.w - r; m.vx = -Math.abs(m.vx) * .7; }
  if (m.y - r < bd.y) { m.y = bd.y + r; m.vy = Math.abs(m.vy) * .7; }
  if (m.y + r > bd.y + bd.h) { m.y = bd.y + bd.h - r; m.vy = -Math.abs(m.vy) * .7; }
}

/* 생물이 플레이어에 닿았을 때 — 한 마리마다 0.48초에 한 번만 2 피해 */
function marineTouch(B, m, o) {
  if (!m || !o || m.dead || o.dead) return;
  if (o.isMarine || o.isAmbulance) return;         /* 생물끼리·앰뷸런스와는 피해 없음 */
  if (!B.started || B.over) return;
  if ((m.hitCd || 0) > 0) return;
  m.hitCd = ORA_MAP.touchCd;
  const n = norm(o.x - m.x, o.y - m.y);
  dealDamage(B, o, ORA_MAP.touchDmg, m, { exact: true, noHamon: true, noAwk: true, silent: true });
  o.vx += (n.x || 0) * 120 * GS.S; o.vy += (n.y || 0) * 120 * GS.S;
  addFx(B, { t: 'ring', x: o.x, y: o.y, r: m.r * .8, r2: o.r * 1.5, life: .26, dur: .26, color: '#8fe4ff', w: 2 * GS.S });
  sparks(B, o.x, o.y, 5, '#bfeaff', .8);
  SFX.play('hit');
}

/* 생물이 공격에 맞았을 때 — 체력 10에서 깎이고 0이면 사라진다 */
function marineHurt(B, m, amount, src, opt) {
  if (!m || m.dead) return 0;
  opt = opt || {};
  let dmg = amount;
  if (!opt.raw && src && src !== m) {
    dmg *= (src.atkMul || 1);
    if (src.buffAtkT > 0) dmg *= 1.25;
  }
  dmg = Math.max(1, Math.round(dmg));
  m.hp -= dmg;
  m.hitFlash = 1;
  if (src && src !== m) {
    src.dmgDealt = (src.dmgDealt || 0) + dmg;
    const n = norm(m.x - src.x, m.y - src.y);
    if (n.x || n.y) { m.vx += n.x * 210 * GS.S; m.vy += n.y * 210 * GS.S; }
  }
  if (B.nums.length < 20) B.nums.push({
    x: m.x + rnd(-6, 6), y: m.y - m.r - 4, vx: rnd(-22, 22), vy: -74,
    life: .72, max: .72, text: String(dmg), color: '#fff0a8', size: 13
  });
  sparks(B, m.x, m.y, 6, '#bfeaff', .9);
  SFX.play('hit');
  if (m.hp <= 0) marineDie(B, m, src);
  return dmg;
}

function marineDie(B, m, src) {
  if (m.dead) return;
  m.dead = true; m.hp = 0; m.koT = 0; m.vx *= .4; m.vy *= .4;
  addFx(B, { t: 'ring', x: m.x, y: m.y, r: m.r * .6, r2: m.r * 3.4, life: .34, dur: .34, color: '#bfeaff', w: 2.4 * GS.S });
  sparks(B, m.x, m.y, 10, '#dff6ff', 1.1);
  SFX.play('whiff');
}

/* ---------- YARE YARE DAZE — 폭주 앰뷸런스 ---------- */
function ambSpawn(B) {
  const S = GS.S, bd = B.bounds;
  const a = spawnBall(B, 'ambulance', { team: -2, isPlayer: false });
  a.isSummon = true; a.isAmbulance = true; a.sumId = 'ambulance';
  a.r = ORA_MAP.ambR * S; a.mass = 9; a.spdMul = 1;
  a.maxHp = ORA_MAP.ambHits; a.hp = ORA_MAP.ambHits;
  a.hits = 0; a.rams = 0;
  a.guard = false; a.guardG = 0; a.guardCd = 999;
  a.cd = { s1: 999, s2: 999, ult: 999, basic: 999 };
  a.awk = 0; a.awkT = 0; a.hamon = 0; a.empower = 0;
  a.spawnT = 0; a.nameT = 0; a.hitFlash = 0;
  a.x = bd.x + bd.w * .5; a.y = bd.y + bd.h * .5;
  a.ang = rnd(0, TAU); a.turnT = .25; a.ramCd = .9;
  a.vx = Math.cos(a.ang) * ORA_MAP.ambSpeed * S;
  a.vy = Math.sin(a.ang) * ORA_MAP.ambSpeed * S;
  a.face = a.ang;
  B.amb = a;
  addFx(B, { t: 'ring', x: a.x, y: a.y, r: a.r * .5, r2: a.r * 4.2, life: .45, dur: .45, color: '#ff6b5a', w: 5 * S });
  sparks(B, a.x, a.y, 20, '#ffb3a8', 1.7);
  callout(B, '삐뽀삐뽀!', '#ff8a8a', '앰뷸런스 폭주');
  B.shake = Math.max(B.shake, 16 * S);
  B.flash = Math.max(B.flash, .2); B.flashColor = '#ffd0d0';
  SFX.play('hiss');
  SFX.play('zap');
}

/* 앰뷸런스 — 아레나 안을 겁나 빠르게 사방으로 돌진하며 벽에서 튕긴다 */
function updateAmbulance(B, dt) {
  const a = B.amb;
  if (!a || a.dead) return;
  const S = GS.S, bd = B.bounds;
  a.turnT = (a.turnT || 0) - dt;
  a.ramCd = Math.max(0, (a.ramCd || 0) - dt);
  a.hitFlash = Math.max(0, (a.hitFlash || 0) - dt * 4);
  const sp = ORA_MAP.ambSpeed * S;
  if (a.turnT <= 0) {
    a.turnT = rnd(.40, .78);
    let tx = null, ty = null;
    if (Math.random() < .58) {                 /* 절반은 가까운 공을 향해, 나머지는 아무 데나 */
      let best = null, b2 = Infinity;
      for (const o of B.balls) {
        if (o.dead || o.isSummon) continue;
        const d = dist2(a.x, a.y, o.x, o.y);
        if (d < b2) { b2 = d; best = o; }
      }
      if (best) { tx = best.x; ty = best.y; }
    }
    if (tx == null) {
      tx = bd.x + rnd(.10, .90) * bd.w;
      ty = bd.y + rnd(.10, .90) * bd.h;
    }
    a.ang = Math.atan2(ty - a.y, tx - a.x) + rnd(-.16, .16);
  }
  a.vx = Math.cos(a.ang) * sp;
  a.vy = Math.sin(a.ang) * sp;
  a.x += a.vx * dt; a.y += a.vy * dt;
  const r = a.r;
  if (a.x - r < bd.x) { a.x = bd.x + r; a.ang = Math.PI - a.ang; }
  if (a.x + r > bd.x + bd.w) { a.x = bd.x + bd.w - r; a.ang = Math.PI - a.ang; }
  if (a.y - r < bd.y) { a.y = bd.y + r; a.ang = -a.ang; }
  if (a.y + r > bd.y + bd.h) { a.y = bd.y + bd.h - r; a.ang = -a.ang; }
  a.x = clamp(a.x, bd.x + r, bd.x + bd.w - r);
  a.y = clamp(a.y, bd.y + r, bd.y + bd.h - r);
  a.face = a.ang;
  /* 지나가는 자리에 속도선 */
  if (Math.random() < .55) {
    addFx(B, { t: 'trail', x: a.x - Math.cos(a.ang) * r * .6, y: a.y - Math.sin(a.ang) * r * .6,
      r: r * .78, life: .22, dur: .22, color: '#ffb3a8' });
  }
  if (a.ramCd <= 0 && B.started && !B.over) {
    for (const o of B.balls) {
      if (o.dead || o.isSummon) continue;
      if (dist(a.x, a.y, o.x, o.y) > a.r + o.r) continue;
      a.ramCd = ORA_MAP.ambHitCd;
      const n = norm(o.x - a.x, o.y - a.y);
      a.rams = (a.rams || 0) + 1;
      dealDamage(B, o, ORA_MAP.ambHitDmg, a, { exact: true, noHamon: true, noAwk: true });
      pushBall(o, n.x || Math.cos(a.ang), n.y || Math.sin(a.ang), ORA_MAP.ambKnock * S);
      B.hitStop = Math.max(B.hitStop, .06);
      B.shake = Math.max(B.shake, 17 * S);
      addFx(B, { t: 'ring', x: o.x, y: o.y, r: o.r * .6, r2: o.r * 3.6, life: .4, dur: .4, color: '#ffb3a8', w: 4 * S });
      addFx(B, { t: 'impact', x: o.x, y: o.y, r: o.r * 1.3, life: .3, dur: .3, color: '#ff6b5a' });
      sparks(B, o.x, o.y, 16, '#ffd7c2', 1.5);
      callout(B, '삐뽀!', '#ff8a8a', '앰뷸런스 ' + a.rams + '번째');
      SFX.play('heavy');
      /* 사라지는 조건은 «플레이어에게 3번 맞을 때» 하나뿐 — 부딪히는 횟수로는 안 사라진다.
         (부딪힐 때마다 3번이면 곧 사라져 «여기저기 돌진»을 볼 틈이 없다) */
    }
  }
}

/* 앰뷸런스가 «맞았을 때» — 3번 맞으면 사라진다 */
function ambHurt(B, a, amount, src, opt) {
  if (!a || a.dead) return 0;
  /* «3번 때리면 사라진다» 는 사람이 조종하는 공의 타격만 센다 — 상대 AI의 견제탄에
     이벤트가 순식간에 끝나 버리지 않게 (플레이어·온라인 게스트 모두 포함) */
  const byHuman = !!(src && (src.isPlayer || src.netCtl));
  if (!byHuman) {
    sparks(B, a.x, a.y, 5, '#ffd7c2', .9);
    if (B.nums.length < 20) B.nums.push({ x: a.x + rnd(-8, 8), y: a.y - a.r - 6, vx: 0, vy: -50,
      life: .5, max: .5, text: '팅!', color: '#ffd7c2', size: 12 });
    return Math.max(1, Math.round(amount));
  }
  a.hits = (a.hits || 0) + 1;
  if (window.__DEBUG_LOG) (GS.dmgLog = GS.dmgLog || []).push([+B.t.toFixed(2), 'ambulance', src ? src.char.id : '-', 1, 'amb']);
  a.hp = Math.max(0, ORA_MAP.ambHits - a.hits);
  a.hitFlash = 1;
  if (B.nums.length < 20) B.nums.push({
    x: a.x + rnd(-10, 10), y: a.y - a.r - 6, vx: rnd(-16, 16), vy: -70,
    life: .8, max: .8, text: a.hits + ' / ' + ORA_MAP.ambHits, color: '#ffd7a8', size: 14
  });
  sparks(B, a.x, a.y, 10, '#ffd7c2', 1.2);
  SFX.play('clash');
  if (a.hits >= ORA_MAP.ambHits) ambDie(B, a, false);
  return Math.max(1, Math.round(amount));
}

function ambDie(B, a, byRam) {
  if (!a || a.dead) return;
  a.dead = true; a.hp = 0; a.koT = 0;
  if (B.amb === a) B.amb = null;
  addFx(B, { t: 'ring', x: a.x, y: a.y, r: a.r * .4, r2: a.r * 5, life: .5, dur: .5, color: '#ffd7c2', w: 5 * GS.S });
  addFx(B, { t: 'impact', x: a.x, y: a.y, r: a.r * 1.8, life: .4, dur: .4, color: '#ff6b5a' });
  sparks(B, a.x, a.y, 26, '#ffb3a8', 2.0);
  sparks(B, a.x, a.y, 14, '#ffffff', 1.4);
  B.shake = Math.max(B.shake, 22 * GS.S);
  B.hitStop = Math.max(B.hitStop, .08);
  callout(B, byRam ? '다 처치!' : '앰뷸런스 격파!', '#ffd7c2', '사라진다');
  SFX.play('ko');
}

/* ============================================================
   😭 «훌륭한 경치»(view) 맵 — 거대 죠셉 박치기 (#7460 · #7482)
   · 판이 시작되고 30초가 지나면 그 판에서 «딱 한 번» 50% 확률로 등장한다.
   · 사용자가 보낸 얼굴 그림을 원형으로 오려 플레이어 공 반지름의 2배 크기로 세우고,
     사용자가 고른 음원(«시저어어어», 6.8초)을 그대로 틀면서
     가장 가까운 플레이어를 향해 개빠르게(플레이어 상한의 두 배 이상) 돌진해 박아 넣는다.
   · 체력 200 — 플레이어의 기본 공격·스킬에 맞아 체력이 0 이 되면 격파되고,
     소리가 끝날 때까지 살아 있으면 그때 사라진다.
   ============================================================ */
const VIEW_JOS = {
  at: 30,        /* 등장 판정 시각 — 판 시작 후 (초) */
  chance: .5,    /* 50% */
  rMul: 2,       /* 플레이어 공 반지름 × 2 */
  hp: 200,       /* 체력 (#7482) */
  spd: 1750,     /* 돌진 속도 (×S) — 플레이어 상한 760 의 두 배 이상 «개빠르게» */
  dmg: 32,       /* 박치기 피해 — 1:1 피해 배율 0.8 을 거쳐 약 26 */
  knock: 1150,   /* 넉백 — 그대로 벽까지 날아가 벽꿍으로 이어진다 */
  hitCd: .55,    /* 같은 공을 다시 박는 간격 */
  aimEvery: .16, /* 재조준 간격 (벽에 튕기면 바로 다시 조준) */
  dur: 6.8       /* 음원 길이 — 소리가 끝나면 사라진다 */
};

/* 가장 가까운 «플레이어» 공 — 소환수와 자기 자신은 빼고 고른다 */
function viewJosTarget(B, j) {
  const px = j ? j.x : (B.bounds.x + B.bounds.w / 2);
  const py = j ? j.y : (B.bounds.y + B.bounds.h / 2);
  let best = null, bd = Infinity;
  for (const o of B.balls) {
    if (o === j || o.dead || o.isViewJos || o.isSummon) continue;
    const d = dist2(px, py, o.x, o.y);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}

/* 온라인 게스트 화면용 — 호스트가 보낸 자리·체력만 받아 그리는 빈 몸 */
function viewJosGuestSpawn(B) {
  if (!B) return null;
  const j = spawnBall(B, 'joseph2', { team: 2, isPlayer: false });
  j.isViewJos = true;
  j.portrait = 'view_jos';
  j.r = 30 * GS.S;
  j.hp = j.maxHp = VIEW_JOS.hp;
  j.atkMul = 1; j.takenMul = 1; j.mass = 9; j.spdMul = 1;
  j.guard = false; j.guardG = 0; j.guardCd = 999;
  j.spawnT = 0; j.vt = 0; j.ramCd = {}; j.trail = [];
  return j;
}

/* 등장 — 무대 반대편 구석에서 튀어나와 그 자리에서 소리가 터진다 */
function viewJosSpawn(B) {
  if (!B || B.viewJos) return null;
  const S = GS.S, bx = B.bounds;
  const cx = bx.x + bx.w / 2, cy = bx.y + bx.h / 2;
  const target = (B.player && !B.player.dead) ? B.player : viewJosTarget(B, null);
  const r = Math.max(10, (target ? target.r : 22 * S) * VIEW_JOS.rMul);

  /* 목표에서 가장 먼 구석 — 아레나를 가로질러 돌진해 온다 */
  const pad = r + 2 * S;
  const cand = [
    { x: bx.x + pad, y: bx.y + pad },
    { x: bx.x + bx.w - pad, y: bx.y + pad },
    { x: bx.x + pad, y: bx.y + bx.h - pad },
    { x: bx.x + bx.w - pad, y: bx.y + bx.h - pad }
  ];
  let spot = cand[0], far = -1;
  for (const c of cand) {
    const d = target ? dist2(c.x, c.y, target.x, target.y) : dist2(c.x, c.y, cx, cy);
    if (d > far) { far = d; spot = c; }
  }

  const j = spawnBall(B, 'joseph2', { team: 2, isPlayer: false });
  j.isViewJos = true;
  j.portrait = 'view_jos';
  j.r = r;
  j.hp = j.maxHp = VIEW_JOS.hp;
  j.atkMul = 1; j.takenMul = 1; j.mass = 9; j.spdMul = 1;
  j.guard = false; j.guardG = 0; j.guardCd = 999; j.guardBrokenT = 0;
  j.x = spot.x; j.y = spot.y; j.vx = 0; j.vy = 0;
  j.dead = false; j.koT = 0; j.spawnT = 0; j.hitFlash = 0;
  j.vt = 0; j.ramCd = {}; j.aimT = 0; j.leaving = false; j.tgt = target;
  const n = target ? norm(target.x - j.x, target.y - j.y) : { x: 0, y: 1 };
  j.dir = { x: n.x || 0, y: n.y || 1 };
  j.face = Math.atan2(j.dir.y, j.dir.x);
  B.viewJos = j;

  /* 등장 연출 + «시저어어어» */
  B.shake = Math.max(B.shake, 14 * S);
  B.flash = Math.max(B.flash, .2); B.flashColor = '#ffd7e6';
  addFx(B, { t: 'ring', x: j.x, y: j.y, r: j.r * .4, r2: j.r * 5.0, life: .5, dur: .5, color: '#ffb3d9', w: 4 * S });
  addFx(B, { t: 'impact', x: j.x, y: j.y, r: j.r * 1.2, life: .34, dur: .34, color: '#ffe6f1' });
  sparks(B, j.x, j.y, 22, '#ffd0e6', 1.9);
  callout(B, '죠셉?!', '#ffd0e6', 'SHIZAAAAAA');
  if (B.nums.length < 20) B.nums.push({ x: j.x, y: j.y - j.r - 10, vx: 0, vy: -50, life: 1.0, max: 1.0, text: '죠셉!!', color: '#ffd0e6', size: 22 });
  try { if (typeof VIEWVOICE !== 'undefined') VIEWVOICE.play('shiza'); } catch (e) {}

  /* 검증용 기록 — 언제·어디에·얼마 크기로 나왔는지 */
  GS.viewJosLog = GS.viewJosLog || [];
  GS.viewJosLog.push({ at: +(B.t || 0).toFixed(2), x: Math.round(j.x), y: Math.round(j.y), r: Math.round(j.r), hp: j.maxHp });
  if (GS.viewJosLog.length > 20) GS.viewJosLog.shift();
  return j;
}

/* 퇴장 — 소리가 끝났는데 살아 있으면 연기처럼 흩어진다 */
function viewJosLeave(B, j) {
  if (!j || j.dead) return;
  const S = GS.S;
  j.leaving = true; j.dead = true; j.koed = true; j.koT = 0;
  try { if (typeof VIEWVOICE !== 'undefined') VIEWVOICE.stopAll(); } catch (e) {}
  addFx(B, { t: 'ring', x: j.x, y: j.y, r: j.r * .5, r2: j.r * 4.2, life: .5, dur: .5, color: '#ffd0e6', w: 3 * S });
  sparks(B, j.x, j.y, 16, '#ffd0e6', 1.4);
  callout(B, '…훌륭한 경치다', '#ffd0e6', 'WHAT A GREAT VIEW');
  GS.viewJosEnd = { at: +(B.t || 0).toFixed(2), hp: Math.round(j.hp), ko: false };
}

/* 매 프레임 — 재조준 → 돌진 → 벽 튕김 → 박치기 */
function viewJosControl(B, j, dt) {
  const S = GS.S, bx = B.bounds;
  j.vt = (j.vt || 0) + dt;
  for (const k in j.ramCd) if (j.ramCd[k] > 0) j.ramCd[k] = Math.max(0, j.ramCd[k] - dt);
  /* 잔상 나이 — 맞아 쓰러진 뒤에도 깔끔이 사라지게 */
  for (let i = (j.trail || []).length - 1; i >= 0; i--) {
    const t = j.trail[i];
    t.life = (t.life || .26) - dt;
    if (t.life <= 0) j.trail.splice(i, 1);
  }

  /* 체력 0 — 이미 쓰러졌다. 거두는 일은 updateViewJosEvent 가 매 프레임 맡는다 (#7482) */
  if (j.dead) return;
  /* 소리가 끝날 때까지 살아 있었다 — 퇴장 */
  if (j.vt >= VIEW_JOS.dur) { viewJosLeave(B, j); return; }

  /* 가장 가까운 플레이어를 향해 다시 조준 */
  j.aimT = (j.aimT || 0) - dt;
  const tgt = viewJosTarget(B, j);
  if (tgt && (j.aimT <= 0 || !j.tgt || j.tgt.dead)) {
    j.aimT = VIEW_JOS.aimEvery;
    const n = norm(tgt.x - j.x, tgt.y - j.y);
    if (n.l > .001) j.dir = { x: n.x, y: n.y };
    j.tgt = tgt;
  }

  /* 개빠르게 돌진 */
  const sp = VIEW_JOS.spd * S;
  j.vx = j.dir.x * sp; j.vy = j.dir.y * sp;
  j.x += j.vx * dt; j.y += j.vy * dt;
  j.face = Math.atan2(j.dir.y, j.dir.x);
  /* 너무 빨라 순간이동처럼 보이지 않게 잔상을 남긴다 */
  if (Math.random() < .85) j.trail.push({ x: j.x, y: j.y, r: j.r * .92, life: .26 });
  if (j.trail.length > 14) j.trail.splice(0, j.trail.length - 14);

  /* 벽 — 튕겨 나오며 그대로 다시 파고든다 */
  let wall = false;
  if (j.x - j.r < bx.x) { j.x = bx.x + j.r; j.dir.x = Math.abs(j.dir.x); wall = true; }
  else if (j.x + j.r > bx.x + bx.w) { j.x = bx.x + bx.w - j.r; j.dir.x = -Math.abs(j.dir.x); wall = true; }
  if (j.y - j.r < bx.y) { j.y = bx.y + j.r; j.dir.y = Math.abs(j.dir.y); wall = true; }
  else if (j.y + j.r > bx.y + bx.h) { j.y = bx.y + bx.h - j.r; j.dir.y = -Math.abs(j.dir.y); wall = true; }
  if (wall) {
    sparks(B, j.x, j.y, 10, '#ffe1ef', 1.4);
    addFx(B, { t: 'ring', x: j.x, y: j.y, r: j.r * .6, r2: j.r * 2.2, life: .3, dur: .3, color: '#ffc4de', w: 3 * S });
    B.shake = Math.max(B.shake, 7 * S);
    SFX.play('wall');
    j.aimT = 0;                       /* 벽에 부딪힌 김에 다시 조준 */
  }

  /* 박치기 — 닿은 공마다 0.55초에 한 번 강한 피해 + 넉백 */
  for (const p of B.balls) {
    if (p === j || p.dead || p.isViewJos) continue;
    const d = dist(j.x, j.y, p.x, p.y);
    const min = j.r + p.r;
    if (d > min) continue;
    const nx = d > .001 ? (p.x - j.x) / d : 1;
    const ny = d > .001 ? (p.y - j.y) / d : 0;
    if (!(j.ramCd[p.id] > 0)) {
      j.ramCd[p.id] = VIEW_JOS.hitCd;
      dealDamage(B, p, VIEW_JOS.dmg, j, { defPierce: .15, tag: 'viewjos' });
      pushBall(p, nx, ny, VIEW_JOS.knock * S);
      p.stun = Math.max(p.stun || 0, .22);
      B.hitStop = Math.max(B.hitStop, .045);
      B.shake = Math.max(B.shake, 12 * S);
      B.flash = Math.max(B.flash, .07); B.flashColor = '#fff';
      sparks(B, (j.x + p.x) / 2, (j.y + p.y) / 2, 14, '#ffd9e8', 1.6);
      addFx(B, { t: 'impact', x: p.x, y: p.y, r: p.r * 1.2, life: .3, dur: .3, color: '#ffd9e8' });
      SFX.play('heavy');
      if (B.nums.length < 20) B.nums.push({ x: p.x, y: p.y - p.r - 12, vx: rnd(-10, 10), vy: -70, life: .9, max: .9, text: '박치기!', color: '#ffd0e6', size: 15 });
      callout(B, '박치기!', '#ffd0e6', 'SHIZAAAAAA');
      GS.viewJosHits = (GS.viewJosHits || 0) + 1;
    }
    /* 거대한 몸이 공을 밀어낸다 — 겹쳐서 끼지 않게 */
    const over = min - d;
    if (over > 0) { p.x += nx * over * .85; p.y += ny * over * .85; }
  }
}

/* 판 시작 후 30초 — 그 판에서 딱 한 번, 50% 확률 (#7460 · #7482)
   다른 맵 이벤트와 같은 시계 모양(B.vjT 카운트다운)을 쓴다 — updateMapEvents 가 부른다. */
function updateViewJosEvent(B, dt) {
  if (!B) return;
  /* 이미 나온 거대 죠셉 — 격파·퇴장 정리는 판 시계와 상관없이 매 프레임 한다 (#7482) */
  const cur = B.viewJos;
  if (cur) {
    if (cur.dead) {
      if (!cur.koed) {
        cur.koed = true;
        try { if (typeof VIEWVOICE !== 'undefined') VIEWVOICE.stopAll(); } catch (e) {}
        callout(B, '거대 죠셉 격파!', '#ffe38a', 'SHIZAAAAAA');
        if (B.nums.length < 20) B.nums.push({ x: cur.x, y: cur.y - cur.r - 14, vx: 0, vy: -60, life: 1.1, max: 1.1, text: '격파!', color: '#ffe38a', size: 24 });
        B.shake = Math.max(B.shake, 12 * GS.S);
        GS.viewJosEnd = { at: +(B.t || 0).toFixed(2), hp: 0, ko: true };
      }
      if ((cur.koT || 0) > .95) {
        B.viewJos = null;
        const i = B.balls.indexOf(cur);
        if (i >= 0) B.balls.splice(i, 1);
      }
    } else if ((cur.vt || 0) >= VIEW_JOS.dur) {
      viewJosLeave(B, cur);
    }
  }
  if (GS.mapId !== 'view') return;
  if (!B.started || B.over || B.viewJosFired) return;
  /* 30초 시계 — 카운트다운이 끝난 뒤부터 잰다 */
  B.vjT = (typeof B.vjT === 'number') ? B.vjT - dt : VIEW_JOS.at;
  if (B.vjT > 0) return;
  B.vjT = 0;
  B.viewJosFired = true;
  /* 검증 훅 — GS.viewJosRollOv 를 넣어 두면 그 값으로 판정한다 */
  const roll = (typeof GS.viewJosRollOv === 'number') ? GS.viewJosRollOv : Math.random();
  B.viewJosRoll = Math.round(roll * 1000) / 1000;
  GS.viewJosRolls = GS.viewJosRolls || [];
  GS.viewJosRolls.push(B.viewJosRoll);
  if (GS.viewJosRolls.length > 40) GS.viewJosRolls.shift();
  if (roll < VIEW_JOS.chance) viewJosSpawn(B);
}
