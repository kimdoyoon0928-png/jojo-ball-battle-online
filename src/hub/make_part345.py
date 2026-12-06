#!/usr/bin/env python3
"""minjun의 1~6부 허브 안에 인라인 문자열로 들어 있던 3·4·5부 게임을
독립 파일 part345.html 로 꺼내고, 부(Part)별 로스터 분리를 넣는다.

원본 게임 코드는 그대로 두고 아래만 더한다.
  - PART_CHARS / PART_META 데이터
  - setPart()  : ?part=3|4|5 로 들어오면 그 부 캐릭터만 보이게
  - ?l= ?r=    : 시작 매치업 지정
"""
import json
import re
import sys

SRC = '/workspace/.build/minjun-all-parts.html'  # 형이 보내 준 jojo-all-parts.html 원본 (3.4MB, 저장소에는 없음)
DST = '/workspace/.build/jojo-pages-repo/part345.html'

lines = open(SRC, encoding='utf-8').read().split('\n')
line = lines[244].strip()
assert line.startswith('part345:'), line[:40]
lit = line[len('part345:'):].strip().rstrip(',')
html = json.loads(lit)
assert html.startswith('<!DOCTYPE html>') and html.rstrip().endswith('</html>')


def rep(old, new, count=1):
    global html
    n = html.count(old)
    if n != count:
        sys.exit('anchor %r expected %d got %d' % (old[:60], count, n))
    html = html.replace(old, new, count)


# ---------------------------------------------------------------- 1) 데이터
rep("var CHAR_KEYS = ['jotaro', 'dio', 'giorno', 'josuke'];",
    """var CHAR_KEYS = ['jotaro', 'dio', 'giorno', 'josuke'];

/* --------------------------- 부(Part)별 로스터 ---------------------------
   허브에서 part345.html?part=3|4|5 로 열리면 그 부에 나오는 캐릭터만
   왼쪽·오른쪽 두 칸에 뜬다. part 파라미터가 없으면 예전처럼 4인 전부. */
var PART_CHARS = {
  '3': ['jotaro', 'dio'],
  '4': ['josuke', 'jotaro'],
  '5': ['giorno']
};
var PART_META = {
  '3': {
    cap: '3부 · 스타더스트 크루세이더즈',
    note: '필살기: 죠타로는 체력 30 이하에서 <b>스타 플래티나 더 월드</b>(3초 정지),<br>DIO는 25 이하에서 <b>로드롤러</b>(시간을 멈추고 30 데미지)로 싸운다.'
  },
  '4': {
    cap: '4부 · 다이아몬드는 부서지지 않는다',
    note: '필살기: 죠스케는 <b>도라라라라 러쉬·유리병 투척 수복 강타</b>로,<br>죠타로는 체력 30 이하에서 <b>스타 플래티나 더 월드</b>(3초 정지)로 싸운다.'
  },
  '5': {
    cap: '5부 · 황금의 바람',
    note: '필살기: 죠르노는 <b>무다러쉬·감각 폭주 강펀치</b>로 싸운다.<br>같은 죠르노끼리 붙는 미러 매치.'
  }
};
var PART = null;""")

# ---------------------------------------------------------------- 2) 노드 참조
rep("var mClose = document.getElementById('mClose');",
    """var mClose = document.getElementById('mClose');
var mNote = document.querySelector('#matchup .mnote');""")

# ---------------------------------------------------------------- 3) setPart + syncMatchupUI
rep("""function syncMatchupUI(){
  var sides = ['left', 'right'], i, k;""",
    """function setPart(part, l, r){
  part = part === undefined || part === null ? '' : String(part);
  var list = PART_CHARS[part] || null;
  PART = list ? part : null;
  var sides = ['left', 'right'], i, k;
  for(i = 0; i < sides.length; i++){
    for(k = 0; k < CHAR_KEYS.length; k++){
      var el = MCH_BTN[sides[i] + ':' + CHAR_KEYS[k]];
      if(!el) continue;
      var show = !list || list.indexOf(CHAR_KEYS[k]) >= 0;
      el.style.display = show ? '' : 'none';
    }
  }
  if(list){
    if(l && list.indexOf(l) >= 0) G.pick.left = l;
    else if(list.indexOf(G.pick.left) < 0) G.pick.left = list[0];
    if(r && list.indexOf(r) >= 0) G.pick.right = r;
    else if(list.indexOf(G.pick.right) < 0) G.pick.right = list[list.length - 1];
    if(mSub) mSub.textContent = PART_META[part].cap;
    if(mNote) mNote.innerHTML = PART_META[part].note;
  }
  syncMatchupUI();
  return { part: PART, left: G.pick.left, right: G.pick.right };
}

function syncMatchupUI(){
  var sides = ['left', 'right'], i, k;""")

# ---------------------------------------------------------------- 4) chooseChar 가드
rep("""function chooseChar(side, ch){
  if(!CHARS[ch]) return;""",
    """function chooseChar(side, ch){
  if(!CHARS[ch]) return;
  if(PART && PART_CHARS[PART].indexOf(ch) < 0) return;""")

# ---------------------------------------------------------------- 5) __jjb 공개
rep("  setMatchup: function(l, r){",
    """  setPart: setPart,
  part: function(){ return PART; },
  setMatchup: function(l, r){""")

# ---------------------------------------------------------------- 6) 시작 시 ?part= 적용
rep("""loadImages();
layout();
newMatch(undefined, G.pick.left, G.pick.right);""",
    """(function initPartFromURL(){
  try{
    var q = new URLSearchParams(location.search || '');
    var p = q.get('part');
    if(p && PART_CHARS[p]) setPart(p, q.get('l'), q.get('r'));
  }catch(e){}
})();

loadImages();
layout();
newMatch(undefined, G.pick.left, G.pick.right);""")

# =====================================================================
# 수동 조작 — 조이스틱 + 스킬/필살기/기본 공격 버튼, 기본값 수동
# =====================================================================

# ---------------------------------------------------------------- CSS
# ---------------------------------------------------------------- 파비콘 (없으면 /favicon.ico 404)
rep('<meta name="theme-color" content="#07040e">',
    '<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 '
    'viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🥊</text></svg>">\n'
    '<meta name="theme-color" content="#07040e">')

rep('</style>\n</head>', """  /* ---------------- 수동 조작 (조이스틱 · 스킬 버튼) ---------------- */
  #stick{
    position:fixed;left:14px;bottom:calc(env(safe-area-inset-bottom, 0px) + 62px);
    width:118px;height:118px;z-index:12;border-radius:50%;touch-action:none;pointer-events:auto;
    background:radial-gradient(circle at 50% 45%,rgba(150,110,240,0.20),rgba(8,5,16,0.40) 72%);
    border:1.5px solid rgba(170,140,255,0.32);box-shadow:inset 0 0 26px rgba(0,0,0,0.5);
    opacity:.72;transition:opacity .12s ease,border-color .12s ease;
  }
  #stick.hide{display:none;}
  #stick.on{opacity:1;border-color:rgba(255,220,150,0.62);box-shadow:0 0 20px rgba(190,140,255,0.35),inset 0 0 26px rgba(0,0,0,0.5);}
  #stick::after{
    content:'';position:absolute;inset:18%;border-radius:50%;border:1px dashed rgba(190,165,255,0.28);
    pointer-events:none;
  }
  #stick .knob{
    position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;
    background:radial-gradient(circle at 34% 28%,#fff4c8,#e0b23a 46%,#8a4dff 100%);pointer-events:none;
    border:1.5px solid rgba(255,240,190,0.75);
    box-shadow:0 0 14px rgba(190,140,255,0.6),inset 0 -3px 8px rgba(0,0,0,0.3);
  }
  #stick .lbl{position:absolute;left:0;right:0;bottom:-15px;text-align:center;
    font:800 9.5px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;
    color:#8d7fb3;letter-spacing:.14em;pointer-events:none;}
  #pad{
    position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom, 0px) + 62px);z-index:12;
    display:grid;grid-template-columns:64px 64px;grid-template-areas:"skb ult" "rush basic";
    gap:9px;pointer-events:none;justify-items:center;align-items:center;
  }
  #pad.hide{display:none;}
  .padbtn{
    pointer-events:auto;position:relative;overflow:hidden;appearance:none;border-radius:50%;
    width:64px;height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;
    font:800 10px/1.1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;
    letter-spacing:-0.3px;text-align:center;padding:0 3px;
    background:rgba(22,14,40,0.84);border:1.5px solid rgba(170,140,255,0.34);color:#e2d8ff;
    backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
    box-shadow:0 6px 18px rgba(0,0,0,0.45);transition:transform .07s ease;
  }
  .padbtn:active{transform:scale(0.93);}
  .padbtn .nm{display:block;white-space:normal;word-break:keep-all;line-height:1.08;}
  .padbtn.ult .nm{font-size:9px;letter-spacing:-0.4px;}
  .padbtn.skb .nm{font-size:9.5px;letter-spacing:-0.4px;}
  .padbtn .cd{display:block;font-size:9px;font-weight:800;opacity:.78;margin-top:2px;height:11px;letter-spacing:0;}
  .padbtn .bar{position:absolute;left:0;bottom:0;height:3px;background:currentColor;opacity:.55;width:0;}
  .padbtn.skb{grid-area:skb;}
  .padbtn.ult{grid-area:ult;}
  .padbtn.rush{grid-area:rush;}
  .padbtn.basic{grid-area:basic;width:74px;height:74px;border-color:rgba(255,220,160,0.52);
    background:radial-gradient(circle at 35% 28%,rgba(116,64,26,0.94),rgba(26,12,22,0.96));color:#ffe6b8;
    font-size:11px;box-shadow:0 6px 20px rgba(0,0,0,0.5),0 0 16px -6px rgba(255,200,110,0.75);}
  .padbtn.sj{border-color:rgba(178,120,255,0.62);background:rgba(38,18,64,0.88);color:#d9bcff;}
  .padbtn.sd{border-color:rgba(255,196,80,0.62);background:rgba(54,36,8,0.88);color:#ffdf9c;}
  .padbtn.sg{border-color:rgba(255,150,205,0.62);background:rgba(56,16,42,0.88);color:#ffd0ea;}
  .padbtn.sjs{border-color:rgba(120,235,215,0.64);background:rgba(7,48,45,0.9);color:#b6fff2;}
  .padbtn.ready{box-shadow:0 0 20px rgba(200,140,255,0.5);}
  .padbtn.ready.sd{box-shadow:0 0 20px rgba(255,190,70,0.5);}
  .padbtn.ready.sg{box-shadow:0 0 20px rgba(255,120,190,0.5);}
  .padbtn.ready.sjs{box-shadow:0 0 20px rgba(60,220,200,0.5);}
  .padbtn.cool{opacity:.72;}
  .padbtn.basic.cool{opacity:.78;}
  @media (orientation:landscape) and (max-height:520px){
    #stick{width:96px;height:96px;bottom:calc(env(safe-area-inset-bottom, 0px) + 54px);left:8px;}
    #stick .knob{width:44px;height:44px;margin:-22px 0 0 -22px;}
    #pad{grid-template-columns:54px 54px;gap:7px;right:8px;bottom:calc(env(safe-area-inset-bottom, 0px) + 54px);}
    .padbtn{width:54px;height:54px;font-size:9px;}
    .padbtn.basic{width:62px;height:62px;font-size:10px;}
  }
</style>
</head>""")

# ---------------------------------------------------------------- HTML
rep('''  <div id="skillRow" class="row hide">
    <button id="btnSkillA" class="skill sj"><span class="nm">👊 오라러쉬</span><span class="cd"></span><span class="bar"></span></button>
    <button id="btnSkillB" class="skill sj"><span class="nm">☝️ 스타핑거</span><span class="cd"></span><span class="bar"></span></button>
  </div>
''', '')

rep('''    <button id="btnRestart" class="pill">↻ 다시</button>
  </div>
</div>''',
    '''    <button id="btnRestart" class="pill">↻ 다시</button>
  </div>
</div>

<div id="stick" class="hide"><div class="knob"></div><span class="lbl">이동</span></div>

<div id="pad" class="hide">
  <button id="btnSkillB" class="padbtn skb sj"><span class="nm">스킬</span><span class="cd"></span><span class="bar"></span></button>
  <button id="btnUlt" class="padbtn ult sj"><span class="nm">필살기</span><span class="cd"></span><span class="bar"></span></button>
  <button id="btnSkillA" class="padbtn rush sj"><span class="nm">러시</span><span class="cd"></span><span class="bar"></span></button>
  <button id="btnBasic" class="padbtn basic sj"><span class="nm">기본<br>공격</span><span class="cd"></span><span class="bar"></span></button>
</div>''')

# ---------------------------------------------------------------- 기본 공격 수치
rep('  ultAt: { jotaro: 30, dio: 25 },',
    '''  /* ---------------- 기본 공격 (수동 조작) ---------------- */
  jabCd: 0.55,
  jabRange: 118,     // 이 거리 안이면 주먹이 닿는다
  jabDmg: 3.2,
  jabKnock: 190,
  ultAt: { jotaro: 30, dio: 25 },''')

# ---------------------------------------------------------------- 노드 참조
rep("var skillRow = document.getElementById('skillRow');",
    """var padEl = document.getElementById('pad');
var stickEl = document.getElementById('stick');
var stickKnob = stickEl ? stickEl.querySelector('.knob') : null;
var btnBasic = document.getElementById('btnBasic');
var btnUlt = document.getElementById('btnUlt');
var predictRow = document.getElementById('predictRow');
var ULT_LABEL = { jotaro: '스타 플래티나<br>더 월드', dio: '로드롤러' };""")

# ---------------------------------------------------------------- 기본값: 수동
rep("  manual: 0,                 // 0 관전, 1 왼쪽, 2 오른쪽",
    """  manual: 1,                 // 1 = 직접 조작(기본), 0 = AUTO 관전
  joy: { x: 0, y: 0, on: false },   // 조이스틱 입력(-1~1)""")

rep('    rushCd: 0, rush: null, skillCd: 0, dashCool: 0,',
    '    rushCd: 0, rush: null, skillCd: 0, dashCool: 0, jabCd: 0,')

# ---------------------------------------------------------------- 조이스틱 조향
rep('''function steer(b, opp, dt){
  if(b.rush) return;''',
    '''function steer(b, opp, dt){
  if(b.rush) return;
  /* 수동 플레이어가 조이스틱을 잡고 있으면 그 방향으로 빠르게 꺾는다 */
  if(isHuman(b) && G.joy && G.joy.on){
    var jl = Math.hypot(G.joy.x, G.joy.y);
    if(jl > 0.12){
      var spJ = speedOf(b);
      var wantJ = Math.atan2(G.joy.y, G.joy.x);
      var curJ = Math.atan2(b.vy, b.vx);
      var dJ = ((wantJ - curJ + Math.PI * 3) % TAU) - Math.PI;
      var naJ = curJ + clamp(dJ, -8.5 * dt, 8.5 * dt);
      b.vx = Math.cos(naJ) * spJ;
      b.vy = Math.sin(naJ) * spJ;
      return;
    }
  }''')

# ---------------------------------------------------------------- 쿨다운 감소
rep('''  if(!isFrozenNow(L)){
    L.rushCd = Math.max(0, L.rushCd - dt);
    L.skillCd = Math.max(0, L.skillCd - dt);
  }
  if(!isFrozenNow(R)){
    R.rushCd = Math.max(0, R.rushCd - dt);
    R.skillCd = Math.max(0, R.skillCd - dt);
  }''',
    '''  if(!isFrozenNow(L)){
    L.rushCd = Math.max(0, L.rushCd - dt);
    L.skillCd = Math.max(0, L.skillCd - dt);
    L.jabCd = Math.max(0, L.jabCd - dt);
  }
  if(!isFrozenNow(R)){
    R.rushCd = Math.max(0, R.rushCd - dt);
    R.skillCd = Math.max(0, R.skillCd - dt);
    R.jabCd = Math.max(0, R.jabCd - dt);
  }''')

# ---------------------------------------------------------------- 필살기는 수동이면 손으로
rep('''    if(!b || b.ultUsed) continue;
    if(isFrozenNow(b)) continue;     // 영혼이 빠져나간 몸은 필살기도 못 쓴다''',
    '''    if(!b || b.ultUsed) continue;
    if(G.manual !== 0 && isHuman(b)) continue;   // 수동 플레이어의 필살기는 직접 누른다
    if(isFrozenNow(b)) continue;     // 영혼이 빠져나간 몸은 필살기도 못 쓴다''')

# ---------------------------------------------------------------- 기본 공격 / 필살기 함수
rep('''/* ------------------------- 필살기 발동 -------------------------- */
function tryUlts(){''',
    '''/* ------------------------- 기본 공격 -------------------------- */
/* 가까우면 주먹 한 방(짧은 쿨), 멀면 상대 쪽으로 짧게 파고든다. */
function startJab(b){
  if(!b || b.rush || G.state !== 'fight' || sceneBusy() || G.clash.active) return false;
  if(b.jabCd > 0 || isFrozenNow(b)) return false;
  var o = other(b);
  if(!o) return false;
  var dx = o.x - b.x, dy = o.y - b.y;
  var dist = Math.hypot(dx, dy) || 1;
  b.jabCd = CFG.jabCd;
  b.stand.lunge = 0.7;
  G.stats.jabs = (G.stats.jabs || 0) + 1;
  if(dist <= CFG.jabRange){
    var dmg = CFG.jabDmg * rr(0.85, 1.2);
    fistFx(o, b.side);
    pop(o.x + rr(-10, 10), o.y - o.r - 6, String(Math.round(dmg)), C(b).pop, 14);
    o.vx += dx / dist * CFG.jabKnock;
    o.vy += dy / dist * CFG.jabKnock;
    hurt(o, dmg, 'jab');
    G.stats.jabHits = (G.stats.jabHits || 0) + 1;
    G.hitstop = Math.max(G.hitstop, 0.018);
    G.shake = Math.min(12, G.shake + 2.2);
    sfx('hit');
    return true;
  }
  b.vx += dx / dist * 150;
  b.vy += dy / dist * 150;
  b.ring = 1;
  sfx('dash');
  return true;
}

/* ------------------------- 필살기 발동 -------------------------- */
function startUlt(b){
  if(!b || G.state !== 'fight' || sceneBusy() || G.clash.active) return false;
  if(isFrozenNow(b)) return false;
  var ult = C(b).ult;
  if(!ult || b.ultUsed) return false;
  if(b.hp > (CFG.ultAt[b.side] || 0)) return false;
  if(ult === 'sptw') return startSPTW(b);
  if(ult === 'roller') return startRoadRoller(b);
  return false;
}

function tryUlts(){''')

# ---------------------------------------------------------------- updateSkillUI / refreshSkillButtons
rep('''/* skill buttons */
function updateSkillUI(){
  if(G.manual === 0){
    skillRow.classList.add('hide');
    layout();
    return;
  }
  skillRow.classList.remove('hide');
  var b = G.manual === 1 ? balls.left : balls.right;
  if(!b){ skillRow.classList.add('hide'); return; }
  var c = C(b);
  btnSkillA.className = 'skill ' + c.btn;
  btnSkillB.className = 'skill ' + c.btn;
  btnSkillA.querySelector('.nm').textContent = c.rushName;
  btnSkillB.querySelector('.nm').textContent = c.bName;
  layout();
}''',
    '''/* skill buttons */
function updateSkillUI(){
  var human = G.manual !== 0;
  var b = human ? (G.manual === 1 ? balls.left : balls.right) : null;
  var showPad = !!(human && b);
  if(padEl) padEl.classList[showPad ? 'remove' : 'add']('hide');
  if(stickEl) stickEl.classList[showPad ? 'remove' : 'add']('hide');
  if(!showPad){ layout(); return; }
  var c = C(b);
  btnSkillA.className = 'padbtn rush ' + c.btn;
  btnSkillB.className = 'padbtn skb ' + c.btn;
  btnBasic.className = 'padbtn basic ' + c.btn;
  btnUlt.className = 'padbtn ult ' + c.btn;
  btnSkillA.querySelector('.nm').textContent = c.rushName;
  btnSkillB.querySelector('.nm').textContent = c.bName;
  btnBasic.querySelector('.nm').innerHTML = '기본<br>공격';
  btnUlt.querySelector('.nm').innerHTML = ULT_LABEL[b.side] || '필살기';
  refreshSkillButtons();
  layout();
}''')

rep('''function refreshSkillButtons(){
  if(G.manual === 0) return;
  var b = G.manual === 1 ? balls.left : balls.right;
  if(!b) return;
  var c = C(b);
  setSkillState(btnSkillA, b.rushCd, c.rushCd);
  setSkillState(btnSkillB, b.skillCd, c.skillCd);
}''',
    '''function refreshSkillButtons(){
  if(G.manual === 0) return;
  var b = G.manual === 1 ? balls.left : balls.right;
  if(!b) return;
  var c = C(b);
  setSkillState(btnSkillA, b.rushCd, c.rushCd);
  setSkillState(btnSkillB, b.skillCd, c.skillCd);
  setSkillState(btnBasic, b.jabCd || 0, CFG.jabCd);
  var ult = c.ult;
  if(!ult){
    if(btnUlt.style.display !== 'none') btnUlt.style.display = 'none';
    return;
  }
  if(btnUlt.style.display === 'none') btnUlt.style.display = '';
  var need = CFG.ultAt[b.side] || 0;
  var readyUlt = !b.ultUsed && b.hp <= need;
  var cdEl = btnUlt.querySelector('.cd');
  var txt = b.ultUsed ? '사용함' : (readyUlt ? '필살기!' : 'HP ' + need + '↓');
  if(cdEl.textContent !== txt) cdEl.textContent = txt;
  if(readyUlt){
    if(!btnUlt.classList.contains('ready')){ btnUlt.classList.remove('cool'); btnUlt.classList.add('ready'); }
  } else if(!btnUlt.classList.contains('cool')){
    btnUlt.classList.remove('ready'); btnUlt.classList.add('cool');
  }
}''')

# ---------------------------------------------------------------- AUTO 토글
rep('''btnMode.addEventListener('click', function(){
  initAudio();
  G.manual = (G.manual + 1) % 3;
  updateModeUI();
  G.hint = G.manual === 0 ? 0 : 2.6;
  updateSkillUI();
  sfx('dash');
});''',
    '''btnMode.addEventListener('click', function(){
  initAudio();
  G.manual = G.manual === 0 ? 1 : 0;
  G.joy.x = 0; G.joy.y = 0; G.joy.on = false;
  if(stickEl) stickEl.classList.remove('on');
  if(stickKnob) stickKnob.style.transform = 'translate(0,0)';
  updateModeUI();
  updateSkillUI();
  G.hint = G.manual === 0 ? 0 : 3.2;
  sfx('dash');
});''')

rep('''function updateModeUI(){
  btnMode.classList.remove('on', 'gold', 'pink', 'teal');
  if(G.manual === 0){ btnMode.textContent = '👀 관전'; return; }
  var c = CHARS[G.pick[G.manual === 1 ? 'left' : 'right']];
  btnMode.textContent = '👤 ' + c.name;
  var cls = c.pill.split(' ');
  for(var i = 0; i < cls.length; i++) btnMode.classList.add(cls[i]);
}''',
    '''function updateModeUI(){
  btnMode.classList.remove('on', 'gold', 'pink', 'teal');
  if(G.manual === 0){
    btnMode.textContent = '🤖 AUTO';
    btnMode.classList.add('on');
    return;
  }
  var c = CHARS[G.pick[G.manual === 1 ? 'left' : 'right']];
  btnMode.textContent = '🎮 수동 · ' + c.name;
  var cls = c.pill.split(' ');
  for(var i = 0; i < cls.length; i++) btnMode.classList.add(cls[i]);
}''')

# ---------------------------------------------------------------- 조이스틱 + 새 버튼 입력
rep("window.addEventListener('contextmenu', function(e){ e.preventDefault(); });",
    '''/* --------------------------- 조이스틱 ---------------------------- */
var stickId = null;

function stickApply(cx, cy){
  if(!stickEl) return;
  var r = stickEl.getBoundingClientRect();
  var dx = cx - (r.left + r.width / 2);
  var dy = cy - (r.top + r.height / 2);
  var maxR = r.width * 0.33;
  var len = Math.hypot(dx, dy);
  var k = Math.min(1, len / Math.max(1, maxR));
  var ux = len > 0.0001 ? dx / len : 0;
  var uy = len > 0.0001 ? dy / len : 0;
  G.joy.x = ux * k;
  G.joy.y = uy * k;
  G.joy.on = k > 0.12;
  if(stickKnob) stickKnob.style.transform = 'translate(' + (ux * maxR * k).toFixed(1) + 'px,' + (uy * maxR * k).toFixed(1) + 'px)';
}

function stickRelease(){
  stickId = null;
  G.joy.x = 0; G.joy.y = 0; G.joy.on = false;
  if(stickEl) stickEl.classList.remove('on');
  if(stickKnob) stickKnob.style.transform = 'translate(0,0)';
}

if(stickEl){
  stickEl.addEventListener('pointerdown', function(e){
    initAudio();
    if(G.manual === 0) return;
    stickId = e.pointerId;
    stickEl.classList.add('on');
    try{ stickEl.setPointerCapture(e.pointerId); }catch(err){}
    stickApply(e.clientX, e.clientY);
    e.preventDefault();
    e.stopPropagation();
  });
  stickEl.addEventListener('pointermove', function(e){
    if(stickId !== e.pointerId) return;
    stickApply(e.clientX, e.clientY);
    e.preventDefault();
  });
  stickEl.addEventListener('pointerup', function(e){
    if(stickId !== null && e.pointerId !== stickId) return;
    stickRelease();
  });
  stickEl.addEventListener('pointercancel', stickRelease);
  stickEl.addEventListener('lostpointercapture', stickRelease);
}

btnBasic.addEventListener('click', function(){
  initAudio();
  if(G.manual === 0 || G.state !== 'fight' || G.paused) return;
  var b = G.manual === 1 ? balls.left : balls.right;
  if(!b) return;
  if(!startJab(b)) sfx('bounce');
});

btnUlt.addEventListener('click', function(){
  initAudio();
  if(G.manual === 0 || G.state !== 'fight' || G.paused) return;
  var b = G.manual === 1 ? balls.left : balls.right;
  if(!b) return;
  if(!startUlt(b)){
    var need = CFG.ultAt[b.side] || 0;
    pop(b.x, b.y - b.r - 30, b.ultUsed ? '필살기는 한 번뿐!' : 'HP ' + need + ' 이하에서!', '#ffd0a0', 13);
    sfx('bounce');
  }
});

window.addEventListener('contextmenu', function(e){ e.preventDefault(); });''')

# ---------------------------------------------------------------- 안내 문구 / 예측 줄 / 테스트 훅
rep("  ctx.fillText('화면을 밀어 대시!  아래 버튼으로 스킬!', W / 2, ARENA.y + ARENA.h - 26);",
    "  ctx.fillText('왼쪽 스틱으로 이동!  오른쪽 버튼으로 공격!', W / 2, ARENA.y + ARENA.h - 26);")

rep('''function updatePredictUI(){
  if(G.prediction || G.state === 'over') predictRow.classList.add('hide');
  else predictRow.classList.remove('hide');''',
    '''function updatePredictUI(){
  if(G.prediction || G.state === 'over' || G.manual !== 0) predictRow.classList.add('hide');
  else predictRow.classList.remove('hide');''')

rep('  setPart: setPart,',
    '''  setPart: setPart,
  startJab: startJab,
  startUlt: startUlt,
  joy: function(){ return { x: G.joy.x, y: G.joy.y, on: G.joy.on }; },''')

rep('''loadImages();
layout();
newMatch(undefined, G.pick.left, G.pick.right);''',
    '''loadImages();
layout();
newMatch(undefined, G.pick.left, G.pick.right);
G.hint = G.manual === 0 ? 0 : 3.2;''')

open(DST, 'w', encoding='utf-8').write(html)
print('wrote', DST, len(html.encode('utf-8')), 'bytes')
