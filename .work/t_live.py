#!/usr/bin/env python3
"""라이브 검증 — 스테이지 선택 · 뱀서류 웨이브 · 코인/상점 · BGM · 오류 0건."""
import os, glob, json, sys, time
from playwright.sync_api import sync_playwright

DL = '/workspace/.build/browsers/syslibs/usr/lib/x86_64-linux-gnu'
os.environ['LD_LIBRARY_PATH'] = DL + ':' + ':'.join(glob.glob(DL + '/*'))
URL = 'https://kimdoyoon0928-png.github.io/jojo-ball-battle-online/index.html?cb=%d' % int(time.time())
W = int(sys.argv[1]) if len(sys.argv) > 1 else 412
H = int(sys.argv[2]) if len(sys.argv) > 2 else 915
TAG = '%dx%d' % (W, H)
out = {}; errs = []

def shot(pg, name):
    p = '/workspace/downloads/live_%s_%s.png' % (name, TAG)
    pg.screenshot(path=p)
    return p

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/workspace/.build/browsers/chrome-linux64/chrome',
                          args=['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'])
    ctx = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=2, has_touch=True, is_mobile=True)
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('pageerror ' + str(e)))
    pg.on('console', lambda m: errs.append('console ' + m.text[:200]) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    pg.goto(URL, wait_until='load', timeout=240000)
    pg.wait_for_timeout(4000)
    r = {}
    r['title'] = shot(pg, 'title')
    r['bgm_before'] = pg.evaluate("() => __mix().bgm")
    if pg.evaluate("() => !document.getElementById('scr-title').classList.contains('hidden')"):
        pg.evaluate("() => document.getElementById('btn-play').click()")
        pg.wait_for_timeout(900)
    pg.wait_for_timeout(1200)
    r['bgm_after_touch'] = pg.evaluate("() => __mix().bgm")
    pg.evaluate("() => UI.setMode('survive')")
    pg.wait_for_timeout(400)
    pg.evaluate("() => document.getElementById('btn-start').click()")
    pg.wait_for_timeout(1000)
    r['stages_open'] = pg.evaluate("() => !document.getElementById('vs-stages').classList.contains('hidden')")
    r['stage_cards'] = pg.evaluate("() => [...document.querySelectorAll('.st-card')].map(e => e.dataset.no + (e.classList.contains('open')?'O':'L'))")
    r['stage_shot'] = shot(pg, 'stages')
    pg.evaluate("() => document.querySelector('.st-card[data-no=\"2\"]').click()")
    pg.wait_for_timeout(400)
    r['locked_msg'] = pg.evaluate("() => document.getElementById('banner').textContent")
    pg.evaluate("() => document.querySelector('.st-card[data-no=\"1\"]').click()")
    pg.wait_for_timeout(1800)
    r['battle'] = pg.evaluate("() => ({screen: __game.GS.screen, mode: __game.GS.mode, wave: __game.vs() && __game.vs().wave, total: __game.vs() && __game.vs().waveTotal})")
    # 20초 실제 플레이 (👊 연타 + 카드 선택)
    bx = pg.evaluate("() => { const r=document.getElementById('act-basic').getBoundingClientRect(); return [r.x+r.width/2, r.y+r.height/2]; }")
    for i in range(70):
        if pg.evaluate("() => __game.vsCardsOpen()"):
            pg.evaluate("() => __game.vsCard(0)")
            pg.wait_for_timeout(110)
        pg.touchscreen.tap(bx[0], bx[1])
        pg.wait_for_timeout(200)
    r['played'] = pg.evaluate("() => { const v=__game.vs(); return {wave:v.wave, remain:v.remain, kills:v.kills, coin:v.coin, lv:v.party[0].lv, hp:v.party[0].hp}; }")
    r['kinds'] = pg.evaluate("() => { const V=VSURV._V(); const m={}; for (const f of V.foes) m[f.kind]=(m[f.kind]||0)+1; return m; }")
    r['battle_shot'] = shot(pg, 'battle')
    r['bgm_battle'] = pg.evaluate("() => __mix().bgm")
    # 상점
    chip = pg.evaluate("() => { const r=document.getElementById('vs-coin-chip').getBoundingClientRect(); return [r.x+r.width/2, r.y+r.height/2]; }")
    pg.touchscreen.tap(chip[0], chip[1])
    pg.wait_for_timeout(500)
    r['shop_open'] = pg.evaluate("() => !document.getElementById('vs-shop').classList.contains('hidden')")
    r['shop_shot'] = shot(pg, 'shop')
    btn = pg.evaluate("() => { const e=document.querySelector('.vsb[data-k=\"atk\"]'); if(!e) return null; const r=e.getBoundingClientRect(); return [r.x+r.width/2, r.y+r.height/2]; }")
    if btn:
        bef = pg.evaluate("() => ({coin: __game.vs().coin, atk: __game.vs().shop.atk})")
        pg.touchscreen.tap(btn[0], btn[1])
        pg.wait_for_timeout(500)
        aft = pg.evaluate("() => ({coin: __game.vs().coin, atk: __game.vs().shop.atk})")
        r['buy'] = {'before': bef, 'after': aft}
        r['shop_bought_shot'] = shot(pg, 'shop_bought')
    pg.evaluate("() => VSURV.closeShop()")
    # 웨이브 1~4 적 구성 확인 (검증 훅)
    pools = {}
    for w in (1, 4, 5, 15, 25):
        pools['w%d' % w] = pg.evaluate("""(w) => { const V=VSURV._V();
          V.wave=w; V.foes.length=0; V.B.balls=V.B.balls.filter(x=>!x.vsFoe);
          const c={}; for(let i=0;i<80;i++) VSURV._spawn(null,1);
          for(const f of V.foes) c[f.kind]=(c[f.kind]||0)+1; return c; }""", w)
    r['pools'] = pools
    # 30웨이브 최종보스 → 클리어
    pg.evaluate("""() => { const V=VSURV._V(); V.wave=29; V.foes.length=0; V.B.balls=V.B.balls.filter(x=>!x.vsFoe);
        V.waveTotal=V.waveSpawned=1; V.clearT=0.01; }""")
    pg.wait_for_timeout(2500)
    r['w30'] = pg.evaluate("() => { const V=VSURV._V(); const f=V.foes.filter(x=>x.boss||x.midboss)[0]; return {wave:V.wave, boss: f?{nm:f.char.name, hp:Math.round(f.hp), r:Math.round(f.r)}:null}; }")
    r['w30_shot'] = shot(pg, 'final_boss')
    pg.evaluate("""() => { const V=VSURV._V(); V.wave=30;
        for (const f of V.foes) if(!f.dead){ f.hp=1; dealDamage(V.B,f,99999,V.party[0],{raw:true}); }
        V.clearT=0.02; }""")
    pg.wait_for_timeout(2600)
    r['win'] = pg.evaluate("() => ({title: document.getElementById('vr-title').textContent, sub: document.getElementById('vr-sub').textContent, visible: !document.getElementById('vs-result').classList.contains('hidden')})")
    r['win_shot'] = shot(pg, 'win')
    r['bgm_final'] = pg.evaluate("() => __mix().bgm")
    out['res'] = r
    out['errors'] = errs[:15]
    out['error_count'] = len(errs)
    b.close()
print(json.dumps(out, ensure_ascii=False, indent=1))
