/* ============================================================
   SFX — tiny WebAudio synth (no external files)
   ============================================================ */
const SFX = (() => {
  let ac = null, master = null, noiseBuf = null, muted = false, volume = 1;
  const lastAt = {};
  const LIMIT = { bounce:.035, hit:.028, slash:.04, zap:.05, shoot:.05, heal:.15, bdhit:.015, bdhit2:.015, guardHit:.05, guardUp:.05, justGuard:.06, guardBreak:.15, guardCrush:.15, impact:.035, clash:.05, m1a:.02, m1b:.02, m1c:.025, m1f:.05, crunch:.07, whirl:.3, icebreak:.12,
    slotTick:.022, slotStop:.12, lever:.16 };

  function ctx() {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        /* 🔈 효과음도 «하나의» AudioContext 를 쓴다 (#9216 노래 끊김).
           폰에서는 AudioContext 가 둘이면 서로 오디오 출력을 뺏으며
           배경음악이 뚝뚝 끊기는 일이 생긴다 — 엔진(AUDIO_ENGINE)의 것을 빌려 쓴다.
           엔진이 없거나 만들지 못하면 예전처럼 자기 것을 만든다. */
        let shared = null;
        try {
          if (typeof AUDIO_ENGINE !== 'undefined' && AUDIO_ENGINE && AUDIO_ENGINE.ctx) shared = AUDIO_ENGINE.ctx();
        } catch (e2) { shared = null; }
        ac = shared || new AC();
        master = ac.createGain();
        master.gain.value = .55 * volume;   /* 효과음 설정값 — 설정 화면 슬라이더가 여기에 곱해진다 */
        master.connect(ac.destination);
        const len = Math.floor(ac.sampleRate * .5);
        noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    } catch (e) { return null; }
  }
  function env(node, peak, a, d, t0) {
    const g = node.gain;
    g.cancelScheduledValues(t0);
    g.setValueAtTime(0.0001, t0);
    g.exponentialRampToValueAtTime(Math.max(peak, .0002), t0 + a);
    g.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }
  function tone(freq, freq2, dur, type, peak, delay) {
    const c = ctx(); if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (freq2 && freq2 !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(freq2, 20), t0 + dur);
    env(g, peak, Math.min(.012, dur * .25), dur, t0);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + .05);
  }
  function noise(dur, peak, hp, lp, delay, q) {
    const c = ctx(); if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const s = c.createBufferSource(); s.buffer = noiseBuf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.setValueAtTime(lp || 1800, t0);
    bp.Q.value = q || .9;
    if (hp) bp.frequency.exponentialRampToValueAtTime(hp, t0 + dur);
    const g = c.createGain();
    env(g, peak, .004, dur, t0);
    s.connect(bp); bp.connect(g); g.connect(master);
    s.start(t0); s.stop(t0 + dur + .05);
  }

  const lib = {
    ui()    { tone(720, 980, .06, 'square', .10); },
    select(){ tone(520, 780, .09, 'triangle', .12); tone(1040, 1300, .1, 'sine', .06, .05); },
    count() { tone(440, 440, .09, 'square', .12); noise(.05, .05, 900, 900); },
    go()    { tone(660, 1320, .22, 'square', .14); tone(330, 660, .25, 'sawtooth', .08); },
    bounce(){ noise(.06, .16, 2600, 700, 0, 1.4); tone(150, 70, .09, 'sine', .16); },
    wall()  { noise(.05, .1, 2000, 500, 0, 1.2); },
    hit()   { noise(.09, .2, 1400, 200, 0, .8); tone(220, 60, .12, 'square', .12); },
    heavy() { noise(.16, .26, 900, 90, 0, .7); tone(120, 40, .2, 'sawtooth', .18); },
    slash() { noise(.13, .18, 5200, 900, 0, 1.6); tone(1400, 400, .1, 'sawtooth', .07); },
    /* 토네이도 오버 드라이브 — 휘돌아 오르는 바람소리 */
    whirl() { noise(.32, .2, 4200, 620, 0, 1.15); tone(260, 980, .3, 'sawtooth', .06); tone(120, 52, .34, 'sine', .09, .05); noise(.12, .1, 2600, 800, .16, 1.4); },
    zap()   { tone(900, 180, .18, 'square', .12); tone(1800, 400, .14, 'sine', .07); },
    hamon() { tone(520, 1560, .3, 'sine', .1); tone(780, 2340, .26, 'triangle', .05); },
    shoot() { noise(.07, .12, 3000, 1200, 0, 1.1); tone(700, 300, .08, 'square', .06); },
    beam()  { tone(1300, 260, .32, 'sawtooth', .09); noise(.3, .1, 6000, 800, 0, 1.8); },
    heal()  { tone(600, 900, .22, 'sine', .09); tone(900, 1350, .26, 'sine', .06, .09); },
    buff()  { tone(400, 800, .18, 'triangle', .08); tone(600, 1200, .2, 'triangle', .06, .08); },
    ko()    { noise(.5, .30, 500, 60, 0, .6); tone(160, 30, .55, 'sawtooth', .22); tone(90, 40, .6, 'sine', .18); },
    ult()   { tone(200, 900, .35, 'sawtooth', .12); noise(.4, .16, 300, 4000, 0, .7); },
    bdstart() { tone(140, 720, .42, 'sawtooth', .14); noise(.45, .18, 200, 5200, 0, .6); tone(900, 1800, .3, 'square', .06, .1); },
    bdgrab()  { noise(.22, .26, 700, 90, 0, .7); tone(110, 55, .3, 'square', .2); tone(1500, 300, .16, 'sawtooth', .07, .04); },
    bdhit()   { noise(.07, .22, 2200, 140, 0, 1.1); tone(180, 70, .09, 'square', .14); },
    bdhit2()  { noise(.08, .2, 3200, 220, 0, 1.5); tone(240, 90, .1, 'sawtooth', .12); },
    bdfin()   { noise(.55, .32, 420, 50, 0, .6); tone(150, 28, .6, 'sawtooth', .24); tone(70, 35, .7, 'sine', .2); tone(1200, 200, .3, 'square', .08); },
    whiff()   { noise(.14, .1, 1400, 500, 0, .8); },
    freeze()  { noise(.3, .14, 5200, 2400, 0, 1.4); tone(1600, 700, .26, 'sine', .08); tone(2400, 1200, .3, 'triangle', .05, .05); },
    icebreak(){ noise(.16, .2, 6400, 2200, 0, 2.4); tone(2400, 760, .18, 'triangle', .07); tone(3900, 1400, .1, 'sine', .05, .02); },
    whip()    { noise(.12, .14, 4800, 1200, 0, 1.7); tone(900, 250, .1, 'sawtooth', .05); },
    chain()   { noise(.16, .18, 2600, 400, 0, 1.3); tone(320, 110, .16, 'square', .1); tone(1700, 900, .1, 'sawtooth', .05, .03); },
    hiss()    { noise(.26, .1, 5200, 3000, 0, 1.6); tone(300, 520, .2, 'sine', .04); },
    slam()    { noise(.3, .28, 700, 60, 0, .6); tone(90, 32, .34, 'sine', .22); },
    guardUp() { noise(.2, .10, 3200, 700, 0, 1.1); tone(190, 520, .2, 'sine', .10); tone(760, 1180, .16, 'triangle', .06, .02); tone(1520, 1980, .1, 'sine', .035, .04); },
    guardHit(){ noise(.11, .24, 1500, 220, 0, .8); tone(178, 74, .13, 'square', .14); tone(523, 392, .1, 'triangle', .06, .005); tone(880, 660, .07, 'sine', .05, .01); },
    justGuard(){ noise(.08, .14, 7000, 3200, 0, 2.6); tone(2637, 2637, .34, 'sine', .11); tone(3951, 3951, .3, 'sine', .08, .004); tone(5274, 5274, .22, 'triangle', .045, .008); tone(660, 1320, .16, 'triangle', .07, .02); },
    guardBreak(){ noise(.1, .3, 6000, 900, 0, 1.2); noise(.12, .26, 4200, 600, .06, 1.4); noise(.4, .2, 2400, 90, .12, .7); tone(520, 70, .34, 'sawtooth', .16); tone(1600, 260, .2, 'square', .07, .03); },
    guardCrush(){ noise(.3, .32, 1100, 60, 0, .6); tone(300, 42, .4, 'sawtooth', .2); tone(1900, 380, .2, 'sine', .08, .02); tone(90, 40, .45, 'sine', .16, .02); },
    impact() { noise(.12, .26, 2600, 160, 0, .9); tone(150, 58, .16, 'sawtooth', .16); tone(620, 240, .1, 'square', .06, .005); },
    /* 벽꿍 — 벽에 박히는 묵직한 파열음 + 돌가루 */
    crunch() { noise(.3, .34, 1100, 55, 0, .55); tone(92, 30, .36, 'sawtooth', .28); tone(120, 34, .3, 'square', .12, .01); noise(.16, .18, 3400, 800, .02, 1.2); noise(.1, .12, 5200, 1800, .07, 1.5); },
    /* 기본 공격 4연타 — 타수마다 음이 올라가는 펀치음, 막타는 묵직한 폭음 */
    m1a()   { noise(.07, .18, 2100, 380, 0, .95); tone(300, 110, .08, 'square', .11); },
    m1b()   { noise(.07, .19, 2500, 420, 0, .95); tone(360, 132, .08, 'square', .12); },
    m1c()   { noise(.1, .22, 2300, 200, 0, .85); tone(450, 150, .1, 'sawtooth', .13); tone(900, 600, .07, 'square', .05, .01); },
    m1f()   { noise(.26, .3, 1500, 70, 0, .7); tone(148, 42, .3, 'sawtooth', .22); tone(760, 170, .15, 'square', .1, .012); tone(70, 34, .36, 'sine', .16); },
    clash()  { noise(.2, .32, 4200, 120, 0, .8); tone(96, 36, .3, 'sawtooth', .22); tone(1100, 300, .16, 'square', .09, .01); tone(2400, 1600, .1, 'triangle', .05, .02); },
    /* 🎰 맵 룰렛 (#7147) — 레버를 당기는 소리 · 릴이 한 칸 지나갈 때 «틱» · 멈출 때 «띵!» */
    lever()    { noise(.09, .13, 1100, 180, 0, .8); tone(96, 44, .16, 'square', .13); },
    slotTick() { tone(1560, 1180, .028, 'square', .05); noise(.02, .05, 5400, 3200, 0, 1.8); },
    slotStop() { tone(1046, 1046, .5, 'sine', .13); tone(1568, 1568, .42, 'sine', .07, .006);
                 tone(2093, 2093, .34, 'triangle', .045, .01); noise(.12, .05, 7000, 4200, 0, 2.2); },
    win()   { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .22, 'triangle', .12, i * .12)); },
    lose()  { [392, 330, 262, 196].forEach((f, i) => tone(f, f, .28, 'sine', .12, i * .14)); }
  };

  return {
    play(name) {
      if (muted) return;
      const c = ctx(); if (!c) return;
      const t = performance.now();
      const lim = LIMIT[name] || 0;
      if (lim && lastAt[name] && t - lastAt[name] < lim * 1000) return;
      lastAt[name] = t;
      try { (lib[name] || lib.hit)(); } catch (e) {}
    },
    unlock() { ctx(); },
    /* 효과음 채널 볼륨(0~1) — 설정 화면 «효과음» 슬라이더 */
    setVolume(v) {
      volume = Math.max(0, Math.min(1, +v || 0));
      try { if (master) master.gain.value = .55 * volume; } catch (e) {}
      return volume;
    },
    get volume() { return volume; },
    get muted() { return muted; },
    toggle() { muted = !muted; if (!muted) this.play('ui'); return muted; }
  };
})();

/* ============================================================
   AUDIO_ENGINE — 게임 소리 공용 엔진
   · AudioContext 는 첫 터치(pointerdown/touchstart/click/keydown)에서 만들고 잠금을 푼다
   · VOICE·DIOVOICE 가 심어 둔 base64 음원을 decodeAudioData 로 미리 풀어
     AudioBuffer 로 들고 있다가, 스킬을 누른 그 프레임에 start(0) 로 바로 재생한다
     (오디오 엘리먼트처럼 매번 로드·버퍼링을 기다리지 않아 모바일에서도 지연이 없다)
   ============================================================ */
const AUDIO_ENGINE = (() => {
  let ac = null;
  const want = {}, bufs = {}, busy = {};
  const queue = [];
  let draining = false, warmed = false;
  /* ===== 채널 볼륨 (설정 화면) =====
     music : 노래(BGM)  · voice : 스킬·캐릭터 음성  · sfx : 효과음(SFX 쪽에서 따로 곱한다)
     소리는 모두 이 채널 GainNode 를 거쳐 destination 으로 나간다. */
  const chVol = { music: .55, voice: 1, sfx: 1 };
  const buses = {};
  const trackEls = [];
  let outNode = null;   /* 채널들을 한데 모으는 최종 출력 */

  function Ctor() { return window.AudioContext || window.webkitAudioContext; }

  function makeCtx() {
    if (ac) return ac;
    const C = Ctor();
    if (!C) return null;
    try { ac = new C({ latencyHint: 'interactive' }); }
    catch (e) { try { ac = new C(); } catch (e2) { ac = null; } }
    return ac;
  }

  function ctx() {
    const c = makeCtx();
    if (!c) return null;
    if (c.state === 'suspended') {
      try { const p = c.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    }
    return c;
  }

  function outGain() {
    const c = ctx();
    if (!c) return null;
    if (!outNode) {
      try {
        outNode = c.createGain();
        outNode.gain.value = 1;
        outNode.connect(c.destination);
      } catch (e) { outNode = null; }
    }
    return outNode;
  }

  /* 채널 버스 — 처음 쓰일 때 만든다. 볼륨은 setVol 로 바로 바뀐다 */
  function bus(name) {
    const c = ctx();
    if (!c) return null;
    if (buses[name]) return buses[name];
    const g = c.createGain();
    g.gain.value = chVol[name] == null ? 1 : chVol[name];
    const o = outGain();
    g.connect(o || c.destination);
    buses[name] = g;
    return g;
  }

  function toArrayBuffer(src) {
    const i = src.indexOf('base64,');
    const bin = atob(i >= 0 ? src.slice(i + 7) : src);
    const n = bin.length, u = new Uint8Array(n);
    for (let j = 0; j < n; j++) u[j] = bin.charCodeAt(j);
    return u.buffer;
  }

  function decode(key) {
    if (!want[key] || bufs[key] || busy[key]) return;
    const c = makeCtx();
    if (!c || !c.decodeAudioData) return;
    busy[key] = 1;
    let ab;
    try { ab = toArrayBuffer(want[key]); } catch (e) { busy[key] = 0; return; }
    const ok = b => { busy[key] = 0; if (b && !bufs[key]) bufs[key] = b; };
    const no = () => { busy[key] = 0; };
    try {
      const p = c.decodeAudioData(ab, ok, no);
      if (p && p.then) p.then(ok).catch(no);
    } catch (e) { no(); }
  }

  /* 한 번에 다 풀면 첫 터치가 버벅이므로 한 개씩 조금씩 푼다 */
  function drain() {
    if (draining) return;
    draining = true;
    const step = () => {
      const key = queue.shift();
      if (key === undefined) { draining = false; return; }
      decode(key);
      setTimeout(step, 6);
    };
    setTimeout(step, 0);
  }

  /* 첫 사용자 제스처 — 컨텍스트를 깨우고 음원 디코딩을 시작한다 */
  function unlock() {
    const c = ctx();
    if (!c) return;
    if (!warmed) {
      warmed = true;
      try {                                  /* 무음 1샘플로 확실히 깨운다 */
        const s = c.createBufferSource();
        s.buffer = c.createBuffer(1, 1, 22050);
        s.connect(c.destination);
        s.start(0);
        s.onended = () => { try { s.disconnect(); } catch (e) {} };
      } catch (e) {}
    }
    drain();
  }

  return {
    register(key, src) { if (src && !want[key]) { want[key] = src; queue.push(key); } },
    unlock, ctx, decode, drain, bus,
    /* <audio> 폴백 요소 — 볼륨 변경 때 한꺼번에 다시 계산하려고 모아 둔다 */
    trackEl(a) { if (a && trackEls.indexOf(a) < 0) trackEls.push(a); return a; },
    /* 채널 볼륨(0~1) — 설정 화면 슬라이더가 부르는 곳 */
    setVol(name, v) {
      v = Math.max(0, Math.min(1, +v || 0));
      chVol[name] = v;
      const g = buses[name];
      if (g) { try { g.gain.value = v; } catch (e) {} }
      if (name === 'voice') {
        for (const a of trackEls) {
          try { a.volume = Math.max(0, Math.min(1, (a._base == null ? 1 : a._base) * v)); } catch (e) {}
        }
      }
      return v;
    },
    getVol(name) { return chVol[name] == null ? 1 : chVol[name]; },
    buffer(key) { return bufs[key] || null; },
    ready(key) { return !!bufs[key]; },
    state() { return ac ? ac.state : 'none'; },
    info() {
      const o = {};
      for (const k in want) o[k] = bufs[k] ? +bufs[k].duration.toFixed(3) : (busy[k] ? 'decoding' : 'waiting');
      return o;
    }
  };
})();

/* ============================================================
   makeVoice — base64 음원 한 벌을 0ms 지연으로 재생하는 플레이어
   · SKIP[k] : 음원 앞의 무음(디코더 프라이밍 포함)을 건너뛰는 초
               → 재생 호출 즉시 첫 소리가 터져 나온다
   · AudioBuffer 가 아직 없거나 AudioContext 가 없는 브라우저는 <audio> 로 폴백
   ============================================================ */
function makeVoice(prefix, SRC, defVol, SKIP, HOLD) {
  SKIP = SKIP || {};
  HOLD = HOLD || [];
  const els = {}, live = {}, pend = {}, keys = [];
  let curKey = null, primed = false;
  const last = { key: null, src: null, skip: 0, at: 0, ctxT: 0, state: 'none' };

  for (const k in SRC) { keys.push(k); AUDIO_ENGINE.register(prefix + k, SRC[k]); }

  /* 폴백용 <audio> — 실제로 필요할 때만 만든다 */
  function el(k) {
    if (els[k]) return els[k];
    const src = SRC[k];
    if (!src) return null;
    let a;
    try { a = new Audio(); } catch (e) { return null; }
    a.preload = 'auto';
    a.setAttribute('playsinline', '');
    a.src = src;
    AUDIO_ENGINE.trackEl(a);
    els[k] = a;
    try { a.load(); } catch (e) {}
    return a;
  }

  /* 한 소리를 확실히 끊는다 — WebAudio 로 울리는 것과
     디코딩 전에 <audio> 로 대신 울린 것 둘 다 멈춘다.
     (앞 소리를 <audio> 로 틀었는데 뒤 소리는 버퍼로 틀면, 버퍼 경로가
      <audio> 쪽을 멈추지 못해 두 소리가 겹쳐 울렸다 — #5991) */
  function killKey(k, ms) {
    stopKey(k, ms);
    const a = els[k];
    if (a) { try { a.pause(); a.currentTime = 0; } catch (e) {} }
  }

  function stopKey(k, ms) {
    if (pend[k]) { pend[k].cancelled = true; delete pend[k]; }
    const L = live[k];
    if (!L) return;
    delete live[k];
    if (curKey === k) curKey = null;
    const c = AUDIO_ENGINE.ctx();
    try {
      L.node.onended = () => { try { L.gain.disconnect(); } catch (e) {} };
      if (c && ms > 0) {
        const g = L.gain.gain, now = c.currentTime, end = now + ms / 1000;
        try { g.cancelScheduledValues(now); } catch (e) {}
        try { g.setValueAtTime(Math.max(L.vol, .0001), now); } catch (e) {}
        try { g.exponentialRampToValueAtTime(.0001, end); } catch (e) {}
        try { L.node.stop(end + .03); } catch (e) {}
      } else {
        try { L.node.stop(0); } catch (e) {}
      }
    } catch (e) {}
  }

  /* <audio> 폴백의 볼륨 — 채널 볼륨을 곱해서 넣는다 */
  function setElVol(a, base) {
    a._base = base;
    const ch = AUDIO_ENGINE.getVol('voice');
    try { a.volume = Math.max(0, Math.min(1, base * ch)); } catch (e) {}
  }

  /* 첫 터치/키 입력에서 오디오 잠금을 푼다 */
  function prime() {
    if (primed) return;
    primed = true;
    AUDIO_ENGINE.unlock();
    if (AUDIO_ENGINE.ctx()) return;        /* WebAudio 로 재생 — 엘리먼트 프라임이 필요 없다 */
    for (const k of keys) {                /* AudioContext 가 없는 브라우저만 예전 방식 */
      const a = el(k);
      if (!a) continue;
      try {
        a.volume = 0;
        const p = a.play();
        const back = () => { try { a.pause(); a.currentTime = 0; } catch (e) {} try { setElVol(a, defVol); } catch (e) {} };
        if (p && p.then) p.then(back).catch(() => { try { setElVol(a, defVol); } catch (e) {} });
        else back();
      } catch (e) { try { setElVol(a, defVol); } catch (e2) {} }
    }
  }

  /* 같은 소리는 처음부터, 다른 소리는 끊고 재생. opt.offset = 시작 지점(초) */
  function play(k, vol, opt) {
    if (typeof SFX !== 'undefined' && SFX && SFX.muted) return null;
    opt = opt || {};
    const key = prefix + k;
    const v = vol == null ? defVol : vol;
    const rate = opt.rate || 1;
    const skip = Math.max(0, opt.offset != null ? opt.offset : (SKIP[k] || 0));
    const c = AUDIO_ENGINE.ctx();
    const b = AUDIO_ENGINE.buffer(key);

    if (c && b && c.createBufferSource) {
      /* HOLD 에 있는 음성(디오 «빈약! 빈약!»)은 다른 기술 소리에 잘리지 않는다 */
      if (curKey && curKey !== k && HOLD.indexOf(curKey) < 0) killKey(curKey, 0);
      killKey(k, 0);
      let node = null, g = null;
      try {
        node = c.createBufferSource();
        node.buffer = b;
        if (rate !== 1) node.playbackRate.value = rate;
        g = c.createGain();
        g.gain.value = v;
        node.connect(g);
        /* 스킬·캐릭터 음성은 «스킬·음성» 채널 버스를 거친다 — 설정 슬라이더가 실제로 곱해진다
           (bus() 는 AUDIO_ENGINE 안쪽 이름이라 여기서는 AUDIO_ENGINE.bus 로 부른다 —
            a280994 에서 bus('voice') 로 적힌 탓에 ReferenceError 가 나
            모든 음성이 <audio> 폴백으로 떨어지고 있었다) */
        g.connect(AUDIO_ENGINE.bus('voice') || c.destination);
        const off = Math.min(skip, Math.max(0, b.duration - .01));
        curKey = k;
        node.onended = () => {
          try { g.disconnect(); } catch (e) {}
          if (live[k] && live[k].node === node) delete live[k];
        };
        /* start(0) = 지금 이 프레임에 즉시. 앱을 내렸다 올려 컨텍스트가 잠들어 있으면
           resume 이 끝나기를 기다렸다가 시작한다(잠든 채로 start 하면 소리가 밀린다) */
        let started = false;
        const rec = { cancelled: false };
        if (pend[k]) pend[k].cancelled = true;      /* 아직 시작 못한 같은 소리는 취소 */
        pend[k] = rec;
        const begin = () => {
          if (started || rec.cancelled) return;
          started = true;
          if (pend[k] === rec) delete pend[k];
          try {
            node.start(0, off);
            live[k] = { node, gain: g, vol: v, t0: c.currentTime, off, rate, dur: b.duration };
            last.key = k; last.src = 'buffer'; last.skip = off;
            last.at = performance.now(); last.ctxT = c.currentTime; last.state = c.state;
          } catch (e) {}
        };
        if (c.state === 'suspended') {
          const p = c.resume();
          if (p && p.then) { p.then(begin).catch(begin); setTimeout(begin, 120); }
          else begin();
        } else begin();
        return node;
      } catch (e) {
        try { if (node) node.disconnect(); } catch (e2) {}
        try { if (g) g.disconnect(); } catch (e2) {}
      }
    }

    /* 폴백 — 디코딩이 끝나기 전이거나 AudioContext 가 없는 브라우저 */
    AUDIO_ENGINE.decode(key);
    const a = el(k);
    if (!a) return null;
    try {
      if (curKey && curKey !== k && HOLD.indexOf(curKey) < 0) killKey(curKey, 0);
      try { a.pause(); } catch (e) {}
      try { a.currentTime = 0; } catch (e) {}
      try { a.playbackRate = rate; } catch (e) {}
      setElVol(a, v);
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
      curKey = k;
      last.key = k; last.src = 'element'; last.skip = 0;
      last.at = performance.now(); last.ctxT = 0; last.state = AUDIO_ENGINE.state();
      return a;
    } catch (e) { return null; }
  }

  /* 정지 — ms 를 주면 그 시간 동안 볼륨을 줄여 끊는다 */
  function stop(k, ms) {
    const key = k || curKey;
    if (!key) return;
    stopKey(key, ms);
    const a = els[key];
    if (a) { try { a.pause(); a.currentTime = 0; } catch (e) {} }
  }

  function stopAll() {
    const ks = Object.keys(live);
    for (const k of ks) stopKey(k, 0);
    for (const k of keys) {
      const a = els[k];
      if (a) { try { a.pause(); a.currentTime = 0; } catch (e) {} }
    }
    curKey = null;
  }

  /* 재생 중이면 현재 위치(초), 아니면 0 */
  function time(k) {
    const L = live[k];
    const c = L ? AUDIO_ENGINE.ctx() : null;
    if (L && c) {
      const t = (c.currentTime - L.t0) * L.rate + L.off;
      return t < L.dur ? t : 0;
    }
    const a = els[k];
    if (a && !a.paused) return a.currentTime || 0;
    return 0;
  }

  function isPlaying(k) {
    const L = live[k];
    const c = L ? AUDIO_ENGINE.ctx() : null;
    if (L && c) {
      const t = (c.currentTime - L.t0) * L.rate + L.off;
      return t >= 0 && t < L.dur;
    }
    const a = els[k];
    return !!(a && !a.paused && a.currentTime > 0);
  }

  const API = {
    prime, play, stop, stopAll, time, isPlaying,
    ready(k) { return AUDIO_ENGINE.ready(prefix + k) || (els[k] ? els[k].readyState >= 2 : false); },
    duration(k) {
      const b = AUDIO_ENGINE.buffer(prefix + k);
      if (b) return +b.duration.toFixed(3);
      const a = els[k];
      return a ? +(a.duration || 0) : 0;
    },
    volumeOf(k) { const L = live[k]; return L ? L.vol : 0; },
    /* 검증용 — 마지막 재생이 버퍼(start)인지 엘리먼트인지, 몇 초를 건너뛰었는지 */
    lastStart() {
      return { key: last.key, src: last.src, skip: +last.skip.toFixed(4),
               at: +last.at.toFixed(1), ctxT: +last.ctxT.toFixed(3), state: last.state };
    },
    get playing() { return curKey; }
  };
  /* 온라인 대전 — 게스트 화면에서도 호스트가 낸 같은 음성을 낼 수 있도록
     이 음성 플레이어를 이름표(prefix)로 등록해 둔다 (70-online.js 가 일괄로 감싼다) */
  try {
    window.VOICE_BOX = window.VOICE_BOX || {};
    if (prefix && !window.VOICE_BOX[prefix]) window.VOICE_BOX[prefix] = API;
  } catch (e) {}
  return API;
}

/* ============================================================
   PUNCHVOICE — 기본 공격 1~3타 주먹 소리
   사용자가 보낸 mp3 세 개에서 앞뒤 무음을 자르고 -16 LUFS 로 맞췄다.
   · p1 : 1타 (0.75초)   · p2 : 2타 (0.62초)   · p3 : 3타 (0.76초)
   4타(마지막 강타)는 사용자가 소리를 따로 가져온다고 해서 일부러 비워 둔다.
   🎵 소리 끄기를 누르면 다른 음성과 함께 멈춘다.
   ============================================================ */
const PUNCHVOICE = makeVoice('punch_', (typeof PUNCH_SRC !== 'undefined' && PUNCH_SRC) ? PUNCH_SRC : {}, 1, {
  p1: 0, p2: 0, p3: 0
});

/* 기본 공격 타수 → 주먹 소리. 4타는 주먹 소리를 내지 않는다 — 그 자리는 캐릭터 목소리가 채운다 */
function m1HitSound(step) {
  const n = clamp(step | 0, 1, 4);
  if (n >= 4) return;                       /* 4타 — 캐릭터별 4타 음성(죠나단·체페리·디오)이 난다 */
  PUNCHVOICE.play('p' + n);                 /* 버퍼가 아직 없으면 <audio> 로 대신 낸다 */
}

/* 소리 끄기(🎵) 를 누르면 주먹 소리도 즉시 멈춘다 */
if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _punchToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _punchToggle.call(SFX);
    if (m) PUNCHVOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { PUNCHVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   AWK2VOICE — 한 판의 «두 번째» 각성에 울리는 «딩» (#6259)
   사용자가 보낸 효과음(freesound ding, 1.254초)에서 앞 24.5ms 무음만 덜고
   모노 44.1kHz · −16 LUFS · AAC 112kbps 로 맞춘 1.23초를 그대로 튼다.
   · 언제  : 이 매치에서 두 번째 각성부터 (모든 캐릭터 — 컷신 있는 캐릭터도 두 번째부터)
   · 누가   : 판정은 30-engine.js 의 awaken() 이 b.awkCount 로 한다.
   · 끊김  : 이 플레이어는 «딩» 한 키만 쓰므로 다른 캐릭터 음성에 잘리지 않는다.
             🎵 소리 끄기 · 판 종료 · 결과 화면에서 함께 멈춘다.
   ============================================================ */
const AWK2VOICE = makeVoice('awk2_', (typeof AWK2_SRC !== 'undefined' && AWK2_SRC) ? AWK2_SRC : {}, 1, {
  ding: 0        /* 앞 무음은 인코딩 때 이미 잘라 냈다 — 누르는 순간 «딩» */
});

if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _awk2Toggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _awk2Toggle.call(SFX);
    if (m) AWK2VOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { AWK2VOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   BANGVOICE — 죠나단 스칼렛 오버드라이브가 상대를 맞혔을 때 나는 "팡"
   · bang12 : 1단·2단 명중 (사용자가 보낸 첫 번째 팡)
   · bang3  : 3단(최대 충전) 명중 — 더 멀리서 들리는 큰 "팡" (두 번째 mp3)
   빗나가면 나지 않는다. 🎵 소리 끄기와 함께 멈춘다.
   ============================================================ */
const BANGVOICE = makeVoice('bang_', (typeof BANG_SRC !== 'undefined' && BANG_SRC) ? BANG_SRC : {}, 1, {
  bang12: 0, bang3: 0
});

/* 소리 끄기(🎵) 를 누르면 "팡" 소리도 즉시 멈춘다 */
if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _bangToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _bangToggle.call(SFX);
    if (m) BANGVOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { BANGVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   WALLVOICE — 벽꿍 (넘겨진 공이 철벽에 박히는 순간) 소리
   사용자가 보낸 mp3 에서 앞 무음만 잘라 썼다 (1.56초).
   ============================================================ */
const WALLVOICE = makeVoice('wall_', (typeof WALL_SRC !== 'undefined' && WALL_SRC) ? WALL_SRC : {}, 1, {
  crash: 0
});

if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _wallToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _wallToggle.call(SFX);
    if (m) WALLVOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { WALLVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   KNIFEVOICE — 체페리 파문 커터의 칼날 소리
   · draw  : 1·2·3번째 칼날 — 칼을 뽑아 던지는 소리
   · slice : 4번째("파우!" 마지막) 세 자루가 한꺼번에 날아가는 베는 소리
   ============================================================ */
const KNIFEVOICE = makeVoice('knife_', (typeof KNIFE_SRC !== 'undefined' && KNIFE_SRC) ? KNIFE_SRC : {}, 1, {
  draw: 0, slice: 0
});

if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _knifeToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _knifeToggle.call(SFX);
    if (m) KNIFEVOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { KNIFEVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   VOICE — 실제 애니 원본 음성 (mp4에서 오디오만 뽑아 base64로 심음)
   · s1  : 스칼렛 오버드라이브   (2.63초)
   · s2  : 성검 PLUCK — 검에 파문을 담는 장면 (1.03초)
   · ult : 선라이트 옐로우 오버드라이브 (16.24초)
   · s3  : 선도 파문 오버 드라이브 (3.72초) — 각성 전 3번 자리.
           사용자가 보낸 애니 클립(3.74초)에서 오디오만 땄다. 앞 20ms 무음을 잘랐고,
           버퍼 시각 0.35초가 클립의 “팡!!” — 그 순간 주먹이 터진다.
           마지막 3.10초는 클립의 파문 주먹 클로즈업에 맞춘 연출.
   ============================================================ */
/* 각성 1번 음성 — 죠나단·체페리 공용 한 파일 (LEAF_SRC.leaf). 두 음성 세트 모두 'leaf' 키로 쓴다 */
const LEAFVOICE_SRC = (typeof LEAF_SRC !== 'undefined' && LEAF_SRC) ? LEAF_SRC : {};
const VOICE = makeVoice('vo_', Object.assign({}, (typeof VO_SRC !== 'undefined' && VO_SRC) ? VO_SRC : {}, LEAFVOICE_SRC), 1, {
  s1: .042,      /* 앞 42ms 무음 — 바로 첫 소리부터 */
  s2: 0,         /* 앞 0.16초 무음은 0.12초 뒤 검 광택에 맞춘 의도된 여백이라 그대로 둔다 */
  ult: 0,        /* 16초 연출 시간표가 이 음원에 맞춰져 있어 건드리지 않는다 */
  s3: .024,      /* 앞 20ms 무음 + 디코더 프라이밍 — 외침이 바로 터진다 */
  leaf: .012,    /* 각성 1번 — 생명 파문 오버드라이브 (클립 9.48초) */
  awk: .05       /* ⚡ 각성 컷신 — 앞 50ms 목음을 덜고 대사부터 (#5028) */
  /* aws1s·aws2s·ults (2번째 시전용 짧은 외침) 는 잘라 낸 구간이 곧 외침 시작이라 SKIP 0 */
});

/* 소리 끄기(♪) 를 누르면 애니 음성도 즉시 멈춘다 */
if (typeof SFX !== 'undefined' && SFX) {
  const _sfxToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _sfxToggle.call(SFX);
    if (m) VOICE.stopAll();
    return m;
  };
}
(function () {
  /* 터치할 때마다 한 번 더 깨워 둔다 — 스킬 버튼은 pointerup 에서 발동하므로
     pointerdown 에서 미리 resume 해 두면 그때는 이미 running 이다 */
  const p = () => { try { VOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   DIOVOICE — 디오 브란도 스킬 소리
   민준 님이 보낸 음원에서 오디오만 뽑아 base64로 심었다.
   · s1    : 기화냉동법        (3.30초) — 민준 님이 새로 보낸 영상의 소리.
             들리지 않는 꼬리만 덜어 내고 -16 LUFS 로 정규화했다. 앞 무음 없음.
   · s2    : 공열안자경        (2.12초)
   · aws2  : 시생인 소환       (6.33초) — 사용자가 보낸 클립 네 개를 이어 붙이고,
             「복종해라!」와 «그 친구의 이름은…» 사이에 0.55초 텀을 넣었다 (#4545).
             이 판의 첫 시전에 이 음원 그대로 두비·왕첸·잭의 이름을 부른다 (#6745)
   · aws2s : 같은 음원에서 「이 디오에게 복종해라!」(0~2.13초)와 그 뒤 텀을 덜어 낸
             2.68~6.33초 구간 (3.65초 · −16 LUFS) — 두 번째 시전부터 이 소리 위에서
             똑같이 두비 → 왕첸 → 잭을 부른다 (#6745)
   · ult   : 무다무다 러시 — 5.02초 원본의 1.10~2.95초 구간을 1.85초로 잘라 씀
   · basic : WRYYYYYY! — 2.95초 원본에서 앞 무음만 자른 2.72초 전체
   · m1    : 기본 공격 4타(마지막 강타) — 사용자가 보낸 1초 클립(#4617)의 목소리만 (0.37초)
             앞의 칼날 소리는 덜고 «하압!» 하는 외침 구간(원본 0.29~0.66초)만 −16 LUFS 로 맞췄다.
   · s3    : 각성 전 3번 «WRYYYY!» — 사용자가 보낸 클립(#4647 · #4793) 1.95초의 소리 전체.
             «WRYYYYY!» 외침과 주먹이 쏟아지는 소리 그대로, −16 LUFS · 모노 AAC 112kbps.
   ============================================================ */
const DIOVOICE = makeVoice('dio_', (typeof DIO_SRC !== 'undefined' && DIO_SRC) ? DIO_SRC : {}, .95, {
  s1: 0,         /* 앞 무음 없음 — 누르는 순간 바로 소리 */
  s2: .119,      /* 앞 0.12초 무음 — 누르면 "위요잉~"(차징)부터 바로 들린다 */
  basic: .010,   /* 앞 10ms 무음 */
  aws1: 0,       /* 각성 1번 「얼빠진 놈들!」 — 영상 소리 그대로 (9.27초) */
  aws1s: 0,      /* 각성 1번 두 번째부터 — 「얼었어! 빈약해 빈약해!」만 (3.10초 · #6209) */
  aws2: 0,       /* 첫 시전 「시생인 소환」 — 이은 음원 그대로. 0.03초 무음 뒤 첫 대사 */
  aws2s: 0,      /* 두 번째부터 — 「이 디오에게 복종해라!」와 0.55초 텀을 빼고
                    이름 부르는 대목만 남긴 3.65초 (#6745). 앞 0.14초는 숨 쉬는 여백 */
  ult: .042,     /* DIO_ULT_SYNC.offset 과 같은 값 */
  m1: 0,         /* 기본 공격 4타 — 목소리가 바로 터진다 */
  s3: .045,      /* 3번 «WRYYYY!» — 앞 45ms 무음만 덜고 «WRYYYYY!» 부터 (DIO_S3.skip) */
  awk: .04       /* ⚡ 각성 컷신 «나는 인간을 그만두겠다!» — 앞 40ms 목음만 덜고 (#4990) */
}, ['aws1', 'aws1s', 'aws2', 'aws2s']);   /* «빈약! 빈약! 빈약!»·«얼었어!»·«복종해라!» 는 다른 기술을 써도 끝까지 */

/* 소리 끄기(♪) 를 누르면 디오 스킬 소리도 즉시 멈춘다 */
if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _dioToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _dioToggle.call(SFX);
    if (m) DIOVOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { DIOVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   DIOCINEVOICE — 디오 각성 3번 소리 (컷신 → 무다무다 연타)
   사용자가 보낸 19.0초 애니 영상의 소리를 한 음원으로 담았다 (모노 AAC).
   · aw3 : 「뭐냐? 그 긴장한 자세는」 → 「아직 더 해 볼 셈이냐?」
           → 「아무리 발버둥 쳐도 인간의 노력엔 한계가 있다」
           → 「파문법의 수행 노력 따윈」 → «무다 무다 무다 무다!» → 마무리
   시각표(30-engine.js 의 DIO_AWS3)가 이 음원을 그대로 따라간다.
   ============================================================ */
const DIOCINEVOICE = makeVoice('diocine_', (typeof DIOCINE_VO !== 'undefined' && DIOCINE_VO) ? DIOCINE_VO : {}, 1, {
  aw3: 0,
  aw3s: 0       /* 두 번째부터 — «무다무다» 연타만 (5.10초 · #6209) */
});

/* 소리 끄기(♪) 를 누르면 디오 각성 컷신 소리도 즉시 멈춘다 */
if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _dioCineToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _dioCineToggle.call(SFX);
    if (m) DIOCINEVOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { DIOCINEVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   ZEPVOICE — 윌 A. 체페리 스킬 음성
   사용자가 보낸 두 영상(mp4)에서 오디오만 뽑아 base64로 심었다.
   · s1 : "파문 커터!" 외침 뒤 네 번의 "파우!" (2.75초)
          앞 30ms 무음을 자르고 AAC 112k 로 다시 담았다.
          네 번의 "파우"는 버퍼 시각 1.944 · 2.106 · 2.328 · 2.548초.
          (AAC 디코더 프라이밍이 앞에 24ms 남아 있어 skip 으로 그만큼 건너뛴다)
   · s2 : "토네이도 오버 드라이브!" 외침 1.86초 → 회오리 소리가 1.06초, 마무리 폭발이 1.65초
   · s3 : 사용자가 보낸 새 애니 클립(3.83초) — "선라이트 옐로우 오버 드라이브!" 외침 뒤
          버퍼 2.32초에 손이 맞부딪하며 황금 파문 방전, 3.45초에 마지막 "번쩍!"
   · ult: 사용자가 보낸 게임 클립 전체(13.66초) — 예전엔 앞 5.95초(디오와 주고받는 대사)를
          잘라 냈지만, 사용자가 “대사도 내가 준 영상에 일부분만 나와”라고 해서 전부 살렸다.
          0.00 「용기」란 과연 무엇일까 → 「공포」를 내 것으로 삼하라는 뜻일세 (3.2~5.6)
          6.10 “팍!” 붙잡기 → 10.45 “오버 드라이브!” 빡!! → 13.60 카메라 복귀
   · m1 : 기본 공격 4타(마지막 강타) — "받아라, 타커스!" (1.11초)
   · aws2: 각성 2번 «선도 웨이브 킥» — 사용자가 보낸 영상(17.25초) 전체.
          0.00 「파문법의 극의는 용기의 찬가」 … 14.25 「선도 웨이브 킥!」
   · aws1s / aws2s / ults : 각성 스킬을 «두 번째» 쓸 때(컷신을 건너뛰는 판)의 짧은 외침 (#6190)
          aws1s 「생명 에네르기의 오버 드라이브!」 3.46초 — 원본 5.98~9.46초
          aws2s 「선도 웨이브 킥!」                2.66초 — 원본 13.82~16.48초
          ults  「선라이트 옐로우 오버 드라이브!」  3.92초 — 원본 9.38~13.30초
          외침 구간만 잘라 모노 44.1kHz · -16 LUFS · AAC 112kbps 로 맞췄다 (앞 20ms 페이드만).
   ============================================================ */
const ZEPVOICE = makeVoice('zep_', Object.assign({}, (typeof ZEP_SRC !== 'undefined' && ZEP_SRC) ? ZEP_SRC : {}, LEAFVOICE_SRC), 1, {
  s1: .024,      /* 앞 24ms 는 디코더 프라이밍 무음 — 외침이 바로 터진다 */
  s2: .010,
  s3: .024,      /* 3번(각성 전) — "선라이트 옐로우 오버 드라이브!" 손에서 방전 (3.83초) */
  ult: .010,     /* 각성 3번 — 게임 클립 전체 13.66초 (앞 5.95초 대사까지 그대로) */
  m1: 0,         /* 기본 공격 4타 — "받아라, 타커스!" */
  aws2: 0,       /* 각성 2번 — 선도 웨이브 킥 전체 클립(17.25초) */
  leaf: .012,    /* 각성 1번 — 생명 파문 오버드라이브 (죠나단과 같은 파일) */
  awk: .06,      /* ⚡ 각성 컷신 «가겠네, 죠죠!» — 앞 60ms 잡음만 덜고 (#5054) */
  aws1s: 0,      /* 두 번째 각성 1번 — 잘라 낸 짧은 외침. 앞 20ms 페이드만 있어 그대로 튼다 */
  aws2s: 0,      /* 두 번째 각성 2번 — 「선도 웨이브 킥!」 */
  ults: 0        /* 두 번째 각성 3번 — 「선라이트 옐로우 오버 드라이브!」 */
});

/* 소리 끄기(♪) 를 누르면 체페리 음성도 즉시 멈춘다 */
if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _zepToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _zepToggle.call(SFX);
    if (m) ZEPVOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { ZEPVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   BRUFORDVOICE — 브루포드 스킬 음성
   민준 님이 보낸 영상(5.71초, 1280×590)에서 오디오만 뽑아 base64로 심었다.
   · s1 : 댄스 마카브르 헤어 — 「네놈의 피를 가져가겠다!」 하고 머리카락을
          세 갈래로 뻗어 죠나단을 낚아채는 장면. 3.70초에 «휙» 하고 붙잡는 소리.
          앞 무음(약 30ms)만 덜고 −16 LUFS · 모노 AAC 44.1kHz 112kbps 로 맞췄다.
   ============================================================ */
const BRUFORDVOICE = makeVoice('bru_', (typeof BRU_SRC !== 'undefined' && BRU_SRC) ? BRU_SRC : {}, 1, {
  s1: .030      /* 앞 30ms 는 디코더 프라이밍 무음 — 누르는 순간 «네놈의…» 부터 */
});

/* 소리 끄기(♪) 를 누르면 브루포드 음성도 즉시 멈춘다 */
if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _bruToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _bruToggle.call(SFX);
    if (m) BRUFORDVOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { BRUFORDVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   SWVOICE — 스피드왜건 1번 «톱니 모자» (사용자 요청 #5761)
   "이 오디오에 맞춰서 해줘 소리가 읏 할때 던지고 바람소리가 날아가는거고
    뭔가 뜯어지는 소리날때 상대한테 붙어서 도는걸로
    그리고 날아가다 상대가 맞으면 날아가는소리 끝고 바로 뜯어지는 소리로
    그리고 마지막에 «날이 뼈까지 들어간 소리!»라고 하는 오디오까지 넣어줘"
   사용자가 보낸 애니 클립(8.20초) 하나를 네 토막으로 잘라 썼다 — 전부 −16 LUFS 근처.
   · throw : 0.00~0.19초 «읏!» — 스킬을 누른 그 프레임에 0ms 로
   · wind  : 0.19~1.00초 바람소리 — «읏!» 이 끝나기 전(0.12초)부터 밑에서 돌기 시작해,
             상대가 맞으면 그 자리에서 끊는다
   · tear  : 1.00~2.90초 뜯어지는 소리 — 붙어서 도는 1.9초와 길이를 맞췄다
   · line  : 5.44~7.40초 «날이 뼈까지 들어간 소리!» — 회전이 끝나는 순간
   wind 는 «끊는» 소리라서 HOLD 에 넣지 않는다(다음 소리가 나면 즉시 멈춘다).
   ============================================================ */
const SWVOICE = makeVoice('sw_', (typeof SW_SRC !== 'undefined' && SW_SRC) ? SW_SRC : {}, 1, {
  throw: .006,   /* 앞 6ms 무음만 덜고 «읏!» 부터 */
  wind: 0,
  tear: 0,
  line: 0
});

/* 바람소리만 따로 한 벌 — «읏!» 이 끝나기 전에 밑에서 먼저 돌기 시작해도 되도록
   던지는 소리와 동시에 울릴 수 있어야 한다(맞는 순간 끊는다). */
const SWWINDVOICE = makeVoice('sww_',
  (typeof SW_SRC !== 'undefined' && SW_SRC && SW_SRC.wind) ? { wind: SW_SRC.wind } : {}, 1, { wind: 0 });
function swStopAll() {
  try { SWVOICE.stopAll(); } catch (e) {}
  try { SWWINDVOICE.stopAll(); } catch (e) {}
}

/* 소리 끄기(♪) 를 누르면 스피드왜건 모자 소리도 즉시 멈춘다 */
if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _swToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _swToggle.call(SFX);
    if (m) swStopAll();
    return m;
  };
}
(function () {
  const p = () => { try { SWVOICE.prime(); } catch (e) {} try { SWWINDVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   SPEEDWAGONVOICE — 스피드왜건 3번(각성 전) «오거 스트리트 소환» (#5991 · #6023)
   "목소리가 왜이렇게 끊겨?" (#6023) — 예전에는 사용자가 보낸 클립(4.87초)을 여섯 토막으로 잘라
   각 동작에 붙였는데, 타투가 적에게 닿는 데 시간이 걸리는 판에서는 토막 사이가 비어 소리가
   끊기고, 반대로 가까운 판에서는 다음 토막이 앞 토막을 잘라 버렸다.
   이제 클립을 «한 파일»(4.85초, 앞 0.02초 프라이밍 무음만 덜고 −16 LUFS · 모노 44.1kHz 112kbps)
   로 통째로 튼다 — 중간에 자르는 곳도, 다음 소리가 앞 소리를 끊는 곳도 없다.
   화면 쪽 동작(타투·아마토)은 이 소리 위의 박자(SW_S3.cue)에 맞춰 넘어간다.
   ※ 1번 «톱니 모자»(SWVOICE) · 2번 힐(SWHEALVOICE)과는 다른 벌이라 서로 끊지 않는다.
   🎵 소리 끄기를 누르면 같이 멈춘다.
   ============================================================ */
const SPEEDWAGONVOICE = makeVoice('swsum_', (typeof SW_SUMMON_SRC !== 'undefined' && SW_SUMMON_SRC) ? SW_SUMMON_SRC : {}, 1, { s3: 0 });

if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _swSumToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _swSumToggle.call(SFX);
    if (m) SPEEDWAGONVOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { SPEEDWAGONVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   SWAWKVOICE — 스피드왜건 ⚡ 각성 컷신 «석유왕이 된 스피드왜건» → «참 경사스러운 일이야» (#6092)
   "스피드왜건 각성컷신 오디오는 첫번째꺼랑 두번째꺼 이어주고 컷신은 3,4째껄로"
   사용자가 보낸 클립 두 개의 소리를 «한 파일» 로 이어 붙였다 — 중간에 끊김 없이 한 번에 흐른다.
   · 0.000~2.444 「석유왕이 된 스피드왜건」 (프로펠러 칸)
   · 2.444~5.059 「참 경사스러운 일이야」 (비행기 앞 스피드왜건 칸) — 두 조각이 한 파일로 곧장 이어진다
   각 클립 앞의 디지털 무음(40ms·30ms)만 덜고, 클립 1 의 끝 12ms 만 페이드해 이었다.
   −16 LUFS · 모노 AAC 44.1kHz 112kbps · 5.059초 (피크 −1.5 dBTP).
   ※ 1번 «톱니 모자»(SWVOICE)·3번 소환(SPEEDWAGONVOICE)·2번 힐(SWHEALVOICE) 과는 다른 벌이다.
   🎵 소리 끄기를 누르면 같이 멈춘다.
   ============================================================ */
const SWAWKVOICE = makeVoice('swawk_',
  (typeof SW_AWK_VO !== 'undefined' && SW_AWK_VO) ? SW_AWK_VO : {}, 1, { awk: 0 });

if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _swAwkToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _swAwkToggle.call(SFX);
    if (m) SWAWKVOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { SWAWKVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   SWHEALVOICE — 스피드왜건 2번 «재단 응급키트» 힐 소리 (#5857)
   "2번스킬 힐은 이걸로" — 사용자가 보낸 8.04초 mp3 의 실제 소리(0~1.6초)만 남기고
   -16 LUFS 로 맞췄다(뒤 6.4초는 완전 무음이었다).
   3번 소환 음성과 다른 벌이라, 둘이 서로를 끊지 않는다.
   🎵 소리 끄기를 누르면 같이 멈춘다.
   ============================================================ */
const SWHEALVOICE = makeVoice('swh_',
  (typeof SW_HEAL_SRC !== 'undefined' && SW_HEAL_SRC) ? SW_HEAL_SRC : {}, 1, {
  heal: .01
});

if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _swHealToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _swHealToggle.call(SFX);
    if (m) SWHEALVOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { SWHEALVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   SWBOXV — 스피드왜건 각성 2번 «재단 보급 투하» 두 소리 (#6840)
   "스피드 왜건 각성스킬 2번을 이 효과음으로 이 박스를 떨구는걸로 해줘"
   · fall  : 떨어지는 휘파람 (sw_box_fall.m4a · 2.88초 · −16 LUFS). 앞 0.12초 무음과
             뒤 1.6초 페이드 테일을 덜고, 낙하 시간(SW_BOX.fallT = 2.88초)과 길이를 맞췄다
   · crash : 박스가 쿵! 하고 부서지는 소리 (sw_box_crash.m4a · 0.77초 · −16 LUFS)
             착지하는 그 프레임에 휘파람을 끊고 0ms 로 터진다
   ※ 1번 톱니 모자(SWVOICE)·2번 힐(SWHEALVOICE)·3번 소환(SPEEDWAGONVOICE)·각성 컷신(SWAWKVOICE)
     과는 다른 벌이라 서로 끊지 않는다.
   🎵 소리 끄기를 누르면 같이 멈춘다.
   ============================================================ */
const SWBOXV = makeVoice('swbox_',
  (typeof SW_BOX_SRC !== 'undefined' && SW_BOX_SRC) ? SW_BOX_SRC : {}, 1, {
  fall: .008,   /* 앞 8ms(인코더 프라이밍)만 덜고 휘파람부터 */
  crash: 0
});

if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _swBoxToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _swBoxToggle.call(SFX);
    if (m) SWBOXV.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { SWBOXV.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   SWBOXVOX — 보급 상자 «하나마다» 울리는 폴리포닉 플레이어 (#6965)
   "소리는 박스하나당 재생"
   makeVoice(SWBOXV)는 같은 키를 다시 부르면 앞 소리를 끊는다(한 번에 하나).
   상자가 22개 쏟아지면 상자마다 자기 휘파람·자기 충돌음이 겹쳐 울려야 하므로,
   여기서는 play 마다 BufferSource+Gain 을 새로 만들어 «같은 소리도 겹쳐서» 낸다.
   · 음원은 SWBOXV 가 등록해 둔 같은 버퍼(swbox_fall · swbox_crash)를 그대로 쓴다
   · 소리가 많이 겹칠수록 상자 하나의 볼륨을 1/√n 로 줄여 전체 음량이 터지지 않는다
   · 마지막에 소프트 컴프레서를 물려 20개가 동시에 터져도 클리핑이 생기지 않는다
   · 음원이 아직 디코딩 전이면 <audio> 여러 개를 돌려 가며 낸다(폴리포닉 유지)
   · 🎵 소리 끄기를 누르면 같이 멈춘다.
   ============================================================ */
const SWBOXVOX = (() => {
  const KEY = { fall: 'swbox_fall', crash: 'swbox_crash' };
  const EDGE = { fall: .008, crash: .085 };   /* 음원 앞의 무음(프라이밍 · 박수 전 여백) */
  const DEF = { fall: .5, crash: .7 };
  const MAXV = { fall: 26, crash: 24 };       /* 동시에 울리는 최대 개수 — 상자 24개가 다 떠 있어도 다 울린다 */
  const live = { fall: [], crash: [] };
  const pool = { fall: [], crash: [] };
  let bus = null, comp = null, primed = false;

  /* 상자 소리 전용 출력 — 소프트 컴프레서로 20개가 겹쳐도 찢어지지 않게 */
  function chain() {
    const c = AUDIO_ENGINE.ctx();
    if (!c) return null;
    if (bus) return bus;
    try {
      bus = c.createGain();
      bus.gain.value = 1;
      comp = c.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 20;
      comp.ratio.value = 5;
      comp.attack.value = .004;
      comp.release.value = .18;
      bus.connect(comp);
      comp.connect(AUDIO_ENGINE.bus('voice') || c.destination);
    } catch (e) { bus = comp = null; return null; }
    return bus;
  }

  /* 겹친 개수에 맞춰 상자 하나의 볼륨을 다시 나눈다 — 전체 음량은 거의 일정하다 */
  function rebalance(kind, ms) {
    const L = live[kind];
    const k = L.length ? 1 / Math.sqrt(L.length) : 1;
    const c = AUDIO_ENGINE.ctx();
    for (const v of L) {
      v.vol = Math.max(.02, v.base * k);
      if (!c) continue;
      try {
        const g = v.gain.gain, now = c.currentTime, end = now + (ms || 40) / 1000;
        g.cancelScheduledValues(now);
        g.setValueAtTime(Math.max(g.value || .0001, .0001), now);
        g.exponentialRampToValueAtTime(Math.max(v.vol, .0001), end);
      } catch (e) {}
    }
  }

  function stopVoice(kind, h, ms) {
    const L = live[kind];
    const i = L.indexOf(h);
    if (i >= 0) L.splice(i, 1);
    h.stopped = true;
    const c = AUDIO_ENGINE.ctx();
    try {
      if (c && ms > 0) {
        const g = h.gain.gain, now = c.currentTime, end = now + ms / 1000;
        g.cancelScheduledValues(now);
        g.setValueAtTime(Math.max(h.vol || .0001, .0001), now);
        g.exponentialRampToValueAtTime(.0001, end);
        h.node.stop(end + .02);
      } else h.node.stop(0);
    } catch (e) {}
    rebalance(kind, 60);
  }

  /* 디코딩 전 폴백 — <audio> 를 여러 개 만들어 돌려 쓴다(한 개로는 겹쳐 울리지 않는다) */
  function el(kind) {
    const src = (typeof SW_BOX_SRC !== 'undefined' && SW_BOX_SRC) ? SW_BOX_SRC[kind] : null;
    if (!src) return null;
    const P = pool[kind];
    if (P.length < 10) {
      let a;
      try { a = new Audio(); } catch (e) { return null; }
      a.preload = 'auto';
      a.setAttribute('playsinline', '');
      a.src = src;
      AUDIO_ENGINE.trackEl(a);
      P.push(a);
      return a;
    }
    P._i = ((P._i | 0) + 1) % P.length;
    return P[P._i];
  }
  function playElement(kind, vol, skip, rate) {
    const a = el(kind);
    if (!a) return null;
    try {
      try { a.pause(); } catch (e) {}
      try { a.currentTime = skip || 0; } catch (e) {}
      try { a.playbackRate = rate || 1; } catch (e) {}
      a._base = vol;
      a.volume = Math.max(0, Math.min(1, vol * .8 * AUDIO_ENGINE.getVol('voice')));
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
      return { kind, el: a, stop(ms) { try { a.pause(); a.currentTime = 0; } catch (e) {} } };
    } catch (e) { return null; }
  }

  function play(kind, vol, opt) {
    if (typeof SFX !== 'undefined' && SFX && SFX.muted) return null;
    const key = KEY[kind];
    if (!key) return null;
    opt = opt || {};
    const base = vol == null ? DEF[kind] : vol;
    const rate = opt.rate || 1;
    const skip = Math.max(0, opt.offset != null ? opt.offset : EDGE[kind]);
    const c = AUDIO_ENGINE.ctx();
    const b = AUDIO_ENGINE.buffer(key);
    if (c && b && c.createBufferSource) {
      const L = live[kind];
      while (L.length >= MAXV[kind]) { const old = L.shift(); try { old.stop(.02); } catch (e) {} }
      let node = null, g = null, pan = null;
      try {
        node = c.createBufferSource();
        node.buffer = b;
        if (rate !== 1) node.playbackRate.value = rate;
        g = c.createGain();
        const h = { node, gain: g, base, vol: base, kind, stopped: false };
        h.stop = ms => stopVoice(kind, h, ms);
        node.connect(g);
        let tail = g;
        if (c.createStereoPanner && opt.pan) {
          try {
            pan = c.createStereoPanner();
            pan.pan.value = Math.max(-1, Math.min(1, opt.pan));
            g.connect(pan);
            tail = pan;
          } catch (e) { pan = null; tail = g; }
        }
        tail.connect(chain() || AUDIO_ENGINE.bus('voice') || c.destination);
        g.gain.setValueAtTime(.0001, c.currentTime);
        node.onended = () => {
          const i = L.indexOf(h);
          if (i >= 0) L.splice(i, 1);
          try { g.disconnect(); } catch (e) {}
          try { if (pan) pan.disconnect(); } catch (e) {}
          rebalance(kind, 60);
        };
        const off = Math.min(skip, Math.max(0, b.duration - .02));
        node.start(0, off);
        L.push(h);
        rebalance(kind, 40);
        return h;
      } catch (e) {
        try { if (node) node.disconnect(); } catch (e2) {}
        try { if (g) g.disconnect(); } catch (e2) {}
      }
    }
    AUDIO_ENGINE.decode(key);
    return playElement(kind, base, skip, rate);
  }

  function stopAll() {
    for (const kind of ['fall', 'crash']) {
      const L = live[kind];
      while (L.length) { const v = L.pop(); try { v.node.stop(0); } catch (e) {} }
    }
    for (const kind of ['fall', 'crash']) {
      for (const a of pool[kind]) { try { a.pause(); a.currentTime = 0; } catch (e) {} }
    }
  }

  function prime() {
    if (primed) return;
    primed = true;
    AUDIO_ENGINE.unlock();
  }

  return {
    play, stopAll, prime,
    /* 검증용 — 지금 몇 개가 겹쳐 울리고 있는지 */
    counts() { return { fall: live.fall.length, crash: live.crash.length, max: MAXV }; },
    buffers() {
      return { fall: !!AUDIO_ENGINE.buffer(KEY.fall), crash: !!AUDIO_ENGINE.buffer(KEY.crash) };
    }
  };
})();

if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _swBoxToggle2 = SFX.toggle;
  SFX.toggle = function () {
    const m = _swBoxToggle2.call(SFX);
    if (m) SWBOXVOX.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { SWBOXVOX.prime(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   JONM1VOICE — 죠나단 기본 공격 «흣!»
   사용자가 보낸 1초짜리 클립(?6780)에서 휘두르는 순간의 짧은 숨소리만 뗐다.
   0.03 ~ 0.265초 · 150~4600Hz 만 남겨 음악 베드를 덜고, 평균 -16dB 로 맞췄다.
   다른 음성과 섞이도록 별도 makeVoice 로 둔다(컷신 음성을 끊지 않는다).
   🎵 소리 끄기를 누르면 같이 멈춘다.
   ============================================================ */
const JONM1VOICE = makeVoice('jonm1_',
  (typeof VO_SRC !== 'undefined' && VO_SRC && VO_SRC.m1) ? { m1: VO_SRC.m1 } : {}, 1, { m1: 0 });

if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _jonM1Toggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _jonM1Toggle.call(SFX);
    if (m) JONM1VOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { JONM1VOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   JONAWVOICE — 죠나단 각성 2번 «터콰이즈 블루 오버 드라이브»
   사용자가 보낸 수중 파문 영상(16.29초)에서 0 ~ 13.60초만 담았다.
   · 0.00  「파문은 물속에서 쉽게 전해진다!」 — 컷신 시작
   · 3.45  「수중의…」 — 파문이 감도는 손
   · 7.50  「터콰이즈 블루 오버 드라이브!!」 — 외침
   · 12.22 「프으어억!」 — 물결이 상대를 덮친다 (마지막 0.45초는 페이드 아웃)
   ============================================================ */
const JONAWVOICE = makeVoice('jonaw_', (typeof VO_SRC !== 'undefined' && VO_SRC) ? VO_SRC : {}, 1, {
  aws2: 0,       /* 앞 무음 없이 영상 첫 소리부터 — 컷신 시간표가 원본 그대로다 */
  aws2s: 0       /* 두 번째 시전 — 「터콰이즈 블루 오버 드라이브!」만 (3.54초 · #6117) */
});

/* 소리 끄기(♪) 를 누르면 죠나단 수중 파문 음성도 즉시 멈춘다 */
if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _jonAwToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _jonAwToggle.call(SFX);
    if (m) JONAWVOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { JONAWVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   VIEWVOICE — 😭 «훌륭한 경치» 맵의 거대 죠셉 «시저어어어» (#7460)
   사용자가 고른 myinstants 음원(caesar-death-jojo)을 앞뒤 무음만 덜고
   모노 44.1kHz · −16 LUFS · AAC 112kbps 로 맞췄다 (6.80초).
   build_online.py 가 VIEW_SRC.shiza 에 base64 로 심는다.
   ============================================================ */
const VIEWVOICE = makeVoice('view_',
  (typeof VIEW_SRC !== 'undefined' && VIEW_SRC && VIEW_SRC.shiza) ? { shiza: VIEW_SRC.shiza } : {}, 1, { shiza: 0 });

/* 소리 끄기(♪) 를 누르면 거대 죠셉의 소리도 즉시 멈춘다 */
if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _viewToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _viewToggle.call(SFX);
    if (m) VIEWVOICE.stopAll();
    return m;
  };
}
(function () {
  const p = () => { try { VIEWVOICE.prime(); } catch (e) {} try { AUDIO_ENGINE.unlock(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { passive: true });
    window.addEventListener('touchstart', p, { passive: true });
    window.addEventListener('click', p);
    window.addEventListener('keydown', p);
  } catch (e) {}
})();

/* ============================================================
   stopAllCharVoices — 판·경기 전환에서 «캐릭터 음성»을 한 번에 멈춘다
   부르는 곳: 새 판 초기화(resetRoundState) · 결과 화면(showResult) ·
              ✕ 나가기(toSelect) · 새 대전 시작(startBattle)
   지난 작업에서 resetRoundState 만 브루포드·죠나단 수중·스피드왜건 각성을 멈추게 했는데,
   결과 화면과 나가기 경로에는 같은 증상이 남아 있었다 — 그래서 목록을 여기 한 곳에 모은다.
   ※ 짧은 타격음(PUNCH·BANG·WALL·KNIFE · 죠나단 기본 «흣!» JONM1)은 일부러 뺀다.
     가장 긴 것이 1.56초라 판 사이 1.9초 안에 저절로 끝나고, 맞는 순간 끊기면 안 된다.
   ============================================================ */
function stopAllCharVoices() {
  try { if (typeof VOICE !== 'undefined' && VOICE && VOICE.stopAll) VOICE.stopAll(); } catch (e) {}
  try { if (typeof ZEPVOICE !== 'undefined' && ZEPVOICE && ZEPVOICE.stopAll) ZEPVOICE.stopAll(); } catch (e) {}
  try { if (typeof DIOVOICE !== 'undefined' && DIOVOICE && DIOVOICE.stopAll) DIOVOICE.stopAll(); } catch (e) {}
  try { if (typeof DIOCINEVOICE !== 'undefined' && DIOCINEVOICE && DIOCINEVOICE.stopAll) DIOCINEVOICE.stopAll(); } catch (e) {}
  try { if (typeof SWVOICE !== 'undefined' && SWVOICE && SWVOICE.stopAll) SWVOICE.stopAll(); } catch (e) {}
  try { if (typeof SWWINDVOICE !== 'undefined' && SWWINDVOICE && SWWINDVOICE.stopAll) SWWINDVOICE.stopAll(); } catch (e) {}
  try { if (typeof SPEEDWAGONVOICE !== 'undefined' && SPEEDWAGONVOICE && SPEEDWAGONVOICE.stopAll) SPEEDWAGONVOICE.stopAll(); } catch (e) {}
  try { if (typeof SWAWKVOICE !== 'undefined' && SWAWKVOICE && SWAWKVOICE.stopAll) SWAWKVOICE.stopAll(); } catch (e) {}
  try { if (typeof SWHEALVOICE !== 'undefined' && SWHEALVOICE && SWHEALVOICE.stopAll) SWHEALVOICE.stopAll(); } catch (e) {}
  try { if (typeof SWBOXV !== 'undefined' && SWBOXV && SWBOXV.stopAll) SWBOXV.stopAll(); } catch (e) {}
  try { if (typeof SWBOXVOX !== 'undefined' && SWBOXVOX && SWBOXVOX.stopAll) SWBOXVOX.stopAll(); } catch (e) {}
  try { if (typeof AWK2VOICE !== 'undefined' && AWK2VOICE && AWK2VOICE.stopAll) AWK2VOICE.stopAll(); } catch (e) {}
  try { if (typeof JONAWVOICE !== 'undefined' && JONAWVOICE && JONAWVOICE.stopAll) JONAWVOICE.stopAll(); } catch (e) {}
  try { if (typeof BRUFORDVOICE !== 'undefined' && BRUFORDVOICE && BRUFORDVOICE.stopAll) BRUFORDVOICE.stopAll(); } catch (e) {}
  try { if (typeof VIEWVOICE !== 'undefined' && VIEWVOICE && VIEWVOICE.stopAll) VIEWVOICE.stopAll(); } catch (e) {}
}

