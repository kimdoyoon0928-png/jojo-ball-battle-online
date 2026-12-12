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
   BGM — «노래» 채널로 흐르는 «실제 음원» 배경음악
   a280994 에서 설정 화면을 만들며 임시로 넣었던 WebAudio 합성 ostinato 루프를 걷어내고,
   사용자가 보낸 노래로 바꿨다 (#6885 «이거 브금» · #7008 파일).
   · 음원   : src/assets/bgm.m4a — 빌드가 base64 로 index.html 안에 심고 BGM_SRC 로 넘긴다.
              원곡 282.92초에서 뒤 3.25초 완전 무음만 덜고, 끝 3초와 앞 3초를 크로스페이드한
              276.65초 루프 (−16 LUFS · 스테레오 48kHz · AAC 96kbps · 3.39MB)
   · 재생   : <audio loop> 하나를 계속 돌린다 (loop = true · 무한 루프). 첫 터치 뒤 시작.
   · 볼륨   : 설정 «노래» 슬라이더·켜기/끄기 값(AUDIO_MIX.eff('music'))이 이 엘리먼트의
              volume 에 그대로 들어간다. 슬라이더를 움직인 그 순간 바뀌고, 0%·끄기면 멈춘다.
              🎵 전체 음소거에서도 멈추고 해제하면 다시 흐른다.
   ============================================================ */
const BGM = (() => {
  const SRC = (typeof BGM_SRC !== 'undefined' && BGM_SRC) ? BGM_SRC : '';
  let el = null, blobUrl = null, unlocked = false, lastErr = '', plays = 0;
  /* #9216 «노래 끊김» — 재생기를 WebAudio 그래프 안으로 들여 놓고, 끊기면 되살린다 */
  let node = null, routed = false, dogId = 0, stalls = 0, resumes = 0;
  let lastT = 0, lastAt = 0;

  /* 실제로 넣을 볼륨(0~1) — 꺼짐·0% 는 0 */
  function effVol() {
    let v = 1;
    try { if (typeof AUDIO_MIX !== 'undefined') v = AUDIO_MIX.eff('music'); } catch (e) {}
    return Math.max(0, Math.min(1, +v || 0));
  }

  function media() {
    if (el || !SRC) return el;
    let src = SRC;
    /* data: URI 를 <audio> 에 그대로 넣으면 아이폰 사파리가 긴 음원을 못 여는 경우가 있어
       바이너리로 풀어 Blob URL 로 넘긴다 — 풀지 못하면 원래 data URI 그대로 쓴다 */
    try {
      const i = SRC.indexOf('base64,');
      const bin = atob(i >= 0 ? SRC.slice(i + 7) : SRC);
      const u = new Uint8Array(bin.length);
      for (let j = 0; j < bin.length; j++) u[j] = bin.charCodeAt(j);
      blobUrl = URL.createObjectURL(new Blob([u], { type: 'audio/mp4' }));
      src = blobUrl;
    } catch (e) { blobUrl = null; }
    const a = new Audio();
    a.preload = 'auto';
    a.loop = true;                       /* 무한 루프 */
    a.setAttribute('playsinline', '');
    a.setAttribute('webkit-playsinline', '');
    a.setAttribute('x-webkit-airplay', 'allow');
    a.volume = effVol();
    a.addEventListener('error', () => {
      lastErr = 'media ' + (a.error ? a.error.code : '?') + ' · ' + (a.currentSrc || '').slice(0, 24);
    });
    a.addEventListener('stalled', () => { lastErr = 'stalled'; });
    a.addEventListener('waiting', () => { lastErr = 'waiting'; });
    a.src = src;
    el = a;
    try { a.load(); } catch (e) {}
    return a;
  }

  /* 🎧 재생기를 «하나의» 오디오 그래프로 들인다 (#9216)
     · 폰에서는 <audio> 와 WebAudio 가 각자 소리를 내면 서로 출력을 뺏으며
       배경음악이 끊긴다. 재생기의 소리를 music 버스(WebAudio)로 통과시키면
       오디오 스레드가 한 곳에서 밀어 주므로 화면이 버벅여도 노래가 끊기지 않는다.
     · 이 브라우저가 MediaElementAudioSourceNode 를 못 쓰면 예전처럼
       재생기에서 바로 소리를 낸다(그래도 아래 감시가 되살린다). */
  function route(a) {
    if (routed) return true;
    try {
      const c = (typeof AUDIO_ENGINE !== 'undefined' && AUDIO_ENGINE && AUDIO_ENGINE.ctx) ? AUDIO_ENGINE.ctx() : null;
      if (!c || !c.createMediaElementSource) return false;
      node = c.createMediaElementSource(a);
      const bus = (AUDIO_ENGINE.bus && AUDIO_ENGINE.bus('music')) || c.destination;
      node.connect(bus);
      routed = true;
      try { a.volume = 1; } catch (e) {}      /* 볼륨은 music 버스 게인이 맡는다 */
      AUDIO_ENGINE.setVol('music', effVol());
      return true;
    } catch (e) {
      lastErr = 'route ' + String(e && e.message || e);
      routed = false; node = null;
      return false;
    }
  }

  /* 볼륨 넣기 — 그래프로 들였으면 재생기는 100%, 버스가 설정값을 곱한다 */
  function applyVol() {
    const v = effVol();
    if (!el) return v;
    try { el.volume = routed ? 1 : v; } catch (e) {}
    if (routed) { try { AUDIO_ENGINE.setVol('music', v); } catch (e) {} }
    return v;
  }

  function shouldPlay() {
    try { if (typeof SFX !== 'undefined' && SFX && SFX.muted) return false; } catch (e) {}
    return effVol() > 0;
  }

  function isPlaying() {
    return !!(el && !el.paused && !el.ended);
  }

  function start() {
    if (!unlocked || !shouldPlay()) return false;
    const a = media();
    if (!a) return false;
    route(a);                             /* 한 번만 — 두 번째부터는 그대로 */
    applyVol();                           /* 켜기 전에 볼륨부터 — 큰 소리로 튀지 않게 */
    if (!a.paused) return true;
    try {
      const p = a.play();
      plays++;
      lastT = a.currentTime; lastAt = performance.now();
      if (p && p.catch) p.catch(err => { lastErr = (err && err.name) ? err.name : String(err); });
    } catch (e) { lastErr = String(e); return false; }
    return true;
  }

  function stop() {
    if (!el) return false;
    try { el.pause(); } catch (e) {}
    return false;
  }

  /* 설정·음소거 변화에 맞춰 볼륨을 넣고 켜고 끈다 — 슬라이더·토글이 부르는 곳 */
  function sync() {
    if (!SRC) return false;
    if (shouldPlay()) start(); else stop();
    applyVol();
    return isPlaying();
  }

  /* 🚑 감시 — 노래가 «이유 없이» 멈추면 되살린다 (#9216)
     폰은 알림·통화·다른 앱이 소리를 가져가면 재생기를 스스로 멈춘다. 그대로 두면
     노래가 영영 끊긴 채로 남는다. 1.2초마다 한 번 보면서
       · 멈춰 있으면 다시 튼다
       · 틀어져 있는데 재생 위치가 안 흐르면(버퍼가 멈춤) 그 자리에서 되감아 다시 튼다
       · AudioContext 가 잠들어 있으면 깨운다
     */
  function watchdog() {
    if (!SRC || !unlocked) return;
    try {
      if (!shouldPlay()) { if (isPlaying()) stop(); return; }
      const a = media();
      if (!a) return;
      const c = (typeof AUDIO_ENGINE !== 'undefined' && AUDIO_ENGINE && AUDIO_ENGINE.ctx) ? AUDIO_ENGINE.ctx() : null;
      if (routed && c && c.state === 'suspended') { try { c.resume(); } catch (e) {} }
      if (a.paused || a.ended) {
        resumes++;
        start();
        lastT = a.currentTime; lastAt = performance.now();
        return;
      }
      const now = performance.now();
      const t = a.currentTime;
      if (Math.abs(t - lastT) < .02) {
        if (now - lastAt > 1600) {
          stalls++;
          lastErr = 'stall@' + t.toFixed(1);
          try { a.currentTime = Math.max(0, t); } catch (e) {}
          try { const p = a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
          lastAt = now;
          if (routed && c && c.state !== 'running') { try { c.resume(); } catch (e) {} }
        }
      } else { lastT = t; lastAt = now; }
    } catch (e) { lastErr = 'dog ' + String(e && e.message || e); }
  }

  /* 첫 터치 — 오디오 잠금이 풀렸으니 이제 소리를 낼 수 있다 */
  function unlock() {
    unlocked = true;
    if (!dogId && SRC) dogId = setInterval(watchdog, 1200);
    return sync();
  }

  return {
    start, stop, sync, unlock, watchdog,
    get playing() { return isPlaying(); },
    el() { return el; },
    state() {
      const a = el;
      return {
        ok: !!SRC, unlocked, playing: isPlaying(),
        loop: a ? !!a.loop : false,
        volume: a ? +a.volume.toFixed(3) : null,
        eff: +effVol().toFixed(3),
        t: a ? +a.currentTime.toFixed(2) : 0,
        dur: a && isFinite(a.duration) ? +a.duration.toFixed(2) : null,
        src: a ? (blobUrl ? 'blob' : 'data') : null,
        plays, routed, resumes, stalls, lastErr,
        ctx: (() => { try { return (typeof AUDIO_ENGINE !== 'undefined' && AUDIO_ENGINE) ? AUDIO_ENGINE.state() : 'none'; } catch (e) { return 'none'; } })()
      };
    }
  };
})();

/* 화면으로 돌아오면 노래를 다시 붙인다 — 폰이 앱을 재웠다 깨우면 재생기가 멈춰 있다 */
(function () {
  const back = () => { try { if (!document.hidden) BGM.sync(); } catch (e) {} };
  try {
    document.addEventListener('visibilitychange', back);
    window.addEventListener('focus', back);
    window.addEventListener('pageshow', back);
  } catch (e) {}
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
