/* ============================================================
   AUDIO_MIX — 설정 화면의 세 가지 소리 채널
     🎵 노래      : 배경음악(BGM)          → AUDIO_ENGINE 버스 'music'
     🗣 스킬·음성 : 캐릭터 대사·스킬 음성   → AUDIO_ENGINE 버스 'voice'
     💥 효과음    : 타격·벽꿍·UI 등 SFX     → SFX.setVolume()
   값은 0~100(%) 이고 localStorage('jojo_audio_v1')에 남아 새로고침 뒤에도 유지된다.
   슬라이더를 움직이면 «지금» 출력되는 소리의 게인에 바로 반영된다 (저장만 되고 소리가
   안 바뀌는 일이 없도록 eff() 값을 실제 GainNode 에 넣는다).
   ============================================================ */
const AUDIO_MIX = (() => {
  const KEY = 'jojo_audio_v1';
  const DEF = { music: 55, voice: 100, sfx: 100, offMusic: false, offVoice: false, offSfx: false };
  const v = Object.assign({}, DEF);

  const num = n => Math.max(0, Math.min(100, Math.round(+n || 0)));
  const bool = b => !!b;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          if (o.music != null) v.music = num(o.music);
          if (o.voice != null) v.voice = num(o.voice);
          if (o.sfx != null) v.sfx = num(o.sfx);
          if (o.offMusic != null) v.offMusic = bool(o.offMusic);
          if (o.offVoice != null) v.offVoice = bool(o.offVoice);
          if (o.offSfx != null) v.offSfx = bool(o.offSfx);
        }
      }
    } catch (e) {}
    return v;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
  }

  /* 채널의 실제 게인 (0~1) — 꺼짐이면 0 */
  function eff(ch) {
    if (ch === 'music') return v.offMusic ? 0 : v.music / 100;
    if (ch === 'voice') return v.offVoice ? 0 : v.voice / 100;
    if (ch === 'sfx') return v.offSfx ? 0 : v.sfx / 100;
    return 1;
  }

  /* 실제 오디오에 반영 — 슬라이더를 움직일 때마다 부른다 */
  function apply() {
    try { if (typeof AUDIO_ENGINE !== 'undefined') AUDIO_ENGINE.setVol('music', eff('music')); } catch (e) {}
    try { if (typeof AUDIO_ENGINE !== 'undefined') AUDIO_ENGINE.setVol('voice', eff('voice')); } catch (e) {}
    try { if (typeof SFX !== 'undefined' && SFX && SFX.setVolume) SFX.setVolume(eff('sfx')); } catch (e) {}
    try { if (typeof BGM !== 'undefined') BGM.sync(); } catch (e) {}
    return gains();
  }

  function gains() {
    const g = {};
    try { const b = AUDIO_ENGINE.bus && AUDIO_ENGINE.ctx() ? AUDIO_ENGINE.bus('music') : null; g.music = b ? +b.gain.value.toFixed(3) : null; } catch (e) { g.music = null; }
    try { const b = AUDIO_ENGINE.bus && AUDIO_ENGINE.ctx() ? AUDIO_ENGINE.bus('voice') : null; g.voice = b ? +b.gain.value.toFixed(3) : null; } catch (e) { g.voice = null; }
    try { g.sfx = typeof SFX !== 'undefined' && SFX && SFX.volume != null ? +SFX.volume.toFixed(3) : null; } catch (e) { g.sfx = null; }
    return g;
  }

  function set(ch, val) {
    if (ch === 'music' || ch === 'voice' || ch === 'sfx') v[ch] = num(val);
    else if (ch === 'offMusic' || ch === 'offVoice' || ch === 'offSfx') v[ch] = bool(val);
    save();
    apply();
    return v[ch];
  }

  load();

  return {
    KEY, DEF, v,
    get(ch) { return v[ch]; },
    eff, apply, save, load, set, gains,
    reset() { Object.assign(v, DEF); save(); apply(); return v; }
  };
})();

/* ============================================================
   BGM — «노래» 채널에 실제로 흐르는 배경음악
   게임에는 원래 배경음악이 없었다 — 설정의 «노래» 슬라이더가 진짜로 무언가를
   조절하도록, WebAudio 로 만든 짧은 다크 ostinato 를 여기서 돌린다.
   · 곡 : D단조 4마디 (Dm – B♭ – F – A) · 92 BPM · 8분음표 32칸 루프
   · 구성: 낮은 베이스 + 낮게 깔리는 화음 패드 + 심벌/킥 + 드문 브라스 스탬프
   · 출력: AUDIO_ENGINE 'music' 버스 → 설정 «노래» 볼륨이 그대로 곱해진다
   · 시작: 첫 터치(오디오 잠금 해제) 뒤. «노래» 끄기·전체 음소거(🎵)면 멈춘다.
   ============================================================ */
const BGM = (() => {
  const BPM = 92;
  const SD = 60 / BPM / 2;          /* 8분음표 길이(초) */
  const LOOP = 32;                  /* 4마디 × 8칸 */
  const ROOT = [146.83, 116.54, 174.61, 110.00];             /* D3 · B♭2 · F3 · A2 */
  const CHORD = [
    [220.00, 261.63, 329.63],       /* Dm  */
    [233.08, 293.66, 349.23],       /* B♭  */
    [261.63, 329.63, 392.00],       /* F   */
    [220.00, 277.18, 329.63]        /* A   */
  ];
  let timer = null, nextT = 0, step = 0, on = false, busNode = null, unlocked = false;

  function out() {
    if (typeof AUDIO_ENGINE === 'undefined' || !AUDIO_ENGINE.ctx) return null;
    const c = AUDIO_ENGINE.ctx();
    if (!c) return null;
    if (!busNode) busNode = AUDIO_ENGINE.bus('music');
    return busNode ? c : null;
  }

  function tone(c, t, f, dur, type, peak, glide) {
    if (!busNode) return;
    try {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f, t);
      if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, glide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(peak, .0002), t + .012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(busNode);
      o.start(t); o.stop(t + dur + .04);
    } catch (e) {}
  }

  function hit(c, t, dur, peak, hp) {
    if (!busNode) return;
    try {
      const n = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, n, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = c.createBufferSource(); s.buffer = buf;
      const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 5200;
      const g = c.createGain();
      g.gain.setValueAtTime(peak, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(busNode);
      s.start(t); s.stop(t + dur + .02);
    } catch (e) {}
  }

  function stepAt(c, i, t) {
    const bar = Math.floor(i / 8) % 4, s = i % 8;
    const root = ROOT[bar], ch = CHORD[bar];
    /* 베이스 — 1·2·4·6칸 */
    if (s === 0) tone(c, t, root / 2, .42, 'sawtooth', .085, root / 2 * .98);
    if (s === 2) tone(c, t, root / 2 * 1.5, .2, 'triangle', .05);
    if (s === 4) tone(c, t, root / 2, .3, 'sawtooth', .07);
    if (s === 6) tone(c, t, root / 2 * 1.25, .16, 'triangle', .045);
    /* 마디 첫 칸 — 낮게 깔리는 화음 패드 */
    if (s === 0) for (const f of ch) tone(c, t, f, 1.15, 'sine', .028);
    /* 브라스 스탬프 — 0 · 3 · 5칸에 짧게 */
    if (s === 0 || s === 3) {
      for (const f of ch) tone(c, t, f * 2, .12, 'sawtooth', .018);
    }
    /* 리듬 — 킥 0·4, 심벌 홀수 칸 */
    if (s === 0 || s === 4) tone(c, t, 120, .16, 'sine', .1, 45);
    if (s % 2 === 1) hit(c, t, .05, .012, 6200);
    if (s === 7) hit(c, t, .12, .02, 3800);
  }

  function tick() {
    const c = AUDIO_ENGINE.ctx && AUDIO_ENGINE.ctx();
    if (!c) return;
    if (c.state === 'suspended') { try { c.resume().catch(() => {}); } catch (e) {} return; }
    if (!busNode) { if (!out()) return; }
    if (nextT < c.currentTime) nextT = c.currentTime + .03;
    let guard = 0;
    while (nextT < c.currentTime + .28 && guard++ < 40) {
      try { stepAt(c, step, nextT); } catch (e) {}
      nextT += SD;
      step = (step + 1) % LOOP;
    }
  }

  function shouldPlay() {
    try {
      if (typeof SFX !== 'undefined' && SFX && SFX.muted) return false;   /* 🎵 전체 음소거 */
      if (typeof AUDIO_MIX !== 'undefined' && AUDIO_MIX.v.offMusic) return false;
      if (typeof AUDIO_MIX !== 'undefined' && AUDIO_MIX.v.music <= 0) return false;
    } catch (e) {}
    return true;
  }

  function start() {
    if (on) return true;
    if (!unlocked) return false;      /* 아직 사용자가 화면을 누르지 않았다 — 그 전에는 울리지 않는다 */
    const c = out();
    if (!c) return false;
    if (!shouldPlay()) return false;
    on = true;
    step = 0;
    nextT = c.currentTime + .06;
    try { clearInterval(timer); timer = setInterval(tick, 45); } catch (e) { on = false; return false; }
    return true;
  }

  function stop() {
    on = false;
    try { clearInterval(timer); } catch (e) {}
    timer = null;
  }

  /* 설정·음소거 변화에 맞춰 켜고 끈다 */
  function sync() {
    if (shouldPlay()) start(); else stop();
    return on;
  }

  /* 첫 터치 — 오디오 잠금이 풀렸으니 이제 소리를 낼 수 있다 */
  function unlock() {
    unlocked = true;
    return sync();
  }

  return {
    start, stop, sync, unlock,
    get playing() { return on; },
    state() { return { on, step, bpm: BPM, bus: busNode ? +busNode.gain.value.toFixed(3) : null }; }
  };
})();

/* 첫 터치에서 BGM 시작 (AudioContext 잠금이 풀린 그 순간) */
(function () {
  const kick = () => {
    try { BGM.unlock(); } catch (e) {}
  };
  try {
    window.addEventListener('pointerdown', kick, { passive: true });
    window.addEventListener('touchstart', kick, { passive: true });
    window.addEventListener('click', kick);
    window.addEventListener('keydown', kick);
  } catch (e) {}
})();

/* 🎵 전체 음소거를 누르면 BGM 도 함께 멈춘다 (해제하면 다시 흐른다) */
if (typeof SFX !== 'undefined' && SFX && SFX.toggle) {
  const _bgmToggle = SFX.toggle;
  SFX.toggle = function () {
    const m = _bgmToggle.call(SFX);
    try { if (m) BGM.stop(); else BGM.sync(); } catch (e) {}
    return m;
  };
}

/* 설정값을 처음 한 번 실제 오디오에 반영 */
try { AUDIO_MIX.apply(); } catch (e) {}

/* 검증용 — 설정 화면 없이도 채널 게인을 읽는다 */
window.__mix = () => ({
  v: Object.assign({}, AUDIO_MIX.v),
  gains: AUDIO_MIX.gains(),
  bgm: BGM.state()
});
