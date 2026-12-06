/* ============================================================
   SFX — tiny WebAudio synth (no external files)
   ============================================================ */
const SFX = (() => {
  let ac = null, master = null, noiseBuf = null, muted = false;
  const lastAt = {};
  const LIMIT = { bounce:.035, hit:.028, slash:.04, zap:.05, shoot:.05, heal:.15, bdhit:.015, bdhit2:.015, guardHit:.05, guardUp:.05, justGuard:.06, guardBreak:.15, guardCrush:.15, impact:.035, clash:.05, m1a:.02, m1b:.02, m1c:.025, m1f:.05, crunch:.07, whirl:.3 };

  function ctx() {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
        master = ac.createGain();
        master.gain.value = .55;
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
    get muted() { return muted; },
    toggle() { muted = !muted; if (!muted) this.play('ui'); return muted; }
  };
})();

/* ============================================================
   VOICE — 실제 애니 원본 음성 (mp4에서 오디오만 뽑아 base64로 심음)
   · s1  : 스칼렛 오버드라이브   (2.63초)
   · s2  : 성검 PLUCK — 검에 파문을 담는 장면 (1.03초)
   · ult : 선라이트 옐로우 오버드라이브 (16.24초)
   재생은 <audio> 엘리먼트(data URI) — 모바일에서도 사용자 터치 뒤에 바로 재생된다.
   ============================================================ */
const VOICE = (() => {
  const SRC = (typeof VO_SRC !== 'undefined' && VO_SRC) ? VO_SRC : {};
  const els = {};
  let cur = null, curKey = null, primed = false;

  function el(k) {
    if (els[k]) return els[k];
    const src = SRC[k];
    if (!src) return null;
    let a;
    try { a = new Audio(); } catch (e) { return null; }
    a.preload = 'auto';
    a.setAttribute('playsinline', '');
    a.src = src;
    els[k] = a;
    try { a.load(); } catch (e) {}
    return a;
  }

  /* 첫 터치/키 입력에서 소리 없이 한 번 재생해 모바일 자동재생 잠금을 푼다 */
  function prime() {
    if (primed) return;
    primed = true;
    for (const k in SRC) {
      const a = el(k);
      if (!a) continue;
      try {
        a.volume = 0;
        const p = a.play();
        const back = () => { try { a.pause(); a.currentTime = 0; } catch (e) {} try { a.volume = 1; } catch (e) {} };
        if (p && p.then) p.then(back).catch(() => { try { a.volume = 1; } catch (e) {} });
        else back();
      } catch (e) { try { a.volume = 1; } catch (e2) {} }
    }
  }

  return {
    prime,
    /* 같은 음성은 처음부터 다시, 다른 음성은 끊고 재생 */
    play(k, vol) {
      if (SFX && SFX.muted) return null;
      const a = el(k);
      if (!a) return null;
      try {
        if (cur && cur !== a) this.stop();
        try { a.pause(); a.currentTime = 0; } catch (e) {}
        a.volume = vol == null ? 1 : vol;
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
        cur = a; curKey = k;
        return a;
      } catch (e) { return null; }
    },
    stop(k) {
      const a = k ? els[k] : cur;
      if (!a) return;
      try { a.pause(); a.currentTime = 0; } catch (e) {}
      if (a === cur) { cur = null; curKey = null; }
    },
    stopAll() {
      for (const k in els) { try { els[k].pause(); els[k].currentTime = 0; } catch (e) {} }
      cur = null; curKey = null;
    },
    /* 재생 중이면 현재 재생 위치(초), 아니면 null */
    time(k) {
      const a = k ? els[k] : cur;
      if (!a || a.paused) return null;
      return a.currentTime || 0;
    },
    get playing() { return curKey; }
  };
})();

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
  const p = () => { try { VOICE.prime(); } catch (e) {} };
  try {
    window.addEventListener('pointerdown', p, { once: true, passive: true });
    window.addEventListener('touchstart', p, { once: true, passive: true });
    window.addEventListener('keydown', p, { once: true });
  } catch (e) {}
})();
