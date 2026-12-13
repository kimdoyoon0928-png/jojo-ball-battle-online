#!/usr/bin/env python3
"""캐릭터 선택 화면 스크린샷 — 1부 / 전체 / 2부 / 3부 / 6부 / 뱀서류 / 온라인 방."""
import os, sys, glob, json, threading, functools, http.server
from playwright.sync_api import sync_playwright

DL = '/workspace/.build/browsers/syslibs/usr/lib/x86_64-linux-gnu'
os.environ['LD_LIBRARY_PATH'] = DL + ':' + ':'.join(glob.glob(DL + '/*'))
EXE = '/workspace/.build/browsers/chrome-linux64/chrome'
ROOT = os.environ.get('ROOT', '/workspace/.build/jojo-badge')
OUT = os.environ.get('OUT', '/workspace/badge-shots')
TAG = os.environ.get('TAG', 'base')
VIEWS = [(412, 915, '412'), (360, 640, '360')]


def serve(directory, port):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=directory)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


def run(b, W, H, tag, rep):
    pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=2)
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: %s' % e))
    pg.on('console', lambda m: errs.append('console.error: %s' % m.text) if m.type == 'error' else None)
    pg.goto('http://127.0.0.1:8831/index.html', wait_until='load', timeout=120000)
    pg.wait_for_timeout(2500)
    r = rep[tag] = {}

    # 시작 화면 → PLAY
    pg.evaluate("""() => {
      const p = document.getElementById('scr-title');
      if (p) p.classList.add('hidden');
      const s = document.getElementById('scr-select'); if (s) s.classList.remove('hidden');
    }""")
    pg.wait_for_timeout(500)
    pg.evaluate("() => { if (typeof PARTUI !== 'undefined') PARTUI.openPart('1'); }")
    pg.wait_for_timeout(500)
    pg.screenshot(path='%s/%s_%s_part1.png' % (OUT, TAG, tag))

    for part in ['all', '2', '3', '6']:
        pg.evaluate("(p) => PARTUI.openPart(p)", part)
        pg.wait_for_timeout(600)
        r[part] = pg.evaluate("""() => {
          const cards = [...document.querySelectorAll('#p345-grid .card')];
          return { n: cards.length, ids: cards.map(c => c.dataset.id),
                   wip: cards.filter(c => c.querySelector('.wipbadge')).map(c => c.dataset.id),
                   cols: getComputedStyle(document.getElementById('p345-grid')).gridTemplateColumns };
        }""")
        pg.screenshot(path='%s/%s_%s_part%s.png' % (OUT, TAG, tag, part))

    # 1부 카드 확대
    pg.evaluate("() => PARTUI.openPart('1')")
    pg.wait_for_timeout(400)
    pg.screenshot(path='%s/%s_%s_part1_zoom.png' % (OUT, TAG, tag),
                  clip={'x': 0, 'y': 180, 'width': W, 'height': 420})
    r['part1'] = pg.evaluate("""() => {
      const cards = [...document.querySelectorAll('#char-grid .card')];
      return { n: cards.length, ids: cards.map(c => c.dataset.id),
               wip: cards.filter(c => c.querySelector('.wipbadge')).map(c => c.dataset.id) };
    }""")
    r['detail'] = pg.evaluate("""() => {
      const el = document.querySelector('#detail .dwip, #detail .wipbadge');
      return el ? el.textContent : null;
    }""")

    # 뱀서류 선택 화면
    pg.evaluate("""() => {
      GS.mode = 'survive';
      if (typeof UI !== 'undefined' && UI.setMode) UI.setMode('survive');
      VSPICK.open();
    }""")
    pg.wait_for_timeout(700)
    r['vsp'] = pg.evaluate("""() => {
      const cards = [...document.querySelectorAll('#vsp-grid .card')];
      return { n: cards.length, ids: cards.map(c => c.dataset.id),
               wip: cards.filter(c => c.querySelector('.wipbadge')).map(c => c.dataset.id) };
    }""")
    pg.screenshot(path='%s/%s_%s_vspick_all.png' % (OUT, TAG, tag))
    pg.evaluate("() => { VSPICK.tab('2'); }")
    pg.wait_for_timeout(500)
    pg.screenshot(path='%s/%s_%s_vspick_2.png' % (OUT, TAG, tag))
    pg.evaluate("() => { VSPICK.close(); UI.setMode('1v1'); }")
    pg.wait_for_timeout(400)

    # 온라인 방 선택 그리드 — 로그인 없이 그리기만
    r['online'] = pg.evaluate("""() => {
      try {
        NETUI.pickPart = '1';
        NETUI.renderPicks();
        const g = document.getElementById('online-pick-grid') || document.querySelector('.pick-grid');
        if (!g) return { err: 'no grid' };
        const picks = [...g.querySelectorAll('.pick')];
        return { n: picks.length, ids: picks.map(p => p.dataset.id),
                 wip: picks.filter(p => p.querySelector('.pwip')).map(p => p.dataset.id),
                 parent: g.id || g.className };
      } catch (e) { return { err: String(e) }; }
    }""")
    r['errs'] = errs[:6]
    pg.close()


def main():
    os.makedirs(OUT, exist_ok=True)
    serve(ROOT, 8831)
    rep = {}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=EXE, args=['--no-sandbox', '--disable-dev-shm-usage',
                                                        '--autoplay-policy=no-user-gesture-required'])
        for W, H, tag in VIEWS:
            run(b, W, H, tag, rep)
        b.close()
    print(json.dumps(rep, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
