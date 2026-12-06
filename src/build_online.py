#!/usr/bin/env python3
"""죠죠 공 싸움 ONLINE — 1부 게임 part1.html 빌드 스크립트.

src/core/ · src/online/ · src/assets/ 를 읽어서 저장소 루트의 part1.html 한 파일로
합친다. 게임 코드·이미지·음성이 전부 HTML 안에 base64 로 들어가므로, 결과물은
인터넷 없이도 열리고 GitHub Pages 에 그대로 올라간다.

저장소 루트의 index.html 은 1~6부 선택 허브이고, 그 허브가 이 part1.html 을
iframe 으로 불러온다. 그래서 이 스크립트는 index.html 을 건드리지 않는다.

쓰는 법 (어느 쪽이든 결과는 같다):
    저장소 루트에서   python3 src/build_online.py
    src 폴더에서      python3 build_online.py

고칠 곳:
    캐릭터·기술·밸런스  →  src/core/10-data.js
    전투 엔진           →  src/core/30-engine.js
    화면 그리기         →  src/core/50-render.js
    화면·버튼·팝업      →  src/core/60-ui.js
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
ASSETS = os.path.join(SRC, 'assets')
DST = os.path.join(ROOT, 'part1.html')

SHARED_JS = ['10-data.js', '20-audio.js', '30-engine.js', '40-ai.js', '50-render.js', '60-ui.js']
ONLINE_JS = ['70-online.js', '80-online-ui.js']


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
    for key, fn in (('s1', 'vo_s1.m4a'), ('s2', 'vo_s2.m4a'), ('ult', 'vo_ult.m4a')):
        p = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p):
            vo[key] = data_uri(p, 'audio/mp4')
    vo_js = 'const VO_SRC = ' + json.dumps(vo, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 디오 브란도 스킬 음성 — s1 기화냉동법 / s2 공열안자경 / ult 무다무다 러시 / basic WRYYYYYY
    dvo = {}
    for key, fn in (('s1', 'dio_s1.m4a'), ('s2', 'dio_s2.m4a'), ('ult', 'dio_ult.m4a'), ('basic', 'dio_basic.m4a')):
        p = os.path.join(ASSETS, 'vo', fn)
        if os.path.exists(p):
            dvo[key] = data_uri(p, 'audio/mp4')
    dvo_js = 'const DIO_SRC = ' + json.dumps(dvo, ensure_ascii=False, separators=(',', ':')) + ';\n'

    panels = []
    for fn in ('p1_heart.jpg', 'p2_heat.jpg', 'p3_beat.jpg'):
        p = os.path.join(ASSETS, fn)
        if os.path.exists(p):
            panels.append(data_uri(p, 'image/jpeg'))
    panel_js = 'const PANEL_SRC = ' + json.dumps(panels, ensure_ascii=False, separators=(',', ':')) + ';\n'

    fist = {}
    for key, fn in (('normal', 'fist_normal.png'), ('hamon', 'fist_hamon.png')):
        p = os.path.join(ASSETS, 'ref_fists', fn)
        if os.path.exists(p):
            fist[key] = data_uri(p, 'image/png')
    fist_js = 'const FIST_SRC = ' + json.dumps(fist, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # 체페리 줌 펀치 주먹 (위에서 본 👊 · 파문 전/후)
    zfist = {}
    for key, fn in (('normal', 'zep_fist_normal.png'), ('hamon', 'zep_fist_hamon.png')):
        p_ = os.path.join(ASSETS, 'ref_fists', fn)
        if os.path.exists(p_):
            zfist[key] = data_uri(p_, 'image/png')
    zfist_js = 'const ZEPFIST_SRC = ' + json.dumps(zfist, ensure_ascii=False, separators=(',', ':')) + ';\n'

    # ---- HTML 합치기 ----
    bar = read(need(os.path.join(ONLINE, 'select-bar.html')))
    screens = read(need(os.path.join(ONLINE, 'screens.html')))

    # 파비콘 — 없으면 브라우저가 /favicon.ico 를 찾아 404 콘솔 오류를 남긴다
    fav = ('<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 '
           'viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🥊</text></svg>">')
    if '<link rel="icon"' not in html:
        html = html.replace('<meta name="theme-color"', fav + '\n<meta name="theme-color"', 1)

    anchor_cards = '      <div class="sec-label"><span>캐릭터 선택</span>'
    if anchor_cards not in html:
        sys.exit('합칠 위치를 찾지 못했습니다 (core/index.html 의 캐릭터 선택 라벨)')
    html = html.replace(anchor_cards, bar + anchor_cards, 1)

    anchor_end = '</div>\n<script>'
    if anchor_end not in html:
        sys.exit('합칠 위치를 찾지 못했습니다 (core/index.html 의 app div 끝)')
    html = html.replace(anchor_end, screens + '</div>\n'
                         '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>\n'
                         '<script>', 1)

    # ---- JS 합치기 ----
    parts = [read(need(os.path.join(CORE, fn))) for fn in SHARED_JS]
    parts += [read(need(os.path.join(ONLINE, fn))) for fn in ONLINE_JS]
    js = vo_js + dvo_js + panel_js + fist_js + zfist_js + cutin_js + '\n'.join(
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
    print('wrote', os.path.relpath(DST, ROOT), len(out.encode('utf-8')), 'bytes')
    print('supabase cdn script:', 'cdn.jsdelivr.net/npm/@supabase/supabase-js' in out)
    print('online parts:', ONLINE_JS)


if __name__ == '__main__':
    main()
