# 죠죠의 기묘한 모험 · 공 싸움 1부 ~ 6부 🥊

부(Part)를 골라서 노는 통합 페이지입니다.

- **바로 플레이:** https://kimdoyoon0928-png.github.io/jojo-ball-battle-online/
- **`index.html` = 1~6부 선택 허브**, **`part1.html` = 1부 최신판**(죠나단 · 체페리 · DIO 3인 + 온라인 1:1 대전),
  **`part345.html` = 3 · 4 · 5부**(죠타로 / DIO / 죠스케 / 죠르노, 직접 조작 지원).
- 세 파일 모두 그림·음성이 HTML 안에 base64로 들어 있어서, 한 번 열어 두면 인터넷이 없어도 게임은 돌아갑니다.
  (온라인 대전만 인터넷이 필요합니다.)

| 주소 | 무엇 |
|---|---|
| `/` (= `index.html`) | 1~6부 선택 허브. 1부·3부·4부·5부 카드를 누르면 게임이 열립니다 |
| `#part1` `#part3` `#part4` `#part5` | 허브 주소 뒤에 붙이면 그 부가 바로 열립니다 |
| `/part1.html` | 1부 게임 단독 실행 (`?hub=1` 을 붙이면 화면 오른쪽 위에 `← 1~6부` 버튼이 생깁니다) |
| `/part345.html` | 3·4·5부 게임 단독 실행 (`?part=3` / `?part=4` / `?part=5`, 없으면 4인 전부) |
| `/jojo-all-parts.html` | 예전에 공유된 주소. 허브로 자동 이동합니다 (뒤에 `#part3` 이 붙어 있으면 그 부가 열립니다) |

---

## 1. 폴더 구조

```
jojo-ball-battle-online/
├── index.html              ← 1~6부 허브 (작은 파일, 직접 고쳐도 됨)
├── part1.html              ← 1부 빌드 결과물 (자동 생성 · 직접 고치지 말 것)
├── part345.html            ← 3·4·5부 게임 (형이 만든 게임 + 부별 로스터/수동 조작 패치)
├── jojo-all-parts.html     ← 옛 주소 → 허브로 보내는 안내 페이지
├── .nojekyll               ← GitHub Pages가 파일을 그대로 올리게 하는 표시
├── README.md               ← 이 문서
└── src/                    ← 1부 원본 소스 (여기를 고친다)
    ├── build_online.py     ← 1부 빌드 스크립트 (→ part1.html)
    ├── hub/                ← 허브·3·4·5부 패치를 만든 스크립트 (참고용)
    │   ├── make_hub.py         ← 1~6부 허브(index.html) 생성
    │   └── make_part345.py     ← 3·4·5부 게임에 부별 로스터·수동 조작을 넣는 패치
    ├── core/               ← 1부 게임 공통부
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

1부는 Python 3만 있으면 됩니다. 설치할 패키지는 없습니다.

```bash
# 저장소 루트에서
python3 src/build_online.py

# 또는 src 폴더 안에서
cd src && python3 build_online.py
```

성공하면 이렇게 나옵니다:

```
wrote part1.html 1619559 bytes
supabase cdn script: True
online parts: ['70-online.js', '80-online-ui.js']
```

- 빌드 스크립트는 **`part1.html` 만** 다시 만듭니다. 1~6부 허브(`index.html`)는 건드리지 않습니다.
- 허브(`index.html`)는 18KB짜리 손으로 고치는 파일입니다. 카드 문구·부 이름을 바꾸고 싶으면 직접 고치세요.
- `part345.html` 은 형이 만든 3·4·5부 게임에 아래 두 가지를 넣은 파일입니다.
  1. 부별 로스터 — `?part=3|4|5` 로 열면 그 부 캐릭터만 왼쪽·오른쪽 칸에 나옵니다 (`PART_CHARS`)
  2. 수동 조작 — 조이스틱 + 스킬/필살기/기본 공격 버튼, 시작하면 수동이 기본값 (`?part=` 없이 열면 4인 전부)

## 3. 3 · 4 · 5부 조작 (수동 / AUTO)

- 게임에 들어가면 **왼쪽 아래 동그란 스틱**이 이동, **오른쪽 아래 4개 버튼**이 공격입니다.
  - `러시` : 그 캐릭터의 러시 (죠타로 오라러쉬 · DIO 무다러쉬 · 죠스케 도라라라라 · 죠르노 무다러쉬)
  - `스킬` : 두 번째 기술 (스타핑거 · 시간정지 · 유리병 수복 · 감각 폭주 강펀치)
  - `필살기` : 죠타로 **스타 플래티나 더 월드**(HP 30 이하) · DIO **로드롤러**(HP 25 이하). 죠스케·죠르노는 필살기가 없어 버튼이 숨습니다.
  - `기본 공격` : 가까우면 주먹, 멀면 상대 쪽으로 짧게 파고듭니다 (0.55초 쿨)
- 아래쪽 `🎮 수동 · 캐릭터이름` 버튼을 누르면 **`🤖 AUTO`** 로 바뀌고 컴퓨터가 대신 싸웁니다. 다시 누르면 수동으로 돌아옵니다.
- 3·4·5부 로스터

| 부 | 캐릭터 | 시작 매치업 |
|---|---|---|
| 3부 스타더스트 크루세이더즈 | 죠타로 · DIO | 죠타로 vs DIO |
| 4부 다이아몬드는 부서지지 않는다 | 죠스케 · 죠타로 | 죠스케 vs 죠타로 |
| 5부 황금의 바람 | 죠르노 | 죠르노 vs 죠르노 (미러) |

## 4. 어디를 고치면 뭐가 바뀌나 (1부)

| 하고 싶은 것 | 고칠 파일 |
|---|---|
| 캐릭터 능력치·기술·대사·궁극기 | `src/core/10-data.js` |
| 기술이 실제로 어떻게 날아가고 맞는지 | `src/core/30-engine.js` |
| 이펙트·캐릭터 그림·컷인 연출 | `src/core/50-render.js` |
| 캐릭터 선택 화면, HUD, 결과 화면 | `src/core/60-ui.js` |
| 색·여백·글자 크기 | `src/core/style.css`, `src/online/online.css` |
| 로그인·방 만들기·실시간 동기화 | `src/online/70-online.js`, `src/online/80-online-ui.js` |
| 캐릭터 그림·음성 교체 | `src/assets/` (아래 6번) |

## 5. 캐릭터 고치기 (1부)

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

### 디오 브란도 — 나이프 3자루 · 공열안자경 차징
민준 님 커밋 `3592dd2`의 디오 변경을 `src/` 쪽으로 옮겨 담았습니다.

- **기본 공격 `나이프 투척`** (`BASIC_INFO.dio`): 나이프 3자루를 ±0.14rad 부채꼴로 던집니다. 던지는 프레임에 WRYYYYYY 음성이 바로 나고, 쿨 2.72초는 그 외침 길이입니다. 조준 가이드는 세 갈래 통로와 함께 덮이는 부채꼴을 그립니다.
- **S2 `공열안자경`** (`SKILLS.dio.s2` → `updateDioS2` → `dioS2Fire`): 누른 순간 "위요잉~" 차징이 시작되고, 음원의 "삐용!"(1.330초) 시각에 진한 빨간 레이저 두 줄기가 나갑니다. 음소거·디코딩 전이면 경과 시간(1.211초)으로 대신합니다. 레이저 경로(`B.beamFields`)에 닿은 적 탄환은 사라집니다.
- **S1 `기화냉동법`**: 눈 결정이 쏟아지고 1.1초짜리 냉기 결장(`B.iceFields`)이 남습니다. 결장 안에 들어온 적 탄환은 얼어붙어(frozen) 2.2초 뒤 깨집니다.
- **궁극기**: 잡은 뒤 첫 주먹이 들어가는 프레임에 러시 음원(`DIO_ULT_SYNC`)을 켭니다. 헛치면 소리가 나지 않습니다.
- 음성 재생은 `20-audio.js`의 `AUDIO_ENGINE`(decodeAudioData) + `makeVoice`를 씁니다. `DIOVOICE`가 디오 음원, `VOICE`는 기존 죠나단 음성입니다.
- 검증 훅: 콘솔에서 `__game.dioS2()`, `__game.fields()`, `__game.projs()`, `__game.dioVoice()`로 차징·레이저·결장·나이프 상태를 확인할 수 있습니다.

## 6. 그림·음성 교체 (1부)

| 파일 | 쓰이는 곳 |
|---|---|
| `assets/avatars.json` | 캐릭터 선택 카드·HUD·결과 화면의 원형 초상. `{"dio": "data:image/webp;base64,…"}` 형태 |
| `assets/cutin-jonathan.png`, `cutin-zeppeli.png` | 죠나단·체페리 궁극기의 만화 컷인 |
| `assets/p1_heart.jpg`, `p2_heat.jpg`, `p3_beat.jpg` | 컷인에서 화면을 덮는 3단 패널(하트·히트·비트) |
| `assets/ref_fists/*.png` | 체페리 줌 펀치 등에 쓰는 위에서 본 주먹 |
| `assets/vo/vo_s1.m4a`, `vo_s2.m4a`, `vo_ult.m4a` | 실제 애니 음성(스칼렛 오버드라이브·PLUCK·선라이트 옐로우 오버드라이브) |
| `assets/vo/dio_s1.m4a`, `dio_s2.m4a`, `dio_ult.m4a`, `dio_basic.m4a` | 디오 스킬 음성(기화냉동법·공열안자경·무다무다 러시·WRYYYYYY). 공열안자경 차징은 이 음원에 맞춰 발사 시각을 잡습니다 |

파일을 같은 이름으로 바꿔치기하면 빌드할 때 자동으로 HTML 안에 다시 심깁니다. 파일 이름을 바꿨다면 `src/build_online.py`의 해당 부분(예: `('s1', 'vo_s1.m4a')`)도 같이 고쳐 주세요.

> 음성은 저작권이 있는 실제 애니 원본입니다. 저장소를 공개로 둘 때는 이 점을 염두에 두세요.

## 7. 온라인 대전 (Supabase)

로그인과 실시간 대전은 Supabase를 씁니다. 접속 정보는 `src/online/70-online.js` 맨 위에 있습니다:

```js
const SUPABASE_URL = 'https://btgsoqirklllwpkcbzht.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_…';
```

- 이 값이 비어 있으면 **오프라인 모드는 그대로 동작**하고, 온라인 화면에만 "설정이 비어 있습니다" 안내가 뜹니다.
- 다른 Supabase 프로젝트로 바꾸면 **기존 계정·전적은 따라가지 않습니다.** 특별한 이유가 없으면 그대로 두세요.
- Supabase 라이브러리는 CDN(`cdn.jsdelivr.net`)에서 불러옵니다. 즉 온라인 대전만 인터넷이 필요하고, 오프라인 대전은 인터넷 없이도 됩니다.
- 허브에서는 1부를 `part1.html` 로 iframe에 띄웁니다. 로그인 정보(localStorage)는 같은 주소라서 허브·1부가 함께 씁니다.

## 8. 둘이 같이 작업할 때

1. 작업 시작 전에 항상 최신 받기: `git pull`
2. 각자 다른 파일을 고치면 충돌이 거의 없습니다. 같은 파일을 고쳤다면 `src/` 쪽 내용을 합치세요.
3. **`part1.html`에서 충돌이 나면 고민하지 말고 그냥 버리세요.** 소스를 합친 뒤 다시 빌드하면 올바른 `part1.html`이 나옵니다.
4. **`index.html`(허브)은 손으로 고치는 파일입니다.** 1부 빌드가 이 파일을 덮어쓰지 않으니, 허브 문구는 여기서 직접 바꾸면 됩니다.
5. 커밋에는 `src/` 변경과 다시 빌드한 `part1.html`을 **둘 다** 넣습니다. `part1.html`만 올리면 다음 사람이 빌드할 때 되돌아갑니다.
6. **`jojo-all-parts.html`은 옛 주소를 허브로 보내는 안내 페이지입니다.** 이 파일을 1~6부 통합본으로 통째로 덮어쓰지 마세요(허브가 두 개가 됩니다). 1부를 고치려면 `src/`를 고치고 빌드하고, 3·4·5부는 `part345.html`을 고칩니다.
7. `main`에 올리면 GitHub Pages가 1~2분 안에 자동 반영합니다: https://kimdoyoon0928-png.github.io/jojo-ball-battle-online/

## 9. 빌드 확인

```bash
python3 src/build_online.py
```

- `part1.html` 크기가 1.6MB 근처인지 확인
- 폰 크기(412×915) 브라우저에서 허브를 열어 콘솔 오류가 0인지 확인
- 허브 → 1부: 캐릭터 선택(3인 해금 / 9인 잠김) → 배틀 시작 → 기술 → `← 1~6부` 로 복귀
- 허브 → 3·4·5부: 그 부 캐릭터만 뜨는지, 스틱/버튼으로 조작되는지, `🤖 AUTO` 로 관전되는지
