# 죠죠의 기묘한 모험 1부 · 공 싸움 ONLINE 🥊

죠죠 1부 12인 공 싸움 게임(+친구와 실시간 1:1 온라인 대전)입니다.

- **바로 플레이:** https://kimdoyoon0928-png.github.io/jojo-ball-battle-online/
- 게임 본체는 저장소 루트의 **`index.html` 한 파일**입니다. 캐릭터 그림, 컷인, 주먹, 음성까지 전부 이 파일 안에 base64로 들어 있어서 인터넷이 없어도 열립니다.
- **`index.html`은 자동으로 만들어지는 결과물입니다. 직접 고치지 마세요.** 소스(`src/`)를 고친 뒤 아래 빌드 명령을 다시 돌리면 됩니다.

---

## 1. 폴더 구조

```
jojo-ball-battle-online/
├── index.html              ← 빌드 결과물 (GitHub Pages가 이 파일을 서비스)
├── .nojekyll               ← GitHub Pages가 파일을 그대로 올리게 하는 표시
├── README.md               ← 이 문서
└── src/                    ← 원본 소스 (여기를 고친다)
    ├── build_online.py     ← 빌드 스크립트
    ├── core/               ← 게임 공통부
    │   ├── index.html      ← HTML 틀 ({{CSS}} {{AVATARS}} {{MANGA}} {{JS}} 자리가 비어 있음)
    │   ├── style.css       ← 오프라인 화면 색·레이아웃
    │   ├── 10-data.js      ← ⭐ 캐릭터 12명, 기술, 대사, 해금, 연습 더미
    │   ├── 20-audio.js     ← 효과음·음성 재생
    │   ├── 30-engine.js    ← 전투 물리·판정·기술 동작·궁극기 연출
    │   ├── 40-ai.js        ← 상대 AI
    │   ├── 50-render.js    ← 화면 그리기(이펙트, 캐릭터, 컷인)
    │   └── 60-ui.js        ← 캐릭터 선택·HUD·결과 화면
    ├── online/             ← 온라인 대전 전용부
    │   ├── 70-online.js    ← Supabase 로그인·방·실시간 동기화
    │   ├── 80-online-ui.js ← 로그인/로비/방 화면 조작
    │   ├── online.css      ← 온라인 화면 스타일
    │   ├── screens.html    ← 로그인·로비·방·대기 화면 마크업
    │   └── select-bar.html ← 캐릭터 선택 화면 위의 "온라인 대전" 버튼
    └── assets/             ← 그림·음성 원본
        ├── avatars.json    ← 캐릭터 원형 초상 12개 (id → data URI webp)
        ├── cutin-jonathan.png, cutin-zeppeli.png   ← 궁극기 만화 컷인
        ├── p1_heart.jpg, p2_heat.jpg, p3_beat.jpg  ← 컷인 3단 패널
        ├── ref_fists/      ← 줌 펀치용 주먹(일반/파문, 죠죠·체페리)
        └── vo/             ← 실제 애니 음성 (s1, s2, ult)
```

## 2. 빌드 방법

Python 3만 있으면 됩니다. 설치할 패키지는 없습니다.

```bash
# 저장소 루트에서
python3 src/build_online.py

# 또는 src 폴더 안에서
cd src && python3 build_online.py
```

성공하면 이렇게 나옵니다:

```
wrote index.html 1618039 bytes
supabase cdn script: True
online parts: ['70-online.js', '80-online-ui.js']
```

어느 위치에서 실행하든 **저장소 루트의 `index.html`** 이 다시 만들어집니다.
빌드 스크립트는 `src/core/` → `src/online/` → `src/assets/` 순서로 읽어서 HTML 한 장으로 합칩니다.

## 3. 어디를 고치면 뭐가 바뀌나

| 하고 싶은 것 | 고칠 파일 |
|---|---|
| 캐릭터 능력치·기술·대사·궁극기 | `src/core/10-data.js` |
| 기술이 실제로 어떻게 날아가고 맞는지 | `src/core/30-engine.js` |
| 이펙트·캐릭터 그림·컷인 연출 | `src/core/50-render.js` |
| 캐릭터 선택 화면, HUD, 결과 화면 | `src/core/60-ui.js` |
| 색·여백·글자 크기 | `src/core/style.css`, `src/online/online.css` |
| 로그인·방 만들기·실시간 동기화 | `src/online/70-online.js`, `src/online/80-online-ui.js` |
| 캐릭터 그림·음성 교체 | `src/assets/` (아래 5번) |

## 4. 캐릭터 고치기

`src/core/10-data.js`의 `CHARS` 배열에 캐릭터 12명이 들어 있습니다. 디오는 이렇게 생겼습니다:

```js
{
  id:'dio', name:'디오 브란도', short:'디오', en:'DIO BRANDO', title:'냉혹한 흡혈귀',
  role:'균형', quote:'인간은 한계가 있다!',
  lines:{ intro:'…', s1:'기화냉동법!', s2:'공열안자경!', guard:'빈약! 빈약!', … },  // 대사
  color:'#b259ff', color2:'#4a1470',          // 캐릭터 색(카드·이펙트)
  r:29, mass:1.08, hp:440, atk:1.08, taken:0.92, spd:1.02,   // 반지름·무게·체력·공격·피해감소·속도
  stats:{'체력':4,'파워':5,'스피드':4,'기술':5},              // 정보창 별점
  skills:[
    {k:'S1', ico:'❄', name:'기화냉동법', cd:6, desc:'…설명…'},
    {k:'S2', ico:'👁', name:'공열안자경', cd:5.2, desc:'…설명…'}
  ],
  ult:{ ico:'✧', name:'무다무다 러시 · 비트다운', cd:16, desc:'…',
        cry:'WRYYYY! 무다무다무다!!', hits:12, hitDmg:6, finDmg:36, style:'punch' }
}
```

- **수치만 바꾸고 싶을 때:** `hp`, `atk`, `spd`, 기술의 `cd`(쿨타임), 궁극기 `hits`/`hitDmg`/`finDmg`를 고치면 됩니다. 기술이 실제로 내는 피해량은 `30-engine.js` 안에 있으니, "설명은 그대로인데 너무 약하다" 싶으면 그쪽 숫자를 보세요.
- **기술 이름·설명 바꾸기:** `skills[].name`, `skills[].desc`, `ult.name`, `ult.desc`만 고치면 선택 화면과 정보창에 바로 반영됩니다.
- **새 캐릭터 추가하기:**
  1. `CHARS`에 위와 같은 모양으로 항목 하나 추가 (id는 영문 소문자, 중복 금지)
  2. `src/assets/avatars.json`에 같은 `id` 키로 원형 초상(data URI, webp/png) 추가
  3. 기술 동작을 새로 만들려면 `30-engine.js`에 그 기술 처리를 추가 (기존 캐릭터 기술을 복사해서 고치는 게 제일 빠릅니다)
  4. 빌드
- **해금(자물쇠):** `10-data.js` 맨 아래 `UNLOCKED_IDS = ['jonathan', 'zeppeli', 'dio'];` — 지금은 이 3명만 선택할 수 있고 나머지는 🔒 잠김입니다. 전원 해금하려면 12명 id를 모두 넣으세요.

## 5. 그림·음성 교체

| 파일 | 쓰이는 곳 |
|---|---|
| `assets/avatars.json` | 캐릭터 선택 카드·HUD·결과 화면의 원형 초상. `{"dio": "data:image/webp;base64,…"}` 형태 |
| `assets/cutin-jonathan.png`, `cutin-zeppeli.png` | 죠나단·체페리 궁극기의 만화 컷인 |
| `assets/p1_heart.jpg`, `p2_heat.jpg`, `p3_beat.jpg` | 컷인에서 화면을 덮는 3단 패널(하트·히트·비트) |
| `assets/ref_fists/*.png` | 체페리 줌 펀치 등에 쓰는 위에서 본 주먹 |
| `assets/vo/vo_s1.m4a`, `vo_s2.m4a`, `vo_ult.m4a` | 실제 애니 음성(스칼렛 오버드라이브·PLUCK·선라이트 옐로우 오버드라이브) |

파일을 같은 이름으로 바꿔치기하면 빌드할 때 자동으로 HTML 안에 다시 심깁니다. 파일 이름을 바꿨다면 `src/build_online.py`의 해당 부분(예: `('s1', 'vo_s1.m4a')`)도 같이 고쳐 주세요.

> 음성은 저작권이 있는 실제 애니 원본입니다. 저장소를 공개로 둘 때는 이 점을 염두에 두세요.

## 6. 온라인 대전 (Supabase)

로그인과 실시간 대전은 Supabase를 씁니다. 접속 정보는 `src/online/70-online.js` 맨 위에 있습니다:

```js
const SUPABASE_URL = 'https://btgsoqirklllwpkcbzht.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_…';
```

- 이 값이 비어 있으면 **오프라인 모드는 그대로 동작**하고, 온라인 화면에만 "설정이 비어 있습니다" 안내가 뜹니다.
- 다른 Supabase 프로젝트로 바꾸면 **기존 계정·전적은 따라가지 않습니다.** 특별한 이유가 없으면 그대로 두세요.
- Supabase 라이브러리는 CDN(`cdn.jsdelivr.net`)에서 불러옵니다. 즉 온라인 대전만 인터넷이 필요하고, 오프라인 대전은 인터넷 없이도 됩니다.

## 7. 둘이 같이 작업할 때

1. 작업 시작 전에 항상 최신 받기: `git pull`
2. 각자 다른 파일을 고치면 충돌이 거의 없습니다. 같은 파일을 고쳤다면 `src/` 쪽 내용을 합치세요.
3. **`index.html`에서 충돌이 나면 고민하지 말고 그냥 버리세요.** (`git checkout --theirs index.html` 또는 `git checkout --ours index.html`) 소스를 합친 뒤 다시 빌드하면 올바른 `index.html`이 나옵니다.
4. 커밋에는 `src/` 변경과 다시 빌드한 `index.html`을 **둘 다** 넣습니다. `index.html`만 올리면 다음 사람이 빌드할 때 되돌아갑니다.
5. `main`에 올리면 GitHub Pages가 1~2분 안에 자동 반영합니다: https://kimdoyoon0928-png.github.io/jojo-ball-battle-online/

## 8. 빌드 확인

```bash
python3 src/build_online.py
```

- `index.html` 크기가 1.6MB 근처인지 확인
- 폰 크기(412×915) 브라우저에서 열어 콘솔 오류가 0인지 확인
- 캐릭터 선택 → 오프라인 시작 → 기술 한 번씩 → 결과 화면까지 눌러 보기
