#!/usr/bin/env python3
"""«미완성» 배지(#10329) 검증.

- 완성 취급 14인(1부 4인방 + 역대 죠죠)에게는 배지가 없고, 나머지 7인에게만 붙는지
  — 1부 화면 · 전체/2~6부 탭 · 뱀서류 선택 · 온라인 방 선택 · 2:2 편성 · 상대 선택 전부
- 배지가 이름·타이틀·역할칩·잠금 표시와 겹치지 않는지 (사각형 교차)
- 미완성 캐릭터도 예전처럼 골라지고 배틀이 시작되는지 (표시만 — 잠금 아님)
- 412×915 · 360×640 · 375×812
"""
import os, sys, glob, json, threading, functools, http.server
from playwright.sync_api import sync_playwright

DL = '/workspace/.build/browsers/syslibs/usr/lib/x86_64-linux-gnu'
os.environ['LD_LIBRARY_PATH'] = DL + ':' + ':'.join(glob.glob(DL + '/*'))
EXE = '/workspace/.build/browsers/chrome-linux64/chrome'
ROOT = os.environ.get('ROOT', '/workspace/.build/jojo-badge')
OUT = os.environ.get('OUT', '/workspace/badge-shots')
TAG = os.environ.get('TAG', 'final')
URL = os.environ.get('URL')
VIEWS = [(412, 915, '412x915'), (360, 640, '360x640'), (375, 812, '375x812')]
_pick = os.environ.get('VIEW')
if _pick:
    VIEWS = [v for v in VIEWS if v[2] == _pick]

DONE = ['jonathan', 'zeppeli', 'speedwagon', 'dio', 'joseph2', 'joseph3', 'joseph4',
        'jotaro', 'jotaro4', 'jotaro5', 'jotaro6', 'josuke', 'giorno', 'jolyne']
WIP = ['bruford', 'tarkus', 'caesar', 'straizo2', 'lisalisa', 'dio3', 'dio6']


def serve(directory, port):
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=directory)
    s = http.server.ThreadingHTTPServer(('127.0.0.1', port), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


CHECK_GRID = """
(sel) => {
  const g = document.querySelector(sel);
  if (!g) return { err: 'no grid ' + sel };
  const cards = [...g.querySelectorAll('.card')];
  const out = cards.map(c => {
    const w = c.querySelector('.wipbadge, .pwip');
    return { id: c.dataset.id, wip: !!w, text: w ? w.textContent.trim() : '',
             visible: w ? (w.getBoundingClientRect().width > 0) : false,
             cls: c.className };
  });
  const inter = (a, b) => !(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top);
  const overlap = [];
  cards.forEach(c => {
    const w = c.querySelector('.wipbadge');
    if (!w) return;
    const wr = w.getBoundingClientRect();
    const hit = [];
    ['.nm', '.tt', '.rolechip', '.lockbadge', '.locklb', '.pchip', 'span:not(.ring):not(.nm):not(.tt)'].forEach(s => {
      c.querySelectorAll(s).forEach(e => {
        if (e === w || w.contains(e)) return;
        if (inter(wr, e.getBoundingClientRect())) hit.push(s + ':' + (e.className || e.tagName));
      });
    });
    if (hit.length) overlap.push({ id: c.dataset.id, hit });
  });
  return { ids: out.map(o => o.id), wip: out.filter(o => o.wip).map(o => o.id), rows: out, overlap };
}
"""

CHECK_PICK = """
(sel) => {
  const g = document.querySelector(sel);
  if (!g) return { err: 'no grid ' + sel };
  return [...g.querySelectorAll('.pick')].map(c => ({ id: c.dataset.id, wip: !!c.querySelector('.pwip') }));
}
"""


def audit(rep, tag, name, got_ids, wip_ids, fails, cards=None):
    if isinstance(got_ids, dict):
        fails.append('[%s] %s — %s' % (tag, name, got_ids.get('err')))
        return
    ids, wip = got_ids
    exp = [i for i in ids if i in WIP]
    bad_missing = [i for i in exp if i not in wip]
    bad_extra = [i for i in wip if i not in exp]
    if bad_missing:
        fails.append('[%s] %s — 배지 없음: %s' % (tag, name, bad_missing))
    if bad_extra:
        fails.append('[%s] %s — 배지가 붙으면 안 됨: %s' % (tag, name, bad_extra))
    if cards:
        for c in cards:
            if c['wip'] and not c['visible']:
                fails.append('[%s] %s — %s 배지가 안 보임' % (tag, name, c['id']))
            if c['wip'] and c['text'] != '미완성':
                fails.append('[%s] %s — %s 배지 글자: %r' % (tag, name, c['id'], c['text']))
    rep.setdefault(tag, {})[name] = {'n': len(ids), 'wip': wip, 'missing': bad_missing, 'extra': bad_extra}


def run(b, W, H, tag, rep, fails):
    pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=int(os.environ.get('DSF', '1')))
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: %s' % e))
    pg.on('console', lambda m: errs.append('console: %s' % m.text) if m.type == 'error' else None)
    pg.goto(URL or 'http://127.0.0.1:8834/index.html', wait_until='load', timeout=120000)
    pg.wait_for_timeout(2400)
    pg.evaluate("""() => {
      const p = document.getElementById('scr-title'); if (p) p.classList.add('hidden');
      const s = document.getElementById('scr-select'); if (s) s.classList.remove('hidden');
      PARTUI.openPart('1');
    }""")
    pg.wait_for_timeout(500)

    base = '/workspace/badge-shots'
    # 1) 1부 화면 카드
    r = pg.evaluate(CHECK_GRID, '#char-grid')
    audit(rep, tag, 'part1', (r['ids'], r['wip']), r['wip'], fails, r['rows'])
    for o in r['overlap']:
        fails.append('[%s] part1 카드 %s — 배지가 %s 와 겹침' % (tag, o['id'], o['hit']))
    pg.screenshot(path='%s/%s_%s_part1.png' % (OUT, TAG, tag))

    # 2) 전체 · 2~6부 탭
    for part in ['all', '2', '3', '4', '5', '6']:
        pg.evaluate("(p) => PARTUI.openPart(p)", part)
        pg.wait_for_timeout(520)
        r = pg.evaluate(CHECK_GRID, '#p345-grid')
        audit(rep, tag, 'part-' + part, (r['ids'], r['wip']), r['wip'], fails, r['rows'])
        for o in r['overlap']:
            fails.append('[%s] %s 카드 %s — 배지가 %s 와 겹침' % (tag, part, o['id'], o['hit']))
        pg.screenshot(path='%s/%s_%s_part%s.png' % (OUT, TAG, tag, part))

    # 3) 미완성 캐릭터를 실제로 골라 배틀 시작 (표시만 — 플레이는 그대로)
    pg.evaluate("() => PARTUI.openPart('2')")
    pg.wait_for_timeout(400)
    pg.evaluate("() => document.querySelector('#p345-grid .card[data-id=\"caesar\"]').click()")
    pg.wait_for_timeout(400)
    rep[tag]['pick_caesar'] = pg.evaluate("""() => ({
      sel: (document.querySelector('#p345-grid .card.sel') || {}).dataset ?
           document.querySelector('#p345-grid .card.sel').dataset.id : null,
      detail: (document.querySelector('#p345-detail .d-name') || {}).textContent || '',
      dwip: (document.querySelector('#p345-detail .dwip') || {}).textContent || null,
      disabled: document.querySelector('#p345-grid .card[data-id="caesar"]').disabled })""")
    if rep[tag]['pick_caesar']['sel'] != 'caesar' or rep[tag]['pick_caesar']['dwip'] != '미완성':
        fails.append('[%s] 시저 선택/상세 배지 실패: %s' % (tag, rep[tag]['pick_caesar']))
    pg.screenshot(path='%s/%s_%s_caesar_detail.png' % (OUT, TAG, tag))
    pg.click('#btn-start')
    for _ in range(40):
        pg.wait_for_timeout(500)
        if pg.evaluate("() => !!GS.B"):
            break
    pg.wait_for_timeout(900)
    st = pg.evaluate("""() => GS.B ? { player: GS.B.player.char.id, mode: GS.B.mode,
      balls: GS.B.balls.map(b => b.char.id) } : null""")
    rep[tag]['battle'] = st
    if not st or st['player'] != 'caesar':
        fails.append('[%s] 미완성 캐릭터로 배틀 시작 실패: %s' % (tag, st))
    try:
        pg.screenshot(path='%s/%s_%s_battle_caesar.png' % (OUT, TAG, tag), timeout=15000)
    except Exception as e:
        rep[tag]['battle_shot'] = 'skip: %s' % e
    pg.evaluate("() => { if (GS.B) GS.B.over = true; UI.toSelect(); PARTUI.openPart('1'); }")
    pg.wait_for_timeout(700)

    # 4) 상대 선택 (1부 · 2부)
    r = pg.evaluate("""() => [...document.querySelectorAll('#opp-wrap .opp')]
      .map(e => ({ id: e.dataset.id, wip: !!e.querySelector('.pwip') }))""")
    audit(rep, tag, 'opp-1', ([x['id'] for x in r], [x['id'] for x in r if x['wip']]), None, fails)
    pg.evaluate("() => PARTUI.openPart('2')")
    pg.wait_for_timeout(450)
    r = pg.evaluate("""() => [...document.querySelectorAll('#p345-opp .opp')]
      .map(e => ({ id: e.dataset.id, wip: !!e.querySelector('.pwip') }))""")
    audit(rep, tag, 'opp-2', ([x['id'] for x in r], [x['id'] for x in r if x['wip']]), None, fails)
    pg.screenshot(path='%s/%s_%s_opp2.png' % (OUT, TAG, tag))
    pg.evaluate("() => PARTUI.openPart('1')")
    pg.wait_for_timeout(350)

    # 5) 뱀서류 선택 화면 — 탭마다
    pg.evaluate("""() => { if (typeof UI !== 'undefined' && UI.setMode) UI.setMode('survive'); VSPICK.open(); }""")
    pg.wait_for_timeout(700)
    for t in ['all', '1', '2', '3', '4', '5', '6']:
        pg.evaluate("(t) => VSPICK.tab(t)", t)
        pg.wait_for_timeout(320)
        r = pg.evaluate(CHECK_GRID, '#vsp-grid')
        audit(rep, tag, 'vsp-' + t, (r['ids'], r['wip']), r['wip'], fails, r['rows'])
        for o in r['overlap']:
            fails.append('[%s] 뱀서류 %s 카드 %s — 배지가 %s 와 겹침' % (tag, t, o['id'], o['hit']))
        pg.screenshot(path='%s/%s_%s_vsp_%s.png' % (OUT, TAG, tag, t))
    # 뱀서류에서 미완성 캐릭터 선택 유지
    rep[tag]['vsp_pick'] = pg.evaluate("""() => { VSPICK.tab('2'); VSPICK.setPick('caesar');
      return { pick: VSPICK.pick() }; }""")
    if rep[tag]['vsp_pick']['pick'] != 'caesar':
        fails.append('[%s] 뱀서류에서 시저 선택 실패: %s' % (tag, rep[tag]['vsp_pick']))
    pg.evaluate("() => { VSPICK.close(); UI.setMode('1v1'); }")
    pg.wait_for_timeout(400)

    # 6) 온라인 방 선택 — 로비·방 패널을 펴서 실제 화면으로
    pg.evaluate("""() => { NETUI.showLobby();
      if (NETUI.el.rooms) NETUI.el.rooms.classList.add('hidden');
      if (NETUI.el.room) NETUI.el.room.classList.remove('hidden'); }""")
    pg.wait_for_timeout(400)
    for t in ['all', '1', '2', '3', '4', '5', '6']:
        pg.evaluate("(t) => { NETUI.pickPart = t; NETUI.renderPicks(); }", t)
        pg.wait_for_timeout(300)
        r = pg.evaluate(CHECK_PICK, '#pick-grid')
        audit(rep, tag, 'online-' + t, ([x['id'] for x in r], [x['id'] for x in r if x['wip']]), None, fails)
        pg.screenshot(path='%s/%s_%s_online_%s.png' % (OUT, TAG, tag, t))
    pg.evaluate("""() => { NETUI.show('scr-select'); PARTUI.openPart('1');
      if (UI.setMode) UI.setMode('2v2'); }""")
    pg.wait_for_timeout(650)
    r = pg.evaluate("""() => [...document.querySelectorAll('.ts-pick-grid .ts-p')]
      .map(e => ({ id: e.dataset.id, wip: !!e.querySelector('.pwip') }))""")
    audit(rep, tag, 'team22', ([x['id'] for x in r], [x['id'] for x in r if x['wip']]), None, fails)
    pg.screenshot(path='%s/%s_%s_team22.png' % (OUT, TAG, tag))

    rep[tag]['errs'] = errs[:8]
    for e in errs[:8]:
        fails.append('[%s] %s' % (tag, e))
    pg.close()


def main():
    os.makedirs(OUT, exist_ok=True)
    if not URL:
        serve(ROOT, 8834)
    rep, fails = {}, []
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=EXE, args=['--no-sandbox', '--disable-dev-shm-usage',
                                                        '--autoplay-policy=no-user-gesture-required'])
        for W, H, tag in VIEWS:
            run(b, W, H, tag, rep, fails)
        b.close()
    prev = {}
    pf = '%s/%s_report.json' % (OUT, TAG)
    if os.path.exists(pf):
        try: prev = json.load(open(pf, encoding='utf-8'))
        except Exception: prev = {}
    prev.update(rep)
    open(pf, 'w', encoding='utf-8').write(json.dumps(prev, ensure_ascii=False, indent=1))
    print(json.dumps(rep, ensure_ascii=False, indent=1)[:6000])
    print('\n=== FAILS: %d ===' % len(fails))
    for f in fails:
        print(f)
    return 1 if fails else 0


sys.exit(main())
