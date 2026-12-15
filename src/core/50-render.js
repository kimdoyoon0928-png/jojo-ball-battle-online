/* ============================================================
   RENDER
   ============================================================ */
const IMG = {};
let bgCache = null;
const MANGA_IMG = (typeof MANGA_SRC === 'string') ? new Image() : null;
if (MANGA_IMG) MANGA_IMG.src = MANGA_SRC;
/* 체페리 ULT 컷인 — 실제 초상을 흑백 잉크 만화 패널로 바꾼 그림 */
const ZEP_CUTIN_IMG = (typeof CUTIN_SRC === 'string' && CUTIN_SRC) ? new Image() : null;
if (ZEP_CUTIN_IMG) ZEP_CUTIN_IMG.src = CUTIN_SRC;
/* ULT 3단 만화 컷인 패널 (하트·히트·비트) */
const PANEL_IMG = (typeof PANEL_SRC !== 'undefined' ? PANEL_SRC : []).map(src => { const im = new Image(); im.src = src; return im; });
/* 체페리 궁극기 컷신 — 사용자가 보낸 애니 클립에서 뽑은 만화 칸 네 장 */
const ZEPCINE_IMG = (typeof ZEPCINE_SRC !== 'undefined' ? ZEPCINE_SRC : []).map(src => { const im = new Image(); im.src = src; return im; });
/* 죠나단 각성 2번 «수중 파문» 컷신 — 수중 파문 영상에서 뽑은 네 장 */
const JONW_IMG = (typeof JONW_SRC !== 'undefined' ? JONW_SRC : []).map(src => { const im = new Image(); im.src = src; return im; });
/* 체페리 각성 2번 «선도 웨이브 킥» 컷신 — 전체 클립에서 뽑은 여섯 장 */
const ZEP2_IMG = (typeof ZEP2CINE_SRC !== 'undefined' ? ZEP2CINE_SRC : []).map(src => { const im = new Image(); im.src = src; return im; });
/* 각성 1번 «생명 파문 오버드라이브» 컷신 — 사용자가 보낸 클립(6793)에서 뽑은 여섯 장 (죠나단·체페리 공용) */
const LEAFCINE_IMG = (typeof LEAFCINE_SRC !== 'undefined' ? LEAFCINE_SRC : []).map(src => { const im = new Image(); im.src = src; return im; });
/* ⚡ 각성 컷신 — 디오(#4990) · 죠나단(#5028) 의 만화 칸 네 장씩 */
const DIOAWK_IMG = (typeof DIOAWK_SRC !== 'undefined' ? DIOAWK_SRC : []).map(src => { const im = new Image(); im.src = src; return im; });
const JONAWK_IMG = (typeof JONAWK_SRC !== 'undefined' ? JONAWK_SRC : []).map(src => { const im = new Image(); im.src = src; return im; });
const ZEPAWK_IMG = (typeof ZEPAWK_SRC !== 'undefined' ? ZEPAWK_SRC : []).map(src => { const im = new Image(); im.src = src; return im; });
/* ⚡ 스피드왜건 각성 컷신(#6092) — 사용자가 고른 두 장: 프로펠러 · 비행기 앞 스피드왜건 */
const SWAWK_IMG = (typeof SWAWK_SRC !== 'undefined' ? SWAWK_SRC : []).map(src => { const im = new Image(); im.src = src; return im; });
/* 각성 1번 2페이즈 — 눌끼한 나뭇잎 더미 (사용자가 보낸 사진에서 배경을 따 낸 PNG) */
const LEAFPILE_IMG = (typeof LEAFPILE_SRC === 'string' && LEAFPILE_SRC) ? new Image() : null;
if (LEAFPILE_IMG) LEAFPILE_IMG.src = LEAFPILE_SRC;
/* 스피드왜건 각성 1번 «스피드왜건 재단» — 사용자가 보낸 재단 건물 그림에서 하늘·잔디를 따 낸 PNG (#6295) */
const SWFOUND_IMG = (typeof SWFOUND_SRC === 'string' && SWFOUND_SRC) ? new Image() : null;
if (SWFOUND_IMG) SWFOUND_IMG.src = SWFOUND_SRC;
/* 스피드왜건 각성 2번 «재단 보급 투하» — 사용자가 보낸 상자 그림에서 흰 배경을 따 낸 PNG (#6840) */
const SWBOX_IMG = (typeof SWBOX_SRC === 'string' && SWBOX_SRC) ? new Image() : null;
if (SWBOX_IMG) SWBOX_IMG.src = SWBOX_SRC;
/* 🐴 웃는 죠니 맵 이벤트 — 슬로우 댄서를 탄 죠니 (#7298) */
const JOHNNYHORSE_IMG = (typeof JOHNNYHORSE_SRC === 'string' && JOHNNYHORSE_SRC) ? new Image() : null;
if (JOHNNYHORSE_IMG) JOHNNYHORSE_IMG.src = JOHNNYHORSE_SRC;
/* 📖 로한 집 앞 맵 이벤트 — 날아오는 책 (#7313) */
const ROHANBOOK_IMG = (typeof ROHANBOOK_SRC === 'string' && ROHANBOOK_SRC) ? new Image() : null;
if (ROHANBOOK_IMG) ROHANBOOK_IMG.src = ROHANBOOK_SRC;
/* ❄ 렛 잇 고 맵 이벤트 — 눈꽃 12종 (#7327) */
const SNOW_IMG = (typeof SNOW_SRC !== 'undefined' ? SNOW_SRC : []).map(src => { const im = new Image(); im.src = src; return im; });
/* 🎰 맵 룰렛 — 사용자가 고른 그림 맵 셋 (#7159). build_online.py 가 MAP_SRC 에 base64 WebP 로 심는다.
   일반 맵은 그림이 없으므로 여기에도 없다(캔버스가 ゴゴ 아레나를 그린다). */
const MAP_IMG = {};
if (typeof MAP_SRC !== 'undefined' && MAP_SRC) {
  for (const key in MAP_SRC) {
    if (!MAP_SRC[key]) continue;
    const im = new Image(); im.src = MAP_SRC[key]; MAP_IMG[key] = im;
  }
}
/* ORA 맵 (#7410) — 사용자가 보낸 해양생물 모음 그림에서 하나씩 잘라 낸 스프라이트와
   앰뷸런스 그림. build_online.py 가 MARINE_SRC · AMBULANCE_SRC 에 base64 로 심는다. */
const MARINE_IMG = {};
if (typeof MARINE_SRC !== 'undefined' && MARINE_SRC) {
  for (const key in MARINE_SRC) {
    if (!MARINE_SRC[key]) continue;
    const im = new Image(); im.src = MARINE_SRC[key]; MARINE_IMG[key] = im;
  }
}
const AMB_IMG = (typeof AMBULANCE_SRC !== 'undefined' && AMBULANCE_SRC) ? new Image() : null;
if (AMB_IMG) AMB_IMG.src = AMBULANCE_SRC;
/* 😭 «훌륭한 경치» 맵의 거대 죠셉 — 사용자가 보낸 얼굴 그림을 원형으로 오린 WebP (#7460) */
const VIEW_JOS_IMG = (typeof VIEW_SRC !== 'undefined' && VIEW_SRC && VIEW_SRC.img) ? new Image() : null;
if (VIEW_JOS_IMG) VIEW_JOS_IMG.src = VIEW_SRC.img;
/* 캐릭터가 아닌 초상 — 각성으로 늙은 스피드왜건(#6284) · 스피드왜건 군단 분신 5마리(#7958) */
const EXTRA_AV = ['speedwagon_old', 'swsq1', 'swsq2', 'swsq3', 'swsq4', 'swsq5'];
/* 주먹 스프라이트는 체페리 줌 펀치용 «위에서 본 👊» 하나만 쓴다 (#9429).
   예전 죠나단 장갑(fist_normal · fist_hamon)은 모든 캐릭터 주먹 통일로 걷어냈다. */
const ZEPFIST_IMG = {};
if (typeof ZEPFIST_SRC !== 'undefined' && ZEPFIST_SRC) {
  for (const key of ['normal', 'hamon']) {
    if (ZEPFIST_SRC[key]) { const im = new Image(); im.src = ZEPFIST_SRC[key]; ZEPFIST_IMG[key] = im; }
  }
}

/* 디오 각성 궁극기 «빵의 개수» 컷신 — 민준 님이 보낸 사진 네 장 (체펠리 · 빵 · 2분할 · 3분할) */
const DIOCINE_IMG = (typeof DIOCINE_SRC !== 'undefined' ? DIOCINE_SRC : []).map(src => { const im = new Image(); im.src = src; return im; });
const DIOA1_IMG = (typeof DIOA1_SRC !== 'undefined' ? DIOA1_SRC : []).map(src => { const im = new Image(); im.src = src; return im; });
/* 디오 각성 2번 «시생인 소환» — 「이 디오에게 복종해라!」 만화 칸 (클립 원본 해상도에서 잘라 낸 얼굴) */
const DIOA2_IMG = (typeof DIOA2_SRC === 'string' && DIOA2_SRC) ? new Image() : null;
if (DIOA2_IMG) DIOA2_IMG.src = DIOA2_SRC;

/* 3·4·5부 스탠드 그림 — 공 뒤에 떠서 같이 싸운다 (part345.html 에서 꺼낸 스프라이트) */
const STAND_IMG = {};
if (typeof P345_STANDS !== 'undefined' && P345_STANDS) {
  for (const key in P345_STANDS) {
    if (!P345_STANDS[key]) continue;
    const im = new Image(); im.src = P345_STANDS[key]; STAND_IMG[key] = im;
  }
}
/* DIO 필살기 로드롤러 */
const ROLLER_IMG = (typeof P345_ROLLER === 'string' && P345_ROLLER) ? new Image() : null;
if (ROLLER_IMG) ROLLER_IMG.src = P345_ROLLER;

function loadImages() {
  return new Promise(resolve => {
    const fistImgs = Object.values(ZEPFIST_IMG);
    const standImgs = Object.values(STAND_IMG);
    const mapImgs = Object.values(MAP_IMG);
    const marineImgs = Object.values(MARINE_IMG);
    const extra = (ROLLER_IMG ? 1 : 0) + (LEAFPILE_IMG ? 1 : 0) + (SWFOUND_IMG ? 1 : 0) + (SWBOX_IMG ? 1 : 0) + (AMB_IMG ? 1 : 0) + (VIEW_JOS_IMG ? 1 : 0) + EXTRA_AV.filter(k => AVATARS[k]).length;
    let left = CHARS.length + (MANGA_IMG ? 1 : 0) + (ZEP_CUTIN_IMG ? 1 : 0) + PANEL_IMG.length + ZEPCINE_IMG.length + JONW_IMG.length + ZEP2_IMG.length + LEAFCINE_IMG.length + DIOCINE_IMG.length + DIOA1_IMG.length + DIOAWK_IMG.length + JONAWK_IMG.length + ZEPAWK_IMG.length + SWAWK_IMG.length + (DIOA2_IMG ? 1 : 0) + fistImgs.length + standImgs.length + mapImgs.length + marineImgs.length + extra;
    const done = () => { if (--left <= 0) resolve(); };
    CHARS.forEach(c => {
      const im = new Image();
      im.onload = im.onerror = done;
      im.src = AVATARS[c.id];
      IMG[c.id] = im;
    });
    standImgs.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    if (ROLLER_IMG) { if (ROLLER_IMG.complete) done(); else ROLLER_IMG.onload = ROLLER_IMG.onerror = done; }
    if (MANGA_IMG) {
      if (MANGA_IMG.complete) done();
      else MANGA_IMG.onload = MANGA_IMG.onerror = done;
    }
    if (ZEP_CUTIN_IMG) {
      if (ZEP_CUTIN_IMG.complete) done();
      else ZEP_CUTIN_IMG.onload = ZEP_CUTIN_IMG.onerror = done;
    }
    PANEL_IMG.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    ZEPCINE_IMG.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    JONW_IMG.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    ZEP2_IMG.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    DIOCINE_IMG.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    DIOA1_IMG.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    if (DIOA2_IMG) { if (DIOA2_IMG.complete) done(); else DIOA2_IMG.onload = DIOA2_IMG.onerror = done; }
    LEAFCINE_IMG.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    DIOAWK_IMG.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    JONAWK_IMG.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    ZEPAWK_IMG.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    SWAWK_IMG.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    if (LEAFPILE_IMG) { if (LEAFPILE_IMG.complete) done(); else LEAFPILE_IMG.onload = LEAFPILE_IMG.onerror = done; }
    if (SWFOUND_IMG) { if (SWFOUND_IMG.complete) done(); else SWFOUND_IMG.onload = SWFOUND_IMG.onerror = done; }
    if (SWBOX_IMG) { if (SWBOX_IMG.complete) done(); else SWBOX_IMG.onload = SWBOX_IMG.onerror = done; }
    if (VIEW_JOS_IMG) { if (VIEW_JOS_IMG.complete) done(); else VIEW_JOS_IMG.onload = VIEW_JOS_IMG.onerror = done; }
    EXTRA_AV.forEach(k => {
      if (!AVATARS[k]) return;
      const im = new Image();
      im.onload = im.onerror = done;
      im.src = AVATARS[k];
      IMG[k] = im;
    });
    fistImgs.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    mapImgs.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    marineImgs.forEach(im => { if (im.complete) done(); else im.onload = im.onerror = done; });
    if (AMB_IMG) { if (AMB_IMG.complete) done(); else AMB_IMG.onload = AMB_IMG.onerror = done; }
    if (!left) resolve();
  });
}

/* ---------- 아레나 배경 (#9026) ----------
   세계가 아무리 넓어도 «세계 크기의 배경 캔버스» 를 만들지 않는다.
   예전에는 세계 크기만 한 오프스크린 캔버스 한 장을 만들어 두고 찍어 냈는데,
   뱀서류 4인(3.4배)이면 1,400×3,100 ≈ 435만 px 라 폰에서 5.2M px 제한에 걸려
   해상도가 뭉개지고 메모리도 크게 먹었다.
   이제는 «화면보다 조금 큰» 한 장(화면 + 여백 140px)만 기기 해상도로 그려 두고
   1:1 로 찍어 낸다. 카메라가 절반 넘게 움직일 때만 다시 그리고, 그 사이에는
   복사 한 번이라 넓은 필드에서도 60fps 가 유지된다. */
let bgV = null;                                  /* 스크롤 배경 캐시 */
const BG_M = 140;                                /* 화면 둘레 여백(px) */

function buildArenaBg() { bgV = null; }           /* 호출부 호환 — 다시 그리라고 알린다 */

/* 원(반지름 r)이 사각형과 만나는가 — 안 보이는 것의 비싼 그리기를 건너뛴다 */
function circleHitsRect(x, y, r, rx, ry, rw, rh) {
  const nx = Math.max(rx, Math.min(x, rx + rw));
  const ny = Math.max(ry, Math.min(y, ry + rh));
  return (x - nx) * (x - nx) + (y - ny) * (y - ny) <= r * r + 1;
}

/* 배경 한 장을 (vx,vy,vw,vh) 세계 사각형 안에 그린다 */
function paintArenaBg(c, B, vx, vy, vw, vh) {
  const bx = B.bounds || { x: 8, y: 60, w: GS.W - 16, h: GS.H - 164 };
  const W = Math.max(1, bx.ww || GS.W), H = Math.max(1, bx.wh || GS.H);
  const S = GS.S;
  const ax0 = bx.x, ay0 = bx.y, ax1 = bx.x + bx.w, ay1 = bx.y + bx.h;
  const bcx = ax0 + bx.w / 2, bcy = ay0 + bx.h / 2;
  const R = Math.min(bx.w, bx.h) * .42;

  /* 1) 바깥 배경 — 세계 전체에 깔던 그라디언트 */
  const g = c.createLinearGradient(0, 0, W * .3, H);
  g.addColorStop(0, '#241033'); g.addColorStop(.45, '#160a22'); g.addColorStop(1, '#09050f');
  c.fillStyle = g; c.fillRect(vx, vy, vw, vh);

  /* 2) 가운데 빛무리 */
  const gcx = W / 2, gcy = ay0 + bx.h * .45, gr = Math.max(W, bx.h) * .7;
  if (circleHitsRect(gcx, gcy, gr, vx, vy, vw, vh)) {
    const rg = c.createRadialGradient(gcx, gcy, 10, gcx, gcy, gr);
    rg.addColorStop(0, 'rgba(120,60,180,.35)');
    rg.addColorStop(.5, 'rgba(80,30,120,.12)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = rg; c.fillRect(vx, vy, vw, vh);
  }

  /* 3) 아레나 — 뽑힌 맵 그림이 있으면 그림을, 없으면 ゴゴ 아레나를 그린다 */
  const _map = (typeof mapById === 'function') ? mapById(GS.mapId) : null;
  const _mimg = (_map && _map.img) ? MAP_IMG[_map.id] : null;
  const _useImg = !!(_mimg && _mimg.complete && _mimg.naturalWidth > 0);
  const inside = vx >= ax0 && vy >= ay0 && vx + vw <= ax1 && vy + vh <= ay1;

  c.save();
  if (!inside) { roundRect(c, ax0, ay0, bx.w, bx.h, 18); c.clip(); }

  if (_useImg) {
    /* 그림 맵 — 비율을 지키며 아레나를 꽉 채우고(cover), 그린 부분만 잘라 그린다 */
    const iw = _mimg.naturalWidth, ih = _mimg.naturalHeight;
    const k = Math.max(bx.w / iw, bx.h / ih);
    const dw = iw * k, dh = ih * k;
    const dx = ax0 + (bx.w - dw) / 2, dy = ay0 + (bx.h - dh) / 2;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    let sx0 = (vx - dx) / k, sy0 = (vy - dy) / k, sw = vw / k, sh = vh / k;
    if (sx0 < 0) { sw += sx0; sx0 = 0; }
    if (sy0 < 0) { sh += sy0; sy0 = 0; }
    if (sx0 + sw > iw) sw = iw - sx0;
    if (sy0 + sh > ih) sh = ih - sy0;
    if (sw > 0 && sh > 0) {
      c.drawImage(_mimg, sx0, sy0, sw, sh, dx + sx0 * k, dy + sy0 * k, sw * k, sh * k);
    }
    c.fillStyle = 'rgba(9,4,16,.34)';
    c.fillRect(vx, vy, vw, vh);
    const tg = c.createLinearGradient(ax0, ay0, ax0, ay1);
    tg.addColorStop(0, 'rgba(6,2,12,.46)');
    tg.addColorStop(.30, 'rgba(6,2,12,.05)');
    tg.addColorStop(.72, 'rgba(6,2,12,.10)');
    tg.addColorStop(1, 'rgba(6,2,12,.52)');
    c.fillStyle = tg; c.fillRect(vx, vy, vw, vh);
    if (ay1 - 40 < vy + vh && ay1 - 8 > vy) {
      c.save();
      c.globalAlpha = .62;
      c.font = `900 ${Math.round(10.5 * S)}px 'Pretendard','Apple SD Gothic Neo','Malgun Gothic',system-ui,sans-serif`;
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      const label = 'MAP · ' + _map.name;
      const lw = c.measureText(label).width;
      const lx = ax0 + 12, ly = ay0 + bx.h - 12;
      c.fillStyle = 'rgba(6,2,12,.55)';
      roundRect(c, lx, ly - 14, lw + 14, 20, 9); c.fill();
      c.fillStyle = _map.accent || '#f2c230';
      c.fillText(label, lx + 7, ly + 0.5);
      c.restore();
    }
  } else {
    const fg = c.createLinearGradient(ax0, ay0, ax0, ay1);
    fg.addColorStop(0, '#2f1445');
    fg.addColorStop(.5, '#1d0e2c');
    fg.addColorStop(1, '#120820');
    c.fillStyle = fg; c.fillRect(vx, vy, vw, vh);

    /* 대각 만화 줄무늬 — 화면에 걸리는 줄만 */
    const ly0 = Math.max(vy, ay0), ly1 = Math.min(vy + vh, ay1);
    if (ly1 > ly0) {
      c.strokeStyle = 'rgba(255,255,255,.028)';
      c.lineWidth = 14;
      const sMin = vx - 14 - ax0 - (ly1 - ay0);
      const sMax = vx + vw + 14 - ax0 - (ly0 - ay0);
      for (let s = Math.floor(sMin / 46) * 46; s <= sMax; s += 46) {
        c.beginPath();
        c.moveTo(ax0 + s, ay0);
        c.lineTo(ax0 + s + bx.h, ay0 + bx.h);
        c.stroke();
      }
    }
    /* 가운데 링 */
    if (circleHitsRect(bcx, bcy, R + 8, vx, vy, vw, vh)) {
      c.strokeStyle = 'rgba(242,194,48,.10)'; c.lineWidth = 2;
      c.beginPath(); c.arc(bcx, bcy, R, 0, TAU); c.stroke();
      c.beginPath(); c.arc(bcx, bcy, R * .58, 0, TAU); c.stroke();
      c.setLineDash([6, 10]);
      c.strokeStyle = 'rgba(242,194,48,.14)';
      c.beginPath(); c.arc(bcx, bcy, R * .2, 0, TAU); c.stroke();
      c.setLineDash([]);
    }
    /* 십자선 */
    c.strokeStyle = 'rgba(255,255,255,.04)';
    if (bcx > vx && bcx < vx + vw) {
      c.beginPath(); c.moveTo(bcx, ay0); c.lineTo(bcx, ay1); c.stroke();
    }
    if (bcy > vy && bcy < vy + vh) {
      c.beginPath(); c.moveTo(ax0, bcy); c.lineTo(ax1, bcy); c.stroke();
    }

    /* 가장자리 망점 — 네 변 띠 중 그리는 부분만 */
    const step = 16, band = 110;
    const gx0 = ax0 + 10, gy0 = ay0 + 10;
    const bands = [
      [ax0, ay0, bx.w, band],
      [ax0, ay1 - band, bx.w, band],
      [ax0, ay0, band, bx.h],
      [ax1 - band, ay0, band, bx.h]
    ];
    c.fillStyle = 'rgba(255,255,255,.045)';
    for (const bd of bands) {
      const ix0 = Math.max(bd[0], vx), iy0 = Math.max(bd[1], vy);
      const ix1 = Math.min(bd[0] + bd[2], vx + vw), iy1 = Math.min(bd[1] + bd[3], vy + vh);
      if (ix1 <= ix0 || iy1 <= iy0) continue;
      for (let x = gx0 + Math.ceil((ix0 - gx0) / step) * step; x <= ix1; x += step) {
        for (let y = gy0 + Math.ceil((iy0 - gy0) / step) * step; y <= iy1; y += step) {
          const edge = Math.min(x - ax0, ax1 - x, y - ay0, ay1 - y);
          if (edge > band) continue;
          c.globalAlpha = .05 * (1 - edge / band);
          c.beginPath(); c.arc(x, y, 1.5 * S, 0, TAU); c.fill();
        }
      }
    }
    c.globalAlpha = 1;

    /* ゴゴゴ — 아레나 구석이 화면에 들어왔을 때만 */
    c.font = `900 ${Math.round(26 * S)}px system-ui,sans-serif`;
    c.fillStyle = 'rgba(242,194,48,.09)';
    if (ay0 + 74 > vy && ax1 - 60 < vx + vw) {
      c.save(); c.translate(ax1 - 14, ay0 + 44); c.textAlign = 'right';
      c.fillText('ゴ', 0, 0); c.fillText('ゴ', -2, 30); c.restore();
    }
    if (ay1 - 26 < vy + vh && ax0 + 60 > vx) {
      c.save(); c.translate(ax0 + 16, ay1 - 16); c.textAlign = 'left';
      c.fillText('ゴ', 0, 0); c.restore();
    }
  }

  /* 4) 안쪽 비네트 */
  const vg = c.createRadialGradient(bcx, bcy, Math.min(bx.w, bx.h) * .25, bcx, bcy, Math.max(bx.w, bx.h) * .62);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,.45)');
  c.fillStyle = vg; c.fillRect(vx, vy, vw, vh);
  c.restore();

  /* 5) 테두리 */
  roundRect(c, ax0, ay0, bx.w, bx.h, 18);
  c.strokeStyle = 'rgba(242,194,48,.55)'; c.lineWidth = 2.5; c.stroke();
  roundRect(c, ax0 + 4, ay0 + 4, bx.w - 8, bx.h - 8, 15);
  c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 1; c.stroke();
}

/* 매 프레임 — 캐시 한 장을 1:1 로 찍는다. 카메라가 크게 움직였을 때만 다시 그린다 */
function drawArenaBg(c, B, cam) {
  const W = GS.W, H = GS.H;
  const px0 = cam ? (cam.px || 0) : 0, py0 = cam ? (cam.py || 0) : 0;
  let ccx = (B.cam && typeof B.cam.x === 'number') ? B.cam.x : (W / 2 - px0);
  let ccy = (B.cam && typeof B.cam.y === 'number') ? B.cam.y : (H / 2 - py0);
  /* 비트다운 줌 — 두 공 사이도 덮이게 중심을 조금 당긴다 */
  if (B.bd && B.bd.a && B.bd.v) {
    ccx = (ccx + (B.bd.a.x + B.bd.v.x) / 2) / 2;
    ccy = (ccy + (B.bd.a.y + B.bd.v.y) / 2) / 2;
  }
  const bx = B.bounds || {};
  /* 🎥 배율이 1 보다 작으면 화면이 더 넓은 세계를 담는다 — 캐시도 그만큼 넓게 (키에 배율 포함) (#10956) */
  const cz = (cam && cam.z > 0) ? cam.z : 1;
  const key = [W, H, GS.dpr | 0, B.mode, GS.mapId, bx.x | 0, bx.y | 0, bx.w | 0, bx.h | 0, bx.ww | 0, bx.wh | 0,
    cz.toFixed(3)].join(',');
  const cw = W / cz + BG_M * 2, ch = H / cz + BG_M * 2;
  /* 캐시 해상도 — 화면에 찍힐 때 «기기 픽셀과 1:1» 이 되게 배율을 곱해 둔다.
     배율 0.75 면 축소되니 그만큼 낮게 굽고, 1.26 이면 높게 굽는다. (면적·메모리는 예전과 비슷) (#10956) */
  const ds = Math.min(2.6, Math.max(1, (GS.dpr || 1) * cz));
  /* 캐시는 «보이는 화면 + 둘레 여백» — 화면 중심이 아니라 화면 네 변 기준
     (배율이 1이 아니면 보이는 세계가 W/z 라, 캐시도 그 폭의 한가운데에 둔다) (#10956) */
  const ox = ccx - cw / 2, oy = ccy - ch / 2;
  const moved = !bgV || bgV.key !== key ||
    Math.abs(ccx - bgV.cx) > BG_M * .8 || Math.abs(ccy - bgV.cy) > BG_M * .8;
  if (moved) {
    let cv = bgV && bgV.cv;
    const nw = Math.round(cw * ds), nh = Math.round(ch * ds);
    if (!cv || cv.width !== nw || cv.height !== nh) {
      cv = document.createElement('canvas');
      cv.width = nw; cv.height = nh;
    }
    const g2 = cv.getContext('2d');
    g2.setTransform(1, 0, 0, 1, 0, 0);
    g2.clearRect(0, 0, nw, nh);
    g2.scale(ds, ds);
    g2.translate(-ox, -oy);
    paintArenaBg(g2, B, ox, oy, cw, ch);
    bgV = { cv: cv, key: key, cx: ccx, cy: ccy, x: ox, y: oy, w: cw, h: ch, ds: ds };
  }
  c.drawImage(bgV.cv, bgV.x, bgV.y, bgV.w, bgV.h);
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function roundedTag(c, x, y, w, h, r, fill, stroke) {
  roundRect(c, x, y, w, h, r);
  c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = Math.max(1, r * .22); c.stroke(); }
}

/* 연습 더미 얼굴 — 샌드백 + 빨간 과녁 */
function drawDummyFace(c, b, S) {
  const r = b.r;
  const g = c.createRadialGradient(-r * .32, -r * .42, r * .15, 0, 0, r * 1.05);
  g.addColorStop(0, '#ecd0a0'); g.addColorStop(.58, '#c9a068'); g.addColorStop(1, '#8a6534');
  c.fillStyle = g;
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  // 가죽 이음새
  c.strokeStyle = 'rgba(88,56,20,.45)';
  c.lineWidth = 1.3 * S;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + .2;
    c.beginPath();
    c.moveTo(Math.cos(a) * r * .34, Math.sin(a) * r * .34);
    c.lineTo(Math.cos(a) * r * .97, Math.sin(a) * r * .97);
    c.stroke();
  }
  // 과녁
  const rings = [['#f4f1e6', .70], ['#d6343a', .50], ['#f4f1e6', .32], ['#d6343a', .15]];
  for (const [col2, k] of rings) {
    c.fillStyle = col2;
    c.beginPath(); c.arc(0, 0, r * k, 0, TAU); c.fill();
  }
  c.fillStyle = 'rgba(0,0,0,.18)';
  c.beginPath(); c.arc(-r * .12, -r * .16, r * .06, 0, TAU); c.fill();
  // 상단 묶음끈
  c.strokeStyle = '#6b4a1e'; c.lineWidth = 2.6 * S;
  c.beginPath(); c.arc(0, -r * .78, r * .55, Math.PI * 1.18, Math.PI * 1.82); c.stroke();
}

function render() {
  const c = GS.ctx;
  if (!c) return;
  c.setTransform(GS.dpr, 0, 0, GS.dpr, 0, 0);
  const B = GS.B;
  if (GS.screen === 'select' || !B) {
    const g = c.createLinearGradient(0, 0, GS.W * .4, GS.H);
    g.addColorStop(0, '#241033'); g.addColorStop(.6, '#12081c'); g.addColorStop(1, '#08040d');
    c.fillStyle = g; c.fillRect(0, 0, GS.W, GS.H);
    return;
  }

  const sh = B.shake + (B.bd && B.bd.shakeT > 0 ? 8 * GS.S : 0);
  const sx = sh > .3 ? rnd(-sh, sh) : 0;
  const sy = sh > .3 ? rnd(-sh, sh) : 0;
  const cam = cameraFor(B);

  c.setTransform(GS.dpr, 0, 0, GS.dpr, 0, 0);
  c.clearRect(0, 0, GS.W, GS.H);
  c.fillStyle = '#08040d'; c.fillRect(0, 0, GS.W, GS.H);

  c.save();
  c.translate(sx, sy);
  c.translate(cam.px || 0, cam.py || 0);
  c.translate(cam.x, cam.y); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);

  const bbx = B.bounds || {};
  const ww = bbx.ww || GS.W, wh = bbx.wh || GS.H;
  if (!GS.cam) GS.cam = { px: 0, py: 0, x: 0, y: 0, z: 1 };
  GS.cam.px = cam.px || 0; GS.cam.py = cam.py || 0; GS.cam.x = cam.x; GS.cam.y = cam.y; GS.cam.z = cam.z;
  /* #9026 — 세계가 넓어도 카메라에 보이는 부분만 그린다 (캐시 없음 · 해상도 그대로) */
  drawArenaBg(c, B, cam);
  drawDomains(c, B);
  drawIceFields(c, B);
  /* 🦇 뱀서류 — 경험치 보석 · 회복 아이템 · 보스 체력 바 (바닥과 공 사이) */
  if (typeof VSURV !== 'undefined' && VSURV.isOn()) VSURV.drawWorld(c, B);
  drawSwFound(c, B);
  drawSwFoundAim(c, B);
  /* 스피드왜건 각성 2번 — 떨어지는 상자의 그림자·표적 원은 바닥에, 상자 자체는 공 위에 */
  drawSwBoxGround(c, B);
  drawSwBoxAim(c, B);
  /* 🗺 맵 전용 이벤트 — 말이 지나갈 길의 예고선 · 책의 바닥 그림자 · 눈꽃 · 벽 나이프 (#7298~#7341) */
  drawJohnnyHorseGround(c, B);
  drawRohanBookGround(c, B);
  drawLetitgoSnows(c, B);
  drawWallCracks(c, B);
  /* ORA 맵 — 그림 속 빨간 버튼의 «눌린 / 사용 완료» 표시 (#7410) */
  drawOraButtons(c, B);
  drawWaterBack(c, B);
  drawAimGuide(c, B);
  drawVspAim(c, B);
  drawStands(c, B);
  drawProjectiles(c, B);
  if (typeof VSURV !== 'undefined' && VSURV.isOn() && B.mode === 'survive') VSURV.drawEntities(c, B);
  else drawBalls(c, B);
  /* 🗺 맵 전용 이벤트 — 달리는 말 · 날아가는 책은 공 위에 그린다 (#7298 · #7313) */
  drawJohnnyHorseRun(c, B);
  drawRohanBookAir(c, B);
  drawDioKnives(c, B);
  drawPikachuZaps(c, B);
  drawSwBoxAir(c, B);
  drawSwBoxFrag(c, B);
  drawDioBeams(c, B);
  drawLeafS1World(c, B);
  drawZepTethers(c, B);
  drawBeatdownWorld(c, B);
  drawFx(c, B);
  drawWaterFront(c, B);
  drawNumbers(c, B);

  c.restore();

  drawWaterTint(c, B);
  drawBubbles(c, B);
  drawUltPage(c, B);
  drawCalls(c, B);
  drawComboDamage(c, B);
  drawCountdown(c, B);
  drawRoundBanner(c, B);
  drawBeatdownUI(c, B);
  drawCutin(c, B);
  drawZepCine(c, B);
  drawDioCine(c, B);
  drawJonCine(c, B);
  drawZepS2Cine(c, B);
  drawLeafS1Cine(c, B);
  drawDioS1Cine(c, B);
  drawAwkCine(c, B);
  drawTimeStop(c, B);

  /* 🧭 무대가 화면보다 넓은 판 — 화면 밖 아군·보스·상대를 가장자리 표시로 알린다 (#9001)
     🎬 30웨이브 DIO 도망 컷신 동안에는 가장자리 표시·미니맵을 걷는다 (#11436) */
  const _inCine = (typeof VSURV !== 'undefined' && VSURV.isOn && VSURV.isOn() && VSURV.inCine && VSURV.inCine());
  if (!_inCine) {
    drawOffscreenMarks(c, B);
    /* 🗺 오른쪽 위 미니맵 — 전체 맵 · 카메라 시야 · 나/동료/적/소환수 (#9026) */
    drawMinimap(c, B);
  }
  /* 🎬 30웨이브 DIO «도망 컷신» 막 — 어둡힌 배경·레터박스·집중선·대사 (#11424 · #11436).
     미니맵·가장자리 표시보다 «위» 에 그려야 막이 제대로 화면을 덮는다. */
  if (typeof VSURV !== 'undefined' && VSURV.isOn && VSURV.isOn() && VSURV.drawCine) VSURV.drawCine(c, B);

  if (B.flash > 0) {
    c.globalAlpha = Math.min(.55, B.flash);
    c.fillStyle = B.flashColor;
    c.fillRect(0, 0, GS.W, GS.H);
    c.globalAlpha = 1;
  }
}

/* ============================================================
   🧭 화면 밖 가장자리 표시 — 무대가 화면보다 클 때 (#9001)
   내 공을 따라가는 카메라 밖으로 나간 동료·보스·상대가 어느 쪽에 있는지
   가장자리에 작은 화살표와 이름으로 알려 준다.
   ============================================================ */
/* 화면에서 HUD(위)와 버튼(아래)이 덮는 높이 — 가장자리 표시가 그 밑으로만 뜨게.
   매 프레임 DOM 을 재면 느려서 0.4초에 한 번만 잰다. */
function offscreenBounds() {
  const H = GS.H;
  const now = (GS.B && GS.B.now) || 0;
  if (GS._obT !== undefined && now - GS._obT < .4 && GS._ob) return GS._ob;
  let top = 62, bot = 120;
  try {
    const ids = ['.topbar', '#hud-teams', '#vs-hud', '#vs-party', '#hud-enemies'];
    for (const id of ids) {
      const el = document.querySelector(id);
      if (!el) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || el.classList.contains('hidden')) continue;
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.bottom > top) top = r.bottom;
    }
    const act = document.getElementById('act-row');
    if (act) {
      const r = act.getBoundingClientRect();
      if (r.height > 0) bot = Math.max(bot, H - r.top + 8);
    }
  } catch (e) {}
  top = Math.min(top + 10, H * .34);
  /* 여러 명이 싸우는 판은 HUD 줄이 더 있다 — 이름표가 그 밑으로만 뜨게 바닥을 잡아 준다 */
  const multi = (GS.B && GS.B.balls && GS.B.balls.length > 2) ||
    (typeof VSURV !== 'undefined' && VSURV.isOn && VSURV.isOn() && VSURV.partyN && VSURV.partyN() > 1);
  top = Math.max(top, multi ? 148 : 74);
  top = Math.min(top, H * .34);
  bot = Math.min(Math.max(bot, 108), H * .30);
  GS._ob = { top: top, bot: bot };
  GS._obT = now;
  return GS._ob;
}

/* ============================================================
   🗺 미니맵 (#9026) — 탕탕특공대처럼 «전체 맵» 을 오른쪽 위에
   ------------------------------------------------------------
   무대가 화면보다 넓은 판(뱀서류 1~4인 · 2:2 · 난투)에서만 나온다.
   1:1 · 연습(1.0배)은 화면이 곧 무대라 숨긴다.
   보여 주는 것: 아레나 경계 · 지금 카메라 시야 사각형 · 나(금) · 동료(하늘)
   · 적 플레이어·시생인(빨강 점) · 소환수(보라) · 엘리트(하늘 다이아) · 보스(별)
   상단 HUD(탑바 · 팀/적 칩 · 뱀서류 칩 줄 · 보스 HP 바)를 재서 그 아래에 놓는다.
   ============================================================ */
function miniHudTop() {
  const now = (GS.B && GS.B.now) || 0;
  if (GS._mtT !== undefined && now - GS._mtT < .4 && GS._mt !== undefined) return GS._mt;
  let top = 56;
  try {
    const ids = ['.topbar', '#hud-teams', '#hud-enemies', '.oppcard', '#vs-hud', '#vs-party'];
    for (const id of ids) {
      const el = document.querySelector(id);
      if (!el) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || el.classList.contains('hidden')) continue;
      const r = el.getBoundingClientRect();
      if (r.height > 0 && r.bottom > top) top = Math.max(top, r.bottom);
      /* 칩이 컨테이너보다 삐져나오는 경우(팀 HUD) — 두 단계 아래까지 재서 챙긴다 */
      for (const kid of el.children) {
        for (const g of kid.children) {
          const gr = g.getBoundingClientRect();
          if (gr.height > 0 && gr.width > 0 && gr.bottom > top) top = Math.max(top, gr.bottom);
        }
      }
    }
  } catch (e) {}
  /* 🦇 뱀서류 — 화면 가운데 위 «보스 HP 바» 자리도 늘 비켜 둔다 (보스가 뜰 때 자리가 튀지 않게) */
  try {
    const vs = (typeof VSURV !== 'undefined' && VSURV.isOn && VSURV.isOn()) ? VSURV._V() : null;
    if (vs) {
      const sy0 = (vs.party.length > 1 ? 140 : 108);
      top = Math.max(top, sy0 + 20 * GS.S + 10);
    }
  } catch (e) {}
  GS._mt = Math.round(top + 8);
  GS._mtT = now;
  return GS._mt;
}

/* 미니맵 상자 — 넓은 무대가 아니면 null */
function miniMapBox(B) {
  const bx = (B && B.bounds) || {};
  const W = GS.W, H = GS.H;
  const ww = bx.ww || W, wh = bx.wh || H;
  if (!(ww > W + .5 || wh > H + .5)) return null;
  /* 컷신·비트다운·멈춤 화면에서는 HUD 를 가리지 않는다 */
  if (B.bd || B.cutin || B.awkCine || B.ts || B.ultPage) return null;
  const bw = Math.round(clamp(W * .21, 60, 92));
  const bh = Math.round(clamp(bw * (wh / ww), 76, 182));
  const x = W - bw - (W >= 380 ? 9 : 6);
  const y = miniHudTop();
  if (y + bh > H * .62) return null;      /* 너무 낮게 내려가면 그리지 않는다 */
  return { x: x, y: y, w: bw, h: bh };
}

function drawMinimap(c, B) {
  GS._mini = null;
  if (!B || !B.bounds || GS.screen !== 'battle') return;
  const box = miniMapBox(B);
  if (!box) return;
  const W = GS.W, H = GS.H, S = GS.S;
  const bx = B.bounds;
  const ww = Math.max(1, bx.ww || W), wh = Math.max(1, bx.wh || H);
  const pad = 4;
  const sc = Math.min((box.w - pad * 2) / ww, (box.h - pad * 2) / wh);
  const mw = ww * sc, mh = wh * sc;
  const ox = box.x + (box.w - mw) / 2, oy = box.y + (box.h - mh) / 2;
  const MX = function (x) { return ox + x * sc; };
  const MY = function (y) { return oy + y * sc; };
  GS._mini = { x: box.x, y: box.y, w: box.w, h: box.h, bottom: box.y + box.h, right: box.x + box.w };

  c.save();
  /* 판 — 반투명 + 금색 테 */
  roundRect(c, box.x, box.y, box.w, box.h, 10);
  c.fillStyle = 'rgba(6,3,10,.80)'; c.fill();
  roundRect(c, box.x + .7, box.y + .7, box.w - 1.4, box.h - 1.4, 9.4);
  c.strokeStyle = 'rgba(242,194,48,.42)'; c.lineWidth = 1.4; c.stroke();
  roundRect(c, box.x + 1.6, box.y + 1.6, box.w - 3.2, box.h - 3.2, 8.6);
  c.clip();

  /* 무대(아레나) 경계 */
  const ax = MX(bx.x), ay = MY(bx.y), aw = bx.w * sc, ah = bx.h * sc;
  c.fillStyle = 'rgba(126,64,190,.26)';
  c.fillRect(ax, ay, aw, ah);
  /* 가운데 십자 — 지도 느낌 */
  c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(ax + aw / 2, ay); c.lineTo(ax + aw / 2, ay + ah); c.stroke();
  c.beginPath(); c.moveTo(ax, ay + ah / 2); c.lineTo(ax + aw, ay + ah / 2); c.stroke();
  c.strokeStyle = 'rgba(242,194,48,.48)'; c.lineWidth = 1;
  c.strokeRect(ax + .5, ay + .5, aw - 1, ah - 1);

  /* 지금 카메라 시야 사각형 — 배율만큼 넓어진다 (#10956) */
  const cam = B.cam || { x: ww / 2, y: wh / 2 };
  const mz = (typeof camZoomOf === 'function') ? camZoomOf(B) : 1;
  const vw2 = W / mz / 2, vh2 = H / mz / 2;
  /* 시야 사각형 — 아레나 안쪽으로 잘라 그린다 */
  const rx0 = clamp(cam.x - vw2, Math.min(bx.x, bx.x + bx.w), Math.max(bx.x, bx.x + bx.w));
  const rx1 = clamp(cam.x + vw2, Math.min(bx.x, bx.x + bx.w), Math.max(bx.x, bx.x + bx.w));
  const ry0 = clamp(cam.y - vh2, Math.min(bx.y, bx.y + bx.h), Math.max(bx.y, bx.y + bx.h));
  const ry1 = clamp(cam.y + vh2, Math.min(bx.y, bx.y + bx.h), Math.max(bx.y, bx.y + bx.h));
  c.save();
  c.setLineDash([3 * 1, 2.4 * 1]);
  c.strokeStyle = 'rgba(255,255,255,.60)'; c.lineWidth = 1.1;
  c.strokeRect(MX(rx0), MY(ry0), (rx1 - rx0) * sc, (ry1 - ry0) * sc);
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.055)';
  c.fillRect(MX(rx0), MY(ry0), (rx1 - rx0) * sc, (ry1 - ry0) * sc);

  /* 점 찍기 */
  const dot = function (x, y, r, fill, ring, ringW) {
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill();
    if (ring) { c.lineWidth = ringW || 1; c.strokeStyle = ring; c.stroke(); }
  };
  const me = (typeof camFocusBall === 'function') ? camFocusBall(B) : B.player;
  const myTeam = me ? (me.team | 0) : 0;
  const vs = (typeof VSURV !== 'undefined' && VSURV.isOn && VSURV.isOn()) ? VSURV._V() : null;
  const miniR = Math.max(1.15, Math.min(box.w, box.h) * .017);

  /* 적 — 작은 점 (시생인 무리 · 적 플레이어) */
  let boss = null, elites = [];
  for (const b of B.balls) {
    if (!b || b === me) continue;
    if (b.dead && !b.isPlayer) {
      if (!(b.boss || b.elite)) continue;
    }
    if (b.isPlayer && b.dead) continue;
    const isFoe = !!b.vsFoe || (b.team | 0) !== myTeam;
    if (b.boss) { boss = b; continue; }
    if (b.elite) { elites.push(b); continue; }
    if (b.isSummon || b.isMarine || b.isAmbulance) {
      /* 소환수 — 우리 편은 보라, 적 편은 붉은 보라 */
      const ally = (b.team | 0) === myTeam;
      dot(MX(b.x), MY(b.y), miniR * 1.28, ally ? 'rgba(198,150,255,.95)' : 'rgba(255,140,190,.95)', 'rgba(0,0,0,.55)', .8);
      continue;
    }
    if (isFoe) dot(MX(b.x), MY(b.y), miniR, 'rgba(255,110,140,.92)');
    else dot(MX(b.x), MY(b.y), miniR * 1.15, 'rgba(120,215,255,.95)');
  }
  /* 엘리트 — 하늘 다이아 */
  for (const b of elites) {
    const x = MX(b.x), y = MY(b.y), r = miniR * 2.1;
    c.save(); c.translate(x, y); c.rotate(Math.PI / 4);
    c.fillStyle = 'rgba(143,216,255,.98)'; c.fillRect(-r * .62, -r * .62, r * 1.24, r * 1.24);
    c.lineWidth = 1; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeRect(-r * .62, -r * .62, r * 1.24, r * 1.24);
    c.restore();
  }
  /* 보스 — 별 (금) */
  if (boss) {
    const x = MX(boss.x), y = MY(boss.y), r = miniR * 3.3;
    c.save();
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rr = i % 2 ? r * .46 : r;
      i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
        : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath();
    c.fillStyle = '#ffd75e'; c.fill();
    c.lineWidth = 1; c.strokeStyle = 'rgba(90,10,26,.9)'; c.stroke();
    c.restore();
  }
  /* 🎁 보물 상자 · 💣🧲⏱ 바닥 아이템 — 미니맵에도 표시 (#11512) */
  if (vs) {
    for (const it of (vs.items || [])) {
      const col = it.kind === 'bomb' ? '#ffb03a' : it.kind === 'magnet' ? '#8fe9ff'
        : it.kind === 'clock' ? '#dff4ff' : '#7bf5a0';
      dot(MX(it.x), MY(it.y), miniR * 1.5, col, 'rgba(0,0,0,.55)', .8);
    }
    if (vs.chest && !vs.chest.got) {
      const x = MX(vs.chest.x), y = MY(vs.chest.y), r = miniR * 2.6;
      c.save();
      c.translate(x, y); c.rotate(Math.PI / 4);
      c.fillStyle = '#ffe38a'; c.fillRect(-r * .6, -r * .6, r * 1.2, r * 1.2);
      c.lineWidth = 1; c.strokeStyle = 'rgba(90,40,0,.9)'; c.strokeRect(-r * .6, -r * .6, r * 1.2, r * 1.2);
      c.restore();
    }
  }
  /* 나 — 금색 + 흰 테 (맨 위) */
  if (me) {
    dot(MX(me.x), MY(me.y), miniR * 2.5, '#ffe38a', 'rgba(255,255,255,.95)', 1.3);
    dot(MX(me.x), MY(me.y), miniR * .85, '#7a2a00');
  }
  c.restore();

  /* 이름표 — 지도 위에 «🗺 MAP» */
  try {
    c.save();
    c.font = `900 ${Math.max(7, Math.round(7.6))}px system-ui,-apple-system,sans-serif`;
    c.textAlign = 'left'; c.textBaseline = 'top';
    c.fillStyle = 'rgba(255,227,138,.75)';
    c.fillText('🗺 MAP', box.x + 6, box.y + 4);
    let n = 0;
    if (vs && vs.foes) { for (const f of vs.foes) if (!f.dead) n++; }
    c.textAlign = 'right';
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.fillText(vs ? String(n) : '', box.x + box.w - 6, box.y + 4);
    c.restore();
  } catch (e) {}
}

function drawOffscreenMarks(c, B) {
  const bx = B.bounds || {};
  const W = GS.W, H = GS.H;
  const ww = bx.ww || W, wh = bx.wh || H;
  if (!(ww > W + .5 || wh > H + .5)) return;
  if (B.bd || B.cutin || B.awkCine || B.ts) return;
  const S = GS.S;
  const cam = cameraFor(B);
  const list = [];
  GS._marks = [];
  const vs = (typeof VSURV !== 'undefined' && VSURV.isOn && VSURV.isOn()) ? VSURV._V() : null;
  if (vs && vs.party) {
    const me = vs.me || vs.party[0];
    for (const p of vs.party) {
      if (p === me || p.dead) continue;
      list.push({ b: p, col: p.char.color, lbl: p.char.short || p.char.name });
    }
    if (vs.boss && !vs.boss.dead) list.push({ b: vs.boss, col: '#ff6a86', lbl: 'DIO', boss: true });
    for (const f of (vs.foes || [])) {
      if (f.elite && !f.dead) { list.push({ b: f, col: '#8fd8ff', lbl: '엘리트' }); break; }
    }
  } else {
    const me = B.player;
    for (const b of B.balls) {
      if (!b || b.dead || b === me || b.isSummon) continue;
      const ally = me && b.team === me.team;
      list.push({ b: b, col: ally ? '#8fe9ff' : (b.char.color || '#ff6a86'), lbl: b.char.short || b.char.name, ally: ally });
    }
  }
  if (!list.length) return;

  const insetX = 26;
  const ui = offscreenBounds();
  const topPad = ui.top;
  const botPad = ui.bot;
  const cx = W / 2, cy = topPad + (H - topPad - botPad) / 2;
  const rx = W / 2 - insetX, ry = Math.max(40, (H - topPad - botPad) / 2);
  const edgePad = 8;

  c.save();
  for (const it of list) {
    const b = it.b;
    const sx = (b.x - cam.x) * cam.z + cam.x + (cam.px || 0);
    const sy = (b.y - cam.y) * cam.z + cam.y + (cam.py || 0);
    if (sx > edgePad && sx < W - edgePad && sy > topPad && sy < H - botPad) continue;
    let dx = sx - cx, dy = sy - cy;
    const l = Math.hypot(dx, dy);
    if (l < 1) { dx = 0; dy = -1; } else { dx /= l; dy /= l; }
    const t = Math.min(rx / Math.max(.0015, Math.abs(dx)), ry / Math.max(.0015, Math.abs(dy)));
    const px = cx + dx * t, py = cy + dy * t;
    const ang = Math.atan2(dy, dx);
    const r = (it.boss ? 10.5 : 9) * Math.max(.85, Math.min(1.1, S));
    if (GS._marks) GS._marks.push({ lbl: it.lbl, x: Math.round(px), y: Math.round(py), ang: +ang.toFixed(2) });

    c.save();
    c.globalAlpha = it.boss ? .95 : .84;
    /* 화살표 — 가장자리에서 그 방향을 가리킨다 */
    c.save();
    c.translate(px, py);
    c.rotate(ang);
    c.fillStyle = it.col;
    c.shadowColor = it.col; c.shadowBlur = 8;
    c.beginPath();
    c.moveTo(r, 0); c.lineTo(-r * .55, -r * .62); c.lineTo(-r * .28, 0); c.lineTo(-r * .55, r * .62);
    c.closePath(); c.fill();
    c.restore();
    /* 이름표 — 화살표보다 안쪽(화면 중앙 쪽)에 */
    const fs = Math.max(8, Math.round(9 * Math.min(1.15, S)));
    c.font = '900 ' + fs + 'px system-ui,-apple-system,sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = c.measureText(it.lbl).width;
    const lx = px - dx * r * 2.2, ly = py - dy * r * 2.2;
    const bw = tw + 9, bh = fs + 6;
    c.globalAlpha = .92;
    c.fillStyle = 'rgba(6,3,10,.72)';
    roundRect(c, lx - bw / 2, ly - bh / 2, bw, bh, bh / 2); c.fill();
    c.strokeStyle = it.col; c.lineWidth = 1; c.globalAlpha = .55;
    roundRect(c, lx - bw / 2, ly - bh / 2, bw, bh, bh / 2); c.stroke();
    c.globalAlpha = 1;
    c.fillStyle = it.col;
    c.fillText(it.lbl, lx, ly + .5);
    c.restore();
  }
  c.restore();
}

/* ---------- 벽꿍 균열 (아레나 벽에 남는 금) ---------- */
function drawWallCracks(c, B) {
  const list = B.wallCracks;
  if (!list || !list.length) return;
  const S = GS.S;
  c.save();
  for (const k of list) {
    const a = Math.min(1, (k.life / k.max) * 1.7) * .9;
    if (a <= .01) continue;
    c.save();
    c.translate(k.x, k.y);

    /* 충돌 자국의 검은 구멍 + 밝은 테두리 */
    c.globalAlpha = a * .9;
    c.fillStyle = '#0b0512';
    c.beginPath(); c.ellipse(0, 0, 9 * k.scale, 11 * k.scale, 0, 0, TAU); c.fill();
    c.globalAlpha = a * .8;
    c.strokeStyle = 'rgba(255,236,180,.9)';
    c.lineWidth = 2 * S;
    c.beginPath(); c.ellipse(0, 0, 10.8 * k.scale, 12.8 * k.scale, 0, 0, TAU); c.stroke();

    /* 갈라진 금 — 어두운 홈 + 밝은 골격 (어두운 벽에서도 잘 보이게) */
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const arm of k.arms) {
      c.globalAlpha = a * .95;
      c.strokeStyle = '#08030e';
      c.lineWidth = 4.2 * S * k.scale;
      c.beginPath(); c.moveTo(0, 0);
      for (const p of arm) c.lineTo(p[0], p[1]);
      c.stroke();
      c.globalAlpha = a * .92;
      c.strokeStyle = '#efe4cc';
      c.lineWidth = 1.9 * S * k.scale;
      c.stroke();
    }
    /* 떨어져 나간 돌조각 */
    c.globalAlpha = a * .8;
    c.fillStyle = '#f7f0de';
    for (const ch of k.chips) { c.beginPath(); c.arc(ch[0], ch[1], ch[2] * .55, 0, TAU); c.fill(); }
    c.restore();
  }
  c.globalAlpha = 1;
  c.restore();
}

/* ---------- ULT 3단 만화 페이지 컷인 (하트 · 히트 · 비트) ----------
   세로로 긴 만화 한 페이지가 화면을 덮고,
   위 디바이더는 오른쪽으로 올라가고(/) 아래 디바이더는 오른쪽으로 내려간다(\).
   각 패널은 음성의 하트/히트/비트 순간에 오른쪽에서 로켓처럼 꽃힌다. */
function drawUltPage(c, B) {
  const P = B.ultPage;
  if (!P || !P.b) return;
  const S = GS.S, W = GS.W, H = GS.H;
  const at = ultNow(P.b);
  if (at > ULT_SYNC.closeAt + .3) { B.ultPage = null; ultPageUI(false); return; }

  const openP = clamp((at - P.shownAt) / .16, 0, 1);
  if (openP <= 0) return;
  const closing = at >= ULT_SYNC.closeAt;
  const cP = closing ? clamp((at - ULT_SYNC.closeAt) / .22, 0, 1) : 0;
  const easeOut = x => 1 - Math.pow(1 - x, 3);

  const pw = Math.min(W * (H < 700 ? .72 : .80), 470);
  const ph = Math.min(pw * 1.33, H * .62);
  const k = (1 + (1 - easeOut(openP)) * .16) * (1 + cP * .18);
  const alpha = Math.min(1, openP * 1.7) * (1 - cP);
  /* 연타 구간(히트 이후)에는 페이지가 잔소리처럼 떨린다 */
  const trem = at > 4.6 ? Math.min(1, (at - 4.6) / 2.4) : 0;
  const jx = trem * 1.9 * S * Math.sin(at * 61), jy = trem * 1.7 * S * Math.cos(at * 73);

  const cx0 = W / 2, cy0 = H * (H < 700 ? .45 : .49);
  const x0 = cx0 - pw / 2, y0 = cy0 - ph / 2;

  c.save();
  c.globalAlpha = alpha;
  c.translate(cx0 + jx, cy0 + jy);
  c.rotate(-.012 + (1 - openP) * .035 + cP * .02);
  c.scale(k, k);
  c.translate(-cx0, -cy0);

  /* 페이지 뒷면 — 검은 바탕 + 흰 테두리 */
  c.save();
  c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 26 * S;
  roundRect(c, x0, y0, pw, ph, 10 * S);
  c.fillStyle = '#07040d'; c.fill();
  c.restore();
  roundRect(c, x0, y0, pw, ph, 10 * S);
  c.lineWidth = 7 * S; c.strokeStyle = '#f6f1e4'; c.stroke();
  roundRect(c, x0 + 7 * S, y0 + 7 * S, pw - 14 * S, ph - 14 * S, 6 * S);
  c.lineWidth = 1.6 * S; c.strokeStyle = 'rgba(0,0,0,.55)'; c.stroke();

  /* 패널 경계선 */
  const g = 9 * S;
  const iL = x0 + g, iR = x0 + pw - g;
  const yA_l = y0 + ph * .352, yA_r = y0 + ph * .288;   // '/' 오른쪽이 높다
  const yB_l = y0 + ph * .660, yB_r = y0 + ph * .724;   // '\' 오른쪽이 낮다
  const iT = y0 + g, iB = y0 + ph - g;

  const geo = [
    [iL, iR, iT, iT, yA_l, yA_r],
    [iL, iR, yA_l, yA_r, yB_l, yB_r],
    [iL, iR, yB_l, yB_r, iB, iB]
  ];
  const gut = 3.2 * S;

  for (let i = 0; i < 3; i++) {
    const t0 = Math.max(ULT_SYNC.pageHit[i], P.shownAt + (i ? 0 : .05));
    const p = clamp((at - t0) / .19, 0, 1);
    const ep = easeOut(p);
    const dx = (1 - ep) * 44 * S;
    const [xL, xR, yTL, yTR, yBL, yBR] = geo[i];
    const gx0 = xL + dx, gx1 = xR + dx;
    const yT0 = yTL + gut, yT1 = yTR + gut, yB0 = yBL - gut, yB1 = yBR - gut;

    /* 아직 안 채워진 패널 — 만화지 바탕 + 빗금 */
    if (p <= 0) {
      c.save();
      c.beginPath();
      c.moveTo(xL, yT0); c.lineTo(xR, yT1); c.lineTo(xR, yB1); c.lineTo(xL, yB0); c.closePath();
      c.clip();
      c.globalAlpha = alpha * .9;
      c.fillStyle = '#0e0917'; c.fillRect(xL, Math.min(yT0, yT1), xR - xL, Math.max(yB0, yB1) - Math.min(yT0, yT1));
      c.globalAlpha = alpha * .10;
      c.strokeStyle = '#ffffff'; c.lineWidth = 1.2 * S;
      for (let d = -60; d < (xR - xL) + 60; d += 16 * S) {
        c.beginPath(); c.moveTo(xL + d, Math.max(yB0, yB1)); c.lineTo(xL + d + (Math.max(yB0, yB1) - Math.min(yT0, yT1)), Math.min(yT0, yT1)); c.stroke();
      }
      c.restore();
      continue;
    }
    const bw = gx1 - gx0, bh = Math.max(yB0, yB1) - Math.min(yT0, yT1);
    c.save();
    c.beginPath();
    c.moveTo(gx0, yT0); c.lineTo(gx1, yT1); c.lineTo(gx1, yB1); c.lineTo(gx0, yB0); c.closePath();
    c.clip();
    c.globalAlpha = alpha * (.35 + .65 * ep);
    const img = PANEL_IMG[i];
    if (img && img.complete && img.naturalWidth) {
      const sc = Math.max(bw / img.naturalWidth, bh / img.naturalHeight) * (1 + (1 - ep) * .12);
      const iw = img.naturalWidth * sc, ih = img.naturalHeight * sc;
      const cx = (gx0 + gx1) / 2, cy = (Math.min(yT0, yT1) + Math.max(yB0, yB1)) / 2;
      c.drawImage(img, cx - iw / 2, cy - ih / 2, iw, ih);
    } else {
      c.fillStyle = ['#5a1f1f', '#3a2a12', '#12303a'][i];
      c.fillRect(gx0, Math.min(yT0, yT1), bw, bh);
    }
    /* 만화 톤 — 아래쪽을 살짝 어둡게 */
    const vg = c.createLinearGradient(0, Math.min(yT0, yT1), 0, Math.max(yB0, yB1));
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.42)');
    c.fillStyle = vg; c.fillRect(gx0, Math.min(yT0, yT1), bw, bh);

    /* 패널 단어 — ハート / ヒート / ビート */
    const word = ULT_SYNC.pageWord[i];
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.font = `900 ${Math.round(29 * S)}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
    c.lineJoin = 'round';
    c.globalAlpha = alpha * ep;
    c.lineWidth = 7 * S; c.strokeStyle = 'rgba(10,6,18,.92)';
    c.strokeText(word, gx0 + 12 * S, yB0 - 12 * S);
    c.fillStyle = i === 2 ? '#ffe38a' : '#fff'; c.fillText(word, gx0 + 12 * S, yB0 - 12 * S);
    c.restore();

    /* 패널 테두리 — 흰 구트 + 안쪽 검정선 */
    c.save();
    c.beginPath();
    c.moveTo(gx0, yT0); c.lineTo(gx1, yT1); c.lineTo(gx1, yB1); c.lineTo(gx0, yB0); c.closePath();
    c.lineWidth = 1.3 * S; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke();
    c.restore();

    /* 꼭힐 때 오른쪽에서 밀려오는 흰 섬광 */
    if (p < 1) {
      c.save();
      c.beginPath();
      c.moveTo(gx0, yT0); c.lineTo(gx1, yT1); c.lineTo(gx1, yB1); c.lineTo(gx0, yB0); c.closePath();
      c.clip();
      c.globalAlpha = alpha * (1 - p) * .75;
      c.fillStyle = '#fff';
      c.fillRect(gx0 + bw * .55, yT0, bw * .55, yB0 - yT0);
      c.restore();
    }
  }

  /* ゴゴゴ — 페이지 밖 모서리 */
  const gs = 30 * S;
  const pulse = .55 + .45 * Math.sin(at * 9);
  cutinGoro(c, x0 - gs * .55, y0 + ph * .10, gs * .62, -.14, alpha * .55 * pulse);
  cutinGoro(c, x0 + pw + gs * .05, y0 + ph * .52, gs * .55, .10, alpha * .5 * pulse);
  cutinGoro(c, x0 - gs * .35, y0 + ph * .82, gs * .48, -.06, alpha * .45 * pulse);

  c.restore();
  c.globalAlpha = 1;
}

/* ---------- 스탠드 — 3·4·5부 공 뒤에 떠 있는 스탠드 그림 ---------- */
function drawStands(c, B) {
  const S = GS.S;
  const bd = B.bounds;
  c.save();
  /* 아레나 밖(HUD 위)으로 스탠드가 삐져나오지 않게 */
  c.beginPath(); c.rect(bd.x, bd.y, bd.w, bd.h); c.clip();
  for (const b of B.balls) {
    const ch = b.char;
    if (!ch || !ch.stand) continue;
    const im = STAND_IMG[ch.stand];
    if (!im || !im.complete || !im.naturalWidth) continue;
    if (b.dead && b.koT > .55) continue;
    const h = b.r * 3.9;
    const w = h * (im.naturalWidth / im.naturalHeight);
    const a = aimOf(b);
    const lunge = (b.castFlash > 0 ? .5 : (b.dash ? .3 : 0)) * b.r;
    const bob = Math.sin(B.t * 2.1 + b.id * 1.7) * h * .03;
    const flip = a.x < -.12 ? -1 : 1;
    const fade = (b.dead ? Math.max(0, 1 - b.koT / .9) : 1) * (b.spawnT > 0 ? clamp(1 - b.spawnT / .55, 0, 1) : 1);
    c.save();
    c.globalAlpha = fade;
    c.translate(b.x + a.x * lunge, b.y - b.r * .15 + a.y * lunge * .45 + bob);
    c.scale(flip, 1);
    c.shadowColor = ch.color; c.shadowBlur = 16 * S;
    c.drawImage(im, -w / 2, -h, w, h);
    c.shadowBlur = 0;
    c.restore();
  }
  c.restore();
}

/* ---------- 시간 정지 — 화면이 푸른빛으로 굳는다 ---------- */
/* 얼음 가루 한 알 — 눈 결정처럼 작은 다이아몬드 */
function drawIceMote(c, x, y, r, color, alpha) {
  c.save();
  c.translate(x, y);
  c.globalAlpha = alpha;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, -r); c.lineTo(r * .72, 0); c.lineTo(0, r); c.lineTo(-r * .72, 0);
  c.closePath(); c.fill();
  c.globalAlpha = alpha * .8;
  c.fillStyle = '#ffffff';
  c.beginPath(); c.arc(0, 0, r * .3, 0, TAU); c.fill();
  c.restore();
}

function drawDioS1Cine(c, B) {
  const C = B.dioS1;
  if (!C || !C.b) return;
  if (typeof DIO_S1_CUTS === 'undefined' || !DIO_S1_CUTS.length) return;
  const W = GS.W, H = GS.H, S = GS.S, now = B.now;
  const at = dioS1CineNow(B);
  const cuts = DIO_S1_CUTS;
  let idx = -1;
  for (let i = 0; i < cuts.length; i++) if (at >= cuts[i].t) idx = i;
  if (idx < 0) return;
  const cut = cuts[idx];
  const nextT = (idx + 1 < cuts.length) ? cuts[idx + 1].t : Infinity;
  const endT = (cut.until != null) ? cut.until : nextT;
  if (at >= endT) return;
  const img = (() => { const im = DIOA1_IMG[cut.img]; return (im && im.complete && im.naturalWidth) ? im : null; })();

  /* 1) 배경 — 깊은 초록빛 어둠 + 파문 불티 */
  c.save();
  /* 컷인 동안은 아레나를 완전히 덮는다 (뒤 비치는 그림 없이) */
  c.fillStyle = '#050b14';
  c.fillRect(0, 0, W, H);
  const egd = c.createRadialGradient(W * .5, H * .48, Math.min(W, H) * .10, W * .5, H * .5, Math.max(W, H) * .82);
  egd.addColorStop(0, 'rgba(70,150,220,.34)');
  egd.addColorStop(.55, 'rgba(8,24,44,.55)');
  egd.addColorStop(1, 'rgba(0,0,0,.90)');
  c.fillStyle = egd; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.1 + now * .7 + at * .4;
    const rr = Math.min(W, H) * (.22 + .3 * ((i * 5) % 7) / 6);
    drawIceMote(c, W * .5 + Math.cos(a) * rr, H * .5 + Math.sin(a * 1.3) * rr * .9,
      (4 + (i % 4) * 1.8) * S, i % 3 ? '#7fd6ff' : '#cdefff',
      .10 + .16 * Math.abs(Math.sin(now * 1.5 + i)));
  }

  /* 2) 집중선 */
  const mx = W * .5, my = H * .5;
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const ang = i / 34 * TAU + Math.sin(now * 1.5 + i) * .03;
    const r0 = Math.min(W, H) * .26;
    const r1 = Math.hypot(W, H) * (.5 + .12 * ((i * 7) % 5) / 4);
    c.globalAlpha = .05 + .08 * ((i * 3) % 4) / 3;
    c.strokeStyle = i % 4 === 0 ? '#8fd8ff' : '#e8faff';
    c.lineWidth = (i % 3 === 0 ? 2.2 : 1) * S;
    c.beginPath();
    c.moveTo(mx + Math.cos(ang) * r0, my + Math.sin(ang) * r0);
    c.lineTo(mx + Math.cos(ang) * r1, my + Math.sin(ang) * r1);
    c.stroke();
  }
  c.restore(); c.globalAlpha = 1;

  /* 3) 만화 칸 — 사용자가 보낸 클립에서 뽑은 장면 */
  const pw = Math.min(W * 1.16, 560);
  const ph = pw / (cut.aps || 2.23);
  const inP = clamp((at - cut.t) / .18, 0, 1);
  const ep = 1 - Math.pow(1 - inP, 3);
  const sc = 1.28 - .28 * ep;
  const rot = (cut.rot || -.03) + (1 - ep) * .09;
  const cx = W * .5 - (1 - ep) * W * .16;
  const cy = H * .48;

  c.save();
  c.translate(cx, cy); c.rotate(rot); c.scale(sc, sc);
  c.save();
  c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 26 * S; c.shadowOffsetY = 6 * S;
  c.fillStyle = '#08121c';
  c.fillRect(-pw / 2 - 9 * S, -ph / 2 - 9 * S, pw + 18 * S, ph + 18 * S);
  c.restore();
  const rim = c.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2);
  rim.addColorStop(0, '#8fd8ff'); rim.addColorStop(.45, '#e8faff'); rim.addColorStop(1, '#2f6fa0');
  c.fillStyle = rim;
  c.fillRect(-pw / 2 - 4 * S, -ph / 2 - 4 * S, pw + 8 * S, ph + 8 * S);

  c.save();
  c.beginPath(); c.rect(-pw / 2, -ph / 2, pw, ph); c.clip();
  if (img) {
    const push = 1 + .05 * clamp((at - cut.t) / Math.max(.3, endT - cut.t), 0, 1);
    const kk = Math.max(pw / img.naturalWidth, ph / img.naturalHeight) * push;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, -img.naturalWidth * kk / 2, -img.naturalHeight * kk / 2, img.naturalWidth * kk, img.naturalHeight * kk);
  } else {
    const g2 = c.createLinearGradient(0, -ph / 2, 0, ph / 2);
    g2.addColorStop(0, '#14324a'); g2.addColorStop(1, '#06101a');
    c.fillStyle = g2; c.fillRect(-pw / 2, -ph / 2, pw, ph);
  }
  const vg = c.createLinearGradient(0, -ph / 2, 0, ph / 2);
  vg.addColorStop(0, 'rgba(4,10,18,.40)');
  vg.addColorStop(.26, 'rgba(0,0,0,0)');
  vg.addColorStop(.74, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4,10,18,.58)');
  c.fillStyle = vg; c.fillRect(-pw / 2, -ph / 2, pw, ph);
  c.restore();

  c.strokeStyle = 'rgba(6,14,22,.9)'; c.lineWidth = 1.4 * S;
  c.strokeRect(-pw / 2 + 2 * S, -ph / 2 + 2 * S, pw - 4 * S, ph - 4 * S);

  /* 자막 띠 — 대사가 있는 칸에만 */
  if (cut.cap) {
    const bh = ph * .2;
    const by = ph / 2 - bh;
    c.fillStyle = 'rgba(6,16,26,.93)';
    c.fillRect(-pw / 2 + 2 * S, by, pw - 4 * S, bh);
    c.strokeStyle = '#8fd8ff'; c.lineWidth = 1.6 * S;
    c.strokeRect(-pw / 2 + 5 * S, by + 3 * S, pw - 10 * S, bh - 6 * S);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const fs = cineCaptionSize(c, cut.cap, Math.min(bh * .48, pw * .1), Math.min(pw, W) - 30 * S);
    c.font = `900 ${fs}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
    c.lineWidth = fs * .22; c.strokeStyle = '#164a72';
    c.strokeText(cut.cap, 0, by + bh / 2 + 1 * S);
    c.fillStyle = '#e6f8ff';
    c.fillText(cut.cap, 0, by + bh / 2 + 1 * S);
  }

  const ks = Math.max(20, Math.min(46, W * .1));
  drawMangaKata(c, cut.kata || 'ゴゴゴ', -pw / 2 + ks * 1.1, -ph / 2 + ks * .8, ks, .14, '#e6f8ff', '#123a5c');
  c.restore();

  /* 4) 마지막 칸 — 화면을 가르는 황금파문 섬광 */
  if (cut.impact) {
    const k = clamp((at - cut.t) / .42, 0, 1);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU + .15;
      const len = Math.max(W, H) * (.18 + .55 * k) * (.7 + .3 * ((i * 5) % 7) / 6);
      c.globalAlpha = (1 - k) * .45;
      c.strokeStyle = i % 3 ? '#c9f7a2' : '#e8faff';
      c.lineWidth = (2 + (i % 4)) * S * (1 - k * .5);
      c.beginPath();
      c.moveTo(W * .5 + Math.cos(a) * W * .05, H * .5 + Math.sin(a) * H * .05);
      c.lineTo(W * .5 + Math.cos(a) * len, H * .5 + Math.sin(a) * len);
      c.stroke();
    }
    c.restore();
  }

  /* 5) 칸 바깥으로 흩날리는 얼음 가루 */
  for (let i = 0; i < 12; i++) {
    const a = i * 2.7 + now * .9;
    const rr = Math.min(W, H) * (.36 + .12 * Math.sin(now * .8 + i));
    drawIceMote(c, W * .5 + Math.cos(a) * rr, H * .55 + Math.sin(a * 1.2) * rr * .8,
      (4 + (i % 3) * 2.2) * S, i % 3 ? '#6cc9ff' : '#cdefff',
      .16 + .2 * Math.abs(Math.sin(now * 1.7 + i)));
  }
  c.globalAlpha = 1;
}

/* ============================================================
   디오 각성 2번 «시생인 소환» — 사용자 요청 #4465
   "이걸로 나에게 복종해라 하고 괴인 두비 할때 두비가 똭 왕첸 할때 왕첸이 똭
    어둠의 잭 할때 잭이 똭 하게 해줘"
     · 0 ~ 2.60초 : 「이 디오에게 복종해라!」 — 클립에서 잘라 낸 디오 얼굴이
       만화 칸으로 꽂히고, 화면을 붉은 집중선이 감싼다. 대사가 끝난 뒤
       0.55초 텀(#4545) 동안에도 칸과 자막이 그대로 남아 숨을 고른다.
     · 그 뒤 : 아레나가 그대로 보이는 위에, 이름이 불릴 때마다 그놈의 만화 배지가
       «톡» 튀어나온다 (두비 → 왕첸 → 잭). 아레나의 «똭!» 연출은 30-engine.js 가 낸다.
   ============================================================ */
/* 디오 각성 2번 «시생인 소환» — 만화 칸 연출은 #6209 로 걷어 냈다.
   (사용자: "2번스킬은 그냥 아예 컷신 없에자") — 칸·자막·HUD 가림 없이 아레나가 그대로 보이고,
   누르는 순간 셋이 «똭!» 하고 나온다. 그 연출은 30-engine.js · 이펙트(summonpop·summonname)가 낸다. */

function drawTimeStop(c, B) {
  const ts = B.ts;
  if (!ts) return;
  const k = clamp(ts.t / ts.dur, 0, 1), S = GS.S;
  c.save();
  c.globalAlpha = .14 + .06 * Math.sin(B.t * 7);
  c.fillStyle = '#bfe4ff';
  c.fillRect(0, 0, GS.W, GS.H);
  /* 가장자리 은은한 비네트 */
  const g = c.createRadialGradient(GS.W / 2, GS.H / 2, Math.min(GS.W, GS.H) * .22, GS.W / 2, GS.H / 2, Math.max(GS.W, GS.H) * .72);
  g.addColorStop(0, 'rgba(200,235,255,0)');
  g.addColorStop(1, 'rgba(120,190,255,.36)');
  c.globalAlpha = .55 + .2 * Math.sin(B.t * 4);
  c.fillStyle = g;
  c.fillRect(0, 0, GS.W, GS.H);
  /* 멈춘 세계의 결 */
  c.globalAlpha = .1;
  c.strokeStyle = '#eaf6ff'; c.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    const y = (i / 26) * GS.H + (B.t * 14) % (GS.H / 26);
    c.beginPath(); c.moveTo(0, y); c.lineTo(GS.W, y); c.stroke();
  }
  c.globalAlpha = .9;
  c.textAlign = 'center';
  c.font = `900 ${Math.round(28 * S)}px ${BUB_FONT}`;
  c.lineWidth = 5 * S; c.strokeStyle = 'rgba(8,20,40,.7)';
  c.strokeText('시간 정지', GS.W / 2, GS.H * .185);
  c.fillStyle = 'rgba(238,250,255,.95)';
  c.fillText('시간 정지', GS.W / 2, GS.H * .185);
  c.globalAlpha = 1;
  c.restore();
}


/* ============================================================
   ORA 맵 (#7410) — 빨간 버튼 표시 · 해양생물 떼 · 폭주 앰뷸런스
   ============================================================ */
function drawOraButtons(c, B) {
  if (typeof GS === 'undefined' || GS.mapId !== 'ora' || !B || !B.bounds) return;
  if (typeof oraState !== 'function') return;
  const S = GS.S, st = oraState(B);
  for (const key of ['ora', 'yare']) {
    const btn = oraButton(B, key);
    const q = st[key];
    const used = !!q.used, press = q.press || 0;
    const pulse = .5 + .5 * Math.sin((q.t || 0) * 3.2);
    c.save();
    /* 테두리 — 아직 안 눌렀으면 은은하게 깜빡여 «누를 수 있다»를 알린다 */
    c.globalAlpha = used ? .32 : (.34 + .32 * pulse);
    c.lineWidth = (used ? 1.8 : 2.4 + 1.2 * pulse) * S;
    c.strokeStyle = used ? 'rgba(170,170,180,.9)' : 'rgba(255,86,74,.95)';
    c.beginPath();
    c.arc(btn.x, btn.y, btn.r * (used ? 1 : (1 + .045 * pulse)), 0, TAU);
    c.stroke();
    /* 눌린 순간 — 흰 섬광이 버튼을 덮는다 */
    if (press > 0) {
      const k = clamp(press / .55, 0, 1);
      c.globalAlpha = k * .72;
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(btn.x, btn.y, btn.r * (1.08 - .34 * (1 - k)), 0, TAU); c.fill();
    }
    /* 사용 완료 — 어둡게 덮고 «사용 완료» */
    if (used) {
      /* 눌린 버튼 — 어둡게 가라앉고 가운데에 작은 ✕ (그림은 최대한 살린다) */
      c.globalAlpha = .42;
      c.fillStyle = 'rgba(8,4,14,.85)';
      c.beginPath(); c.arc(btn.x, btn.y, btn.r, 0, TAU); c.fill();
      c.globalAlpha = .8;
      c.strokeStyle = 'rgba(230,230,240,.85)';
      c.lineWidth = Math.max(2, btn.r * .12);
      c.lineCap = 'round';
      const q2 = btn.r * .34;
      c.beginPath();
      c.moveTo(btn.x - q2, btn.y - q2); c.lineTo(btn.x + q2, btn.y + q2);
      c.moveTo(btn.x + q2, btn.y - q2); c.lineTo(btn.x - q2, btn.y + q2);
      c.stroke();
    }
    c.restore();
  }
}

/* 해양생물 — 잘라 낸 그림 그대로, 헤엄치는 쪽으로 기울여 그린다 */
function drawMarines(c, B) {
  const S = GS.S;
  for (const m of B.balls) {
    if (!m.isMarine || m.dead) continue;
    const def = MARINE_BY_KEY[m.marineKey] || MARINE_LIST[0];
    const im = MARINE_IMG[m.marineKey];
    const r = m.r;
    const flip = m.vx < -4 * S ? -1 : 1;
    const tilt = clamp(Math.sin(B.now * 5.2 + m.id * 1.3) * .10 + clamp(m.vy / (900 * S), -.6, .6) * .30, -.5, .5);
    const wide = def.w >= def.h;
    let dw, dh;
    if (wide) { dw = r * 3.0; dh = dw * (def.h / def.w); }
    else { dh = r * 3.0; dw = dh * (def.w / def.h); }
    /* 바닥 그림자 — 복잡한 만화 배경 위에서도 생물이 또렷하게 보이게 */
    c.save();
    c.globalAlpha = .3;
    c.fillStyle = '#06020c';
    c.beginPath();
    c.ellipse(m.x + dw * .04, m.y + r * .72, Math.max(dw, 10 * S) * .42, r * .42, 0, 0, TAU);
    c.fill();
    c.restore();
    c.save();
    c.translate(m.x, m.y + Math.sin(B.now * 7 + m.id) * .7 * S);
    c.rotate(tilt);
    c.scale(flip, 1);
    const ready = im && im.complete && im.naturalWidth > 0;
    if (ready) c.drawImage(im, -dw / 2, -dh / 2, dw, dh);
    else {
      c.fillStyle = m.char.color;
      c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    }
    if (ready && m.hitFlash > 0) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = Math.min(1, m.hitFlash) * .85;
      c.drawImage(im, -dw / 2, -dh / 2, dw, dh);
      c.globalCompositeOperation = 'source-over';
    }
    c.restore();
    /* 맞은 뒤에만 — 작은 체력 핑 (10 → 0) */
    if (m.hp < m.maxHp) {
      const w = Math.max(16 * S, dw * .66), h = 3.2 * S;
      const x = m.x - w / 2, y = m.y - dh / 2 - 6 * S;
      c.fillStyle = 'rgba(0,0,0,.62)';
      c.fillRect(x - 1, y - 1, w + 2, h + 2);
      c.fillStyle = (m.hp / m.maxHp) > .5 ? '#7bf5a0' : '#ffd23f';
      c.fillRect(x, y, w * clamp(m.hp / m.maxHp, 0, 1), h);
    }
  }
}

/* 폭주 앰뷸런스 — 사이렌 빛 · 속도선 · 남은 타격 3칸 */
function drawAmbulance(c, B) {
  const a = B.amb;
  if (!a || a.dead) return;
  const S = GS.S, im = AMB_IMG;
  /* 그림 폭은 몸 반지름(ORA_MAP.ambR)의 3배 — 반지름을 키우면 그림도 같이 커진다 (#7663) */
  const w = a.r * 3.0;
  const h = w * ((im && im.naturalWidth) ? im.naturalHeight / im.naturalWidth : .69);
  const flip = a.vx < 0 ? -1 : 1;
  const red = Math.sin(B.now * 20) > 0;
  c.save();
  c.translate(a.x, a.y);
  /* 사이렌 빛무리 — 빨강/파랑이 번갈아 */
  const gr = c.createRadialGradient(0, 0, a.r * .25, 0, 0, a.r * 2.8);
  gr.addColorStop(0, red ? 'rgba(255,72,72,.52)' : 'rgba(96,156,255,.48)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = gr;
  c.beginPath(); c.arc(0, 0, a.r * 2.8, 0, TAU); c.fill();
  /* 달리는 방향 뒤로 속도선 */
  c.save();
  c.rotate(a.ang);
  c.globalAlpha = .55;
  c.strokeStyle = '#ffd7c2'; c.lineWidth = 2.2 * S; c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const off = (i - 1) * 8.5 * S;
    const len = (20 + i * 9) * S;
    c.beginPath();
    c.moveTo(-w * .46 - len, off); c.lineTo(-w * .46 - 3 * S, off); c.stroke();
  }
  c.restore();
  /* 몸 — 좌우로 살짝 기울며 달린다 */
  c.rotate(clamp(a.vy / (ORA_MAP.ambSpeed * S), -1, 1) * .42 + Math.sin(B.now * 8) * .04);
  c.scale(flip, 1);
  const ready = im && im.complete && im.naturalWidth > 0;
  if (ready) c.drawImage(im, -w / 2, -h / 2, w, h);
  else {
    c.fillStyle = '#ff5a4a';
    roundRect(c, -w / 2, -h / 3, w, h * .66, 6 * S); c.fill();
  }
  if (ready && a.hitFlash > 0) {
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.min(1, a.hitFlash) * .8;
    c.drawImage(im, -w / 2, -h / 2, w, h);
    c.globalCompositeOperation = 'source-over';
  }
  c.restore();
  /* 남은 타격 3칸 */
  const left = Math.max(0, ORA_MAP.ambHits - (a.hits || 0));
  const pw = 9 * S, ph = 4 * S, gap = 3 * S;
  const x0 = a.x - (pw * 3 + gap * 2) / 2, y0 = a.y - a.r - 12 * S;
  for (let i = 0; i < 3; i++) {
    c.fillStyle = i < left ? '#ff6b5a' : 'rgba(90,80,90,.7)';
    roundRect(c, x0 + i * (pw + gap), y0, pw, ph, ph / 2); c.fill();
  }
}

/* ---------- balls ---------- */
function drawBalls(c, B) {
  const S = GS.S;
  // trails first
  for (const b of B.balls) {
    for (const t of b.trail) {
      const a = (t.life / .3) * .085;
      c.globalAlpha = a;
      c.fillStyle = b.char.color;
      c.beginPath(); c.arc(t.x, t.y, t.r * (.4 + .45 * t.life / .3), 0, TAU); c.fill();
    }
  }
  c.globalAlpha = 1;

  /* ORA 맵 — 해양생물 떼와 폭주 앰뷸런스는 공보다 먼저(아래) 그린다 (#7410) */
  drawMarines(c, B);
  drawAmbulance(c, B);

  for (const b of B.balls) {
    if (b.isMarine || b.isAmbulance) continue;      /* 전용 그림으로 따로 그렸다 */
    if (b.dead && b.koT > 1.1) continue;
    /* 스피드왜건의 건달(타투·아마토) — 쓰러지면 KO 연출 없이 그 자리에서 사라진다 */
    if (b.dead && b.isSummon && (b.char.id === 'tattoo' || b.char.id === 'amato' || b.isSwSquad)) continue;
    /* 😭 거대 죠셉 — 체력 바와 돌진 잔상을 함께 그린다 (#7460) */
    if (b.isViewJos) drawViewJos(c, B, b);
    else drawBall(c, B, b);
  }
  drawSummonPlates(c, B);
}

/* 디오의 시생인 — 머리 위에 이름 · 체력 바 · «HP 숫자»를 한 줄 핑으로 그린다 */
function drawSummonPlates(c, B) {
  const S = GS.S;
  for (const b of B.balls) {
    if (!b.isSummon || b.isMarine || b.isAmbulance) continue;
    if (b.dead && b.koT > 1.1) continue;
    if (b.dead && (b.char.id === 'tattoo' || b.char.id === 'amato' || b.isSwSquad)) continue;
    if (b.nameT > 0 && !b.dead) continue;   /* «똭!» 로 나오는 순간에는 큰 이름 띠가 대신한다 */
    const alpha = b.dead ? Math.max(0, 1 - b.koT / .9) : 1;
    const frac = clamp(b.hp / b.maxHp, 0, 1);
    /* 🎩 군단 분신(#7958) — 다섯이 나란히 서므로 이름표 없이 «짧은 체력 바»만 머리 위에.
       다쳤을 때만 남은 숫자를 바 위에 작게 붙인다 (판이 넘치지 않게). */
    if (b.isSwSquad) {
      const w2 = 40 * S, h2 = 6.4 * S, r2 = h2 / 2;
      const x2 = b.x - w2 / 2, y2 = b.y - b.r - 9 * S - h2;
      c.save();
      c.globalAlpha = alpha;
      roundedTag(c, x2 - 1 * S, y2 - 1 * S, w2 + 2 * S, h2 + 2 * S, r2 + 1 * S, 'rgba(8,4,14,.78)', 'rgba(255,207,138,.55)');
      c.save();
      roundRect(c, x2, y2, w2, h2, r2);
      c.clip();
      c.fillStyle = frac > .55 ? 'rgba(120,240,120,.9)' : frac > .28 ? 'rgba(255,210,63,.92)' : 'rgba(255,93,93,.94)';
      c.fillRect(x2, y2, Math.max(0, w2 * frac), h2);
      c.restore();
      if (b.hp < b.maxHp - .5) {
        c.font = `900 ${Math.max(6, Math.round(7.4 * S))}px system-ui,-apple-system,sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        const t2 = String(Math.max(0, Math.round(b.hp)));
        c.lineWidth = 2.2 * S; c.strokeStyle = 'rgba(0,0,0,.85)';
        c.strokeText(t2, b.x, y2 - 5 * S);
        c.fillStyle = '#fff';
        c.fillText(t2, b.x, y2 - 5 * S);
        c.textBaseline = 'alphabetic';
      }
      c.restore();
      /* 방패를 세운 동안 — 옅은 방패 테 */
      if (b.swGuard && !b.dead) {
        c.save();
        c.globalAlpha = .78 + .18 * Math.sin(B.t * 7.4);
        c.strokeStyle = '#d8f4ff'; c.lineWidth = 2.8 * S;
        c.shadowColor = '#8fd8ff'; c.shadowBlur = 12 * S;
        c.beginPath(); c.arc(b.x, b.y, b.r * 1.34, 0, TAU); c.stroke();
        c.shadowBlur = 0;
        c.globalAlpha = .2 + .08 * Math.sin(B.t * 7.4);
        c.fillStyle = '#bfeaff';
        c.beginPath(); c.arc(b.x, b.y, b.r * 1.34, 0, TAU); c.fill();
        c.restore();
        c.globalAlpha = 1;
      }
      continue;
    }
    const w = 62 * S, h = 12 * S, r = h / 2;
    const x = b.x - w / 2, y = b.y - b.r - 14 * S - h;
    c.save();
    c.globalAlpha = alpha;
    /* 바탕 핑 + 테두리 */
    roundedTag(c, x, y, w, h, r, 'rgba(8,4,14,.82)', 'rgba(180,140,230,.6)');
    /* 체력 채움 */
    c.save();
    roundRect(c, x, y, w, h, r);
    c.clip();
    c.fillStyle = frac > .55 ? 'rgba(120,240,120,.85)' : frac > .28 ? 'rgba(255,210,63,.9)' : 'rgba(255,93,93,.92)';
    c.fillRect(x, y, Math.max(0, w * frac), h);
    c.restore();
    /* 이름 + 체력 숫자 */
    c.font = `900 ${Math.max(7, Math.round(8.6 * S))}px system-ui,-apple-system,sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const tx = '🧟 ' + (b.char.short || b.char.name) + ' ' + Math.max(0, Math.round(b.hp)) + '/' + Math.round(b.maxHp);
    c.lineWidth = 2.6 * S; c.strokeStyle = 'rgba(0,0,0,.9)';
    c.strokeText(tx, b.x, y + h / 2 + .5 * S);
    c.fillStyle = '#fff';
    c.fillText(tx, b.x, y + h / 2 + .5 * S);
    c.textBaseline = 'alphabetic';
    c.restore();
  }
}

/* 😭 «훌륭한 경치» 거대 죠셉 (#7460 · #7482)
   · 날아가는 잔상을 깔고, 공과 같은 원형 초상(drawBall)을 그린 뒤
     머리 위에 «😭 죠셉 200/200» 체력 바를 두었다. */
function drawViewJos(c, B, b) {
  const S = GS.S;
  const alpha = b.dead ? Math.max(0, 1 - (b.koT || 0) / .95) : 1;
  /* 돌진 잔상 — 개빠른 속도가 눈에 보이게 */
  c.save();
  for (const t of (b.trail || [])) {
    const k = clamp((t.life || .26) / .26, 0, 1);
    c.globalAlpha = k * .2 * alpha;
    c.fillStyle = '#ffd0e6';
    c.beginPath(); c.arc(t.x, t.y, (t.r || b.r * .9) * (.55 + .45 * k), 0, TAU); c.fill();
  }
  c.restore();
  /* 붉은 기운 — 돌진하는 동안 공 둘레가 달아오른다 */
  if (!b.dead) {
    const pulse = .5 + .5 * Math.sin(B.now * 18);
    const rg = c.createRadialGradient(b.x, b.y, b.r * .85, b.x, b.y, b.r * (1.55 + pulse * .12));
    rg.addColorStop(0, 'rgba(255,120,170,.34)');
    rg.addColorStop(.6, 'rgba(255,80,140,.16)');
    rg.addColorStop(1, 'rgba(255,60,120,0)');
    c.globalAlpha = alpha;
    c.fillStyle = rg;
    c.beginPath(); c.arc(b.x, b.y, b.r * 1.7, 0, TAU); c.fill();
    c.globalAlpha = 1;
  }
  drawBall(c, B, b);
  if (alpha > .04) drawViewJosPlate(c, B, b, alpha);
}

/* 거대 죠셉의 체력 바 — 머리 위에 «😭 죠셉 200/200» */
function drawViewJosPlate(c, B, b, alpha) {
  const S = GS.S;
  const frac = clamp(b.hp / Math.max(1, b.maxHp), 0, 1);
  const w = Math.max(92 * S, b.r * 2.6), h = 13 * S, rr = h / 2;
  const bx = B.bounds;
  /* 아레나 밖으로 바를 삐져나가지 않게 — 화면 가장자리에 붙었을 때도 숫자가 다 보인다 */
  const x = clamp(b.x - w / 2, bx.x + 4 * S, bx.x + bx.w - w - 4 * S);
  const y = b.y - b.r - 15 * S - h;
  const px = x + w / 2;
  c.save();
  c.globalAlpha = alpha;
  roundedTag(c, x, y, w, h, rr, 'rgba(22,6,14,.86)', 'rgba(255,150,196,.75)');
  c.save();
  roundRect(c, x, y, w, h, rr);
  c.clip();
  c.fillStyle = frac > .5 ? 'rgba(255,120,170,.95)' : frac > .25 ? 'rgba(255,198,80,.95)' : 'rgba(255,86,86,.96)';
  c.fillRect(x, y, Math.max(0, w * frac), h);
  c.restore();
  /* 체력 바 위에 이름·숫자를 겹쳐 쓴다 */
  c.font = `900 ${Math.max(8, Math.round(9.2 * S))}px 'Pretendard','Apple SD Gothic Neo','Malgun Gothic',system-ui,sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const tx = '😭 죠셉  ' + Math.max(0, Math.round(b.hp)) + ' / ' + Math.round(b.maxHp);
  c.lineWidth = 2.8 * S; c.strokeStyle = 'rgba(0,0,0,.92)';
  c.strokeText(tx, px, y + h / 2 + .5 * S);
  c.fillStyle = '#fff';
  c.fillText(tx, px, y + h / 2 + .5 * S);
  c.textBaseline = 'alphabetic';
  c.restore();
}

/* 공열안자경 차징 — 눈에 진한 빨간 빛이 모이고, 조준 방향 예고선이 뻗는다 */
function drawDioS2Charge(c, B, b) {
  const st = b.dioS2;
  if (!st || st.fired) return;
  const S = GS.S;
  const a = aimOf(b), ang = Math.atan2(a.y, a.x), L = 540 * S;
  const px = Math.cos(ang + Math.PI / 2), py = Math.sin(ang + Math.PI / 2);
  const k = clamp(st.el / DIO_S2_SYNC.dur, 0, 1);
  const pulse = .78 + .22 * Math.sin(B.now * 22);
  const bd = B.bounds;
  c.save();
  c.beginPath(); c.rect(bd.x, bd.y, bd.w, bd.h); c.clip();

  /* 1) 조준 방향 예고선 — 아직 나가지 않은 빛의 길 */
  c.globalAlpha = .18 + .40 * k;
  c.strokeStyle = '#ff3a2a';
  c.lineWidth = (1.4 + 1.2 * k) * S;
  c.setLineDash([15 * S, 12 * S]);
  c.lineDashOffset = -B.now * 130 * S;
  [-1, 1].forEach(sg => {
    const ox = b.x + px * 13 * S * sg + a.x * b.r * .55;
    const oy = b.y + py * 13 * S * sg + a.y * b.r * .55;
    const aa = ang + .075 * sg;
    c.beginPath(); c.moveTo(ox, oy); c.lineTo(ox + Math.cos(aa) * L, oy + Math.sin(aa) * L); c.stroke();
  });
  c.setLineDash([]);

  /* 2) 공 둘레로 빨려드는 진한 빨간 기운 (얼굴은 가리지 않게 가운데를 비운다) */
  c.globalAlpha = 1;
  const R = b.r * (1.45 + .55 * k) * 2.1;
  const g = c.createRadialGradient(b.x, b.y, b.r * .8, b.x, b.y, R);
  g.addColorStop(0, 'rgba(196,0,14,0)');
  g.addColorStop(.42, 'rgba(196,0,14,' + (.34 * pulse).toFixed(3) + ')');
  g.addColorStop(.68, 'rgba(255,58,30,' + (.5 * pulse).toFixed(3) + ')');
  g.addColorStop(1, 'rgba(90,0,6,0)');
  c.fillStyle = g;
  c.beginPath(); c.arc(b.x, b.y, R, 0, TAU); c.fill();

  /* 3) 눈마다 맺히는 빛 + 빨려드는 빛줄기 */
  [-1, 1].forEach(sg => {
    const ox = b.x + px * 13 * S * sg + a.x * b.r * .55;
    const oy = b.y + py * 13 * S * sg + a.y * b.r * .55;
    const rr = (2.8 + 4.6 * k) * S;
    c.globalAlpha = .95 * pulse;
    c.shadowColor = '#ff2a12'; c.shadowBlur = 24 * S;
    c.fillStyle = 'rgba(255,228,216,.98)';
    c.beginPath(); c.arc(ox, oy, rr, 0, TAU); c.fill();
    c.shadowBlur = 0;
    c.globalAlpha = .38 * pulse;
    c.fillStyle = '#ff3a14';
    c.beginPath(); c.arc(ox, oy, rr * 1.9, 0, TAU); c.fill();
    c.globalAlpha = .6 * pulse;
    c.strokeStyle = '#ff5a2a'; c.lineWidth = 1.9 * S;
    c.beginPath(); c.arc(ox, oy, rr * 2.2, 0, TAU); c.stroke();
    c.globalAlpha = .24 + .42 * k;
    c.strokeStyle = 'rgba(255,96,64,1)'; c.lineWidth = 1.6 * S;
    for (let i = 0; i < 8; i++) {
      const aa = i / 8 * TAU + B.now * (1.1 + (i % 3) * .35) * sg;
      const r0 = b.r * (2.9 - 1.5 * k), r1 = b.r * 1.03;
      c.beginPath();
      c.moveTo(ox + Math.cos(aa) * r0, oy + Math.sin(aa) * r0);
      c.lineTo(ox + Math.cos(aa) * r1, oy + Math.sin(aa) * r1);
      c.stroke();
    }
  });
  c.restore();
}

/* 공열안자경 — 지금 나가고 있는 두 줄기 레이저 (좌우 «윙~» 쓸며 2.45초 계속)
   쓸고 지나간 자리를 붉은 부채꼴 잔광으로 남겨, 옆으로 훑고 지나가는 것이 눈에 보이게 한다. */
function drawDioBeams(c, B) {
  const S = GS.S;
  for (const b of B.balls) {
    const st = b.dioBeam;
    if (!st) continue;
    const L = DIO_S2_BEAM.len * S;
    const fade = Math.min(1, st.t / .07) * Math.min(1, Math.max(0, st.dur - st.t) / .22 + .18);
    const pulse = .88 + .12 * Math.sin(B.now * 32 + (b.isPlayer ? 0 : 1));
    const ang = st.ang;
    const px = Math.cos(ang + Math.PI / 2), py = Math.sin(ang + Math.PI / 2);
    const dir = Math.cos(st.t / DIO_S2_BEAM.cycle * TAU) >= 0 ? 1 : -1;   /* 지금 쓸어가는 방향 */
    c.save();
    c.beginPath(); c.rect(B.bounds.x, B.bounds.y, B.bounds.w, B.bounds.h); c.clip();
    c.lineCap = 'round';

    /* 1) 쓸고 지나간 자리 — 지금까지의 각도 범위만큼 붉은 잔광 */
    if (st.maxA - st.minA > .002) {
      c.globalAlpha = .085 * fade;
      const g = c.createRadialGradient(b.x, b.y, b.r, b.x, b.y, L * .97);
      g.addColorStop(0, 'rgba(255,110,70,.62)');
      g.addColorStop(.55, 'rgba(205,20,20,.22)');
      g.addColorStop(1, 'rgba(120,0,8,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(b.x, b.y);
      c.arc(b.x, b.y, L * .97, st.minA, st.maxA);
      c.closePath(); c.fill();
      /* 쓸린 끝자리에 남는 열기 — 옅은 호 */
      c.globalAlpha = .5 * fade;
      c.strokeStyle = 'rgba(255,120,70,.75)'; c.lineWidth = 2.4 * S;
      c.beginPath(); c.arc(b.x, b.y, L * .97, st.minA, st.maxA); c.stroke();
    }

    /* 2) 두 줄기 — 바깥 번짐 + 아주 밝은 코어 */
    [-1, 1].forEach(sg => {
      const ox = b.x + px * 13 * S * sg + Math.cos(ang) * b.r * .55;
      const oy = b.y + py * 13 * S * sg + Math.sin(ang) * b.r * .55;
      const aa = ang + .075 * sg;
      const w = (7.6 * pulse) * S;
      c.save(); c.translate(ox, oy); c.rotate(aa);
      const g2 = c.createLinearGradient(0, 0, L, 0);
      g2.addColorStop(0, '#ff4a24');
      g2.addColorStop(.09, '#c4000e');
      g2.addColorStop(.74, '#b3000c');
      g2.addColorStop(1, 'rgba(90,0,6,0)');
      c.globalAlpha = fade;
      c.shadowColor = '#ff2a10'; c.shadowBlur = 28 * S;
      c.fillStyle = g2;
      c.beginPath();
      c.moveTo(0, -w * 1.7); c.lineTo(L, -w * .14);
      c.lineTo(L, w * .14); c.lineTo(0, w * 1.7);
      c.closePath(); c.fill();
      /* 밝은 심 */
      c.shadowBlur = 12 * S;
      c.fillStyle = 'rgba(255,226,214,.95)';
      c.fillRect(0, -w * .2, L * .97, w * .4);
      /* 눈에서 터지는 섬광 */
      const gg = c.createRadialGradient(0, 0, 0, 0, 0, w * 3.8);
      gg.addColorStop(0, 'rgba(255,255,255,.95)');
      gg.addColorStop(.34, '#ff4a24');
      gg.addColorStop(1, 'rgba(110,0,8,0)');
      c.fillStyle = gg;
      c.beginPath(); c.arc(0, 0, w * 3.8, 0, TAU); c.fill();
      c.restore();
    });

    /* 3) «윙~» 잔상 — 쓸어가는 방향 뒤로 두 줄 */
    c.globalAlpha = .30 * fade;
    c.strokeStyle = '#ff6a3c'; c.lineWidth = 3 * S;
    for (let k = 1; k <= 2; k++) {
      const a0 = ang - dir * .055 * k;
      const x0 = b.x + Math.cos(a0) * b.r * .8, y0 = b.y + Math.sin(a0) * b.r * .8;
      c.beginPath(); c.moveTo(x0, y0);
      c.lineTo(x0 + Math.cos(a0) * L * (.99 - k * .04), y0 + Math.sin(a0) * L * (.99 - k * .04));
      c.stroke();
    }
    /* 4) 광선 끝의 열점 */
    const ex = b.x + Math.cos(ang) * L * .99, ey = b.y + Math.sin(ang) * L * .99;
    const ge = c.createRadialGradient(ex, ey, 0, ex, ey, 34 * S);
    ge.addColorStop(0, 'rgba(255,236,224,.8)');
    ge.addColorStop(.4, 'rgba(255,74,36,.45)');
    ge.addColorStop(1, 'rgba(120,0,8,0)');
    c.globalAlpha = .75 * fade; c.fillStyle = ge;
    c.beginPath(); c.arc(ex, ey, 34 * S, 0, TAU); c.fill();
    c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
  }
}

function drawBall(c, B, b) {
  const S = GS.S, col = b.char.color;
  const alpha = b.dead ? Math.max(0, 1 - b.koT / .9) : 1;

  /* ☄️ 도약 (#10606) — 몸은 하늘로 뜨고 그림자는 땅에 남는다.
     높이 올라갈수록 그림자가 작고 흐려져 «떠 있다» 는 게 보인다. */
  const lz = b.leapZ > 0 ? b.leapZ : 0, lsc = 1 + (b.leapSc > 0 ? b.leapSc : 0);
  const zk = lz > 0 ? Math.min(1, lz / (b.r * 2.6 + 1)) : 0;

  // shadow
  c.globalAlpha = .3 * alpha * (1 - .55 * zk);
  c.fillStyle = '#000';
  c.beginPath(); c.ellipse(b.x + 4 * S, b.y + b.r * .62, b.r * .92 * (1 - .26 * zk), b.r * .46 * (1 - .26 * zk), 0, 0, TAU); c.fill();
  c.globalAlpha = 1;

  /* ⚔️ 2:2 팀전 — 발밑에 팀 색 테 (BLUE 파랑 · RED 빨강) */
  if (B.mode === '2v2' && (b.team === 0 || b.team === 1) && !b.isSummon) {
    c.globalAlpha = .8 * alpha;
    c.strokeStyle = b.team === 0 ? 'rgba(91,168,255,.85)' : 'rgba(255,107,107,.85)';
    c.lineWidth = 2.2 * S;
    c.beginPath(); c.ellipse(b.x, b.y + b.r * .58, b.r * 1.02, b.r * .46, 0, 0, TAU); c.stroke();
    c.globalAlpha = 1;
  }

  if (b.dash) {
    c.globalAlpha = .5 * alpha;
    c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 26 * S;
    c.beginPath(); c.arc(b.x, b.y, b.r * 1.18, 0, TAU); c.fill();
    c.shadowBlur = 0; c.globalAlpha = 1;
  }
  if (b.buffSpdT > 0 || b.reflectT > 0) {
    c.globalAlpha = .25 * alpha;
    c.fillStyle = b.reflectT > 0 ? '#ffe38a' : '#7bf5a0';
    c.beginPath(); c.arc(b.x, b.y, b.r * 1.35 + Math.sin(B.t * 6) * 2 * S, 0, TAU); c.fill();
    c.globalAlpha = 1;
  }
  if (b.slowT > 0) {
    c.globalAlpha = .22 * alpha;
    c.fillStyle = '#79c8ff';
    c.beginPath(); c.arc(b.x, b.y, b.r * 1.28, 0, TAU); c.fill();
    c.globalAlpha = 1;
  }
  /* 특별(파문 개화) 중 — 황금 파문 기운 */
  const spOn = b.specialT > 0;
  if (spOn) {
    const pulse = .5 + .5 * Math.sin(B.t * 6.2);
    const rg = c.createRadialGradient(b.x, b.y, b.r * .78, b.x, b.y, b.r * (1.75 + pulse * .18));
    rg.addColorStop(0, 'rgba(255,214,96,.52)');
    rg.addColorStop(.55, 'rgba(255,179,58,.26)');
    rg.addColorStop(1, 'rgba(255,179,58,0)');
    c.globalAlpha = (.78 + .22 * pulse) * alpha;
    c.fillStyle = rg;
    c.beginPath(); c.arc(b.x, b.y, b.r * (1.82 + pulse * .18), 0, TAU); c.fill();
    c.globalAlpha = 1;
  }

  /* 각성 — 회전하는 빛 테 + 일렁이는 보랏빛 오라 + 전기 스파크 */
  if (b.awkT > 0) {
    const fade = Math.min(1, b.awkT / .55);
    const pulse = .5 + .5 * Math.sin(B.t * 7.4);
    const R = b.r * (1.5 + pulse * .14);
    const ag = c.createRadialGradient(b.x, b.y, b.r * .82, b.x, b.y, R * 1.35);
    ag.addColorStop(0, 'rgba(196,148,255,.44)');
    ag.addColorStop(.55, 'rgba(150,92,255,.22)');
    ag.addColorStop(1, 'rgba(120,60,220,0)');
    c.globalAlpha = .9 * fade;
    c.fillStyle = ag;
    c.beginPath(); c.arc(b.x, b.y, R * 1.35, 0, TAU); c.fill();
    c.save();
    c.translate(b.x, b.y);
    c.rotate(B.t * 1.6);
    c.globalAlpha = .85 * fade;
    c.strokeStyle = '#ffe38a'; c.lineWidth = 2.2 * S;
    c.setLineDash([10 * S, 8 * S]);
    c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
    c.setLineDash([]);
    c.strokeStyle = 'rgba(238,222,255,.9)'; c.lineWidth = 1.4 * S;
    for (let i = 0; i < 5; i++) {
      const a0 = B.t * (2.1 + i * .6) + i * 1.7;
      const r0 = b.r * 1.04, r1 = b.r * (1.5 + .3 * Math.sin(B.t * 9 + i));
      c.beginPath();
      c.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0);
      c.lineTo(Math.cos(a0 + .34) * r1, Math.sin(a0 + .34) * r1);
      c.stroke();
    }
    c.restore();
    c.globalAlpha = 1;
  }

  if (b.tornado || b.tornadoView) drawTornadoBody(c, b);

  c.save();
  c.globalAlpha = alpha;
  c.translate(b.x, b.y - lz);
  const sq = b.squash;
  c.rotate(b.lean);
  c.scale(lsc * (1 + sq * .9), lsc * (1 - sq * .65));

  // outer glow
  c.shadowColor = col; c.shadowBlur = 18 * S;
  c.beginPath(); c.arc(0, 0, b.r, 0, TAU);
  c.fillStyle = '#0b0610'; c.fill();
  c.shadowBlur = 0;

  // portrait
  c.save();
  c.beginPath(); c.arc(0, 0, b.r, 0, TAU); c.clip();
  if (b.isDummy) {
    drawDummyFace(c, b, S);
  } else {
    const im = b.isViewJos ? VIEW_JOS_IMG : (IMG[b.portrait || b.char.id] || IMG[b.char.id]);
    if (im && im.complete && im.naturalWidth) {
      c.drawImage(im, -b.r, -b.r, b.r * 2, b.r * 2);
    } else {
      c.fillStyle = col; c.beginPath(); c.arc(0, 0, b.r, 0, TAU); c.fill();
    }
  }
  c.restore();

  // white rim + colour ring
  c.beginPath(); c.arc(0, 0, b.r - 1.2 * S, 0, TAU);
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2 * S; c.stroke();
  c.beginPath(); c.arc(0, 0, b.r + 1.8 * S, 0, TAU);
  c.strokeStyle = col; c.lineWidth = 2.6 * S;
  c.shadowColor = col; c.shadowBlur = 10 * S; c.stroke(); c.shadowBlur = 0;

  if (b.hitFlash > 0) {
    c.globalAlpha = Math.min(.85, b.hitFlash * 4) * alpha;
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(0, 0, b.r, 0, TAU); c.fill();
    c.globalAlpha = alpha;
  }
  if (b.castFlash > 0) {
    c.globalAlpha = b.castFlash * 1.6 * alpha;
    c.beginPath(); c.arc(0, 0, b.r + 6 * S, 0, TAU);
    c.strokeStyle = col; c.lineWidth = 3 * S; c.stroke();
    c.globalAlpha = alpha;
  }
  c.restore();

  if (b.tornado || b.tornadoView) drawTornadoFront(c, b);

  /* ❄ 빙결 — 눈꽃 장판을 밟았을 때 1초 (#7327): 파란 얼음 껍질 + 결정 */
  if (b.freezeT > 0) {
    const k = Math.min(1, b.freezeT / .28);
    c.save();
    c.translate(b.x, b.y);
    const fg = c.createRadialGradient(0, 0, b.r * .2, 0, 0, b.r * 1.26);
    fg.addColorStop(0, 'rgba(214,246,255,.30)');
    fg.addColorStop(.72, 'rgba(120,200,255,.42)');
    fg.addColorStop(1, 'rgba(96,176,255,.04)');
    c.globalAlpha = .95 * k;
    c.fillStyle = fg;
    c.beginPath(); c.arc(0, 0, b.r * 1.26, 0, TAU); c.fill();
    c.globalAlpha = .85 * k;
    c.strokeStyle = 'rgba(226,248,255,.95)';
    c.lineWidth = 1.8 * S;
    c.shadowColor = '#8fd8ff'; c.shadowBlur = 12 * S;
    for (let i = 0; i < 6; i++) {
      const a0 = i / 6 * TAU + .26;
      const r0 = b.r * .42, r1 = b.r * 1.3;
      c.beginPath(); c.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0);
      c.lineTo(Math.cos(a0) * r1, Math.sin(a0) * r1); c.stroke();
      const mx = Math.cos(a0) * b.r * .88, my = Math.sin(a0) * b.r * .88;
      c.beginPath();
      c.moveTo(mx + Math.cos(a0 + .5) * b.r * .24, my + Math.sin(a0 + .5) * b.r * .24);
      c.lineTo(mx, my);
      c.lineTo(mx + Math.cos(a0 - .5) * b.r * .24, my + Math.sin(a0 - .5) * b.r * .24);
      c.stroke();
    }
    c.shadowBlur = 0;
    c.globalAlpha = .8 * k;
    c.strokeStyle = 'rgba(190,235,255,.7)';
    c.lineWidth = 1.4 * S;
    c.beginPath(); c.arc(0, 0, b.r * 1.04, 0, TAU); c.stroke();
    c.restore();
    c.globalAlpha = 1;
  }

  /* ⚡ 감전 — 방금 전기에 닿은 공 둘레로 지직거리는 전기 (#7388) */
  if (b.shockT > 0) {
    const k = Math.min(1, b.shockT / .35);
    c.save();
    c.translate(b.x, b.y);
    c.globalAlpha = .9 * k;
    c.strokeStyle = '#ffe86a';
    c.shadowColor = '#ffe14a'; c.shadowBlur = 12 * S;
    c.lineWidth = 1.6 * S;
    c.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const a0 = B.t * 14 + i * 1.257;
      let px = Math.cos(a0) * b.r * .7, py = Math.sin(a0) * b.r * .7;
      c.beginPath(); c.moveTo(px, py);
      const r1 = b.r * 1.45;
      const a1 = a0 + Math.sin(B.t * 26 + i) * .5;
      c.lineTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
      c.stroke();
    }
    c.shadowBlur = 0;
    c.globalAlpha = .22 * k;
    c.fillStyle = '#ffe86a';
    c.beginPath(); c.arc(0, 0, b.r * 1.2, 0, TAU); c.fill();
    c.restore();
    c.globalAlpha = 1;
  }

  /* 🔪 출혈 — 붉은 테와 흘러내리는 핏방울 (#7341) */
  if (b.bleed) {
    const k = Math.min(1, (b.bleed.t || 0) / .6);
    c.save();
    c.globalAlpha = .45 * k;
    c.fillStyle = 'rgba(176,18,30,.5)';
    c.beginPath(); c.arc(b.x, b.y, b.r * 1.2 + Math.sin(B.t * 7) * 1.4 * S, 0, TAU); c.fill();
    for (let i = 0; i < 3; i++) {
      const ph = ((B.t * .85 + i / 3) % 1);
      c.globalAlpha = (1 - ph) * .8 * k;
      c.fillStyle = '#c81e2a';
      c.beginPath();
      c.arc(b.x + Math.sin(i * 2.1 + b.id) * b.r * .7, b.y + b.r * .55 + ph * b.r * 1.15,
        Math.max(.6, (2.6 - ph * 1.4) * S), 0, TAU);
      c.fill();
    }
    c.restore();
    c.globalAlpha = 1;
  }

  /* 특별 — 공 둘레를 도는 황금 파문 고리 */
  if (spOn) {
    c.save();
    c.translate(b.x, b.y);
    c.rotate(B.t * 1.1);
    c.strokeStyle = 'rgba(255,231,150,.85)';
    c.shadowColor = '#ffd23f'; c.shadowBlur = 12 * S;
    c.lineWidth = 1.8 * S;
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.arc(0, 0, b.r + 6 * S, i * TAU / 3, i * TAU / 3 + .78); c.stroke();
    }
    c.rotate(-B.t * 2.3);
    c.globalAlpha = .55;
    c.lineWidth = 1.2 * S;
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.arc(0, 0, b.r + 11 * S, i * TAU / 3 + .3, i * TAU / 3 + .75); c.stroke();
    }
    c.restore();
    c.shadowBlur = 0; c.globalAlpha = 1;
  }

  if (b.dead) return;

  if (b.dioS2) drawDioS2Charge(c, B, b);

  // ---- 가드 게이지 링 ----
  const gfrac = clamp(b.guardG / GUARD_MAX, 0, 1);
  if (b.guard || gfrac < .995 || b.guardCd > .05) {
    const gr = b.r + 15.2 * S;
    c.beginPath(); c.arc(b.x, b.y, gr, 0, TAU);
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2.6 * S; c.stroke();
    if (gfrac > 0) {
      const gc = b.guardCd > .1 ? '#ff6b7a' : gfrac > .34 ? '#7fe6ff' : '#ffcf5a';
      c.beginPath(); c.arc(b.x, b.y, gr, -Math.PI / 2, -Math.PI / 2 + TAU * gfrac);
      c.strokeStyle = gc; c.lineWidth = 2.6 * S; c.lineCap = 'round'; c.stroke();
      c.lineCap = 'butt';
    }
  }

  // ---- 가드 배리어 ----
  if (b.guard) {
    drawGuardShield(c, b, b.guardT <= GUARD.just);
  } else if (b.guardBrokenT > 0) {
    c.save();
    c.globalAlpha = Math.min(.75, b.guardBrokenT * .9);
    c.strokeStyle = '#bfefff'; c.lineWidth = 2 * S;
    c.setLineDash([4 * S, 5 * S]);
    c.beginPath(); c.arc(b.x, b.y, b.r + 8 * S, B.t * 2, B.t * 2 + TAU); c.stroke();
    c.setLineDash([]);
    c.restore(); c.globalAlpha = 1;
  }

  // ---- 기절 표시 (가드 브레이크 · 강한 경직) ----
  if (b.stun > .4) {
    const k = clamp(Math.min(b.stun / .18, 1), 0, 1);
    c.save();
    /* 도는 기절 링 */
    c.globalAlpha = .5 * k;
    c.strokeStyle = '#bfefff'; c.lineWidth = 2 * S;
    c.setLineDash([3.4 * S, 6 * S]); c.lineDashOffset = -B.t * 46 * S;
    c.beginPath(); c.arc(b.x, b.y, b.r + 10.5 * S, 0, TAU); c.stroke();
    c.setLineDash([]);
    /* 머리 위로 도는 별 */
    c.globalAlpha = k;
    for (let i = 0; i < 4; i++) {
      const a = B.t * 4.2 + i * TAU / 4;
      const sx2 = b.x + Math.cos(a) * b.r * .92;
      const sy2 = b.y - b.r * .95 + Math.sin(a) * b.r * .26;
      c.fillStyle = '#ffe9a8';
      c.shadowColor = '#ffe9a8'; c.shadowBlur = 8 * S;
      c.beginPath();
      for (let j = 0; j < 4; j++) {
        const aa = j / 4 * TAU + B.t * 3;
        const rr = j % 2 ? 2.2 * S : 5.4 * S;
        if (j === 0) c.moveTo(sx2 + Math.cos(aa) * rr, sy2 + Math.sin(aa) * rr);
        else c.lineTo(sx2 + Math.cos(aa) * rr, sy2 + Math.sin(aa) * rr);
      }
      c.closePath(); c.fill(); c.shadowBlur = 0;
    }
    c.restore();
    c.globalAlpha = 1;
  }

  // HP arc
  const hr = b.r + 6.2 * S;
  c.beginPath(); c.arc(b.x, b.y, hr, 0, TAU);
  c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 3.2 * S; c.stroke();
  const frac = Math.max(0, b.hp / b.maxHp);
  if (frac > 0) {
    const hc = frac > .55 ? '#8ef07a' : frac > .28 ? '#ffd23f' : '#ff5d5d';
    c.beginPath(); c.arc(b.x, b.y, hr, -Math.PI / 2, -Math.PI / 2 + TAU * frac);
    c.strokeStyle = hc; c.lineWidth = 3.2 * S; c.lineCap = 'round'; c.stroke();
    c.lineCap = 'butt';
  }

  // ---- 파문 호흡 게이지 (죠나단) ----
  if (isHamon(b)) {
    const hf = clamp(b.hamon / HAMON.max, 0, 1);
    const hrr = b.r + 21.5 * S;
    c.beginPath(); c.arc(b.x, b.y, hrr, 0, TAU);
    c.strokeStyle = 'rgba(0,0,0,.42)'; c.lineWidth = 3.2 * S; c.stroke();
    if (hf > 0) {
      c.save();
      c.beginPath(); c.arc(b.x, b.y, hrr, -Math.PI / 2, -Math.PI / 2 + TAU * hf);
      c.strokeStyle = hf >= .999 ? '#fff6cf' : '#ffe38a';
      c.lineWidth = 3.2 * S; c.lineCap = 'round';
      c.shadowColor = hf >= .999 ? '#fff2b0' : '#f2c230';
      c.shadowBlur = (hf >= .999 ? 18 : 8) * S;
      c.stroke();
      c.restore();
    }
    if (hf >= .999) {
      c.save();
      c.translate(b.x, b.y);
      c.globalAlpha = .55 + Math.sin(B.t * 9) * .2;
      c.strokeStyle = '#fff2b0';
      c.shadowColor = '#ffb03a'; c.shadowBlur = 18 * S;
      c.lineWidth = 2 * S;
      c.beginPath(); c.arc(0, 0, b.r + 27 * S, 0, TAU); c.stroke();
      c.shadowBlur = 0;
      c.rotate(B.t * 1.6);
      c.strokeStyle = '#fff6cf'; c.lineWidth = 3 * S;
      c.shadowColor = '#ffb03a'; c.shadowBlur = 14 * S;
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        c.beginPath();
        c.moveTo(Math.cos(a) * (b.r + 29 * S), Math.sin(a) * (b.r + 29 * S));
        c.lineTo(Math.cos(a) * (b.r + 42 * S), Math.sin(a) * (b.r + 42 * S));
        c.stroke();
      }
      c.shadowBlur = 0;
      c.restore();
      c.globalAlpha = 1;
    }
    if (b.charge) {
      const st = hamonStageOf(b.charge.t);
      const kk = clamp(b.charge.t / HAMON_S1.maxHold, 0, 1);
      c.save();
      c.globalAlpha = .5 + .35 * Math.sin(B.t * 14);
      c.strokeStyle = st >= 3 ? '#ff8a3a' : '#ffe38a';
      c.lineWidth = 2.4 * S;
      c.beginPath(); c.arc(b.x, b.y, b.r + 10 * S + kk * 12 * S, 0, TAU); c.stroke();
      c.restore();
      c.globalAlpha = 1;
      for (let i = 0; i < 3; i++) {
        c.fillStyle = i < st ? (st >= 3 ? '#ff8a3a' : '#ffe38a') : 'rgba(255,255,255,.22)';
        c.beginPath(); c.arc(b.x + (i - 1) * 9 * S, b.y - b.r - 36 * S, 2.6 * S, 0, TAU); c.fill();
      }
    }
    if (b.empower > 0) {
      c.save();
      c.globalAlpha = .28 + .14 * Math.sin(B.t * 12);
      c.strokeStyle = '#ff7a3a'; c.lineWidth = 2.6 * S;
      c.beginPath(); c.arc(b.x, b.y, b.r * 1.22 + Math.sin(B.t * 10) * 2 * S, 0, TAU); c.stroke();
      c.restore();
      c.globalAlpha = 1;
    }
  }

  // ---- 검기 표식 ----
  if (b.swordMark && b.swordMark.t > 0) {
    const mk = b.swordMark.t;
    c.save();
    c.translate(b.x, b.y);
    c.rotate(-.2 + Math.sin(B.t * 3) * .05);
    c.globalAlpha = Math.min(1, mk * 1.4) * (.7 + .3 * Math.sin(B.t * 8));
    c.strokeStyle = '#ffe38a'; c.lineWidth = 2.6 * S;
    c.shadowColor = '#ffb03a'; c.shadowBlur = 12 * S;
    const R2 = b.r + 14 * S;
    for (const sgn of [-1, 1]) {
      c.beginPath();
      c.moveTo(-R2 * .55, sgn * -R2 * .55);
      c.lineTo(R2 * .55, sgn * R2 * .55);
      c.stroke();
    }
    c.restore();
    c.globalAlpha = 1;
    const frac = clamp(mk / 3, 0, 1);
    c.beginPath(); c.arc(b.x, b.y, b.r + 23 * S, -Math.PI / 2, -Math.PI / 2 + TAU * frac);
    c.strokeStyle = 'rgba(255,227,138,.55)'; c.lineWidth = 2 * S; c.stroke();
  }

  // stun / status
  if (b.stun > 0) {
    c.fillStyle = '#ffe38a';
    c.font = `900 ${Math.round(13 * S)}px system-ui,sans-serif`;
    c.textAlign = 'center';
    c.fillText('!', b.x, b.y - b.r - 14 * S);
  }

  // name label (flips above the ball near the bottom wall) — 충전 중에는 단계 배지가 대신한다
  const nm = b.char.short || b.char.name;
  /* ☄️ 도약 중에는 이름표·▼ 도 몸을 따라 뜬다 (#10606) */
  const by = b.y - lz;
  const nearBottom = by + b.r + 26 * S > B.bounds.y + B.bounds.h;
  const hmOff = isHamon(b) ? 11 * S : 0;
  const ny = nearBottom ? by - b.r - 10 * S - hmOff : by + b.r + 20 * S + hmOff;
  if (!b.charge && !b.isSummon && !(b.isPlayer && AIM.active)) {
    c.font = `800 ${Math.max(9, Math.round(10.5 * S))}px system-ui,-apple-system,sans-serif`;
    c.textAlign = 'center';
    c.lineWidth = 3 * S; c.strokeStyle = 'rgba(0,0,0,.85)';
    c.strokeText(nm, b.x, ny);
    c.fillStyle = b.isPlayer ? '#fff6cf' : col;
    c.fillText(nm, b.x, ny);
  }

  if (b.isDummy) {
    // 훈련용 표적 배지 — 이름 위에 작게
    const byy = b.y - b.r - 42 * S + Math.sin(B.t * 3) * 1.5 * S;
    c.globalAlpha = .9;
    roundedTag(c, b.x - 27 * S, byy - 9 * S, 54 * S, 15 * S, 7 * S, 'rgba(10,5,18,.78)', '#e8c98a');
    c.fillStyle = '#ffe9a8';
    c.font = `900 ${Math.max(8, Math.round(9.5 * S))}px system-ui,-apple-system,sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('🎯 TARGET', b.x, byy - 1 * S);
    c.textBaseline = 'alphabetic';
    c.globalAlpha = 1;
  }

  // player marker
  if (b.isPlayer) {
    const yy = by - b.r - (nearBottom ? 26 : 12) * S + Math.sin(B.t * 4) * 2 * S;
    c.fillStyle = '#ffe38a';
    c.beginPath();
    c.moveTo(b.x - 6 * S, yy - 7 * S); c.lineTo(b.x + 6 * S, yy - 7 * S); c.lineTo(b.x, yy + 2 * S);
    c.closePath(); c.fill();
  }

  // sword orbit
  if (b.orbit) {
    const a = b.orbit.a;
    c.save();
    c.beginPath();
    c.arc(b.x, b.y, b.orbit.r, a - .8, a);
    c.strokeStyle = 'rgba(255,227,138,.5)'; c.lineWidth = 4 * S; c.lineCap = 'round'; c.stroke();
    c.lineCap = 'butt';
    c.translate(b.x + Math.cos(a) * b.orbit.r * .55, b.y + Math.sin(a) * b.orbit.r * .55);
    c.rotate(a);
    const bl = b.orbit.r * .95, bw = 4.2 * S;
    c.shadowColor = '#ffe38a'; c.shadowBlur = 14 * S;
    c.beginPath();
    c.moveTo(-bl * .35, 0); c.lineTo(bl * .62, -bw * .35); c.lineTo(bl * .72, 0); c.lineTo(bl * .62, bw * .35);
    c.closePath();
    c.fillStyle = '#fffbe8'; c.fill();
    c.fillStyle = '#c9a227';
    c.fillRect(-bl * .35, -bw * .7, bl * .3, bw * 1.4);
    c.shadowBlur = 0;
    c.restore();
  }

  // 반사 아우라
  if (b.reflectT > 0) {
    c.save();
    c.translate(b.x, b.y);
    c.rotate(B.t * 2.2);
    c.setLineDash([5 * S, 7 * S]);
    c.strokeStyle = `rgba(255,227,138,${.5 + Math.sin(B.t * 8) * .2})`;
    c.lineWidth = 2 * S;
    c.beginPath(); c.arc(0, 0, b.r + 11 * S, 0, TAU); c.stroke();
    c.setLineDash([]);
    c.restore();
  }

  // 파문 충전 — 공 위에 또렷한 단계 배지 + 글로우 아크 (엄지에 가려지는 버튼 대신 전장에서 바로 보인다)
  if (b.charge) drawHamonCharge(c, B, b, S);
}

/* 죠나단 S1 충전 표시 — 원형 충전 아크 + 1단/2단/MAX! 배지 */
function drawHamonCharge(c, B, b, S) {
  const frac = clamp(b.charge.t / HAMON_S1.maxHold, 0, 1);
  const stage = hamonStageOf(b.charge.t);
  const max = frac >= .985;
  const col = max || stage >= 3 ? '#ff7a3a' : stage >= 2 ? '#ffc93a' : '#ffe38a';
  const col2 = max || stage >= 3 ? '#ffb03a' : '#fff6cf';
  const pulse = stage >= 3 ? .5 + .5 * Math.sin(B.t * 15) : stage >= 2 ? .25 + .25 * Math.sin(B.t * 9) : 0;
  const R = b.r + 21 * S;
  const a0 = -Math.PI / 2, a1 = a0 + TAU * Math.max(.03, frac);
  c.save();
  // 발치 글로우
  const g = c.createRadialGradient(b.x, b.y, b.r * .25, b.x, b.y, b.r * 2.2);
  g.addColorStop(0, aimRGBA(col, .30 + pulse * .16));
  g.addColorStop(1, aimRGBA(col, 0));
  c.globalAlpha = .8; c.fillStyle = g;
  c.beginPath(); c.arc(b.x, b.y, b.r * 2.2, 0, TAU); c.fill();
  // 트랙
  c.globalAlpha = .62; c.strokeStyle = '#160a12'; c.lineWidth = 9 * S;
  c.beginPath(); c.arc(b.x, b.y, R, 0, TAU); c.stroke();
  // 차오르는 아크
  c.globalAlpha = .98; c.strokeStyle = col; c.lineWidth = 6.4 * S; c.lineCap = 'round';
  c.shadowColor = col; c.shadowBlur = (14 + pulse * 18) * S;
  c.beginPath(); c.arc(b.x, b.y, R, a0, a1); c.stroke();
  c.shadowBlur = 0;
  c.globalAlpha = .95; c.strokeStyle = col2; c.lineWidth = 2.2 * S;
  c.beginPath(); c.arc(b.x, b.y, R, a0, a1); c.stroke();
  // 차오르는 끝점 — 밝은 점으로 진척을 또렷하게
  c.globalAlpha = 1; c.fillStyle = '#fffdf5';
  c.beginPath(); c.arc(b.x + Math.cos(a1) * R, b.y + Math.sin(a1) * R, 3.2 * S, 0, TAU); c.fill();
  // 단계 눈금 (2단 .21 / 3단 .58)
  for (const t of [HAMON_S1.stage2, HAMON_S1.stage3]) {
    const aa = a0 + TAU * (t / HAMON_S1.maxHold);
    const r1 = R - 6 * S, r2 = R + 6 * S;
    c.globalAlpha = .92; c.strokeStyle = frac >= t / HAMON_S1.maxHold ? col2 : 'rgba(255,255,255,.42)';
    c.lineWidth = 2.4 * S;
    c.beginPath(); c.moveTo(b.x + Math.cos(aa) * r1, b.y + Math.sin(aa) * r1);
    c.lineTo(b.x + Math.cos(aa) * r2, b.y + Math.sin(aa) * r2); c.stroke();
  }
  // 머리 위로 모이는 파문 입자 링
  const pr = b.r * (1.45 - frac * .35) + Math.sin(B.t * 12) * 1.6 * S;
  c.globalAlpha = .5 + pulse * .3; c.strokeStyle = col2; c.lineWidth = 1.6 * S;
  c.setLineDash([3 * S, 5 * S]); c.lineDashOffset = -B.t * 40 * S;
  c.beginPath(); c.arc(b.x, b.y, pr, 0, TAU); c.stroke();
  c.setLineDash([]);

  /* 단계 배지 — 공 아래 (말풍선·이름표는 위쪽이라 절대 가리지 않는다) */
  const txt = max ? 'MAX!' : stage + '단';
  const str = '파문 ' + txt;
  c.font = `900 ${Math.round(Math.max(11, 13 * S))}px system-ui,-apple-system,sans-serif`;
  const tw = c.measureText(str).width, bh = 22 * S, bw = tw + 22 * S;
  let byy = b.y + b.r + 30 * S + (max ? Math.sin(B.t * 12) * 1.8 * S : 0);
  byy = Math.min(byy, B.bounds.y + B.bounds.h - bh * .6);
  c.shadowColor = col; c.shadowBlur = (10 + pulse * 14) * S;
  roundedTag(c, b.x - bw / 2, byy - bh / 2, bw, bh, bh * .42, 'rgba(12,5,14,.9)', col);
  c.shadowBlur = 0;
  c.fillStyle = max ? '#fff3d6' : col2;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(str, b.x, byy + .5 * S);
  c.textBaseline = 'alphabetic';

  /* 배지와 공 사이의 충전 막대 */
  const barW = bw * .78, barH = 4 * S, barY = byy + bh / 2 + 4 * S;
  c.globalAlpha = .85; c.fillStyle = 'rgba(12,5,14,.85)';
  roundedTag(c, b.x - barW / 2, barY, barW, barH, barH / 2, 'rgba(12,5,14,.85)', null);
  c.fillStyle = col;
  const fw = Math.max(2 * S, barW * frac);
  c.beginPath();
  const rr = barH / 2;
  c.moveTo(b.x - barW / 2 + rr, barY);
  c.lineTo(b.x - barW / 2 + fw, barY);
  c.lineTo(b.x - barW / 2 + fw, barY + barH);
  c.lineTo(b.x - barW / 2 + rr, barY + barH);
  c.arc(b.x - barW / 2 + rr, barY + rr, rr, Math.PI, 0, true);
  c.fill();
  c.restore();
}

/* ---------- projectiles ---------- */
/* ============================================================
   드래그 조준 가이드 — 브롤스타즈식 "실제로 맞출 수 있는 범위"
     · 근접·투사체 : 실제 판정 폭(가로 범위) × 사거리 통로
     · 돌진       : 벽에 닿으면 반사된 구간까지 이어서 표시 (대릴 슈퍼식 벽튕김)
     · 광역       : PLUCK 180° 부채꼴 · 스칼렛 오버드라이브 결계 원
   ============================================================ */
const AIM_SKILL_SHAPE = {
  /* awS1 · awS2 — 각성 중 1·2번 자리. 판정이 바뀌므로 표시도 각성기 모양으로 바꾼다. */
  jonathan:   { s1:{ t:'scarletpunch' },
                s2:{ t:'sector', r:152, half:Math.PI / 2 + .12 },
                ult:{ t:'hamondash' },
                awS1:{ t:'leafslam' },
                awS2:{ t:'waterwave' } },
  zeppeli:    { s1:{ t:'zepcutter', len:660 * 1.9, halfW:9.5, fan:.18 },
                s2:{ t:'dash', len:300, bounces:1, tag:'토네이도 · 회오리 돌진' },
                ult:{ t:'zeppult' },
                awS1:{ t:'leafslam' },
                awS2:{ t:'kickblink' } },
  speedwagon: { s1:{ t:'capsule', len:250, halfW:15 },
                s2:{ t:'self', r:66 },
                /* 각성 1번 «재단» — 설치 범위·미리보기를 따로 그린다 (drawSwFoundAim · #6810) */
                awS1:{ t:'none' } },
  dire:       { s1:{ t:'dash', len:300 },
                s2:{ t:'capsule', len:520 * 2.4, halfW:9 } },
  straizo:    { s1:{ t:'circle', r:96 },
                s2:{ t:'capsule', len:520, halfW:30 } },
  tonpetty:   { s1:{ t:'self', r:60 },
                s2:{ t:'circle', r:158 } },
  /* 디오 — 1번 나이프 투척(3자루 부채꼴) · 2번 공열안자경(좌우 «윙~» 광선) · 각성하면 1번 절대영도(냉기 원)
     기본 공격은 주먹 4연타라서 모양을 따로 둘 필요가 없다. */
  dio:        { s1:{ t:'fan', n:3, spread:.14, len:780 * 1.05, halfW:9 },
                s2:{ t:'sweep', len:540, halfW:27, sweep:.78 },
                awS1:{ t:'icecircle', r:290 },
                awS2:{ t:'self', r:190 } },
  bruford:    { s1:{ t:'fan', n:3, spread:.32, len:260, halfW:13 },
                s2:{ t:'dash', len:280 } },
  tarkus:     { s1:{ t:'capsule', len:430, halfW:22 },
                s2:{ t:'circle', r:190 } },
  jack:       { s1:{ t:'fan', n:5, spread:.13, len:760 * 1.7, halfW:8 },
                s2:{ t:'dash', len:300 } },
  wangchan:   { s1:{ t:'capsule', len:660 * 2.2, halfW:8 },
                s2:{ t:'circle', r:86 } },
  doobie:     { s1:{ t:'fan', n:3, spread:.28, len:400 * 2.6, halfW:10 },
                s2:{ t:'capsule', len:320, halfW:16 } }
};

/* #act-ult(3번) 자리 · 각성 전 스킬의 실제 판정 모양.
   각성 중에는 위 AIM_SKILL_SHAPE 의 ult(원래 궁극기)를 그린다.
   여기에 없는 캐릭터는 모양을 모르므로 아무것도 그리지 않는다(틀린 궤적보다 낫다). */
const AIM_S3_SHAPE = {
  jonathan:   { t:'sendo' },
  zeppeli:    { t:'zapsector' },
  dio:        { t:'rushcircle' }
};

function aimRGBA(hex, a) {
  if (!hex || hex[0] !== '#') return hex;
  const h = hex.slice(1);
  const v = h.length === 3 ? h.split('').map(x => x + x).join('') : h;
  const n = parseInt(v, 16);
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}

/* 체페리 «선라이트 옐로우 오버 드라이브» 방전 조준 표시.
   손끝 앞을 중심으로 R124 · 앞 117°(±1.02rad) 부채꼴 — 엔진의 ZEP_S3 · zepS3AimCenter 와
   같은 값을 쓴다. 각성 전 3번 스킬과 🦇 뱀서류 기본 4타(#10172)가 같은 그림을 쓴다.
     fast — 뱀서류 4타(0.22초 선딜). mul — 뱀서류 «사거리» 업그레이드 배율. */
function drawZepS3Aim(c, B, p, ang, S, phase, fast, mul, tag) {
  const rm = (isFinite(mul) && mul > 0) ? mul : 1;
  const R = ZEP_S3.radius * S * rm, half = ZEP_S3.half;
  const ctr = zepS3AimCenter(p, ang, fast);
  const gold = '#ffe38a';
  aimSector(c, ctr.x, ctr.y, R, ang, half, gold, S, phase);
  /* 테두리에서 튀는 잔가지 — 전기라는 걸 한눈에 */
  c.save();
  c.lineCap = 'round';
  c.shadowColor = '#ffd23f'; c.shadowBlur = 10 * S;
  for (let i = 0; i < 5; i++) {
    const a2 = ang + (i / 4 - .5) * 2 * half * .9;
    const r0 = R * .82, r1 = R * (.94 + .1 * Math.sin(phase * 9 + i));
    const bx = ctr.x + Math.cos(a2) * r0, by = ctr.y + Math.sin(a2) * r0;
    c.beginPath();
    c.moveTo(bx, by);
    c.lineTo(ctr.x + Math.cos(a2 + .12) * (r0 + (r1 - r0) * .5), ctr.y + Math.sin(a2 + .12) * (r0 + (r1 - r0) * .5));
    c.lineTo(ctr.x + Math.cos(a2) * r1, ctr.y + Math.sin(a2) * r1);
    c.globalAlpha = .55 + .35 * Math.sin(phase * 13 + i * 1.7);
    c.strokeStyle = i % 2 ? gold : '#fffdf5'; c.lineWidth = 1.9 * S;
    c.stroke();
  }
  c.restore();
  /* 손끝의 파문 구슬 */
  c.save();
  c.globalAlpha = .6 + .25 * Math.sin(phase * 10);
  c.strokeStyle = '#fff6cf'; c.lineWidth = 2.6 * S;
  c.beginPath(); c.arc(ctr.x, ctr.y, p.r * .46, 0, TAU); c.stroke();
  c.restore();
  aimTag(c, B, p.x, p.y + p.r + 26 * S, tag, gold, S);
}

/* 🦇 뱀서류 — 체페리 4타 «관통 파문 커터 3발» (#10661) 조준 표시.
   엔진의 VS_ZEP_CUT 과 같은 값으로 칼날이 지나갈 세 갈래 길을 그린다 — 보이는 선 = 칼날이 뚫고 가는 길.
   칼날은 적을 만나도 멈추지 않으므로 끝까지 직선으로 이어진다. mul — 사거리 업그레이드 배율. */
function drawZepCutter3Aim(c, B, p, ang, S, phase, mul, tag) {
  const C = (typeof VS_ZEP_CUT !== 'undefined') ? VS_ZEP_CUT : { spread: .20, forkAdd: .06, speed: 760, life: .60, r: 10.5 };
  const fork = (p.vs && (p.vs.fork | 0)) || 0;
  const spread = C.spread + (fork > 0 ? (C.forkAdd || 0) * fork : 0);
  const rm = (isFinite(mul) && mul > 0) ? mul : 1;
  const len = C.speed * C.life * S * rm;
  const halfW = C.r * S;
  const gold = '#ffe38a';
  const start = p.r + 8 * S;
  for (const k of [-1, 0, 1]) {
    const aa = ang + k * spread;
    const path = drawAimCorridor(c, B, p, aa, start, len, halfW, k ? '#ffe9a8' : gold, S,
      { margin: 0, bounces: 0, phase: phase * 210, arrow: k === 0, alpha: k ? .8 : 1 });
    /* 길 끝 — 칼날이 관통하며 지나갈 자리 */
    c.save();
    c.globalAlpha = .9; c.fillStyle = '#fff6cf';
    c.shadowColor = gold; c.shadowBlur = 8 * S;
    c.beginPath(); c.arc(path.x, path.y, 3.2 * S, 0, TAU); c.fill();
    c.restore();
  }
  /* 세 갈래를 묶는 부채꼴 호 — 어디까지 열리는지 */
  c.save();
  c.globalAlpha = .42; c.strokeStyle = gold; c.lineWidth = 2 * S;
  if (c.setLineDash) c.setLineDash([9 * S, 7 * S]);
  c.lineDashOffset = -phase * 46 * S;
  c.beginPath(); c.arc(p.x, p.y, Math.min(len * .62, len - 6 * S), ang - spread, ang + spread); c.stroke();
  if (c.setLineDash) c.setLineDash([]);
  c.restore();
  aimTag(c, B, p.x, p.y + p.r + 26 * S, tag, gold, S);
}

/* 조준 방향으로 len만큼 진행하며 벽(마진=margin)에 닿으면 최대 maxB번 반사한 경로 */
function aimTrace(x0, y0, ang, len, margin, bx, maxB) {
  const pts = [{ x: x0, y: y0 }], bounces = [];
  let x = x0, y = y0, vx = Math.cos(ang), vy = Math.sin(ang), rem = len, nb = 0;
  const minX = bx.x + margin, maxX = bx.x + bx.w - margin;
  const minY = bx.y + margin, maxY = bx.y + bx.h - margin;
  for (let i = 0; i < 16 && rem > .05; i++) {
    let tx = Infinity, ty = Infinity;
    if (vx > 1e-6) tx = (maxX - x) / vx; else if (vx < -1e-6) tx = (minX - x) / vx;
    if (vy > 1e-6) ty = (maxY - y) / vy; else if (vy < -1e-6) ty = (minY - y) / vy;
    let t = Math.min(tx, ty);
    if (!isFinite(t) || t < 0) t = Infinity;
    if (!isFinite(t) || t >= rem) {            // 사거리가 벽 앞에서 끝난다
      x += vx * rem; y += vy * rem; rem = 0;
      pts.push({ x, y });
      break;
    }
    x += vx * t; y += vy * t; rem -= t;
    pts.push({ x, y });
    bounces.push({ x, y });
    if (nb >= maxB) { rem = 0; break; }         // 벽에서 끝 (남은 거리 없음)
    if (tx <= ty) vx = -vx; else vy = -vy;
    nb++;
  }
  const last = pts[pts.length - 1];
  const prev = pts.length > 1 ? pts[pts.length - 2] : last;
  return {
    pts, bounces, nb,
    x: last.x, y: last.y,
    ang: pts.length > 1 ? Math.atan2(last.y - prev.y, last.x - prev.x) : ang
  };
}

function aimSegs(pts) {
  const segs = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const L = Math.hypot(b.x - a.x, b.y - a.y);
    if (L < .01) continue;
    segs.push({ a, b, L, s: tot });
    tot += L;
  }
  return { segs, tot };
}

function aimAt(segs, d) {
  for (const s of segs) {
    if (d <= s.s + s.L) {
      const k = (d - s.s) / s.L;
      return { x: s.a.x + (s.b.x - s.a.x) * k, y: s.a.y + (s.b.y - s.a.y) * k, ang: Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x) };
    }
  }
  const s = segs[segs.length - 1];
  return s ? { x: s.b.x, y: s.b.y, ang: Math.atan2(s.b.y - s.a.y, s.b.x - s.a.x) } : null;
}

/* 통로 중심선 트레이스 — 반사 지점에서 끊기지 않는 하나의 폴리라인 */
function aimStroke(c, pts) {
  c.beginPath();
  c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
}

/* 테두리 링 전용 임시 레이어 (매 프레임 재사용 · 필요한 영역만 지운다) */
let _aimTmpCv = null, _aimTmpC = null;
function aimLayer(mainW, mainH) {
  if (!_aimTmpCv) {
    _aimTmpCv = document.createElement('canvas');
    _aimTmpC = _aimTmpCv.getContext('2d');
  }
  if (_aimTmpCv.width !== mainW || _aimTmpCv.height !== mainH) {
    _aimTmpCv.width = mainW; _aimTmpCv.height = mainH;
  }
  return _aimTmpC;
}

/* 통로 테두리 — 굵게 칠한 뒤 안쪽을 도려내 링만 남긴다.
   반사 지점에서도 안쪽 선이 교차하는 이음매(=나비넥타이)가 생기지 않는다. */
function aimBorderRing(c, pts, halfW, col, bw, S, alpha) {
  const main = GS.cv || c.canvas;
  if (!main || !main.width) return;
  const tc = aimLayer(main.width, main.height);
  const m = c.getTransform();
  const W = main.width, H = main.height;
  const scale = Math.max(.001, Math.abs(m.a), Math.abs(m.d));
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const dx = m.a * pts[i].x + m.c * pts[i].y + m.e;
    const dy = m.b * pts[i].x + m.d * pts[i].y + m.f;
    if (dx < x0) x0 = dx; if (dx > x1) x1 = dx;
    if (dy < y0) y0 = dy; if (dy > y1) y1 = dy;
  }
  if (!isFinite(x0) || !isFinite(y0)) return;
  const pad = (halfW + bw + 2) * scale + 3;
  x0 = Math.max(0, Math.floor(x0 - pad)); y0 = Math.max(0, Math.floor(y0 - pad));
  x1 = Math.min(W, Math.ceil(x1 + pad)); y1 = Math.min(H, Math.ceil(y1 + pad));
  const w = x1 - x0, h = y1 - y0;
  if (w < 2 || h < 2) return;

  tc.setTransform(1, 0, 0, 1, 0, 0);
  tc.clearRect(x0, y0, w, h);
  tc.save();
  tc.beginPath(); tc.rect(x0, y0, w, h); tc.clip();
  tc.setTransform(m);
  tc.lineJoin = 'round'; tc.lineCap = 'round';
  tc.globalAlpha = Math.min(1, .92 * alpha); tc.strokeStyle = col;
  tc.lineWidth = (halfW + bw) * 2;
  aimStroke(tc, pts); tc.stroke();
  tc.globalCompositeOperation = 'destination-out';
  tc.globalAlpha = 1; tc.strokeStyle = '#000';
  tc.lineWidth = Math.max(.5, halfW * 2 - .8);
  aimStroke(tc, pts); tc.stroke();
  tc.restore();
  tc.globalCompositeOperation = 'source-over';

  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.drawImage(_aimTmpCv, x0, y0, w, h, x0, y0, w, h);
  c.restore();
}

/* 통로 본체 — 하나의 굵은 라운드 스트로크(안쪽) + 도려낸 테두리 링(바깥).
   폴리곤을 따로 만들지 않으므로 벽 반사 각도가 예리해도 겹침·교차가 없다. */
function aimBody(c, pts, halfW, col, S, alpha, glow) {
  if (!pts || pts.length < 2 || halfW < .5) return;
  const bw = Math.max(1.4, 1.9 * S);      // 테두리 두께
  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round';
  aimStroke(c, pts);
  if (glow > 0) {
    c.globalAlpha = .5 * glow * alpha; c.strokeStyle = col;
    c.lineWidth = (halfW + bw * 2) * 2;
    c.shadowColor = col; c.shadowBlur = 22 * S; c.stroke();
    c.shadowBlur = 0;
  }
  /* 반투명 안쪽 — 중심선을 따라 한 번만 칠한다 */
  c.globalAlpha = .15 * alpha; c.strokeStyle = col;
  c.lineWidth = halfW * 2; c.stroke();
  c.restore();
  /* 또렷한 바깥 테두리 */
  aimBorderRing(c, pts, halfW, col, bw, S, alpha);
}

/* 통로 안쪽을 흐르는 화살표(셰브론) — 반사 지점·양 끝에서는 비켜 놓는다 */
function aimChevrons(c, pts, halfW, S, phase, alpha) {
  const P = aimSegs(pts);
  if (!P.segs.length) return;
  const gap = clamp(P.tot / 6, Math.max(34 * S, halfW * 1.6), 120 * S);
  const pad = halfW * 1.15 + 5 * S;
  /* 각 꼭짓점(반사 지점)의 누적 길이 위치 */
  const corners = [];
  { let acc = 0; for (let i = 1; i < pts.length - 1; i++) { acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); corners.push(acc); } }
  const nearCorner = d => { for (let i = 0; i < corners.length; i++) if (Math.abs(d - corners[i]) < pad) return true; return false; };
  c.save();
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (let d = gap * .55 + (phase % gap); d < P.tot - halfW * .55; d += gap) {
    if (d < pad || nearCorner(d)) continue;
    const s = aimAt(P.segs, d);
    if (!s) break;
    const dx = Math.cos(s.ang), dy = Math.sin(s.ang), nx = -dy, ny = dx;
    const l = clamp(halfW * .3, 6 * S, 16 * S), w = l;
    c.beginPath();
    c.moveTo(s.x - dx * l + nx * w, s.y - dy * l + ny * w);
    c.lineTo(s.x + dx * l, s.y + dy * l);
    c.lineTo(s.x - dx * l - nx * w, s.y - dy * l - ny * w);
    c.globalAlpha = .58 * alpha; c.strokeStyle = '#fffaf0'; c.lineWidth = 2.8 * S;
    c.stroke();
  }
  c.restore();
}

function aimArrow(c, path, halfW, col, S, alpha, maxL) {
  const a = path.ang, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
  const L = Math.max(10 * S, Math.min(halfW * 1.18, (maxL || 999) * .34));
  const w = Math.max(6 * S, Math.min(halfW * .72, L * .98));
  c.save();
  c.beginPath();
  c.moveTo(path.x + dx * L * .62, path.y + dy * L * .62);
  c.lineTo(path.x - dx * L * .48 + nx * w, path.y - dy * L * .48 + ny * w);
  c.lineTo(path.x - dx * L * .48 - nx * w, path.y - dy * L * .48 - ny * w);
  c.closePath();
  c.globalAlpha = .8 * alpha; c.fillStyle = col; c.fill();
  c.globalAlpha = .65 * alpha; c.strokeStyle = '#fffdf5'; c.lineWidth = 1.6 * S; c.stroke();
  c.restore();
}

/* 벽에 튕긴 지점 표시 — 어두운 속 + 또렷한 링(교차부를 깔끔하게 정리) */
function aimBounceMark(c, pt, halfW, col, S, alpha) {
  const r0 = Math.max(6 * S, halfW * .42);
  c.save();
  c.globalAlpha = .5 * alpha; c.fillStyle = 'rgba(10,5,16,.72)';
  c.beginPath(); c.arc(pt.x, pt.y, r0, 0, TAU); c.fill();
  c.globalAlpha = .95 * alpha; c.strokeStyle = col; c.lineWidth = 2.2 * S;
  c.beginPath(); c.arc(pt.x, pt.y, r0, 0, TAU); c.stroke();
  c.globalAlpha = .9 * alpha; c.fillStyle = col;
  c.beginPath(); c.arc(pt.x, pt.y, Math.max(1.8 * S, r0 * .24), 0, TAU); c.fill();
  c.restore();
}

/* 통로 하나 그리기 (시작 오프셋 · 길이 · 판정 반폭) */
function drawAimCorridor(c, B, p, ang, start, len, halfW, col, S, opt) {
  opt = opt || {};
  const A = opt.alpha == null ? 1 : opt.alpha;
  const sx = p.x + Math.cos(ang) * start, sy = p.y + Math.sin(ang) * start;
  const path = aimTrace(sx, sy, ang, Math.max(8, len), opt.margin || 0, B.bounds, opt.bounces || 0);
  if (window.__AIMDBG) (window.__aimPaths = window.__aimPaths || []).push({ ang, pts: path.pts, bounces: path.bounces, endAng: path.ang, halfW });
  aimBody(c, path.pts, halfW, col, S, A, opt.glow || 0);
  aimChevrons(c, path.pts, halfW, S, opt.phase || 0, A);
  for (const bp of path.bounces) aimBounceMark(c, bp, halfW, col, S, A);
  /* 마지막 점이 벽 접점이면 화살표 대신 튕김 표시만 (벽에서 끝남) */
  const lb = path.bounces[path.bounces.length - 1];
  const atWall = lb && Math.hypot(lb.x - path.x, lb.y - path.y) < 1.5;
  if (!atWall) aimArrow(c, path, halfW, col, S, A, len);
  return path;
}

function aimSector(c, x, y, R, ang, half, col, S, phase) {
  c.save();
  c.beginPath(); c.moveTo(x, y);
  c.arc(x, y, R, ang - half, ang + half);
  c.closePath();
  c.globalAlpha = .15; c.fillStyle = col; c.fill();
  c.globalAlpha = .9; c.strokeStyle = col; c.lineWidth = 2.4 * S; c.stroke();
  // 검날이 닿는 바깥 호
  c.globalAlpha = .75; c.lineWidth = 5 * S; c.lineCap = 'round';
  c.beginPath(); c.arc(x, y, R - 2.5 * S, ang - half + .05, ang + half - .05); c.stroke();
  // 안쪽 얇은 호 + 결
  c.globalAlpha = .4; c.lineWidth = 1.4 * S;
  c.beginPath(); c.arc(x, y, R * .55, ang - half * .9, ang + half * .9); c.stroke();
  c.globalAlpha = .22;
  for (let i = -1; i <= 1; i += 2) {
    const a2 = ang + i * half * .52;
    c.beginPath(); c.moveTo(x + Math.cos(a2) * R * .22, y + Math.sin(a2) * R * .22);
    c.lineTo(x + Math.cos(a2) * R * .94, y + Math.sin(a2) * R * .94); c.stroke();
  }
  c.restore();
}

function aimCircleArea(c, x, y, R, col, S, phase, strong) {
  c.save();
  const g = c.createRadialGradient(x, y, R * .12, x, y, R);
  g.addColorStop(0, aimRGBA(col, strong ? .30 : .24));
  g.addColorStop(.62, aimRGBA(col, strong ? .18 : .13));
  g.addColorStop(1, aimRGBA(col, .05));
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
  c.globalAlpha = .95; c.strokeStyle = col; c.lineWidth = 2.6 * S;
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke();
  c.globalAlpha = .5; c.lineWidth = 2 * S; c.setLineDash([9 * S, 11 * S]);
  c.lineDashOffset = -(phase || 0) * 40 * S;
  c.beginPath(); c.arc(x, y, R * .82, 0, TAU); c.stroke();
  c.setLineDash([]);
  c.restore();
}

/* 스칼렛 오버드라이브 결계 — 진홍 채움 + 금빛 테두리 */
function aimScarletArea(c, x, y, R, S, phase) {
  c.save();
  const g = c.createRadialGradient(x, y, R * .12, x, y, R);
  g.addColorStop(0, 'rgba(255,120,58,.30)');
  g.addColorStop(.55, 'rgba(255,70,50,.16)');
  g.addColorStop(.9, 'rgba(255,176,58,.10)');
  g.addColorStop(1, 'rgba(255,210,63,.03)');
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
  c.globalAlpha = .95; c.strokeStyle = '#ffd23f'; c.lineWidth = 3 * S;
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke();
  c.globalAlpha = .8; c.strokeStyle = '#ff7a3a'; c.lineWidth = 2.4 * S;
  c.setLineDash([14 * S, 12 * S]); c.lineDashOffset = -(phase || 0) * 60 * S;
  c.beginPath(); c.arc(x, y, R - 9 * S, 0, TAU); c.stroke();
  c.setLineDash([]);
  c.globalAlpha = .28; c.strokeStyle = '#ffb03a'; c.lineWidth = 1.6 * S;
  c.beginPath(); c.arc(x, y, R * .55, 0, TAU); c.stroke();
  c.restore();
}

function aimSelfRing(c, x, y, R, col, S, phase) {
  c.save();
  c.globalAlpha = .13; c.fillStyle = col;
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
  c.globalAlpha = .85; c.strokeStyle = col; c.lineWidth = 2 * S;
  c.setLineDash([8 * S, 6 * S]); c.lineDashOffset = -(phase || 0) * 26 * S;
  c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke();
  c.setLineDash([]);
  c.restore();
}

function aimTag(c, B, x, y, text, col, S) {
  c.save();
  c.font = `900 ${Math.max(9, Math.round(10 * S))}px system-ui,-apple-system,sans-serif`;
  const w = c.measureText(text).width + 15 * S, h = 17.5 * S;
  const bx = B.bounds;
  x = clamp(x, bx.x + w / 2 + 4 * S, bx.x + bx.w - w / 2 - 4 * S);
  y = clamp(y, bx.y + h / 2 + 4 * S, bx.y + bx.h - h / 2 - 4 * S);
  roundedTag(c, x - w / 2, y - h / 2, w, h, 6.5 * S, 'rgba(10,5,18,.82)', aimRGBA(col, .85));
  c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, x, y + .5 * S);
  c.restore();
}

/* PLUCK 재시전 — 표식으로 순간이동 + 내려찍기 충격 범위 */
function drawPluckRecastAim(c, B, p, tgt, S) {
  const phase = B.t;
  const a = Math.atan2(tgt.y - p.y, tgt.x - p.x);
  const R = 112 * S;
  c.save();
  // 순간이동 경로
  c.globalAlpha = .85; c.strokeStyle = '#fff6cf'; c.lineWidth = 2.2 * S;
  c.setLineDash([12 * S, 9 * S]); c.lineDashOffset = -phase * 90 * S;
  c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(tgt.x, tgt.y); c.stroke();
  c.setLineDash([]);
  // 도착 지점
  const lx = tgt.x - Math.cos(a) * (tgt.r + p.r + 8 * S);
  const ly = tgt.y - Math.sin(a) * (tgt.r + p.r + 8 * S);
  c.globalAlpha = .18; c.fillStyle = '#ffe38a';
  c.beginPath(); c.arc(lx, ly, p.r * .92, 0, TAU); c.fill();
  c.globalAlpha = .9; c.strokeStyle = '#ffe38a'; c.lineWidth = 2.4 * S;
  c.beginPath(); c.arc(lx, ly, p.r * .92, 0, TAU); c.stroke();
  // 내려찍기 충격 범위
  aimCircleArea(c, tgt.x, tgt.y, R, '#ffe38a', S, phase, true);
  // 일도양단 검선
  c.globalAlpha = .9; c.shadowColor = '#ffe38a'; c.shadowBlur = 16 * S;
  c.strokeStyle = '#fffbe8'; c.lineWidth = 5 * S; c.lineCap = 'round';
  c.beginPath(); c.moveTo(tgt.x, tgt.y - 105 * S); c.lineTo(tgt.x, tgt.y + 105 * S); c.stroke();
  c.shadowBlur = 0;
  c.restore();
  aimTag(c, B, tgt.x, tgt.y - R - 15 * S, 'PLUCK 재시전 · 내려찍기', '#ffe38a', S);
}

/* ⚔️ 뱀서류 «특수 능력» — 끌어서 조준 미리보기 (#10108)
   숫자는 그 기술의 실제 판정(66-survive 의 spPluck·spNova·spRush·spShot·spBeam·spHeavy)과
   같은 값을 VSURV.specialAim() 이 월드 좌표로 넘겨 준다 — 보이는 범위가 곧 맞는 범위. */
function drawVspAim(c, B) {
  if (typeof VSURV === 'undefined' || !VSURV || typeof VSURV.specialAim !== 'function') return;
  const st = VSURV.specialAim();
  if (!st || !st.on) return;
  const p = B.player;
  if (!p || p.dead || B.bd) return;
  const S = GS.S, bx = B.bounds, phase = B.t;
  const col = st.col || p.char.color;
  const ang = (Math.abs(st.dir.x) + Math.abs(st.dir.y) > 1e-6) ? Math.atan2(st.dir.y, st.dir.x) : (p.face || 0);
  c.save();
  c.beginPath(); c.rect(bx.x, bx.y, bx.w, bx.h); c.clip();
  /* 안내 글자는 «내 공 아래» — 조준선·공을 가리지 않게 (aimTag 는 가운데 정렬이라
     반대쪽에 두면 공에 걸친다). 끌기 시작하면 글자는 걷고 판정 모양만 남긴다 —
     손가락 밑에서 미리보기가 따라오는 것만으로 충분하고, 전장이 가려지지 않는다. */
  const tagX = p.x;
  const tagY = p.y + p.r + 26 * S;
  const hintOn = !st.drag;
  const hint = st.hint || (st.nm + ' · 끌어서 조준');

  if (st.kind === 'pluck' || st.kind === 'rush') {
    /* 넓은 반원 베기 — 실제 판정과 같은 각도(±π·0.58)·거리 */
    aimSector(c, p.x, p.y, st.r, ang, st.hitHalf, col, S, phase);
    c.save();
    c.globalAlpha = .85; c.strokeStyle = col; c.lineWidth = 2.2 * S;
    if (c.setLineDash) c.setLineDash([9 * S, 7 * S]);
    c.lineDashOffset = -phase * 46 * S;
    c.beginPath(); c.arc(p.x, p.y, st.r, ang - st.hitHalf, ang + st.hitHalf); c.stroke();
    if (c.setLineDash) c.setLineDash([]);
    c.restore();
    if (hintOn) aimTag(c, B, tagX, tagY, hint, col, S);
  } else if (st.kind === 'nova') {
    /* 내 둘레를 한 번에 — 방향은 없고 범위만 보여 준다 */
    aimCircleArea(c, p.x, p.y, st.r, col, S, phase, true);
    /* 🖤 브루포드 머리카락 속박 (#10594) — 원 가장자리에 검은 흑발이 감길 자리를 미리 보여 준다.
       반경(st.r)은 실제 판정과 «같은 함수» 가 넘긴 값이다 — 보이는 원 = 맞는 원 */
    if (st.hair) {
      c.save();
      c.lineCap = 'round';
      /* 원 가장자리를 감고 있는 흑발 — 곧 이 테두리에서 적들이 묶인다 */
      for (let i = 0; i < 10; i++) {
        const a0 = i / 10 * TAU + phase * .35;
        const rr = st.r * (1 + .025 * Math.sin(phase * 2 + i));
        c.beginPath(); c.arc(p.x, p.y, rr, a0, a0 + .66);
        c.globalAlpha = .55 + .18 * Math.sin(phase * 3 + i);
        c.strokeStyle = '#0b0616'; c.lineWidth = 4.4 * S; c.stroke();
        c.globalAlpha = .8 + .15 * Math.sin(phase * 3 + i);
        c.strokeStyle = '#c9b6ff'; c.lineWidth = 1.3 * S; c.stroke();
      }
      /* 안쪽으로 뻗은 짧은 가닥 — «사방으로 뻗을» 자리 */
      for (let i = 0; i < 12; i++) {
        const a1 = i / 12 * TAU - phase * .5;
        const r0 = st.r * .42, r1 = st.r * (.66 + .1 * Math.sin(phase * 2.4 + i));
        c.beginPath();
        c.moveTo(p.x + Math.cos(a1) * r0, p.y + Math.sin(a1) * r0);
        c.quadraticCurveTo(
          p.x + Math.cos(a1 + .18) * (r1 * .7), p.y + Math.sin(a1 + .18) * (r1 * .7),
          p.x + Math.cos(a1) * r1, p.y + Math.sin(a1) * r1);
        c.globalAlpha = .5 + .15 * Math.sin(phase * 2 + i);
        c.strokeStyle = '#0b0616'; c.lineWidth = 3 * S; c.stroke();
        c.globalAlpha = .45;
        c.strokeStyle = '#b6a0ff'; c.lineWidth = 1 * S; c.stroke();
      }
      c.restore();
    }
    if (hintOn) aimTag(c, B, tagX, tagY, hint, col, S);
  } else if (st.kind === 'leap' && st.land) {
    /* ☄️ 타커스 «도약 대지강타» (#10606)
       · 최대 사거리 테 — 여기까지만 날아간다
       · 포물선 — 어느 쪽으로 솟아 어디에 내려꽂는지
       · 착지 원 — 실제로 맞는 범위(발동과 같은 leapPoint · 같은 반지름) */
    const px = st.px, py = st.py, R = st.r;
    const dd = Math.hypot(px - p.x, py - p.y);
    c.save();
    c.globalAlpha = .3; c.strokeStyle = col; c.lineWidth = 1.8 * S;
    if (c.setLineDash) c.setLineDash([7 * S, 9 * S]);
    c.lineDashOffset = -phase * 26 * S;
    c.beginPath(); c.arc(p.x, p.y, st.range, 0, TAU); c.stroke();
    if (c.setLineDash) c.setLineDash([]);
    c.restore();
    /* 날아가는 포물선 */
    const mx = (p.x + px) * .5;
    const my = (p.y + py) * .5 - (48 + dd * .2) * S * 1.6;
    c.save();
    c.globalAlpha = .6; c.strokeStyle = col; c.lineWidth = 2.2 * S;
    if (c.setLineDash) c.setLineDash([10 * S, 8 * S]);
    c.lineDashOffset = -phase * 70 * S;
    c.beginPath(); c.moveTo(p.x, p.y);
    c.quadraticCurveTo(mx, my, px, py); c.stroke();
    if (c.setLineDash) c.setLineDash([]);
    /* 꼭대기의 작은 점 — «여기까지 솟는다» */
    c.globalAlpha = .85; c.fillStyle = col;
    c.beginPath();
    c.arc((p.x + 2 * mx + px) / 4, (p.y + 2 * my + py) / 4, 3.6 * S, 0, TAU); c.fill();
    c.restore();
    /* 착지 충격 원 */
    aimCircleArea(c, px, py, R, col, S, phase, true);
    /* 착지 표식 — 십자선 */
    c.save();
    c.globalAlpha = .95; c.strokeStyle = '#fffbe8'; c.lineWidth = 2.4 * S;
    c.beginPath();
    c.moveTo(px - 10 * S, py); c.lineTo(px + 10 * S, py);
    c.moveTo(px, py - 10 * S); c.lineTo(px, py + 10 * S);
    c.stroke();
    c.restore();
    if (hintOn) aimTag(c, B, tagX, tagY, hint, col, S);
    aimTag(c, B, px, py - R - 13 * S, '착지', '#fffbe8', S);
  } else if (st.kind === 'shot') {
    /* 부채꼴 사격 — 발 수만큼 가는 길을 그대로 */
    const n = Math.max(1, st.n | 0);
    for (let i = 0; i < n; i++) {
      const off = n === 1 ? 0 : (i / (n - 1) - .5) * st.spread * 2;
      drawAimCorridor(c, B, p, ang + off, p.r + 6 * S, st.spd, st.pr, col, S,
        { margin: 0, bounces: 0, phase: phase * 200, arrow: n === 1 || i === (n >> 1) });
    }
    if (hintOn) aimTag(c, B, tagX, tagY, hint + ' · ' + n + '발', col, S);
  } else if (st.kind === 'beam') {
    /* 직선 관통 */
    drawAimCorridor(c, B, p, ang, p.r * .5, st.len, st.hw, col, S,
      { margin: 0, bounces: 0, phase: phase * 220, arrow: true });
    if (hintOn) aimTag(c, B, tagX, tagY, hint, col, S);
  } else {
    /* heavy — 앞 «len» 지점에 떨어지는 한 방 */
    const px = p.x + Math.cos(ang) * st.len, py = p.y + Math.sin(ang) * st.len;
    drawAimCorridor(c, B, p, ang, p.r * .5, Math.max(10, st.len), Math.max(3 * S, st.hw * .45), col, S,
      { margin: 0, bounces: 0, phase: phase * 190, arrow: false, alpha: .45 });
    aimCircleArea(c, px, py, st.r, col, S, phase, true);
    if (hintOn) aimTag(c, B, tagX, tagY, hint, col, S);
  }
  c.restore();
}

function drawAimGuide(c, B) {
  const p = B.player;
  if (!p || p.dead || !AIM.active || B.bd) return;
  if (AIM.slot === 'vsp') return;      /* ⚔️ 특수 능력 조준 — drawVspAim 이 맡는다 (#10108) */
  const S = GS.S, slot = AIM.slot, bx = B.bounds;
  /* 🦇 뱀서류 체페리 4타(관통 파문 커터 3발 #10661) — 끌지 않고 누르고 있으면 실제로는 «가장 가까운 적»
     쪽으로 나간다(manualBasic 과 같은 규칙). 표시도 같은 방향을 그려야 조준선과 칼날이 맞는다 (#10223) */
  const zepZap4 = (slot === 'basic' && GS.mode === 'survive' && p.char.id === 'zeppeli' && m1NextStep(p) >= 4);
  let dv = AIM.dir;
  if (!dv && zepZap4) {
    const t = nearestEnemy(B, p);
    if (t) { const n = norm(t.x - p.x, t.y - p.y); if (n.x || n.y) dv = n; }
  }
  if (!dv) dv = (Math.hypot(p.aim.x, p.aim.y) > .01 ? norm(p.aim.x, p.aim.y) : null);
  if (!dv) return;
  const ang = Math.atan2(dv.y, dv.x);
  const col = p.char.color;
  const phase = B.t;

  c.save();
  c.beginPath(); c.rect(bx.x, bx.y, bx.w, bx.h); c.clip();

  /* PLUCK 재시전 상태 — 표식으로 순간이동하는 쪽을 보여준다 */
  if (slot === 's2' && isHamon(p) && p.recast) {
    const tgt = markedTarget(B, p);
    if (tgt) { drawPluckRecastAim(c, B, p, tgt, S); c.restore(); return; }
  }

  /* ---------- 기본 공격 ---------- */
  if (slot === 'basic') {
    const cfg = basicOf(p.char.id);
    /* 🦇 뱀서류 — «사거리» 업그레이드(긴 팔·상점 사거리)만큼 표시도 같이 커진다 (#9558) */
    const rm = (p.vs && +p.vs.reach > 0) ? +p.vs.reach : 1;
    if (cfg.kind === 'melee') {
      /* 4연타 — 이번에 나갈 타수의 실제 판정 폭/사거리 */
      const step = m1NextStep(p);
      const P = m1Params(cfg, step, rm);
      const halfW = P.halfW * S, start = p.r * .45;
      const len = Math.max(10, P.reach * S - start);
      /* 🦇 뱀서류 «갈래 주먹»(#9792) — 갈래 수만큼 범위 표시도 같이 늘어난다 (#9895)
         Lv.1 = ang±0.22 두 갈래 · Lv.2 = ang-0.28 · ang · ang+0.28 세 갈래 */
      const arcs = (typeof vsForkArcs === 'function') ? vsForkArcs(p) : [0];
      /* 안내 글자는 «조준 반대쪽» 에 — 부채꼴/원을 가리지 않게 */
      const tagX = p.x - Math.cos(ang) * (p.r + 34 * S);
      const tagY = p.y - Math.sin(ang) * (p.r + 34 * S);
      const slam = (GS.mode === 'survive' && p.char.id === 'jonathan' && step >= 4);
      /* 🦇 뱀서류 — 체페리 4타는 «관통 파문 커터 3발»(#10661)
         실제로 던지는 세 자루의 부채꼴 길을 그대로 보여 준다. */
      /* 🦇 뱀서류 — 스피드왜건 4타는 «대형 망치 내려찍기» (#10629) */
      const swHam = (GS.mode === 'survive' && p.char.id === 'speedwagon' && step >= 4);
      const zepZap = (GS.mode === 'survive' && p.char.id === 'zeppeli' && step >= 4);
      if (zepZap) {
        drawZepCutter3Aim(c, B, p, ang, S, phase, rm,
          '4타 · 파문 커터 3발' + (arcs.length > 1 ? ' · 갈래 ' + arcs.length : ''));
      } else if (swHam) {
        /* 4타 «망치 내려찍기» — 조준 방향 앞 바닥에 찍히는 원이 실제 맞는 범위다.
           중심 거리·반경은 엔진의 vsSwHammerGeom 을 그대로 불러 계산한다 — 보이는 원 = 맞는 원 */
        const G = (typeof vsSwHammerGeom === 'function') ? vsSwHammerGeom(p, P, S)
          : { d: p.r + 50 * S, R: 85 * S };
        const hx = p.x + Math.cos(ang) * G.d, hy = p.y + Math.sin(ang) * G.d;
        drawAimCorridor(c, B, p, ang, p.r * .45, Math.max(10, G.d - p.r * .45),
          Math.max(8 * S, G.R * .62), '#ffd889', S,
          { margin: 0, bounces: 0, phase: phase * 180, arrow: true, alpha: .5 });
        aimCircleArea(c, hx, hy, G.R, '#ffd889', S, phase, true);
        c.save();
        /* 바닥 균열 — 찍힐 자리에서 사방으로 갈라질 선 */
        c.globalAlpha = .8 - .25 * Math.sin(phase * 9);
        c.strokeStyle = '#ff9a4a'; c.lineWidth = 1.8 * S;
        for (let i = 0; i < 8; i++) {
          const a2 = i / 8 * TAU + .27;
          c.beginPath();
          c.moveTo(hx + Math.cos(a2) * G.R * .42, hy + Math.sin(a2) * G.R * .42);
          c.lineTo(hx + Math.cos(a2 + .05) * G.R * .78, hy + Math.sin(a2 + .05) * G.R * .78);
          c.lineTo(hx + Math.cos(a2) * G.R * 1.08, hy + Math.sin(a2) * G.R * 1.08);
          c.stroke();
        }
        /* 찍힐 자리에 겹쳐 두는 망치 그림 — 무엇이 내려오는지 한눈에 */
        c.globalAlpha = .9;
        c.translate(hx, hy); c.rotate(ang);
        /* 자루 */
        c.strokeStyle = '#c08a4a'; c.lineWidth = 7 * S; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-G.R * 1.02, 0); c.lineTo(-6 * S, 0); c.stroke();
        c.strokeStyle = 'rgba(255,246,207,.55)'; c.lineWidth = 2.4 * S;
        c.beginPath(); c.moveTo(-G.R * 1.02, -1.6 * S); c.lineTo(-8 * S, -1.6 * S); c.stroke();
        /* 쇠머리 */
        const ghm = c.createLinearGradient(0, -24 * S, 0, 24 * S);
        ghm.addColorStop(0, '#f6fafd'); ghm.addColorStop(.45, '#b6c4d4'); ghm.addColorStop(1, '#5b6877');
        c.fillStyle = ghm;
        c.fillRect(-11 * S, -24 * S, 22 * S, 48 * S);
        c.globalAlpha = 1; c.strokeStyle = '#fff6cf'; c.lineWidth = 2 * S;
        c.strokeRect(-11 * S, -24 * S, 22 * S, 48 * S);
        c.restore();
        /* 글자는 원 «바깥 아래» 에 — 망치와 원 안의 적을 가리지 않게 */
        aimTag(c, B, hx, hy + G.R + 16 * S,
          '4타 · 망치 내려찍기' + (arcs.length > 1 ? ' · 갈래 ' + arcs.length : ''), '#ffd889', S);

      } else if (slam) {
        /* 4타 «주변 내려찍기» — 죠나단 «자신» 을 중심으로 한 원이 실제 맞는 범위다 (#10285)
           반경은 엔진의 vsJonSlamRadius 를 그대로 불러 계산한다 — 보이는 원 = 맞는 원 */
        const R = (typeof vsJonSlamRadius === 'function') ? vsJonSlamRadius(p, P, S)
                                                          : Math.max(96 * S, P.reach * S * .92);
        aimCircleArea(c, p.x, p.y, R, '#ffb03a', S, phase, true);
        c.save();
        /* 바닥 균열 — 발밑에서 사방으로 갈라질 자리 */
        c.globalAlpha = .8 - .25 * Math.sin(phase * 9);
        c.strokeStyle = '#ff7a3a'; c.lineWidth = 1.8 * S;
        for (let i = 0; i < 8; i++) {
          const a2 = i / 8 * TAU + .3;
          c.beginPath();
          c.moveTo(p.x + Math.cos(a2) * R * .45, p.y + Math.sin(a2) * R * .45);
          c.lineTo(p.x + Math.cos(a2) * R * 1.1, p.y + Math.sin(a2) * R * 1.1);
          c.stroke();
        }
        /* 중심 = 죠나단 — 원의 중심이 그라는 것을 한눈에 */
        c.globalAlpha = .95; c.fillStyle = '#ff7a3a';
        c.beginPath(); c.arc(p.x, p.y, 3.6 * S, 0, TAU); c.fill();
        c.restore();
        /* 글자는 원 «바깥 아래» 에 — 죠나단과 원 안의 적을 가리지 않게 */
        aimTag(c, B, p.x, p.y + R + 16 * S,
          '4타 · 주변 내려찍기' + (arcs.length > 1 ? ' · 갈래 ' + arcs.length : ''), '#ffb03a', S);
      } else {
        if (arcs.length > 1) {
          /* 갈래가 늘면 «부채꼴 여러 갈래» 로 그린다 — 어느 방향까지 닿는지 한눈에 (#9895) */
          const R = P.reach * S;
          for (const off of arcs) {
            const aa = ang + off;
            aimSector(c, p.x, p.y, R, aa, .17, off ? '#ffe9a8' : col, S, phase);
            /* 갈래 끝 표시 — 세 갈래가 각각 어디까지 닿는지 보이게 */
            if (off) {
              c.save();
              c.globalAlpha = .95; c.fillStyle = '#ffe9a8';
              c.beginPath(); c.arc(p.x + Math.cos(aa) * R, p.y + Math.sin(aa) * R, 3.4 * S, 0, TAU); c.fill();
              c.globalAlpha = .55; c.strokeStyle = '#ffe38a'; c.lineWidth = 1.6 * S;
              c.beginPath();
              c.moveTo(p.x + Math.cos(aa) * R * .3, p.y + Math.sin(aa) * R * .3);
              c.lineTo(p.x + Math.cos(aa) * R, p.y + Math.sin(aa) * R);
              c.stroke();
              c.restore();
            }
          }
          /* 갈래 전체를 묶는 바깥 호 */
          const spread = Math.abs(arcs[0]) + .17;
          c.save();
          c.globalAlpha = .55; c.strokeStyle = col; c.lineWidth = 2 * S;
          c.setLineDash([8 * S, 7 * S]);
          c.lineDashOffset = -phase * 40 * S;
          c.beginPath(); c.arc(p.x, p.y, R, ang - spread, ang + spread); c.stroke();
          c.setLineDash([]);
          c.globalAlpha = .5; c.fillStyle = col;
          c.beginPath(); c.moveTo(p.x, p.y);
          c.arc(p.x, p.y, R, ang - spread, ang + spread);
          c.closePath(); c.globalAlpha = .07; c.fill();
          c.restore();
        } else {
          drawAimCorridor(c, B, p, ang, start, len, halfW, col, S,
            { margin: 0, bounces: 0, phase: phase * 150, arrow: true });
        }
        aimTag(c, B, tagX, tagY,
          (step >= 4 ? '4타 막타 · 강제 날리기' : step + '타 / 4') + (arcs.length > 1 ? ' · 갈래 ' + arcs.length : ''),
          step >= 4 ? '#ffb03a' : '#ffe38a', S);
      }
    } else {
      const halfW = (cfg.r || 8) * S;
      const len = (cfg.speed || 760) * (cfg.life || 1.05) * S * rm;
      drawAimCorridor(c, B, p, ang, p.r + 6 * S, len, halfW, col, S,
        { margin: halfW, bounces: 0, phase: phase * 220, arrow: true });
    }
    c.restore();
    return;
  }

  const shapes = AIM_SKILL_SHAPE[p.char.id] || {};
  const awOn = isAwakened(p);
  let sh = shapes[slot] || (slot === 'ult'
    ? { t: 'dash', len: 528, tag: '비트다운 잡기' }
    : { t: 'capsule', len: slot === 's1' ? 270 : 240, halfW: 22 });
  /* 3번 자리 — 각성 전에는 그 캐릭터의 3번 스킬 판정, 각성 중에는 원래 궁극기.
     (예전에는 각성 전인데도 선라이트 벽튕김 돌진 궤적이 그려졌다) */
  if (slot === 'ult' && !awOn && p.char.s3) {
    sh = AIM_S3_SHAPE[p.char.id] || null;
    if (!sh) { c.restore(); return; }
  }
  /* 각성 중 1·2번 자리 — 실제 각성기(나뭇잎 내리꽂기 · 수중 파문 · 선도 웨이브 킥)의 판정 모양 */
  if (awOn && (slot === 's1' || slot === 's2')) {
    const key = slot === 's1' ? 'awS1' : 'awS2';
    if (shapes[key]) sh = shapes[key];
  }

  /* 빈 자리(3번 스킬이 없는 캐릭터의 각성 전 3번) — 틀린 궤적을 그리느니 아무것도 그리지 않는다 */
  if (!sh || sh.t === 'none') { c.restore(); return; }

  if (sh.t === 'hamondash' || sh.t === 'zeppult') {
    /* 죠나단 · 체페리 ULT — 벽튕김 돌진 궤적 (겹칩 없는 단일 리본)
       실제 돌진과 같은 방향(가까운 적에게 붙는 보정까지)으로 그려서,
       화면에서 적을 지나는 것처럼 보이는데 안 맞는 일이 없게 한다. */
    const snap = ultAimSnap(B, p, dv);
    const angU = Math.atan2(snap.y, snap.x);
    const len = ULT_DASH.sp * ULT_DASH.dur * S;
    const halfW = p.r * .92 + 22 * S;
    const glow = .55 + .45 * Math.sin(phase * 15);
    const colU = sh.t === 'zeppult' ? '#ffd23f' : '#ffe38a';
    const path = drawAimCorridor(c, B, p, angU, 0, len, halfW, colU, S,
      { margin: p.r, bounces: 4, phase: phase * 260, arrow: true, glow, alpha: 1 });
    if (path.bounces.length > 1) {
      /* 여러 번 튕기면 마지막 튕김 지점에 횟수 표시 */
      const bp = path.bounces[path.bounces.length - 1];
      aimTag(c, B, bp.x, bp.y - halfW * 1.6, '벽튕김 ×' + path.bounces.length, '#ffb03a', S);
    } else if (!path.bounces.length) {
      aimTag(c, B, p.x, p.y + p.r + 26 * S, sh.t === 'zeppult' ? '선라이트 옐로우 · 연격' : '선라이트 옐로우 · 돌진', '#ffe38a', S);
    }
  } else if (sh.t === 'scarletpunch') {
    /* 죠나단 S1 — 충전 단계별 스칼렛 오버드라이브 범위 */
    const stage = p.charge ? hamonStageOf(p.charge.t) : 1;
    const cfg = SCARLET_PUNCH.s[stage];
    const R = cfg.r * S;
    const col = stage >= 3 ? '#ff7a3a' : '#ff5a3a';
    aimSector(c, p.x, p.y, R, ang, cfg.half, col, S, phase);
    /* 주먹 자리의 진홍 파문 */
    c.save();
    const bx = p.x + Math.cos(ang) * R * .58, by = p.y + Math.sin(ang) * R * .58;
    c.globalAlpha = .5 + .16 * Math.sin(phase * 11);
    c.strokeStyle = '#ffb03a'; c.lineWidth = 3 * S;
    c.beginPath(); c.arc(bx, by, (20 + stage * 6) * S, 0, TAU); c.stroke();
    c.globalAlpha = .26;
    c.lineWidth = 2 * S;
    c.beginPath(); c.arc(bx, by, (36 + stage * 8) * S, 0, TAU); c.stroke();
    c.restore();
    aimTag(c, B, p.x + Math.cos(ang) * (R + 8 * S), p.y + Math.sin(ang) * (R + 8 * S),
      '스칼렛' + (stage > 1 ? ' ' + stage + '단' : '') + ' · R' + Math.round(cfg.r), '#ff8a5a', S);
  } else if (sh.t === 'dash') {
    const halfW = p.r * .92 + 22 * S;
    drawAimCorridor(c, B, p, ang, 0, sh.len * S, halfW, col, S,
      { margin: p.r, bounces: sh.bounces == null ? 2 : sh.bounces, phase: phase * 260, arrow: true });
    if (sh.tag) aimTag(c, B, p.x, p.y + p.r + 26 * S, sh.tag, col, S);
  } else if (sh.t === 'capsule') {
    drawAimCorridor(c, B, p, ang, 0, sh.len * S, sh.halfW * S, col, S,
      { margin: 0, bounces: sh.bounces || 0, phase: phase * 240, arrow: true });
  } else if (sh.t === 'sendo') {
    /* 죠나단 · 각성 전 3번 '선도 파문 오버 드라이브' — 0.35초 “팡!!” 판정 그대로.
       중심은 주먹이 나간 뒤의 앞쪽 지점(jonS3AimCenter), 반지름 170 · 앞 132° 부채꼴.
       반지름·각도·중심을 엔진의 JON_S3 에서 읽으므로 표시와 판정이 어긋나지 않는다.
       (각성 후 3번 = 선라이트 옐로우 오버드라이브는 위 hamondash 영역에서
        벽튕김 돌진 궤적을 그대로 그린다) */
    const R = JON_S3.radius * S, half = JON_S3.half;
    const ctr = jonS3AimCenter(p, ang);
    const gold = '#ffe38a', gold2 = '#ffb03a';
    const pulse = .5 + .5 * Math.sin(phase * 11);
    c.save();
    /* 주먹이 나가는 짧은 통로 — 몸에서 충격파 중심까지 (클립의 주먹 돌출) */
    c.globalAlpha = .2; c.fillStyle = gold;
    c.beginPath();
    c.moveTo(p.x + Math.cos(ang - .3) * p.r * .62, p.y + Math.sin(ang - .3) * p.r * .62);
    c.lineTo(ctr.x + Math.cos(ang - .3) * p.r * .36, ctr.y + Math.sin(ang - .3) * p.r * .36);
    c.lineTo(ctr.x + Math.cos(ang + .3) * p.r * .36, ctr.y + Math.sin(ang + .3) * p.r * .36);
    c.lineTo(p.x + Math.cos(ang + .3) * p.r * .62, p.y + Math.sin(ang + .3) * p.r * .62);
    c.closePath(); c.fill();
    /* 실제 판정 부채꼴 — 중심에서 R, 앞 132°. 이 밖은 맞지 않는다 */
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(ctr.x, ctr.y, R * .06, ctr.x, ctr.y, R);
    g.addColorStop(0, 'rgba(255,246,207,.34)');
    g.addColorStop(.45, 'rgba(255,214,90,.20)');
    g.addColorStop(.82, 'rgba(255,176,58,.12)');
    g.addColorStop(1, 'rgba(255,210,63,0)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(ctr.x, ctr.y);
    c.arc(ctr.x, ctr.y, R, ang - half, ang + half);
    c.closePath(); c.fill();
    c.globalCompositeOperation = 'source-over';
    /* 두 갈래 경계선 — 판정이 여기서 끊긴다 */
    c.globalAlpha = .55; c.strokeStyle = gold2; c.lineWidth = 1.8 * S;
    c.setLineDash([9 * S, 7 * S]); c.lineDashOffset = -phase * 34 * S;
    [-1, 1].forEach(k => {
      const a2 = ang + k * half;
      c.beginPath();
      c.moveTo(ctr.x + Math.cos(a2) * p.r * .45, ctr.y + Math.sin(a2) * p.r * .45);
      c.lineTo(ctr.x + Math.cos(a2) * R, ctr.y + Math.sin(a2) * R); c.stroke();
    });
    c.setLineDash([]);
    /* 바깥 충격파 호 — 지금 터지면 여기까지 덮친다 */
    c.globalAlpha = .35 + .25 * pulse;
    c.strokeStyle = gold2; c.lineWidth = 9 * S; c.lineCap = 'round';
    c.beginPath(); c.arc(ctr.x, ctr.y, R - 4 * S, ang - half + .04, ang + half - .04); c.stroke();
    c.globalAlpha = .8 + .2 * pulse;
    c.strokeStyle = '#fff6cf'; c.lineWidth = 3.4 * S;
    c.shadowColor = gold; c.shadowBlur = (12 + 10 * pulse) * S;
    c.beginPath(); c.arc(ctr.x, ctr.y, R - 2 * S, ang - half + .04, ang + half - .04); c.stroke();
    c.shadowBlur = 0;
    /* 안쪽에서 도는 파문 고리 */
    c.globalAlpha = .55; c.strokeStyle = gold; c.lineWidth = 2 * S;
    c.setLineDash([7 * S, 9 * S]); c.lineDashOffset = phase * 70 * S;
    c.beginPath(); c.arc(ctr.x, ctr.y, R * .62, ang - half * .92, ang + half * .92); c.stroke();
    c.setLineDash([]);
    /* 주먹·충격파 중심 */
    c.globalAlpha = .95; c.strokeStyle = '#fffdf5'; c.lineWidth = 3 * S;
    c.shadowColor = gold; c.shadowBlur = 12 * S;
    c.beginPath(); c.arc(ctr.x, ctr.y, p.r * .52, 0, TAU); c.stroke();
    c.shadowBlur = 0;
    c.globalAlpha = .4; c.strokeStyle = gold; c.lineWidth = 1.8 * S;
    c.beginPath(); c.arc(ctr.x, ctr.y, p.r * .86, 0, TAU); c.stroke();
    c.restore();
    aimTag(c, B, ctr.x + Math.cos(ang) * (R + 14 * S), ctr.y + Math.sin(ang) * (R + 14 * S),
      '선도파문 · R' + Math.round(JON_S3.radius) + ' · 벽꿍', gold, S);
  } else if (sh.t === 'rushcircle') {
    /* 디오 · 각성 전 3번 «WRYYYY!» — 디오를 중심으로 한 360° 원 (사용자 요청 #4793).
       사용자가 보낸 화면(디오를 감싼 흰 원) 그대로, 반경은 엔진의 DIO_S3.radius.
       이 원 밖으로 나가면 맞지 않고, 안에 있으면 스무 번 다 맞는다(넉백 0). */
    const R = DIO_S3.radius * S;
    const vi = '#c77bff', hot = '#ffd7f0', red = '#ff2e5b';
    const pulse = .5 + .5 * Math.sin(phase * 12);
    c.save();
    /* 영역 안쪽 — 옅은 보랏빛 물들 */
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(p.x, p.y, R * .04, p.x, p.y, R);
    g.addColorStop(0, 'rgba(233,200,255,.22)');
    g.addColorStop(.55, 'rgba(178,89,255,.14)');
    g.addColorStop(.9, 'rgba(255,46,91,.10)');
    g.addColorStop(1, 'rgba(255,46,91,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(p.x, p.y, R, 0, TAU); c.fill();
    c.globalCompositeOperation = 'source-over';
    /* 원 안을 비스듬히 가로지르는 참격 미리보기 */
    c.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a2 = (i / 6) * Math.PI + .18 + (phase * .1);
      const ph = (phase * 2.2 + i * .31) % 1;
      const L = R * (1.5 + .35 * Math.sin(i * 2.1));
      const ox = Math.cos(a2 + 1.57) * R * (ph - .5) * .7, oy = Math.sin(a2 + 1.57) * R * (ph - .5) * .7;
      c.globalAlpha = .16 + .30 * Math.sin(Math.PI * ph);
      c.strokeStyle = i % 3 === 0 ? '#fff' : i % 3 === 1 ? red : vi;
      c.lineWidth = (1.6 + (i % 3) * .9) * S;
      c.beginPath();
      c.moveTo(p.x + ox - Math.cos(a2) * L * .5, p.y + oy - Math.sin(a2) * L * .5);
      c.lineTo(p.x + ox + Math.cos(a2) * L * .5, p.y + oy + Math.sin(a2) * L * .5);
      c.stroke();
    }
    c.lineCap = 'butt';
    /* 원 테두리 — 사용자가 보낸 화면처럼 굵은 흰 고리 + 안쪽 보랏빛 */
    c.globalAlpha = .30 + .18 * pulse;
    c.strokeStyle = red; c.lineWidth = 10 * S;
    c.beginPath(); c.arc(p.x, p.y, R, 0, TAU); c.stroke();
    c.globalAlpha = .92 + .08 * pulse;
    c.strokeStyle = '#fffdf5'; c.lineWidth = 3.4 * S;
    c.shadowColor = vi; c.shadowBlur = (14 + 12 * pulse) * S;
    c.beginPath(); c.arc(p.x, p.y, R, 0, TAU); c.stroke();
    c.shadowBlur = 0;
    /* 테두리를 도는 짧은 눈금 — 영역이 살아 있다는 느낌 */
    c.globalAlpha = .55; c.strokeStyle = hot; c.lineWidth = 2 * S;
    const spin = phase * 1.4;
    for (let i = 0; i < 12; i++) {
      const a2 = spin + i / 12 * TAU;
      c.beginPath();
      c.moveTo(p.x + Math.cos(a2) * (R - 7 * S), p.y + Math.sin(a2) * (R - 7 * S));
      c.lineTo(p.x + Math.cos(a2) * (R - 1.5 * S), p.y + Math.sin(a2) * (R - 1.5 * S));
      c.stroke();
    }
    /* 드래그 방향 화살 — 어느 쪽을 보고 눌러도 범위는 원 그대로라는 표시 */
    c.globalAlpha = .7; c.fillStyle = hot;
    const ax = p.x + Math.cos(ang) * (R + 12 * S), ay = p.y + Math.sin(ang) * (R + 12 * S);
    c.beginPath();
    c.moveTo(ax + Math.cos(ang) * 8 * S, ay + Math.sin(ang) * 8 * S);
    c.lineTo(ax + Math.cos(ang + 2.5) * 8 * S, ay + Math.sin(ang + 2.5) * 8 * S);
    c.lineTo(ax + Math.cos(ang - 2.5) * 8 * S, ay + Math.sin(ang - 2.5) * 8 * S);
    c.closePath(); c.fill();
    /* 디오 몸의 중심 고리 */
    c.globalAlpha = .9; c.strokeStyle = '#fffdf5'; c.lineWidth = 2.6 * S;
    c.beginPath(); c.arc(p.x, p.y, p.r * .86, 0, TAU); c.stroke();
    c.restore();
    aimTag(c, B, p.x, p.y - R - 13 * S,
      'WRYYYY · 반경 ' + Math.round(DIO_S3.radius) + ' · ' + DIO_S3.hits + '연타 · 넉백 없음', vi, S);
  } else if (sh.t === 'zapsector') {
    /* 체페리 · 각성 전 3번 '선라이트 옐로우 오버 드라이브' — 근거리 방전 판정 그대로.
       (각성 후 3번은 원래 궁극기 — 벽튕김 돌진 궤적을 그린다) */
    drawZepS3Aim(c, B, p, ang, S, phase, false, 1,
      '선라이트 · R' + Math.round(ZEP_S3.radius) + ' · 맞으면 감전');
  } else if (sh.t === 'zepcutter') {
    /* 체페리 S1 파문 커터 — 칼날은 조준에 보이는 세 갈래 선을 그대로 쓴다.
       1번선 −.18 · 2번선 0 · 3번선 +.18 (앞 세 번은 1 → 2 → 3번선으로 한 자루씩,
       마지막 "파우!"는 세 선에서 한꺼번에).
       예전처럼 여러 번 튕기는 리본 세 개를 겹치면 화면이 거미줄이 되므로,
       세 선 모두 벽에 닿는 데까지만 곧게 그리고(반사 궤적은 그리지 않는다),
       가운데 선을 가장 밝게 둔다. */
    const halfW = sh.halfW * S, len = (sh.len || 1254) * S, fan = sh.fan || .18;
    [-1, 0, 1].forEach(kk => {
      drawAimCorridor(c, B, p, ang + kk * fan, p.r * .8, len, halfW, col, S,
        { margin: halfW * .6, bounces: 0, phase: phase * 240, arrow: true,
          alpha: kk === 0 ? 1 : .68 });
    });
    aimTag(c, B, p.x, p.y + p.r + 26 * S, '칼날 1·1·1·3', col, S);
  } else if (sh.t === 'fan') {
    const n = sh.n || 3, spread = sh.spread || 0, mid = (n - 1) / 2;
    for (let i = 0; i < n; i++) {
      const a2 = ang + (i - mid) * spread;
      const alpha = (n > 3 && i !== mid) ? .6 : 1;
      drawAimCorridor(c, B, p, a2, p.r * .8, sh.len * S, sh.halfW * S, col, S,
        { margin: sh.halfW * S * .6, bounces: sh.bounces || 0, phase: phase * 240, arrow: true, alpha });
    }
  } else if (sh.t === 'leafslam') {
    /* 각성 1번 «나뭇잎 파문 내리꽂기» — 사거리 안에서 상대를 따라붙어 덮치는 판정.
       몸 둘레 사거리 원 + 지금 노려지는 상대의 내리꽂기 착탄 자리를 함께 그린다. */
    const R = LEAF_S1.radius * S;
    const gcol = '#a8f06a';
    /* 짧은 사거리 표시 — 몸에서 상대를 따라붙는 거리 */
    c.save();
    c.globalAlpha = .10 + .04 * Math.sin(phase * 6);
    const grad = c.createRadialGradient(p.x, p.y, p.r, p.x, p.y, R * .55);
    grad.addColorStop(0, 'rgba(168,240,106,.30)');
    grad.addColorStop(1, 'rgba(168,240,106,0)');
    c.fillStyle = grad;
    c.beginPath(); c.arc(p.x, p.y, R * .55, 0, TAU); c.fill();
    c.restore();
    const tg = (typeof nearestEnemy === 'function') ? nearestEnemy(B, p, 2600 * S) : null;
    if (tg) {
      const rr = Math.max(40 * S, tg.r * 5.2);
      c.save();
      c.globalAlpha = .85; c.strokeStyle = '#c9f7a2'; c.lineWidth = 2.2 * S;
      c.setLineDash([9 * S, 7 * S]); c.lineDashOffset = phase * 34 * S;
      c.beginPath(); c.ellipse(tg.x, tg.y, rr, rr * .58, 0, 0, TAU); c.stroke();
      c.globalAlpha = .16; c.fillStyle = gcol;
      c.beginPath(); c.ellipse(tg.x, tg.y, rr, rr * .58, 0, 0, TAU); c.fill();
      c.restore();
      /* 몸 → 상대 : 따라붙는 사거리 표시 */
      c.save(); c.globalAlpha = .5; c.strokeStyle = gcol; c.lineWidth = 1.6 * S;
      c.setLineDash([6 * S, 8 * S]); c.lineDashOffset = -phase * 26 * S;
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(tg.x, tg.y); c.stroke();
      c.restore();
      aimTag(c, B, tg.x, tg.y - tg.r - 30 * S, '나뭇잎 내리꽂기 · 이 상대 위로', '#c9f7a2', S);
    } else {
      aimTag(c, B, p.x, p.y + p.r + 26 * S, '나뭇잎 내리꽂기 · 사거리 ' + Math.round(LEAF_S1.radius), '#c9f7a2', S);
    }
  } else if (sh.t === 'waterwave') {
    /* 각성 2번 «터쿼이즈 블루 오버 드라이브» — 물이 아레나를 채운 뒤
       앞 1.35rad · 사거리 210 부채꼴로 물결이 상대를 쓸고 지나간다. */
    const R = JONAWS2.radius * S;
    const bx = B.bounds, wcol = '#8ff3ff';
    c.save();
    c.globalAlpha = .07 + .03 * Math.sin(phase * 5);
    c.fillStyle = wcol; c.fillRect(bx.x, bx.y, bx.w, bx.h);
    c.restore();
    aimSector(c, p.x, p.y, R, ang, 1.35, wcol, S, phase);
    /* 물이 차오르는 표시 — 아레나 바닥 높이 */
    c.save();
    c.globalAlpha = .5; c.strokeStyle = '#d8fffb'; c.lineWidth = 1.6 * S;
    c.setLineDash([10 * S, 8 * S]); c.lineDashOffset = -phase * 30 * S;
    c.beginPath(); c.moveTo(bx.x + 4 * S, bx.y + bx.h - 3 * S); c.lineTo(bx.x + bx.w - 4 * S, bx.y + bx.h - 3 * S); c.stroke();
    c.restore();
    aimTag(c, B, p.x, p.y + p.r + 26 * S, '터쿼이즈 파문 · 물결 사거리 ' + Math.round(JONAWS2.radius), wcol, S);
  } else if (sh.t === 'kickblink') {
    /* 각성 2번 «선도 웨이브 킥» — 상대 앞으로 블링크해 들어가 발차기(사거리 250). */
    const R = ZEP_AWS2.radius * S;
    const tg = (typeof nearestEnemy === 'function') ? nearestEnemy(B, p, 2200 * S) : null;
    const kcol = '#ffe38a';
    /* 블링크해서 상대 앞에 선 뒤의 발차기 사거리 — 상대 자리에 옅게 그린다 */
    {
      const cx0 = tg ? tg.x : p.x, cy0 = tg ? tg.y : p.y, rr0 = R * (tg ? .9 : 1);
      c.save();
      c.globalAlpha = .08 + .03 * Math.sin(phase * 7);
      c.fillStyle = kcol;
      c.beginPath(); c.arc(cx0, cy0, rr0, 0, TAU); c.fill();
      c.globalAlpha = .62; c.strokeStyle = kcol; c.lineWidth = 2 * S;
      c.setLineDash([12 * S, 9 * S]); c.lineDashOffset = -phase * 36 * S;
      c.beginPath(); c.arc(cx0, cy0, rr0, 0, TAU); c.stroke();
      c.restore();
    }
    if (tg) {
      c.save();
      c.globalAlpha = .8; c.strokeStyle = kcol; c.lineWidth = 2 * S;
      c.setLineDash([8 * S, 8 * S]); c.lineDashOffset = -phase * 30 * S;
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(tg.x, tg.y); c.stroke();
      c.globalAlpha = .9;
      c.beginPath(); c.arc(tg.x, tg.y, tg.r + 16 * S, 0, TAU); c.stroke();
      c.restore();
      aimTag(c, B, tg.x, tg.y - tg.r - 30 * S, '블링크 후 발차기', '#ffe38a', S);
    } else {
      aimTag(c, B, p.x, p.y + p.r + 26 * S, '선도 웨이브 킥 · 사거리 ' + Math.round(ZEP_AWS2.radius), kcol, S);
    }
  } else if (sh.t === 'sector') {
    aimSector(c, p.x, p.y, sh.r * S, ang, sh.half, col, S, phase);
    aimTag(c, B, p.x, p.y + p.r + 26 * S, '180° 베기 · 탄 쳐내기', '#ffe38a', S);
  } else if (sh.t === 'icecircle') {
    /* 각성 1번 «기화냉동법» — 상대가 얼어붙는 자리에 내려앉는 냉기 범위.
       실제 판정과 같은 반경(DIO_AWS1.radius)을 상대 자리에 그린다. */
    const R = sh.r * S;
    const tg = (typeof nearestEnemy === 'function') ? nearestEnemy(B, p, 2600 * S) : null;
    const cx = tg ? tg.x : p.x, cy = tg ? tg.y : p.y;
    c.save();
    c.globalAlpha = .10 + .035 * Math.sin(phase * 6);
    const ig = c.createRadialGradient(cx, cy, R * .2, cx, cy, R);
    ig.addColorStop(0, 'rgba(143,216,255,.06)');
    ig.addColorStop(.7, 'rgba(150,226,255,.14)');
    ig.addColorStop(1, 'rgba(195,242,255,.34)');
    c.fillStyle = ig;
    c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
    c.globalAlpha = .85; c.strokeStyle = '#bdeaff'; c.lineWidth = 2 * S;
    c.setLineDash([12 * S, 9 * S]); c.lineDashOffset = -phase * 34 * S;
    c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
    c.restore();
    if (tg) {
      c.save(); c.globalAlpha = .42; c.strokeStyle = '#8fd8ff'; c.lineWidth = 1.5 * S;
      c.setLineDash([6 * S, 8 * S]); c.lineDashOffset = -phase * 26 * S;
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(tg.x, tg.y); c.stroke();
      c.restore();
      aimTag(c, B, tg.x, tg.y - tg.r - 30 * S, '기화냉동법 · R' + Math.round(sh.r), '#8fd8ff', S);
    } else {
      aimTag(c, B, p.x, p.y + p.r + 26 * S, '기화냉동법 · R' + Math.round(sh.r), '#8fd8ff', S);
    }
  } else if (sh.t === 'circle') {
    aimCircleArea(c, p.x, p.y, sh.r * S, col, S, phase);
    if (sh.tag) aimTag(c, B, p.x, p.y + p.r + 26 * S, sh.tag, col, S);
  } else if (sh.t === 'sweep') {
    /* 2번 «공열안자경»(각성 전 기본판 · 각성 중 초·공열안자경) — 조준 방향을 중심으로 좌우로 «윙~» 쓸고 지나가는 광선.
       실제 판정(사거리 540 · 좌우 ±0.78rad)을 부채꼴로 보여 주고, 가운데에 지금 나갈 두 줄기를 표시한다. */
    const len = sh.len * S, sweep = sh.sweep || .78;
    c.save();
    c.globalAlpha = .085 + .03 * Math.sin(phase * 7);
    const g = c.createRadialGradient(p.x, p.y, p.r, p.x, p.y, len);
    g.addColorStop(0, 'rgba(255,74,36,.55)');
    g.addColorStop(.6, 'rgba(196,0,14,.28)');
    g.addColorStop(1, 'rgba(90,0,6,0)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(p.x, p.y);
    c.arc(p.x, p.y, len * .98, ang - sweep, ang + sweep);
    c.closePath(); c.fill();
    c.globalAlpha = .5;
    c.strokeStyle = '#ff4a24'; c.lineWidth = 1.6 * S;
    c.setLineDash([12 * S, 10 * S]); c.lineDashOffset = -phase * 40 * S;
    c.beginPath(); c.arc(p.x, p.y, len * .98, ang - sweep, ang + sweep); c.stroke();
    c.setLineDash([]);
    c.restore();
    /* 지금 조준 방향의 두 줄기 */
    drawAimCorridor(c, B, p, ang, p.r * .55, len, sh.halfW * S, '#ff2a12', S,
      { margin: 0, bounces: 0, phase: phase * 260, arrow: true });
    aimTag(c, B, p.x, p.y + p.r + 26 * S, '좌우로 윙~ · ' + (DIO_S2_BEAM.dur).toFixed(1) + '초', '#ff6a3c', S);
  } else if (sh.t === 'scarlet') {
    aimScarletArea(c, p.x, p.y, sh.r * S, S, phase);
    aimTag(c, B, p.x, p.y + p.r + 26 * S, '스칼렛 결계 · 4초', '#ffb03a', S);
  } else if (sh.t === 'self') {
    aimSelfRing(c, p.x, p.y, sh.r * S, col, S, phase);
  }

  c.restore();
}

/* 파문 전류 연결 — 체페리와 감전된 적 사이를 잇는 황금빛 번개.
   사용자가 보낸 그림처럼 가늘고 밝은 금빛 선이 사방으로 갈라지며 타고,
   둘이 아무리 멀어져도 끊기지 않고 매 프레임 새로 흔들린다. */
function zepBolt(c, x0, y0, x1, y1, amp, col, w, alpha) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  const seg = Math.max(5, Math.min(14, Math.round(L / 38)));
  const step = L / seg;
  let px = 0;
  c.beginPath();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    let j = 0;
    if (i > 0 && i < seg) {
      px = -px * .45 + rnd(-1, 1) * step * .55;          // 뾰족뾰족 꺾이는 번개
      j = px;
    }
    const x = x0 + dx * t + nx * j, y = y0 + dy * t + ny * j;
    if (i) c.lineTo(x, y); else c.moveTo(x, y);
  }
  c.globalAlpha = alpha;
  c.lineWidth = w;
  c.strokeStyle = col;
  c.stroke();
}

function drawZepTethers(c, B) {
  const S = GS.S;
  for (const b of B.balls) {
    const tt = b.zepTether;
    if (!tt) continue;
    const t = tt.tgt;
    if (!t || t.dead) continue;
    const fade = Math.min(1, tt.t / .4);
    const ang = Math.atan2(t.y - b.y, t.x - b.x);
    const x0 = b.x + Math.cos(ang) * b.r * .95, y0 = b.y + Math.sin(ang) * b.r * .95;
    const x1 = t.x - Math.cos(ang) * t.r * .9, y1 = t.y - Math.sin(ang) * t.r * .9;
    const L = Math.hypot(x1 - x0, y1 - y0);
    const amp = Math.max(12 * S, Math.min(L * .2, 46 * S));
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    /* 양 끝이 맞부딪는 자리의 빛무리 — 그림 속 손등의 발광 */
    for (const [ex, ey, er] of [[x0, y0, b.r * 1.5], [x1, y1, t.r * 1.5]]) {
      const gg = c.createRadialGradient(ex, ey, 0, ex, ey, er);
      gg.addColorStop(0, 'rgba(255,255,240,.85)');
      gg.addColorStop(.32, 'rgba(255,214,90,.5)');
      gg.addColorStop(1, 'rgba(255,176,58,0)');
      c.globalAlpha = .9 * fade; c.fillStyle = gg;
      c.beginPath(); c.arc(ex, ey, er, 0, TAU); c.fill();
    }
    /* 바깥으로 번지는 금빛 기운 */
    c.shadowColor = '#ffd23f'; c.shadowBlur = 22 * S;
    zepBolt(c, x0, y0, x1, y1, amp * 1.2, '#ffb03a', 9 * S, .20 * fade);
    /* 굵은 황금 줄기 */
    c.shadowColor = '#ffe38a'; c.shadowBlur = 16 * S;
    zepBolt(c, x0, y0, x1, y1, amp * .9, '#ffd23f', 4.6 * S, .9 * fade);
    /* 하얀 심 — 네 가닥이 서로 엇갈리며 탄다 */
    for (let i = 0; i < 4; i++) {
      zepBolt(c, x0, y0, x1, y1, amp * (.7 + i * .28),
        i % 2 ? '#fff6cf' : '#ffffff', (i ? 1.6 : 2.8) * S, (i ? .7 : 1) * fade);
    }
    /* 중간에서 갈라져 나가는 잔가지 */
    for (let i = 0; i < 5; i++) {
      const t0 = .14 + i * .18 + rnd(-.05, .05);
      const mx = x0 + (x1 - x0) * t0, my = y0 + (y1 - y0) * t0;
      const aa = ang + (i % 2 ? 1 : -1) * rnd(.45, 1.25);
      const len = (28 + rnd(0, 46)) * S;
      c.shadowColor = '#ffd23f'; c.shadowBlur = 10 * S;
      zepBolt(c, mx, my, mx + Math.cos(aa) * len, my + Math.sin(aa) * len, 9 * S, i % 2 ? '#fff6cf' : '#ffe38a', 1.7 * S, .7 * fade);
    }
    c.shadowBlur = 0;
    /* 튀는 불티 — 그림 속 하얀 입자들 */
    for (let i = 0; i < 11; i++) {
      const t0 = rnd(.06, .94), off = rnd(-1, 1) * amp * 1.7;
      const px = x0 + (x1 - x0) * t0 - Math.sin(ang) * off;
      const py = y0 + (y1 - y0) * t0 + Math.cos(ang) * off;
      const sz = rnd(1.1, 3) * S;
      c.globalAlpha = (.5 + .5 * Math.sin(B.t * 26 + i)) * fade;
      c.fillStyle = i % 3 ? '#fff6cf' : '#fff';
      c.beginPath(); c.arc(px, py, sz, 0, TAU); c.fill();
    }
    /* 양 끝의 파문 고리 */
    c.globalAlpha = .85 * fade; c.strokeStyle = '#fff6cf'; c.lineWidth = 2.2 * S;
    c.beginPath(); c.arc(x0, y0, b.r * .34 + Math.sin(B.t * 18) * 1.5 * S, 0, TAU); c.stroke();
    c.globalAlpha = .9 * fade; c.strokeStyle = '#ffe38a';
    c.beginPath(); c.arc(x1, y1, t.r * .36 + Math.sin(B.t * 22 + 1) * 1.8 * S, 0, TAU); c.stroke();
    c.globalAlpha = 1;
    c.restore();
  }
}

/* 얼어붙은 탄환 — 그 자리에 멈춘 채 하늘색 얼음에 갇혀 있다 */
function drawFrozenProj(c, p, S) {
  const t = GS.B ? GS.B.now : 0;
  const r = p.r * 1.95;
  c.save();
  c.translate(p.x, p.y);
  /* 얼음 덩어리 */
  c.globalAlpha = .95;
  c.shadowColor = '#8fe4ff'; c.shadowBlur = 14 * S;
  c.fillStyle = 'rgba(120,205,255,.52)';
  c.strokeStyle = 'rgba(224,248,255,1)';
  c.lineWidth = 1.9 * S;
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + .22, rr = r * (i % 2 ? 1 : .8);
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i) c.lineTo(x, y); else c.moveTo(x, y);
  }
  c.closePath(); c.fill(); c.stroke();
  /* 얼음 속에 갇힌 탄환 실루엣 */
  c.globalAlpha = .55;
  c.fillStyle = p.color;
  c.beginPath(); c.arc(0, 0, p.r * .82, 0, TAU); c.fill();
  /* 결정 가시 */
  c.globalAlpha = .8;
  c.strokeStyle = '#dff6ff';
  c.lineWidth = 1.1 * S;
  for (let i = 0; i < 3; i++) {
    const a = t * .7 + i * TAU / 3;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3); c.stroke();
  }
  c.restore();
}

/* 기화냉동법 냉기 결장 — 남아 있는 1.1초 동안 옅은 얼음 원과 눈결정 테두리 */
function drawIceFields(c, B) {
  const list = B.iceFields;
  if (!list || !list.length) return;
  const S = GS.S, t = B.now;
  for (const f of list) {
    const a = Math.min(1, f.t / .5) * .55;
    if (a <= .02) continue;
    c.save();
    const g = c.createRadialGradient(f.x, f.y, f.r * .15, f.x, f.y, f.r);
    g.addColorStop(0, 'rgba(120,206,255,.05)');
    g.addColorStop(.72, 'rgba(150,226,255,.12)');
    g.addColorStop(1, 'rgba(180,238,255,.30)');
    c.globalAlpha = a;
    c.fillStyle = g;
    c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.fill();
    /* 육각 눈결정 테두리 — 넓어진 냉기 범위의 가장자리 */
    c.globalAlpha = Math.min(1, a * 2.2);
    c.strokeStyle = 'rgba(205,243,255,.9)';
    c.lineWidth = 2.2 * S;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = t * .35 + i / 6 * TAU;
      const x = f.x + Math.cos(ang) * f.r, y = f.y + Math.sin(ang) * f.r;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
    c.closePath(); c.stroke();
    /* 테두리에 붙은 작은 눈결정 */
    c.globalAlpha = Math.min(1, a * 1.4);
    c.strokeStyle = 'rgba(224,248,255,.9)';
    c.lineWidth = 1.1 * S;
    for (let i = 0; i < 6; i++) {
      const ang = -t * .5 + i / 6 * TAU;
      const x = f.x + Math.cos(ang) * f.r, y = f.y + Math.sin(ang) * f.r;
      for (let k = 0; k < 3; k++) {
        const a2 = ang + k / 3 * TAU + .5;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a2) * 5.5 * S, y + Math.sin(a2) * 5.5 * S); c.stroke();
      }
    }
    c.restore();
  }
  c.globalAlpha = 1;
}

/* ============================================================
   스피드왜건 각성 2번 «재단 보급 투하» — 조준 (#6840 → #6978)
   각성 2번 버튼을 누르고 끄는 동안 아레나 위 투하 지점에 표적 원과
   «상자가 쏟아질 넓은 범위»를 그린다.
   ============================================================ */
function drawSwBoxAim(c, B) {
  if (!SWB_AIM.on) return;
  const p = B.player;
  if (!p || p.dead || B.bd || !B.started) return;
  if (p.char.id !== 'speedwagon' || !isAwakened(p)) return;
  const S = GS.S, bx = B.bounds;
  const R = SW_BOX.r * S, SPREAD = SW_BOX.spread * S;
  const pt = swBoxAimPoint(B, p);
  const col = pt.far ? '#8fd4ff' : '#ffcf8a';
  c.save();
  c.beginPath(); c.rect(bx.x, bx.y, bx.w, bx.h); c.clip();
  /* 상자가 쏟아질 넓은 범위 — 이 원 안이 난장판이 된다 */
  c.globalAlpha = .13;
  const sg = c.createRadialGradient(pt.x, pt.y, R * .2, pt.x, pt.y, SPREAD);
  sg.addColorStop(0, 'rgba(255,150,70,.75)');
  sg.addColorStop(1, 'rgba(255,150,70,0)');
  c.fillStyle = sg;
  c.beginPath(); c.arc(pt.x, pt.y, SPREAD, 0, TAU); c.fill();
  c.globalAlpha = .7;
  c.strokeStyle = col;
  c.lineWidth = 2 * S;
  c.setLineDash([4 * S, 10 * S]);
  c.lineDashOffset = -B.t * 30 * S;
  c.beginPath(); c.arc(pt.x, pt.y, SPREAD, 0, TAU); c.stroke();
  c.setLineDash([]);
  /* 상자 하나의 착지 피해 범위 */
  c.globalAlpha = .16;
  const rg = c.createRadialGradient(pt.x, pt.y, R * .1, pt.x, pt.y, R);
  rg.addColorStop(0, 'rgba(255,120,80,.7)');
  rg.addColorStop(1, 'rgba(255,120,80,0)');
  c.fillStyle = rg;
  c.beginPath(); c.arc(pt.x, pt.y, R, 0, TAU); c.fill();
  c.globalAlpha = .8;
  c.strokeStyle = col;
  c.lineWidth = 2 * S;
  c.setLineDash([10 * S, 8 * S]);
  c.lineDashOffset = -B.t * 40 * S;
  c.beginPath(); c.arc(pt.x, pt.y, R, 0, TAU); c.stroke();
  c.setLineDash([]);
  /* 표적 원 — 십자선 */
  c.globalAlpha = .95;
  c.strokeStyle = col;
  c.lineWidth = 2.6 * S;
  c.beginPath(); c.arc(pt.x, pt.y, R * .3, 0, TAU); c.stroke();
  c.beginPath();
  c.moveTo(pt.x - R * .46, pt.y); c.lineTo(pt.x - R * .16, pt.y);
  c.moveTo(pt.x + R * .16, pt.y); c.lineTo(pt.x + R * .46, pt.y);
  c.moveTo(pt.x, pt.y - R * .46); c.lineTo(pt.x, pt.y - R * .16);
  c.moveTo(pt.x, pt.y + R * .16); c.lineTo(pt.x, pt.y + R * .46);
  c.stroke();
  /* 스피드왜건 → 투하 지점 */
  c.globalAlpha = .6;
  c.lineWidth = 2 * S;
  c.setLineDash([6 * S, 7 * S]);
  c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(pt.x, pt.y); c.stroke();
  c.setLineDash([]);
  c.globalAlpha = 1;
  aimTag(c, B, pt.x, pt.y - R - 12 * S, pt.far ? '아레나 끝' : '여기에 상자 24개', col, S);
  if (!SWB_AIM.drag) aimTag(c, B, p.x, p.y - p.r - 30 * S, '끌어서 자리 지정 · 떼면 폭격', '#ffe9a8', S);
  c.restore();
  c.globalAlpha = 1;
}

/* ============================================================
   스피드왜건 각성 2번 «재단 보급 투하» — 바닥 (그림자 · 착지 원) (#6840)
   공보다 먼저 그려 바닥에 깔리게 한다.
   ============================================================ */
function drawSwBoxGround(c, B) {
  const list = B.swBoxes;
  if (!list || !list.length) return;
  const S = GS.S, w = SW_BOX.w * S, R = SW_BOX.r * S;
  for (const f of list) {
    if (f.delay > 0) continue;                 /* 아직 하늘에서 출발도 안 한 상자 */
    const pose = f.land ? null : swBoxPose(B, f);
    /* 떨어지는 동안 점점 진해지고 커지는 그림자 */
    const gk = f.land ? 1 : (.3 + .7 * pose.drop);
    c.save();
    c.globalAlpha = .5 * gk;
    c.fillStyle = 'rgba(0,0,0,.8)';
    c.beginPath(); c.ellipse(f.x, f.y, w * .5 * gk, w * .2 * gk, 0, 0, TAU); c.fill();
    if (!f.land && pose.p > .45) {
      /* 경고 링 — 상자 하나의 착지 반경, 가까워질수록 좁혀 온다
         (떨어지기 시작한 직후에는 그림자만 — 24개 링이 한꺼번에 깔리면 바닥이 시끄럽다) */
      c.globalAlpha = .16;
      c.strokeStyle = 'rgba(255,130,80,.95)';
      c.lineWidth = 1.6 * S;
      c.beginPath(); c.arc(f.x, f.y, R, 0, TAU); c.stroke();
      c.globalAlpha = .5 + .25 * Math.sin(B.t * 13 + (f.seed % 7));
      c.strokeStyle = 'rgba(255,240,200,.95)';
      c.lineWidth = 1.8 * S;
      c.beginPath(); c.arc(f.x, f.y, Math.max(R * (1 - pose.drop), 5 * S), 0, TAU); c.stroke();
    } else if (f.land) {
      /* 착지 — 바닥에서 퍼지는 먼지 테 */
      const q = clamp(f.crush / SW_BOX.crushT, 0, 1);
      c.globalAlpha = .45 * (1 - q);
      c.strokeStyle = 'rgba(216,199,173,.9)';
      c.lineWidth = 3 * S * (1 - q * .5);
      c.beginPath(); c.ellipse(f.x, f.y, w * (.5 + .7 * q), w * (.2 + .4 * q), 0, 0, TAU); c.stroke();
    }
    c.restore();
  }
  c.globalAlpha = 1;
}

/* 4갈래 파편 그림 — sw_box.png 를 네 조각으로 미리 잘라 둔 작은 캔버스 (#6955) */
let _SWBOX_QUADS;
function swBoxQuads() {
  if (_SWBOX_QUADS !== undefined) return _SWBOX_QUADS;
  const img = (typeof SWBOX_IMG !== 'undefined') ? SWBOX_IMG : null;
  if (!img || !img.complete || !img.naturalWidth) return null;
  const W0 = img.naturalWidth, H0 = img.naturalHeight;
  const qs = [];
  for (let q = 0; q < 4; q++) {
    const cv = document.createElement('canvas');
    cv.width = 144;
    cv.height = Math.max(1, Math.round(144 * (H0 / 2) / (W0 / 2)));
    const g = cv.getContext('2d');
    try {
      g.drawImage(img, (q % 2) * W0 / 2, Math.floor(q / 2) * H0 / 2, W0 / 2, H0 / 2,
        0, 0, cv.width, cv.height);
      /* 잘린 단면 — 상자가 «쪼개졌다»는 게 읽히게 안쪽 두 변에만 어두운 선을 긋는다 */
      g.strokeStyle = 'rgba(122,88,54,.55)';
      g.lineWidth = 2.4;
      g.beginPath();
      if (q % 2) { g.moveTo(1, 0); g.lineTo(1, cv.height); }            /* 오른쪽 조각 — 왼쪽 단면 */
      else { g.moveTo(cv.width - 1, 0); g.lineTo(cv.width - 1, cv.height); }
      if (q > 1) { g.moveTo(0, 1); g.lineTo(cv.width, 1); }             /* 아래 조각 — 위 단면 */
      else { g.moveTo(0, cv.height - 1); g.lineTo(cv.width, cv.height - 1); }
      g.stroke();
    } catch (e) { _SWBOX_QUADS = null; return null; }
    qs.push(cv);
  }
  _SWBOX_QUADS = qs;
  return qs;
}

/* 상자가 착지하며 4갈래로 쪼개져 사방으로 튕겨 나가는 조각들 */
function drawSwBoxFrag(c, B) {
  const arr = B.swFrags;
  if (!arr || !arr.length) return;
  const qs = swBoxQuads();
  if (!qs) return;
  for (const d of arr) {
    const a = Math.min(1, d.life / .3);
    const q = qs[d.q] || qs[0];
    c.save();
    c.globalAlpha = a;
    c.translate(d.x, d.y);
    c.rotate(d.rot || 0);
    const w = d.w * (.84 + .16 * a), h = d.h * (.84 + .16 * a);
    c.drawImage(q, 0, 0, q.width, q.height, -w / 2, -h / 2, w, h);
    c.restore();
  }
  c.globalAlpha = 1;
}

/* ============================================================
   스피드왜건 각성 2번 «재단 보급 투하» — 상자 자체 (#6840)
   하늘에서 작은 상자들이 비처럼 급강하해 착지하고, 쿵! 하고 눌린 채 사라진다.
   ============================================================ */
function drawSwBoxAir(c, B) {
  const list = B.swBoxes;
  if (!list || !list.length) return;
  const S = GS.S, img = (typeof SWBOX_IMG !== 'undefined') ? SWBOX_IMG : null;
  if (!img || !img.complete || !img.naturalWidth) return;
  const w = SW_BOX.w * S, h = w * SW_BOX.aspect;
  for (const f of list) {
    if (f.delay > 0) continue;
    /* 착지한 상자는 그리지 않는다 — 그 자리에서 4갈래로 쪼개진 파편이 곧바로 이어받는다 (#6955) */
    if (f.land) continue;
    const pose = swBoxPose(B, f);
    const k = pose.k, lift = pose.lift;
    const alpha = Math.min(1, .45 + pose.p * 1.3);
    const rot = ((f.seed % 21) - 10) * .012 + Math.sin(B.t * 6 + (f.seed % 9)) * .05;
    /* 떨어지는 속도선 — 상자 위로 길게 늘어난 잔상 */
    c.save();
    c.globalAlpha = .22 * pose.drop;
    c.strokeStyle = 'rgba(255,236,200,.9)';
    c.lineWidth = 2 * S;
    const top = f.y - lift - h * k;
    c.beginPath(); c.moveTo(f.x, top); c.lineTo(f.x, top - h * .45 * k); c.stroke();
    c.restore();
    c.save();
    c.globalAlpha = alpha;
    c.translate(f.x, f.y - lift);          /* 상자 바닥(아래 꼭짓점)이 이 자리에 닿는다 */
    c.rotate(rot);
    c.scale(k, k);
    c.drawImage(img, -w / 2, -h, w, h);
    c.restore();
  }
  c.globalAlpha = 1;
}

/* ============================================================
   🗺 맵 전용 이벤트 (#7298 · #7313)
     · 웃는 죠니 — 말을 탄 죠니가 아레나를 가로질러 달린다
     · 로한 집 앞 — 책이 아무 데서나 날아와 가로질러 날아간다
   둘 다 아레나 사각형 안으로 잘라 그린다 — 밖에서 들어와 밖으로 빠져나가는 것처럼 보이게.
   ============================================================ */

/* 말이 아레나 안으로 들어오는 지점 — 예고선 위의 «!» 를 여기에 단다 */
function mapEvEntryPoint(bx, sx, sy, ex, ey) {
  const inside = (x, y) => x >= bx.x && x <= bx.x + bx.w && y >= bx.y && y <= bx.y + bx.h;
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const x = sx + (ex - sx) * t, y = sy + (ey - sy) * t;
    if (inside(x, y)) return { x, y };
  }
  return null;
}

function drawJohnnyHorseGround(c, B) {
  const h = B.johnnyHorse;
  if (!h || h.phase !== 'warn') return;
  const S = GS.S, bx = B.bounds;
  const k = clamp(h.t / JOHNNY_HORSE.warn, 0, 1);
  c.save();
  c.beginPath(); c.rect(bx.x, bx.y, bx.w, bx.h); c.clip();
  /* 지나갈 길 — 굵은 점선이 달려가는 방향으로 흘러간다 */
  c.globalAlpha = .28 + .42 * k;
  c.strokeStyle = 'rgba(143,199,255,.95)';
  c.lineWidth = (2 + 4.5 * k) * S;
  c.setLineDash([15 * S, 13 * S]);
  c.lineDashOffset = -h.t * 180 * S;
  c.beginPath(); c.moveTo(h.sx, h.sy); c.lineTo(h.ex, h.ey); c.stroke();
  c.setLineDash([]);
  /* 들어오는 자리 — 「!」 와 화살촉 */
  const ep = mapEvEntryPoint(bx, h.sx, h.sy, h.ex, h.ey);
  if (ep) {
    const n = norm(h.vx, h.vy), ang = Math.atan2(n.y, n.x);
    const pulse = .7 + .3 * Math.sin(h.t * 26);
    c.globalAlpha = .35 + .55 * k;
    c.save();
    c.translate(ep.x, ep.y);
    c.rotate(ang);
    c.fillStyle = '#8fc7ff';
    c.beginPath();
    c.moveTo(20 * S * pulse, 0);
    c.lineTo(-6 * S, 13 * S * pulse);
    c.lineTo(0, 0);
    c.lineTo(-6 * S, -13 * S * pulse);
    c.closePath(); c.fill();
    c.restore();
    c.globalAlpha = .85 * (0.6 + .4 * k);
    c.font = `900 ${Math.round(13 * S)}px system-ui,'Apple SD Gothic Neo',sans-serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#dff0ff';
    c.fillText('!', ep.x - n.x * 16 * S, ep.y - n.y * 16 * S - 2 * S);
  }
  c.restore();
  c.globalAlpha = 1;
}

function drawJohnnyHorseRun(c, B) {
  const h = B.johnnyHorse;
  if (!h) return;
  const img = (typeof JOHNNYHORSE_IMG !== 'undefined') ? JOHNNYHORSE_IMG : null;
  if (!img || !img.complete || !img.naturalWidth) return;
  const S = GS.S, bx = B.bounds;
  const w = JOHNNY_HORSE.w * S, hh = w * JOHNNY_HORSE.aspect;
  const n = norm(h.vx, h.vy);
  const run = h.phase === 'run';
  c.save();
  c.beginPath(); c.rect(bx.x, bx.y, bx.w, bx.h); c.clip();

  /* 발굽 먼지 — 말 뒤로 피어오르는 황토 먼지 */
  if (run) {
    for (let i = 0; i < 7; i++) {
      const ph = (h.age * 1.5 + i / 7) % 1;
      const back = w * (.28 + (1 - ph) * 1.05);
      const x = h.x - n.x * back + Math.sin(i * 2.3 + h.age * 2.4) * 8 * S;
      const y = h.y - n.y * back + hh * .34 + Math.cos(i * 1.9) * 5 * S + ph * 5 * S;
      c.globalAlpha = (1 - ph) * .30;
      c.fillStyle = (i % 3) ? '#d8c7a6' : '#efe3cb';
      c.beginPath(); c.arc(x, y, (7 + ph * 17) * S, 0, TAU); c.fill();
    }
    /* 달리는 속도선 — 몸통 뒤쪽으로 짧게 빠져나가는 선 */
    c.globalAlpha = .5;
    c.strokeStyle = 'rgba(226,240,255,.75)';
    c.lineWidth = 2 * S;
    for (let i = 0; i < 4; i++) {
      const off = (i - 1.5) * hh * .16;
      const len = w * (.34 + (i % 2) * .18);
      c.beginPath();
      c.moveTo(h.x - n.x * w * .34 - n.y * off, h.y - n.y * w * .34 + n.x * off);
      c.lineTo(h.x - n.x * (w * .34 + len) - n.y * off, h.y - n.y * (w * .34 + len) + n.x * off);
      c.stroke();
    }
  }

  /* 바닥 그림자 — 말이 공중에 살짝 떠 보이게 */
  c.globalAlpha = .32;
  c.fillStyle = '#000';
  c.beginPath(); c.ellipse(h.x, h.y + hh * .44, w * .28, w * .075, 0, 0, TAU); c.fill();
  c.globalAlpha = 1;

  /* 말 — 달리는 방향(vx)으로 좌우를 뒤집어 앞을 보고 달리게 */
  const bob = run ? Math.sin(h.age * 29) * 2.6 * S : 0;
  c.save();
  c.translate(h.x, h.y + bob);
  c.scale(h.dir, 1);
  c.drawImage(img, -w / 2, -hh / 2, w, hh);
  c.restore();
  c.restore();
  c.globalAlpha = 1;
}

function drawRohanBookGround(c, B) {
  const list = B.books;
  if (!list || !list.length) return;
  const S = GS.S, bx = B.bounds;
  const w = ROHAN_BOOK.w * S;
  c.save();
  c.beginPath(); c.rect(bx.x, bx.y, bx.w, bx.h); c.clip();
  c.fillStyle = '#000';
  for (const k of list) {
    c.globalAlpha = .16;
    c.beginPath();
    c.ellipse(k.x + w * .07, k.y + w * ROHAN_BOOK.aspect * .62, w * .34, w * .11, 0, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;
  c.restore();
}

function drawRohanBookAir(c, B) {
  const list = B.books;
  if (!list || !list.length) return;
  const img = (typeof ROHANBOOK_IMG !== 'undefined') ? ROHANBOOK_IMG : null;
  if (!img || !img.complete || !img.naturalWidth) return;
  const S = GS.S, bx = B.bounds;
  const w = ROHAN_BOOK.w * S, hh = w * ROHAN_BOOK.aspect;
  c.save();
  c.beginPath(); c.rect(bx.x, bx.y, bx.w, bx.h); c.clip();
  for (const k of list) {
    const bob = Math.sin(k.age * 7.5 + k.id) * 3 * S;
    /* 뒤에 옅게 남는 종이 잔상 */
    c.globalAlpha = .18;
    c.save();
    c.translate(k.x - k.vx * .035, k.y - k.vy * .035 + bob);
    c.rotate(k.rot - k.spin * .035);
    c.drawImage(img, -w / 2, -hh / 2, w, hh);
    c.restore();
    c.globalAlpha = 1;
    c.save();
    c.translate(k.x, k.y + bob);
    c.rotate(k.rot);
    c.drawImage(img, -w / 2, -hh / 2, w, hh);
    c.restore();
  }
  c.restore();
  c.globalAlpha = 1;
}

/* ❄ 렛 잇 고 — 바닥에서 피어오르는 눈꽃 (#7327) */
function drawLetitgoSnows(c, B) {
  const list = B.snows;
  if (!list || !list.length) return;
  const S = GS.S, bx = B.bounds;
  const R = LETITGO_SNOW.r * S, W = LETITGO_SNOW.w * S;
  const RISE = LETITGO_SNOW.rise, FADE0 = LETITGO_SNOW.rise + LETITGO_SNOW.life;
  c.save();
  c.beginPath(); c.rect(bx.x, bx.y, bx.w, bx.h); c.clip();
  for (const k of list) {
    const rise = clamp(k.age / RISE, 0, 1);
    const e = 1 - Math.pow(1 - rise, 3);                 /* 바닥에서 «쫙» */
    const fade = k.age > FADE0 ? clamp(1 - (k.age - FADE0) / LETITGO_SNOW.fade, 0, 1) : 1;
    const a = Math.min(1, rise * 1.5) * fade;
    const lift = (1 - e) * 30 * S;                       /* 바닥에서 솟아오르는 높이 */
    const sc = (.22 + .78 * e) * (1 + .04 * Math.sin(B.t * 3.4 + k.id));
    /* 얼음빛 오라 — 바닥에 번지는 빛무리 */
    const rr = R * (1.05 + .08 * Math.sin(B.t * 2.6 + k.id));
    const g = c.createRadialGradient(k.x, k.y, R * .1, k.x, k.y, rr);
    g.addColorStop(0, 'rgba(190,240,255,.55)');
    g.addColorStop(.55, 'rgba(110,200,255,.28)');
    g.addColorStop(1, 'rgba(90,170,255,0)');
    c.globalAlpha = .9 * a;
    c.fillStyle = g;
    c.beginPath(); c.arc(k.x, k.y, rr, 0, TAU); c.fill();
    /* 바닥에 도는 얼음 고리 */
    c.globalAlpha = .55 * a;
    c.strokeStyle = 'rgba(190,238,255,.9)';
    c.lineWidth = 1.8 * S;
    c.setLineDash([7 * S, 7 * S]);
    c.lineDashOffset = -B.t * 26 * S;
    c.beginPath(); c.arc(k.x, k.y, R * .92, 0, TAU); c.stroke();
    c.setLineDash([]);
    /* 눈꽃 — 회전하며 커진다 */
    const img = SNOW_IMG[k.kind % SNOW_IMG.length];
    c.save();
    c.globalAlpha = a;
    c.translate(k.x, k.y - lift);
    c.rotate(k.rot);
    c.scale(sc, sc);
    c.shadowColor = '#9fe0ff'; c.shadowBlur = 14 * S;
    if (img && img.complete && img.naturalWidth) c.drawImage(img, -W / 2, -W / 2, W, W);
    else {
      c.strokeStyle = '#dff4ff'; c.lineWidth = 2 * S;
      for (let i = 0; i < 6; i++) {
        const a0 = i / 6 * TAU;
        c.beginPath(); c.moveTo(0, 0);
        c.lineTo(Math.cos(a0) * W * .4, Math.sin(a0) * W * .4); c.stroke();
      }
    }
    c.shadowBlur = 0;
    c.restore();
  }
  c.globalAlpha = 1;
  c.restore();
}

/* 🔪 DIO — 은색 날 + 검은 손잡이. +x 방향으로 뻗은 칼 한 자루 (#7341) */
function drawMSKnife(c, L, S) {
  const W = Math.max(2.2, L * .19);
  /* 손잡이 */
  c.fillStyle = '#2b2230';
  c.fillRect(-L * .46, -W * .62, L * .40, W * 1.24);
  c.strokeStyle = 'rgba(12,14,20,.9)'; c.lineWidth = 1 * S;
  c.strokeRect(-L * .46, -W * .62, L * .40, W * 1.24);
  /* 가드 */
  c.fillStyle = '#c9d3e0';
  c.fillRect(-L * .08, -W * 1.3, W * .32, W * 2.6);
  /* 날 */
  const g = c.createLinearGradient(0, -W, L, W);
  g.addColorStop(0, '#8fa6bd'); g.addColorStop(.45, '#eef6ff'); g.addColorStop(1, '#ffffff');
  c.fillStyle = g;
  c.shadowColor = '#dbe9ff'; c.shadowBlur = 8 * S;
  c.beginPath();
  c.moveTo(L, 0);
  c.lineTo(L * .12, -W);
  c.lineTo(0, -W * .82);
  c.lineTo(0, W * .82);
  c.lineTo(L * .12, W);
  c.closePath(); c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = 'rgba(22,30,44,.85)'; c.lineWidth = 1.2 * S; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .8 * S;
  c.beginPath(); c.moveTo(L * .92, 0); c.lineTo(L * .14, 0); c.stroke();
}

function drawDioKnives(c, B) {
  const list = B.knives;
  if (!list || !list.length) return;
  const S = GS.S, bx = B.bounds, L = DIO_KNIFE.len * S;
  c.save();
  c.beginPath(); c.rect(bx.x - 6 * S, bx.y - 6 * S, bx.w + 12 * S, bx.h + 12 * S); c.clip();
  for (const k of list) {
    if (k.mode === 'fly') {
      c.save();
      c.translate(k.x, k.y);
      c.rotate(Math.atan2(k.vy, k.vx));
      /* 날아가는 잔상 */
      c.globalAlpha = .22;
      c.strokeStyle = '#cfe4ff'; c.lineWidth = L * .2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(-L * 1.1, 0); c.stroke();
      c.lineCap = 'butt'; c.globalAlpha = 1;
      drawMSKnife(c, L, S);
      c.restore();
      continue;
    }
    /* 벽에 박힌 칼 — 박힐 때 반짝 */
    c.save();
    c.translate(k.x, k.y);
    c.rotate(k.ang);
    drawMSKnife(c, L, S);
    if (k.age < .5) {
      const gl = 1 - k.age / .5;
      c.globalAlpha = gl * .95;
      c.fillStyle = '#ffffff';
      c.shadowColor = '#cfe4ff'; c.shadowBlur = 18 * S;
      c.beginPath(); c.arc(L * .55, 0, (2.6 + gl * 3) * S, 0, TAU); c.fill();
      c.shadowBlur = 0;
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.4 * S;
      for (let i = 0; i < 4; i++) {
        const a0 = i / 4 * TAU + .4;
        c.beginPath();
        c.moveTo(L * .55 + Math.cos(a0) * 5 * S, Math.sin(a0) * 5 * S);
        c.lineTo(L * .55 + Math.cos(a0) * 12 * S, Math.sin(a0) * 12 * S);
        c.stroke();
      }
    }
    c.restore();
  }
  c.globalAlpha = 1;
  c.restore();
}

/* ⚡ 피카츄 레퀴엠 — 지직거리며 떠도는 전기 구체 (#7388) */
function drawPikachuZaps(c, B) {
  const list = B.zaps;
  if (!list || !list.length) return;
  const S = GS.S, bx = B.bounds;
  c.save();
  c.beginPath(); c.rect(bx.x, bx.y, bx.w, bx.h); c.clip();
  for (const k of list) {
    const R = k.r;
    const fade = Math.min(1, (PIKACHU_ZAP.life - k.age) / .35) * Math.min(1, k.age / .12);
    /* 전기 덩어리의 빛 */
    const g = c.createRadialGradient(k.x, k.y, R * .1, k.x, k.y, R * 2.1);
    g.addColorStop(0, 'rgba(255,255,230,.85)');
    g.addColorStop(.35, 'rgba(255,226,80,.5)');
    g.addColorStop(1, 'rgba(255,190,40,0)');
    c.globalAlpha = .95 * fade;
    c.fillStyle = g;
    c.beginPath(); c.arc(k.x, k.y, R * 2.1, 0, TAU); c.fill();
    /* 심 */
    c.fillStyle = '#fffbe0';
    c.beginPath(); c.arc(k.x, k.y, R * .46, 0, TAU); c.fill();
    /* 지직거리는 번개 덩굴 — 매 프레임 모양이 바뀐다 */
    c.globalAlpha = .95 * fade;
    c.strokeStyle = '#ffe86a';
    c.shadowColor = '#ffe14a'; c.shadowBlur = 12 * S;
    c.lineWidth = 1.6 * S;
    c.lineCap = 'round';
    for (let a = 0; a < 6; a++) {
      const base = B.t * 7 + a * 1.047 + k.seed;
      let px = k.x + Math.cos(base) * R * .5, py = k.y + Math.sin(base) * R * .5;
      c.beginPath(); c.moveTo(px, py);
      for (let seg = 1; seg <= 3; seg++) {
        const ang = base + Math.sin(B.t * 21 + a * 3 + seg) * .9;
        const rr = R * (.5 + seg * .34);
        px = k.x + Math.cos(ang) * rr; py = k.y + Math.sin(ang) * rr;
        c.lineTo(px, py);
      }
      c.stroke();
    }
    c.shadowBlur = 0;
    /* 테두리 고리 */
    c.globalAlpha = .5 * fade;
    c.strokeStyle = 'rgba(255,244,170,.9)'; c.lineWidth = 1.4 * S;
    c.beginPath(); c.arc(k.x, k.y, R * (.82 + .06 * Math.sin(B.t * 9 + k.id)), 0, TAU); c.stroke();
  }
  c.globalAlpha = 1;
  c.restore();
}

/* ============================================================
   스피드왜건 재단 — «설치 조준» (#6810)
   각성 1번 버튼을 누르고 끄는 동안, 스피드왜건 둘레에 설치 범위 원과
   조준한 자리의 재단 미리보기(반투명 실루엣)를 그린다.
   ============================================================ */
function drawSwFoundAim(c, B) {
  if (!SWF_AIM.on) return;
  const p = B.player;
  if (!p || p.dead || B.bd || !B.started) return;
  if (p.char.id !== 'speedwagon' || !isAwakened(p)) return;
  const S = GS.S, bx = B.bounds;
  const R = SW_FOUND.range * S;
  const w = SW_FOUND.w * S, h = w * SW_FOUND.aspect;
  const pt = swFoundAimPoint(B, p);
  const img = (typeof SWFOUND_IMG !== 'undefined') ? SWFOUND_IMG : null;
  const col = pt.far ? '#8fd4ff' : '#ffd27a';

  c.save();
  c.beginPath(); c.rect(bx.x, bx.y, bx.w, bx.h); c.clip();

  /* ---- 설치 범위 원 ---- */
  c.globalAlpha = .12;
  const rg = c.createRadialGradient(p.x, p.y, R * .1, p.x, p.y, R);
  rg.addColorStop(0, 'rgba(255,210,122,.55)');
  rg.addColorStop(1, 'rgba(255,210,122,0)');
  c.fillStyle = rg;
  c.beginPath(); c.arc(p.x, p.y, R, 0, TAU); c.fill();
  c.globalAlpha = .85;
  c.strokeStyle = 'rgba(255,210,122,.75)';
  c.lineWidth = 2 * S;
  c.setLineDash([10 * S, 8 * S]);
  c.lineDashOffset = -B.t * 40 * S;
  c.beginPath(); c.arc(p.x, p.y, R, 0, TAU); c.stroke();
  c.setLineDash([]);

  /* ---- 바닥에 깔리는 설치 위치 그림자 ---- */
  const gy = pt.y + h * .36;
  c.globalAlpha = .8;
  c.fillStyle = 'rgba(0,0,0,.42)';
  c.beginPath(); c.ellipse(pt.x, gy, w * .5, h * .27, 0, 0, TAU); c.fill();

  /* ---- 재단 미리보기 (반투명 실루엣) ---- */
  c.globalAlpha = .38;
  if (img && img.complete && img.naturalWidth) {
    c.drawImage(img, pt.x - w / 2, pt.y - h / 2, w, h);
  } else {
    c.fillStyle = 'rgba(255,233,168,.5)';
    c.fillRect(pt.x - w * .5, pt.y - h * .5, w, h);
  }
  /* 판정 상자 테두리 — «여기까지 닿으면 맞는다» */
  c.globalAlpha = .75;
  c.strokeStyle = pt.far ? 'rgba(143,212,255,.8)' : 'rgba(255,240,200,.8)';
  c.lineWidth = 1.4 * S;
  c.strokeRect(pt.x - w * SW_FOUND.boxW, pt.y - h * SW_FOUND.boxH, w * SW_FOUND.boxW * 2, h * SW_FOUND.boxH * 2);
  /* 바닥에 깔리는 설치 위치 표식 — 그림 위에 그려야 보인다 */
  c.globalAlpha = .95;
  c.strokeStyle = pt.far ? 'rgba(143,212,255,.95)' : 'rgba(255,233,168,.95)';
  c.lineWidth = 2.4 * S;
  c.setLineDash([7 * S, 6 * S]);
  c.lineDashOffset = B.t * 34 * S;
  c.beginPath(); c.ellipse(pt.x, gy, w * .5, h * .27, 0, 0, TAU); c.stroke();
  c.setLineDash([]);
  /* 스피드왜건 → 설치 지점 */
  c.globalAlpha = .7;
  c.strokeStyle = col;
  c.lineWidth = 2 * S;
  c.setLineDash([6 * S, 7 * S]);
  c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(pt.x, pt.y); c.stroke();
  c.setLineDash([]);
  c.globalAlpha = 1;

  /* ---- 안내 ---- */
  aimTag(c, B, pt.x, pt.y - h * .5 - 14 * S, pt.far ? '설치 범위 끝' : '여기에 재단', col, S);
  if (!SWF_AIM.drag) {
    aimTag(c, B, p.x, p.y - p.r - 30 * S, '끌어서 설치 · 떼면 소환', '#ffe9a8', S);
  }
  c.restore();
  c.globalAlpha = 1;
}

/* ============================================================
   스피드왜건 재단 — 아레나 한가운데에 서는 건물 (#6295)
   솟아오르고 → 맞을수록 금이 가고 → 3타에 반갈죽으로 갈라져 터진다
   ============================================================ */
function drawSwFound(c, B) {
  const list = B.swFounds;
  if (!list || !list.length) return;
  const S = GS.S, img = (typeof SWFOUND_IMG !== 'undefined') ? SWFOUND_IMG : null;
  for (const f of list) {
    const w = f.w, h = f.h;
    /* 바닥 그림자 — 건물이 땅에 서 있는 느낌 */
    const gy = f.y + h * .36;
    c.save();
    const g = c.createRadialGradient(f.x, gy, w * .04, f.x, gy, w * .56);
    g.addColorStop(0, 'rgba(0,0,0,.55)');
    g.addColorStop(.62, 'rgba(0,0,0,.24)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(f.x, gy, w * .56, h * .3, 0, 0, TAU);
    c.fill();
    c.restore();
    if (!img || !img.complete || !img.naturalWidth) continue;
    if (f.brk < 0) {
      /* 솟아오르기 0.42초 — 땅에서 올라오며 또렷해진다 (판정도 같은 값을 쓴다 · #6810) */
      const box = swFoundBox(f);
      const rise = Math.min(1, (f.age || 0) / SW_FOUND.riseT);
      const sx = (f.shakeT > 0) ? rnd(-1, 1) * 3.2 * S * (f.shakeT / .26) : 0;
      c.save();
      c.globalAlpha = Math.min(1, .15 + rise * 1.2);
      c.translate(f.x + sx, box.cy);
      const scl = box.k;
      c.scale(scl, scl);
      c.drawImage(img, -w / 2, -h / 2, w, h);
      drawSwFoundCracks(c, f, -w / 2, -h / 2, w, h, S);
      c.restore();
    } else {
      drawSwFoundBreak(c, img, f, w, h, S);
    }
  }
}

/* 금이 가는 모양 — 상대가 부딪혀 온 자리에서 금이 번지고, 맞을수록 자리가 늘어난다 */
function drawSwFoundCracks(c, f, x, y, w, h, S) {
  const marks = f.marks || [];
  if (!marks.length) return;
  let seed = (f.seed || 12345) | 0;
  const rr = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  c.save();
  c.translate(x, y);
  /* 그림 가장자리(투명하게 지운 부분)에는 금이 그려지지 않게 가운데만 잘라 낸다 */
  c.beginPath();
  c.rect(w * .11, h * .06, w * .78, h * .88);
  c.clip();
  for (let mi = 0; mi < marks.length; mi++) {
    const m = marks[mi];
    const cx0 = w * clamp(m.x, .24, .76), cy0 = h * clamp(m.y, .3, .74);
    /* 부딪힌 자리 — 검게 벗겨진 흔적 */
    c.globalAlpha = .5;
    c.fillStyle = '#0d0602';
    c.beginPath();
    c.ellipse(cx0, cy0, (14 + 5 * mi) * S, (10 + 4 * mi) * S, rr() * TAU, 0, TAU);
    c.fill();
    c.globalAlpha = .85;
    c.strokeStyle = 'rgba(255,244,214,.5)';
    c.lineWidth = 1.2 * S;
    c.beginPath();
    c.ellipse(cx0, cy0, (15 + 5 * mi) * S, (11 + 4 * mi) * S, rr() * TAU, 0, TAU);
    c.stroke();
    c.globalAlpha = 1;
    /* 그 자리에서 뻗어 나가는 금 */
    const arms = 5 + mi * 2;
    for (let i = 0; i < arms; i++) {
      let px = cx0, py = cy0;
      let ang = (i / arms) * TAU + rr() * .7;
      c.beginPath();
      c.moveTo(px, py);
      for (let k = 0; k < (mi ? 4 : 3); k++) {
        const seg = (8 + rr() * 15) * S;
        ang += (rr() - .5) * 1.15;
        px += Math.cos(ang) * seg; py += Math.sin(ang) * seg;
        c.lineTo(px, py);
      }
      c.strokeStyle = 'rgba(10,5,1,.92)';
      c.lineWidth = 3.2 * S;
      c.stroke();
      c.strokeStyle = 'rgba(255,244,214,.75)';
      c.lineWidth = 1.1 * S;
      c.stroke();
    }
  }
  c.restore();
}

/* 반갈죽 — 건물이 세로로 갈라져 왼쪽·오른쪽 조각이 각자 날아가며 사라진다 */
function drawSwFoundBreak(c, img, f, w, h, S) {
  const t = Math.min(1, (f.brk || 0) / .92);
  const off = t * t;
  const dir = f.brkDir || 1;
  for (const side of [-1, 1]) {
    c.save();
    c.globalAlpha = Math.max(0, 1 - off * 1.02);
    const cx = f.x + side * w * .25 + side * off * w * .52;
    const cy = f.y + off * h * .34 + off * off * h * .22;
    c.translate(cx, cy);
    c.rotate(side * off * .4 * (side === dir ? 1 : .8));
    c.beginPath();
    if (side < 0) c.rect(-w / 2 - 4, -h / 2 - 4, w / 2 + 4, h + 8);
    else c.rect(0, -h / 2 - 4, w / 2 + 4, h + 8);
    c.clip();
    c.drawImage(img, -w / 2, -h / 2, w, h);
    /* 갈라진 단면 — 검은 틈과 부서진 테두리 */
    c.fillStyle = 'rgba(22,10,4,.88)';
    c.fillRect(side < 0 ? -3 * S : 0, -h / 2, 3 * S, h);
    c.fillStyle = 'rgba(255,240,208,.5)';
    c.fillRect(side < 0 ? 0 : 0, -h / 2, .9 * S, h);
    c.restore();
  }
}

function drawProjectiles(c, B) {
  const S = GS.S;
  for (const p of B.projs) {
    if (p.frozen) { drawFrozenProj(c, p, S); continue; }
    c.save();
    c.translate(p.x, p.y);
    c.shadowBlur = 12 * S;
    if (p.kind === 'cutter') {
      c.rotate(p.spin);
      c.globalAlpha = .28;
      c.strokeStyle = p.color; c.lineWidth = 8 * S; c.lineCap = 'round';
      c.beginPath(); c.arc(0, 0, p.r * .85, -.85, .85); c.stroke();
      c.beginPath(); c.arc(0, 0, p.r * .85, Math.PI - .85, Math.PI + .85); c.stroke();
      c.globalAlpha = 1;
      c.shadowColor = p.color;
      c.strokeStyle = p.color; c.lineWidth = 3.4 * S; c.lineCap = 'round';
      c.beginPath(); c.arc(0, 0, p.r * .85, -.95, .95); c.stroke();
      c.beginPath(); c.arc(0, 0, p.r * .85, Math.PI - .95, Math.PI + .95); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 1.3 * S;
      c.beginPath(); c.arc(0, 0, p.r * .85, -.8, .8); c.stroke();
      c.beginPath(); c.arc(0, 0, p.r * .85, Math.PI - .8, Math.PI + .8); c.stroke();
    } else if (p.kind === 'wine') {
      /* 체페리 파문 커터 — 파문으로 응축한 와인 칼날 */
      c.rotate(Math.atan2(p.vy, p.vx));
      c.shadowColor = p.color; c.shadowBlur = 14 * S;
      /* 뒤로 흘리는 와인 방울 */
      c.globalAlpha = .55;
      c.fillStyle = p.color;
      for (let i = 1; i <= 3; i++) {
        const dx = -p.r * (1.2 + i * .85);
        c.beginPath(); c.arc(dx, Math.sin(p.spin * 2 + i) * p.r * .35, p.r * (.30 - i * .06), 0, TAU); c.fill();
      }
      c.globalAlpha = 1;
      /* 초승달 칼날 — 와인빛 몸통 + 파문 금빛 날 */
      c.beginPath();
      c.arc(0, 0, p.r * 1.08, -1.0, 1.0);
      c.arc(-p.r * .22, 0, p.r * .82, .8, -.8, true);
      c.closePath();
      const wg = c.createLinearGradient(-p.r, 0, p.r, 0);
      wg.addColorStop(0, 'rgba(255,255,255,.95)');
      wg.addColorStop(.55, p.color);
      wg.addColorStop(1, 'rgba(120,40,90,.9)');
      c.fillStyle = wg; c.fill();
      c.strokeStyle = '#fff6cf'; c.lineWidth = 1.5 * S;
      c.beginPath(); c.arc(0, 0, p.r * 1.08, -1.0, 1.0); c.stroke();
      c.globalAlpha = .5 + .3 * Math.sin(p.spin * 3);
      c.strokeStyle = '#ffe38a'; c.lineWidth = 2.2 * S;
      c.beginPath(); c.arc(0, 0, p.r * .46, -.7, .7); c.stroke();
      c.globalAlpha = 1;
      /* 🦇 뱀서류 4타(#10661) — 파문을 두른 칼날은 금빛 테가 둘레를 돌며 더 밝게 빛난다 */
      if (p.hamon) {
        c.save();
        c.rotate(p.spin * .6);
        c.globalAlpha = .45 + .3 * Math.sin(p.spin * 2.5);
        c.strokeStyle = '#ffd23f'; c.lineWidth = 2 * S;
        c.beginPath(); c.arc(0, 0, p.r * 1.34, 0, TAU); c.stroke();
        c.globalAlpha = .85; c.fillStyle = '#fff6cf';
        for (let i = 0; i < 3; i++) {
          const a2 = i / 3 * TAU;
          c.beginPath(); c.arc(Math.cos(a2) * p.r * 1.34, Math.sin(a2) * p.r * 1.34, 1.7 * S, 0, TAU); c.fill();
        }
        c.restore();
        c.globalAlpha = 1;
      }
    } else if (p.kind === 'hat') {
      c.rotate(p.spin);
      c.shadowColor = '#ffcf8a';
      c.fillStyle = '#2a1626';
      c.beginPath(); c.arc(0, 0, p.r, 0, TAU); c.fill();
      c.strokeStyle = '#ffcf8a'; c.lineWidth = 2 * S; c.stroke();
      // teeth
      c.fillStyle = '#e8e2d0';
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        c.beginPath();
        c.moveTo(Math.cos(a) * p.r * .99, Math.sin(a) * p.r * .99);
        c.lineTo(Math.cos(a + .16) * (p.r + 5 * S), Math.sin(a + .16) * (p.r + 5 * S));
        c.lineTo(Math.cos(a + .32) * p.r * .99, Math.sin(a + .32) * p.r * .99);
        c.closePath(); c.fill();
      }
      c.fillStyle = '#ffcf8a';
      c.beginPath(); c.arc(0, 0, p.r * .45, 0, TAU); c.fill();
    } else if (p.kind === 'minihat') {
      /* 스피드왜건 군단 분신이 따라 던지는 작은 톱니 모자 (#7958) */
      c.rotate(p.spin);
      c.shadowColor = '#ffcf8a';
      c.fillStyle = '#2a1626';
      c.beginPath(); c.arc(0, 0, p.r, 0, TAU); c.fill();
      c.strokeStyle = '#ffcf8a'; c.lineWidth = 1.6 * S; c.stroke();
      c.fillStyle = '#e8e2d0';
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        c.beginPath();
        c.moveTo(Math.cos(a) * p.r * .99, Math.sin(a) * p.r * .99);
        c.lineTo(Math.cos(a + .2) * (p.r + 3.2 * S), Math.sin(a + .2) * (p.r + 3.2 * S));
        c.lineTo(Math.cos(a + .4) * p.r * .99, Math.sin(a + .4) * p.r * .99);
        c.closePath(); c.fill();
      }
      c.fillStyle = '#ffcf8a';
      c.beginPath(); c.arc(0, 0, p.r * .42, 0, TAU); c.fill();
    } else if (p.kind === 'rose') {
      c.shadowColor = '#ff5d7a';
      for (let i = 0; i < 5; i++) {
        const a = p.spin * .5 + i * TAU / 5;
        c.fillStyle = '#ff5d7a';
        c.beginPath(); c.arc(Math.cos(a) * p.r * .55, Math.sin(a) * p.r * .55, p.r * .62, 0, TAU); c.fill();
      }
      c.fillStyle = '#ffd0d8';
      c.beginPath(); c.arc(0, 0, p.r * .5, 0, TAU); c.fill();
    } else if (p.kind === 'scalpel') {
      c.rotate(Math.atan2(p.vy, p.vx));
      c.shadowColor = '#dbe6f0';
      c.fillStyle = '#eef6ff';
      c.beginPath();
      c.moveTo(p.r * 1.7, 0); c.lineTo(-p.r * .5, -p.r * .55);
      c.lineTo(-p.r * .9, 0); c.lineTo(-p.r * .5, p.r * .55);
      c.closePath(); c.fill();
      c.fillStyle = '#8fa3b8';
      c.fillRect(-p.r * .95, -p.r * .18, p.r * .55, p.r * .36);
    } else if (p.kind === 'needle') {
      c.rotate(Math.atan2(p.vy, p.vx));
      c.shadowColor = p.color;
      c.fillStyle = p.color;
      c.beginPath(); c.moveTo(p.r * 2.1, 0); c.lineTo(-p.r, -p.r * .5); c.lineTo(-p.r, p.r * .5); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.9)';
      c.beginPath(); c.arc(p.r * .55, 0, p.r * .3, 0, TAU); c.fill();
    } else if (p.kind === 'snake') {
      c.rotate(Math.atan2(p.vy, p.vx));
      c.shadowColor = p.color;
      for (let i = 5; i >= 0; i--) {
        const bx = -i * p.r * .78;
        const by = Math.sin(p.spin * 1.4 - i * .8) * p.r * .42 * (i / 5 + .25);
        c.fillStyle = i === 0 ? '#f0c8ff' : p.color;
        c.globalAlpha = i === 0 ? 1 : .5 + .08 * (5 - i);
        c.beginPath(); c.arc(bx, by, p.r * (i === 0 ? .95 : .72 - i * .07), 0, TAU); c.fill();
      }
      c.globalAlpha = 1;
      c.fillStyle = '#2a0a2e';
      c.beginPath(); c.arc(p.r * .22, -p.r * .26, p.r * .16, 0, TAU); c.fill();
      c.beginPath(); c.arc(p.r * .22, p.r * .26, p.r * .16, 0, TAU); c.fill();
      c.strokeStyle = '#ff5d9a'; c.lineWidth = 1.4 * S;
      c.beginPath(); c.moveTo(p.r * 1.05, 0); c.lineTo(p.r * 1.55, 0); c.stroke();
    } else if (p.kind === 'knife') {
      /* 디오가 던진 나이프 — 은색 날 + 검은 손잡이, 날을 따라 도는 잔상 */
      c.rotate(Math.atan2(p.vy, p.vx));
      const L = p.r * 2.5, W = p.r * .48;
      c.globalAlpha = .22;
      c.strokeStyle = '#cfe4ff'; c.lineWidth = p.r * .5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-L * 1.1, 0); c.lineTo(-L * .45, 0); c.stroke();
      c.globalAlpha = 1; c.lineCap = 'butt';
      /* 날 */
      const kg = c.createLinearGradient(-L * .5, -W, L, W);
      kg.addColorStop(0, '#7f96ad'); kg.addColorStop(.4, '#eef6ff'); kg.addColorStop(1, '#ffffff');
      c.shadowColor = '#dbe9ff'; c.shadowBlur = 9 * S;
      c.fillStyle = kg;
      c.beginPath();
      c.moveTo(L, 0);
      c.lineTo(-L * .16, -W);
      c.lineTo(-L * .5, -W * .8);
      c.lineTo(-L * .5, W * .8);
      c.lineTo(-L * .16, W);
      c.closePath(); c.fill();
      /* 진한 테두리 — 밝은 바탕에서도 나이프 윤곽이 살아나게 */
      c.shadowBlur = 0;
      c.strokeStyle = 'rgba(22,30,44,.85)'; c.lineWidth = 1.3 * S; c.stroke();
      /* 능선 */
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = .9 * S;
      c.beginPath(); c.moveTo(L * .9, 0); c.lineTo(-L * .14, 0); c.stroke();
      /* 손잡이 · 가드 */
      c.fillStyle = '#c9d3e0';
      c.fillRect(-L * .56, -W * 1.2, W * .34, W * 2.4);
      c.fillStyle = '#2b2230';
      c.fillRect(-L * .92, -W * .6, L * .38, W * 1.2);
      c.strokeStyle = 'rgba(12,14,20,.9)'; c.lineWidth = 1 * S;
      c.strokeRect(-L * .92, -W * .6, L * .38, W * 1.2);
      c.fillStyle = '#6b5b76';
      c.fillRect(-L * .92, -W * .6, L * .38, W * .26);
    } else if (p.kind === 'finger') {
      /* 스타 핑거 — 손끝에서 뻗은 보랏빛 파문 침 */
      c.rotate(Math.atan2(p.vy, p.vx));
      c.globalAlpha = .3;
      c.fillStyle = p.color;
      c.beginPath(); c.ellipse(-p.r * 1.4, 0, p.r * 2.2, p.r * .5, 0, 0, TAU); c.fill();
      c.globalAlpha = 1;
      c.shadowColor = p.color; c.shadowBlur = 18 * S;
      const fg = c.createLinearGradient(-p.r * 2.2, 0, p.r * 1.8, 0);
      fg.addColorStop(0, 'rgba(180,140,255,0)');
      fg.addColorStop(.55, p.color);
      fg.addColorStop(1, '#ffffff');
      c.fillStyle = fg;
      c.beginPath();
      c.moveTo(p.r * 2.0, 0);
      c.lineTo(-p.r * 1.1, -p.r * .62);
      c.lineTo(-p.r * .5, 0);
      c.lineTo(-p.r * 1.1, p.r * .62);
      c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.95)';
      c.beginPath(); c.arc(p.r * .55, 0, p.r * .34, 0, TAU); c.fill();
    } else if (p.kind === 'bottle') {
      /* 죠스케 유리병 — 청록빛 유리 + 수복의 분홍 테두리 */
      c.rotate(p.spin * 2.2);
      c.shadowColor = p.color; c.shadowBlur = 14 * S;
      c.fillStyle = 'rgba(140,255,235,.9)';
      c.beginPath();
      c.moveTo(-p.r * .38, -p.r * .95);
      c.lineTo(p.r * .38, -p.r * .95);
      c.lineTo(p.r * .38, -p.r * .5);
      c.lineTo(p.r * .78, p.r * .15);
      c.lineTo(p.r * .78, p.r * .95);
      c.lineTo(-p.r * .78, p.r * .95);
      c.lineTo(-p.r * .78, p.r * .15);
      c.lineTo(-p.r * .38, -p.r * .5);
      c.closePath(); c.fill();
      c.strokeStyle = '#ff9fd2'; c.lineWidth = 1.6 * S; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.75)';
      c.fillRect(-p.r * .3, -p.r * .8, p.r * .18, p.r * 1.3);
    } else if (p.kind === 'bubble') {
      /* 시저 샤본 런처 — 파문을 실은 비눗방울 */
      const bg = c.createRadialGradient(-p.r * .32, -p.r * .36, p.r * .08, 0, 0, p.r * 1.12);
      bg.addColorStop(0, 'rgba(255,255,255,.96)');
      bg.addColorStop(.42, 'rgba(212,192,255,.55)');
      bg.addColorStop(.86, 'rgba(150,116,255,.28)');
      bg.addColorStop(1, 'rgba(120,90,220,.06)');
      c.shadowColor = p.color; c.shadowBlur = 14 * S;
      c.fillStyle = bg;
      c.beginPath(); c.arc(0, 0, p.r * 1.1, 0, TAU); c.fill();
      c.shadowBlur = 0;
      c.strokeStyle = 'rgba(240,232,255,.92)'; c.lineWidth = 1.5 * S;
      c.beginPath(); c.arc(0, 0, p.r * 1.06, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.95)';
      c.beginPath(); c.arc(-p.r * .34, -p.r * .38, p.r * .2, 0, TAU); c.fill();
      c.globalAlpha = .8;
      c.strokeStyle = '#ffe38a'; c.lineWidth = 1.6 * S;
      c.beginPath(); c.arc(p.r * .16, p.r * .1, p.r * .62, p.spin * .6, p.spin * .6 + 1.9); c.stroke();
      c.globalAlpha = 1;
    } else if (p.kind === 'bubblecutter') {
      /* 시저 샤본 커터 — 회전하는 원반 비눗방울 */
      c.rotate(p.spin);
      c.shadowColor = p.color; c.shadowBlur = 16 * S;
      c.globalAlpha = .3;
      c.strokeStyle = p.color; c.lineWidth = 7 * S;
      c.beginPath(); c.arc(0, 0, p.r * .95, -.9, .9); c.stroke();
      c.beginPath(); c.arc(0, 0, p.r * .95, Math.PI - .9, Math.PI + .9); c.stroke();
      c.globalAlpha = 1;
      c.strokeStyle = 'rgba(236,226,255,.95)'; c.lineWidth = 3 * S;
      c.beginPath(); c.arc(0, 0, p.r * .95, -.95, .95); c.stroke();
      c.beginPath(); c.arc(0, 0, p.r * .95, Math.PI - .95, Math.PI + .95); c.stroke();
      c.fillStyle = 'rgba(216,200,255,.5)';
      c.beginPath(); c.arc(0, 0, p.r * .5, 0, TAU); c.fill();
      c.strokeStyle = '#ffe38a'; c.lineWidth = 1.4 * S;
      c.beginPath(); c.moveTo(-p.r * .8, 0); c.lineTo(p.r * .8, 0); c.stroke();
    } else if (p.kind === 'bullet') {
      /* 죠셉 토미건 — 짧고 빠른 탄환 */
      c.rotate(Math.atan2(p.vy, p.vx));
      c.globalAlpha = .35;
      c.strokeStyle = p.color; c.lineWidth = p.r * 1.1; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-p.r * 4.2, 0); c.lineTo(-p.r * 1.2, 0); c.stroke();
      c.globalAlpha = 1; c.lineCap = 'butt';
      c.shadowColor = '#ffe9a8'; c.shadowBlur = 12 * S;
      const bgr = c.createLinearGradient(-p.r, 0, p.r * 1.6, 0);
      bgr.addColorStop(0, 'rgba(255,214,90,.2)'); bgr.addColorStop(1, '#fff8d8');
      c.fillStyle = bgr;
      c.beginPath(); c.ellipse(0, 0, p.r * 1.6, p.r * .72, 0, 0, TAU); c.fill();
      c.fillStyle = '#fffdf0';
      c.beginPath(); c.arc(p.r * .3, 0, p.r * .5, 0, TAU); c.fill();
    } else if (p.kind === 'clacker') {
      /* 죠셉 크랙커 — 쇠구슬 + 줄 */
      c.rotate(p.spin);
      c.globalAlpha = .5;
      c.strokeStyle = 'rgba(200,214,232,.75)'; c.lineWidth = 1.8 * S;
      c.beginPath(); c.moveTo(-p.r * 2.6, 0); c.lineTo(-p.r * .9, 0); c.stroke();
      c.globalAlpha = 1;
      c.shadowColor = '#dce8f8'; c.shadowBlur = 10 * S;
      const cg = c.createRadialGradient(-p.r * .35, -p.r * .38, p.r * .1, 0, 0, p.r);
      cg.addColorStop(0, '#ffffff'); cg.addColorStop(.45, '#cfd9e6'); cg.addColorStop(1, '#6a7788');
      c.fillStyle = cg;
      c.beginPath(); c.arc(0, 0, p.r * .95, 0, TAU); c.fill();
      c.shadowBlur = 0;
      c.strokeStyle = 'rgba(30,38,50,.8)'; c.lineWidth = 1.4 * S; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.9)';
      c.beginPath(); c.arc(-p.r * .3, -p.r * .34, p.r * .18, 0, TAU); c.fill();
    } else if (p.kind === 'test') {
      // 연습 더미의 느린 시험용 탄
      c.shadowColor = p.color;
      c.globalAlpha = .3;
      c.fillStyle = p.color;
      c.beginPath(); c.arc(0, 0, p.r * 1.6, 0, TAU); c.fill();
      c.globalAlpha = 1;
      c.rotate(Math.atan2(p.vy, p.vx));
      c.strokeStyle = p.color; c.lineWidth = 3 * S; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-p.r * 1.1, 0); c.lineTo(-p.r * 2.5, 0); c.stroke();
      c.lineCap = 'butt';
      c.shadowColor = '#dffaff';
      c.strokeStyle = '#dffaff'; c.lineWidth = 2.2 * S;
      c.beginPath(); c.arc(0, 0, p.r, 0, TAU); c.stroke();
      c.fillStyle = '#eafcff';
      c.beginPath(); c.arc(0, 0, p.r * .44, 0, TAU); c.fill();
      c.fillStyle = p.color;
      c.beginPath(); c.arc(0, 0, p.r * .2, 0, TAU); c.fill();
    }
    c.restore();
  }
  c.shadowBlur = 0;
}

/* ---------- 토네이도 오버 드라이브 — 공을 감은 황금 회오리 ---------- */
function drawTornadoBody(c, b) {
  const S = GS.S, T = GS.B ? GS.B.t : 0;
  const R = b.r * 1.42, Hh = b.r * 3.7;
  c.save();
  c.translate(b.x, b.y + b.r * .3);
  /* 바닥 뿌리 */
  c.globalAlpha = .55;
  c.fillStyle = 'rgba(255,214,96,.34)';
  c.beginPath(); c.ellipse(0, b.r * .1, R * 1.45, R * .55, 0, 0, TAU); c.fill();
  /* 몸통 */
  const g = c.createLinearGradient(0, -Hh, 0, b.r * .35);
  g.addColorStop(0, 'rgba(255,246,207,.06)');
  g.addColorStop(.28, 'rgba(255,210,63,.42)');
  g.addColorStop(.62, 'rgba(255,176,44,.72)');
  g.addColorStop(1, 'rgba(255,150,36,.92)');
  c.globalAlpha = 1;
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, -Hh);
  c.quadraticCurveTo(R * 1.02, -Hh * .55, R * .86, b.r * .35);
  c.quadraticCurveTo(0, b.r * .8, -R * .86, b.r * .35);
  c.quadraticCurveTo(-R * 1.02, -Hh * .55, 0, -Hh);
  c.closePath(); c.fill();
  /* 소용돌이 띠 — 아래로 갈수록 진하고 넓다 */
  c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const v = i / 7;
    const yy = b.r * .32 - v * Hh;
    const rr = R * (.58 + v * .52);
    const aa = T * 12 + i * 1.15;
    c.globalAlpha = .95 - v * .45;
    c.strokeStyle = i % 2 ? '#fffbe8' : '#ffcf52';
    c.lineWidth = (5.2 - v * 2.4) * S;
    c.shadowColor = '#ffb03a'; c.shadowBlur = 12 * S;
    c.beginPath(); c.ellipse(0, yy, rr * (1 + .1 * Math.sin(aa)), rr * .26, 0, aa, aa + 2.5); c.stroke();
  }
  c.shadowBlur = 0; c.globalAlpha = 1;
  /* 금빛 외곽선 */
  c.shadowColor = '#ffb03a'; c.shadowBlur = 18 * S;
  c.strokeStyle = '#ffe38a'; c.lineWidth = 2.2 * S;
  c.beginPath();
  c.moveTo(0, -Hh);
  c.quadraticCurveTo(R * 1.02, -Hh * .55, R * .86, b.r * .35);
  c.quadraticCurveTo(0, b.r * .8, -R * .86, b.r * .35);
  c.quadraticCurveTo(-R * 1.02, -Hh * .55, 0, -Hh);
  c.closePath(); c.stroke();
  /* 돌아오는 황금 줄기 */
  c.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const ph = T * 13 + i * (TAU / 5);
    c.strokeStyle = i % 2 ? '#fff6cf' : '#ffd23f';
    c.lineWidth = (i % 2 ? 3.4 : 2.6) * S;
    c.globalAlpha = .95 - i * .06;
    c.beginPath();
    for (let s = 0; s <= 14; s++) {
      const v = s / 14;
      const yy = b.r * .35 - v * (Hh + b.r * .35);
      const rr = R * (.58 + v * .78);
      const aa = ph + v * 8.4;
      const xx = Math.cos(aa) * rr;
      if (s === 0) c.moveTo(xx, yy); else c.lineTo(xx, yy);
    }
    c.stroke();
  }
  /* 꼭대기 소용돌이 링 */
  c.globalAlpha = .8; c.lineWidth = 2 * S; c.strokeStyle = '#fff6cf';
  for (let i = 0; i < 3; i++) {
    c.beginPath(); c.ellipse(0, -Hh, R * (1.0 - i * .12), R * (.22 - i * .03), 0, T * 6 + i * 2, T * 6 + i * 2 + 1.9); c.stroke();
  }
  c.shadowBlur = 0;
  /* 위로 날리는 파문 불티 */
  for (let i = 0; i < 5; i++) {
    const v = ((T * 2.6 + i * .23) % 1);
    const aa = T * 12 + i * 1.7;
    const yy = b.r * .2 - v * Hh;
    const rr = R * (.5 + v * .8);
    c.globalAlpha = (1 - v) * .9;
    c.fillStyle = v > .6 ? '#fff6cf' : '#ffd23f';
    c.beginPath(); c.arc(Math.cos(aa) * rr, yy, 2.6 * S * (1 - v * .4), 0, TAU); c.fill();
  }
  c.restore();
  c.globalAlpha = 1;
}

/* 회오리 앞쪽으로 스치는 금빛 선 — 공 위에 살짝 덮는다 */
function drawTornadoFront(c, b) {
  const S = GS.S, T = GS.B ? GS.B.t : 0;
  const R = b.r * 1.32;
  c.save();
  c.translate(b.x, b.y);
  c.globalAlpha = .8;
  c.strokeStyle = '#fffbe8'; c.lineWidth = 3 * S;
  c.shadowColor = '#ffd23f'; c.shadowBlur = 16 * S;
  for (let i = 0; i < 2; i++) {
    c.beginPath();
    c.arc(0, 0, R * (1.02 + i * .22), T * 9 + i * 2.4, T * 9 + i * 2.4 + 1.3);
    c.stroke();
  }
  c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
}

/* ---------- guard shield ---------- */
function drawGuardShield(c, b, just) {
  const S = GS.S, col = b.char.color;
  const t = GS.B ? GS.B.t : 0;
  const hg = b.specialT > 0 && b.char.id === 'jonathan';    // 파문 방어
  const R = (b.r + (hg ? 14 : 9.5) * S) * (1 + Math.sin(t * 8) * .022);
  const edge = just ? '#ffe9a8' : hg ? '#ffd23f' : col;
  const core = just ? '#fffbe8' : hg ? '#fff6cf' : '#eafcff';

  // 0) 안쪽을 살짝 어둡게 — 장벽 너머로 보이는 느낌
  c.fillStyle = hg ? 'rgba(38,20,4,.20)' : 'rgba(6,3,12,.22)';
  c.beginPath(); c.arc(b.x, b.y, R * 1.04, 0, TAU); c.fill();

  // 1) 강한 색 광휘 (배리어 전체가 빛난다)
  const halo = c.createRadialGradient(b.x, b.y, b.r * .5, b.x, b.y, R * 1.55);
  halo.addColorStop(0, just || hg ? 'rgba(255,233,168,.12)' : 'rgba(255,255,255,.06)');
  halo.addColorStop(.42, just || hg ? 'rgba(255,214,96,.46)' : col + '55');
  halo.addColorStop(.72, just || hg ? 'rgba(255,179,58,.20)' : col + '22');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = halo;
  c.beginPath(); c.arc(b.x, b.y, R * 1.55, 0, TAU); c.fill();

  // 2) 육각 패널 (회전)
  c.save();
  c.translate(b.x, b.y);
  c.rotate(t * (just ? 2.4 : .55));
  const n = 6;
  const hex = rr => {
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = i / n * TAU - Math.PI / 2;
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  };
  hex(R);
  c.fillStyle = just ? 'rgba(255,233,168,.26)' : col + '30';
  c.fill();
  // 소프트 글로우 → 선명한 테두리 2단
  c.strokeStyle = just ? 'rgba(255,233,168,.45)' : col + '66';
  c.lineWidth = 9 * S;
  c.shadowColor = edge; c.shadowBlur = 22 * S;
  c.stroke();
  c.shadowBlur = 0;
  c.strokeStyle = edge;
  c.lineWidth = (just ? 4.2 : 3.4) * S;
  c.stroke();
  // 유리면 하이라이트
  hex(R * .93);
  c.strokeStyle = 'rgba(255,255,255,.65)';
  c.lineWidth = 1.3 * S;
  c.stroke();

  // 3) 도는 충전 호
  c.strokeStyle = core;
  c.lineWidth = 3.4 * S;
  c.lineCap = 'round';
  c.shadowColor = edge; c.shadowBlur = 12 * S;
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.arc(0, 0, R * .78, i * TAU / 3 + t * 1.6, i * TAU / 3 + .75 + t * 1.6);
    c.stroke();
  }
  c.shadowBlur = 0;
  c.lineCap = 'butt';

  // 4) 꼭짓점 노드 + 바깥 스파이크
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU - Math.PI / 2;
    const nx = Math.cos(a) * R, ny = Math.sin(a) * R;
    c.strokeStyle = edge;
    c.lineWidth = 2 * S;
    c.beginPath(); c.moveTo(nx, ny); c.lineTo(nx * 1.13, ny * 1.13); c.stroke();
    c.fillStyle = core;
    c.shadowColor = edge; c.shadowBlur = 14 * S;
    c.beginPath(); c.arc(nx, ny, 3.2 * S, 0, TAU); c.fill();
    c.shadowBlur = 0;
  }
  c.restore();

  // 5) 막기 직후 파동
  if (b.guardFlash > 0) {
    const k = Math.min(1, b.guardFlash / .45);
    c.globalAlpha = k;
    c.strokeStyle = just ? '#fff' : hg ? '#ffe9a8' : '#dff6ff';
    c.lineWidth = 5 * S * k;
    c.beginPath(); c.arc(b.x, b.y, R * (1 + (1 - k) * .42), 0, TAU); c.stroke();
    c.globalAlpha = 1;
  }

  // 6) 파문 방어 — 장벽을 타고 흐르는 황금 파문
  if (hg) {
    c.save();
    c.translate(b.x, b.y);
    /* 바깥 파문 테 — 일반 가드보다 확실히 큰 이중 고리 */
    c.strokeStyle = 'rgba(255,214,96,.6)';
    c.lineWidth = 2.2 * S;
    c.beginPath(); c.arc(0, 0, R * 1.22, 0, TAU); c.stroke();
    /* 꼭짓점 파문 불티 */
    c.fillStyle = 'rgba(255,246,207,.9)';
    c.shadowColor = '#ffd23f'; c.shadowBlur = 12 * S;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * TAU - Math.PI / 2 + t * .5;
      c.beginPath(); c.arc(Math.cos(a) * R * 1.22, Math.sin(a) * R * 1.22, 2.6 * S, 0, TAU); c.fill();
    }
    c.shadowBlur = 0;
    c.rotate(t * 1.4);
    c.strokeStyle = 'rgba(255,214,96,.9)';
    c.shadowColor = '#ffd23f'; c.shadowBlur = 16 * S;
    c.lineWidth = 2.6 * S;
    for (let i = 0; i < 3; i++) {
      const a0 = i * TAU / 3;
      c.beginPath(); c.arc(0, 0, R * 1.04, a0, a0 + .85); c.stroke();
    }
    c.globalAlpha = .5 + .3 * Math.sin(t * 9);
    c.strokeStyle = '#fff6cf'; c.lineWidth = 1.6 * S;
    c.beginPath(); c.arc(0, 0, R * 1.12, 0, TAU); c.stroke();
    c.restore();
    c.shadowBlur = 0; c.globalAlpha = 1;
  }
}

/* ---------- fx ---------- */
function drawFx(c, B) {
  const S = GS.S;
  for (const f of B.fx) {
    const k = Math.max(0, Math.min(1, f.life / f.dur));
    if (f.t === 'ring') {
      const r = lerp(f.r2, f.r, k);
      c.globalAlpha = k * .9;
      c.strokeStyle = f.color; c.lineWidth = (f.w || 3 * S) * k;
      c.shadowColor = f.color; c.shadowBlur = 14 * S;
      c.beginPath(); c.arc(f.x, f.y, r, 0, TAU); c.stroke();
      c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'hairburst') {
      /* 🖤 브루포드 «머리카락 속박» (#10594) — 몸에서 사방으로 뻗어 나가는 검은 흑발 다발.
         안쪽(브루포드)에서 시작해 «큰 원» 가장자리까지 굽이치며 뻗고(텐타클),
         끝에서 감아 도는 고리가 원 전체를 조인다. 반경 f.r 은 실제 판정 반경 그대로다.
         어두운 배경에서도 읽히게 «보랏빛 번짐 → 검은 심 → 밝은 광택» 세 겹으로 긋는다. */
      const t01 = 1 - k;                        /* 0 → 1 : 퍼져 나간 정도 */
      const R = f.r || 0;
      const grow = Math.min(1, t01 / .55);       /* 55% 시간에 끝까지 뻗는다 */
      const fade = k < .35 ? k / .35 : 1;        /* 끝무렵 옅어진다 */
      const n = 18;
      c.save();
      c.beginPath(); c.rect(B.bounds.x, B.bounds.y, B.bounds.w, B.bounds.h); c.clip();
      c.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const a0 = i / n * TAU + Math.sin(i * 2.7) * .12;
        const len = R * (.66 + .34 * (((i * 7) % 5) / 4)) * grow;
        const ph = i * 1.7 + t01 * 4;
        const px0 = -Math.sin(a0), py0 = Math.cos(a0);       /* 가닥이 휘는 수직 방향 */
        /* 가닥 — 시작(몸)에서 바깥으로, 손가락처럼 굽이치는 선 */
        c.beginPath();
        const seg = 12;
        for (let s = 0; s <= seg; s++) {
          const u = s / seg;
          const bulge = Math.sin(u * 5.2 + ph) * (9 + 20 * u) * S * grow;
          const px = f.x + Math.cos(a0) * len * u + px0 * bulge;
          const py = f.y + Math.sin(a0) * len * u + py0 * bulge;
          if (s) c.lineTo(px, py); else c.moveTo(px, py);
        }
        /* 보랏빛 번짐 — 어두운 배경에서 가닥이 보이게 하는 테 */
        c.globalAlpha = .38 * fade;
        c.strokeStyle = f.color2 || '#7d5fd6';
        c.lineWidth = 11 * S * (1 - t01 * .4);
        c.shadowColor = '#8a6cf0'; c.shadowBlur = 12 * S;
        c.stroke();
        c.shadowBlur = 0;
        /* 검은 심 — 진짜 흑발 (굵게, 이게 주인공) */
        c.globalAlpha = 1 * fade;
        c.strokeStyle = '#0a0614';
        c.lineWidth = 5 * S * (1 - t01 * .35);
        c.stroke();
        /* 광택 — 흑발의 보랏빛 하이라이트 */
        c.globalAlpha = .6 * fade;
        c.strokeStyle = '#c9b6ff';
        c.lineWidth = 1.35 * S;
        c.stroke();
        /* 가닥 끝의 감김 — 바깥 끝이 살짝 말려 감싸 쥐는 모양 */
        if (grow > .5) {
          const ex = f.x + Math.cos(a0) * len, ey = f.y + Math.sin(a0) * len;
          const curl = .35 * S * 26 * grow;
          c.beginPath();
          c.arc(ex + px0 * 6 * S * grow, ey + py0 * 6 * S * grow, curl, a0, a0 + 2.1);
          c.globalAlpha = 1 * fade;
          c.strokeStyle = '#0a0614'; c.lineWidth = 3.4 * S; c.stroke();
          c.globalAlpha = .5 * fade;
          c.strokeStyle = '#b9a2ff'; c.lineWidth = 1.1 * S; c.stroke();
        }
      }
      /* 끝까지 퍼진 «큰 원» — 이 원 안이 묶이는 자리 */
      const waveR = R * grow;
      c.globalAlpha = .8 * fade;
      c.strokeStyle = f.color2 || '#7d5fd6';
      c.lineWidth = 3 * S;
      c.shadowColor = '#a98bff'; c.shadowBlur = 18 * S;
      c.beginPath(); c.arc(f.x, f.y, waveR, 0, TAU); c.stroke();
      c.shadowBlur = 0;
      /* 가장자리를 감아 도는 흑발 고리 */
      c.strokeStyle = '#08040f';
      c.lineWidth = 5.6 * S;
      for (let i = 0; i < 4; i++) {
        const a1 = i / 4 * TAU + t01 * 2.4;
        c.beginPath(); c.arc(f.x, f.y, waveR * (1 - i * .014), a1, a1 + 1.15);
        c.globalAlpha = .42 * fade; c.stroke();
        c.beginPath(); c.arc(f.x, f.y, waveR * (1 - i * .014), a1, a1 + 1.15);
        c.globalAlpha = .8 * fade; c.strokeStyle = '#c9b6ff'; c.lineWidth = 1.2 * S; c.stroke();
        c.strokeStyle = '#08040f'; c.lineWidth = 5.6 * S;
      }
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'vsline') {
      /* 🦇 뱀서류 «연격» (#9586) — 나와 맞은 적을 잇는 선 + 그 적 위의 별.
         지금 어느 적이 연격에 맞았는지 한눈에 보이게 한다. */
      const x2 = f.x2, y2 = f.y2;
      c.save();
      c.lineCap = 'round';
      /* 바깥 번짐 */
      c.globalAlpha = k * .28;
      c.strokeStyle = f.color || '#ffe38a';
      c.lineWidth = 10 * S * (.35 + .65 * k);
      c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(x2, y2); c.stroke();
      /* 본선 — 맞은 쪽이 밝게 */
      const gv = c.createLinearGradient(f.x, f.y, x2, y2);
      gv.addColorStop(0, 'rgba(255,255,255,0)');
      gv.addColorStop(.5, f.color || '#ffe38a');
      gv.addColorStop(1, '#fffbe8');
      c.globalAlpha = Math.min(1, k * 1.9);
      c.strokeStyle = gv;
      c.lineWidth = (f.w || 3.4 * S) * (.45 + .55 * k);
      c.shadowColor = f.color || '#ffe38a'; c.shadowBlur = 12 * S;
      c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(x2, y2); c.stroke();
      c.shadowBlur = 0;
      /* 흰 심 — 얇은 하이라이트 */
      c.globalAlpha = Math.min(1, k * 2.2);
      c.strokeStyle = '#ffffff';
      c.lineWidth = Math.max(.8, (f.w || 4.2 * S) * .26);
      c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(x2, y2); c.stroke();
      /* 맞은 적 위의 별 — 팔각 별이 작아지며 사라진다 */
      const grow = 1 - k;
      const R = (16 + 14 * grow) * S;
      c.globalAlpha = Math.min(1, k * 2.2);
      c.fillStyle = '#fffbe8';
      c.strokeStyle = f.color || '#ffe38a';
      c.lineWidth = 2 * S;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a2 = -Math.PI / 2 + i * Math.PI / 4;
        const rr = (i % 2) ? R * .36 : R;
        const px = x2 + Math.cos(a2) * rr, py = y2 + Math.sin(a2) * rr;
        if (i) c.lineTo(px, py); else c.moveTo(px, py);
      }
      c.closePath(); c.fill(); c.stroke();
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'dioslash') {
      /* WRYYYY — 영역 안을 가로지르는 칼날 같은 참격선 (싱싱싱) */
      const a = f.ang || 0;
      const L = (f.len || 90) * (.72 + .28 * k);
      const x0 = f.x - Math.cos(a) * L * .5, y0 = f.y - Math.sin(a) * L * .5;
      const x1 = f.x + Math.cos(a) * L * .5, y1 = f.y + Math.sin(a) * L * .5;
      c.save();
      c.lineCap = 'round';
      const w = (f.w || 2.6 * S) * (.4 + .6 * k);
      /* 바깥 번짐 — 칼날이 지나간 자리의 보랏빛 안개 */
      c.globalAlpha = k * .26;
      c.strokeStyle = f.color || '#ff2e5b';
      c.lineWidth = w * 3.4;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      /* 칼날 본선 */
      c.globalAlpha = Math.min(1, k * 1.7);
      c.lineWidth = w * .55;
      c.shadowColor = f.color || '#ff2e5b'; c.shadowBlur = 10 * S;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      /* 한가운데 흰 심 — 예리한 하이라이트 */
      c.shadowBlur = 0;
      c.globalAlpha = Math.min(1, k * 2.2);
      c.strokeStyle = '#ffffff';
      c.lineWidth = Math.max(.7, w * .2);
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'diocircle') {
      /* WRYYYY — 디오를 중심으로 도는 영역 원 (참격이 도는 동안 계속 떠 있다) */
      const t = 1 - k;                       /* 0 → 1 로 흐른 시간 */
      const pulse = .5 + .5 * Math.sin(t * 22);
      c.save();
      c.globalAlpha = (0.28 + .30 * k) * Math.min(1, t / .06);
      c.strokeStyle = f.color || '#ff2e5b';
      c.lineWidth = (f.w || 3.2 * S) * (1 + .5 * pulse);
      c.shadowColor = f.color || '#ff2e5b'; c.shadowBlur = 20 * S;
      c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.stroke();
      c.shadowBlur = 0;
      /* 안쪽 보랏빛 고리 */
      c.globalAlpha = (0.20 + .16 * k) * Math.min(1, t / .06);
      c.strokeStyle = f.color2 || '#b259ff';
      c.lineWidth = 1.8 * S;
      c.beginPath(); c.arc(f.x, f.y, f.r * .93, 0, TAU); c.stroke();
      /* 테두리를 도는 눈금 */
      c.globalAlpha = (0.35 + .25 * k) * Math.min(1, t / .06);
      c.strokeStyle = '#ffd7f0'; c.lineWidth = 2 * S;
      for (let i = 0; i < 16; i++) {
        const a2 = t * 2.2 + i / 16 * TAU;
        c.beginPath();
        c.moveTo(f.x + Math.cos(a2) * (f.r - 9 * S), f.y + Math.sin(a2) * (f.r - 9 * S));
        c.lineTo(f.x + Math.cos(a2) * (f.r - 2 * S), f.y + Math.sin(a2) * (f.r - 2 * S));
        c.stroke();
      }
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'spark') {
      c.globalAlpha = k;
      c.fillStyle = f.color;
      c.beginPath(); c.arc(f.x, f.y, f.size * k, 0, TAU); c.fill();
      c.globalAlpha = 1;
    } else if (f.t === 'trail') {
      c.globalAlpha = k * .3;
      c.fillStyle = f.color;
      c.beginPath(); c.arc(f.x, f.y, f.r * k, 0, TAU); c.fill();
      c.globalAlpha = 1;
    } else if (f.t === 'aura') {
      const r = f.r * (1.35 - k * .35);
      const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
      g.addColorStop(0, 'rgba(255,255,255,.5)');
      g.addColorStop(.4, f.color + 'cc');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = k;
      c.fillStyle = g;
      c.beginPath(); c.arc(f.x, f.y, r, 0, TAU); c.fill();
      c.globalAlpha = 1;
    } else if (f.t === 'summonpop') {
      /* 시생인이 «똭!» 하고 튀어나오는 순간 — 캐릭터를 가리지 않게 바깥으로 뻗는 만화식 방사선 */
      const grow = 1 - k;
      const R = f.r * (.55 + .85 * Math.pow(grow, .55));
      const r0 = f.r * .40;                 /* 공 바로 바깥에서 시작 — 얼굴을 가리지 않는다 */
      c.save();
      c.translate(f.x, f.y);
      c.lineCap = 'round';
      for (let i = 0; i < 18; i++) {
        const a = i / 18 * TAU + (f.seed || 0);
        const rr1 = R * (i % 2 ? 1.0 : .78);
        c.globalAlpha = k * .9;
        c.strokeStyle = i % 3 ? 'rgba(255,255,255,.95)' : (f.color || '#e8d0ff');
        c.lineWidth = (i % 3 ? 2.0 : 3.4) * S * (.45 + k * .55);
        c.beginPath();
        c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        c.lineTo(Math.cos(a) * rr1, Math.sin(a) * rr1);
        c.stroke();
      }
      /* 바닥에 꽂히는 짧은 충격 테두리 */
      c.globalAlpha = k * .8;
      c.strokeStyle = 'rgba(255,255,255,.9)';
      c.lineWidth = 2.6 * S * k;
      c.beginPath(); c.ellipse(0, f.r * .55, f.r * 1.7 * (1.1 - k * .5), f.r * .55 * (1.1 - k * .5), 0, 0, TAU); c.stroke();
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'summonname') {
      /* 부른 이름의 만화 띠 — 캐릭터 머리 위에서 «톡» 튀어나와 살짝 떠오르며 사라진다 */
      const t = 1 - k;
      const pin = Math.min(1, t / .14);
      const sc = .60 + .40 * (1 - Math.pow(1 - pin, 3)) + .14 * Math.sin(pin * Math.PI);
      const x = f.x, y = f.y - t * 15 * S;
      c.save();
      c.globalAlpha = Math.min(1, k * 3.5) * Math.min(1, t * 12);
      c.translate(x, y); c.scale(sc, sc); c.rotate(-.045);
      const fs = Math.max(9, 13 * S);
      c.font = `900 ${Math.round(fs)}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      const txt = f.name || '';
      const tw = c.measureText(txt).width + 22 * S, th = fs + 9 * S;
      roundedTag(c, -tw / 2, -th / 2, tw, th, th * .3, 'rgba(14,2,10,.93)', 'rgba(255,225,150,.95)');
      c.lineWidth = fs * .30; c.strokeStyle = '#4a0416';
      c.strokeText(txt, 0, 1 * S);
      c.fillStyle = '#fff6cf';
      c.fillText(txt, 0, 1 * S);
      /* 양옆 작은 별 — «똭» 튀는 느낌 */
      c.fillStyle = 'rgba(255,246,207,.95)';
      [-1, 1].forEach(sg => {
        const sx = sg * (tw / 2 + 5 * S), sy = -th * .18, rr = 3.4 * S;
        c.beginPath();
        c.moveTo(sx, sy - rr); c.lineTo(sx + rr * .55, sy - rr * .3); c.lineTo(sx + rr, sy);
        c.lineTo(sx + rr * .55, sy + rr * .3); c.lineTo(sx, sy + rr); c.lineTo(sx - rr * .55, sy + rr * .3);
        c.lineTo(sx - rr, sy); c.lineTo(sx - rr * .55, sy - rr * .3);
        c.closePath(); c.fill();
      });
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'zapburst') {
      /* 파문 방전 — 손끝 중심에서 부채꼴로 튀는 황금 번개 */
      const grow = Math.min(1, (1 - k) * 2.2);
      const R = f.r * (.34 + .66 * grow);
      const half = ZEP_S3.half;
      c.save();
      c.translate(f.x, f.y);
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.shadowColor = '#ffd23f'; c.shadowBlur = 16 * S;
      for (let i = 0; i < 9; i++) {
        const a0 = f.ang + (i / 8 - .5) * 2 * half * .96;
        c.beginPath();
        for (let s = 0; s <= 4; s++) {
          const rr = R * (s / 4), aa = a0 + (s > 0 && s < 4 ? rnd(-.12, .12) : 0);
          const x = Math.cos(aa) * rr, y = Math.sin(aa) * rr;
          if (s) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.globalAlpha = k * (i % 3 ? .7 : 1);
        c.strokeStyle = i % 3 ? '#ffe38a' : '#fffdf5';
        c.lineWidth = (i % 3 ? 1.8 : 2.6) * S;
        c.stroke();
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'beam') {
      const w = (f.big ? 16 : 9) * S * (.4 + k * .6);
      c.save();
      c.translate(f.x, f.y); c.rotate(f.ang);
      const g = c.createLinearGradient(0, 0, f.len, 0);
      g.addColorStop(0, 'rgba(255,255,255,.95)');
      g.addColorStop(.25, f.color);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalAlpha = k;
      c.fillStyle = g;
      c.shadowColor = f.color; c.shadowBlur = 22 * S;
      c.beginPath();
      c.moveTo(0, -w); c.lineTo(f.len, -w * .25); c.lineTo(f.len, w * .25); c.lineTo(0, w);
      c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.9)';
      c.fillRect(0, -w * .18, f.len * .96, w * .36);
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'laser') {
      /* 진한 빨간 레이저 — 바깥 번짐 + 아주 밝은 코어 */
      const w = (f.w || 8 * S) * (.55 + k * .45);
      c.save();
      c.translate(f.x, f.y); c.rotate(f.ang);
      c.globalAlpha = Math.min(1, k * 1.6);
      const g = c.createLinearGradient(0, 0, f.len, 0);
      g.addColorStop(0, f.core || '#ff5a2e');
      g.addColorStop(.07, f.color);
      g.addColorStop(.62, f.color);
      g.addColorStop(1, 'rgba(70,0,4,0)');
      c.shadowColor = f.color; c.shadowBlur = 30 * S;
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, -w * 1.6); c.lineTo(f.len, -w * .16);
      c.lineTo(f.len, w * .16); c.lineTo(0, w * 1.6);
      c.closePath(); c.fill();
      /* 코어 — 굵지 않은 밝은 심 */
      c.shadowBlur = 14 * S;
      c.fillStyle = 'rgba(255,224,210,.92)';
      c.fillRect(0, -w * .18, f.len * .97, w * .36);
      /* 눈에서 터지는 시작 섬광 */
      const gg = c.createRadialGradient(0, 0, 0, 0, 0, w * 3.6);
      gg.addColorStop(0, 'rgba(255,255,255,.95)');
      gg.addColorStop(.35, f.core || '#ff5a2e');
      gg.addColorStop(1, 'rgba(110,0,8,0)');
      c.fillStyle = gg;
      c.beginPath(); c.arc(0, 0, w * 3.6, 0, TAU); c.fill();
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'leafbit') {
      /* 내리꽂기 — 튀어 오른 잎사귀 파편 */
      drawLeafShape(c, f.x, f.y, (f.size || 6 * S) * (.75 + .35 * k), f.rot || 0, f.color, Math.min(1, k * 1.5));
    } else if (f.t === 'leafshock') {
      /* 황금빛 초록 파문 충격파 — 나뭇잎 내리꽂기 */
      const e = 1 - k;
      const rr = f.r * (.25 + .75 * e);
      c.save();
      const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, rr);
      g.addColorStop(0, 'rgba(240,255,214,' + Math.min(.9, .85 * Math.pow(k, .6)).toFixed(3) + ')');
      g.addColorStop(.45, 'rgba(168,240,106,' + Math.min(.62, .5 * Math.pow(k, .6)).toFixed(3) + ')');
      g.addColorStop(.9, 'rgba(255,214,90,' + Math.min(.32, .26 * k).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(168,240,106,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(f.x, f.y, rr, 0, TAU); c.fill();
      c.globalAlpha = Math.min(1, k * 1.5);
      c.strokeStyle = '#f2ffd6'; c.lineWidth = 5 * S * Math.max(.35, k);
      c.beginPath(); c.arc(f.x, f.y, rr * .92, 0, TAU); c.stroke();
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'snow') {
      /* 눈 결정(눈 모양) — 여섯 갈래 가지 */
      const sz = (f.size || 7 * S) * (.7 + k * .3);
      c.save();
      c.translate(f.x, f.y); c.rotate(f.rot || 0);
      c.globalAlpha = Math.min(1, k * 1.6) * .95;
      c.strokeStyle = f.color; c.shadowColor = f.color; c.shadowBlur = 12 * S;
      c.lineWidth = Math.max(1, 1.7 * S); c.lineCap = 'round';
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a2 = i / 6 * TAU;
        const ex = Math.cos(a2) * sz, ey = Math.sin(a2) * sz;
        c.moveTo(0, 0); c.lineTo(ex, ey);
        const b1 = a2 + .6, b2 = a2 - .6, bl = sz * .42;
        c.moveTo(ex * .58, ey * .58); c.lineTo(ex * .58 + Math.cos(b1) * bl, ey * .58 + Math.sin(b1) * bl);
        c.moveTo(ex * .58, ey * .58); c.lineTo(ex * .58 + Math.cos(b2) * bl, ey * .58 + Math.sin(b2) * bl);
      }
      c.stroke();
      c.fillStyle = 'rgba(244,253,255,.92)';
      c.beginPath(); c.arc(0, 0, sz * .16, 0, TAU); c.fill();
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'rushline') {
      /* 주먹이 지나간 자리 — 디오 3번 럿시의 «챡챡» 잔상 */
      const q = 1 - k;
      const x1 = f.x + Math.cos(f.ang) * f.len, y1 = f.y + Math.sin(f.ang) * f.len;
      c.save();
      c.globalAlpha = .5 * q;
      c.strokeStyle = f.color || '#d9aaff'; c.lineCap = 'round';
      c.shadowColor = f.color || '#d9aaff'; c.shadowBlur = 12 * S;
      c.lineWidth = (f.w || 3) * S * (.4 + q * .8);
      c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(x1, y1); c.stroke();
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'petal') {
      /* 장미꽃잎 — 디오 3번 «WRYYYY!» 마지막에 흩날린다 (클립의 장미) */
      const sz = (f.size || 9 * S) * (.75 + k * .35);
      c.save();
      c.translate(f.x, f.y);
      c.rotate((f.rot || 0) + (f.spin || 0) * k);
      c.globalAlpha = Math.min(1, k * 3.2) * .95;
      c.fillStyle = f.color || '#e0234a';
      c.beginPath();
      c.moveTo(0, -sz);
      c.bezierCurveTo(sz * .92, -sz * .72, sz * .78, sz * .62, 0, sz);
      c.bezierCurveTo(-sz * .78, sz * .62, -sz * .92, -sz * .72, 0, -sz);
      c.fill();
      c.globalAlpha *= .55;
      c.strokeStyle = 'rgba(255,225,240,.9)'; c.lineWidth = Math.max(.7, 1.1 * S);
      c.beginPath(); c.moveTo(0, -sz * .82); c.lineTo(0, sz * .78); c.stroke();
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'bigslash') {
      c.save();
      c.translate(f.x, f.y); c.rotate(f.ang);
      const grow = 1.12 - k * .12;
      c.globalAlpha = Math.min(1, k * 1.2);
      c.shadowColor = f.color; c.shadowBlur = 26 * S;
      const w = 24 * S * grow, L = f.len * grow;
      const g = c.createLinearGradient(0, 0, L, 0);
      g.addColorStop(0, 'rgba(255,246,207,1)');
      g.addColorStop(.45, f.color);
      g.addColorStop(1, 'rgba(242,194,48,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, -w * .25); c.quadraticCurveTo(L * .45, -w, L, 0);
      c.quadraticCurveTo(L * .45, w, 0, w * .25);
      c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.92)';
      c.beginPath();
      c.moveTo(0, -w * .1); c.quadraticCurveTo(L * .45, -w * .3, L * .95, 0);
      c.quadraticCurveTo(L * .45, w * .3, 0, w * .1);
      c.closePath(); c.fill();
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'fist') {
      /* 모든 캐릭터의 주먹 — 2026-12-13 #9429 «모든 캐릭터의 주먹을 체팰리 주먹으로».
         죠나단 장갑·디오 창백한 주먹 대신, 체페리 줌 펀치와 같은 «위에서 본 👊» 손 그림이
         날아간다(손목·팔뚝 없음). 파문 전 = 살색 손, 파문 후(특별·스킬) = 황금 파문 손. */
      const pr = 1 - k;                       // 0(발생) → 1(끝)
      const fin = !!f.fin;
      const ham = !!f.hamon;                  // 파문 펀치 (특별 중)
      const R = (fin ? 18.5 : 14) * S * (f.sc || 1) * (ham ? 1.12 : 1);   // 주먹 반지름
      const ext = Math.min(1, .30 + pr * 3.6); // 뻗는 정도 (빠르게 쭉)
      const L = f.len * (.66 + .34 * ext);     // 주먹 중심까지의 거리
      const push = (1 - ext) * R * 1.6;        // 뻗기 전에는 몸 가까이
      const cx = L - R * .95 - push;
      const tip = cx + R * .92;                // 너클이 닿는 지점
      /* 스프라이트 뒤로 번지는 기운 — 파문 중에는 크고 진하게 */
      c.save();
      c.translate(f.x, f.y); c.rotate(f.ang);
      c.globalAlpha = Math.min(1, k * 2.4);
      if (ham) {
        const gr = c.createRadialGradient(tip - R * .2, 0, R * .2, tip - R * .2, 0, R * 2.4);
        gr.addColorStop(0, 'rgba(255,196,64,' + (.5 * c.globalAlpha).toFixed(3) + ')');
        gr.addColorStop(.55, 'rgba(255,150,30,' + (.22 * c.globalAlpha).toFixed(3) + ')');
        gr.addColorStop(1, 'rgba(255,120,0,0)');
        c.fillStyle = gr;
        c.beginPath(); c.arc(tip - R * .2, 0, R * 2.4, 0, TAU); c.fill();
      }
      const img = ham ? ZEPFIST_IMG.hamon : ZEPFIST_IMG.normal;
      if (img && img.naturalWidth) {
        const pop = .90 + ext * .14;                      // 뻗을수록 살짝 커진다
        const hh = R * (fin ? 3.25 : 2.9) * pop;
        const ww = hh * img.naturalWidth / img.naturalHeight;
        const tilt = .10 * ((f.step || 1) % 2 ? 1 : -1);   // 타마다 살짝 기울어 손등이 보인다
        c.save();
        c.translate(tip - ww * .5, 0); c.rotate(tilt); c.translate(-(tip - ww * .5), 0);
        c.shadowColor = ham ? 'rgba(255,168,44,.95)' : 'rgba(24,12,38,.55)';
        c.shadowBlur = (fin ? 22 : 15) * S * (ham ? 1.3 : 1);
        c.drawImage(img, tip - ww, -hh * .5, ww, hh);       // 너클 앞면이 판정 끝(팁)에 닿는다
        c.shadowBlur = 0;
        c.restore();
      } else {
        /* 스프라이트를 못 읽었을 때의 최소 대체 도형 */
        c.fillStyle = ham ? '#ffcf52' : '#f2ecff';
        c.beginPath(); c.arc(cx, 0, R * .95, 0, TAU); c.fill();
        c.strokeStyle = '#1c1428'; c.lineWidth = 2.2 * S; c.stroke();
      }

      /* --- 타격 순간: 주먹 앞 파문 섬광 + 충격 틱 --- */
      if (pr < .55) {
        const q = 1 - pr / .55;
        c.globalAlpha = Math.min(1, k * 2.4) * q * .95;
        const bx2 = tip + R * .25;
        c.strokeStyle = ham ? '#fff3c4' : '#fffdf0'; c.lineWidth = (fin ? 3 : 2.1) * S * q;
        c.shadowColor = '#ffe38a'; c.shadowBlur = 20 * S;
        c.beginPath(); c.arc(bx2, 0, R * (.86 + (1 - q) * .9), -1.05, 1.05); c.stroke();
        c.shadowBlur = 0;
        /* 방사형 충격 틱 */
        c.lineCap = 'round'; c.lineWidth = 2 * S * q;
        for (let i = -1; i <= 1; i++) {
          const a3 = i * .95;
          c.beginPath();
          c.moveTo(bx2 + Math.cos(a3) * R * 1.02, Math.sin(a3) * R * 1.02);
          c.lineTo(bx2 + Math.cos(a3) * R * (1.45 + (1 - q) * .5), Math.sin(a3) * R * (1.45 + (1 - q) * .5));
          c.stroke();
        }
        /* 속도선 */
        c.strokeStyle = ham ? 'rgba(255,214,90,.8)' : 'rgba(255,246,207,.7)';
        c.lineWidth = 2 * S * q;
        for (let i = 0; i < 3; i++) {
          const oy = (i - 1) * R * .55;
          c.beginPath();
          c.moveTo(cx - R * (1.9 + i * .35), oy);
          c.lineTo(cx - R * (.95 + i * .2), oy * .8);
          c.stroke();
        }
        c.lineCap = 'butt';
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;

    } else if (f.t === 'zoompunch') {
      /* 체페리의 줌 펀치 — 이제 손(장갑 주먹)만 뻗는다.
         소매·금빛 커프·맨 팔뚝은 그리지 않고, '위에서 본 👊' 장갑 주먹만 날아간다.
         주먹은 예전보다 조금(약 13%) 작게 조정해 화면 비례가 자연스럽다.
         파문 중(특별기)에는 황금 장갑 + 파문 아크가 흐른다. */
      const pr = 1 - k;                        // 0(발생) → 1(끝)
      const fin = !!f.fin;
      const ham = !!f.hamon;
      const ext = Math.min(1, .16 + pr * 4.6);
      const L = f.len * (.60 + .40 * ext);      // 너클 앞면까지 거리
      const sr = f.sr || 26 * S;                // 공 반지름
      const F = (fin ? 1.18 : 1.04) * sr * .87; // 주먹 기준 크기 (약 13% 축소)
      const FH = F * (fin ? 1.84 : 1.62);       // 주먹 높이
      const WW = FH * .982;                     // 주먹 폭 (스프라이트 626:637)
      const img = ham ? ZEPFIST_IMG.hamon : ZEPFIST_IMG.normal;
      const tipX = L;                           // 너클 앞면 위치

      c.save();
      c.translate(f.x, f.y); c.rotate(f.ang);
      c.globalAlpha = Math.min(1, k * 2.8);

      /* 뒤로 흐르는 속도선 — 팔이 없으니 주먹 뒤 빈 자리를 채운다 */
      c.strokeStyle = ham ? 'rgba(255,214,90,.7)' : 'rgba(233,222,255,.55)';
      c.lineWidth = 2 * S; c.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        const oy = i * sr * .42;
        c.beginPath();
        c.moveTo(tipX - WW * 1.15 - Math.abs(i) * 3 * S, oy);
        c.lineTo(tipX - WW * 2.25 - Math.abs(i) * 8 * S, oy * 1.12);
        c.stroke();
      }
      c.lineCap = 'butt';

      /* 파문 아우라 — 주먹 뒤로 번지는 빛 */
      if (ham) {
        const gr = c.createRadialGradient(tipX - WW * .35, 0, WW * .1, tipX - WW * .35, 0, WW * 1.15);
        gr.addColorStop(0, 'rgba(255,206,90,.5)');
        gr.addColorStop(.55, 'rgba(255,150,30,.2)');
        gr.addColorStop(1, 'rgba(255,120,0,0)');
        c.fillStyle = gr;
        c.beginPath(); c.arc(tipX - WW * .35, 0, WW * 1.15, 0, TAU); c.fill();
      }

      /* 장갑 주먹만 (손목·팔뚝·소매 없음) */
      if (img && img.naturalWidth) {
        const grow = .94 + ext * .12;                  // 뻗을수록 조금 커진다
        const hh = FH * grow, ww = WW * grow;
        const bx = tipX - ww, by = -hh * .54;
        const tilt = (fin ? .16 : .12) * (f.step % 2 ? 1 : -1);   // 타마다 살짝 기울어 손등이 보인다
        c.save();
        c.translate(tipX - ww * .5, -hh * .04);
        c.rotate(tilt);
        c.translate(-(tipX - ww * .5), hh * .04 * 0);
        c.shadowColor = ham ? 'rgba(255,168,44,.95)' : 'rgba(24,12,38,.55)';
        c.shadowBlur = (fin ? 22 : 13) * S * (ham ? 1.3 : 1);
        c.drawImage(img, bx, by, ww, hh);
        c.shadowBlur = 0;
        c.restore();
      } else {
        /* 스프라이트 로드 실패 시 최소 대체 도형 */
        c.fillStyle = ham ? '#ffcf52' : '#f2ecff';
        c.beginPath(); c.arc(tipX - FH * .5, 0, FH * .5, 0, TAU); c.fill();
        c.strokeStyle = '#1c1428'; c.lineWidth = 2.4 * S; c.stroke();
      }

      /* 너클 앞 타격 섬광 */
      if (pr < .5) {
        const q = 1 - pr / .5;
        c.globalAlpha = Math.min(1, k * 2.6) * q * .9;
        c.strokeStyle = ham ? '#fff3c4' : '#fffdf0';
        c.lineWidth = (fin ? 3 : 2.1) * S * q;
        c.shadowColor = ham ? '#ffb03a' : '#e5d8ff'; c.shadowBlur = 18 * S;
        c.beginPath(); c.arc(tipX + FH * .1, 0, FH * (.45 + (1 - q) * .7), -1.0, 1.0); c.stroke();
        c.lineCap = 'round'; c.lineWidth = 2 * S * q;
        for (let i = -1; i <= 1; i++) {
          const a3 = i * .9;
          c.beginPath();
          c.moveTo(tipX + Math.cos(a3) * FH * .55, Math.sin(a3) * FH * .55);
          c.lineTo(tipX + Math.cos(a3) * FH * (.9 + (1 - q) * .4), Math.sin(a3) * FH * (.9 + (1 - q) * .4));
          c.stroke();
        }
        c.lineCap = 'butt'; c.shadowBlur = 0;
      }

      /* 파문 고리 — 손등을 감아 흐른다 */
      if (ham || fin) {
        const t0 = (GS.B ? GS.B.t : 0) * 6;
        c.strokeStyle = ham ? '#fff3c4' : '#ffe38a';
        c.shadowColor = '#ffb03a'; c.shadowBlur = 13 * S;
        c.lineWidth = 2 * S; c.globalAlpha *= .85;
        for (let i = 0; i < 3; i++) {
          const px = tipX - WW * (.62 - i * .22);
          const rad = FH * .34 * (1 - i * .08);
          c.beginPath(); c.ellipse(px, 0, rad * .34, rad, t0 + i, 0, TAU); c.stroke();
        }
        c.shadowBlur = 0;
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'cross') {
      c.save();
      c.translate(f.x, f.y); c.rotate(f.ang);
      c.globalAlpha = k;
      c.strokeStyle = f.color; c.shadowColor = f.color; c.shadowBlur = 20 * S;
      c.lineWidth = 9 * S * k; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-f.len * .5, -f.len * .5); c.lineTo(f.len * .5, f.len * .5); c.stroke();
      c.beginPath(); c.moveTo(-f.len * .5, f.len * .5); c.lineTo(f.len * .5, -f.len * .5); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 3 * S * k;
      c.beginPath(); c.moveTo(-f.len * .5, -f.len * .5); c.lineTo(f.len * .5, f.len * .5); c.stroke();
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'arm') {
      c.save();
      c.globalAlpha = k;
      c.translate(f.x, f.y); c.rotate(f.ang);
      c.strokeStyle = '#e5d8ff'; c.shadowColor = '#a98bff'; c.shadowBlur = 16 * S;
      c.lineWidth = 13 * S * (.5 + k * .5); c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(f.len * (1.05 - k * .1), 0); c.stroke();
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(f.len, 0, 15 * S * k, 0, TAU); c.fill();
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'foresee') {
      c.save();
      c.translate(f.x, f.y);
      c.globalAlpha = .25 + Math.sin(B.t * 7) * .12;
      c.strokeStyle = '#d8f09a'; c.lineWidth = 2 * S;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(0, 0, f.r + 14 * S + i * 9 * S, B.t * (1 + i * .4), B.t * (1 + i * .4) + 2.2);
        c.stroke();
      }
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'guardripple') {
      // 방어 성공 — 방패 표면을 타고 퍼지는 충격파
      const k2 = Math.max(0, f.life / f.dur);
      const rr = f.r * (1.02 + (1 - k2) * .75);
      c.save(); c.translate(f.x, f.y);
      c.globalAlpha = k2 * .95;
      c.strokeStyle = f.color || '#dff6ff';
      c.shadowColor = f.color || '#dff6ff'; c.shadowBlur = 18 * S;
      c.lineWidth = 4.2 * S * k2;
      c.beginPath(); c.arc(0, 0, rr, 0, TAU); c.stroke();
      c.rotate(f.ang || 0);
      c.lineWidth = 3 * S * k2;
      c.strokeStyle = '#fff';
      c.beginPath(); c.arc(0, 0, rr * 1.02, -.62, .62); c.stroke();
      c.globalAlpha = k2 * .8;
      c.strokeStyle = f.color2 || '#7fe6ff';
      c.beginPath(); c.arc(0, 0, rr * .92, -1.25, 1.25); c.stroke();
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'impact') {
      // 강한 타격 — 충격파 고리 + 기둥
      const k2 = Math.max(0, f.life / f.dur);
      const rr = f.r * (.8 + (1 - k2) * 2.1);
      c.save(); c.translate(f.x, f.y);
      c.globalAlpha = k2 * .85;
      c.strokeStyle = f.color;
      c.shadowColor = f.color; c.shadowBlur = 16 * S;
      c.lineWidth = 3.4 * S * k2;
      c.beginPath(); c.arc(0, 0, rr, 0, TAU); c.stroke();
      c.globalAlpha = k2 * .5;
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(0, 0, f.r * (.5 - (1 - k2) * .4), 0, TAU); c.fill();
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'justguard') {
      // 금빛 저스트 가드 파문
      const k2 = Math.max(0, f.life / f.dur);
      c.save(); c.translate(f.x, f.y);
      c.globalAlpha = k2 * .95;
      c.strokeStyle = '#ffe9a8'; c.shadowColor = '#ffe9a8'; c.shadowBlur = 22 * S;
      c.lineWidth = 4 * S * k2;
      c.beginPath(); c.arc(0, 0, f.r * (1.15 + (1 - k2) * 2.2), 0, TAU); c.stroke();
      c.rotate((1 - k2) * 1.2);
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        const r0 = f.r * (1.1 + (1 - k2) * .6), r1 = f.r * (1.9 + (1 - k2) * 2.6);
        c.lineWidth = 2.4 * S * k2;
        c.beginPath();
        c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        c.stroke();
      }
      c.fillStyle = 'rgba(255,255,255,' + (k2 * .5).toFixed(3) + ')';
      c.beginPath(); c.arc(0, 0, f.r * (1 + (1 - k2) * 1.4), 0, TAU); c.fill();
      // 중심 별폭발
      c.rotate(-(1 - k2) * 1.6);
      const sr = f.r * (1.12 + (1 - k2) * 1.9);
      c.fillStyle = 'rgba(255,247,214,' + (k2 * .62).toFixed(3) + ')';
      c.shadowColor = '#ffe9a8'; c.shadowBlur = 26 * S;
      c.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * TAU;
        const rr = i % 2 ? sr * .26 : sr;
        if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      c.closePath(); c.fill();
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(0, 0, f.r * .26 * k2, 0, TAU); c.fill();
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'guardbreak' || f.t === 'guardcrush') {
      // 가드 붕괴 — 부서진 장벽 조각
      const k2 = Math.max(0, f.life / f.dur);
      const grow = 1.1 + (1 - k2) * 1.6;
      c.save(); c.translate(f.x, f.y);
      c.globalAlpha = Math.min(1, k2 * 1.6);
      c.strokeStyle = f.color || '#bfefff';
      c.shadowColor = f.color || '#bfefff'; c.shadowBlur = 18 * S;
      c.lineWidth = 2.6 * S * k2;
      c.beginPath(); c.arc(0, 0, f.r * grow, 0, TAU); c.stroke();
      c.shadowBlur = 0;
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * TAU + (1 - k2) * .6;
        const rad = f.r * (1.05 + (1 - k2) * 1.5) * (.85 + (i % 3) * .12);
        const sz = f.r * .34 * k2;
        c.save();
        c.translate(Math.cos(a) * rad, Math.sin(a) * rad);
        c.rotate(a + k2 * 2);
        c.globalAlpha = Math.min(1, k2 * 1.5);
        c.fillStyle = i % 2 ? (f.color2 || '#7fe6ff') : (f.color || '#bfefff');
        c.beginPath();
        c.moveTo(0, -sz); c.lineTo(sz * .8, sz * .4); c.lineTo(-sz * .7, sz * .7);
        c.closePath(); c.fill();
        c.restore();
      }
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'ko') {
      c.globalAlpha = k;
      c.strokeStyle = f.color; c.shadowColor = f.color; c.shadowBlur = 24 * S;
      c.lineWidth = 8 * S * k;
      c.beginPath(); c.arc(f.x, f.y, f.r * (1 + (1 - k) * 4), 0, TAU); c.stroke();
      c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'poof') {
      /* 소환수가 연기와 함께 사라진다 (#5158) — 부풀어 오르는 연기 뭉치 + 짧은 흰 섬광 */
      const t = 1 - k;                       /* 0 = 막 생김 → 1 = 다 사라짐 */
      const R = f.r * (.38 + .92 * Math.pow(t, .6));
      c.save(); c.translate(f.x, f.y);
      c.globalAlpha = k * .5;
      c.fillStyle = f.color || '#e8ddf2';
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * TAU + (f.seed || 0) * .37;
        const rr = R * (.26 + .20 * ((i % 3) + 1));
        c.beginPath();
        c.arc(Math.cos(a) * R * .40, Math.sin(a) * R * .40 - t * 10 * S, rr * (.72 + t * .5), 0, TAU);
        c.fill();
      }
      c.globalAlpha = k * k * .85;
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(0, 0, R * .40 * (1 - t * .55), 0, TAU); c.fill();
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'ice') {
      const rad = (f.r2 || f.r * 2) * (1.15 - k * .15);
      c.save(); c.translate(f.x, f.y);
      c.globalAlpha = k * .9; c.strokeStyle = f.color; c.lineWidth = 2 * S;
      c.shadowColor = f.color; c.shadowBlur = 16 * S;
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU + .3;
        const rr = rad * (.55 + (i % 3) * .18);
        c.beginPath();
        c.moveTo(Math.cos(a) * rad * .16, Math.sin(a) * rad * .16);
        c.lineTo(Math.cos(a - .12) * rr * .6, Math.sin(a - .12) * rr * .6);
        c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        c.lineTo(Math.cos(a + .12) * rr * .6, Math.sin(a + .12) * rr * .6);
        c.closePath(); c.stroke();
      }
      c.globalAlpha = k * .3;
      c.beginPath(); c.arc(0, 0, rad * .9, 0, TAU); c.stroke();
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'hair') {
      const L = f.len * (.9 + (1 - k) * .16);
      c.save(); c.translate(f.x, f.y); c.rotate(f.ang);
      c.globalAlpha = Math.min(1, k * 1.6);
      c.strokeStyle = f.color; c.shadowColor = f.color; c.shadowBlur = 12 * S;
      c.lineCap = 'round';
      const n = f.tongue ? 1 : 3;
      for (let i = 0; i < n; i++) {
        const off = f.tongue ? 0 : (i - 1) * 7 * S;
        c.lineWidth = (f.tongue ? 7.5 : 3.2) * S;
        c.beginPath();
        c.moveTo(0, off);
        c.quadraticCurveTo(L * .35, off + 20 * S * Math.sin(i + 1), L * .66, off - 9 * S);
        c.quadraticCurveTo(L * .86, off - 18 * S, L, off);
        c.stroke();
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'chain') {
      const L = f.len * (.92 + (1 - k) * .08);
      c.save(); c.translate(f.x, f.y); c.rotate(f.ang);
      c.globalAlpha = Math.min(1, k * 1.5);
      c.strokeStyle = f.color; c.shadowColor = f.color; c.shadowBlur = 10 * S;
      c.lineWidth = 2.4 * S;
      for (let d = 9 * S; d < L; d += 13 * S) {
        c.beginPath(); c.ellipse(d, 0, 6 * S, 3.6 * S, 0, 0, TAU); c.stroke();
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'claw') {
      c.save(); c.translate(f.x, f.y); c.rotate(f.ang);
      c.globalAlpha = Math.min(1, k * 1.4);
      c.strokeStyle = f.color; c.shadowColor = f.color; c.shadowBlur = 14 * S;
      c.lineWidth = 3 * S; c.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        c.beginPath();
        c.moveTo(f.len * .12, i * 8 * S);
        c.quadraticCurveTo(f.len * .6, i * 13 * S, f.len, i * 6 * S);
        c.stroke();
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'slam') {
      c.save(); c.translate(f.x, f.y);
      c.globalAlpha = k * .9; c.strokeStyle = f.color; c.lineWidth = 3 * S;
      c.shadowColor = f.color; c.shadowBlur = 16 * S;
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * TAU + .2;
        const len = f.r * (2.4 + (i % 4) * .5) * (1.1 - k * .1);
        c.beginPath();
        c.moveTo(Math.cos(a) * f.r * .8, Math.sin(a) * f.r * .8);
        c.lineTo(Math.cos(a + .06) * len * .6, Math.sin(a + .06) * len * .6);
        c.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        c.stroke();
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'hammer') {
      /* 🦇 스피드왜건 4타 «대형 망치 내려찍기» (#10629)
         탑다운 화면 — 뒤 위에서 크게 젖힌 자루가 앞 절반(0.16초)에 묵직하게 가속하며
         찍히는 자리로 내려온다. 쇠머리는 자루에 수직으로 달린 큰 블록.
         f.stuck — 바닥에 찍힌 뒤(판정이 터진 뒤) 그 자리에 박혀 있는 모습 */
      const pr = 1 - k;                                   /* 0 → 1 */
      const LAND = .45;                                   /* 찍히는 순간 — 그 뒤로는 바닥에 박혀 있다 */
      const sw = f.stuck ? 1 : Math.pow(Math.min(1, pr / LAND), 1.8);
      const A = f.ang;
      const pivX = f.x - Math.cos(A) * 62 * S;
      const pivY = f.y - Math.sin(A) * 62 * S - 104 * S;
      const base = Math.atan2(f.y - pivY, f.x - pivX);
      const a0 = base - 2.35;
      const a = a0 + (base - a0) * sw;
      const len = Math.hypot(f.x - pivX, f.y - pivY);
      const alpha = Math.min(1, k * 2.4);
      const HW = 16 * S, HL = 30 * S;                     /* 쇠머리 — 자루에 수직인 큰 블록 */
      /* 쇠머리 밑 그림자 — 땅에 닿는 무게가 보이게 */
      c.save();
      c.globalAlpha = alpha * .35;
      c.fillStyle = '#000';
      c.beginPath();
      c.ellipse(f.x + 4 * S, f.y + 9 * S, HL * .95, HL * .5, base, 0, TAU);
      c.fill();
      c.restore();
      if (!f.stuck) {
        /* 호 자취 — 무거운 쇳덩이가 지나간 길 */
        c.globalAlpha = .12 + .38 * k;
        c.strokeStyle = '#ffd889'; c.lineWidth = 11 * S; c.lineCap = 'round';
        c.shadowColor = '#ffd889'; c.shadowBlur = 18 * S;
        c.beginPath(); c.arc(pivX, pivY, len, a0, Math.max(a0, a)); c.stroke();
        c.shadowBlur = 0;
        /* 잔상 3겹 */
        for (let i = 1; i <= 3; i++) {
          const aa = a - (base - a0) * .06 * i;
          c.globalAlpha = Math.max(0, (.34 - i * .085)) * Math.min(1, k * 2);
          c.strokeStyle = '#fff3d0'; c.lineWidth = (8 - i * 1.7) * S;
          c.beginPath();
          c.moveTo(pivX + Math.cos(aa) * len * .32, pivY + Math.sin(aa) * len * .32);
          c.lineTo(pivX + Math.cos(aa) * len * .98, pivY + Math.sin(aa) * len * .98);
          c.stroke();
        }
      }
      /* 자루 + 쇠머리 */
      c.save();
      c.globalAlpha = alpha;
      c.translate(pivX, pivY); c.rotate(a);
      const gh = c.createLinearGradient(0, -6 * S, 0, 6 * S);
      gh.addColorStop(0, '#8a5a2a'); gh.addColorStop(.45, '#e0a659'); gh.addColorStop(1, '#6b4220');
      c.fillStyle = gh;
      c.fillRect(-4 * S, -5.4 * S, len + 6 * S, 10.8 * S);
      /* 손잡이 감개 · 머리 쪽 쐐기 */
      c.fillStyle = '#4a2d12'; c.fillRect(-8 * S, -6.6 * S, 16 * S, 13.2 * S);
      c.fillStyle = '#3b424c'; c.fillRect(len - 32 * S, -7 * S, 7 * S, 14 * S);
      /* 쇠머리 */
      c.save(); c.translate(len, 0);
      const gm = c.createLinearGradient(0, -HL, 0, HL);
      gm.addColorStop(0, '#f6fafd'); gm.addColorStop(.38, '#c3d1e0');
      gm.addColorStop(.7, '#7f8fa2'); gm.addColorStop(1, '#46505c');
      c.fillStyle = gm;
      c.fillRect(-HW * .7, -HL, HW * 1.4, HL * 2);
      c.strokeStyle = '#1d232b'; c.lineWidth = 2.6 * S;
      c.strokeRect(-HW * .7, -HL, HW * 1.4, HL * 2);
      /* 쇠 앞면 윤 — 한 번 더 밝게 */
      c.globalAlpha = alpha * .9; c.fillStyle = '#ffffff';
      c.fillRect(-HW * .55, -HL + 5 * S, HW * 1.1, 8 * S);
      c.globalAlpha = alpha; c.fillStyle = '#39424e';
      c.fillRect(-HW * .7, HL - 10 * S, HW * 1.4, 10 * S);
      /* 못 · 쐐기 자국 */
      c.fillStyle = '#8d9aab';
      c.beginPath(); c.arc(0, -HL + 17 * S, 3.6 * S, 0, TAU); c.fill();
      c.beginPath(); c.arc(0, HL - 21 * S, 3.6 * S, 0, TAU); c.fill();
      /* 자루 끝이 머리를 꿰뚫는 표시 */
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.fillRect(-HW * .2, -HL + 2 * S, HW * .4, HL * 2 - 4 * S);
      c.restore();
      c.restore();
      c.globalAlpha = 1;
    } else if (f.t === 'cleave') {
      // PLUCK 180° 베기 — 초승달 모양 검기
      const R = f.r * (1 + (1 - k) * .06);
      const inner = R * .44, outer = R;
      c.save(); c.translate(f.x, f.y); c.rotate(f.ang);
      c.globalAlpha = Math.min(1, k * 1.5);
      const g = c.createRadialGradient(0, 0, inner, 0, 0, outer);
      g.addColorStop(0, 'rgba(255,227,138,0)');
      g.addColorStop(.5, 'rgba(255,240,190,.5)');
      g.addColorStop(.84, 'rgba(255,255,255,.96)');
      g.addColorStop(1, 'rgba(255,227,138,.2)');
      c.fillStyle = g;
      c.shadowColor = '#ffe38a'; c.shadowBlur = 26 * S;
      c.beginPath();
      c.arc(0, 0, outer, -Math.PI / 2, Math.PI / 2);
      c.arc(0, 0, inner, Math.PI / 2, -Math.PI / 2, true);
      c.closePath(); c.fill();
      c.shadowBlur = 0;
      for (const kk of [0, 1]) {
        const wid = 3.2 * S * Math.min(1, k * 1.4) * (kk ? .65 : 1);
        c.strokeStyle = kk ? '#ffd98a' : '#ffffff';
        c.lineWidth = wid;
        c.beginPath();
        c.arc(0, 0, outer * (kk ? .9 : .985), -Math.PI / 2 + (kk ? .12 : .03), Math.PI / 2 - (kk ? .12 : .03));
        c.stroke();
      }
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'shockwave') {
      const e = 1 - k;
      const rr = f.r * (.3 + .7 * e);
      c.save();
      const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, rr);
      g.addColorStop(0, 'rgba(255,252,228,' + Math.min(.85, .8 * Math.pow(k, .6)).toFixed(3) + ')');
      g.addColorStop(.5, 'rgba(255,205,110,' + Math.min(.6, .45 * Math.pow(k, .6)).toFixed(3) + ')');
      g.addColorStop(.92, 'rgba(255,150,60,' + Math.min(.34, .26 * k).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(255,150,60,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(f.x, f.y, rr, 0, TAU); c.fill();
      c.globalAlpha = Math.min(1, k * 1.5);
      c.strokeStyle = f.color; c.lineWidth = 11 * S * Math.max(.35, k);
      c.shadowColor = f.color; c.shadowBlur = 30 * S;
      c.beginPath(); c.arc(f.x, f.y, rr, 0, TAU); c.stroke();
      c.shadowBlur = 0;
      c.globalAlpha = Math.min(1, k * 1.7);
      c.strokeStyle = '#fff'; c.lineWidth = 3.4 * S * Math.max(.3, k);
      c.beginPath(); c.arc(f.x, f.y, rr * .82, 0, TAU); c.stroke();
      c.globalAlpha = Math.min(1, k * 1.6);
      c.strokeStyle = f.color; c.lineWidth = 3.4 * S * Math.max(.3, k);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU + .2;
        c.beginPath();
        c.moveTo(f.x + Math.cos(a) * rr * .78, f.y + Math.sin(a) * rr * .78);
        c.lineTo(f.x + Math.cos(a) * rr * 1.2, f.y + Math.sin(a) * rr * 1.2);
        c.stroke();
      }
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'grandslash') {
      const e = 1 - k;
      c.save(); c.translate(f.x, f.y); c.rotate(f.ang);
      const L = f.len * (.45 + .75 * Math.min(1, e * 2.2));
      const w = (f.thick ? 40 : 26) * S * Math.max(.35, k);
      c.globalAlpha = Math.min(1, k * 1.3);
      const g = c.createLinearGradient(-L / 2, 0, L / 2, 0);
      g.addColorStop(0, 'rgba(255,246,207,0)');
      g.addColorStop(.18, 'rgba(255,246,207,.95)');
      g.addColorStop(.5, '#fff');
      g.addColorStop(.82, 'rgba(255,246,207,.95)');
      g.addColorStop(1, 'rgba(255,246,207,0)');
      c.fillStyle = g;
      c.shadowColor = f.color; c.shadowBlur = 30 * S;
      c.beginPath();
      c.moveTo(-L / 2, -w * .12); c.quadraticCurveTo(0, -w, L / 2, -w * .04);
      c.lineTo(L / 2, w * .04); c.quadraticCurveTo(0, w, -L / 2, w * .12);
      c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.95)';
      c.beginPath();
      c.moveTo(-L * .45, 0);
      c.quadraticCurveTo(0, -w * .3, L * .45, 0);
      c.quadraticCurveTo(0, w * .3, -L * .45, 0);
      c.closePath(); c.fill();
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'blink') {
      const e = 1 - k;
      c.save(); c.translate(f.x, f.y);
      c.globalAlpha = k * .85;
      c.strokeStyle = f.color; c.lineWidth = 3 * S * k;
      c.shadowColor = f.color; c.shadowBlur = 18 * S;
      c.beginPath(); c.arc(0, 0, f.r * (1 + e * 1.2), 0, TAU); c.stroke();
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU;
        c.beginPath();
        c.moveTo(Math.cos(a) * f.r * .6, Math.sin(a) * f.r * .6);
        c.lineTo(Math.cos(a) * f.r * (1.5 + e * 1.6), Math.sin(a) * f.r * (1.5 + e * 1.6));
        c.stroke();
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'burnmark') {
      const e = 1 - k;
      c.save(); c.translate(f.x, f.y); c.rotate(B.t * 2.2);
      c.globalAlpha = k * .9;
      c.strokeStyle = f.color; c.lineWidth = 2.6 * S;
      c.shadowColor = '#ffb03a'; c.shadowBlur = 16 * S;
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU;
        c.beginPath();
        c.arc(0, 0, f.r * (1 + e * .5), a, a + .55);
        c.stroke();
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'tornado') {
      /* 황금 파문 회오리 — 위로 솟는 소용돌이 */
      const e = 1 - k;
      const t0 = (GS.B ? GS.B.t : 0);
      c.save();
      c.translate(f.x, f.y);
      c.globalAlpha = k * .9;
      const R = f.r * (.88 + e * .4) * (f.big ? 1.25 : 1);
      const Hh = R * (f.big ? 2.9 : 1.9);
      c.shadowColor = '#ffb03a'; c.shadowBlur = 16 * S;
      const spin = (f.spin || 0) + t0 * 11;
      /* 회오리 몸통 */
      const g = c.createLinearGradient(0, -Hh * .55, 0, Hh * .55);
      g.addColorStop(0, 'rgba(255,246,207,.10)');
      g.addColorStop(.45, 'rgba(255,210,63,.38)');
      g.addColorStop(1, 'rgba(255,160,40,.55)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, -Hh * .55);
      c.quadraticCurveTo(R * .9, -Hh * .22, R * .55, Hh * .55);
      c.lineTo(-R * .55, Hh * .55);
      c.quadraticCurveTo(-R * .9, -Hh * .22, 0, -Hh * .55);
      c.closePath(); c.fill();
      /* 소용돌이 줄기 */
      c.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        c.strokeStyle = i === 1 ? '#fff6cf' : '#ffd23f';
        c.lineWidth = (i === 1 ? 2.4 : 1.8) * S;
        c.beginPath();
        for (let s = 0; s <= 12; s++) {
          const v = s / 12;
          const yy = -Hh * .55 + v * Hh * 1.1;
          const rr = R * (.12 + v * .78);
          const aa = spin + i * (TAU / 3) + v * 7.2;
          const xx = Math.cos(aa) * rr;
          if (s === 0) c.moveTo(xx, yy); else c.lineTo(xx, yy);
        }
        c.stroke();
      }
      /* 위로 솟는 불티 */
      c.fillStyle = '#fff6cf';
      for (let i = 0; i < 4; i++) {
        const aa = spin * 1.7 + i * 1.9;
        const v = ((t0 * 2.2 + i * .31) % 1);
        const yy = -Hh * .55 + v * Hh * .5;
        const rr = R * (.2 + v * .5);
        c.globalAlpha = k * (1 - v) * .9;
        c.beginPath(); c.arc(Math.cos(aa) * rr, yy, 2.2 * S * (1 - v * .5), 0, TAU); c.fill();
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'hamonmax') {
      const e = 1 - k;
      c.save(); c.translate(f.x, f.y);
      c.globalAlpha = k * .9;
      c.strokeStyle = '#ffe38a'; c.lineWidth = 4 * S * k;
      c.shadowColor = '#ffb03a'; c.shadowBlur = 26 * S;
      c.beginPath(); c.arc(0, 0, f.r * (1.1 + e * 2.6), 0, TAU); c.stroke();
      c.rotate(B.t * 1.4);
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * TAU;
        const r0 = f.r * (1 + e * .8), r1 = f.r * (1.5 + e * 2.4) * (i % 2 ? .9 : 1);
        c.lineWidth = (i % 2 ? 2 : 3.4) * S * k;
        c.beginPath();
        c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        c.stroke();
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'hamonmote') {
      c.globalAlpha = Math.min(1, k * 1.4);
      c.fillStyle = f.color;
      c.shadowColor = f.color; c.shadowBlur = 10 * S;
      c.beginPath(); c.arc(f.x, f.y, 2.2 * S * (.6 + k), 0, TAU); c.fill();
      c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'domainrise') {
      const e = 1 - k;
      c.save(); c.translate(f.x, f.y);
      c.globalAlpha = k * .55;
      const g = c.createRadialGradient(0, 0, 0, 0, 0, f.r);
      g.addColorStop(0, 'rgba(255,255,255,.5)');
      g.addColorStop(.5, 'rgba(255,120,70,.35)');
      g.addColorStop(1, 'rgba(120,10,30,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(0, 0, f.r * (.4 + e * .8), 0, TAU); c.fill();
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'bdimpact') {
      const r = (22 + (f.dmg || 5) * 1.7) * S * (1.15 - .15 * (1 - k));
      c.save(); c.globalAlpha = k; c.translate(f.x, f.y); c.rotate(f.ang);
      c.fillStyle = '#fff'; c.shadowColor = f.color; c.shadowBlur = 18 * S;
      c.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU;
        const rr = i % 2 === 0 ? r : r * .42;
        if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      c.closePath(); c.fill();
      c.strokeStyle = f.color; c.lineWidth = 5 * S * k;
      c.beginPath();
      if (f.style === 'slash' || f.style === 'scalpel' || f.style === 'hair') {
        c.arc(0, 0, r * .82, -1.15, 1.15); c.stroke();
      } else if (f.style === 'beam') {
        c.moveTo(-r * 1.7, 0); c.lineTo(r * 1.7, 0); c.stroke();
      } else if (f.style === 'chain') {
        c.ellipse(0, 0, r * 1.15, r * .5, 0, 0, TAU); c.stroke();
      } else if (f.style === 'claw' || f.style === 'viper') {
        for (let i = -1; i <= 1; i++) { c.moveTo(-r * .75, i * r * .35); c.lineTo(r * .85, i * r * .45); }
        c.stroke();
      } else {
        c.arc(0, 0, r * .72, 0, TAU); c.stroke();
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'bdfin') {
      const grow = 1.25 - k * .25;
      c.save(); c.globalAlpha = Math.min(1, k * 1.35); c.translate(f.x, f.y);
      const R = 145 * S * grow;
      const g = c.createRadialGradient(0, 0, 0, 0, 0, R);
      g.addColorStop(0, 'rgba(255,255,255,.95)');
      g.addColorStop(.34, f.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
      c.rotate(f.ang);
      c.strokeStyle = '#fff'; c.lineWidth = 8 * S * k; c.lineCap = 'round';
      c.shadowColor = f.color; c.shadowBlur = 26 * S;
      for (let i = -3; i <= 3; i++) {
        const a = i * .22;
        c.beginPath();
        c.moveTo(-R * .4, Math.sin(a) * R * .3);
        c.lineTo(R * (1.1 - Math.abs(i) * .08), Math.sin(a) * R * .55);
        c.stroke();
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'timestopwave') {
      /* 시간 정지가 퍼지는 파형 — 푸른 기둥 + 빙글 도는 잔상 */
      c.save();
      c.globalAlpha = k * .75;
      c.strokeStyle = f.color; c.lineWidth = (2 + 6 * k) * S;
      c.shadowColor = '#dff4ff'; c.shadowBlur = 24 * S;
      const R1 = f.r * (2 + (1 - k) * 26);
      c.beginPath(); c.arc(f.x, f.y, R1, 0, TAU); c.stroke();
      c.globalAlpha = k * .38;
      c.lineWidth = 1.6 * S;
      for (let i = 0; i < 3; i++) {
        c.beginPath(); c.arc(f.x, f.y, R1 * (1.0 + i * .16), 0, TAU); c.stroke();
      }
      c.globalAlpha = k * .5;
      const g2 = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, R1 * .9);
      g2.addColorStop(0, 'rgba(235,250,255,.5)');
      g2.addColorStop(1, 'rgba(150,210,255,0)');
      c.fillStyle = g2;
      c.beginPath(); c.arc(f.x, f.y, R1 * .9, 0, TAU); c.fill();
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'roller') {
      /* DIO 필살기 — 하늘에서 떨어지는 로드롤러 */
      const im = ROLLER_IMG;
      const fall = k;                       // 1 → 0 으로 떨어짐
      const y = f.y - fall * 560 * S;
      c.save();
      c.globalAlpha = Math.min(1, (1 - k) * 6 + .35);
      if (im && im.complete && im.naturalWidth) {
        const w = f.r * 1.75, h = w * (im.naturalHeight / im.naturalWidth);
        c.translate(f.x, y);
        c.rotate((1 - k) * 1.6);
        c.shadowColor = '#ffd35c'; c.shadowBlur = 26 * S;
        c.drawImage(im, -w / 2, -h / 2, w, h);
      } else {
        c.translate(f.x, y);
        c.fillStyle = '#c9912a';
        c.beginPath(); c.arc(0, 0, f.r * .7, 0, TAU); c.fill();
        c.strokeStyle = '#ffe9a8'; c.lineWidth = 4 * S; c.stroke();
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'waterwave') {
      /* 슈욱 — 터콰이즈 물결 기둥이 앞으로 훑고 지나간다 */
      const p = 1 - k;                              /* 0 → 1 : 앞으로 나아간 거리 */
      const S2 = GS.S;
      const cx = f.x + Math.cos(f.ang) * f.len * p;
      const cy = f.y + Math.sin(f.ang) * f.len * p;
      const w = (f.len * .20 + 30 * S2) * (.6 + .4 * k);
      c.save();
      c.translate(cx, cy); c.rotate(f.ang);
      c.globalAlpha = Math.min(1, k * 1.5);
      /* 물기둥 몸통 */
      const g = c.createLinearGradient(-w, 0, w, 0);
      g.addColorStop(0, 'rgba(120,245,255,0)');
      g.addColorStop(.3, 'rgba(150,250,255,.6)');
      g.addColorStop(.5, 'rgba(255,255,255,.95)');
      g.addColorStop(.7, 'rgba(110,238,245,.6)');
      g.addColorStop(1, 'rgba(120,245,255,0)');
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(0, 0, w * .46, w * 1.34, 0, 0, TAU);
      c.fill();
      /* 앞머리 물마루 — 하얀 거품 */
      c.fillStyle = 'rgba(255,255,255,' + (.5 * k).toFixed(3) + ')';
      c.beginPath();
      c.ellipse(w * .18, 0, w * .16, w * 1.1, 0, 0, TAU);
      c.fill();
      /* 파도 갈기 — 진행 방향으로 퍼지는 물살 */
      c.strokeStyle = '#eafeff'; c.lineWidth = 3.2 * S2 * Math.max(.3, k);
      c.shadowColor = '#7ef2ea'; c.shadowBlur = 18 * S2;
      for (let i = -2; i <= 2; i++) {
        c.globalAlpha = Math.min(1, k * 1.2) * (i === 0 ? 1 : .6);
        c.beginPath();
        c.arc(0, i * w * .34, w * (.55 + Math.abs(i) * .12), -1.1, 1.1);
        c.stroke();
      }
      c.restore(); c.shadowBlur = 0; c.globalAlpha = 1;
    } else if (f.t === 'waterburst') {
      /* 퍼억!! — 맞은 자리에서 솟는 물보라 */
      const e = 1 - k, R = f.r * (.45 + .85 * e);
      c.save();
      const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, R);
      g.addColorStop(0, 'rgba(255,255,255,' + (.85 * k).toFixed(3) + ')');
      g.addColorStop(.45, 'rgba(150,250,255,' + (.55 * k).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(80,200,230,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(f.x, f.y, R, 0, TAU); c.fill();
      /* 튀는 물방울 */
      c.globalAlpha = Math.min(1, k * 1.4);
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * TAU + .4;
        const d = R * (.5 + .55 * ((i * 7) % 5) / 4) * e;
        const r = (2.2 + ((i * 3) % 4)) * S * k;
        c.fillStyle = i % 3 ? '#d8fffb' : '#ffffff';
        c.beginPath(); c.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * .8, r, 0, TAU); c.fill();
      }
      c.restore(); c.globalAlpha = 1;
    } else if (f.t === 'waterrise') {
      /* 외침 순간 — 발밑에서 솟는 물기둥 */
      const e = 1 - k;
      const h = f.r * (1.6 + 2.6 * e);
      c.save();
      c.globalAlpha = Math.min(1, k * 1.3);
      const g = c.createLinearGradient(f.x, f.y - h, f.x, f.y + f.r * .6);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(.45, 'rgba(160,252,255,.55)');
      g.addColorStop(1, 'rgba(90,220,240,.25)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(f.x - f.r * .5, f.y + f.r * .6);
      for (let i = 0; i <= 8; i++) {
        const t = i / 8, xx = f.x + Math.sin(t * 6 + B.now * 9) * f.r * .28 + (t - .5) * f.r * .9;
        c.lineTo(xx, f.y + f.r * .6 - h * t);
      }
      c.lineTo(f.x + f.r * .5, f.y + f.r * .6);
      c.closePath(); c.fill();
      c.restore(); c.globalAlpha = 1;
    }
  }
}

/* ---------- floating numbers ---------- */
function drawNumbers(c, B) {
  const S = GS.S;
  c.textAlign = 'center';
  for (const n of B.nums) {
    const k = Math.max(0, n.life / n.max);
    const pop = k > .8 ? 1 + (k - .8) * 1.6 : 1;
    c.globalAlpha = Math.min(1, k * 1.8);
    c.font = `900 ${Math.round(n.size * S * pop)}px system-ui,-apple-system,sans-serif`;
    c.lineWidth = 4 * S; c.strokeStyle = 'rgba(0,0,0,.85)';
    c.strokeText(n.text, n.x, n.y);
    c.fillStyle = n.color;
    c.fillText(n.text, n.x, n.y);
  }
  c.globalAlpha = 1;
}

/* ---------- manga speech bubbles ---------- */
const BUB_FONT = "'Pretendard','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',system-ui,sans-serif";

function wrapBubble(c, text, maxW, maxLines) {
  const out = [];
  let line = '';
  let cut = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (line && c.measureText(line + ch).width > maxW) {
      const sp = line.lastIndexOf(' ');
      if (sp > 1 && line.length - sp <= 10) {
        out.push(line.slice(0, sp));
        line = line.slice(sp + 1) + ch;
      } else {
        out.push(line);
        line = ch === ' ' ? '' : ch;
      }
      if (out.length >= maxLines) { cut = true; break; }
    } else {
      line += ch;
    }
  }
  if (line && out.length < maxLines) out.push(line);
  if (cut && out.length) out[out.length - 1] = out[out.length - 1].replace(/[\s,·]+$/, '') + '…';
  return out.length ? out : [text];
}

function bubblePath(c, x, y, w, h, r, tail) {
  c.beginPath();
  if (tail.dir === 'down') {
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(tail.x + tail.w, y + h);
    c.lineTo(tail.tx, tail.ty);
    c.lineTo(tail.x - tail.w, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
  } else {
    c.moveTo(x + r, y);
    c.lineTo(tail.x - tail.w, y);
    c.lineTo(tail.tx, tail.ty);
    c.lineTo(tail.x + tail.w, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
  }
  c.closePath();
}

function drawBubbles(c, B) {
  const list = B.bubbles;
  if (!list || !list.length) return;
  const S = GS.S, cam = cameraFor(B), W = GS.W, H = GS.H;
  const cap = bubbleCap(B);
  const ordered = list.slice().sort((p, q) => p.pri - q.pri);
  /* 내가 조준 중일 때는 내 말풍선을 감춰 조준 범위를 가리지 않게 한다 */
  const filtered = AIM.active && B.player ? ordered.filter(x => !(x.b && x.b.isPlayer)) : ordered;
  const shown = filtered.slice(Math.max(0, filtered.length - cap));
  const topLimit = B.bd ? 42 : ((B.bounds && (B.bounds.ww > GS.W + .5 || B.bounds.wh > GS.H + .5)) ? 8 : Math.max(6, B.bounds.y - 20));
  const placed = [];

  for (const it of shown) {
    const b = it.b;
    const k = clamp(it.life / it.max, 0, 1);
    const inK = Math.min(1, (1 - k) / .16);
    const outK = Math.min(1, k / BUBBLE.fade);
    const alpha = Math.min(inK, outK);
    if (alpha <= .02) continue;

    const sx = (b.x - cam.x) * cam.z + cam.x + (cam.px || 0);
    const sy = (b.y - cam.y) * cam.z + cam.y + (cam.py || 0);
    const sr = b.r * cam.z;

    const fs = Math.max(11.5, Math.min(16.5, 13.2 * S));
    c.font = `900 ${fs}px ${BUB_FONT}`;
    const maxW = Math.min(W * .62, 232 * S);
    const lines = wrapBubble(c, it.text, maxW, 3);
    let tw = 0;
    for (const l of lines) tw = Math.max(tw, c.measureText(l).width);
    const padX = 10 * S, padY = 6.5 * S, lineH = fs * 1.32;
    const bw = Math.min(W - 12, tw + padX * 2 + 4 * S);
    const bh = lines.length * lineH + padY * 2;
    const gap = 14 * S;

    let dir = 'down';
    let by = sy - sr - gap - bh;
    if (by < topLimit) { dir = 'up'; by = sy + sr + gap; }
    if (dir === 'up' && by + bh > H - 62) { dir = 'down'; by = sy - sr - gap - bh; }
    let bx = clamp(sx - bw / 2, 6, Math.max(6, W - 6 - bw));
    // 비트다운 중 공격자 풍선은 피해자 반대쪽으로 비켜서 명장면을 가리지 않게
    if (B.bd && b === B.bd.a && B.bd.v) {
      const vx = (B.bd.v.x - cam.x) * cam.z + cam.x + (cam.px || 0);
      bx = clamp(bx + (sx >= vx ? -1 : 1) * bw * .42, 6, Math.max(6, W - 6 - bw));
    }
    by = clamp(by, 2, Math.max(2, H - bh - 60));

    // 겹치면 위로 밀어 올린다
    for (let tries = 0; tries < 4; tries++) {
      const hit = placed.find(r => bx < r.x + r.w + 4 && bx + bw + 4 > r.x && by < r.y + r.h + 3 && by + bh + 3 > r.y);
      if (!hit) break;
      by = hit.y - bh - 4 * S;
      if (by < topLimit) { by = hit.y + hit.h + 4 * S; }
    }
    if (by < topLimit) by = topLimit;
    placed.push({ x: bx, y: by, w: bw, h: bh });
    it.rx = bx; it.ry = by; it.rw = bw; it.rh = bh;

    const rot = (((it.seed * 13) % 7) - 3) * .011;
    const pop = .87 + .13 * (1 - Math.pow(1 - inK, 2));
    const cx = bx + bw / 2, cy = by + bh / 2;
    const dark = VILLAIN_IDS.indexOf(b.char.id) >= 0 && !b.isPlayer;

    // 꼬리 — 공 쪽 화면 좌표를 풍선 로컬 좌표로 되돌린다
    const tipY = dir === 'down' ? sy - sr - 6 * S : sy + sr + 6 * S;
    const dx = sx - cx, dy = tipY - cy;
    const cs = Math.cos(rot), sn = Math.sin(rot);
    const lx = (dx * cs + dy * sn) / pop + bw / 2;
    const ly = (-dx * sn + dy * cs) / pop + bh / 2;
    const tailW = Math.min(11 * S, bw * .17);
    const r = 9 * S;
    const tailInset = Math.min(bw * .5 - 2, r + tailW + 6 * S);
    const tail = { dir, x: clamp(lx, tailInset, bw - tailInset), tx: clamp(lx, 2, bw - 2), ty: ly, w: tailW };

    c.save();
    c.globalAlpha = alpha;
    c.translate(cx, cy);
    c.rotate(rot);
    c.scale(pop, pop);
    c.translate(-bw / 2, -bh / 2);

    // 잉크 그림자
    c.save();
    c.translate(2.2 * S, 3 * S);
    bubblePath(c, 0, 0, bw, bh, r, tail);
    c.fillStyle = 'rgba(0,0,0,.42)';
    c.fill();
    c.restore();

    bubblePath(c, 0, 0, bw, bh, r, tail);
    c.fillStyle = dark ? '#150a1e' : '#fffdf1';
    c.fill();
    c.lineWidth = 3.1 * S;
    c.strokeStyle = '#0d040f';
    c.stroke();
    c.lineWidth = 1.15 * S;
    c.strokeStyle = b.char.color;
    c.stroke();

    // 대사
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `900 ${fs}px ${BUB_FONT}`;
    lines.forEach((ln, i) => {
      const y = padY + lineH * (i + .5) + .5 * S;
      if (dark) {
        c.lineWidth = 3 * S; c.strokeStyle = 'rgba(0,0,0,.55)';
        c.strokeText(ln, bw / 2, y);
        c.fillStyle = '#fff6e2';
      } else {
        c.fillStyle = '#170713';
      }
      c.fillText(ln, bw / 2, y);
    });
    c.restore();
  }
  c.globalAlpha = 1;
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
}

/* ---------- skill callouts ---------- */
function drawCalls(c, B) {
  const S = GS.S;
  const bx = B.bounds;
  /* 연습 더미 패널이 화면 왼쪽 위를 덮을 때는 콜아웃을 그 아래에서 시작한다 */
  let baseY = bx.y + 46 * S;
  const panel = B.mode === 'dummy' && UI.el && UI.el.dpPanel;
  if (panel && !panel.classList.contains('hidden')) {
    const r = panel.getBoundingClientRect();
    if (r.height > 10) baseY = Math.max(baseY, r.bottom + 16 * S);
  }
  let i = 0;
  for (const call of B.calls) {
    const k = call.life / call.max;
    const inK = Math.min(1, (1 - k) * 6);
    const y = baseY + i * 26 * S;
    const size = (call.text.length > 12 ? 15 : 22) * S;
    c.save();
    c.globalAlpha = Math.min(1, k * 2.2) * inK;
    c.translate(GS.W / 2, y);
    c.transform(1, 0, -.22, 1, 0, 0);
    c.font = `900 ${Math.round(size)}px system-ui,-apple-system,sans-serif`;
    c.textAlign = 'center';
    const tw = c.measureText(call.text).width;
    c.fillStyle = 'rgba(8,4,14,.55)';
    c.fillRect(-tw / 2 - 12 * S, -size * .92, tw + 24 * S, size * 1.25);
    c.lineWidth = 6 * S; c.strokeStyle = 'rgba(0,0,0,.85)';
    c.strokeText(call.text, 0, 0);
    c.fillStyle = call.color;
    c.fillText(call.text, 0, 0);
    if (call.sub) {
      c.font = `800 ${Math.round(10 * S)}px system-ui,sans-serif`;
      c.lineWidth = 3 * S;
      c.strokeText(call.sub, 0, 15 * S);
      c.fillStyle = 'rgba(255,255,255,.8)';
      c.fillText(call.sub, 0, 15 * S);
    }
    c.restore();
    i++;
  }
  c.globalAlpha = 1;
}

/* ---------- 콤보 대미지 카드 — 지금까지 누적 대미지 + 방금 들어간 대미지 ----------
   같은 상대를 1초 안에 계속 때리면 숫자가 쌓이고, 1초 막히면 사라진다. */
function drawComboDamage(c, B) {
  const C = B.comboDmg;
  if (!C || C.t <= 0 || C.total <= 0) return;
  if (B.ultPage) return;                       // 만화 페이지가 화면을 덮는 동안은 숨긴다
  const S = GS.S, W = GS.W;
  const fade = Math.min(1, C.t / .16);
  const w = Math.min(134 * S, W * .38);
  const h = 50 * S;
  /* 🗺 화면 좌표에 붙인다 — 무대가 넓어 카메라가 움직여도 늘 오른쪽 위에 (#9001 · #9026)
     미니맵이 있으면 그 왼쪽에 나란히, 없으면 탑바 바로 아래 오른쪽에 */
  const mi = GS._mini;
  let x = W - w - 10;
  let y = ((B.bounds && B.bounds.y) || 68) + (B.bd ? 58 : 3) * S;
  if (mi) {
    if (mi.x - w - 6 > 8) { x = mi.x - w - 6; y = mi.y + (B.bd ? 58 : 0); }
    else { x = mi.right - w; y = mi.bottom + 6; }
  }

  c.save();
  c.globalAlpha = fade;
  roundRect(c, x, y, w, h, 9 * S);
  c.fillStyle = 'rgba(10,5,18,.80)'; c.fill();
  c.lineWidth = 1.5 * S; c.strokeStyle = 'rgba(255,227,138,.5)'; c.stroke();
  roundRect(c, x + 1.5 * S, y + 1.5 * S, w - 3 * S, h - 3 * S, 8 * S);
  c.lineWidth = 1 * S; c.strokeStyle = 'rgba(255,255,255,.07)'; c.stroke();

  /* 라벨 + 타수 */
  c.textAlign = 'left'; c.textBaseline = 'top';
  c.font = `800 ${Math.round(9.5 * S)}px system-ui,-apple-system,sans-serif`;
  c.fillStyle = 'rgba(255,233,168,.82)';
  c.fillText('총 대미지', x + 8 * S, y + 5 * S);
  if (C.hits > 1) {
    c.textAlign = 'right';
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.fillText(C.hits + '타', x + w - 8 * S, y + 5 * S);
  }

  /* 누적 대미지 */
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const tot = String(Math.round(C.total));
  let fsT = 22 * S;
  c.font = `900 ${Math.round(fsT)}px system-ui,-apple-system,sans-serif`;
  const maxT = w * .58;
  if (c.measureText(tot).width > maxT) { fsT *= maxT / c.measureText(tot).width; c.font = `900 ${Math.round(fsT)}px system-ui,-apple-system,sans-serif`; }
  const ty = y + h - 8 * S;
  c.lineWidth = 3.4 * S; c.strokeStyle = 'rgba(0,0,0,.75)';
  c.strokeText(tot, x + 8 * S, ty);
  c.fillStyle = '#fff6cf';
  c.fillText(tot, x + 8 * S, ty);

  /* 방금 들어간 대미지 — 톡 튀어오른다 */
  const pop = 1 + C.pop * .26;
  const dy = -C.pop * 3.2 * S;
  c.save();
  c.translate(x + w - 8 * S, ty + dy);
  c.scale(pop, pop);
  c.textAlign = 'right';
  let fsD = 14 * S;
  const dtext = '+' + Math.round(C.delta) + ' DMG';
  c.font = `900 ${Math.round(fsD)}px system-ui,-apple-system,sans-serif`;
  const maxD = w * .5;
  if (c.measureText(dtext).width > maxD) { fsD *= maxD / c.measureText(dtext).width; c.font = `900 ${Math.round(fsD)}px system-ui,-apple-system,sans-serif`; }
  c.lineWidth = 3.4 * S; c.strokeStyle = 'rgba(0,0,0,.8)';
  c.strokeText(dtext, 0, 0);
  c.fillStyle = '#ff6b6b';
  c.fillText(dtext, 0, 0);
  c.restore();

  c.restore();
  c.globalAlpha = 1;
  c.textBaseline = 'alphabetic';
}

/* ---------- countdown numeral (canvas, big) ---------- */
function drawRoundBanner(c, B) {
  const rb = B.roundBanner;
  if (!rb || rb.t <= 0) return;
  const S = GS.S;
  const k = 1 - clamp(rb.t / (rb.dur || 1.7), 0, 1);
  const pop = k < .16 ? .72 + (k / .16) * .34 : 1.06 - Math.min(.06, (k - .16) * .12);
  const alpha = rb.t < .28 ? rb.t / .28 : 1;
  c.save();
  c.globalAlpha = alpha;
  c.translate(GS.W / 2, GS.H * .40);
  c.scale(pop, pop);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `900 ${Math.round(44 * S)}px system-ui,-apple-system,sans-serif`;
  c.lineWidth = 9 * S; c.strokeStyle = 'rgba(0,0,0,.78)';
  c.strokeText(rb.text, 0, 0);
  c.fillStyle = rb.color || '#ffe38a';
  c.shadowColor = rb.color || '#f2c230'; c.shadowBlur = 28 * S;
  c.fillText(rb.text, 0, 0);
  if (rb.sub) {
    c.shadowBlur = 0;
    c.font = `900 ${Math.round(19 * S)}px system-ui,-apple-system,sans-serif`;
    c.lineWidth = 6 * S;
    c.strokeText(rb.sub, 0, 34 * S);
    c.fillStyle = '#fff4d0';
    c.fillText(rb.sub, 0, 34 * S);
  }
  c.restore();
  c.globalAlpha = 1; c.textBaseline = 'alphabetic';
}

function drawCountdown(c, B) {
  if (B.countdown <= 0) return;
  if (B.roundBanner && B.roundBanner.t > 0) return;   /* ROUND n 배너와 겹치지 않게 */
  const n = Math.ceil(B.countdown);
  const t = B.countdown - Math.floor(B.countdown);
  const scale = .8 + t * .5;
  c.save();
  c.translate(GS.W / 2, GS.H * .42);
  c.scale(scale, scale);
  c.globalAlpha = Math.min(1, t * 3);
  c.font = `900 ${Math.round(72 * GS.S)}px system-ui,-apple-system,sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 10 * GS.S; c.strokeStyle = 'rgba(0,0,0,.7)';
  c.strokeText(String(n), 0, 0);
  c.fillStyle = '#ffe38a';
  c.shadowColor = '#f2c230'; c.shadowBlur = 30 * GS.S;
  c.fillText(String(n), 0, 0);
  c.restore();
  c.globalAlpha = 1; c.textBaseline = 'alphabetic';
}

/* ============================================================
   JONATHAN — 진홍빛 파문 결계 / 만화 컷인
   ============================================================ */
function drawDomains(c, B) {
  const S = GS.S;
  for (const b of B.balls) {
    const d = b.domain;
    if (!d) continue;
    const grow = clamp((SCARLET.dur - d.t) / .35, 0, 1);
    const R = d.r * (.35 + .65 * grow) * (1 + Math.sin(B.t * 5) * .012);
    c.save();
    const g = c.createRadialGradient(d.x, d.y, R * .08, d.x, d.y, R);
    g.addColorStop(0, 'rgba(255,236,180,.30)');
    g.addColorStop(.42, 'rgba(255,120,70,.22)');
    g.addColorStop(.8, 'rgba(214,52,58,.20)');
    g.addColorStop(1, 'rgba(80,10,30,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(d.x, d.y, R, 0, TAU); c.fill();

    // 회전 광선
    c.save();
    c.translate(d.x, d.y); c.rotate(d.spin);
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU;
      const len = R * (i % 2 ? .72 : 1.0);
      c.globalAlpha = .10 + .06 * Math.sin(d.spin * 3 + i);
      c.strokeStyle = i % 3 ? '#ffb03a' : '#ffe38a';
      c.lineWidth = (i % 2 ? 3 : 6) * S;
      c.beginPath();
      c.moveTo(Math.cos(a) * R * .16, Math.sin(a) * R * .16);
      c.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      c.stroke();
    }
    c.restore();
    c.globalAlpha = 1;

    // 테두리
    c.globalAlpha = .85;
    c.strokeStyle = '#ffb03a'; c.lineWidth = 5 * S;
    c.shadowColor = '#ff5a3a'; c.shadowBlur = 24 * S;
    c.beginPath(); c.arc(d.x, d.y, R, 0, TAU); c.stroke();
    c.shadowBlur = 0;
    c.globalAlpha = .9;
    c.strokeStyle = '#ffe38a'; c.lineWidth = 1.6 * S;
    c.beginPath(); c.arc(d.x, d.y, R * .93, 0, TAU); c.stroke();
    c.globalAlpha = 1;
    c.restore();
  }
}

let HALFTONE = null;
function halftonePattern(c) {
  if (HALFTONE) return HALFTONE;
  const t = document.createElement('canvas');
  t.width = 6; t.height = 6;
  const g = t.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,.85)';
  g.beginPath(); g.arc(3, 3, 1.45, 0, Math.PI * 2); g.fill();
  HALFTONE = c.createPattern(t, 'repeat');
  return HALFTONE;
}

function cutinGoro(c, x, y, size, rot, alpha) {
  const now = GS.B ? GS.B.now : 0;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.globalAlpha = alpha;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.font = `900 ${Math.round(size)}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
  for (let i = 0; i < 3; i++) {
    const jx = Math.sin(i * 12.9 + now * 24) * 1.9 * (size / 44);
    const jy = Math.cos(i * 7.3 + now * 28) * 2.3 * (size / 44);
    const sc = 1 + Math.sin(i * 2.1) * .04;
    c.save();
    c.translate(i * size * 1.02 + jx, jy + (i % 2 ? size * .06 : -size * .05));
    c.rotate((i % 2 ? -1 : 1) * .055);
    c.scale(sc, sc);
    c.shadowColor = 'rgba(255,255,255,.5)';
    c.shadowBlur = size * .3;
    c.lineWidth = size * .3;
    c.strokeStyle = 'rgba(16,9,22,.96)';
    c.strokeText('ゴ', 0, 0);
    c.shadowBlur = 0;
    c.lineWidth = size * .13;
    c.strokeStyle = '#241732';
    c.strokeText('ゴ', 0, 0);
    const grd = c.createLinearGradient(0, -size * .52, 0, size * .52);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(.45, '#ffffff');
    grd.addColorStop(1, '#ddd8e6');
    c.fillStyle = grd;
    c.fillText('ゴ', 0, 0);
    c.restore();
  }
  c.restore();
}

function drawCutin(c, B) {
  const cu = B.cutin;
  if (!cu) return;
  const S = GS.S, W = GS.W, H = GS.H, now = B.now;
  const p = clamp(1 - cu.t / cu.dur, 0, 1);
  const alpha = Math.min(1, p / .09) * clamp(cu.t / .16, 0, 1);
  if (alpha <= .01) return;

  c.save();

  /* 1) 아레나를 탈색시키고 회색으로 덮는다 */
  c.globalCompositeOperation = 'saturation';
  c.fillStyle = 'hsl(0,0%,50%)';
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = .5 * alpha;
  c.fillStyle = '#8d8794';
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;

  /* 2) 위아래 흰 스피드 라인 */
  c.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const top = i < 17;
    const band = H * .17;
    const ph1 = Math.floor(now * 18);
    const y = top
      ? H * .01 + (Math.sin(i * 3.77 + ph1 * .37) * .5 + .5) * band
      : H * .82 + (Math.sin(i * 2.31 + ph1 * .29) * .5 + .5) * band;
    const len = W * (.2 + (Math.sin(i * 5.1 + now * 3) * .5 + .5) * .62);
    const x = ((Math.sin(i * 1.7 + Math.floor(now * 12)) * .5 + .5) * (W + len)) - len * .3;
    const a = (.14 + (Math.sin(i * 9.3 + now * 6) * .5 + .5) * .5) * alpha;
    c.strokeStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
    c.lineWidth = (.7 + (i % 4) * .55) * S;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + len, y - len * .022);
    c.stroke();
  }

  /* 3) 기울어진 만화 칸 */
  const rot = -7 * Math.PI / 180;
  const pw = W * 1.17;
  let ph = pw / 1.5;
  const maxH = H * .64;
  if (ph > maxH) ph = maxH;
  const inK = clamp(p / .2, 0, 1);
  const ease = 1 - Math.pow(1 - inK, 3);
  const cx = W * .5 - (1 - ease) * W * .16;
  const cy = H * .5;
  const sc = .94 + .06 * ease;

  c.save();
  c.globalAlpha = alpha;
  c.translate(cx, cy);
  c.rotate(rot);
  c.scale(sc, sc);
  c.fillStyle = '#08050a';
  c.fillRect(-pw / 2 - 9 * S, -ph / 2 - 9 * S, pw + 18 * S, ph + 18 * S);
  c.fillStyle = '#fbfaf6';
  c.fillRect(-pw / 2 - 3.5 * S, -ph / 2 - 3.5 * S, pw + 7 * S, ph + 7 * S);

  const isZep = cu.charId === 'zeppeli';
  const img = isZep ? ZEP_CUTIN_IMG : MANGA_IMG;
  if (img && img.complete && img.naturalWidth) {
    c.save();
    c.beginPath(); c.rect(-pw / 2, -ph / 2, pw, ph); c.clip();
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const kk = Math.max(pw / iw, ph / ih);
    const dw = iw * kk, dh = ih * kk;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, -dw / 2, -dh / 2, dw, dh);
    c.restore();
  } else {
    c.fillStyle = '#fff'; c.fillRect(-pw / 2, -ph / 2, pw, ph);
    c.fillStyle = '#141018';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `900 ${Math.round(ph * .3)}px system-ui,sans-serif`;
    c.fillText('ゴ', 0, 0);
  }
  c.strokeStyle = 'rgba(10,5,12,.9)'; c.lineWidth = 1.4 * S;
  c.strokeRect(-pw / 2 + 2 * S, -ph / 2 + 2 * S, pw - 4 * S, ph - 4 * S);

  /* 체페리 — 만화 칸 아래 기술명 띠 */
  if (isZep) {
    const bh = ph * .195;
    const by = ph / 2 - bh;
    c.fillStyle = 'rgba(7,4,11,.92)';
    c.fillRect(-pw / 2, by, pw, bh);
    c.strokeStyle = '#ffd23f'; c.lineWidth = 1.6 * S;
    c.strokeRect(-pw / 2 + 3 * S, by + 3 * S, pw - 6 * S, bh - 6 * S);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    const f1 = Math.round(bh * .36);
    c.font = `900 ${f1}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
    c.lineWidth = f1 * .24; c.strokeStyle = '#7a1d10';
    c.strokeText('선라이트 옐로우', 0, by + f1 + 7 * S);
    c.fillStyle = '#ffd23f';
    c.fillText('선라이트 옐로우', 0, by + f1 + 7 * S);
    const f2 = Math.round(bh * .44);
    c.font = `900 ${f2}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
    c.lineWidth = f2 * .22; c.strokeStyle = '#6d170c';
    c.strokeText('오버드라이브!!', 0, by + bh - 11 * S);
    c.fillStyle = '#fff6cf';
    c.fillText('오버드라이브!!', 0, by + bh - 11 * S);
  }
  c.textAlign = 'left';
  c.restore();

  /* 4) ゴゴゴ — 칸의 우상단 · 좌하단 (체페리는 아래 띠를 비켜 좌상단) */
  const edgeY = (x, sign) => cy + (x - cx) * Math.tan(rot) + sign * (ph / 2) / Math.cos(rot);
  const gs = Math.max(22, Math.min(50, W * .1));
  cutinGoro(c, W * .58, edgeY(W * .58, -1) - gs * .55, gs, -.15, alpha * .95);
  if (isZep) cutinGoro(c, W * .04, edgeY(W * .04, -1) + gs * .62, gs * .82, -.09, alpha * .9);
  else cutinGoro(c, W * .05, edgeY(W * .05, 1) + gs * .62, gs, -.09, alpha * .92);

  c.restore();
  c.globalAlpha = 1;
}

/* ---------- 체페리 궁극기 컷신 ----------
   사용자가 보낸 애니 클립(5.95~13.66초)에서 뽑은 만화 칸들을 음성 시각에 맞춰 꽂는다.
   마지막 칸은 “오버 드라이브!”와 동시에 터지는 빡! 임팩트 — 아주 짧게 걷힌다. */
function zepCineImg(i) {
  const im = ZEPCINE_IMG[i];
  return (im && im.complete && im.naturalWidth) ? im : null;
}

function drawZepCine(c, B) {
  const C = B.zepCine;
  if (!C || !C.b) return;
  const bd = B.bd;
  if (!bd || bd.a !== C.b) return;
  if (typeof ZEP_CINE === 'undefined' || !ZEP_CINE.cuts) return;
  const a = C.b, S = GS.S, W = GS.W, H = GS.H, now = B.now;
  const at = ultNow(a);
  const cuts = ZEP_CINE.cuts;

  let idx = -1;
  for (let i = 0; i < cuts.length; i++) if (at >= cuts[i].t) idx = i;
  if (idx < 0) return;
  const cut = cuts[idx];
  const nextT = (idx + 1 < cuts.length) ? cuts[idx + 1].t : Infinity;
  const endT = (cut.until != null) ? cut.until : nextT;
  if (at >= endT) return;

  const img = zepCineImg(cut.img);

  /* 1) 아레나를 탈색하고 어둡게 깔아 칸이 튀게 한다 */
  c.save();
  c.globalCompositeOperation = 'saturation';
  c.fillStyle = 'hsl(0,0%,50%)';
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = .62;
  c.fillStyle = '#0a0611';
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;

  if (cut.impact) {
    drawZepImpact(c, W, H, S, at, cut, img, now);
    c.restore();
    return;
  }

  /* 2) 방사형 집중선 */
  const mx = W * .5, my = H * .5;
  c.save();
  c.lineCap = 'round';
  const rays = 44;
  for (let i = 0; i < rays; i++) {
    const ang = i / rays * TAU + Math.sin(now * 1.7 + i) * .02;
    const r0 = Math.min(W, H) * .24;
    const r1 = Math.hypot(W, H) * (.55 + .12 * ((i * 7) % 5) / 4);
    c.globalAlpha = (.05 + .09 * ((i * 3) % 4) / 3);
    c.strokeStyle = i % 5 === 0 ? '#ffe38a' : '#ffffff';
    c.lineWidth = (i % 3 === 0 ? 2.4 : 1.1) * S;
    c.beginPath();
    c.moveTo(mx + Math.cos(ang) * r0, my + Math.sin(ang) * r0);
    c.lineTo(mx + Math.cos(ang) * r1, my + Math.sin(ang) * r1);
    c.stroke();
  }
  c.restore();
  c.globalAlpha = 1;

  /* 3) 만화 칸 — 오른쪽에서 로켓처럼 꽂힌다 */
  const pw = Math.min(W * 1.16, 560);
  const ph = pw / (cut.aps || 1.42);
  const inP = clamp((at - cut.t) / .15, 0, 1);
  const ep = 1 - Math.pow(1 - inP, 3);
  const sc = 1.34 - .34 * ep;
  const rot = (cut.rot || -.05) + (1 - ep) * .10;
  const cx = W * .5 - (1 - ep) * W * .22;
  const cy = H * .50;

  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.scale(sc, sc);

  /* 바깥 검정 잉크 테두리 + 흰 종이 테두리 */
  c.save();
  c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 26 * S; c.shadowOffsetY = 6 * S;
  c.fillStyle = '#07040b';
  c.fillRect(-pw / 2 - 9 * S, -ph / 2 - 9 * S, pw + 18 * S, ph + 18 * S);
  c.restore();
  c.fillStyle = '#fbf8ee';
  c.fillRect(-pw / 2 - 4 * S, -ph / 2 - 4 * S, pw + 8 * S, ph + 8 * S);

  /* 그림 — 칸을 꽉 채우게(cover) */
  c.save();
  c.beginPath(); c.rect(-pw / 2, -ph / 2, pw, ph); c.clip();
  if (img) {
    const push = 1 + .06 * clamp((at - cut.t) / Math.max(.3, endT - cut.t), 0, 1);
    const k = Math.max(pw / img.naturalWidth, ph / img.naturalHeight) * push;
    const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
    c.imageSmoothingQuality = 'high';
    try { c.filter = 'contrast(1.12) saturate(1.2)'; } catch (e) {}
    c.drawImage(img, -dw / 2, -dh / 2 + ph * (cut.dy || 0), dw, dh);
    try { c.filter = 'none'; } catch (e) {}
  } else {
    const g = c.createLinearGradient(0, -ph / 2, 0, ph / 2);
    g.addColorStop(0, '#2b1b3d'); g.addColorStop(1, '#120a1c');
    c.fillStyle = g; c.fillRect(-pw / 2, -ph / 2, pw, ph);
  }
  /* 만화 톤 — 위아래 비네트 + 잉크 덩어리 */
  const vg = c.createLinearGradient(0, -ph / 2, 0, ph / 2);
  vg.addColorStop(0, 'rgba(0,0,0,.36)');
  vg.addColorStop(.28, 'rgba(0,0,0,0)');
  vg.addColorStop(.72, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,.5)');
  c.fillStyle = vg; c.fillRect(-pw / 2, -ph / 2, pw, ph);
  c.restore();

  /* 칸 안쪽 검은 선 */
  c.strokeStyle = 'rgba(8,4,12,.9)';
  c.lineWidth = 1.4 * S;
  c.strokeRect(-pw / 2 + 2 * S, -ph / 2 + 2 * S, pw - 4 * S, ph - 4 * S);

  /* 대사 띠 — 음성에 맞춰 바뀐다 */
  const bh = ph * .215;
  const by = ph / 2 - bh;
  c.fillStyle = 'rgba(6,3,10,.9)';
  c.fillRect(-pw / 2 + 2 * S, by, pw - 4 * S, bh);
  c.strokeStyle = '#ffd23f'; c.lineWidth = 1.6 * S;
  c.strokeRect(-pw / 2 + 5 * S, by + 3 * S, pw - 10 * S, bh - 6 * S);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const fs = cineCaptionSize(c, cut.cap, Math.min(bh * .5, pw * .105), Math.min(pw, W) - 30 * S);
  c.font = `900 ${fs}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
  c.lineWidth = fs * .22; c.strokeStyle = '#6d170c';
  c.strokeText(cut.cap, 0, by + bh / 2 + 1 * S);
  c.fillStyle = '#fff6cf';
  c.fillText(cut.cap, 0, by + bh / 2 + 1 * S);

  /* 칸 위 만화 의성어 */
  const ks = Math.max(20, Math.min(46, W * .1));
  drawMangaKata(c, cut.kata || 'ドン', -pw / 2 + ks * 1.15, -ph / 2 + ks * .78, ks, .12, '#fff', '#20142e');

  c.restore();

  /* 4) 칸 바깥 ゴゴゴ */
  const gs = Math.max(20, Math.min(46, W * .095));
  cutinGoro(c, W * .60, cy - ph * .5 - gs * .5, gs, -.13, Math.min(1, inP * 1.3) * .95);
  cutinGoro(c, W * .05, cy + ph * .5 + gs * .35, gs * .82, -.08, Math.min(1, inP * 1.3) * .9);

  /* 5) 꽂히는 순간의 흰 섬광 */
  if (inP < 1) {
    c.globalAlpha = (1 - inP) * .5;
    c.fillStyle = '#fff';
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;
  }
  c.restore();
}

/* 만화 의성어 글씨 — 검은 테두리 + 흰 몸통 */
/* 대사 띠 글씨 크기 — 긴 대사도 칸 밖으로 넘치지 않게 줄인다 */
function cineCaptionSize(c, text, base, maxW) {
  const fs = Math.max(9, Math.round(base));
  const prev = c.font;
  c.font = `900 ${fs}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
  const w = c.measureText(String(text || '')).width;
  c.font = prev;
  if (!maxW || w <= maxW) return fs;
  return Math.max(8, Math.floor(fs * maxW / w));
}

/* ============================================================
   죠나단 각성 2번 — 물이 차오르고 빠진다
   아레나 바닥부터 수면이 올라오고, 「퍼억!」 뒤에는 아래로 빠진다.
   ============================================================ */
function jonWaterLvl(B) {
  const W = B && B.jonWater;
  return W ? clamp(W.lvl || 0, 0, 1) : 0;
}

function waterSurfaceY(B, lvl) {
  const bx = B.bounds;
  return bx.y + bx.h * (1 - lvl);
}

/* 물의 몸통 — 캐릭터 뒤에 그린다 */
function drawWaterBack(c, B) {
  const lvl = jonWaterLvl(B);
  if (lvl <= .002) return;
  const S = GS.S, bx = B.bounds, W = GS.W, H = GS.H;
  const wy = waterSurfaceY(B, lvl);
  const now = B.now;
  c.save();

  /* 몸통 — 수면에서 깊은 쪽으로 갈수록 짙은 청록 */
  const g = c.createLinearGradient(0, wy, 0, H);
  g.addColorStop(0, 'rgba(196,255,252,.62)');
  g.addColorStop(.16, 'rgba(96,230,238,.74)');
  g.addColorStop(.55, 'rgba(24,132,168,.82)');
  g.addColorStop(1, 'rgba(4,38,64,.92)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-40, wy);
  for (let x = -40; x <= W + 40; x += 10) {
    const y = wy + Math.sin(x * .019 + now * 2.2) * 5 * S + Math.sin(x * .045 - now * 3.1) * 3 * S;
    c.lineTo(x, y);
  }
  c.lineTo(W + 40, H + 40); c.lineTo(-40, H + 40); c.closePath();
  c.fill();

  /* 물속 빛갈래 — 수면에서 아래로 퍼지는 광선 */
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x0 = (i / 7) * W + Math.sin(now * .7 + i) * 16 * S;
    const bw = (14 + ((i * 13) % 26)) * S;
    const lg = c.createLinearGradient(x0, wy, x0 + bw * .6, H);
    lg.addColorStop(0, 'rgba(190,255,255,.09)');
    lg.addColorStop(.6, 'rgba(140,240,250,.03)');
    lg.addColorStop(1, 'rgba(140,240,250,0)');
    c.fillStyle = lg;
    c.beginPath();
    c.moveTo(x0 - bw * .5, wy); c.lineTo(x0 + bw * .5, wy);
    c.lineTo(x0 + bw * 1.7, H); c.lineTo(x0 + bw * .2, H);
    c.closePath(); c.fill();
  }
  c.globalCompositeOperation = 'source-over';

  /* 수면 물결 — 밝은 선과 거품 */
  c.lineWidth = 2.6 * S;
  c.strokeStyle = 'rgba(240,255,255,.85)';
  c.shadowColor = '#9df6ff'; c.shadowBlur = 12 * S;
  c.beginPath();
  for (let x = -20; x <= W + 20; x += 8) {
    const y = wy + Math.sin(x * .019 + now * 2.2) * 5 * S + Math.sin(x * .045 - now * 3.1) * 3 * S;
    if (x === -20) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();
  c.shadowBlur = 0;

  /* 수면 위 거품 — 차오르는 동안 더 많이 */
  const foams = Math.round(9 + 7 * (1 - lvl));
  for (let i = 0; i < foams; i++) {
    const ph = i * 2.7;
    const x = ((ph * 97 + now * (26 + i * 3)) % (W + 80)) - 40;
    const y = wy + Math.sin(x * .019 + now * 2.2) * 5 * S - (2 + (i % 4) * 2.4) * S;
    c.globalAlpha = .5 + .3 * Math.sin(now * 4 + i);
    c.fillStyle = '#f2ffff';
    c.beginPath(); c.arc(x, y, (1.2 + (i % 3) * .9) * S, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  c.restore();
}

/* 물의 앞면 — 캐릭터 위에 얇게 덮어 잠긴 느낌을 준다 */
function drawWaterFront(c, B) {
  const lvl = jonWaterLvl(B);
  if (lvl <= .002) return;
  const S = GS.S, W = GS.W, H = GS.H;
  const wy = waterSurfaceY(B, lvl);
  const now = B.now;
  c.save();
  const g = c.createLinearGradient(0, wy, 0, H);
  g.addColorStop(0, 'rgba(150,250,255,.10)');
  g.addColorStop(.45, 'rgba(70,200,225,.16)');
  g.addColorStop(1, 'rgba(8,58,92,.24)');
  c.fillStyle = g;
  c.fillRect(0, wy, W, H - wy);

  /* 물속 일렁임 — 가로로 흐르는 잔물결 */
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const y = wy + (H - wy) * ((i + .5) / 6) + Math.sin(now * 1.6 + i) * 4 * S;
    c.globalAlpha = .05 + .04 * Math.sin(now * 2.3 + i * 1.7);
    c.strokeStyle = '#c9fbff'; c.lineWidth = (2 + (i % 3)) * S;
    c.beginPath();
    for (let x = 0; x <= W; x += 14) c.lineTo(x, y + Math.sin(x * .05 + now * 2 + i) * 2.4 * S);
    c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;

  /* 수면 테두리 */
  c.strokeStyle = 'rgba(235,255,255,.55)'; c.lineWidth = 1.4 * S;
  c.beginPath();
  for (let x = -20; x <= W + 20; x += 8) {
    const y = wy + Math.sin(x * .019 + now * 2.2) * 5 * S + Math.sin(x * .045 - now * 3.1) * 3 * S;
    if (x === -20) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();
  c.restore();
}

/* 화면 전체 수중 색조 — 파란 물빛과 금빛 파문 입자 */
function drawWaterTint(c, B) {
  const lvl = jonWaterLvl(B);
  if (lvl <= .002) return;
  const S = GS.S, W = GS.W, H = GS.H, now = B.now;
  const k = Math.min(1, lvl);
  c.save();
  const vg = c.createRadialGradient(W * .5, H * .5, Math.min(W, H) * .15, W * .5, H * .5, Math.max(W, H) * .78);
  vg.addColorStop(0, 'rgba(10,90,130,0)');
  vg.addColorStop(.62, 'rgba(6,58,96,' + (.20 * k).toFixed(3) + ')');
  vg.addColorStop(1, 'rgba(2,20,40,' + (.52 * k).toFixed(3) + ')');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);

  /* 금빛 파문 — 물속에 섞인 파문 기운 */
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4 + now * .5;
    const x = W * .5 + Math.cos(a) * W * (.16 + .3 * ((i * 5) % 7) / 6) + Math.sin(now + i) * 10 * S;
    const y = H * .5 + Math.sin(a * 1.3) * H * (.12 + .28 * ((i * 3) % 5) / 4) + Math.cos(now * .9 + i) * 8 * S;
    c.globalAlpha = (.10 + .12 * Math.abs(Math.sin(now * 1.4 + i))) * k;
    c.fillStyle = i % 3 ? '#a9f8ff' : '#ffe38a';
    c.beginPath(); c.arc(x, y, (1.4 + (i % 4) * .9) * S, 0, TAU); c.fill();
  }
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.restore();
}

/* ============================================================
   디오 각성 3번 컷신 — 「아무리 발버둥 쳐도 인간의 노력엔 한계가 있다」
   사용자가 보낸 사진 세 장을 만화 칸으로 꽂는다. 소리(30-engine.js 의 DIO_AWS3)가 흐르는
   시각에 맞춰 칸이 바뀌므로 그림과 목소리가 어긋나지 않는다.
     ① 죠나단이 주먹을 세우고 디오를 노려본다  → ② 「아무리 발버둥 쳐도…」
     → ③ 「파문법의 수행 노력 따윈」  → «무다무다!» 와 함께 칸이 걷힌다
   사진은 양옆 레터박스만 잘라 16:9 로 맞춰 두어 칸을 꽉 채우고, 자막은 잘리지 않는다.
   ============================================================ */
function dioCineImg(i) {
  const im = DIOCINE_IMG[i];
  return (im && im.complete && im.naturalWidth) ? im : null;
}

/* 만화 칸 한 장 — 잉크 테두리 + 흰 종이 테두리, 옆에서 로켓처럼 꽂힌다.
   zoom 은 칸 안의 그림만 살짝 밀어 넣는 값(천천히 다가가는 카메라). */
function dioCinePanel(c, img, cx, cy, pw, ph, p, tilt, S, zoom) {
  if (p <= 0) return;
  const ep = 1 - Math.pow(1 - clamp(p, 0, 1), 3);
  const sc = 1.20 - .20 * ep;
  const dx = (1 - ep) * GS.W * .22;
  const z = zoom || 1;
  c.save();
  c.globalAlpha = Math.min(1, p * 1.9);
  c.translate(cx + dx, cy);
  c.rotate(tilt * (1 - ep));
  c.scale(sc, sc);

  /* 잉크 테두리 — 칸이 날아오는 동안만 그림자를 준다 (매 프레임 blur 는 폰에서 무겁다) */
  if (p < 1) {
    c.save();
    c.shadowColor = 'rgba(0,0,0,.86)'; c.shadowBlur = 22 * S; c.shadowOffsetY = 6 * S;
    c.fillStyle = '#07040b';
    c.fillRect(-pw / 2 - 9 * S, -ph / 2 - 9 * S, pw + 18 * S, ph + 18 * S);
    c.restore();
  } else {
    c.fillStyle = '#07040b';
    c.fillRect(-pw / 2 - 9 * S, -ph / 2 - 9 * S, pw + 18 * S, ph + 18 * S);
  }
  /* 흰 종이 테두리 */
  c.fillStyle = '#fbf8ee';
  c.fillRect(-pw / 2 - 4 * S, -ph / 2 - 4 * S, pw + 8 * S, ph + 8 * S);

  /* 사진 — 칸을 꽉 채운다 (16:9 그대로라 자막이 잘리지 않는다) */
  c.save();
  c.beginPath(); c.rect(-pw / 2, -ph / 2, pw, ph); c.clip();
  if (img) {
    /* 칸도 사진도 16:9 라서 확대 없이 그대로 맞춘다 — 아래쪽 자막이 절대 잘리지 않는다 */
    const k = Math.max(pw / img.naturalWidth, ph / img.naturalHeight) * z;
    const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  } else {
    const g2 = c.createLinearGradient(0, -ph / 2, 0, ph / 2);
    g2.addColorStop(0, '#2a1030'); g2.addColorStop(1, '#0b0410');
    c.fillStyle = g2; c.fillRect(-pw / 2, -ph / 2, pw, ph);
  }
  c.restore();
  c.strokeStyle = 'rgba(8,4,12,.85)'; c.lineWidth = 1.4 * S;
  c.strokeRect(-pw / 2 + 2 * S, -ph / 2 + 2 * S, pw - 4 * S, ph - 4 * S);
  c.restore();
}

/* ① 죠나단 «뭐냐? 그 긴장한 자세는» «아직 더 해 볼 셈이냐?» —
   사진 ① 에는 자막이 구워져 있지 않아서 이 두 줄만 직접 띄운다.
   ② ③ 은 사진 안에 자막이 들어 있어 따로 얹지 않는다. */
const DIO_AWS3_CAPS = [
  { t: .15, until: 3.18, text: '뭐냐? 그 긴장한 자세는' },
  { t: 3.20, until: 5.24, text: '아직 더 해 볼 셈이냐?' }
];

function drawDioCine(c, B) {
  const C = B.dioCine;
  if (!C) return;
  const W = GS.W, H = GS.H, S = GS.S, now = B.now;
  const at = dioCineNow(B);
  if (at < 0) return;
  const D = DIO_AWS3, AR = 16 / 9;
  const st = dioCineStage(at);
  const pStart = D.panels[st] || 0;
  const pEnd = (st + 1 < D.panels.length) ? D.panels[st + 1] : D.mudaAt;
  const inP = clamp((at - pStart) / .24, 0, 1);
  const hold = clamp((at - pStart) / Math.max(.01, pEnd - pStart), 0, 1);

  /* 1) 무대를 어둡게 깔아 칸이 튀게 한다 */
  c.save();
  c.globalAlpha = .82;
  c.fillStyle = '#08040e';
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;

  /* 2) 방사형 집중선 — 칸 뒤에서 천천히 돈다 */
  const mx = W * .5, my = H * .43;
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 44; i++) {
    const ang = i / 44 * TAU + Math.sin(now * 1.5 + i) * .02;
    const r0 = Math.min(W, H) * .28;
    const r1 = Math.hypot(W, H) * (.56 + .12 * ((i * 7) % 5) / 4);
    c.globalAlpha = .05 + .09 * ((i * 3) % 4) / 3;
    c.strokeStyle = i % 5 === 0 ? '#ff9ede' : '#ffffff';
    c.lineWidth = (i % 3 === 0 ? 2.4 : 1.1) * S;
    c.beginPath();
    c.moveTo(mx + Math.cos(ang) * r0, my + Math.sin(ang) * r0);
    c.lineTo(mx + Math.cos(ang) * r1, my + Math.sin(ang) * r1);
    c.stroke();
  }
  c.restore(); c.globalAlpha = 1;

  /* 3) 칸 — 한 번에 한 장, 화면 가운데에 크게. 사진이 바뀔 때마다 꽂히고 천천히 밀려 들어간다 */
  const pw = Math.min(W * .95, H * .62 * AR);
  const ph = pw / AR;
  const cy = H * .43;
  dioCinePanel(c, dioCineImg(st), W * .5, cy, pw, ph, inP,
    st === 1 ? .026 : st === 2 ? -.024 : -.018, S, 1.02 + .055 * hold);

  /* 4) 만화 의성어 — 칸 안쪽 모서리에 (자막을 가리지 않게) */
  const ks = Math.max(18, Math.min(42, W * .09));
  drawMangaKata(c, st === 0 ? 'ゴゴゴ' : st === 1 ? 'ゴオォ' : 'ズドン',
    W * .5 - pw / 2 + ks * .55, cy - ph / 2 + ks * .82, ks, -.10, '#ffffff', '#2a0a24');

  /* 5) 사진 ① 의 대사 자막 — 칸 아래에 또박또박 */
  if (st === 0) {
    let line = null;
    for (const k of DIO_AWS3_CAPS) if (at >= k.t && at < k.until) line = k.text;
    if (line) {
      const fs = cineCaptionSize(c, line, Math.min(H * .030, W * .052), W - 26 * S);
      const ty = cy + ph / 2 + Math.max(18 * S, H * .036);
      c.save();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `900 ${fs}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
      c.lineWidth = Math.max(3, fs * .34); c.strokeStyle = 'rgba(0,0,0,.92)'; c.lineJoin = 'round';
      c.strokeText(line, W * .5, ty);
      c.fillStyle = '#fff'; c.fillText(line, W * .5, ty);
      c.restore();
    }
  }

  /* 6) 위아래 만화 톤 */
  const vg = c.createLinearGradient(0, 0, 0, H);
  vg.addColorStop(0, 'rgba(4,2,8,.55)');
  vg.addColorStop(.22, 'rgba(0,0,0,0)');
  vg.addColorStop(.78, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4,2,8,.55)');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
  c.restore();
}

/* ============================================================
   죠나단 각성 2번 컷신 — 수중 파문 영상에서 뽑은 칸을 음성 시각에 맞춰 꽂는다
   ============================================================ */
function jonCineImg(i) {
  const im = JONW_IMG[i];
  return (im && im.complete && im.naturalWidth) ? im : null;
}

function drawJonCine(c, B) {
  const C = B.jonCine;
  if (!C || !C.b) return;
  if (typeof JON_CINE === 'undefined' || !JON_CINE.cuts) return;
  const W = GS.W, H = GS.H, S = GS.S, now = B.now;
  const at = jonCineNow(B);
  const cuts = JON_CINE.cuts;
  let idx = -1;
  for (let i = 0; i < cuts.length; i++) if (at >= cuts[i].t) idx = i;
  if (idx < 0) return;
  const cut = cuts[idx];
  const nextT = (idx + 1 < cuts.length) ? cuts[idx + 1].t : Infinity;
  const endT = (cut.until != null) ? cut.until : nextT;
  if (at >= endT) return;
  const img = jonCineImg(cut.img);

  /* 1) 물빛만 살짝 눌러 칸이 튀게 — 물은 그대로 보이게 둔다 */
  c.save();
  c.globalAlpha = .34;
  c.fillStyle = '#03202f';
  c.fillRect(0, 0, W, H);
  const egd = c.createRadialGradient(W * .5, H * .5, Math.min(W, H) * .26, W * .5, H * .5, Math.max(W, H) * .78);
  egd.addColorStop(0, 'rgba(0,0,0,0)');
  egd.addColorStop(1, 'rgba(1,12,22,.72)');
  c.globalAlpha = 1;
  c.fillStyle = egd;
  c.fillRect(0, 0, W, H);

  if (cut.impact) {
    drawJonImpact(c, W, H, S, at, cut, img, now);
    c.restore();
    return;
  }

  /* 2) 물살 집중선 */
  const mx = W * .5, my = H * .5;
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 40; i++) {
    const ang = i / 40 * TAU + Math.sin(now * 1.5 + i) * .03;
    const r0 = Math.min(W, H) * .26;
    const r1 = Math.hypot(W, H) * (.52 + .12 * ((i * 7) % 5) / 4);
    c.globalAlpha = .05 + .08 * ((i * 3) % 4) / 3;
    c.strokeStyle = i % 4 === 0 ? '#a9f8ff' : '#eafffe';
    c.lineWidth = (i % 3 === 0 ? 2.2 : 1) * S;
    c.beginPath();
    c.moveTo(mx + Math.cos(ang) * r0, my + Math.sin(ang) * r0);
    c.lineTo(mx + Math.cos(ang) * r1, my + Math.sin(ang) * r1);
    c.stroke();
  }
  c.restore(); c.globalAlpha = 1;

  /* 3) 만화 칸 — 물방울 테두리 */
  const pw = Math.min(W * 1.14, 552);
  const ph = pw / (cut.aps || 1.86);
  const inP = clamp((at - cut.t) / .16, 0, 1);
  const ep = 1 - Math.pow(1 - inP, 3);
  const sc = 1.32 - .32 * ep;
  const rot = (cut.rot || -.04) + (1 - ep) * .10;
  const cx = W * .5 - (1 - ep) * W * .18;
  const cy = H * .50 + ph * (cut.dy || 0);

  c.save();
  c.translate(cx, cy); c.rotate(rot); c.scale(sc, sc);
  /* 바깥 검정 잉크 + 물빛 테두리 */
  c.save();
  c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 26 * S; c.shadowOffsetY = 6 * S;
  c.fillStyle = '#04121c';
  c.fillRect(-pw / 2 - 9 * S, -ph / 2 - 9 * S, pw + 18 * S, ph + 18 * S);
  c.restore();
  const rim = c.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2);
  rim.addColorStop(0, '#9df6ff'); rim.addColorStop(.5, '#f2ffff'); rim.addColorStop(1, '#5fe0e8');
  c.fillStyle = rim;
  c.fillRect(-pw / 2 - 4 * S, -ph / 2 - 4 * S, pw + 8 * S, ph + 8 * S);

  /* 그림 */
  c.save();
  c.beginPath(); c.rect(-pw / 2, -ph / 2, pw, ph); c.clip();
  if (img) {
    const push = 1 + .06 * clamp((at - cut.t) / Math.max(.3, endT - cut.t), 0, 1);
    const kk = Math.max(pw / img.naturalWidth, ph / img.naturalHeight) * push;
    const dw = img.naturalWidth * kk, dh = img.naturalHeight * kk;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  } else {
    const g2 = c.createLinearGradient(0, -ph / 2, 0, ph / 2);
    g2.addColorStop(0, '#0d4a63'); g2.addColorStop(1, '#04121c');
    c.fillStyle = g2; c.fillRect(-pw / 2, -ph / 2, pw, ph);
  }
  /* 만화 톤 — 위아래 비네트 */
  const vg = c.createLinearGradient(0, -ph / 2, 0, ph / 2);
  vg.addColorStop(0, 'rgba(0,10,18,.42)');
  vg.addColorStop(.26, 'rgba(0,0,0,0)');
  vg.addColorStop(.72, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,10,18,.55)');
  c.fillStyle = vg; c.fillRect(-pw / 2, -ph / 2, pw, ph);
  c.restore();

  c.strokeStyle = 'rgba(4,18,28,.9)'; c.lineWidth = 1.4 * S;
  c.strokeRect(-pw / 2 + 2 * S, -ph / 2 + 2 * S, pw - 4 * S, ph - 4 * S);

  /* 대사 띠 — 음성에 맞춰 바뀐다 */
  const bh = ph * .205;
  const by = ph / 2 - bh;
  c.fillStyle = 'rgba(2,16,26,.92)';
  c.fillRect(-pw / 2 + 2 * S, by, pw - 4 * S, bh);
  c.strokeStyle = '#7ef2ea'; c.lineWidth = 1.6 * S;
  c.strokeRect(-pw / 2 + 5 * S, by + 3 * S, pw - 10 * S, bh - 6 * S);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const fs = cineCaptionSize(c, cut.cap, Math.min(bh * .46, pw * .098), Math.min(pw, W) - 30 * S);
  c.font = `900 ${fs}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
  c.lineWidth = fs * .22; c.strokeStyle = '#07455c';
  c.strokeText(cut.cap, 0, by + bh / 2 + 1 * S);
  c.fillStyle = '#eafeff';
  c.fillText(cut.cap, 0, by + bh / 2 + 1 * S);

  /* 칸 위 만화 의성어 */
  const ks = Math.max(20, Math.min(46, W * .1));
  drawMangaKata(c, cut.kata || 'ドン', -pw / 2 + ks * 1.15, -ph / 2 + ks * .78, ks, .12, '#fff', '#062634');
  c.restore();

  /* 4) 칸 바깥 물방울 튐 */
  c.save();
  for (let i = 0; i < 10; i++) {
    const a = i * 2.7 + now * 1.4;
    const rr = Math.min(W, H) * (.34 + .1 * Math.sin(now + i));
    c.globalAlpha = .18 + .2 * Math.abs(Math.sin(now * 2 + i));
    c.fillStyle = i % 3 ? '#a9f8ff' : '#fff';
    c.beginPath(); c.arc(W * .5 + Math.cos(a) * rr, H * .5 + Math.sin(a) * rr * .8, (1.6 + (i % 3)) * S, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  c.restore();
}

/* 「퍼억!!」 칸 — 하얀 물보라가 화면을 갈라지며 터진다 */
function drawJonImpact(c, W, H, S, at, cut, img, now) {
  const k = clamp((at - cut.t) / .34, 0, 1);
  const ei = 1 - Math.pow(1 - k, 2);
  c.save();
  /* 방사형 물보라 */
  c.translate(W * .5, H * .5);
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU + .2;
    const len = Math.max(W, H) * (.2 + .5 * ei) * (.7 + .3 * ((i * 5) % 7) / 6);
    c.globalAlpha = (1 - k) * .5;
    c.strokeStyle = i % 3 ? '#bdfaff' : '#ffffff';
    c.lineWidth = (2 + (i % 4)) * S * (1 - k * .5);
    c.beginPath();
    c.moveTo(Math.cos(a) * W * .06, Math.sin(a) * H * .06);
    c.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
  c.restore();

  /* 칸 — 아주 짧게 튀어나왔다가 걷힌다 */
  const pw = Math.min(W * 1.2, 580), ph = pw / 1.86;
  const sc = .92 + .22 * Math.sin(Math.min(1, k * 3.4) * Math.PI * .5);
  const rot = -.03 + .02 * Math.sin(now * 6);
  c.save();
  c.translate(W * .5, H * .5); c.rotate(rot); c.scale(sc, sc);
  c.fillStyle = '#04121c';
  c.fillRect(-pw / 2 - 8 * S, -ph / 2 - 8 * S, pw + 16 * S, ph + 16 * S);
  c.fillStyle = '#eafeff';
  c.fillRect(-pw / 2 - 4 * S, -ph / 2 - 4 * S, pw + 8 * S, ph + 8 * S);
  c.save();
  c.beginPath(); c.rect(-pw / 2, -ph / 2, pw, ph); c.clip();
  if (img) {
    const kk = Math.max(pw / img.naturalWidth, ph / img.naturalHeight) * 1.04;
    c.drawImage(img, -img.naturalWidth * kk / 2, -img.naturalHeight * kk / 2, img.naturalWidth * kk, img.naturalHeight * kk);
  }
  c.restore();
  /* 대사 띠 */
  const bh = ph * .2, by = ph / 2 - bh;
  c.fillStyle = 'rgba(2,16,26,.92)';
  c.fillRect(-pw / 2 + 2 * S, by, pw - 4 * S, bh);
  c.strokeStyle = '#7ef2ea'; c.lineWidth = 1.6 * S;
  c.strokeRect(-pw / 2 + 5 * S, by + 3 * S, pw - 10 * S, bh - 6 * S);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const fs = cineCaptionSize(c, cut.cap, Math.min(bh * .5, pw * .1), Math.min(pw, W) - 30 * S);
  c.font = `900 ${fs}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
  c.lineWidth = fs * .22; c.strokeStyle = '#07455c';
  c.strokeText(cut.cap, 0, by + bh / 2 + 1 * S);
  c.fillStyle = '#eafeff';
  c.fillText(cut.cap, 0, by + bh / 2 + 1 * S);
  c.restore();
  c.globalAlpha = 1;
}

/* ============================================================
   체페리 각성 2번 컷신 — 선도 웨이브 킥 (금빛 만화 칸)
   ============================================================ */
function zep2CineImg(i) {
  const im = ZEP2_IMG[i];
  return (im && im.complete && im.naturalWidth) ? im : null;
}

function drawZepS2Cine(c, B) {
  const C = B.zepS2Cine;
  if (!C || !C.b) return;
  if (typeof ZEP_S2_CINE === 'undefined' || !ZEP_S2_CINE.cuts) return;
  const W = GS.W, H = GS.H, S = GS.S, now = B.now;
  const at = zepS2CineNow(B);
  const cuts = ZEP_S2_CINE.cuts;
  let idx = -1;
  for (let i = 0; i < cuts.length; i++) if (at >= cuts[i].t) idx = i;
  if (idx < 0) return;
  const cut = cuts[idx];
  const nextT = (idx + 1 < cuts.length) ? cuts[idx + 1].t : Infinity;
  const endT = (cut.until != null) ? cut.until : nextT;
  if (at >= endT) return;
  const img = zep2CineImg(cut.img);

  /* 1) 배경 — 금빛이 도는 어둠 */
  c.save();
  c.globalAlpha = .5;
  c.fillStyle = '#160a04';
  c.fillRect(0, 0, W, H);
  const egd = c.createRadialGradient(W * .5, H * .5, Math.min(W, H) * .22, W * .5, H * .5, Math.max(W, H) * .8);
  egd.addColorStop(0, 'rgba(80,44,0,.28)');
  egd.addColorStop(1, 'rgba(0,0,0,.78)');
  c.globalAlpha = 1; c.fillStyle = egd; c.fillRect(0, 0, W, H);
  /* 금빛 불티 */
  for (let i = 0; i < 22; i++) {
    const a = i * 2.3 + now * .8;
    c.globalAlpha = .10 + .18 * Math.abs(Math.sin(now * 1.6 + i));
    c.fillStyle = i % 3 ? '#ffd23f' : '#fff6cf';
    c.beginPath();
    c.arc(W * .5 + Math.cos(a) * W * (.2 + .28 * ((i * 5) % 7) / 6),
      H * .5 + Math.sin(a * 1.3) * H * (.16 + .3 * ((i * 3) % 5) / 4), (1.4 + (i % 4)) * S, 0, TAU);
    c.fill();
  }
  c.globalAlpha = 1;

  if (cut.impact) {
    drawZepS2Impact(c, W, H, S, at, cut, img, now);
    c.restore();
    return;
  }

  /* 2) 집중선 */
  const mx = W * .5, my = H * .5;
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 38; i++) {
    const ang = i / 38 * TAU + Math.sin(now * 1.6 + i) * .03;
    const r0 = Math.min(W, H) * .26;
    const r1 = Math.hypot(W, H) * (.52 + .12 * ((i * 7) % 5) / 4);
    c.globalAlpha = .05 + .08 * ((i * 3) % 4) / 3;
    c.strokeStyle = i % 4 === 0 ? '#ffd23f' : '#fff6cf';
    c.lineWidth = (i % 3 === 0 ? 2.2 : 1) * S;
    c.beginPath();
    c.moveTo(mx + Math.cos(ang) * r0, my + Math.sin(ang) * r0);
    c.lineTo(mx + Math.cos(ang) * r1, my + Math.sin(ang) * r1);
    c.stroke();
  }
  c.restore(); c.globalAlpha = 1;

  /* 3) 만화 칸 */
  const pw = Math.min(W * 1.14, 552);
  const ph = pw / (cut.aps || 1.8);
  const inP = clamp((at - cut.t) / .16, 0, 1);
  const ep = 1 - Math.pow(1 - inP, 3);
  const sc = 1.32 - .32 * ep;
  const rot = (cut.rot || -.04) + (1 - ep) * .10;
  const cx = W * .5 - (1 - ep) * W * .18;
  const cy = H * .50 + ph * (cut.dy || 0);

  c.save();
  c.translate(cx, cy); c.rotate(rot); c.scale(sc, sc);
  c.save();
  c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 26 * S; c.shadowOffsetY = 6 * S;
  c.fillStyle = '#1a0c02';
  c.fillRect(-pw / 2 - 9 * S, -ph / 2 - 9 * S, pw + 18 * S, ph + 18 * S);
  c.restore();
  const rim = c.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2);
  rim.addColorStop(0, '#ffd23f'); rim.addColorStop(.5, '#fff6cf'); rim.addColorStop(1, '#e0a11a');
  c.fillStyle = rim;
  c.fillRect(-pw / 2 - 4 * S, -ph / 2 - 4 * S, pw + 8 * S, ph + 8 * S);

  c.save();
  c.beginPath(); c.rect(-pw / 2, -ph / 2, pw, ph); c.clip();
  if (img) {
    const push = 1 + .06 * clamp((at - cut.t) / Math.max(.3, endT - cut.t), 0, 1);
    const kk = Math.max(pw / img.naturalWidth, ph / img.naturalHeight) * push;
    const dw = img.naturalWidth * kk, dh = img.naturalHeight * kk;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  } else {
    const g2 = c.createLinearGradient(0, -ph / 2, 0, ph / 2);
    g2.addColorStop(0, '#4a2a05'); g2.addColorStop(1, '#160a02');
    c.fillStyle = g2; c.fillRect(-pw / 2, -ph / 2, pw, ph);
  }
  const vg = c.createLinearGradient(0, -ph / 2, 0, ph / 2);
  vg.addColorStop(0, 'rgba(18,8,0,.42)');
  vg.addColorStop(.26, 'rgba(0,0,0,0)');
  vg.addColorStop(.72, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(18,8,0,.55)');
  c.fillStyle = vg; c.fillRect(-pw / 2, -ph / 2, pw, ph);
  c.restore();

  c.strokeStyle = 'rgba(18,8,2,.9)'; c.lineWidth = 1.4 * S;
  c.strokeRect(-pw / 2 + 2 * S, -ph / 2 + 2 * S, pw - 4 * S, ph - 4 * S);

  /* 대사 띠 */
  const bh = ph * .205;
  const by = ph / 2 - bh;
  c.fillStyle = 'rgba(20,10,2,.93)';
  c.fillRect(-pw / 2 + 2 * S, by, pw - 4 * S, bh);
  c.strokeStyle = '#ffd23f'; c.lineWidth = 1.6 * S;
  c.strokeRect(-pw / 2 + 5 * S, by + 3 * S, pw - 10 * S, bh - 6 * S);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const fs = cineCaptionSize(c, cut.cap, Math.min(bh * .46, pw * .098), Math.min(pw, W) - 30 * S);
  c.font = `900 ${fs}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
  c.lineWidth = fs * .22; c.strokeStyle = '#6d3a06';
  c.strokeText(cut.cap, 0, by + bh / 2 + 1 * S);
  c.fillStyle = '#fff6cf';
  c.fillText(cut.cap, 0, by + bh / 2 + 1 * S);

  const ks = Math.max(20, Math.min(46, W * .1));
  drawMangaKata(c, cut.kata || 'ドン', -pw / 2 + ks * 1.15, -ph / 2 + ks * .78, ks, .12, '#fff', '#3a2005');
  c.restore();

  /* 4) 칸 바깥 불티 */
  c.save();
  for (let i = 0; i < 10; i++) {
    const a = i * 2.7 + now * 1.6;
    const rr = Math.min(W, H) * (.34 + .1 * Math.sin(now + i));
    c.globalAlpha = .18 + .22 * Math.abs(Math.sin(now * 2 + i));
    c.fillStyle = i % 3 ? '#ffd23f' : '#fff6cf';
    c.beginPath(); c.arc(W * .5 + Math.cos(a) * rr, H * .5 + Math.sin(a) * rr * .8, (1.6 + (i % 3)) * S, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  c.restore();
}

/* 「선도 웨이브 킥!」 칸 — 금빛이 화면을 갈라지며 터진다 */
function drawZepS2Impact(c, W, H, S, at, cut, img, now) {
  const k = clamp((at - cut.t) / .34, 0, 1);
  const ei = 1 - Math.pow(1 - k, 2);
  c.save();
  c.translate(W * .5, H * .5);
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU + .2;
    const len = Math.max(W, H) * (.2 + .5 * ei) * (.7 + .3 * ((i * 5) % 7) / 6);
    c.globalAlpha = (1 - k) * .52;
    c.strokeStyle = i % 3 ? '#ffd23f' : '#fff6cf';
    c.lineWidth = (2 + (i % 4)) * S * (1 - k * .5);
    c.beginPath();
    c.moveTo(Math.cos(a) * W * .06, Math.sin(a) * H * .06);
    c.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
  c.restore();

  const pw = Math.min(W * 1.2, 580), ph = pw / 1.8;
  const sc = .92 + .22 * Math.sin(Math.min(1, k * 3.4) * Math.PI * .5);
  const rot = -.03 + .02 * Math.sin(now * 6);
  c.save();
  c.translate(W * .5, H * .5); c.rotate(rot); c.scale(sc, sc);
  c.fillStyle = '#1a0c02';
  c.fillRect(-pw / 2 - 8 * S, -ph / 2 - 8 * S, pw + 16 * S, ph + 16 * S);
  c.fillStyle = '#fff6cf';
  c.fillRect(-pw / 2 - 4 * S, -ph / 2 - 4 * S, pw + 8 * S, ph + 8 * S);
  c.save();
  c.beginPath(); c.rect(-pw / 2, -ph / 2, pw, ph); c.clip();
  if (img) {
    const kk = Math.max(pw / img.naturalWidth, ph / img.naturalHeight) * 1.04;
    c.drawImage(img, -img.naturalWidth * kk / 2, -img.naturalHeight * kk / 2, img.naturalWidth * kk, img.naturalHeight * kk);
  }
  c.restore();
  const bh = ph * .2, by = ph / 2 - bh;
  c.fillStyle = 'rgba(20,10,2,.93)';
  c.fillRect(-pw / 2 + 2 * S, by, pw - 4 * S, bh);
  c.strokeStyle = '#ffd23f'; c.lineWidth = 1.6 * S;
  c.strokeRect(-pw / 2 + 5 * S, by + 3 * S, pw - 10 * S, bh - 6 * S);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const fs = cineCaptionSize(c, cut.cap, Math.min(bh * .5, pw * .1), Math.min(pw, W) - 30 * S);
  c.font = `900 ${fs}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
  c.lineWidth = fs * .22; c.strokeStyle = '#6d3a06';
  c.strokeText(cut.cap, 0, by + bh / 2 + 1 * S);
  c.fillStyle = '#fff6cf';
  c.fillText(cut.cap, 0, by + bh / 2 + 1 * S);
  c.restore();
  c.globalAlpha = 1;
}

function drawMangaKata(c, txt, x, y, size, rot, fill, ink) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.font = `900 ${Math.round(size)}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
  c.lineWidth = size * .3; c.strokeStyle = ink || '#20142e';
  c.strokeText(txt, 0, 0);
  c.fillStyle = fill || '#fff';
  c.fillText(txt, 0, 0);
  c.restore();
}

/* “오버 드라이브!”와 동시에 터지는 빡! 임팩트 칸 */
function drawZepImpact(c, W, H, S, at, cut, img, now) {
  const k = clamp((at - cut.t) / Math.max(.01, (cut.until || (cut.t + .34)) - cut.t), 0, 1);
  c.save();
  /* 1) 바탕 — 어두운 황금 */
  const bg = c.createRadialGradient(W * .5, H * .44, 10 * S, W * .5, H * .44, Math.hypot(W, H) * .6);
  bg.addColorStop(0, '#4a2408');
  bg.addColorStop(.6, '#200c06');
  bg.addColorStop(1, '#07030a');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  /* 2) 방사형 충격선 (사진 뒤) */
  c.lineCap = 'round';
  for (let i = 0; i < 30; i++) {
    const ang = i / 30 * TAU + .1;
    c.globalAlpha = .10 + .16 * ((i * 5) % 3) / 2;
    c.strokeStyle = i % 3 === 0 ? '#ffd86a' : '#fff';
    c.lineWidth = (i % 2 ? 1.4 : 3.2) * S;
    const r0 = Math.min(W, H) * (.24 + .05 * k);
    const r1 = r0 + Math.min(W, H) * (.26 + .12 * ((i * 3) % 4) / 3);
    c.beginPath();
    c.moveTo(W * .5 + Math.cos(ang) * r0, H * .44 + Math.sin(ang) * r0);
    c.lineTo(W * .5 + Math.cos(ang) * r1, H * .44 + Math.sin(ang) * r1);
    c.stroke();
  }
  c.globalAlpha = 1;

  /* 3) 사진 — 화면 폭에 꽉 차는 와이드 컷 (원본 비율 그대로, 잘리지 않게) */
  if (img) {
    const bw = W * 1.04;
    const bh = bw * img.naturalHeight / img.naturalWidth;
    const cy = H * .44;
    c.save();
    c.translate(W * .5, cy);
    c.rotate(-.025 + .05 * k);
    c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 24 * S;
    c.fillStyle = '#07040a';
    c.fillRect(-bw / 2 - 3 * S, -bh / 2 - 3 * S, bw + 6 * S, bh + 6 * S);
    c.shadowBlur = 0;
    c.imageSmoothingQuality = 'high';
    try { c.filter = 'brightness(.86) contrast(1.16) saturate(1.25)'; } catch (e) {}
    c.drawImage(img, -bw / 2, -bh / 2, bw, bh);
    try { c.filter = 'none'; } catch (e) {}
    /* 위아래 검은 띠 + 흰 선 */
    c.fillStyle = 'rgba(6,2,10,.55)';
    c.fillRect(-bw / 2, -bh / 2, bw, bh * .16);
    c.fillRect(-bw / 2, bh / 2 - bh * .16, bw, bh * .16);
    c.strokeStyle = 'rgba(255,246,220,.85)'; c.lineWidth = 1.6 * S;
    c.beginPath(); c.moveTo(-bw / 2, -bh / 2); c.lineTo(bw / 2, -bh / 2); c.stroke();
    c.beginPath(); c.moveTo(-bw / 2, bh / 2); c.lineTo(bw / 2, bh / 2); c.stroke();
    c.restore();
  }

  /* 4) 빡!! — 화면을 가르는 큰 글씨 */
  const pop = 1 + (1 - Math.min(1, k * 4)) * .5;
  const size = Math.min(W * .40, H * .24) * pop;
  c.save();
  c.translate(W * .5, H * .40);
  c.rotate(-.07);
  c.scale(1.06, .96);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.font = `900 ${Math.round(size)}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
  c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 26 * S; c.shadowOffsetY = 6 * S;
  c.lineWidth = size * .30; c.strokeStyle = '#170705';
  c.strokeText('빡!!', 0, 0);
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  const fg = c.createLinearGradient(0, -size * .5, 0, size * .5);
  fg.addColorStop(0, '#fff8dc');
  fg.addColorStop(.42, '#ffc94a');
  fg.addColorStop(1, '#e2301c');
  c.fillStyle = fg;
  c.fillText('빡!!', 0, 0);
  c.restore();

  /* 5) 대사 캡션 — 외침이 화면 아래에 남는다 */
  const fs = Math.max(13, Math.min(24 * S, W * .062));
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.font = `900 ${Math.round(fs)}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
  c.lineWidth = fs * .42; c.strokeStyle = 'rgba(8,3,12,.9)';
  c.strokeText(cut.cap, W * .5, H * .70);
  c.fillStyle = '#fff6cf';
  c.fillText(cut.cap, W * .5, H * .70);
  c.restore();
}

function cameraFor(B) {
  const W = GS.W, H = GS.H;
  const bd = B.bd;
  const big = !!(B.bounds && (B.bounds.ww > W + .5 || B.bounds.wh > H + .5));
  /* 🎥 뱀서류 카메라 줌 (#10956) — 다른 모드는 언제나 1. 화면 중심(W/2,H/2)을 고정점으로
     두고 그 둘레로 확대·축소하고, «비출 곳»(B.cam)이 화면 한가운데 오도록 민다. */
  const zoom = (typeof camZoomOf === 'function') ? camZoomOf(B) : 1;
  /* 다른 사람의 비트다운이 내 카메라를 채가면 안 된다 — 내 공이 엮였을 때만 (#9001) */
  const me = (typeof camFocusBall === 'function') ? camFocusBall(B) : B.player;
  const bdMine = !!(bd && bd.a && bd.v && (bd.a === me || bd.v === me));
  if (!bd || !bd.a || !bd.v || (big && !bdMine)) {
    const cx = (big && !bdMine && B.cam) ? B.cam.x : W / 2;
    const cy = (big && !bdMine && B.cam) ? B.cam.y : H / 2;
    return { x: cx, y: cy, z: zoom, px: W / 2 - cx, py: H / 2 - cy };
  }
  const t = bd.t;
  let z = 1.34;
  if (t < .3) z = lerp(1, 1.34, 1 - Math.pow(1 - clamp(t / .3, 0, 1), 2));
  let outK = 0;
  if (bd.phase === 'outro') outK = clamp(1 - bd.next / BD_OUT, 0, 1);
  z = lerp(z, 1, outK);
  const mx = (bd.a.x + bd.v.x) / 2, my = (bd.a.y + bd.v.y) / 2;
  return { x: lerp(W / 2, mx, .8), y: lerp(H / 2, my, .8), z, px: 0, py: 0 };
}

function drawBeatdownWorld(c, B) {
  const bd = B.bd;
  if (!bd || !bd.a || !bd.v) return;
  const S = GS.S, a = bd.a, v = bd.v;
  const img = IMG[a.char.id];
  const introK = 1 - Math.min(1, bd.t / .5);

  // 잔상(afterimage) — 공격자 → 피해자 사이로 흐르는 잔상
  for (let i = 1; i <= 3; i++) {
    const p = i / 4.4;
    const gx = lerp(a.x, v.x, p), gy = lerp(a.y, v.y, p);
    c.globalAlpha = (.12 + introK * .12) * (1 - p * .45);
    c.fillStyle = a.char.color;
    c.beginPath(); c.arc(gx, gy, a.r * (1 - p * .08), 0, TAU); c.fill();
    if (img && img.complete && img.naturalWidth) {
      c.save();
      c.globalAlpha = .3 * (1 - p * .4);
      c.beginPath(); c.arc(gx, gy, a.r * .8, 0, TAU); c.clip();
      c.drawImage(img, gx - a.r * .8, gy - a.r * .8, a.r * 1.6, a.r * 1.6);
      c.restore();
    }
  }
  c.globalAlpha = 1;

  // 피해자 주변 집중선
  if (bd.phase === 'hits' || bd.phase === 'fin') {
    c.save();
    c.strokeStyle = 'rgba(255,255,255,.18)';
    c.lineWidth = 1.4 * S;
    for (let i = 0; i < 16; i++) {
      const ang = i / 16 * TAU + bd.t * 1.8;
      const r1 = v.r * 1.45, r2 = v.r * (2.3 + (i % 3) * .55);
      c.beginPath();
      c.moveTo(v.x + Math.cos(ang) * r1, v.y + Math.sin(ang) * r1);
      c.lineTo(v.x + Math.cos(ang) * r2, v.y + Math.sin(ang) * r2);
      c.stroke();
    }
    c.restore();
  }

  /* 무다무다 연타 — 피해자 주변에 «무다!» 글씨가 튀어 오른다 */
  if (bd.muda && bd.muda.length) {
    const now = B.now || 0;
    bd.muda = bd.muda.filter(m => now - m.t < m.life);
    for (const m of bd.muda) {
      const k = clamp((now - m.t) / m.life, 0, 1);
      const sc = 1 + .3 * Math.max(0, 1 - k * 3.4);
      c.save();
      c.globalAlpha = Math.max(0, 1 - k) * .96;
      c.translate(m.x, m.y - k * 26 * S);
      c.rotate(m.rot);
      c.scale(sc, sc);
      drawMangaKata(c, '무다!', -m.size * 1.02, 0, m.size, 0, m.col, '#36062e');
      c.restore();
    }
  }
}

function drawBeatdownUI(c, B) {
  const bd = B.bd;
  if (!bd || !bd.a || !bd.v) return;
  const S = GS.S, W = GS.W, H = GS.H, t = bd.t, a = bd.a;
  const cfg = a.char.ult;
  const outroK = bd.phase === 'outro' ? clamp(1 - bd.next / BD_OUT, 0, 1) : 0;

  c.save();
  // 레터박스
  const barH = Math.max(3, Math.min(48, H * .06) * Math.min(1, t / .26) * (1 - outroK));
  c.fillStyle = 'rgba(0,0,0,.92)';
  c.fillRect(0, 0, W, barH);
  c.fillRect(0, H - barH, W, barH);

  // 위아래 디밍
  const g0 = c.createLinearGradient(0, 0, 0, H);
  g0.addColorStop(0, 'rgba(0,0,0,.5)');
  g0.addColorStop(.42, 'rgba(0,0,0,0)');
  g0.addColorStop(1, 'rgba(0,0,0,.55)');
  c.globalAlpha = .5 * (1 - outroK);
  c.fillStyle = g0; c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;

  // 컷인 배너
  const inK = clamp(t / .22, 0, 1);
  /* 음성 동기화 ULT 는 마무리 대사까지 배너를 잡아 두었다가 천천히 걱어낸다 */
  const bandOut = bd.sync ? clamp((ultNow(a) - ((bd.sync.finAt || ULT_SYNC.finAt) + .50)) / .60, 0, 1) : outroK;
  /* 체페리는 만화 칸 안에 대사가 들어가므로 위쪽 배너는 쓰지 않는다 */
  const alpha = (bd.sync && bd.sync.noBand) ? 0 : inK * (1 - bandOut);
  if (alpha > .01) {
    const bandY = barH + Math.min(58, H * .075) * S;
    c.save();
    c.globalAlpha = alpha;
    c.translate(W / 2 + (1 - inK) * -W * .7 - bandOut * W * .9, bandY);
    c.rotate(-.075);
    const bw = W * 1.3, bh = 58 * S;
    const g = c.createLinearGradient(-bw / 2, 0, bw / 2, 0);
    g.addColorStop(0, 'rgba(8,4,14,0)');
    g.addColorStop(.1, 'rgba(8,4,14,.94)');
    g.addColorStop(.55, 'rgba(32,12,44,.96)');
    g.addColorStop(.92, a.char.color + '88');
    g.addColorStop(1, 'rgba(8,4,14,0)');
    c.fillStyle = g;
    c.fillRect(-bw / 2, -bh / 2, bw, bh);
    c.strokeStyle = a.char.color; c.lineWidth = 2 * S;
    c.beginPath(); c.moveTo(-bw * .4, bh / 2 - 1); c.lineTo(bw * .4, bh / 2 - 1); c.stroke();

    // 초상화
    const px = -W * .355, pr = Math.min(28 * S, W * .068);
    const im = IMG[a.char.id];
    c.save();
    c.beginPath(); c.arc(px, 0, pr, 0, TAU); c.clip();
    if (im && im.complete && im.naturalWidth) c.drawImage(im, px - pr, -pr, pr * 2, pr * 2);
    else { c.fillStyle = a.char.color; c.fillRect(px - pr, -pr, pr * 2, pr * 2); }
    c.restore();
    c.beginPath(); c.arc(px, 0, pr, 0, TAU);
    c.strokeStyle = '#fff'; c.lineWidth = 2 * S;
    c.shadowColor = a.char.color; c.shadowBlur = 16 * S; c.stroke(); c.shadowBlur = 0;

    // 대사 — 음성 클립의 대사 자막 시간표를 따라 바뀐다 (고정 텍스트 아님)
    c.textAlign = 'left'; c.textBaseline = 'middle';
    const fs = Math.max(12, Math.min(21 * S, W * .05));
    const tx = px + pr + 10 * S;
    const line = ultCaptionFor(a, bd);
    const avail = W - tx - 12 * S;
    let fs2 = fs;
    const meas = t => {
      c.font = `900 ${Math.round(t)}px system-ui,-apple-system,sans-serif`;
      return c.measureText(line).width;
    };
    if (meas(fs2) > avail) { fs2 = Math.max(9, fs2 * avail / meas(fs2)); meas(fs2); }
    /* 문장이 바뀔 때 톡 튀는 느낌 */
    if (bd.capLine !== line) { bd.capLine = line; bd.capT0 = B.now || 0; }
    const capPop = Math.max(0, 1 - ((B.now || 0) - (bd.capT0 || 0)) / .22);
    c.save();
    c.translate(tx, -1 * S);
    c.scale(1 + capPop * .10, 1 + capPop * .10);
    c.lineWidth = 5 * S; c.strokeStyle = 'rgba(0,0,0,.85)';
    c.strokeText(line, 0, 0);
    c.fillStyle = '#fff';
    c.fillText(line, 0, 0);
    c.restore();
    c.textBaseline = 'alphabetic';
    c.restore();
  }

  /* «무다무다!!» — 컷신이 걷히는 순간 화면에 크게 한 번 마주 앉힌다 */
  if (bd.sync && bd.sync.aw3) {
    const tk = ultNow(a) - DIO_AWS3.mudaAt;
    if (tk >= 0 && tk < .85) {
      const k = clamp(tk / .85, 0, 1);
      const pop = 1 + .5 * Math.max(0, 1 - k * 3.2);
      c.save();
      c.globalAlpha = Math.min(1, (1 - k) * 2.4);
      c.translate(W * .5, H * .30 + k * 12 * S);
      c.rotate(-.05);
      c.scale(pop, pop);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      const fs = Math.max(26, Math.min(56, W * .13));
      c.font = `900 ${Math.round(fs)}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
      c.lineJoin = 'round';
      c.lineWidth = fs * .30; c.strokeStyle = '#2a0622';
      c.strokeText('무다무다!!', 0, 0);
      const gr = c.createLinearGradient(0, -fs * .6, 0, fs * .6);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(.55, '#ffd7f0'); gr.addColorStop(1, '#ff8fd8');
      c.fillStyle = gr;
      c.fillText('무다무다!!', 0, 0);
      c.restore();
    }
  }

  // 콤보 카운터
  if (bd.combo > 0 && bd.phase !== 'intro') {    const pop = 1 + bd.pop * .3;
    c.save();
    c.globalAlpha = (1 - outroK) * Math.min(1, bd.combo / 2);
    c.translate(24 + Math.min(120, W * .24), barH + 120 * S);
    c.rotate(-.06);
    c.scale(pop, pop);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const fs2 = Math.max(20, Math.min(40 * S, W * .105));
    c.font = `900 ${Math.round(fs2)}px system-ui,-apple-system,sans-serif`;
    c.lineWidth = 8 * S; c.strokeStyle = 'rgba(0,0,0,.85)';
    c.strokeText(bd.combo + ' HIT', 0, 0);
    c.fillStyle = '#fff'; c.fillText(bd.combo + ' HIT', 0, 0);
    c.font = `900 ${Math.round(Math.max(8, 11 * S))}px system-ui,sans-serif`;
    c.fillStyle = a.char.color;
    c.lineWidth = 4 * S;
    c.strokeText('BEATDOWN', 0, fs2 * .78);
    c.fillText('BEATDOWN', 0, fs2 * .78);
    c.restore();
  }
  c.restore();
}

/* ============================================================
   각성 1번 — 「생명 파문 오버드라이브」 (죠나단 · 체페리 공용)
   1페이즈는 만화 칸 컷신, 2페이즈는 아레나에서 나뭇잎이 모여
   상대 위로 떠올랐다가 내리꽂히는 연출.
   ============================================================ */

/* 잎사귀 하나 — 단풍잎을 닮은 잎 모양 (모든 나뭇잎 연출이 이걸 쓴다) */
function drawLeafShape(c, x, y, r, rot, color, alpha, back) {
  c.save();
  c.translate(x, y); c.rotate(rot);
  c.globalAlpha = alpha;
  c.fillStyle = back || color;
  c.beginPath();
  c.moveTo(0, -r);
  c.bezierCurveTo(r * .92, -r * .52, r * .78, r * .62, 0, r);
  c.bezierCurveTo(-r * .78, r * .62, -r * .92, -r * .52, 0, -r);
  c.fill();
  c.strokeStyle = 'rgba(70,46,10,.55)';
  c.lineWidth = Math.max(.6, r * .11);
  c.beginPath(); c.moveTo(0, -r * .82); c.lineTo(0, r * .82); c.stroke();
  if (!back) {
    c.globalAlpha = alpha * .5;
    c.strokeStyle = 'rgba(255,240,180,.55)';
    c.lineWidth = Math.max(.5, r * .07);
    c.beginPath(); c.moveTo(0, -r * .1); c.lineTo(r * .5, -r * .55); c.stroke();
    c.beginPath(); c.moveTo(0, r * .1); c.lineTo(-r * .5, r * .42); c.stroke();
  }
  c.restore();
}

function drawLeafS1World(c, B) {
  const C = B.leafS1;
  if (!C || C.phase === 'cine') return;
  const S = GS.S;
  const b = C.b;
  if (!b) return;
  const at = leafCineNow(B);
  const t = (C.tgt && !C.tgt.dead) ? C.tgt : null;
  const tx = t ? t.x : b.x;
  const ty = t ? t.y : b.y;
  const g0 = C.g0 != null ? C.g0 : LEAF_S1.shoutAt;
  const g1 = C.liftAt != null ? C.liftAt : LEAF_S1.liftAt;
  const g2 = C.slamAt != null ? C.slamAt : LEAF_S1.slamAt;
  const grow = clamp((at - g0) / Math.max(.01, g1 - g0), 0, 1);
  const rise = clamp((at - g1) / Math.max(.01, g2 - g1), 0, 1);
  const after = at - g2;
  const smashK = after >= 0 ? clamp(after / .4, 0, 1) : 0;

  /* 1) 상대 주위로 몰려드는 나뭇잎 소용돌이 */
  const swirlN = 30;
  for (let i = 0; i < swirlN; i++) {
    const ph = i * 2.399;
    const spin = at * (2.6 + (i % 5) * .35);
    const a = ph + spin;
    const base = (150 + 40 * Math.sin(ph * 1.7)) * S;
    const rr = base * (1 - grow * .78) + 16 * S;
    const lx = tx + Math.cos(a) * rr;
    const ly = ty + Math.sin(a) * rr * .62 - grow * 34 * S - rise * 10 * S;
    const al = 0.35 + 0.5 * Math.abs(Math.sin(ph + at * 3.4));
    const col = i % 4 === 0 ? '#a8d95e' : (i % 3 ? '#d9a83c' : '#b5762c');
    drawLeafShape(c, lx, ly, (7 + (i % 4) * 2.2) * S, a * 1.9, col, al);
  }

  /* 2) 황금 파문 고리 — 더미가 떠오를수록 커지고 밝아진다 */
  if (at >= g1 - .2 && after < .45) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const kk = clamp((at - g1 + .2) / .9, 0, 1);
      const rr = (26 + i * 34 + kk * 60) * S;
      const al = (after >= 0 ? (1 - smashK) : kk) * (.5 - i * .12);
      c.globalAlpha = Math.max(0, al);
      c.strokeStyle = i % 2 ? '#ffe38a' : '#a8f06a';
      c.lineWidth = (3.4 - i * .7) * S;
      c.shadowColor = '#c9f7a2'; c.shadowBlur = 18 * S;
      c.beginPath();
      c.ellipse(tx, ty - (after < 0 ? rise * 18 * S : 0), rr, rr * .42, 0, 0, TAU);
      c.stroke();
    }
    c.restore();
  }

  /* 3) 나뭇잎 더미 — 모여서(작게) → 떠오르고(위로) → 내리꽂힌다 */
  const img = LEAFPILE_IMG;
  if (img && img.complete && img.naturalWidth && at >= g0) {
    const tr = t ? t.r : 26 * S;
    let py, sc, rot, alpha;
    if (at < g1) {
      /* 바닥에 더미가 쌓이듯 작게 모인다 */
      py = ty + tr * .72;
      sc = .22 + .34 * grow;
      rot = (1 - grow) * .3 - .1;
      alpha = grow;
    } else if (at < g2) {
      const e = rise * rise * (3 - 2 * rise);       /* smoothstep — 천천히 뜨고 빨리 멈춘다 */
      py = ty + tr * .72 - LEAF_S1.lift * S * e;
      sc = .56 + .36 * e;
      rot = -.1 + .09 * Math.sin(at * 4.6);
      alpha = 1;
    } else {
      /* 내리꽂힘 — 상대를 덮치고 스러진다 */
      py = ty + tr * .55;
      sc = .95 - .10 * smashK;
      rot = 0;
      alpha = 1 - smashK;
    }
    const iw = 272 * S * sc;
    const ih = iw * (img.naturalHeight / Math.max(1, img.naturalWidth));
    c.save();
    c.globalAlpha = Math.max(0, alpha);
    /* 파문 빛무리 */
    if (at >= g1 - .1) {
      const gg = c.createRadialGradient(tx, py, ih * .1, tx, py, ih * .95);
      gg.addColorStop(0, 'rgba(201,247,162,.42)');
      gg.addColorStop(.55, 'rgba(168,240,106,.20)');
      gg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gg;
      c.beginPath(); c.arc(tx, py, ih * .95, 0, TAU); c.fill();
    }
    c.translate(tx, py); c.rotate(rot);
    c.shadowColor = 'rgba(168,240,106,.85)'; c.shadowBlur = 30 * S;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, -iw / 2, -ih / 2, iw, ih);
    c.restore();
    c.globalAlpha = 1;
  }

  /* 4) 캐스터 쪽 파문 잔불 */
  if (b && !b.dead) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = .18 + .12 * Math.sin(at * 7);
    const gg = c.createRadialGradient(b.x, b.y, b.r * .3, b.x, b.y, b.r * 3.1);
    gg.addColorStop(0, 'rgba(201,247,162,.5)');
    gg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gg;
    c.beginPath(); c.arc(b.x, b.y, b.r * 3.1, 0, TAU); c.fill();
    c.restore();
  }
}

function drawLeafS1Cine(c, B) {
  const C = B.leafS1;
  if (!C || !C.b || C.phase !== 'cine') return;
  if (typeof LEAF_CINE === 'undefined' || !LEAF_CINE.cuts) return;
  const W = GS.W, H = GS.H, S = GS.S, now = B.now;
  const at = leafCineNow(B);
  const cuts = LEAF_CINE.cuts;
  let idx = -1;
  for (let i = 0; i < cuts.length; i++) if (at >= cuts[i].t) idx = i;
  if (idx < 0) return;
  const cut = cuts[idx];
  const nextT = (idx + 1 < cuts.length) ? cuts[idx + 1].t : Infinity;
  const endT = (cut.until != null) ? cut.until : nextT;
  if (at >= endT) return;
  const img = (() => { const im = LEAFCINE_IMG[cut.img]; return (im && im.complete && im.naturalWidth) ? im : null; })();

  /* 1) 배경 — 깊은 초록빛 어둠 + 파문 불티 */
  c.save();
  /* 컷인 동안은 아레나를 완전히 덮는다 (뒤 비치는 그림 없이) */
  c.fillStyle = '#04100a';
  c.fillRect(0, 0, W, H);
  const egd = c.createRadialGradient(W * .5, H * .48, Math.min(W, H) * .10, W * .5, H * .5, Math.max(W, H) * .82);
  egd.addColorStop(0, 'rgba(96,168,60,.34)');
  egd.addColorStop(.55, 'rgba(8,32,14,.55)');
  egd.addColorStop(1, 'rgba(0,0,0,.92)');
  c.fillStyle = egd; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.1 + now * .7 + at * .4;
    const rr = Math.min(W, H) * (.22 + .3 * ((i * 5) % 7) / 6);
    drawLeafShape(c, W * .5 + Math.cos(a) * rr, H * .5 + Math.sin(a * 1.3) * rr * .9,
      (5 + (i % 4) * 2) * S, a * 1.6, i % 3 ? '#c9a84a' : '#a8d95e',
      .10 + .16 * Math.abs(Math.sin(now * 1.5 + i)));
  }

  /* 2) 집중선 */
  const mx = W * .5, my = H * .5;
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const ang = i / 34 * TAU + Math.sin(now * 1.5 + i) * .03;
    const r0 = Math.min(W, H) * .26;
    const r1 = Math.hypot(W, H) * (.5 + .12 * ((i * 7) % 5) / 4);
    c.globalAlpha = .05 + .08 * ((i * 3) % 4) / 3;
    c.strokeStyle = i % 4 === 0 ? '#a8f06a' : '#fff6cf';
    c.lineWidth = (i % 3 === 0 ? 2.2 : 1) * S;
    c.beginPath();
    c.moveTo(mx + Math.cos(ang) * r0, my + Math.sin(ang) * r0);
    c.lineTo(mx + Math.cos(ang) * r1, my + Math.sin(ang) * r1);
    c.stroke();
  }
  c.restore(); c.globalAlpha = 1;

  /* 3) 만화 칸 — 사용자가 보낸 클립에서 뽑은 장면 */
  const pw = Math.min(W * 1.16, 560);
  const ph = pw / (cut.aps || 2.23);
  const inP = clamp((at - cut.t) / .18, 0, 1);
  const ep = 1 - Math.pow(1 - inP, 3);
  const sc = 1.28 - .28 * ep;
  const rot = (cut.rot || -.03) + (1 - ep) * .09;
  const cx = W * .5 - (1 - ep) * W * .16;
  const cy = H * .48;

  c.save();
  c.translate(cx, cy); c.rotate(rot); c.scale(sc, sc);
  c.save();
  c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 26 * S; c.shadowOffsetY = 6 * S;
  c.fillStyle = '#0a1408';
  c.fillRect(-pw / 2 - 9 * S, -ph / 2 - 9 * S, pw + 18 * S, ph + 18 * S);
  c.restore();
  const rim = c.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2);
  rim.addColorStop(0, '#a8f06a'); rim.addColorStop(.45, '#fff6cf'); rim.addColorStop(1, '#4f8a22');
  c.fillStyle = rim;
  c.fillRect(-pw / 2 - 4 * S, -ph / 2 - 4 * S, pw + 8 * S, ph + 8 * S);

  c.save();
  c.beginPath(); c.rect(-pw / 2, -ph / 2, pw, ph); c.clip();
  if (img) {
    const push = 1 + .05 * clamp((at - cut.t) / Math.max(.3, endT - cut.t), 0, 1);
    const kk = Math.max(pw / img.naturalWidth, ph / img.naturalHeight) * push;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, -img.naturalWidth * kk / 2, -img.naturalHeight * kk / 2, img.naturalWidth * kk, img.naturalHeight * kk);
  } else {
    const g2 = c.createLinearGradient(0, -ph / 2, 0, ph / 2);
    g2.addColorStop(0, '#2c4a12'); g2.addColorStop(1, '#0a1406');
    c.fillStyle = g2; c.fillRect(-pw / 2, -ph / 2, pw, ph);
  }
  const vg = c.createLinearGradient(0, -ph / 2, 0, ph / 2);
  vg.addColorStop(0, 'rgba(4,14,4,.40)');
  vg.addColorStop(.26, 'rgba(0,0,0,0)');
  vg.addColorStop(.74, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4,14,4,.58)');
  c.fillStyle = vg; c.fillRect(-pw / 2, -ph / 2, pw, ph);
  c.restore();

  c.strokeStyle = 'rgba(8,18,4,.9)'; c.lineWidth = 1.4 * S;
  c.strokeRect(-pw / 2 + 2 * S, -ph / 2 + 2 * S, pw - 4 * S, ph - 4 * S);

  /* 자막 띠 — 대사가 있는 칸에만 */
  if (cut.cap) {
    const bh = ph * .2;
    const by = ph / 2 - bh;
    c.fillStyle = 'rgba(8,18,6,.93)';
    c.fillRect(-pw / 2 + 2 * S, by, pw - 4 * S, bh);
    c.strokeStyle = '#a8f06a'; c.lineWidth = 1.6 * S;
    c.strokeRect(-pw / 2 + 5 * S, by + 3 * S, pw - 10 * S, bh - 6 * S);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const fs = cineCaptionSize(c, cut.cap, Math.min(bh * .48, pw * .1), Math.min(pw, W) - 30 * S);
    c.font = `900 ${fs}px system-ui,-apple-system,'Apple SD Gothic Neo',sans-serif`;
    c.lineWidth = fs * .22; c.strokeStyle = '#26520a';
    c.strokeText(cut.cap, 0, by + bh / 2 + 1 * S);
    c.fillStyle = '#f2ffd6';
    c.fillText(cut.cap, 0, by + bh / 2 + 1 * S);
  }

  const ks = Math.max(20, Math.min(46, W * .1));
  drawMangaKata(c, cut.kata || 'ゴゴゴ', -pw / 2 + ks * 1.1, -ph / 2 + ks * .8, ks, .14, '#f4ffe0', '#254d09');
  c.restore();

  /* 4) 마지막 칸 — 화면을 가르는 황금파문 섬광 */
  if (cut.impact) {
    const k = clamp((at - cut.t) / .42, 0, 1);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU + .15;
      const len = Math.max(W, H) * (.18 + .55 * k) * (.7 + .3 * ((i * 5) % 7) / 6);
      c.globalAlpha = (1 - k) * .45;
      c.strokeStyle = i % 3 ? '#c9f7a2' : '#fff6cf';
      c.lineWidth = (2 + (i % 4)) * S * (1 - k * .5);
      c.beginPath();
      c.moveTo(W * .5 + Math.cos(a) * W * .05, H * .5 + Math.sin(a) * H * .05);
      c.lineTo(W * .5 + Math.cos(a) * len, H * .5 + Math.sin(a) * len);
      c.stroke();
    }
    c.restore();
  }

  /* 5) 칸 바깥으로 흩날리는 나뭇잎 */
  for (let i = 0; i < 12; i++) {
    const a = i * 2.7 + now * .9;
    const rr = Math.min(W, H) * (.36 + .12 * Math.sin(now * .8 + i));
    drawLeafShape(c, W * .5 + Math.cos(a) * rr, H * .55 + Math.sin(a * 1.2) * rr * .8,
      (5 + (i % 3) * 2.4) * S, a * 1.4, i % 3 ? '#d9a83c' : '#a8d95e',
      .16 + .2 * Math.abs(Math.sin(now * 1.7 + i)));
  }
  c.globalAlpha = 1;
}

/* ============================================================
   ⚡ 각성 컷신 — 디오(#4990) · 죠나단(#5028)
   각성 버튼을 누르면 사용자가 보낸 애니 클립에서 뽑은 만화 칸 네 장이
   음성 시각에 맞춰 차례로 꽂히고, 대사가 자막 띠로 따라간다.
   ============================================================ */
const AWK_CINE_SKIN = {
  dio:      { rim: ['#ff8a7a', '#fff6cf', '#6a0812'], cap: '#fff0ee', capEdge: '#5a0a12' },
  jonathan: { rim: ['#ffe38a', '#fff6cf', '#7a5306'], cap: '#fffbe8', capEdge: '#5a3c06' },
  zeppeli:  { rim: ['#d7b8ff', '#fff6cf', '#4a2a80'], cap: '#f7f1ff', capEdge: '#3a1f6a' },
  speedwagon: { rim: ['#ffc078', '#fff6cf', '#7a3a06'], cap: '#fff8ef', capEdge: '#5a2a06' }
};

/* 배경 집중선의 색 기둥 — 캐릭터 색 */
const AWK_CINE_GLOW = {
  dio: 'rgba(190,20,40,.30)', jonathan: 'rgba(210,150,30,.30)',
  zeppeli: 'rgba(150,90,230,.30)', speedwagon: 'rgba(230,140,40,.30)'
};

/* 이름 띠 — 누구의 각성인지 */
const AWK_CINE_NAME = {
  dio: 'DIO BRANDO', jonathan: 'JONATHAN JOESTAR',
  zeppeli: 'WILL A. ZEPPELI', speedwagon: 'ROBERT E. O. SPEEDWAGON'
};

function awkCineImg(id, i) {
  if (id === 'speedwagon') return (SWAWK_IMG[i] && SWAWK_IMG[i].complete && SWAWK_IMG[i].naturalWidth) ? SWAWK_IMG[i] : null;
  const arr = id === 'dio' ? DIOAWK_IMG : (id === 'zeppeli' ? ZEPAWK_IMG : JONAWK_IMG);
  const im = arr[i];
  return (im && im.complete && im.naturalWidth) ? im : null;
}

function drawAwkCine(c, B) {
  const C = B.awkCine;
  if (!C || !C.b) return;
  if (typeof AWK_CINE === 'undefined' || !AWK_CINE[C.id]) return;
  const cfg = AWK_CINE[C.id], cuts = cfg.cuts;
  const skin = AWK_CINE_SKIN[C.id] || AWK_CINE_SKIN.dio;
  const W = GS.W, H = GS.H, S = GS.S, now = B.now;
  const at = awkCineNow(B);
  let idx = -1;
  for (let i = 0; i < cuts.length; i++) if (at >= cuts[i].t) idx = i;
  if (idx < 0) return;
  const cut = cuts[idx];
  const endT = (cut.until != null) ? cut.until : ((idx + 1 < cuts.length) ? cuts[idx + 1].t : C.dur);
  if (at >= endT) return;
  const img = awkCineImg(C.id, cut.img);
  const acc = cfg.tone;

  /* 1) 배경 — 캐릭터 색의 어둠 + 집중선 */
  c.save();
  c.fillStyle = cfg.bg;
  c.fillRect(0, 0, W, H);
  const bg = c.createRadialGradient(W * .5, H * .46, Math.min(W, H) * .08, W * .5, H * .5, Math.max(W, H) * .82);
  bg.addColorStop(0, AWK_CINE_GLOW[C.id] || 'rgba(210,150,30,.30)');
  bg.addColorStop(.55, 'rgba(10,4,8,.55)');
  bg.addColorStop(1, 'rgba(0,0,0,.94)');
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 32; i++) {
    const ang = i / 32 * TAU + Math.sin(now * 1.3 + i) * .03;
    const r0 = Math.min(W, H) * .30;
    const r1 = Math.hypot(W, H) * (.48 + .12 * ((i * 7) % 5) / 4);
    c.globalAlpha = .04 + .07 * ((i * 3) % 4) / 3;
    c.strokeStyle = i % 4 === 0 ? acc : '#fff6cf';
    c.lineWidth = (i % 3 === 0 ? 2 : 1) * S;
    c.beginPath();
    c.moveTo(W * .5 + Math.cos(ang) * r0, H * .46 + Math.sin(ang) * r0);
    c.lineTo(W * .5 + Math.cos(ang) * r1, H * .46 + Math.sin(ang) * r1);
    c.stroke();
  }
  c.restore(); c.globalAlpha = 1;

  /* 2) 만화 칸 — 16:9 */
  const pw = Math.min(W * 1.14, 580);
  const ph = pw * 9 / 16;
  const inP = clamp((at - cut.t) / .18, 0, 1);
  const ep = 1 - Math.pow(1 - inP, 3);
  const sc = 1.24 - .24 * ep;
  const rot = (cut.rot || -.03) + (1 - ep) * .08;
  const cx = W * .5 - (1 - ep) * W * .15;
  const cy = H * .46;

  c.save();
  c.translate(cx, cy); c.rotate(rot); c.scale(sc, sc);
  c.save();
  c.shadowColor = 'rgba(0,0,0,.88)'; c.shadowBlur = 28 * S; c.shadowOffsetY = 7 * S;
  c.fillStyle = '#0a0508';
  c.fillRect(-pw / 2 - 9 * S, -ph / 2 - 9 * S, pw + 18 * S, ph + 18 * S);
  c.restore();
  const rim = c.createLinearGradient(-pw / 2, -ph / 2, pw / 2, ph / 2);
  rim.addColorStop(0, skin.rim[0]); rim.addColorStop(.45, skin.rim[1]); rim.addColorStop(1, skin.rim[2]);
  c.fillStyle = rim;
  c.fillRect(-pw / 2 - 4 * S, -ph / 2 - 4 * S, pw + 8 * S, ph + 8 * S);

  c.save();
  c.beginPath(); c.rect(-pw / 2, -ph / 2, pw, ph); c.clip();
  if (img) {
    const push = 1 + .05 * clamp((at - cut.t) / Math.max(.3, endT - cut.t), 0, 1);
    const kk = Math.max(pw / img.naturalWidth, ph / img.naturalHeight) * push;
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, -img.naturalWidth * kk / 2, -img.naturalHeight * kk / 2, img.naturalWidth * kk, img.naturalHeight * kk);
  } else {
    const g2 = c.createLinearGradient(0, -ph / 2, 0, ph / 2);
    g2.addColorStop(0, '#2a1016'); g2.addColorStop(1, '#0a0508');
    c.fillStyle = g2; c.fillRect(-pw / 2, -ph / 2, pw, ph);
  }
  const vg = c.createLinearGradient(0, -ph / 2, 0, ph / 2);
  vg.addColorStop(0, 'rgba(6,2,4,.42)');
  vg.addColorStop(.26, 'rgba(0,0,0,0)');
  vg.addColorStop(.74, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(6,2,4,.58)');
  c.fillStyle = vg; c.fillRect(-pw / 2, -ph / 2, pw, ph);
  c.restore();

  c.strokeStyle = 'rgba(8,3,5,.92)'; c.lineWidth = 1.4 * S;
  c.strokeRect(-pw / 2 + 2 * S, -ph / 2 + 2 * S, pw - 4 * S, ph - 4 * S);

  /* 3) 자막 띠 — 대사가 있는 칸에만 */
  if (cut.cap) {
    /* '|' 로 줄을 나눈 자막도 받는다 (긴 대사용) */
    const lines = String(cut.cap).split('|');
    const many = lines.length > 1;
    const bh = ph * (many ? .235 : .19);
    const by = ph / 2 - bh;
    c.fillStyle = 'rgba(10,4,7,.94)';
    c.fillRect(-pw / 2 + 2 * S, by, pw - 4 * S, bh);
    c.strokeStyle = acc; c.lineWidth = 1.6 * S;
    c.strokeRect(-pw / 2 + 5 * S, by + 3 * S, pw - 10 * S, bh - 6 * S);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const longest = lines.reduce((a, b) => (b.length > a.length ? b : a), '');
    const maxFs = many ? Math.min(bh * .38, pw * .082) : Math.min(bh * .5, pw * .105);
    const fs = (typeof cineCaptionSize === 'function')
      ? cineCaptionSize(c, longest, maxFs, Math.min(pw, W) - 30 * S)
      : maxFs;
    c.font = '900 ' + fs + 'px system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif';
    c.lineWidth = fs * .22; c.strokeStyle = skin.capEdge;
    lines.forEach((ln, i) => {
      const ly = by + bh * (i + .5) / lines.length + 1 * S;
      c.strokeText(ln, 0, ly);
      c.fillStyle = skin.cap;
      c.fillText(ln, 0, ly);
    });
  }
  const ks = Math.max(20, Math.min(46, W * .1));
  if (typeof drawMangaKata === 'function') {
    drawMangaKata(c, cut.kata || 'ゴゴゴ', -pw / 2 + ks * 1.1, -ph / 2 + ks * .8, ks, .14,
      C.id === 'dio' ? '#ffe9e6' : '#fffbe6', C.id === 'dio' ? '#52060e' : '#4a3204');
  }
  c.restore();

  /* 4) 마지막 칸 — 화면을 가르는 섬광 */
  if (cut.impact) {
    const k = clamp((at - cut.t) / .42, 0, 1);
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU + .15;
      const len = Math.max(W, H) * (.18 + .55 * k) * (.7 + .3 * ((i * 5) % 7) / 6);
      c.globalAlpha = (1 - k) * .45;
      c.strokeStyle = i % 3 ? acc : '#fff6cf';
      c.lineWidth = (2 + (i % 4)) * S * (1 - k * .5);
      c.beginPath();
      c.moveTo(W * .5 + Math.cos(a) * W * .05, H * .5 + Math.sin(a) * H * .05);
      c.lineTo(W * .5 + Math.cos(a) * len, H * .5 + Math.sin(a) * len);
      c.stroke();
    }
    c.restore();
  }
  /* 5) 이름 띠 — 누구의 각성인지 */
  const nm = AWK_CINE_NAME[C.id] || AWK_CINE_NAME.jonathan;
  c.save();
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const nf = Math.max(11, Math.min(17, W * .042));
  c.font = '900 ' + nf + 'px system-ui,-apple-system,"Apple SD Gothic Neo",sans-serif';
  c.globalAlpha = .92;
  c.lineWidth = nf * .3; c.strokeStyle = 'rgba(0,0,0,.85)';
  c.strokeText('⚡ ' + nm, W * .5, H * .148);
  c.fillStyle = acc;
  c.fillText('⚡ ' + nm, W * .5, H * .148);
  c.restore();
  c.globalAlpha = 1;
}
