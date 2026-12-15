#!/usr/bin/env python3
"""죠죠 공 싸움 — 메인 화면(index.html) 빌드 스크립트.

src/core/ · src/online/ · src/parts/ · src/assets/ 를 읽어서 저장소 루트의
index.html 한 파일로 합친다. 게임 코드·이미지·음성이 전부 HTML 안에 base64 로
들어가므로, 결과물은 인터넷 없이도 열리고 GitHub Pages 에 그대로 올라간다.

이 index.html 이 곧 메인 화면이다.
  - 1부(죠나단·체페리·디오 + 온라인 1:1)가 첫 화면이고,
  - 그 안의 부 선택 바(1·2·3·4·5·6부)에서 3·4·5부를 고르면 part345.html 이
    화면 전체에 덮여서 열린다.
(예전처럼 1~6부를 고르는 허브 화면은 없다. part1.html 은 index.html 로 보내는
안내 페이지로만 남겨 둔다.)

쓰는 법 (어느 쪽이든 결과는 같다):
    저장소 루트에서   python3 src/build_online.py
    src 폴더에서      python3 build_online.py

고칠 곳:
    캐릭터·기술·밸런스  →  src/core/10-data.js
    전투 엔진           →  src/core/30-engine.js
    화면 그리기         →  src/core/50-render.js
    화면·버튼·팝업      →  src/core/60-ui.js
    부 선택 바(1~6부)   →  src/core/65-parts.js · src/parts/
    뱀서류              →  src/core/66-survive.js
    🏺 유물 목록·보관    →  src/core/69b-relics.js (RELICS)
    🌀 포탈·룰렛·유물 탭 →  src/core/69c-portal.js (PORTAL_UI)
    뱀서류 캐릭터·인원 선택 →  src/core/68-vspick.js
    🧪 테스트 모드 화면  →  src/core/67-test.js
    온라인(로그인·대전)  →  src/online/70-online.js, src/online/80-online-ui.js
    색·레이아웃          →  src/core/style.css, src/online/online.css
    이미지·음성          →  src/assets/
"""
import json
import os
import re
import base64
import sys

SRC = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(SRC)
CORE = os.path.join(SRC, 'core')
ONLINE = os.path.join(SRC, 'online')
PARTS = os.path.join(SRC, 'parts')
ASSETS = os.path.join(SRC, 'assets')
DST = os.path.join(ROOT, 'index.html')
OLD_PART1 = os.path.join(ROOT, 'part1.html')

SHARED_JS = ['10-data.js', '20-audio.js', '21-mix.js', '30-engine.js', '40-ai.js', '50-render.js', '60-ui.js', '62-title-settings.js', '64-part345.js', '65-parts.js', '66-survive.js', '67-test.js', '68-vspick.js', '69-lobby.js', '69b-relics.js', '69c-portal.js']
ONLINE_JS = ['70-online.js', '80-online-ui.js']

# 예전에 공유된 part1.html 주소를 새 메인(index.html)으로 넘기는 안내 페이지
PART1_REDIRECT = """<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#150a1e">
<title>죠죠 공 싸움</title>
<link rel="canonical" href="./">
<meta http-equiv="refresh" content="0; url=./">
<script>
/* 예전 주소(part1.html)로 공유된 링크를 메인 화면(index.html)으로 넘긴다.
   ?hub=1 같은 옛 파라미터는 지우고, #part3 같은 부 지정은 그대로 살린다. */
(function(){
  var q = location.search.replace(/[?&]hub=1(?=&|$)/, '').replace(/^&/, '?').replace(/[?&]$/, '');
  var to = './' + q + (location.hash || '');
  try{ location.replace(to); }catch(e){ location.href = to; }
})();
</script>
<style>
html,body{margin:0;height:100%;background:#0a0510;color:#f6ecd8;
  font-family:'Pretendard','Apple SD Gothic Neo','Malgun Gothic',system-ui,sans-serif}
.box{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:24px}
.box b{color:#f2c230;font-size:15px}
.box a{color:#ffe380;font-size:13px;font-weight:800}
</style>
</head>
<body>
<div class="box">
  <b>죠죠 공 싸움으로 이동 중…</b>
  <a href="./">바로 가기</a>
</div>
</body>
</html>
"""


def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def need(p):
    if not os.path.exists(p):
        sys.exit('빌드에 필요한 파일이 없습니다: %s' % os.path.relpath(p, ROOT))
    return p


def data_uri(path, mime):
    with open(path, 'rb') as f:
        return 'data:%s;base64,%s' % (mime, base64.b64encode(f.read()).decode('ascii'))


def main():
    # ---- HTML 틀 / CSS ----
    html = read(need(os.path.join(CORE, 'index.html')))
    css = read(need(os.path.join(CORE, 'style.css'))) + '\n' + read(need(os.path.join(ONLINE, 'online.css')))

    # ---- 자산 (전부 HTML 안에 심는다) ----
    avatars = json.load(open(need(os.path.join(ASSETS, 'avatars.json')), encoding='utf-8'))
    av_js = 'const AVATARS = ' + json.dumps(avatars, ensure_ascii=False, separators=(',', ':')) + ';\n'

    manga = os.path.join(ASSETS, 'cutin-jonathan.png')
    manga_js = 'const MANGA_SRC = "%s";\n' % data_uri(manga, 'image/png') if os.path.exists(manga) else 'const MANGA_SRC = "";\n'

    zep = os.path.join(ASSETS, 'cutin-zeppeli.png')
    cutin_js = 'const CUTIN_SRC = "%s";\n' % data_uri(zep, 'image/png') if os.path.exists(zep) else 'const CUTIN_SRC = "";\n'

    vo = {}
    # s3 — 죠나단 3번(각성 전) 「선도 파문 오버 드라이브」. 사용자가 보낸 애니 영상에서 오디오만 땄다.
    # aws2 — 죠나단 각성 2번 「터콰이즈 블루 오버 드라이브」. 사용자가 보낸 수중 파문 영상에서
    #         「파문은 물속에서 쉽게 전해진다!」부터 파동 "퍼억!"까지(0 ~ 13.60초)만 담았다.
    #   awk  — ⚡ 각성 컷신 「죠조에게 바친다!」…「나의 의지를!」 (7.71초 · #5028)
    #   각성 스킬을 같은 판에서 두 번째로 쓰면 컷신이 없다 (#5648). 그때 긴 음원 대신
    #   기술 이름만 부르는 짧은 소리를 따로 뽑아 둔다 (#6117). 원본에서 외침 구간만 잘랐다.
    #   · aws1s — 「생명 자기(磁氣)에의 오버 드라이브!」 5.72~9.40초 (3.66초)
    #   · aws2s — 「터콰이즈 블루 오버 드라이브!」 7.06~10.60초 (3.54초)
    #   · ults  — 「선라이트 옐로우 오버 드라이브!」 10.58~13.80초 (3.22초)
    for key, fn in (('s1', 'vo_s1.m4a'), ('s2', 'vo_s2.m4a'), ('ult', 'vo_ult.m4a'), ('s3', 'jon_s3.m4a'),
                    ('aws2', 'jon_aw_s2.m4a'), ('m1', 'jon_m1.m4a'), ('awk', 'jon_awk_cut.m4a'),
                    ('aws1s', 'jon_aw_s1_short.m4a'), ('aws2s', 'jon_aw_s2_short.m4a'),
                    ('ults', 'jon_ult_short.m4a')):
        p = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p):
            vo[key] = data_uri(p, 'audio/mp4')
    vo_js = 'const VO_SRC = ' + json.dumps(vo, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 디오 브란도 스킬 음성 — s1 기화냉동법(각성 1번에서 쓴다) / s2 공열안자경 / ult 무다무다 러시 / basic WRYYYYYY
    #   aws1 — 각성 1번 「얼빠진 놈들!」 컷신 + 얼음 (9.27초)
    #   aws2 — 각성 2번 「시생인 소환」. 사용자가 보낸 네 클립(#4465)을 한 음원으로 이었다 (5.78초)
    #          「이 디오에게 복종해라!」→「그 친구의 이름은 괴인 두비」→「이봐, 왕첸」→「마음에 들었다, 어둠의 잭」
    #   m1   — 기본 공격 4타(마지막 강타). 사용자가 보낸 1초 클립(#4617)에서 목소리만 뗐다 (0.37초)
    #   s3   — 각성 전 3번 «무다무다 러시». 사용자가 보낸 1.95초 클립(#4647)의 소리 전체
    #   ── #6209 로 추가한 «짧은 한 벌» ──
    #   aws1s — 각성 1번 두 번째부터. dio_aw_s1(9.27초)에서 «얼었어!»(4.58~5.72) +
    #          «빈약해! 빈약해!»(6.96~8.78)만 남겨 이은 3.10초 (사이 0.05초 숨)
    #   aws2s — 각성 2번 두 번째 시전부터(#6745). dio_aw_s2(6.33초)에서
    #          「이 디오에게 복종해라!」와 0.55초 텀(0~2.68초)을 덜어 낸 2.68~6.33초
    #          구간 3.65초. 이름 부르는 대사(두비·왕첸·잭)는 그대로 남아 있다
    #          (모노 44.1kHz · -16 LUFS · AAC 112kbps · 앞 0.14초 숨 여백)
    dvo = {}
    for key, fn in (('s1', 'dio_s1.m4a'), ('s2', 'dio_s2.m4a'), ('ult', 'dio_ult.m4a'), ('basic', 'dio_basic.m4a'),
                    ('aws1', 'dio_aw_s1.m4a'), ('aws1s', 'dio_aw_s1_short.m4a'),
                    ('aws2', 'dio_aw_s2.m4a'), ('aws2s', 'dio_aw_s2_short.m4a'), ('m1', 'dio_m1_4.m4a'),
                    ('s3', 'dio_s3.m4a'), ('awk', 'dio_awk.m4a')):
        p = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p):
            dvo[key] = data_uri(p, 'audio/mp4')
    dvo_js = 'const DIO_SRC = ' + json.dumps(dvo, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 체페리 파문 커터 · 토네이도 · 3번(각성 전 선라이트) · 궁극기 — 실제 애니/게임 음성
    #   m1 — 기본 공격 4타(마지막 강타)에 쓰는 "받아라, 타커스!"
    #   aws2 — 각성 2번 「선도 웨이브 킥」 전체 클립(17.25초) 음성
    #
    # 각성 스킬 «두 번째 시전»(컷신을 건너뛰는 판)의 짧은 외침 세 개 — 기술 이름만 부른다 (#6190).
    # 원본 음원에서 외침 구간만 잘라 모노 44.1kHz · -16 LUFS · AAC 112kbps 로 맞췄다.
    #   aws1s — 「생명 에네르기의 오버 드라이브!」  원본 5.98~9.46초 (3.46초)
    #   aws2s — 「선도 웨이브 킥!」                원본 13.82~16.48초 (2.66초)
    #   ults  — 「선라이트 옐로우 오버 드라이브!」  원본 9.38~13.30초 (3.92초)
    # 1번째 시전(컷신 포함)은 예전처럼 원본 음원을 처음부터 끝까지 그대로 쓴다.
    zvo = {}
    for key, fn in (('s1', 'zep_s1.m4a'), ('s2', 'zep_s2.m4a'), ('s3', 'zep_s3.m4a'), ('ult', 'zep_ult.m4a'),
                    ('m1', 'zep_m1_4.m4a'), ('aws2', 'zep_aw_s2.m4a'), ('awk', 'zep_awk_cut.m4a'),
                    ('aws1s', 'zep_aw_s1_short.m4a'), ('aws2s', 'zep_aw_s2_short.m4a'),
                    ('ults', 'zep_ult_short.m4a')):
        p = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p):
            zvo[key] = data_uri(p, 'audio/mp4')
    zvo_js = 'const ZEP_SRC = ' + json.dumps(zvo, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 브루포드 스킬 음성 — 사용자가 보낸 영상에서 오디오만 뽑았다 (모노 AAC 44.1kHz 112kbps · −16 LUFS)
    #   s1 — 「네놈의 피를 가져가겠다!」 + 머리카락 «휙» (댄스 마카브르 헤어, 5.71초)
    bvo = {}
    for key, fn in (('s1', 'bru_s1.m4a'),):
        p = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p):
            bvo[key] = data_uri(p, 'audio/mp4')
    bvo_js = 'const BRU_SRC = ' + json.dumps(bvo, ensure_ascii=False, separators=(',', ':')) + ';\n'
    # 스피드왜건 1번 «톱니 모자» — 사용자가 보낸 애니 클립(8.20초)의 소리를 네 토막으로 잘랐다 (#5761)
    #   throw : 0.00~0.19초 — «읏!» 하며 모자를 던지는 소리 (앞 6ms 무음만 다듬음)
    #   wind  : 0.19~1.00초 — 모자가 눈 하늘을 가르며 날아가는 바람소리 (맞으면 그 자리에서 끊는다)
    #   tear  : 1.00~2.90초 — 적에게 붙어 톱니가 천을 뜯는 소리 (회전 1.9초와 같은 길이)
    #   line  : 5.44~7.40초 — «날이 뼈까지 들어간 소리!» (자막 5.4~7.4초와 같은 구간)
    swv = {}
    for key, fn in (('throw', 'sw_s1_throw.m4a'), ('wind', 'sw_s1_wind.m4a'),
                    ('tear', 'sw_s1_tear.m4a'), ('line', 'sw_s1_line.m4a')):
        p_ = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p_):
            swv[key] = data_uri(p_, 'audio/mp4')
    swvo_js = 'const SW_SRC = ' + json.dumps(swv, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 스피드왜건 3번 «오거 스트리트 소환» — 사용자가 보낸 클립(4.87초, #5991)을 «한 파일»로 (#6023).
    #   앞 0.02초 프라이밍 무음만 덜고 모노 44.1kHz · -16 LUFS · AAC 112kbps 로 맞춘 4.85초 통짜.
    #   토막으로 자르지 않으므로 소리가 중간에 끊기거나 다음 소리에 잘리지 않는다.
    #   화면 동작(타투 1.44 · 박치기 2.10 · 아마토 3.30 · 난타 첫 방 3.98)은 SW_S3.cue 가 이 소리 위에서 맞춘다.
    swsum = {}
    for key, fn in (('s3', 'sw_s3.m4a'),):
        p_ = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p_):
            swsum[key] = data_uri(p_, 'audio/mp4')
    swsum_js = 'const SW_SUMMON_SRC = ' + json.dumps(swsum, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 스피드왜건 2번 «재단 응급키트» 힐 소리 — 사용자가 보낸 mp3("2번스킬 힐은 이걸로", #5857).
    #   8.04초짜리지만 실제 소리는 0~1.6초뿐이라 거기까지만 남겼다(뒤 6.4초는 완전 무음).
    swh = {}
    for key, fn in (('heal', 'sw_s2_heal.m4a'),):
        p_ = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p_):
            swh[key] = data_uri(p_, 'audio/mp4')
    swh_js = 'const SW_HEAL_SRC = ' + json.dumps(swh, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 스피드왜건 ⚡ 각성 컷신(#6092) — 사용자가 보낸 클립 두 개의 소리를 «한 파일» 로 이었다.
    #   · 0.000~2.444 「석유왕이 된 스피드왜건」 (프로펠러 칸)
    #   · 2.444~5.059 「참 경사스러운 일이야」 (비행기 앞 스피드왜건 칸)
    #   두 클립 앞의 디지털 무음(40ms·30ms)만 덜고, 클립 1 의 끝 12ms 만 페이드해 이어
    #   이음매에 틈·타격음이 없다. −16 LUFS · 모노 AAC 44.1kHz 112kbps · 피크 −1.5 dBTP.
    swawk = {}
    p_swawk = os.path.join(ASSETS, 'vo', 'sw_awk.m4a')
    if os.path.exists(p_swawk):
        swawk['awk'] = data_uri(p_swawk, 'audio/mp4')
    swawk_js = 'const SW_AWK_VO = ' + json.dumps(swawk, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 두 번째 각성 «딩» (#6259) — 사용자가 보낸 효과음(freesound ding, 1.254초)을
    #   앞 24.5ms 무음만 덜고 모노 44.1kHz · −16 LUFS · AAC 112kbps 로 맞췄다 (1.23초).
    #   한 판에서 «두 번째» 각성부터 모든 캐릭터가 이 소리를 낸다 — 첫 각성(컷신 포함)에는 울리지 않는다.
    aw2 = {}
    p_aw2 = os.path.join(ASSETS, 'vo', 'awk_2nd.m4a')
    if os.path.exists(p_aw2):
        aw2['ding'] = data_uri(p_aw2, 'audio/mp4')
    aw2_js = 'const AWK2_SRC = ' + json.dumps(aw2, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 기본 공격 1~3타 주먹 소리 (사용자가 보낸 mp3 3개) — 4타(마지막 강타)는 비워 둔다
    pn = {}
    for key, fn in (('p1', 'punch1.m4a'), ('p2', 'punch2.m4a'), ('p3', 'punch3.m4a')):
        p_ = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p_):
            pn[key] = data_uri(p_, 'audio/mp4')
    pn_js = 'const PUNCH_SRC = ' + json.dumps(pn, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 죠나단 스칼렛 오버드라이브 명중 "팡" — 단계별로 다른 소리 (사용자가 보낸 mp3)
    bp = {}
    for key, fn in (('bang12', 'jon_bang12.m4a'), ('bang3', 'jon_bang.m4a')):
        p_ = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p_):
            bp[key] = data_uri(p_, 'audio/mp4')
    bp_js = 'const BANG_SRC = ' + json.dumps(bp, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 벽꿍(철벽에 부딪혔을 때) 소리 — 사용자가 보낸 mp3
    wc = {}
    for key, fn in (('crash', 'wall_crash.m4a'),):
        p_ = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p_):
            wc[key] = data_uri(p_, 'audio/mp4')
    wc_js = 'const WALL_SRC = ' + json.dumps(wc, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 체페리 파문 커터 — 1·2·3번째 칼날은 칼을 뽑는 소리, 마지막(네 번째)은 베는 소리
    kn = {}
    for key, fn in (('draw', 'zep_knife_draw.m4a'), ('slice', 'zep_knife_slice.m4a')):
        p_ = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p_):
            kn[key] = data_uri(p_, 'audio/mp4')
    kn_js = 'const KNIFE_SRC = ' + json.dumps(kn, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 디오 각성 2번 «시생인 소환» 만화 칸 — 사용자가 보낸 클립(이 디오에게 복종해라)에서
    # 원본 해상도(1280×590) 그대로 잘라 낸 디오의 얼굴. 자막 띠는 잘라 내고 우리 자막을 따로 단다.
    a2 = os.path.join(ASSETS, 'dio_aw2_dio.jpg')
    a2_js = 'const DIOA2_SRC = "%s";\n' % data_uri(a2, 'image/jpeg') if os.path.exists(a2) else 'const DIOA2_SRC = "";\n'

    panels = []
    for fn in ('p1_heart.jpg', 'p2_heat.jpg', 'p3_beat.jpg'):
        p = os.path.join(ASSETS, fn)
        if os.path.exists(p):
            panels.append(data_uri(p, 'image/jpeg'))
    panel_js = 'const PANEL_SRC = ' + json.dumps(panels, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 체페리 각성 3번 컷신 — 사용자가 보낸 전체 클립(13.66초)에서 원본 해상도로 뽑은 여섯 장면.
    #   ① 만화 페이지로 갈라지는 첫 장면 ② 「공포」를 내 것으로 삼하라는 얼굴
    #   ③ 크으으으… 하고 파문을 모으는 얼굴 ④ 황금 파문을 세우는 전신
    #   ⑤ 선라이트 옐로우 — 주먹을 쥔 얼굴 ⑥ 오버 드라이브!! 명치에 박히는 주먹
    #   원본이 1078×594 라서, 잘라 낸 뒤 Lanczos 로 키우고 살짝 샤픈만 주고 JPEG 품질 93 으로 담는다.
    zcine = []
    for fn in ('zep_cut_intro.jpg', 'zep_cut_fear.jpg', 'zep_cut_face.jpg',
               'zep_cut_charge.jpg', 'zep_cut_strike.jpg', 'zep_cut_fist.jpg'):
        p = os.path.join(ASSETS, fn)
        if os.path.exists(p):
            zcine.append(data_uri(p, 'image/jpeg'))
    zcine_js = 'const ZEPCINE_SRC = ' + json.dumps(zcine, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 체페리 각성 2번 「선도 웨이브 킥」 컷신 — 전체 클립에서 뽑은 여섯 장면
    z2cine = []
    for fn in ('zep2_cut_1.jpg', 'zep2_cut_2.jpg', 'zep2_cut_3.jpg',
               'zep2_cut_4.jpg', 'zep2_cut_5.jpg', 'zep2_cut_6.jpg'):
        p = os.path.join(ASSETS, fn)
        if os.path.exists(p):
            z2cine.append(data_uri(p, 'image/jpeg'))
    z2cine_js = 'const ZEP2CINE_SRC = ' + json.dumps(z2cine, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 죠나단 각성 2번 「터콰이즈 블루 오버 드라이브」 컷신 — 수중 파문 영상에서 뽑은 네 장면
    #   ① 물속의 얼굴 ② 파문이 감도는 손 ③ 「터콰이즈 블루 오버 드라이브!!」 ④ 퍼억!! 물보라
    jwcine = []
    for fn in ('jon_wat_face.jpg', 'jon_wat_hand.jpg', 'jon_wat_cry.jpg', 'jon_wat_blast.jpg'):
        p = os.path.join(ASSETS, fn)
        if os.path.exists(p):
            jwcine.append(data_uri(p, 'image/jpeg'))
    jwcine_js = 'const JONW_SRC = ' + json.dumps(jwcine, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 각성 1번 「생명 파문 오버드라이브」 — 사용자가 보낸 클립(6793)의 컷인 여섯 장.
    #   자막이 찍힌 아래 띠를 잘라 내고, 가로 2배 Lanczos + 약한 샤픈으로 담는다.
    lcine = []
    for fn in ('leaf_cut_1.jpg', 'leaf_cut_2.jpg', 'leaf_cut_3.jpg',
               'leaf_cut_4.jpg', 'leaf_cut_5.jpg', 'leaf_cut_6.jpg'):
        p = os.path.join(ASSETS, fn)
        if os.path.exists(p):
            lcine.append(data_uri(p, 'image/jpeg'))
    lcine_js = 'const LEAFCINE_SRC = ' + json.dumps(lcine, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 디오 각성 1번 「기화냉동법」 컷신 — 소리용 영상(6848)에서 원본 해상도로 뽑은 네 장면.
    #   ① 「얼빠진 놈들!」 디오의 눈  ② 스피드왜건이 얼어붙은 손을 보고 놀란다
    #   ③ 죠나단과 스피드왜건  ④ 얼음이 덮인 팔
    #   아래쪽에 구워진 자막 띠를 잘라 내고, 2.16:1 시네마 띠 그대로 담는다.
    d1cine = []
    for fn in ('dio_aw1_1.jpg', 'dio_aw1_2.jpg', 'dio_aw1_3.jpg', 'dio_aw1_4.jpg'):
        p = os.path.join(ASSETS, fn)
        if os.path.exists(p):
            d1cine.append(data_uri(p, 'image/jpeg'))
    d1cine_js = 'const DIOA1_SRC = ' + json.dumps(d1cine, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # ⚡ 각성 컷신(#4990 · #5028) — 사용자가 보낸 클립에서 뽑은 16:9 만화 칸 네 장씩.
    #   아래쪽에 구워진 자막 띠와 양옆 레터박스를 잘라 내고, 1120×630 으로 키워 담는다.
    #   dio      : 나는 인간을 그만두겠다! → 죠죠!! → 돌가면 (3.76초)
    #   jonathan : 죠조에게 바친다! → 죠조, 계승해 주게! → 나의 의지를! (7.71초)
    dioaw = []
    for fn in ('dio_awk_1.jpg', 'dio_awk_2.jpg', 'dio_awk_3.jpg', 'dio_awk_4.jpg'):
        p = os.path.join(ASSETS, fn)
        if os.path.exists(p):
            dioaw.append(data_uri(p, 'image/jpeg'))
    dioaw_js = 'const DIOAWK_SRC = ' + json.dumps(dioaw, ensure_ascii=False, separators=(',', ':')) + ';\n'

    jonaw = []
    for fn in ('jon_awk_1.jpg', 'jon_awk_2.jpg', 'jon_awk_3.jpg', 'jon_awk_4.jpg'):
        p = os.path.join(ASSETS, fn)
        if os.path.exists(p):
            jonaw.append(data_uri(p, 'image/jpeg'))
    jonaw_js = 'const JONAWK_SRC = ' + json.dumps(jonaw, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # ⚡ 체페리 각성 컷신(#5054) — 「가겠네, 죠죠!」→ 홀을 가로질러→「사슬에 묶인 젊은 사자를…」 (11.44초)
    zepaw = []
    for fn in ('zep_awk_1.jpg', 'zep_awk_2.jpg', 'zep_awk_3.jpg'):
        p = os.path.join(ASSETS, fn)
        if os.path.exists(p):
            zepaw.append(data_uri(p, 'image/jpeg'))
    zepaw_js = 'const ZEPAWK_SRC = ' + json.dumps(zepaw, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # ⚡ 스피드왜건 각성 컷신(#6092) — 사용자가 고른 사진 두 장.
    #   ① 프로펠러 «석유왕이 된 스피드왜건» : 양옆 레터박스를 잘라 내고, 화면에 박혀 있던 자막 띠는
    #      그림을 위에서부터 16:9 로 다시 잡아 잘라 냈다(1120×630).
    #   ② 비행기 앞 스피드왜건 «참 경사스러운 일이야» : 세로 사진에서 얼굴·모자·비행기가 다 들어오게 16:9 로 잘랐다.
    #      두 장의 자막은 기존 각성 컷신처럼 게임이 직접 그린다.
    swaw = []
    for fn in ('sw_awk_1.jpg', 'sw_awk_2.jpg'):
        p = os.path.join(ASSETS, fn)
        if os.path.exists(p):
            swaw.append(data_uri(p, 'image/jpeg'))
    swaw_js = 'const SWAWK_SRC = ' + json.dumps(swaw, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 디오 각성 3번 컷신 — 사용자가 보낸 사진 세 장 (양옆 레터박스만 잘라 16:9 로 맞춘 것)
    #   ① 죠나단이 주먹을 세운다 ② 「아무리 발버둥 쳐도 인간의 노력엔 한계가 있다」
    #   ③ 「파문법의 수행 노력 따윈」 — ② ③ 은 사진 안에 자막이 들어 있다
    dcine = []
    for fn in ('dio_aw3_1.jpg', 'dio_aw3_2.jpg', 'dio_aw3_3.jpg'):
        p = os.path.join(ASSETS, fn)
        if os.path.exists(p):
            dcine.append(data_uri(p, 'image/jpeg'))
    dcine_js = 'const DIOCINE_SRC = ' + json.dumps(dcine, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 디오 각성 3번 소리 — 사용자가 보낸 영상(19.0초)의 소리를 그대로 담았다
    #   「뭐냐? 그 긴장한 자세는」 … 「무다 무다 무다 무다!」 … 마무리까지 한 음원으로 이어진다
    #   aw3s — 두 번째부터 쓰는 «무다무다»만 (13.90~19.00 · 5.10초, #6209).
    #          앞의 「노력 따윈」 대목을 떼고 연타 소리만 남겼다.
    dcv = {}
    for key, fn in (('aw3', 'dio_aw_s3.m4a'), ('aw3s', 'dio_aw_s3_short.m4a')):
        p = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p):
            dcv[key] = data_uri(p, 'audio/mp4')
    dcvo_js = 'const DIOCINE_VO = ' + json.dumps(dcv, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 나뭇잎 더미 — 사용자가 보낸 사진에서 흰 배경을 따 낸 투명 PNG (2페이즈 내리꽂기)
    pile = os.path.join(ASSETS, 'leaf_pile.png')
    pile_js = 'const LEAFPILE_SRC = "%s";\n' % data_uri(pile, 'image/png') if os.path.exists(pile) else 'const LEAFPILE_SRC = "";\n'

    # 스피드왜건 각성 1번 «스피드왜건 재단» (#6295) — 사용자가 보낸 재단 건물 그림(1000×545)에서
    #   하늘·잔디를 따 내고 위아래·좌우를 부드럽게 지운 투명 PNG. 아레나 한가운데 선물처럼 세운다.
    found = os.path.join(ASSETS, 'sw_foundation.png')
    found_js = 'const SWFOUND_SRC = "%s";\n' % data_uri(found, 'image/png') if os.path.exists(found) else 'const SWFOUND_SRC = "";\n'

    # 스피드왜건 각성 2번 «재단 보급 투하» — 사용자가 보낸 상자 그림(700×700)에서
    #   흰 배경을 가장자리부터 따 내고 남은 흰 테두리도 지운 투명 PNG (#6840).
    #   하늘에서 떨어져 착지하는 상자로 그린다.
    box = os.path.join(ASSETS, 'sw_box.png')
    box_js = 'const SWBOX_SRC = "%s";\n' % data_uri(box, 'image/png') if os.path.exists(box) else 'const SWBOX_SRC = "";\n'

    # 🐴 웃는 죠니 맵 전용 이벤트 (#7298) — 사용자가 보낸 «슬로우 댄서를 탄 죠니» 그림(221×228).
    #   흰 배경을 가장자리부터 따 내고, 고삐 고리 안에 갇힌 흰 배경까지 지운 투명 PNG.
    #   말 내부의 흰 털·무늬는 그대로 남긴다.
    horse = os.path.join(ASSETS, 'johnny_horse.png')
    horse_js = 'const JOHNNYHORSE_SRC = "%s";\n' % data_uri(horse, 'image/png') if os.path.exists(horse) else 'const JOHNNYHORSE_SRC = "";\n'

    # 📖 로한 집 앞 맵 전용 이벤트 (#7313) — 사용자가 보낸 펼쳐진 책 그림(540×370).
    #   바깥 흰 배경만 가장자리부터 따 내고, 안쪽 노란/아이보리 페이지는 그대로 남긴다.
    rbook = os.path.join(ASSETS, 'rohan_book.png')
    rbook_js = 'const ROHANBOOK_SRC = "%s";\n' % data_uri(rbook, 'image/png') if os.path.exists(rbook) else 'const ROHANBOOK_SRC = "";\n'

    # 👮 경찰봉 (#11085) — 사용자가 보낸 «경찰봉(톤파)» 사진(500×334)에서 흰 배경을 가장자리부터
    #   따 내고, 봉이 정확히 가로가 되게 28.2° 돌려 잘라 낸 투명 PNG(441×129).
    #   손잡이 밑동(가로 67.35% · 세로 10.1%)을 축으로 돌려 쓰므로 «휘두르는 호» 가 자연스럽다.
    #   뱀서류 경찰 좀비(FOES.ghoul · av vs_ghoul)가 이 봉을 들고 휘두른다.
    baton = os.path.join(ASSETS, 'vs_baton.png')
    baton_js = 'const BATON_SRC = "%s";\n' % data_uri(baton, 'image/png') if os.path.exists(baton) else 'const BATON_SRC = "";\n'

    # ❄ 렛 잇 고 맵 전용 이벤트 (#7327) — 사용자가 보낸 «눈꽃 12종» 판(356×360)에서
    #   3×4 격자로 하나씩 잘라, 남색 배경을 알파로 빼고 흰 결정만 남긴 PNG 12장.
    snow = []
    snow_dir = os.path.join(ASSETS, 'snow')
    for i in range(1, 13):
        p_ = os.path.join(snow_dir, 'snow_%02d.png' % i)
        if os.path.exists(p_):
            snow.append(data_uri(p_, 'image/png'))
    snow_js = 'const SNOW_SRC = ' + json.dumps(snow, separators=(',', ':')) + ';\n'

    # 스피드왜건 각성 2번 «재단 보급 투하» 두 소리 — 사용자가 보낸 mp3 두 개 (#6840).
    #   앞뒤 무음만 덜고(휘파람 0.12~3.00초 · 충돌 0.28~1.05초) 모노 44.1kHz · −16 LUFS
    #   · AAC 112kbps 로 맞췄다. 휘파람은 2.88초로 낙하 시간(SW_BOX.fallT)과 같다.
    swbox = {}
    for key, fn in (('fall', 'sw_box_fall.m4a'), ('crash', 'sw_box_crash.m4a')):
        p_ = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p_):
            swbox[key] = data_uri(p_, 'audio/mp4')
    swbox_js = 'const SW_BOX_SRC = ' + json.dumps(swbox, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 각성 1번 음성 — 죠나단·체페리 공용 (VOICE · ZEPVOICE 둘 다 'leaf' 키로 쓴다)
    lv = {}
    p_leaf = os.path.join(ASSETS, 'vo', 'leaf_aw_s1.m4a')
    if os.path.exists(p_leaf):
        lv['leaf'] = data_uri(p_leaf, 'audio/mp4')
    leafvo_js = 'const LEAF_SRC = ' + json.dumps(lv, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 🎰 맵 룰렛 배경 그림 (#7147 · #7159 · #7171) — 사용자가 고른 맵 네 가지 중 그림 셋.
    #   원본이 작아서(253×199 · 427×468 · 380×526) 아레나에 꽉 차게 깔면 뭉개진다.
    #   그래서 작은 그림은 Lanczos 로 ×4, 나머지는 ×2 로 키우고 약한 디블로킹(가우시안)
    #   + 샤픈(UnsharpMask)만 준 뒤 WebP 품질 94 로 담았다(무손실은 아니지만 눈에 띄는 손실 없음).
    #   일반 맵은 그림이 없고 캔버스가 ゴゴ 아레나를 그린다.
    mapsrc = {}
    for key, fn in (('rohan', 'map_rohan.webp'), ('pikachu', 'map_pikachu.webp'),
                    ('johnny', 'map_johnny.webp'),
                    ('ora', 'map_ora.webp'), ('letitgo', 'map_letitgo.webp'),
                    ('dio', 'map_dio.webp'), ('view', 'map_view.webp')):
        p = os.path.join(ASSETS, 'maps', fn)
        if os.path.exists(p):
            mapsrc[key] = data_uri(p, 'image/webp')
    # 🅿️ 부 로고 (#10854) — 사용자가 보낸 1~6부 로고 여섯 장.
    #   흰 배경을 가장자리부터 플러드필로 지우고(글자 안쪽 흰색은 남긴다) 투명 WebP 로,
    #   폭 240px 로 줄였다. 부 선택 칩과 스테이지 카드에 작게 들어간다.
    partlogo = {}
    for no in range(1, 7):
        p_parts = os.path.join(ASSETS, 'parts', 'part%d.webp' % no)
        if os.path.exists(p_parts):
            partlogo[str(no)] = data_uri(p_parts, 'image/webp')
    partlogo_js = 'const PART_LOGO = ' + json.dumps(partlogo, ensure_ascii=False, separators=(',', ':')) + ';\n'

    map_js = 'const MAP_SRC = ' + json.dumps(mapsrc, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 🚑 ORA 맵 (#7410) — 사용자가 보낸 «해양생물 모음» 그림(626×443)에서 개체마다 따로
    #   잘라 낸 스프라이트 스무 개와 «앰뷸런스» 그림(550×356).
    #   흰 배경은 가장자리부터 플러드필로 지워 투명 PNG 로 만들었다(앰뷸런스의 하얀 차체는
    #   어두운 외곽선 안쪽이라 그대로 남는다). 파일 이름 → 게임에서 쓰는 이름. */
    marine_files = (
        ('orca', 'm04'), ('whale', 'm10'), ('dolphin', 'm07'), ('shark', 'm19'),
        ('angler', 'm20'), ('turtle', 'm15'), ('manta', 'm16'), ('squid', 'm03'),
        ('jelly', 'm05'), ('seahorse', 'm12'), ('puffer', 'm06'), ('stripefish', 'm14'),
        ('bluefish', 'm13'), ('bcrab', 'm09'), ('dcrab', 'm08'), ('scallop', 'm11'),
        ('conch', 'm01'), ('nautilus', 'm02'), ('coral', 'm17'), ('bcoral', 'm18'))
    marine = {}
    for key, stem in marine_files:
        p = os.path.join(ASSETS, 'marine', stem + '.png')
        if os.path.exists(p):
            marine[key] = data_uri(p, 'image/png')
    marine_js = 'const MARINE_SRC = ' + json.dumps(marine, ensure_ascii=False, separators=(',', ':')) + ';\n'
    amb = os.path.join(ASSETS, 'ambulance.png')
    amb_js = 'const AMBULANCE_SRC = "%s";\n' % data_uri(amb, 'image/png') if os.path.exists(amb) else 'const AMBULANCE_SRC = "";\n'

    # 배경음악(BGM) — 사용자가 보낸 노래(#6885 «이거 브금» → #7008 mp3). 원곡 282.92초에서
    #   뒤 3.25초 완전 무음만 덜고, 끝 3초와 앞 3초를 크로스페이드해 이음매를 지운 276.65초 루프.
    #   −16 LUFS · 스테레오 48kHz · AAC 96kbps · 3.39MB. 21-mix.js 의 BGM 이 <audio loop> 로 무한 반복한다.
    bgm = os.path.join(ASSETS, 'bgm.m4a')
    bgm_js = 'const BGM_SRC = "%s";\n' % data_uri(bgm, 'audio/mp4') if os.path.exists(bgm) else 'const BGM_SRC = "";\n'

    # 😭 «훌륭한 경치»(view) 맵 — 30초 뒤 «거대 죠셉» 박치기 이벤트 (#7460 · #7482)
    #   img   — 사용자가 보낸 얼굴 그림(804×1271)에서 눈·입이 함께 들어오게 정사각형으로 자르고
    #           원형으로 오린 512×512 WebP (얼굴을 가운데 두고, 가장자리는 살짝 부드럽게)
    #   shiza — 사용자가 고른 myinstants «시저어어어» 음원. 앞뒤 무음만 덜고
    #           모노 44.1kHz · −16 LUFS · AAC 112kbps 로 맞췄다 (6.80초)
    view_src = {}
    p_vj = os.path.join(ASSETS, 'view_joseph.webp')
    if os.path.exists(p_vj):
        view_src['img'] = data_uri(p_vj, 'image/webp')
    p_vv = os.path.join(ASSETS, 'vo', 'view_shiza.m4a')
    if os.path.exists(p_vv):
        view_src['shiza'] = data_uri(p_vv, 'audio/mp4')
    view_js = 'const VIEW_SRC = ' + json.dumps(view_src, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 주먹 스프라이트 — 2026-12-13 #9429 «모든 캐릭터의 주먹을 체팰리 주먹으로» 로
    #   예전 죠나단 장갑(fist_normal · fist_hamon)은 심지 않는다. 체페리 주먹(zfist) 하나만.
    # 체페리 줌 펀치 주먹 (위에서 본 👊 · 파문 전/후)
    zfist = {}
    for key, fn in (('normal', 'zep_fist_normal.png'), ('hamon', 'zep_fist_hamon.png')):
        p_ = os.path.join(ASSETS, 'ref_fists', fn)
        if os.path.exists(p_):
            zfist[key] = data_uri(p_, 'image/png')
    zfist_js = 'const ZEPFIST_SRC = ' + json.dumps(zfist, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 3·4·5·6부 캐릭터 초상 (part345.html 에서 꺼낸 원형 얼굴) — 통일 그리드 카드에 쓴다
    p345av = {}
    p345_dir = os.path.join(ASSETS, 'p345')
    for fn in sorted(os.listdir(p345_dir)):
        stem, ext = os.path.splitext(fn)
        if ext.lower() not in ('.jpg', '.jpeg', '.png', '.webp'):
            continue
        if stem.startswith('stand_') or stem == 'roller':      # 스탠드 그림은 따로 심는다
            continue
        mime = 'image/jpeg' if ext.lower() in ('.jpg', '.jpeg') else ('image/png' if ext.lower() == '.png' else 'image/webp')
        p345av[stem] = data_uri(os.path.join(p345_dir, fn), mime)
    # dio3 는 1부 디오와 다른 캐릭터(3부 DIO)라 같은 초상을 따로 넣는다
    if 'dio' in p345av:
        p345av['dio3'] = p345av['dio']

    # 3·4·5부 스탠드 그림 + 로드롤러 — 전투 무대에 함께 그린다
    stands = {}
    for key, fn in (('sp', 'stand_sp.webp'), ('tw', 'stand_tw.webp'),
                    ('ge', 'stand_ge.webp'), ('cd', 'stand_cd.webp')):
        p_ = os.path.join(ASSETS, 'p345', fn)
        if os.path.exists(p_):
            stands[key] = data_uri(p_, 'image/webp')
    roller = os.path.join(ASSETS, 'p345', 'roller.webp')
    roller_uri = data_uri(roller, 'image/webp') if os.path.exists(roller) else ''

    p345av_js = ('const P345_AVATARS = ' + json.dumps(p345av, ensure_ascii=False, separators=(',', ':')) + ';\n'
                 + 'const P345_STANDS = ' + json.dumps(stands, ensure_ascii=False, separators=(',', ':')) + ';\n'
                 + 'const P345_ROLLER = ' + json.dumps(roller_uri) + ';\n')

    # ---- HTML 합치기 ----
    bar = read(need(os.path.join(PARTS, 'bar.html')))        # 1~6부 선택 바
    frame = read(need(os.path.join(PARTS, 'frame.html')))    # 3·4·5부 오버레이
    screens = read(need(os.path.join(ONLINE, 'screens.html')))

    # 파비콘 — 없으면 브라우저가 /favicon.ico 를 찾아 404 콘솔 오류를 남긴다
    fav = ('<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 '
           'viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🥊</text></svg>">')
    if '<link rel="icon"' not in html:
        html = html.replace('<meta name="theme-color"', fav + '\n<meta name="theme-color"', 1)

    # 부 선택 바 — 방어 팁 배너 바로 아래, 캐릭터 선택 라벨 위
    anchor_cards = '      <div class="sec-label" id="sec-chars"><span>1부 캐릭터 선택</span>'
    if anchor_cards not in html:
        sys.exit('합칠 위치를 찾지 못했습니다 (core/index.html 의 캐릭터 선택 라벨)')
    html = html.replace(anchor_cards, bar + anchor_cards, 1)

    anchor_end = '</div>\n<script>'
    if anchor_end not in html:
        sys.exit('합칠 위치를 찾지 못했습니다 (core/index.html 의 app div 끝)')
    html = html.replace(anchor_end, screens + frame + '</div>\n'
                         '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>\n'
                         '<script>', 1)

    # ---- JS 합치기 ----
    parts = [read(need(os.path.join(CORE, fn))) for fn in SHARED_JS]
    parts += [read(need(os.path.join(ONLINE, fn))) for fn in ONLINE_JS]
    js = partlogo_js + map_js + view_js + marine_js + amb_js + bgm_js + vo_js + dvo_js + zvo_js + bvo_js + swvo_js + swsum_js + swh_js + swawk_js + swbox_js + leafvo_js + dcvo_js + aw2_js + pn_js + bp_js + wc_js + kn_js + a2_js + panel_js + zcine_js + z2cine_js + jwcine_js + lcine_js + dcine_js + d1cine_js + dioaw_js + jonaw_js + zepaw_js + swaw_js + horse_js + rbook_js + baton_js + snow_js + pile_js + found_js + box_js + zfist_js + cutin_js + p345av_js + '\n'.join(
        '/* ==== %s ==== */\n%s' % (fn, body) for fn, body in zip(SHARED_JS + ONLINE_JS, parts))

    out = (html.replace('{{CSS}}', css)
               .replace('{{AVATARS}}', av_js)
               .replace('{{MANGA}}', manga_js)
               .replace('{{JS}}', js))
    if '{{' in out:
        left = re.findall(r'\{\{\w+\}\}', out)
        sys.exit('치환되지 않은 자리표시자가 있습니다: %s' % left)

    with open(DST, 'w', encoding='utf-8') as f:
        f.write(out)

    # 예전 part1.html 주소 → 메인 화면
    with open(OLD_PART1, 'w', encoding='utf-8') as f:
        f.write(PART1_REDIRECT)

    print('wrote', os.path.relpath(DST, ROOT), len(out.encode('utf-8')), 'bytes')
    print('wrote', os.path.relpath(OLD_PART1, ROOT), '→', 'index.html 로 넘기는 안내 페이지')
    print('supabase cdn script:', 'cdn.jsdelivr.net/npm/@supabase/supabase-js' in out)
    print('online parts:', ONLINE_JS)


if __name__ == '__main__':
    main()
