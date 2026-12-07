/* ============================================================
   JOJO PART 1 · BALL BATTLE  —  character data (12 fighters)
   ult = 비트다운 궁극기 config:
     cry   : cut-in 대사
     hits  : 연타 수
     hitDmg: 연타 1회 피해
     finDmg: 마무리 일격 피해
     style : 연타 이펙트 (slash/punch/hamon/beam/chain/ice/claw/viper/hair/scalpel)
   ============================================================ */
const CHARS = [
  {
    id:'jonathan', name:'죠나단 죠스타', short:'죠나단', en:'JONATHAN JOESTAR', title:'파문의 청년',
    role:'근접', quote:'내 심장이 울린다!',
    lines:{
      intro:'신념만 있다면 인간에게 불가능은 없다!',
      s1:'스칼렛 오버드라이브!',
      s2:'받아라, PLUCK의 검!',
      s3:'선도 파문 오버 드라이브!!',
      guard:'물러서지 않는다!',
      brk:'아직… 쓰러질 수 없어!',
      hurt:'크윽…!',
      fin:'이걸로… 끝이다!',
      ko:'나의 청춘은… 아직…!',
      win:'파문은… 희망의 빛이다!',
      lose:'…모두를 지켜내지 못했어…'
    },
    color:'#ffd23f', color2:'#b8860b',
    r:30, mass:1.10, hp:460, atk:1.06, taken:0.90, spd:1.00,
    stats:{'체력':5,'파워':5,'스피드':3,'기술':4},
    passive:{ico:'🫁', name:'파문 호흡',
      desc:'피해를 주거나 막아내면 파문 게이지가 차오른다(최대 100%). 100%에서 다음 스킬이 게이지를 태워 화상 지속 피해 + 가드 관통을 얻는다.'},
    skills:[
      {k:'S1', ico:'☀', name:'스칼렛 오버드라이브', cd:5.5, hold:1.2,
       desc:'누르고 있으면 제자리에서 진홍빛 파문을 모은다(최대 1.2초 · 3단계). 놓으면 전방으로 스칼렛 오버드라이브 — 큰 피해와 화상 지속 피해를 주고 가드 게이지를 크게 깎는다(3단계는 가드 브레이크).'},
      {k:'S2', ico:'⚔', name:'성검 PLUCK', cd:8, recast:true,
       desc:'전방 180°를 베어 가르며 날아오는 탄을 쳐낸다. 맞은 적은 3초간 검기 표식을 얻고, 그 안에 다시 누르면 표식으로 순간이동해 내려찍는다.'}
    ],
    /* 3번 (각성 전) — 사용자가 보낸 애니 클립(3.74초) 그대로.
       각성하면 이 자리가 원래 궁극기(아래 ult)로 바뀐다. */
    s3:{k:'S3', ico:'🌀', short:'선도파문', name:'선도 파문 오버 드라이브', cd:9,
      tag:'황금 소용돌이 · 0.35초 “팡!!” · 벽꿍',
      desc:'파문을 황금 소용돌이로 감아 올리며 “선도 파문 오버 드라이브!!” — 실제 애니 음성(3.74초) 그대로다. 클립의 0.35초 “팡!!” 순간에 주먹이 터지며 황금 파문 충격파가 앞을 덮치고, 맞은 적은 크게 날아가 벽에 부딪한다(벽꿍). 피해 30 · 화상. 각성 전 3번 자리에서만 쓰고, 각성하면 이 자리가 원래 궁극기로 바뀐다.'},
    ult:{ico:'★', name:'선라이트 옐로우 오버드라이브', cd:18, tag:'각성 후 3번 자리 · 벽튕김 돌진 · 3단 만화 컷인 · 35연격',
      desc:'벽에 튕기며 돌진하는 오버드라이브. 적에게 닿으면 3단 만화 컷인(하트·히트·비트)이 화면을 덮고, "선라이트 옐로우 오버드라이브!"와 함께 35연격을 퍼붓고 마지막 일격으로 적을 벽으로 날려 버린다. 실제 애니 음성(16.24초)에 맞춰 컷인과 연격 타이밍이 맞춰져 있다.',
      cry:'떨린다, 하트!', hits:35, hitDmg:2.2, finDmg:42, style:'hamon', hitGap:.15,
      finCall:'FINAL HIT!'}
  },
  {
    id:'zeppeli', name:'윌 A. 체페리', short:'체페리', en:'WILL A. ZEPPELI', title:'파문의 스승',
    role:'균형', quote:'파문은 태양의 에너지다.',
    lines:{
      intro:'용기란 공포를 아는 것! 공포를 내 것으로 삼는 것이다!',
      s1:'파문 커터!',
      s2:'토네이도 오버 드라이브!',
      sp:'파문으로… 상처를 되돌린다!',
      guard:'흐름을 읽었다!',
      brk:'아직… 죽을 수 없다!',
      hurt:'크윽… 이 정도로…!',
      fin:'이것이… 파문의 정점이다!',
      ko:'죠죠… 뒤는… 맡긴다…',
      win:'인간 찬가는 용기의 찬가! 인간의 위대함은 용기의 위대함!',
      lose:'이것이… 나의 최후인가…'
    },
    color:'#a98bff', color2:'#5b3fa0',
    r:27.5, mass:0.94, hp:374, atk:1.02, taken:1.05, spd:1.06,
    stats:{'체력':3,'파워':4,'스피드':4,'기술':5},
    skills:[
      {k:'S1', ico:'⌁', name:'파문 커터', cd:4.2,
       desc:'와인을 파문으로 응축한 칼날 6자루를 던진다. 실제 애니 음성 그대로 "파문 커터!" 외침이 시작되고, 이어지는 네 번의 "파우!"에 맞춰 조준선 세 갈래(왼쪽 · 가운데 · 오른쪽)로 앞의 세 번은 한 자루씩, 마지막 "파우!"에서는 세 갈래에서 한꺼번에 날아간다(1·1·1·3, 총 6자루). 칼날마다 5 피해(총 30), 적을 관통하고 벽에 두 번까지 튕긴다. 누르고 끌면 날아갈 궤적이 미리 보인다.'},
      {k:'S2', ico:'🌪', name:'토네이도 오버 드라이브', cd:7.5,
       desc:'실제 애니 음성 그대로 "토네이도 오버 드라이브!" 외침이 끝나면 황금 파문 회오리와 함께 조준 방향으로 돌진한다. 스치는 적에게 최대 5연타(회당 7)를 넣고, 음성 마지막의 폭발 순간에 강하게 날려 벽꿍까지 노릴 수 있다.'}
    ],
    ult:{ico:'☀', name:'선라이트 옐로우 오버드라이브', cd:18, tag:'벽튕김 돌진 · 만화 컷인 · 14연격',
      desc:'벽에 튕기며 돌진하는 파문의 총력전. 적에게 닿으면 체페리의 만화 컷인이 화면을 덮고, "선라이트 옐로우 오버드라이브!"와 함께 14연격을 퍼붓고 마지막 황금 파문 일격으로 적을 벽으로 날려 버린다.',
      cry:'선라이트 옐로우 오버드라이브!!', hits:14, hitDmg:3.4, finDmg:42, style:'hamon', hitGap:.085,
      finCall:'SUNLIGHT YELLOW OVERDRIVE!'}
  },
  {
    id:'speedwagon', name:'로버트 E. O. 스피드왜건', short:'스피드왜건', en:'ROBERT E. O. SPEEDWAGON', title:'오거 스트리트의 두목',
    role:'견제', quote:'이 녀석, 악당 냄새가 나는데!',
    lines:{
      intro:'으악! 냄새가 나! 게다가 이 녀석, 태생부터 악당이야!',
      s1:'톱니 모자, 날아가라!',
      s2:'재단의 지원 간다!',
      guard:'이 스피드왜건이 막아주마!',
      brk:'우와앗! 모자가 부서졌어!',
      hurt:'히익!',
      fin:'오거 스트리트의 투지, 보여주마!',
      ko:'스피드왜건은… 쿨하게 퇴장하지…',
      win:'봐라! 이 스피드왜건의 참견이 통했다!',
      lose:'이봐… 아직 끝난 거 아니야…?'
    },
    color:'#ff9b3d', color2:'#a4500f',
    r:28.5, mass:1.00, hp:407, atk:0.96, taken:1.00, spd:1.02,
    stats:{'체력':4,'파워':3,'스피드':4,'기술':4},
    skills:[
      {k:'S1', ico:'🎩', name:'톱니 모자 투척', cd:4.5,
       desc:'톱니가 달린 중절모를 던져 부메랑처럼 회수. 관통하며 타격당 11.'},
      {k:'S2', ico:'✚', name:'재단 응급키트', cd:9,
       desc:'20 회복 + 5초간 공격력 25%, 이동속도 22% 상승.'}
    ],
    ult:{ico:'✧', name:'오거 스트리트의 투지 · 비트다운', cd:16,
      desc:'너덜너덜한 골목의 투지로 10연타를 날리고 톱니 모자로 마무리하는 비트다운 궁극기.',
      cry:'오거 스트리트의 투지!!', hits:10, hitDmg:6, finDmg:33, style:'punch'}
  },
  {
    id:'dire', name:'다이어', short:'다이어', en:'DIRE', title:'파문의 검사',
    role:'암살', quote:'걸렸구나, 이 멍청아!',
    lines:{
      intro:'걸렸구나, 이 멍청아!',
      s1:'썬더 크로스 스플릿 어택!',
      s2:'파문이 실린 장미 가시는 아플 테지…',
      guard:'공격과 방어를, 동시에!',
      brk:'말도 안 돼…!',
      hurt:'쳇…!',
      fin:'이 한 방으로… 끝내준다!',
      ko:'죠죠… 부탁한다…!',
      win:'파문의 검사 다이어, 실력은 보여줬다!',
      lose:'이런… 곳에서…'
    },
    color:'#ff6b7a', color2:'#a01028',
    r:27, mass:0.92, hp:378, atk:1.10, taken:1.06, spd:1.10,
    stats:{'체력':3,'파워':5,'스피드':5,'기술':3},
    skills:[
      {k:'S1', ico:'✖', name:'썬더 크로스 스플릿 어택', cd:6,
       desc:'적의 뒤로 파고드는 초고속 크로스 돌진. 26 피해, 방어 무시(가드를 그대로 깨뜨린다).'},
      {k:'S2', ico:'🌹', name:'파문 장미 투척', cd:4.5,
       desc:'가시 장미를 던져 8 피해. 적중 시 2.5초간 이동 45% 감소 + 지속 피해.'}
    ],
    ult:{ico:'✧', name:'썬더 크로스 · 비트다운', cd:16,
      desc:'십자로 갈라치는 8연격 후 썬더 크로스로 꿰뚫는 비트다운 궁극기.',
      cry:'썬더 크로스 스플릿 어택!!', hits:8, hitDmg:8, finDmg:38, style:'slash'}
  },
  {
    id:'straizo', name:'스트레이초', short:'스트레이초', en:'STRAIZO', title:'티베트의 파문승',
    role:'저격', quote:'나, 스트레이초에게 자비는 없다.',
    lines:{
      intro:'나, 스트레이초에게 자비는 없다.',
      s1:'파문 연격!',
      s2:'공열안자경!',
      guard:'망설임은 없다!',
      brk:'가드가… 무너졌다고…!',
      hurt:'흥…!',
      fin:'파문 전사로서의 자존심이다!',
      ko:'이… 실력 차이인가…',
      win:'이것이 파문 전사의 길이다.',
      lose:'부끄러운… 꼴을 보였군…'
    },
    color:'#4fd6c0', color2:'#14776c',
    r:27.5, mass:0.95, hp:385, atk:1.04, taken:1.03, spd:1.05,
    stats:{'체력':3,'파워':4,'스피드':4,'기술':4},
    skills:[
      {k:'S1', ico:'◎', name:'파문 연격', cd:4.2,
       desc:'주위로 파문 충격파를 3연속 방출. 회당 8 피해 + 넉백.'},
      {k:'S2', ico:'👁', name:'공열안자경', cd:5.2,
       desc:'눈에서 압축 액체 광선을 발사. 관통 26 피해, 사거리 520.'}
    ],
    ult:{ico:'✧', name:'공열안자경 연격 · 비트다운', cd:16,
      desc:'광선을 연사해 10연격, 마지막에 정면에서 관통하는 비트다운 궁극기.',
      cry:'공열안자경 연격!!', hits:10, hitDmg:6, finDmg:34, style:'beam'}
  },
  {
    id:'tonpetty', name:'통페티', short:'통페티', en:'TONPETTY', title:'티베트 파문의 대사부',
    role:'예지', quote:'너의 죽음은 이미 보았다.',
    lines:{
      intro:'네놈의 죽음은… 이미 보았다.',
      s1:'미래는 이미 보인다!',
      s2:'선도(仙道)의 극의다!',
      guard:'모두… 보이고 있다.',
      brk:'예지가… 흔들린다고?',
      hurt:'음…!',
      fin:'천리의 선도파를 받아라!',
      ko:'정해진… 운명이었나…',
      win:'운명은… 정해져 있었다.',
      lose:'이 또한… 운명인가…'
    },
    color:'#b6d46a', color2:'#5d6f1e',
    r:31, mass:1.14, hp:440, atk:0.98, taken:0.88, spd:0.94,
    stats:{'체력':5,'파워':4,'스피드':2,'기술':5},
    skills:[
      {k:'S1', ico:'◈', name:'미래 예지', cd:7,
       desc:'2.2초간 적의 공격을 꿰뚫어 봅니다. 투사체 반사 + 충돌 회피 후 반격(16).'},
      {k:'S2', ico:'◯', name:'선도 파문파', cd:6,
       desc:'확산하는 파문 고리. 주변 15 피해 + 넉백, 자신 14 회복.'}
    ],
    ult:{ico:'✧', name:'천리의 선도파 · 비트다운', cd:16,
      desc:'천리를 보는 손바닥으로 9번 내리치고 선도파를 새기는 비트다운 궁극기.',
      cry:'천리의 선도파!!', hits:9, hitDmg:7, finDmg:36, style:'hamon'}
  },

  /* ================= 흡혈귀 · 좀비 진영 ================= */
  {
    id:'dio', name:'디오 브란도', short:'디오', en:'DIO BRANDO', title:'냉혹한 흡혈귀',
    role:'균형', quote:'인간은 한계가 있다!',
    lines:{
      intro:'너는 지금까지 먹은 빵의 개수를 기억하나?',
      s1:'기화냉동법!',
      s2:'공열안자경!',
      guard:'빈약! 빈약!',
      brk:'이 디오의 가드가…!',
      hurt:'크윽…!',
      fin:'WRYYYY! 무다무다무다!',
      ko:'이 디오가… 졌다고?!',
      win:'나는 인간을 그만두겠다! 죠죠!!',
      lose:'말도 안 돼… 이 디오가…!'
    },
    color:'#b259ff', color2:'#4a1470',
    r:29, mass:1.08, hp:440, atk:1.08, taken:0.92, spd:1.02,
    stats:{'체력':4,'파워':5,'스피드':4,'기술':5},
    skills:[
      {k:'S1', ico:'❄', name:'기화냉동법', cd:6,
       desc:'피부에 닿는 순간 체액을 얼려 붙잡습니다. 18 피해 + 3초간 이동 60% 감소.'},
      {k:'S2', ico:'👁', name:'공열안자경', cd:5.2,
       desc:'"위요잉~" 하고 1.2초 차징한 뒤 "삐용!" 눈에서 진한 빨간 광선 두 줄기를 발사. 관통 26 피해, 사거리 540. 레이저 경로에 닿은 적 탄환은 그 자리에서 사라진다.'}
    ],
    ult:{ico:'✧', name:'무다무다 러시 · 비트다운', cd:16,
      desc:'적을 붙잡아 무다무다 12연타, 공열안자경으로 마무리하는 비트다운 궁극기.',
      cry:'WRYYYY! 무다무다무다!!', hits:12, hitDmg:6, finDmg:36, style:'punch'}
  },
  {
    id:'bruford', name:'브루포드', short:'브루포드', en:'BRUFORD', title:'흑기사',
    role:'근접', quote:'이 검은 럭(Luck). 자존심의 증표다.',
    lines:{
      intro:'77개의 링을 건 흑기사, 브루포드!',
      s1:'댄스 마카브르 헤어!',
      s2:'명검 럭(Luck), 받아라!',
      guard:'이 검은… 자존심이다!',
      brk:'럭이… 부서졌다고…?!',
      hurt:'크윽…!',
      fin:'그 용기에… 경의를 표하지!',
      ko:'아… 통증이… 사라진다…',
      win:'흑기사의 검은… 아직 꺾이지 않았다!',
      lose:'이 검을… 너에게…'
    },
    color:'#6ea8ff', color2:'#1b3f70',
    r:28, mass:1.02, hp:410, atk:1.10, taken:1.00, spd:1.06,
    stats:{'체력':3,'파워':5,'스피드':4,'기술':3},
    skills:[
      {k:'S1', ico:'〰', name:'댄스 마카브르 헤어', cd:6.5,
       desc:'머리카락을 세 갈래로 뻗어 적을 낚아챕니다. 각 10 피해 + 끌어오기.'},
      {k:'S2', ico:'🗡', name:'흑기사의 검격', cd:4.4,
       desc:'명검 럭(Luck)을 휘두르며 파고드는 검격 돌진. 22 피해 + 넉백.'}
    ],
    ult:{ico:'✧', name:'댄스 마카브르 · 비트다운', cd:16,
      desc:'머리카락으로 묶어 놓고 검을 10번 내리친 뒤, 흑기사의 일격으로 마무리한다.',
      cry:'댄스 마카브르!!', hits:10, hitDmg:6, finDmg:34, style:'hair'}
  },
  {
    id:'tarkus', name:'타커스', short:'타커스', en:'TARKUS', title:'거인 기사',
    role:'탱커', quote:'체인 네크 데스매치, 48명을 죽였다.',
    lines:{
      intro:'내 손가락 하나로 충분하다!',
      s1:'사슬로 목을 옭아주마!',
      s2:'대지가 꺼져라!',
      guard:'이 몸을 뚫어보려무나!',
      brk:'이 타커스의 가드가…!',
      hurt:'흥!',
      fin:'헬 헤븐 스네이크 킬!',
      ko:'으하하… 아직이다…!',
      win:'박살 났군, 꼬맹이!',
      lose:'이… 몸이…!'
    },
    color:'#d08a4a', color2:'#5a3212',
    r:32.5, mass:1.30, hp:505, atk:1.04, taken:0.86, spd:0.88,
    stats:{'체력':5,'파워':5,'스피드':2,'기술':2},
    skills:[
      {k:'S1', ico:'⛓', name:'사슬 목조르기 데스매치', cd:7,
       desc:'철사를 던져 목을 옭아맵니다. 18 피해 + 1.3초 기절, 거대한 몸으로 끌어옵니다.'},
      {k:'S2', ico:'💥', name:'대지 분쇄', cd:6,
       desc:'온 몸을 내리찍는 중량 슬램. 주변 26 피해 + 강한 넉백.'}
    ],
    ult:{ico:'✧', name:'헬 헤븐 스네이크 킬 · 비트다운', cd:16,
      desc:'사슬로 양쪽을 옭아매고 8번 내리친 뒤, 사지를 찢는 일격으로 마무리한다.',
      cry:'헬 헤븐 스네이크 킬!!', hits:8, hitDmg:9, finDmg:40, style:'chain'}
  },
  {
    id:'jack', name:'잭 더 리퍼', short:'잭', en:'JACK THE RIPPER', title:'밤의 살인마',
    role:'암살', quote:'메스가… 아프지?',
    lines:{
      intro:'피가… 피가 부족해!',
      s1:'내 메스를 받아라!',
      s2:'어둠 속에서 베어주마!',
      guard:'메스는… 막지 못해!',
      brk:'켁…!',
      hurt:'큭!',
      fin:'이 밤의 안개 속으로 사라져라!',
      ko:'피가… 더… 필요해…',
      win:'좋은 밤이다… 피 냄새가 진동하니.',
      lose:'이런… 밤은… 처음이야…'
    },
    color:'#9fb0c0', color2:'#2c3540',
    r:26.5, mass:0.92, hp:370, atk:1.12, taken:1.08, spd:1.14,
    stats:{'체력':2,'파워':4,'스피드':5,'기술':3},
    skills:[
      {k:'S1', ico:'🔪', name:'메스 난무', cd:4,
       desc:'메스 5자루를 부채꼴로 투척. 각 7 피해, 관통.'},
      {k:'S2', ico:'🐎', name:'마차 매복 습격', cd:6,
       desc:'마차에서 튀어나오듯 적의 사각으로 파고드는 급습. 24 피해.'}
    ],
    ult:{ico:'✧', name:'메스 난도질 · 비트다운', cd:16,
      desc:'사방에서 메스 12방을 꽂아 넣고 마지막에 목을 긋는 비트다운 궁극기.',
      cry:'메스 난도질!!', hits:12, hitDmg:5, finDmg:32, style:'scalpel'}
  },
  {
    id:'wangchan', name:'왕 첸', short:'왕첸', en:'WANG CHAN', title:'동방의 사술사',
    role:'저격', quote:'후후… 독은 이미 퍼졌다.',
    lines:{
      intro:'크크크… 디오 님을 위하여!',
      s1:'독침 맛 좀 봐라!',
      s2:'손톱에 긁혀봐라!',
      guard:'독은 이미 퍼졌다.',
      brk:'이럴 수가…!',
      hurt:'크윽!',
      fin:'독조 난무! 스며들어라!',
      ko:'디오 님… 용서를…',
      win:'크크크, 독은 이미 온몸에 퍼졌다.',
      lose:'말도… 안 되는…'
    },
    color:'#3fd97f', color2:'#0d4a2a',
    r:27, mass:0.95, hp:385, atk:1.00, taken:1.04, spd:1.04,
    stats:{'체력':3,'파워':3,'스피드':3,'기술':5},
    skills:[
      {k:'S1', ico:'☠', name:'독침', cd:4,
       desc:'맹독 침을 발사. 9 피해 + 4초 지속 독(0.6초마다 3).'},
      {k:'S2', ico:'🖐', name:'좀비 손톱 난타', cd:5.5,
       desc:'좀비의 손톱으로 3연속 할퀴며 파고듭니다. 회당 9 피해.'}
    ],
    ult:{ico:'✧', name:'독조 난무 · 비트다운', cd:16,
      desc:'독을 바른 손톱으로 10번 할퀸 뒤, 맹독을 몸속에 부어 넣는 비트다운 궁극기.',
      cry:'독조 난무!!', hits:10, hitDmg:6, finDmg:34, style:'claw'}
  },
  {
    id:'doobie', name:'두비', short:'두비', en:'DOOBIE', title:'뱀머리 좀비',    role:'견제', quote:'내 머리 속의 뱀들이… 배고프다고 한다.',
    lines:{
      intro:'키히히히! 내 뱀들이 배고프다!',
      s1:'물어뜯어라, 독사들아!',
      s2:'내 혀를 피할 수 있겠나?!',
      guard:'뱀이 몸을 감쌌다!',
      brk:'혀가…!',
      hurt:'키익!',
      fin:'독니를… 목에 꽂아주마!',
      ko:'뱀들이… 울고 있어…',
      win:'키히히! 내 뱀들아, 배불리 먹었니?',
      lose:'내… 머리가…!'
    },
    color:'#e27ad2', color2:'#6b1a5e',
    r:28.5, mass:1.05, hp:415, atk:1.02, taken:0.98, spd:1.00,
    stats:{'체력':4,'파워':3,'스피드':3,'기술':4},
    skills:[
      {k:'S1', ico:'🐍', name:'독사 소환', cd:4.6,
       desc:'머리에서 독사 3마리를 풀어 유도 추적시킵니다. 각 8 피해 + 독.'},
      {k:'S2', ico:'👅', name:'긴 혀 채찍', cd:5.2,
       desc:'보랏빛 혀를 길게 뻗어 후려칩니다. 24 피해 + 끌어오기.'}
    ],
    ult:{ico:'✧', name:'독사 광란 · 비트다운', cd:16,
      desc:'뱀 떼와 함께 12연격을 퍼붓고, 혀로 묶어 독니를 꽂는 비트다운 궁극기.',
      cry:'독사 광란!!', hits:12, hitDmg:5, finDmg:34, style:'viper'}
  },

  /* ============================================================
     3 · 4 · 5부 — 스탠드 사수 4인
     part345.html 에서 캐릭터 생김새(원형 초상 + 스탠드)와 기술만 가져와
     이 엔진(1부 화면과 같은 무대·HUD·조작)에서 싸운다.
     part: 3 | 4 | 5 — 부 선택 화면이 이 값을 보고 그 부 로스터만 보여 준다.
     stand: 50-render.js 가 공 뒤에 띄우는 스탠드 그림 키
     ============================================================ */
  {
    id:'jotaro', part:3, stand:'sp',
    name:'쿠죠 죠타로', short:'죠타로', en:'KUJO JOTARO', title:'스타 플래티나',
    role:'근접', quote:'야레야레… 다짜고짜냐.',
    lines:{
      intro:'야레야레… 다짜고짜 덤벼들다니.',
      s1:'오라오라오라!',
      s2:'스타 핑거!',
      guard:'흥, 그 정도로?',
      brk:'쳇… 가드가!',
      hurt:'크윽…!',
      fin:'오라오라오라아!',
      ko:'이럴 수가… 내가…',
      win:'야레야레… 끝났다고.',
      lose:'…내가 진 건가. 인정하지.'
    },
    color:'#c9a4ff', color2:'#6a3fb0',
    r:30, mass:1.06, hp:430, atk:1.06, taken:0.94, spd:1.02,
    stats:{'체력':4,'파워':5,'스피드':4,'기술':5},
    passive:{ico:'⭐', name:'스타 플래티나',
      desc:'스탠드가 본체 위에 떠서 함께 싸운다. 러시(오라오라)와 스타 핑거로 압박하고, 궁극기 「스타 플래티나 더 월드」로 세계를 멈춘다.'},
    skills:[
      {k:'S1', ico:'👊', name:'오라러쉬', cd:4.6,
       desc:'스타 플래티나가 앞으로 파고들어 오라오라오라 9연타(회당 2.4). 사거리 150, 맞은 적을 조금씩 밀어낸다. 누르고 끌면 방향을 정할 수 있다.'},
      {k:'S2', ico:'☝', name:'스타 핑거', cd:6.2,
       desc:'손가락 끝에 응축한 파문을 직선으로 쏜다. 관통 22 피해 + 강한 넉백. 누르고 끌면 궤적을 정해 발사한다.'}
    ],
    ult:{ico:'⏳', name:'스타 플래티나 더 월드', cd:20, tag:'시간 정지 2.6초 · 30연격',
      desc:'“스타 플래티나! 더 월드!” — 2.6초 동안 세계가 멈춘다. 시간이 다시 흐르는 순간 스타 플래티나가 파고들어 30연격과 마무리 일격을 퍼붓는다.',
      cry:'스타 플래티나! 더 월드!', hits:30, hitDmg:1.6, finDmg:30, style:'punch', hitGap:.07,
      finCall:'오라오라오라아!'}
  },
  {
    id:'dio3', part:3, stand:'tw',
    name:'DIO', short:'DIO', en:'DIO', title:'더 월드',
    role:'견제', quote:'무다무다무다!',
    lines:{
      intro:'무다무다무다! 이 DIO 님을 상대하다니.',
      s1:'무다무다무다!',
      s2:'더 월드! 시간아 멈춰라!',
      guard:'빈약! 빈약!',
      brk:'이 DIO의 가드가…!',
      hurt:'크윽…!',
      fin:'로드롤러다아!',
      ko:'말도 안 돼… 이 DIO가…!',
      win:'WRYYYYY! 이 몸이 최강이다!',
      lose:'…재미있는 녀석이군.'
    },
    color:'#ffd35c', color2:'#a5601a',
    r:30, mass:1.08, hp:420, atk:1.08, taken:0.93, spd:1.04,
    stats:{'체력':4,'파워':5,'스피드':5,'기술':4},
    passive:{ico:'🌍', name:'더 월드',
      desc:'시간을 멈추는 스탠드. 러시(무다무다)와 나이프로 압박하고, 궁극기 「로드롤러다!」로 시간을 멈추고 압살한다.'},
    skills:[
      {k:'S1', ico:'👊', name:'무다러쉬', cd:4.4,
       desc:'더 월드의 무다무다 9연타(회당 2.4). 사거리 150. 누르고 끌면 방향을 정할 수 있다.'},
      {k:'S2', ico:'⏳', name:'시간정지 · 나이프', cd:11,
       desc:'“더 월드! 시간아 멈춰라!” 1초 동안 시간을 멈추고, 멈춘 사이 나이프 5자루를 부채꼴로 던진다(자루당 7 피해).'}
    ],
    ult:{ico:'🛢', name:'로드롤러다!', cd:20, tag:'시간 정지 · 로드롤러 낙하',
      desc:'시간을 멈추고 하늘에서 로드롤러를 떨어뜨린다. 30 피해와 함께 화면이 폭발하고, 맞은 적은 크게 날아간다.',
      cry:'로드롤러다아!!', hits:6, hitDmg:1.5, finDmg:30, style:'punch', hitGap:.09,
      finCall:'WRYYYYY!'}
  },
  {
    id:'josuke', part:4, stand:'cd',
    name:'히가시카타 죠스케', short:'죠스케', en:'HIGASHIKATA JOSUKE', title:'크레이지 다이아몬드',
    role:'균형', quote:'이봐, 그건 좀 아니잖아…',
    lines:{
      intro:'이봐… 그건 좀 아니잖아!',
      s1:'도라라라라!',
      s2:'유리병 수복!',
      guard:'이 정도는 막아줄게.',
      brk:'아이고… 가드가!',
      hurt:'아야!',
      fin:'도라아!',
      ko:'으… 아직 안 끝났어…',
      win:'봐, 고쳐줬잖아. 착하게 살자?',
      lose:'이봐… 이건 좀 아니잖아…'
    },
    color:'#6ff0dc', color2:'#178a7c',
    r:29, mass:1.00, hp:440, atk:1.03, taken:0.95, spd:1.03,
    stats:{'체력':4,'파워':4,'스피드':3,'기술':5},
    passive:{ico:'🔧', name:'크레이지 다이아몬드',
      desc:'부서진 것을 되돌리는 스탠드. 도라라라 러시와 유리병 수복 강타로 싸우고, 궁극기 「도라라라라 피니시」로 12연격을 퍼붓는다.'},
    skills:[
      {k:'S1', ico:'👊', name:'도라라라라', cd:4.5,
       desc:'크레이지 다이아몬드의 도라라라 9연타(회당 2.5). 사거리 150. 누르고 끌면 방향을 정할 수 있다.'},
      {k:'S2', ico:'🍾', name:'유리병 수복 강타', cd:6.4,
       desc:'유리병을 던져 파편을 박고(6 피해), 수복으로 상대를 죠스케 앞까지 끌어와 “도라!” 강타(16)를 꽂는다. 병이 빗나가면 강타도 들어가지 않는다.'}
    ],
    ult:{ico:'✧', name:'도라라라라 피니시', cd:18, tag:'비트다운 · 12연격',
      desc:'크레이지 다이아몬드가 12연격을 퍼붓고 마지막에 유리병 수복 강타로 마무리하는 비트다운 궁극기.',
      cry:'도라라라라라!', hits:12, hitDmg:4.4, finDmg:34, style:'punch', hitGap:.085,
      finCall:'도라아!'}
  },
  {
    id:'giorno', part:5, stand:'ge',
    name:'죠르노 죠바나', short:'죠르노', en:'GIORNO GIOVANNA', title:'골드 익스피리언스',
    role:'근접', quote:'나는… 꿈을 포기하지 않는다.',
    lines:{
      intro:'나는… 꿈을 포기하지 않는다.',
      s1:'무다무다!',
      s2:'감각이 폭주한다!',
      guard:'이 정도로는.',
      brk:'방어가…!',
      hurt:'크윽…',
      fin:'무다무다무다!',
      ko:'아직… 꿈은…',
      win:'이걸로 한 걸음 더.',
      lose:'…아직 끝나지 않았어.'
    },
    color:'#ff9ad4', color2:'#b0306f',
    r:29, mass:1.02, hp:425, atk:1.04, taken:0.96, spd:1.04,
    stats:{'체력':4,'파워':4,'스피드':4,'기술':5},
    passive:{ico:'🌸', name:'골드 익스피리언스',
      desc:'생명을 만들어 내는 스탠드. 무다무다 러시와 감각 폭주 강펀치로 싸우고, 궁극기 「무다무다 피니시」로 12연격을 퍼붓는다.'},
    skills:[
      {k:'S1', ico:'👊', name:'무다러쉬', cd:4.4,
       desc:'골드 익스피리언스의 무다무다 9연타(회당 2.4). 사거리 150. 누르고 끌면 방향을 정할 수 있다.'},
      {k:'S2', ico:'🥊', name:'감각 폭주 강펀치', cd:6.8,
       desc:'사거리 230 안의 상대를 그 자리에 굳히고 1.6초 뒤 정확히 12 피해. 영혼이 빠져나와 돌아오는 연출이 함께 나온다. 빗나가면 쿨다운만 돈다.'}
    ],
    ult:{ico:'✧', name:'무다무다 피니시', cd:18, tag:'비트다운 · 12연격',
      desc:'골드 익스피리언스가 12연격을 퍼붓고 마지막에 감각 폭주 강펀치로 마무리하는 비트다운 궁극기. “무다무다무다!”',
      cry:'무다무다무다!', hits:12, hitDmg:4.4, finDmg:34, style:'punch', hitGap:.085,
      finCall:'무다무다무다!'}
  },

  /* ============================================================
     2 · 3 · 4 · 5 · 6부 — 새로 합류한 죠타로 · 죠셉 · 시저 · 죠린 · DIO
     같은 초상·기술을 부만 바꿔 다시 세운다. 스탠드 그림(sp·tw)은
     원래 캐릭터와 같은 것을 쓰고, 파문 전사는 스탠드를 띄우지 않는다.
     ============================================================ */
  {
    id:'jotaro4', part:4, stand:'sp',
    name:'쿠죠 죠타로', short:'죠타로', en:'KUJO JOTARO', title:'스타 플래티나',
    role:'근접', quote:'야레야레… 다짜고짜냐.',
    lines:{
      intro:'야레야레… 다짜고짜 덤벼들다니.',
      s1:'오라오라오라!',
      s2:'스타 핑거!',
      guard:'흥, 그 정도로?',
      brk:'쳇… 가드가!',
      hurt:'크윽…!',
      fin:'오라오라오라아!',
      ko:'이럴 수가… 내가…',
      win:'야레야레… 끝났다고.',
      lose:'…내가 진 건가. 인정하지.'
    },
    color:'#c9a4ff', color2:'#6a3fb0',
    r:30, mass:1.06, hp:430, atk:1.06, taken:0.94, spd:1.02,
    stats:{'체력':4,'파워':5,'스피드':4,'기술':5},
    passive:{ico:'⭐', name:'스타 플래티나',
      desc:'4부의 죠타로. 스탠드가 본체 위에 떠서 함께 싸운다. 러시(오라오라)와 스타 핑거로 압박하고, 궁극기 「스타 플래티나 더 월드」로 세계를 멈춘다.'},
    skills:[
      {k:'S1', ico:'👊', name:'오라러쉬', cd:4.6,
       desc:'스타 플래티나가 앞으로 파고들어 오라오라오라 9연타(회당 2.4). 사거리 150, 맞은 적을 조금씩 밀어낸다. 누르고 끌면 방향을 정할 수 있다.'},
      {k:'S2', ico:'☝', name:'스타 핑거', cd:6.2,
       desc:'손가락 끝에 응축한 파문을 직선으로 쏜다. 관통 22 피해 + 강한 넉백. 누르고 끌면 궤적을 정해 발사한다.'}
    ],
    ult:{ico:'⏳', name:'스타 플래티나 더 월드', cd:20, tag:'시간 정지 2.6초 · 30연격',
      desc:'“스타 플래티나! 더 월드!” — 2.6초 동안 세계가 멈춘다. 시간이 다시 흐르는 순간 스타 플래티나가 파고들어 30연격과 마무리 일격을 퍼붓는다.',
      cry:'스타 플래티나! 더 월드!', hits:30, hitDmg:1.6, finDmg:30, style:'punch', hitGap:.07,
      finCall:'오라오라오라아!'}
  },
  {
    id:'jotaro5', part:5, stand:'sp',
    name:'쿠죠 죠타로', short:'죠타로', en:'KUJO JOTARO', title:'스타 플래티나',
    role:'근접', quote:'야레야레… 다짜고짜냐.',
    lines:{
      intro:'야레야레… 다짜고짜 덤벼들다니.',
      s1:'오라오라오라!',
      s2:'스타 핑거!',
      guard:'흥, 그 정도로?',
      brk:'쳇… 가드가!',
      hurt:'크윽…!',
      fin:'오라오라오라아!',
      ko:'이럴 수가… 내가…',
      win:'야레야레… 끝났다고.',
      lose:'…내가 진 건가. 인정하지.'
    },
    color:'#b3d4ff', color2:'#3f68b0',
    r:30, mass:1.06, hp:430, atk:1.06, taken:0.94, spd:1.02,
    stats:{'체력':4,'파워':5,'스피드':4,'기술':5},
    passive:{ico:'⭐', name:'스타 플래티나',
      desc:'5부의 죠타로. 스탠드가 본체 위에 떠서 함께 싸운다. 러시(오라오라)와 스타 핑거로 압박하고, 궁극기 「스타 플래티나 더 월드」로 세계를 멈춘다.'},
    skills:[
      {k:'S1', ico:'👊', name:'오라러쉬', cd:4.6,
       desc:'스타 플래티나가 앞으로 파고들어 오라오라오라 9연타(회당 2.4). 사거리 150, 맞은 적을 조금씩 밀어낸다. 누르고 끌면 방향을 정할 수 있다.'},
      {k:'S2', ico:'☝', name:'스타 핑거', cd:6.2,
       desc:'손가락 끝에 응축한 파문을 직선으로 쏜다. 관통 22 피해 + 강한 넉백. 누르고 끌면 궤적을 정해 발사한다.'}
    ],
    ult:{ico:'⏳', name:'스타 플래티나 더 월드', cd:20, tag:'시간 정지 2.6초 · 30연격',
      desc:'“스타 플래티나! 더 월드!” — 2.6초 동안 세계가 멈춘다. 시간이 다시 흐르는 순간 스타 플래티나가 파고들어 30연격과 마무리 일격을 퍼붓는다.',
      cry:'스타 플래티나! 더 월드!', hits:30, hitDmg:1.6, finDmg:30, style:'punch', hitGap:.07,
      finCall:'오라오라오라아!'}
  },
  {
    id:'jotaro6', part:6, stand:'sp',
    name:'쿠죠 죠타로', short:'죠타로', en:'KUJO JOTARO', title:'스타 플래티나',
    role:'근접', quote:'야레야레… 다짜고짜냐.',
    lines:{
      intro:'야레야레… 다짜고짜 덤벼들다니.',
      s1:'오라오라오라!',
      s2:'스타 핑거!',
      guard:'흥, 그 정도로?',
      brk:'쳇… 가드가!',
      hurt:'크윽…!',
      fin:'오라오라오라아!',
      ko:'…죠린… 미안하다…',
      win:'야레야레… 끝났다고.',
      lose:'…내가 진 건가. 인정하지.'
    },
    color:'#8de8c8', color2:'#1f7f68',
    r:30, mass:1.06, hp:425, atk:1.06, taken:0.94, spd:1.02,
    stats:{'체력':4,'파워':5,'스피드':4,'기술':5},
    passive:{ico:'⭐', name:'스타 플래티나',
      desc:'6부의 죠타로. 스탠드가 본체 위에 떠서 함께 싸운다. 러시(오라오라)와 스타 핑거로 압박하고, 궁극기 「스타 플래티나 더 월드」로 세계를 멈춘다.'},
    skills:[
      {k:'S1', ico:'👊', name:'오라러쉬', cd:4.6,
       desc:'스타 플래티나가 앞으로 파고들어 오라오라오라 9연타(회당 2.4). 사거리 150, 맞은 적을 조금씩 밀어낸다. 누르고 끌면 방향을 정할 수 있다.'},
      {k:'S2', ico:'☝', name:'스타 핑거', cd:6.2,
       desc:'손가락 끝에 응축한 파문을 직선으로 쏜다. 관통 22 피해 + 강한 넉백. 누르고 끌면 궤적을 정해 발사한다.'}
    ],
    ult:{ico:'⏳', name:'스타 플래티나 더 월드', cd:20, tag:'시간 정지 2.6초 · 30연격',
      desc:'“스타 플래티나! 더 월드!” — 2.6초 동안 세계가 멈춘다. 시간이 다시 흐르는 순간 스타 플래티나가 파고들어 30연격과 마무리 일격을 퍼붓는다.',
      cry:'스타 플래티나! 더 월드!', hits:30, hitDmg:1.6, finDmg:30, style:'punch', hitGap:.07,
      finCall:'오라오라오라아!'}
  },
  {
    id:'dio6', part:6, stand:'tw',
    name:'DIO', short:'DIO', en:'DIO', title:'더 월드',
    role:'견제', quote:'너는 「중력」을 믿는가?',
    lines:{
      intro:'너는 「중력」을 믿는가?',
      s1:'무다무다무다!',
      s2:'더 월드! 시간아 멈춰라!',
      guard:'빈약! 빈약!',
      brk:'이 DIO의 가드가…!',
      hurt:'크윽…!',
      fin:'로드롤러다아!',
      ko:'말도 안 돼… 이 DIO가…!',
      win:'천국에 가는 방법을 알려주마.',
      lose:'…재미있는 녀석이군.'
    },
    color:'#ffd35c', color2:'#a5601a',
    r:30, mass:1.08, hp:420, atk:1.08, taken:0.93, spd:1.04,
    stats:{'체력':4,'파워':5,'스피드':5,'기술':4},
    passive:{ico:'🌍', name:'더 월드',
      desc:'6부의 DIO. 시간을 멈추는 스탠드. 러시(무다무다)와 나이프로 압박하고, 궁극기 「로드롤러다!」로 시간을 멈추고 압살한다.'},
    skills:[
      {k:'S1', ico:'👊', name:'무다러쉬', cd:4.4,
       desc:'더 월드의 무다무다 9연타(회당 2.4). 사거리 150. 누르고 끌면 방향을 정할 수 있다.'},
      {k:'S2', ico:'⏳', name:'시간정지 · 나이프', cd:11,
       desc:'“더 월드! 시간아 멈춰라!” 1초 동안 시간을 멈추고, 멈춘 사이 나이프 5자루를 부채꼴로 던진다(자루당 7 피해).'}
    ],
    ult:{ico:'🛢', name:'로드롤러다!', cd:20, tag:'시간 정지 · 로드롤러 낙하',
      desc:'시간을 멈추고 하늘에서 로드롤러를 떨어뜨린다. 30 피해와 함께 화면이 폭발하고, 맞은 적은 크게 날아간다.',
      cry:'로드롤러다아!!', hits:6, hitDmg:1.5, finDmg:30, style:'punch', hitGap:.09,
      finCall:'WRYYYYY!'}
  },
  {
    id:'jolyne', part:6,
    name:'쿠죠 죠린', short:'죠린', en:'JOLYNE CUJOH', title:'스톤 프리',
    role:'균형', quote:'야레야레 다와…',
    lines:{
      intro:'야레야레 다와… 이 돌의 바다에서 자유를 찾겠다!',
      s1:'실 올가미!',
      s2:'오라오라오라!',
      guard:'이 정도야!',
      brk:'쳇… 가드가!',
      hurt:'아얏!',
      fin:'1,000구 오라러쉬!',
      ko:'아직… 끝나지 않았어…!',
      win:'스톤 프리! 이걸로 끝이야.',
      lose:'…아직 포기하지 않아.'
    },
    color:'#9dff7a', color2:'#3f9a22',
    r:28.5, mass:0.98, hp:420, atk:1.03, taken:0.96, spd:1.07,
    stats:{'체력':4,'파워':4,'스피드':4,'기술':4},
    passive:{ico:'🧵', name:'스톤 프리',
      desc:'몸을 실로 풀어내는 스탠드. 실 올가미로 끌어당기고 오라러쉬로 몰아붙인다. 궁극기 「1,000구 오라러쉬」로 14연격 비트다운을 퍼붓는다.'},
    skills:[
      {k:'S1', ico:'🧵', name:'실 올가미', cd:5.2,
       desc:'스톤 프리의 실을 직선으로 뻗어 적을 묶고 끌어당긴다. 16 피해 + 강한 끌어오기. 누르고 끌면 방향을 정할 수 있다.'},
      {k:'S2', ico:'👊', name:'오라러쉬', cd:4.4,
       desc:'스톤 프리가 달라붙어 오라오라오라 9연타(회당 2.5). 사거리 150. 누르고 끌면 방향을 정할 수 있다.'}
    ],
    ult:{ico:'✧', name:'1,000구 오라러쉬', cd:18, tag:'뫼비우스 피니시 · 14연격',
      desc:'실로 적을 감싸 묶어 놓고 14연격을 퍼붓고, 마지막에 뫼비우스의 띠를 두른 일격으로 마무리하는 비트다운 궁극기.',
      cry:'오라오라오라오라!!', hits:14, hitDmg:3.8, finDmg:34, style:'chain', hitGap:.08,
      finCall:'1,000구 오라러쉬!'}
  },
  {
    id:'joseph2', part:2,
    name:'죠셉 죠스타', short:'죠셉', en:'JOSEPH JOESTAR', title:'파문의 사나이',
    role:'견제', quote:'다음, 네 녀석이 할 말은…!',
    lines:{
      intro:'다음, 네 녀석이 할 말은…!',
      s1:'크랙커 볼리!',
      s2:'토미건, 발사!',
      guard:'이 정도야!',
      brk:'이런…!',
      hurt:'아얏!',
      fin:'해피 우레피 요로피쿠네!',
      ko:'도망친다, 스모키…!',
      win:'행복해지고 싶으면, 그만큼 싸워라!',
      lose:'쳇… 이 몸이 지다니…'
    },
    color:'#ffcf5c', color2:'#a8731a',
    r:29.5, mass:1.04, hp:445, atk:1.05, taken:0.93, spd:1.00,
    stats:{'체력':4,'파워':4,'스피드':3,'기술':5},
    passive:{ico:'🫁', name:'파문의 사나이',
      desc:'2부의 파문 전사. 스탠드 없이 파문과 기개로 싸운다. 크랙커와 토미건으로 견제하고, 궁극기 「파문 오버드라이브」로 12연격을 퍼붓는다.'},
    skills:[
      {k:'S1', ico:'⚙', name:'크랙커 볼리', cd:5.0,
       desc:'쇠구슬 크랙커 2발을 앞으로 던진다. 벽에 두 번까지 튕기며 적을 때리고, 맞은 적을 크게 밀어낸다(발당 14).'},
      {k:'S2', ico:'🔫', name:'토미건 난사', cd:7.5,
       desc:'조준 방향으로 기관단총 탄환 8발을 고속 연사한다(발당 4 피해). 탄이 빠르고 촘촘해 가드를 깎는 데 좋다.'}
    ],
    ult:{ico:'☀', name:'파문 오버드라이브', cd:18, tag:'비트다운 · 12연격',
      desc:'“다음, 네 녀석이 할 말은…!” 파문을 두른 주먹으로 12연격을 퍼붓고 마지막에 오버드라이브 일격으로 마무리하는 비트다운 궁극기.',
      cry:'다음, 네 녀석이 할 말은…!', hits:12, hitDmg:4.2, finDmg:36, style:'hamon', hitGap:.085,
      finCall:'파문 오버드라이브!!'}
  },
  {
    id:'caesar', part:2,
    name:'시저 A. 체페리', short:'시저', en:'CAESAR A. ZEPPELI', title:'파문의 비눗방울',
    role:'저격', quote:'진정한 용기란 두려움을 아는 것!',
    lines:{
      intro:'진정한 용기란 두려움을 아는 것!',
      s1:'샤본 런처!!',
      s2:'샤본 커터!',
      guard:'이 정도로는!',
      brk:'쳇… 방어가!',
      hurt:'크윽!',
      fin:'나의 최후의 파문이다, 죠죠—!!',
      ko:'죠죠… 뒤는… 맡긴다…',
      win:'이것이 나의 파문이다.',
      lose:'…아직… 부족한 건가…'
    },
    color:'#c98bff', color2:'#5b2fa0',
    r:28, mass:0.96, hp:405, atk:1.04, taken:1.02, spd:1.05,
    stats:{'체력':3,'파워':4,'스피드':4,'기술':5},
    passive:{ico:'🫧', name:'샤본 파문',
      desc:'비눗방울에 파문을 실어 날리는 파문 전사. 샤본 런처로 적을 가두고 샤본 커터로 베어 낸다. 궁극기 「샤본 렌즈」로 파문 광선을 퍼붓는다.'},
    skills:[
      {k:'S1', ico:'🫧', name:'샤본 런처', cd:5.4,
       desc:'파문 비눗방울 5발을 부채꼴로 날린다. 맞은 적을 감싸 3초 동안 파문 지속 피해(0.6초마다 3)를 준다. 발당 6 피해.'},
      {k:'S2', ico:'💿', name:'샤본 커터', cd:6.6,
       desc:'회전하는 원반형 비눗방울 3개를 직선으로 날린다. 적을 관통하며(관통 2회) 발당 10 피해.'}
    ],
    ult:{ico:'☀', name:'샤본 렌즈 · 최후의 파문', cd:18, tag:'비트다운 · 12연격',
      desc:'사방으로 비눗방울을 펼친 뒤 초고열 파문 광선을 연타한다. 12연격과 마무리 일격으로 끝내는 비트다운 궁극기.',
      cry:'나의 최후의 파문이다, 죠죠—!!', hits:12, hitDmg:4.2, finDmg:36, style:'beam', hitGap:.085,
      finCall:'샤본 렌즈!!'}
  },
  {
    id:'joseph3', part:3,
    name:'죠셉 죠스타', short:'죠셉', en:'JOSEPH JOESTAR', title:'허밋 퍼플',
    role:'견제', quote:'오 마이 갓!!',
    lines:{
      intro:'오 마이 갓!!',
      s1:'허밋 퍼플!!',
      s2:'파문 결계!',
      guard:'호리 씻!',
      brk:'이런… 가드가!',
      hurt:'아얏!',
      fin:'허밋 퍼플 오버드라이브!',
      ko:'선 오브 어 비치!!',
      win:'오 마이 갓! 이 몸이 이겼다고!',
      lose:'쳇… 다음엔 안 진다!'
    },
    color:'#b98cff', color2:'#4d2a8a',
    r:29, mass:1.02, hp:430, atk:1.03, taken:0.95, spd:1.00,
    stats:{'체력':4,'파워':3,'스피드':3,'기술':5},
    passive:{ico:'🌿', name:'허밋 퍼플',
      desc:'가시덩굴 스탠드 허밋 퍼플. 채찍으로 끌어당기고 파문 결계로 밀어낸다. 궁극기 「허밋 퍼플 오버드라이브」로 12연타 파문 일격을 퍼붓는다.'},
    skills:[
      {k:'S1', ico:'🌿', name:'허밋 퍼플 채찍', cd:5.0,
       desc:'가시덩굴 채찍을 직선으로 뻗어 적을 감아 끌어당기며 파문 피해(16)를 준다. 누르고 끌면 방향을 정할 수 있다.'},
      {k:'S2', ico:'⚡', name:'파문 결계 방출', cd:6.4,
       desc:'몸 주위로 허밋 퍼플과 파문 전류를 방출한다. 주변 적에게 14 피해 + 3초 화상 지속 피해.'}
    ],
    ult:{ico:'☀', name:'허밋 퍼플 오버드라이브', cd:18, tag:'비트다운 · 12연격',
      desc:'가시덩굴로 적을 포박한 뒤 파문을 실은 12연격을 퍼붓고 마지막에 오버드라이브 일격으로 마무리하는 비트다운 궁극기.',
      cry:'허밋 퍼플 오버드라이브!', hits:12, hitDmg:4.0, finDmg:35, style:'chain', hitGap:.085,
      finCall:'오 마이 갓!!'}
  },
  {
    id:'joseph4', part:4,
    name:'죠셉 죠스타', short:'죠셉', en:'JOSEPH JOESTAR', title:'허밋 퍼플',
    role:'견제', quote:'허밋 퍼플… 아직 쓸 수 있군.',
    lines:{
      intro:'허밋 퍼플… 아직 쓸 수 있군.',
      s1:'허밋 퍼플!!',
      s2:'파문 결계!',
      guard:'이 늙은이를 얕보지 마라!',
      brk:'이런… 가드가!',
      hurt:'아얏!',
      fin:'허밋 퍼플 오버드라이브!',
      ko:'이 아기… 시즈카라고… 부르지…',
      win:'이 아기, 시즈카라고 부르지!',
      lose:'쳇… 늙었나…'
    },
    color:'#c8a86a', color2:'#7a5a1e',
    r:29, mass:1.02, hp:420, atk:1.04, taken:0.95, spd:0.98,
    stats:{'체력':4,'파워':3,'스피드':3,'기술':5},
    passive:{ico:'🌿', name:'허밋 퍼플',
      desc:'4부의 죠셉. 늙었어도 허밋 퍼플은 아직 쓸 수 있다. 채찍으로 끌어당기고 파문 결계로 밀어낸다. 궁극기 「허밋 퍼플 오버드라이브」.'},
    skills:[
      {k:'S1', ico:'🌿', name:'허밋 퍼플 채찍', cd:4.8,
       desc:'가시덩굴 채찍을 직선으로 뻗어 적을 감아 끌어당기며 파문 피해(15)를 준다. 누르고 끌면 방향을 정할 수 있다.'},
      {k:'S2', ico:'⚡', name:'파문 결계 방출', cd:6.2,
       desc:'몸 주위로 허밋 퍼플과 파문 전류를 방출한다. 주변 적에게 13 피해 + 3초 화상 지속 피해.'}
    ],
    ult:{ico:'☀', name:'허밋 퍼플 오버드라이브', cd:18, tag:'비트다운 · 12연격',
      desc:'가시덩굴로 적을 포박한 뒤 파문을 실은 12연격을 퍼붓고 마지막에 오버드라이브 일격으로 마무리하는 비트다운 궁극기.',
      cry:'허밋 퍼플 오버드라이브!', hits:12, hitDmg:3.9, finDmg:34, style:'chain', hitGap:.085,
      finCall:'오 마이 갓!!'}
  }
];
const CHAR_BY_ID = {};
CHARS.forEach(c => { CHAR_BY_ID[c.id] = c; });

/* ============================================================
   해금 로스터 — 1부 화면은 죠나단 · 체페리 · 디오 3인만 선택 가능.
   나머지는 카드에 자물쇠가 붙고 선택·상대·난투 편성에서 빠진다.
   3·4·5부 캐릭터는 1부 화면에는 나오지 않고, 부를 골랐을 때만 그려진다.
   ============================================================ */
const UNLOCKED_IDS = ['jonathan', 'zeppeli', 'dio'];
const P345_IDS = ['jotaro', 'dio3', 'josuke', 'giorno',
  'jotaro4', 'jotaro5', 'jotaro6', 'joseph2', 'joseph3', 'joseph4', 'caesar', 'jolyne', 'dio6'];
const isUnlocked = id => UNLOCKED_IDS.indexOf(id) >= 0 || P345_IDS.indexOf(id) >= 0;
const LOCKED_IDS = CHARS.map(c => c.id).filter(id => !isUnlocked(id));
/* 1부 화면·1부 난투·온라인 풀은 1부 로스터만 쓴다 */
const UNLOCKED_CHARS = () => CHARS.filter(c => UNLOCKED_IDS.indexOf(c.id) >= 0);
const PART1_CHARS = () => CHARS.filter(c => (c.part || 1) === 1);
const PART_OF = id => { const c = CHAR_BY_ID[id]; return c ? (c.part || 1) : 1; };
const LOCK_TEXT = '잠김';

/* ============================================================
   연습 더미 — 고를 수 있는 캐릭터가 아니라 연습 모드 전용 표적
   ============================================================ */
const DUMMY_CHAR = {
  id:'dummy', name:'연습 더미', short:'연습 더미', en:'TRAINING DUMMY', title:'훈련용 샌드백',
  role:'표적', quote:'…(말이 없다)',
  lines:{},
  color:'#e8c98a', color2:'#8a6534',
  r:35, mass:2.6, hp:999, atk:0, taken:1, spd:0,
  stats:{'체력':5,'파워':0,'스피드':0,'기술':0},
  passive:null,
  skills:[
    {k:'S1', ico:'—', name:'—', cd:99, desc:'연습 더미는 공격하지 않습니다.'},
    {k:'S2', ico:'—', name:'—', cd:99, desc:'연습 더미는 공격하지 않습니다.'}
  ],
  ult:{ico:'—', name:'—', cd:99, tag:'없음', desc:'연습 더미는 궁극기를 쓰지 않습니다.'}
};
CHAR_BY_ID['dummy'] = DUMMY_CHAR;
/* HUD 칩 · 결과 화면에서 쓰는 더미 아이콘 (과녁) */
AVATARS['dummy'] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
  '<rect width="64" height="64" rx="32" fill="#c39a5e"/>' +
  '<circle cx="32" cy="32" r="22" fill="#f2efe4"/>' +
  '<circle cx="32" cy="32" r="15" fill="#d6343a"/>' +
  '<circle cx="32" cy="32" r="8" fill="#f2efe4"/>' +
  '<circle cx="32" cy="32" r="3.6" fill="#d6343a"/></svg>');

const VILLAIN_IDS = ['dio','bruford','tarkus','jack','wangchan','doobie'];

/* ============================================================
   기본 공격 — 쿨 0.4초대의 짧은 견제기. 12인 전원에게 하나씩.
     kind:'melee' → 전방 짧은 타격 (reach = 사거리 px, halfW = 판정 두께)
     kind:'shot'  → 짧은 탄 (proj = 기존 탄 렌더러 종류)
   ============================================================ */
const BASIC_INFO = {
  jonathan:  {ico:'👊', name:'파문 잽',    label:'파문잽', kind:'melee', dmg:9,  cd:.42, reach:76,  halfW:22, knock:230, hamon:5},
  zeppeli:   {ico:'✊',  name:'줌 펀치',    label:'줌펀치', kind:'melee', dmg:10, cd:.44, reach:150, halfW:24, knock:250, hamon:5},
  speedwagon:{ico:'🎩', name:'모자 치기',   label:'모자',   kind:'melee', dmg:8,  cd:.44, reach:116, halfW:30, knock:230},
  dire:      {ico:'🗡', name:'파문 찌르기', label:'찌르기', kind:'melee', dmg:9,  cd:.42, reach:120, halfW:26, knock:220},
  straizo:   {ico:'✳',  name:'파문 파편',   label:'파편',   kind:'shot',  dmg:7,  cd:.46, proj:'needle',  speed:820, r:7,  life:.95},
  tonpetty:  {ico:'✴',  name:'파문 구슬',   label:'구슬',   kind:'shot',  dmg:7,  cd:.5,  proj:'cutter',  speed:640, r:10, life:1.15},
  /* 디오 평타 — 나이프 3자루를 부채꼴로 던진다. 쿨은 WRYYYYYY 외침(2.72초)이 끝날 때까지 */
  dio:       {ico:'🔪', name:'나이프 투척', label:'나이프', kind:'shot',  dmg:14, cd:2.72, proj:'knife',   speed:780, r:9,  life:1.05},
  bruford:   {ico:'🩸', name:'흑기 찌르기', label:'흑기',   kind:'melee', dmg:9,  cd:.44, reach:126, halfW:30, knock:240},
  tarkus:    {ico:'✊', name:'철권',        label:'철권',   kind:'melee', dmg:11, cd:.56, reach:112, halfW:38, knock:300},
  jack:      {ico:'🔪', name:'메스 투척',   label:'메스',   kind:'shot',  dmg:8,  cd:.44, proj:'scalpel', speed:860, r:8,  life:.9},
  wangchan:  {ico:'☠',  name:'독침 사출',   label:'독침',   kind:'shot',  dmg:7,  cd:.44, proj:'needle',  speed:760, r:7,  life:1.0},
  doobie:    {ico:'🐍', name:'뱀 이빨',     label:'이빨',   kind:'melee', dmg:8,  cd:.46, reach:114, halfW:30, knock:230},
  /* 3·4·5부 — 스탠드 주먹 4연타 (엔진의 m1 4연타 콤보를 그대로 쓴다) */
  jotaro:    {ico:'👊', name:'스타 플래티나 러시', label:'주먹', kind:'melee', dmg:9, cd:.42, reach:104, halfW:32, knock:240},
  dio3:      {ico:'👊', name:'더 월드 러시',      label:'주먹', kind:'melee', dmg:9, cd:.42, reach:104, halfW:32, knock:240},
  josuke:    {ico:'👊', name:'크레이지 다이아몬드 러시', label:'주먹', kind:'melee', dmg:9, cd:.42, reach:104, halfW:32, knock:240},
  giorno:    {ico:'👊', name:'골드 익스피리언스 러시', label:'주먹', kind:'melee', dmg:9, cd:.42, reach:104, halfW:32, knock:240},
  /* 4·5·6부 죠타로 · 6부 DIO — 같은 스탠드 주먹 */
  jotaro4:   {ico:'👊', name:'스타 플래티나 러시', label:'주먹', kind:'melee', dmg:9, cd:.42, reach:104, halfW:32, knock:240},
  jotaro5:   {ico:'👊', name:'스타 플래티나 러시', label:'주먹', kind:'melee', dmg:9, cd:.42, reach:104, halfW:32, knock:240},
  jotaro6:   {ico:'👊', name:'스타 플래티나 러시', label:'주먹', kind:'melee', dmg:9, cd:.42, reach:104, halfW:32, knock:240},
  dio6:      {ico:'👊', name:'더 월드 러시',      label:'주먹', kind:'melee', dmg:9, cd:.42, reach:104, halfW:32, knock:240},
  /* 6부 죠린 — 스톤 프리 주먹 */
  jolyne:    {ico:'👊', name:'스톤 프리 러시', label:'주먹', kind:'melee', dmg:9, cd:.42, reach:106, halfW:30, knock:240},
  /* 2·3·4부 파문 전사 — 파문 주먹 4연타 */
  joseph2:   {ico:'👊', name:'파문 주먹', label:'주먹', kind:'melee', dmg:9, cd:.42, reach:108, halfW:30, knock:240, hamon:5},
  joseph3:   {ico:'👊', name:'파문 주먹', label:'주먹', kind:'melee', dmg:9, cd:.42, reach:106, halfW:30, knock:240, hamon:5},
  joseph4:   {ico:'👊', name:'파문 주먹', label:'주먹', kind:'melee', dmg:9, cd:.42, reach:106, halfW:30, knock:240, hamon:5},
  caesar:    {ico:'👊', name:'파문 주먹', label:'주먹', kind:'melee', dmg:9, cd:.42, reach:104, halfW:30, knock:240, hamon:5}
};
const basicOf = id => BASIC_INFO[id] || BASIC_INFO.jonathan;

/* ============================================================
   특별 (SPECIAL) — 각성하면 함께 발동해 각성하는 12초 동안 기본 공격·방어가 강화된다.
   지금은 죠나단만 완성. 나머지 11인은 버튼만 있고 '준비중'.
   ============================================================ */
const SPECIALS = {
  jonathan: {
    ico: '✦', name: '파문 특별', label: '특별',
    dur: 12, cd: 20,
    punchName: '파문 펀치', guardName: '파문 방어',
    desc: '각성하는 12초 동안 기본 공격이 「파문 펀치」(추가 피해 + 화상), 방어가 「파문 방어」(피해 88% 경감 · 근접 공격자에게 파문 반격)로 바뀐다.'
  },
  zeppeli: {
    ico: '✦', name: '파문 특별', label: '특별',
    dur: 12, cd: 20,
    punchName: '파문 치료', guardName: null, noGuard: true,
    healBurst: 55, healTick: 3.5, healTickGap: .5,
    desc: '각성하는 12초 동안 기본 공격(줌 펀치)과 스킬이 파문으로 강화된다(피해 증가 + 화상). 발동 즉시 「파문 치료」로 55 회복하고, 12초 동안 0.5초마다 3.5씩 서서히 회복한다. 방어는 평소 그대로 — 죠나단의 파문 방어로 바뀌지 않는다.'
  }
};
const specialOf = id => SPECIALS[id] || null;

/* skill display names for the HUD */
const SKILL_LABELS = {
  jonathan:['스칼렛','PLUCK'],
  zeppeli :['커터','토네이도'],
  speedwagon:['모자','키트'],
  dire    :['크로스','장미'],
  straizo :['연격','공자경'],
  tonpetty:['예지','파문파'],
  dio     :['빙결','공자경'],
  bruford :['카브르','검격'],
  tarkus  :['사슬','분쇄'],
  jack    :['메스','습격'],
  wangchan:['독침','손톱'],
  doobie  :['독사','혀'],
  jotaro  :['오라러쉬','스타핑거'],
  dio3    :['무다러쉬','시간정지'],
  josuke  :['도라라','수복'],
  giorno  :['무다러쉬','감각폭주'],
  jotaro4 :['오라러쉬','스타핑거'],
  jotaro5 :['오라러쉬','스타핑거'],
  jotaro6 :['오라러쉬','스타핑거'],
  dio6    :['무다러쉬','시간정지'],
  jolyne  :['실올가미','오라러쉬'],
  joseph2 :['크래커','토미건'],
  joseph3 :['허밋채찍','결계'],
  joseph4 :['허밋채찍','결계'],
  caesar  :['샤본런처','샤본커터']
};

/* ============================================================
   #act-ult(3번) 자리 라벨
   · 각성 전 : 그 캐릭터의 3번 스킬 짧은 이름 (없으면 '3번' = 준비중)
   · 각성 중 : 원래 궁극기의 짧은 이름 — 버튼 폭이 좁아 이 정도로만 적는다
   ============================================================ */
const ULT_SHORT = {
  jonathan:'선라이트', zeppeli:'선라이트',
  speedwagon:'투지', dire:'썬더크로스', straizo:'공열연격', tonpetty:'천리파',
  dio:'무다러시', bruford:'마카브르', tarkus:'스네이크', jack:'난도질',
  wangchan:'독조난무', doobie:'독사광란',
  jotaro:'더월드', jotaro4:'더월드', jotaro5:'더월드', jotaro6:'더월드',
  dio3:'로드롤러', dio6:'로드롤러',
  josuke:'도라라피니시', giorno:'무다피니시', jolyne:'1000구러쉬',
  joseph2:'파문오버', caesar:'샤본렌즈', joseph3:'허밋오버', joseph4:'허밋오버'
};
const s3Of = c => (c && c.s3) || null;
const s3Label = c => (c && c.s3 && c.s3.short) || '3번';
const ultLabel = c => (c && (ULT_SHORT[c.id] || (c.ult && c.ult.short))) || '궁극';
