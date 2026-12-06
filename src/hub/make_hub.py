#!/usr/bin/env python3
"""minjun의 1~6부 허브(jojo-all-parts.html)를 저장소 루트 index.html 로 만든다.

바꾼 것
  - 1부/3·4·5부 게임을 인라인 문자열(srcdoc) 대신 part1.html / part345.html 로 iframe src 로드
    → index.html 이 3.4MB 에서 수십 KB 로 줄고, 브라우저가 게임 파일을 따로 캐시한다.
  - 3·4·5부는 part345.html?part=N&l=..&r=.. 로 열어 그 부 캐릭터만 고르게 한다.
  - 1부는 게임 상단(HUD)과 겹치지 않게 ← 메인 버튼을 왼쪽 위로 옮긴다.
  - 로딩 표시 추가.
"""
import sys

SRC = '/workspace/.build/minjun-all-parts.html'  # 형이 보내 준 jojo-all-parts.html 원본 (3.4MB, 저장소에는 없음)
DST = '/workspace/.build/jojo-pages-repo/index.html'

src = open(SRC, encoding='utf-8').read()
cut = src.index('<script>\nwindow.__GAMES')
head = src[:cut]
head = head.rstrip('\n')

hub_script = r'''<script>
(function(){
  'use strict';

  /* 부별로 어떤 파일을 여는지. 3·4·5부는 같은 part345.html 이지만
     ?part= 로 그 부 캐릭터만 남긴다. */
  var PART_GAME = {
    '1': {src: 'part1.html?hub=1'},
    '3': {src: 'part345.html?part=3&l=jotaro&r=dio'},
    '4': {src: 'part345.html?part=4&l=josuke&r=jotaro'},
    '5': {src: 'part345.html?part=5&l=giorno&r=giorno'}
  };
  var PART_NAME = {
    '2': {name: '2부 · 전투조류', jp: 'BATTLE TENDENCY'},
    '6': {name: '6부 · 스톤 오션', jp: 'STONE OCEAN'}
  };

  var grid = document.getElementById('grid');
  var stage = document.getElementById('stage');
  var frame = document.getElementById('frame');
  var back = document.getElementById('back');
  var loading = document.getElementById('loading');
  var modal = document.getElementById('modal');
  var mTitle = document.getElementById('m-title');
  var mBody = document.getElementById('m-body');
  var mKicker = document.getElementById('m-kicker');
  var mClose = document.getElementById('m-close');

  function openPart(key){
    var g = PART_GAME[key];
    if(!g) return;
    stopGame();
    stage.classList.toggle('part1', key === '1');
    stage.classList.remove('hidden');
    if(loading) loading.classList.remove('hidden');
    frame.src = g.src;
    try{ history.pushState({part: key}, '', '#part' + key); }catch(e){}
  }

  function stopGame(){
    try{
      var w = frame.contentWindow;
      if(w){
        if(w.__jjb && typeof w.__jjb.stopVoice === 'function') w.__jjb.stopVoice();
        if(w.__jjb && w.__jjb.G) w.__jjb.G.paused = true;
      }
    }catch(e){}
    try{ frame.src = 'about:blank'; }catch(e){}
    if(loading) loading.classList.add('hidden');
    stage.classList.add('hidden');
    stage.classList.remove('part1');
    try{ if(location.hash) history.replaceState(null, '', location.pathname + location.search); }catch(e){}
  }

  function showEmpty(key){
    var info = PART_NAME[key];
    mKicker.textContent = info.jp;
    mTitle.textContent = info.name;
    mBody.innerHTML = '아직 <b>비어 있어</b>. 이 부는 나중에 채울 거야.<br>1부 · 3부 · 4부 · 5부는 지금 바로 할 수 있어.';
    modal.classList.remove('hidden');
  }

  function closeEmpty(){ modal.classList.add('hidden'); }

  frame.addEventListener('load', function(){
    if(loading) loading.classList.add('hidden');
  });

  grid.addEventListener('click', function(ev){
    var card = ev.target.closest ? ev.target.closest('.card') : null;
    if(!card) return;
    var key = card.getAttribute('data-part');
    if(PART_GAME[key]) openPart(key);
    else showEmpty(key);
  });

  back.addEventListener('click', function(){
    stopGame();
    if(history.state && history.state.part){ try{ history.back(); }catch(e){} }
  });
  mClose.addEventListener('click', closeEmpty);
  modal.addEventListener('click', function(ev){ if(ev.target === modal) closeEmpty(); });

  /* 1부 화면 안의 "← 1~6부" 버튼이 보내는 신호 */
  window.addEventListener('message', function(ev){
    if(!ev.data || ev.data.type !== 'jojo-hub-home') return;
    stopGame();
    if(history.state && history.state.part){ try{ history.back(); }catch(e){} }
  });

  window.addEventListener('popstate', function(){
    if(!stage.classList.contains('hidden')) stopGame();
    else if(!modal.classList.contains('hidden')) closeEmpty();
  });

  window.addEventListener('keydown', function(ev){
    if(ev.key === 'Escape'){
      if(!modal.classList.contains('hidden')) closeEmpty();
      else if(!stage.classList.contains('hidden')) back.click();
    }
  });

  /* 주소에 #part3 처럼 남아 있으면 바로 열어 준다 */
  var m = /^#part([1-6])$/.exec(location.hash || '');
  if(m && PART_GAME[m[1]]){
    try{ history.replaceState(null, '', location.pathname + location.search); }catch(e){}
    openPart(m[1]);
  }
})();
</script>
</body>
</html>
'''


def rep(old, new, count=1):
    global head
    n = head.count(old)
    if n != count:
        sys.exit('anchor %r expected %d got %d' % (old[:70], count, n))
    head = head.replace(old, new, count)


# 파비콘 (없으면 /favicon.ico 404)
rep('<meta name="theme-color"',
    '<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 '
    'viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🥊</text></svg>">\n'
    '<meta name="theme-color"')

# 1부: ← 메인 버튼을 HUD 와 겹치지 않는 왼쪽 위로
rep('''/* 1부는 왼쪽 위에 제목·아바타가 있어서 오른쪽 위(장식 카나 자리, 전투 중엔 미니 버튼 아래)로 옮긴다 */
#stage.part1 #back{left:auto;right:8px;top:calc(env(safe-area-inset-top,0px) + 52px);opacity:.9}''',
    '''/* 1부는 HUD(체력바·미니 버튼)가 위를 꽉 채우고 있어 허브 버튼을 겹치지 않는다.
   1부 화면 안의 "← 1~6부" 버튼이 postMessage 로 돌아오라고 알려 준다. */
#stage.part1 #back{display:none}

/* ===================== LOADING ===================== */
#loading{position:absolute;inset:0;z-index:25;display:flex;flex-direction:column;align-items:center;
  justify-content:center;gap:12px;background:#07040d;color:#ffe9a8;font-size:12.5px;font-weight:800;
  letter-spacing:.02em}
#loading.hidden{display:none!important}
#loading .sp{width:34px;height:34px;border-radius:50%;border:3px solid rgba(242,194,48,.22);
  border-top-color:var(--gold);animation:lspin .8s linear infinite}
@keyframes lspin{to{transform:rotate(360deg)}}''')

# 헤더 소개 / 카드 설명
rep('<p class="sub">형이 만든 <b>1부</b>랑 내가 만든 <b>3·4·5부</b>를 한 파일에 모았어. 부를 고르면 바로 시작돼.</p>',
    '<p class="sub">형이 만든 <b>1부</b>랑 내가 만든 <b>3·4·5부</b>를 한데 모았어. 부를 고르면 그 부 캐릭터만 나와.</p>')

rep('<div class="who">파문술사 vs 흡혈귀 · <em>12인</em> 공 싸움</div>',
    '<div class="who"><em>죠나단</em> · 체페리 · DIO 3인 · <em>온라인</em> 2인 대전</div>')
rep('<div class="who"><em>죠타로</em> · DIO · 죠르노 · 죠스케</div>',
    '<div class="who"><em>죠타로</em> · DIO</div>')
rep('<div class="who"><em>죠스케</em> · 죠타로 · DIO · 죠르노</div>',
    '<div class="who"><em>죠스케</em> · 죠타로</div>')
rep('<div class="who"><em>죠르노</em> · DIO · 죠타로 · 죠스케</div>',
    '<div class="who"><em>죠르노</em> (미러 매치)</div>')

# 안내문
rep('''      <span class="dot">◆</span> 1부는 <b>형이 만든 게임 그대로</b>, 3·4·5부는 <b>내가 만든 게임 그대로</b> 열려.
      3부는 죠타로 vs DIO, 4부는 죠스케 vs 죠타로, 5부는 죠르노 vs DIO가 골라진 채로 시작돼(다른 캐릭터로 바꿔도 돼).<br>''',
    '''      <span class="dot">◆</span> 1부는 <b>형이 만든 최신판</b>(죠나단·체페리·DIO 3인 + 온라인 2인 대전),
      3·4·5부는 <b>내가 만든 게임 그대로</b> 열려. 부마다 그 부 캐릭터만 나와.<br>
      <span class="dot">◆</span> 3부는 <b>죠타로 vs DIO</b>, 4부는 <b>죠스케 vs 죠타로</b>, 5부는 <b>죠르노 vs 죠르노</b>(미러)로 시작돼.<br>''')

rep('<span class="dot">◆</span> 게임 화면 왼쪽 위 <b>← 메인</b>을 누르면 언제든 여기로 돌아와. 폰에서는 한 번 터치하면 소리가 나.',
    '<span class="dot">◆</span> 게임 화면 <b>← 메인</b>을 누르면 언제든 여기로 돌아와. 폰에서는 한 번 터치하면 소리가 나.')

# 로딩 레이어
rep('''  <iframe id="frame" title="죠죠 공 싸움 게임" allow="autoplay; fullscreen; gamepad"></iframe>
  <button id="back" type="button" aria-label="메인 메뉴로"><span class="ar">←</span>메인</button>''',
    '''  <iframe id="frame" title="죠죠 공 싸움 게임" allow="autoplay; fullscreen; gamepad"></iframe>
  <button id="back" type="button" aria-label="메인 메뉴로"><span class="ar">←</span>메인</button>
  <div id="loading" class="hidden"><div class="sp"></div><span>불러오는 중…</span></div>''')

open(DST, 'w', encoding='utf-8').write(head + '\n\n' + hub_script)
print('wrote', DST, len((head + hub_script).encode('utf-8')), 'bytes')
