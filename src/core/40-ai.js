/* ============================================================
   AI — steering + skill usage for CPU balls (and AUTO mode)
   ============================================================ */
const AI_PREF = {
  jonathan : { near: 40,  far: 240 },
  zeppeli  : { near: 108, far: 245 },
  speedwagon:{ near: 130, far: 300 },
  dire     : { near: 40,  far: 280 },
  straizo  : { near: 120, far: 340 },
  tonpetty : { near: 70,  far: 250 },
  dio      : { near: 90,  far: 290 },
  bruford  : { near: 60,  far: 270 },
  tarkus   : { near: 50,  far: 250 },
  jack     : { near: 40,  far: 260 },
  wangchan : { near: 150, far: 340 },
  doobie   : { near: 110, far: 320 },
  jotaro   : { near: 70,  far: 250 },
  dio3     : { near: 100, far: 290 },
  josuke   : { near: 80,  far: 260 },
  giorno   : { near: 70,  far: 260 },
  jotaro4  : { near: 70,  far: 250 },
  jotaro5  : { near: 70,  far: 250 },
  jotaro6  : { near: 70,  far: 250 },
  dio6     : { near: 100, far: 290 },
  jolyne   : { near: 90,  far: 280 },
  joseph2  : { near: 120, far: 330 },
  joseph3  : { near: 140, far: 340 },
  joseph4  : { near: 145, far: 340 },
  caesar   : { near: 170, far: 380 },
  straizo2 : { near: 150, far: 360 },
  lisalisa : { near: 80,  far: 300 }
};
const AI_RANGE = {
  jonathan : { s1: [0, 300], s2: [0, 210], ult: [0, 430] },
  zeppeli  : { s1: [120, 600], s2: [30, 330], ult: [0, 430] },
  speedwagon:{ s1: [110, 460], s2: [0, 999], ult: [0, 420] },
  dire     : { s1: [30, 400], s2: [90, 560], ult: [0, 430] },
  straizo  : { s1: [0, 165], s2: [90, 540], ult: [0, 430] },
  tonpetty : { s1: [0, 280], s2: [0, 175], ult: [0, 430] },
  dio      : { s1: [0, 620], s2: [90, 540], ult: [0, 430], ultS3: [0, 168] },
  bruford  : { s1: [50, 270], s2: [20, 380], ult: [0, 430] },
  tarkus   : { s1: [60, 430], s2: [0, 195], ult: [0, 420] },
  jack     : { s1: [110, 520], s2: [30, 400], ult: [0, 430] },
  wangchan : { s1: [110, 540], s2: [0, 300], ult: [0, 420] },
  doobie   : { s1: [110, 560], s2: [40, 310], ult: [0, 430] },
  jotaro   : { s1: [0, 190], s2: [80, 600], ult: [0, 430] },
  dio3     : { s1: [0, 190], s2: [40, 620], ult: [0, 430] },
  josuke   : { s1: [0, 190], s2: [40, 520], ult: [0, 430] },
  giorno   : { s1: [0, 190], s2: [0, 230], ult: [0, 430] },
  jotaro4  : { s1: [0, 190], s2: [80, 600], ult: [0, 430] },
  jotaro5  : { s1: [0, 190], s2: [80, 600], ult: [0, 430] },
  jotaro6  : { s1: [0, 190], s2: [80, 600], ult: [0, 430] },
  dio6     : { s1: [0, 190], s2: [40, 620], ult: [0, 430] },
  jolyne   : { s1: [60, 330], s2: [0, 190], ult: [0, 430] },
  joseph2  : { s1: [80, 460], s2: [100, 560], ult: [0, 430] },
  joseph3  : { s1: [70, 330], s2: [0, 175], ult: [0, 430] },
  joseph4  : { s1: [70, 330], s2: [0, 175], ult: [0, 430] },
  caesar   : { s1: [110, 520], s2: [110, 560], ult: [0, 430] },
  straizo2 : { s1: [90, 540], s2: [120, 600], ult: [0, 430] },
  lisalisa : { s1: [60, 330], s2: [0, 190], ult: [0, 430] }
};

function aiControl(B, b, dt) {
  const ai = b.ai;
  const tgt = nearestEnemy(B, b);
  ai.target = tgt;
  if (!tgt || !B.started) {
    b.move.x *= .8; b.move.y *= .8;
    return;
  }
  const d = dist(b.x, b.y, tgt.x, tgt.y) || 1;
  const nx = (tgt.x - b.x) / d, ny = (tgt.y - b.y) / d;
  const pref = AI_PREF[b.char.id] || { near: 60, far: 260 };
  const S = GS.S;

  /* 각성 — 게이지가 100%면 전투 중에 바로 틀어 올린다 */
  if (b.awkT <= 0 && b.awk >= AWK.max - .01 && d < 460 * S && Math.random() < .35) awaken(B, b);

  let mx = nx, my = ny;
  if (d < pref.near) { mx = -nx * .55 + -ny * .35; my = -ny * .55 + nx * .35; }
  else if (d < pref.far) {
    // circle-strafe while keeping contact range
    const s = Math.sin(B.t * 1.3 + b.id * 2.1);
    mx = nx * .55 - ny * s * .85;
    my = ny * .55 + nx * s * .85;
  } else {
    // lob a slight arc instead of a straight line
    const s = Math.sin(B.t * .9 + b.id) * .35;
    mx = nx - ny * s; my = ny + nx * s;
  }

  // wall avoidance
  const bx = B.bounds, m = 74 * S;
  if (b.x < bx.x + m) mx += (1 - (b.x - bx.x) / m) * 1.5;
  if (b.x > bx.x + bx.w - m) mx -= (1 - (bx.x + bx.w - b.x) / m) * 1.5;
  if (b.y < bx.y + m) my += (1 - (b.y - bx.y) / m) * 1.5;
  if (b.y > bx.y + bx.h - m) my -= (1 - (bx.y + bx.h - b.y) / m) * 1.5;

  // dodge incoming shots
  for (const p of B.projs) {
    if (p.owner && p.owner.team === b.team) continue;
    const dx = b.x - p.x, dy = b.y - p.y;
    const vl = Math.hypot(p.vx, p.vy) || 1;
    const along = (dx * p.vx + dy * p.vy) / vl;
    if (along > 0 && along < 210 * S) {
      const cross = (dx * -p.vy + dy * p.vx) / vl;
      const side = cross > 0 ? -1 : 1;
      mx += (-p.vy / vl) * side * 1.1;
      my += (p.vx / vl) * side * 1.1;
    }
  }
  // a little spread in free-for-all / ⚔️ 2:2 team mode so bots don't stack
  if (B.mode === 'ffa' || B.mode === '2v2') {
    for (const o of B.balls) {
      if (o === b || o.dead) continue;
      const dd = dist(o.x, o.y, b.x, b.y);
      if (dd < b.r * 4.2 && dd > 1) {
        const f = (1 - dd / (b.r * 4.2)) * .9;
        mx += (b.x - o.x) / dd * f; my += (b.y - o.y) / dd * f;
      }
    }
  }

  // unstick: if jammed in a corner or against another ball, shove free
  const speed = Math.hypot(b.vx, b.vy);
  if (speed < 55 * S) { ai.stuck = (ai.stuck || 0) + dt; } else ai.stuck = 0;
  if (ai.stuck > .55) {
    ai.stuck = 0;
    const ang = Math.atan2(b.y - (B.bounds.y + B.bounds.h / 2), b.x - (B.bounds.x + B.bounds.w / 2)) + rnd(-.7, .7);
    b.vx += Math.cos(ang) * 300 * S;
    b.vy += Math.sin(ang) * 300 * S;
  }
  // stronger wall push
  if (b.x < bx.x + 90 * S) mx += 1.1;
  if (b.x > bx.x + bx.w - 90 * S) mx -= 1.1;
  if (b.y < bx.y + 90 * S) my += 1.1;
  if (b.y > bx.y + bx.h - 90 * S) my -= 1.1;

  const l = Math.hypot(mx, my) || 1;
  const wobble = 1 + Math.sin(B.t * 2.1 + b.id) * .06;
  b.move.x = (mx / l) * ai.mag * wobble;
  b.move.y = (my / l) * ai.mag * wobble;

  // ---- 방어 ----
  aiGuard(B, b, dt, tgt, d);

  // ---- skills ----
  ai.castGap -= dt;
  if (ai.castGap <= 0 && !b.dead) {
    aiTryCast(B, b, tgt, d);
  }
}

/* CPU도 상황을 보고 가드를 올린다 — 다가오는 탄·돌진·비트다운 잡기·근접 압박 */
function aiGuard(B, b, dt, tgt, d) {
  const ai = b.ai;
  ai.guardCd = Math.max(0, (ai.guardCd || 0) - dt);
  ai.guardHold = Math.max(0, (ai.guardHold || 0) - dt);
  if (b.charge) { ai.guardWant = false; return; }   // 충전 중에는 가드를 못 올린다

  if (b.guard) {
    // 정해둔 시간만 버티고 바로 내린다(터틀링 방지)
    ai.guardWant = ai.guardHold > 0 && b.guardG > 7 && b.stun <= 0;
    if (!ai.guardWant) {
      ai.guardWant = false;
      ai.guardCd = Math.max(ai.guardCd, rnd(1.1, 2.4));
    }
    return;
  }
  ai.guardWant = false;
  if (ai.guardCd > 0 || b.guardG < 30 || b.stun > 0) return;
  const S = GS.S, hpFrac = b.hp / b.maxHp;

  // 위협이 닿기까지 남은 시간(초)
  let soon = 9;
  for (const p of B.projs) {
    if (!p.owner || p.owner.team === b.team) continue;
    const dx = b.x - p.x, dy = b.y - p.y;
    const vl = Math.hypot(p.vx, p.vy) || 1;
    const along = (dx * p.vx + dy * p.vy) / vl;
    if (along <= 0 || along > 360 * S) continue;
    const cross = Math.abs((dx * -p.vy + dy * p.vx) / vl);
    if (cross > (b.r + p.r) * 2.1) continue;
    soon = Math.min(soon, along / vl);
  }
  for (const o of B.balls) {
    if (o.dead || o.team === b.team) continue;
    const dd = dist(b.x, b.y, o.x, o.y) - b.r - o.r;
    const sp = Math.hypot(o.vx, o.vy) || 1;
    if (o.bdSeek) {
      soon = Math.min(soon, Math.max(.01, dd / sp));
    } else if (o.dash && dd < 300 * S) {
      const toward = (o.vx * (b.x - o.x) + o.vy * (b.y - o.y)) / (sp * (dd + b.r + o.r + 1));
      if (toward > .45) soon = Math.min(soon, Math.max(.02, dd / sp));
    }
  }
  const pressed = tgt && !tgt.dead && d < 170 * S + b.r && (hpFrac < .55 || tgt.castFlash > 0 || tgt.dash);

  // 피가 적을수록 더 일찍, 더 자주 막는다
  const window = .42 + (1 - hpFrac) * .38;
  if (soon < window || (pressed && Math.random() < .3)) {
    if (Math.random() < .42 + .4 * ai.aggr) {
      if (raiseGuard(B, b)) {
        ai.guardWant = true;
        ai.guardHold = soon < .3 ? rnd(.36, .66) : rnd(.55, 1.0);
        ai.guardCd = rnd(1.1, 2.4);
      }
    } else {
      ai.guardCd = rnd(.35, .8);     // 이번 위협은 그냥 맞는다
    }
  }
}

function aiTryCast(B, b, tgt, d) {
  if (b.guard) { b.ai.castGap = Math.max(b.ai.castGap, .15); return; }
  if (b.char.id === 'jonathan') { aiJonathanCast(B, b, tgt, d); return; }
  const range = AI_RANGE[b.char.id];
  if (!range) return;
  const hpFrac = b.hp / b.maxHp;
  const ready = { s1: b.cd.s1 <= 0, s2: b.cd.s2 <= 0, ult: b.cd.ult <= 0 && (isAwakened(b) || !!b.char.s3) };

  const inR = k => d >= range[k][0] && d <= range[k][1] * GS.S;

  // aim roughly at the target before firing
  const dot = (b.aim.x * (tgt.x - b.x) + b.aim.y * (tgt.y - b.y)) / (dist(b.x, b.y, tgt.x, tgt.y) || 1);
  const aimed = dot > .72;

  let choice = null;


  const crowd = B.balls.length > 8;
  /* 3번 자리 — 각성 전 «WRYYYY!» 는 디오 중심 360° 원(R175)이라 그보다 멀면 헛수고다 */
  const ultRange = (!isAwakened(b) && b.char.s3 && range.ultS3) ? range.ultS3 : range.ult;
  const ultPace = crowd ? (B.t - (B.lastBdT === undefined ? -9 : B.lastBdT) > 4.5) : true;
  if (ready.ult && !B.bd && ultPace && B.t > 5 && d >= ultRange[0] && d <= ultRange[1] * GS.S
      && (d < 400 * GS.S || hpFrac < .5 || Math.random() < .35)) choice = 'ult';

  if (!choice && ready.s2 && inR('s2')) {
    if (b.char.id === 'speedwagon') {
      if (hpFrac < .72 || (b.buffSpdT <= 0 && Math.random() < .25)) choice = 's2';
    } else if (b.char.id === 'tonpetty') {
      if (hpFrac < .85 || d < 150 * GS.S) choice = 's2';
    } else if (aimed) choice = 's2';
  }
  if (!choice && ready.s1 && inR('s1') && aimed) {
    if (b.char.id === 'tonpetty') {
      if (Math.random() < .5) choice = 's1';
    } else choice = 's1';
  }
  if (!choice && ready.s1 && inR('s1') && !aimed && Math.random() < .35) choice = 's1';

  if (choice) {
    castSkill(B, b, choice);
    b.ai.castGap = rnd(.35, 1.15) * (b.ai.aggr > .7 ? .8 : 1.2);
  } else {
    // 기본 공격 — 사거리 안이고 대충 겨냥됐으면 계속 친다
    const bc = basicOf(b.char.id);
    const br = (bc.kind === 'melee' ? bc.reach : 320) * GS.S + tgt.r;
    if (b.cd.basic <= 0 && d < br && dot > .45) {
      castSkill(B, b, 'basic');
      b.ai.castGap = rnd(.16, .38);
      return;
    }
    b.ai.castGap = rnd(.12, .35);
  }
}

/* 죠나단 AI — 충전해서 돌진하고, 표식을 남겨 다시 베고, 결계를 연다 */
function aiJonathanCast(B, b, tgt, d) {
  const S = GS.S, hpFrac = b.hp / b.maxHp;
  const ready = { s1: b.cd.s1 <= 0, s2: b.cd.s2 <= 0, ult: b.cd.ult <= 0 && (isAwakened(b) || !!b.char.s3) };
  const dd = dist(b.x, b.y, tgt.x, tgt.y) || 1;
  const aimed = (b.aim.x * (tgt.x - b.x) + b.aim.y * (tgt.y - b.y)) / dd > .55;
  const mark = markedTarget(B, b);

  if (ready.ult && !B.bd && !B.cutin && !b.domain && B.t > 5 && d < 400 * S && (d < 320 * S || hpFrac < .6)) {
    castSkill(B, b, 'ult');
    b.ai.castGap = rnd(1.4, 2.6);
    return;
  }
  if (b.recast && mark) {
    castSkill(B, b, 's2');
    b.ai.castGap = rnd(.9, 1.7);
    return;
  }
  if (ready.s2 && d < 195 * S && aimed) {
    castSkill(B, b, 's2');
    b.ai.castGap = rnd(.5, 1.1);
    return;
  }
  if (ready.s1 && !b.charge && d < 340 * S && aimed) {
    if (beginHamonCharge(B, b)) {
      b.ai.chargeHold = clamp(dd / (1000 * S), .2, 1.0);
      b.ai.castGap = rnd(1.5, 2.4);
      return;
    }
  }
  // 기본 공격 — 파문 게이지를 계속 채우면서 견제
  const bc = basicOf(b.char.id);
  if (b.cd.basic <= 0 && d < bc.reach * S + tgt.r && aimed) {
    castSkill(B, b, 'basic');
    b.ai.castGap = rnd(.16, .4);
    return;
  }
  b.ai.castGap = rnd(.15, .4);
}
