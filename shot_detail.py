#!/usr/bin/env python3
"""상세 카드 · 온라인 방 · 2:2 편성의 «미완성» 표시 스크린샷/검증."""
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
    pg.goto('http://127.0.0.1:8832/index.html', wait_until='load', timeout=120000)
    pg.wait_for_timeout(2500)
    r = rep[tag] = {}
    pg.evaluate("""() => {
      const p = document.getElementById('scr-title'); if (p) p.classList.add('hidden');
      const s = document.getElementById('scr-select'); if (s) s.classList.remove('hidden');
      PARTUI.openPart('1');
    }""")
    pg.wait_for_timeout(500)

    # 상세 카드 — 미완성 캐릭터(브루포드)와 완성 캐릭터(죠나단)
    pg.evaluate("() => UI.selectChar('bruford')")
    pg.wait_for_timeout(400)
    r['detail_bruford'] = pg.evaluate("""() => {
      const d = document.getElementById('detail');
      const w = d.querySelector('.dwip');
      const box = d.getBoundingClientRect(), wb = w ? w.getBoundingClientRect() : null;
      return { name: (d.querySelector('.d-name') || {}).textContent, wip: w ? w.textContent : null,
               wipBox: wb ? [Math.round(wb.x - box.x), Math.round(wb.y - box.y), Math.round(wb.width), Math.round(wb.height)] : null,
               sel: [...document.querySelectorAll('#char-grid .card.sel')].map(c => c.dataset.id) };
    }""")
    pg.screenshot(path='%s/%s_%s_detail_bruford.png' % (OUT, TAG, tag),
                  clip={'x': 0, 'y': 330 if H > 800 else 300, 'width': W, 'height': 330})
    pg.evaluate("() => UI.selectChar('jonathan')")
    pg.wait_for_timeout(300)
    r['detail_jonathan'] = pg.evaluate("() => !!document.querySelector('#detail .dwip')")

    # 카드 겹침 검사 — 배지가 이름·역할칩·부표시와 겹치는지
    r['overlap'] = pg.evaluate("""() => {
      const out = [];
      const inter = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
      document.querySelectorAll('#char-grid .card').forEach(card => {
        const w = card.querySelector('.wipbadge');
        if (!w) return;
        const wr = w.getBoundingClientRect();
        const bad = [];
        ['.nm', '.tt', '.rolechip', '.lockbadge', '.locklb'].forEach(s => {
          const e = card.querySelector(s);
          if (e && inter(wr, e.getBoundingClientRect())) bad.push(s);
        });
        out.push({ id: card.dataset.id, hit: bad });
      });
      return out;
    }""".replace('tf      });', '      });'))

    # 온라인 방 선택 그리드 — 화면을 펴서 그린다
    r['online'] = pg.evaluate("""() => {
      try {
        NETUI.showLobby();
        if (NETUI.el.rooms) NETUI.el.rooms.classList.add('hidden');
        if (NETUI.el.room) NETUI.el.room.classList.remove('hidden');
        NETUI.pickPart = 'all';
        NETUI.renderPicks();
        const g = document.getElementById('pick-grid') || document.querySelector('.pick-grid');
        return { n: g.querySelectorAll('.pick').length,
                 wip: [...g.querySelectorAll('.pick')].filter(p => p.querySelector('.pwip')).map(p => p.dataset.id) };
      } catch (e) { return { err: String(e) }; }
    }""")
    pg.screenshot(path='%s/%s_%s_online_pick.png' % (OUT, TAG, tag))
    r['online_box'] = pg.evaluate("""() => {
      const g = document.getElementById('pick-grid') || document.querySelector('.pick-grid');
      if (!g) return null;
      const b = g.getBoundingClientRect();
      return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)];
    }""")

    # 2:2 편성 목록
    pg.evaluate("""() => {
      NETUI.show('scr-select');
      PARTUI.openPart('1');
      if (typeof UI !== 'undefined' && UI.setMode) UI.setMode('2v2');
    }""")
    pg.wait_for_timeout(600)
    r['team'] = pg.evaluate("""() => {
      const g = document.querySelector('.ts-pick-grid');
      if (!g) return { err: 'no picker' };
      return { n: g.querySelectorAll('.ts-p').length,
               wip: [...g.querySelectorAll('.ts-p')].filter(p => p.querySelector('.pwip')).map(p => p.dataset.id) };
    }""")
    pg.screenshot(path='%s/%s_%s_team22.png' % (OUT, TAG, tag))
    r['errs'] = errs[:6]
    pg.close()


def main():
    os.makedirs(OUT, exist_ok=True)
    serve(ROOT, 8832)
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
