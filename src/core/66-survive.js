/* ============================================================
   🦇 VSURV — 죠죠 볼 «뱀서류» 서바이벌 (1~4인)
   ------------------------------------------------------------
   1:1 대전 · 연습 · 난투 · 온라인 대전은 그대로 두고, 같은 엔진 위에
   뱀서류(Vampire Survivors) 방식의 생존 모드를 얹는다.

   · 웨이브가 사방에서 몰려오고, «그 캐릭터의 진짜 일반공격» 을 내가 👊 버튼으로
     직접 친다 (castBasic 그대로 재사용 · #8929). 누르고 있으면 쿨마다 계속 나가고,
     끌면 그 방향, 그냥 누르면 가장 가까운 적을 향한다. AI 동료만 자동으로 친다.
   · 👊 평타와 🛡 방어만 쓴다 — 캐릭터 고유 스킬(S1·S2·S3)과 각성은 이 모드에 없다 (#9130).
     고른 캐릭터의 초상·이름·능력치만 그대로 가져오고, 레벨업 3택 카드는 순수
     기본 전투·생존 업그레이드(공격력·공격 속도·사거리·이동·체력·자석·경험치)만 나온다.
   · 적은 B.balls 안의 «공» 이라 투사체·근접 판정·화상·각성 피해가 전부
     기존 엔진 그대로 들어간다. 다만 vsFoe 표시로 AI·가드·충돌 반동은 끈다.
   · 2~4인은 같은 편(team 0)의 AI 동료로 함께 싸운다.
   ============================================================ */
/* 🗺 뱀서류 «지금 스테이지» (#10825)
   로비(69-lobby.js)의 «지금 이 스테이지» 카드와 스테이지 판이 같은 값을 본다.
   스테이지 state 는 선택 화면을 잇는 두 번째 IIFE 안에 있으므로, 값과 목록을
   여기(파일 맨 앞)에 두고 양쪽이 같이 쓴다. 1부만 열려 있고, 고른 값은 이 기기에 남는다. */
var VS_STAGE = (function () {
  var list = [
    { no: 1, part: '1부', nm: '팬텀 블러드',      en: 'PHANTOM BLOOD',           open: true,  tag: '30 웨이브 · 최종보스 DIO' },
    { no: 2, part: '2부', nm: '전투조류',        en: 'BATTLE TENDENCY',         open: false, tag: '준비중' },
    { no: 3, part: '3부', nm: '스타더스트 크루세이더즈', en: 'STARDUST CRUSADERS', open: false, tag: '준비중' },
    { no: 4, part: '4부', nm: '다이아몬드는 부서지지 않는다', en: 'DIAMOND IS UNBREAKABLE', open: false, tag: '준비중' },
    { no: 5, part: '5부', nm: '황금의 바람',      en: 'GOLDEN WIND',            open: false, tag: '준비중' },
    { no: 6, part: '6부', nm: '스톤 오션',        en: 'STONE OCEAN',            open: false, tag: '준비중' }
  ];
  var no = 1;
  try {
    var s0 = +localStorage.getItem('jojo_vs_stage');
    if (list.some(function (x) { return x.no === s0 && x.open; })) no = s0;
  } catch (e) {}
  return {
    list: list,
    no: function () { return no; },
    info: function () {
      var st = list.filter(function (x) { return x.no === no; })[0] || list[0];
      return { no: st.no, part: st.part, nm: st.nm, en: st.en, tag: st.tag, open: !!st.open };
    },
    pick: function (n) {
      var st = list.filter(function (x) { return x.no === (+n | 0); })[0];
      if (!st || !st.open) return false;
      no = st.no;
      try { localStorage.setItem('jojo_vs_stage', String(no)); } catch (e) {}
      return true;
    }
  };
})();
/* 스테이지 판을 여는 함수는 셋째 단계 IIFE 가 채운다 (VSURV.openStages 통로) */
var VS_STAGE_UI = {};

const VSURV = (function () {
  'use strict';

  const $ = function (id) { return document.getElementById(id); };

  /* ---------------- 설정 ---------------- */
  const CFG = {
    waveSec: 26,          /* 예전 «시간 지나면 다음 웨이브» 시절의 값 — 이제는 안 쓴다 */
    eliteSec: 30,         /* 예전 엘리트 주기 — 이제는 웨이브마다 배정한다 */
    bossSec: 78,          /* 예전 보스 주기 — 이제는 웨이브마다 배정한다 */
    clearDelay: 1.5,      /* 웨이브의 적을 다 잡은 뒤 «WAVE CLEAR» 를 보여 주는 시간(초) */
    skipSec: 10,          /* #9721 — 웨이브 시작 후 이 시간이 지나면 «다음 웨이브» 건너뛰기가 나타난다 */
    spawnMin: .22,
    /* 적이 1.5배 커진 만큼 화면이 «몸» 으로 꽉 차지 않게 동시 마릿수를 조금 줄였다 (#9026) */
    maxFoesBase: 58,
    maxFoesPerWave: 9,
    maxFoesCap: 118,
    /* #11252 — «다음 웨이브» 건너뛰기 한 번은 이만큼까지는 상한을 넘겨서 부른다.
       10초에 한 번뿐이라 필드는 최대 118 + 14 로 유지된다 (성능·화면 밀도 그대로). */
    skipGrace: 14,
    magnetBase: 118,       /* 코인이 보석과 함께 오므로 조금 더 끌어당긴다 (#9288) */
    gemMagnetSpeed: 560,
    gemLife: 30,
    cards: 3,
    playerIframes: .34,   /* 연속 접촉 피해 사이의 무적 */
    allyRevive: 11,       /* 동료가 쓰러진 뒤 다시 일어서는 시간(초) */
    /* 🧱 안정화 상한 (#11512) — 폰에서 300 마리가 몰려도 판이 «터지지 않게»
       프레임마다 쌓이는 것들에 전부 천장을 둔다. 넘치면 «오래된 것» 부터 버린다. */
    fxCap: 300,           /* 화면 효과(스파크·링·참격) 동시 수 */
    gemCap: 220,          /* 바닥에 굴러다니는 경험치 보석 수 (넘치면 가까운 보석에 합친다) */
    dropCap: 16,          /* 바닥 아이템(회복·폭탄·자석·시계) 동시 수 */
    zapCap: 18,           /* ⚸ 연쇄 번개 줄기 동시 수 */
    dotBudget: 26,        /* 한 프레임에 처리하는 도트 피해 «건수» 상한 (300 마리 대비) */
    foeCapHard: 320       /* 필드 적 «비상» 상한 — 여기까지 오면 버그로 본다 (실제 판은 132/군단 46) */
  };

  /* ---------------- 적 ----------------
     #9026 — «적이 너무 작아서 안 보인다» 는 말에 반지름을 1.5배로 키웠다.
     r 은 히트박스이고 그림(foeSprite)도 r 에 맞춰 같이 커지므로
     초상·테두리·체력 바가 한꺼번에 보이는 크기가 된다 (플레이어 공 r≈21px ↔ 시생인 r≈15px). */
  /* 1~4 웨이브 — 사용자가 보낸 그림 3장(1부 시생인 4인조 · 시생인 · 아담스)만 나온다.
     5웨이브부터는 기존 풀(박쥐·두비의 시생인)에 엘리트 «왕 첸» 이 섞인다 (#9456).
     coin — 처치했을 때 «경험치 보석과 함께» 오르는 코인 양 (적마다 다르다). */
  /* 적 종류 — r 은 «몸 반지름»(무대 px · 화면 배율 S 를 곱해 쓴다) 이고 히트박스·그림·테두리가 함께 커진다.
     #10970 · #10979 — 크기 사다리를 웨이브 순서대로 또렷하게 벌렸다:
       일반 시생인(22~27) < 왕첸 엘리트(40 · 5w~) < 잭 더 리퍼(58 · 15w~) < 두비(82 · 25w~)
       < 중간보스 브루포드(100 · 10w) < 타커스(130 · 20w) < 최종보스 DIO(180 · 30w)
     값은 «무대 px» 라 화면에서는 카메라 배율이 곱해진다. 웨이브가 오르면 카메라가 멀어져
     화면 속 크기가 작아지므로, 사다리가 «화면에서도» 유지되게 뒤 단계일수록 더 크게 잡았다
     (화면 반지름 412px 기기 기준 ≈ 왕첸 32 · 잭 39 · 두비 46 · 브루포드 74 · 타커스 79 · DIO 94).
     보스는 «훨씬» 크게 — 화면에서 위압감이 느껴질 만큼(플레이어의 6~8배) 키웠다. */
  const FOES = {
    /* 👮 경찰봉(#11085) · 💥 돌진(#11105) — 사용자가 보낸 그림을 avatars.json 과
       한 장씩 대조해 확인한 짝이다 (2026-12-15).
         · 7120 «경찰 좀비 얼굴» = av:'vs_ghoul' = **ghoul**  → 경찰봉을 휘두른다
         · 7122 «4인조 시생인»   = av:'vs_zombie' = **zombie** → 몸으로 돌진한다
       (이름 `av` 만 보고 반대로 붙이기 쉽다 — 그림과 av 는 서로 뒤바뀌어 들어가 있다) */
    zombie:  { nm: '시생인',        hp: 18,  spd: 78,  dmg: 7,  r: 22, xp: 1,  coin: 1,  col: '#9be7a6', av: 'vs_zombie', mass: .55, early: true, charge: true },
    ghoul:   { nm: '시생인',        hp: 32,  spd: 70,  dmg: 9,  r: 25, xp: 2,  coin: 2,  col: '#c7b1ff', av: 'vs_ghoul',  mass: .7,  early: true, baton: true },
    adams:   { nm: '아담스',        hp: 54,  spd: 96,  dmg: 12, r: 26, xp: 4,  coin: 4,  col: '#ffb0c0', av: 'vs_adams',  mass: .95, early: true, tongue: true },
    bat:     { nm: '흡혈 박쥐',     hp: 9,   spd: 128, dmg: 4,  r: 15, xp: 1,  coin: 1,  col: '#c9a6ff', bat: true,      mass: .3  },
    /* 「두비의 시생인」 — 그림이 경찰 좀비(vs_ghoul)와 «같은 얼굴» 이라 봉도 같이 든다.
       (같은 얼굴인데 한 쪽만 떨봉이 없으면 «빠진 것» 처럼 보인다 · 2026-12-15) */
    brawler: { nm: '두비의 시생인', hp: 46,  spd: 84,  dmg: 11, r: 27, xp: 3,  coin: 3,  col: '#ffc48a', av: 'vs_ghoul',  mass: .85, baton: true },
    /* #9456 — 왕 첸은 일반 풀에서 빠지고 «엘리트» 로 나온다 (아래 elite). 정의는 _spawn 용으로 남겨 둔다 */
    wangchan:{ nm: '왕 첸',         hp: 72,  spd: 106, dmg: 13, r: 34, xp: 6,  coin: 6,  col: '#e0b0ff', av: 'vs_wangchan', mass: .8, heal: true },
    /* #11512 — 강적 체력 «대폭» 하향 (사용자: «왕첸같은애들 체력이 너무많아»).
       두비 150→85 · 왕첸 340→160 · 잭 64→36. 아래 ELITE_SCALE 로 웨이브 배율도
       잡몹(.24/웨이브)보다 훨씬 완만하게(.09/웨이브) 두어, 후반 웨이브에서
       강적 하나가 2천~3천을 넘던 것이 5백 안팎에서 멈춘다. */
    doobie:  { nm: '두비',          hp: 85,  spd: 92,  dmg: 18, r: 82, xp: 12, coin: 12, col: '#e27ad2', av: 'vs_doobie',  mass: 1.2, snake: true },
    /* 5웨이브부터 나오는 엘리트 — 이름·그림이 «왕 첸» 이다 (#9456) */
    elite:   { nm: '왕 첸',         hp: 160, spd: 62,  dmg: 16, r: 40, xp: 16, coin: 15, col: '#e0b0ff', av: 'vs_wangchan', mass: 2.4, elite: true, heal: true },
    jack:    { nm: '잭 더 리퍼',    hp: 36,  spd: 112, dmg: 14, r: 58, xp: 5,  coin: 5,  col: '#c9a6ff', av: 'jack',      mass: .85, knife: true },
    /* 10웨이브 중간보스 브루포드 — 그림은 «vs_bruford» (진짜 브루포드 흑기사 얼굴 · 원형으로 잘라 넣었다).
       15웨이브부터 섞이는 잭 더 리퍼는 av:'jack' 이라 둘의 얼굴이 다르다 (#9396 정정). */
    bruford: { nm: '브루포드',      hp: 900,  spd: 60,  dmg: 20, r: 100,  xp: 45, coin: 40, col: '#8fd8ff', av: 'vs_bruford', mass: 3,    elite: true, midboss: true },
    tarkus:  { nm: '타커스',        hp: 1500, spd: 56,  dmg: 26, r: 130, xp: 70, coin: 60, col: '#ffa2c0', av: 'tarkus',     mass: 3.4,  elite: true, midboss: true },
    boss:    { nm: 'DIO',           hp: 2400, spd: 54,  dmg: 24, r: 150, xp: 80, coin: 60, col: '#ff6a86', av: 'dio',      mass: 3.8, boss: true },
    /* 30웨이브 최종보스 — 1부 디오 (#9334). 타커스보다 훨씬 크고 단단하다 */
    diofinal:{ nm: 'DIO',           hp: 4200, spd: 62,  dmg: 34, r: 180, xp: 320, coin: 260, col: '#ffa42a', av: 'vs_diofinal', mass: 5.2, boss: true, final: true }
  };

  /* ============================================================
     👮 경찰봉 휘두르기 · 💥 4인조 돌진 (#11085 · #11105)
     ------------------------------------------------------------
     경찰 좀비(ghoul · av vs_ghoul) — 사거리 안에 들어오면 경찰봉을 크게 호를 그리며
     휘두른다. 봉은 «항상 손에 들고» 있고(대기 자세), 쿨마다 한 번씩 부채꼴로 내려친다.
     맞는 순간은 «봉이 몸 앞을 지나가는» 순간(hitAt) — 그때 닿은 공이 피해를 입는다.
     기존의 «몸으로 부딪혀 닿는 피해» 는 이 좀비에게는 쓰지 않는다(봉이 그 몫을 한다).

     시생인 4인조(zombie · av vs_zombie) — 멀찍이서도 몸을 낮추고 붉은 기를 모은 뒤
     곧장 플레이어에게 돌진한다. 예고(wind) 동안 방향을 잡고 거의 멈춰 서므로
     플레이어가 옆으로 비켜설 수 있다.
     ============================================================ */
  const BATON = {
    dur: .62,          /* 한 번 휘두르는 시간(초) */
    hitAt: .46,        /* 이 진행도에서 봉이 몸 앞을 지나간다 = 맞는 순간 */
    cd: 1.05,          /* 다음 휘두르기까지(초) */
    reach: 30,         /* 발밑에서 이만큼(S 배) 안이면 휘두른다 */
    len: 3.2,          /* 경찰봉 길이 = 몸 반지름 × 이 값 */
    thick: 1.9,        /* 봉 굵기 보정 — 원본 그림은 실물 비율이라 그대로 쓰면 너무 가늘다 */
    px: .6735,         /* 그림 안 «손잡이 밑동» 위치 (가로 비율) — 이 점을 축으로 돈다 */
    py: .101,          /* 〃 (세로 비율) */
    idle: 1.9,         /* 대기 자세 — 정면에서 이만큼 돌린 각(아래로 늘어뜨린다) */
    from: -2.3,        /* 휘두르기 시작 각(정면 기준) */
    to: 1.6,           /* 끝 각 */
    arc: 1.75          /* 맞는 각도 — 정면 ± 이 라디안 */
  };
  const CHARGE = {
    range: 215,        /* 이만큼(S 배) 안에 들어오면 돌진을 준비한다 */
    wind: .40,         /* 예고(기를 모으는) 시간(초) */
    dur: .30,          /* 돌진하는 시간(초) */
    mul: 3.3,          /* 돌진 속도 = 평소 속도 × 이 값 */
    cd: 3.3,           /* 돌진 쿨(초) */
    dmg: 1.25,         /* 부딪혔을 때 피해 배율 */
    hitGap: .45        /* 돌진 중 같은 공을 다시 때리기까지 */
  };

  /* 👅 아담스 «긴 혀 채찍» (#11131) — 1부 데이터의 아담스 S2 와 같은 결:
     예고 → 혀가 죽 뻗어 후려침 → 되감기. 뻗기/되감기는 «길이 하나» 로만 처리한다. */
  const TONGUE = {
    range: 178,        /* 이만큼(S 배) 안이면 혀를 뻗는다 */
    wind: .34,         /* 예고 */
    out: .20,          /* 뻗기 */
    hold: .09,         /* 끝까지 뻗은 순간 */
    back: .26,         /* 되감기 */
    all: .89,          /* wind + out + hold + back */
    cd: 2.7,
    dmg: 1.2,          /* 피해 배율 */
    w: 7.5             /* 혀 굵기(px · 몸 반지름 26 기준) */
  };

  /* 💚 왕첸 «자기 팀 힐» (#11140) — 깎인 같은 편을 반경 안에서 채워 준다 */
  const HEAL = {
    range: 195,        /* 이 반경(S 배) 안의 같은 편 (자기 포함) */
    cast: 1.15,        /* 모으는 시간 — 다 모이면 터진다 */
    cd: 7.0,           /* 쿨(초) */
    pct: .15,          /* 최대 체력의 15% */
    min: 8             /* 적어도 이만큼 */
  };

  /* 🔪 잭 «칼 던지기» (#11153) · 🐍 두비 «뱀» (#11156) — 둘 다 «날아가는 것» 하나로 굴린다 */
  const KNIFE = {
    range: 245, wind: .30, cd: 2.3, spd: 330, dmg: .85, n: 3, spread: .26, life: 1.7
  };
  const SNAKE = {
    range: 205, wind: .34, cd: 3.4, spd: 200, dmg: .95, n: 2, spread: .55, life: 3.6,
    turn: 2.6,         /* 쫓아오는 각속도(rad/s) — 살짝만 따라온다 */
    w: 9               /* 몸 굵기(px · 몸 반지름 82 기준) */
  };

  /* ============================================================
     ⚔ 특수 능력 위력 (#11512 — 사용자: «캐릭터들 스킬딜이 약하고»)
     ------------------------------------------------------------
     특수 능력(⚔️ 버튼)과 뱀서류 전용 4타 특수기(죠나단 내리찍기 · 체페리
     파문 커터 3발 · 스피드왜건 망치)는 기본 공격의 «몇 배» 로 계산된다.
     평타가 한 대 9~11 인 데 반해 특수 능력이 40~50 이라, 웨이브가 오르면
     강적·보스에게 «간지러운» 수준이었다.
       · spDmg(b, spec) = basicOf(캐릭터).dmg × spec.mul × b.vs.spPow
       · 4타 특수기도 30-engine 의 vsSkillMul(b) 로 같은 배율을 받는다
       · «특수 강화» 카드(⚔️) 한 장마다 +15% (최대 4장 → ×1.6)
     ============================================================ */
  const SPOW_BASE = 2.6;

  /* ============================================================
     ⚸🔥☠ 속성 능력 (#11509) — 전기 · 불 · 독
     ------------------------------------------------------------
     레벨업 카드 세 장이 붙는 «적중 시 효과» 다. 각각 따로 오르고,
     같은 공격에 여러 속성이 같이 붙으면 셋 다 터진다.
       ⚸ 전격 — 맞은 적 주변으로 번개가 «연쇄» 한다 (1+Lv 마리 · 짧은 경직)
       🔥 화염 — 맞은 적이 불타 지속 피해 · 3틱마다 불티 폭발 (Lv2+)
       ☠ 맹독 — 맞은 적이 중독되어 지속 피해 + 둔화 (Lv 에 따라 중첩)
     기존 출혈(b.bleed)·빙결(b.freezeT)·각성 화상(b.dot)과는 «다른 칸» 을
     쓴다 (b.elem) — 서로 덮어쓰지 않는다.
     성능: 300 마리가 몰려도 프레임이 죽지 않게
       · 도트 피해는 한 프레임에 CFG.dotBudget 건까지만 처리한다 (나머지는 다음 프레임)
       · 연쇄 번개는 «한 공격당 한 번» · 줄기는 CFG.zapCap 개까지만 남긴다
     ============================================================ */
  const ELEM = {
    zap: {
      nm: '전격', ico: '🌩', short: '전격',
      chain: function (L) { return 1 + L; },              /* Lv1 → 2마리, Lv5 → 6마리 */
      dmgK: function (L) { return .30 + .06 * L; },
      range: 210, stun: .12, gap: .16
    },
    fire: {
      nm: '화염', ico: '🔥', short: '화염',
      dur: 3.0, tick: .5,
      dmgK: function (L) { return .22 + .05 * L; },
      boomAt: 3,                                          /* 3틱마다 폭발 (Lv2+) */
      boomR: function (L) { return 58 + L * 12; },
      boomK: function (L) { return .30 + .06 * L; }
    },
    poison: {
      nm: '맹독', ico: '☠️', short: '맹독',
      dur: 4.2, tick: .7,
      dmgK: function (L) { return .16 + .05 * L; },
      stackMax: function (L) { return 1 + Math.min(2, (L / 2) | 0); },   /* Lv2=2 · Lv4=3 */
      slow: .85
    }
  };
  const EL_KEYS = ['zap', 'fire', 'poison'];

  /* ============================================================
     🦇 30웨이브 최종보스 DIO — «탑 위의 왕» (#11281 · #11294)
     ------------------------------------------------------------
     사용자가 정한 그대로:
       ① 30웨이브가 시작되면 아레나 가운데에 DIO 가 서고, 발밑에서 거대한
          고대 석탑이 솟아올라 DIO 를 위로 들어 올린다. 탑 위에 있는 동안
          (1·2페이즈) DIO 는 «완전 무적» — 때려도 피해가 0 이고 움직이지 않는다.
       ② 1차 군단 — 경찰(ghoul) 100 · 4인조(zombie) 100 · 아담스(adams) 100 = 300.
          300 을 한 프레임에 만들면 폰이 죽으므로 «예약 300 · 필드 상한» 으로 나눠 부른다.
       ③ 다 잡으면 2차 군단 — 왕첸(elite) 50 · 잭(jack) 30 · 두비(doobie) 10 = 90.
       ④ 90 을 다 잡으면 탑이 내려가고, 가운데 DIO «앞에» 타커스·브루포드가 함께 선다.
          이때부터 DIO 를 때릴 수 있고, DIO 는 네 가지 기술을 쓴다.
            · 공열안자경 — 눈에서 나가는 붉은 관통 레이저 «두 줄»
            · 기화냉동법 — 냉기 파동에 닿으면 얼음에 갇힌다
            · 칼 던지기  — 은빛 단검을 부채꼴로
            · 돌진 → 무다무다 러쉬 (#11294) — 달려들어 닿으면 무다무다 연타
       ⑤ HP 가 1 이 되면 더는 죽지 않고 «다음에 보자! WRYYYY!» 를 외치며
          하늘로 날아가 사라진다 → 30웨이브 클리어.
     ============================================================ */
  const DIO = {
    riseDur: 1.55,       /* 탑이 솟아오르는 시간(초) */
    riseH: 460,          /* 탑이 DIO 를 들어 올리는 높이 (무대 px · S 배) */
    fallDur: 1.25,       /* 탑이 내려가는 시간(초) */
    armyCap: 46,         /* 필드에 동시에 세워 두는 군단원 상한 — 폰 렉 방지 */
    spawnRate: 9,        /* 초당 보충 소환 수 */
    gap: .95,            /* 기술 사이 최소 쉼(초) */
    /* 🎬 도망 «컷신» (#11424 · #11436) — 사용자 정정: «날아가는게 아니라 도망가는걸로».
       지상(dz 0)에 선 DIO 가 한 번 외치고, 탑 없이 화면 옆으로 달려 사라진다.
       escapeDur 는 컷신 전체 길이(초)이고, 아래 값은 그 안의 «진행도(0~1)» 다. */
    escapeDur: 3.20,     /* 도망 컷신 전체 길이(초) */
    escOpen: .16,        /* ① 여는 구간 끝 — 암전·레터박스가 다 들어온 지점 */
    escTalk: .19,        /* ② 첫 대사 «다음에 보자!» 가 톡 튀는 지점 */
    escYell: .29,        /* ② «WRYYYY!» 가 터지는 지점 */
    escDash: .46,        /* ③ 지상 질주 시작 — 여기서 탑은 없고 발로 땅을 박찬다 */
    escOut: .82,         /* ④ 화면 밖으로 사라짐 — 남은 구간은 막이 걷힌다 */
    escCamZ: 1.18,       /* 컷신 카메라 배율 (30웨이브 기본 .75 보다 «가깝게» — 클로즈업) */
    escCamOut: .70,      /* 질주할 때 카메라가 «뒤로 물러나는» 배율 — 달려 나가는 폭이 보인다 */
    groundY: .44         /* 아레나 세로에서 DIO 가 서는 자리 (탑이 위로 솟을 자리를 남긴다) */
  };
  /* 1차 군단 300 · 2차 군단 90 — 사용자가 정한 마릿수 그대로 */
  const DIO1 = [['ghoul', 100], ['zombie', 100], ['adams', 100]];
  const DIO2 = [['elite', 50], ['jack', 30], ['doobie', 10]];
  const DIOATK = {
    /* 👁 공열안자경 — 눈에서 나가는 붉은 관통 레이저 «두 줄» */
    eye:    { cd: 7.2,  wind: .80, dur: 1.00, tick: .14, dmg: .11, hw: 24, sweep: .16 },
    /* ❄ 기화냉동법 — 발밑에서 퍼지는 냉기 파동 → 닿으면 얼음에 갇힌다 */
    freeze: { cd: 10.5, wind: .62, dur: .55, r: 300, dmg: .95, stun: 1.25, ice: 1.45 },
    /* 🔪 칼 던지기 — 은빛 단검 일곱 자루를 부채꼴로 */
    knife:  { cd: 4.6,  wind: .38, n: 7, spread: .155, spd: 400, dmg: .55, life: 1.8, r: 11 },
    /* 💨 돌진 — 닿으면 무다무다 러쉬로 이어진다 (#11294) */
    dash:   { cd: 6.8,  wind: .55, dur: .34, spd: 980, reach: 560, dmg: .80 }
  };
  /* 👊 무다무다 러쉬 — 돌진이 닿은 뒤 그 앞에서 고속 연타, 마지막에 날려 버린다 */
  const RUSH = { dur: 1.35, gap: .068, max: 20, dmg: .085, knock: 640, fin: .45, lock: .24 };
  /* 스냅샷에 실을 기술 코드 — 손님 화면도 같은 그림을 그린다 */
  const DIO_CODE = { eye: 1, freeze: 2, knife: 3, dash: 4, rush: 5 };
  const DIO_NAME = { 1: 'eye', 2: 'freeze', 3: 'knife', 4: 'dash', 5: 'rush' };

  /* 경찰봉 그림 — BATON_SRC(build_online.py 가 심는다) 하나만 지연 로딩한다 */
  let BATON_IMG = null, BATON_TRIED = false;
  function batonImg() {
    if (BATON_IMG || BATON_TRIED) return BATON_IMG;
    BATON_TRIED = true;
    try {
      const src = (typeof BATON_SRC !== 'undefined') ? BATON_SRC : '';
      if (!src) return null;
      const im = new Image();
      im.src = src;
      BATON_IMG = im;
    } catch (e) { BATON_IMG = null; }
    return BATON_IMG;
  }
  /* 휘두르기 진행도(0~1) → 정면 기준 봉의 각도 */
  function batonRel(p) {
    if (p < .2) return BATON.from - .3 * Math.sin(p / .2 * Math.PI * .5);   /* 뒤로 젖히는 준비 */
    const q = clamp((p - .2) / .45, 0, 1);
    const e = q * q * (3 - 2 * q);                                          /* smoothstep — 빠르게 지나간다 */
    return (BATON.from - .3) + (BATON.to - BATON.from + .3) * e;
  }

  /* ---------------- 상태 ---------------- */
  let V = null;              /* 지금 도는 판 */
  /* 내 평타 버튼 상태 (#8929) — 누르고 있는 동안 쿨마다 계속 나간다.
     dir 은 끌어서 조준한 방향(없으면 가장 가까운 적). */
  const MB = { on: false, dir: null, pid: null, tip: false };
  const SETUP = { n: 1, allies: [], auto: true };
  /* ✦ 스킬 자동 시전 — 예전(#9001)에 해금된 스킬·각성을 쿨마다 알아서 냈는지의 설정.
     이제 뱀서류에는 캐릭터 스킬이 없어(#9130) 실제로 쓰이지 않지만, 온라인 입력(vsi)과
     기존 세이브·검증 훅이 이 값을 읽으므로 그대로 둔다. */
  const SKILL_AUTO_KEY = 'jojo_vs_skill_auto';
  let skillAuto = true;
  try {
    const raw = localStorage.getItem(SKILL_AUTO_KEY);
    if (raw === '0') skillAuto = false;
    else if (raw === '1') skillAuto = true;
  } catch (e) {}
  function setSkillAuto(on, silent) {
    skillAuto = !!on;
    try { localStorage.setItem(SKILL_AUTO_KEY, skillAuto ? '1' : '0'); } catch (e) {}
    /* 온라인 협동 — 내 공의 스킬을 대신 내 주는 방장에게 바로 알린다 */
    if (V && V.remote) {
      const ax = (typeof AIM !== 'undefined' && AIM.active && AIM.dir) ? AIM.dir : null;
      vsNetSend('vsi', {
        k: vsMyKey(), x: +INPUT.x.toFixed(2), y: +INPUT.y.toFixed(2), g: INPUT.guard ? 1 : 0,
        ax: ax ? +ax.x.toFixed(2) : 0, ay: ax ? +ax.y.toFixed(2) : 0, sk: skillAuto ? 1 : 0
      });
    }
    syncSkillToggle();
    if (!silent) {
      try { UI.banner(skillAuto ? '✦ 스킬 자동 ON' : '✦ 스킬 자동 OFF — 직접 눌러 쓴다', 900); } catch (e) {}
    }
    return skillAuto;
  }
  /* 이 공의 스킬을 «자동» 으로 내도 되는가 */
  function skillAutoFor(b) {
    if (!b || !b.vs) return false;
    if (!vsHumanBall(b)) return true;                 /* AI 동료는 언제나 자동 */
    if (GS.auto) return true;                         /* 관전(AUTO) — 전부 맡긴다 */
    if (b.vs.remote) return b.vs.skillAuto !== false; /* 남의 공 — 그 사람 설정을 따른다 */
    return skillAuto;
  }
  const FOE_IMG = {};        /* 적 초상 이미지 캐시 */

  function foeImg(id) {
    if (!id) return null;
    if (FOE_IMG[id]) return FOE_IMG[id];
    const src = (typeof AVATARS !== 'undefined') ? AVATARS[id] : null;
    if (!src) { FOE_IMG[id] = null; return null; }
    const im = new Image();
    im.src = src;
    FOE_IMG[id] = im;
    return im;
  }

  /* ============================================================
     시작 / 정리
     ============================================================ */
  /* 실제로 골라 플레이할 수 있는 캐릭터 — 소환 전용·더미·맵 전용은 제외 */
  function playableIds() {
    const skip = { dummy: 1, marine: 1, ambulance: 1 };
    const list = (typeof CHARS !== 'undefined' ? CHARS : []).filter(function (c) {
      if (!c || skip[c.id]) return false;
      if (typeof SUMMON_IDS !== 'undefined' && SUMMON_IDS.indexOf(c.id) >= 0) return false;
      if (typeof isSpecialChar === 'function' && isSpecialChar(c)) return true;
      if (typeof isUnlocked === 'function' && !isUnlocked(c.id)) return false;
      return true;
    });
    return list.map(function (c) { return c.id; });
  }

  function partyIds() {
    const ids = [GS.playerId];
    for (const id of SETUP.allies) {
      if (ids.length >= SETUP.n) break;
      if (!id || ids.indexOf(id) >= 0) continue;
      if (typeof isUnlocked === 'function' && !isUnlocked(id)) continue;
      ids.push(id);
    }
    /* 인원이 모자라면 플레이 가능한 로스터에서 채운다 */
    if (ids.length < SETUP.n) {
      for (const id of playableIds()) {
        if (ids.length >= SETUP.n) break;
        if (ids.indexOf(id) >= 0) continue;
        ids.push(id);
      }
    }
    return ids;
  }

  function vsInit(ball, human) {
    const c = ball.char;
    ball.vs = {
      lv: 1, xp: 0, need: xpNeed(1), queue: 0, cards: null, human: !!human,
      /* 🪙 코인 — 경험치 보석을 먹으면 적에 따라 같이 오르고, 기본 능력치 강화에 쓴다 (#9288) */
      coin: 0, shop: { atk: 0, bas: 0, move: 0, hp: 0, range: 0, multi: 0 },
      /* 🎟 토큰 (#11604 · #11731) — 적이 떨어뜨리는 유물 뽑기 재화.
         이제 판이 끝나도 사라지지 않고 localStorage 에 영구 저장된다 */
      token: loadTokens(),
      /* 🏺 이번 판 유물 (일반·희귀·영웅은 여기에만 남고 판이 끝나면 사라진다) */
      relic: {}, relicFx: { atk: 0, as: 0, hp: 0, range: 0, bossAtk: 0, mobAtk: 0 },
      /* 🏺 유물로 열린 것들 — 각성 · 대시 · 분노 · 소환 · 완전생물 */
      relicOpen: { awaken: false, dash: false, rage: false, summon: false, creature: false, vampire: false },
      killStack: 0, dashCd: 0, starUsed: false, ajaT: 0,
      awkMul: null, awkBuffT: 0,
      /* 🦇 이 모드에는 캐릭터 스킬·각성이 없다 (#9130) — 평타와 방어만 쓴다.
         unlock 은 예전 세이브·온라인 스냅샷 모양을 맞추려고 남겨 둔다(항상 false). */
      noSkill: true,
      unlock: { s1: false, s2: false, s3: false, awk: false },
      up: { baspd: 0, barng: 0, bamul: 0, atk: 0, move: 0, hp: 0, magnet: 0, xpup: 0, cdown: 0, s1cd: 0, s2cd: 0, ultcd: 0, fork: 0, spow: 0, zap: 0, fire: 0, poison: 0 },
      /* ⚸🔥☠ 속성 능력 단계 (#11509) — 카드로 오른다. 0 이면 «아무 일도 없다» */
      el: { zap: 0, fire: 0, poison: 0 },
      /* ⚔ 특수 능력 · 4타 특수기 위력 배율 (#11512 — «스킬딜이 약하다» 상향) */
      spPow: SPOW_BASE,
      cdMul: { s1: 1, s2: 1, ult: 1, basic: 1 },
      reach: 1, multi: 0, fork: 0, magnet: CFG.magnetBase,
      xpMul: 1, skillPow: 1, reviveT: 0, dmgTaken: 0
    };
    if (human) ball.isPlayer = true;
    /* 🦇 뱀서류 — 컷신 없이 (#8764). 만화 칸·집중선·화면 정지 없이 효과·피해·소리만 */
    ball.noCine = true;
    return ball.vs;
  }

  /* 레벨업 필요 경험치 (#8764)
     ① 레벨이 오를수록 가파르게 — 초반 Lv.1~3 은 강화가 빨리 오고,
        중후반으로 갈수록 필요한 경험치가 눈에 띄게 커진다. (#9130 — 이 모드에는 스킬 대신
        기본 전투·생존 강화 카드만 있다)
     ② 인원이 많을수록 더 크게 — 2~4인은 같은 경험치를 나눠 받아
        레벨업이 너무 잦았다. 인원당 30%씩 더 든다. */
  function partySize() {
    /* 🏺 역대 죠죠 소환수는 «경험치 몫» 에 넣지 않는다 */
    const n = V && V.party ? V.party.filter(function (b) { return !b.vsSummon; }).length : 0;
    return Math.max(1, n || SETUP.n || 1);
  }
  /* 진짜 사람이 조종하는 공인가 — 방장 화면에서 «방장 본인(isPlayer)» 과
     «게스트(vs.remote)» 가 여기 해당한다. 이 공들은 자동 시전이 몸을 끌고 가지 않는다 (#8786). */
  function vsHumanBall(b) {
    if (!b || !b.vs) return false;
    return !!(b.isPlayer || b.vs.remote);
  }

  function xpNeed(lv, n) {
    const L = Math.max(1, lv | 0);
    const k = L - 1;
    const base = 6 + k * 5.2 + Math.pow(k, 2.05) * .95;
    const cnt = (n && n > 1) ? n : partySize();
    const pm = cnt > 1 ? 1 + (cnt - 1) * .30 : 1;
    return Math.max(3, Math.round(base * pm));
  }

  function buildBattle(list) {
    const ids = list || partyIds();
    const B = newBattle('dummy', ids[0] || GS.playerId, null);
    B.mode = 'survive';
    B.bestOf = 0; B.round = 1; B.roundWins = { 0: 0, 1: 0 };
    B.countdown = 0; B.started = true; B.over = false; B.shown = true;
    B.dmgScale = 1;
    B.result = null;
    const p = B.balls[0];
    B.balls.length = 0;
    B.balls.push(p);
    B.player = p;
    p.team = 0; p.isPlayer = true; p.dead = false;
    p.hp = p.maxHp = p.char.hp;
    p.r = p.char.r * GS.S;
    B.bounds = computeBounds(ids.length, { survive: true, partyN: ids.length });

    V = {
      B, party: [p], foes: [], gems: [], items: [],
      /* ⚸ 연쇄 번개 줄기 · 🎁 보물 상자 (#11509 · #11512) */
      zaps: [], chest: null, chestOpen: null, itemT: 14,
      hats: [],                    /* 🎩 스피드왜건 «칼날 모자» — 날거나 적에게 붙어 도는 중 (#10401) */
      beams: [],                   /* 👁 디오 «공열안자경» — 끊기지 않는 관통 빔 (#10469) */
      /* ☄️ 타커스 «도약 대지강타» 착지 충격파 — 게스트 화면에도 보여 준다 (#10606) */
      shocks: [], shockSeq: 0, shockSeen: 0, hostBounds: null,
      wave: 1, kills: 0, t: 0, spawnAcc: 0, eliteT: CFG.eliteSec, bossT: CFG.bossSec,
      /* 🌀 10웨이브 브루포드가 떨어뜨리는 «중앙 포탈» (#11522) — 적 스폰을 멈추고
         플레이어가 들어갈 때까지 기다린다. «다음 웨이브» 를 누르면 닫힌다. */
      portal: null, portalOpen: false, portalDone: false, portalSeq: 0,
      /* 🌀 유물의 방 (#11728) — 포탈을 타면 모달 대신 «다른 공간» 으로 이동한다.
         room: 'arena' | 'relic', arenaBounds: 방에 들어가기 전 아레나 무대(복귀용) */
      room: 'arena', arenaBounds: null, roomSt: null, portalRoomT: 0, tokenSaveT: 0,
      /* #9288 — 웨이브는 «시간» 이 아니라 «그 웨이브 적을 다 잡는 것» 으로 넘어간다 */
      waveTotal: waveTotal(1), waveSpawned: 0, clearT: 0,
      skipCd: CFG.skipSec, skips: 0,
      waveT: CFG.waveSec, paused: false, over: false, deadT: 0, best: loadBest(),
      hitT: 0, boss: null, bannerT: 0, seeds: 0,
      /* 검증용 계수 — 자동으로 나간 스킬 수 (#9001) */
      stat: { auto: 0, awk: 0 },
      /* 레벨업 라운드 (#8550) — 전원이 고를 때까지 전장을 멈춘다 */
      lp: null, lpCheckT: 0, cardOpenAt: 0
    };
    vsInit(p, true);
    V.me = p;
    placeParty(B);
    /* 동료 */
    for (let i = 1; i < ids.length; i++) {
      const a = spawnBall(B, ids[i], { team: 0, isPlayer: false });
      a.vsAlly = true;
      a.r = a.char.r * GS.S;
      a.hp = a.maxHp = a.char.hp;
      vsInit(a, false);
      a.awkCineSeen = true;          /* 동료의 각성 컷신으로 전장이 멈추지 않게 */
      V.party.push(a);
    }
    placeParty(B);
    /* 인원이 정해진 뒤 필요 경험치를 다시 계산한다 (다인일수록 더 든다 · #8764) */
    V.party.forEach(function (b) { b.vs.need = xpNeed(b.vs.lv); });
    /* 🏺 로비 «유물» 탭에 장착해 둔 전설·신화 — 모든 판에 적용된다 (#11533 · #11604) */
    applyLobbyRelics();
    snapCamera(B);
    return B;
  }

  function placeParty(B) {
    const bx = B.bounds;
    const cx = bx.x + bx.w * .5, cy = bx.y + bx.h * .66;
    V.party.forEach(function (b, i) {
      const n = V.party.length;
      const spread = Math.min(bx.w * .3, 90 * GS.S);
      const a = -Math.PI / 2 + (n <= 1 ? 0 : (i / n) * TAU);
      const rr = n <= 1 ? 0 : spread;
      b.x = clamp(cx + Math.cos(a) * rr, bx.x + b.r, bx.x + bx.w - b.r);
      b.y = clamp(cy + Math.sin(a) * rr * .6, bx.y + b.r, bx.y + bx.h - b.r);
      b.vx = 0; b.vy = 0; b.dead = false; b.koT = 0;
      b.face = -Math.PI / 2;
      b.move.x = 0; b.move.y = 0;
    });
  }

  function startSurvive() {
    const B = buildBattle();
    begin();
    return B;
  }

  function begin() {
    GS.mode = 'survive';
    GS.screen = 'battle';
    /* 새 판을 시작할 때마다 «뱀서류 HUD» 를 다시 확실하게 켜 둔다.
       (판을 꺼다가 다시 시작하면 stop() 이 이 클래스를 지운 뒤라
        1:1 스킬 버튼이 그대로 보이는 일이 있었다) */
    try { UI.el.hud.classList.add('vs'); } catch (e) {}
    /* 뱀서류는 언제나 내가 조종한다 — 1:1 에서 켰던 AUTO 나 남은 입력이
       새 판으로 넘어와 캐릭터가 혼자 움직이지 않게 한다 (#8786) */
    GS.auto = false;
    try { INPUT.x = 0; INPUT.y = 0; INPUT.active = false; INPUT.guard = false; } catch (e) {}
    try { if (typeof AIM !== 'undefined') { AIM.active = false; AIM.dir = null; } } catch (e) {}
    UI.banner('🦇 뱀서류 서바이벌!', 1300);
    SFX.play('go');
    closeShop();
    /* 처음 한 번 — 평타가 «내 손» 으로 바뀐 것을 알린다 (#8929) */
    if (!MB.tip) {
      MB.tip = true;
      setTimeout(function () {
        try { if (V && !V.over && GS.mode === 'survive') UI.banner('👊 평타는 직접 — 공격 버튼을 눌러라', 1600); } catch (e) {}
      }, 1400);
      setTimeout(function () {
        try { if (V && !V.over && GS.mode === 'survive') UI.banner('🪙 코인으로 강화 — 위의 🪙 를 눌러라', 1600); } catch (e) {}
      }, 3400);
    }
    spawnBatch(3);
    /* 🎁 상자 팝업은 새 판에 이어 가지 않는다 */
    try { closeChest(); } catch (e) {}
    const chestBox = $('vs-chest');
    if (chestBox) chestBox.classList.add('hidden');
    /* 🧪 TEST MODE — 새 판에도 «대미지 배율» 을 다시 얹는다 (#9442) */
    TEST.dmgApplied = 1;
    testApplyDmg();
    syncSetup();
    syncButtons();
    syncSkillToggle();
  }

  /* 판을 접는다 — 선택 화면으로 돌아갈 때 상태·음성을 모두 정리 */
  function stop() {
    V = null;
    try { document.body.classList.remove('dio-esc-cine'); } catch (e) {}
    try { spAimReset(); } catch (e) {}        /* ⚔️ 끌어서 조준 중이었으면 닫는다 (#10108) */
    try { closeCards(); } catch (e) {}
    try { closeShop(); } catch (e) {}
    try { closeChest(); } catch (e) {}
    /* 🌀 포탈 판·유물의 방이 떠 있었으면 닫는다 (#11522 · #11728) */
    try { if (typeof PORTAL_UI !== 'undefined' && PORTAL_UI && PORTAL_UI.close) PORTAL_UI.close(); } catch (e) {}
    syncRoomHud(false);
    try { if (typeof UI !== 'undefined' && UI.el) UI.el.hud.classList.remove('vs'); } catch (e) {}
    const r = $('vs-result'); if (r) r.classList.add('hidden');
    const h = $('vs-hud'); if (h) h.classList.add('hidden');
    const pp = $('vs-party'); if (pp) pp.classList.add('hidden');
    try { UI.banner('', 1); } catch (e) {}
  }

  /* ============================================================
     웨이브 · 스폰
     ============================================================ */
  function foeCap() {
    return Math.min(CFG.maxFoesCap, CFG.maxFoesBase + V.wave * CFG.maxFoesPerWave);
  }
  /* #11512 — 강적(왕 첸·잭·두비)만의 웨이브 배율. 잡몹은 waveMul.hp(.24/웨이브)를
     그대로 쓰지만, 강적은 «처음부터 단단한» 몸이라 같은 배율을 곱하면 25웨이브에서
     6.8배가 되어 한 마리에 2천이 넘었다. 강적은 .09/웨이브로 따로 잡는다. */
  const ELITE_SCALE = .09;
  /* #11252 — 건너뛰기 몫이 쓸 수 있는 «느슨한 상한».
     예전에는 건너뛰기도 foeCap() 에 막혀, 필드가 이미 그만큼 차 있으면 한 마리도
     못 내보냈다 — 버튼을 눌러도 «WAVE N · 건너뛰기» 표시만 오르고 적이 안 나오던 원인.
     건너뛰기 한 번은 이 상한까지는 넘겨서 반드시 새 적을 부른다. */
  function skipCap() {
    return CFG.maxFoesCap + CFG.skipGrace;
  }
  /* #11252 — 건너뛰기 몫이 «들어갈 자리» 를 만든다.
     가만히 서서 건너뛰기만 누르면 필드가 상한에 닿아 새 적이 또 막힌다.
     그때는 화면 밖에 있는 잡몹부터 조용히 걷어 내 자리를 비켜 준다.
     · 보스·중간보스·강적(왕 첸·잭·두비)은 절대 걷어내지 않는다 — 그 웨이브의 핵심이다.
     · 걷어 낸 잡몹은 경험치·코인을 남기지 않는다. 죽인 것이 아니라 «안 부른 것» 으로 친다. */
  function makeRoomForFoes(need) {
    if (!V || !V.B) return 0;
    let over = foeCount() + (need | 0) - skipCap();
    if (over <= 0) return 0;
    const B = V.B, bx = B.bounds;
    const z = (typeof camZoomOf === 'function') ? camZoomOf(B) : 1;
    const cam = B.cam || { x: bx.x + bx.w * .5, y: bx.y + bx.h * .5 };
    const hw = GS.W / z * .5, hh = GS.H / z * .5;
    const cand = [];
    for (const f of V.foes) {
      if (f.dead || f.elite || f.boss || f.midboss) continue;
      f.__sd = Math.hypot(f.x - cam.x, f.y - cam.y);
      f.__so = (Math.abs(f.x - cam.x) > hw + f.r || Math.abs(f.y - cam.y) > hh + f.r) ? 1 : 0;
      cand.push(f);
    }
    /* 화면 밖 → 먼 것 → 먼저 나온 것 순 */
    cand.sort(function (a, b) {
      if (a.__so !== b.__so) return b.__so - a.__so;
      if (Math.abs(a.__sd - b.__sd) > 1) return b.__sd - a.__sd;
      return a.id - b.id;
    });
    let n = 0;
    for (const f of cand) {
      if (over <= 0) break;
      f.dead = true; f.hp = 0;
      const i = V.foes.indexOf(f);
      if (i >= 0) V.foes.splice(i, 1);
      const k = B.balls.indexOf(f);
      if (k >= 0) B.balls.splice(k, 1);
      over--; n++;
    }
    return n;
  }
  function foeCount() {
    let n = 0;
    for (const b of V.B.balls) if (b.vsFoe && !b.dead && !b.vsCharm) n++;   /* 아군이 된 적은 «남은 적» 이 아니다 */
    return n;
  }
  /* 적이 나오는 자리 (#9026)
     무대가 넓어져 «아레나 가장자리» 에서 나오면 화면까지 걸어오는 데 수십 초가 걸려
     화면이 휑해진다. 탕탕특공대처럼 «내 화면 테두리 바로 바깥» 에서 나오게 한다.
     · 보이는 사각형을 36px 부풀린 네 변 중 한 곳, 그 변을 따라 임의의 자리
     · 아레나 밖이면 아레나 안쪽으로 접는다 */
  function spawnPos() {
    const bx = V.B.bounds, W = GS.W, H = GS.H;
    const cam = (V.B && V.B.cam) ? V.B.cam : { x: bx.x + bx.w * .5, y: bx.y + bx.h * .5 };
    /* 🎥 카메라가 멀어졌으면(배율<1) 화면이 담는 세계가 그만큼 넓다 — «보이는 테두리» 도 따라 넓어진다 (#10956) */
    const z = (typeof camZoomOf === 'function') ? camZoomOf(V.B) : 1;
    const hw = W / z * .5 + 36, hh = H / z * .5 + 36;
    const m = 18 * GS.S;
    const side = (Math.random() * 4) | 0;
    let x, y;
    if (side === 0) { x = cam.x + rnd(-hw, hw); y = cam.y - hh; }
    else if (side === 1) { x = cam.x + hw; y = cam.y + rnd(-hh, hh); }
    else if (side === 2) { x = cam.x + rnd(-hw, hw); y = cam.y + hh; }
    else { x = cam.x - hw; y = cam.y + rnd(-hh, hh); }
    return {
      x: clamp(x, bx.x + m, bx.x + bx.w - m),
      y: clamp(y, bx.y + m, bx.y + bx.h - m)
    };
  }
  /* ============================================================
     웨이브 구성
     ------------------------------------------------------------
     #9288 — 이제 «그 웨이브에 배정된 적을 전부 잡아야» 다음 웨이브로 넘어간다.
       · 웨이브마다 «나올 적 수» 가 정해져 있고, 그 수만큼 조금씩 스폰된다.
       · 웨이브가 오를수록 수가 늘고, 체력·공격력·이동·코인이 조금씩 강해진다.
       · 1~4 웨이브 적: 시생인(4인조 그림) · 시생인 · 아담스 세 가지뿐.
         5웨이브부터: 기존 풀(박쥐·두비의 시생인) + 엘리트 «왕 첸», 10웨이브마다 DIO (#9456).
     #9707 — 보스 웨이브(10 브루포드 · 20 타커스 · 30 최종보스 DIO)는 잡몹·엘리트 없이
       «보스 한 마리만» 나온다. 그 웨이브의 적 수는 1 이라, 보스를 잡으면 바로 CLEAR 다.
     #11063 — 5웨이브부터 나오는 강적(왕 첸·잭·두비)은 «웨이브마다 정해진 마릿수» 로만 나온다.
       5~9 왕 첸1 · 11~14 왕 첸2 · 15~19 왕 첸3+잭1 · 21~24 왕 첸4+잭2 · 25~29 왕 첸5+잭3+두비1.
       잭·두비는 일반 무리(latePool)에서 빼서, 이 마릿수 말고는 나오지 않는다.
     ============================================================ */
  /* 그 웨이브에 나올 적 총 마릿수 — 웨이브마다 6마리씩 는다.
     보스 웨이브는 보스 단독이라 1 (#9707). 5웨이브부터는 «강적 몫» 도 이 수에 들어간다 (#11063) */
  function waveTotal(w) { return isBossWave(w) ? 1 : Math.min(150, 12 + w * 6) + waveEliteCount(w); }
  /* 웨이브 하나의 «강해지는 정도» — 조금씩 */
  function waveMul(w) {
    const k = Math.max(0, w - 1);
    return { hp: 1 + k * .24, dmg: 1 + k * .10, spd: 1 + k * .02, xp: 1 + k * .10, coin: 1 + k * .08 };
  }
  /* 1~4 웨이브 — 보낸 그림 3장에 있는 적만 */
  function earlyKind(w) {
    const r = Math.random();
    if (w <= 1) return r < .78 ? 'zombie' : 'ghoul';
    if (w === 2) return r < .60 ? 'zombie' : r < .86 ? 'ghoul' : 'adams';
    if (w === 3) return r < .48 ? 'zombie' : r < .76 ? 'ghoul' : 'adams';
    return r < .40 ? 'zombie' : r < .70 ? 'ghoul' : 'adams';
  }
  /* 5웨이브부터 — 기존 풀 (#9456 — 왕 첸은 일반 풀에서 빼고 엘리트로 옮겼다).
     #11063 — 잭(#9301)·두비(#9323)도 일반 무리에서 뺐다. 이제 둘은 위에 정해진
     마릿수(waveElite 각 웨이브 몫)만큼만 나온다. */
  function latePool(w) {
    return [
      ['zombie', 22], ['ghoul', 18], ['adams', 15], ['bat', 16], ['brawler', 13]
    ];
  }
  function lateKind(w) {
    const pool = latePool(w);
    let sum = 0;
    for (const it of pool) sum += it[1];
    let r = Math.random() * sum;
    for (const it of pool) { r -= it[1]; if (r <= 0) return it[0]; }
    return pool[pool.length - 1][0];
  }
  function pickKind() {
    const w = V ? V.wave : 1;
    return w <= 4 ? earlyKind(w) : lateKind(w);
  }
  /* 웨이브에 붙는 강적 구성 — 보스 웨이브는 보스만 단독 (#9707)
     #11063 사용자 지정 마릿수:
       5~9   : 왕 첸 1
       11~14 : 왕 첸 2                      (10웨이브 이후)
       15~19 : 왕 첸 3 · 잭 1
       21~24 : 왕 첸 4 · 잭 2                (20웨이브 이후)
       25~29 : 왕 첸 5 · 잭 3 · 두비 1
     30웨이브는 최종보스 DIO 단독, 그 뒤는 다시 31~ …이 없으므로 여기까지다. */
  function eliteLineup(w) {
    if (w < 5 || isBossWave(w)) return [];
    let wang = 1, jack = 0, doobie = 0;
    if (w >= 25) { wang = 5; jack = 3; doobie = 1; }
    else if (w >= 21) { wang = 4; jack = 2; }
    else if (w >= 15) { wang = 3; jack = 1; }
    else if (w >= 11) { wang = 2; }
    const line = [];
    for (let i = 0; i < wang; i++) line.push('elite');      /* 왕 첸 */
    for (let i = 0; i < jack; i++) line.push('jack');       /* 잭 더 리퍼 */
    for (let i = 0; i < doobie; i++) line.push('doobie');   /* 두비 */
    return line;
  }
  function waveEliteCount(w) { return eliteLineup(w).length; }
  /* 웨이브가 시작하자마자 그 웨이브의 강적을 «빠짐없이» 부른다 —
     부른 만큼 V.waveSpawned 에 세어, waveTotal·클리어 조건과 어긋나지 않게 한다 (#11063) */
  function spawnEliteLineup(w, opt) {
    if (!V || V.over) return 0;
    const cap = (opt && opt.cap != null) ? opt.cap : Infinity;   /* #11252 — 건너뛰기는 상한을 넘겨서 */
    const silent = !!(opt && opt.silent);                        /* 배너는 건너뛰기 쪽에서 한 번만 */
    let n = 0;
    for (const kind of eliteLineup(w)) {
      if (foeCount() >= cap) break;
      const p = spawnPos();
      spawnAt(kind, p.x, p.y, silent);
      V.waveSpawned++;
      n++;
    }
    return n;
  }
  function waveBossKind(w) {
    if (w === 10) return 'bruford';
    if (w === 20) return 'tarkus';
    if (w >= 30) return 'diofinal';      /* 30웨이브 — 최종보스 DIO (#9334) */
    return null;
  }
  /* #9707 — 보스 웨이브인가 (10 · 20 · 30) */
  function isBossWave(w) { return !!waveBossKind(w); }
  const FINAL_WAVE = 30;                  /* 이 웨이브를 다 잡으면 «스테이지 클리어» */
  function spawnBatch(n, capOverride) {
    if (!V || V.over) return 0;
    const cap = (capOverride != null) ? capOverride : foeCap();   /* #11252 — 건너뛰기만 skipCap() */
    let made = 0;
    for (let i = 0; i < n; i++) {
      /* #9288 — 그 웨이브에 배정된 마릿수를 넘겨서는 안 나온다 */
      if (V.waveSpawned >= V.waveTotal) break;
      if (foeCount() >= cap) break;
      const pos = spawnPos();
      makeFoe(pickKind(), pos.x, pos.y);
      V.waveSpawned++;
      made++;
    }
    return made;
  }
  function spawnAt(kind, x, y, silent) { return makeFoe(kind, x, y, silent); }

  function makeFoe(kindId, x, y, silent) {
    const B = V.B, k = FOES[kindId] || FOES.zombie;
    const w = V.wave, S = GS.S, wm = waveMul(w);
    /* 보스·중간보스는 «웨이브 배율» 을 그대로 곱하지 않는다 — 30웨이브에서
       체력이 5만을 넘어 잡을 수 없게 되기 때문이다. 자기 기준으로 조금씩만 강해진다.
       #11512 — 강적(왕 첸·잭·두비)도 같은 이유로 자기 배율(ELITE_SCALE)을 쓴다. */
    const bossy = !!(k.boss || k.midboss);
    const hpMul = bossy ? (1 + (w - 1) * .06)
      : k.elite ? (1 + (w - 1) * ELITE_SCALE)
      : wm.hp;
    const hp = Math.round(k.hp * hpMul);
    const dmgMul = bossy ? (1 + (w - 1) * .05) : wm.dmg;
    const char = {
      id: 'vsf_' + kindId, name: k.nm, short: k.nm, en: k.nm, title: '시생인', role: '적',
      quote: '', lines: {}, color: k.col, color2: '#120a18',
      r: k.r, hp: hp, atk: 1, taken: 1, mass: k.mass, spd: 1,
      stats: {}, passive: null,
      skills: [{ k: 'S1', ico: '—', name: '—', cd: 99, desc: '' }, { k: 'S2', ico: '—', name: '—', cd: 99, desc: '' }],
      ult: { ico: '—', name: '—', cd: 99, tag: '없음', desc: '' }
    };
    const b = {
      id: ++UID.n, char: char, team: 1, isPlayer: false, isDummy: false, vsFoe: true,
      /* 👮 경찰봉 · 💥 돌진 · 👅 혀 채찍 · 💚 팀 힐 (#11085 · #11105 · #11131 · #11140) */
      kind: kindId, av: k.av || null, bat: !!k.bat, elite: !!k.elite, boss: !!k.boss, midboss: !!k.midboss,
      x: x, y: y, vx: 0, vy: 0, r: k.r * S,
      hp: hp, maxHp: hp, dead: false, koT: 0,
      atkMul: 1, takenMul: 1, mass: k.mass, spdMul: 1,
      spd: k.spd * wm.spd,
      dmg: k.dmg * dmgMul, xp: k.xp, coin: Math.max(1, Math.round((k.coin || 1) * wm.coin)),
      touchCd: rnd(.15, .7), seed: rnd(0, 12),
      cd: { s1: 0, s2: 0, ult: 0, basic: 0 }, aim: { x: 0, y: 1 }, face: Math.PI / 2,
      lean: 0, squash: 0, hitFlash: 0, castFlash: 0,
      stun: 0, slowT: 0, buffAtkT: 0, buffSpdT: 0, m1Step: 0, m1T: 0,
      reflectT: 0, reflectCd: 0, dash: null, orbit: null, dot: null,
      invulnT: 0, bdLock: false, bdSeek: null, ultWind: false, ultPhase: null, ultT0: 0,
      wallSlamCd: 0, slamDampT: 0, lastHitBy: null, lastHitT: -9, knockT: 0, knockSpd: 0, kickFly: 0,
      guard: false, guardT: 0, guardG: 0, guardCd: 0, guardFlash: 0,
      guardRegenDelay: 0, guardBrokenT: 0, guardKind: null, gKnockMul: 1,
      dmgDealt: 0, kills: 0, hitCd: {}, ramCd: {}, move: { x: 0, y: 0 },
      trail: [], spawnT: .4, hamon: 0, hamonIdle: 0, hamonReadyT: 0, empower: 0,
      charge: null, recast: null, domain: null, swordMark: null,
      awk: 0, awkT: 0, awkMoteT: 0, awkEndPend: false, awNoGainT: 0,
      specialT: 0, specialCd: 0, specialFlash: 0,
      freezeT: 0, shockT: 0, bleed: null, nameT: k.boss || k.midboss ? 2.2 : k.elite ? 1.4 : 0,
      /* 🏛 최종보스 DIO — 탑 위로 떠 있는 높이(무대 px) · 무적 표시 (#11281) */
      dz: 0, dioGuard: 0,
      /* 👮 경찰봉 · 💥 돌진 · 👅 혀 채찍 · 💚 팀 힐 · 🔪 칼 · 🐍 뱀
         (#11085 · #11105 · #11131 · #11140 · #11153 · #11156)
         ⚠️ 이 블록은 리터럴의 «맨 끝» 에 둔다 — 위쪽에 charge 같은 이름을 쓰면
         엔진의 같은 이름 필드(charge: null …)가 나중에 덮어쓴다. */
      baton: !!k.baton, swingT: 0, swingCd: rnd(.2, .9),
      dasher: !!k.charge, dashT: 0, dashPhase: null, dashAng: 0, dashCd: rnd(1.0, 2.6), dashHitT: 0,
      tongue: !!k.tongue, tongT: 0, tongCd: rnd(1.0, 3.0), tongAng: 0, tongHit: false,
      healer: !!k.heal, healT: 0, healCd: rnd(1.5, 4.0),
      knife: !!k.knife, knCd: rnd(.8, 2.4), knWind: 0, knAng: 0,
      snake: !!k.snake, snCd: rnd(1.2, 3.2), snWind: 0
    };
    /* 🏺 유물 «보스·잡몹에게 주는 피해» — 적이 받는 배율에 얹어 둔다 (#11533) */
    b.baseTaken = b.takenMul || 1;
    b.takenMul = b.baseTaken * foeTakenMul(b, V.me || V.party[0]);
    V.foes.push(b);
    B.balls.push(b);
    if (k.midboss) {
      /* 중간보스(브루포드 · 타커스) — 화면 위에 이름과 체력 바를 띄운다 (#9301 · #9312) */
      V.boss = b;
      if (!silent) UI.banner('💀 중간보스 ' + k.nm + '!', 1700);
      SFX.play('bdstart');
      B.flash = Math.max(B.flash, .24); B.flashColor = k.col;
    } else if (k.final) {
      V.boss = b;
      V.finalBoss = b;
      if (!silent) {
        UI.banner('👑 최종보스 DIO 강림!!', 2000);
        SFX.play('bdstart');
        B.flash = Math.max(B.flash, .3); B.flashColor = '#ffa42a';
        B.shake = Math.max(B.shake, 12 * S);
        /* 🏛 탑 3페이즈 시작 (#11281) — 아레나 가운데에서 탑이 솟아오른다 */
        dioBegin(B, b);
      }
    } else if (k.boss) {
      V.boss = b;
      if (!silent) UI.banner('😈 DIO 강림!', 1500);
      SFX.play('bdstart');
      B.flash = Math.max(B.flash, .2); B.flashColor = '#ff6a86';
    } else if (k.elite) {
      if (!silent) { UI.banner('⚔ 엘리트 ' + k.nm + '!', 1100); SFX.play('clash'); }
    }
    return b;
  }

  /* 웨이브를 넘긴다 — «그 웨이브 적을 다 잡았을 때» 부른다 (#9288) */
  function nextWave() {
    V.wave++;
    /* 💀 웨이브가 넘어가면 흑발·사슬은 풀린다 (#11172 · #11194) */
    for (const p of V.party) { p.vsBind = null; p.vsChain = null; }
    V.clearT = 0;
    V.spawnAcc = 0;
    V.waveSpawned = 0;
    V.waveTotal = waveTotal(V.wave);
    V.skipCd = CFG.skipSec;         /* 새 웨이브 — 건너뛰기는 다시 10초 뒤에 (#9721) */
    const bk = waveBossKind(V.wave);
    if (bk) {
      /* #9707 — 보스 웨이브는 보스 한 마리만 단독으로. 잡몹도 엘리트도 부르지 않는다.
         보스를 잡으면 남은 적이 0 이라 그대로 WAVE CLEAR → 다음 웨이브(30웨이브는 클리어) */
      UI.banner('WAVE ' + V.wave + '  ·  보스', 1200);
      SFX.play('select');
      const p = spawnPos();
      spawnAt(bk, p.x, p.y);
      V.waveSpawned = 1;              /* 보스 한 마리가 그 웨이브의 전부 */
      V.pendBossKind = null;
      return;
    }
    UI.banner('WAVE ' + V.wave + '  ·  적 ' + V.waveTotal + '마리', 1200);
    SFX.play('select');
    /* 웨이브에 붙은 강적(왕 첸·잭·두비) — 시작하자마자 지정 마릿수만큼 등장 (#11063) */
    spawnEliteLineup(V.wave);
    /* 첫 무리는 바로 보이게 */
    spawnBatch(2 + Math.min(8, V.wave));
  }

  /* #9721 — «다음 웨이브» 건너뛰기.
     · 지금 필드에 살아 있는 적(보스·잡몹)은 그대로 둔다 — 지우지 않는다.
     · 웨이브 번호를 다음으로 올리고, 그 웨이브의 적(강적·잡몹)을 바로 부른다.
     · #11252 — 큐는 «이번 웨이브 몫» 으로 다시 잡는다 (더하지 않는다).
       더하던 예전 방식은 새 적이 필드 상한에 막혀도 숫자만 끝없이 불어나
       «표시만 뜨고 적이 안 나오는» 상태를 만들었다. 지금은 남은 적 = 살아 있는 적 + 이번 웨이브 몫.
     · 필드가 상한에 닿아 있으면 화면 밖 잡몹부터 자리를 비켜 주고, 그래도 부를 수 있게 skipCap() 까지 넘긴다.
     · 온라인에서는 방장만 — 게스트는 방장 스냅샷으로 따라온다. */
  function canSkipWave() {
    if (!V || V.over || V.paused) return false;
    if (V.remote) return false;                    /* 게스트 */
    if (VN.on && !VN.host) return false;           /* 협동 — 방장만 */
    if (V.portal && !V.portalDone) return false;   /* 🌀 포탈 앞 — 다음 웨이브는 «포탈의 다음 웨이브» 로 (#11522) */
    if (V.wave >= FINAL_WAVE) return false;        /* 30웨이브 — 다음이 없다 */
    if (V.clearT > 0) return false;                /* 이미 CLEAR — 곧 넘어간다 */
    /* 🆕 그 웨이브의 적이 «다 나왔다» 면 10초를 기다리지 않고 바로 (#11379) */
    if (V.waveTotal > 0 && V.waveSpawned >= V.waveTotal) return true;
    return V.skipCd <= 0;                          /* 아직 더 나올 적이 남았다 — 10초 뒤 (﻿#9721) */
  }
  function skipWave() {
    if (!canSkipWave()) return 0;
    const n = V.wave + 1;
    V.wave = n;
    V.skipCd = CFG.skipSec;
    V.skips = (V.skips | 0) + 1;
    V.clearT = 0; V.spawnAcc = 0;
    /* #11252 — 큐를 «이번에 더 부른 몫» 으로 다시 잡는다.
       예전: V.waveTotal += waveTotal(n) — 15번 건너뛰면 16웨이브에 «남은 적 958» 이 되어,
       그 숫자는 화면에만 뜨고 스폰은 동시 상한에 막혀 웨이브가 영영 끝나지 않았다.
       이제 살아 있는 적은 그대로 두고(죽이지 않는다), 새 웨이브 몫만 큐에 다시 잡는다.
       → 남은 적 숫자도 «필드 + 이번 웨이브 몫» 으로 끝없이 불어나지 않는다. */
    V.waveTotal = 0;
    V.waveSpawned = 0;
    const cap = skipCap();
    const bk = waveBossKind(n);
    let elites = 0, isBoss = false, isFinal = false, made = 0;
    if (bk) {
      /* 다음이 보스 웨이브 — 보스 한 마리만 (#9707) */
      makeRoomForFoes(1);
      const p = spawnPos();
      const fb = spawnAt(bk, p.x, p.y, true);   /* 배너는 아래에서 한 번만 */
      V.waveTotal = 1; V.waveSpawned = 1;
      isBoss = true;
      isFinal = !!(FOES[bk] && FOES[bk].final);
      /* 🏛 30웨이브 최종보스 — 건너뛰어 들어와도 «탑 3페이즈» 가 처음부터 시작된다.
         (spawnAt 을 silent 로 부르면 makeFoe 안의 dioBegin 이 건너뛰어지므로 여기서 직접) */
      if (isFinal && fb) dioBegin(V.B, fb);
      /* 💀 웨이브가 넘어가면 흑발·사슬은 풀린다 (#11172 · #11194) */
      for (const m of V.party) { m.vsBind = null; m.vsChain = null; }
    } else {
      /* 그 웨이브의 강적(왕 첸·잭·두비) + 첫 무리 — 자리를 비켜 준 뒤 상한을 넘겨서 부른다 */
      const horde = Math.min(150, 12 + n * 6);
      const want = 2 + Math.min(8, n);
      makeRoomForFoes(waveEliteCount(n) + want);
      elites = spawnEliteLineup(n, { cap: cap, silent: true });   /* 건너뛴 웨이브의 강적 몫 (#11063) */
      V.waveTotal = elites + horde;        /* 부른 강적은 큐에 세고, 나머지 잡몹은 아래에서 */
      V.waveSpawned = elites;
      made = spawnBatch(want, cap);
    }
    /* 표시는 한 번만 — 강적·보스 배너가 «WAVE N · 건너뛰기» 를 덮어쓰지 않게 (#11252) */
    let msg = '⏭ WAVE ' + n + ' · 건너뛰기';
    if (isFinal) msg = '⏭ WAVE ' + n + ' · 👑 DIO!';
    else if (isBoss) msg = '⏭ WAVE ' + n + ' · 💀 보스!';
    else if (!elites && !made) msg += ' · 적이 가득';
    UI.banner(msg, 1200);
    SFX.play('select');
    updateHud();
    return V.wave;
  }

  /* ============================================================
     프레임 업데이트
     ============================================================ */
  function tick(dt) {
    if (!V) return;
    /* 게스트 — 방장 스냅샷으로만 그린다 (판정·스폰 없음) */
    if (V.remote) {
      if (V.paused) return;
      remoteTick(dt);
      return;
    }
    /* 방장 — 레벨업 라운드 (#8550): 누구든 레벨업하면 전원 정지,
       지금 접속한 인원 전원이 고르면 그때 함께 재개한다 */
    if (VN.on && VN.host) {
      vsLevelRound(dt);
      if (V.paused) {
        /* 멈춰 있는 동안에도 «멈춤» 을 알리는 스냅샷은 계속 보낸다 */
        VN.sendT -= dt;
        if (VN.sendT <= 0) { VN.sendT = 1 / 12; vsNetSend('vss', vsPack()); }
        return;
      }
    }
    if (V.paused) {
      if (VN.on && VN.host) tickCardWait(dt);
      return;
    }
    const B = V.B;
    /* 🌀 유물의 방 (#11728) — 적 없이 자유롭게 걸어 다니며 뽑기대·룰렛·나가는 포탈을 쓴다 */
    if (V.room === 'relic') {
      if (VN.on && VN.host) {
        VN.sendT -= dt;
        if (VN.sendT <= 0) { VN.sendT = 1 / 12; vsNetSend('vss', vsPack()); }
      }
      relicRoomTick(B, dt);
      return;
    }
    /* 🎬 30웨이브 DIO «도망 컷신» (#11424 · #11436) — 전투를 멈추고 컷신만 흐른다.
       그 사이에는 아무도 맞지 않고, 스폰·기술· 입력도 돌지 않는다.
       (각성 시계처럼 «멈추면 안 되는 것» 도 없으니 통째로 쉬게 한다) */
    if (V.dio && V.dio.cut) {
      if (VN.on && VN.host) {
        VN.sendT -= dt;
        if (VN.sendT <= 0) { VN.sendT = 1 / 12; vsNetSend('vss', vsPack()); }
      }
      B.now += dt;
      dioCutCam(B, dt);
      dioEscapeTick(B, dt);
      updateVisuals(B, dt);
      updateHud();
      return;
    }
    /* 🧪 TEST MODE — 코인 무한은 매 프레임 999,999 로 되돌린다 (#9442) */
    if (TEST.on && TEST.coinInf) {
      const tp = V.me || V.party[0];
      if (tp && tp.vs) tp.vs.coin = TEST_COIN;
    }
    V.t += dt;
    /* #9721 — 웨이브 시작 후 10초가 지나면 «다음 웨이브» 건너뛰기가 나타난다 */
    if (V.skipCd > 0) V.skipCd = Math.max(0, V.skipCd - dt);
    /* 방장 — 게스트에게 전장을 방송한다 */
    if (VN.on && VN.host) {
      VN.sendT -= dt;
      if (VN.sendT <= 0) { VN.sendT = 1 / 12; vsNetSend('vss', vsPack()); }
    }

    /* 🌀 10웨이브 브루포드 격파 뒤 — «적이 안 나오고 중앙에 포탈» (#11522).
       포탈을 타고 «다음 웨이브» 를 누를 때까지 웨이브 진행을 통째로 멈춘다.
       (보물 상자를 먼저 먹든 포탈을 먼저 타든 서로 막지 않는다) */
    if (V.portal && !V.portalDone) {
      portalTick(B, dt);
    } else if (!V.over) {
      /* #9288 — 시간이 아니라 «그 웨이브 적을 다 잡으면» 다음 웨이브.
         배정된 마릿수를 다 스폰하고, 살아 있는 적이 하나도 없으면 클리어. */
      const left = V.waveTotal - V.waveSpawned;
      /* 🏛 30웨이브 DIO 가 탑에 있거나 싸우는 동안은 «일반 스폰 없음». (#11281)
         소환수 300 · 90 은 DIO 가 자기 페이즈에 맞춰 직접 부른다. */
      if (left > 0 && !V.dio) {
        const rate = (2.4 + V.wave * .9) * (V.party.length > 1 ? 1 + (V.party.length - 1) * .16 : 1);
        V.spawnAcc += dt * rate;
        while (V.spawnAcc >= 1) {
          V.spawnAcc -= 1;
          if (spawnBatch(1) === 0) { V.spawnAcc = 0; break; }   /* 무대가 꽉 찼다 — 다음 프레임에 */
          if (V.waveSpawned >= V.waveTotal) break;
        }
      } else if (V.clearT <= 0 && foeCount() === 0) {
        /* 다 스폰했고 다 잡았다 — 잠깐 «WAVE CLEAR» 를 보여 주고 넘긴다 */
        V.clearT = CFG.clearDelay;
        UI.banner('WAVE ' + V.wave + ' CLEAR!', 1100);
        SFX.play('win');
      }
      if (V.clearT > 0) {
        V.clearT -= dt;
        if (V.clearT <= 0) {
          if (V.wave >= FINAL_WAVE) stageClear(); else nextWave();
        }
      }
    }

    /* 🏛 최종보스 DIO — 탑 상승 · 군단 300/90 · 탑 하강 · 지상전 4기술 · 도망 (#11281)
       무적 판정을 «맞기 전에» 세워야 하므로 updateBattle 보다 먼저 돈다. */
    dioTick(B, dt);
    /* 기존 엔진 — 스킬 · 투사체 · 판정 · 연출 전부 그대로 */
    updateBattle(B, dt);
    /* 🏛 탑 위의 DIO 는 공격·충돌을 맞아도 제자리 (#11370) — 물리가 민 자리를 되돌린다 */
    dioPin();
    /* 🔪🐍 잭의 칼 · 두비의 뱀 — 적이 던진 것의 이동과 판정 (#11153 · #11156) */
    shotUpdate(B, dt);
    tickLeap(B, dt);             /* ☄️ 타커스 도약 — 나는 동안의 위치·높이 (#10606) */
    /* 💀 중간보스 패턴 — 흑발에 묶인 시간 · 사슬 길이 제한 (#11172 · #11194) */
    for (const p of V.party) {
      if (p.vsBind) { p.vsBind.t -= dt; if (p.vsBind.t <= 0) p.vsBind = null; }
    }
    chainTick(B, dt);
    updateHats(B, dt);           /* 🎩 스피드왜건 칼날 모자 — 날기 · 붙어 돌기 · 옮겨붙기 (#10401) */
    updateBeams(B, dt);          /* 👁 디오 공열안자경 — 집중 조준 · 사망 시 전환 · 관통 피해 (#10469) */

    /* 우리 몫 — 자동 공격 · 자동 스킬 · 경험치 보석 · 동료 부활 */
    for (const b of V.party) {
      if (b.dead) { if (!b.isPlayer) reviveTick(b, dt); continue; }
      /* 🦇 사람 몫의 평타는 자동으로 나가지 않는다 — 👊 버튼으로 직접 친다 (#8929).
         AI 동료는 예전처럼 알아서 치고, AUTO 를 켜서 내 공을 맡겼을 때만
         (GS.auto) 내 평타도 알아서 나간다. */
      if (!manualBasicOnly(b)) autoBasic(B, b, dt);
      if (skillAutoFor(b)) {
        autoSkills(B, b, dt);
        autoAwaken(B, b);
      }
    }
    /* 👊 공격 버튼을 누르고 있는 동안 — 쿨마다 계속 친다 (#8929) */
    if (MB.on && !holdWatch()) {
      const me = V.me || V.party[0];
      if (me && !me.dead) manualBasic(B, me, MB.dir);
    }
    tickSpecial(B, dt);          /* ⚔️ 특수 능력 게이지·꾹 누르기 (#9855) */
    updateGems(dt);
    updateItems(dt);
    tickElem(B, dt);             /* ⚸🔥☠ 화상·중독 도트 틱 (#11509) */
    updateChest(dt);             /* 🎁 보물 상자 먹기 (#11512) */
    fieldItemTick(dt);           /* 💣🧲 바닥 아이템이 가끔 저절로 생긴다 */
    relicTick(dt);               /* 🏺 유물로 열린 능력·소환수·아군화된 적의 시계 */
    cleanup();
    sanitizeBalls();             /* 🧱 NaN · 무한 좌표 차단 (#11512) */
    updatePartyUi();

    /* 플레이어가 쓰러졌다 — 잠깐 연출 뒤 결과 화면 */
    const me = V.me || V.party[0];
    if (me && me.dead && !V.over) {
      V.deadT += dt;
      if (V.deadT > 1.15) gameOver();
    }
  }

  /* 매 프레임 필요 없는 것 정리 (죽은 적 · 사라진 보석) */
  function cleanup() {
    const B = V.B;
    /* 시체는 1.6초 뒤 모두 거둔다 (판이 길어져도 B.balls 가 무한히 자라지 않게) */
    for (let i = V.foes.length - 1; i >= 0; i--) {
      const f = V.foes[i];
      if (!f.dead || f.koT <= 1.6) continue;
      V.foes.splice(i, 1);
      const k = B.balls.indexOf(f);
      if (k >= 0) B.balls.splice(k, 1);
    }
    for (let i = V.gems.length - 1; i >= 0; i--) {
      if (V.gems[i].life <= 0) V.gems.splice(i, 1);
    }
    for (let i = V.items.length - 1; i >= 0; i--) {
      if (V.items[i].life <= 0) V.items.splice(i, 1);
    }
  }

  /* ============================================================
     🧱 안정화 — 폰에서 «자꾸 터지던» 것 막기 (#11512)
     ------------------------------------------------------------
     ① 필드 적 절대 상한 — 스폰이 어떻게 꼬여도 CFG.foeCapHard 이상은 안 받는다
     ② NaN / Infinity 좌표·체력 차단 — 한 마리가 NaN 이 되면 그 뒤 판정이 전부
        오염되어(거리 NaN → 충돌 무한 무시 · 그리기 오류) 프레임이 멈춘다
     ③ 보석 합치기 — 바닥에 200개 넘게 쌓이면 «가까운 보석» 에 값을 합쳐 수를 줄인다
     ============================================================ */
  function sanitizeBalls() {
    const B = V.B;
    if (!B) return;
    const bx = B.bounds;
    /* ① 적 상한 — 죽은 것부터, 그 다음 «가장 먼 잡몹» 부터 걷어낸다 (비상용) */
    if (V.foes.length > CFG.foeCapHard) {
      let over = V.foes.length - CFG.foeCapHard;
      for (let i = 0; i < V.foes.length && over > 0;) {
        const f = V.foes[i];
        if (!f.dead) { i++; continue; }
        V.foes.splice(i, 1);
        const k = B.balls.indexOf(f);
        if (k >= 0) B.balls.splice(k, 1);
        over--;
      }
      while (V.foes.length > CFG.foeCapHard && over > 0) {
        let worst = -1, wd = -1;
        for (let i = 0; i < V.foes.length; i++) {
          const f = V.foes[i];
          if (f.boss || f.midboss || f.final || f.elite) continue;
          const d = dist2(f.x, f.y, bx.x + bx.w * .5, bx.y + bx.h * .5);
          if (d > wd) { wd = d; worst = i; }
        }
        if (worst < 0) break;
        const f = V.foes[worst];
        f.dead = true; f.hp = 0;
        V.foes.splice(worst, 1);
        const k = B.balls.indexOf(f);
        if (k >= 0) B.balls.splice(k, 1);
        over--;
      }
    }
    /* ② NaN / Infinity */
    for (let i = V.foes.length - 1; i >= 0; i--) {
      const f = V.foes[i];
      if (!isFinite(f.x) || !isFinite(f.y) || !isFinite(f.vx) || !isFinite(f.vy)) {
        f.dead = true; f.hp = 0;
        V.foes.splice(i, 1);
        const k = B.balls.indexOf(f);
        if (k >= 0) B.balls.splice(k, 1);
        continue;
      }
      if (!isFinite(f.hp)) f.hp = f.maxHp || 1;
    }
    for (const p of V.party) {
      if (!isFinite(p.x) || !isFinite(p.y)) {
        p.x = clamp((bx.x + bx.w * .5) || 0, 0, 4000);
        p.y = clamp((bx.y + bx.h * .66) || 0, 0, 4000);
        p.vx = 0; p.vy = 0;
      }
      if (!isFinite(p.hp)) p.hp = p.maxHp || 1;
    }
    for (let i = B.projs.length - 1; i >= 0; i--) {
      const q = B.projs[i];
      if (!isFinite(q.x) || !isFinite(q.y)) B.projs.splice(i, 1);
    }
    /* ③ 보석 합치기 — 넘치면 가장 가까운(이미 먹히는 중인) 보석에 값을 더한다 */
    if (V.gems.length > CFG.gemCap) {
      const extra = V.gems.splice(CFG.gemCap);
      for (const g of extra) {
        let best = V.gems[0], bd = Infinity;
        for (let i = 0; i < V.gems.length; i += 3) {
          const o = V.gems[i];
          const d2 = dist2(g.x, g.y, o.x, o.y);
          if (d2 < bd) { bd = d2; best = o; }
        }
        if (!best) { V.gems.push(g); continue; }
        best.val += g.val;
        best.coin = (best.coin | 0) + (g.coin | 0);
        if (best.val >= 12) best.kind = 'big';
      }
    }
  }

  /* 💣🧲⏱ 바닥 아이템이 «가끔 저절로» 생긴다 — 적을 못 잡는 상황에서도 아이템을 보게 */
  function fieldItemTick(dt) {
    if (V.remote || V.over) return;
    V.itemT = (V.itemT || 0) - dt;
    if (V.itemT > 0) return;
    V.itemT = 15 + rnd(0, 8);
    if (V.items.length >= 3) return;
    const p = V.me || V.party[0];
    if (!p || p.dead) return;
    const a = rnd(0, TAU), d = rnd(120, 190) * GS.S;
    const bx = V.B.bounds;
    dropItem(clamp(p.x + Math.cos(a) * d, bx.x + 24, bx.x + bx.w - 24),
      clamp(p.y + Math.sin(a) * d, bx.y + 24, bx.y + bx.h - 24),
      rollItemKind(), 26);
  }

  /* ---------------- 자동 일반공격 ---------------- */
  function nearestFoeTo(x, y, maxD) {
    let best = null, bd = maxD ? maxD * maxD : Infinity;
    for (const f of V.foes) {
      if (f.dead) continue;
      const d = dist2(x, y, f.x, f.y);
      if (d < bd) { bd = d; best = f; }
    }
    return best;
  }

  /* 내 공의 평타를 «내가 직접» 쳐야 하는가 (#8929)
     · AI 동료 → 아니다 (알아서 친다)
     · 온라인 협동 게스트의 공 = 다른 사람 공 → 내 화면에서 자동으로 쏘지 않는다
     · 내 공 → AUTO 를 켜면 알아서, 끄면 내가 친다 */
  function manualBasicOnly(b) {
    if (!vsHumanBall(b)) return false;
    if (b.vs && b.vs.remote) return true;
    return !GS.auto;
  }

  /* 자동 평타 — AI 동료, 그리고 AUTO 로 내 공을 맡겼을 때 */
  function autoBasic(B, b, dt) {
    if (b.stun > 0 || b.bdLock || B.cutin || B.awkCine || b.dioS3Root || b.leap) return;
    if (b.cd.basic > 0) return;
    const t = nearestFoeTo(b.x, b.y);
    if (!t) return;
    /* 이 캐릭터의 진짜 일반공격 — 방향만 가장 가까운 적으로 준다 */
    const ang = Math.atan2(t.y - b.y, t.x - b.x);
    b.aim = { x: Math.cos(ang), y: Math.sin(ang) };
    b.face = ang;
    b.forcedAimT = .18;
    const vx0 = b.vx, vy0 = b.vy;
    const ok = castSkill(B, b, 'basic', { dir: { x: Math.cos(ang), y: Math.sin(ang) } });
    if (ok === false) return;
    /* 돌진(lunge) 속도까지 지워야 자동으로 계속 칠 때 몸이 벽으로 밀려나지 않는다 (#8786) */
    if (vsHumanBall(b)) { b.vx = vx0; b.vy = vy0; }
    /* 파문 파장 — «긴 팔» 업그레이드만큼 기본 공격의 닿는 범위가 넓어진다 */
    if (b.vs.up.barng > 0) basicWave(B, b, ang);
    /* 추가 타격 — 근처의 다른 적을 한 번 더 */
    const extra = b.vs.multi | 0;
    if (extra > 0) extraHits(B, b, extra, ang);
  }

  /* ============================================================
     👊 내 평타 (#8929)
     ------------------------------------------------------------
     전에는 사람 몫의 평타도 autoBasic 이 쿨마다 알아서 날렸다. 이제는
     👊 버튼을 내가 눌렀을 때만 나간다.
       · 끌어서 놓지 않고 그냥 누르면 → 가장 가까운 적 방향
       · 끌어서 조준하면 → 손가락 방향
       · 누르고 있으면 → 쿨이 차는 데로 계속 (단타·연타·꾹 누르기 다 된다)
     연출·판정·콤보(4연타)·쿨은 castBasic 그대로 쓰고, 공격에 붙은 돌진(lunge)
     속도만 되돌려서 내가 서 있는 자리에서 친다 (엉뚱하게 밀려가지 않게).
     ============================================================ */
  function basicDir() {
    const d = MB.dir;
    if (!d) return null;
    if (Math.abs(d.x) + Math.abs(d.y) < .01) return null;
    const n = norm(d.x, d.y);
    return n.x || n.y ? n : null;
  }

  /* 사람이 직접 치는 평타 — 나갔으면 true */
  function manualBasic(B, b, dir) {
    if (!B || !b || !b.vs || b.dead) return false;
    if (b.stun > 0 || b.bdLock || b.dioS3Root || b.charge) return false;
    if (b.leap) return false;                     /* ☄️ 나는 중에는 평타도 안 나간다 (#10606) */
    if (B.cutin || B.awkCine || !B.started || B.over) return false;
    if (B.bd && (b === B.bd.a || b === B.bd.v)) return false;
    if (b.cd.basic > 0) return false;
    const want = (dir && Math.abs(dir.x) + Math.abs(dir.y) > .01) ? norm(dir.x, dir.y) : basicDir();
    let ang;
    if (want && (want.x || want.y)) ang = Math.atan2(want.y, want.x);
    else {
      const t = nearestFoeTo(b.x, b.y);
      ang = t ? Math.atan2(t.y - b.y, t.x - b.x) : (b.face || 0);
    }
    const a = { x: Math.cos(ang), y: Math.sin(ang) };
    b.aim = { x: a.x, y: a.y };
    b.face = ang;
    b.forcedAimT = .18;
    const vx0 = b.vx, vy0 = b.vy;
    /* castSkill 을 거친다 — 온라인 협동 게스트는 이길로 판정을 방장에게 넘긴다 */
    const ok = castSkill(B, b, 'basic', { dir: a });
    if (ok === false) return false;
    /* 평타의 돌진은 연출일 뿐 — 내 몸은 내가 조종하는 자리에 그대로 둔다 */
    b.vx = vx0; b.vy = vy0;
    /* «긴 팔» · «추가 타격» 업그레이드는 내 평타에도 그대로 붙는다 */
    if (b.vs.up.barng > 0) basicWave(B, b, ang);
    const extra = b.vs.multi | 0;
    if (extra > 0) extraHits(B, b, extra, ang);
    return true;
  }

  /* 👊 버튼 — 누르기 시작 / 조준 / 떼기 (60-ui 의 bindAimButton 이 부른다) */
  function holdStart(dir, pid) {
    if (!V || V.over || !GS.B) return;
    MB.on = true;
    MB.pid = (typeof pid === 'number') ? pid : null;
    MB.dir = (dir && (dir.x || dir.y)) ? { x: dir.x, y: dir.y } : null;
    const me = V.me || V.party[0];
    if (V.paused || !me || me.dead) return;
    /* 누른 그 순간 한 번 — 반응이 늦으면 안 눌린 것처럼 느껴진다 */
    manualBasic(V.B, me, MB.dir);
    const el = UI && UI.el && UI.el.basic;
    if (el) el.animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 150, easing: 'ease-out' });
  }
  function holdAim(dir) {
    MB.dir = (dir && (dir.x || dir.y)) ? { x: dir.x, y: dir.y } : null;
  }
  function holdEnd() {
    MB.on = false;
    MB.pid = null;
    MB.dir = null;
  }
  /* 지금 손가락이 끌고 있는 조준 방향 — 없으면 null (#10223 선라이트 4타의 발동 각도) */
  function holdDir() {
    if (!MB.on || !MB.dir) return null;
    if (Math.abs(MB.dir.x) + Math.abs(MB.dir.y) < .01) return null;
    return { x: MB.dir.x, y: MB.dir.y };
  }
  /* iOS 가 pointerup 을 놓쳐도 평타가 영원히 나가지 않게 — 손가락이 화면에 없으면 끝낸다 */
  function holdWatch() {
    if (!MB.on) return false;
    if (MB.pid != null && typeof PTR !== 'undefined' && PTR && PTR.down && !PTR.down.has(MB.pid)) {
      holdEnd();
      return true;
    }
    return false;
  }

  /* ============================================================
     ⚔️ 뱀서류 — 캐릭터별 «특수 능력» 한 버튼 (#9842 · #9855)
     ------------------------------------------------------------
     이 모드에는 스킬·각성이 없다(#9130). 대신 캐릭터마다 대표 동작 하나를
     오른쪽 «특수» 버튼 하나에 연결한다. 캐릭터별로 하나씩 새로 정해 줄 때는
     이 표(VS_SP)에 한 줄만 더하면 된다 — 없는 캐릭터는 SP_DEF 로 떨어진다.

       nm / short / ico : 버튼에 보이는 이름(전체 · 좁은 라벨 · 아이콘)
       cd               : 쿨타임(초)
       kind             : 동작 종류 — 아래 구현 하나로 간다
         pluck  넓은 반원 베기          (죠나단 PLUCK 검 · 브루포드 흑기)
         nova   내 몸 둘레를 한 번에    (토네이도 · 대지 분쇄 · 파문 폭발)
         rush   전방 연속 타격          (스탠드 러시 · 파문 연격)
         shot   부채꼴 사격             (나이프 · 메스 · 독침)
         beam   직선 관통               (허밋 퍼플 채찍 · 광격)
         heavy  전방 강타               (묵직한 한 방)
         tornado 게이지를 쓰며 «꾹 누르기» 회오리 — 체페리 전용 (#9855)
         hatglaive 톱니 모자를 던져 적에게 «붙여» 돌린다 — 스피드왜건 전용 (#10401)
         dioeye 끊기지 않는 관통 빔 — 처음 맞은 적을 집중, 죽으면 가장 가까운 적으로 — 디오 전용 (#10469)
         bind   내 둘레 «큰 원» 안의 적을 흑발로 칭칭 묶는다 — 브루포드 전용 (#10594)
         leap   붕 날아가 착지점을 내려찍는다 — 타커스 «도약 대지강타» (#10606)
     ============================================================ */
  const SP_DEF = { nm: '필살 강타', short: '필살', ico: '✨', cd: 7, kind: 'heavy', mul: 3.2, r: 78, len: 118 };
  /* 체페리 토네이도 — 쿨이 아니라 «게이지» 로 제한된다 (#9855) */
  const SP_ZEP = {
    nm: '토네이도 오버 드라이브', short: '토네이도', ico: '🌪', cd: .9, kind: 'tornado',
    mul: 1.6, r: 96, tick: .26, drain: 30, regen: 19, gauge: 100, minG: 8
  };
  const VS_SP = {
    jonathan: { nm: 'PLUCK 검 휘두르기', short: 'PLUCK', ico: '⚔️', cd: 7, kind: 'pluck', mul: 4.6, r: 176 },
    zeppeli: SP_ZEP,
    /* 🎩 «칼날 모자 던지기» (#10401) — 맞은 적에게 붙어 돌고, 다른 적이 닿으면 옮겨붙는다.
       판정은 spHatThrow · updateHats 가 맡는다 (모자 자체는 V.hats 에 산다). */
    speedwagon: {
      nm: '칼날 모자 던지기', short: '모자', ico: '🎩', cd: 5.5, kind: 'hatglaive',
      mul: 1.4, spd: 880, pr: 13, flyT: 3, tick: .27, tickMul: .55,
      orbit: 11, stay: 3, maxLife: 12, xferCd: .25, xferMul: 1.5
    },
    /* 👁 «공열안자경» (#10469) — 눈에서 3.8초 동안 끊기지 않고 나가는 관통 빔.
       판정은 spDioEye · updateBeams 가 맡는다 (빔 자체는 V.beams 에 산다). */
    dio: {
      nm: '공열안자경', short: '안자경', ico: '👁', cd: 6.5, kind: 'dioeye',
      mul: .42, dur: 3.8, tick: .16, len: 1100, hw: 24, turn: 14, knock: 34
    },
    dio3: { nm: '무다러쉬', short: '무다', ico: '👊', cd: 7, kind: 'rush', mul: 1.05, hits: 6, r: 134 },
    dio6: { nm: '무다러쉬', short: '무다', ico: '👊', cd: 7, kind: 'rush', mul: 1.05, hits: 6, r: 134 },
    /* 🖤 «흑기사의 머리카락 속박» (#10594) — 브루포드의 긴 흑발이 사방으로 뻗어,
       자기 둘레 «큰 원» 안의 적을 전부 칭칭 감아 묶는다 (원작 흑기사의 머리카락).
         mul  타격 피해 배율(1.35배) · r 원 반경(맵 배율 포함 전 190) · bind 묶는 시간(초)
       판정은 spBind 가 맡고, 미리보기 원은 같은 spBindRadius 로 그린다 — 보이는 원 = 맞는 원. */
    bruford: {
      nm: '흑기사의 머리카락 속박', short: '머리카락', ico: '🖤', cd: 6.5, kind: 'bind',
      mul: 1.35, r: 190, bind: 2.9,
      hint: '흑기사의 머리카락 속박 · 떼면 발동'
    },
    /* ☄️ «도약 대지강타» (#10606) — 제자리 «대지 분쇄» 에서 엘 프리모처럼
       붕 날아가 내려찍는 기술로 바꿨다. 판정은 spLeap · tickLeap · landLeap 이 맡는다.
         r     착지 충격 원의 반지름
         range 최대 도약 거리 · min 가장 짧은 도약 거리
         air   공중에 떠 있는 시간(초) · h 솟는 높이
         mul   착지 원 안의 적 전부에게 들어가는 피해 배율
         stun  착지 원 안의 적이 얼어붙는 경직(초) */
    tarkus: {
      nm: '도약 대지강타', short: '도약', ico: '☄️', cd: 7.5, kind: 'leap',
      mul: 2.4, r: 156, range: 320, min: 92, air: .5, h: 132,
      knock: 640, stun: .9
    },
    jack: { nm: '메스 난무', short: '메스', ico: '🗡', cd: 6, kind: 'shot', mul: 1.5, n: 6, spread: .62, spd: 920, proj: 'scalpel', pr: 8 },
    wangchan: { nm: '독침 사출', short: '독침', ico: '☠', cd: 6, kind: 'shot', mul: 1.4, n: 5, spread: .5, spd: 820, proj: 'needle', pr: 7, dot: 3 },
    doobie: { nm: '독사의 광란', short: '독사', ico: '🐍', cd: 6.5, kind: 'rush', mul: 1.0, hits: 5, r: 126 },
    jotaro: { nm: '오라러쉬', short: '오라', ico: '👊', cd: 7, kind: 'rush', mul: 1.05, hits: 6, r: 134 },
    jotaro4: { nm: '오라러쉬', short: '오라', ico: '👊', cd: 7, kind: 'rush', mul: 1.05, hits: 6, r: 134 },
    jotaro5: { nm: '오라러쉬', short: '오라', ico: '👊', cd: 7, kind: 'rush', mul: 1.05, hits: 6, r: 134 },
    jotaro6: { nm: '오라러쉬', short: '오라', ico: '👊', cd: 7, kind: 'rush', mul: 1.05, hits: 6, r: 134 },
    josuke: { nm: '도라라라라', short: '도라', ico: '👊', cd: 7, kind: 'rush', mul: 1.05, hits: 6, r: 132 },
    giorno: { nm: '무다러쉬', short: '무다', ico: '👊', cd: 7, kind: 'rush', mul: 1.05, hits: 6, r: 132 },
    jolyne: { nm: '스톤 프리 러시', short: '스톤', ico: '🧵', cd: 7, kind: 'rush', mul: 1.05, hits: 6, r: 130 },
    joseph2: { nm: '파문 오버드라이브', short: '파문', ico: '🌊', cd: 7, kind: 'nova', mul: 3.3, r: 152, knock: 470 },
    joseph3: { nm: '허밋 퍼플 오버드라이브', short: '허밋', ico: '🪢', cd: 6.5, kind: 'beam', mul: 3.4, len: 330, hw: 26 },
    joseph4: { nm: '허밋 퍼플 오버드라이브', short: '허밋', ico: '🪢', cd: 6.5, kind: 'beam', mul: 3.4, len: 330, hw: 26 },
    caesar: { nm: '샤본 커터', short: '샤본', ico: '🫧', cd: 6.5, kind: 'shot', mul: 1.8, n: 4, spread: .42, spd: 760, proj: 'bubblecutter', pr: 12 },
    straizo2: { nm: '공열안자경', short: '공열', ico: '👁', cd: 7, kind: 'beam', mul: 3.6, len: 350, hw: 24, laser: 1 },
    lisalisa: { nm: '스네이크 머플러', short: '스네이크', ico: '🐍', cd: 7, kind: 'nova', mul: 3.3, r: 150, knock: 430 },
    dire: { nm: '파문 찌르기', short: '찌르기', ico: '🗡', cd: 6.5, kind: 'beam', mul: 3.2, len: 230, hw: 24 },
    straizo: { nm: '파문 연격', short: '연격', ico: '✳', cd: 6.5, kind: 'rush', mul: 1.0, hits: 5, r: 122 },
    tonpetty: { nm: '선도 파문파', short: '선도', ico: '✴', cd: 7, kind: 'beam', mul: 3.4, len: 320, hw: 28 }
  };
  function spOf(id) { return VS_SP[id] || SP_DEF; }
  /* 조준 각도 — `b.aim.x || 1` 로 두면 «똑바로 위/아래»(x=0)가 45°로 휘었다.
     0 은 0 으로 두고, 조준이 비어 있을 때만 보는 쪽(face)을 쓴다 (#10108) */
  function spAimAng(b) {
    const ax = b && b.aim ? +b.aim.x : 0, ay = b && b.aim ? +b.aim.y : 0;
    if (Math.abs(ax) + Math.abs(ay) > 1e-6) return Math.atan2(ay, ax);
    return (b && b.face) || 0;
  }
  function spDmg(b, spec, k) {
    const cfg = basicOf(b.char.id);
    /* #11512 — 특수 능력 위력 배율(b.vs.spPow)까지 곱한다 */
    const pw = (b && b.vs && isFinite(b.vs.spPow) && b.vs.spPow > 0) ? b.vs.spPow : SPOW_BASE;
    return Math.max(1, Math.round(cfg.dmg * (spec.mul || 3.2) * (k == null ? 1 : k) * pw));
  }
  /* 지점 한 곳을 둘러싼 적을 한 번에 */
  function spPointHit(B, b, px, py, R, dmg, opt) {
    opt = opt || {};
    let hits = 0;
    for (const t of enemiesOf(B, b)) {
      if (t.dead) continue;
      if (dist(t.x, t.y, px, py) > R + t.r) continue;
      dealDamage(B, t, dmg, b, { defPierce: opt.pierce || .15, stun: opt.stun == null ? .35 : opt.stun, tag: 'vssp' });
      const n = norm(t.x - px || rnd(-1, 1), t.y - py || rnd(-1, 1));
      pushBall(t, n.x, n.y, (opt.knock || 320) * GS.S);
      hits++;
    }
    return hits;
  }

  /* ⚔️ PLUCK 검 휘두르기 — 넓은 반원 베기 (죠나단) */
  function spPluck(B, b, spec) {
    const S = GS.S;
    const ang = spAimAng(b);
    const R = (spec.r || 170) * S * vsReachMul(b);
    const dmg = spDmg(b, spec);
    const hp = b.char.id === 'jonathan';
    b.face = ang;
    /* 검을 뽑아 드는 반짝임 — 0.1초 뒤에 크게 벤다 (원작 S2 와 같은 호흡) */
    addFx(B, { t: 'grandslash', x: b.x + Math.cos(ang) * b.r, y: b.y + Math.sin(ang) * b.r, ang, len: 52 * S, life: .18, dur: .18, color: '#fff6cf', thick: .95 });
    sparks(B, b.x + Math.cos(ang) * b.r, b.y + Math.sin(ang) * b.r, 6, '#fff6cf', 1.0);
    SFX.play('slash');
    if (hp) { try { VOICE.play('s2'); } catch (e) {} }
    schedule(B, .1, function () {
      if (b.dead || B.over || !B.started) return;
      /* 시원한 검기 호 — 크게 두 꺼풀 */
      addFx(B, { t: 'cleave', x: b.x, y: b.y, ang, r: R, life: .5, dur: .5, color: '#fff6cf' });
      addFx(B, { t: 'cleave', x: b.x, y: b.y, ang, r: R * .72, life: .36, dur: .36, color: hp ? '#ffd23f' : b.char.color });
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: R * .9, life: .34, dur: .34, color: '#ffe38a', w: 3.4 * S });
      /* 호를 따라 흐르는 파문 스파크 */
      for (let i = 0; i < 14; i++) {
        const a = ang + (i / 13 - .5) * 1.9;
        sparks(B, b.x + Math.cos(a) * R * .74, b.y + Math.sin(a) * R * .74, 2, hp ? '#ffe38a' : '#fff6cf', 1.4);
      }
      let hits = 0;
      for (const t of enemiesOf(B, b)) {
        if (t.dead) continue;
        if (dist(t.x, t.y, b.x, b.y) > R + t.r) continue;
        if (Math.abs(angDiff(Math.atan2(t.y - b.y, t.x - b.x), ang)) > Math.PI * .58) continue;
        const d = dealDamage(B, t, dmg, b, { defPierce: .2, stun: .5, tag: 'vssp' });
        if (d > 0) applyBleed(B, t, b, { hit: d });      /* ⚔ PLUCK 검에 베었다 — 출혈 (#10447) */
        const n = norm(t.x - b.x || Math.cos(ang), t.y - b.y || Math.sin(ang));
        pushBall(t, n.x, n.y, 560 * S);
        addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .8, r2: t.r * 2.8, life: .42, dur: .42, color: '#ffe38a', w: 3.4 * S });
        sparks(B, t.x, t.y, 8, hp ? '#ffb03a' : b.char.color, 1.5);
        hits++;
      }
      B.shake = Math.max(B.shake, 10 * S);
      B.hitStop = Math.max(B.hitStop, .05);
      B.flash = Math.max(B.flash, .1); B.flashColor = '#fff6cf';
      SFX.play('heavy');
      if (hits && b.isPlayer && B.nums.length < 18) {
        B.nums.push({ x: b.x, y: b.y - b.r - 26 * S, vx: 0, vy: -40, life: .8, max: .8,
          text: hp ? 'PLUCK!' : '일도양단!', color: '#ffe38a', size: 13 });
      }
    });
    return true;
  }

  /* 🌪 내 몸 둘레를 한 번에 (회오리 · 대지 분쇄 · 파문 폭발) */
  function spNova(B, b, spec) {
    const S = GS.S;
    const R = (spec.r || 150) * S * vsReachMul(b);
    const dmg = spDmg(b, spec);
    addFx(B, { t: 'shockwave', x: b.x, y: b.y, r: R * 1.35, life: .46, dur: .46, color: '#ffb03a' });
    addFx(B, { t: 'tornado', x: b.x, y: b.y, r: R * .46, life: .5, dur: .5, color: '#ffd23f', big: 1 });
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r, r2: R * 1.2, life: .4, dur: .4, color: '#ffe38a', w: 4.4 * S });
    sparks(B, b.x, b.y, 22, '#ffe38a', 1.9);
    const hits = ringHit(B, b, R, dmg, { knock: spec.knock || 380, stun: .45 });
    B.shake = Math.max(B.shake, 9 * S);
    B.hitStop = Math.max(B.hitStop, .05);
    SFX.play('heavy');
    return hits >= 0;
  }

  /* 🖤 브루포드 «머리카락 속박» 의 «큰 원» 반경 — 미리보기(specialAimState)와
     실제 판정(spBind)이 «이 한 함수» 만 부른다. 그래서 보이는 원과 맞는 원이 100% 같다 (#10594).
     사거리 업그레이드(긴 팔·상점 사거리)는 다른 특수 능력과 똑같이 vsReachMul 로 따라온다. */
  function spBindRadius(b, spec) {
    return (spec.r || 190) * GS.S * vsReachMul(b);
  }

  /* 🖤 브루포드 «흑기사의 머리카락 속박» (#10594)
     ------------------------------------------------------------
     흑기사의 긴 검은 머리카락이 브루포드 몸에서 사방으로 뻗어 나가, 자기 둘레 «큰 원»
     안에 있는 적을 전부 칭칭 감아 제자리에 묶는다.
       · 원 안의 «모든» 적 — 1.35배 타격 + 2.9초 묶임(이동·접촉 피해·보스 기술 전부 정지)
       · 원 밖의 적 — 맞지도 묶이지도 않는다 (판정은 spBindRadius 하나로만)
       · 묶인 적은 몸에 검은 머리카락이 감긴 모습(drawFoeBind)이 지속 시간 동안 남는다
     판정은 방장(로컬) 몫이다. 온라인 손님 화면에는 vsPack 의 «f[7]»(남은 묶임)로
     같은 머리카락 감김을 그린다. */
  function spBind(B, b, spec) {
    const S = GS.S;
    const R = spBindRadius(b, spec);
    const dmg = spDmg(b, spec);
    const dur = spec.bind || 2.9;
    /* 1) 발동 — 브루포드 몸에서 사방으로 터지는 흑발 다발 + 큰 원 테 */
    addFx(B, { t: 'hairburst', x: b.x, y: b.y, r: R, life: .62, dur: .62, color: '#150c26', color2: '#7d5fd6' });
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: R, life: .44, dur: .44, color: '#8a6cf0', w: 4.6 * S });
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: R * .97, r2: R * 1.08, life: .5, dur: .5, color: '#cbb8ff', w: 2.4 * S });
    sparks(B, b.x, b.y, 26, '#a98bff', 1.9);
    B.shake = Math.max(B.shake, 11 * S);
    B.hitStop = Math.max(B.hitStop, .06);
    B.flash = Math.max(B.flash, .12); B.flashColor = '#8a6cf0';
    SFX.play('heavy');
    /* 2) 원 안의 모든 적 — 타격 + 묶기 (넉백 없음: 밀려나지 않고 «그 자리에 갇힌다») */
    let hits = 0;
    for (const t of enemiesOf(B, b)) {
      if (t.dead) continue;
      if (dist(t.x, t.y, b.x, b.y) > R + t.r) continue;
      dealDamage(B, t, dmg, b, { defPierce: .15, stun: dur, tag: 'vssp' });
      if (t.dead) continue;
      t.vsBind = { t: dur, max: dur, src: b.id, seed: rnd(0, 12) };
      t.vx = 0; t.vy = 0;
      addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .9, r2: t.r * 2.1, life: .34, dur: .34, color: '#8a6cf0', w: 2.6 * S });
      sparks(B, t.x, t.y, 8, '#a98bff', 1.2);
      hits++;
    }
    if (hits && b.isPlayer && B.nums.length < 18) {
      B.nums.push({ x: b.x, y: b.y - b.r - 28 * S, vx: 0, vy: -44, life: .85, max: .85,
        text: '머리카락 속박!', color: '#cbb8ff', size: 13 });
    }
    return true;
  }

  /* ============================================================
     ☄️ 타커스 «도약 대지강타» (#10606)
     ------------------------------------------------------------
     엘 프리모처럼 » 붕» 날아올라 조준한 자리로 포물선을 그리며 날아가,
     착지하는 순간 대지를 내려찍는다.
       · 누르고 끌면  → 손가락 방향·거리만큼 착지점이 옮겨간다 (최대 range)
       · 짧게 탭      → 가장 가까운 적 발밑으로
       · 나는 동안    → 적을 넘어간다 (충돌·접촉 피해 없음 · 무적)
       · 착지        → 원 안의 적 «전부» 에게 피해 + 사방 넉백 + 경직

     미리보기(drawVspAim)와 실제 발동이 «같은 함수» leapPoint 를 쓰므로
     화면에 보이는 착지 원이 곧 맞는 범위다.
     ============================================================ */
  function leapSpecOf(b) { return spOf(b.char.id); }
  function leapRange(b, spec) {
    return (spec.range || 320) * GS.S * (typeof vsReachMul === 'function' ? vsReachMul(b) : 1);
  }
  function leapMinRange(b, spec) { return (spec.min || 90) * GS.S; }
  /* 조준하지 않은 «짧은 탭» — 가장 가까운 적 발밑까지(최대 사거리 안) */
  function leapAutoDist(b, spec) {
    const maxR = leapRange(b, spec), minR = leapMinRange(b, spec);
    const t = nearestFoeTo(b.x, b.y);
    if (t) return clamp(Math.hypot(t.x - b.x, t.y - b.y) - t.r * .45 - b.r * .3, minR, maxR);
    return maxR * .62;
  }
  /* dir(단위벡터) · distW(월드 거리) → 무대 안으로 클램프한 착지점 */
  function leapPoint(b, dir, distW) {
    const B = V && V.B, spec = leapSpecOf(b);
    const bx = (B && B.bounds) || { x: 0, y: 0, w: GS.W, h: GS.H };
    const dc = (dir && (Math.abs(dir.x) + Math.abs(dir.y) > 1e-6))
      ? norm(dir.x, dir.y) : { x: Math.cos(b.face || 0), y: Math.sin(b.face || 0), l: 1 };
    const maxR = leapRange(b, spec);
    let d = (typeof distW === 'number' && isFinite(distW) && distW > 0) ? distW : leapAutoDist(b, spec);
    d = clamp(d, leapMinRange(b, spec), maxR);
    const rr = b.r * .55;
    return {
      x: clamp(b.x + dc.x * d, bx.x + rr + 4, bx.x + bx.w - rr - 4),
      y: clamp(b.y + dc.y * d, bx.y + rr + 4, bx.y + bx.h - rr - 4),
      ang: Math.atan2(dc.y, dc.x), d: d, maxR: maxR
    };
  }

  /* 발동 — 공중으로 솟아 착지점까지 날아간다 (판정은 착지 순간 landLeap) */
  function spLeap(B, b, spec, opts) {
    const S = GS.S;
    if (b.leap) return false;
    const dir = (b.aim && (Math.abs(b.aim.x) + Math.abs(b.aim.y) > 1e-6))
      ? { x: b.aim.x, y: b.aim.y } : null;
    const tgt = leapPoint(b, dir, opts && typeof opts.dist === 'number' ? opts.dist : null);
    const air = spec.air || .5;
    b.face = tgt.ang;
    b.leap = {
      t: 0, dur: air, x0: b.x, y0: b.y, x1: tgt.x, y1: tgt.y,
      spec: spec, R: (spec.r || 156) * S * vsReachMul(b), h: (spec.h || 132) * S,
      dmg: spDmg(b, spec)
    };
    b.leapZ = 0; b.leapSc = 0;
    b.vx = 0; b.vy = 0; b.dash = null;
    if (b.trail) b.trail.length = 0;
    /* 나는 동안은 무적 — 적 머리 위를 넘어간다 */
    b.invulnT = Math.max(b.invulnT || 0, air + .14);
    b.squash = Math.max(b.squash || 0, .22);        /* 웅크렸다가 붕 */
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .5, r2: b.r * 2.4, life: .3, dur: .3, color: '#ffd9a0', w: 3.4 * S });
    addFx(B, { t: 'poof', x: b.x, y: b.y, r: b.r * 1.5, life: .3, dur: .3, color: '#e6c79a' });
    sparks(B, b.x, b.y, 12, '#e6c79a', 1.2);
    B.shake = Math.max(B.shake, 4 * S);
    SFX.play('whiff');
    return true;
  }

  /* 나는 동안 — 매 프레임 위치·높이를 잡는다 (updateBattle 뒤에 불러 덮어쓴다) */
  function tickLeap(B, dt) {
    if (!V || !V.party) return;
    const S = GS.S;
    for (const b of V.party) {
      const L = b.leap;
      if (!L) {
        if (b.leapZ) b.leapZ = Math.max(0, b.leapZ - dt * 260 * S);
        if (b.leapSc) b.leapSc = Math.max(0, b.leapSc - dt * 2.2);
        continue;
      }
      L.t += dt;
      const k = clamp(L.t / L.dur, 0, 1);
      /* 착지는 살짝 빨리 내려꽂히게 — 솟는 구간보다 떨어지는 구간이 짧다 */
      const kv = Math.pow(k, .88);
      b.x = lerp(L.x0, L.x1, kv);
      b.y = lerp(L.y0, L.y1, kv);
      b.vx = 0; b.vy = 0; b.lean = 0;
      const arc = Math.sin(Math.PI * Math.pow(k, .82));
      b.leapZ = arc * L.h;                       /* 화면 위로 솟는 높이 */
      b.leapSc = arc * .34;                      /* 공중에서 커 보인다 */
      b.squash = Math.max(0, (b.squash || 0) - dt * 5);
      /* 뒤로 흐르는 잔상 — 빠르게 날아가는 느낌 */
      if (k > .08 && k < .94) {
        addFx(B, { t: 'trail', x: b.x, y: b.y - b.leapZ * .55, r: b.r * (.7 + .3 * arc), life: .26, dur: .26, color: '#ffd9a0' });
      }
      if (k >= 1) { b.leap = null; landLeap(B, b, L); }
    }
  }

  /* 착지 — 대지를 내려찍는다: 광역 피해 + 사방 넉백 + 경직 + 충격파·균열 */
  function landLeap(B, b, L) {
    const S = GS.S, spec = L.spec || leapSpecOf(b);
    const R = L.R || (spec.r || 156) * S;
    const px = b.x, py = b.y;
    b.leapZ = 0; b.leapSc = 0;
    b.squash = Math.max(b.squash || 0, .3);       /* 묵직하게 짓눌린 자세 */
    /* 연출 — 충격파 두 겹 + 바닥 균열 + 돌가루 */
    addFx(B, { t: 'shockwave', x: px, y: py, r: R * 1.55, life: .55, dur: .55, color: '#ffb03a' });
    addFx(B, { t: 'shockwave', x: px, y: py, r: R * 1.02, life: .38, dur: .38, color: '#ffe38a' });
    addFx(B, { t: 'slam', x: px, y: py, r: R * .34, life: .62, dur: .62, color: '#ffd27a' });
    addFx(B, { t: 'ring', x: px, y: py, r: R * .3, r2: R * 1.3, life: .44, dur: .44, color: '#ffe38a', w: 5.4 * S });
    addFx(B, { t: 'slam', x: px, y: py, r: R * .52, life: .34, dur: .34, color: '#fff3c4' });
    sparks(B, px, py, 28, '#ffd27a', 2.2);
    sparks(B, px, py, 12, '#fff3c4', 1.4);
    B.shake = Math.max(B.shake, 16 * S);
    B.hitStop = Math.max(B.hitStop, .07);
    B.flash = Math.max(B.flash, .12); B.flashColor = '#ffe38a';
    SFX.play('slam');
    schedule(B, .07, function () { try { SFX.play('crunch'); } catch (e) {} });
    /* 원 안의 적 «전부» — 피해 + 사방 넉백 + 경직 */
    const dmg = L.dmg || spDmg(b, spec);
    let hits = 0;
    for (const t of enemiesOf(B, b)) {
      if (t.dead) continue;
      if (dist(t.x, t.y, px, py) > R + t.r) continue;
      dealDamage(B, t, dmg, b, { stun: spec.stun == null ? .9 : spec.stun, tag: 'vssp' });
      const n = norm(t.x - px || rnd(-1, 1), t.y - py || rnd(-1, 1));
      pushBall(t, n.x, n.y, (spec.knock || 640) * S);
      addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .8, r2: t.r * 2.4, life: .36, dur: .36, color: '#ffd27a', w: 2.6 * S });
      hits++;
    }
    if (b.isPlayer && B.nums.length < 16) {
      B.nums.push({ x: px, y: py - 26 * S, vx: 0, vy: -44, life: .8, max: .8,
        text: '대지강타!', color: '#ffd27a', size: 14 });
    }
    /* 🛰 게스트 화면에도 «착지 충격파» 를 보여 준다 — vsPack 의 sw 목록 */
    try {
      if (V && !V.remote && typeof VN !== 'undefined' && VN && VN.on) {
        V.shocks.push({ x: Math.round(px), y: Math.round(py), r: Math.round(R), seq: ++V.shockSeq, t: V.t });
        if (V.shocks.length > 6) V.shocks.splice(0, V.shocks.length - 6);
      }
    } catch (e) {}
    return hits;
  }

  /* 🛰 게스트 — 방장이 보낸 착지 충격파를 «한 번만» 터뜨린다 */
  function applyShocks(list) {
    if (!V || !V.remote || !Array.isArray(list)) return;
    const B = V.B;
    const gb = B.bounds, hb = V.hostBounds || gb;
    const kx = hb.w > 10 ? gb.w / hb.w : 1, ky = hb.h > 10 ? gb.h / hb.h : 1;
    for (const sw of list) {
      if (!sw || sw.length < 4) continue;
      if (V.shockSeen == null) V.shockSeen = 0;
      if (sw[3] <= V.shockSeen) continue;
      V.shockSeen = sw[3];
      const x = gb.x + (sw[0] - hb.x) * kx, y = gb.y + (sw[1] - hb.y) * ky;
      const R = (sw[2] || 120) * (kx + ky) * .5;
      addFx(B, { t: 'shockwave', x: x, y: y, r: R * 1.5, life: .5, dur: .5, color: '#ffb03a' });
      addFx(B, { t: 'slam', x: x, y: y, r: R * .34, life: .55, dur: .55, color: '#ffd27a' });
      addFx(B, { t: 'ring', x: x, y: y, r: R * .3, r2: R * 1.25, life: .4, dur: .4, color: '#ffe38a', w: 4 * GS.S });
      sparks(B, x, y, 16, '#ffd27a', 1.6);
      B.shake = Math.max(B.shake, 10 * GS.S);
    }
  }
  /* 👊 전방 연속 타격 (스탠드 러시 · 파문 연격) */
  function spRush(B, b, spec) {
    const S = GS.S;
    const ang = spAimAng(b);
    const R = (spec.r || 130) * S * vsReachMul(b);
    const n = spec.hits || 5;
    const dmg = spDmg(b, spec);
    b.face = ang;
    for (let i = 0; i < n; i++) {
      schedule(B, .04 + i * .07, function () {
        if (b.dead || B.over || !B.started) return;
        const last = i === n - 1;
        const aa = ang + (i % 2 ? .16 : -.16);
        addFx(B, { t: 'fist', x: b.x, y: b.y, ang: aa, len: R * .8, sr: b.r,
          step: 1 + (i % 3), fin: last ? 1 : 0, hamon: 0, sc: .92, life: .2, dur: .2, color: '#ffe9a8' });
        let got = 0;
        for (const t of enemiesOf(B, b)) {
          if (t.dead) continue;
          if (dist(t.x, t.y, b.x, b.y) > R + t.r) continue;
          if (Math.abs(angDiff(Math.atan2(t.y - b.y, t.x - b.x), ang)) > Math.PI * .58) continue;
          dealDamage(B, t, last ? Math.round(dmg * 2) : dmg, b, { stun: .12, tag: 'vsrush' });
          const nn = norm(t.x - b.x || Math.cos(ang), t.y - b.y || Math.sin(ang));
          pushBall(t, nn.x, nn.y, (last ? 480 : 130) * S);
          got++;
        }
        if (got) {
          B.hitStop = Math.max(B.hitStop, last ? .06 : .03);
          B.shake = Math.max(B.shake, (last ? 8 : 3.4) * S);
          m1HitSound(last ? 3 : 1 + (i % 3));
        }
        if (last) SFX.play('heavy');
      });
    }
    SFX.play('slash');
    return true;
  }

  /* 🔪 부채꼴 사격 (나이프 · 메스 · 독침 · 샤본 커터) */
  function spShot(B, b, spec) {
    const S = GS.S;
    const ang = spAimAng(b);
    const n = spec.n || 3, spread = spec.spread || .34;
    const dmg = spDmg(b, spec);
    b.face = ang;
    for (let i = 0; i < n; i++) {
      const off = n === 1 ? 0 : (i / (n - 1) - .5) * spread * 2;
      const aa = ang + off;
      addProj(B, {
        kind: spec.proj || 'cutter', x: b.x + Math.cos(aa) * (b.r + 6), y: b.y + Math.sin(aa) * (b.r + 6),
        vx: Math.cos(aa) * (spec.spd || 820) * S, vy: Math.sin(aa) * (spec.spd || 820) * S,
        dmg: dmg, owner: b, color: b.char.color, life: (spec.life || 1.0) * vsReachMul(b),
        r: (spec.pr || 9) * S, pierce: 0, bounces: 0, knock: 230
      });
    }
    addFx(B, { t: 'ring', x: b.x + Math.cos(ang) * b.r, y: b.y + Math.sin(ang) * b.r, r: 4 * S, r2: 26 * S, life: .2, dur: .2, color: b.char.color, w: 2.4 * S });
    sparks(B, b.x + Math.cos(ang) * b.r, b.y + Math.sin(ang) * b.r, 8, b.char.color, 1.0);
    SFX.play('shoot');
    return true;
  }

  /* 🪢 직선 관통 (허밋 퍼플 채찍 · 공열안자경 · 톱니 모자) */
  function spBeam(B, b, spec) {
    const S = GS.S;
    const ang = spAimAng(b);
    const L = (spec.len || 320) * S * vsReachMul(b);
    const dmg = spDmg(b, spec);
    b.face = ang;
    const x1 = b.x + Math.cos(ang) * b.r * .5, y1 = b.y + Math.sin(ang) * b.r * .5;
    const x2 = b.x + Math.cos(ang) * L, y2 = b.y + Math.sin(ang) * L;
    if (spec.laser) {
      addFx(B, { t: 'laser', x: x1, y: y1, ang, len: L, w: 9 * S, color: '#ff4a2e', core: '#ffd9c4', life: .32, dur: .32 });
    } else {
      addFx(B, { t: 'beam', x: x1, y: y1, ang, len: L, big: 1, color: spec.proj === 'hat' ? '#ffe38a' : b.char.color, life: .34, dur: .34 });
      addFx(B, { t: 'ring', x: x1, y: y1, r: 4 * S, r2: 30 * S, life: .24, dur: .24, color: b.char.color, w: 2.6 * S });
    }
    const hits = lineHit(B, b, x1, y1, x2, y2, (spec.hw || 26) * S, dmg, { knock: spec.knock || 340, stun: .4, defPierce: .15 });
    sparks(B, x2, y2, 10, b.char.color, 1.2);
    B.shake = Math.max(B.shake, 7 * S);
    B.hitStop = Math.max(B.hitStop, .04);
    SFX.play(spec.laser ? 'zap' : 'heavy');
    return hits >= 0;
  }

  /* ============================================================
     🎩 스피드왜건 «칼날 모자 던지기» (#10401)
     ------------------------------------------------------------
     던진 톱니 모자는 빙글빙글 돌며 날아가, 적에게 닿는 순간 그 적에게 «붙어서 돈다».
       fly   : 조준한 방향으로 날아간다. 3초 동안 아무도 못 맞히면 그대로 사라진다.
       orbit : 붙은 적 둘레를 돌며 0.27초마다 벤다. 돌다가 «다른 적» 이 모자에 닿으면
               그 적에게 옮겨붙는다 (전이 0.25초 쿨 — 두 적 사이에서 진동하지 않게).
       소멸  : 마지막으로 «새 적에게 붙은» 뒤 3초 동안 새 적을 못 만나면 사라진다.
               (붙은 적이 죽어도 그 자리에서 계속 돌며 새 적을 찾고, 3초가 지나면 사라진다)
               아무리 잘 옮겨붙어도 12초가 지나면 사라진다 — 무한 폭주 방지.
     판정은 방장(로컬) 몫이다. 온라인 손님 화면에는 vsPack 의 «ht» 로 위치만 보내
     같은 자리에 모자를 그린다 (피해는 방장이 낸다).
     ============================================================ */
  const SP_HAT = {
    spd: 880, pr: 13, flyT: 3, mul: 1.4, tick: .27, tickMul: .55,
    orbit: 11, stay: 3, maxLife: 12, xferCd: .25, xferMul: 1.5
  };
  let HAT_UID = 0;

  /* 던지기 — 조준한 방향(짧은 탭이면 가장 가까운 적)으로 모자가 날아간다 */
  function spHatThrow(B, b, spec) {
    const S = GS.S;
    const ang = spAimAng(b);
    const H = Object.assign({}, SP_HAT, spec);
    const rm = vsReachMul(b);
    b.face = ang;
    const hx = b.x + Math.cos(ang) * b.r * .9, hy = b.y + Math.sin(ang) * b.r * .9;
    const h = {
      id: ++HAT_UID, owner: b,
      x: hx, y: hy,
      vx: Math.cos(ang) * H.spd * S * rm, vy: Math.sin(ang) * H.spd * S * rm,
      r: H.pr * S, spin: ang, spinV: 30, st: 'fly',
      flyT: H.flyT, stay: H.stay, age: 0, n: 0,
      host: null, orbA: ang + Math.PI, orbR: b.r, cx: hx, cy: hy,
      tickT: H.tick, xferCd: 0, prev: null, prevT: 0, host0: null, H: H,
      dmg: spDmg(b, spec),
      tickDmg: Math.max(1, Math.round(basicOf(b.char.id).dmg * H.tickMul)),
      xferDmg: Math.max(1, Math.round(basicOf(b.char.id).dmg * H.tickMul * H.xferMul))
    };
    V.hats.push(h);
    /* 던지는 손끝 — 짧은 반짝임과 톱니 조각 */
    addFx(B, { t: 'ring', x: hx, y: hy, r: h.r * .5, r2: h.r * 2.6, life: .22, dur: .22, color: '#ffe38a', w: 2.8 * S });
    sparks(B, hx, hy, 8, '#ffe38a', 1.1);
    SFX.play('slash');
    if (b.isPlayer && B.nums.length < 18) {
      B.nums.push({ x: b.x, y: b.y - b.r - 24 * S, vx: 0, vy: -46, life: .7, max: .7, text: '칼날 모자!', color: '#ffe38a', size: 12 });
    }
    return true;
  }

  /* 적 하나에 «붙는다» — 붙는 순간 그 적을 한 대 벤다.
     first(처음 붙음)와 옮겨붙음 모두 여기로 들어온다. */
  function hatAttach(B, h, t, first) {
    const S = GS.S;
    if (!t || t.dead) return;
    const d = dealDamage(B, t, first ? h.dmg : h.xferDmg, h.owner, { tag: 'vssp', defPierce: .15, stun: .12 });
    if (d > 0) applyBleed(B, t, h.owner, { hit: d });   /* 🎩 톱날에 베인 적 — 출혈 (#10447) */
    addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .7, r2: t.r * (first ? 3.0 : 2.4), life: .3, dur: .3, color: '#ffe38a', w: (first ? 3.6 : 2.8) * S });
    addFx(B, { t: 'bdimpact', x: t.x, y: t.y, ang: Math.atan2(h.y - t.y, h.x - t.x), life: .2, dur: .2, color: '#ffe38a', style: 'hamon', dmg: 6 });
    sparks(B, t.x, t.y, first ? 13 : 9, '#ffe38a', 1.3);
    h.host = t;
    h.st = 'orbit';
    h.orbA = Math.atan2(h.y - t.y, h.x - t.x);
    if (!isFinite(h.orbA)) h.orbA = 0;
    h.orbR = t.r + h.r * .78;
    h.cx = t.x; h.cy = t.y;
    h.x = t.x + Math.cos(h.orbA) * h.orbR;
    h.y = t.y + Math.sin(h.orbA) * h.orbR;
    h.tickT = h.H.tick * .6;
    h.stay = h.H.stay;               /* 새 적에게 붙었으니 «3초» 를 다시 센다 */
    h.xferCd = h.H.xferCd;           /* 옮겨붙은 직후 두 적 사이에서 진동하지 않게 */
    /* 방금 떠나온 적에게 곧바로 되돌아가면 두 적 사이에서 팽이처럼 튄다 —
       0.9초는 그 적에게 다시 붙지 않는다 (다른 적에게 옮겨붙는 것은 그대로) */
    if (!first) { h.prev = h.host0 || null; h.prevT = .9; }
    h.host0 = t;
    B.hitStop = Math.max(B.hitStop, first ? .05 : .03);
    B.shake = Math.max(B.shake, (first ? 6 : 4.2) * S);
    SFX.play(first ? 'impact' : 'clash');
  }

  /* 사라진다 — 연기와 톱니 조각만 남기고 V.hats 에서 뺀다 */
  function hatPoof(B, h) {
    const S = GS.S;
    addFx(B, { t: 'poof', x: h.x, y: h.y, r: h.r * 2.4, life: .3, dur: .3, color: '#ffe0b8' });
    addFx(B, { t: 'ring', x: h.x, y: h.y, r: h.r * .5, r2: h.r * 2.2, life: .26, dur: .26, color: '#ffcf8a', w: 2.2 * S });
    sparks(B, h.x, h.y, 8, '#ffcf8a', 1.1);
    SFX.play('whiff');
    const i = V.hats.indexOf(h);
    if (i >= 0) V.hats.splice(i, 1);
  }

  /* 매 프레임 — 날기 · 붙어 돌기 · 옮겨붙기 · 소멸 판정 */
  function updateHats(B, dt) {
    if (!V || !V.hats || !V.hats.length) return;
    const S = GS.S, bx = B.bounds;
    for (let i = V.hats.length - 1; i >= 0; i--) {
      const h = V.hats[i];
      if (!h) continue;
      h.age += dt;
      h.spin += h.spinV * dt;
      if (h.xferCd > 0) h.xferCd -= dt;
      /* 던진 사람이 쓰러졌거나 판이 끝났다 — 남은 모자는 정리한다 */
      if (!h.owner || h.owner.dead || B.over || V.over) { hatPoof(B, h); continue; }
      if (h.age >= h.H.maxLife) { hatPoof(B, h); continue; }

      if (h.st === 'fly') {
        h.x += h.vx * dt; h.y += h.vy * dt;
        /* 날아가는 궤적 — 황금 톱니 조각이 살짝 흘린다 */
        if (Math.random() < dt * 30) {
          addFx(B, { t: 'trail', x: h.x, y: h.y, r: h.r * .62, life: .18, dur: .18, color: '#ffe38a' });
        }
        /* 무대 밖 — 벽에 닿으면 그 자리에서 사라진다 */
        if (h.x < bx.x + 4 || h.x > bx.x + bx.w - 4 || h.y < bx.y + 4 || h.y > bx.y + bx.h - 4) {
          h.x = clamp(h.x, bx.x + 4, bx.x + bx.w - 4); h.y = clamp(h.y, bx.y + 4, bx.y + bx.h - 4);
          hatPoof(B, h); continue;
        }
        /* 적에게 닿았나 — 닿았으면 그 적에게 붙는다 */
        let got = null, gd = Infinity;
        for (const t of enemiesOf(B, h.owner)) {
          if (t.dead) continue;
          const d = dist(h.x, h.y, t.x, t.y);
          if (d > t.r + h.r) continue;
          if (d < gd) { gd = d; got = t; }
        }
        if (got) { hatAttach(B, h, got, true); continue; }
        /* 허공 — 3초 동안 못 맞히면 사라진다 */
        h.flyT -= dt;
        if (h.flyT <= 0) { hatPoof(B, h); continue; }
        continue;
      }

      /* ---- 붙어서 돈다 ---- */
      const host = (h.host && !h.host.dead) ? h.host : null;
      if (host) {
        h.cx = host.x; h.cy = host.y;
        h.orbR = host.r + h.r * .78;
      } else {
        h.orbR = Math.max(h.r * 1.4, h.orbR);   /* 붙은 적이 죽었다 — 그 자리에서 계속 돈다 */
      }
      h.orbA += h.H.orbit * (host ? 1 : .6) * dt;
      h.x = h.cx + Math.cos(h.orbA) * h.orbR;
      h.y = h.cy + Math.sin(h.orbA) * h.orbR;
      /* 돌면서 «다른 적» 이 닿으면 그 적에게 옮겨붙는다 */
      if (h.prevT > 0) h.prevT -= dt;
      if (h.xferCd <= 0) {
        let nxt = null, nd = Infinity;
        for (const t of enemiesOf(B, h.owner)) {
          if (t.dead || t === host) continue;
          if (h.prevT > 0 && t === h.prev) continue;      /* 방금 떠나온 적에게는 잠깐 안 돌아간다 */
          const d = dist(h.x, h.y, t.x, t.y);
          /* 붙어 있는 적뿐 아니라 «거의 닿을 만큼» 가까운 적에게도 옮겨붙는다
             (모자는 붙은 적 테두리를 도는 중이라, 닿는 순간을 픽셀 단위로 맞추면 놓치기 쉽다) */
          if (d > t.r + h.r * 1.6) continue;
          if (d < nd) { nd = d; nxt = t; }
        }
        if (nxt) { hatAttach(B, h, nxt, false); continue; }
      }
      /* 붙어 있는 적을 0.27초마다 벤다 */
      if (host) {
        h.tickT -= dt;
        if (h.tickT <= 0) {
          h.tickT = h.H.tick;
          h.n++;
          const td = dealDamage(B, host, h.tickDmg, h.owner, { tag: 'vssp', defPierce: .1, silent: true });
          if (td > 0) applyBleed(B, host, h.owner, { hit: td });   /* 돌며 가는 동안 계속 베인다 (#10447) */
          /* 칼날이 스치는 자쿠 — 큰 타격 연출 대신 짧은 «×» 표시만 (0.27초마다 반짝이면 시끄럽다) */
          addFx(B, { t: 'cross', x: host.x, y: host.y, ang: rnd(0, TAU), len: host.r * 1.6, life: .16, dur: .16, color: '#ffe38a' });
          sparks(B, h.x, h.y, 3, '#ffe38a', .9);
          if (h.n % 2) SFX.play('hit');
          B.hitStop = Math.max(B.hitStop, .016);
          B.shake = Math.max(B.shake, 2.2 * S);
        }
      }
      /* 마지막으로 새 적에게 붙은 뒤 3초 — 새 적을 못 만나면 사라진다 */
      h.stay -= dt;
      if (h.stay <= 0) { hatPoof(B, h); continue; }
    }
  }

  /* ============================================================
     👁 디오 «공열안자경» — 끊기지 않는 관통 빔 (#10469)
     ------------------------------------------------------------
     사용자 요청: "디오는 적을 관통하는 공열안자경을 쏴서 처음 맞은 적을
     집중공격하다가 그 적이 죽으면 가장가까운적을 쏘게해줘 쏘는건 계속
     쭈우우욱하고 쏘는걸로"

       계속 쏜다 : 3.8초 동안 눈에서 고압 체액 레이저가 «끊기지 않고» 나간다.
                   쏘는 동안에도 조이스틱으로 디오는 걸어 다닌다.
       관통      : 디오 눈에서 맵 끝까지 한 줄기 — 지나는 적 «전부» 가 0.16초마다 맞는다.
       집중      : 빔에 처음 걸린 적 하나를 lock 으로 잡고 그 적을 계속 조준한다
                   (디오가 움직여도 빔이 그 적을 따라 돈다 · 관통이라 뒤쪽 적도 같이 맞는다).
       전환      : 그 적이 죽으면 빔을 끄지 않고 «가장 가까운» 살아 있는 적으로 꺾는다.
                   아직 아무도 못 맞혔으면 마지막 조준 각도 그대로 쭈욱 쏘며,
                   빔에 닿는 첫 적을 그때 잡는다.
     판정은 방장 몫이다 — 손님 화면에는 vsPack 의 «bm» 으로 줄기 양 끝만 보내
     같은 자리에 빔을 그린다 (피해는 방장이 낸다).
     ============================================================ */
  const SP_EYE = {
    dur: 3.8,        /* 계속 쏘는 시간 (초) */
    tick: .16,       /* 판정 주기 (초) */
    mul: .42,        /* 한 틱 피해 = 기본 공격 피해 × 이 값 */
    len: 1100,       /* 사거리 — 맵 끝까지 (무대 밖은 잘라 낸다) */
    hw: 24,          /* 빔 절반 폭 */
    turn: 14,        /* 다른 적으로 꺾는 각속도 (rad/s) — 거의 «즉시» 지만 툭 튀지 않게 */
    knock: 34
  };
  let BEAM_UID = 0;

  /* 눈 위치 — 몸 중심에서 조준 쪽으로 조금, 머리 높이로 조금 올린다 */
  function eyeOf(b, ang) {
    return { x: b.x + Math.cos(ang) * b.r * .46, y: b.y - b.r * .26 + Math.sin(ang) * b.r * .46 };
  }
  /* 조준 방향으로 뻗다가 무대 벽에 닿는 거리 */
  function beamReach(B, x, y, ang, maxL) {
    const bx = B.bounds, dx = Math.cos(ang), dy = Math.sin(ang);
    let L = maxL;
    if (dx > 1e-6) L = Math.min(L, (bx.x + bx.w - x) / dx);
    else if (dx < -1e-6) L = Math.min(L, (bx.x - x) / dx);
    if (dy > 1e-6) L = Math.min(L, (bx.y + bx.h - y) / dy);
    else if (dy < -1e-6) L = Math.min(L, (bx.y - y) / dy);
    return Math.max(16 * GS.S, L);
  }
  /* 지금 각도로 줄기 양 끝을 다시 잡는다 */
  function beamGeom(B, bm) {
    const b = bm.owner;
    const o = eyeOf(b, bm.ang);
    bm.x1 = o.x; bm.y1 = o.y;
    const L = beamReach(B, o.x, o.y, bm.ang, bm.H.len * GS.S * vsReachMul(b));
    bm.x2 = o.x + Math.cos(bm.ang) * L;
    bm.y2 = o.y + Math.sin(bm.ang) * L;
    bm.L = L;
  }

  /* 발동 — 조준한 방향(짧은 탭이면 가장 가까운 적)으로 빔이 켜진다 */
  function spDioEye(B, b, spec) {
    const S = GS.S;
    const ang = spAimAng(b);
    b.face = ang;
    const bm = {
      id: ++BEAM_UID, owner: b, ang: ang, age: 0, sfxT: 0, trailT: 0,
      dur: spec.dur || SP_EYE.dur, tickT: 0, ticks: 0,
      lock: null,
      dmg: Math.max(1, Math.round(basicOf(b.char.id).dmg * (spec.mul || SP_EYE.mul))),
      w: (spec.hw || SP_EYE.hw) * S,
      H: { len: spec.len || SP_EYE.len, tick: spec.tick || SP_EYE.tick, turn: spec.turn || SP_EYE.turn }
    };
    beamGeom(B, bm);
    if (!V.beams) V.beams = [];
    V.beams.push(bm);
    /* 눈에서 «캬아» 하고 켜지는 순간 */
    const o = eyeOf(b, ang);
    addFx(B, { t: 'ring', x: o.x, y: o.y, r: b.r * .5, r2: b.r * 2.6, life: .3, dur: .3, color: '#ff1e3a', w: 3.2 * S });
    addFx(B, { t: 'spark', x: o.x, y: o.y, vx: 0, vy: 0, size: 22 * S, life: .26, dur: .26, color: '#ffb3bd' });
    sparks(B, o.x, o.y, 12, '#ff1e3a', 1.3);
    B.shake = Math.max(B.shake, 6 * S);
    B.flash = Math.max(B.flash, .08); B.flashColor = '#ff2a3f';
    SFX.play('zap');
    /* 켜진 그 프레임에 바로 한 번 — 손맛이 밀리지 않게 */
    beamTickDmg(B, bm);
    return true;
  }

  /* 지금 줄기에 닿은 적 — 진행 방향으로 «가장 먼저 만나는» 하나 (처음 집중할 적) */
  function beamFirstHit(B, bm) {
    const b = bm.owner, dx = Math.cos(bm.ang), dy = Math.sin(bm.ang);
    let best = null, bd = Infinity;
    for (const t of enemiesOf(B, b)) {
      if (t.dead) continue;
      if (distToSegment(t.x, t.y, bm.x1, bm.y1, bm.x2, bm.y2) > t.r + bm.w) continue;
      const along = (t.x - bm.x1) * dx + (t.y - bm.y1) * dy;
      if (along < bd) { bd = along; best = t; }
    }
    return best;
  }

  /* 한 틱 — 빔이 지나는 적 «전부» 가 맞는다 (관통) */
  function beamTickDmg(B, bm) {
    const S = GS.S, b = bm.owner;
    if (!b || b.dead) return;
    const dx = Math.cos(bm.ang), dy = Math.sin(bm.ang);
    const num = (bm.ticks % 3 === 0);          /* 피해 숫자는 세 틱에 한 번만 */
    let hit = 0;
    for (const t of enemiesOf(B, b)) {
      if (t.dead) continue;
      if (distToSegment(t.x, t.y, bm.x1, bm.y1, bm.x2, bm.y2) > t.r + bm.w) continue;
      dealDamage(B, t, bm.dmg, b, { tag: 'vsbeam', defPierce: .18, silent: true, noNum: !num });
      if (!t.dead) pushBall(t, dx, dy, SP_EYE.knock * S);   /* 줄기 방향으로 살짝 밀린다 */
      sparks(B, t.x, t.y, 3, '#ff5a6a', 1.0);
      addFx(B, { t: 'ring', x: t.x, y: t.y, r: t.r * .5, r2: t.r * 1.8, life: .18, dur: .18, color: '#ff4a5c', w: 2.2 * S });
      hit++;
    }
    bm.ticks++;
    if (hit) {
      B.shake = Math.max(B.shake, 2.4 * S);
      B.hitStop = Math.max(B.hitStop, .012);
      if (bm.ticks % 2) SFX.play('hit');
    }
  }

  /* 매 프레임 — 집중 조준 · 사망 시 가장 가까운 적으로 전환 · 피해 틱 */
  function updateBeams(B, dt) {
    if (!V || !V.beams || !V.beams.length) return;
    const S = GS.S;
    for (let i = V.beams.length - 1; i >= 0; i--) {
      const bm = V.beams[i];
      const b = bm.owner;
      if (!b || b.dead || B.over || V.over) { V.beams.splice(i, 1); continue; }
      bm.age += dt;
      if (bm.age >= bm.dur) {
        /* 끄는 순간 — 눈가에 남는 잔광 */
        addFx(B, { t: 'ring', x: bm.x1, y: bm.y1, r: bm.w * .6, r2: bm.w * 3.2, life: .22, dur: .22, color: '#ff1e3a', w: 2.6 * S });
        sparks(B, bm.x1, bm.y1, 6, '#ff1e3a', .9);
        V.beams.splice(i, 1);
        continue;
      }
      /* --- 누구를 집중하나 --- */
      let lock = (bm.lock && !bm.lock.dead && bm.lock.hp > 0) ? bm.lock : null;
      if (bm.lock && !lock) {
        /* 집중하던 적이 죽었다 — 빔을 끄지 않고 «가장 가까운» 살아 있는 적으로 */
        bm.lock = null;
        lock = nearestFoeTo(b.x, b.y);
        if (lock) bm.lock = lock;
      }
      if (!lock) {
        /* 아직 아무도 못 맞혔다 — 지금 줄기에 닿는 첫 적을 잡는다 */
        lock = beamFirstHit(B, bm);
        if (lock) bm.lock = lock;
      }
      /* --- 방향 : 집중 중이면 그 적을 따라 돈다 --- */
      if (lock) {
        const o = eyeOf(b, bm.ang);
        const want = Math.atan2(lock.y - o.y, lock.x - o.x);
        let d = want - bm.ang;
        while (d > Math.PI) d -= TAU;
        while (d < -Math.PI) d += TAU;
        const mx = bm.H.turn * dt;
        bm.ang = (Math.abs(d) <= mx) ? want : bm.ang + (d > 0 ? mx : -mx);
      }
      b.face = bm.ang;
      beamGeom(B, bm);
      /* --- 피해 틱 --- */
      bm.tickT -= dt;
      let guard = 0;
      while (bm.tickT <= 0 && guard++ < 3) {
        bm.tickT += bm.H.tick;
        beamTickDmg(B, bm);
      }
      /* --- «쭈우욱» 소리 · 눈가 잔불 --- */
      bm.sfxT += dt;
      if (bm.sfxT >= .55) { bm.sfxT = 0; SFX.play('beam'); }
      bm.trailT += dt;
      if (bm.trailT >= .1) {
        bm.trailT = 0;
        const o = eyeOf(b, bm.ang);
        addFx(B, { t: 'spark', x: o.x, y: o.y, vx: Math.cos(bm.ang) * 150 * S, vy: Math.sin(bm.ang) * 150 * S, size: 9 * S, life: .16, dur: .16, color: '#ff8a95' });
      }
    }
  }

  /* ✨ 전방 강타 (묵직한 한 방) */
  function spHeavy(B, b, spec) {
    const S = GS.S;
    const ang = spAimAng(b);
    const L = (spec.len || 118) * S * vsReachMul(b);
    const R = (spec.r || 78) * S;
    const dmg = spDmg(b, spec);
    const px = b.x + Math.cos(ang) * L, py = b.y + Math.sin(ang) * L;
    b.face = ang;
    addFx(B, { t: 'slam', x: px, y: py, r: R, life: .42, dur: .42, color: '#ffe38a' });
    addFx(B, { t: 'shockwave', x: px, y: py, r: R * 1.9, life: .42, dur: .42, color: '#ffb03a' });
    addFx(B, { t: 'fist', x: px, y: py - 46 * S, ang: Math.PI / 2, len: 50 * S, sr: b.r, step: 4, fin: 1, hamon: 0, sc: 1.15, life: .3, dur: .3, color: '#ffe9a8' });
    const hits = spPointHit(B, b, px, py, R, dmg, { knock: spec.knock || 460, stun: .5 });
    B.shake = Math.max(B.shake, 10 * S);
    B.hitStop = Math.max(B.hitStop, .05);
    SFX.play('heavy');
    return hits >= 0;
  }

  /* ---- 체페리 — 게이지 · 꾹 누르기 토네이도 (#9855) ---- */
  function spGauge(b) {
    if (!b.vs) return SP_ZEP.gauge;
    if (b.vs.spG == null) b.vs.spG = SP_ZEP.gauge;
    return b.vs.spG;
  }
  function spTornadoOn(b) { return !!(b && b.tornado && b.tornado.hold); }

  function spTornadoStart(B, b) {
    if (!b || b.dead || spTornadoOn(b)) return false;
    if (!B || B.over || !B.started) return false;
    const g = spGauge(b);
    if (g < SP_ZEP.minG) return false;
    const S = GS.S;
    const R = SP_ZEP.r * S * vsReachMul(b);
    const cfg = basicOf(b.char.id);
    b.tornado = {
      hold: 1, t: 9, tick: 0, gap: SP_ZEP.tick, ang: b.face,
      hits: {}, n: 0, mul: SP_ZEP.mul, ham: 1, R: R, dmg: cfg.dmg * 1.05
    };
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 3.6, life: .4, dur: .4, color: '#ffe38a', w: 4.2 * S });
    addFx(B, { t: 'tornado', x: b.x, y: b.y, r: b.r * 1.5, life: .36, dur: .36, color: '#fff6cf', big: 1 });
    sparks(B, b.x, b.y, 16, '#ffe38a', 1.7);
    B.shake = Math.max(B.shake, 7 * S);
    SFX.play('whirl');
    if (b.isPlayer) {
      if (B.nums.length < 18) B.nums.push({ x: b.x, y: b.y - b.r - 28 * S, vx: 0, vy: -44, life: .85, max: .85, text: '토네이도 오버 드라이브!', color: '#ffe38a', size: 13 });
      try { ZEPVOICE.play('s2', .95); } catch (e) {}
    }
    return true;
  }

  function spTornadoEnd(B, b, quiet) {
    if (!spTornadoOn(b)) return;
    const tn = b.tornado;
    tn.hold = 0;
    tn.t = 0;                       /* updateTornado 의 «마지막 한 바퀴» 연출로 끝난다 */
    if (b.cd) b.cd.vsp = Math.max(b.cd.vsp || 0, SP_ZEP.cd);
    if (quiet) { try { ZEPVOICE.stop('s2', 120); } catch (e) {} }
  }

  /* 누름/놓음 — 화면(내 공)과 온라인(남의 공) 모두 같은 길로 들어온다 */
  function spHoldSet(b, on) {
    if (!b || !b.vs) return;
    const spec = spOf(b.char.id);
    if (spec.kind !== 'tornado') return;
    if (on) {
      b.vs.spHold = true;
      if (!V.remote || b.isPlayer) spTornadoStart(V.B, b);
    } else {
      b.vs.spHold = false;
      if (!V.remote || b.isPlayer) spTornadoEnd(V.B, b, true);
    }
  }

  /* 특수 능력 — 게이지 회복/소모 · 누르고 있는 동안 유지 (#9855) */
  function tickSpecial(B, dt) {
    if (!V || !V.party) return;
    /* ⚔️ 끌어서 조준 중에 iOS 가 pointerup 을 놓쳐도 조준선이 남지 않게 —
       «화면에 손가락이 하나도 없는데» 아직 조준 중일 때만 닫는다 (#10108) */
    if (SPAIM.on && SPAIM.pid != null &&
        typeof PTR !== 'undefined' && PTR && PTR.down && PTR.down.size === 0) {
      spAimReset();
    }
    for (const b of V.party) {
      if (!b.vs) continue;
      const spec = spOf(b.char.id);
      if (spec.kind !== 'tornado') continue;
      if (b.vs.spG == null) b.vs.spG = SP_ZEP.gauge;
      /* iOS 가 pointerup 을 놓쳐도 영원히 돌지 않게 —
         «화면에 손가락이 하나도 없는데» 아직 돌고 있을 때만 멈춘다.
         (다른 손가락으로 조이스틱을 잡고 있으면 그대로 둔다) */
      if (b.vs.spHold && b.isPlayer && !V.remote &&
          typeof PTR !== 'undefined' && PTR && PTR.down && PTR.down.size === 0) {
        b.vs.spHold = false;
      }
      const on = spTornadoOn(b);
      if (on) {
        b.vs.spG = Math.max(0, b.vs.spG - SP_ZEP.drain * dt);
        if (b.dead || V.over || V.paused || !b.vs.spHold || b.vs.spG <= 0) spTornadoEnd(B, b, true);
        else if (b.tornado) b.tornado.t = Math.max(b.tornado.t, .3);
      } else if (b.vs.spG < SP_ZEP.gauge) {
        b.vs.spG = Math.min(SP_ZEP.gauge, b.vs.spG + SP_ZEP.regen * dt);
      }
    }
  }

  /* 특수 능력 발동 — tap(대부분) · hold(체페리) 공통 입구 */
  function specialCast(B, b, opts) {
    if (!V || !B || !b || !b.vs) return false;
    if (!B.started || B.over || V.over) return false;
    if (b.dead || b.stun > 0 || b.bdLock || b.dioS3Root || b.charge) return false;
    if (b.leap) return false;                     /* ☄️ 나는 중에는 다시 못 쓴다 */
    if (B.cutin || B.awkCine) return false;
    if (B.bd && (b === B.bd.a || b === B.bd.v)) return false;
    const spec = spOf(b.char.id);
    if (spec.kind === 'tornado') return spTornadoStart(B, b);
    if ((b.cd.vsp || 0) > 0) return false;
    /* 조준 — 가장 가까운 적 (끌어서 조준한 방향이 있으면 그것) */
    if (opts && opts.dir && (opts.dir.x || opts.dir.y)) { b.aim = { x: opts.dir.x, y: opts.dir.y }; }
    else {
      const t = nearestFoeTo(b.x, b.y);
      if (t) b.aim = norm(t.x - b.x, t.y - b.y);
      else if (!b.aim || (!b.aim.x && !b.aim.y)) b.aim = { x: Math.cos(b.face || 0), y: Math.sin(b.face || 0) };
    }
    /* 게스트 — 판정은 방장이 한다 (방장이 낸 이펙트를 그대로 받는다).
       끌어서 조준한 각도도 같이 보낸다 — 방장이 그 방향으로 발동한다 (#10108) */
    if (V.remote) {
      b.cd.vsp = spec.cd;
      const d = (opts && opts.dir && (opts.dir.x || opts.dir.y)) ? opts.dir
        : ((b.aim && (b.aim.x || b.aim.y)) ? b.aim : null);
      /* ☄️ 도약은 «얼마나 멀리» 도 같이 보낸다 (#10606) */
      const dist = (opts && typeof opts.dist === 'number') ? Math.round(opts.dist) : null;
      try { remoteCast(b, 'vsp', (d || dist != null) ? { dir: d, dist: dist } : null); } catch (e) {}
      return true;
    }
    b.cd.vsp = spec.cd;
    b.castFlash = Math.max(b.castFlash || 0, .18);
    b.atkAnimT = .22;
    if (spec.kind === 'leap') return spLeap(B, b, spec, opts);
    if (spec.kind === 'hatglaive') return spHatThrow(B, b, spec);
    if (spec.kind === 'dioeye') return spDioEye(B, b, spec);
    if (spec.kind === 'bind') return spBind(B, b, spec);
    if (spec.kind === 'pluck') return spPluck(B, b, spec);
    if (spec.kind === 'nova') return spNova(B, b, spec);
    if (spec.kind === 'rush') return spRush(B, b, spec);
    if (spec.kind === 'shot') return spShot(B, b, spec);
    if (spec.kind === 'beam') return spBeam(B, b, spec);
    return spHeavy(B, b, spec);
  }

  /* ============================================================
     ⚔️ 특수 능력 «끌어서 조준» (#10108)
     ------------------------------------------------------------
     방향이 있는 특수 능력은 버튼을 «누르는 순간» 나가지 않는다.
       · 누름  → 조준이 열린다 (처음엔 가장 가까운 적 방향)
       · 끌기  → 캔버스에 그 기술의 판정 미리보기가 손가락을 따라온다
       · 뗌    → 그 각도로 발동 (끌지 않은 짧은 탭 = 가장 가까운 적 · 예전과 같다)
       · 취소  → 드래그 중이면 버린다 (짧은 탭이면 발동 — iOS pointercancel 대비)
     체페리 «토네이도 오버 드라이브»(kind:'tornado')만 예외다 — 예전 그대로
     누르면 돌고 떼면 멈춘다 (#9855).
     ============================================================ */
  const SPAIM = { on: false, pid: null, dir: null, ox: 0, oy: 0, drag: false, px: 0 };
  const SP_AIM_DEAD = 9;         /* 이보다 적게 움직이면 «짧은 탭» (자동 조준) */

  /* 조준 시작 방향 — 가장 가까운 적, 없으면 지금 보는 쪽 */
  function spAimAutoDir(b) {
    const t = b ? nearestFoeTo(b.x, b.y) : null;
    if (t) { const n = norm(t.x - b.x, t.y - b.y); if (n.x || n.y) return { x: n.x, y: n.y }; }
    if (b && b.aim && (b.aim.x || b.aim.y)) { const n = norm(b.aim.x, b.aim.y); return { x: n.x, y: n.y }; }
    const a = (b && b.face) || 0;
    return { x: Math.cos(a), y: Math.sin(a) };
  }
  /* 다른 스킬 버튼이 드래그 조준 중이면 특수 조준은 시작하지 않는다 */
  function spAimBusy() {
    return typeof AIM !== 'undefined' && AIM && AIM.active && AIM.slot && AIM.slot !== 'vsp';
  }
  /* 캔버스 조준 안내가 «다른 스킬과 같은 길»(AIM)로 그려지게 맞춰 둔다 —
     조준 중에는 캐릭터도 손가락 쪽을 본다 (30-engine updateAim) */
  function spAimSync() {
    if (typeof AIM === 'undefined' || !AIM) return;
    if (SPAIM.on) {
      AIM.active = true; AIM.pid = SPAIM.pid; AIM.slot = 'vsp';
      AIM.dir = SPAIM.dir; AIM.ox = SPAIM.ox; AIM.oy = SPAIM.oy;
    } else if (AIM.slot === 'vsp') {                 /* 내가 잡아 둔 것만 놓는다 */
      AIM.active = false; AIM.pid = null; AIM.slot = null; AIM.dir = null;
    }
  }
  function spAimReset() {
    SPAIM.on = false; SPAIM.pid = null; SPAIM.dir = null; SPAIM.drag = false; SPAIM.px = 0;
    spAimSync();
  }

  /* 누름 — 조준을 연다 (발동하지 않는다) */
  function specialAimDown(pid, x, y) {
    const B = V && V.B, b = V && V.me;
    if (!B || !b || !b.vs || b.dead) return false;
    if (!B.started || B.over || V.over || V.paused) return false;
    if (spOf(b.char.id).kind === 'tornado') return false;     /* 홀드형은 조준을 안 쓴다 */
    if ((b.cd.vsp || 0) > 0) return false;                    /* 쿨 중 — 미리보기도 띄우지 않는다 */
    if (b.stun > 0 || b.bdLock || b.dioS3Root || b.charge) return false;
    if (b.leap) return false;                                 /* ☄️ 나는 중에는 조준도 없다 */
    if (spAimBusy()) return false;
    SPAIM.on = true;
    SPAIM.pid = (typeof pid === 'number') ? pid : null;
    SPAIM.ox = +x || 0; SPAIM.oy = +y || 0; SPAIM.drag = false; SPAIM.px = 0;
    SPAIM.dir = spAimAutoDir(b);
    spAimSync();
    return true;
  }
  /* 끌기 — 손가락 방향으로 조준선을 돌린다 */
  function specialAimMove(pid, x, y) {
    if (!SPAIM.on) return false;
    if (typeof pid === 'number' && SPAIM.pid != null && pid !== SPAIM.pid) return false;
    const b = V && V.me;
    const dx = (+x || 0) - SPAIM.ox, dy = (+y || 0) - SPAIM.oy;
    const d = Math.hypot(dx, dy);
    /* ☄️ 도약은 «끈 거리» 가 곧 착지 거리다 — 화면 1px = 무대 1px (#10606).
       🎥 카메라가 멀어졌으면 화면 1px 이 무대 1/z px 이므로 그만큼 나눠 준다 (#10956) */
    const zc = (typeof camZoomOf === 'function') ? camZoomOf(V && V.B) : 1;
    SPAIM.px = d / zc;
    if (d > SP_AIM_DEAD) { SPAIM.dir = { x: dx / d, y: dy / d }; SPAIM.drag = true; }
    else { SPAIM.dir = spAimAutoDir(b); SPAIM.drag = false; }
    spAimSync();
    return true;
  }
  /* 뗌 — 그 각도로 발동 (짧은 탭이면 자동 조준) */
  function specialAimUp(pid, canceled) {
    if (!SPAIM.on) return false;
    if (typeof pid === 'number' && SPAIM.pid != null && pid !== SPAIM.pid) return false;
    const dir = SPAIM.drag ? SPAIM.dir : null;
    const dragPx = SPAIM.drag ? SPAIM.px : null;      /* ☄️ 도약 착지 거리 (#10606) */
    const wasTap = !SPAIM.drag;
    spAimReset();
    if (canceled && !wasTap) return false;                    /* 드래그 취소 — 발동하지 않는다 */
    const B = V && V.B, b = V && V.me;
    if (!B || !b) return false;
    return specialCast(B, b, (dir || dragPx != null) ? { dir: dir, dist: dragPx } : null);
  }
  /* 캔버스 미리보기용 — 지금 캐릭터 특수 능력의 판정 모양 (월드 좌표) */
  function specialAimState() {
    const p = V && (V.me || (V.party && V.party[0]));
    if (!p || !p.vs || !SPAIM.on) return null;
    const spec = spOf(p.char.id);
    const S = GS.S, rm = vsReachMul(p);
    /* 🎩 칼날 모자 — 날아가는 길을 «직선 통로» 로 보여 준다 (끝에 붙어 도는 것은 표시하지 않는다)
       👁 공열안자경 — 관통 빔도 같은 직선 통로로 (사거리는 맵 끝까지)
       🖤 머리카락 속박 — 방향이 없다. 브루포드 «자기 몸» 을 중심으로 한 큰 원(nova)이 판정이다
       ☄️ 도약 대지강타 — 방향·거리로 정한 «착지점» 이 판정의 중심이다 (#10606) */
    const kind = (spec.kind === 'hatglaive' || spec.kind === 'dioeye') ? 'beam'
      : (spec.kind === 'bind') ? 'nova' : spec.kind;
    const lp = (spec.kind === 'leap') ? leapPoint(p, SPAIM.dir, SPAIM.drag ? SPAIM.px : null) : null;
    return {
      on: true, drag: !!SPAIM.drag, kind: kind, nm: spec.nm, ico: spec.ico,
      hint: spec.hint || null,
      hair: spec.kind === 'bind' ? 1 : 0,          /* 원 가장자리에 흑발을 그린다 (#10594) */
      dir: SPAIM.dir ? { x: SPAIM.dir.x, y: SPAIM.dir.y } : { x: Math.cos(p.face || 0), y: Math.sin(p.face || 0) },
      /* 반경은 실제 판정과 «같은 함수» 로 — 보이는 원 = 맞는 원 (#10594) */
      r: spec.kind === 'bind' ? spBindRadius(p, spec) : (spec.r || 0) * S * rm,
      len: spec.kind === 'hatglaive' ? 300 * S * rm : (spec.len || 0) * S * rm,
      hw: (spec.hw || 26) * S,
      n: spec.n || 3, spread: spec.spread || 0,
      spd: (spec.spd || 820) * S * rm, pr: (spec.pr || 9) * S,
      col: spec.kind === 'bind' ? '#8a6cf0' : p.char.id === 'jonathan' ? '#fff6cf' : p.char.color,
      hitHalf: Math.PI * .58,
      /* ☄️ 도약 — 착지점과 최대 사거리를 미리보기에 넘긴다 (발동도 같은 leapPoint) */
      px: lp ? lp.x : 0, py: lp ? lp.y : 0, range: lp ? lp.maxR : 0, land: !!lp
    };
  }

  /* 「특수」 버튼 — 누름 */
  function specialDown(pid, x, y) {
    const B = V && V.B, b = V && V.me;
    if (!B || !b || b.dead || V.over || V.paused) return false;
    const spec = spOf(b.char.id);
    if (spec.kind === 'tornado') {
      if (spGauge(b) < SP_ZEP.minG) return false;
      b.vs.spPid = (typeof pid === 'number') ? pid : null;
      if (V.remote) { try { vsNetSend('vsi', { k: vsMyKey(), c: 'vsph' }); } catch (e) {} }
      spHoldSet(b, true);
      return true;
    }
    /* 나머지는 «끌어서 조준» — 누른 순간에는 나가지 않는다 (#10108) */
    return specialAimDown(pid, x, y);
  }
  /* 「특수」 버튼 — 움직임 (끌어서 조준) */
  function specialMove(pid, x, y) {
    return specialAimMove(pid, x, y);
  }
  /* 「특수」 버튼 — 뗌 (발동 · 홀드형은 정지) */
  function specialUp(pid, canceled) {
    const b = V && V.me;
    if (!b || !b.vs) return false;
    if (spOf(b.char.id).kind !== 'tornado') return specialAimUp(pid, !!canceled);
    if (!b.vs.spHold) return false;
    if (V.remote) { try { vsNetSend('vsi', { k: vsMyKey(), c: 'vsphoff' }); } catch (e) {} }
    b.vs.spPid = null;
    spHoldSet(b, false);
    return true;
  }

  /* 버튼에 «이 캐릭터의 특수 능력» 을 그려 넣고 쿨·게이지를 보여 준다 */
  function syncSpecialBtn() {
    if (!V || !UI || !UI.el || !UI.el.vsp) return;
    const p = V.me || V.party[0];
    const el = UI.el.vsp;
    if (!p || !p.vs) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    const spec = spOf(p.char.id);
    if (el.__spChar !== p.char.id) {
      el.__spChar = p.char.id;
      const ico = el.querySelector('.ico');
      const lbl = el.querySelector('.lbl');
      if (ico) ico.textContent = spec.ico;
      if (lbl) lbl.textContent = spec.short;
      el.style.setProperty('--c', p.char.color);
      el.setAttribute('title', spec.nm);
      el.setAttribute('aria-label', spec.nm + ' (특수 능력)');
      /* 게이지가 있는 캐릭터(체페리)만 막대를 보인다 */
      el.classList.toggle('hasg', spec.kind === 'tornado');
    }
    const gEl = el.querySelector('.spg b');
    if (gEl) {
      const g = spGauge(p);
      gEl.style.width = (clamp(g / SP_ZEP.gauge, 0, 1) * 100).toFixed(1) + '%';
      gEl.style.background = g < SP_ZEP.minG ? '#8d7aa3' : 'linear-gradient(90deg,#7bf5a0,#f2c230)';
    }
    const cd = p.cd.vsp || 0;
    const cool = el.querySelector('.cool');
    const txt = el.querySelector('.cdn');
    if (cd > .05) {
      el.classList.add('used'); el.classList.remove('ready');
      if (cool) {
        cool.style.opacity = '1';
        cool.style.background = 'conic-gradient(rgba(0,0,0,.62) ' + (clamp(cd / spec.cd, 0, 1) * 360).toFixed(0) + 'deg, rgba(0,0,0,0) 0deg)';
      }
      if (txt) txt.textContent = cd >= 1 ? String(Math.ceil(cd)) : cd.toFixed(1);
    } else {
      el.classList.remove('used');
      el.classList.add('ready');
      if (cool) cool.style.opacity = '0';
      if (txt) txt.textContent = '';
    }
    /* 게이지가 없으면 «쓸 수 없음» 으로 흐리게 */
    el.classList.toggle('nope', spec.kind === 'tornado' && spGauge(p) < SP_ZEP.minG && !spTornadoOn(p));
  }

  function basicWave(B, b, ang) {
    const lv = b.vs.up.barng | 0;
    const rad = (34 + lv * 9) * GS.S * b.vs.reach;
    let hits = 0;
    for (const f of V.foes) {
      if (f.dead) continue;
      const d = dist(b.x, b.y, f.x, f.y);
      if (d > rad + f.r) continue;
      dealDamage(B, f, 3 + lv * 2, b, { knock: 110, tag: 'vswave' });
      hits++;
    }
    if (hits) {
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: rad, life: .26, dur: .26, color: b.char.color, w: 2.4 * GS.S });
      sparks(B, b.x, b.y, 4, b.char.color, .8);
    }
  }

  function extraHits(B, b, n, ang) {
    const S = GS.S;
    const reach = (78 + n * 6) * S * b.vs.reach;
    let done = 0;
    for (const f of V.foes) {
      if (done >= n || f.dead) continue;
      const d = dist(b.x, b.y, f.x, f.y);
      if (d > reach + f.r) continue;
      const da = Math.abs(Math.atan2(f.y - b.y, f.x - b.x) - ang);
      const dd = Math.min(da, TAU - da);
      if (dd > Math.PI * .75) continue;
      dealDamage(B, f, 6 + n * 2, b, { knock: 150, tag: 'vsx' });
      addFx(B, { t: 'slash', x: f.x, y: f.y, ang: ang + .3, len: b.r * 2.4, life: .18, dur: .18, color: b.char.color });
      /* #9586 — «어느 적이 연격에 맞았는지» 보이게 : 나 → 맞은 적을 잇는 선과
         그 적 위의 별·링을 같이 그린다 */
      addFx(B, { t: 'vsline', x: b.x, y: b.y, x2: f.x, y2: f.y, life: .3, dur: .3,
        color: b.char.color || '#ffe38a', w: 4.2 * S });
      addFx(B, { t: 'ring', x: f.x, y: f.y, r: f.r * .5, r2: (f.r + 26) * S, life: .32, dur: .32,
        color: '#fffbe8', w: 3.4 * S });
      if ((b.isPlayer || !b.vsAlly) && B.nums.length < 18) {
        /* 데미지 숫자는 적 «위» 에 뜨니 «연격!» 은 발밑에 띄운다 (겹쳐 안 보이지 않게).
           AI 동료의 연격까지 이름표를 다 달면 너무 시끄러우니 선·별만 보여 준다 */
        B.nums.push({ x: f.x, y: f.y + f.r + 14 * S, vx: 0, vy: -22, life: .58, max: .58,
          text: '연격!', color: '#ffe38a', size: 12 });
      }
      sparks(B, f.x, f.y, 4, b.char.color, .8);
      done++;
    }
  }

  /* ---------------- 자동 스킬 ---------------- */
  function autoSkills(B, b, dt) {
    if (!b.vs || b.vs.noSkill) return;         /* 뱀서류 — 스킬 없음 (#9130) */
    if (b.stun > 0 || b.bdLock || B.cutin || B.awkCine || b.dioS3Root || b.bdSeek) return;
    if (b.charge) return;                       /* 죠나단 파문 모으는 중 */
    const t = nearestFoeTo(b.x, b.y, 620 * GS.S);
    if (!t) return;
    const ang = Math.atan2(t.y - b.y, t.x - b.x);
    const dir = { x: Math.cos(ang), y: Math.sin(ang) };
    const slots = ['s1', 's2', 'ult'];
    for (const slot of slots) {
      if (b.cd[slot] > 0) continue;
      if (!slotUnlocked(b, slot)) continue;
      if (slot === 'ult' && b.awkT <= 0 && !b.vs.unlock.s3) continue;
      b.aim = { x: dir.x, y: dir.y };
      b.face = ang;
      const px0 = b.x, py0 = b.y, vx0 = b.vx, vy0 = b.vy, dash0 = b.dash;
      const ok = castSkill(B, b, slot, { dir: dir });
      if (ok === false) continue;
      /* 🦇 자동으로 나간 스킬이 사람 플레이어를 끌고 가면 안 된다 (#8786).
         돌진형 기술(체페리 회오리·디어 대각 등)을 자동으로 쓸 때는 몸이
         제자리에 머물고, 직접 버튼을 누를 때만 그대로 돌진한다. */
      if (vsHumanBall(b)) {
        if (b.dash && b.dash !== dash0) b.dash = null;
        b.x = px0; b.y = py0;
        b.vx = vx0; b.vy = vy0;
      }
      if (b.cd[slot] > 0) b.cd[slot] *= b.vs.cdMul[slot];
      V.stat.auto++;
      break;                                   /* 한 프레임에 하나만 */
    }
  }

  function autoAwaken(B, b) {
    const vs = b.vs;
    if (!vs || !vs.unlock.awk) return;
    if (vs.noSkill) return;                    /* 뱀서류 — 각성 없음 (#9130) */
    if (b.awkT > 0 || b.dead) return;
    if (b.awk < AWK.max - .01) return;
    if (B.cutin || B.awkCine || B.bd || b.stun > 0) return;
    tryAwaken(B, b);
    V.stat.awk++;
  }

  function slotUnlocked(b, slot) {
    const vs = b.vs;
    if (!vs) return slot === 'basic';
    if (slot === 'basic') return true;
    if (slot === 'vsp') return true;              /* ⚔️ 뱀서류 특수 능력 — 늘 쓸 수 있다 (#9842) */
    if (vs.noSkill) return false;              /* 뱀서류 — 스킬·각성 자리 자체가 없다 (#9130) */
    if (slot === 's1') return vs.unlock.s1 || b.awkT > 0;
    if (slot === 's2') return vs.unlock.s2 || b.awkT > 0;
    if (slot === 'ult') return vs.unlock.s3 || b.awkT > 0;
    if (slot === 'sp' || slot === 'awk') return vs.unlock.awk;
    return false;
  }

  /* ============================================================
     💀 중간보스 고유 패턴 (#11172 브루포드 · #11194 타커스)
     ------------------------------------------------------------
     · 10웨이브 브루포드 — ① 주변 흑발 올가미 ② 흑기사의 검격(반원 베기)
     · 20웨이브 타커스   — ③ 가서 내려찍기(도약 대지강타) ④ 사슬·수갑으로 한 명 묶기

     판정은 방장 몫이다. 연출은 «상태»(b.bp.act · b.bp.t · b.bp.ang)로만 그리고,
     그 상태를 vsPack 의 f[6..8] 로 실어 보내 손님 화면에서도 같은 예고 링·검기·사슬이
     보이게 한다 (addFx 한 번짜리는 손님 쪽에 재현되지 않기 때문).
     ============================================================ */
  const BP = {
    /* 브루포드 — ① 흑발 올가미 */
    hairR: 265, hairWind: .82, hairHold: .5, hairBind: 1.35, hairSlow: .75, hairCd: 6.0, hairDmg: .8,
    /* 브루포드 — ② 흑기사의 검격 */
    swordR: 235, swordWind: .52, swordDur: .34, swordArc: 156 * Math.PI / 180,
    swordReach: 262, swordCd: 3.7, swordDmg: 1.4, swordKnock: 430,
    /* 타커스 — ③ 가서 내려찍기 */
    leapR: 470, leapMin: 96, leapWind: .95, leapFly: .46, leapRec: .5,
    leapHitR: 172, leapCd: 5.4, leapDmg: 1.5, leapKnock: 620, leapH: 150,
    /* 타커스 — ④ 사슬(수갑) */
    chainR: 320, chainWind: .55, chainLen: 300, chainDur: 4.6, chainCd: 11, chainDmg: .5
  };
  /* 패턴 상태 — 적마다 하나 (처음 쓸 때 만든다) */
  function bpOf(b) {
    if (!b.bp) b.bp = { act: null, t: 0, ang: 0, fired: false, x0: 0, y0: 0, x1: 0, y1: 0, c1: 2.2, c2: 2.8 };
    return b.bp;
  }
  /* 스냅샷에 실을 동작 코드 — 손님 화면이 같은 그림을 그리게 */
  const BP_CODE = { hair: 1, sword: 2, leap: 3, chain: 4 };
  const BP_NAME = { 1: 'hair', 2: 'sword', 3: 'leap', 4: 'chain' };
  function bpCode(f) {
    if (!f.bp || !f.bp.act) return 0;
    return BP_CODE[f.bp.act] || 0;
  }
  function bpApply(b, code, t, ang, tx, ty, hasT) {
    if (!code || !BP_NAME[code]) { b.gAct = null; b.gT = 0; return; }
    const nm = BP_NAME[code];
    if (b.gAct !== nm) { b.gAct = nm; b.gT = t; }
    else if (Math.abs(t - b.gT) > .22) b.gT = t;      /* 크게 어긋날 때만 맞춘다 */
    b.gAng = ang / 1000;
    if (hasT) { b.gTX = tx; b.gTY = ty; }
  }
  function partyNearest(b) {
    let near = null, bd = Infinity;
    for (const p of V.party) {
      if (p.dead) continue;
      const d = dist(b.x, b.y, p.x, p.y);
      if (d < bd) { bd = d; near = p; }
    }
    return { p: near, d: bd };
  }
  /* 한 사람을 흑발로 묶는다 — 이동·공격 정지 + 풀린 뒤 잠깐 둔화 */
  function bindParty(B, p, b, dur, slow) {
    const S = GS.S;
    p.stun = Math.max(p.stun || 0, dur);
    p.slowT = Math.max(p.slowT || 0, dur + (slow || 0));
    p.vsBind = { t: dur, max: dur, seed: p.seed == null ? rnd(0, 9) : p.seed };
    p.vx = 0; p.vy = 0;
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r * .9, r2: p.r * 2.2, life: .34, dur: .34, color: '#8a6cf0', w: 2.6 * S });
    sparks(B, p.x, p.y, 8, '#a98bff', 1.2);
  }

  /* ---------------- ① ② 브루포드 ---------------- */
  function brufordPattern(B, b, dt) {
    if (b.dead) return;
    const S = GS.S, bp = bpOf(b);
    bp.c1 = Math.max(0, bp.c1 - dt);          /* 흑발 쿨 */
    bp.c2 = Math.max(0, bp.c2 - dt);          /* 검격 쿨 */
    if (bp.act) { brufordAct(B, b, dt, bp); return; }
    const n = partyNearest(b);
    if (!n.p) return;
    /* ① 흑발 올가미 — 넓은 원 안에 들어와 있으면 쿨마다. 예고 링을 보여 주고 조인다 */
    if (n.d < BP.hairR * S && bp.c1 <= 0) {
      bp.act = 'hair'; bp.t = 0; bp.fired = false; bp.ang = Math.atan2(n.p.y - b.y, n.p.x - b.x);
      bp.c1 = BP.hairCd;
      b.face = bp.ang; b.vx = 0; b.vy = 0;
      SFX.play('whiff');
      if (B.nums.length < 16) B.nums.push({ x: b.x, y: b.y - b.r - 30 * S, vx: 0, vy: -40, life: .8, max: .8, text: '흑발 올가미!', color: '#cbb8ff', size: 12 });
      return;
    }
    /* ② 흑기사의 검격 — 근접하면 큰 반원으로 벤다 */
    if (n.d < BP.swordR * S && bp.c2 <= 0) {
      bp.act = 'sword'; bp.t = 0; bp.fired = false;
      bp.ang = Math.atan2(n.p.y - b.y, n.p.x - b.x);
      bp.c2 = BP.swordCd;
      b.face = bp.ang; b.vx = 0; b.vy = 0;
      SFX.play('whiff');
    }
  }
  function brufordAct(B, b, dt, bp) {
    const S = GS.S;
    bp.t += dt;
    if (bp.act === 'hair') {
      if (!bp.fired && bp.t >= BP.hairWind) { bp.fired = true; brufordHairFire(B, b); }
      if (bp.t >= BP.hairWind + BP.hairHold) bp.act = null;
      return;
    }
    if (!bp.fired && bp.t >= BP.swordWind) { bp.fired = true; brufordSwordFire(B, b, bp.ang); }
    if (bp.t >= BP.swordWind + BP.swordDur + .3) bp.act = null;
  }
  function brufordHairFire(B, b) {
    const S = GS.S, R = BP.hairR * S;
    addFx(B, { t: 'hairburst', x: b.x, y: b.y, r: R, life: .6, dur: .6, color: '#120a20', color2: '#8a6cf0' });
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: R * .96, r2: R * 1.07, life: .5, dur: .5, color: '#cbb8ff', w: 3 * S });
    sparks(B, b.x, b.y, 22, '#a98bff', 1.7);
    B.shake = Math.max(B.shake, 9 * S);
    B.hitStop = Math.max(B.hitStop, .05);
    B.flash = Math.max(B.flash, .1); B.flashColor = '#8a6cf0';
    SFX.play('heavy');
    let hits = 0;
    for (const p of V.party) {
      if (p.dead) continue;
      if (dist(b.x, b.y, p.x, p.y) > R + p.r) continue;   /* 원 밖이면 안 묶인다 */
      p.invulnT = 0;
      hurtParty(B, p, b, BP.hairDmg);
      if (!p.dead) bindParty(B, p, b, BP.hairBind, BP.hairSlow);
      hits++;
    }
    if (hits) B.shake = Math.max(B.shake, 12 * S);
  }
  function brufordSwordFire(B, b, ang) {
    const S = GS.S, R = BP.swordReach * S, half = BP.swordArc * .5;
    sparks(B, b.x + Math.cos(ang) * b.r, b.y + Math.sin(ang) * b.r, 16, '#bfeaff', 1.7);
    B.shake = Math.max(B.shake, 8 * S);
    B.hitStop = Math.max(B.hitStop, .045);
    SFX.play('clash');
    let hits = 0;
    for (const p of V.party) {
      if (p.dead) continue;
      const d = dist(b.x, b.y, p.x, p.y);
      if (d > R + p.r) continue;
      const a = Math.atan2(p.y - b.y, p.x - b.x);
      let da = Math.abs((((a - ang) % TAU) + TAU + Math.PI) % TAU - Math.PI);
      if (da > half + Math.atan2(p.r, Math.max(1, d))) continue;   /* 반원 밖은 안 맞는다 */
      p.invulnT = 0;
      hurtParty(B, p, b, BP.swordDmg);
      if (!p.dead) {
        const nx = Math.cos(a), ny = Math.sin(a);
        try { pushBall(p, nx, ny, BP.swordKnock * S); } catch (e) {}
        p.squash = Math.max(p.squash || 0, .2);
      }
      hits++;
    }
    if (hits) B.shake = Math.max(B.shake, 12 * S);
  }

  /* ---------------- ③ ④ 타커스 ---------------- */
  function tarkusPattern(B, b, dt) {
    if (b.dead) return;
    const S = GS.S, bp = bpOf(b);
    bp.c1 = Math.max(0, bp.c1 - dt);          /* 도약 쿨 */
    bp.c2 = Math.max(0, bp.c2 - dt);          /* 사슬 쿨 */
    if (bp.act) { tarkusAct(B, b, dt, bp); return; }
    const n = partyNearest(b);
    if (!n.p) return;
    /* ③ 가서 내려찍기 — 조금 떨어져 있으면 그 자리로 날아가 내려찍는다 */
    if (bp.c1 <= 0 && n.d < BP.leapR * S && n.d > BP.leapMin * S) {
      bp.act = 'leap'; bp.t = 0; bp.fired = false;
      bp.x0 = b.x; bp.y0 = b.y;
      /* 착지점은 «지금» 그 사람 자리 — 예고 동안 움직이면 피할 수 있다 */
      const dd = Math.max(BP.leapMin * S, Math.min(BP.leapR * S, n.d));
      const a = Math.atan2(n.p.y - b.y, n.p.x - b.x);
      bp.x1 = b.x + Math.cos(a) * dd; bp.y1 = b.y + Math.sin(a) * dd;
      bp.ang = a; bp.c1 = BP.leapCd;
      b.face = a; b.vx = 0; b.vy = 0; b.jz = 0;
      SFX.play('whiff');
      if (B.nums.length < 16) B.nums.push({ x: b.x, y: b.y - b.r - 30 * S, vx: 0, vy: -40, life: .8, max: .8, text: '내려찍기!', color: '#ffd27a', size: 12 });
      return;
    }
    /* ④ 사슬(수갑) — 한 명을 자기 몸에 묶는다 */
    if (bp.c2 <= 0 && n.d < BP.chainR * S && !n.p.vsChain) {
      bp.act = 'chain'; bp.t = 0; bp.fired = false;
      bp.ang = Math.atan2(n.p.y - b.y, n.p.x - b.x);
      bp.c2 = BP.chainCd;
      b.face = bp.ang; b.vx = 0; b.vy = 0;
      SFX.play('chain');
      if (B.nums.length < 16) B.nums.push({ x: b.x, y: b.y - b.r - 30 * S, vx: 0, vy: -40, life: .8, max: .8, text: '사슬 수갑!', color: '#cfd8e6', size: 12 });
    }
  }
  function tarkusAct(B, b, dt, bp) {
    const S = GS.S;
    bp.t += dt;
    if (bp.act === 'chain') {
      if (!bp.fired && bp.t >= BP.chainWind) { bp.fired = true; tarkusChainFire(B, b); }
      if (bp.t >= BP.chainWind + .4) bp.act = null;
      return;
    }
    /* leap — 예고 → 도약(위치 이동) → 착지 충격 */
    const wind = BP.leapWind, fly = BP.leapFly;
    if (bp.t < wind) { bp.jz = 0; return; }
    if (bp.t < wind + fly) {
      const k = clamp((bp.t - wind) / fly, 0, 1);
      const kv = Math.pow(k, .9);
      b.x = lerp(bp.x0, bp.x1, kv);
      b.y = lerp(bp.y0, bp.y1, kv);
      b.vx = 0; b.vy = 0;
      b.jz = Math.sin(Math.PI * Math.pow(k, .85)) * BP.leapH * S;
      return;
    }
    if (!bp.fired) {
      bp.fired = true;
      b.jz = 0;
      b.x = bp.x1; b.y = bp.y1;
      tarkusLeapLand(B, b);
    }
    b.jz = 0;
    if (bp.t >= wind + fly + BP.leapRec) bp.act = null;
  }
  function tarkusLeapLand(B, b) {
    const S = GS.S, R = BP.leapHitR * S, px = b.x, py = b.y;
    addFx(B, { t: 'shockwave', x: px, y: py, r: R * 1.55, life: .55, dur: .55, color: '#ffb03a' });
    addFx(B, { t: 'shockwave', x: px, y: py, r: R * 1.02, life: .38, dur: .38, color: '#ffe38a' });
    addFx(B, { t: 'slam', x: px, y: py, r: R * .34, life: .62, dur: .62, color: '#ffd27a' });
    addFx(B, { t: 'ring', x: px, y: py, r: R * .3, r2: R * 1.3, life: .44, dur: .44, color: '#ffe38a', w: 5.4 * S });
    sparks(B, px, py, 26, '#ffd27a', 2.1);
    B.shake = Math.max(B.shake, 16 * S);
    B.hitStop = Math.max(B.hitStop, .07);
    B.flash = Math.max(B.flash, .12); B.flashColor = '#ffe38a';
    SFX.play('slam');
    /* 손님 화면에도 착지 충격파를 (#10606 이 쓰는 통로 그대로) */
    try {
      if (!V.remote) {
        V.shocks = V.shocks || [];
        V.shocks.push({ x: px, y: py, r: R, t: V.t, seq: ++V.shockSeq });
        if (V.shocks.length > 8) V.shocks.shift();
      }
    } catch (e) {}
    let hits = 0;
    for (const p of V.party) {
      if (p.dead) continue;
      if (dist(px, py, p.x, p.y) > R + p.r) continue;
      p.invulnT = 0;
      hurtParty(B, p, b, BP.leapDmg);
      if (!p.dead) {
        const nx = (p.x - px) / (Math.hypot(p.x - px, p.y - py) || 1);
        const ny = (p.y - py) / (Math.hypot(p.x - px, p.y - py) || 1);
        try { pushBall(p, nx, ny, BP.leapKnock * S); } catch (e) {}
        p.squash = Math.max(p.squash || 0, .24);
      }
      hits++;
    }
    if (hits) B.shake = Math.max(B.shake, 20 * S);
  }
  function tarkusChainFire(B, b) {
    const S = GS.S;
    const n = partyNearest(b);
    if (!n.p) return;
    const p = n.p;
    p.invulnT = 0;
    hurtParty(B, p, b, BP.chainDmg);
    if (p.dead) return;
    p.vsChain = { src: b.id, len: BP.chainLen * S, t: BP.chainDur, max: BP.chainDur };
    p.stun = Math.max(p.stun || 0, .25);      /* 채우는 순간만 짧게 움찔 — 그 뒤엔 사슬 길이만큼 움직인다 */
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r * .7, r2: p.r * 2.4, life: .4, dur: .4, color: '#cfd8e6', w: 2.8 * S });
    addFx(B, { t: 'ring', x: (b.x + p.x) * .5, y: (b.y + p.y) * .5, r: 10 * S, r2: 40 * S, life: .3, dur: .3, color: '#9fb0c8', w: 2.2 * S });
    sparks(B, p.x, p.y, 10, '#cfd8e6', 1.2);
    B.shake = Math.max(B.shake, 6 * S);
    SFX.play('clash');
    if (B.nums.length < 16) B.nums.push({ x: p.x, y: p.y - p.r - 20 * S, vx: 0, vy: -44, life: .9, max: .9, text: '사슬에 묶였다!', color: '#cfd8e6', size: 12 });
  }
  /* 사슬에 묶인 사람 — 사슬 길이보다 멀어질 수 없다. 매 프레임 위치를 당겨 제한한다 */
  function chainTick(B, dt) {
    if (!V || !V.party) return;
    const bx = B.bounds;
    for (const p of V.party) {
      const ch = p.vsChain;
      if (!ch) continue;
      const src = V.foes.find(function (f) { return f.id === ch.src && !f.dead; });
      if (p.dead || !src) { p.vsChain = null; continue; }
      ch.t -= dt;
      if (ch.t <= 0) {
        p.vsChain = null;
        addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r * 2, r2: p.r * .8, life: .3, dur: .3, color: '#cfd8e6', w: 2.4 * GS.S });
        continue;
      }
      const dx = p.x - src.x, dy = p.y - src.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > ch.len) {
        /* 사슬이 팽팽해진다 — 바깥으로 나가려 해도 타커스에게서 이만큼만 */
        p.x = src.x + (dx / d) * ch.len;
        p.y = src.y + (dy / d) * ch.len;
        p.x = clamp(p.x, bx.x + p.r, bx.x + bx.w - p.r);
        p.y = clamp(p.y, bx.y + p.r, bx.y + bx.h - p.r);
        p.vx = 0; p.vy = 0;
        ch.pull = .18;
      } else if (ch.pull > 0) ch.pull = Math.max(0, ch.pull - dt);
    }
  }

  /* ============================================================
     🦇 최종보스 DIO — 탑 3페이즈 상태 기계 (#11281 · #11294)
     ------------------------------------------------------------
     상태는 V.dio 하나에 모아 둔다. 방장이 상태를 굴리고, 손님은 vsApply 가
     받은 값으로 «같은 그림» 만 그린다(ghost). 그래서 예고선·빔·돌진·무다무다가
     양쪽 화면에서 같은 박자로 보인다.
     ============================================================ */
  function armyQueue(list) {
    const q = [];
    for (const it of list) q.push({ k: it[0], n: it[1] });
    return q;
  }
  function armyTotal(list) {
    let t = 0;
    for (const it of list) t += it[1];
    return t;
  }
  /* 예약된 군단에서 «한 마리» 꺼낸다 — 세 종류가 골고루 섞이게 돌아가며 */
  function dioNextKind(d) {
    const q = d.q || [];
    for (let i = 0; i < q.length; i++) {
      const j = ((d.qi | 0) + i) % q.length;
      if (q[j].n > 0) {
        q[j].n--;
        d.qi = (j + 1) % q.length;
        return q[j].k;
      }
    }
    return null;
  }
  /* 🏛 군단을 «한 번에» 부른다 (#11370)
     ------------------------------------------------------------
     사용자 요청: "디오가 소환하는애들은 한 번에 나오게 해줘".
     예전에는 1차 300 · 2차 90 을 필드 상한(46) 안에서 초당 9 마리씩 나눠 불렀다.
     이제는 그 페이즈가 시작되는 «그 순간» 예약된 군단을 전부 세운다. 지금 세우는 자리는
     화면 테두리 네 변에 고르게 펼친다 — 300 마리가 한 점에 겹치지 않고 «포위» 된다. */
  function dioArmyPos(i, n) {
    const B = V.B, bx = B.bounds, S = GS.S;
    const cam = (B && B.cam) ? B.cam : { x: bx.x + bx.w * .5, y: bx.y + bx.h * .5 };
    const z = (typeof camZoomOf === 'function') ? camZoomOf(B) : 1;
    const hw = GS.W / z * .5 + 30, hh = GS.H / z * .5 + 30;
    const per = Math.max(1, Math.ceil(n / 4));
    const side = Math.min(3, Math.floor(i / per));
    const q = ((i % per) + .35 + Math.random() * .3) / per;   /* 0~1 사이 고른 간격 */
    let x, y;
    if (side === 0) { x = cam.x - hw + q * hw * 2; y = cam.y - hh; }
    else if (side === 1) { x = cam.x + hw; y = cam.y - hh + q * hh * 2; }
    else if (side === 2) { x = cam.x + hw - q * hw * 2; y = cam.y + hh; }
    else { x = cam.x - hw; y = cam.y + hh - q * hh * 2; }
    const m = 18 * S;
    return {
      x: clamp(x + rnd(-10, 10) * S, bx.x + m, bx.x + bx.w - m),
      y: clamp(y + rnd(-10, 10) * S, bx.y + m, bx.y + bx.h - m)
    };
  }
  function dioSummonArmy() {
    const d = V && V.dio;
    if (!d || V.over) return 0;
    const left0 = Math.max(0, (d.tot | 0) - (d.spawned | 0));
    if (!left0) return 0;
    const B = V.B, S = GS.S;
    let made = 0;
    while (true) {
      const k = dioNextKind(d);
      if (!k) break;
      const pos = dioArmyPos(made, left0);
      const f = makeFoe(k, pos.x, pos.y, true);
      f.dioMin = 1;
      f.dioPh = d.ph;
      /* 세우자마자 «나타나는» 연출 — 300 개를 다 그리면 무거우므로 반짝임만 */
      f.spawnT = Math.max(f.spawnT, .22);
      d.spawned++;
      made++;
    }
    if (made) {
      /* 한 번에 나왔다는 것이 한눈에 보이게 — 발밑에서 퍼지는 고리 하나 */
      addFx(B, { t: 'shockwave', x: d.b.x, y: d.b.y + d.b.r * .5, r: d.b.r * 7, life: .55, dur: .55, color: d.ph === 2 ? '#c48bff' : '#d8cbb4' });
      B.shake = Math.max(B.shake, 8 * S);
      updateHud();
    }
    return made;
  }

  /* 이번 페이즈에 아직 살아 있는(안 잡힌) 소환수 */
  function dioLeft() {
    const d = V && V.dio;
    return d ? Math.max(0, (d.tot | 0) - (d.killed | 0)) : 0;
  }
  /* DIO 의 «지금 화면 위치» — 탑 위·도망 중에는 dz 만큼 떠 있다 */
  function dioVisY(f) { return f.y - (f.dz || 0); }

  /* 🏛 탑 위의 DIO 는 «못 박힌» 자리에서 1px 도 움직이지 않는다 (#11370)
     ------------------------------------------------------------
     예전에는 상승·페이즈 1·2 에서 vx·vy 만 0 으로 두었는데, 그 뒤에 도는
     물리(공끼리 부딪혀 밀어내기 · 넉백 pushBall)가 위치를 조금씩 밀어
     DIO 가 탑에서 미끄러져 내려왔다. 이제 프레임 끝에 자리·속도·경직·끌림을
     통째로 되돌려 놓는다 — 어떤 공격·충돌·스킬을 맞아도 제자리다. */
  function dioPin() {
    const d = V && V.dio;
    if (!d || !d.b || V.over) return;
    if (d.cut || d.ph === 5) return;          /* 🎬 도망 컷신 — 지상으로 달려나간다 (#11436) */
    if (d.ph > 3) return;                     /* 지상전(4)은 걸어다니며 싸운다 */
    const b = d.b;
    if (d.hx != null) b.x = d.hx;
    if (d.hy != null) b.y = d.hy;
    b.vx = 0; b.vy = 0;
    b.knockT = 0; b.knockSpd = 0; b.kickFly = 0; b.slamDampT = 0;
    b.stun = 0; b.slowT = 0; b.freezeT = 0; b.shockT = 0;
    b.dash = null; b.orbit = null; b.charge = null;
    if (b.move) { b.move.x = 0; b.move.y = 0; }
  }

  /* 30웨이브가 시작되며 DIO 가 나올 때 — 탑 연출을 처음부터 세운다 */
  function dioBegin(B, b) {
    if (!V || !b) return null;
    const S = GS.S, bx = B.bounds;
    /* 아레나 «가운데» 에 서고, 탑이 솟을 자리를 위로 남긴다 */
    b.x = bx.x + bx.w * .5;
    b.y = bx.y + bx.h * DIO.groundY;
    b.vx = 0; b.vy = 0; b.dz = 0;
    b.isDio = 1; b.dioGuard = 1;
    b.hp = b.maxHp;
    const d = {
      b: b, ph: 0, phT: 0, dz: 0, rise: 0, desc: 0, esc: 0,
      /* 🏛 탑 위의 «못 박힌 자리» (#11370) — 상승·페이즈 1·2·하강·도망 동안
         DIO 는 이 좌표에서 1px 도 움직이지 않는다 */
      hx: b.x, hy: b.y,
      q: [], qi: 0, tot: 0, spawned: 0, killed: 0, spawnAcc: 0,
      act: null, gap: 0, beams: false, beamAcc: 0, beamAng: 0,
      cd: { eye: 2.6, freeze: 5.2, knife: 1.8, dash: 3.4 },
      tgt: null, quote: 0, ghost: false
    };
    V.dio = d;
    /* 발밑에서 탑이 솟기 시작하는 순간 */
    const gy = b.y + b.r * .5;
    addFx(B, { t: 'shockwave', x: b.x, y: gy, r: b.r * 3.6, life: .7, dur: .7, color: '#d8cbb4' });
    addFx(B, { t: 'ring', x: b.x, y: gy, r: b.r * .35, r2: b.r * 3.2, life: .7, dur: .7, color: '#ffe38a', w: 5 * S });
    sparks(B, b.x, gy, 26, '#e6d6b4', 2);
    B.shake = Math.max(B.shake, 14 * S);
    B.flash = Math.max(B.flash, .18); B.flashColor = '#ffa42a';
    SFX.play('slam');
    return d;
  }

  /* 페이즈를 옮긴다 — 1 · 2 · 3(탑 하강) · 5(도망) */
  function dioPhase(n) {
    const d = V && V.dio;
    if (!d) return;
    const B = V.B, b = d.b, S = GS.S;
    const bx = B.bounds;
    /* 막 잡은 페이즈가 «덜 잡혔는데» 넘어가지 않도록 — 남은 수를 다시 센다 */
    d.ph = n; d.phT = 0; d.act = null; d.beams = false; d.gap = 0; d.spawnAcc = 0;
    if (n === 1) {
      d.q = armyQueue(DIO1); d.qi = 0;
      d.tot = armyTotal(DIO1); d.spawned = 0; d.killed = 0; d.spawnAcc = 7;
      b.dioGuard = 1;
      UI.banner('1차 군단 300!', 1900);
      SFX.play('bdstart');
      addFx(B, { t: 'ring', x: b.x, y: dioVisY(b), r: b.r * .5, r2: b.r * 2.6, life: .5, dur: .5, color: '#ffd76a', w: 3.4 * S });
      dioSummonArmy();                 /* 🏛 300 마리를 «한 번에» (#11370) */
      return;
    }
    if (n === 2) {
      d.q = armyQueue(DIO2); d.qi = 0;
      d.tot = armyTotal(DIO2); d.spawned = 0; d.killed = 0; d.spawnAcc = 7;
      b.dioGuard = 1;
      UI.banner('2차 군단 90!', 1900);
      SFX.play('bdstart');
      addFx(B, { t: 'ring', x: b.x, y: dioVisY(b), r: b.r * .5, r2: b.r * 3, life: .55, dur: .55, color: '#c48bff', w: 4 * S });
      sparks(B, b.x, dioVisY(b), 24, '#c9a6ff', 1.8);
      B.shake = Math.max(B.shake, 10 * S);
      dioSummonArmy();                 /* 🏛 90 마리를 «한 번에» (#11370) */
      return;
    }
    if (n === 3) {
      /* 90 을 다 잡았다 — 탑이 내려가고 DIO «앞에» 타커스 · 브루포드가 선다 */
      d.desc = 0;
      UI.banner('DIO 가 내려온다!', 1800);
      SFX.play('bdfin');
      B.flash = Math.max(B.flash, .22); B.flashColor = '#ffa42a';
      B.shake = Math.max(B.shake, 12 * S);
      const me = V.party[0] || b;
      const ang = Math.atan2(me.y - b.y, me.x - b.x) || Math.PI / 2;
      const ax = Math.cos(ang), ay = Math.sin(ang);
      const px = -Math.sin(ang), py = Math.cos(ang);
      const put = function (kind, off) {
        const x = clamp(b.x + ax * 250 * S + px * off * S, bx.x + 40 * S, bx.x + bx.w - 40 * S);
        const y = clamp(b.y + ay * 250 * S + py * off * S, bx.y + 40 * S, bx.y + bx.h - 40 * S);
        const f = makeFoe(kind, x, y, true);
        f.dioGuard = 0;
        addFx(B, { t: 'poof', x: x, y: y, r: f.r * 2, life: .34, dur: .34, color: '#c9a6ff' });
        addFx(B, { t: 'ring', x: x, y: y, r: f.r * .5, r2: f.r * 2.2, life: .36, dur: .36, color: f.char.color, w: 2.6 * S });
        sparks(B, x, y, 16, f.char.color, 1.6);
        return f;
      };
      put('tarkus', -120);
      put('bruford', 120);
      V.boss = b;              /* 중간보스가 보스 바를 가져가지 않게 — 다시 DIO */
      if (B.nums.length < 18) B.nums.push({ x: b.x, y: dioVisY(b) - b.r - 24 * S, vx: 0, vy: -30, life: 1.3, max: 1.3, text: '타커스 · 브루포드 참전!', color: '#ffd27a', size: 13 });
      return;
    }
    if (n === 5) {
      /* 🎬 「다음에 보자! WRYYYY!」 도망 컷신 (#11424 · #11436)
         - 탑은 «없다» — 높이(dz)를 0 으로 되돌리고 탑을 그리지 않는다.
         - 전투를 멈추고(컷신) 지상에서 달려 도망간다. 카메라·대사는 컷신 몫. */
      d.ph = 5; d.esc = 0; d.cutT = 0; d.cut = 1; d.quote = 0; d.beams = false;
      d.act = null; d.dashed = 0; d.dir = 0; d.dashSpd = 0; d.tar = []; d.dustAcc = 0;
      d.anchorX = b.x; d.anchorY = b.y;
      d.dz = 0; d.rise = 0; d.desc = 1;
      b.hp = 1; b.invulnT = 1e6; b.dioGuard = 1; b.dmg = 0;
      b.vx = 0; b.vy = 0; b.dz = 0;
      /* 못 박힌 자리(탑 밑동 = 지상)에서 출발한다 — 화면 위로 떠 있지 않다 */
      if (d.hx != null) b.x = d.hx;
      if (d.hy != null) b.y = d.hy;
      V.boss = b;
      V.clearT = 0;                 /* «WAVE CLEAR» 가 겹쳐 뜨지 않게 */
      /* 떠 있던 숫자·파편도 걸어 두고 — 컷신 화면을 깨끗하게 */
      B.nums.length = 0;
      try { document.body.classList.add('dio-esc-cine'); } catch (e) {}
      B.flash = Math.max(B.flash, .30); B.flashColor = '#ffe38a';
      B.shake = Math.max(B.shake, 16 * S);
      B.hitStop = Math.max(B.hitStop, .10);
      SFX.play('bdfin');
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .4, r2: b.r * 3.2, life: .55, dur: .55, color: '#ffd76a', w: 5 * S });
      sparks(B, b.x, b.y, 24, '#ffe38a', 2);
    }
  }

  /* 매 프레임 — 방장만 */
  function dioTick(B, dt) {
    const d = V && V.dio;
    if (!d || V.over) return;          /* 끝난 판 — 소환도 패턴도 더 돌리지 않는다 */
    const b = d.b;
    if (!b) { V.dio = null; return; }
    d.phT += dt;
    const S = GS.S;
    /* ① 탑이 솟아오른다 */
    if (d.ph === 0) {
      d.rise = Math.min(1, d.rise + dt / DIO.riseDur);
      const e = 1 - Math.pow(1 - d.rise, 3.1);        /* 빠르게 솟았다가 부드럽게 */
      d.dz = DIO.riseH * S * e;
      b.dz = d.dz;
      b.invulnT = 1e6; b.dioGuard = 1;
      b.vx = 0; b.vy = 0;
      if (d.rise > .18 && !d.dust) {
        d.dust = 1;
        B.shake = Math.max(B.shake, 10 * S);
        addFx(B, { t: 'shockwave', x: b.x, y: b.y + b.r * .5, r: b.r * 4.2, life: .5, dur: .5, color: '#cfc0a6' });
        sparks(B, b.x, b.y + b.r * .4, 18, '#d8c9ad', 1.7);
      }
      if (d.rise >= 1) dioPhase(1);
      return;
    }
    /* ② ③ 탑 위 — 완전 무적 · 제자리 · 군단 소환 */
    if (d.ph === 1 || d.ph === 2) {
      b.invulnT = 1e6; b.dioGuard = 1;
      b.vx = 0; b.vy = 0;
      b.dz = DIO.riseH * S;
      d.dz = b.dz;
      dioSpawnTick(B, dt);
      if (d.tot > 0 && d.tot - d.killed <= 0) {
        if (d.ph === 1) dioPhase(2);
        else dioPhase(3);
      }
      return;
    }
    /* ④ 탑이 내려온다 → 지상전 */
    if (d.ph === 3) {
      b.invulnT = 1e6; b.dioGuard = 1;
      d.desc = Math.min(1, d.desc + dt / DIO.fallDur);
      const e = Math.pow(d.desc, 1.9);
      d.dz = DIO.riseH * S * (1 - e);
      b.dz = d.dz;
      b.vx = 0; b.vy = 0;
      if (d.desc >= 1 && !d.landed) {
        d.landed = 1;
        b.dz = 0; d.dz = 0;
        b.dioGuard = 0; b.invulnT = 0;
        d.ph = 4; d.phT = 0; d.gap = 1.0;
        B.shake = Math.max(B.shake, 20 * S);
        B.hitStop = Math.max(B.hitStop, .07);
        addFx(B, { t: 'shockwave', x: b.x, y: b.y + b.r * .5, r: b.r * 4.4, life: .6, dur: .6, color: '#ffb03a' });
        addFx(B, { t: 'slam', x: b.x, y: b.y + b.r * .3, r: b.r * .5, life: .55, dur: .55, color: '#ffd27a' });
        sparks(B, b.x, b.y + b.r * .4, 30, '#ffd27a', 2.2);
        SFX.play('slam');
      }
      return;
    }
    /* ⑤ 지상전 — 네 가지 기술 */
    if (d.ph === 4) {
      b.dioGuard = 0;
      dioBeamTick(B, dt);
      dioPattern(B, b, dt);
      return;
    }
    /* ⑥ 도망 — 하늘로 */
    if (d.ph === 5) dioEscapeTick(B, dt);
  }

  /* 예약된 군단을 «필드 상한» 안에서 계속 보충한다 */
  function dioSpawnTick(B, dt) {
    const d = V.dio;
    if (!d || V.over) return;
    let left = (d.tot | 0) - (d.spawned | 0);
    if (left <= 0) return;
    const cap = Math.min(foeCap(), DIO.armyCap);
    d.spawnAcc += dt * DIO.spawnRate;
    let guard = 0;
    while (d.spawnAcc >= 1 && guard++ < 14) {
      if (left <= 0) break;
      if (foeCount() >= cap) { d.spawnAcc = 0; break; }
      const k = dioNextKind(d);
      if (!k) break;
      d.spawnAcc -= 1;
      const pos = spawnPos();
      const f = makeFoe(k, pos.x, pos.y, true);
      f.dioMin = 1;
      f.dioPh = d.ph;
      d.spawned++;
      left--;
    }
  }

  /* ============================================================
     🦇 DIO 의 네 가지 기술 (#11281 ⑤ · #11294)
     ------------------------------------------------------------
     쿨은 «맞아서 경직된 동안에도» 돈다 (브루포드·타커스와 같은 방식).
     동작은 d.act 하나로 굴리고, 그림은 d.act 만 보고 그린다 —
     그래서 손님 화면도 같은 예고선·빔·돌진을 그린다.
     ============================================================ */
  function dioPattern(B, b, dt) {
    const d = V.dio;
    if (!d || d.ph !== 4) return;
    const S = GS.S;
    if (!b || b.dead) return;
    if (d.act) { dioAct(B, dt, d); return; }
    for (const k in d.cd) d.cd[k] = Math.max(0, d.cd[k] - dt);
    if (d.gap > 0) { d.gap = Math.max(0, d.gap - dt); return; }
    const n = partyNearest(b);
    if (!n.p) return;
    const ready = [];
    if (d.cd.dash <= 0 && n.d < DIOATK.dash.reach * S && n.d > 120 * S) ready.push('dash');
    if (d.cd.eye <= 0) ready.push('eye');
    if (d.cd.freeze <= 0 && n.d < DIOATK.freeze.r * S * 1.2) ready.push('freeze');
    if (d.cd.knife <= 0) ready.push('knife');
    if (!ready.length) return;
    const k = ready[(Math.random() * ready.length) | 0];
    const ang = Math.atan2(n.p.y - b.y, n.p.x - b.x);
    d.act = {
      k: k, t: 0, ang: ang, fired: false, n: 0, next: 0, hits: 0,
      tx: n.p.x, ty: n.p.y, tgt: null
    };
    d.cd[k] = DIOATK[k].cd + rnd(-.9, 1.6);
    b.face = ang; b.vx = 0; b.vy = 0;
    if (k === 'dash' || k === 'freeze') SFX.play('whiff');
    else if (k === 'eye') SFX.play('zap');
    else SFX.play('whiff');
    if (B.nums.length < 16) {
      const nm = k === 'eye' ? '공열안자경' : k === 'freeze' ? '기화냉동법' : k === 'knife' ? '칼 던지기!' : '돌진! — 무다무다';
      B.nums.push({ x: b.x, y: dioVisY(b) - b.r - 26 * S, vx: 0, vy: -40, life: .85, max: .85, text: nm, color: k === 'freeze' ? '#9fe0ff' : k === 'knife' ? '#dfe9ff' : '#ffd27a', size: 12 });
    }
  }

  function dioAct(B, dt, d) {
    const b = d.b, S = GS.S, A = d.act;
    A.t += dt;
    const C = DIOATK[A.k] || DIOATK.knife;
    /* 👁 공열안자경 — 예고선 → 두 줄 발사 → 서서히 쓸기 */
    if (A.k === 'eye') {
      if (!A.fired && A.t >= C.wind) {
        A.fired = true;
        d.beams = true; d.beamAcc = 0; d.beamAng = A.ang;
        b.castFlash = .3;
        const o = dioEyePos(b, A.ang, 0);
        addFx(B, { t: 'ring', x: o.x, y: o.y, r: b.r * .2, r2: b.r * 1.6, life: .3, dur: .3, color: '#ff2a3f', w: 3 * S });
        sparks(B, o.x, o.y, 14, '#ff5a6a', 1.4);
        B.shake = Math.max(B.shake, 9 * S);
        B.flash = Math.max(B.flash, .09); B.flashColor = '#ff2a3f';
        SFX.play('beam');
      }
      if (A.fired) {
        A.ang += Math.cos(A.t * 2.6) * C.sweep * dt;
        d.beamAng = A.ang;
        b.face = A.ang;
      }
      if (A.t >= C.wind + C.dur) {
        d.beams = false;
        d.act = null; d.gap = DIO.gap;
      }
      return;
    }
    /* ❄ 기화냉동법 — 냉기를 모아 터뜨린다 */
    if (A.k === 'freeze') {
      if (!A.fired && A.t >= C.wind) { A.fired = true; dioFreezeFire(B, d); }
      if (A.t >= C.wind + C.dur + .3) { d.act = null; d.gap = DIO.gap; }
      return;
    }
    /* 🔪 칼 던지기 — 부채꼴로 일곱 자루 */
    if (A.k === 'knife') {
      if (!A.fired && A.t >= C.wind) {
        A.fired = true;
        const n = partyNearest(b);
        if (n.p) A.ang = Math.atan2(n.p.y - b.y, n.p.x - b.x);
        dioKnifeFire(B, d);
      }
      if (A.t >= C.wind + .5) { d.act = null; d.gap = .55; }
      return;
    }
    /* 💨 돌진 → 무다무다 러쉬 (#11294) */
    if (A.k === 'dash') {
      if (!A.fired && A.t >= C.wind) {
        A.fired = true;
        const n = partyNearest(b);
        if (n.p) A.ang = Math.atan2(n.p.y - b.y, n.p.x - b.x);
        b.face = A.ang;
        B.shake = Math.max(B.shake, 8 * S);
        addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .5, r2: b.r * 1.9, life: .3, dur: .3, color: '#ffb95a', w: 3 * S });
        sparks(B, b.x - Math.cos(A.ang) * b.r * .6, b.y - Math.sin(A.ang) * b.r * .6, 14, '#ffd27a', 1.6);
        SFX.play('whiff');
      }
      if (A.fired) {
        const sp = C.spd * S;
        b.x += Math.cos(A.ang) * sp * dt;
        b.y += Math.sin(A.ang) * sp * dt;
        const bx2 = B.bounds, rr = b.r;
        if (b.x - rr < bx2.x) b.x = bx2.x + rr;
        if (b.x + rr > bx2.x + bx2.w) b.x = bx2.x + bx2.w - rr;
        if (b.y - rr < bx2.y) b.y = bx2.y + rr;
        if (b.y + rr > bx2.y + bx2.h) b.y = bx2.y + bx2.h - rr;
        const hit = dioDashHit(B, d);
        if (hit) { dioRushStart(B, d, hit); return; }
        if (A.t >= C.wind + C.dur) {
          d.act = null; d.gap = .6;
          addFx(B, { t: 'poof', x: b.x, y: b.y, r: b.r * 1.4, life: .3, dur: .3, color: '#ffd27a' });
        }
      }
      return;
    }
    /* 👊 무다무다 러쉬 */
    if (A.k === 'rush') { dioRushTick(B, dt, d); return; }
    d.act = null;
  }

  /* 눈 위치 — 조준 방향의 «양옆» 으로 살짝 벌려 두 줄을 만든다 */
  function dioEyePos(b, ang, off) {
    const r = b.r, fy = dioVisY(b);
    const ex = b.x + Math.cos(ang) * r * .44;
    const ey = fy - r * .28 + Math.sin(ang) * r * .44;
    const px = -Math.sin(ang), py = Math.cos(ang);
    const k = off * r * .42;
    return { x: ex + px * k, y: ey + py * k };
  }

  /* 레이저가 벽에 닿는 거리 */
  function dioBeamLen(B, x, y, ang) {
    const bx = B.bounds, dx = Math.cos(ang), dy = Math.sin(ang);
    let L = 2000;
    if (dx > 1e-6) L = Math.min(L, (bx.x + bx.w - x) / dx);
    else if (dx < -1e-6) L = Math.min(L, (bx.x - x) / dx);
    if (dy > 1e-6) L = Math.min(L, (bx.y + bx.h - y) / dy);
    else if (dy < -1e-6) L = Math.min(L, (bx.y - y) / dy);
    return Math.max(20 * GS.S, L);
  }
  /* 두 줄의 양 끝 — 그리기와 판정이 같은 식을 쓴다 */
  function dioBeamSeg(B, d) {
    const b = d.b, ang = (d.act && d.act.k === 'eye') ? d.act.ang : (d.beamAng || 0);
    const out = [];
    for (let i = -1; i <= 1; i += 2) {
      const o = dioEyePos(b, ang, i);
      const L = dioBeamLen(B, o.x, o.y, ang);
      out.push({ x1: o.x, y1: o.y, x2: o.x + Math.cos(ang) * L, y2: o.y + Math.sin(ang) * L });
    }
    return out;
  }
  /* 켜져 있는 동안의 피해 틱 */
  function dioBeamTick(B, dt) {
    const d = V.dio;
    if (!d || !d.beams || !d.act || d.act.k !== 'eye') return;
    if (d.act.t < DIOATK.eye.wind) return;
    const S = GS.S, b = d.b, C = DIOATK.eye;
    const segs = dioBeamSeg(B, d);
    d.beamAcc -= dt;
    if (d.beamAcc > 0) return;
    d.beamAcc = C.tick;
    const dmg = b.dmg * C.dmg;
    let hit = 0;
    for (const p of V.party) {
      if (p.dead) continue;
      let on = false;
      for (const s of segs) {
        if (distToSegment(p.x, p.y, s.x1, s.y1, s.x2, s.y2) <= p.r + C.hw * S) { on = true; break; }
      }
      if (!on) continue;
      p.invulnT = 0;
      hurtParty(B, p, b, C.dmg);
      sparks(B, p.x, p.y, 3, '#ff5a6a', 1.1);
      hit++;
    }
    if (hit) { B.shake = Math.max(B.shake, 2.6 * S); B.hitStop = Math.max(B.hitStop, .012); }
  }

  /* ❄ 기화냉동법 — 반경 안의 모두가 얼음에 갇힌다 */
  function dioFreezeFire(B, d) {
    const b = d.b, S = GS.S, C = DIOATK.freeze;
    const R = C.r * S, fy = b.y + b.r * .4;
    d.freezeT = C.dur + .4;
    d.freezeX = b.x; d.freezeY = fy; d.freezeR = R;
    addFx(B, { t: 'shockwave', x: b.x, y: fy, r: R * 1.15, life: .55, dur: .55, color: '#bfe9ff' });
    addFx(B, { t: 'ring', x: b.x, y: fy, r: b.r * .4, r2: R, life: .5, dur: .5, color: '#9fe0ff', w: 5 * S });
    addFx(B, { t: 'poof', x: b.x, y: fy, r: R * .9, life: .45, dur: .45, color: '#d8f2ff' });
    sparks(B, b.x, fy, 26, '#d8f2ff', 2);
    sparks(B, b.x, fy, 16, '#6fd0ff', 1.7);
    B.shake = Math.max(B.shake, 11 * S);
    B.flash = Math.max(B.flash, .12); B.flashColor = '#bfe9ff';
    SFX.play('icebreak');
    let n = 0;
    for (const p of V.party) {
      if (p.dead) continue;
      if (dist(b.x, fy, p.x, p.y) > R + p.r) continue;
      p.invulnT = 0;
      hurtParty(B, p, b, C.dmg);
      if (p.dead) continue;
      /* 얼음에 갇힌다 — 이동도 공격도 멈춘다 */
      p.stun = Math.max(p.stun || 0, C.stun);
      p.freezeT = Math.max(p.freezeT || 0, C.ice);
      p.vx = 0; p.vy = 0;
      addFx(B, { t: 'ice', x: p.x, y: p.y, r: p.r * 1.1, r2: p.r * 2, life: C.ice, dur: C.ice, color: '#bfe9ff' });
      if (B.nums.length < 18) B.nums.push({ x: p.x, y: p.y - p.r - 10, vx: 0, vy: -50, life: .95, max: .95, text: '빙결!', color: '#9fe0ff', size: 13 });
      n++;
    }
    if (n) B.shake = Math.max(B.shake, 14 * S);
  }

  /* 🔪 칼 던지기 — 은빛 단검 부채꼴 */
  function dioKnifeFire(B, d) {
    const b = d.b, S = GS.S, C = DIOATK.knife, A = d.act;
    if (!V.shots) V.shots = [];
    if (V.shots.length > 56) V.shots.splice(0, V.shots.length - 56);
    for (let i = 0; i < C.n; i++) {
      const a = A.ang + (i - (C.n - 1) / 2) * C.spread;
      V.shots.push({
        k: 'knife',
        x: b.x + Math.cos(a) * b.r * .92, y: dioVisY(b) + Math.sin(a) * b.r * .92,
        vx: Math.cos(a) * C.spd * S, vy: Math.sin(a) * C.spd * S,
        ang: a, t: 0, r: C.r * S, life: C.life, dmg: C.dmg, owner: b, ph: rnd(0, 6.3)
      });
    }
    addFx(B, { t: 'ring', x: b.x + Math.cos(A.ang) * b.r * .7, y: dioVisY(b) + Math.sin(A.ang) * b.r * .7, r: 8 * S, r2: 42 * S, life: .26, dur: .26, color: '#dfe9ff', w: 2.6 * S });
    sparks(B, b.x + Math.cos(A.ang) * b.r * .8, dioVisY(b) + Math.sin(A.ang) * b.r * .8, 10, '#dfe9ff', 1.2);
    SFX.play('shoot');
  }

  /* 돌진이 몸에 닿았나 — 닿은 사람 중 가장 가까운 한 명 */
  function dioDashHit(B, d) {
    const b = d.b;
    for (const p of V.party) {
      if (p.dead) continue;
      const dd = dist(b.x, b.y, p.x, p.y);
      if (dd <= b.r * .86 + p.r + 6 * GS.S) return p;
    }
    return null;
  }

  /* 👊 무다무다 러쉬 시작 — 닿은 순간부터 대상 앞에서 연타 */
  function dioRushStart(B, d, p) {
    const b = d.b, S = GS.S;
    const ang = Math.atan2(p.y - b.y, p.x - b.x);
    d.act = { k: 'rush', t: 0, ang: ang, next: 0, hits: 0, tgt: p, fired: true, tx: p.x, ty: p.y };
    d.tgt = p;
    d.cd.dash = DIOATK.dash.cd + 2.4;      /* 러쉬 뒤에는 더 쉰다 */
    d.gap = 1.5;
    b.face = ang; b.vx = 0; b.vy = 0;
    p.invulnT = 0;
    hurtParty(B, p, b, DIOATK.dash.dmg);
    if (!p.dead) {
      p.stun = Math.max(p.stun || 0, RUSH.lock);
      p.vx = 0; p.vy = 0;
    }
    addFx(B, { t: 'impact', x: p.x, y: p.y, r: p.r * 1.6, life: .3, dur: .3, color: '#ffd27a' });
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r * .5, r2: p.r * 2.6, life: .3, dur: .3, color: '#ffb95a', w: 3 * S });
    sparks(B, p.x, p.y, 14, '#ffd27a', 1.6);
    B.shake = Math.max(B.shake, 16 * S);
    B.hitStop = Math.max(B.hitStop, .06);
    SFX.play('heavy');
    UI.banner('무다무다무다!', 900);
    if (B.nums.length < 18) B.nums.push({ x: p.x, y: p.y - p.r - 22 * S, vx: 0, vy: -30, life: 1.0, max: 1.0, text: '무다무다무다!', color: '#ffd76a', size: 15 });
  }

  /* 👊 무다무다 러쉬 — 고속 연타 → 마지막 한 방에 날아간다 */
  function dioRushTick(B, dt, d) {
    const b = d.b, S = GS.S, A = d.act;
    const p = A.tgt;
    if (!p || p.dead) {
      d.act = null; d.gap = .8; d.tgt = null;
      return;
    }
    A.tx = p.x; A.ty = p.y;
    /* 대상 «바로 앞» 에 붙어 선다 */
    const dx = Math.cos(A.ang), dy = Math.sin(A.ang);
    const near = p.r + b.r * .72;
    b.x = clamp(p.x - dx * near, B.bounds.x + b.r, B.bounds.x + B.bounds.w - b.r);
    b.y = clamp(p.y - dy * near, B.bounds.y + b.r, B.bounds.y + B.bounds.h - b.r);
    b.vx = 0; b.vy = 0;
    b.face = A.ang;
    p.stun = Math.max(p.stun || 0, RUSH.lock);
    if (!p.freezeT) { p.vx = 0; p.vy = 0; }
    A.next -= dt;
    let guard = 0;
    while (A.next <= 0 && A.hits < RUSH.max && guard++ < 4) {
      A.next += RUSH.gap;
      A.hits++;
      p.invulnT = 0;
      hurtParty(B, p, b, RUSH.dmg);
      const aa = A.ang + rnd(-.85, .85);
      addFx(B, { t: 'fist', x: p.x, y: p.y, ang: aa, len: p.r * 1.4 + 26 * S, sr: p.r * .5, step: 2 + (A.hits % 2), fin: 0, hamon: 0, sc: .9, life: .19, dur: .19, color: '#ffe9bc' });
      sparks(B, p.x, p.y, 3, '#ffd27a', .9);
      B.shake = Math.max(B.shake, 3.2 * S);
      if (A.hits % 4 === 0) SFX.play('hit');
      if (A.hits % 3 === 0 && B.nums.length < 18) {
        B.nums.push({ x: p.x + rnd(-14, 14), y: p.y - p.r - rnd(4, 26), vx: rnd(-16, 16), vy: -46, life: .55, max: .55, text: '무다무다무다!', color: '#ffe38a', size: 13 });
      }
      if (p.dead) break;
    }
    if (A.t >= RUSH.dur || A.hits >= RUSH.max || p.dead) {
      /* 마지막 — 정면 강타로 날려 버린다 */
      if (!p.dead) {
        p.invulnT = 0;
        hurtParty(B, p, b, RUSH.fin);
        if (!p.dead) {
          try { pushBall(p, dx, dy, RUSH.knock * S); } catch (e) {}
          p.squash = Math.max(p.squash || 0, .26);
        }
      }
      addFx(B, { t: 'fist', x: p.x, y: p.y, ang: A.ang, len: p.r * 1.8 + 44 * S, sr: p.r * .6, step: 4, fin: 1, hamon: 0, sc: 1.12, life: .3, dur: .3, color: '#ffe9a8' });
      addFx(B, { t: 'impact', x: p.x, y: p.y, r: p.r * 2.2, life: .34, dur: .34, color: '#ffd27a' });
      addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r * .4, r2: p.r * 3.4, life: .34, dur: .34, color: '#ffe38a', w: 4 * S });
      sparks(B, p.x, p.y, 18, '#ffe38a', 2);
      B.shake = Math.max(B.shake, 18 * S);
      B.hitStop = Math.max(B.hitStop, .06);
      UI.banner('무다무다무다!', 700);
      SFX.play('slam');
      d.act = null; d.tgt = null; d.gap = 1.3;
    }
  }

  /* ⑥ 도망 «컷신» — HP 1 이 되면 지상에서 «다음에 보자! WRYYYY!» 를 외치고
     탑 없이(높이 0) 화면 옆으로 달려 사라진다 (#11424 · #11436).
     ------------------------------------------------------------
     ⚠️ 예전에는 d.dz 를 화면 높이만큼 올려 «하늘로 날아가게» 했다.
     그 높이 때문에 DIO 발밑에 탑 기둥이 통째로 다시 그려져
     «탑 위에서 도망간다» 는 버그가 났다(사용자 지적 #11424).
     이제 도망 중에는 dz 가 «언제나 0» 이고, 몸은 «바닥을 따라 가로로» 움직인다. */
  function dioEscapeTick(B, dt) {
    const d = V.dio;
    if (!d || !d.b || V.over) return;
    const b = d.b, S = GS.S, bx = B.bounds;
    d.cutT = (d.cutT || 0) + dt;
    d.esc = Math.min(1, d.cutT / DIO.escapeDur);
    const p = d.esc;
    /* 지상 고정 — 어떤 경우에도 탑 높이는 0 (#11424) */
    b.hp = 1; b.invulnT = 1e6; b.dioGuard = 1;
    b.vx = 0; b.vy = 0;
    b.dz = 0; d.dz = 0;

    const tDash = DIO.escDash * DIO.escapeDur;

    /* ① 지상에 서서 외치는 구간 */
    if (!d.dashed) {
      b.y = (d.hy != null ? d.hy : b.y) + Math.sin(d.cutT * 2.2) * 1.1 * S;
      if (Math.random() < .35) {
        sparks(B, b.x + rnd(-b.r, b.r) * .6, b.y + rnd(-b.r * .2, b.r * .6), 2, '#ffd76a', 1.05);
      }
    }

    /* ② 발로 땅을 박차고 «지상 질주» — 탑도 없고 높이도 없다 */
    if (!d.dashed && d.cutT >= tDash) {
      d.dashed = 1;
      d.tar = [];
      d.anchorX = b.x; d.anchorY = b.y;      /* 집중선·ゴゴゴ·말풍선의 «화면 기준점» */
      /* 플레이어들 «반대쪽» 으로 달아난다 — 쫓기지 않고 도망가는 모습 */
      let sx = 0, n = 0;
      for (const m of V.party) { if (!m.dead) { sx += m.x; n++; } }
      const px = n ? sx / n : b.x;
      d.dir = (px >= b.x) ? -1 : 1;
      /* 카메라는 «이 자리에 고정» — 그 위로 DIO 가 화면을 가로질러 달려 나간다.
         출발 순간 카메라를 «달리는 쪽 반대편» 으로 한 번 밀어(만화식 각도 전환),
         화면의 80% 를 가로질러 달려 나가는 것이 보이게 한다. */
      const zNow = (B.camZ > 0) ? B.camZ : DIO.escCamZ;
      if (B.cam && B.cam.x != null) {
        const want = b.x + d.dir * (GS.W * .30) / zNow;
        const ww2 = bx.ww || GS.W, half2 = (GS.W / zNow) / 2;
        B.cam.x = clamp(want, Math.min(ww2 / 2, half2), Math.max(ww2 / 2, ww2 - half2));
      }
      /* 속도는 «화면 밖으로 완전히 빠져나가는 데까지의 거리» 로 잡는다 (화면 크기 무관) */
      const z0 = DIO.escCamOut;                       /* 물러난 뒤의 배율로 거리를 잰다 */
      const camX = (B.cam && B.cam.x != null) ? B.cam.x : b.x;
      const dr = b.r * z0;
      const offWorld = camX + ((d.dir > 0 ? 1 : -1) * (GS.W / 2 + dr + 26 * S)) / z0;
      const dist = Math.max(b.r * 2.2, Math.abs(offWorld - b.x));
      const win = Math.max(.36, ((DIO.escOut * DIO.escapeDur) - tDash) * .85);
      d.dashSpd = dist / win;
      B.shake = Math.max(B.shake, 15 * S);
      B.hitStop = Math.max(B.hitStop, .06);
      B.flash = Math.max(B.flash, .20); B.flashColor = '#ffe9b0';
      SFX.play('slam');
      /* 박차는 순간 — 발밑 먼지·바닥 충격 */
      addFx(B, { t: 'shockwave', x: b.x, y: b.y + b.r * .52, r: b.r * 3.4, life: .5, dur: .5, color: '#d8cbb4' });
      addFx(B, { t: 'poof', x: b.x, y: b.y + b.r * .42, r: b.r * 1.5, life: .48, dur: .48, color: '#cfc0a6' });
      sparks(B, b.x - d.dir * b.r * .3, b.y + b.r * .45, 20, '#e6d6b4', 1.9);
    }

    /* ③ 달리는 동안 — 몸은 «바닥 높이 그대로» 가로로 */
    if (d.dashed) {
      const k = clamp((d.cutT - tDash) / .11, 0, 1);       /* 출발 가속 */
      b.x += d.dir * d.dashSpd * k * dt;
      b.y = (d.hy != null ? d.hy : b.y) + Math.sin(d.cutT * 36) * 1.7 * S;
      d.tar.push({ x: b.x, y: b.y, t: d.cutT });
      if (d.tar.length > 30) d.tar.shift();
      d.dustAcc = (d.dustAcc || 0) + dt;
      if (d.dustAcc >= .04) {
        d.dustAcc = 0;
        const fx = b.x - d.dir * b.r * .45;
        addFx(B, { t: 'poof', x: fx + rnd(-4, 4) * S, y: b.y + b.r * (.42 + rnd(0, .16)),
          r: b.r * (.34 + Math.random() * .42), life: .34, dur: .34, color: '#cbbda4' });
        sparks(B, fx, b.y + b.r * .5, 3, '#e2d4b8', 1.15);
      }
    }

    /* ④ 다 달아났다 — 컷신 막을 걷고 30웨이브 클리어 */
    if (p >= 1) dioEscapeDone(B);
  }

  /* 컷신 막 — 클리어 결과로 넘긴다 */
  function dioEscapeDone(B) {
    const d = V && V.dio;
    if (!d || V.over) return;
    const b = d.b;
    try { document.body.classList.remove('dio-esc-cine'); } catch (e) {}
    d.cut = 0;
    if (b) {
      addFx(B, { t: 'poof', x: b.x, y: b.y, r: b.r * 2, life: .5, dur: .5, color: '#ffb95a' });
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .4, r2: b.r * 3, life: .45, dur: .45, color: '#ffe38a', w: 4 * GS.S });
      b.x = clamp(b.x, V.B.bounds.x + b.r, V.B.bounds.x + V.B.bounds.w - b.r);
      b.dead = true; b.hp = 0; b.koT = 0; b.dz = 0;
    }
    dioArmyClear(B);
    V.boss = null; V.finalBoss = null;
    V.waveSpawned = V.waveTotal;        /* 남은 스폰 없음 — 바로 클리어 */
    V.dio = null;
    stageClear();
  }

  /* 🎥 컷신 카메라 — DIO 를 화면 가운데에 «가깝게» 잡는다 (탑·전투 화면이 아니라 인물 중심).
     달리기 시작하면 카메라를 «그 자리에 고정» 한다 — 그래야 DIO 가 화면을 가로질러
     달려 나가는 것이 보인다 (따라가면 영원히 제자리에 있는 것처럼 보인다). */
  function dioCutCam(B, dt) {
    const d = V && V.dio;
    if (!d || !d.b) return;
    const b = d.b, bx = B.bounds || {};
    const W = GS.W, H = GS.H, ww = bx.ww || W, wh = bx.wh || H;
    /* 외치는 동안은 클로즈업(1.18) → 달리기 시작하면 «뒤로 물러난다»(.70).
       카메라는 그 자리에 고정되므로, 물러나는 만큼 DIO 가 화면 안에 더 오래 보인다. */
    const zWant = d.dashed ? DIO.escCamOut : DIO.escCamZ;
    if (!(B.camZ > 0)) B.camZ = zWant;
    else B.camZ += (zWant - B.camZ) * Math.min(1, dt * (d.dashed ? 6.5 : 4.5));
    if (d.dashed) return;                  /* 질주 중 — 잡아 둔 카메라 그대로 */
    const z = B.camZ > 0 ? B.camZ : 1;
    const vx = W / z, vy = H / z;
    const tx = clamp(b.x, Math.min(ww / 2, vx / 2), Math.max(ww / 2, ww - vx / 2));
    const ty = clamp(b.y - b.r * .1, Math.min(wh / 2, vy / 2), Math.max(wh / 2, wh - vy / 2));
    if (!B.cam) B.cam = { x: tx, y: ty };
    else {
      const k = Math.min(1, dt * 7);
      B.cam.x += (tx - B.cam.x) * k;
      B.cam.y += (ty - B.cam.y) * k;
    }
  }
  /* 도망칠 때 남은 졸개(타커스·브루포드 포함)도 함께 걷힌다 */
  function dioArmyClear(B) {
    if (!V) return;
    for (const f of V.foes) {
      if (f.dead) continue;
      f.dead = true; f.hp = 0; f.koT = 0;
      f.dot = null; f.bleed = null; f.vsBind = null;
      V.kills++;
      addFx(B, { t: 'poof', x: f.x, y: f.y - (f.dz || 0), r: f.r * 2, life: .32, dur: .32, color: '#c9a6ff' });
    }
  }

  /* ---------------- 적 AI ---------------- */
  /* 중간보스·최종보스의 «한 방» — 가까이 있으면 바닥을 내리쳐 주변을 날린다.
     보통 적은 쓰지 않는다 (elite/midboss/final 만).
     브루포드·타커스는 자기 고유 패턴을 쓴다 (#11172 · #11194). */
  function foeSpecial(B, b, dt) {
    if (!b.elite && !b.midboss && !b.final) return;
    if (b.kind === 'bruford') { brufordPattern(B, b, dt); return; }
    if (b.kind === 'tarkus') { tarkusPattern(B, b, dt); return; }
    /* 🏛 최종보스 DIO — 탑 3페이즈를 지나 지상전에서만 네 가지 기술 (#11281 · #11294) */
    if (b.kind === 'diofinal') { if (V.dio && V.dio.ph === 4) dioPattern(B, b, dt); return; }
    const S = GS.S;
    if (b.bossAtkCd == null) b.bossAtkCd = b.final ? 2.6 : b.midboss ? 3.4 : 4.6;
    b.bossAtkCd -= dt;
    if (b.bossAtkCd > 0 || b.dead) return;
    /* #10979 — 거대해진 보스는 «몸이 커진 만큼» 기술 반경도 넓혀야 닿는다.
       (몸 반지름 + 내 반지름보다 작으면 붙어 있어도 한 방이 빗나간다) */
    const rad = Math.max((b.final ? 210 : b.midboss ? 180 : 140) * S, b.r * 1.5);
    let near = null, bd = Infinity;
    for (const p of V.party) {
      if (p.dead) continue;
      const d = dist(b.x, b.y, p.x, p.y);
      if (d < bd) { bd = d; near = p; }
    }
    if (!near || bd > rad * 2.4) return;            /* 너무 멀면 아낀다 */
    b.bossAtkCd = b.final ? 2.6 : b.midboss ? 3.4 : 4.6;
    b.castFlash = .3;
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: rad, life: .42, dur: .42,
      color: b.final ? '#ffa42a' : '#8fd8ff', w: 5 * S });
    addFx(B, { t: 'poof', x: b.x, y: b.y, r: rad * .9, life: .34, dur: .34, color: b.final ? '#ffb95a' : '#bfeaff' });
    sparks(B, b.x, b.y, b.final ? 30 : 16, b.final ? '#ffa42a' : '#8fd8ff', 1.8);
    B.shake = Math.max(B.shake, (b.final ? 14 : 9) * S);
    SFX.play(b.final ? 'bdfin' : 'slam');
    for (const p of V.party) {
      if (p.dead) continue;
      if (dist(b.x, b.y, p.x, p.y) > rad + p.r) continue;
      p.invulnT = 0;
      hurtParty(B, p, b);
    }
  }

  /* 👅 아담스 — 긴 혀를 뻗는 동안 true (그동안 서서 후려친다) */
  function tongueTick(B, b, best, d, dt) {
    const S = GS.S;
    b.tongCd = Math.max(0, b.tongCd - dt);
    if (b.tongT > 0) {
      const before = TONGUE.all - b.tongT;
      b.tongT = Math.max(0, b.tongT - dt);
      const el = TONGUE.all - b.tongT;
      const hitAt = TONGUE.wind + TONGUE.out * .86;      /* 혀가 끝까지 뻗는 순간 */
      if (!b.tongHit && before < hitAt && el >= hitAt) { b.tongHit = true; tongueHit(B, b); }
      return true;
    }
    if (!best || b.tongCd > 0) return false;
    if (d > b.r + TONGUE.range * S) return false;
    b.tongAng = Math.atan2(best.y - b.y, best.x - b.x);
    b.face = b.tongAng;
    b.tongT = TONGUE.all; b.tongHit = false;
    b.tongCd = TONGUE.cd + rnd(-.3, .5);
    try { SFX.play('hiss'); } catch (e) {}
    return true;
  }
  /* 혀 길이 — 입에서 뻗는 최대 거리 */
  function tongueLen(b) { return b.r * .55 + TONGUE.range * GS.S * .92; }
  function tongueHit(B, b) {
    const S = GS.S;
    const mx = b.x + Math.cos(b.tongAng) * b.r * .5;
    const my = b.y + Math.sin(b.tongAng) * b.r * .3;
    const L = tongueLen(b);
    const ex = mx + Math.cos(b.tongAng) * L, ey = my + Math.sin(b.tongAng) * L;
    let n = 0;
    for (const p of V.party) {
      if (p.dead) continue;
      if (distToSegment(p.x, p.y, mx, my, ex, ey) > p.r + TONGUE.w * S) continue;
      hurtParty(B, p, b, TONGUE.dmg);
      n++;
    }
    if (n) {
      B.shake = Math.max(B.shake, 4 * S);
      addFx(B, { t: 'ring', x: ex, y: ey, r: 4 * S, r2: 26 * S, life: .24, dur: .24, color: '#ff8ae0', w: 3 * S });
    }
  }

  /* 💚 왕첸 — 주변의 깎인 같은 편을 모아 채운다 (시전 중이면 true) */
  function foeHealTick(B, b, dt) {
    const S = GS.S;
    b.healCd = Math.max(0, b.healCd - dt);
    if (b.healT > 0) {
      b.healT = Math.max(0, b.healT - dt);
      if (b.healT <= 0) healBurst(B, b);
      return true;
    }
    if (b.healCd > 0) return false;
    const R = HEAL.range * S;
    let need = false;
    for (const o of V.foes) {
      if (o.dead || o.hp >= o.maxHp - 1) continue;
      if (dist(b.x, b.y, o.x, o.y) > R) continue;
      need = true; break;
    }
    if (!need) return false;
    b.healT = HEAL.cast;
    b.healCd = HEAL.cd + rnd(-.8, 1.2);
    try { SFX.play('heal'); } catch (e) {}
    return true;
  }
  function healBurst(B, b) {
    const S = GS.S, R = HEAL.range * S;
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: R, life: .46, dur: .46, color: '#6ef7a8', w: 4.5 * S });
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: R * .72, life: .34, dur: .34, color: '#c48bff', w: 3 * S });
    let n = 0;
    for (const o of V.foes) {
      if (o.dead || o.hp >= o.maxHp - 1) continue;
      if (dist(b.x, b.y, o.x, o.y) > R) continue;
      const amt = Math.max(HEAL.min, Math.round(o.maxHp * HEAL.pct));
      o.hp = Math.min(o.maxHp, o.hp + amt);
      n++;
      if (B.nums.length < 20) {
        B.nums.push({ x: o.x, y: o.y - o.r - 10, vx: 0, vy: -44, life: .85, max: .85,
          text: '+' + amt, color: '#7bf5a0', size: 13 });
      }
    }
    if (n) B.shake = Math.max(B.shake, 2 * S);
  }

  /* 🔪 잭 — 예고 뒤 메스 세 자루를 부채꼴로 던진다 */
  function knifeTick(B, b, best, d, dt) {
    const S = GS.S;
    b.knCd = Math.max(0, b.knCd - dt);
    if (b.knWind > 0) {
      b.knWind -= dt;
      if (best) { b.knAng = Math.atan2(best.y - b.y, best.x - b.x); b.face = b.knAng; }
      if (b.knWind <= 0) throwShots(B, b, 'knife', KNIFE);
      return true;
    }
    if (!best || b.knCd > 0) return false;
    if (d > KNIFE.range * S) return false;
    b.knAng = Math.atan2(best.y - b.y, best.x - b.x);
    b.face = b.knAng;
    b.knWind = KNIFE.wind;
    b.knCd = KNIFE.cd + rnd(-.3, .6);
    try { SFX.play('whiff'); } catch (e) {}
    return true;
  }

  /* 🐍 두비 — 꿈틀거리며 쫓아오는 독사 두 마리 */
  function snakeTick(B, b, best, d, dt) {
    const S = GS.S;
    b.snCd = Math.max(0, b.snCd - dt);
    if (b.snWind > 0) {
      b.snWind -= dt;
      if (best) { b.knAng = Math.atan2(best.y - b.y, best.x - b.x); b.face = b.knAng; }
      if (b.snWind <= 0) throwShots(B, b, 'snake', SNAKE);
      return true;
    }
    if (!best || b.snCd > 0) return false;
    if (d > SNAKE.range * S) return false;
    b.knAng = Math.atan2(best.y - b.y, best.x - b.x);
    b.face = b.knAng;
    b.snWind = SNAKE.wind;
    b.snCd = SNAKE.cd + rnd(-.5, .8);
    try { SFX.play('hiss'); } catch (e) {}
    return true;
  }

  /* 날아가는 것 — 칼·뱀을 한 배열(V.shots)에 담아 같이 굴린다 */
  function throwShots(B, b, kind, C) {
    const S = GS.S;
    if (!V.shots) V.shots = [];
    if (V.shots.length > 48) V.shots.splice(0, V.shots.length - 48);
    for (let i = 0; i < C.n; i++) {
      const a = b.knAng + (i - (C.n - 1) / 2) * C.spread;
      V.shots.push({
        k: kind,
        x: b.x + Math.cos(a) * b.r * 1.02, y: b.y + Math.sin(a) * b.r * 1.02,
        vx: Math.cos(a) * C.spd * S, vy: Math.sin(a) * C.spd * S,
        ang: a, t: 0, r: (kind === 'snake' ? SNAKE.w * 1.6 : 8) * S, owner: b, ph: rnd(0, 6.3)
      });
    }
    try { SFX.play(kind === 'snake' ? 'hiss' : 'shoot'); } catch (e) {}
  }

  /* 방장 몫 — 날아가는 칼·뱀의 이동과 피해 판정 */
  function shotUpdate(B, dt) {
    const S = GS.S, bx = B.bounds;
    const list = V.shots;
    if (!list || !list.length) return;
    for (let i = list.length - 1; i >= 0; i--) {
      const n = list[i];
      n.t += dt;
      if (n.k === 'snake') {
        /* 살아 있는 공 중 가장 가까운 쪽으로 살짝 꺾으며 꿈틀거린다 */
        let best = null, bd = Infinity;
        for (const p of V.party) {
          if (p.dead) continue;
          const dd = dist2(n.x, n.y, p.x, p.y);
          if (dd < bd) { bd = dd; best = p; }
        }
        if (best) {
          const want = Math.atan2(best.y - n.y, best.x - n.x);
          let da = Math.atan2(Math.sin(want - n.ang), Math.cos(want - n.ang));
          const mx = SNAKE.turn * dt;
          n.ang += clamp(da, -mx, mx);
        }
        const sp = SNAKE.spd * S;
        n.vx = Math.cos(n.ang) * sp; n.vy = Math.sin(n.ang) * sp;
      }
      n.x += n.vx * dt; n.y += n.vy * dt;
      let gone = n.t > (n.life || (n.k === 'snake' ? SNAKE.life : KNIFE.life));
      if (!gone) {
        for (const p of V.party) {
          if (p.dead) continue;
          if (dist(n.x, n.y, p.x, p.y) > p.r + n.r) continue;
          hurtParty(B, p, n.owner, n.dmg || (n.k === 'snake' ? SNAKE.dmg : KNIFE.dmg));
          if (n.k === 'snake') { try { applyBleed(B, p, n.owner, { hit: 6, dur: 2.4 }); } catch (e) {} }
          sparks(B, n.x, n.y, 4, n.k === 'snake' ? '#7bf5a0' : '#dfe9ff', 1.1);
          gone = true; break;
        }
      }
      if (!gone && (n.x < bx.x - 60 || n.x > bx.x + bx.w + 60 || n.y < bx.y - 60 || n.y > bx.y + bx.h + 60)) gone = true;
      if (gone) list.splice(i, 1);
    }
  }

  /* 👮 경찰봉 — 쿨마다 한 번 크게 휘두른다. 휘두르는 중이면 true (그동안 발을 붙인다) */
  let batonSfxAt = -9;
  function batonTick(B, b, best, d, dt) {
    const S = GS.S;
    b.swingCd = Math.max(0, b.swingCd - dt);
    if (b.swingT > 0) {
      const before = 1 - b.swingT / BATON.dur;
      b.swingT = Math.max(0, b.swingT - dt);
      const after = 1 - b.swingT / BATON.dur;
      /* 봉이 몸 앞을 지나가는 순간 — 여기서 맞는다 */
      if (before < BATON.hitAt && after >= BATON.hitAt) batonHit(B, b);
      return true;
    }
    if (!best || b.swingCd > 0) return false;
    if (d > b.r + best.r + BATON.reach * S) return false;          /* 아직 사거리 밖 */
    b.face = Math.atan2(best.y - b.y, best.x - b.x);
    b.swingT = BATON.dur;
    b.swingCd = BATON.cd + rnd(-.1, .2);
    /* 수십 마리가 한꺼번에 휘두르면 소리가 무더기로 난다 — 0.12초에 한 번만 */
    if (B.now - batonSfxAt > .12) { batonSfxAt = B.now; try { SFX.play('whiff'); } catch (e) {} }
    return true;
  }

  /* 봉이 지나간 자리에 있던 공을 친다 — 정면 부채꼴(BATON.arc) 안, 봉 끝까지 */
  function batonHit(B, b) {
    const S = GS.S;
    const reach = b.r * BATON.len * BATON.px + b.r * .62;      /* 손 + 봉 길이 = 몸 중심에서 봉 끝까지 */
    let n = 0;
    for (const p of V.party) {
      if (p.dead) continue;
      const d = dist(b.x, b.y, p.x, p.y);
      if (d > reach + p.r) continue;
      const da = Math.atan2(p.y - b.y, p.x - b.x) - (b.face || 0);
      const off = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(off) > BATON.arc) continue;                 /* 뒤통수 쪽은 안 맞는다 */
      hurtParty(B, p, b);
      n++;
      addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r * .5, r2: p.r * 1.35, life: .2, dur: .2, color: '#e7eeff', w: 2 * S });
    }
    if (n) B.shake = Math.max(B.shake, 3 * S);
  }

  /* 💥 4인조 «돌진» — 예고·돌진 동안은 이 함수가 몸을 직접 움직인다 (true = 추적 건너뜀) */
  function foeDashTick(B, b, best, dt) {
    if (!b.dasher) return false;
    const S = GS.S, bx = B.bounds;
    b.dashCd = Math.max(0, b.dashCd - dt);
    b.dashHitT = Math.max(0, b.dashHitT - dt);
    /* --- ① 예고: 제자리에서 몸을 낮추고 플레이어 쪽으로 방향을 잡는다 --- */
    if (b.dashPhase === 'wind') {
      b.dashT -= dt;
      if (best) { b.dashAng = Math.atan2(best.y - b.y, best.x - b.x); b.face = b.dashAng; }
      b.vx *= .80; b.vy *= .80;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.dashT <= 0) {
        b.dashPhase = 'go'; b.dashT = CHARGE.dur;
        const sp = b.spd * CHARGE.mul * S;
        b.vx = Math.cos(b.dashAng) * sp; b.vy = Math.sin(b.dashAng) * sp;
        try { SFX.play('whiff'); } catch (e) {}
      }
      return true;
    }
    /* --- ② 돌진: 정해진 방향으로 곧게 --- */
    if (b.dashPhase === 'go') {
      b.dashT -= dt;
      const sp = b.spd * CHARGE.mul * S;
      b.vx = Math.cos(b.dashAng) * sp;
      b.vy = Math.sin(b.dashAng) * sp;
      b.x += b.vx * dt; b.y += b.vy * dt;
      let bumped = 0;
      for (const p of V.party) {
        if (p.dead) continue;
        if (dist(b.x, b.y, p.x, p.y) > b.r + p.r + 3) continue;
        if (b.dashHitT > 0) continue;
        b.dashHitT = CHARGE.hitGap;
        hurtParty(B, p, b, CHARGE.dmg);
        bumped++;
      }
      if (bumped) { B.shake = Math.max(B.shake, 5 * S); b.dashT = Math.min(b.dashT, .06); }
      const r = b.r;
      if (b.x - r < bx.x || b.x + r > bx.x + bx.w || b.y - r < bx.y || b.y + r > bx.y + bx.h) {
        b.x = clamp(b.x, bx.x + r, bx.x + bx.w - r);
        b.y = clamp(b.y, bx.y + r, bx.y + bx.h - r);
        b.dashT = 0;
      }
      if (b.dashT <= 0) { b.dashPhase = null; b.vx *= .2; b.vy *= .2; }
      return true;
    }
    /* --- ③ 새 돌진 준비 --- */
    if (!best || b.dashCd > 0) return false;
    const d = dist(b.x, b.y, best.x, best.y);
    if (d > CHARGE.range * S || d < b.r + best.r + 10 * S) return false;
    b.dashAng = Math.atan2(best.y - b.y, best.x - b.x);
    b.face = b.dashAng;
    b.dashPhase = 'wind'; b.dashT = CHARGE.wind;
    b.dashCd = CHARGE.cd + rnd(-.4, .7);
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .7, r2: b.r * 1.9, life: .22, dur: .22, color: '#ff5a96', w: 2.4 * S });
    return true;
  }

  function vsFoeControl(B, b, dt) {
    const bx = B.bounds, S = GS.S;
    /* 🏺 아군이 된 적 (에이자의 적석) — 우리 편을 때리지 않고 다른 적을 쫓아간다 */
    if (b.vsCharm) { charmControl(B, b, dt); return; }
    /* 🏛 최종보스 DIO (#11281) — 탑 위(0~3)는 제자리·완전 무적, 지상전(4)은 자기 기술,
       도망(5)은 하늘로 날아가는 중 — 이 셋은 엔진의 «쫓아오기·접촉 피해» 를 쓰지 않는다. */
    if (b.kind === 'diofinal' && V.dio && V.dio.b === b) {
      const d = V.dio;
      b.touchCd = Math.max(0, (b.touchCd || 0) - dt);
      if (d.ph <= 3 || d.ph === 5) {
        b.invulnT = 1e6;
        b.vx = 0; b.vy = 0;
        b.move.x = 0; b.move.y = 0;
        return;
      }
      if (d.ph === 4) {
        b.dioGuard = 0;
        /* 기술이 몸을 직접 움직이는 중(돌진·러쉬)·경직에 맞은 중에는 «패턴의 박자» 만 돈다 */
        if (d.act || b.stun > 0) {
          dioPattern(B, b, dt);
          b.vx = 0; b.vy = 0;
          return;
        }
        /* 평소 — 아래로 내려가 쫓아오며 닿으면 피해 (기술은 foeSpecial 이 보낸다) */
      }
    }
    /* 💀 중간보스 고유 패턴 (#11172 · #11194) — 경직에 맞고 있어도 자기 «박자» 대로 돈다.
       (평타를 계속 맞으면 경직이 끊기지 않아 패턴이 영영 안 나오는 것을 막는다.)
       플레이어의 흑발 속박(vsBind)에 묶였을 때만 패턴도 처음부터 멈춘다. */
    const midBoss = (b.kind === 'bruford' || b.kind === 'tarkus');
    if (midBoss) {
      if (b.vsBind) { if (b.bp) { b.bp.act = null; b.bp.fired = false; } b.jz = 0; }
      else foeSpecial(B, b, dt);
    }
    /* 🖤 브루포드 머리카락에 묶인 적 (#10594) — 이동도 접촉 피해도 보스 기술도 멈춘다.
       제자리에 갇혀 서 있다가, 시간이 다하면 풀려 다시 움직인다.
       (적은 엔진의 이동 AI 를 타지 않으므로 — stun 만으로는 안 멈춘다 — 여기서 잡아 둔다) */
    if (b.vsBind) {
      b.vsBind.t -= dt;
      if (b.vsBind.t > 0) {
        b.vx = 0; b.vy = 0;
        b.move.x = 0; b.move.y = 0;
        return;
      }
      b.vsBind = null;
    }
    /* 🥊 경직 — 강한 한 방에 맞고 얼어붙은 동안에는 «아무것도 못 한다».
       맞은 쪽으로 밀려나기만 하고(넉백) 쫓아오지도, 접촉 피해를 주지도 않는다 (#10606) */
    if (b.stun > 0) {
      b.touchCd = Math.max(0, (b.touchCd || 0) - dt);
      const kd = Math.exp(-dt * 3.4);
      b.vx *= kd; b.vy *= kd;
      b.x += b.vx * dt; b.y += b.vy * dt;
      const rs = b.r;
      if (b.x - rs < bx.x) { b.x = bx.x + rs; b.vx = Math.abs(b.vx) * .3; }
      if (b.x + rs > bx.x + bx.w) { b.x = bx.x + bx.w - rs; b.vx = -Math.abs(b.vx) * .3; }
      if (b.y - rs < bx.y) { b.y = bx.y + rs; b.vy = Math.abs(b.vy) * .3; }
      if (b.y + rs > bx.y + bx.h) { b.y = bx.y + bx.h - rs; b.vy = -Math.abs(b.vy) * .3; }
      return;
    }
    if (!midBoss) foeSpecial(B, b, dt);
    b.touchCd = Math.max(0, b.touchCd - dt);
    let tx = 0, ty = 0, best = null, bd = Infinity;
    for (const p of V.party) {
      if (p.dead) continue;
      const d = dist2(b.x, b.y, p.x, p.y);
      if (d < bd) { bd = d; best = p; }
    }
    const d0 = best ? Math.sqrt(bd) || 1 : Infinity;
    /* 💥 4인조 — 예고·돌진 중에는 이 몸을 여기서 따로 움직인다 */
    if (!b.dead && foeDashTick(B, b, best, dt)) return;
    /* 👮 경찰 좀비 — 봉을 휘두르는 동안은 발을 붙이고 선다 */
    let spd = b.spd * S * (b.slowT > 0 ? .55 : 1);
    if (!b.dead && batonTick(B, b, best, d0, dt)) spd *= .18;
    /* 👅 혀 · 💚 힐 · 🔪 칼 · 🐍 뱀 (#11131 · #11140 · #11153 · #11156) */
    if (!b.dead && b.tongue && tongueTick(B, b, best, d0, dt)) spd *= .16;
    if (!b.dead && b.healer && foeHealTick(B, b, dt)) spd *= .30;
    if (!b.dead && b.knife && knifeTick(B, b, best, d0, dt)) spd *= .25;
    if (!b.dead && b.snake && snakeTick(B, b, best, d0, dt)) spd *= .30;
    /* 💀 고유 패턴을 쓰는 동안(예고·도약·착지)은 제자리에 서서 동작만 한다 (#11172 · #11194) */
    if (b.bp && b.bp.act) spd = 0;
    if (best) {
      const d = d0;
      tx = (best.x - b.x) / d; ty = (best.y - b.y) / d;
      b.face = Math.atan2(ty, tx);
      /* 박쥐는 살짝 흔들리며 날아온다 */
      if (b.bat) {
        const w = Math.sin(B.now * 5.2 + b.seed) * .42;
        const c = Math.cos(w), s = Math.sin(w);
        const nx = tx * c - ty * s, ny = tx * s + ty * c;
        tx = nx; ty = ny;
      }
      /* 접촉 피해 — 경찰봉 좀비는 «봉» 이 그 몫을 하고, 도약해 나는 동안에는 닿지 않는다 */
      if (!b.dead && !b.baton && !b.jz && d < best.r + b.r + 2 && b.touchCd <= 0) {
        b.touchCd = b.boss ? .55 : .8;
        hurtParty(B, best, b);
      }
    }
    /* 넉백이 남아 있으면 그대로 밀려난다 */
    const k = Math.min(1, dt * (b.knockT > 0 ? 1.6 : 4.2));
    b.vx += (tx * spd - b.vx) * k;
    b.vy += (ty * spd - b.vy) * k;
    if (!b.jz) { b.x += b.vx * dt; b.y += b.vy * dt; }   /* 나는 동안 위치는 패턴이 정한다 */
    /* 벽 — 아레나 안에 머문다 */
    const r = b.r;
    if (b.x - r < bx.x) { b.x = bx.x + r; b.vx = Math.abs(b.vx) * .3; }
    if (b.x + r > bx.x + bx.w) { b.x = bx.x + bx.w - r; b.vx = -Math.abs(b.vx) * .3; }
    if (b.y - r < bx.y) { b.y = bx.y + r; b.vy = Math.abs(b.vy) * .3; }
    if (b.y + r > bx.y + bx.h) { b.y = bx.y + bx.h - r; b.vy = -Math.abs(b.vy) * .3; }
    if (Math.abs(b.vx) + Math.abs(b.vy) > 40 * S) b.face = Math.atan2(b.vy, b.vx);
  }

  function hurtParty(B, p, foe, mul) {
    if (p.dead || p.invulnT > 0) return;
    const dmg = Math.max(1, Math.round(foe.dmg * (mul || 1) * (1 + (V.wave - 1) * .05)));
    dealDamage(B, p, dmg, foe, { raw: true, noHamon: true, tag: 'vstouch' });
    if (p.vs) { p.vs.dmgTaken += dmg; addAwk(B, p, 1.6); }
    p.invulnT = Math.max(p.invulnT, CFG.playerIframes);
    p.squash = Math.max(p.squash, .16);
    B.shake = Math.max(B.shake, 4 * GS.S);
    if (p.isPlayer && B.nums.length < 16) {
      B.nums.push({ x: p.x, y: p.y - p.r - 12, vx: 0, vy: -46, life: .6, max: .6, text: '-' + dmg, color: '#ff9a9a', size: 14 });
    }
    SFX.play('hit');
  }

  /* ---------------- 동료 AI (AI 동료는 엔진 이동을 그대로 쓴다) ---------------- */
  function vsAllyThink(B, b, dt) {
    const bx = B.bounds;
    const lead = V.party[0];
    let tgt = null, bd = Infinity;
    for (const f of V.foes) {
      if (f.dead) continue;
      const d = dist2(b.x, b.y, f.x, f.y);
      if (d < bd) { bd = d; tgt = f; }
    }
    let mx = 0, my = 0;
    const home = lead && !lead.dead ? lead : null;
    if (tgt) {
      const d = Math.sqrt(bd) || 1;
      const nx = (tgt.x - b.x) / d, ny = (tgt.y - b.y) / d;
      /* 너무 붙지는 않는다 — 적과 70px 정도 거리 유지 */
      const want = 62 * GS.S + tgt.r;
      if (d > want) { mx = nx; my = ny; }
      else if (d < want * .62) { mx = -nx * .8; my = -ny * .8; }
      else { mx = -ny * .55; my = nx * .55; }
    }
    /* 리더와 너무 멀어지면 따라온다 */
    if (home) {
      const dh = dist(b.x, b.y, home.x, home.y);
      const far = 150 * GS.S + V.party.length * 16 * GS.S;
      if (dh > far) {
        const nx = (home.x - b.x) / (dh || 1), ny = (home.y - b.y) / (dh || 1);
        mx = nx * 1.3; my = ny * 1.3;
      }
    }
    const l = Math.hypot(mx, my);
    if (l > 1) { mx /= l; my /= l; }
    b.move.x = mx; b.move.y = my;
    /* 벽에 몰리면 옆으로 */
    if (b.x < bx.x + b.r + 6 && mx < 0) b.move.x = .6;
    if (b.x > bx.x + bx.w - b.r - 6 && mx > 0) b.move.x = -.6;
    if (b.y < bx.y + b.r + 6 && my < 0) b.move.y = .6;
    if (b.y > bx.y + bx.h - b.r - 6 && my > 0) b.move.y = -.6;
  }

  function reviveTick(b, dt) {
    const vs = b.vs;
    vs.reviveT = (vs.reviveT || 0) + dt;
    if (vs.reviveT < CFG.allyRevive) return;
    /* 절반 체력으로 다시 일어선다 */
    const bx = V.B.bounds;
    const lead = V.party[0];
    b.dead = false; b.koT = 0;
    b.hp = Math.max(1, Math.round(b.maxHp * .5));
    b.x = clamp((lead && !lead.dead ? lead.x : bx.x + bx.w / 2) + rnd(-40, 40) * GS.S, bx.x + b.r, bx.x + bx.w - b.r);
    b.y = clamp((lead && !lead.dead ? lead.y : bx.y + bx.h / 2) + rnd(-40, 40) * GS.S, bx.y + b.r, bx.y + bx.h - b.r);
    b.vx = 0; b.vy = 0; b.invulnT = 1.4;
    b.stun = 0; b.dot = null;
    vs.reviveT = 0;
    addFx(V.B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: b.r * 3.4, life: .5, dur: .5, color: '#7bf5a0', w: 3 * GS.S });
    if (V.B.nums.length < 18) V.B.nums.push({ x: b.x, y: b.y - b.r - 14, vx: 0, vy: -50, life: .9, max: .9, text: '복귀!', color: '#7bf5a0', size: 13 });
  }

  /* ---------------- 경험치 보석 · 코인 ---------------- */
  /* 보석 하나를 떨어뜨린다. coin 을 주면 «그 보석을 먹을 때» 코인도 같이 오른다 (#9288) */
  function dropGem(x, y, val, kind, coin) {
    V.gems.push({
      x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: rnd(-40, 40), vy: rnd(-40, 40),
      val: val, coin: Math.max(0, Math.round(coin || 0)),
      kind: kind || (val >= 12 ? 'big' : val >= 3 ? 'mid' : 'small'),
      life: CFG.gemLife, t: 0, pull: false
    });
  }
  function dropItem(x, y, kind, life) {
    if (!V) return null;
    kind = kind || 'heart';
    /* 🧱 바닥 아이템도 상한 — 넘치면 «가장 오래된 것» 과 자리를 바꾼다 (#11512) */
    if (V.items.length >= CFG.dropCap) V.items.shift();
    const it = { x: x, y: y, kind: kind, life: (life == null ? 22 : life), t: 0 };
    V.items.push(it);
    return it;
  }
  /* 무작위 필드 아이템 — 회복 68% · 폭탄 17% · 자석 15%. (#11773 시계 제거) */
  function rollItemKind() {
    const r = Math.random();
    if (r < .68) return 'heart';
    if (r < .85) return 'bomb';
    return 'magnet';
  }

  function updateGems(dt) {
    const S = GS.S;
    for (let i = V.gems.length - 1; i >= 0; i--) {
      const g = V.gems[i];
      g.t += dt; g.life -= dt;
      /* 🧲 자석으로 빨려오는 중 — 멀리 있어도 사라지지 않게 수명을 붙여 준다 (#11773) */
      if (g.mag) g.life = Math.max(g.life, 2);
      if (g.life <= 0) { V.gems.splice(i, 1); continue; }
      let best = null, bd = Infinity;
      /* 🧲 자석은 «먹은 사람» 한테로 전부— 멀어도 무시하고 끌어온다 */
      if (g.mag && g.magT && !g.magT.dead) { best = g.magT; bd = dist2(g.x, g.y, best.x, best.y); }
      else {
        for (const p of V.party) {
          if (p.dead) continue;
          const d = dist2(g.x, g.y, p.x, p.y);
          if (d < bd) { bd = d; best = p; }
        }
      }
      if (!best) continue;
      const d = Math.sqrt(bd);
      const magnet = best.vs ? best.vs.magnet * S : CFG.magnetBase * S;
      const pickR = best.r + 10 * S;
      if (g.pull || g.mag || d < magnet) {
        g.pull = true;
        let sp = CH_MAG(g.t) * S * (g.fast || 1);
        if (g.mag) sp = Math.max(sp, 1500 * S);       /* 맵 끝에서도 금방 — 한꺼번에 흡수 */
        const nx = (best.x - g.x) / (d || 1), ny = (best.y - g.y) / (d || 1);
        const nx2 = g.x + nx * sp * dt, ny2 = g.y + ny * sp * dt;
        /* 빠른 속도로 건너뛰어도 놓치지 않게 — 이번 프레임에 닿는가로 판정 */
        if (d <= sp * dt + pickR || dist2(nx2, ny2, best.x, best.y) < pickR * pickR) {
          g.x = best.x; g.y = best.y;
          collectGem(g, best);
          V.gems.splice(i, 1);
          continue;
        }
        g.x = nx2; g.y = ny2;
      } else {
        g.vx *= .9; g.vy *= .9;
        g.x += g.vx * dt; g.y += g.vy * dt;
      }
      if (dist2(g.x, g.y, best.x, best.y) < pickR * pickR) {
        collectGem(g, best);
        V.gems.splice(i, 1);
      }
    }
  }
  function CH_MAG(t) { return Math.min(CFG.gemMagnetSpeed, 210 + t * 380); }

  function collectGem(g, by) {
    const B = V.B;
    let any = false, got = 0;
    for (const p of V.party) {
      if (p.dead || !p.vs) continue;
      p.vs.xp += g.val * p.vs.xpMul;
      /* 🪙 경험치를 먹으면 코인도 같이 오른다 — 양은 떨어뜨린 적이 정한다 (#9288) */
      if (g.coin) { p.vs.coin = (p.vs.coin || 0) + g.coin; got = g.coin; }
      while (p.vs.xp >= p.vs.need) {
        p.vs.xp -= p.vs.need;
        p.vs.lv++;
        p.vs.need = xpNeed(p.vs.lv);
        p.vs.queue++;
        if (!p.vs.human && !p.vs.remote) autoCard(p);
      }
      any = true;
    }
    if (!any) return;
    addFx(B, { t: 'ring', x: g.x, y: g.y, r: 3, r2: 16 * GS.S, life: .22, dur: .22, color: gemColor(g), w: 2 * GS.S });
    /* 코인을 먹었으면 그 자리에 «+n 🪙» 가 살짝 떠오른다 */
    if (got && B.nums.length < 18) {
      B.nums.push({ x: g.x, y: g.y - 8, vx: rnd(-14, 14), vy: -46, life: .62, max: .62, text: '+' + got + '🪙', color: '#ffd75e', size: 11 });
    }
    if (B.now - (V.gemSfxT || 0) > .13) { V.gemSfxT = B.now; SFX.play('select'); }
    /* 사람 플레이어 카드 — 온라인 협동은 아래 «전원 선택» 라운드가 연다 (#8550) */
    const human = V.party[0];
    /* 죽은 사람에게는 카드를 열지 않는다 — 열면 전장이 멈춰 «쓰러짐 → 결과 화면» 이 멈춰 버린다 (#9001) */
    if (human && !human.dead && human.vs && human.vs.queue > 0 && !V.paused && !V.over && !(VN.on && VN.host)) openCards();
  }
  function gemColor(g) { return g.kind === 'big' ? '#ffe38a' : g.kind === 'mid' ? '#8fe9ff' : '#7bf5a0'; }

  function updateItems(dt) {
    const S = GS.S;
    for (let i = V.items.length - 1; i >= 0; i--) {
      const it = V.items[i];
      it.t += dt; it.life -= dt;
      if (it.life <= 0) { V.items.splice(i, 1); continue; }
      /* 가장 가까운 우리 편 — 반경 안이면 «빨려든다» (먹기 쉽게 · #11512) */
      let best = null, bd = Infinity;
      for (const p of V.party) {
        if (p.dead) continue;
        const d2 = dist2(p.x, p.y, it.x, it.y);
        if (d2 < bd) { bd = d2; best = p; }
      }
      if (!best) continue;
      const d = Math.sqrt(bd);
      const pullR = 96 * S;
      if (d > .001 && d < pullR) {
        const sp = (240 + (1 - d / pullR) * 260) * S;
        it.x += (best.x - it.x) / d * sp * dt;
        it.y += (best.y - it.y) / d * sp * dt;
      }
      if (d < best.r + (it.kind === 'heart' ? 12 : 20) * S) {
        takeItem(it, best);
        V.items.splice(i, 1);
      }
    }
  }

  /* ============================================================
     🎁 바닥 아이템을 먹었다 (#11512)
     ------------------------------------------------------------
       💖 회복  — 지금 체력의 34% 를 채운다 (예전 그대로)
       💣 폭탄  — 화면이 번쩍이고 «내 화면 안» 의 적이 모조리 쓸린다
                   잡몹은 즉사, 강적은 최대 체력의 55%, 보스는 6%
       🧲 자석  — 맵 전체의 경험치 보석·코인이 나에게로 «한꺼번에» 빨려온다
       ⏱ 시계  — 적 전부가 3초 동안 얼어붙는다 (이동·공격 정지)
     온라인 협동은 방장이 판정하고, 손님 화면에는 같은 폭발·빨아들이기가
     스냅샷(s.it / s.ib)으로 보인다.
     ============================================================ */
  function takeItem(it, p) {
    const B = V.B, S = GS.S;
    const say = function (txt, col) {
      if (B.nums.length < 18) B.nums.push({ x: it.x, y: it.y - 12, vx: 0, vy: -56, life: .95, max: .95, text: txt, color: col, size: 14 });
    };
    if (it.kind === 'token') {
      /* 🎟 토큰 (#11604) — 유물 뽑기·룰렛에 쓰는 그 판 전용 재화 */
      addToken(1, it.x, it.y - 10, true);
      say('🎟 토큰!', '#ffe98a');
      SFX.play('select');
    } else if (it.kind === 'bomb') {
      bombBlast(B, p);
      say('💣 폭발!', '#ffb03a');
    } else if (it.kind === 'magnet') {
      magnetSweep(B, p);
      say('🧲 자석!', '#8fe9ff');
    } else if (it.kind === 'clock') {
      clockFreeze(B, p);
      say('⏱ 시간 정지!', '#bfeaff');
    } else {
      healBall(B, p, p.maxHp * .34);
      say('회복!', '#7bf5a0');
      SFX.play('heal');
    }
    /* 🛰 온라인 — 손님 화면에도 같은 발동을 보여 준다 (vsPack 의 s.ib) */
    if (it.kind !== 'heart' && VN.on && VN.host) {
      if (!V.ib) V.ib = [];
      V.ib.push({ seq: (V.ibSeq = (V.ibSeq | 0) + 1), x: it.x, y: it.y, kind: it.kind, t: B.t });
      if (V.ib.length > 8) V.ib.shift();
    }
  }

  /* 💣 폭탄 — 내 화면 안(조금 넘게)의 적 전부에게 큰 피해 + 넉백 */
  function bombBlast(B, p) {
    const S = GS.S, bx = B.bounds;
    const z = (typeof camZoomOf === 'function') ? camZoomOf(B) : 1;
    const cam = B.cam || { x: bx.x + bx.w * .5, y: bx.y + bx.h * .5 };
    const R = Math.max(GS.W, GS.H) / z * .62;
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r, r2: R * 1.5, life: .55, dur: .55, color: '#ffd23f', w: 7 * S });
    addFx(B, { t: 'shockwave', x: p.x, y: p.y, r: R * 1.6, life: .5, dur: .5, color: '#ff9a3a' });
    addFx(B, { t: 'impact', x: p.x, y: p.y, r: R * .6, life: .35, dur: .35, color: '#fff2cf' });
    sparks(B, p.x, p.y, 26, '#ffd23f', 2.2);
    sparks(B, p.x, p.y, 16, '#ff7a3a', 1.8);
    B.flash = Math.max(B.flash, .42); B.flashColor = '#ffd23f';
    B.shake = Math.max(B.shake, 16 * S);
    B.hitStop = Math.max(B.hitStop, .05);
    SFX.play('clash');
    let n = 0;
    for (const f of V.foes) {
      if (f.dead) continue;
      if (Math.hypot(f.x - cam.x, f.y - cam.y) > R + f.r) continue;
      const dmg = f.boss || f.midboss ? Math.max(1, Math.round(f.maxHp * .06))
        : f.elite ? Math.max(1, Math.round(f.maxHp * .55))
        : f.hp + 1;                                  /* 잡몹은 그 자리에서 쓸린다 */
      dealDamage(B, f, dmg, p, { raw: true, ignoreGuard: true, noHamon: true, noElem: true, tag: 'bomb', silent: true, kill: 1 });
      n++;
      if (!f.dead) {
        const a = Math.atan2(f.y - p.y, f.x - p.x);
        pushBall(f, Math.cos(a), Math.sin(a), 720 * S);
        f.stun = Math.max(f.stun, .45);
      }
    }
    if (B.nums.length < 18) B.nums.push({ x: p.x, y: p.y - p.r - 26 * S, vx: 0, vy: -46, life: 1.1, max: 1.1, text: '💣 ' + n + '마리!', color: '#ffd23f', size: 16 });
  }

  /* 🧲 자석 — 맵 «전체»의 경험치 보석과 코인(보석에 딸린 것)을 먹은 사람에게로 한꺼번에 끌어온다 (#11773) */
  function magnetSweep(B, p) {
    const S = GS.S;
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r, r2: Math.max(GS.W, GS.H) * .8, life: .6, dur: .6, color: '#8fe9ff', w: 4 * S });
    SFX.play('buff');
    for (const g of V.gems) {
      g.pull = true; g.mag = true; g.magT = p; g.fast = 4.2; g.life = Math.max(g.life, 12);
    }
    /* 잠깐 빨아들이는 동안 나도 끌려가는 느낌 — 화면 테두리에서 빛줄기가 모인다 */
    for (let i = 0; i < 10; i++) {
      const a = rnd(0, TAU), rr = rnd(60, 200) * S;
      addFx(B, { t: 'spark', x: p.x + Math.cos(a) * rr, y: p.y + Math.sin(a) * rr,
        vx: -Math.cos(a) * 260, vy: -Math.sin(a) * 260, size: 2.4 * S, life: .5, dur: .5, color: '#8fe9ff' });
    }
  }

  /* ⏱ 시계 — 적 전부가 3초 동안 멈춘다 */
  function clockFreeze(B, p) {
    const S = GS.S;
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r, r2: Math.max(GS.W, GS.H) * .9, life: .55, dur: .55, color: '#dff4ff', w: 3.4 * S });
    B.flash = Math.max(B.flash, .2); B.flashColor = '#dff4ff';
    SFX.play('zap');
    for (const f of V.foes) {
      if (f.dead) continue;
      f.stun = Math.max(f.stun || 0, 3.0);
      f.slowT = Math.max(f.slowT || 0, 3.0);
      f.cd.s1 = Math.max(f.cd.s1 || 0, 1.2);
      f.cd.s2 = Math.max(f.cd.s2 || 0, 1.2);
      f.vx = 0; f.vy = 0;
    }
    for (const m of V.party) { m.vsBind = null; m.vsChain = null; }
  }

  /* ============================================================
     ⚸🔥☠ 속성 적중 (#11509)
     ------------------------------------------------------------
     dealDamage 가 «실제로 피해를 넣은 직후» 30-engine 이 부른다.
     → VSURV.onHit(B, target, src, dmg, opt)
     방장만 판정한다 (손님은 스냅샷으로 같은 그림만 본다).
     ============================================================ */
  function elemOnHit(B, target, src, dmg, opt) {
    if (!V || !B || V.remote || B.netGuest) return;
    if (!target || target.dead || !target.vsFoe) return;
    /* 🎭 뱀파이어 흡혈 (#11533) — 때린 만큼 피가 돌아온다 */
    if (src && src !== target && !src.dead && src.vs && src.vs.relicOpen && src.vs.relicOpen.vampire) {
      healBall(B, src, Math.max(1, Math.round(dmg * (src.vs.vamp || .12))));
    }
    const el = (src && src.vs && src.vs.el) ? src.vs.el : null;
    if (!el) return;
    const LZ = el.zap | 0, LF = el.fire | 0, LP = el.poison | 0;
    if (!LZ && !LF && !LP) return;
    const S = GS.S;
    const pow = Math.max(1, Math.round(dmg / ((B.dmgScale || 1) * (target.takenMul || 1))));
    const e = target.elem || (target.elem = {});
    /* ⚸ 전격 — 같은 적에게 0.16초에 한 번만 (연타로 줄기가 폭주하지 않게) */
    if (LZ > 0 && (B.t - (target.zapCd || -9)) >= ELEM.zap.gap) {
      target.zapCd = B.t;
      zapChain(B, target, src, pow, LZ);
    }
    /* 🔥 화염 — 계속 불탄다. 다시 맞으면 시간만 새로, 피해는 센 쪽 */
    if (LF > 0) {
      const cur = e.fire;
      const tickDmg = Math.max(1, Math.round(pow * ELEM.fire.dmgK(LF)));
      e.fire = {
        t: ELEM.fire.dur, tick: (cur && cur.tick > 0) ? Math.min(cur.tick, ELEM.fire.tick) : ELEM.fire.tick,
        dmg: Math.max(tickDmg, (cur && cur.dmg) || 0), pow: Math.max(pow, (cur && cur.pow) || 0),
        L: Math.max(LF, (cur && cur.L) || 0), src: src || (cur && cur.src) || null, n: (cur && cur.n) || 0
      };
      if (!cur) {
        addFx(B, { t: 'burnmark', x: target.x, y: target.y, r: target.r, life: .45, dur: .45, color: '#ff7a3a' });
        sparks(B, target.x, target.y, 5, '#ff9a3a', 1.05);
      }
    }
    /* ☠ 맹독 — 중첩되면 틱 피해가 커지고, 맞은 적이 느려진다 */
    if (LP > 0) {
      const cur = e.poison;
      const tickDmg = Math.max(1, Math.round(pow * ELEM.poison.dmgK(LP)));
      e.poison = {
        t: ELEM.poison.dur, tick: (cur && cur.tick > 0) ? Math.min(cur.tick, ELEM.poison.tick) : ELEM.poison.tick,
        dmg: Math.max(tickDmg, (cur && cur.dmg) || 0), pow: Math.max(pow, (cur && cur.pow) || 0),
        L: Math.max(LP, (cur && cur.L) || 0), src: src || (cur && cur.src) || null, n: (cur && cur.n) || 0,
        stack: Math.min(ELEM.poison.stackMax(LP), ((cur && cur.stack) || 0) + 1)
      };
      target.slowT = Math.max(target.slowT || 0, ELEM.poison.slow);
      if (!cur) sparks(B, target.x, target.y, 4, '#9dff5a', .95);
    }
  }

  /* ⚸ 연쇄 번개 — 맞은 적에서 가까운 적으로 줄기가 튄다 */
  function zapChain(B, target, src, pow, L) {
    const S = GS.S;
    const range2 = (ELEM.zap.range * S) * (ELEM.zap.range * S);
    const dmgC = Math.max(1, Math.round(pow * ELEM.zap.dmgK(L)));
    const want = ELEM.zap.chain(L);
    const seen = {};
    seen[target.id] = 1;
    target.zapT = Math.max(target.zapT || 0, .24);
    let from = target, hit = 0;
    for (let k = 0; k < want; k++) {
      let best = null, bd = range2;
      for (const f of V.foes) {
        if (f.dead || seen[f.id]) continue;
        const d2 = dist2(from.x, from.y, f.x, f.y);
        if (d2 < bd) { bd = d2; best = f; }
      }
      if (!best) break;
      seen[best.id] = 1;
      addZap(B, from.x, from.y, best.x, best.y);
      best.zapT = Math.max(best.zapT || 0, .22);
      dealDamage(B, best, dmgC, src, {
        raw: true, ignoreGuard: true, noHamon: true, noElem: true, silent: true, tag: 'zap',
        stun: ELEM.zap.stun
      });
      from = best; hit++;
      /* 쓸러진 시체도 «줄기는 이어진다» — 그 자리에서 다음 적으로 튄다 */
      if (best.dead) { from = { x: best.x, y: best.y, id: best.id }; }
    }
    if (hit) sparks(B, target.x, target.y, 4, '#bfe9ff', 1.1);
  }
  function addZap(B, x1, y1, x2, y2) {
    if (!V.zaps) V.zaps = [];
    V.zaps.push({ x1: x1, y1: y1, x2: x2, y2: y2, t: .26, life: .26, seed: rnd(0, 999) });
    if (V.zaps.length > CFG.zapCap) V.zaps.splice(0, V.zaps.length - CFG.zapCap);
  }

  /* 🔥 불티 폭발 — 붙은 적 주변에 한 번 더 */
  function fireBoom(B, f, e) {
    const S = GS.S, L = e.L || 1;
    const R = ELEM.fire.boomR(L) * S;
    const dmg = Math.max(1, Math.round((e.pow || e.dmg || 1) * ELEM.fire.boomK(L)));
    addFx(B, { t: 'ring', x: f.x, y: f.y, r: f.r * .7, r2: R, life: .28, dur: .28, color: '#ff9a3a', w: 3 * S });
    addFx(B, { t: 'aura', x: f.x, y: f.y, r: R * .8, life: .22, dur: .22, color: '#ff6a2a' });
    sparks(B, f.x, f.y, 5, '#ffb03a', 1.2);
    let budget = 6;
    for (const o of V.foes) {
      if (o === f || o.dead) continue;
      if (budget <= 0) break;
      if (Math.hypot(o.x - f.x, o.y - f.y) > R + o.r) continue;
      budget--;
      dealDamage(B, o, dmg, e.src, { raw: true, ignoreGuard: true, noHamon: true, noElem: true, silent: true, tag: 'fire' });
    }
  }

  /* 도트 틱 — 한 프레임 예산(CFG.dotBudget) 안에서만 돌린다 */
  let dotBudgetLeft = 0;
  function tickElem(B, dt) {
    if (!V || V.remote) return;
    dotBudgetLeft = CFG.dotBudget;
    /* ⚸ 번개 줄기 수명 */
    if (V.zaps && V.zaps.length) {
      for (let i = V.zaps.length - 1; i >= 0; i--) {
        V.zaps[i].t -= dt;
        if (V.zaps[i].t <= 0) V.zaps.splice(i, 1);
      }
    }
    for (const f of V.foes) {
      if (f.dead) continue;
      if (f.zapT > 0) f.zapT = Math.max(0, f.zapT - dt);
      if (!f.elem) continue;
      tickOneDot(B, f, 'fire', dt);
      if (!f.dead) tickOneDot(B, f, 'poison', dt);
      if (!f.elem) continue;
      if (!f.elem.fire && !f.elem.poison) f.elem = null;
    }
  }
  function tickOneDot(B, f, key, dt) {
    const e = f.elem && f.elem[key];
    if (!e) return;
    e.t -= dt; e.tick -= dt;
    if (e.t <= 0) { delete f.elem[key]; return; }
    if (e.tick > 0) return;
    const def = ELEM[key];
    e.tick += def.tick;
    e.n = (e.n | 0) + 1;
    const stack = key === 'poison' ? Math.max(1, e.stack | 0) : 1;
    const dmg = Math.max(1, Math.round(e.dmg * (1 + (stack - 1) * .5)));
    /* 시각은 «예산과 무관하게» 먼저 — 피해가 밀려도 불꽃은 계속 보인다 */
    if (key === 'fire') {
      if (Math.random() < .5) sparks(B, f.x, f.y, 1, '#ff9a3a', .8);
    } else if (Math.random() < .5) {
      addFx(B, { t: 'spark', x: f.x + rnd(-8, 8) * GS.S, y: f.y + rnd(-4, 6) * GS.S,
        vx: rnd(-12, 12), vy: -40 - rnd(0, 20), size: 2.2 * GS.S, life: .5, dur: .5, color: '#b6ff6a' });
    }
    if (dotBudgetLeft <= 0) return;              /* 예산 소진 — 다음 프레임에 이어서 */
    dotBudgetLeft--;
    dealDamage(B, f, dmg, e.src, {
      raw: true, silent: true, ignoreGuard: true, noHamon: true, noElem: true, tag: key, numKind: key
    });
    if (f.dead) return;
    if (key === 'fire') {
      if ((e.L | 0) >= 2 && e.n % ELEM.fire.boomAt === 0) fireBoom(B, f, e);
    } else {
      f.slowT = Math.max(f.slowT || 0, ELEM.poison.slow);
    }
  }

  /* ============================================================
     🎁 중간보스 보물 상자 (#11512)
     ------------------------------------------------------------
     사용자: «중간보스들 잡으면 상자 나와서 1~5개의 능력들을 얻게 해줘»
       · 중간보스(10 웨이브 브루포드 · 20 웨이브 타커스)가 쓰러지면 그 자리에
         빛나는 상자가 떨어진다. 바닥에 «그대로 남아» 있고, 빛기둥·미니맵·
         화면 가장자리 화살표로 어디 있는지 알려 준다.
       · 먹으면 전장이 멈추고 상자 팝업이 뜨며 «1~5개» 의 능력을 한 번에 받는다.
         1개 30% · 2개 28% · 3개 22% · 4개 14% · 5개 6% (5개는 잭팟 연출)
       · 이미 만렙인 강화는 빼고 고른다. 전부 만렙이면 보너스 코인 + 회복.
       · 온라인 협동 — 방장이 뽑고 적용하며, 손님 화면에는 같은 팝업이 뜬다.
     ============================================================ */
  const CHEST_ODDS = [.30, .28, .22, .14, .06];
  function dropChest(x, y) {
    if (!V) return null;
    V.chest = { x: x, y: y, t: 0, life: 180, got: false };
    const B = V.B;
    addFx(B, { t: 'ring', x: x, y: y, r: 8 * GS.S, r2: 74 * GS.S, life: .55, dur: .55, color: '#ffe38a', w: 4 * GS.S });
    sparks(B, x, y, 18, '#ffe38a', 1.7);
    SFX.play('buff');
    UI.banner('🎁 보물 상자!', 1500);
    return V.chest;
  }
  function updateChest(dt) {
    const ch = V && V.chest;
    if (!ch || ch.got) return;
    const S = GS.S;
    ch.t += dt; ch.life -= dt;
    if (ch.life <= 0) { V.chest = null; return; }
    let best = null, bd = Infinity;
    for (const p of V.party) {
      if (p.dead) continue;
      const d2 = dist2(p.x, p.y, ch.x, ch.y);
      if (d2 < bd) { bd = d2; best = p; }
    }
    if (!best) return;
    /* 상자도 살짝 빨려든다 — 보스가 죽은 자리라 멀리 떨어져 있어도 먹을 수 있게 */
    const d = Math.sqrt(bd);
    if (d < 150 * S && d > 1) {
      ch.x += (best.x - ch.x) / d * 90 * S * dt;
      ch.y += (best.y - ch.y) / d * 90 * S * dt;
    }
    if (d < best.r + 34 * S) openChest(best);
  }
  function rollChestCount() {
    const r = Math.random();
    let acc = 0;
    for (let i = 0; i < CHEST_ODDS.length; i++) { acc += CHEST_ODDS[i]; if (r < acc) return i + 1; }
    return 1;
  }
  function chestPool(b) {
    return cardPool(b).filter(function (c) { return levelOf(b, c.k) < c.max; });
  }
  function openChest(b) {
    if (!V || !V.chest || V.chest.got) return null;
    /* 레벨업 카드를 고르는 중이면 미룬다 — 팝업 두 개가 겹치지 않게 (상자는 바닥에 남는다) */
    if (b.vs.queue > 0 || b.vs.cards) return null;
    V.chest.got = true;
    const B = V.B, S = GS.S;
    const n = rollChestCount();
    const got = [];
    const pool = chestPool(b);
    addFx(B, { t: 'ring', x: V.chest.x, y: V.chest.y, r: 10 * S, r2: 120 * S, life: .6, dur: .6, color: '#ffe38a', w: 5 * S });
    sparks(B, V.chest.x, V.chest.y, 24, '#ffe38a', 2);
    B.flash = Math.max(B.flash, .22); B.flashColor = '#ffe38a';
    SFX.play('win');
    if (!pool.length) {
      /* 전부 만렙 — 보너스 코인 + 회복 */
      b.vs.coin = (b.vs.coin | 0) + 600;
      healBall(B, b, b.maxHp * .5);
      got.push({ ico: '🪙', name: '보너스 코인 +600', desc: '모든 강화가 만렙이라 코인과 회복으로 바꿨다', lv: 0, max: 0 });
    } else {
      const picks = pool.slice();
      for (let i = 0; i < n; i++) {
        if (!picks.length) { picks.push.apply(picks, pool); }
        const k = (Math.random() * picks.length) | 0;
        const card = picks.splice(k, 1)[0];
        if (!card) break;
        applyCard(b, card);
        got.push({ ico: card.ico, name: card.name, desc: card.desc, tag: card.tag || '', lv: levelOf(b, card.k), max: card.max });
        /* 이미 만렙이 된 카드는 다음 뽑기에서 빼기 위해 pool 에서도 지운다 */
      }
    }
    V.chest = null;
    V.chestOpen = { n: got.length, list: got, at: performance.now() };
    V.paused = true;
    V.pausedByChest = true;
    renderChest(got);
    /* 온라인 — 손님 화면에도 같은 팝업 */
    if (VN.on && VN.host) {
      vsNetSend('vsbox', { n: got.length, c: got.map(function (g) { return { i: g.ico, n: g.name, d: g.desc, l: g.lv, m: g.max }; }) });
    }
    return got;
  }

  /* 상자 팝업 — #11728: 닫힌 상자에 황금 열쇠가 꽂혀 90도 돌고 → 뚜껑이 열리며 빛·스파크 → 그 뒤 결과 카드 */
  const CHEST_OPEN_FOR = 2.9;
  const CHEST_ANIM_FOR = 2.5;        /* 열쇠 꽂기 → 돌리기 → 찰칵 → 뚜껑 열림 */
  const CHEST_RESULT_FOR = 3.6;      /* 결과 카드를 보여 주는 시간 */
  function renderChest(got) {
    const box = $('vs-chest');
    if (!box) return;
    hookChestTap();
    const list = $('vs-chest-list');
    const n = got.length;
    if (list) {
      list.innerHTML = got.map(function (g, i) {
        const pips = (g.max > 1 && g.max <= 8) ? '<span class="vc-pips">' + Array.from({ length: g.max }, function (_, k) {
          return '<i class="' + (k < g.lv ? 'on' : '') + '"></i>';
        }).join('') + '</span>' : '';
        return '<div class="vc-card chest" style="--i:' + i + '">' +
          '<span class="vc-ico">' + g.ico + '</span>' +
          '<span class="vc-tx"><b>' + g.name + (g.tag ? '<em>' + g.tag + '</em>' : '') + '</b>' +
          '<span>' + g.desc + '</span>' + pips + '</span>' +
          '<span class="vc-lv">' + (g.max > 1 ? (g.lv + '/' + g.max) : 'GET') + '</span>' +
          '</div>';
      }).join('');
    }
    /* 연출을 처음부터 — 클래스를 비웠다 다시 붙인다 */
    box.classList.remove('hidden', 'jack', 'opened', 'opening');
    void box.offsetWidth;
    box.classList.add('opening');
    if (V) V.chestAnim = { phase: 'opening', at: performance.now(), got: got };
    const my = V ? (V.chestSeq = (V.chestSeq | 0) + 1) : 0;
    if (V && V.chestTimer) { clearTimeout(V.chestTimer); V.chestTimer = null; }
    if (V) V.chestTimer = setTimeout(function () {
      if (!V || V.chestSeq !== my) return;
      chestShowResult(my);
    }, CHEST_ANIM_FOR * 1000);
  }
  /* 연출이 끝(또는 터치로 건너뜄 을 때) 결과 카드를 보여 준다 */
  function chestShowResult(my) {
    const box = $('vs-chest');
    if (!box || !V) return;
    if (my == null) my = V.chestSeq;
    const got = (V.chestAnim && V.chestAnim.got) || (V.chestOpen && V.chestOpen.list) || [];
    const n = got.length;
    const jack = n >= 4;
    box.classList.remove('opening');
    box.classList.add('opened');
    box.classList.toggle('jack', jack);
    const ttl = $('vs-chest-title');
    if (ttl) ttl.textContent = jack ? 'JACKPOT!!' : 'TREASURE!';
    const sub = $('vs-chest-sub');
    if (sub) sub.textContent = jack ? ('상자에서 능력 ' + n + '개가 한꺼번에!') : ('상자에서 능력 ' + n + '개 획득!');
    if (V.chestAnim) V.chestAnim.phase = 'result';
    if (V.chestTimer) clearTimeout(V.chestTimer);
    V.chestTimer = setTimeout(function () {
      if (!V || V.chestSeq !== my) return;
      closeChest();
    }, CHEST_RESULT_FOR * 1000);
  }
  function closeChest() {
    const box = $('vs-chest');
    if (box) { box.classList.add('hidden'); box.classList.remove('opening', 'opened', 'jack'); }
    if (V) {
      if (V.chestTimer) { clearTimeout(V.chestTimer); V.chestTimer = null; }
      V.chestOpen = null;
      V.chestAnim = null;
      /* 상자 때문에 멈춘 것이면 다시 흐르게. 레벨업 카드가 떠 있으면 건드리지 않는다 */
      if (V.pausedByChest) {
        V.pausedByChest = false;
        /* 🌀 포탈 방에 있는 동안에는 상자가 닫혀도 전장을 재개하지 않는다 (#11522) */
        if (!(V.me && V.me.vs && V.me.vs.cards) && !V.portalOpen) V.paused = false;
      }
    }
  }
  /* 상자 팝업 — 연출 중 누르면 결과로 건너뛴다 · 결과에서 누르면 닫힌다 */
  let CHEST_TAP = false;
  let CHEST_TAP_AT = 0;
  function hookChestTap() {
    if (CHEST_TAP) return;
    const box = $('vs-chest');
    if (!box) return;
    CHEST_TAP = true;
    const go = function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      /* 한 번 누를 때 pointerdown → click 이 연달아 온다 — 두 번째는 같은 누름으로 본다 */
      const now = performance.now();
      if (ev && ev.type === 'click' && now - CHEST_TAP_AT < 550) return;
      CHEST_TAP_AT = now;
      const b2 = $('vs-chest');
      if (!b2) return;
      if (b2.classList.contains('opening') && V) {
        if (V.chestTimer) { clearTimeout(V.chestTimer); V.chestTimer = null; }
        chestShowResult(V.chestSeq);
        return;
      }
      closeChest();
    };
    box.addEventListener('pointerdown', go);
    box.addEventListener('click', go);
  }

  /* ============================================================
     레벨업 카드
     ============================================================ */
  function skillMeta(c, slot) {
    if (slot === 's1') return c.skills && c.skills[0];
    if (slot === 's2') return c.skills && c.skills[1];
    if (slot === 's3') return c.s3;
    if (slot === 'awk') return c.ult;
    return null;
  }

  function cardForUnlock(c, slot) {
    const m = skillMeta(c, slot);
    if (slot === 's1' || slot === 's2') {
      return {
        k: 'unlock_' + slot, slot: slot, ico: (m && m.ico) || '✦',
        name: (m && m.name) || '고유 스킬', tag: '해금',
        desc: (slot === 's1' ? '1번' : '2번') + ' 스킬 «' + ((m && m.name) || '') + '» 해금 — 쿨마다 자동으로 나간다',
        max: 1
      };
    }
    if (slot === 's3') {
      return {
        k: 'unlock_s3', slot: 's3', ico: (m && m.ico) || '③',
        name: (m && m.name) || '3번 스킬', tag: '해금',
        desc: '3번 스킬 «' + ((m && m.name) || '') + '» 해금 — 쿨마다 자동으로 나간다',
        max: 1
      };
    }
    return {
      k: 'unlock_awk', slot: 'awk', ico: '⚡', name: '각성 «' + ((m && m.name) || '궁극기') + '»', tag: '해금',
      desc: '각성 해금 — 게이지가 차면 자동 발동. 각성 스킬과 궁극기 «' + ((m && m.name) || '') + '» 를 쓴다',
      max: 1
    };
  }

  function cardPool(b) {
    const c = b.char, vs = b.vs, out = [];
    /* 🦇 뱀서류 — 스킬·각성이 없는 모드라 «해금»·«스킬 쿨감» 카드도 없다 (#9130).
       카드는 순수 기본 전투·생존 업그레이드만 나온다. */
    if (!vs.noSkill) {
      /* 1) 잠긴 고유 스킬 해금 — 가장 먼저, 가장 자주 */
      if (!vs.unlock.s1 && c.skills && c.skills[0] && !c.skills[0].soon) out.push(cardForUnlock(c, 's1'));
      if (!vs.unlock.s2 && c.skills && c.skills[1] && !c.skills[1].soon) out.push(cardForUnlock(c, 's2'));
      if (!vs.unlock.s3 && c.s3 && !c.s3.soon) out.push(cardForUnlock(c, 's3'));
      if (!vs.unlock.awk && c.ult) out.push(cardForUnlock(c, 'awk'));
    }
    /* 2) 일반공격 강화 */
    out.push({ k: 'baspd', ico: '⚡', name: '파문 호흡', desc: '기본 공격 속도 +18%', max: 6 });
    out.push({ k: 'barng', ico: '📏', name: '긴 팔', desc: '기본 공격 사거리 +20%', max: 4 });
    out.push({ k: 'bamul', ico: '👊', name: '연격', desc: '기본 공격이 근처의 적을 하나 더 친다', max: 4 });
    /* #9792 — «갈래 주먹»: 한 번 골라 2갈래, 두 번 고르면 3갈래(최대) */
    out.push({ k: 'fork', ico: '👊', name: '갈래 주먹', desc: '평타가 2갈래로 나간다 (한 번 더 고르면 3갈래)', max: 2, fork: true });
    out.push({ k: 'atk', ico: '🔥', name: '공격력 강화', desc: '모든 공격의 위력 +12%', max: 9 });
    /* 3) 생존 */
    out.push({ k: 'move', ico: '👟', name: '빠른 발', desc: '이동 속도 +10%', max: 5 });
    out.push({ k: 'hp', ico: '❤', name: '강인한 육체', desc: '최대 체력 +120 (즉시 회복)', max: 6 });
    out.push({ k: 'heal', ico: '🍷', name: '응급 처치', desc: '지금 체력을 40% 회복한다', max: 99 });
    out.push({ k: 'magnet', ico: '🧲', name: '자석의 힘', desc: '경험치 흡수 범위 +30%', max: 4 });
    out.push({ k: 'xpup', ico: '💎', name: '경험의 대가', desc: '경험치 획득 +15%', max: 4 });
    /* ⚔ 특수 능력·4타 특수기 위력 (#11512) — 스킬을 쓰는 맛이 나게 */
    out.push({ k: 'spow', ico: '⚔️', name: '특수 강화', desc: '특수 능력·4타 특수기 위력 +15%', max: 4 });
    /* ⚸🔥☠ 속성 능력 (#11509) — 적중할 때마다 전기·불·독이 터진다 */
    out.push({ k: 'zap', ico: '🌩', name: '전격', tag: '속성', desc: '적중하면 번개가 주변 적에게 연쇄한다 (Lv 마다 +1마리 · 감전 경직)', max: 5 });
    out.push({ k: 'fire', ico: '🔥', name: '화염', tag: '속성', desc: '적중한 적이 불타 지속 피해 · Lv2 부터 불티가 폭발한다', max: 5 });
    out.push({ k: 'poison', ico: '☠️', name: '맹독', tag: '속성', desc: '적중한 적이 중독되어 지속 피해 · 둔화 (Lv2 부터 중첩)', max: 5 });
    /* 스킬이 없는 모드(뱀서류)는 여기서 끝 — 아래 «숨 고르기»·스킬 강화 카드는 스킬용이다 */
    if (vs.noSkill) return out;
    out.push({ k: 'cdown', ico: '⏱', name: '숨 고르기', desc: '모든 스킬 쿨타임 -12%', max: 5 });
    /* 4) 해금한 스킬 강화 */
    ['s1', 's2', 's3'].forEach(function (slot) {
      if (!slotUnlockedStatic(vs, slot)) return;
      const m = skillMeta(c, slot);
      if (!m || m.soon) return;
      out.push({
        k: slot + 'cd', slot: slot, ico: '⏳', name: ((m.ico || '') + ' ' + m.name).trim() + ' 단련',
        desc: '«' + m.name + '» 쿨타임 -18%', max: 4
      });
    });
    return out;
  }
  function slotUnlockedStatic(vs, slot) {
    if (slot === 's1') return vs.unlock.s1;
    if (slot === 's2') return vs.unlock.s2;
    if (slot === 's3') return vs.unlock.s3;
    return false;
  }

  function levelOf(b, key) { return b.vs.up[key] | 0; }

  function pickCards(b) {
    const pool = cardPool(b).filter(function (c) { return levelOf(b, c.k) < c.max; });
    const unlock = pool.filter(function (c) { return c.k.indexOf('unlock_') === 0; });
    const rest = pool.filter(function (c) { return c.k.indexOf('unlock_') !== 0; });
    const out = [];
    /* 해금 카드는 최소 한 장 — 새 스킬이 열리는 게 가장 큰 재미 */
    if (unlock.length) {
      out.push(unlock.splice((Math.random() * unlock.length) | 0, 1)[0]);
      if (unlock.length && Math.random() < .45) out.push(unlock.splice((Math.random() * unlock.length) | 0, 1)[0]);
    }
    while (out.length < CFG.cards) {
      const src = rest.length ? rest : unlock;
      if (!src.length) break;
      const i = (Math.random() * src.length) | 0;
      out.push(src.splice(i, 1)[0]);
    }
    if (!out.length) out.push({ k: 'heal', ico: '🍷', name: '응급 처치', desc: '지금 체력을 40% 회복한다', max: 99 });
    return out;
  }

  function applyCard(b, card) {
    const vs = b.vs, B = V.B;
    if (card.k.indexOf('unlock_') === 0) {
      if (card.slot === 'awk') vs.unlock.awk = true;
      else vs.unlock[card.slot] = true;
      UI.banner(card.name + ' 해금!', 900);
      SFX.play('buff');
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .6, r2: b.r * 4.2, life: .55, dur: .55, color: '#ffe38a', w: 4 * GS.S });
      addFx(B, { t: 'aura', x: b.x, y: b.y, r: b.r * 2.4, life: .5, dur: .5, color: b.char.color });
      sparks(B, b.x, b.y, 22, '#ffe38a', 1.6);
      if (b.isPlayer) syncButtons();
      return;
    }
    vs.up[card.k] = (vs.up[card.k] | 0) + 1;
    switch (card.k) {
      case 'baspd': vs.cdMul.basic *= .82; break;
      case 'barng': vs.reach *= 1.2; break;
      /* #9792 — 갈래 주먹: 1단계 2갈래 · 2단계(최대) 3갈래 */
      case 'fork': vs.fork = Math.min(2, (vs.fork | 0) + 1); break;
      case 'bamul': vs.multi = Math.min(6, vs.multi + 1); break;
      case 'atk': b.atkMul *= 1.12; break;
      /* ⚔ 특수 강화 (#11512) — 특수 능력·4타 특수기 위력 */
      case 'spow':
        vs.spPow = (vs.spPow || SPOW_BASE) * 1.15;
        break;
      /* ⚸🔥☠ 속성 단계 (#11509) */
      case 'zap': case 'fire': case 'poison':
        vs.el = vs.el || { zap: 0, fire: 0, poison: 0 };
        vs.el[card.k] = Math.min(5, (vs.el[card.k] | 0) + 1);
        break;
      case 'move': b.spdMul = Math.min(1.9, b.spdMul * 1.1); break;
      case 'hp': b.maxHp += 120; healBall(B, b, 120); break;
      case 'heal': healBall(B, b, b.maxHp * .4); break;
      case 'magnet': vs.magnet *= 1.3; break;
      case 'xpup': vs.xpMul *= 1.15; break;
      case 'cdown':
        vs.cdMul.s1 *= .88; vs.cdMul.s2 *= .88; vs.cdMul.ult *= .88;
        break;
      case 's1cd': if (vs.cdMul.s1 > .25) vs.cdMul.s1 *= .82; break;
      case 's2cd': if (vs.cdMul.s2 > .25) vs.cdMul.s2 *= .82; break;
      case 's3cd': if (vs.cdMul.ult > .25) vs.cdMul.ult *= .82; break;
    }
    SFX.play('select');
    addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: b.r * 2.8, life: .4, dur: .4, color: '#8fe9ff', w: 2.6 * GS.S });
    if (b.isPlayer) syncButtons();
  }

  /* AI 동료는 스스로 고른다 — 해금을 우선 */
  function autoCard(b) {
    while (b.vs.queue > 0) {
      const cards = pickCards(b);
      applyCard(b, cards[0]);
      b.vs.queue--;
    }
  }

  /* ---------------- 카드 UI ---------------- */
  function openCards() {
    const b = V.me || V.party[0];
    if (!b || !b.vs || b.vs.queue <= 0 || b.dead) return;
    V.paused = true;
    b.vs.cards = pickCards(b);
    renderCards(b);
    const box = $('vs-cards');
    if (box) box.classList.remove('hidden');
    V.cardOpenAt = performance.now();
    SFX.play('buff');
  }

  /* 카드 탭 — 모바일에서 «잘 안 눌리는» 문제 (#8521)
     · pointerdown 이 카드 안에서 시작된 탭만 인정 (레벨업 순간 이미 누르고 있던 손가락 제외)
     · 손가락이 18px 넘게 움직였으면 스크롤로 보고 무시
     · click 은 pointer 이벤트가 없는 경우(키보드·구형)의 보조로만 */
  function bindCardTap(el, onPick) {
    let pid = null, sx = 0, sy = 0, moved = false, downAt = 0, last = 0;
    const fire = function () {
      const t = performance.now();
      if (t - last < 320) return;
      last = t;
      el.classList.remove('press');
      onPick();
    };
    el.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      pid = ev.pointerId; sx = ev.clientX; sy = ev.clientY; moved = false; downAt = performance.now();
      el.classList.add('press');
      try { el.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    const settle = function (ev, ok) {
      if (pid === null || ev.pointerId !== pid) return;
      pid = null;
      el.classList.remove('press');
      if (!ok || moved) return;
      if (performance.now() - downAt > 1600) return;
      fire();
    };
    el.addEventListener('pointermove', function (ev) {
      if (pid === null || ev.pointerId !== pid) return;
      if (Math.abs(ev.clientX - sx) > 18 || Math.abs(ev.clientY - sy) > 18) moved = true;
    });
    el.addEventListener('pointerup', function (ev) { settle(ev, true); });
    el.addEventListener('pointercancel', function (ev) { settle(ev, false); });
    el.addEventListener('click', function () {
      if (performance.now() - last < 320) return;   /* pointerup 으로 이미 처리 */
      fire();
    });
  }

  function renderCards(b) {
    const list = $('vs-card-list');
    if (!list) return;
    const vs = b.vs;
    list.innerHTML = b.vs.cards.map(function (c, i) {
      const lv = vs.up[c.k] | 0;
      const pips = c.max > 8 ? '' : '<span class="vc-pips">' + Array.from({ length: c.max }, function (_, k) {
        return '<i class="' + (k < lv ? 'on' : '') + '"></i>';
      }).join('') + '</span>';
      return '<button class="vc-card' + (c.tag === '해금' ? ' unlock' : '') + '" type="button" data-i="' + i + '">' +
        '<span class="vc-ico">' + c.ico + '</span>' +
        '<span class="vc-tx"><b>' + c.name + (c.tag ? '<em>' + c.tag + '</em>' : '') + '</b>' +
        '<span>' + c.desc + '</span>' + pips + '</span>' +
        '<span class="vc-lv">' + (c.tag === '해금' ? 'NEW' : (lv + 1) + '/' + c.max) + '</span>' +
        '</button>';
    }).join('');
    list.querySelectorAll('.vc-card').forEach(function (el) {
      bindCardTap(el, function () {
        if (!V || !V.paused) return;
        const i = +el.getAttribute('data-i');
        chooseCard(i);
      });
    });
    const sub = $('vs-card-sub');
    if (sub) sub.textContent = 'Lv.' + vs.lv + ' — 강화를 하나 골라라' + (vs.queue > 1 ? ' · ' + (vs.queue - 1) + '번 더' : '');
    const ttl = $('vs-card-title');
    if (ttl) ttl.textContent = 'LEVEL UP!';
  }

  function chooseCard(i) {
    const b = V.me || V.party[0];
    if (!b || !b.vs || !b.vs.cards) return;
    if (V.remote) {
      vsNetSend('vspick', { k: vsMyKey(), i: i });
      b.vs.cards = null;
      /* 고르고 나서도 전원이 고를 때까지 기다린다 (#8550) */
      renderWait('선택 완료 — 다른 플레이어 선택 대기 중…');
      return;
    }
    if (VN.on && VN.host) { hostPickCard(b, i); return; }
    const card = b.vs.cards[i];
    if (!card) return;
    b.vs.cards = null;
    b.vs.queue = Math.max(0, b.vs.queue - 1);
    applyCard(b, card);
    if (b.vs.queue > 0 && !b.dead) { openCards(); return; }
    closeCards();
  }

  function closeCards() {
    const box = $('vs-cards');
    if (box) box.classList.add('hidden');
    /* 🌀 포탈 판이 떠 있으면 카드가 닫혀도 전장은 계속 멈춰 있다 */
    if (V) V.paused = !!(V.portalOpen || V.pausedByChest);
  }

  /* ============================================================
     🪙 코인 상점 — 기본 능력치 강화 (#9288)
     ------------------------------------------------------------
     · 코인은 경험치 보석을 먹을 때 적에 따라 같이 오른다.
     · 상점은 «게임을 멈추지 않는» 작은 판이다 — 레벨업 카드처럼 전장을 멈추면
       온라인 협동에서 남의 화면까지 멈추기 때문이다. 그래서 판을 열어 둔 채로도
       이동·공격이 그대로 되고, 살 수 있으면 바로 산다.
     · 온라인 협동 — 살림(코인·능력치)은 방장이 들고 있다. 게스트가 사면 방장에게
       «vsbuy» 로 보내고, 방장이 값을 치르고 적용한다. 남의 공은 스냅샷으로 받는다.
     ============================================================ */
  const SHOP = [
    { k: 'atk',   ico: '🔥', nm: '공격력',   max: 10, base: 12, step: 8,  eff: '공격 +10%' },
    { k: 'bas',   ico: '⚡', nm: '공격 속도', max: 8,  base: 10, step: 7,  eff: '평타 쿨 -6%' },
    { k: 'move',  ico: '👟', nm: '이동 속도', max: 8,  base: 8,  step: 6,  eff: '이동 +6%' },
    { k: 'hp',    ico: '❤', nm: '최대 체력', max: 10, base: 10, step: 8,  eff: '체력 +80' },
    { k: 'range', ico: '📏', nm: '사거리',   max: 6,  base: 12, step: 9,  eff: '사거리 +8%' },
    { k: 'multi', ico: '👊', nm: '연격',     max: 3,  base: 25, step: 20, eff: '평타 +1타' }
  ];
  function shopLv(b, k) { return (b && b.vs && b.vs.shop) ? (b.vs.shop[k] | 0) : 0; }
  function shopCost(b, it) { return Math.round(it.base + it.step * shopLv(b, it.k)); }

  /* 강화를 하나 산다 — 코인이 모자라면 false */
  function buyUpgrade(b, k) {
    if (!V || !b || !b.vs || V.over) return false;
    const it = SHOP.find(function (x) { return x.k === k; });
    if (!it) return false;
    const lv = shopLv(b, k);
    if (lv >= it.max) return false;
    const cost = shopCost(b, it);
    if ((b.vs.coin || 0) < cost) {
      if (b.isPlayer) { SFX.play('ui'); UI.banner('🪙 코인이 모자랍니다 (' + cost + ' 필요)', 900); }
      return false;
    }
    b.vs.coin -= cost;
    b.vs.shop[k] = lv + 1;
    switch (k) {
      case 'atk':   b.atkMul *= 1.10; break;
      case 'bas':   b.vs.cdMul.basic *= .94; break;
      case 'move':  b.spdMul = Math.min(2.6, b.spdMul * 1.06); break;
      case 'hp':    b.maxHp += 80; healBall(V.B, b, 80); break;
      case 'range': b.vs.reach *= 1.08; break;
      case 'multi': b.vs.multi = Math.min(8, (b.vs.multi | 0) + 1); break;
    }
    SFX.play('buff');
    addFx(V.B, { t: 'ring', x: b.x, y: b.y, r: b.r * .8, r2: b.r * 2.6, life: .38, dur: .38, color: '#ffd75e', w: 2.4 * GS.S });
    if (b.isPlayer && V.B.nums.length < 18) {
      V.B.nums.push({ x: b.x, y: b.y - b.r - 12, vx: 0, vy: -50, life: .8, max: .8, text: it.ico + ' ' + it.nm + ' Lv.' + (lv + 1), color: '#ffd75e', size: 12 });
    }
    if (b.isPlayer) { renderShop(); updateHud(); }
    return true;
  }

  /* 상점을 누를 수 있게 그린다 — 열려 있을 때만 DOM 을 다시 쓴다 */
  function renderShop() {
    const box = $('vs-shop');
    if (!box || box.classList.contains('hidden')) return;
    const p = V && (V.me || V.party[0]);
    const list = $('vs-shop-list');
    if (!p || !p.vs || !list) return;
    const coin = p.vs.coin | 0;
    const ct = $('vs-shop-coin'); if (ct) ct.textContent = String(coin);
    list.innerHTML = SHOP.map(function (it) {
      const lv = shopLv(p, it.k);
      const maxed = lv >= it.max;
      const cost = shopCost(p, it);
      const can = !maxed && coin >= cost;
      return '<button class="vsb' + (maxed ? ' maxed' : can ? ' can' : ' poor') + '" type="button" data-k="' + it.k + '"' + (maxed ? ' disabled' : '') + '>' +
        '<span class="vsb-ico">' + it.ico + '</span>' +
        '<span class="vsb-tx"><b>' + it.nm + '</b><span>' + it.eff + '</span></span>' +
        '<span class="vsb-lv">Lv.' + lv + '/' + it.max + '</span>' +
        '<span class="vsb-cost">' + (maxed ? 'MAX' : '🪙' + cost) + '</span>' +
        '</button>';
    }).join('');
    [...list.querySelectorAll('.vsb')].forEach(function (el) {
      el.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        shopTap(el.dataset.k);
      });
    });
  }

  /* 사기 — 내 공이면 바로, 온라인 게스트면 방장에게 맡긴다 */
  function shopTap(k) {
    if (!V || V.over) return;
    const b = V.me || V.party[0];
    if (!b || !b.vs) return;
    if (V.remote) {
      const it = SHOP.find(function (x) { return x.k === k; });
      if (!it) return;
      if (shopLv(b, k) >= it.max || (b.vs.coin | 0) < shopCost(b, it)) { SFX.play('ui'); return; }
      vsNetSend('vsbuy', { k: vsMyKey(), u: k });
      SFX.play('ui');
      return;
    }
    buyUpgrade(b, k);
  }

  function openShop() {
    const box = $('vs-shop');
    if (!box) return;
    box.classList.remove('hidden');
    renderShop();
    SFX.play('ui');
  }
  function closeShop() {
    const box = $('vs-shop');
    if (box) box.classList.add('hidden');
  }
  function toggleShop() {
    const box = $('vs-shop');
    if (!box) return;
    if (box.classList.contains('hidden')) openShop(); else closeShop();
  }

  /* ============================================================
     🏺 유물 · 토큰 · 포탈 (#11604 · #11522 · #11533 · #11589)
     ------------------------------------------------------------
     사용자 요청을 그대로 옮긴 것:
       · 적을 잡으면 «낮은 확률» 로 토큰이 떨어진다 (강적·보스는 높은 확률)
       · 10웨이브 브루포드를 잡으면 적 스폰이 멈추고 아레나 «중앙» 에 🌀 포탈이 열린다
       · 포탈에 들어가면 🏺 유물 뽑기(1회 1토큰 · 10회 9토큰)와 🎰 룰렛 도박
       · 일반·희귀·영웅은 그 판만 / 전설·신화는 로비 «유물» 탭에 남아 모든 판
       · 신성은 뽑히면 전설~신화를 전부
     유물 «목록» 은 69b-relics.js 의 RELICS 가 들고 있다 — 여기서는 굴리는 일만 한다.
     ============================================================ */
  const RELIC = {
    /* #11793 — 토큰이 영구 저장(#11731)이 되면서 드롭 확률을 낮췄다: 잡몹 2% · 강적 12% · 보스 100% */
    tokenDrop: .02,        /* 잡몹이 토큰을 떨어뜨릴 확률 */
    tokenElite: .12,       /* 강적 */
    tokenBoss: 1,          /* 중간보스·보스는 반드시 */
    awkDur: 15,            /* 🏺 각성 — «15초 동안 모든 능력치 상승» (#11589) */
    ajaDur: 20,            /* 완전생물 지속(초) */
    charmDur: 18,          /* 아군이 된 적이 버티는 시간(초) */
    dashCd: 3.2,           /* 대시 쿨(초) */
    summonN: 6,            /* 역대 죠죠 소환 수 */
    summonDur: 14,         /* 소환수가 싸우는 시간(초) */
    cost1: 1, cost10: 9
  };

  function relicApi() { return (typeof RELICS !== 'undefined' && RELICS) ? RELICS : null; }

  /* 🎟 토큰 — 사람(방장)이 들고 있다. #11731 부터 한 판이 끝나도 localStorage 에 남는다 */
  const TOKEN_KEY = 'jojo_tokens';
  function loadTokens() {
    try {
      const v = parseInt(localStorage.getItem(TOKEN_KEY) || '0', 10);
      return isFinite(v) && v > 0 ? v : 0;
    } catch (e) { return 0; }
  }
  function saveTokens(n) {
    try { localStorage.setItem(TOKEN_KEY, String(Math.max(0, n | 0))); } catch (e) {}
  }
  function tokenHold() { return V ? (V.me || V.party[0]) : null; }
  function addToken(n, x, y, quiet) {
    const p = tokenHold();
    if (!p || !p.vs || !n) return 0;
    p.vs.token = Math.max(0, (p.vs.token | 0) + (n | 0));
    saveTokens(p.vs.token);
    if (!quiet && V && V.B && V.B.nums.length < 18) {
      V.B.nums.push({ x: (x == null ? p.x : x), y: (y == null ? p.y - p.r - 10 : y), vx: 0, vy: -52, life: .9, max: .9,
        text: (n > 0 ? '+' : '') + n + '🎟', color: '#ffe98a', size: 13 });
    }
    return p.vs.token;
  }
  function tokenNow() { const p = tokenHold(); return (p && p.vs) ? (p.vs.token | 0) : 0; }
  function spendToken(n) {
    const p = tokenHold();
    if (!p || !p.vs || (p.vs.token | 0) < n) return false;
    p.vs.token = (p.vs.token | 0) - n;
    saveTokens(p.vs.token);
    return true;
  }

  /* ---------------- 유물 효과 — 한 곳에서만 해석한다 ----------------
     RELICS 의 fx 키를 그대로 읽는다. 새 유물은 데이터만 넣으면 여기가 알아서 적용한다. */
  function applyRelicFx(b, r) {
    if (!b || !b.vs || !r) return;
    const fx = r.fx || {}, vs = b.vs;
    vs.relic[r.id] = (vs.relic[r.id] | 0) + 1;
    if (fx.atk) { b.atkMul *= 1 + fx.atk; vs.relicFx.atk += fx.atk; }
    if (fx.as) { vs.cdMul.basic = Math.max(.18, vs.cdMul.basic * (1 - fx.as)); vs.relicFx.as += fx.as; }
    if (fx.hp) {
      const add = Math.max(1, Math.round(b.maxHp * fx.hp));
      b.maxHp += add; b.hp += add; vs.relicFx.hp += fx.hp;
    }
    if (fx.range) { vs.reach *= 1 + fx.range; vs.relicFx.range += fx.range; }
    if (fx.bossAtk) vs.relicFx.bossAtk += fx.bossAtk;
    if (fx.mobAtk) vs.relicFx.mobAtk += fx.mobAtk;
    if (fx.token) addToken(fx.token, b.x, b.y - b.r - 8, true);
    if (fx.awaken) vs.relicOpen.awaken = true;
    if (fx.killStack) vs.relicOpen.killStack = true;
    if (fx.dash) vs.relicOpen.dash = true;
    if (fx.vamp) { vs.relicOpen.vampire = true; vs.vamp = Math.max(vs.vamp || 0, fx.vamp); }
    if (fx.rage) vs.relicOpen.rage = true;
    if (fx.summon) vs.relicOpen.summon = true;
    if (fx.creature) vs.relicOpen.creature = true;
  }

  /* 보스·잡몹 추가 피해 — 적이 받는 배율에 얹는다 (적이 만든 뒤에 바뀌어도 다시 훑는다) */
  function foeTakenMul(f, p) {
    if (!f || !p || !p.vs) return 1;
    const fx = p.vs.relicFx || {};
    if ((f.boss || f.midboss) && fx.bossAtk) return 1 + fx.bossAtk;
    if (!f.boss && !f.midboss && !f.elite && fx.mobAtk) return 1 + fx.mobAtk;
    return 1;
  }
  function refreshFoeMul() {
    if (!V) return;
    const p = tokenHold();
    if (!p || !p.vs) return;
    for (const f of V.foes) {
      if (f.dead) continue;
      f.takenMul = (f.baseTaken || 1) * foeTakenMul(f, p);
    }
  }

  /* 로비에서 장착해 둔 전설·신화 — 판이 시작될 때 모든 우리 편에게 */
  function applyLobbyRelics() {
    const A = relicApi();
    if (!V || !A) return;
    V.keepApplied = V.keepApplied || {};
    A.equipped().forEach(function (id) {
      const r = A.get(id);
      if (!r) return;
      /* 🎭 돌가면 — «사용» 을 켰을 때만 뱀파이어 효과가 붙는다 */
      if (id === 'm_mask' && !A.maskOn()) return;
      V.party.forEach(function (b) { if (b.vs) applyRelicFx(b, r); });
      V.keepApplied[id] = 1;
    });
    refreshFoeMul();
  }

  /* ---------------- 뽑기 ---------------- */
  function grantRelic(r) {
    if (!r || !V) return null;
    const A = relicApi();
    const rr = A.rarityOf(r.id);
    const keep = A.isKeep(r.id);
    let applied = false, equippedNow = false;
    V.keepApplied = V.keepApplied || {};
    const fresh = !(V.keepApplied[r.id]);
    if (keep) {
      A.grant(r.id);
      /* 자리가 비어 있으면 바로 장착 — 이번 판에도, 앞으로의 판에도 */
      const slotFree = (r.r === 'legend')
        ? (A.equippedLegend().length < 2 && A.equippedLegend().indexOf(r.id) < 0)
        : (r.r === 'myth' && !A.equippedMyth());
      if (slotFree && !A.clash(A.equippedMyth() || '', r.id)) { A.equip(r.id); equippedNow = true; }
      if (r.id === 'm_mask' && !A.maskOn()) {
        /* 돌가면은 «장착만» 으로는 효과가 없다 — 사용(뱀파이어)까지 켜야 붙는다 */
        applied = false;
      } else if (fresh) {
        V.party.forEach(function (b) { if (b.vs) applyRelicFx(b, r); });
        V.keepApplied[r.id] = 1;
        applied = true;
      }
    } else {
      V.party.forEach(function (b) { if (b.vs) applyRelicFx(b, r); });
      applied = true;
    }
    if (applied) refreshFoeMul();
    const B = V.B, S = GS.S;
    const me = tokenHold();
    if (me) {
      addFx(B, { t: 'ring', x: me.x, y: me.y, r: me.r * .6, r2: me.r * 4.4, life: .55, dur: .55, color: rr.col, w: 4 * S });
      sparks(B, me.x, me.y, 18, rr.col, 1.5);
    }
    return { id: r.id, r: r.r, rar: rr.nm, col: rr.col, nm: r.nm, ico: r.ico, d: r.d,
      keep: keep, applied: applied, equipped: equippedNow };
  }

  /* 신성 — «모든 전설 ~ 신화 유물을 전부 획득» */
  function divineGrant() {
    const A = relicApi();
    if (!A || !V) return { r: 'divine', divine: true, got: [] };
    A.grantAll();
    V.keepApplied = V.keepApplied || {};
    const got = [];
    A.LIST.forEach(function (r) {
      if (!A.RARITY[r.r].keep || r.r === 'divine') return;
      got.push(r.id);
      if (r.id === 'm_mask') return;               /* 돌가면은 «사용» 해야 뱀파이어 */
      if (V.keepApplied[r.id]) return;
      V.party.forEach(function (b) { if (b.vs) applyRelicFx(b, r); });
      V.keepApplied[r.id] = 1;
    });
    refreshFoeMul();
    const B = V.B, S = GS.S, me = tokenHold();
    if (me) {
      B.flash = Math.max(B.flash, .3); B.flashColor = '#ffe98a';
      addFx(B, { t: 'ring', x: me.x, y: me.y, r: me.r, r2: me.r * 7, life: .8, dur: .8, color: '#ffe98a', w: 6 * S });
      sparks(B, me.x, me.y, 40, '#ffe98a', 2.2);
    }
    SFX.play('win');
    UI.banner('✨ 신성 강림 — 전설~신화 전부 획득!', 2200);
    return { r: 'divine', divine: true, got: got };
  }

  function relicDraw(n) {
    if (!V || V.over) return { ok: false, msg: '지금은 뽑을 수 없습니다' };
    const A = relicApi();
    if (!A) return { ok: false, msg: '유물 목록을 읽지 못했습니다' };
    const times = (n | 0) >= 10 ? 10 : Math.max(1, n | 0);
    const cost = times >= 10 ? RELIC.cost10 : RELIC.cost1 * times;
    if (tokenNow() < cost) {
      SFX.play('ui');
      return { ok: false, msg: '🎟 토큰이 모자랍니다 — ' + cost + '개 필요 (지금 ' + tokenNow() + '개)', need: cost, have: tokenNow() };
    }
    spendToken(cost);
    const list = [];
    for (let i = 0; i < times; i++) {
      const roll = A.roll();
      if (roll.divine) { list.push(divineGrant()); continue; }
      const r = A.get(roll.id);
      if (!r) continue;
      const got = grantRelic(r);
      if (got) list.push(got);
    }
    SFX.play('buff');
    updateHud();
    return { ok: true, cost: cost, token: tokenNow(), list: list };
  }

  /* 이번 판에 모은 유물 목록 — 포탈 UI 가 보여 준다 */
  function relicRunList() {
    const A = relicApi();
    const p = tokenHold();
    if (!A || !p || !p.vs) return [];
    const out = [];
    Object.keys(p.vs.relic).forEach(function (id) {
      const r = A.get(id);
      if (!r) return;
      const rr = A.rarityOf(id);
      out.push({ id: id, nm: r.nm, ico: r.ico, d: r.d, r: r.r, rar: rr.nm, col: rr.col, n: p.vs.relic[id] | 0 });
    });
    out.sort(function (a, b) { return A.ORDER.indexOf(b.r) - A.ORDER.indexOf(a.r); });
    return out;
  }

  /* ---------------- 🌀 포탈 ---------------- */
  function portalOf() { return V ? V.portal : null; }
  function openPortalGate(B, from) {
    if (!V || V.over || V.portal) return null;
    const bx = B.bounds;
    const c = { x: bx.x + bx.w * .5, y: bx.y + bx.h * .5 };
    V.portal = { x: c.x, y: c.y, r: 84 * GS.S, t: 0, from: from ? from.char.name : '', wave: V.wave };
    V.portalDone = false;
    V.portalOpen = false;
    V.clearT = 0;                      /* «WAVE CLEAR → 다음 웨이브» 로 넘어가지 않게 */
    const S = GS.S;
    addFx(B, { t: 'ring', x: c.x, y: c.y, r: 10 * S, r2: 150 * S, life: .8, dur: .8, color: '#c9a6ff', w: 6 * S });
    addFx(B, { t: 'shockwave', x: c.x, y: c.y, r: 190 * S, life: .7, dur: .7, color: '#a86bff' });
    sparks(B, c.x, c.y, 30, '#d9b3ff', 1.8);
    B.flash = Math.max(B.flash, .26); B.flashColor = '#c9a6ff';
    UI.banner('🌀 중앙에 포탈이 열렸다 — 들어가라!', 2200);
    SFX.play('buff');
    return V.portal;
  }
  function portalTick(B, dt) {
    const pt = V.portal;
    if (!pt || V.portalOpen) return;
    pt.t += dt;
    if (V.t - (V.portalHintT || -9) > 5) {
      V.portalHintT = V.t;
      if (V.party[0] && !V.party[0].dead) UI.banner('🌀 포탈 — 아레나 가운데로', 1100);
    }
    /* 🎁 포탈 «바로 앞» 에 아직 안 연 보물 상자가 있으면 상자를 먼저 연다 (#11522).
       브루포드는 중앙 근처에서 쓰러질 때가 많아, 상자와 포탈이 겹쳐도
       «상자를 먼저 먹든 포탈을 먼저 타든» 막히지 않게 하는 장치.
       (멀리 떨어진 상자는 상관없다 — 포탈에 들어가면 그냥 열린다) */
    const S = GS.S;
    if (V.chest && !V.chest.got && Math.hypot(V.chest.x - pt.x, V.chest.y - pt.y) < pt.r + 120 * S) return;
    /* «나가기» 로 닫은 뒤에는 한 번 멀어져야 다시 들어간다 — 서 있는 채로 계속 열리지 않게 */
    let inside = false, near = false;
    for (const p of V.party) {
      if (p.dead) continue;
      const d = Math.hypot(p.x - pt.x, p.y - pt.y);
      if (d < pt.r) inside = true;
      if (d < pt.r + 48 * S) near = true;
    }
    if (!near) V.portalArmed = true;
    if (inside && V.portalArmed !== false) { V.portalArmed = false; enterPortal(); }
  }
  /* ============================================================
     🌀 유물의 방 (#11728) — 포탈을 타면 모달이 아니라 «다른 공간» 으로 이동한다
     ------------------------------------------------------------
     · 10웨이브 브루포드 격파 뒤 중앙 포탈에 들어가면 아레나를 잠시 떠나
       포탈 전용 공간(유물의 방)으로 넘어간다. 적은 나오지 않는다.
     · 방 안 3곳: 🏺 유물 뽑기대 · 🎰 룰렛 테이블 · 🌀 나가는 포탈(11웨이브)
     · 아레나의 HP·레벨·유물·코인·토큰·10w 진행 상태는 그대로 보존된다.
     · 온라인 협동 — 방장이 방을 열고 닫으며, 손님 화면도 같은 방을 따라온다.
       (시설 이용은 방장 몫 — 손님이 닿으면 안내만 띄운다)
     ============================================================ */
  function inRelicRoom() { return !!(V && V.room === 'relic'); }
  function relicRoomBounds() {
    const W = GS.W, H = GS.H;
    let top = 112;
    try {
      const hud = $('vs-hud');
      if (hud && !hud.classList.contains('hidden')) { const r = hud.getBoundingClientRect(); if (r.height > 0) top = Math.max(top, Math.ceil(r.bottom) + 4); }
      const pp = $('vs-party');
      if (pp && !pp.classList.contains('hidden')) { const r2 = pp.getBoundingClientRect(); if (r2.height > 0) top = Math.max(top, Math.ceil(r2.bottom) + 4); }
    } catch (e) {}
    const bot = 104;
    const x = 8, y = top, w = Math.max(120, W - 16), h = Math.max(160, H - top - bot);
    /* ww/wh 를 화면 크기와 같게 두어 카메라가 1:1 로 방 전체를 비춘다 */
    return { x: x, y: y, w: w, h: h, ww: W, wh: H, k: 1, n: V.party.length, room: true };
  }
  function relicRoomStations(bx) {
    const r = Math.max(44, 58 * GS.S);
    return [
      { id: 'draw', x: bx.x + bx.w * .25, y: bx.y + bx.h * .30, r: r, ico: '🏺', nm: '유물 뽑기대', sub: '1회 🎟1 · 10회 🎟9' },
      { id: 'rou',  x: bx.x + bx.w * .75, y: bx.y + bx.h * .30, r: r, ico: '🎰', nm: '룰렛 테이블', sub: '빨강·검정 ×2 · 초록 ×36' },
      { id: 'exit', x: bx.x + bx.w * .50, y: bx.y + bx.h * .80, r: r * 1.06, ico: '🌀', nm: '나가는 포탈', sub: '다음 웨이브 11 ▶' }
    ];
  }
  function roomSpawnPos(bx) { return { x: bx.x + bx.w * .5, y: bx.y + bx.h * .53 }; }

  function enterPortal() {
    if (!V || !V.portal || V.room === 'relic' || V.over) return false;
    enterRelicRoom();
    return true;
  }
  function enterRelicRoom(quiet) {
    if (!V || V.room === 'relic') return false;
    const B = V.B;
    if (!V.arenaBounds) V.arenaBounds = B.bounds;
    V.room = 'relic';
    V.portalOpen = true;
    V.portalRoomT = 0;
    V.portalArmed = false;
    V.paused = false;
    V.pausedByPortal = false;
    V.roomSt = { armed: {}, hintT: 0 };
    B.bounds = relicRoomBounds();
    const bx = B.bounds, sp = roomSpawnPos(bx);
    const n = V.party.length;
    V.party.forEach(function (p, i) {
      const a = -Math.PI / 2 + (n <= 1 ? 0 : (i / n) * TAU);
      const rr = n <= 1 ? 0 : 44 * GS.S;
      p.x = clamp(sp.x + Math.cos(a) * rr, bx.x + p.r, bx.x + bx.w - p.r);
      p.y = clamp(sp.y + Math.sin(a) * rr, bx.x + p.r, bx.x + bx.h - p.r);
      p.vx = 0; p.vy = 0; p.move.x = 0; p.move.y = 0;
    });
    B.camZ = 1;
    snapCamera(B);
    if (!quiet) {
      SFX.play('select');
      UI.banner('🌀 유물의 방', 1400);
    }
    syncRoomHud(true);
    updateHud();
    return true;
  }
  function exitRelicRoom() {
    if (!V || V.room !== 'relic') return false;
    const B = V.B;
    try { if (typeof PORTAL_UI !== 'undefined' && PORTAL_UI && PORTAL_UI.close) PORTAL_UI.close(); } catch (e) {}
    V.room = 'arena';
    V.portalOpen = false;
    V.portalRoomT = 0;
    V.roomSt = null;
    V.portal = null;
    V.portalDone = true;
    V.portalArmed = false;
    if (V.arenaBounds) { B.bounds = V.arenaBounds; V.arenaBounds = null; }
    else B.bounds = computeBounds(V.party.length, { survive: true, partyN: V.party.length });
    const bx = B.bounds;
    const c = { x: bx.x + bx.w * .5, y: bx.y + bx.h * .5 };
    const n = V.party.length;
    V.party.forEach(function (p, i) {
      const a = -Math.PI / 2 + (n <= 1 ? 0 : (i / n) * TAU);
      p.x = clamp(c.x + Math.cos(a) * 36 * GS.S, bx.x + p.r, bx.x + bx.w - p.r);
      p.y = clamp(c.y + Math.sin(a) * 22 * GS.S, bx.x + p.r, bx.x + bx.h - p.r);
      p.vx = 0; p.vy = 0; p.move.x = 0; p.move.y = 0;
    });
    B.camZ = 1;
    snapCamera(B);
    syncRoomHud(false);
    if (!V.over) nextWave();          /* 🌀 나가는 포탈 → 본래 아레나에서 11웨이브 즉시 시작 */
    updateHud();
    return true;
  }
  function syncRoomHud(on) {
    const el = $('vs-room-exit');
    if (el) el.classList.toggle('hidden', !on);
    const w = $('vs-room-title');
    if (w) w.classList.toggle('hidden', !on);
  }
  function relicRoomTick(B, dt) {
    const S = GS.S;
    V.t += dt;
    V.portalRoomT = (V.portalRoomT || 0) + dt;
    B.now += dt; B.t += dt;
    tickCamera(B, dt);
    const st = V.roomSt || (V.roomSt = { armed: {}, hintT: 0 });
    const bx = B.bounds;
    const panelOpen = !!(typeof PORTAL_UI !== 'undefined' && PORTAL_UI && PORTAL_UI.isOpen && PORTAL_UI.isOpen());
    const me = V.me || V.party[0];
    for (const p of V.party) {
      if (p.dead) { p.vx = 0; p.vy = 0; continue; }
      let mx = 0, my = 0;
      if (p === V.me && !GS.auto) { mx = INPUT.x || 0; my = INPUT.y || 0; }
      else if (p.netCtl) { mx = p.netCtl.x || 0; my = p.netCtl.y || 0; }
      else if (p.vsAlly && me && p !== me && !me.dead) {
        /* AI 동료 — 방 안에서도 나를 졸졸 따라온다 */
        const dx = me.x - p.x, dy = me.y - p.y, dd = Math.hypot(dx, dy);
        if (dd > 48 * S) { mx = dx / dd; my = dy / dd; }
      }
      if (panelOpen) { mx = 0; my = 0; }
      const spd = p.spdMul || 1;
      p.vx += mx * ACC * S * spd * 1.5 * dt;
      p.vy += my * ACC * S * spd * 1.5 * dt;
      const damp = Math.exp(-DRAG * dt);
      p.vx *= damp; p.vy *= damp;
      const v = Math.hypot(p.vx, p.vy), vmax = MAXV * S * spd * 1.4;
      if (v > vmax) { p.vx *= vmax / v; p.vy *= vmax / v; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (Math.abs(mx) + Math.abs(my) > .25) p.face = Math.atan2(my, mx);
      p.x = clamp(p.x, bx.x + p.r, bx.x + bx.w - p.r);
      p.y = clamp(p.y, bx.x + p.r, bx.x + bx.h - p.r);
    }
    if (!panelOpen) relicRoomStationsTick(bx);
    /* 방 안에서도 반짝임·링 효과가 사라지게 (유물 뽑기 효과 등) */
    try { updateVisuals(B, dt); } catch (e) {}
  }
  function relicRoomStationsTick(bx) {
    const st = V.roomSt;
    if (!st) return;
    const me = V.me || V.party[0];
    if (!me || me.dead) return;
    const stations = relicRoomStations(bx);
    for (const s of stations) {
      const d = Math.hypot(me.x - s.x, me.y - s.y);
      const inside = d < s.r + me.r * .3;
      if (!inside) { st.armed[s.id] = true; continue; }
      if (!st.armed[s.id]) continue;
      st.armed[s.id] = false;
      if (s.id === 'exit') { exitRelicRoom(); return; }
      if (V.remote || (VN.on && !VN.host)) { UI.banner('🌀 온라인 협동에서는 방장이 이용한다', 1300); continue; }
      if (s.id === 'draw' || s.id === 'rou') {
        if (typeof PORTAL_UI !== 'undefined' && PORTAL_UI && PORTAL_UI.openStation) PORTAL_UI.openStation(s.id);
        SFX.play('select');
      }
    }
  }
  /* 나가기 — goNext=true 면 방을 떠나 11웨이브 시작 / false 면 패널만 닫고 방에 남는다 */
  function leavePortal(goNext) {
    if (!V) return false;
    try { if (typeof PORTAL_UI !== 'undefined' && PORTAL_UI && PORTAL_UI.close) PORTAL_UI.close(); } catch (e) {}
    if (goNext) {
      if (V.room === 'relic') exitRelicRoom();
      else if (V.portal) {
        V.portal = null; V.portalDone = true; V.portalOpen = false;
        if (!V.over) nextWave();
      }
    }
    updateHud();
    return true;
  }

  /* ---------------- 🏺 판 안에서 쓰는 유물 능력 ---------------- */
  function relicDash() {
    const p = V && (V.me || V.party[0]);
    if (!p || p.dead || !p.vs || !p.vs.relicOpen.dash || V.over) return false;
    if (p.vs.dashCd > 0) return false;
    p.vs.dashCd = RELIC.dashCd;
    let dx = 0, dy = 0;
    try { dx = INPUT.x || 0; dy = INPUT.y || 0; } catch (e) {}
    if (!dx && !dy) { dx = Math.cos(p.face); dy = Math.sin(p.face); }
    const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    p.invulnT = Math.max(p.invulnT, .45);
    pushBall(p, dx, dy, 1180 * GS.S);
    const B = V.B, S = GS.S;
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r * .5, r2: p.r * 3.2, life: .34, dur: .34, color: '#8fe9ff', w: 3 * S });
    sparks(B, p.x, p.y, 12, '#dff4ff', 1.4);
    SFX.play('whiff');
    return true;
  }
  function relicAwaken() {
    const p = V && (V.me || V.party[0]);
    if (!p || p.dead || !p.vs || !p.vs.relicOpen.awaken || V.over) return false;
    if (p.awkT > 0) return false;
    if (p.awk < AWK.max - .01) return false;
    const S = GS.S, B = V.B;
    p.awk = 0;
    p.awkT = RELIC.awkDur;                       /* 엔진이 피해 +25% · 이동 +18% 를 얹는다 */
    p.buffAtkT = RELIC.awkDur;
    p.buffSpdT = RELIC.awkDur;
    if (p.vs.awkMul == null) {
      p.vs.awkMul = p.vs.cdMul.basic;
      p.vs.cdMul.basic = Math.max(.18, p.vs.cdMul.basic * .55);
    }
    /* «모든 능력치» — 사거리까지 조금 늘렸다가 끝나면 되돌린다 */
    if (p.vs.awkReach == null) {
      p.vs.awkReach = p.vs.reach;
      p.vs.reach *= 1.2;
    }
    p.vs.awkBuffT = RELIC.awkDur;
    B.flash = Math.max(B.flash, .22); B.flashColor = '#d9b3ff';
    B.shake = Math.max(B.shake, 10 * S);
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r * .7, r2: p.r * 5.4, life: .62, dur: .62, color: '#d9b3ff', w: 5 * S });
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r * 1.2, r2: p.r * 3.6, life: .46, dur: .46, color: '#ffe38a', w: 3 * S });
    sparks(B, p.x, p.y, 30, '#d9b3ff', 1.9);
    UI.banner('⚡ 각성 — 15초 모든 능력치 상승!', 1500);
    SFX.play('go');
    updateHud();
    return true;
  }
  /* ⭐ 역대 죠죠 소환 — 1판에 한 번 */
  function relicSummon() {
    const p = V && (V.me || V.party[0]);
    if (!p || p.dead || !p.vs || !p.vs.relicOpen.summon || p.vs.starUsed || V.over) return false;
    p.vs.starUsed = true;
    const B = V.B, S = GS.S;
    /* 역대 죠죠 — 1부 죠나단부터 6부 죠린까지 (2부는 joseph2) */
    const pool = ['jonathan', 'joseph2', 'jotaro', 'josuke', 'giorno', 'jolyne'].filter(function (id) {
      return typeof CHAR_BY_ID !== 'undefined' && CHAR_BY_ID[id];
    });
    let n = 0;
    pool.slice(0, RELIC.summonN).forEach(function (id, i) {
      const a = spawnBall(B, id, { team: 0, isPlayer: false });
      if (!a) return;
      a.vsAlly = true;
      a.vsSummon = true;
      a.summonT = RELIC.summonDur;
      a.r = a.char.r * S;
      a.hp = a.maxHp = a.char.hp;
      vsInit(a, false);
      a.awkCineSeen = true;
      const ang = -Math.PI / 2 + (i / Math.max(1, pool.length)) * TAU;
      a.x = clamp(p.x + Math.cos(ang) * 62 * S, B.bounds.x + a.r, B.bounds.x + B.bounds.w - a.r);
      a.y = clamp(p.y + Math.sin(ang) * 62 * S, B.bounds.y + a.r, B.bounds.y + B.bounds.h - a.r);
      a.vx = 0; a.vy = 0;
      a.invulnT = 1.2;
      B.balls.push(a);
      V.party.push(a);
      addFx(B, { t: 'ring', x: a.x, y: a.y, r: a.r * .5, r2: a.r * 3, life: .5, dur: .5, color: a.char.color, w: 3 * S });
      n++;
    });
    B.flash = Math.max(B.flash, .24); B.flashColor = '#ffe38a';
    UI.banner('⭐ 역대 죠죠 강림! ' + n + '인', 1700);
    SFX.play('go');
    updatePartyUi();
    return n;
  }
  /* 💎 에이자의 적석 — 1회용 완전생물 */
  function relicCreature() {
    const p = V && (V.me || V.party[0]);
    if (!p || p.dead || !p.vs || V.over) return { ok: false, msg: '' };
    const A = relicApi();
    if (!A || !A.own('m_aja')) return { ok: false, msg: '💎 에이자의 적석이 없습니다' };
    /* 판 안에서 이미 썼는가 */
    if (p.vs.ajaUsed) return { ok: false, msg: '이번 판에 이미 사용했습니다' };
    const res = A.useAja();
    if (!res.ok) return res;
    p.vs.ajaUsed = true;
    p.vs.ajaT = RELIC.ajaDur;
    p.vs.ajaSave = { atk: p.atkMul, hp: p.maxHp, spd: p.spdMul, reach: p.vs.reach, cd: p.vs.cdMul.basic,
      rage: (p.vs.rageMul || 1), awkMul: p.vs.awkMul, awkReach: p.vs.awkReach };   /* 끝나면 이 배율로 되돌린다 */
    p.atkMul = p.vs.ajaSave.atk * 100;
    p.maxHp = Math.max(1, Math.round(p.vs.ajaSave.hp * 100));
    p.hp = p.maxHp;
    p.spdMul = p.vs.ajaSave.spd * 1.8;
    p.vs.reach = p.vs.ajaSave.reach * 2.5;
    p.vs.cdMul.basic = Math.max(.1, p.vs.ajaSave.cd * .3);
    p.invulnT = Math.max(p.invulnT, 2.0);
    const n = charmNear(p, 620 * GS.S);
    const B = V.B, S = GS.S;
    B.flash = Math.max(B.flash, .4); B.flashColor = '#ffe98a';
    B.shake = Math.max(B.shake, 16 * S);
    addFx(B, { t: 'ring', x: p.x, y: p.y, r: p.r, r2: 640 * S, life: .9, dur: .9, color: '#ffe98a', w: 8 * S });
    addFx(B, { t: 'shockwave', x: p.x, y: p.y, r: 680 * S, life: .8, dur: .8, color: '#ffe98a' });
    sparks(B, p.x, p.y, 40, '#fff6cf', 2.4);
    UI.banner('💎 완전생물 — 모든 능력치 100배! ' + (n ? '적 ' + n + '명 아군화' : ''), 2200);
    SFX.play('win');
    updateHud();
    return { ok: true, charmed: n, left: res.left };
  }
  /* 주변의 적을 아군으로 — 아군이 된 적은 다른 적을 공격한다 */
  function charmNear(p, radius) {
    if (!V) return 0;
    let n = 0;
    for (const f of V.foes) {
      if (f.dead || f.vsCharm) continue;
      if (Math.hypot(f.x - p.x, f.y - p.y) > radius + f.r) continue;
      f.vsCharm = true;
      f.charmT = RELIC.charmDur;
      f.team = 0;
      f.invulnT = 1e6;              /* 아군이 된 몸은 우리 공격에 맞지 않는다 */
      f.stun = 0; f.vsBind = null; f.vsChain = null;
      f.bp = null; f.dashPhase = null; f.swingT = 0; f.tongT = 0; f.jz = 0;
      f.touchCd = .4;
      n++;
      addFx(V.B, { t: 'ring', x: f.x, y: f.y, r: f.r * .5, r2: f.r * 3, life: .5, dur: .5, color: '#ffe98a', w: 3 * GS.S });
    }
    if (n) refreshFoeMul();
    return n;
  }
  /* 아군이 된 적 — 다른 적을 쫓아가 때린다 */
  function charmControl(B, b, dt) {
    b.touchCd = Math.max(0, (b.touchCd || 0) - dt);
    let tgt = null, bd = Infinity;
    for (const f of V.foes) {
      if (f === b || f.dead || f.vsCharm) continue;
      const d = dist2(b.x, b.y, f.x, f.y);
      if (d < bd) { bd = d; tgt = f; }
    }
    const S = GS.S;
    let tx = 0, ty = 0;
    if (tgt) {
      const d = Math.sqrt(bd) || 1;
      tx = (tgt.x - b.x) / d; ty = (tgt.y - b.y) / d;
      b.face = Math.atan2(ty, tx);
      if (d < tgt.r + b.r + 4 && b.touchCd <= 0) {
        b.touchCd = .7;
        dealDamage(B, tgt, Math.max(3, Math.round(b.dmg * 1.8)), b,
          { raw: true, noHamon: true, noElem: true, tag: 'charm', silent: true, kill: 1 });
        sparks(B, tgt.x, tgt.y, 6, '#ffe98a', .9);
      }
    } else {
      const lead = V.party[0];
      if (lead && !lead.dead) {
        const d = Math.hypot(lead.x - b.x, lead.y - b.y) || 1;
        if (d > 90 * S) { tx = (lead.x - b.x) / d; ty = (lead.y - b.y) / d; }
      }
    }
    const spd = b.spd * S * 1.15;
    const k = Math.min(1, dt * 5);
    b.vx += (tx * spd - b.vx) * k;
    b.vy += (ty * spd - b.vy) * k;
    b.x += b.vx * dt; b.y += b.vy * dt;
    const bx = B.bounds, r = b.r;
    b.x = clamp(b.x, bx.x + r, bx.x + bx.w - r);
    b.y = clamp(b.y, bx.y + r, bx.y + bx.h - r);
  }

  /* 유물로 열린 것들의 시계 — 매 프레임 */
  function relicTick(dt) {
    if (!V) return;
    const me = V.me || V.party[0];
    /* 💨 대시 쿨 */
    for (const b of V.party) {
      if (b.vs && b.vs.dashCd > 0) b.vs.dashCd = Math.max(0, b.vs.dashCd - dt);
    }
    /* 🏺 각성 — 15초가 끝나면 평타 속도를 원래대로 */
    if (me && me.vs && me.vs.awkBuffT > 0) {
      me.vs.awkBuffT = Math.max(0, me.vs.awkBuffT - dt);
      if (me.vs.awkBuffT <= 0 && me.vs.awkMul != null) {
        me.vs.cdMul.basic = me.vs.awkMul;
        me.vs.awkMul = null;
        if (me.vs.awkReach != null) { me.vs.reach = me.vs.awkReach; me.vs.awkReach = null; }
      }
    }
    /* ⭐ 죠스타 가문의 증표 — «분노»: 체력이 낮을수록 강해진다 (최대 +80%) */
    if (me && me.vs && me.vs.relicOpen.rage && !me.dead) {
      const ratio = clamp(me.hp / Math.max(1, me.maxHp), 0, 1);
      const want = 1 + (1 - ratio) * .8;
      const cur = me.vs.rageMul || 1;
      me.atkMul *= want / cur;
      me.vs.rageMul = want;
    }
    /* 💎 완전생물 — 시간이 다 되면 원래 몸으로 */
    if (me && me.vs && me.vs.ajaT > 0) {
      me.vs.ajaT = Math.max(0, me.vs.ajaT - dt);
      if (me.vs.ajaT <= 0 && me.vs.ajaSave) {
        me.atkMul = me.vs.ajaSave.atk;
        me.maxHp = me.vs.ajaSave.hp;
        me.hp = Math.min(me.hp, me.maxHp);
        me.spdMul = me.vs.ajaSave.spd;
        me.vs.reach = me.vs.ajaSave.reach;
        me.vs.cdMul.basic = me.vs.ajaSave.cd;
        me.vs.rageMul = me.vs.ajaSave.rage || 1;   /* 분노 배율도 같이 되돌린다 */
        me.vs.ajaSave = null;
        UI.banner('💎 완전생물 종료', 1100);
      }
    }
    /* ⭐ 소환수 — 시간이 다 되면 돌아간다 */
    for (let i = V.party.length - 1; i >= 0; i--) {
      const b = V.party[i];
      if (!b.vsSummon) continue;
      b.summonT = (b.summonT || 0) - dt;
      if (b.summonT > 0 && !b.dead) continue;
      V.party.splice(i, 1);
      const k = V.B.balls.indexOf(b);
      if (k >= 0) V.B.balls.splice(k, 1);
      addFx(V.B, { t: 'poof', x: b.x, y: b.y, r: b.r * 2, life: .35, dur: .35, color: b.char.color });
      updatePartyUi();
    }
    /* 🌀 아군이 된 적 — 시간이 다 되면 사라진다 */
    for (let i = V.foes.length - 1; i >= 0; i--) {
      const f = V.foes[i];
      if (!f.vsCharm) continue;
      f.charmT = (f.charmT || 0) - dt;
      if (f.charmT > 0 && !f.dead) continue;
      f.dead = true;
      const k = V.B.balls.indexOf(f);
      if (k >= 0) V.B.balls.splice(k, 1);
      V.foes.splice(i, 1);
      addFx(V.B, { t: 'poof', x: f.x, y: f.y, r: f.r * 2.2, life: .32, dur: .32, color: '#ffe98a' });
    }
  }

  /* ============================================================
     HUD
     ============================================================ */
  function fmtTime(t) {
    t = Math.max(0, Math.floor(t));
    return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  }

  function updateHud() {
    if (!V) return;
    const hud = $('vs-hud');
    if (hud) hud.classList.remove('hidden');
    const p = V.me || V.party[0];
    const tEl = $('vs-time'); if (tEl) tEl.textContent = fmtTime(V.B.t);
    const wEl = $('vs-wave'); if (wEl) wEl.textContent = String(V.wave);
    const kEl = $('vs-kill'); if (kEl) kEl.textContent = String(V.kills);
    const lEl = $('vs-lv'); if (lEl && p) lEl.textContent = String(p.vs.lv);
    /* 🪙 코인 · 🎟 토큰 · 남은 적 (#9288 · #11604) */
    const cEl = $('vs-coin'); if (cEl && p) cEl.textContent = String(p.vs.coin | 0);
    const tk = $('vs-token'); if (tk && p) tk.textContent = String(p.vs.token | 0);
    const rEl = $('vs-remain');
    if (rEl) {
      /* 🏛 30웨이브 DIO — «이번 군단에 남은 적» 을 그대로 보여 준다 (#11281) */
      const dl = (V.dio && (V.dio.ph === 1 || V.dio.ph === 2)) ? dioLeft() : -1;
      rEl.textContent = String(dl >= 0 ? dl : Math.max(0, (V.waveTotal - V.waveSpawned)) + foeCount());
    }
    const wm = $('vs-wave-cap');
    if (wm) wm.textContent = (V.dio && (V.dio.ph === 1 || V.dio.ph === 2))
      ? (V.dio.killed | 0) + '/' + (V.dio.tot | 0) + ' 군단'
      : V.waveSpawned + '/' + V.waveTotal;
    const wf = $('vs-wave-fill');
    if (wf) {
      const frac = (V.dio && (V.dio.ph === 1 || V.dio.ph === 2))
        ? (V.dio.tot ? (V.dio.killed | 0) / (V.dio.tot | 0) : 0)
        : (V.waveTotal ? V.waveSpawned / V.waveTotal : 0);
      wf.style.width = clamp(frac, 0, 1) * 100 + '%';
    }
    syncSkip();
    const xp = $('vs-xp');
    if (xp && p) xp.style.width = clamp(p.vs.xp / p.vs.need, 0, 1) * 100 + '%';
    const xt = $('vs-xp-txt');
    if (xt && p) xt.textContent = Math.floor(p.vs.xp) + ' / ' + p.vs.need;
    syncButtons();
    syncSkillToggle();
    syncSpecialBtn();            /* ⚔️ 특수 능력 버튼 — 이름 · 쿨 · 게이지 (#9842) */
    syncRelicHud();              /* 🏺 유물 버튼 — 각성 · 대시 · 소환 · 완전생물 (#11589) */
  }

  /* 🏺 유물 HUD — 가진 유물의 버튼만 보인다 */
  function syncRelicHud() {
    const p = V && (V.me || V.party[0]);
    if (!p || !p.vs) return;
    const ro = p.vs.relicOpen || {};
    const A = relicApi();
    const show = function (id, on) {
      const el = $(id);
      if (!el) return null;
      if (el.classList.contains('hidden') !== !on) el.classList.toggle('hidden', !on);
      return el;
    };
    /* ⚡ 각성 — 게이지를 채우면 불이 들어온다 */
    const aw = show('vs-awkb', !!ro.awaken);
    if (aw) {
      const fill = $('vs-awkfill');
      if (fill) fill.style.width = clamp(p.awkT > 0 ? p.awkT / RELIC.awkDur : p.awk / AWK.max, 0, 1) * 100 + '%';
      const ready = p.awkT <= 0 && p.awk >= AWK.max - .01;
      if (aw.classList.contains('ready') !== ready) aw.classList.toggle('ready', ready);
      const on = p.awkT > 0;
      if (aw.classList.contains('on') !== on) aw.classList.toggle('on', on);
    }
    /* 💨 대시 — 쿨이 돌면 흐려진다 */
    const db = show('vs-dashb', !!ro.dash);
    if (db) {
      const cd = p.vs.dashCd || 0;
      const cool = cd > 0;
      if (db.classList.contains('cool') !== cool) db.classList.toggle('cool', cool);
      const b = db.querySelector('b');
      if (b) b.textContent = cool ? cd.toFixed(1) + 's' : '대시';
    }
    /* ⭐ 역대 죠죠 소환 — 1판에 한 번 */
    const sb = show('vs-starb', !!ro.summon);
    if (sb) {
      const used = !!p.vs.starUsed;
      if (sb.classList.contains('cool') !== used) sb.classList.toggle('cool', used);
      const b = sb.querySelector('b');
      if (b) b.textContent = used ? '사용됨' : '소환';
    }
    /* 💎 에이자의 적석 — 1회용 */
    const ab = show('vs-ajab', !!(A && A.own('m_aja') && !p.vs.ajaUsed));
    if (ab) {
      const on = p.vs.ajaT > 0;
      if (ab.classList.contains('on') !== on) ab.classList.toggle('on', on);
    }
  }

  /* #9721 — «다음 웨이브» 건너뛰기 칩 보이기/숨기기.
     웨이브가 바뀌면 다시 10초를 기다리고, 마지막 웨이브에서는 숨긴다. */
  function syncSkip() {
    const el = $('vs-skip');
    if (!el || !V) return;
    const show = canSkipWave();
    const hidden = el.classList.contains('hidden');
    if (show === hidden) {                 /* 상태가 바뀔 때만 DOM 을 건드린다 */
      el.classList.toggle('hidden', !show);
      const hud = $('hud');
      if (hud) hud.classList.toggle('vs-skip-on', show);
    }
  }

  /* 스킬 버튼 — 잠김일 때는 자물쇠, 열렸을 때는 진짜 기술 이름 */
  function syncButtons() {
    if (!V) return;
    const p = V.me || V.party[0];
    if (!p || !UI || !UI.el) return;
    const vs = p.vs;
    /* 🦇 뱀서류 — 스킬·각성 버튼은 숨겨져 있다 (#9130). 건드리지 않는다. */
    if (!vs || vs.noSkill) return;
    const c = p.char;
    const labels = (typeof SKILL_LABELS !== 'undefined' && SKILL_LABELS[c.id]) || ['스킬1', '스킬2'];
    setBtn(UI.el.s1, slotUnlocked(p, 's1'), labels[0]);
    setBtn(UI.el.s2, slotUnlocked(p, 's2'), labels[1]);
    setBtn(UI.el.ult, slotUnlocked(p, 'ult'), (c.s3 && !c.s3.soon) ? '3번' : '3번');
    const sp = UI.el.sp;
    if (sp) {
      const on = !!vs.unlock.awk;
      if (sp.classList.contains('locked') === on) sp.classList.toggle('locked', !on);
      const lbl = sp.querySelector('.lbl');
      if (lbl && lbl.textContent !== (on ? '각성' : '잠금')) lbl.textContent = on ? '각성' : '잠금';
    }
  }
  function setBtn(el, on, label) {
    if (!el) return;
    if (el.classList.contains('locked') === on) el.classList.toggle('locked', !on);
    const lbl = el.querySelector('.lbl');
    if (!lbl) return;
    const want = on ? label : '잠금';
    if (lbl.textContent !== want) lbl.textContent = want;
  }

  /* ✦ 스킬자동 칩 — 지금 상태를 그대로 보여 준다 (#9001) */
  function syncSkillToggle() {
    const el = $('vs-ska');
    if (!el) return;
    /* 🦇 뱀서류에 스킬이 없으므로 «스킬자동» 칩도 쓰지 않는다 (#9130) */
    if (V && V.party && V.party[0] && V.party[0].vs && V.party[0].vs.noSkill) return;
    const forced = !!GS.auto;
    const on = forced || skillAuto;
    const sig = (forced ? 'w' : (skillAuto ? '1' : '0'));
    if (el.__sig === sig) return;          /* 매 프레임 불려도 DOM 은 한 번만 */
    el.__sig = sig;
    el.classList.toggle('on', on && !forced);
    el.classList.toggle('off', !on || forced);
    el.classList.toggle('watch', forced);
    const t = el.querySelector('b');
    if (t) t.textContent = forced ? '관전' : (skillAuto ? '스킬자동 ON' : '스킬자동 OFF');
    el.setAttribute('aria-pressed', (skillAuto && !forced) ? 'true' : 'false');
    el.title = forced
      ? 'AUTO(관전) 중에는 모두 자동 — 먼저 AUTO 를 끄세요'
      : (skillAuto ? '눌러서 스킬 자동을 끄기 (직접 쓰기)' : '눌러서 스킬 자동을 켜기');
  }

  function updatePartyUi() {
    if (!V) return;
    const box = $('vs-party');
    if (!box) return;
    const list = V.party.filter(function (b) { return !b.vsSummon; });   /* 소환수는 칩으로 세지 않는다 */
    if (list.length <= 1) { box.classList.add('hidden'); box.innerHTML = ''; return; }
    box.classList.remove('hidden');
    /* 처음 한 번만 만든다 */
    if (box.children.length !== list.length) {
      box.innerHTML = list.map(function (b, i) {
        return '<div class="vp-chip" data-i="' + i + '" style="--c:' + b.char.color + '">' +
          '<span class="vp-av"><img alt="" src="' + ((typeof AVATARS !== 'undefined' && AVATARS[b.char.id]) || '') + '"></span>' +
          '<span class="vp-meta"><b>' + (b === (V.me || V.party[0]) ? '나' : (b.char.short || b.char.name)) + '<i class="vp-lv"></i></b>' +
          '<span class="vp-hp"><i></i></span></span></div>';
      }).join('');
    }
    [...box.children].forEach(function (el, i) {
      const b = list[i];
      if (!b) return;
      const hp = el.querySelector('.vp-hp i');
      if (hp) hp.style.width = clamp(b.hp / b.maxHp, 0, 1) * 100 + '%';
      const lv = el.querySelector('.vp-lv');
      if (lv) lv.textContent = 'Lv' + b.vs.lv;
      el.classList.toggle('dead', !!b.dead);
      el.classList.toggle('me', b === (V.me || V.party[0]));
    });
  }

  /* ============================================================
     결과 화면
     ============================================================ */
  function loadBest() {
    try {
      const raw = localStorage.getItem('jojo_vs_best');
      if (!raw) return null;
      const o = JSON.parse(raw);
      if (!o || typeof o.t !== 'number') return null;
      return o;
    } catch (e) { return null; }
  }
  function saveBest(rec) {
    try { localStorage.setItem('jojo_vs_best', JSON.stringify(rec)); } catch (e) {}
  }

  /* 결과 화면 — 지다(생존 종료)와 이기다(30웨이브 클리어)가 같은 틀을 쓴다 (#9334) */
  function showResult(win) {
    if (!V || V.over) return;
    V.over = true;
    try { document.body.classList.remove('dio-esc-cine'); } catch (e) {}
    V.paused = false;
    closeCards();
    closeShop();
    /* 🌀 포탈 판·유물의 방이 떠 있었으면 함께 닫는다 */
    V.portalOpen = false;
    V.room = 'arena';
    V.roomSt = null;
    try { if (typeof PORTAL_UI !== 'undefined' && PORTAL_UI && PORTAL_UI.close) PORTAL_UI.close(); } catch (e) {}
    syncRoomHud(false);
    const B = V.B;
    B.over = true;                    /* 추가 피해·스킬 정지 */
    const p = V.me || V.party[0];
    const t = B.t, lv = p ? p.vs.lv : 1, kills = V.kills;
    const prev = V.best;
    const isNew = !prev || (win && !prev.win) || t > (prev.t || 0);
    const rec = isNew ? { t: t, kills: kills, lv: lv, win: !!(win || (prev && prev.win)) } : prev;
    if (isNew) saveBest(rec);
    try { stopAllCharVoices(); } catch (e) {}
    SFX.play(win ? 'win' : 'lose');
    B.flash = Math.max(B.flash, win ? .26 : .3);
    B.flashColor = win ? '#ffe38a' : '#ff5d5d';
    B.shake = Math.max(B.shake, (win ? 10 : 14) * GS.S);

    const r = $('vs-result');
    if (r) {
      const tt = $('vr-title');
      if (tt) tt.textContent = win ? '🏆 스테이지 클리어!' : '생존 종료';
      const sub = $('vr-sub');
      if (sub) {
        const who = V.party.length > 1 ? V.party.length + '인 협동' : '솔로';
        sub.textContent = win
          ? 'WAVE ' + FINAL_WAVE + ' · DIO «다음에 보자!» — ' + who
          : 'WAVE ' + V.wave + ' · ' + who + ' — DIO 의 시생인 떼에 삼켜졌다';
      }
      const st = $('vr-time'); if (st) st.textContent = fmtTime(t);
      const sk = $('vr-kill'); if (sk) sk.textContent = String(kills);
      const sl = $('vr-lv'); if (sl) sl.textContent = String(lv);
      const sc = $('vr-coin'); if (sc && p && p.vs) sc.textContent = String(p.vs.coin | 0);
      const best = $('vr-best');
      if (best) best.innerHTML = rec
        ? (isNew ? '🏆 <b>최고 기록 갱신!</b> ' : (rec.win ? '🏆 클리어 기록 ' : '최고 기록 '))
          + fmtTime(rec.t) + ' · 처치 ' + rec.kills + ' · Lv.' + rec.lv
        : '';
      r.classList.remove('hidden');
    }
    const hud = $('vs-hud'); if (hud) hud.classList.add('hidden');
    const party = $('vs-party'); if (party) party.classList.add('hidden');
    UI.el.hud.classList.add('hidden');
  }

  function gameOver() { showResult(false); }
  function stageClear() { showResult(true); }

  function hideResult() {
    const r = $('vs-result');
    if (r) r.classList.add('hidden');
    UI.el.hud.classList.remove('hidden');
  }

  /* ============================================================
     렌더
     ============================================================ */
  function drawWorld(c, B) {
    if (!V) return;
    if (V.room === 'relic') { drawRelicRoomFloor(c, B); return; }
    const S = GS.S, bx = B.bounds;

    /* 아레나 테두리 — 어디까지가 무대인지 */
    c.save();
    c.strokeStyle = 'rgba(242,194,48,.20)';
    c.lineWidth = 2 * S;
    c.setLineDash([9 * S, 7 * S]);
    c.strokeRect(bx.x, bx.y, bx.w, bx.h);
    c.setLineDash([]);
    c.restore();

    /* 경험치 보석 */
    for (const g of V.gems) {
      const fade = g.life < 3 ? (.35 + .65 * Math.abs(Math.sin(g.life * 6))) : 1;
      const col = gemColor(g);
      const rr = (g.kind === 'big' ? 8 : g.kind === 'mid' ? 6.5 : 5) * S;
      c.save();
      c.globalAlpha = fade;
      c.translate(g.x, g.y + Math.sin(g.t * 5 + g.x) * 1.6 * S);
      c.rotate(g.t * 1.7);
      c.shadowColor = col; c.shadowBlur = 10 * S;
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(0, -rr); c.lineTo(rr * .78, 0); c.lineTo(0, rr); c.lineTo(-rr * .78, 0);
      c.closePath(); c.fill();
      c.shadowBlur = 0;
      c.fillStyle = 'rgba(255,255,255,.75)';
      c.beginPath();
      c.moveTo(0, -rr * .55); c.lineTo(rr * .3, 0); c.lineTo(0, rr * .3); c.lineTo(-rr * .3, 0);
      c.closePath(); c.fill();
      c.restore();
    }

    /* 💖💣🧲⏱ 바닥 아이템 (#11512) — 종류마다 모양·색을 확실히 다르게 그린다.
       바닥에 은은한 빛곽을 깔고 아이콘을 통통 튀게 띄워 «줍자» 는 게 한눈에 보이게. */
    for (const it of V.items) {
      const pulse = .7 + .3 * Math.sin(it.t * 6);
      const fade = it.life < 3 ? .35 + .65 * Math.abs(Math.sin(it.life * 6)) : 1;
      const kind = it.kind || 'heart';
      const col = kind === 'bomb' ? '#ffb03a' : kind === 'magnet' ? '#8fe9ff' : kind === 'clock' ? '#dff4ff'
        : kind === 'token' ? '#ffe98a' : '#7bf5a0';
      /* #11784 — 회복(하트) 아이템은 다른 아이템보다 작게 그린다 (표시 크기 축소) */
      const r0 = (kind === 'heart' ? 8.5 : 14) * S;
      const glowR = (kind === 'heart' ? 15 : 24) * S;
      c.save();
      c.globalAlpha = fade;
      /* 발밑 빛 — 어두운 바닥에서도 «아이템이 거기 있다» 는 게 보인다 */
      const gy = it.y + (kind === 'heart' ? 7 : 11) * S;
      const gg = c.createRadialGradient(it.x, gy, 1, it.x, gy, glowR * pulse);
      gg.addColorStop(0, col);
      gg.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = fade * .45;
      c.fillStyle = gg;
      c.beginPath(); c.ellipse(it.x, gy, glowR * pulse, glowR * .375 * pulse, 0, 0, TAU); c.fill();
      c.globalAlpha = fade;
      c.translate(it.x, it.y + Math.sin(it.t * 4) * 2 * S);
      c.shadowColor = col; c.shadowBlur = 14 * S * pulse;
      if (kind === 'bomb') {
        /* 💣 — 검은 포탄 + 타오르는 도화선 */
        c.fillStyle = '#20232b';
        c.beginPath(); c.arc(0, r0 * .18, r0 * .92, 0, TAU); c.fill();
        c.strokeStyle = '#4a5262'; c.lineWidth = 1.4 * S; c.stroke();
        c.fillStyle = 'rgba(255,255,255,.55)';
        c.beginPath(); c.arc(-r0 * .3, -r0 * .2, r0 * .22, 0, TAU); c.fill();
        c.strokeStyle = '#c9a26a'; c.lineWidth = 2 * S; c.lineCap = 'round';
        c.beginPath(); c.moveTo(r0 * .5, -r0 * .5); c.quadraticCurveTo(r0 * .95, -r0 * 1.15, r0 * .55, -r0 * 1.5); c.stroke();
        c.fillStyle = '#ffe38a';
        c.beginPath(); c.arc(r0 * .55, -r0 * 1.5, 2.2 * S * pulse, 0, TAU); c.fill();
      } else if (kind === 'magnet') {
        /* 🧲 — 빨간 말굽 자석 (위가 벌어진 U) */
        c.lineWidth = r0 * .52;
        c.lineCap = 'butt';
        c.strokeStyle = '#e8433a';
        c.beginPath(); c.arc(0, r0 * .1, r0 * .8, Math.PI, 0); c.stroke();
        c.strokeStyle = '#9fa8b8';
        c.beginPath(); c.moveTo(-r0 * .8, r0 * .1); c.lineTo(-r0 * .8, r0 * .85); c.stroke();
        c.beginPath(); c.moveTo(r0 * .8, r0 * .1); c.lineTo(r0 * .8, r0 * .85); c.stroke();
      } else if (kind === 'clock') {
        /* ⏱ — 흰 문자판 + 파란 태엽 */
        c.fillStyle = '#eef8ff';
        c.beginPath(); c.arc(0, 0, r0 * .92, 0, TAU); c.fill();
        c.strokeStyle = '#5f8fb5'; c.lineWidth = 2 * S; c.stroke();
        c.strokeStyle = '#1c3d55'; c.lineWidth = 1.8 * S; c.lineCap = 'round';
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r0 * .55); c.moveTo(0, 0); c.lineTo(r0 * .42, r0 * .18); c.stroke();
      } else if (kind === 'token') {
        /* 🎟 토큰 (#11604) — 금빛 육각 동전 + 별. 유물 뽑기에 쓰는 재화 */
        const r1 = r0 * .95;
        c.fillStyle = '#3a2a08';
        c.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + i * TAU / 6;
          const px = Math.cos(a) * r1, py = Math.sin(a) * r1;
          if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath(); c.fill();
        const tg = c.createLinearGradient(0, -r1, 0, r1);
        tg.addColorStop(0, '#ffe98a'); tg.addColorStop(.55, '#f2c230'); tg.addColorStop(1, '#a86b12');
        c.fillStyle = tg;
        c.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + i * TAU / 6;
          const px = Math.cos(a) * (r1 - 1.4 * S), py = Math.sin(a) * (r1 - 1.4 * S);
          if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath(); c.fill();
        c.fillStyle = 'rgba(60,40,0,.72)';
        c.font = '900 ' + (r0 * .95).toFixed(1) + 'px system-ui,sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('T', 0, r0 * .04);
      } else {
        /* 💖 회복 — 빨간 하트 */
        c.fillStyle = '#ff5d7a';
        c.beginPath();
        c.moveTo(0, r0 * .9);
        c.bezierCurveTo(-r0 * 1.5, -r0 * .4, -r0 * .55, -r0 * 1.35, 0, -r0 * .45);
        c.bezierCurveTo(r0 * .55, -r0 * 1.35, r0 * 1.5, -r0 * .4, 0, r0 * .9);
        c.fill();
      }
      c.restore();
    }

    /* ⚸ 연쇄 번개 줄기 (#11509) — 지직거리는 파란 번개 */
    if (V.zaps && V.zaps.length) {
      c.save();
      c.lineCap = 'round';
      for (const z of V.zaps) {
        const k = clamp(z.t / (z.life || .26), 0, 1);
        c.globalAlpha = k;
        c.strokeStyle = 'rgba(150,225,255,.95)';
        c.lineWidth = 3.4 * S;
        c.shadowColor = '#8fe9ff'; c.shadowBlur = 12 * S;
        c.beginPath();
        const seg = 5, dx = z.x2 - z.x1, dy = z.y2 - z.y1;
        const nx = -dy, ny = dx, len = Math.hypot(nx, ny) || 1;
        c.moveTo(z.x1, z.y1);
        for (let i = 1; i <= seg; i++) {
          const q = i / seg;
          const jitter = (i === seg) ? 0 : Math.sin(z.seed + i * 2.7 + B.t * 40) * 10 * S;
          c.lineTo(z.x1 + dx * q + nx / len * jitter, z.y1 + dy * q + ny / len * jitter);
        }
        c.stroke();
        c.shadowBlur = 0;
        c.globalAlpha = k * .85;
        c.strokeStyle = '#fff';
        c.lineWidth = 1.5 * S;
        c.stroke();
      }
      c.restore();
      c.globalAlpha = 1; c.shadowBlur = 0;
    }

    /* 🏛 최종보스 DIO 의 고대 석탑 — 바닥과 공 «사이» 에 (§11281) */
    drawDioTower(c, B);

  }

  /* ============================================================
     🌀 유물의 방 그리기 (#11728)
     ============================================================ */
  function drawRelicRoomFloor(c, B) {
    const bx = B.bounds, t = (V.portalRoomT || 0), S = GS.S;
    c.save();
    const g = c.createLinearGradient(bx.x, bx.y, bx.x, bx.y + bx.h);
    g.addColorStop(0, '#1b1030'); g.addColorStop(.55, '#150b26'); g.addColorStop(1, '#0d0618');
    c.fillStyle = g;
    roundRect(c, bx.x, bx.y, bx.w, bx.h, 22); c.fill();
    c.save();
    c.lineWidth = 5; c.strokeStyle = 'rgba(201,166,255,.45)';
    c.shadowColor = '#a86bff'; c.shadowBlur = 18;
    roundRect(c, bx.x + 2.5, bx.y + 2.5, bx.w - 5, bx.h - 5, 20); c.stroke();
    c.restore();
    c.save();
    roundRect(c, bx.x + 6, bx.y + 6, bx.w - 12, bx.h - 12, 18); c.clip();
    c.strokeStyle = 'rgba(201,166,255,.08)'; c.lineWidth = 1;
    const step = Math.max(34, 44 * S);
    for (let x = bx.x + step; x < bx.x + bx.w; x += step) { c.beginPath(); c.moveTo(x, bx.y); c.lineTo(x, bx.y + bx.h); c.stroke(); }
    for (let y = bx.y + step; y < bx.y + bx.h; y += step) { c.beginPath(); c.moveTo(bx.x, y); c.lineTo(bx.x + bx.w, y); c.stroke(); }
    const cx = bx.x + bx.w * .5, cy = bx.y + bx.h * .53;
    const rg = c.createRadialGradient(cx, cy, 4, cx, cy, Math.max(bx.w, bx.h) * .46);
    rg.addColorStop(0, 'rgba(168,107,255,.20)'); rg.addColorStop(.55, 'rgba(120,60,200,.10)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = rg; c.fillRect(bx.x, bx.y, bx.w, bx.h);
    for (let i = 0; i < 16; i++) {
      const px = bx.x + ((i * 97) % 100) / 100 * bx.w;
      const py = bx.y + ((i * 53) % 100) / 100 * bx.h;
      c.globalAlpha = .18 + .22 * Math.sin(t * 1.8 + i * 1.3);
      c.fillStyle = i % 3 ? '#c9a6ff' : '#ffe98a';
      c.beginPath(); c.arc(px, py + Math.sin(t + i) * 3, 1.6, 0, TAU); c.fill();
    }
    c.restore();
    const st = relicRoomStations(bx);
    for (const s of st) {
      const pulse = .72 + .28 * Math.sin(t * 2.6 + (s.id === 'exit' ? 1.4 : 0));
      const col = s.id === 'exit' ? '#ffd76a' : s.id === 'draw' ? '#c9a6ff' : '#8fe9ff';
      c.save();
      c.globalAlpha = .35 + .3 * pulse;
      const gg = c.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.r * 1.55);
      gg.addColorStop(0, col); gg.addColorStop(.6, 'rgba(0,0,0,0)');
      c.fillStyle = gg; c.beginPath(); c.arc(s.x, s.y, s.r * 1.55, 0, TAU); c.fill();
      c.globalAlpha = .85;
      c.strokeStyle = col; c.lineWidth = 2.5;
      c.setLineDash(s.id === 'exit' ? [] : [7, 5]);
      c.beginPath(); c.arc(s.x, s.y, s.r * pulse, 0, TAU); c.stroke();
      c.setLineDash([]);
      c.restore();
    }
    c.restore();
  }
  function drawRelicRoomEntities(c, B) {
    const S = GS.S, t = V.portalRoomT || 0;
    const list = V.party.slice().sort(function (a, b) { return a.y - b.y; });
    for (const b of list) { if (!b.dead) drawBall(c, B, b); }
    for (let i = 1; i < V.party.length; i++) {
      const a = V.party[i];
      if (a.dead) continue;
      const lbl = a.char.short || a.char.name;
      c.save();
      c.font = '900 ' + Math.round(8.5 * S) + 'px system-ui,-apple-system,sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'bottom';
      c.lineWidth = 2.6 * S; c.strokeStyle = 'rgba(0,0,0,.85)';
      c.strokeText(lbl, a.x, a.y - a.r - 5 * S);
      c.fillStyle = a.char.color;
      c.fillText(lbl, a.x, a.y - a.r - 5 * S);
      c.restore();
    }
    const st = relicRoomStations(B.bounds);
    const me = V.me || V.party[0];
    for (const s of st) {
      const pulse = .78 + .22 * Math.sin(t * 2.8 + (s.id === 'exit' ? 1.2 : 0));
      const col = s.id === 'exit' ? '#ffd76a' : s.id === 'draw' ? '#c9a6ff' : '#8fe9ff';
      c.save();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = Math.round(s.r * 1.05) + 'px system-ui,"Apple Color Emoji","Noto Color Emoji",sans-serif';
      c.shadowColor = col; c.shadowBlur = 14 * pulse;
      c.fillText(s.ico, s.x, s.y - s.r * .1);
      c.shadowBlur = 0;
      c.font = '900 12px "Pretendard","Apple SD Gothic Neo",system-ui,sans-serif';
      const nmW = c.measureText(s.nm).width + 16;
      const ny = s.y + s.r * .72;
      c.fillStyle = 'rgba(8,4,14,.82)';
      roundRect(c, s.x - nmW / 2, ny - 10, nmW, 20, 10); c.fill();
      c.strokeStyle = col; c.lineWidth = 1.4; c.stroke();
      c.fillStyle = '#fff6cf';
      c.fillText(s.nm, s.x, ny + 1);
      c.font = '800 9.5px "Pretendard",system-ui,sans-serif';
      c.fillStyle = 'rgba(230,219,255,.85)';
      c.fillText(s.sub, s.x, ny + 20);
      if (me && !me.dead && Math.hypot(me.x - s.x, me.y - s.y) < s.r + me.r * 1.6) {
        c.font = '900 10px "Pretendard",system-ui,sans-serif';
        c.fillStyle = '#ffe98a';
        c.fillText(s.id === 'exit' ? '들어가면 11웨이브 시작!' : '올라가면 열린다!', s.x, s.y - s.r * 1.05);
      }
      c.restore();
    }
  }

  /* ============================================================
     🎁 보물 상자 그림 (#11512)
     ------------------------------------------------------------
     바닥에 놓인 상자 + 하늘로 솟는 빛기둥. 상자가 «화면 밖» 에 있으면
     화면 가장자리에 🎁 화살표를 띄운다 (놓치지 않게).
     ============================================================ */
  /* ============================================================
     🌀 중앙 포탈 그림 (#11522)
     ------------------------------------------------------------
     10웨이브 브루포드를 잡으면 아레나 «정중앙» 에 열린다. 들어가면
     유물 뽑기·룰렛 판(HTML)이 뜨므로, 여기서는 «여기로 오라» 는 빛만 그린다.
     ============================================================ */
  function drawPortal(c, B) {
    const pt = V && V.portal;
    if (!pt || V.portalOpen) return;
    const S = GS.S, t = pt.t || 0;
    const pulse = .78 + .22 * Math.sin(t * 3.4);
    const x = pt.x, y = pt.y, R = pt.r;
    c.save();
    /* 1) 바닥 고리 */
    c.globalAlpha = .5 * pulse;
    c.strokeStyle = '#c9a6ff'; c.lineWidth = 3 * S;
    c.beginPath(); c.ellipse(x, y + R * .34, R * 1.06, R * .42, 0, 0, TAU); c.stroke();
    /* 2) 위로 솟는 빛기둥 */
    const h = R * 3.4;
    const g = c.createLinearGradient(x, y - h, x, y + R * .3);
    g.addColorStop(0, 'rgba(201,166,255,0)');
    g.addColorStop(.6, 'rgba(201,166,255,' + (.20 * pulse).toFixed(2) + ')');
    g.addColorStop(1, 'rgba(255,233,138,' + (.45 * pulse).toFixed(2) + ')');
    c.globalAlpha = 1; c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - R * .52, y + R * .3); c.lineTo(x + R * .52, y + R * .3);
    c.lineTo(x + R * 1.25, y - h); c.lineTo(x - R * 1.25, y - h);
    c.closePath(); c.fill();
    /* 3) 소용돌이 — 서로 반대로 도는 타원 고리 */
    for (let i = 0; i < 4; i++) {
      const a = t * (1.1 + i * .35) + i * 1.4;
      const rr = R * (1 - i * .17);
      c.globalAlpha = .5 - i * .07;
      c.strokeStyle = (i % 2) ? '#ffe98a' : '#a86bff';
      c.lineWidth = Math.max(1, (3 - i * .4)) * S;
      c.beginPath();
      c.ellipse(x, y - R * .1 - i * 4 * S, rr, rr * .52, Math.sin(a) * .5, a, a + 4.4);
      c.stroke();
    }
    /* 4) 가운데 빛 */
    const gg = c.createRadialGradient(x, y - R * .1, 1, x, y - R * .1, R * .9);
    gg.addColorStop(0, 'rgba(255,246,207,' + (.9 * pulse).toFixed(2) + ')');
    gg.addColorStop(.45, 'rgba(201,166,255,' + (.5 * pulse).toFixed(2) + ')');
    gg.addColorStop(1, 'rgba(80,40,140,0)');
    c.globalAlpha = 1; c.fillStyle = gg;
    c.beginPath(); c.arc(x, y - R * .1, R * .9, 0, TAU); c.fill();
    /* 5) «여기다» — 소용돌이 팔과 이름표 */
    c.strokeStyle = 'rgba(255,246,207,.9)';
    c.lineWidth = 2.4 * S;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      const a0 = t * 2.2 + i * TAU / 3;
      c.arc(0 + x, y - R * .1, R * (.34 + i * .16), a0, a0 + 1.5);
      c.stroke();
    }
    c.font = '900 ' + Math.max(9, 12 * S).toFixed(1) + 'px system-ui,sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 3 * S; c.strokeStyle = 'rgba(10,4,18,.85)';
    c.strokeText('🌀 포탈', x, y - R * 1.5);
    c.fillStyle = '#ffe9a8';
    c.fillText('🌀 포탈', x, y - R * 1.5);
    c.restore();
    c.globalAlpha = 1; c.shadowBlur = 0;
  }

  function drawChest(c, B) {
    const ch = V && V.chest;
    if (!ch || ch.got) return;
    const S = GS.S;
    const pulse = .72 + .28 * Math.sin(ch.t * 4.2);
    const x = ch.x, y = ch.y;
    c.save();
    /* 1) 빛기둥 — 바닥에서 위로 올려 꽃힌 빛 */
    const h = 260 * S;
    const g = c.createLinearGradient(x, y - h, x, y + 8 * S);
    g.addColorStop(0, 'rgba(255,227,138,0)');
    g.addColorStop(.55, 'rgba(255,227,138,' + (.24 * pulse).toFixed(2) + ')');
    g.addColorStop(1, 'rgba(255,240,190,' + (.58 * pulse).toFixed(2) + ')');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - 10 * S, y + 8 * S); c.lineTo(x + 10 * S, y + 8 * S);
    c.lineTo(x + 26 * S, y - h); c.lineTo(x - 26 * S, y - h);
    c.closePath(); c.fill();
    /* 2) 바닥 빛고리 */
    c.globalAlpha = .5 * pulse;
    c.strokeStyle = '#ffe38a'; c.lineWidth = 2.4 * S;
    c.beginPath(); c.ellipse(x, y + 9 * S, 26 * S, 9 * S, 0, 0, TAU); c.stroke();
    /* 3) 상자 몸통 */
    c.globalAlpha = 1;
    c.shadowColor = '#ffd23f'; c.shadowBlur = 16 * S * pulse;
    const bw = 21 * S, bh = 15 * S, lid = 7 * S;
    c.fillStyle = '#7b4a1e';
    roundRect(c, x - bw, y - bh, bw * 2, bh, 2.4 * S); c.fill();
    c.fillStyle = '#a9682a';
    roundRect(c, x - bw, y - bh - lid, bw * 2, lid + 2 * S, 2.6 * S); c.fill();
    c.shadowBlur = 0;
    /* 청동 테두리 · 자물쇠 */
    c.fillStyle = '#ffd23f';
    c.fillRect(x - bw, y - bh + 2 * S, bw * 2, 2 * S);
    c.fillRect(x - bw, y - bh - lid, bw * 2, 1.6 * S);
    c.fillRect(x - 2.6 * S, y - bh + lid * .2, 5.2 * S, 6 * S);
    c.fillStyle = '#fff3c4';
    c.beginPath(); c.arc(x, y - bh + lid * .2 + 3 * S, 1.5 * S, 0, TAU); c.fill();
    /* 4) 반짝이는 별 — 상자가 «열리길 기다리는» 느낌 */
    for (let i = 0; i < 4; i++) {
      const a = ch.t * 1.6 + i * 1.9;
      const rr = 30 * S + Math.sin(ch.t * 2 + i) * 5 * S;
      const sx = x + Math.cos(a) * rr, sy = y - 8 * S + Math.sin(a) * rr * .55;
      c.globalAlpha = .45 + .55 * Math.abs(Math.sin(ch.t * 4 + i));
      c.fillStyle = '#fff6cf';
      c.beginPath();
      c.moveTo(sx, sy - 3 * S); c.lineTo(sx + 1.1 * S, sy); c.lineTo(sx, sy + 3 * S); c.lineTo(sx - 1.1 * S, sy);
      c.closePath(); c.fill();
    }
    c.restore();
    c.globalAlpha = 1; c.shadowBlur = 0;
    /* 5) 화면 밖이면 가장자리 화살표 (화면 좌표) */
    drawChestMark(c, B, ch);
  }

  function drawChestMark(c, B, ch) {
    const z = (typeof camZoomOf === 'function') ? camZoomOf(B) : 1;
    const cam = B.cam || { x: 0, y: 0 };
    const W = GS.W, H = GS.H;
    const sx = W / 2 + (ch.x - cam.x) * z, sy = H / 2 + (ch.y - cam.y) * z;
    const pad = 46;
    if (sx > pad && sx < W - pad && sy > pad && sy < H - pad) return;   /* 화면 안 — 표시 필요 없음 */
    const cx = clamp(sx, pad, W - pad), cy = clamp(sy, pad + 34, H - pad - 40);
    const ang = Math.atan2(sy - H / 2, sx - W / 2);
    c.save();
    c.setTransform(GS.dpr, 0, 0, GS.dpr, 0, 0);
    c.globalAlpha = .9;
    c.fillStyle = 'rgba(6,3,10,.6)';
    c.beginPath(); c.arc(cx, cy, 15, 0, TAU); c.fill();
    c.strokeStyle = '#ffe38a'; c.lineWidth = 1.8;
    c.beginPath(); c.arc(cx, cy, 15, 0, TAU); c.stroke();
    c.translate(cx, cy);
    c.rotate(ang);
    c.fillStyle = '#ffe38a';
    c.beginPath(); c.moveTo(19, 0); c.lineTo(11, -5.4); c.lineTo(11, 5.4); c.closePath(); c.fill();
    c.rotate(-ang);
    c.font = '900 14px system-ui,sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('🎁', 0, 0);
    c.restore();
    c.globalAlpha = 1;
  }

  /* 보스 · 중간보스 체력 바 — 적들 «위에» 그려야 가려지지 않는다 (#9301)
     🎥 카메라 줌과 무관하게 «화면 위쪽» 에 붙어 있고 크기도 그대로다 —
     그래서 세계 변환을 걷어 내고 화면 좌표로 직접 그린다 (#10956) */
  function drawBossBar(c, B) {
    if (!V) return;
    /* 🎬 도망 컷신 — 보스 바·페이즈 글씨는 막 뒤로 물린다 (#11436) */
    if (V.dio && V.dio.cut) return;
    const S = GS.S;
    const boss = V.boss;
    if (!boss || boss.dead) return;
    const sw = GS.W, sy0 = (V.party.length > 1 ? 182 : 156);
    const w = Math.min(sw * .72, 300 * S), h = 10 * S;
    const x = sw / 2 - w / 2, y = sy0;
    c.save();
    c.setTransform(GS.dpr, 0, 0, GS.dpr, 0, 0);
    c.fillStyle = 'rgba(6,3,10,.72)';
    roundRect(c, x - 3 * S, y - 3 * S, w + 6 * S, h + 6 * S, (h + 6 * S) / 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.10)';
    roundRect(c, x, y, w, h, h / 2); c.fill();
    const frac = clamp(boss.hp / boss.maxHp, 0, 1);
    const mid = !!boss.midboss;
    const g = c.createLinearGradient(x, y, x + w, y);
    if (mid) { g.addColorStop(0, '#123a5a'); g.addColorStop(.55, '#5fc8ff'); g.addColorStop(1, '#e6f8ff'); }
    else { g.addColorStop(0, '#8a1020'); g.addColorStop(.55, '#ff4d6a'); g.addColorStop(1, '#ffd0d8'); }
    c.fillStyle = g;
    roundRect(c, x, y, Math.max(2, w * frac), h, h / 2); c.fill();
    c.font = '900 ' + Math.max(9, Math.round(10 * S)) + 'px system-ui,-apple-system,sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'bottom';
    c.fillStyle = mid ? '#dff2ff' : '#ffdfe6';
    /* #9732 — 이름 + 남은 체력 / 최대 체력 */
    c.fillText((boss.char.name || 'DIO') + (mid ? ' · 중간보스' : '')
      + '   HP ' + fmtHp(boss.hp) + ' / ' + fmtHp(boss.maxHp),
      x + w / 2, y - 1 * S);
    /* 🏛 최종보스 DIO — 지금 페이즈와 남은 소환수 (#11281)
       «탑 위 · 무적» / «1차 군단 · 남은 적 300» / «지상전» 을 보스 바 아래에 한 줄로 */
    if (V.dio && V.dio.b === boss) {
      const d = V.dio;
      let txt = '', col = '#ffd76a';
      if (d.ph === 0) { txt = '🏛 탑이 솟는다 · 무적'; }
      else if (d.ph === 1) { txt = '🛡 탑 위 · 무적 — 1차 군단 남은 ' + dioLeft(); col = '#ffe38a'; }
      else if (d.ph === 2) { txt = '🛡 탑 위 · 무적 — 2차 군단 남은 ' + dioLeft(); col = '#cbb8ff'; }
      else if (d.ph === 3) { txt = '🏛 탑이 내려온다…'; }
      else if (d.ph === 4) { txt = '⚔ 지상전 — DIO'; col = '#ffb0c0'; }
      else if (d.ph === 5) { txt = '💨 다음에 보자! WRYYYY!'; col = '#ffd76a'; }
      if (txt) {
        c.font = '900 ' + Math.max(10, Math.round(11 * S)) + 'px system-ui,-apple-system,"Noto Sans KR",sans-serif';
        c.fillStyle = col;
        c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 4 * S;
        c.fillText(txt, sw / 2, y + h + 16 * S);
        c.shadowBlur = 0;
      }
    }
    c.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawEntities(c, B) {
    if (!V) return;
    if (V.room === 'relic') { drawRelicRoomEntities(c, B); return; }
    const S = GS.S;
    /* ORA 맵의 해양생물 · 앰뷸런스는 공보다 먼저(아래) — drawBalls 와 같은 순서 (#9026) */
    drawMarines(c, B);
    drawAmbulance(c, B);
    const list = [];
    /* 🧱 화면 밖 적은 그리지 않는다 (#11512)
       전에는 V.foes 전부(최대 130+)를 매 프레임 그렸다 — 화면에 하나도 없는 적까지
       스프라이트·그라디언트·그림자를 만들었다. 보스·중간보스·최종보스는
       «어디 있든» 그린다(화면 밖 화살표와 짝을 이룬다). */
    const cz = (typeof camZoomOf === 'function') ? camZoomOf(B) : 1;
    const cam = B.cam || { x: B.bounds.x + B.bounds.w * .5, y: B.bounds.y + B.bounds.h * .5 };
    const hw = GS.W / cz * .5 + 80 * S, hh = GS.H / cz * .5 + 80 * S;
    for (const f of V.foes) {
      if (f.dead && f.koT > .9) continue;
      if (!f.boss && !f.midboss && !f.final) {
        if (Math.abs(f.x - cam.x) > hw + f.r * 2.2 || Math.abs(f.y - cam.y) > hh + f.r * 2.2) continue;
      }
      list.push(f);
    }
    for (const b of V.party) list.push(b);
    /* 🔮 소환수 · 소환물 (#9026) — 디오의 시생인 · 스피드왜건 군단 · 해양생물처럼
       B.balls 에는 있지만 V.foes·V.party 밖에 있는 것은 여기서 같이 그려야 한다.
       예전에는 drawBalls 를 통째로 건너뛰어 뱀서류에서 소환수가 «투명» 이었다. */
    for (const b of B.balls) {
      if (!b || b.vsFoe) continue;
      if (V.party.indexOf(b) >= 0) continue;
      if (b.dead && b.koT > 1.1) continue;
      if (b.dead && (b.char.id === 'tattoo' || b.char.id === 'amato' || b.isSwSquad)) continue;
      list.push(b);
    }
    list.sort(function (a, b) { return a.y - b.y; });
    for (const b of list) {
      if (b.vsFoe) drawFoe(c, B, b);
      else if (b.isMarine || b.isAmbulance) continue;   /* 위에서 전용 그림으로 그렸다 */
      else if (b.isViewJos) drawViewJos(c, B, b);
      else drawBall(c, B, b);
    }
    /* 💀 중간보스 패턴에 묶인 우리 편 (#11172 · #11194)
       — 흑발에 감긴 모습은 적과 같은 그림(drawFoeBind)으로, 사슬은 타커스 몸과 잇는다 */
    for (const p of V.party) {
      if (p.dead) continue;
      if (p.vsBind && p.vsBind.t > 0) drawFoeBind(c, B, p, p.r);
    }
    for (const p of V.party) {
      if (p.dead || !p.vsChain) continue;
      drawChainTo(c, B, p);
    }
    /* 소환수 머리 위 이름 · 체력 바 (디오 시생인 · 스피드왜건 군단 …) */
    drawSummonPlates(c, B);
    /* 🎩 스피드왜건 칼날 모자 — 적 위에 그린다 (#10401) */
    drawHats(c, B);
    /* 🔪🐍 잭의 칼 · 두비의 뱀 (#11153 · #11156) */
    drawShots(c, B);
    /* 👁 디오 공열안자경 빔 — 캐릭터 위에 (관통하는 줄기가 잘 보이게) (#10469) */
    drawBeams(c, B);
    /* 🌀 중앙 포탈 (#11522) — 적·플레이어 위에 그린다 */
    drawPortal(c, B);
    /* 🎁 보물 상자 (#11512) — 적·플레이어 «위에» 그려야 가려지지 않는다 */
    drawChest(c, B);
    /* 보스 체력 바 — 적 위에 (가려지지 않게) */
    drawBossBar(c, B);
    /* 🏛 「다음에 보자! WRYYYY!」 말풍선 (#11281 ⑤) */
    drawDioQuote(c, B);
    /* 동료 이름표 */
    for (let i = 1; i < V.party.length; i++) {
      const a = V.party[i];
      if (a.dead) continue;
      const lbl = a.char.short || a.char.name;
      const ay = a.y - (a.leapZ || 0);          /* ☄️ 도약 중이면 이름표도 같이 떠오른다 (#10606) */
      c.save();
      c.font = '900 ' + Math.round(8.5 * S) + 'px system-ui,-apple-system,sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'bottom';
      c.lineWidth = 2.6 * S; c.strokeStyle = 'rgba(0,0,0,.85)';
      c.strokeText(lbl, a.x, ay - a.r - 5 * S);
      c.fillStyle = a.char.color;
      c.fillText(lbl, a.x, ay - a.r - 5 * S);
      c.restore();
    }
  }

  /* ============================================================
     🎩 스피드왜건 «칼날 모자» 그리기 (#10401)
     ------------------------------------------------------------
     톱니 모자가 빙글 돌고, 뒤로 칼날 궤적이 남는다.
     붙어 돌 때는 «어느 적을 도는지» 옅은 점선 원으로 보여 준다.
     ============================================================ */
  function drawHatSprite(c, x, y, r, spin, S, alpha) {
    c.save();
    c.globalAlpha = (alpha == null ? 1 : alpha);
    c.translate(x, y);
    c.rotate(spin);
    c.shadowColor = '#ffcf8a'; c.shadowBlur = 12 * S;
    /* 모자 몸통 */
    c.fillStyle = '#241322';
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
    c.strokeStyle = '#ffcf8a'; c.lineWidth = 2 * S; c.stroke();
    /* 톱니 — 칼날 */
    c.fillStyle = '#f2ead6';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      c.beginPath();
      c.moveTo(Math.cos(a) * r * .99, Math.sin(a) * r * .99);
      c.lineTo(Math.cos(a + .16) * (r + 5 * S), Math.sin(a + .16) * (r + 5 * S));
      c.lineTo(Math.cos(a + .32) * r * .99, Math.sin(a + .32) * r * .99);
      c.closePath(); c.fill();
    }
    /* 가운데 금테 */
    c.fillStyle = '#ffcf8a';
    c.beginPath(); c.arc(0, 0, r * .45, 0, TAU); c.fill();
    /* 벨 듯한 칼날 빛 호 */
    c.globalAlpha *= .85;
    c.strokeStyle = 'rgba(255,246,207,.92)'; c.lineWidth = 1.5 * S;
    c.beginPath(); c.arc(0, 0, r * 1.32, -.85, .85); c.stroke();
    c.beginPath(); c.arc(0, 0, r * 1.32, Math.PI - .85, Math.PI + .85); c.stroke();
    c.restore();
  }

  /* ============================================================
     👁 공열안자경 빔 그리기 (#10469 · 빨간 레이저 2줄 디자인 #10537)
     ------------------------------------------------------------
     디오의 두 눈에서 «나란히» 뻗는 빨간 레이저 두 줄.
     줄마다 붉은 외곽 번짐 + 선명한 빨간 본체 + 얇은 백적색 코어 + 흐르는 열기.
     3.8초 동안 끊기지 않고 켜져 있으므로 이펙트가 아니라 «매 프레임» 그린다.
     판정(관통·집중·타겟 전환)은 건드리지 않는다 — 여기는 «보이는 것»만.
     ============================================================ */
  function drawBeams(c, B) {
    if (!V || !V.beams || !V.beams.length) return;
    const S = GS.S, t = B.t || 0;
    c.save();
    c.beginPath(); c.rect(B.bounds.x, B.bounds.y, B.bounds.w, B.bounds.h); c.clip();
    for (const bm of V.beams) {
      if (!bm || bm.x1 == null || bm.x2 == null) continue;
      const L = Math.max(10, Math.hypot(bm.x2 - bm.x1, bm.y2 - bm.y1));
      const w = bm.w || 22 * S;
      const ang = (bm.ang == null) ? Math.atan2(bm.y2 - bm.y1, bm.x2 - bm.x1) : bm.ang;
      /* 켜질 때 살짝 번쩍이고, 끝나기 직전에 살짝 가라앉는다 */
      const fin = Math.min(1, (bm.age || 0) / .08);
      const fout = bm.dur ? clamp((bm.dur - (bm.age || 0)) / .18, 0, 1) * .55 + .45 : 1;
      const fade = fin * fout;
      const pulse = .92 + .08 * Math.sin(t * 30);
      /* 두 줄의 간격 — 진행 방향의 수직 법선(±y)으로 오프셋. 반폭 hw 안에 들어오게 */
      const off = Math.max(2.8 * S, w * .70);
      const body = Math.max(1.3 * S, w * .24) * pulse;   /* 줄 본체 반두께 */
      c.save();
      c.translate(bm.x1, bm.y1); c.rotate(ang);
      c.lineCap = 'round';
      for (const sg of [-1, 1]) {
        const oy = off * sg;
        /* 1) 붉은 외곽 번짐 — 시작이 굵고 끝으로 갈수록 가늘어지는 빛무리 */
        const gw0 = body * 1.7, gw1 = body * .8;
        const g1 = c.createLinearGradient(0, 0, L, 0);
        g1.addColorStop(0, 'rgba(255,30,58,.50)');
        g1.addColorStop(.4, 'rgba(220,38,38,.28)');
        g1.addColorStop(1, 'rgba(120,0,12,.04)');
        c.globalAlpha = fade; c.shadowBlur = 0; c.fillStyle = g1;
        c.beginPath();
        c.moveTo(0, oy - gw0); c.lineTo(L, oy - gw1);
        c.lineTo(L, oy + gw1); c.lineTo(0, oy + gw0);
        c.closePath(); c.fill();
        /* 2) 본체 — 선명한 빨강 */
        c.shadowColor = '#ff1e3a'; c.shadowBlur = 24 * S;
        const g2 = c.createLinearGradient(0, 0, L, 0);
        g2.addColorStop(0, 'rgba(255,150,150,.98)');
        g2.addColorStop(.06, '#ff1e3a');
        g2.addColorStop(.6, '#dc2626');
        g2.addColorStop(1, 'rgba(160,14,26,.30)');
        c.strokeStyle = g2; c.lineWidth = body * 2;
        c.beginPath(); c.moveTo(0, oy); c.lineTo(L * .995, oy); c.stroke();
        /* 3) 코어 — 얇은 백적색 심 */
        c.shadowColor = '#fff0f2'; c.shadowBlur = 7 * S;
        c.strokeStyle = 'rgba(255,240,242,.95)'; c.lineWidth = Math.max(.7 * S, body * .55);
        c.beginPath(); c.moveTo(0, oy); c.lineTo(L * .97, oy); c.stroke();
        /* 4) 흐르는 열기 — 레이저가 «살아» 나가는 느낌 (굵지 않게) */
        c.shadowBlur = 8 * S; c.shadowColor = '#ff6a5a';
        c.strokeStyle = 'rgba(255,190,182,.75)'; c.lineWidth = Math.max(.7 * S, body * .42);
        if (c.setLineDash) { c.setLineDash([9 * S, 30 * S]); c.lineDashOffset = -t * 620 * S * (sg > 0 ? 1 : .82); }
        c.beginPath(); c.moveTo(0, oy); c.lineTo(L * .99, oy); c.stroke();
        if (c.setLineDash) c.setLineDash([]);
        /* 5) 눈에서 터지는 붉은 섬광 */
        const eye = body * (3.4 + .6 * pulse);
        const g3 = c.createRadialGradient(0, oy, 0, 0, oy, eye);
        g3.addColorStop(0, 'rgba(255,255,255,.95)');
        g3.addColorStop(.3, 'rgba(255,60,80,.80)');
        g3.addColorStop(1, 'rgba(150,0,18,0)');
        c.globalAlpha = fade; c.shadowBlur = 0; c.fillStyle = g3;
        c.beginPath(); c.arc(0, oy, eye, 0, TAU); c.fill();
        /* 6) 끝의 열점 — 벽에 닿은 자리 */
        const tip = body * (2.2 + .5 * pulse);
        const ge = c.createRadialGradient(L, oy, 0, L, oy, tip * 1.6);
        ge.addColorStop(0, 'rgba(255,255,255,.90)');
        ge.addColorStop(.32, 'rgba(255,50,70,.58)');
        ge.addColorStop(1, 'rgba(140,0,20,0)');
        c.globalAlpha = fade * .95; c.fillStyle = ge;
        c.beginPath(); c.arc(L, oy, tip * 1.6, 0, TAU); c.fill();
      }
      c.restore();
    }
    c.restore();
  }

  function drawHats(c, B) {
    if (!V || !V.hats || !V.hats.length) return;
    const S = GS.S;
    for (const h of V.hats) {
      const orb = (h.st === 'orbit');
      /* 돌고 있을 때 — 어느 적을 도는지 옅은 점선 원 */
      if (orb && typeof h.cx === 'number' && typeof h.orbR === 'number') {
        c.save();
        c.globalAlpha = .20 + .10 * Math.sin((h.age || 0) * 14);
        c.strokeStyle = '#ffe38a'; c.lineWidth = 1.6 * S;
        if (c.setLineDash) c.setLineDash([4 * S, 7 * S]);
        c.beginPath(); c.arc(h.cx, h.cy, h.orbR, 0, TAU); c.stroke();
        if (c.setLineDash) c.setLineDash([]);
        c.restore();
      }
      /* 회전 잔상 — 도는 방향이 한눈에 보이게 */
      for (let k = 2; k >= 1; k--) {
        let gx = h.x, gy = h.y;
        if (orb && typeof h.orbA === 'number') {
          const a = h.orbA - k * .40;
          gx = h.cx + Math.cos(a) * h.orbR;
          gy = h.cy + Math.sin(a) * h.orbR;
        } else {
          gx = h.x - (h.vx || 0) * .012 * k;
          gy = h.y - (h.vy || 0) * .012 * k;
        }
        drawHatSprite(c, gx, gy, h.r, h.spin - k * .7, S, k === 1 ? .22 : .12);
      }
      drawHatSprite(c, h.x, h.y, h.r, h.spin, S, 1);
    }
  }

  /* 적 그림 — 종류별로 한 번만 오프스크린에 그려 두고 찍어 낸다 (수십~백 마리 성능) */
  const FOE_SPR = {};
  /* 큰 적은 스프라이트를 «2~3배 해상도» 로 구워 둔다 (#10970 · #10979)
     엘리트 왕첸 · 잭 · 두비 · 보스처럼 몸이 큰 적은 128px 스프라이트를 크게 늘려
     찍으면 흐려진다. 몸 반지름(r) 40 이상이면 256px, 100 이상(브루포드·타커스·DIO)은
     384px 로 굽는다. (- 그림 비율·그리는 자리는 그대로, 원본 해상도만 살린다) */
  function foeSpriteQ(kind) {
    const k = FOES[kind] || FOES.zombie;
    const r = k.r || 0;
    return r >= 100 ? 3 : (k.elite || k.boss || k.midboss || k.final || r >= 40) ? 2 : 1;
  }
  function foeSprite(kind) {
    const k = FOES[kind] || FOES.zombie;
    const key = kind + (k.av && foeImg(k.av) && foeImg(k.av).complete ? '#' : '-');
    if (FOE_SPR[key]) return FOE_SPR[key];
    const Q = foeSpriteQ(kind);
    const R = 64 * Q;
    const cv = document.createElement('canvas');
    cv.width = cv.height = R * 2;
    const g = cv.getContext('2d');
    const cx = R, cy = R;
    if (k.bat) {
      g.translate(cx, cy);
      g.fillStyle = '#2c1636';
      g.strokeStyle = k.col; g.lineWidth = 3 * Q;
      for (const sgn of [-1, 1]) {
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(sgn * R * .95, -R * .3, sgn * R * 1.2, R * .28);
        g.quadraticCurveTo(sgn * R * .6, R * .1, 0, R * .28);
        g.closePath(); g.fill(); g.stroke();
      }
      g.fillStyle = '#1a0d22';
      g.beginPath(); g.arc(0, 0, R * .34, 0, TAU); g.fill();
      g.fillStyle = '#ff5d7a';
      g.beginPath(); g.arc(-R * .12, -R * .06, R * .085, 0, TAU); g.fill();
      g.beginPath(); g.arc(R * .12, -R * .06, R * .085, 0, TAU); g.fill();
    } else {
      const bg = g.createRadialGradient(cx - R * .18, cy - R * .22, R * .12, cx, cy, R * .68);
      bg.addColorStop(0, k.col);
      bg.addColorStop(.72, 'rgba(30,14,40,.95)');
      bg.addColorStop(1, 'rgba(10,5,16,.95)');
      g.fillStyle = bg;
      g.beginPath(); g.arc(cx, cy, R * .62, 0, TAU); g.fill();
      const im = k.av ? foeImg(k.av) : null;
      if (im && im.complete && im.naturalWidth) {
        g.save();
        g.beginPath(); g.arc(cx, cy, R * .52, 0, TAU); g.clip();
        g.drawImage(im, cx - R * .52, cy - R * .52, R * 1.04, R * 1.04);
        g.restore();
      } else {
        g.fillStyle = 'rgba(255,255,255,.55)';
        g.beginPath(); g.arc(cx - R * .16, cy - R * .07, R * .075, 0, TAU); g.fill();
        g.beginPath(); g.arc(cx + R * .16, cy - R * .07, R * .075, 0, TAU); g.fill();
      }
      /* 테두리를 조금 두껍게 — 커진 적이 어두운 필드 위에서도 또렷하게 (#9026) */
      g.strokeStyle = k.midboss ? '#5fc8ff' : k.boss ? '#ff6a86' : k.elite ? '#8fd8ff' : 'rgba(255,255,255,.5)';
      g.lineWidth = ((k.boss || k.midboss) ? 7 : k.elite ? 5.5 : 4.5) * Q;
      g.beginPath(); g.arc(cx, cy, R * .62, 0, TAU); g.stroke();
    }
    FOE_SPR[key] = cv;
    return cv;
  }

  /* ============================================================
     #9732 — 보스 아우라 · 이름표
     보스마다 캐릭터에 맞는 빛깔로 «한눈에 보스» 임을 알린다.
     색은 'r,g,b' 문자열로 두고 투명도를 붙여 쓴다.
     ============================================================ */
  const BOSS_AURA = {
    /* 부루포드 — 흑기사의 푸른 서리 기운 */
    bruford:  { a: '150,226,255', b: '58,104,255', ring: '176,232,255', spark: '224,246,255', kind: 'frost' },
    /* 타커스 — 묵직한 황동빛 강철 */
    tarkus:   { a: '255,178,96',  b: '176,52,24',  ring: '255,205,140', spark: '255,226,176', kind: 'steel' },
    /* 두비 — 독기 */
    doobie:   { a: '226,122,210', b: '106,26,106', ring: '255,160,240', spark: '255,198,244', kind: 'poison' },
    /* DIO — 진홍 */
    boss:     { a: '255,138,154', b: '122,16,48',  ring: '255,180,195', spark: '255,208,216', kind: 'vamp' },
    /* 최종보스 DIO — 황금 + 진홍 */
    diofinal: { a: '255,215,94',  b: '212,20,47',  ring: '255,227,138', spark: '255,154,168', kind: 'vamp' }
  };
  function rgba(a, al) { return 'rgba(' + a + ',' + (Math.max(0, Math.min(1, al))).toFixed(3) + ')'; }
  /* 카메라 — 세계 좌표 ↔ 화면 좌표 (50-render 의 변환과 같은 식) */
  function camNow() { return GS.cam || { x: GS.W / 2, y: GS.H / 2, z: 1, px: 0, py: 0 }; }
  function scrX(wx) { const q = camNow(), z = q.z || 1; return (wx - q.x) * z + q.x + (q.px || 0); }
  function scrY(wy) { const q = camNow(), z = q.z || 1; return (wy - q.y) * z + q.y + (q.py || 0); }
  function wldX(sx) { const q = camNow(), z = q.z || 1; return (sx - q.x - (q.px || 0)) / z + q.x; }
  function wldY(sy) { const q = camNow(), z = q.z || 1; return (sy - q.y - (q.py || 0)) / z + q.y; }
  /* 1234 → «1,234» */
  function fmtHp(n) {
    return String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function bossAuraOf(f) { return BOSS_AURA[f.kind] || BOSS_AURA.boss; }

  /* 보스 몸을 감싸는 빛무리 · 도는 고리 · 발밑 고리 · 떠오르는 빛 */
  function drawBossAura(c, B, f, r) {
    const S = GS.S, k = bossAuraOf(f), t = B.t + (f.seed || 0);
    const fy = f.y - (f.dz || 0);              /* 🏛 탑 위로 떠 있으면 같이 올라간다 (#11281) */
    const isFinal = (f.kind === 'diofinal' || !!f.final);
    const pulse = .5 + .5 * Math.sin(t * 3.2);
    const big = isFinal ? 1.18 : 1;
    c.save();
    /* 1. 몸 전체를 감싸는 빛무리 */
    const R = r * (2.35 + pulse * .35) * big;
    const g = c.createRadialGradient(f.x, fy, r * .3, f.x, fy, R);
    g.addColorStop(0, rgba(k.a, .34 + pulse * .14));
    g.addColorStop(.45, rgba(k.b, .26));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(f.x, fy, R, 0, TAU); c.fill();
    /* 2. 발밑 고리 — 땅에 서 있는 느낌 */
    c.strokeStyle = rgba(k.ring, .42 + .22 * pulse);
    c.lineWidth = 2 * S;
    c.beginPath(); c.ellipse(f.x, f.y + r * .62, r * (1.45 + pulse * .1) * big, r * .5 * big, 0, 0, TAU); c.stroke();
    /* 3. 발밑 고리 (떠 있을 때는 그림 높이에) */
    if (f.dz > 1) {
      c.strokeStyle = rgba(k.ring, .3 + .2 * pulse);
      c.lineWidth = 1.8 * S;
      c.beginPath(); c.ellipse(f.x, fy + r * .62, r * (1.25 + pulse * .1), r * .42, 0, 0, TAU); c.stroke();
    }
    /* 3. 몸 주위를 도는 두 겁 고리 (보스마다 속도·각도 다름) */
    for (let i = 0; i < 2; i++) {
      const ph = (t * (i ? 1.9 : 1.15) + i * 2.1) % TAU;
      c.strokeStyle = rgba(i ? k.a : k.ring, (i ? .38 : .55) * (.7 + .3 * pulse));
      c.lineWidth = (i ? 1.3 : 1.9) * S;
      c.beginPath();
      c.arc(f.x, fy, r * (1.3 + i * .22) * big, ph, ph + Math.PI * (1.1 - i * .3));
      c.stroke();
    }
    /* 4. 떠오르는 작은 빛 */
    const n = isFinal ? 9 : 6;
    for (let i = 0; i < n; i++) {
      const ph = (t * .5 + i / n) % 1;
      const ang = i * 2.399 + t * .45;
      const rad = r * (1.1 + .5 * (.5 + .5 * Math.sin(i * 3.1 + t * 1.7))) * big;
      const px = f.x + Math.cos(ang) * rad;
      const py = fy + Math.sin(ang) * rad * .78 - ph * r * 1.5;
      c.fillStyle = rgba(k.spark, (1 - ph) * .8);
      c.beginPath(); c.arc(px, py, (1.5 + (isFinal ? .9 : 0)) * S * (1 - ph * .45), 0, TAU); c.fill();
    }
    /* 5. 결이 다른 보스의 표식 */
    if (k.kind === 'vamp') {
      /* DIO — «고고고» 일렁임: 주기적으로 퍼지는 진동 고리 */
      const rg = (t * .75) % 1;
      c.strokeStyle = rgba(k.a, .5 * (1 - rg));
      c.lineWidth = 2.4 * S * (1 - rg * .55);
      c.beginPath(); c.arc(f.x, fy, r * (1.15 + rg * 1.6) * big, 0, TAU); c.stroke();
    } else if (k.kind === 'steel') {
      /* 타커스 — 묵직한 강철 반짝임 */
      const sh = .5 + .5 * Math.sin(t * 5.4);
      c.strokeStyle = rgba(k.spark, .16 + .3 * sh);
      c.lineWidth = 3.2 * S;
      c.beginPath(); c.moveTo(f.x - r * 1.15, f.y - r * .5); c.lineTo(f.x - r * .45, f.y - r * .95); c.stroke();
      c.beginPath(); c.moveTo(f.x + r * 1.15, f.y - r * .5); c.lineTo(f.x + r * .45, f.y - r * .95); c.stroke();
    } else if (k.kind === 'frost') {
      /* 부루포드 — 발밑에 서리 결정 */
      c.strokeStyle = rgba(k.spark, .3 + .25 * pulse);
      c.lineWidth = 1.6 * S;
      for (let i = 0; i < 4; i++) {
        const a2 = i * Math.PI / 2 + t * .3;
        const x0 = f.x + Math.cos(a2) * r * 1.15, y0 = fy + Math.sin(a2) * r * .55 + r * .5;
        c.beginPath(); c.moveTo(x0, y0);
        c.lineTo(x0 + Math.cos(a2) * r * .3, y0 + Math.sin(a2) * r * .3); c.stroke();
      }
    }
    /* 6. 🛡 탑 위의 왕 — «완전 무적» 의 보호막 (#11281)
       때려도 피해가 0 인 것이 한눈에 보이게 금빛 육각 방패를 두른다. */
    if (f.dioGuard) {
      const t2 = B.t * 2.2;
      c.globalAlpha = .5 + .2 * Math.sin(t2);
      c.strokeStyle = '#ffe38a';
      c.lineWidth = 2.4 * S;
      c.shadowColor = '#ffb95a'; c.shadowBlur = 18 * S;
      c.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a2 = -Math.PI / 2 + i / 6 * TAU + Math.sin(t2 * .4) * .05;
        const rr = r * 1.36;
        const px = f.x + Math.cos(a2) * rr, py = fy + Math.sin(a2) * rr;
        if (i) c.lineTo(px, py); else c.moveTo(px, py);
      }
      c.closePath(); c.stroke();
      c.shadowBlur = 0;
      c.globalAlpha = .10 + .06 * Math.sin(t2);
      c.fillStyle = '#ffe9a8';
      c.fill();
      c.globalAlpha = 1;
    }
    c.restore();
  }
  /* 보스 머리 위 이름표 — 이름 + 남은 체력 숫자 + 얇은 체력 굵기 (#9732) */
  function drawBossPlate(c, B, f, r) {
    const S = GS.S, mid = !!f.midboss;
    /* 🎬 도망 컷신 — 이름표·무적 표시는 막 뒤로 물린다 (#11436) */
    if (V && V.dio && V.dio.cut && V.dio.b === f) return;
    const isFinal = (f.kind === 'diofinal' || !!f.final);
    const k = bossAuraOf(f);
    const guarded = !!f.dioGuard;
    const nm = (guarded ? '🛡 ' : isFinal ? '👑 ' : mid ? '💀 ' : '') + (f.char.name || 'DIO');
    const hp = Math.max(0, Math.ceil(f.hp)), mx = Math.max(1, Math.round(f.maxHp));
    const fsN = Math.max(11, Math.round(12 * S));
    const fsH = Math.max(10, Math.round(9.5 * S));
    const hpTxt = (guarded ? '무적 · ' : '') + 'HP ' + fmtHp(hp) + ' / ' + fmtHp(mx);
    c.save();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 ' + fsN + 'px system-ui,-apple-system,"Noto Sans KR",sans-serif';
    const wN = c.measureText(nm).width;
    c.font = '900 ' + fsH + 'px system-ui,-apple-system,"Noto Sans KR",sans-serif';
    const wH = c.measureText(hpTxt).width;
    const pad = 6 * S;
    const w = Math.max(wN, wH) + pad * 2;
    const h = fsN + fsH + 5 * S;
    /* 화면 밖으로 나가지 않게 붙잡는다 — 보스가 화면 가까이 왔을 때 이름이 잘리지 않게 (#9732) */
    const sx0 = scrX(f.x), sy0 = scrY(f.y - (f.dz || 0));
    if (sx0 < -60 || sx0 > GS.W + 60 || sy0 < -60 || sy0 > GS.H + 60) { c.restore(); return; }
    /* 🎥 카메라 배율과 상관없이 «화면 크기 그대로» — 거대한 보스 머리 위에 붙는다 (#10979) */
    c.setTransform(GS.dpr, 0, 0, GS.dpr, 0, 0);
    const half = w / 2;
    const csx = Math.min(Math.max(sx0, half + 5), GS.W - half - 5);
    /* 화면에 보이는 보스 몸 반지름 (무대 반지름 × 배율) */
    const rScr = r * ((typeof camZoomOf === 'function') ? camZoomOf(B) : 1);
    /* 위쪽 HUD·보스 바 자리면 머리 위 대신 발밑에 단다 */
    const topSafe = (V && V.party && V.party.length > 1) ? 198 : 176;
    let csy = sy0 - rScr - 11 * S;                 /* 이름표 바닥 (스크린 좌표) */
    if (csy - h < topSafe) csy = sy0 + rScr + 12 * S + h;
    /* 🏛 탑 위·도망 중처럼 보스가 화면 끝까지 올라가도 이름표가 잘리지 않게 (#11281) */
    csy = clamp(csy, h + 8, GS.H - 6);
    const cx = csx, by = csy;
    const x = cx - w / 2, y = by - h;
    /* 판 */
    c.fillStyle = 'rgba(8,4,14,.78)';
    roundRect(c, x, y, w, h, 5 * S); c.fill();
    c.strokeStyle = rgba(k.ring, .85);
    c.lineWidth = 1.3 * S;
    roundRect(c, x, y, w, h, 5 * S); c.stroke();
    /* 남은 체력 줄 — 판 아래쪽 테두리 */
    const frac = Math.max(0, Math.min(1, f.hp / mx));
    c.fillStyle = 'rgba(255,255,255,.12)';
    roundRect(c, x + 1.5 * S, y + h - 3 * S, w - 3 * S, 2 * S, 1 * S); c.fill();
    c.fillStyle = rgba(k.a, .95);
    roundRect(c, x + 1.5 * S, y + h - 3 * S, Math.max(1, (w - 3 * S) * frac), 2 * S, 1 * S); c.fill();
    /* 이름 */
    c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 3 * S;
    c.fillStyle = rgba(k.ring, 1);
    c.font = '900 ' + fsN + 'px system-ui,-apple-system,"Noto Sans KR",sans-serif';
    c.fillText(nm, cx, y + fsN * .5 + 2 * S);
    /* 남은 체력 숫자 */
    c.fillStyle = '#fff';
    c.font = '900 ' + fsH + 'px system-ui,-apple-system,"Noto Sans KR",sans-serif';
    c.fillText(hpTxt, cx, y + fsN + fsH * .5 + 3 * S);
    c.restore();
  }

  /* 🩸 출혈(#10447) — 붉은 테 + 흘러내리는 핏방울. 적이 많아도 가볍게: 글자 없이 색만으로 보여 준다
     (틱 피해 숫자는 dealDamage → popDamage 가 붉은색으로 띄운다) */
  function drawFoeBleed(c, B, f, r) {
    const S = GS.S, sd = f.seed || 0;
    const k = Math.min(1, (f.bleed.t || 0) / .6);      /* 끝무렵엔 옅어진다 */
    c.save();
    /* 1. 몸을 감싸는 붉은 기운 */
    c.globalAlpha = .3 * k;
    c.fillStyle = 'rgba(176,18,30,.55)';
    c.beginPath(); c.arc(f.x, f.y, r * 1.14 + Math.sin(B.t * 7 + sd) * 1.4 * S, 0, TAU); c.fill();
    /* 2. 테 — 베인 자리가 붉게 달아오른 느낌 */
    c.globalAlpha = .72 * k;
    c.strokeStyle = '#ff3d50';
    c.lineWidth = 2.4 * S;
    c.shadowColor = '#ff2a3d'; c.shadowBlur = 9 * S;
    c.beginPath(); c.arc(f.x, f.y, r * 1.05, 0, TAU); c.stroke();
    c.shadowBlur = 0;
    /* 3. 흘러내리는 핏방울 셋 */
    c.fillStyle = '#c81e2a';
    for (let i = 0; i < 3; i++) {
      const ph = ((B.t * .9 + i / 3 + sd) % 1);
      c.globalAlpha = (1 - ph) * .85 * k;
      c.beginPath();
      c.arc(f.x + Math.sin(i * 2.1 + sd) * r * .72, f.y + r * .5 + ph * r * 1.2,
        Math.max(.7, (2.8 - ph * 1.4) * S), 0, TAU);
      c.fill();
    }
    c.restore();
    c.globalAlpha = 1;
  }

  /* 🖤 브루포드 머리카락 속박(#10594) — 묶인 적의 몸에 칭칭 감긴 검은 흑발.
     어두운 배경에서도 «검은 머리카락» 이 또렷이 읽히게, 보랏빛 번짐 위에 검은 심과
     밝은 광택을 겹쳐 그린다. 굽이치는 세 줄 + 늘어진 끝가닥 + 조여드는 매듭. */
  function drawFoeBind(c, B, f, r) {
    const S = GS.S, sd = (f.vsBind && f.vsBind.seed) || f.seed || 0;
    const t = B.t + sd;
    const k = Math.min(1, Math.max(0, f.vsBind.t) / .35);      /* 풀리기 직전엔 옅어진다 */
    c.save();
    c.lineCap = 'round';
    /* 0. 몸을 에워싸는 어두운 기운 — 머리카락에 감혀 그늘이 진 자리 */
    c.globalAlpha = .62 * k;
    const g = c.createRadialGradient(f.x, f.y, r * .3, f.x, f.y, r * 1.4);
    g.addColorStop(0, 'rgba(8,4,18,.6)');
    g.addColorStop(.62, 'rgba(14,8,28,.44)');
    g.addColorStop(1, 'rgba(8,4,18,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(f.x, f.y, r * 1.4, 0, TAU); c.fill();
    /* 1. 몸을 빙빙 두르는 가닥 세 줄 — 서로 반대 방향으로 감긴다 */
    for (let i = 0; i < 3; i++) {
      const dir = i === 1 ? -1 : 1;
      const ph = t * (1.5 + i * .38) * dir + i * 2.1;
      const rr = r * (1.05 + i * .15);
      c.beginPath();
      for (let s2 = 0; s2 <= 30; s2++) {
        const a2 = s2 / 30 * TAU + ph * .3;
        /* 반지름이 각도에 따라 늘었다 줄었다 — 고리가 아니라 «몸을 감고 도는 가닥» */
        const wob = 1 + Math.sin(a2 * 2 + ph + i * 1.3) * .17 + Math.sin(a2 * 5 + ph) * .05;
        const px = f.x + Math.cos(a2) * rr * wob;
        const py = f.y + Math.sin(a2) * rr * .94 * wob + Math.sin(a2 * 2 + ph) * r * .1;
        if (s2) c.lineTo(px, py); else c.moveTo(px, py);
      }
      c.closePath();
      /* 보랏빛 번짐 — 어두운 배경에서 «검은 머리카락» 이 보이게 하는 테 */
      c.globalAlpha = .30 * k;
      c.strokeStyle = '#7d5fd6';
      c.lineWidth = (9 - i) * S;
      c.shadowColor = '#8a6cf0'; c.shadowBlur = 6 * S;
      c.stroke();
      c.shadowBlur = 0;
      /* 검은 심 — 진짜 흑발 (굵게, 이게 주인공) */
      c.globalAlpha = 1 * k;
      c.strokeStyle = '#07030d';
      c.lineWidth = (5.2 - i * .6) * S;
      c.stroke();
      /* 광택 — 흑발의 보랏빛 하이라이트 */
      c.globalAlpha = (.55 + .1 * Math.sin(ph * 3)) * k;
      c.strokeStyle = '#c9b6ff';
      c.lineWidth = 1.3 * S;
      c.stroke();
    }
    /* 2. 빼져나온 끝가닥 — 묶인 몸에서 바깥으로 흘러내리는 검은 머리카락 */
    for (let i = 0; i < 7; i++) {
      const a0 = i * .897 + sd * .5 + Math.sin(t * 1.4 + i) * .12;
      const x0 = f.x + Math.cos(a0) * r * 1.02, y0 = f.y + Math.sin(a0) * r * .8;
      const len = r * (.55 + .3 * ((i % 3) / 2));
      const sway = Math.sin(t * 2.6 + i) * r * .3;
      c.beginPath(); c.moveTo(x0, y0);
      c.quadraticCurveTo(x0 + sway, y0 + len * .55, x0 + sway * 1.5, y0 + len);
      c.globalAlpha = .45 * k;
      c.strokeStyle = '#7d5fd6'; c.lineWidth = 4.6 * S;
      c.shadowColor = '#8a6cf0'; c.shadowBlur = 9 * S; c.stroke();
      c.shadowBlur = 0;
      c.globalAlpha = .95 * k;
      c.strokeStyle = '#0a0614'; c.lineWidth = 2.4 * S; c.stroke();
      c.globalAlpha = .75 * k;
      c.strokeStyle = '#b9a2ff'; c.lineWidth = .9 * S; c.stroke();
    }
    /* 3. 한 바퀴씩 조여드는 «매듭» — 밝은 고리가 안쪽으로 조인다 */
    const knot = (t * 1.15) % 1;
    c.globalAlpha = (1 - knot) * .85 * k;
    c.strokeStyle = '#e2d5ff';
    c.lineWidth = 1.8 * S;
    c.shadowColor = '#a98bff'; c.shadowBlur = 10 * S;
    c.beginPath(); c.arc(f.x, f.y, r * (1.42 - knot * .34), 0, TAU); c.stroke();
    c.restore();
    c.globalAlpha = 1; c.shadowBlur = 0;
  }

  /* ============================================================
     ⚸🔥☠ 속성 표시 (#11509) — 적 머리·몸 주변에 «지금 무슨 상태인지» 를 그린다
     ------------------------------------------------------------
     출혈(붉은 테)과 섞이지 않게 «모양» 으로 구분한다:
       🔥 화염 — 몸 위로 타오르는 주황 불꽃 + 주황 테
       ☠ 맹독 — 보랏빛·연두빛 거품이 떠오르고 아래로 독이 고인 느낌
       ⚸ 전격 — 몸을 훑는 하늘색 번개 세 가닥 (맞은 직후 0.22초만)
     300 마리에 붙어도 부담이 없게 그림자(shadowBlur)는 «화염·독 테» 에만
     짧게 쓰고, 나머지는 단순 경로로 그린다.
     ============================================================ */
  function drawFoeElem(c, B, f, r) {
    const S = GS.S, sd = f.seed || 0, t = B.t + sd;
    const e = f.elem;
    c.save();
    /* 몸빛 — «지금 불타는/중독된» 것이 색만으로도 읽히게 가산 합성으로 살짝 물들인다 */
    if (e && (e.fire || e.poison)) {
      c.globalCompositeOperation = 'lighter';
      if (e.fire) {
        c.globalAlpha = .20;
        c.fillStyle = '#ff6a1a';
        c.beginPath(); c.arc(f.x, f.y, r * .96, 0, TAU); c.fill();
      }
      if (e.poison) {
        c.globalAlpha = .16;
        c.fillStyle = '#7dff5a';
        c.beginPath(); c.arc(f.x, f.y + r * .12, r * .92, 0, TAU); c.fill();
      }
      c.globalCompositeOperation = 'source-over';
    }
    /* 🔥 화염 */
    if (e && e.fire) {
      const k = Math.min(1, (e.t || 0) / .5);
      c.globalAlpha = .40 * k;
      const g = c.createRadialGradient(f.x, f.y, r * .2, f.x, f.y, r * 1.6);
      g.addColorStop(0, 'rgba(255,170,60,.62)');
      g.addColorStop(1, 'rgba(255,90,20,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(f.x, f.y, r * 1.6, 0, TAU); c.fill();
      /* 몸을 감싸는 불꽃 세 갈래 — 속이 노란 심까지 */
      for (let i = 0; i < 3; i++) {
        const a = t * 2.2 + i * 2.1;
        const bx0 = f.x + Math.cos(a) * r * .62;
        const hgt = r * (1.35 + .3 * Math.sin(t * 7 + i * 1.7));
        const wdt = r * .40;
        c.globalAlpha = .92 * k;
        c.fillStyle = i === 0 ? '#ffd23f' : i === 1 ? '#ff8a3a' : '#ff4d1a';
        c.beginPath();
        c.moveTo(bx0 - wdt, f.y - r * .05);
        c.quadraticCurveTo(bx0 - wdt * .2, f.y - hgt * .7, bx0 + Math.sin(t * 9 + i) * wdt * .6, f.y - hgt);
        c.quadraticCurveTo(bx0 + wdt * .75, f.y - hgt * .55, bx0 + wdt, f.y - r * .05);
        c.closePath(); c.fill();
        /* 불꽃 심 — 가운데만 밝게 */
        c.globalAlpha = .55 * k;
        c.fillStyle = '#fff6cf';
        c.beginPath();
        c.moveTo(bx0 - wdt * .34, f.y - r * .12);
        c.quadraticCurveTo(bx0, f.y - hgt * .55, bx0 + Math.sin(t * 11 + i) * wdt * .3, f.y - hgt * .78);
        c.quadraticCurveTo(bx0 + wdt * .34, f.y - hgt * .4, bx0 + wdt * .34, f.y - r * .12);
        c.closePath(); c.fill();
      }
      c.globalAlpha = .8 * k;
      c.strokeStyle = '#ff8a3a'; c.lineWidth = Math.max(2.4 * S, r * .16);
      c.shadowColor = '#ff6a2a'; c.shadowBlur = 8 * S;
      c.beginPath(); c.arc(f.x, f.y, r * 1.1 + Math.sin(t * 6) * 1.4 * S, 0, TAU); c.stroke();
      c.shadowBlur = 0;
    }
    /* ☠ 맹독 */
    if (e && e.poison) {
      const k = Math.min(1, (e.t || 0) / .6);
      const st = Math.max(1, e.stack | 0);
      c.globalAlpha = .30 * k;
      c.fillStyle = 'rgba(120,40,150,.5)';
      c.beginPath(); c.arc(f.x, f.y + r * .25, r * 1.12, 0, TAU); c.fill();
      c.globalAlpha = .72 * k;
      c.strokeStyle = st >= 3 ? '#c07bff' : '#9dff5a';
      c.lineWidth = Math.max(2 * S, r * .13) + st * .5 * S;
      c.beginPath(); c.arc(f.x, f.y + r * .18, r * 1.06, 0, TAU); c.stroke();
      /* 떠오르는 독방울 */
      for (let i = 0; i < 2 + st; i++) {
        const ph = ((t * .85 + i / (2 + st)) % 1);
        c.globalAlpha = (1 - ph) * .8 * k;
        c.fillStyle = i % 2 ? '#b6ff6a' : '#a06cff';
        c.beginPath();
        c.arc(f.x + Math.sin(i * 2.3 + sd) * r * .72, f.y + r * .55 - ph * r * 1.5,
          Math.max(.8, (2.6 - ph * 1.3) * S), 0, TAU);
        c.fill();
      }
    }
    /* ⚸ 전격 — 맞은 직후 잠깐 지직거리는 번개 세 가닥 */
    if ((f.zapT || 0) > 0) {
      const k = clamp(f.zapT / .22, 0, 1);
      c.globalAlpha = k;
      c.strokeStyle = '#bfe9ff';
      c.lineWidth = 2.2 * S;
      c.lineCap = 'round';
      c.shadowColor = '#8fe9ff'; c.shadowBlur = 8 * S;
      for (let i = 0; i < 3; i++) {
        const a0 = t * 6 + i * 2.2;
        const x0 = f.x + Math.cos(a0) * r * .95, y0 = f.y + Math.sin(a0) * r * .95;
        const a1 = a0 + 1.1;
        c.beginPath(); c.moveTo(x0, y0);
        c.lineTo((x0 + f.x) * .5 + Math.sin(t * 30 + i) * 5 * S, (y0 + f.y) * .5 + Math.cos(t * 26 + i) * 5 * S);
        c.lineTo(f.x + Math.cos(a1) * r * .55, f.y + Math.sin(a1) * r * .55);
        c.stroke();
      }
      c.shadowBlur = 0;
    }
    /* 상태 뱃지 — 머리 위에 작게 «불·독·번개» 표시 (한눈에 알아보게) */
    const marks = [];
    if (e && e.fire) marks.push('#ff8a3a');
    if (e && e.poison) marks.push('#9dff5a');
    if ((f.zapT || 0) > 0) marks.push('#8fe9ff');
    if (marks.length) {
      const my = f.y - r - 7 * S;
      for (let i = 0; i < marks.length; i++) {
        const mx = f.x + (i - (marks.length - 1) / 2) * 8 * S;
        c.globalAlpha = .95;
        c.fillStyle = marks[i];
        c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1 * S;
        c.beginPath(); c.arc(mx, my, 2.6 * S, 0, TAU); c.fill(); c.stroke();
      }
    }
    c.restore();
    c.globalAlpha = 1; c.shadowBlur = 0;
  }

  /* 🥊 경직 표시 (#10606) — 머리 위에서 도는 잔별 셋. «지금 멈춰 있다» 는 게 한눈에 보이게 */
  function drawFoeStun(c, B, f, r) {
    const S = GS.S, k = Math.min(1, (f.stun || 0) / .22);
    c.save();
    c.globalAlpha = .55 * k;
    c.strokeStyle = '#ffe38a'; c.lineWidth = 1.6 * S;
    c.beginPath(); c.arc(f.x, f.y, r * 1.1, 0, TAU); c.stroke();
    c.lineWidth = 1.7 * S;
    for (let i = 0; i < 3; i++) {
      const a = B.t * 4.4 + i * TAU / 3;
      const sx = f.x + Math.cos(a) * r * .9;
      const sy = f.y - r * .82 + Math.sin(a) * r * .34;
      c.globalAlpha = (.4 + .6 * (0.5 + 0.5 * Math.sin(a * 1.7))) * k;
      c.strokeStyle = '#fff3c4';
      c.beginPath();
      for (let j = 0; j < 4; j++) {
        const aa = j * Math.PI / 2 + a * .6;
        c.moveTo(sx + Math.cos(aa) * 1.9 * S, sy + Math.sin(aa) * 1.9 * S);
        c.lineTo(sx + Math.cos(aa) * 5.6 * S, sy + Math.sin(aa) * 5.6 * S);
      }
      c.stroke();
    }
    c.restore();
    c.globalAlpha = 1;
  }

  /* ============================================================
     👮 경찰봉(#11085) · 💥 돌진 예고(#11105) 그림
     ============================================================ */
  function drawFoeBaton(c, B, f, r, alpha) {
    const im = batonImg();
    if (!im || !im.complete || !im.naturalWidth) return;
    const S = GS.S;
    const p = f.swingT > 0 ? clamp(1 - f.swingT / BATON.dur, 0, 1) : -1;
    const rel = p >= 0 ? batonRel(p) : BATON.idle + Math.sin(B.now * 2.4 + f.seed) * .05;
    const face = (typeof f.face === 'number') ? f.face : Math.PI / 2;
    const ang = face + rel;
    /* 손 — 몸 옆면, 조금 앞. 봉은 이 점을 축으로 돈다 */
    const hx = f.x + Math.cos(face + .95) * r * .82;
    const hy = f.y + Math.sin(face + .95) * r * .82 + r * .05;
    const len = r * BATON.len;
    const wid = len * (im.naturalHeight / im.naturalWidth) * BATON.thick;
    const tipR = len * BATON.px;                 /* 손에서 봉 끝까지 */
    /* 휘두르는 자리 — 봉이 지나간 길을 밝게 남긴다 (한눈에 «휘둘렀다» 가 보이게) */
    if (p > .24 && p < .82) {
      const a0 = face + batonRel(Math.max(.2, p - .3));
      let a1 = ang;
      c.save();
      c.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        c.globalAlpha = alpha * (.62 - i * .16);
        c.strokeStyle = i ? 'rgba(196,225,255,.95)' : '#ffffff';
        c.shadowColor = 'rgba(190,220,255,.9)';
        c.shadowBlur = (i ? 6 : 12) * S;
        c.lineWidth = (7.5 - i * 2.2) * S;
        c.beginPath();
        c.arc(hx, hy, tipR * (1 - i * .1), Math.min(a0, a1), Math.max(a0, a1));
        c.stroke();
      }
      c.restore();
    }
    c.save();
    c.translate(hx, hy);
    c.rotate(ang + Math.PI);                   /* 그림의 긴 쪽이 «정면» 을 향하게 */
    c.globalAlpha = alpha * (p >= 0 ? 1 : .9);
    /* 어두운 봉이 어두운 바닥에 묻히지 않게 가장자리에 옅은 빛을 두른다 */
    c.shadowColor = 'rgba(200,224,255,.95)';
    c.shadowBlur = 8 * S;
    c.drawImage(im, -BATON.px * len, -BATON.py * wid, len, wid);
    /* 봉 중간의 «빛 줄» — 검은 봉이 작게 줄어도 한 줄로 보이게 */
    c.shadowBlur = 0;
    c.globalAlpha = alpha * .55;
    c.strokeStyle = '#eaf2ff';
    c.lineWidth = Math.max(1.1, 1.4 * S);
    c.beginPath();
    c.moveTo(-BATON.px * len + len * .04, 0);
    c.lineTo((1 - BATON.px) * len - len * .02, 0);
    c.stroke();
    c.globalAlpha = alpha * .85;
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc((1 - BATON.px) * len - len * .02, 0, Math.max(1.2, 1.6 * S), 0, TAU); c.fill();
    c.restore();
    c.shadowBlur = 0;
  }

  function drawFoeCharge(c, B, f, r, alpha) {
    const S = GS.S;
    const wind = f.dashPhase === 'wind';
    const go = f.dashPhase === 'go';
    if (!wind && !go) return;
    const k = wind ? clamp(1 - (f.dashT || 0) / CHARGE.wind, 0, 1) : 1;
    const pulse = .5 + .5 * Math.sin(B.now * (wind ? 26 : 12));
    c.save();
    c.globalAlpha = alpha;
    if (go) {
      /* 돌진 잔상 — 방금 지나온 자리에 보랏빛 원을 남긴다 */
      c.fillStyle = 'rgba(196,110,255,.42)';
      for (let i = 1; i <= 3; i++) {
        c.beginPath();
        c.arc(f.x - Math.cos(f.dashAng) * i * r * .62, f.y - Math.sin(f.dashAng) * i * r * .62,
          r * (1 - i * .18), 0, TAU);
        c.fill();
      }
    } else {
      /* 기 모으는 빛무리 — 붉은 기가 몸을 감싸고 바닥에 고리가 돈다 */
      const R = r * (1.9 + .45 * pulse + .7 * k);
      const g = c.createRadialGradient(f.x, f.y, r * .45, f.x, f.y, R);
      g.addColorStop(0, 'rgba(255,86,140,' + (.42 + .26 * pulse).toFixed(3) + ')');
      g.addColorStop(.55, 'rgba(196,72,255,.30)');
      g.addColorStop(1, 'rgba(120,40,220,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(f.x, f.y, R, 0, TAU); c.fill();
      /* 바닥 고리 — «지금 돌진 준비 중» */
      c.strokeStyle = 'rgba(255,120,170,' + (.45 + .45 * pulse).toFixed(3) + ')';
      c.lineWidth = 2.6 * S;
      c.beginPath();
      c.ellipse(f.x, f.y + r * .6, r * (1.25 + .8 * k), r * (.48 + .3 * k), 0, 0, TAU);
      c.stroke();
      /* 방향선 — «이쪽으로 온다» 를 미리 보여 준다 */
      const L = (r + CHARGE.range * S * .78) * (.55 + .45 * k);
      c.save();
      c.translate(f.x, f.y); c.rotate(f.dashAng);
      const lg = c.createLinearGradient(0, 0, L, 0);
      lg.addColorStop(0, 'rgba(255,120,170,' + (.7 + .28 * pulse).toFixed(3) + ')');
      lg.addColorStop(1, 'rgba(255,120,170,0)');
      c.fillStyle = lg;
      c.shadowColor = 'rgba(255,90,150,.9)'; c.shadowBlur = 8 * S;
      c.beginPath();
      c.moveTo(r * .55, -3.4 * S); c.lineTo(L, -1.5 * S);
      c.lineTo(L + 11 * S, 0); c.lineTo(L, 1.5 * S); c.lineTo(r * .55, 3.4 * S);
      c.closePath(); c.fill();
      c.shadowBlur = 0;
      c.restore();
    }
    c.restore();
  }

  /* 👅 아담스의 혀 — 예고(입가의 보랏빛 기) → 뻗기 → 되감기 */
  function tongueReach(el) {
    const W0 = TONGUE.wind, O = TONGUE.out, H = TONGUE.hold, Bk = TONGUE.back;
    if (el <= W0) return 0;
    if (el <= W0 + O) { const q = (el - W0) / O; return 1 - (1 - q) * (1 - q); }
    if (el <= W0 + O + H) return 1;
    const q = clamp((el - W0 - O - H) / Bk, 0, 1);
    return 1 - q * q;
  }
  function drawFoeTongue(c, B, f, r, alpha) {
    if (!(f.tongT > 0) || f.dead) return;
    const S = GS.S;
    const el = TONGUE.all - f.tongT;
    const k = tongueReach(el);
    const ang = f.tongAng || 0;
    const mx = f.x + Math.cos(ang) * r * .5, my = f.y + Math.sin(ang) * r * .3;
    /* 예고 — 아직 혀가 나오기 전 «이쪽으로 온다» 는 얇은 보랏빛 선 */
    if (k <= .001) {
      const q = clamp(el / TONGUE.wind, 0, 1);
      const pulse = .5 + .5 * Math.sin(B.now * 30);
      c.save();
      c.globalAlpha = alpha * (.25 + .35 * q) * (.7 + .3 * pulse);
      c.translate(mx, my); c.rotate(ang);
      const L = (TONGUE.range * S) * (.4 + .6 * q);
      const g = c.createLinearGradient(0, 0, L, 0);
      g.addColorStop(0, 'rgba(255,120,230,.9)');
      g.addColorStop(1, 'rgba(190,90,255,0)');
      c.strokeStyle = g; c.lineWidth = 2.2 * S;
      c.beginPath(); c.moveTo(r * .4, 0); c.lineTo(L, 0); c.stroke();
      c.restore();
      return;
    }
    const L = tongueLen(f) * k;
    const w0 = TONGUE.w * S * (r / 26), w1 = w0 * .62;
    const seg = 9;
    const pts = [];
    for (let i = 0; i <= seg; i++) {
      const q = i / seg;
      const y = Math.sin(q * Math.PI * 1.7 - B.now * 11) * L * .05 * q;
      pts.push([L * q, y, w0 + (w1 - w0) * q]);
    }
    c.save();
    c.globalAlpha = alpha;
    c.translate(mx, my); c.rotate(ang);
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1] - pts[0][2]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1] - pts[i][2]);
    for (let i = pts.length - 1; i >= 0; i--) c.lineTo(pts[i][0], pts[i][1] + pts[i][2]);
    c.closePath();
    const g = c.createLinearGradient(0, 0, L, 0);
    g.addColorStop(0, '#7d368f');
    g.addColorStop(.5, '#bf55cf');
    g.addColorStop(1, '#ff8ae0');
    c.fillStyle = g;
    c.shadowColor = 'rgba(255,120,230,.85)'; c.shadowBlur = 9 * S;
    c.fill();
    c.shadowBlur = 0;
    /* 가운데 밝은 줄 + 끝 갈라짐 */
    c.strokeStyle = 'rgba(255,205,245,.8)';
    c.lineWidth = Math.max(1, w0 * .42); c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < pts.length; i++) { if (i) c.lineTo(pts[i][0], pts[i][1]); else c.moveTo(pts[i][0], pts[i][1]); }
    c.stroke();
    const tip = pts[pts.length - 1];
    c.strokeStyle = '#ff9ae8'; c.lineWidth = Math.max(1, w0 * .5);
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(tip[0] - w0 * .4, tip[1]);
      c.lineTo(tip[0] + w0 * .9, tip[1] + s * w0 * 1.1);
      c.stroke();
    }
    c.restore();
  }

  /* 💚 왕첸의 힐 — 모으는 동안 발밑에 크는 초록·자주 고리 */
  function drawFoeHeal(c, B, f, r, alpha) {
    if (!(f.healT > 0) || f.dead) return;
    const S = GS.S;
    const k = clamp(1 - f.healT / HEAL.cast, 0, 1);
    const pulse = .5 + .5 * Math.sin(B.now * 12);
    c.save();
    c.globalAlpha = alpha;
    for (let i = 0; i < 2; i++) {
      c.strokeStyle = i ? 'rgba(206,150,255,' + (.55 + .35 * pulse).toFixed(3) + ')'
        : 'rgba(110,247,168,' + (.65 + .3 * pulse).toFixed(3) + ')';
      c.lineWidth = (i ? 2.4 : 3.4) * S;
      c.shadowColor = i ? 'rgba(200,140,255,.9)' : 'rgba(110,247,168,.95)';
      c.shadowBlur = (i ? 6 : 10) * S;
      c.beginPath();
      c.ellipse(f.x, f.y + r * .55, r * (1.25 + 1.0 * k) * (i ? .82 : 1), r * (.5 + .38 * k) * (i ? .82 : 1), 0, 0, TAU);
      c.stroke();
    }
    c.shadowBlur = 0;
    /* 떠오르는 초록 빛 — 다 모이면 터진다 */
    for (let i = 0; i < 7; i++) {
      const ph = (B.now * .9 + i / 7) % 1;
      const a2 = i * 1.6 + B.now * .6;
      c.globalAlpha = alpha * (1 - ph) * (.9 - .5 * ph);
      c.fillStyle = '#9dffc4';
      c.beginPath();
      c.arc(f.x + Math.cos(a2) * r * 1.05, f.y + r * .55 - ph * r * 1.9, 3 * S * (1 - ph * .45), 0, TAU);
      c.fill();
    }
    c.globalAlpha = alpha;
    c.restore();
  }

  /* 🔪🐍 잭의 칼 · 두비의 뱀 — 날아가는 것 */
  function drawShots(c, B) {
    const list = V && V.shots;
    if (!list || !list.length) return;
    const S = GS.S;
    for (const n of list) {
      c.save();
      c.translate(n.x, n.y);
      c.rotate(n.ang);
      if (n.k === 'snake') {
        /* 꿈틀거리는 몸통 — 작은 사인 물결 + 머리 */
        const W = n.r * 1.7, L = n.r * 5.6;
        c.globalAlpha = .95;
        c.strokeStyle = '#5fd07a';
        c.lineWidth = Math.max(2, n.r * .62);
        c.lineCap = 'round';
        c.shadowColor = 'rgba(110,255,150,.8)'; c.shadowBlur = 7 * S;
        c.beginPath();
        for (let i = 0; i <= 8; i++) {
          const q = i / 8;
          const x = -L * .5 + L * q;
          const y = Math.sin(q * Math.PI * 2.2 - B.now * 16 + n.ph) * W * .45;
          if (i) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.stroke();
        c.shadowBlur = 0;
        /* 머리 + 눈 + 혀 */
        c.fillStyle = '#8cf0a2';
        c.beginPath(); c.ellipse(L * .5, 0, n.r * .95, n.r * .68, 0, 0, TAU); c.fill();
        c.fillStyle = '#1a2a1c';
        c.beginPath(); c.arc(L * .5 + n.r * .25, -n.r * .22, n.r * .17, 0, TAU); c.fill();
        c.strokeStyle = '#ff6ad0'; c.lineWidth = Math.max(1, n.r * .16);
        c.beginPath(); c.moveTo(L * .5 + n.r * .9, 0); c.lineTo(L * .5 + n.r * 1.7, 0); c.stroke();
      } else {
        /* 메스 — 밝은 날과 짧은 자루 */
        const L = Math.max(16 * S, n.r * 4.2), W = Math.max(2 * S, n.r * .6);
        c.globalAlpha = .96;
        const g = c.createLinearGradient(-L * .5, 0, L * .5, 0);
        g.addColorStop(0, 'rgba(190,215,255,.25)');
        g.addColorStop(.6, '#e6efff');
        g.addColorStop(1, '#ffffff');
        c.fillStyle = g;
        c.shadowColor = 'rgba(180,210,255,.9)'; c.shadowBlur = 8 * S;
        c.beginPath();
        c.moveTo(L * .5, 0);
        c.lineTo(-L * .1, -W * .6); c.lineTo(-L * .32, -W * .42);
        c.lineTo(-L * .32, W * .42); c.lineTo(-L * .1, W * .6);
        c.closePath(); c.fill();
        c.shadowBlur = 0;
        c.globalAlpha = .8;
        c.strokeStyle = 'rgba(200,225,255,.55)'; c.lineWidth = Math.max(1, n.r * .35);
        c.beginPath(); c.moveTo(-L * .45, 0); c.lineTo(-L * .95, 0); c.stroke();
      }
      c.restore();
    }
    c.globalAlpha = 1;
  }

  /* ============================================================
     💀 중간보스 고유 패턴 연출 (#11172 · #11194)
     ------------------------------------------------------------
     판정과 별개로, «상태»(act · t · ang)만 보고 그린다.
     그래서 방장 화면과 손님 화면이 같은 예고 링·검기·도약·사슬을 그린다. */
  function patState(f) {
    const bp = f.bp;
    if (bp && bp.act) return { act: bp.act, t: bp.t, ang: bp.ang || 0, tx: bp.x1, ty: bp.y1 };
    if (f.gAct) return { act: f.gAct, t: f.gT || 0, ang: f.gAng || 0, tx: f.gTX, ty: f.gTY };
    return null;
  }
  /* 도약 중 화면 위로 솟은 높이 — 방장·손님 같은 식 */
  function leapHeight(st, S) {
    if (!st || st.act !== 'leap') return 0;
    if (st.t <= BP.leapWind || st.t >= BP.leapWind + BP.leapFly) return 0;
    const k = clamp((st.t - BP.leapWind) / BP.leapFly, 0, 1);
    return Math.sin(Math.PI * Math.pow(k, .85)) * BP.leapH * S;
  }
  function drawBossPattern(c, B, f, r) {
    const st = patState(f);
    if (!st || f.dead) return;
    const S = GS.S;
    if (f.kind === 'bruford') drawBrufordPat(c, B, f, r, st, S);
    else if (f.kind === 'tarkus') drawTarkusPat(c, B, f, r, st, S);
  }
  /* 바닥에 깔리는 예고 — 채워지는 원 + 굵은 테 + 삐죽삐죽한 실 */
  function warnDisc(c, x, y, R, k, col) {
    const S = GS.S;
    c.save();
    c.globalAlpha = .14 + .1 * k;
    const g = c.createRadialGradient(x, y, R * .15, x, y, R);
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
    c.globalAlpha = .55 + .35 * k;
    c.strokeStyle = col; c.lineWidth = (1.6 + 2.2 * k) * S;
    c.setLineDash([7 * S, 6 * S]);
    c.beginPath(); c.arc(x, y, R, 0, TAU); c.stroke();
    c.setLineDash([]);
    /* 안쪽에서 자라는 «얇은 테» — 남은 시간이 한눈에 */
    c.globalAlpha = .8;
    c.lineWidth = 1.4 * S;
    c.beginPath(); c.arc(x, y, Math.max(2, R * (1 - k)), 0, TAU); c.stroke();
    c.restore();
  }
  /* 브루포드 — 흑발 올가미 · 흑기사의 검격 */
  function drawBrufordPat(c, B, f, r, st, S) {
    if (st.act === 'hair') {
      const R = BP.hairR * S;
      const hold = st.t >= BP.hairWind;
      const k = hold ? 1 : clamp(st.t / BP.hairWind, 0, 1);
      warnDisc(c, f.x, f.y, R, k, '#8a6cf0');
      if (hold) {
        /* 조여드는 순간 — 원 전체를 한 번 덮는 어두운 장막 */
        const kk = clamp((st.t - BP.hairWind) / BP.hairHold, 0, 1);
        c.save();
        c.globalAlpha = .26 * (1 - kk);
        c.fillStyle = '#1a0b2c';
        c.beginPath(); c.arc(f.x, f.y, R, 0, TAU); c.fill();
        c.restore();
      }
      /* 원 가장자리를 타고 도는 흑발 가닥 */
      c.save();
      c.lineCap = 'round';
      const t = B.t * 1.6;
      for (let i = 0; i < 10; i++) {
        const a0 = i / 10 * TAU + t * .5;
        const a1 = a0 + .34;
        const rr = R * .99;
        c.globalAlpha = (hold ? .85 : .5 + .3 * k);
        c.strokeStyle = '#100616'; c.lineWidth = 3.4 * S;
        c.beginPath();
        c.moveTo(f.x + Math.cos(a0) * rr, f.y + Math.sin(a0) * rr);
        c.quadraticCurveTo(f.x + Math.cos((a0 + a1) / 2) * rr * 1.04, f.y + Math.sin((a0 + a1) / 2) * rr * 1.04,
          f.x + Math.cos(a1) * rr, f.y + Math.sin(a1) * rr);
        c.stroke();
        c.globalAlpha *= .8;
        c.strokeStyle = '#a98bff'; c.lineWidth = 1.1 * S;
        c.stroke();
      }
      /* 묶인 사람마다 — 브루포드 몸에서 뻗어 나가 감기는 흑발 */
      for (const p of V.party) {
        if (!p.vsBind || p.dead) continue;
        drawHairStrand(c, f.x, f.y, p.x, p.y, r, p.r, B.t + (p.seed || 0));
      }
      c.restore();
      c.globalAlpha = 1;
      return;
    }
    /* ② 흑기사의 검격 */
    const half = BP.swordArc * .5, R = BP.swordReach * S;
    const wind = st.t < BP.swordWind;
    const k = wind ? clamp(st.t / BP.swordWind, 0, 1) : 1;
    const a0 = st.ang - half, a1 = st.ang + half;
    c.save();
    if (wind) {
      /* 예고 — 베일 부채꼴이 «차오른다» */
      c.globalAlpha = .16 + .18 * k;
      const g = c.createRadialGradient(f.x, f.y, r * .4, f.x, f.y, R);
      g.addColorStop(0, 'rgba(143,216,255,.05)');
      g.addColorStop(.72, 'rgba(143,216,255,.5)');
      g.addColorStop(1, 'rgba(191,234,255,.75)');
      c.fillStyle = g;
      c.beginPath(); c.moveTo(f.x, f.y); c.arc(f.x, f.y, R * (.55 + .45 * k), a0, a1); c.closePath(); c.fill();
      c.globalAlpha = .85;
      c.strokeStyle = '#bfeaff'; c.lineWidth = 2.2 * S;
      c.setLineDash([8 * S, 6 * S]);
      c.beginPath(); c.arc(f.x, f.y, R, a0, a1); c.stroke();
      c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + Math.cos(a0) * R, f.y + Math.sin(a0) * R);
      c.moveTo(f.x, f.y); c.lineTo(f.x + Math.cos(a1) * R, f.y + Math.sin(a1) * R); c.stroke();
      c.setLineDash([]);
    } else {
      /* 휘두르는 순간 — 앞을 쓸고 지나가는 검기 호 */
      const sk = clamp((st.t - BP.swordWind) / BP.swordDur, 0, 1);
      const lead = a0 + BP.swordArc * Math.min(1, sk * 1.12);
      c.globalAlpha = .9 * (1 - sk * .55);
      const g = c.createRadialGradient(f.x, f.y, R * .34, f.x, f.y, R);
      g.addColorStop(0, 'rgba(143,216,255,0)');
      g.addColorStop(.55, 'rgba(191,234,255,.45)');
      g.addColorStop(.9, 'rgba(255,255,255,.95)');
      g.addColorStop(1, 'rgba(143,216,255,.25)');
      c.fillStyle = g;
      c.shadowColor = '#8fd8ff'; c.shadowBlur = 24 * S;
      c.beginPath();
      c.arc(f.x, f.y, R, a0, lead);
      c.arc(f.x, f.y, R * .5, lead, a0, true);
      c.closePath(); c.fill();
      c.shadowBlur = 0;
      c.globalAlpha = 1 - sk * .5;
      c.strokeStyle = '#ffffff'; c.lineWidth = 3.4 * S; c.lineCap = 'round';
      c.beginPath(); c.arc(f.x, f.y, R * .96, Math.max(a0, lead - .9), lead); c.stroke();
      c.globalAlpha = .75 * (1 - sk * .5);
      c.strokeStyle = '#8fd8ff'; c.lineWidth = 6 * S;
      c.beginPath(); c.arc(f.x, f.y, R * .7, Math.max(a0, lead - .7), lead); c.stroke();
    }
    /* 검 — 손에 쥔 검날. 예고엔 뒤로 빼 들고, 휘두르면 호를 따라 간다 */
    const ba = wind ? a0 + .12 : a0 + BP.swordArc * clamp((st.t - BP.swordWind) / BP.swordDur, 0, 1);
    drawBlade(c, f.x, f.y, ba, r, BP.swordReach * S * .94, S);
    c.restore();
    c.globalAlpha = 1;
  }
  /* 흑발 한 다발 — 두 점을 잇는 굽이치는 검은 실 세 줄 */
  function drawHairStrand(c, x0, y0, x1, y1, r0, r1, t) {
    const S = GS.S;
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1;
    const ax = x0 + dx / d * r0 * .7, ay = y0 + dy / d * r0 * .7;
    const bx = x1 - dx / d * r1 * .8, by = y1 - dy / d * r1 * .8;
    const px = -dy / d, py = dx / d;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const o = (i - 1) * Math.max(r1 * .6, 11 * S);
      const wob = Math.sin(t * 3 + i * 2) * 16 * S;
      const mx = (ax + bx) / 2 + px * (o + wob);
      const my = (ay + by) / 2 + py * (o + wob);
      /* 보랏빛 번짐 — 어두운 바닥에서도 «검은 머리카락» 이 또렷하게 */
      c.globalAlpha = .62;
      c.strokeStyle = '#8a6cf0'; c.lineWidth = 19 * S;
      c.shadowColor = '#8a6cf0'; c.shadowBlur = 16 * S;
      c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, bx, by); c.stroke();
      c.shadowBlur = 0;
      c.globalAlpha = 1;
      c.strokeStyle = '#08030f'; c.lineWidth = 8.4 * S;
      c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, bx, by); c.stroke();
      c.globalAlpha = .55;
      c.strokeStyle = '#c9b6ff'; c.lineWidth = 2 * S;
      c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(mx, my, bx, by); c.stroke();
    }
    /* 몸에 감기는 마지막 매듭 */
    c.globalAlpha = .95;
    c.strokeStyle = '#0a0512'; c.lineWidth = 4 * S;
    c.beginPath(); c.ellipse(bx, by, r1 * .85, r1 * .55, Math.atan2(by - ay, bx - ax), 0, TAU); c.stroke();
    c.globalAlpha = .6;
    c.strokeStyle = '#a98bff'; c.lineWidth = 1.3 * S;
    c.stroke();
  }
  /* 흑기사의 검 — 몸에서 뻗어 나가는 검날 (강철 + 흰 날 + 얼음빛 번짐) */
  function drawBlade(c, x, y, ang, r, L, S) {
    c.save();
    c.translate(x, y); c.rotate(ang);
    const x0 = r * .25, x1 = x0 + L;
    c.globalAlpha = .95;
    c.shadowColor = '#8fd8ff'; c.shadowBlur = 14 * S;
    /* 날 */
    c.fillStyle = '#cfd9e8';
    c.beginPath();
    c.moveTo(x0, -r * .16); c.lineTo(x1 - L * .12, -r * .1);
    c.lineTo(x1, 0); c.lineTo(x1 - L * .12, r * .1); c.lineTo(x0, r * .16);
    c.closePath(); c.fill();
    /* 흰 날 끝 */
    c.fillStyle = 'rgba(255,255,255,.92)';
    c.beginPath();
    c.moveTo(x0 + L * .1, -r * .05); c.lineTo(x1, 0); c.lineTo(x0 + L * .1, r * .05);
    c.closePath(); c.fill();
    /* 손잡이 */
    c.fillStyle = '#2a2233';
    c.fillRect(x0 - r * .34, -r * .07, r * .36, r * .14);
    c.fillStyle = '#8fd8ff';
    c.fillRect(x0 - r * .1, -r * .13, r * .1, r * .26);
    c.restore();
  }
  /* 타커스 — 가서 내려찍기 · 사슬 수갑 */
  function drawTarkusPat(c, B, f, r, st, S) {
    if (st.act === 'leap') {
      const R = BP.leapHitR * S;
      const tx = st.tx == null ? f.x : st.tx, ty = st.ty == null ? f.y : st.ty;
      if (st.t < BP.leapWind) {
        const k = clamp(st.t / BP.leapWind, 0, 1);
        warnDisc(c, tx, ty, R, k, '#ffb03a');
        /* 착지점 십자 표시 */
        c.save();
        c.globalAlpha = .5 + .4 * k;
        c.strokeStyle = '#ffe38a'; c.lineWidth = 2 * S;
        c.beginPath();
        c.moveTo(tx - R * .22, ty); c.lineTo(tx + R * .22, ty);
        c.moveTo(tx, ty - R * .22); c.lineTo(tx, ty + R * .22);
        c.stroke();
        c.restore();
      } else if (st.t < BP.leapWind + BP.leapFly) {
        /* 나는 동안 — 바닥에 착지 반경이 남아 있고, 뒤로 «날아간 자리» 가 흐른다 */
        const k = clamp((st.t - BP.leapWind) / BP.leapFly, 0, 1);
        warnDisc(c, tx, ty, R, 1, '#ffb03a');
        c.save();
        c.globalAlpha = .5;
        c.strokeStyle = '#ffd9a0'; c.lineWidth = 6 * S; c.lineCap = 'round';
        c.beginPath();
        c.moveTo(f.x - (tx - f.x) * .28, f.y - (ty - f.y) * .28);
        c.lineTo(f.x, f.y);
        c.stroke();
        c.globalAlpha = .26;
        c.lineWidth = 14 * S;
        c.stroke();
        c.restore();
      }
      return;
    }
    if (st.act === 'chain' && st.t < BP.chainWind) {
      const k = clamp(st.t / BP.chainWind, 0, 1);
      c.save();
      c.globalAlpha = .55 + .3 * k;
      c.strokeStyle = '#cfd8e6'; c.lineWidth = 2 * S;
      c.setLineDash([6 * S, 5 * S]);
      c.beginPath(); c.arc(f.x, f.y, BP.chainLen * S * (.4 + .6 * k), 0, TAU); c.stroke();
      c.setLineDash([]);
      c.restore();
    }
  }
  /* 사슬 한 줄 — 타커스 몸과 묶인 사람을 잇는 굵은 쇠사슬 + 수갑 */
  function drawChainTo(c, B, p) {
    const ch = p.vsChain;
    if (!ch) return;
    const src = V.foes.find(function (f) { return f.id === ch.src && !f.dead; })
      || V.foes.find(function (f) { return f.kind === 'tarkus' && !f.dead; });   /* 손님 화면 — 사슬의 주인은 타커스 */
    if (!src) return;
    const S = GS.S;
    const dx = p.x - src.x, dy = p.y - src.y, d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d;
    const x0 = src.x + ux * src.r * .8, y0 = src.y + uy * src.r * .8;
    const x1 = p.x - ux * p.r * .72, y1 = p.y - uy * p.r * .72;
    /* 팽팽할 때는 곧게, 여유가 있으면 축 처진다 */
    const slack = Math.max(0, 1 - d / Math.max(1, ch.len)) * p.r * .55;
    const sag = (ch.pull > 0 ? -2 : 1) * slack;
    const mx = (x0 + x1) / 2 - uy * sag, my = (y0 + y1) / 2 + ux * sag + Math.abs(sag) * .3;
    c.save();
    c.lineCap = 'butt';
    const L = Math.hypot(x1 - x0, y1 - y0) || 1;
    const steps = Math.max(3, Math.round(L / (10 * S)));
    /* 굵은 쇠사슬 — 어두운 바닥에서도 보이게 그림자 테를 먼저 깔고 고리를 얹는다 */
    c.globalAlpha = .5;
    c.strokeStyle = '#2c3546'; c.lineWidth = 7 * S;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
    for (let i = 0; i <= steps; i++) {
      const k = i / steps;
      /* 이차 베지어 위의 점 */
      const bx = (1 - k) * (1 - k) * x0 + 2 * (1 - k) * k * mx + k * k * x1;
      const by = (1 - k) * (1 - k) * y0 + 2 * (1 - k) * k * my + k * k * y1;
      const ang = Math.atan2(uy, ux) + (i % 2 ? Math.PI / 2 : 0);
      c.save();
      c.translate(bx, by); c.rotate(ang);
      c.globalAlpha = .98;
      c.strokeStyle = '#9fadc2'; c.lineWidth = 4 * S;
      c.beginPath(); c.ellipse(0, 0, 5.4 * S, (i % 2 ? 3 : 2.3) * S, 0, 0, TAU); c.stroke();
      c.globalAlpha = .85;
      c.strokeStyle = '#e9f1ff'; c.lineWidth = 1.3 * S;
      c.beginPath(); c.ellipse(0, 0, 5.7 * S, (i % 2 ? 3.3 : 2.6) * S, 0, 0, TAU); c.stroke();
      c.restore();
    }
    /* 수갑 — 타커스 손목 고리 + 묶인 사람 쪽 고리 */
    c.globalAlpha = .95;
    c.strokeStyle = '#c8d3e4'; c.lineWidth = 3.2 * S;
    c.shadowColor = '#9fb0c8'; c.shadowBlur = 8 * S;
    c.beginPath(); c.arc(x0, y0, src.r * .34, 0, TAU); c.stroke();
    c.beginPath(); c.arc(x1, y1, p.r * .52, 0, TAU); c.stroke();
    c.lineWidth = 2.2 * S;
    c.beginPath(); c.arc(x1, y1, p.r * .3, 0, TAU); c.stroke();
    c.restore();
    /* 팽팽해진 순간 — 사슬이 당겨지며 하얗게 번쩍인다 */
    if (ch.pull > 0) {
      c.save();
      c.globalAlpha = Math.min(1, ch.pull * 5) * .8;
      c.strokeStyle = '#ffffff'; c.lineWidth = 2 * S;
      c.setLineDash([5 * S, 7 * S]);
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke();
      c.setLineDash([]);
      c.restore();
    }
    /* 남은 시간이 줄면 흔들린다 — 곧 풀린다는 신호 */
    if (ch.t < 1 && Math.sin(B.t * 26) > 0) {
      c.save();
      c.globalAlpha = .5;
      c.strokeStyle = '#ffffff'; c.lineWidth = 1.4 * S;
      c.beginPath(); c.arc(x1, y1, p.r * .62, 0, TAU); c.stroke();
      c.restore();
    }
    c.globalAlpha = 1; c.shadowBlur = 0;
  }

  /* ============================================================
     🏛🏛🏛 최종보스 DIO — 탑 · 네 가지 기술 · 도망 연출 (#11281 · #11294)
     ------------------------------------------------------------
     판정과 별개로 «상태»(V.dio.ph · d.act)만 보고 그린다.
     그래서 방장 화면과 손님 화면이 같은 예고선·빔·돌진·무다무다를 그린다.
     ============================================================ */
  /* 고대 석탑 — DIO 발밑에서 솟아 DIO 를 들어 올린다 */
  function drawDioTower(c, B) {
    const d = V && V.dio;
    if (!d || !d.b) return;
    const f = d.b, S = GS.S;
    /* 🎬 도망 컷신·도망 중에는 탑을 «절대» 그리지 않는다 (#11424)
       — 높이가 남아 있었거나 물리가 dz 를 키워도 기둥이 다시 솟지 않게. */
    if (d.ph >= 5 || d.cut) return;
    const dz = f.dz || 0;
    if (dz < 2) return;
    const r = f.r;
    const baseY = f.y + r * .58;
    const topY = f.y - dz + r * .58;
    const H = baseY - topY;
    if (H < 10) return;
    const hw = r * 1.02;                 /* 보스 몸보다 «조금 더 넓게» — 기둥이 보이게 */
    const botW = hw * 1.10, topW = hw * .86;
    c.save();
    /* 기둥 몸통 — 아래는 넓고 위는 조금 좀은 사다리골 */
    const g = c.createLinearGradient(f.x - botW, 0, f.x + botW, 0);
    g.addColorStop(0, '#2c2619');
    g.addColorStop(.16, '#5c5241');
    g.addColorStop(.40, '#a3967f');
    g.addColorStop(.60, '#8b7f6b');
    g.addColorStop(.86, '#4a4234');
    g.addColorStop(1, '#241f16');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(f.x - botW, baseY);
    c.lineTo(f.x - topW, topY);
    c.lineTo(f.x + topW, topY);
    c.lineTo(f.x + botW, baseY);
    c.closePath(); c.fill();
    const rows = Math.max(3, Math.round(H / (r * .34)));
    /* 돌 블록 이음매 — 가로 */
    c.strokeStyle = 'rgba(14,11,7,.62)'; c.lineWidth = 1.6 * S;
    for (let i = 1; i < rows; i++) {
      const q = i / rows;
      const y = baseY - H * q;
      const w2 = botW + (topW - botW) * q;
      c.beginPath(); c.moveTo(f.x - w2, y); c.lineTo(f.x + w2, y); c.stroke();
    }
    /* 세로 이음매 — 줄마나 어긋나게 */
    for (let i = 0; i < rows; i++) {
      const q = (i + .5) / rows;
      const y0 = baseY - H * q + H / rows * .5;
      const y1 = baseY - H * q - H / rows * .5;
      const w2 = botW + (topW - botW) * q;
      const off = (i % 2 ? .34 : -.34) * w2;
      c.beginPath(); c.moveTo(f.x + off, y0); c.lineTo(f.x + off, y1); c.stroke();
    }
    /* 양쪽 모서리 하이라이트 — 기둥이 밝게 서 있는 것처럼 */
    c.strokeStyle = 'rgba(255,236,190,.30)';
    c.lineWidth = 2.2 * S;
    c.beginPath(); c.moveTo(f.x - botW, baseY); c.lineTo(f.x - topW, topY); c.stroke();
    c.beginPath(); c.moveTo(f.x + botW, baseY); c.lineTo(f.x + topW, topY); c.stroke();
    /* 받침대(아래) — 두 단으로 넓게 */
    c.fillStyle = '#6d6250';
    c.fillRect(f.x - botW - 13 * S, baseY - 2 * S, (botW + 13 * S) * 2, 15 * S);
    c.fillStyle = '#8d8170';
    c.fillRect(f.x - botW - 6 * S, baseY - 12 * S, (botW + 6 * S) * 2, 10 * S);
    c.strokeStyle = 'rgba(14,11,7,.5)'; c.lineWidth = 1.4 * S;
    c.strokeRect(f.x - botW - 13 * S, baseY - 2 * S, (botW + 13 * S) * 2, 15 * S);
    /* 위·아래 테두리 — 금빛 */
    c.fillStyle = '#e6c477';
    c.fillRect(f.x - topW - 8 * S, topY - 11 * S, (topW + 8 * S) * 2, 11 * S);
    c.fillStyle = '#b9924a';
    c.fillRect(f.x - topW - 12 * S, topY - 22 * S, (topW + 12 * S) * 2, 8 * S);
    /* 새겨진 룬 — 금빛으로 은은하게 맥동 */
    const t = B.t, nr = Math.max(2, Math.round(rows * .7));
    for (let i = 0; i < nr; i++) {
      const q = (i + .6) / (nr + .2);
      const y = baseY - H * q;
      if (y < topY + 10 * S || y > baseY - 20 * S) continue;
      const w2 = botW + (topW - botW) * q;
      c.globalAlpha = .42 + .38 * Math.sin(t * 2.4 + i * 1.7);
      c.fillStyle = '#ffd76a';
      c.beginPath();
      c.moveTo(f.x, y - 8 * S);
      c.lineTo(f.x + w2 * .30, y);
      c.lineTo(f.x, y + 8 * S);
      c.lineTo(f.x - w2 * .30, y);
      c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
    c.restore();
  }

  /* 🎬 도망 컷신의 «세계» 연출 — 잔상 · 스피드선 · 지면 먼지 (#11436)
     지상에서 «옆으로» 달리는 모습이 한눈에 보이게: 잔상은 뒤로 늘어서고,
     스피드선은 달리는 방향 반대로 흐르고, 먼지는 발밑에 깔린다. */
  function drawDioEscapeWorld(c, B, f, r) {
    const d = V && V.dio;
    if (!d) return;
    const S = GS.S, dir = d.dir || 1;
    /* ① 외치는 동안 — 몸 둘레가 불게 타오른다 */
    if (!d.dashed) {
      const pulse = .5 + .5 * Math.sin((B.now || 0) * 7);
      const g = c.createRadialGradient(f.x, f.y, r * .4, f.x, f.y, r * (1.9 + pulse * .25));
      g.addColorStop(0, 'rgba(255,120,60,.30)');
      g.addColorStop(.6, 'rgba(180,30,40,.16)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(f.x, f.y, r * (2 + pulse * .25), 0, TAU); c.fill();
      return;
    }
    /* ② 잔상 — 방금 지나온 자리에 붉은·금빛 잔영 (달리는 방향으로 늘어난 잔상) */
    const tar = d.tar || [];
    for (let i = 0; i < tar.length; i += 2) {
      const g0 = tar[i];
      const age = 1 - (d.cutT - g0.t) / .32;
      if (age <= 0) continue;
      c.save();
      c.globalAlpha = .62 * age;
      const g2 = c.createRadialGradient(g0.x, g0.y, r * .1, g0.x, g0.y, r * 1.3);
      g2.addColorStop(0, 'rgba(255,226,150,.95)');
      g2.addColorStop(.45, 'rgba(255,120,60,.7)');
      g2.addColorStop(1, 'rgba(120,10,30,0)');
      c.fillStyle = g2;
      c.beginPath();
      c.ellipse(g0.x, g0.y, r * (1.05 - age * .25), r * (.78 - age * .16), 0, 0, TAU);
      c.fill();
      c.restore();
    }
    /* ③ 스피드선 — 몸 뒤로 길게 흐르는 선 */
    c.save();
    c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const yy = f.y + r * (-1.5 + i * .38) + Math.sin(i * 3.1) * 2 * S;
      const len = r * (2.4 + (i % 3) * 1.3);
      const x0 = f.x - dir * r * (.5 + (i % 4) * .3);
      c.globalAlpha = .13 + .16 * ((i * 7) % 3) / 2;
      c.strokeStyle = i % 3 === 0 ? '#ffd27a' : 'rgba(255,244,222,.9)';
      c.lineWidth = (1 + (i % 3) * .7) * S;
      c.beginPath();
      c.moveTo(x0, yy);
      c.lineTo(x0 - dir * len, yy + Math.sin(i) * 3 * S);
      c.stroke();
    }
    c.restore();
    /* ④ 지면 먼지 — 발밑에 깔리는 회백색 구름 (높이 없음 = 지상) */
    c.save();
    c.globalAlpha = .22;
    c.fillStyle = '#cfc0a6';
    for (let i = 0; i < 3; i++) {
      const rr = r * (1.2 + i * .55);
      c.beginPath();
      c.ellipse(f.x - dir * r * (.2 + i * .5), f.y + r * .55, rr, rr * .3, 0, 0, TAU);
      c.fill();
    }
    c.restore();
  }

  /* 기술 연출 — 예고선 · 레이저 두 줄 · 냉기 · 단검 · 돌진 · 무다무다 */
  function drawDioPat(c, B, f, r) {
    const d = V && V.dio;
    if (!d) return;
    const S = GS.S;
    const A = d.act;
    const fy = dioVisY(f);
    /* 탑이 솟는 동안 — 발밑에서 퍼지는 돌가루 */
    if (d.ph === 0) {
      const k = clamp(d.rise || 0, 0, 1);
      c.save();
      c.globalAlpha = .26 * (1 - k * .45);
      c.fillStyle = '#cfc0a6';
      for (let i = 0; i < 3; i++) {
        const rr = r * (1.1 + i * .5) * (1 + k * .55);
        c.beginPath(); c.ellipse(f.x, f.y + r * .55, rr, rr * .32, 0, 0, TAU); c.fill();
      }
      c.restore();
      return;
    }
    /* 🎬 도망 컷신 — 지상 질주 잔상·스피드선·발밑 먼지 (#11436) */
    if (d.ph === 5) { drawDioEscapeWorld(c, B, f, r); return; }
    if (!A) return;
    /* 👁 공열안자경 — 붉은 관통 레이저 «두 줄» */
    if (A.k === 'eye') {
      const C = DIOATK.eye, firing = A.t >= C.wind;
      const segs = dioBeamSeg(B, d);
      c.save();
      c.lineCap = 'round';
      for (const s of segs) {
        if (!firing) {
          const k = clamp(A.t / C.wind, 0, 1);
          c.globalAlpha = .30 + .45 * k;
          c.strokeStyle = '#ff2a3f';
          c.lineWidth = 1.6 * S;
          c.setLineDash([10 * S, 8 * S]);
          c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); c.stroke();
          c.setLineDash([]);
        } else {
          const w = C.hw * S;
          /* 바깥 번짐 → 진한 붉은 줄기 → 하얀 심지 (세 겹) */
          c.globalAlpha = .34;
          c.strokeStyle = '#ff1030'; c.lineWidth = w * 2.4;
          c.shadowColor = '#ff1e3a'; c.shadowBlur = 26 * S;
          c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); c.stroke();
          c.globalAlpha = .95;
          c.strokeStyle = '#ff3446'; c.lineWidth = w * 1.05;
          c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); c.stroke();
          c.globalAlpha = 1;
          c.strokeStyle = '#fff0f2'; c.lineWidth = w * .30;
          c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); c.stroke();
          c.shadowBlur = 0;
        }
      }
      c.restore();
      return;
    }
    /* ❄ 기화냉동법 — 냉기가 모여 터진다 */
    if (A.k === 'freeze') {
      const C = DIOATK.freeze, R = C.r * S;
      const gy = f.y + r * .4;
      if (A.t < C.wind) {
        warnDisc(c, f.x, gy, R, clamp(A.t / C.wind, 0, 1), '#9fe0ff');
        c.save();
        c.globalAlpha = .55;
        for (let i = 0; i < 12; i++) {
          const a0 = i / 12 * TAU + B.t * 1.3;
          const k2 = ((B.t * .9 + i * .37) % 1);
          const rr = R * (1 - k2 * .82);
          c.fillStyle = i % 2 ? '#d8f2ff' : '#8fd8ff';
          c.beginPath(); c.arc(f.x + Math.cos(a0) * rr, gy + Math.sin(a0) * rr * .72, 2.4 * S, 0, TAU); c.fill();
        }
        c.restore();
      } else {
        const q = clamp((A.t - C.wind) / C.dur, 0, 1);
        c.save();
        c.globalAlpha = .42 * (1 - q);
        c.fillStyle = '#cdefff';
        c.beginPath(); c.arc(f.x, gy, R * (.55 + q * .7), 0, TAU); c.fill();
        c.globalAlpha = .8 * (1 - q);
        c.strokeStyle = '#9fe0ff'; c.lineWidth = 3 * S;
        c.beginPath(); c.arc(f.x, gy, R * (.6 + q * .5), 0, TAU); c.stroke();
        c.restore();
      }
      return;
    }
    /* 🔪 칼 던지기 — 부챌골 예고선 */
    if (A.k === 'knife') {
      const C = DIOATK.knife;
      if (A.t < C.wind) {
        const k = clamp(A.t / C.wind, 0, 1);
        const hx = f.x + Math.cos(A.ang) * r * .82, hy = fy + Math.sin(A.ang) * r * .82;
        c.save();
        c.globalAlpha = .26 + .40 * k;
        c.strokeStyle = '#dfe9ff'; c.lineWidth = 1.4 * S;
        c.setLineDash([7 * S, 7 * S]);
        for (let i = 0; i < C.n; i++) {
          const a = A.ang + (i - (C.n - 1) / 2) * C.spread;
          c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.cos(a) * r * 2.6, hy + Math.sin(a) * r * 2.6); c.stroke();
        }
        c.setLineDash([]);
        c.restore();
      }
      return;
    }
    /* 💨 돌진 — 예고선 뒤로 순식간에 붙는다 */
    if (A.k === 'dash') {
      const C = DIOATK.dash;
      const dx = Math.cos(A.ang), dy = Math.sin(A.ang);
      c.save();
      if (!A.fired) {
        const k = clamp(A.t / C.wind, 0, 1);
        c.globalAlpha = .30 + .45 * k;
        c.strokeStyle = '#ffb95a'; c.lineWidth = 2 * S;
        c.setLineDash([12 * S, 8 * S]);
        c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + dx * C.reach * S, f.y + dy * C.reach * S); c.stroke();
        c.setLineDash([]);
        const ex = f.x + dx * C.reach * S, ey = f.y + dy * C.reach * S;
        c.fillStyle = '#ffd27a';
        c.beginPath();
        c.moveTo(ex, ey);
        c.lineTo(ex - dx * 26 * S - dy * 14 * S, ey - dy * 26 * S + dx * 14 * S);
        c.lineTo(ex - dx * 26 * S + dy * 14 * S, ey - dy * 26 * S - dx * 14 * S);
        c.closePath(); c.fill();
        c.globalAlpha = .16 + .12 * k;
        c.fillStyle = '#ffb95a';
        c.beginPath(); c.arc(f.x, f.y, r * 1.45, 0, TAU); c.fill();
      } else {
        c.globalAlpha = .5;
        c.strokeStyle = '#ffd27a'; c.lineWidth = 3 * S; c.lineCap = 'round';
        for (let i = 0; i < 5; i++) {
          const off = (i - 2) * r * .34;
          const ox = -dy * off, oy = dx * off;
          c.beginPath();
          c.moveTo(f.x - dx * r * (1.1 + i * .16) + ox, fy - dy * r * (1.1 + i * .16) + oy);
          c.lineTo(f.x - dx * r * (2.1 + i * .26) + ox, fy - dy * r * (2.1 + i * .26) + oy);
          c.stroke();
        }
      }
      c.restore();
      return;
    }
    /* 👊 무다무다 러쉬 — 대상 주변에 주먹 잔상이 돌아붙는다 */
    if (A.k === 'rush') {
      const tx = (A.tx != null) ? A.tx : (A.tgt ? A.tgt.x : f.x);
      const ty = (A.ty != null) ? A.ty : (A.tgt ? A.tgt.y : f.y);
      c.save();
      c.globalAlpha = .2;
      c.fillStyle = '#ffd27a';
      c.beginPath(); c.arc(tx, ty, r * .95, 0, TAU); c.fill();
      c.globalAlpha = .72;
      c.strokeStyle = '#ffe38a'; c.lineWidth = 2.2 * S; c.lineCap = 'round';
      for (let i = 0; i < 14; i++) {
        const a = B.t * 24 + i * .45;
        const r0 = r * .30, r1 = r * (.52 + .20 * ((i % 3) + 1));
        c.beginPath();
        c.moveTo(tx + Math.cos(a) * r0, ty + Math.sin(a) * r0);
        c.lineTo(tx + Math.cos(a) * r1, ty + Math.sin(a) * r1);
        c.stroke();
      }
      c.restore();
      return;
    }
  }

  /* 「다음에 보자! WRYYYY!」 — 머리 위 만화 말풍선 (#11281 ⑤) */
  function drawDioQuote(c, B) {
    const d = V && V.dio;
    if (!d || !d.b || !(d.quote > 0)) return;
    const f = d.b, S = GS.S;
    const z = (typeof camZoomOf === 'function') ? camZoomOf(B) : 1;
    const sx = scrX(f.x), sy = scrY(dioVisY(f)) - f.r * z - 18 * S;
    if (sx < -220 || sx > GS.W + 220) return;
    const a = Math.min(1, d.quote / .35);
    c.save();
    c.setTransform(GS.dpr, 0, 0, GS.dpr, 0, 0);
    const fs = Math.max(16, Math.round(19 * S + 4));
    const l1 = '다음에 보자!', l2 = 'WRYYYY!';
    c.font = '900 ' + fs + 'px system-ui,-apple-system,"Noto Sans KR",sans-serif';
    const w = Math.max(c.measureText(l1).width, c.measureText(l2).width) + fs * 1.3;
    const h = fs * 2.35;
    const x = clamp(sx - w / 2, 6, Math.max(6, GS.W - w - 6));
    const y = clamp(sy - h, 88, Math.max(88, GS.H - h - 40));
    c.globalAlpha = a;
    c.fillStyle = 'rgba(255,251,242,.97)';
    roundRect(c, x, y, w, h, 9 * S); c.fill();
    c.strokeStyle = '#7d0c1e'; c.lineWidth = 2.2 * S;
    roundRect(c, x, y, w, h, 9 * S); c.stroke();
    /* 꼬리 — DIO 쪽으로 */
    const tx = clamp(sx, x + 18, x + w - 18);
    c.beginPath();
    c.moveTo(tx - 9 * S, y + h - 1);
    c.lineTo(tx, y + h + 13 * S);
    c.lineTo(tx + 9 * S, y + h - 1);
    c.closePath();
    c.fillStyle = 'rgba(255,251,242,.97)'; c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#1a0810';
    c.fillText(l1, x + w / 2, y + fs * .74);
    c.fillStyle = '#c01028';
    c.fillText(l2, x + w / 2, y + fs * 1.72);
    c.restore();
  }

  /* ============================================================
     🎬 30웨이브 DIO «도망 컷신» — 화면 막 (#11424 · #11436)
     ------------------------------------------------------------
     어두진 배경 + 상하 레터박스 + 죠죠풍 집중선 + ゴゴゴゴ +
     «다음에 보자! WRYYYY!» 만화 말풍선 + 지상 질주 스피드선.
     판정과 별개로 d.cut · d.esc 만 보고 그리므로 «손님 화면» 도 같은 막이 걷힌다.
     ============================================================ */
  function drawDioEscapeCine(c, B) {
    const d = V && V.dio;
    if (!d || !d.cut || !d.b) return;
    const S = GS.S, W = GS.W, H = GS.H;
    const p = clamp(d.esc || 0, 0, 1);
    const openK = clamp(p / DIO.escOpen, 0, 1);
    const closeK = clamp((p - DIO.escOut) / Math.max(.01, 1 - DIO.escOut), 0, 1);
    const on = Math.min(openK, 1 - closeK);
    if (on <= .01) return;
    const t = d.cutT || 0;
    const z = (typeof camZoomOf === 'function') ? camZoomOf(B) : 1;
    const cx = scrX(d.b.x), cy = scrY(d.b.y);
    const dr = Math.max(10, d.b.r * z);
    /* 막의 «기준점» — 달려도 집중선·ゴゴゴ·말풍선은 처음 선 자리에 남는다 */
    const ax = (d.anchorX != null) ? scrX(d.anchorX) : cx;
    const ay = (d.anchorY != null) ? scrY(d.anchorY) : cy;
    c.save();
    c.setTransform(GS.dpr, 0, 0, GS.dpr, 0, 0);

    /* ① 전장을 어둡게 — 인물만 남긴다 */
    c.globalAlpha = on;
    c.fillStyle = 'rgba(4,2,9,.62)';
    c.fillRect(0, 0, W, H);
    const vg = c.createRadialGradient(ax, ay, dr * .8, ax, ay, Math.max(W, H) * .9);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.62)');
    c.fillStyle = vg;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;

    /* 레터박스 높이 — 뒤에서 대사·마무리 글씨가 «막 밖» 에 놓이도록 먼저 잰다 */
    const barMax = Math.max(24 * S, Math.min(70, H * .085));
    const barH = barMax * (1 - Math.pow(1 - openK, 3)) * (1 - closeK);

    /* ② 죠죠풍 집중선 — 인물 둘레로 뻗는 금빛 선 */
    c.save();
    c.globalAlpha = .55 * on;
    c.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const ang = i / 26 * TAU + t * .45 + (i % 2 ? .07 : 0);
      const r0 = dr * (1.25 + (i % 3) * .12);
      const r1 = dr * (2.5 + ((i * 7) % 5) * .34) + Math.sin(t * 8 + i) * 6 * S;
      c.strokeStyle = i % 4 === 0 ? 'rgba(255,214,120,.75)' : 'rgba(255,246,226,.5)';
      c.lineWidth = (1 + (i % 3) * .8) * S;
      c.beginPath();
      c.moveTo(ax + Math.cos(ang) * r0, ay + Math.sin(ang) * r0);
      c.lineTo(ax + Math.cos(ang) * r1, ay + Math.sin(ang) * r1);
      c.stroke();
    }
    c.restore();

    /* ③ ゴゴゴゴ — 인물 옆에서 일렁이는 기합 */
    const kata = d.dashed ? 3 : 6;
    for (let i = 0; i < kata; i++) {
      const a = -Math.PI * .92 + i * .60 + Math.sin(t * 1.6 + i) * .14;
      const rr = dr * (1.55 + (i % 3) * .40);
      const gx = ax + Math.cos(a) * rr;
      const gy = ay + Math.sin(a) * rr * .8 - Math.sin(t * 3 + i) * 5 * S;
      const fs = dr * (.34 + (i % 2) * .12) + 6 * S;
      c.save();
      c.globalAlpha = (.40 + .34 * Math.sin(t * 6 + i * 1.7)) * on;
      drawMangaKata(c, 'ゴ', gx, gy, fs, Math.sin(t * 2 + i) * .16, '#ffd76a', '#2a0a12');
      c.restore();
    }

    /* ④ 지상 질주 — 화면을 가로지르는 스피드선 */
    const dashK = clamp((p - DIO.escDash) / .05, 0, 1) * clamp((DIO.escOut + .02 - p) / .06, 0, 1);
    if (dashK > .01) {
      c.save();
      c.globalAlpha = .42 * dashK * on;
      c.lineCap = 'round';
      for (let i = 0; i < 16; i++) {
        const yy = ay + dr * (-1.9 + (i / 15) * 3.8) + Math.sin(i * 2.7 + t * 18) * 3 * S;
        const len = W * (.14 + ((i * 5) % 4) * .085);
        /* 화면 전체에 흐르는 잔상 — x 만 조금씩 흘려 «바람» 을 낸다 */
        const x0 = ((i * 149 + t * 1400) % (W + 120)) - 60;
        c.strokeStyle = i % 3 === 0 ? 'rgba(255,214,120,.9)' : 'rgba(255,255,255,.8)';
        c.lineWidth = (1 + (i % 3) * .8) * S;
        c.beginPath();
        c.moveTo(x0, yy);
        c.lineTo(x0 + len, yy);
        c.stroke();
      }
      c.restore();
    }

    /* ④-2 «달아났다» — DIO 가 화면 밖으로 빠져나간 뒤 빈 화면에 한 줄 */
    const goneK = clamp((p - (DIO.escDash + .26)) / .10, 0, 1) * (1 - closeK);
    if (goneK > .01) {
      const fs2 = Math.max(13, Math.min(22, W * .048));
      c.save();
      c.globalAlpha = .92 * goneK * on;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 ' + Math.round(fs2) + 'px system-ui,-apple-system,"Noto Sans KR",sans-serif';
      const ly = H - barH - fs2 * 1.6;
      c.lineWidth = fs2 * .34; c.strokeStyle = 'rgba(8,2,6,.92)'; c.lineJoin = 'round';
      c.strokeText('DIO 는 달아났다 — WRYYYY!', W / 2, ly);
      c.fillStyle = '#ffd76a';
      c.fillText('DIO 는 달아났다 — WRYYYY!', W / 2, ly);
      c.restore();
    }

    /* ⑤ 상하 레터박스 — 영화/만화 컷신 프레임 */
    if (barH > .5) {
      c.fillStyle = 'rgba(0,0,0,.96)';
      c.fillRect(0, 0, W, barH);
      c.fillRect(0, H - barH, W, barH);
      c.fillStyle = 'rgba(255,214,120,.55)';
      c.fillRect(0, barH - 1.5 * S, W, 1.5 * S);
      c.fillRect(0, H - barH, W, 1.5 * S);
    }

    /* ⑥ «다음에 보자! WRYYYY!» — 크고 선명한 만화 말풍선 */
    const talkK = clamp((p - DIO.escTalk) / .08, 0, 1);
    const yellK = clamp((p - DIO.escYell) / .07, 0, 1);
    const outK = clamp((p - (DIO.escDash - .03)) / .09, 0, 1);
    const bA = talkK * (1 - outK) * on;
    if (bA > .01) {
      const fs = Math.max(18, Math.min(36, W * .078));
      const l1 = '다음에 보자!', l2 = 'WRYYYY!';
      c.save();
      c.globalAlpha = bA;
      c.font = '900 ' + Math.round(fs) + 'px system-ui,-apple-system,"Noto Sans KR",sans-serif';
      const tw = Math.max(c.measureText(l1).width, c.measureText(l2).width * 1.1);
      const bw = Math.min(W - 16, tw + fs * 1.7);
      const bh = fs * 2.45;
      const bx2 = clamp(ax - bw / 2, 8, Math.max(8, W - bw - 8));
      /* DIO «머리 위» 에 띄운다 — 발밑의 플레이어들을 가리지 않게 */
      const by2 = clamp(ay - dr * 1.18 - bh, barH + 10 * S, H - barH - bh - 10 * S);
      /* 톡 튀는 등장 — 외칠수록 한 번씩 커진다 */
      const pop = 1 + .16 * Math.max(0, 1 - talkK * 2.6) + .10 * Math.max(0, 1 - Math.abs(yellK - .5) * 2.4) * (yellK > 0 ? 1 : 0);
      c.translate(bx2 + bw / 2, by2 + bh / 2);
      c.scale(pop, pop);
      c.translate(-(bx2 + bw / 2), -(by2 + bh / 2));
      /* 꼬리 — 아래(DIO 머리)를 가리킨다 */
      const tx = clamp(ax, bx2 + 20 * S, bx2 + bw - 20 * S);
      c.beginPath();
      c.moveTo(tx - 12 * S, by2 + bh - 2);
      c.lineTo(tx, by2 + bh + 17 * S);
      c.lineTo(tx + 12 * S, by2 + bh - 2);
      c.closePath();
      c.fillStyle = 'rgba(255,251,242,.98)'; c.fill();
      c.strokeStyle = '#1a0810'; c.lineWidth = 2.4 * S; c.stroke();
      /* 말풍선 본체 */
      c.fillStyle = 'rgba(255,251,242,.98)';
      roundRect(c, bx2, by2, bw, bh, 12 * S); c.fill();
      c.strokeStyle = '#1a0810'; c.lineWidth = 3 * S;
      roundRect(c, bx2, by2, bw, bh, 12 * S); c.stroke();
      /* 대사 */
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#1a0810';
      c.fillText(l1, bx2 + bw / 2, by2 + fs * .82);
      if (yellK > 0) {
        const k2 = 1 + .22 * Math.max(0, 1 - yellK * 2.2);
        c.save();
        c.translate(bx2 + bw / 2, by2 + fs * 1.86);
        c.scale(k2, k2);
        c.fillStyle = '#c01028';
        c.fillText(l2, 0, 0);
        c.restore();
      }
      c.restore();
    }

    c.restore();
  }

  function drawFoe(c, B, f) {
    const S = GS.S;
    const alpha = f.dead ? Math.max(0, 1 - f.koT / .9) : 1;
    const spawnK = f.spawnT > 0 ? 1 - f.spawnT / .4 : 1;
    const r = f.r * (.55 + .45 * clamp(spawnK, 0, 1));
    const spr = foeSprite(f.kind);
    const sprQ = foeSpriteQ(f.kind);
    /* 💀 중간보스 고유 패턴 (#11172 · #11194) — 바닥 예고는 몸보다 먼저 깐다.
       도약 중이면 몸이 «화면 위로» 솟아오른다 (그림자만 바닥에 남는다) */
    const jz = leapHeight(patState(f), S);
    /* 🏛 최종보스 DIO — 탑 위로 떠 있는 만큼 그림만 올린다 (그림자·바닥 판정은 그대로) (#11281)
       #11370 — f.final 대신 «높이가 있는가» 로 본다. 표식이 빠져도 DIO 가 탑 위에 선다. */
    const dz = f.dz || 0;
    if (f.midboss) drawBossPattern(c, B, f, r);
    if (f.final || (V.dio && V.dio.b === f)) drawDioPat(c, B, f, r);

    c.globalAlpha = alpha;
    if (f.boss || f.midboss) drawBossAura(c, B, f, r);   /* #9732 — 보스 아우라 */
    if (f.boss || f.elite) {
      const pulse = .5 + .5 * Math.sin(B.t * 4.2 + f.seed);
      const rg = c.createRadialGradient(f.x, f.y, r * .6, f.x, f.y, r * (2.1 + pulse * .3));
      rg.addColorStop(0, f.boss ? 'rgba(255,90,120,.32)' : 'rgba(143,216,255,.26)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = rg;
      c.beginPath(); c.arc(f.x, f.y, r * (2.2 + pulse * .3), 0, TAU); c.fill();
    }
    c.fillStyle = 'rgba(0,0,0,.3)';
    const shk = jz > 0 ? clamp(1 - jz / (BP.leapH * S * 1.2), .35, 1) : 1;
    c.beginPath(); c.ellipse(f.x + 2 * S, f.y + r * .66, r * .82 * shk, r * .4 * shk, 0, 0, TAU); c.fill();
    /* 💥 4인조 — 돌진 예고는 몸 뒤(바닥)에 먼저 깔린다 (#11105) */
    if (f.dasher && !f.dead) drawFoeCharge(c, B, f, r, alpha);   /* 💥 4인조 돌진 예고 (#11105) */
    /* 💚 왕첸의 힐 고리는 발밑에 (#11140) */
    if (f.healer && !f.dead) drawFoeHeal(c, B, f, r, alpha);

    const scale = r / 39.68;          /* 스프라이트의 몸통 반지름(R*.62) 이 r 이 되게 */
    const w = 128 * scale;
    /* 스프라이트 128px 중 몸통은 가운데 92px — 그 부분만 찍어 투명 여백의 알파 비용을 덜어 낸다 */
    const CS = 46;
    if (f.bat) {
      c.save();
      c.translate(f.x, f.y);
      c.rotate(Math.atan2(f.vy, f.vx) + Math.PI / 2);
      c.globalAlpha = alpha * .95;
      c.drawImage(spr, -w * .5, -w * .5, w, w);
      c.restore();
      if (f.hitFlash > 0) {
        c.globalAlpha = Math.min(.8, f.hitFlash * 3);
        c.fillStyle = '#fff';
        c.beginPath(); c.arc(f.x, f.y, r * .8, 0, TAU); c.fill();
      }
      /* 🖤 박쥐도 묶이면 머리카락이 감긴다 (#10594) */
      if (f.vsBind && f.vsBind.t > 0 && !f.dead) drawFoeBind(c, B, f, r);
      if (!f.dead && (f.elem || f.zapT > 0)) drawFoeElem(c, B, f, r);
      c.globalAlpha = 1;
      return;
    }
    c.globalAlpha = alpha;
    c.drawImage(spr, (64 - CS) * sprQ, (64 - CS) * sprQ, CS * 2 * sprQ, CS * 2 * sprQ,
      f.x - CS * scale, f.y - jz - dz - CS * scale, CS * 2 * scale, CS * 2 * scale);
    if (f.hitFlash > 0) {
      c.globalAlpha = Math.min(.75, f.hitFlash * 3);
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(f.x, f.y, r, 0, TAU); c.fill();
      c.globalAlpha = alpha;
    }
    /* 👮 경찰봉 — 몸 위에 그려야 «손에 들고 휘두르는» 것으로 보인다 (#11085) */
    if (f.baton && !f.dead) drawFoeBaton(c, B, f, r, alpha);
    /* 👅 혀는 몸 위에 그린다 — 입에서 나가 플레이어까지 뻗는다 (#11131) */
    if (f.tongue && !f.dead) drawFoeTongue(c, B, f, r, alpha);
    /* 🩸 출혈 (#10447) — 붉은 테와 흘러내리는 핏방울. 한눈에 «지금 피를 흘리는 중» 임을 보여 준다 */
    if (f.bleed && !f.dead) drawFoeBleed(c, B, f, r);
    /* ⚸🔥☠ 속성 표시 (#11509) — 불꽃·독방울·지직거리는 전기 */
    if (!f.dead && (f.elem || f.zapT > 0)) drawFoeElem(c, B, f, r);
    /* 🖤 머리카락 속박 (#10594) — 몸에 칭칭 감긴 검은 흑발. 묶여 있는 동안 계속 보인다 */
    if (f.vsBind && f.vsBind.t > 0 && !f.dead) drawFoeBind(c, B, f, r);
    /* 🥊 경직 (#10606) — 맞고 얼어붙은 동안 머리 위에 잔별이 돈다 */
    if (!f.dead && f.stun > 0) drawFoeStun(c, B, f, r);
    if (f.boss || f.elite) {
      c.fillStyle = f.boss ? '#ffcf5a' : '#bfeaff';
      const cw = r * .95, cy2 = f.y - r - 2 * S;
      c.beginPath();
      c.moveTo(f.x - cw / 2, cy2);
      c.lineTo(f.x - cw * .3, cy2 - 7 * S);
      c.lineTo(f.x, cy2 - 2 * S);
      c.lineTo(f.x + cw * .3, cy2 - 7 * S);
      c.lineTo(f.x + cw / 2, cy2);
      c.closePath(); c.fill();
    }
    if (!f.dead && (f.elite || f.boss || f.hp < f.maxHp - .5)) {
      const bw = Math.max(18 * S, r * 2), bh = 3.2 * S;
      const bx2 = f.x - bw / 2, by2 = f.y - dz + r + 3 * S;
      c.fillStyle = 'rgba(6,3,10,.6)';
      c.fillRect(bx2, by2, bw, bh);
      c.fillStyle = f.boss ? '#ff6a86' : f.elite ? '#8fd8ff' : '#7bf5a0';
      c.fillRect(bx2, by2, bw * clamp(f.hp / f.maxHp, 0, 1), bh);
    }
    /* #9732 — 보스 머리 위 이름표 (이름 + 남은 체력) */
    if (!f.dead && (f.boss || f.midboss)) drawBossPlate(c, B, f, r);
    c.globalAlpha = 1;
  }

  /* ============================================================
     엔진 훅
     ============================================================ */
  /* 죽음 — 적은 보석을 떨어뜨리고, 플레이어는 결과 화면으로 */
  function onKill(B, b, src) {
    if (!V) return false;
    if (b.vsFoe) {
      if (b.dead) return true;
      /* 🏛 최종보스 DIO — HP 가 1 이 되면 «더는 죽지 않는다» (#11281 ⑤).
         «다음에 보자! WRYYYY!» 를 외치며 하늘로 날아가 사라지면 30웨이브 클리어. */
      if (b.kind === 'diofinal' && V.dio && V.dio.b === b) {
        b.hp = 1; b.dead = false; b.koT = 0;
        b.invulnT = 1e6; b.dioGuard = 1;
        b.vx = 0; b.vy = 0;
        if (V.dio.ph !== 5) dioPhase(5);
        return true;
      }
      /* 🏛 DIO 의 군단원이 쓰러졌다 — 그 페이즈 «남은 수» 를 줄인다 (#11281) */
      if (b.dioMin && V.dio && b.dioPh === V.dio.ph) V.dio.killed++;
      b.dead = true; b.hp = 0; b.koT = 0; b.vx *= .2; b.vy *= .2;
      b.dot = null;
      b.bleed = null;                 /* 출혈 틱으로 쓰러졌다 — 남은 틱을 지운다 (#10447) */
      b.vsBind = null;                /* 머리카락에 묶인 채 쓰러졌다 — 감김을 지운다 (#10594) */
      V.kills++;
      const S = GS.S;
      addFx(B, { t: 'poof', x: b.x, y: b.y, r: b.r * 2.2, life: .3, dur: .3, color: '#c9a6ff' });
      addFx(B, { t: 'ring', x: b.x, y: b.y, r: b.r * .5, r2: b.r * 2.2, life: .3, dur: .3, color: b.char.color, w: 2 * S });
      sparks(B, b.x, b.y, (b.boss || b.midboss) ? 26 : 6, b.char.color, (b.boss || b.midboss) ? 2 : .8);
      if (b.midboss) {
        B.shake = Math.max(B.shake, 18 * S);
        B.flash = Math.max(B.flash, .24); B.flashColor = b.char.color;
        SFX.play('ko');
        UI.banner(b.char.name + ' 격파!!', 1600);
        if (V.boss === b) V.boss = null;
      } else if (b.boss) {
        B.shake = Math.max(B.shake, 20 * S);
        B.flash = Math.max(B.flash, .26); B.flashColor = '#ff6a86';
        SFX.play('ko');
        UI.banner('DIO 격파!!', 1500);
        if (V.boss === b) V.boss = null;
      } else if (b.elite) {
        B.shake = Math.max(B.shake, 10 * S);
        SFX.play('clash');
      }
      /* 경험치 보석 — 적에 따라 코인도 같이 나온다 (#9288) */
      if (src && src.vs) addAwk(B, src, 3.2);
      /* 🎟 토큰 (#11604) — 잡몹은 낮은 확률, 강적은 자주, 보스는 반드시 */
      const tChance = (b.boss || b.midboss) ? RELIC.tokenBoss : b.elite ? RELIC.tokenElite : RELIC.tokenDrop;
      if (Math.random() < tChance) {
        dropItem(b.x + rnd(-14, 14) * S, b.y + rnd(-10, 10) * S, 'token', 48);
        if (b.boss || b.midboss) dropItem(b.x + rnd(-26, 26) * S, b.y + rnd(-14, 14) * S, 'token', 48);
      }
      /* 🏺 «처치의 쾌감» — 잡을 때마다 공격력·최대 체력이 영구히 오른다 */
      if (src && src.vs && src.vs.relicOpen && src.vs.relicOpen.killStack) {
        src.vs.killStack = (src.vs.killStack | 0) + 1;
        src.atkMul *= 1.015;
        src.maxHp += Math.max(2, Math.round(src.maxHp * .004));
        src.hp = Math.min(src.maxHp, src.hp + Math.max(2, Math.round(src.maxHp * .004)));
      }
      /* 🎭 뱀파이어 흡혈 — 잡은 만큼 피가 돌아온다 */
      if (src && src.vs && src.vs.relicOpen && src.vs.relicOpen.vampire && !src.dead) {
        healBall(B, src, Math.max(2, Math.round(src.maxHp * .02)));
      }
      const coin = Math.max(1, b.coin || 1);
      if (b.boss || b.midboss) {
        /* 보스·중간보스 — 경험치·코인을 크게 뿌린다 */
        const each = Math.max(1, Math.round(coin / 9));
        for (let i = 0; i < 8; i++) dropGem(b.x, b.y, Math.max(12, Math.round(b.xp / 7)), 'big', each);
        dropGem(b.x, b.y, Math.max(30, Math.round(b.xp / 2)), 'big', Math.max(1, coin - each * 8));
        dropItem(b.x, b.y, 'heart');
        if (b.midboss) {
          /* 🎁 중간보스는 그 자리에 «보물 상자» 를 떨어뜨린다 (#11512) */
          dropChest(b.x, b.y);
          dropItem(b.x, b.y + 26 * S, Math.random() < .5 ? 'bomb' : 'magnet', 30);
          /* 🌀 첫 번째 중간보스(10웨이브 브루포드) — 적 스폰이 서고 중앙에 포탈이 열린다 (#11522) */
          if (b.kind === 'bruford' && V.wave === 10) openPortalGate(B, b);
        }
      } else if (b.elite) {
        dropGem(b.x, b.y, 12, 'big', Math.max(1, Math.round(coin * .6)));
        const rest = Math.max(0, coin - Math.max(1, Math.round(coin * .6)));
        for (let i = 0; i < 3; i++) dropGem(b.x, b.y, 3, 'mid', Math.round(rest / 3));
        if (Math.random() < .5) dropItem(b.x, b.y, 'heart');
        /* 강적은 아이템을 «자주» 남긴다 — 회복보다 폭탄·자석 쪽 */
        if (Math.random() < .30) dropItem(b.x + rnd(-14, 14) * S, b.y + rnd(-10, 10) * S, rollItemKind());
      } else {
        dropGem(b.x, b.y, b.xp, b.xp >= 3 ? 'mid' : 'small', coin);
        const rIt = Math.random();
        if (rIt < .05) dropItem(b.x, b.y, rollItemKind());
      }
      return true;
    }
    if (b.isPlayer || b.vsAlly) {
      b.dead = true; b.hp = 0; b.koT = 0;
      const S = GS.S;
      addFx(B, { t: 'ko', x: b.x, y: b.y, life: .9, dur: .9, color: b.char.color, r: b.r });
      sparks(B, b.x, b.y, 20, b.char.color, 1.6);
      B.shake = Math.max(B.shake, 12 * S);
      SFX.play('ko');
      if (b.vsAlly) { b.vs.reviveT = 0; UI.banner((b.char.short || b.char.name) + ' 쓰러짐!', 900); }
      return true;
    }
    return false;
  }

  /* 잠긴 스킬을 누르면 — 발동 없이 알려 준다 */
  function blockCast(B, b, slot) {
    if (!V || !b || !b.isPlayer) return false;
    if (slotUnlocked(b, slot)) return false;
    const el = slot === 's1' ? UI.el.s1 : slot === 's2' ? UI.el.s2 : UI.el.ult;
    if (el) {
      el.classList.add('nope');
      setTimeout(function () { el.classList.remove('nope'); }, 220);
    }
    if (B.nums.length < 18) B.nums.push({ x: b.x, y: b.y - b.r - 14, vx: 0, vy: -52, life: .8, max: .8, text: '잠김 — 레벨업으로 해금', color: '#cbb8de', size: 11 });
    SFX.play('ui');
    return true;
  }

  /* 쿨타임 배율 (뱀서류 업그레이드) */
  function tuneCd(b, slot, cd) {
    if (!b || !b.vs) return cd;
    const m = b.vs.cdMul[slot];
    return m ? cd * m : cd;
  }

  /* ============================================================
     선택 화면 — 인원 · 동료
     ============================================================ */
  function syncSetup() {
    /* #9477 — 인원·동료 칸은 이제 뱀서류 전용 화면(#vs-pick) 안에 있다.
       메인 화면의 «뱀서류 서바이벌» 상자는 없어졌다. */
    const nEl = $('vss-n');
    if (nEl) nEl.textContent = SETUP.n + '인';
    const row = $('vss-count');
    if (row) {
      [...row.querySelectorAll('button')].forEach(function (b) {
        b.classList.toggle('on', +b.dataset.n === SETUP.n);
      });
    }
    const al = $('vss-allies');
    if (!al) return;
    /* 혼자면 동료 줄 자체를 감춘다 */
    if (SETUP.n <= 1) { al.innerHTML = ''; al.classList.add('hidden'); return; }
    al.classList.remove('hidden');
    if (al.children.length !== SETUP.n - 1 || al.dataset.n !== String(SETUP.n)) {
      al.dataset.n = String(SETUP.n);
      const pool = playableIds().filter(function (id) { return id !== GS.playerId; });
      al.innerHTML = Array.from({ length: SETUP.n - 1 }, function (_, i) {
        const id = SETUP.allies[i] || pool[i % Math.max(1, pool.length)];
        const c = (typeof CHAR_BY_ID !== 'undefined' && CHAR_BY_ID[id]) || { id: 'jonathan', name: '죠나단', color: '#f2c230' };
        if (!SETUP.allies[i]) SETUP.allies[i] = c.id;
        return '<button class="vsa" type="button" data-i="' + i + '" style="--c:' + c.color + '" title="눌러서 동료 바꾸기">' +
          '<span class="vsa-av"><img alt="" src="' + ((typeof AVATARS !== 'undefined' && AVATARS[c.id]) || '') + '"></span>' +
          '<span class="vsa-nm">' + (c.short || c.name) + '</span><i>AI</i></button>';
      }).join('');
      al.querySelectorAll('.vsa').forEach(function (el) {
        el.addEventListener('click', function (ev) {
          ev.preventDefault();
          cycleAlly(+el.dataset.i);
        });
      });
    }
  }

  function cycleAlly(idx) {
    const pool = playableIds().filter(function (id) { return id !== GS.playerId; });
    if (!pool.length) return;
    const cur = SETUP.allies[idx];
    const at = pool.indexOf(cur);
    SETUP.allies[idx] = pool[(at + 1 + pool.length) % pool.length];
    syncSetup();
    SFX.play('ui');
  }

  /* ============================================================
     온라인 협동 (2~4인) — 방장이 전장을 시뮬레이션하고 스냅샷을 방송한다
     · 1:1 대전 코드(70-online.js)는 건드리지 않는다 — 같은 채널에 «vs*» 메시지만 더한다
     ============================================================ */
  const VN = {
    on: false, host: false, keys: [], myIdx: 0, sendT: 0, inT: 0, lastEv: 0, matchNo: 0
  };

  function vsNetSend(ev, payload) {
    try { if (typeof netSend === 'function') netSend(ev, payload); } catch (e) {}
  }

  function vsMyKey() {
    try { if (typeof netMyKey === 'function') return netMyKey(); } catch (e) {}
    return 'p0';
  }

  /* ---- 방장: 협동 시작 ---- */
  function startCoopHost(party, matchNo) {
    /* party: [{key, char, name}] — 첫 번째가 방장 */
    if (!party || !party.length) return null;
    VN.on = true; VN.host = true;
    if (matchNo) VN.matchNo = matchNo | 0;
    VN.keys = party.map(function (p) { return p.key; });
    VN.myIdx = 0;
    GS.playerId = party[0].char;
    GS.mode = 'survive';
    if (V) stop();
    const B = buildBattle(party.map(function (p) { return p.char; }));
    V.party.forEach(function (b, i) {
      b.vs.key = VN.keys[i] || ('p' + i);
      b.vs.human = i === 0;
      b.vs.remote = i > 0;
      if (i > 0) {
        b.vsAlly = false;
        b.netCtl = { x: 0, y: 0, guard: false, ax: 0, ay: -1 };
        b.ai = b.ai || { think: 9, mag: 0, err: 0, aggr: 0, target: null, castGap: 9, dodgeT: 0, drift: 0, guardWant: false, guardHold: 0, guardCd: 0 };
      }
    });
    V.me = V.party[0];
    begin();
    return B;
  }

  /* ---- 게스트: 방장이 보낸 편성으로 들어간다 ---- */
  function startCoopGuest(party, myKey, matchNo) {
    VN.on = true; VN.host = false;
    if (matchNo) VN.matchNo = matchNo | 0;
    VN.keys = party.map(function (p) { return p.key; });
    let idx = VN.keys.indexOf(myKey);
    if (idx < 0) {
      /* 편성에 내가 없다 — 놓친 방송이거나, 방장이 아직 내 접속을 못 봤다.
         이때 0번(방장 캐릭터)으로 들어가면 두 사람이 한 캐릭터를 조종하게 되므로
         들어가지 않고, 방장이 다시 보내는 «vsstart» 를 기다린다 (#8764) */
      VN.on = false; VN.host = false;
      try {
        const m = document.getElementById('vs-coop-msg');
        if (m) m.textContent = '편성에 내가 없습니다 — 방장이 다시 시작하면 들어갑니다';
      } catch (e) {}
      return null;
    }
    VN.myIdx = idx;
    GS.playerId = party[idx].char;
    GS.mode = 'survive';
    if (V) stop();
    const B = buildBattle(party.map(function (p) { return p.char; }));
    V.remote = true;
    V.party.forEach(function (b, i) {
      b.vs.key = VN.keys[i] || ('p' + i);
      b.vs.human = i === idx;
      b.vs.remote = true;
      b.vsAlly = false;
      b.isPlayer = i === idx;
      b.tx = b.x; b.ty = b.y;
    });
    V.me = V.party[idx];
    B.player = V.me;
    GS.playerId = V.me.char.id;
    V.foeById = {};
    begin();
    return B;
  }

  /* ---- 방장: 스냅샷 ---- */
  /* 스냅샷에 넣을 적의 거리 한계 — 가장 큰 화면 지름의 0.9배(≈ 한 화면 반경) */
  function nearRadius() {
    const d = Math.max(GS.W, GS.H) * .9;
    return d * d;
  }
  function foeNearParty(f, r2) {
    for (const p of V.party) {
      if (p.dead) continue;
      const dx = p.x - f.x, dy = p.y - f.y;
      if (dx * dx + dy * dy <= r2) return true;
    }
    return false;
  }

  function vsPack() {
    const B = V.B;
    const nearR2 = nearRadius();
    const s = {
      t: +B.t.toFixed(2), w: V.wave, k: V.kills, ov: V.over ? 1 : 0, pz: V.paused ? 1 : 0,
      lq: V.lp ? Object.keys(V.lp.wait).length : 0,
      /* 🌀 유물의 방 (#11728) — 손님 화면도 같은 방을 따라온다 · 토큰(#11731)도 같이 보여 준다 */
      rm: V.room === 'relic' ? 1 : 0, tk: tokenNow(),
      /* 호스트 무대 — 게스트 화면 크기가 달라도 같은 비율로 옮겨 그린다 (#9001) */
      bx: { x: Math.round(B.bounds.x), y: Math.round(B.bounds.y), w: Math.round(B.bounds.w), h: Math.round(B.bounds.h) },
      p: [], f: [], g: [], it: []
    };
    V.party.forEach(function (b) {
      const u = (b.vs.unlock.s1 ? 1 : 0) | (b.vs.unlock.s2 ? 2 : 0) | (b.vs.unlock.s3 ? 4 : 0) | (b.vs.unlock.awk ? 8 : 0);
      s.p.push([Math.round(b.x), Math.round(b.y), Math.round(b.hp), Math.round(b.maxHp),
        b.dead ? 1 : 0, b.vs.lv, Math.round(b.vs.xp), b.vs.need, u, b.awkT > 0 ? 1 : 0,
        b.vs.coin | 0, shopPack(b),
        /* #9751 — «사거리» 업그레이드와 «공격력» 배율도 같이 보낸다.
           이겆 빼먹으면 게스트 화면에서 상점·카드로 올린 사거리·공격력이 안 보인다. */
        Math.round(b.vs.reach * 100), Math.round(b.atkMul * 100), b.vs.up.barng | 0, b.vs.fork | 0,
        /* ☄️ 도약 중인 타커스의 «높이 · 커진 정도» (#10606) — 게스트도 같은 아치로 뜬다 */
        Math.round(b.leapZ || 0), Math.round((b.leapSc || 0) * 100),
        /* 💀 중간보스 패턴에 묶인 상태 (#11172 · #11194) — 손님 화면에도 흑발 감김과
           사슬이 보이게 [흑발 남은 시간, 사슬 남은 시간, 사슬 길이] 를 같이 보낸다 */
        b.vsBind ? +Math.max(0, b.vsBind.t).toFixed(2) : 0,
        b.vsChain ? +Math.max(0, b.vsChain.t).toFixed(2) : 0,
        b.vsChain ? Math.round(b.vsChain.len) : 0,
        /* ⚸🔥☠ 속성 단계 (#11509) — [전격, 불, 독] 을 4비트씩 묶어 보낸다 */
        b.vs.el ? ((b.vs.el.zap | 0) | ((b.vs.el.fire | 0) << 4) | ((b.vs.el.poison | 0) << 8)) : 0,
        /* ⚔ 특수 능력 위력 배율(×100) — 손님 화면 HUD 도 같은 값을 본다 */
        Math.round((b.vs.spPow || SPOW_BASE) * 100)]);
    });
    for (const f of V.foes) {
      if (f.dead) continue;
      /* 무대가 넓어졌다 — 화면 밖 멀리 있는 적까지 다 보내면 스냅샷만 무거워진다.
         플레이어들 화면 근처(≈ 한 화면 반경)에 있는 적만, 보스·엘리트는 언제나 (#9001) */
      if (!f.boss && !f.elite && !foeNearParty(f, nearR2)) continue;
      s.f.push([f.id, f.kind, Math.round(f.x), Math.round(f.y), Math.round(f.hp), Math.round(f.maxHp),
        f.bleed ? +Math.max(0, f.bleed.t || 0).toFixed(2) : 0,
        /* 🖤 브루포드 머리카락 속박 (#10594) — 손님 화면에도 같은 감김을 그린다 */
        f.vsBind ? +Math.max(0, f.vsBind.t || 0).toFixed(2) : 0,
        /* 👮 봉 휘두르기 · 💥 돌진 (#11085 · #11105) — 손님 화면도 같은 자세로 보이게
           진행도·보는 방향·돌진 상태를 같이 보낸다 */
        f.swingT > 0 ? Math.round((1 - f.swingT / BATON.dur) * 100) : -1,
        Math.round((f.face || 0) * 180 / Math.PI),
        f.dashPhase === 'wind' ? 1 : f.dashPhase === 'go' ? 2 : 0,
        Math.round((f.dashAng || 0) * 180 / Math.PI),
        f.dashPhase === 'wind' ? Math.round((f.dashT || 0) * 100) : 0,
        /* 👅 혀 경과(초×100) · 💚 힐 남은 시간(초×100) */
        f.tongT > 0 ? Math.round((TONGUE.all - f.tongT) * 100) : -1,
        f.healT > 0 ? Math.round(f.healT * 100) : 0,
        /* 💀 중간보스 고유 패턴 (#11172 · #11194) — 손님 화면에도 같은 예고 링·검기·도약이 보이게.
           [동작 코드, 동작 시작 후 흐른 시간, 바라보는 각도(×1000), 착지점 x, 착지점 y] */
        bpCode(f), f.bp && f.bp.act ? +Math.min(9.99, f.bp.t).toFixed(2) : 0,
        f.bp && f.bp.act ? Math.round((f.bp.ang || 0) * 1000) : 0,
        f.bp && f.bp.act === 'leap' ? Math.round(f.bp.x1) : 0,
        f.bp && f.bp.act === 'leap' ? Math.round(f.bp.y1) : 0,
        /* ⚸🔥☠ 속성 상태 (#11509) — [화상 남음, 독 남음, 독 중첩, 전격 표시] */
        f.elem && f.elem.fire ? +Math.max(0, f.elem.fire.t).toFixed(2) : 0,
        f.elem && f.elem.poison ? +Math.max(0, f.elem.poison.t).toFixed(2) : 0,
        f.elem && f.elem.poison ? (f.elem.poison.stack | 0) : 0,
        f.zapT > 0 ? +Math.max(0, f.zapT).toFixed(2) : 0]);
      if (s.f.length >= 96) break;
    }
    for (const g of V.gems) s.g.push([Math.round(g.x), Math.round(g.y), g.kind]);
    if (s.g.length > 60) s.g = s.g.slice(-60);
    for (const it of V.items) s.it.push([Math.round(it.x), Math.round(it.y), it.kind || 'heart']);
    /* 💣🧲⏱ 아이템 발동 — 손님 화면에도 같은 폭발·빨아들이기 (#11512) */
    s.ib = [];
    if (V.ib) {
      for (const it of V.ib) {
        if (B.t - (it.t || 0) > 1.4) continue;
        s.ib.push([it.seq | 0, Math.round(it.x), Math.round(it.y), it.kind]);
        if (s.ib.length >= 6) break;
      }
    }
    /* 🎁 보물 상자 자리 (#11512) */
    s.ch = (V.chest && !V.chest.got) ? [Math.round(V.chest.x), Math.round(V.chest.y)] : null;
    /* 🔪🐍 적이 던진 칼·뱀 (#11153 · #11156) — 손님 화면에도 같은 자리에 그린다 */
    s.kn = [];
    if (V.shots) {
      for (const n of V.shots) {
        s.kn.push([n.k === 'snake' ? 1 : 0, Math.round(n.x), Math.round(n.y), Math.round(n.ang * 100) / 100]);
        if (s.kn.length >= 24) break;
      }
    }
    /* 🔮 소환수 · 소환물 (#9026) — 방장 화면에만 있으면 손님 화면에서는 «투명» 이다.
       [id, 종류, x, y, hp, 최대hp, 주인(파티 번호), 크기배율(×100), 방패] */
    s.mn = [];
    for (const b of B.balls) {
      if (!b.isSummon || b.isMarine || b.isAmbulance || b.dead) continue;
      s.mn.push([b.id, b.char.id, Math.round(b.x), Math.round(b.y),
        Math.round(b.hp), Math.round(b.maxHp), V.party.indexOf(b.summonOwner || b.owner),
        Math.round((b.rMul || 1) * 100), b.swGuard ? 1 : 0]);
      if (s.mn.length >= 40) break;
    }
    /* 🎩 스피드왜건 «칼날 모자» (#10401) — 손님 화면에도 같은 자리에 그린다.
       [id, x, y, 회전(×100), 붙어 있나, 반지름] */
    s.ht = [];
    for (const h of (V.hats || [])) {
      s.ht.push([h.id, Math.round(h.x), Math.round(h.y),
        Math.round((h.spin % TAU) * 100), h.st === 'orbit' ? 1 : 0, Math.round(h.r)]);
      if (s.ht.length >= 8) break;
    }
    /* 👁 디오 «공열안자경» 지속 빔 (#10469) — 손님 화면에도 같은 줄기를 그린다.
       [id, x1, y1, x2, y2, 절반폭×10, 나이×100, 지속×100] */
    s.bm = [];
    for (const bm of (V.beams || [])) {
      if (!bm || bm.x1 == null || bm.x2 == null) continue;
      s.bm.push([bm.id, Math.round(bm.x1), Math.round(bm.y1), Math.round(bm.x2), Math.round(bm.y2),
        Math.round((bm.w || 0) * 10), Math.round((bm.age || 0) * 100), Math.round((bm.dur || 0) * 100)]);
      if (s.bm.length >= 8) break;
    }
    /* 🍷 체페리 4타 «관통 파문 커터 3발» (#10661) — 손님 화면에도 같은 자리에 칼날을 그린다.
       [x, y, 방향(×100), 반지름, 남은 수명] */
    s.cu = [];
    for (const p of B.projs) {
      if (p.kind !== 'wine' || !p.pierceAll) continue;
      s.cu.push([Math.round(p.x), Math.round(p.y), Math.round(Math.atan2(p.vy, p.vx) * 100),
        +(+p.r).toFixed(1), +Math.max(0, p.life || 0).toFixed(2)]);
      if (s.cu.length >= 12) break;
    }
    /* 🔨 스피드왜건 4타 «망치 내려찍기» (#10629) — 손님 화면에도 같은 자리에 그린다.
       [id, x, y, 각도×1000, 반지름, 나이×100, 박힌 망치인가] */
    s.hm = [];
    if (V.hm) {
      V.hm = V.hm.filter(function (h) { return B.t - h.t < .5; });
      for (const h of V.hm) {
        s.hm.push([h.id, Math.round(h.x), Math.round(h.y), Math.round(h.ang * 1000),
          Math.round(h.r), Math.round((B.t - h.t) * 100), h.stuck, h.k || '']);
        if (s.hm.length >= 6) break;
      }
    }
    /* ☄️ 타커스 착지 충격파 (#10606) — 최근 1초 것만 [x, y, 반지름, 번호] */
    s.sw = [];
    for (const sw of (V.shocks || [])) {
      if (V.t - (sw.t || 0) > 1) continue;
      s.sw.push([sw.x, sw.y, sw.r, sw.seq]);
    }
    /* 🏛 최종보스 DIO 의 탑 · 기술 (#11281 · #11294) — 손님 화면도 같은 탑·빔·돌진·무다무다
       [페이즈, 탑 높이, 남은 소환수, 전체 수, 기술코드, 기술 경과(초), 각도(×1000), 무적,
        도망 진행, 러쉬 대상 x, y] */
    if (V.dio && V.dio.b) {
      const d = V.dio, A2 = d.act;
      s.dg = [d.ph, Math.round(d.dz || 0), dioLeft(), d.tot | 0,
        A2 ? (DIO_CODE[A2.k] || 0) : 0,
        A2 ? Math.round(Math.min(9.99, A2.t) * 100) / 100 : 0,
        A2 ? Math.round((A2.ang || 0) * 1000) : 0,
        d.b.dioGuard ? 1 : 0,
        +(d.esc || 0).toFixed(2),
        (A2 && A2.k === 'rush' && A2.tgt) ? Math.round(A2.tgt.x) : 0,
        (A2 && A2.k === 'rush' && A2.tgt) ? Math.round(A2.tgt.y) : 0,
        /* 🎬 도망 컷신 (#11436) — [컷신인가, 달리는 방향, 컷신 경과(초×100)] */
        d.cut ? 1 : 0, d.dir | 0, Math.round((d.cutT || 0) * 100)];
    }
    return s;
  }

  /* ---- 게스트: 스냅샷 반영 ---- */
  function vsApply(s) {
    if (!V || !s || !V.remote) return;      /* 방장은 자기 스냅샷을 적용하지 않는다 */
    const B = V.B;
    /* 🌀 유물의 방 (#11728) — 방장 스냅샷의 rm 에 맞춰 손님도 같은 방/아레나로 전환 */
    const wantRoom = !!s.rm;
    if (wantRoom && V.room !== 'relic') {
      if (!V.arenaBounds) V.arenaBounds = B.bounds;
      V.room = 'relic'; V.portalOpen = true; V.portalRoomT = 0;
      try { if (typeof PORTAL_UI !== 'undefined' && PORTAL_UI && PORTAL_UI.close) PORTAL_UI.close(); } catch (e) {}
      B.bounds = relicRoomBounds(); B.camZ = 1; snapCamera(B); syncRoomHud(true);
      UI.banner('🌀 유물의 방', 1500);
    } else if (!wantRoom && V.room === 'relic') {
      V.room = 'arena'; V.portalOpen = false; V.portalRoomT = 0;
      if (V.arenaBounds) { B.bounds = V.arenaBounds; V.arenaBounds = null; }
      else B.bounds = computeBounds(V.party.length, { survive: true, partyN: V.party.length });
      B.camZ = 1; snapCamera(B); syncRoomHud(false);
    }
    if (typeof s.tk === 'number') V.party.forEach(function (b) { if (b.vs) b.vs.token = Math.max(0, s.tk | 0); });
    /* 좌표 변환 — 호스트 무대 → 내 화면 무대. 두 화면의 크기가 달라도 같은 자리를 가리킨다 */
    const gb = B.bounds, hb = s.bx || gb;
    const kx = hb.w > 10 ? gb.w / hb.w : 1;
    const ky = hb.h > 10 ? gb.h / hb.h : 1;
    /* ☄️ 착지 충격파 좌표 변환에 쓴다 (#10606) */
    V.hostBounds = hb;
    const MX = function (x) { return gb.x + (x - hb.x) * kx; };
    const MY = function (y) { return gb.y + (y - hb.y) * ky; };
    if (typeof s.t === 'number') B.t = s.t;
    if (typeof s.w === 'number' && s.w !== V.wave) { V.wave = s.w; UI.banner('WAVE ' + s.w, 900); }
    if (typeof s.k === 'number') V.kills = s.k;
    (s.p || []).forEach(function (a, i) {
      const b = V.party[i];
      if (!b) return;
      b.tx = MX(a[0]); b.ty = MY(a[1]);
      b.hp = a[2]; b.maxHp = a[3] || b.maxHp;
      b.dead = !!a[4];
      b.vs.lv = a[5] || 1; b.vs.xp = a[6] || 0; b.vs.need = a[7] || 10;
      const u = a[8] | 0;
      b.vs.unlock = { s1: !!(u & 1), s2: !!(u & 2), s3: !!(u & 4), awk: !!(u & 8) };
      b.awkT = a[9] ? Math.max(b.awkT, 1) : 0;
      /* 🪙 코인 · 상점 레벨 — 방장이 가지는 값 그대로 (#9288) */
      if (typeof a[10] === 'number') b.vs.coin = a[10];
      if (typeof a[11] === 'number') b.vs.shop = shopUnpack(a[11]);
      /* #9751 — 사거리 · 공격력 배율 · «긴 팔» 단계도 방장 값을 따라간다 */
      if (typeof a[12] === 'number' && a[12] > 0) b.vs.reach = a[12] / 100;
      if (typeof a[13] === 'number' && a[13] > 0) b.atkMul = a[13] / 100;
      if (typeof a[14] === 'number') { if (!b.vs.up) b.vs.up = {}; b.vs.up.barng = a[14] | 0; }
      if (typeof a[15] === 'number') { b.vs.fork = a[15] | 0; b.vs.up.fork = b.vs.fork; }
      /* ☄️ 도약 중인 타커스의 높이·커진 정도 (#10606) — 실제 값은 remoteTick 이 부드럽게 따라간다 */
      if (typeof a[16] === 'number') b.leapZT = a[16];
      if (typeof a[17] === 'number') b.leapScT = a[17] / 100;
      /* 💀 흑발에 묶임 · 사슬에 묶임 (#11172 · #11194) — 방장이 보낸 남은 시간 그대로.
         사슬은 «타커스 몸» 과 잇는 그림이라 길이도 같이 맞춘다. */
      const bt2 = a[18] || 0;
      if (bt2 > 0) { if (!b.vsBind) b.vsBind = { t: bt2, max: bt2, seed: b.seed || 0 }; b.vsBind.t = bt2; }
      else b.vsBind = null;
      const ct2 = a[19] || 0;
      if (ct2 > 0) {
        if (!b.vsChain) b.vsChain = { src: 0, len: 0, t: ct2, max: ct2 };
        b.vsChain.t = ct2;
        b.vsChain.len = (a[20] || 0) * (kx + ky) * .5;
      } else b.vsChain = null;
      /* ⚸🔥☠ 속성 단계 · ⚔ 특수 위력 배율 (#11509 · #11512) — 방장이 고른 값을 그대로 */
      if (typeof a[21] === 'number') {
        const v = a[21] | 0;
        b.vs.el = { zap: v & 15, fire: (v >> 4) & 15, poison: (v >> 8) & 15 };
      }
      if (typeof a[22] === 'number' && a[22] > 0) b.vs.spPow = a[22] / 100;
    });
    /* 상점을 열어 둔 채로 코인·레벨이 바뀌면 바로 다시 그린다 (#9288) */
    try { if (!$('vs-shop').classList.contains('hidden')) renderShop(); } catch (e) {}
    /* 적 — id 로 맞춘다 */
    const seen = {};
    for (const f of (s.f || [])) {
      seen[f[0]] = 1;
      let b = V.foeById[f[0]];
      if (!b) {
        const pos = { x: MX(f[2]), y: MY(f[3]) };
        b = makeFoe(f[1] || 'zombie', pos.x, pos.y, true);
        b.id = f[0];
        V.foeById[f[0]] = b;
      }
      b.tx = MX(f[2]); b.ty = MY(f[3]); b.hp = f[4]; b.maxHp = f[5] || b.maxHp;
      b.dead = false;
      /* 🩸 출혈 (#10447) — 방장이 보낸 남은 시간으로 같은 핏방울을 그린다.
         틱 피해는 방장이 내므로 여기서는 «보여 주기만» 한다 (dmg 0 · 긴 tick). */
      if (f[6] > 0) { if (!b.bleed) b.bleed = { t: f[6], tick: 99, step: 99, dmg: 0 }; b.bleed.t = f[6]; }
      else b.bleed = null;
      /* 🖤 브루포드 머리카락 속박 (#10594) — 방장이 보낸 남은 시간으로 같은 감김을 그린다.
         손님 화면의 적은 방장 좌표를 따라가기만 하므로(멈춘 자리 = 멈춘 모습),
         여기서는 «머리카락이 감힌 모습» 만 맞춰 준다. 시간은 방장이 센다. */
      if (f[7] > 0) { if (!b.vsBind) b.vsBind = { t: f[7], max: f[7], seed: b.seed || 0 }; b.vsBind.t = f[7]; }
      else b.vsBind = null;
      /* 👮 경찰봉 · 💥 돌진 자세 (#11085 · #11105) */
      if (typeof f[8] === 'number') b.swingT = f[8] >= 0 ? (1 - f[8] / 100) * BATON.dur : 0;
      if (typeof f[9] === 'number') b.face = f[9] * Math.PI / 180;
      if (typeof f[10] === 'number') {
        b.dashPhase = f[10] === 1 ? 'wind' : f[10] === 2 ? 'go' : null;
        if (b.dashPhase === 'wind') b.dashT = (f[12] || 0) / 100;
      }
      if (typeof f[11] === 'number') b.dashAng = f[11] * Math.PI / 180;
      if (typeof f[13] === 'number') {
        b.tongT = f[13] >= 0 ? Math.max(0, TONGUE.all - f[13] / 100) : 0;
        if (b.tongT > 0) b.tongAng = b.face || 0;
      }
      if (typeof f[14] === 'number') b.healT = f[14] / 100;
      /* 💀 중간보스 고유 패턴 (#11172 · #11194) — 예고 링·검기·도약을 방장과 같은 박자로.
         동작이 «바뀔 때» 시작 시간을 받아 잡고, 그 뒤엔 내 화면에서 흘려보낸다(remoteTick). */
      bpApply(b, f[15] | 0, f[16] || 0, f[17] || 0, MX(f[18] || 0), MY(f[19] || 0), !!f[18]);
      /* ⚸🔥☠ 속성 상태 (#11509) — 판정은 방장이 낸다. 손님은 «같은 그림» 만 그린다
         (도트 피해가 두 번 들어가지 않게 dmg 0 으로 둔다) */
      const ef = f[20] || 0, ep = f[21] || 0, es = f[22] | 0, ez = f[23] || 0;
      if (ef > 0 || ep > 0) {
        if (!b.elem) b.elem = {};
        if (ef > 0) b.elem.fire = { t: ef, tick: 9, dmg: 0, L: 1, n: 0 };
        else delete b.elem.fire;
        if (ep > 0) b.elem.poison = { t: ep, tick: 9, dmg: 0, L: 1, n: 0, stack: es || 1 };
        else delete b.elem.poison;
        if (!b.elem.fire && !b.elem.poison) b.elem = null;
      } else b.elem = null;
      if (ez > 0) b.zapT = Math.max(b.zapT || 0, ez);
    }
    for (const id in V.foeById) {
      if (seen[id]) continue;
      const b = V.foeById[id];
      delete V.foeById[id];
      b.dead = true; b.koT = 2;
      const k = B.balls.indexOf(b); if (k >= 0) B.balls.splice(k, 1);
      const j = V.foes.indexOf(b); if (j >= 0) V.foes.splice(j, 1);
    }
    /* 🏛 최종보스 DIO — 탑 높이·페이즈·기술 (#11281 · #11294)
       방장이 보낸 값으로 «같은 그림» 만 그린다 (판정은 방장 몫). */
    if (Array.isArray(s.dg)) {
      const a = s.dg;
      const dz2 = (a[1] || 0) * ((kx + ky) * .5);
      let d = V.dio;
      const boss = V.foes.find(function (f) { return f.kind === 'diofinal' && !f.dead; }) || null;
      if (boss && !d) {
        d = V.dio = {
          b: boss, ph: 0, phT: 0, dz: 0, rise: 1, desc: 1, esc: 0,
          q: [], qi: 0, tot: 0, spawned: 0, killed: 0, spawnAcc: 0,
          act: null, gap: 0, beams: false, beamAcc: 0, beamAng: 0,
          cd: { eye: 9, freeze: 9, knife: 9, dash: 9 }, tgt: null, quote: 0, ghost: true
        };
      }
      if (d) {
        if (boss) d.b = boss;
        d.ph = a[0] | 0;
        d.dz = dz2;
        d.tot = a[3] | 0;
        d.killed = Math.max(0, (a[3] | 0) - (a[2] | 0));
        d.esc = a[8] || 0;
        /* 🎬 도망 컷신 (#11436) — 손님 화면도 같은 막·같은 방향으로 달려나간다.
           손님 화면은 스냅샷 사이를 «스스로» 흘려보내므로(remoteTick),
           방장 값이 뒤처져 와도 «되돌리지» 않는다 (시계가 거꾸로 가면 막이 튄다). */
        d.cut = a[11] ? 1 : 0;
        if (d.cut) {
          if (typeof a[13] === 'number' && a[13] > 0) d.cutT = Math.max(d.cutT || 0, a[13] / 100);
          if ((a[8] || 0) > (d.esc || 0)) d.esc = a[8] || 0;
        }
        if (typeof a[12] === 'number') d.dir = a[12] | 0;
        if (d.cut) { d.dashed = (d.esc >= DIO.escDash) ? 1 : 0; d.dz = 0; }
        try { document.body.classList.toggle('dio-esc-cine', !!d.cut); } catch (e) {}
        d.quote = (d.ph >= 5 && !d.cut) ? Math.max(d.quote || 0, .5) : 0;
        if (d.b) { d.b.dz = dz2; d.b.dioGuard = a[7] ? 1 : 0; }
        const code = a[4] | 0;
        if (code && DIO_NAME[code]) {
          const nm = DIO_NAME[code];
          const ang2 = (a[6] || 0) / 1000;
          if (!d.act || d.act.k !== nm) d.act = { k: nm, t: a[5] || 0, ang: ang2, ghost: 1, fired: true, hits: 0 };
          else if (Math.abs((a[5] || 0) - d.act.t) > .22) d.act.t = a[5] || 0;
          d.act.ang = ang2;
          d.act.fired = (a[5] || 0) >= ((DIOATK[nm] && DIOATK[nm].wind) || 0);
          if (nm === 'rush') {
            d.act.tx = MX(a[9] || 0); d.act.ty = MY(a[10] || 0);
            d.act.tgt = null;
          }
          d.beams = (nm === 'eye' && d.act.fired && (a[5] || 0) <= (DIOATK.eye.wind + DIOATK.eye.dur));
        } else { d.act = null; d.beams = false; }
      } else if (V.dio) V.dio = null;
    } else if (V.dio && V.dio.ghost) {
      V.dio = null;
    }
    /* 보석·아이템 */
    V.gems = (s.g || []).map(function (g, i) { return { x: MX(g[0]), y: MY(g[1]), vx: 0, vy: 0, val: 1, kind: g[2], life: 20, t: i * .1, pull: false }; });
    V.items = (s.it || []).map(function (it) { return { x: MX(it[0]), y: MY(it[1]), kind: it[2] || 'heart', life: 20, t: 0 }; });
    /* 🎁 보물 상자 — 화면에 같은 상자가 보이게 (먹는 판정은 방장 몫) */
    if (Array.isArray(s.ch)) {
      if (!V.chest) V.chest = { x: MX(s.ch[0]), y: MY(s.ch[1]), t: 0, life: 180, got: false };
      else { V.chest.x = MX(s.ch[0]); V.chest.y = MY(s.ch[1]); }
    } else V.chest = null;
    /* 💣🧲⏱ 아이템 발동 — 손님 화면에도 같은 번쩍임·빛고리를 낸다 (#11512) */
    if (Array.isArray(s.ib) && s.ib.length) {
      for (const it of s.ib) {
        const seq = it[0] | 0;
        if (seq <= (V.ibSeen | 0)) continue;
        V.ibSeen = seq;
        const bx2 = MX(it[1]), by2 = MY(it[2]);
        const kd = it[3];
        if (kd === 'bomb') {
          addFx(B, { t: 'shockwave', x: bx2, y: by2, r: Math.max(GS.W, GS.H), life: .5, dur: .5, color: '#ff9a3a' });
          addFx(B, { t: 'ring', x: bx2, y: by2, r: 8 * GS.S, r2: Math.max(GS.W, GS.H) * .8, life: .5, dur: .5, color: '#ffd23f', w: 6 * GS.S });
          B.flash = Math.max(B.flash, .4); B.flashColor = '#ffd23f';
          B.shake = Math.max(B.shake, 14 * GS.S);
        } else if (kd === 'magnet') {
          addFx(B, { t: 'ring', x: bx2, y: by2, r: 8 * GS.S, r2: Math.max(GS.W, GS.H) * .8, life: .55, dur: .55, color: '#8fe9ff', w: 4 * GS.S });
        } else if (kd === 'clock') {
          addFx(B, { t: 'ring', x: bx2, y: by2, r: 8 * GS.S, r2: Math.max(GS.W, GS.H) * .9, life: .5, dur: .5, color: '#dff4ff', w: 3.4 * GS.S });
          B.flash = Math.max(B.flash, .2); B.flashColor = '#dff4ff';
        }
      }
    }
    /* 🔪🐍 날아가는 칼·뱀 — 자리·방향을 받아 이 화면에서도 계속 나아가게 (이동은 remoteTick) */
    V.shots = (s.kn || []).map(function (n, i) {
      const kind = n[0] ? 'snake' : 'knife';
      const C = kind === 'snake' ? SNAKE : KNIFE;
      const sp = C.spd * GS.S;
      return { k: kind, x: MX(n[1]), y: MY(n[2]), vx: Math.cos(n[3]) * sp, vy: Math.sin(n[3]) * sp,
        ang: n[3], t: 0, r: (kind === 'snake' ? SNAKE.w * 1.6 : 8) * GS.S, owner: null, ph: i };
    });
    /* 🔨 망치 — 처음 보는 것만 그린다. 나이를 반영해 늦게 도착해도 같은 박자로 */
    if (Array.isArray(s.hm)) {
      if (!V.hmSeen) V.hmSeen = {};
      const rm = (kx + ky) * .5;
      for (const h of s.hm) {
        if (V.hmSeen[h[0]]) continue;
        V.hmSeen[h[0]] = 1;
        const hx = MX(h[1]), hy = MY(h[2]), hr = (h[4] || 60) * rm, ag = (h[5] || 0) / 100;
        /* 내가 내려찍은 망치는 «내려오는 그림» 을 내 화면에서 이미 그렸다 — 두 번 그리지 않는다.
           다만 바닥에 박힌 순간의 균열·충격파는 내 화면에서 안 돌기(게스트는 타이머가 없다) 때문에
           그것만은 방장 것을 그대로 받아 그린다 */
        const mine = h[7] && V.me && V.me.vs && V.me.vs.key === h[7];
        if (!mine) {
          addFx(B, { t: 'hammer', x: hx, y: hy, ang: (h[3] || 0) / 1000, r: hr, stuck: h[6] ? 1 : 0,
            life: Math.max(.05, .36 - ag), dur: .36, color: '#dfe7f0' });
        }
        /* 바닥에 박힌 순간 — 균열·충격파도 같이 (방장이 맞춘 자리 그대로) */
        if (h[6]) {
          addFx(B, { t: 'slam', x: hx, y: hy, r: hr, life: .45, dur: .45, color: '#e6d3ab' });
          addFx(B, { t: 'shockwave', x: hx, y: hy, r: hr * 2.05, life: .4, dur: .4, color: '#ffd889' });
          addFx(B, { t: 'burnmark', x: hx, y: hy, r: hr * .62, life: .5, dur: .5, color: '#8a7a5a' });
          sparks(B, hx, hy, 14, '#c9b48a', 1.8);
        }
      }
      if (Object.keys(V.hmSeen).length > 400) V.hmSeen = null;
    }
    /* 🔮 소환수 — 방장이 보낸 목록으로 손님 화면에도 같은 자리에 세운다 (#9026) */
    if (Array.isArray(s.mn)) {
      if (!V.sumById) V.sumById = {};
      const sseen = {};
      for (const m of s.mn) {
        sseen[m[0]] = 1;
        let b = V.sumById[m[0]];
        if (!b) {
          const owner = (m[6] >= 0 && V.party[m[6]]) ? V.party[m[6]] : null;
          b = spawnSummonBall(B, m[1], owner ? owner.team : 0, owner, { rMul: (m[7] || 100) / 100 });
          b.id = m[0];
          b.vsAlly = true;
          b.tx = MX(m[2]); b.ty = MY(m[3]);
          b.x = b.tx; b.y = b.ty;
          V.sumById[m[0]] = b;
        }
        b.tx = MX(m[2]); b.ty = MY(m[3]);
        b.hp = m[4]; b.maxHp = m[5] || b.maxHp;
        b.swGuard = !!m[8];
        b.dead = false;
      }
      for (const id in V.sumById) {
        if (sseen[id]) continue;
        const b = V.sumById[id];
        delete V.sumById[id];
        b.dead = true; b.koT = 0;
        const k3 = B.balls.indexOf(b); if (k3 >= 0) B.balls.splice(k3, 1);
      }
    }
    /* 🎩 스피드왜건 칼날 모자 (#10401) — 방장이 보낸 목록으로 손님 화면에도 모자를 그린다 */
    if (Array.isArray(s.ht)) {
      if (!V.hats) V.hats = [];
      const hseen = {};
      for (const a of s.ht) {
        hseen[a[0]] = 1;
        let o = null;
        for (const x of V.hats) { if (x.id === a[0]) { o = x; break; } }
        if (!o) {
          o = { id: a[0], x: MX(a[1]), y: MY(a[2]), r: (a[5] || 13), spin: (a[3] || 0) / 100, spinV: 30, st: 'fly' };
          V.hats.push(o);
        }
        o.tx = MX(a[1]); o.ty = MY(a[2]);
        o.st = a[4] ? 'orbit' : 'fly';
        o.r = (a[5] || 13) * ((kx + ky) * .5);
        /* 붙어 도는 중이면 «어느 적을 도는지» 를 손님 화면에서도 짐작해 둔다 —
           모자 바로 옆에 있는 적이 그 적이다 (그래야 점션 원·잔상이 같이 그려진다) */
        if (o.st === 'orbit') {
          let best = null, bd = Infinity;
          for (const f of V.foes) {
            const d2 = Math.hypot(f.x - o.tx, f.y - o.ty);
            if (d2 < bd) { bd = d2; best = f; }
          }
          if (best && bd < o.r * 7) { o.cx = best.x; o.cy = best.y; o.orbR = Math.max(o.r, bd); o.orbA = Math.atan2(o.ty - best.y, o.tx - best.x); }
        }
      }
      V.hats = V.hats.filter(function (o) { return hseen[o.id]; });
    }
    /* 👁 공열안자경 빔 (#10469) — 방장이 보낸 줄기 양 끝을 옮겨 그린다.
       판정은 방장 몫이라 여기서는 그리기만 하고, 좌표는 부드럽게 따라간다(remoteTick) */
    if (Array.isArray(s.bm)) {
      if (!V.beams) V.beams = [];
      const bseen = {};
      const kb = (kx + ky) * .5;
      for (const a of s.bm) {
        bseen[a[0]] = 1;
        let o = null;
        for (const x of V.beams) { if (x.id === a[0]) { o = x; break; } }
        if (!o) {
          o = { id: a[0], owner: null, ghost: 1, ang: 0, age: 0, dur: 1, w: 22 };
          V.beams.push(o);
        }
        o.tx1 = MX(a[1]); o.ty1 = MY(a[2]); o.tx2 = MX(a[3]); o.ty2 = MY(a[4]);
        if (o.x1 == null) { o.x1 = o.tx1; o.y1 = o.ty1; o.x2 = o.tx2; o.y2 = o.ty2; }
        o.w = Math.max(6, (a[5] || 220) / 10) * kb;
        o.age = (a[6] || 0) / 100; o.dur = Math.max(.1, (a[7] || 380) / 100);
        o.ang = Math.atan2(o.ty2 - o.ty1, o.tx2 - o.tx1);
      }
      V.beams = V.beams.filter(function (o) { return bseen[o.id]; });
    }
    /* 🍷 체페리 4타 «관통 파문 커터 3발» (#10661) — 방장이 보낸 칼날 위치로 손님 화면에도 그린다.
       판정은 방장 몫이라 여기서는 그리기만 하고, 좌표는 부드럽게 따라간다(remoteTick). */
    if (Array.isArray(s.cu)) {
      const prev = V.cutters || [];
      const kr = (kx + ky) * .5;
      for (const q of prev) q.used = false;      /* 이번 스냅샷에서 다시 이어받을 수 있게 */
      V.cutters = s.cu.map(function (a) {
        const tx = MX(a[0]), ty = MY(a[1]);
        /* 직전 칼날 중 가장 가까운 것을 이어받아 끊김 없이 이어 그린다 */
        let best = null, bd = Infinity;
        for (const q of prev) {
          if (q.used) continue;
          const d2 = (q.tx - tx) * (q.tx - tx) + (q.ty - ty) * (q.ty - ty);
          if (d2 < bd) { bd = d2; best = q; }
        }
        let o;
        if (best && bd < 200 * 200) {
          best.used = true;
          o = best;
        } else o = { x: tx, y: ty, spin: Math.random() * 6 };
        o.tx = tx; o.ty = ty;
        o.ang = (a[2] || 0) / 100;
        o.r = Math.max(3, (a[3] || 9) * kr);
        o.life = a[4] || 0;
        return o;
      });
    }
    /* ☄️ 타커스 «도약 대지강타» 착지 충격파 (#10606) — 방장이 보낸 것을 한 번만 터뜨린다 */
    if (Array.isArray(s.sw)) applyShocks(s.sw);
    if (s.ov) { if (!V.over) coopGuestEnd(); }
    /* 전원 레벨업 일시정지 (#8550) — 다른 사람이 고르는 동안엔 내 화면도 멈춘다 */
    if (s.pz) {
      if (!V.paused) {
        V.paused = true;
        releaseStick();
        if (!(V.me && V.me.vs && V.me.vs.cards)) renderWait('다른 플레이어가 강화를 고르는 중…');
      }
    } else if (V.paused && !(V.me && V.me.vs && V.me.vs.cards)) {
      V.paused = false;
      closeCards();
    }
  }

  function coopGuestEnd() {
    if (!V || V.over) return;
    V.over = true;
    gameOver();
  }

  /* ---- 게스트 틱 ---- */
  function remoteTick(dt) {
    const B = V.B;
    B.now += dt;
    B.t = B.t;
    tickCamera(B, dt);
    /* 🎬 도망 컷신 (#11436) — 방장 스냅샷의 경과를 따라가며 손님 화면에서도
       같은 순간에 외치고, 같은 방향으로 달려나간다. */
    if (V.dio && V.dio.cut) {
      V.dio.cutT = Math.min(DIO.escapeDur, (V.dio.cutT || 0) + dt);
      V.dio.esc = Math.min(1, V.dio.cutT / DIO.escapeDur);
      V.dio.dashed = V.dio.esc >= DIO.escDash ? 1 : 0;
      if (V.dio.b) { V.dio.b.dz = 0; }
      V.dio.dz = 0;
      dioCutCam(B, dt);
    } else if (document.body.classList.contains('dio-esc-cine')) {
      document.body.classList.remove('dio-esc-cine');
    }
    updateVisuals(B, dt);
    /* 👊 내 평타 (#8929) — 게스트도 누르고 있으면 쿨마다 계속 친다.
       판정은 방장이 하고(remoteCast → vsi), 여기서는 내 화면 연출만 돈다.
       이 화면에는 전투 시뮬(updateBattle)이 없으므로 내 쿨은 여기서 흘려보낸다. */
    if (V.me && V.me.cd) {
      let k;
      for (k in V.me.cd) if (V.me.cd[k] > 0) V.me.cd[k] = Math.max(0, V.me.cd[k] - dt);
    }
    if (MB.on && !holdWatch() && !V.paused && !V.over && V.me && !V.me.dead) manualBasic(B, V.me, MB.dir);
    tickSpecial(B, dt);          /* ⚔️ 특수 능력 게이지 — 게스트 화면도 같이 돈다 (#9855) */
    /* 이 화면에는 투사체 시뮬이 없다 — 방금 만든 투사체가 얼어붙어 남지 않게 지운다 */
    if (B.projs && B.projs.length) B.projs.length = 0;
    /* 🍷 방장이 던진 관통 파문 커터(#10661) — 방장 스냅샷 자리로 미끄러지며 그려진다 */
    if (V.cutters && V.cutters.length) {
      for (const c of V.cutters) {
        const k = Math.min(1, dt * 18);
        c.x += (c.tx - c.x) * k; c.y += (c.ty - c.y) * k;
        c.spin += dt * 16;
        B.projs.push({ kind: 'wine', x: c.x, y: c.y, r: c.r,
          vx: Math.cos(c.ang) * 600, vy: Math.sin(c.ang) * 600, spin: c.spin,
          life: c.life, color: '#ffd76a', hamon: 1, ghost: 1, owner: null,
          bounces: 0, pierce: 0, hitcd: {} });
      }
    }
    for (const b of V.party) {
      if (typeof b.tx === 'number') {
        const k = Math.min(1, dt * 16);
        b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k;
      }
      /* ☄️ 도약하는 타커스의 높이·커진 정도 (#10606) — 12Hz 스냅샷 사이를 부드럽게 */
      if (typeof b.leapZT === 'number') {
        const kz = Math.min(1, dt * 20);
        b.leapZ = (b.leapZ || 0) + (b.leapZT - (b.leapZ || 0)) * kz;
        if (b.leapZT <= .5) b.leapZ = 0;
      }
      if (typeof b.leapScT === 'number') {
        const kz = Math.min(1, dt * 20);
        b.leapSc = (b.leapSc || 0) + (b.leapScT - (b.leapSc || 0)) * kz;
      }
    }
    for (const f of V.foes) {
      if (typeof f.tx !== 'number') continue;
      const k = Math.min(1, dt * 13);
      f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k;
      /* 👮 봉 휘두르기 · 💥 돌진 진행도 — 손님 화면에서도 시간이 흐르게 (#11085 · #11105) */
      if (f.swingT > 0) f.swingT = Math.max(0, f.swingT - dt);
      if (f.dashT > 0) f.dashT = Math.max(0, f.dashT - dt);
      if (f.tongT > 0) f.tongT = Math.max(0, f.tongT - dt);
      if (f.healT > 0) f.healT = Math.max(0, f.healT - dt);
      /* 💀 중간보스 패턴의 «동작 흐른 시간» 은 12Hz 스냅샷 사이에 내 화면에서 흘린다 */
      if (f.gAct) f.gT = (f.gT || 0) + dt;
    }
    /* 🏛 DIO 기술의 «동작 흐른 시간» 도 스냅샷 사이에 흘려보낸다 (#11281) */
    if (V.dio && V.dio.act) V.dio.act.t += dt;
    /* 🔪🐍 날아가는 칼·뱀 — 방장이 보낸 자리에서 이 화면에서도 계속 나아간다 */
    if (V.shots && V.shots.length) {
      for (const n of V.shots) { n.x += n.vx * dt; n.y += n.vy * dt; }
    }
    /* 🔮 소환수도 부드럽게 따라온다 (#9026) */
    for (const b of B.balls) {
      if (!b.isSummon || typeof b.tx !== 'number') continue;
      const k = Math.min(1, dt * 14);
      b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k;
    }
    /* 🎩 스피드왜건 칼날 모자 (#10401) — 방장이 보낸 자리로 따라오며 빙글 돈다.
       판정은 방장 몫이라 여기서는 그리기만 한다. */
    if (V.hats && V.hats.length) {
      for (const h of V.hats) {
        h.spin += (h.spinV || 30) * dt;
        if (typeof h.tx === 'number') {
          const k = Math.min(1, dt * 16);
          h.x += (h.tx - h.x) * k; h.y += (h.ty - h.y) * k;
        }
        /* 원 궤도를 도는 중이면 그 적 둘레의 «지금 각도» 를 다시 잡아 준다 (잔상이 뒤로 늘어서게) */
        if (h.st === 'orbit' && typeof h.cx === 'number') h.orbA = Math.atan2(h.y - h.cy, h.x - h.cx);
      }
    }
    /* 👁 공열안자경 빔 (#10469) — 12Hz 스냅샷 사이를 메워 줄기가 튀지 않게 따라간다 */
    if (V.beams && V.beams.length) {
      for (const bm of V.beams) {
        if (typeof bm.tx1 !== 'number') continue;
        const k = Math.min(1, dt * 18);
        bm.x1 += (bm.tx1 - bm.x1) * k; bm.y1 += (bm.ty1 - bm.y1) * k;
        bm.x2 += (bm.tx2 - bm.x2) * k; bm.y2 += (bm.ty2 - bm.y2) * k;
        bm.ang = Math.atan2(bm.y2 - bm.y1, bm.x2 - bm.x1);
      }
    }
    VN.inT -= dt;
    if (VN.inT <= 0) {
      VN.inT = 1 / 15;
      let ax = 0, ay = 0;
      if (AIM.active && AIM.dir) { ax = AIM.dir.x; ay = AIM.dir.y; }
      else if (Math.hypot(INPUT.x, INPUT.y) > .3) { const n = norm(INPUT.x, INPUT.y); ax = n.x; ay = n.y; }
      else { const p = V.me; ax = Math.cos(p.face || 0); ay = Math.sin(p.face || 0); }
      vsNetSend('vsi', { k: vsMyKey(), x: +INPUT.x.toFixed(2), y: +INPUT.y.toFixed(2), g: INPUT.guard ? 1 : 0, ax: +ax.toFixed(2), ay: +ay.toFixed(2), sk: skillAuto ? 1 : 0 });
    }
    updatePartyUi();
  }

  /* ---- 방장: 게스트 입력 적용 ---- */
  function vsOnInput(p) {
    if (!V || !VN.on || !VN.host || !p) return;
    VN.got = (VN.got || 0) + 1; VN.lastK = p.k;
    const i = VN.keys.indexOf(p.k);
    if (i <= 0) return;
    const b = V.party[i];
    if (!b) return;
    b.netCtl.x = clamp(+p.x || 0, -1, 1);
    b.netCtl.y = clamp(+p.y || 0, -1, 1);
    b.netCtl.guard = !!p.g;
    if (p.sk === 0 || p.sk === 1) b.vs.skillAuto = !!p.sk;   /* 그 사람이 스킬 자동을 껐거나 켰다 */
    if (typeof p.ax === 'number' && Math.hypot(p.ax, p.ay) > .05) {
      const n = norm(p.ax, p.ay); b.netCtl.ax = n.x; b.netCtl.ay = n.y;
    }
    if (p.c && !b.dead) {
      /* ⚔️ 특수 능력 «꾹 누르기» — 판정은 방장이 낸다 (#9855) */
      if (p.c === 'vsph') { spHoldSet(b, true); return; }
      if (p.c === 'vsphoff') { spHoldSet(b, false); return; }
      const d = p.d ? { x: p.d.x, y: p.d.y } : null;
      b.aim = d ? { x: d.x, y: d.y } : b.aim;
      castSkill(V.B, b, p.c, (d || typeof p.ds === 'number')
        ? { dir: d, dist: typeof p.ds === 'number' ? p.ds : undefined } : null);
    }
  }

  /* ---- 방장: 카드 요청/응답 ---- */
  function vsAskCards(b) {
    const cards = pickCards(b);
    b.vs.cards = cards;
    b.vs.cardWait = 4.5;
    vsNetSend('vscards', {
      k: b.vs.key, lv: b.vs.lv,
      c: cards.map(function (c) { return { k: c.k, ico: c.ico, name: c.name, desc: c.desc, tag: c.tag || '', max: c.max, lv: b.vs.up[c.k] | 0 }; })
    });
  }

  /* 상점 레벨 6개를 숫자 하나로 접는다 — 스냅샷을 짧게 유지한다 (#9288) */
  function shopPack(b) {
    const s = (b && b.vs && b.vs.shop) || {};
    return ((s.atk | 0) << 20) | ((s.bas | 0) << 16) | ((s.move | 0) << 12) |
           ((s.hp | 0) << 8) | ((s.range | 0) << 4) | ((s.multi | 0) & 15);
  }
  function shopUnpack(v) {
    return { atk: (v >> 20) & 15, bas: (v >> 16) & 15, move: (v >> 12) & 15,
             hp: (v >> 8) & 15, range: (v >> 4) & 15, multi: v & 15 };
  }

  function partyByKey(k) {
    if (!V) return null;
    for (const b of V.party) if (b.vs && b.vs.key === k) return b;
    return null;
  }

  /* 지금 방에 접속해 있는 사람들의 key — 끊긴 사람은 기다리지 않는다 (#8550) */
  function coopMemberKeys() {
    try {
      if (typeof netMembers === 'function') return netMembers().map(function (m) { return m.key; });
    } catch (e) {}
    return null;
  }

  /* 카드를 고르는 동안 손가락으로 밀던 이동을 풀어 둔다 */
  function releaseStick() {
    try { INPUT.x = 0; INPUT.y = 0; INPUT.guard = false; } catch (e) {}
    try { if (typeof AIM !== 'undefined') { AIM.active = false; AIM.dir = null; } } catch (e) {}
  }

  /* «다른 플레이어 선택 대기 중…» — 카드 자리를 대기 안내로 바꿔 둔다 */
  function renderWait(txt) {
    const list = $('vs-card-list');
    if (list) list.innerHTML = '<div class="vc-wait"><i>⏳</i><b>' + txt + '</b>' +
      '<span>모두 고르면 전장이 다시 움직인다</span></div>';
    const ttl = $('vs-card-title'); if (ttl) ttl.textContent = 'LEVEL UP!';
    const sub = $('vs-card-sub'); if (sub) sub.textContent = '잠시만 기다려라';
    const box = $('vs-cards'); if (box) box.classList.remove('hidden');
  }

  /* ---- 레벨업 라운드 (#8550) : 전원 정지 → 전원 선택 → 동시 재개 ---- */
  function vsLevelRound(dt) {
    if (!V) return;
    const lp = V.lp;
    if (!lp) {
      const need = V.party.filter(function (b) { return b.vs && b.vs.queue > 0 && !b.dead && !b.vs.left; });
      if (!need.length) return;
      V.lp = { t: 0, wait: {} };
      V.paused = true;
      V.lpCheckT = 0;
      releaseStick();
      need.forEach(function (b) {
        V.lp.wait[b.vs.key] = b.vs.lv | 0;
        if (b.isPlayer) {                       /* 방장 본인 몫 */
          if (!b.vs.cards) b.vs.cards = pickCards(b);
          renderCards(b);
          V.cardOpenAt = performance.now();
          const box = $('vs-cards'); if (box) box.classList.remove('hidden');
          SFX.play('buff');
        } else {
          vsAskCards(b);
        }
      });
      return;
    }
    lp.t += dt;
    V.lpCheckT = (V.lpCheckT || 0) + dt;
    /* 끊긴 사람은 기다리지 않는다 — 1초마다 «지금 접속자» 로 확인한다 */
    if (V.lpCheckT > 1) {
      V.lpCheckT = 0;
      const live = coopMemberKeys();
      if (live) {
        Object.keys(lp.wait).forEach(function (k) {
          if (live.indexOf(k) >= 0) return;
          const b = partyByKey(k);
          delete lp.wait[k];
          if (b && b.vs.cards) { applyCard(b, b.vs.cards[0]); b.vs.queue = Math.max(0, b.vs.queue - 1); b.vs.cards = null; }
          if (b && b.vs.queue > 0) vsAskCards(b);
        });
      }
      /* 쓰러진 사람은 기다리지 않는다 — 카드가 열린 채로 모두가 멈춰 있으면 안 된다 (#9001) */
      Object.keys(lp.wait).forEach(function (k) {
        const b = partyByKey(k);
        if (!b || !b.dead) return;
        delete lp.wait[k];
        if (b.vs.cards) { applyCard(b, b.vs.cards[0]); b.vs.cards = null; }
        b.vs.queue = 0;
      });
    }
    /* 안전장치 — 30초가 넘으면 남은 사람은 첫 카드로 대신 고른다 (멈춘 채 갇히지 않게) */
    if (lp.t > 30) {
      Object.keys(lp.wait).forEach(function (k) {
        const b = partyByKey(k);
        delete lp.wait[k];
        if (b && b.vs.cards) { applyCard(b, b.vs.cards[0]); b.vs.queue = Math.max(0, b.vs.queue - 1); b.vs.cards = null; }
      });
    }
    if (!Object.keys(lp.wait).length) vsLevelResume();
  }

  function vsLevelResume() {
    if (!V || !V.lp) return;
    V.lp = null;
    V.paused = false;
    closeCards();
    if (VN.on && VN.host) {
      vsNetSend('vsresume', { t: Math.round(V.B.t * 100) / 100 });
      VN.sendT = 0;
      try { vsNetSend('vss', vsPack()); } catch (e) {}
    }
  }

  /* 방장 본인이 카드를 골랐다 */
  function hostPickCard(b, i) {
    if (!b || !b.vs || !b.vs.cards) return;
    const card = b.vs.cards[i];
    if (!card) return;
    b.vs.cards = null;
    b.vs.queue = Math.max(0, b.vs.queue - 1);
    applyCard(b, card);
    if (V.lp) {
      if (b.vs.queue > 0) {                    /* 같은 레벨업에서 한 장 더 */
        b.vs.cards = pickCards(b);
        renderCards(b);
        V.cardOpenAt = performance.now();
        return;
      }
      delete V.lp.wait[b.vs.key];
      if (!Object.keys(V.lp.wait).length) vsLevelResume();
      else renderWait('선택 완료 — 다른 플레이어 선택 대기 중…');
      return;
    }
    if (b.vs.queue > 0 && !b.dead) { openCards(); return; }
    closeCards();
  }

  /* 게스트가 방을 나갔다 — 그 사람 카드는 접고, 대기 목록에서도 빼서 남은 사람이 갇히지 않게 (#8550) */
  function coopPeerLeft(key) {
    if (!V || !key) return;
    const b = partyByKey(key);
    if (b && b.vs) {
      b.vs.left = true;
      b.vs.queue = 0;
      b.vs.cards = null;
      b.netCtl = { x: 0, y: 0, guard: false, ax: 0, ay: 0 };
    }
    if (V.lp) {
      delete V.lp.wait[key];
      if (!Object.keys(V.lp.wait).length) vsLevelResume();
    }
  }

  /* ---- 게스트가 상점에서 샀다 — 값을 치르고 적용하는 것은 방장 몫 (#9288) ---- */
  function vsOnBuy(p) {
    if (!V || !VN.on || !VN.host || !p || !p.k || !p.u) return;
    const b = partyByKey(p.k);
    if (!b || !b.vs) return;
    buyUpgrade(b, p.u);
  }

  function vsOnPick(p) {
    if (!V || !VN.host || !p) return;
    const b = partyByKey(p.k);
    if (!b || !b.vs.cards) return;
    const card = b.vs.cards[clamp(p.i | 0, 0, b.vs.cards.length - 1)];
    b.vs.cards = null; b.vs.cardWait = 0;
    if (card) applyCard(b, card);
    b.vs.queue = Math.max(0, b.vs.queue - 1);
    if (V.lp) {
      if (b.vs.queue > 0) vsAskCards(b);
      else delete V.lp.wait[p.k];
      if (!Object.keys(V.lp.wait).length) vsLevelResume();
    } else if (b.isPlayer) {
      V.paused = false;
    }
  }

  /* 카드 대기 시계 — 레벨업 라운드 밖에서만 (온라인 협동은 전원 선택을 기다린다) */
  function tickCardWait(dt) {
    if (!VN.on) return;
    for (const b of V.party) {
      if (!b.vs || !b.vs.cards) continue;
      b.vs.cardWait -= dt;
      if (b.vs.cardWait > 0) continue;
      const card = b.vs.cards[0];
      b.vs.cards = null;
      if (card) applyCard(b, card);
      b.vs.queue = Math.max(0, b.vs.queue - 1);
      if (b.isPlayer) V.paused = false;
    }
  }

  /* 게스트가 스킬 버튼을 눌렀다 — 판정은 방장이 한다 */
  function remoteCast(b, slot, opts) {
    if (!V || !V.remote || !b || !b.isPlayer) return false;
    if (!slotUnlocked(b, slot)) return false;
    const d = (opts && opts.dir) ? { x: +opts.dir.x.toFixed(2), y: +opts.dir.y.toFixed(2) } : null;
    /* 👊 평타도 방장이 판정한다 (#8929) — 내 화면에서도 한 번 치고, 판정은 방장 몫 */
    if (slot === 'basic' && d) { b.aim = { x: d.x, y: d.y }; b.forcedAimT = .2; }
    vsNetSend('vsi', { k: vsMyKey(), c: slot, d: d, ax: d ? d.x : undefined, ay: d ? d.y : undefined,
      ds: (opts && typeof opts.dist === 'number') ? Math.round(opts.dist) : undefined });
    return slot !== 'basic';      /* 평타는 내 화면에서도 그린다 (연출·소리) */
  }

  /* ---- 게스트 카드 UI ---- */
  function guestCards(p) {
    if (!V) return;
    V.paused = true;
    releaseStick();
    V.me.vs.cards = (p.c || []).map(function (c) { return c; });
    V.me.vs.guestLv = p.lv || 1;
    renderGuestCards(p.c || []);
    const box = $('vs-cards');
    if (box) box.classList.remove('hidden');
    V.cardOpenAt = performance.now();
    SFX.play('buff');
  }

  function renderGuestCards(cards) {
    const list = $('vs-card-list');
    if (!list) return;
    list.innerHTML = cards.map(function (c, i) {
      return '<button class="vc-card' + (c.tag === '해금' ? ' unlock' : '') + '" type="button" data-i="' + i + '">' +
        '<span class="vc-ico">' + (c.ico || '✦') + '</span>' +
        '<span class="vc-tx"><b>' + c.name + (c.tag ? '<em>' + c.tag + '</em>' : '') + '</b>' +
        '<span>' + c.desc + '</span></span>' +
        '<span class="vc-lv">' + (c.tag === '해금' ? 'NEW' : ((c.lv | 0) + 1) + '/' + c.max) + '</span>' +
        '</button>';
    }).join('');
    list.querySelectorAll('.vc-card').forEach(function (el) {
      bindCardTap(el, function () {
        if (!V || !V.me || !V.me.vs.cards) return;
        const i = +el.getAttribute('data-i');
        chooseCard(i);
      });
    });
    const sub = $('vs-card-sub');
    if (sub) sub.textContent = 'Lv.' + (V.me.vs.guestLv || 1) + ' — 강화를 하나 골라라 (전원이 고르면 다시 시작)';
  }

  /* 게스트 — 방장이 «다 같이 재개» 를 알렸다 (#8550)
     내 카드가 아직 떠 있어도 닫는다 — 방장이 이미 내 몫을 골라 줬을 수 있다 (안 닫으면 혼자 영원히 멈춘다 · #9001) */
  function coopResume() {
    if (!V) return;
    if (V.me && V.me.vs && V.me.vs.cards) V.me.vs.cards = null;
    V.paused = false;
    closeCards();
  }

  /* ============================================================
     🧪 TEST MODE (#9442)
     ------------------------------------------------------------
     스테이지 선택 화면 위 코드칸에 «test» 를 넣으면 켜진다 (화면은 67-test.js).
     전투 중 작은 🧪 TEST 패널에서 이 다섯 가지를 시험한다.
       · 대미지 배율 — 엔진이 쓰는 atkMul 위에 «테스트 배율» 만 얹는다
       · 체력 — 현재/최대 지정 · 전체 회복 · 무적급
       · 웨이브 — +1 · 원하는 웨이브로 이동
       · 레벨업 — 경험치를 채워 3택 카드를 띄운다
       · 코인 무한 — 999,999 유지
     테스트 값은 이 판에만 쓰인다. 새 판을 시작하면 대미지 배율은 다시 얹고,
     체력·웨이브·코인은 새 판 값으로 돌아간다.
     ============================================================ */
  const TEST = { on: false, dmgMul: 1, dmgApplied: 1, coinInf: false };
  const TEST_COIN = 999999;
  const TEST_HP_GOD = 99999;

  function testOn() { return TEST.on; }
  function testSet(on) {
    TEST.on = !!on;
    if (!TEST.on) TEST.coinInf = false;
    return TEST.on;
  }
  function testBall() { return V ? (V.me || V.party[0]) : null; }

  /* 대미지 배율 — 상점·카드로 오른 공격력은 그대로 두고 «테스트 배율» 만 갈아 끼운다 */
  function testApplyDmg() {
    const b = testBall();
    if (!b || !b.vs) return TEST.dmgMul;
    if (TEST.dmgApplied !== TEST.dmgMul) {
      b.atkMul = b.atkMul * (TEST.dmgMul / TEST.dmgApplied);
      TEST.dmgApplied = TEST.dmgMul;
    }
    return TEST.dmgMul;
  }
  function testSetDmg(mul) {
    const m = clamp(+mul || 1, .1, 1000);
    TEST.dmgMul = m;
    testApplyDmg();
    updateHud();
    return TEST.dmgMul;
  }

  /* 체력 — 지금 값만 바꾼다 (판이 끝나면 새 판 체력으로 돌아간다) */
  function testSetHp(hp, max) {
    const b = testBall();
    if (!b || !b.vs) return null;
    if (max != null) b.maxHp = clamp(Math.round(+max) || 1, 1, 9999999);
    if (hp != null) b.hp = clamp(Math.round(+hp) || 1, 1, b.maxHp);
    if (b.hp > b.maxHp) b.hp = b.maxHp;
    updateHud();
    return { hp: Math.round(b.hp), maxHp: Math.round(b.maxHp) };
  }
  function testHeal() {
    const b = testBall();
    if (!b || !b.vs) return null;
    b.hp = b.maxHp;
    updateHud();
    return { hp: Math.round(b.hp), maxHp: Math.round(b.maxHp) };
  }
  function testGodHp() { return testSetHp(TEST_HP_GOD, TEST_HP_GOD); }

  /* 지금 화면의 적을 모두 걷어낸다 — 웨이브를 건너뛸 때 */
  function testClearFoes() {
    if (!V) return 0;
    const B = V.B, n = V.foes.length;
    for (const f of V.foes) {
      f.dead = true; f.hp = 0; f.koT = 99;
      const i = B.balls.indexOf(f);
      if (i >= 0) B.balls.splice(i, 1);
    }
    V.foes.length = 0;
    V.boss = null; V.finalBoss = null; V.pendBossKind = null;
    /* 🏛 30웨이브 탑 페이즈도 같이 걷힌다 — 다시 30웨이브를 시험할 수 있게 (#11281) */
    V.dio = null;
    return n;
  }
  /* 🧪 검증용 — 지금 페이즈의 DIO 군단을 한 번에 쓰러뜨린다 (남은 수 계산은 그대로) */
  function testDioArmy() {
    if (!V || !V.dio) return 0;
    const d = V.dio, B = V.B;
    let n = 0;
    for (const f of V.foes) {
      if (f.dead || !f.dioMin || f.dioPh !== d.ph) continue;
      f.dead = true; f.hp = 0; f.koT = 0;
      n++;
      V.kills++;
      addFx(B, { t: 'poof', x: f.x, y: f.y, r: f.r * 2, life: .3, dur: .3, color: '#c9a6ff' });
    }
    (d.q || []).forEach(function (g) { g.n = 0; });
    d.spawned = d.tot | 0;
    d.killed = d.tot | 0;
    updateHud();
    return n;
  }
  /* 그 웨이브로 바로 이동 — 그 웨이브의 엘리트·보스도 함께 부른다 (보스 웨이브는 보스 단독, #9707) */
  function testWave(n) {
    if (!V || V.over) return 0;
    n = clamp(Math.round(+n) || 1, 1, FINAL_WAVE);
    testClearFoes();
    V.wave = n;
    V.clearT = 0; V.spawnAcc = 0; V.waveSpawned = 0; V.waveTotal = waveTotal(n);
    V.skipCd = CFG.skipSec;
    UI.banner('🧪 WAVE ' + n + ' — 테스트 점프', 1100);
    SFX.play('select');
    const bk = waveBossKind(n);
    if (bk) {
      /* #9707 — 보스 웨이브는 보스 한 마리만 */
      const p = spawnPos();
      spawnAt(bk, p.x, p.y);
      V.waveSpawned = 1;
      updateHud();
      return V.wave;
    }
    spawnEliteLineup(n);
    spawnBatch(2 + Math.min(8, n));
    updateHud();
    return V.wave;
  }
  function testNextWave() { return testWave(V ? V.wave + 1 : 1); }

  /* 레벨업 — 경험치를 채우고 3택 카드를 띄운다 */
  function testLevelUp() {
    if (!V || V.over) return 0;
    const b = testBall();
    if (!b || !b.vs || b.dead) return 0;
    b.vs.xp = 0;
    b.vs.lv = (b.vs.lv | 0) + 1;
    b.vs.need = xpNeed(b.vs.lv);
    b.vs.queue = (b.vs.queue | 0) + 1;
    if (!V.remote && !(VN.on && VN.host) && !V.paused) openCards();
    updateHud();
    return b.vs.lv;
  }

  /* 코인 무한 — 켜면 매 프레임 999,999 로 채운다 */
  function testCoinInf(on) {
    TEST.coinInf = (on === undefined) ? !TEST.coinInf : !!on;
    const b = testBall();
    if (b && b.vs && TEST.coinInf) b.vs.coin = TEST_COIN;
    updateHud();
    return TEST.coinInf;
  }

  function testState() {
    const b = testBall();
    return {
      on: TEST.on, dmgMul: TEST.dmgMul, dmgApplied: TEST.dmgApplied, coinInf: TEST.coinInf,
      hp: b ? Math.round(b.hp) : 0, maxHp: b ? Math.round(b.maxHp) : 0,
      atkMul: b ? +(+b.atkMul).toFixed(3) : 0,
      wave: V ? V.wave : 0, lv: (b && b.vs) ? b.vs.lv : 0,
      coin: (b && b.vs) ? (b.vs.coin | 0) : 0,
      paused: V ? !!V.paused : false, cards: !!(b && b.vs && b.vs.cards)
    };
  }

  /* ============================================================
     🔨 스피드왜건 4타 «망치 내려찍기» 연출을 손님 화면에도 (#10629)
     ------------------------------------------------------------
     판정은 방장이 한다. 방장이 그린 망치만 손님에게 «같은 자리» 로 옮겨 그린다.
     (모자·빔처럼 vsPack 스냅샷에 몇 개만 실어 보낸다 — 무겁지 않다)
     ============================================================ */
  let HM_UID = 0;
  function noteHammer(B, x, y, ang, r, stuck, b) {
    if (!V || V.remote || !B) return;
    if (!V.hm) V.hm = [];
    V.hm.push({
      id: ++HM_UID, x: x, y: y, ang: ang, r: r, t: B.t, stuck: stuck ? 1 : 0,
      /* k — 이 망치를 내려찍은 사람. 손님은 «자기 것» 은 이미 제 화면에서 그렸으니 건너뛴다 */
      k: (b && b.vs && b.vs.key) ? b.vs.key : null
    });
    if (V.hm.length > 8) V.hm.shift();
  }

  /* ============================================================
     API
     ============================================================ */
  return {
    start: function () { return startSurvive(); },
    stop: stop,
    tick: tick,
    updateHud: updateHud,
    drawWorld: drawWorld,
    drawEntities: drawEntities,
    /* 🎬 30웨이브 DIO 도망 컷신 막 (#11436) — 50-render 가 세계 위에 한 번 그린다 */
    drawCine: drawDioEscapeCine,
    /* 🎬 지금 도망 컷신 중인가 — 미니맵·가장자리 표시를 물리기 위해 (#11436) */
    inCine: function () { return !!(V && V.dio && V.dio.cut); },
    onKill: onKill,
    /* 🎁 상자 결과 (온라인 손님) — 방장이 보낸 목록을 같은 팝업으로 보여 준다 */
    vsOnBox: function (p) {
      if (!V || !p || !Array.isArray(p.c)) return;
      const got = p.c.map(function (g) { return { ico: g.i || '🎁', name: g.n || '', desc: g.d || '', tag: '', lv: g.l | 0, max: g.m | 0 }; });
      V.chestOpen = { n: got.length, list: got, at: performance.now() };
      renderChest(got);
    },
    /* ⚸🔥☠ 속성 적중 — 30-engine.dealDamage 가 부른다 (#11509) */
    onHit: elemOnHit,
    /* 🎁 상자 팝업 닫기 — 화면을 누르거나 시간이 지나면 */
    closeChest: closeChest,
    /* 🧪 검증용 — 아이템·상자·속성 */
    testItem: function (kind) {
      const p = V && (V.me || V.party[0]);
      if (!p) return null;
      const it = dropItem(p.x + 12, p.y, kind || 'bomb', 60);
      return it ? it.kind : null;
    },
    testItemKind: rollItemKind,
    relicCfg: function () { return { tokenDrop: RELIC.tokenDrop, tokenElite: RELIC.tokenElite, tokenBoss: RELIC.tokenBoss }; },
    testTakeItem: function (kind) {
      const p = V && (V.me || V.party[0]);
      if (!p) return null;
      takeItem({ x: p.x, y: p.y, kind: kind || 'bomb', t: 0, life: 60 }, p);
      return true;
    },
    testChest: function () {
      const p = V && (V.me || V.party[0]);
      if (!p) return null;
      dropChest(p.x + 24, p.y);
      return !!(V && V.chest);
    },
    testOpenChest: function () {
      const p = V && (V.me || V.party[0]);
      if (!p || !V.chest) return null;
      return openChest(p);
    },
    elemState: function () {
      if (!V) return null;
      const p = V.me || V.party[0];
      const out = { el: p && p.vs.el ? Object.assign({}, p.vs.el) : null, spPow: p && p.vs ? +(p.vs.spPow || 0).toFixed(2) : null, foes: [] };
      for (const f of V.foes) {
        if (!f.elem && !(f.zapT > 0)) continue;
        out.foes.push({
          id: f.id, kind: f.kind,
          fire: f.elem && f.elem.fire ? +f.elem.fire.t.toFixed(2) : 0,
          poison: f.elem && f.elem.poison ? +f.elem.poison.t.toFixed(2) : 0,
          stack: f.elem && f.elem.poison ? (f.elem.poison.stack | 0) : 0,
          zapT: +(f.zapT || 0).toFixed(2), hp: Math.round(f.hp)
        });
        if (out.foes.length >= 40) break;
      }
      out.zaps = (V.zaps || []).length;
      return out;
    },
    chestState: function () {
      if (!V) return null;
      return {
        chest: V.chest ? { x: Math.round(V.chest.x), y: Math.round(V.chest.y), life: Math.round(V.chest.life) } : null,
        open: V.chestOpen ? { n: V.chestOpen.n, list: V.chestOpen.list.map(function (g) { return g.ico + g.name; }) } : null,
        anim: V.chestAnim ? V.chestAnim.phase : null,
        paused: !!V.paused,
        box: (function () { const el = document.getElementById('vs-chest'); return el ? !el.classList.contains('hidden') : null; })(),
        opening: (function () { const el = document.getElementById('vs-chest'); return el ? el.classList.contains('opening') : null; })(),
        opened: (function () { const el = document.getElementById('vs-chest'); return el ? el.classList.contains('opened') : null; })()
      };
    },
    itemState: function () { return V ? V.items.map(function (it) { return { k: it.kind, x: Math.round(it.x), y: Math.round(it.y), life: Math.round(it.life) }; }) : null; },
    foeStep: vsFoeControl,
    allyThink: vsAllyThink,
    blockCast: blockCast,
    tuneCd: tuneCd,
    syncSetup: syncSetup,
    /* 🗺 스테이지 (#10825) — 로비의 «지금 스테이지» 카드 · «스테이지 바꾸기» */
    stage: function () { return VS_STAGE.info(); },
    setStage: function (no) { return VS_STAGE.pick(no); },
    openStages: function (cb, chooseOnly) {
      if (!VS_STAGE_UI.openStages) { if (typeof cb === 'function') cb(); return false; }
      VS_STAGE_UI.openStages(cb, chooseOnly);
      return true;
    },
    playableIds: playableIds,
    startCoopHost: startCoopHost,
    startCoopGuest: startCoopGuest,
    coopResume: coopResume,
    coopPeerLeft: coopPeerLeft,
    levelRound: function () { return V && V.lp ? { on: true, wait: Object.keys(V.lp.wait) } : null; },
    vsPack: vsPack,
    vsApply: vsApply,
    noteHammer: noteHammer,
    vsOnInput: vsOnInput,
    vsOnPick: vsOnPick,
    vsOnBuy: vsOnBuy,
    remoteCast: remoteCast,
    /* 🪙 코인 상점 (#9288) */
    openShop: openShop,
    closeShop: closeShop,
    toggleShop: toggleShop,
    buy: function (k) { shopTap(k); return V && V.me ? (V.me.vs.coin | 0) : 0; },
    shopList: function () { return SHOP.map(function (x) { return { k: x.k, nm: x.nm, max: x.max }; }); },
    shopCost: function (k) {
      const b = V && (V.me || V.party[0]);
      const it = SHOP.find(function (x) { return x.k === k; });
      return (b && it) ? shopCost(b, it) : null;
    },
    /* 🧪 TEST MODE (#9442) — 화면은 67-test.js 가 맡는다 */
    testOn: testOn,
    testSet: testSet,
    testSetDmg: testSetDmg,
    testSetHp: testSetHp,
    testHeal: testHeal,
    testGodHp: testGodHp,
    testWave: testWave,
    testNextWave: testNextWave,
    /* #9721 — «다음 웨이브» 건너뛰기 */
    skipWave: skipWave,
    canSkipWave: canSkipWave,
    testLevelUp: testLevelUp,
    testCoinInf: testCoinInf,
    testState: testState,
    /* 🏺 유물 · 토큰 · 포탈 (#11604 · #11522) — 포탈 UI 와 검증이 부른다 */
    token: tokenNow,
    addToken: function (n) { return addToken(n | 0, null, null, true); },
    spendToken: spendToken,
    loadTokens: loadTokens,
    relicDraw: relicDraw,
    relicRunList: relicRunList,
    /* 🧪 검증용 — «신성» 을 한 번 뽑은 것과 같은 상태 만들기 */
    testDivine: function () { return divineGrant(); },
    /* 🧪 검증용 — 유물 하나를 «뽑은 것처럼» 바로 받기 (사용자 테스트 코드용) */
    testRelic: function (id) {
      const A = relicApi();
      const r = A && A.get(id);
      if (!r || !V) return null;
      return grantRelic(r);
    },
    relicDash: relicDash,
    relicAwaken: relicAwaken,
    relicSummon: relicSummon,
    relicCreature: relicCreature,
    charmNear: function (n) {
      const p = V && (V.me || V.party[0]);
      return p ? charmNear(p, n == null ? 620 * GS.S : n) : 0;
    },
    /* 🌀 포탈 — 검증용(10웨이브를 건너뛰고 바로 열기) + 유물의 방 연결 (#11728) */
    openPortal: function () { return V ? openPortalGate(V.B, null) : null; },
    enterPortal: enterPortal,
    leavePortal: leavePortal,
    enterRelicRoom: function () { return enterRelicRoom(); },
    exitRelicRoom: exitRelicRoom,
    roomState: function () {
      if (!V) return null;
      const st = V.room === 'relic' ? relicRoomStations(V.B.bounds) : [];
      return {
        room: V.room, inRoom: V.room === 'relic', t: +(V.portalRoomT || 0).toFixed(2),
        bounds: V.B && V.B.bounds ? { x: Math.round(V.B.bounds.x), y: Math.round(V.B.bounds.y), w: Math.round(V.B.bounds.w), h: Math.round(V.B.bounds.h) } : null,
        cam: V.B && V.B.cam ? { x: Math.round(V.B.cam.x), y: Math.round(V.B.cam.y), z: +(V.B.camZ || 1).toFixed(2) } : null,
        stations: st.map(function (s) { return { id: s.id, x: Math.round(s.x), y: Math.round(s.y), r: Math.round(s.r), nm: s.nm }; }),
        me: (function () { const p = V.me || V.party[0]; return p ? { x: Math.round(p.x), y: Math.round(p.y) } : null; })(),
        panel: !!(typeof PORTAL_UI !== 'undefined' && PORTAL_UI && PORTAL_UI.isOpen && PORTAL_UI.isOpen()),
        wave: V.wave, paused: !!V.paused, portalDone: !!V.portalDone, portalOpen: !!V.portalOpen
      };
    },
    /* 🧪 검증용 — 방 안에서 플레이어를 지정한 자리로 옮긴다 */
    roomWarp: function (x, y) {
      const p = V && (V.me || V.party[0]);
      if (!p || V.room !== 'relic') return false;
      const bx = V.B.bounds;
      p.x = clamp(+x, bx.x + p.r, bx.x + bx.w - p.r);
      p.y = clamp(+y, bx.y + p.r, bx.y + bx.h - p.r);
      p.vx = 0; p.vy = 0;
      return true;
    },
    roomStation: function (id) {
      if (!V || V.room !== 'relic') return null;
      return relicRoomStations(V.B.bounds).find(function (s) { return s.id === id; }) || null;
    },
    portalState: function () {
      if (!V || !V.portal) return { room: V ? V.room : null, done: V ? !!V.portalDone : false, open: V ? !!V.portalOpen : false, paused: V ? !!V.paused : false };
      return { x: Math.round(V.portal.x), y: Math.round(V.portal.y), r: Math.round(V.portal.r),
        t: +V.portal.t.toFixed(2), open: !!V.portalOpen, done: !!V.portalDone, paused: !!V.paused, room: V.room };
    },
    relicState: function () {
      const p = V && (V.me || V.party[0]);
      if (!p || !p.vs) return null;
      return {
        token: p.vs.token | 0, coin: p.vs.coin | 0,
        relic: Object.assign({}, p.vs.relic), open: Object.assign({}, p.vs.relicOpen),
        fx: Object.assign({}, p.vs.relicFx),
        atkMul: +p.atkMul.toFixed(2), maxHp: Math.round(p.maxHp), cdBasic: +p.vs.cdMul.basic.toFixed(3),
        reach: +p.vs.reach.toFixed(2), vamp: +(p.vs.vamp || 0).toFixed(2),
        awk: Math.round(p.awk), awkT: +p.awkT.toFixed(1), awkPct: Math.round(p.awk / AWK.max * 100),
        dashCd: +(p.vs.dashCd || 0).toFixed(2), starUsed: !!p.vs.starUsed,
        ajaT: +(p.vs.ajaT || 0).toFixed(1), ajaUsed: !!p.vs.ajaUsed,
        keepApplied: Object.assign({}, V.keepApplied || {}),
        summonN: V.party.filter(function (b) { return b.vsSummon; }).length,
        charmed: V.foes.filter(function (f) { return f.vsCharm && !f.dead; }).length,
        paused: !!V.paused
      };
    },
    /* 🏛 30웨이브 DIO 탑 페이즈 (#11281 · #11294) — 검증용 */
    testDioArmy: testDioArmy,
    dioState: function () {
      const d = V && V.dio;
      if (!d) return null;
      const b = d.b || {};
      return {
        ph: d.ph, dz: Math.round(d.dz || 0), rise: +(d.rise || 0).toFixed(2), desc: +(d.desc || 0).toFixed(2),
        esc: +(d.esc || 0).toFixed(2), tot: d.tot | 0, spawned: d.spawned | 0, killed: d.killed | 0,
        left: dioLeft(), act: d.act ? d.act.k : null, actT: d.act ? +(d.act.t || 0).toFixed(2) : 0,
        /* 🎬 도망 컷신 (#11436) — 검증용 */
        cut: d.cut ? 1 : 0, cutT: +(d.cutT || 0).toFixed(2), dir: d.dir | 0,
        dashed: d.dashed ? 1 : 0, bdz: Math.round((b.dz || 0)), camZ: +((GS.cam && GS.cam.z) || 0).toFixed(2),
        guard: !!(b.dioGuard), hp: Math.round(b.hp || 0), maxHp: Math.round(b.maxHp || 0),
        x: Math.round(b.x || 0), y: Math.round(b.y || 0), r: Math.round(b.r || 0),
        foes: foeCount(), waveSpawned: V.waveSpawned, waveTotal: V.waveTotal,
        cd: d.cd ? Object.assign({}, d.cd) : null
      };
    },
    testCoinMax: TEST_COIN,
    /* 👊 내 평타 버튼 (#8929) — 60-ui 의 bindAimButton 이 부른다 */
    holdStart: holdStart,
    holdAim: holdAim,
    holdEnd: holdEnd,
    holdDir: holdDir,
    holdOn: function () { return MB.on; },
    /* ⚔️ 특수 능력 버튼 (#9842 · #9855 · #10108) — 60-ui 가 부른다 */
    specialCast: specialCast,
    specialDown: specialDown,
    specialMove: specialMove,
    specialUp: specialUp,
    specialAim: specialAimState,
    /* ☄️ 타커스 도약 검증 훅 (#10606) — 나는 중인지 · 높이 · 지금 자리 */
    leapState: function () {
      const b = V && (V.me || V.party[0]);
      if (!b) return null;
      const spec = spOf(b.char.id);
      return {
        kind: spec.kind, leap: !!b.leap, z: Math.round(b.leapZ || 0),
        sc: +(b.leapSc || 0).toFixed(2), x: Math.round(b.x), y: Math.round(b.y),
        invuln: +(b.invulnT || 0).toFixed(2), cd: +(b.cd.vsp || 0).toFixed(2),
        range: Math.round(leapRange(b, spec)), r: Math.round((spec.r || 0) * GS.S)
      };
    },
    specialAiming: function () { return !!SPAIM.on; },
    specialInfo: function (id) {
      /* #10813 — 선택 화면(로비의 캐릭터 설명)에서도 부를 수 있다. 전투(V)가 아직
         없을 때 체페리(tornado)의 게이지를 읽다 터지지 않게 p 를 확인한다. */
      const p = V && (V.me || V.party[0]);
      const spec = spOf(id || (p && p.char.id) || '');
      let gauge = null;
      if (spec.kind === 'tornado' && p) { try { gauge = spGauge(p); } catch (e) { gauge = null; } }
      return { nm: spec.nm, short: spec.short, ico: spec.ico, cd: spec.cd, kind: spec.kind, gauge: gauge };
    },
    guestCards: guestCards,
    coopDbg: function () { return { got: VN.got || 0, lastK: VN.lastK || null, keys: VN.keys.slice(), on: VN.on, host: VN.host }; },
    coopOn: function () { return VN.on; },
    coopHost: function () { return VN.host; },
    coopMatch: function () { return VN.matchNo | 0; },
    coopNextMatch: function () { VN.matchNo = (VN.matchNo | 0) + 1; return VN.matchNo; },
    coopLeave: function () { VN.on = false; VN.host = false; VN.keys = []; },
    isOn: function () { return !!V; },
    hudClass: function (on) {
      try { UI.el.hud.classList.toggle('vs', !!on); } catch (e) {}
    },
    slotUnlocked: slotUnlocked,
    /* ✦ 스킬 자동 토글 (#9001) */
    skillAuto: function () { return skillAuto; },
    setSkillAuto: setSkillAuto,
    syncSkillToggle: syncSkillToggle,
    partyN: function () { return (V && V.party && V.party.length) || SETUP.n || 1; },
    cfg: CFG,
    foes: FOES,
    /* --- 내부 --- */
    _V: function () { return V; },
    _setup: SETUP,
    setCount: function (n) {
      SETUP.n = clamp(n | 0, 1, 4);
      if (SETUP.allies.length > SETUP.n - 1) SETUP.allies.length = SETUP.n - 1;
      syncSetup();
      return SETUP.n;
    },
    _pickCard: chooseCard,
    _choose: function (i) { chooseCard(i); },
    _openCards: openCards,
    _applyCard: function (b, c) { applyCard(b, c); },
    _cardPool: function (b) { return cardPool(b); },
    _spawn: function (kind, n) {
      if (!V) return 0;
      let k = 0;
      for (let i = 0; i < (n || 1); i++) { const p = spawnPos(); spawnAt(kind || pickKind(), p.x, p.y); k++; }
      return k;
    },
    /* 🎥 검증용 — 적이 나올 자리(화면 테두리 바깥)가 지금 카메라 배율을 따르는지 (#10956) */
    _spawnPos: function () { return V ? spawnPos() : null; },
    _addXp: function (n) {
      if (!V) return;
      for (const p of V.party) {
        p.vs.xp += n;
        while (p.vs.xp >= p.vs.need) {
          p.vs.xp -= p.vs.need; p.vs.lv++; p.vs.need = xpNeed(p.vs.lv); p.vs.queue++;
          if (!p.vs.human && !p.vs.remote) autoCard(p);
        }
      }
      const h = V.party[0];
      if (h && !h.dead && h.vs.queue > 0 && !V.paused && !V.over && !(VN.on && VN.host)) openCards();
    },
    _hurtPlayer: function (n) {
      if (!V || !V.party[0]) return;
      const p = V.party[0];
      if (p.dead) return;
      p.invulnT = 0;
      p.hp -= (n || 10);
      p.hitFlash = .2;
      if (p.hp <= 0) { p.hp = 0; killBall(V.B, p, null); }
      else if (V.B.nums.length < 16) V.B.nums.push({ x: p.x, y: p.y - p.r - 12, vx: 0, vy: -46, life: .6, max: .6, text: '-' + (n || 10), color: '#ff9a9a', size: 14 });
    },
    _state: function () {
      if (!V) return null;
      const p = V.party[0];
      return {
        wave: V.wave, t: +V.B.t.toFixed(2), kills: V.kills,
        /* #9288 — 웨이브 진행(다 잡아야 다음)·남은 적·코인·상점 */
        waveTotal: V.waveTotal, waveSpawned: V.waveSpawned,
        remain: Math.max(0, V.waveTotal - V.waveSpawned) + V.foes.filter(function (f) { return !f.dead; }).length,
        clearT: +V.clearT.toFixed(2),
        shop: p && p.vs ? Object.assign({}, p.vs.shop) : null,
        coin: p && p.vs ? (p.vs.coin | 0) : 0,
        token: p && p.vs ? (p.vs.token | 0) : 0,
        portal: V.portal ? { x: Math.round(V.portal.x), y: Math.round(V.portal.y), done: !!V.portalDone, open: !!V.portalOpen } : null,
        skillAuto: skillAuto, auto: !!GS.auto,
        /* 🦇 캐릭터 스킬·각성이 없는 모드 (#9130) — 검증용 */
        noSkill: !!(V.party[0] && V.party[0].vs && V.party[0].vs.noSkill),
        casts: { auto: V.stat.auto | 0, awk: V.stat.awk | 0 },
        world: V.B.bounds ? { k: V.B.bounds.k || 1, ww: V.B.bounds.ww || 0, wh: V.B.bounds.wh || 0,
          x: V.B.bounds.x, y: V.B.bounds.y, w: Math.round(V.B.bounds.w), h: Math.round(V.B.bounds.h) } : null,
        party: V.party.map(function (b) {
          return {
            id: b.char.id, name: b.char.name, ally: !!b.vsAlly, dead: !!b.dead,
            hp: Math.round(b.hp), maxHp: Math.round(b.maxHp), lv: b.vs.lv,
            xp: Math.floor(b.vs.xp), need: b.vs.need, queue: b.vs.queue,
            unlock: Object.assign({}, b.vs.unlock), up: Object.assign({}, b.vs.up),
            awk: Math.round(b.awk), awkT: +b.awkT.toFixed(1)
          };
        }),
        foes: V.foes.filter(function (f) { return !f.dead; }).length,
        gems: V.gems.length, items: V.items.length,        paused: V.paused, over: V.over, best: V.best,
        test: testState(),
        cards: p && p.vs.cards ? p.vs.cards.map(function (c) { return { k: c.k, name: c.name }; }) : null,
        boss: V.boss && !V.boss.dead ? Math.round(V.boss.hp) : 0,
        /* 🏛 30웨이브 DIO 탑 페이즈 (#11281) */
        dio: V.dio ? { ph: V.dio.ph, left: dioLeft(), tot: V.dio.tot | 0, act: V.dio.act ? V.dio.act.k : null,
          dz: Math.round(V.dio.b && V.dio.b.dz || 0), guard: !!(V.dio.b && V.dio.b.dioGuard) } : null
      };
    }
  };
})();

/* ============================================================
   선택 화면 · 시작 연결
   ============================================================ */
(function () {
  'use strict';

  function ready() {
    if (typeof UI === 'undefined' || !UI || !UI.el) return false;
    return true;
  }

  function hook() {
    if (!ready()) return;

    /* 대전 방식 버튼 5번째 — 🦇 뱀서류 */
    const row = document.getElementById('mode-row');
    if (row && !row.querySelector('.mode-btn[data-mode="survive"]')) {
      const btn = document.createElement('button');
      btn.className = 'mode-btn vs';
      btn.setAttribute('data-mode', 'survive');
      btn.innerHTML = '<b>🦇 뱀서류</b><span>1~4인 · 끝없는 시생인 웨이브</span>';
      row.appendChild(btn);
      btn.addEventListener('click', function () { SFX.play('ui'); UI.setMode('survive'); });
    }

    /* 인원 선택 */
    const cnt = document.getElementById('vss-count');
    if (cnt) {
      cnt.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.preventDefault();
          SFX.play('ui');
          VSURV.setCount(+b.dataset.n);
        });
      });
    }

    /* setMode — 대전 방식을 바꾸면 뱀서류 인원·동료 칸을 다시 맞춘다
       (시작 버튼 글자는 #10673 부터 늘 «배틀 시작» — 모드는 팝업에서 고른다) */
    const _setMode = UI.setMode.bind(UI);
    UI.setMode = function (m) {
      _setMode(m);
      try { VSURV.syncSetup(); } catch (e) {}
    };

    /* ============================================================
       🦇 스테이지 선택 (#9347) — 1부만 열려 있고 2~6부는 잠금
       시작(준비 완료)을 누르면 이 화면이 먼저 뜨고, 1부를 고르면 그 스테이지로 들어간다.
       ============================================================ */
    const STAGES = VS_STAGE.list;
    let stageCb = null, stageChoose = false;
    function renderStages() {
      const grid = document.getElementById('st-grid');
      if (!grid) return;
      grid.innerHTML = STAGES.map(function (st) {
        /* #10854 — 부 로고를 카드 위에 작게 (빌드가 PART_LOGO 로 심는다) */
        var logo = (typeof PART_LOGO !== 'undefined' && PART_LOGO && PART_LOGO[st.no])
          ? '<img class="stk-logo" alt="" aria-hidden="true" src="' + PART_LOGO[st.no] + '">' : '';
        return '<button type="button" class="st-card ' + (st.open ? 'open' : 'lock') + '" data-no="' + st.no + '">' +
          logo +
          '<span class="st-no">STAGE ' + st.no + ' · ' + st.part + '</span>' +
          '<span class="st-nm">' + st.nm + '</span>' +
          '<span class="st-en">' + st.en + '</span>' +
          '<span class="st-tag">' + (st.open ? st.tag : '🔒 ' + st.tag) + '</span>' +
          (st.open ? '' : '<span class="st-lock">🔒</span>') +
          '</button>';
      }).join('');
      [...grid.querySelectorAll('.st-card')].forEach(function (el) {
        el.addEventListener('click', function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          const no = +el.dataset.no | 0;
          const st = STAGES.filter(function (x) { return x.no === no; })[0];
          if (!st) return;
          if (!st.open) {
            SFX.play('ui');
            UI.banner('🔒 ' + st.part + ' 스테이지 — 준비중입니다', 1200);
            return;
          }
          SFX.play('select');
          VS_STAGE.pick(st.no);
          if (stageChoose) {                 /* 고르기만 — 전투는 PLAY 버튼이 시작한다 */
            const cb = stageCb;
            stageCb = null; stageChoose = false;
            closeStages(false);
            if (cb) { try { cb(st.no); } catch (e) {} }
            return;
          }
          closeStages(true);
        });
      });
    }
    function openStages(cb, chooseOnly) {
      const box = document.getElementById('vs-stages');
      if (!box) { if (cb) cb(); return; }
      stageCb = cb || null;
      stageChoose = !!chooseOnly;
      renderStages();
      box.classList.remove('hidden');
      SFX.play('ui');
    }
    VS_STAGE_UI.openStages = openStages;
    function closeStages(run) {
      const box = document.getElementById('vs-stages');
      if (box) box.classList.add('hidden');
      const cb = stageCb;
      stageCb = null; stageChoose = false;
      if (run && cb) { try { cb(); } catch (e) {} }
    }
    const stClose = document.getElementById('st-close');
    if (stClose && !stClose.__vsHooked) {
      stClose.__vsHooked = true;
      stClose.addEventListener('click', function (ev) {
        ev.preventDefault();
        SFX.play('ui');
        closeStages(false);
      });
    }

    /* 시작 — 뱀서류는 룰렛도 상대도 없다
       #9477 — 뱀서류를 고르면 ① 전용 캐릭터·인원 선택 화면이 먼저 열리고,
       거기서 «시작» 을 누르면 ② 스테이지 선택 → ③ 1부 전투로 간다.
       (#10673 — «배틀 시작» 을 누르면 뜨는 모드 선택 팝업에서 뱀서류를 고르면
        곧바로 이 갈래로 들어온다 · 69-modepick.js)
       (다시 하기 · 검증 훅은 stageSkip 으로 바로 들어간다) */
    const _startBattle = UI.startBattle.bind(UI);
    UI.startBattle = function (opts) {
      if (GS.mode === 'survive') {
        if (UI._starting) return;
        if (opts && opts.stageSkip) return _startBattle({ skipRoll: true, mapId: 'normal' });
        if (typeof VSPICK !== 'undefined' && VSPICK && VSPICK.open) {
          VSPICK.open(function () {
            openStages(function () { _startBattle({ skipRoll: true, mapId: 'normal' }); });
          });
          return;
        }
        openStages(function () { _startBattle({ skipRoll: true, mapId: 'normal' }); });
        return;
      }
      return _startBattle(opts);
    };

    const _begin = UI._beginBattle.bind(UI);
    UI._beginBattle = function (mapId, opts) {
      /* 뱀서류 전용 선택 화면이 떠 있으면 전투로 들어갈 때 닫는다 (#9477) */
      try { if (typeof VSPICK !== 'undefined' && VSPICK && VSPICK.isOn()) VSPICK.close(); } catch (e) {}
      if (GS.mode !== 'survive') {
        /* 다른 모드로 넘어갈 때 뱀서류 HUD·판이 남아 있으면 같이 걷어낸다 (#9001) */
        try { if (VSURV.isOn()) VSURV.stop(); } catch (e) {}
        const vh = document.getElementById('vs-hud'); if (vh) vh.classList.add('hidden');
        const vp = document.getElementById('vs-party'); if (vp) vp.classList.add('hidden');
        return _begin(mapId, opts);
      }
      /* ---- 뱀서류 시작 ---- */
      const ui = UI;
      GS.mapId = 'normal';
      GS.auto = false;
      INPUT.guard = false;
      AIM.active = false; AIM.dir = null; AIM.pid = null; AIM.slot = null;
      try { if (typeof TITLE !== 'undefined') TITLE.hide(); } catch (e) {}
      ui.el.select.classList.remove('active');
      ui.el.select.style.display = 'none';
      ui.el.result.classList.add('hidden');
      ui.el.hud.classList.remove('hidden');
      ui.el.hud.classList.add('vs');
      ui.pauseDetailVideos();
      try { stopAllCharVoices(); } catch (e) {}
      GS.S = worldScale(GS.W, GS.H);
      if (VSURV.isOn()) VSURV.stop();
      const B = VSURV.start();
      GS.B = B;
      GS.screen = 'battle';
      buildArenaBg();
      ui.setupHud();
      try { HUDLAYOUT.apply(); } catch (e) {}
      SFX.unlock();
      SFX.play('ui');
      document.getElementById('vs-hud').classList.remove('hidden');
      VSURV.updateHud();
      return B;
    };

    /* 결과 화면 버튼 */    const again = document.getElementById('vr-again');
    if (again) again.addEventListener('click', function () {
      SFX.play('ui');
      document.getElementById('vs-result').classList.add('hidden');
      UI.startBattle({ skipRoll: true, mapId: 'normal', stageSkip: true });
    });
    const exit = document.getElementById('vr-exit');
    if (exit) exit.addEventListener('click', function () {
      SFX.play('ui');
      document.getElementById('vs-result').classList.add('hidden');
      UI.toSelect();
    });

    /* 나가기 — 상태 정리 */
    const _toSelect = UI.toSelect.bind(UI);
    UI.toSelect = function () {
      try { closeStages(false); } catch (e) {}
      try { if (VSURV.isOn()) VSURV.stop(); } catch (e) {}
      try { if (typeof TITLE !== 'undefined' && TITLE.on) TITLE.hide(); } catch (e) {}
      try { UI.el.hud.classList.remove('vs'); } catch (e) {}
      return _toSelect();
    };

    /* 각성 버튼 — 잠겨 있으면 알려 준다 */
    const spEl = document.getElementById('act-sp');
    if (spEl && !spEl.__vsHooked) {
      spEl.__vsHooked = true;
      spEl.addEventListener('pointerdown', function (ev) {
        if (GS.mode !== 'survive' || !GS.B || !VSURV.isOn()) return;
        const p = GS.B.player;
        if (p && p.vs && !p.vs.unlock.awk) {
          ev.stopImmediatePropagation();
          ev.preventDefault();
          spEl.classList.add('nope');
          setTimeout(function () { spEl.classList.remove('nope'); }, 220);
          if (GS.B.nums.length < 18) GS.B.nums.push({ x: p.x, y: p.y - p.r - 14, vx: 0, vy: -52, life: .8, max: .8, text: '각성 잠김 — 레벨업으로 해금', color: '#cbb8de', size: 11 });
          SFX.play('ui');
        }
      }, true);
    }

    /* 🪙 코인 칩 · 상점 (#9288) */
    const coinChip = document.getElementById('vs-coin-chip');
    if (coinChip && !coinChip.__vsHooked) {
      coinChip.__vsHooked = true;
      const tap = function (ev) { ev.preventDefault(); ev.stopPropagation(); VSURV.toggleShop(); };
      coinChip.addEventListener('click', tap);
    }
    const shopClose = document.getElementById('vs-shop-close');
    if (shopClose && !shopClose.__vsHooked) {
      shopClose.__vsHooked = true;
      shopClose.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); VSURV.closeShop(); SFX.play('ui'); });
    }

    /* #9721 — «다음 웨이브» 건너뛰기 칩 */
    const skipEl = document.getElementById('vs-skip');
    if (skipEl && !skipEl.__vsHooked) {
      skipEl.__vsHooked = true;
      skipEl.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        if (VSURV.skipWave()) SFX.play('ui');
      });
    }

    /* 🌀 유물의 방 — 위쪽 «11웨이브로 돌아가기» 칩 (#11728) */
    const roomExit = document.getElementById('vs-room-exit');
    if (roomExit && !roomExit.__vsHooked) {
      roomExit.__vsHooked = true;
      roomExit.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        const st = VSURV.roomState();
        if (!st || st.room !== 'relic') return;
        if (VSURV.coopOn && VSURV.coopOn() && !VSURV.coopHost()) {
          try { UI.banner('🌀 온라인 협동에서는 방장이 나간다', 1300); } catch (e) {}
          return;
        }
        VSURV.exitRelicRoom();
        SFX.play('select');
      });
    }

    /* ✦ 스킬자동 토글 (#9001) — HUD 칩을 누르면 켜고 끈다 */
    const ska = document.getElementById('vs-ska');    if (ska && !ska.__vsHooked) {
      ska.__vsHooked = true;
      ska.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        SFX.play('ui');
        if (GS.auto) {
          /* AUTO(관전) 중에는 모두 자동 — 먼저 AUTO 를 끄라고 알린다 */
          UI.banner('AUTO(관전) 중 — 먼저 AUTO 를 끄세요', 1000);
          return;
        }
        VSURV.setSkillAuto(!VSURV.skillAuto());
      });
    }
    try { VSURV.syncSkillToggle(); } catch (e) {}

    /* step — 뱀서류 업데이트 */
    const _step = UI.step.bind(UI);
    UI.step = function (ts) {
      if (GS.screen === 'battle' && GS.B && GS.mode === 'survive' && VSURV.isOn()) {
        const dt = Math.min(.05, Math.max(0, (ts - GS.lastT) / 1000)) || .016;
        GS.lastT = ts;
        if (GS.freeze) { render(); return; }
        try {
          VSURV.tick(dt);
          this.updateHud();
          VSURV.updateHud();
        } catch (e) {
          GS.vsErr = (GS.vsErr | 0) + 1;
          GS.lastVsErr = String((e && e.message) || e);
        }
        render();
        return;
      }
      return _step(ts);
    };

    /* ---------- 온라인 협동 (2~4인) ---------- */
    function mountBattle() {
      const ui = UI;
      try { if (typeof TITLE !== 'undefined') TITLE.hide(); } catch (e) {}
      try { if (typeof NETUI !== 'undefined') NETUI.hideScreens(); } catch (e) {}
      ui.el.select.classList.remove('active');
      ui.el.select.style.display = 'none';
      ui.el.result.classList.add('hidden');
      ui.el.hud.classList.remove('hidden');
      ui.el.hud.classList.add('vs');
      ui.pauseDetailVideos();
      try { stopAllCharVoices(); } catch (e) {}
      GS.S = worldScale(GS.W, GS.H);
      GS.screen = 'battle';
      buildArenaBg();
      ui.setupHud();
      try { HUDLAYOUT.apply(); } catch (e) {}
      document.getElementById('vs-hud').classList.remove('hidden');
      VSURV.updateHud();
    }

    function coopPartyList() {
      const my = netMyKey();
      const out = [{ key: my, char: NET.room.myChar || GS.playerId || 'jonathan', name: NET.name || '나' }];
      try {
        const st = NET.ch && NET.ch.presenceState ? (NET.ch.presenceState() || {}) : {};
        Object.keys(st).forEach(function (k) {
          if (k === my) return;
          (st[k] || []).forEach(function (p) {
            if (out.length >= 4) return;
            const id = p.char || NET.room.oppChar;
            if (!id || (typeof isUnlocked === 'function' && !isUnlocked(id))) return;
            if (out.some(function (o) { return o.key === k; })) return;
            out.push({ key: k, char: id, name: p.name || '친구' });
          });
        });
      } catch (e) {}
      return out.slice(0, 4);
    }

    function ensureVsChannel() {
      const ch = (typeof NET !== 'undefined' && NET) ? NET.ch : null;
      if (!ch || ch.__vsHooked) return;
      ch.__vsHooked = true;
      ch.on('broadcast', { event: 'vsstart' }, function (m) {
        const p = m && m.payload;
        if (!p || !p.party || !p.party.length) return;
        if (NET.role === 'host') return;               /* 방장은 이미 시작했다 */
        /* 같은 매치의 재전송은 무시 (놓친 게스트를 위한 재방송) */
        if (VSURV.coopOn() && (p.n | 0) === VSURV.coopMatch()) return;
        GS.mode = 'survive';
        const B = VSURV.startCoopGuest(p.party, netMyKey(), p.n);
        if (!B) return;
        GS.B = B;
        mountBattle();
        VSURV.updateHud();
      });
      ch.on('broadcast', { event: 'vsresume' }, function () { VSURV.coopResume(); });
      ch.on('broadcast', { event: 'vss' }, function (m) { if (m && m.payload) VSURV.vsApply(m.payload); });
      ch.on('broadcast', { event: 'vsi' }, function (m) { if (m && m.payload) VSURV.vsOnInput(m.payload); });
      ch.on('broadcast', { event: 'vspick' }, function (m) { if (m && m.payload) VSURV.vsOnPick(m.payload); });
      ch.on('broadcast', { event: 'vsbuy' }, function (m) { if (m && m.payload) VSURV.vsOnBuy(m.payload); });
      ch.on('broadcast', { event: 'vscards' }, function (m) {
        const p = m && m.payload;
        if (!p || p.k !== netMyKey()) return;
        VSURV.guestCards(p);
      });
      /* 🎁 보물 상자 결과 (#11512) — 방장이 뽑은 능력 목록을 손님 화면에도 같은 팝업으로 */
      ch.on('broadcast', { event: 'vsbox' }, function (m) {
        const p = m && m.payload;
        if (!p) return;
        VSURV.vsOnBox(p);
      });
    }

    function startCoop() {
      if (typeof NET === 'undefined' || !NET.ch) return alertCoop('먼저 방을 만들어 주세요');
      ensureVsChannel();
      if (NET.role !== 'host') return alertCoop('방장만 시작할 수 있습니다');
      /* 지금 방에 있는 사람 전원(1~4인)이 캐릭터를 고르고 준비 완료해야 시작 (#8500 · #8537) */
      const list = (typeof netMembers === 'function') ? netMembers() : [];
      const party = list.slice(0, 4).map(function (m) { return { key: m.key, char: m.char, name: m.name }; });
      if (!party.length) return alertCoop('캐릭터를 골라 주세요');
      const noChar = party.filter(function (p) { return !p.char; });
      if (noChar.length) return alertCoop('모두 캐릭터를 골라야 합니다 — ' + noChar.map(function (p) { return p.name; }).join(', '));
      const notReady = list.slice(0, 4).filter(function (m) { return !m.ready; });
      if (notReady.length) return alertCoop('전원 «준비 완료» 해야 시작합니다 — 대기: ' + notReady.map(function (m) { return m.name; }).join(', '));
      const n = VSURV.coopNextMatch();
      const pack = { party: party, n: n, mode: 'coop' };
      netSend('vsstart', pack);
      /* 방송이 유실돼도 마지막 한 명이 갱신되지 않게 — 같은 매치 번호로 두 번 더 */
      setTimeout(function () { if (VSURV.coopMatch() === n) netSend('vsstart', pack); }, 700);
      setTimeout(function () { if (VSURV.coopMatch() === n) netSend('vsstart', pack); }, 1500);
      GS.mode = 'survive';
      GS.playerId = party[0].char;
      const B = VSURV.startCoopHost(party, n);
      if (!B) return;
      GS.B = B;
      mountBattle();
      VSURV.updateHud();
      const msg = document.getElementById('vs-coop-msg');
      if (msg) msg.textContent = party.length + '인 협동이 시작되었습니다 — ' + party.map(function (p) { return p.name; }).join(', ');
    }

    function alertCoop(t) {
      const msg = document.getElementById('vs-coop-msg');
      if (msg) msg.textContent = t;
      SFX.play('ui');
    }

    const coopBtn = document.getElementById('vs-coop-go');
    if (coopBtn) {
      coopBtn.addEventListener('click', function (e) {
        e.preventDefault();
        /* 방장만 시작할 수 있다 — 아니면 스테이지 화면을 띄우기 전에 알린다 */
        if (typeof NET !== 'undefined' && NET && NET.role !== 'host') { alertCoop('방장만 시작할 수 있습니다'); return; }
        /* 방장도 스테이지를 고르고 들어간다 — 1부를 고르면 모두 함께 1부로 (#9347) */
        openStages(function () { startCoop(); });
      });
    }
    /* 방에 들어오면 협동 채널 이벤트를 붙인다 (버튼 상태·모드는 NETUI 가 그린다) */
    setInterval(function () {
      if (typeof NET === 'undefined' || !NET || !NET.ch || !NET.room || !NET.room.joined) return;
      ensureVsChannel();
    }, 900);

    /* 검증 훅 */
    if (window.__game) {
      window.__game.vs = function () { return VSURV._state(); };
      window.__game.vsStart = function (n) {
        if (n) VSURV.setCount(n);
        GS.mode = 'survive';
        /* 검증 훅은 스테이지 선택을 건너뛴다 (#9347 은 화면 흐름에서만) */
        UI.startBattle({ skipRoll: true, mapId: 'normal', stageSkip: true });
        return VSURV._state();
      };
      window.__game.vsCount = function (n) { return VSURV.setCount(n); };
      window.__game.vsSpawn = function (kind, n) { return VSURV._spawn(kind, n); };
      window.__game.vsXp = function (n) { VSURV._addXp(n); return VSURV._state(); };
      window.__game.vsCard = function (i) { VSURV._choose(i); return VSURV._state(); };
      window.__game.vsHurt = function (n) { VSURV._hurtPlayer(n); return VSURV._state(); };
      window.__game.vsCardsOpen = function () {
        const V = VSURV._V();
        return !!(V && V.party[0].vs.cards);
      };
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(hook, 0); });
  else setTimeout(hook, 0);
})();
