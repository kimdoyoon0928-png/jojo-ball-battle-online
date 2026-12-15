/* ============================================================
   🌀 유물의 포탈 · 🏺 로비 «유물» 탭 · 🔒 잠금 코드창
   ------------------------------------------------------------
   사용자 요청 (#11522 · #11550 · #11559 · #11568 · #11577 · #11582 · #11604):
     · 10웨이브 중간보스를 잡으면 아레나 중앙에 포탈이 열리고, 들어가면
       ① 🏺 유물 뽑기 (1회 1토큰 · 10회 9토큰)  ② 🎰 룰렛 도박 (코인/토큰 선택)
     · 로비 하단 4번째 «잠금» 을 🏺 유물 로 열어 전설 2 + 신화 1 장착
     · 5번째 잠금 탭 맨 아래 코드창에 «테스트» → 30분간 신성의 효과

   이 파일은 «화면» 만 맡는다 — 유물 목록·확률·보관은 69b-relics.js(RELICS),
   판 안의 효과·토큰·포탈 판정은 66-survive.js(VSURV) 가 들고 있다.
   ============================================================ */
var PORTAL_UI = (function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  /* ---------------- 표준 37칸 룰렛 ----------------
     0 하나 + 1~36. 유럽식 표준 배치(빨강·검정이 번갈아)를 그대로 쓴다.
     빨강 18 · 검정 18 · 초록(0) 1 = 37칸. */
  var WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5,
    24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  var RED = { 1: 1, 3: 1, 5: 1, 7: 1, 9: 1, 12: 1, 14: 1, 16: 1, 18: 1, 19: 1, 21: 1, 23: 1, 25: 1, 27: 1, 30: 1, 32: 1, 34: 1, 36: 1 };
  var STEP = Math.PI * 2 / 37;
  var PAY = { red: 2, black: 2, green: 36 };

  function colorOf(n) { return n === 0 ? 'green' : (RED[n] ? 'red' : 'black'); }

  var bet = { cur: 'coin', color: 'red', amt: 1 };
  /* ballR 은 «지금 구슬이 도는 반지름». 처음에는 테두리 위에 올려 둔다 */
  var spin = { on: false, rot: 0, ballA: -Math.PI / 2, ballR: 150, t: 0, dur: 0,
    fromRot: 0, toRot: 0, fromR: 150, toR: 118, win: -1, landed: false, msg: '', betColor: 'red', amt: 1, cur: 'coin' };
  var raf = 0, lastWin = [], history = [];
  var open = false;
  var TAB = 'draw';

  function p() {
    try { return (typeof VSURV !== 'undefined' && VSURV._V()) ? (VSURV._V().me || VSURV._V().party[0]) : null; } catch (e) { return null; }
  }
  function coins() { var b = p(); return b && b.vs ? (b.vs.coin | 0) : 0; }
  function tokens() { try { return VSURV.token(); } catch (e) { return 0; } }
  function sfx(k) { try { if (typeof SFX !== 'undefined' && SFX.play) SFX.play(k); } catch (e) {} }
  function money(cur) { return cur === 'token' ? tokens() : coins(); }
  function pay(cur, n) {
    var b = p();
    if (!b || !b.vs) return false;
    if (cur === 'token') {
      if ((b.vs.token | 0) < n) return false;
      b.vs.token = (b.vs.token | 0) - n;
      return true;
    }
    if ((b.vs.coin | 0) < n) return false;
    b.vs.coin = (b.vs.coin | 0) - n;
    return true;
  }
  function gain(cur, n) {
    var b = p();
    if (!b || !b.vs) return;
    if (cur === 'token') b.vs.token = (b.vs.token | 0) + n;
    else b.vs.coin = (b.vs.coin | 0) + n;
  }

  /* ---------------- 포탈 열기 / 닫기 ---------------- */
  function openPortal() {
    var box = $('vs-portal');
    if (!box) return false;
    open = true;
    box.classList.remove('hidden');
    setTab('draw');
    refreshRes();
    renderRunList();
    drawWheel();
    sfx('select');
    return true;
  }
  function closePortal() {
    var box = $('vs-portal');
    open = false;
    if (box) box.classList.add('hidden');
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    spin.on = false;
    spin.landed = false;
  }
  function refreshRes() {
    var t = $('pt-token'); if (t) t.textContent = String(tokens());
    var c = $('pt-coin'); if (c) c.textContent = String(coins());
    var d1 = $('pt-d1'), d10 = $('pt-d10');
    if (d1) d1.classList.toggle('poor', tokens() < 1);
    if (d10) d10.classList.toggle('poor', tokens() < 9);
    var next = $('pt-next-wave');
    if (next) {
      var w = 11;
      try { w = (VSURV._V().wave | 0) + 1; } catch (e) {}
      next.textContent = '다음 웨이브 ' + w + ' ▶';
    }
  }
  function setTab(k) {
    TAB = k;
    var d = $('pt-draw'), r = $('pt-rou');
    if (d) d.classList.toggle('hidden', k !== 'draw');
    if (r) r.classList.toggle('hidden', k !== 'rou');
    document.querySelectorAll('#vs-portal .pt-tab').forEach(function (b) {
      var on = b.getAttribute('data-pt') === k;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (k === 'rou') { drawWheel(); syncBetUi(); }
    else refreshRes();
  }

  /* ---------------- 유물 뽑기 ---------------- */
  function rarityHtml(list) {
    return list.map(function (g, i) {
      if (g.divine) {
        return '<div class="pt-card divine" style="--i:' + i + '">' +
          '<span class="pc-ico">✨</span>' +
          '<span class="pc-tx"><b>신성 — 전설~신화 전부<span class="pc-rar">신성</span></b>' +
          '<span>' + (g.got || []).map(function (id) {
            var r = RELICS.get(id);
            return r ? (r.ico + ' ' + r.nm) : id;
          }).join(' · ') + '</span></span></div>';
      }
      var tag = g.keep ? (g.equipped ? '보관 · 장착' : '보관함') : '이번 판';
      return '<div class="pt-card r-' + g.r + '" style="--i:' + i + '" data-id="' + g.id + '">' +
        '<span class="pc-ico">' + g.ico + '</span>' +
        '<span class="pc-tx"><b>' + g.nm + '<span class="pc-rar" style="--c:' + g.col + '">' + g.rar + '</span></b>' +
        '<span>' + g.d + '</span></span>' +
        '<span class="pc-tag" style="--c:' + g.col + '">' + tag + '</span></div>';
    }).join('');
  }
  function renderDrawResult(res) {
    var box = $('pt-result');
    if (!box) return;
    if (!res || !res.ok) {
      box.innerHTML = '<p class="pt-nope">' + ((res && res.msg) || '뽑을 수 없습니다') + '</p>';
      return;
    }
    box.innerHTML = '<div class="pt-cards' + (res.list.length > 1 ? ' many' : '') + '">' + rarityHtml(res.list) + '</div>' +
      '<p class="pt-cost">🎟 ' + res.cost + ' 사용 · 남은 토큰 <b>' + res.token + '</b></p>';
  }
  function doDraw(n) {
    if (spin.on) return;
    if (typeof VSURV === 'undefined' || !VSURV.relicDraw) return;
    var res = VSURV.relicDraw(n);
    renderDrawResult(res);
    refreshRes();
    renderRunList();
    if (res && res.ok) {
      var jack = res.list.some(function (g) { return g.r === 'divine' || g.r === 'myth'; });
      sfx(jack ? 'win' : 'buff');
      var box = $('pt-result');
      if (box && jack) { box.classList.remove('jack'); void box.offsetWidth; box.classList.add('jack'); }
    } else sfx('ui');
  }
  function renderRunList() {
    var box = $('pt-runlist');
    if (!box) return;
    var list = (typeof VSURV !== 'undefined' && VSURV.relicRunList) ? VSURV.relicRunList() : [];
    if (!list.length) { box.innerHTML = '<p class="pt-empty">아직 이번 판에 모은 유물이 없다</p>'; return; }
    box.innerHTML = list.map(function (r) {
      return '<span class="pt-chip" style="--c:' + r.col + '" title="' + r.d + '">' +
        r.ico + ' ' + r.nm + (r.n > 1 ? ' ×' + r.n : '') + '<i>' + r.rar + '</i></span>';
    }).join('');
  }
  function renderOdds() {
    var box = $('pt-odds');
    if (!box || typeof RELICS === 'undefined') return;
    box.innerHTML = RELICS.odds().map(function (o) {
      return '<span class="pt-odd" style="--c:' + o.col + '"><b>' + o.nm + '</b><i>' + o.pct + '%</i></span>';
    }).join('');
  }

  /* ---------------- 룰렛 ---------------- */
  function syncBetUi() {
    var t = $('pt-token'); if (t) t.textContent = String(tokens());
    var c = $('pt-coin'); if (c) c.textContent = String(coins());
    document.querySelectorAll('#pt-curr button').forEach(function (b) {
      var on = b.getAttribute('data-cur') === bet.cur;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    document.querySelectorAll('#pt-bets .pt-betb').forEach(function (b) {
      var on = b.getAttribute('data-bet') === bet.color;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var have = money(bet.cur);
    var amt = Math.min(bet.amt === 'max' ? have : bet.amt, Math.max(1, have)) || 1;
    var sp = $('pt-spin');
    if (sp) {
      sp.disabled = spin.on || have < 1;
      sp.textContent = spin.on ? '돌아가는 중…' : ('🎰 ' + (bet.cur === 'token' ? '🎟' : '🪙') + amt + ' 걸고 돌리기');
    }
    var h = $('pt-have');
    if (h) h.textContent = (bet.cur === 'token' ? '🎟 ' : '🪙 ') + have;
  }
  function drawWheel() {
    var cv = $('pt-wheel');
    if (!cv || !cv.getContext) return;
    var c = cv.getContext('2d');
    var W = cv.width, H = cv.height, cx = W / 2, cy = H / 2;
    var R = Math.min(W, H) * .5 - 6;
    c.clearRect(0, 0, W, H);
    /* 바깥 테 : 목재 느낌 */
    c.save();
    c.translate(cx, cy);
    var wood = c.createRadialGradient(0, 0, R * .55, 0, 0, R + 5);
    wood.addColorStop(0, '#3a2412'); wood.addColorStop(1, '#170d06');
    c.fillStyle = wood;
    c.beginPath(); c.arc(0, 0, R + 6, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#8a6a2a'; c.lineWidth = 2.4;
    c.beginPath(); c.arc(0, 0, R + 4.5, 0, Math.PI * 2); c.stroke();
    /* 칸 */
    for (var i = 0; i < 37; i++) {
      var n = WHEEL[i];
      var a0 = spin.rot + i * STEP - Math.PI / 2;
      var a1 = a0 + STEP;
      var col = colorOf(n);
      var lit = spin.landed && i === spin.win;
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, R, a0, a1);
      c.closePath();
      c.fillStyle = col === 'red' ? (lit ? '#ff6b72' : '#c1272d')
        : col === 'black' ? (lit ? '#5a5a66' : '#1a1a20')
        : (lit ? '#68ffa0' : '#1f8a4c');
      c.fill();
      c.strokeStyle = 'rgba(255,226,150,.55)'; c.lineWidth = 1;
      c.stroke();
      /* 숫자 */
      var am = a0 + STEP * .5;
      c.save();
      c.rotate(am + Math.PI / 2);
      c.fillStyle = '#fff6cf';
      c.font = '700 ' + (W > 300 ? 11 : 9) + 'px system-ui,sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(n), 0, -R * .86);
      c.restore();
    }
    /* 가운데 축 */
    var hub = c.createRadialGradient(0, -2, 2, 0, 0, R * .3);
    hub.addColorStop(0, '#ffe9a8'); hub.addColorStop(.6, '#8a5a18'); hub.addColorStop(1, '#2a1808');
    c.fillStyle = hub;
    c.beginPath(); c.arc(0, 0, R * .28, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#ffd23f'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(0, 0, R * .28, 0, Math.PI * 2); c.stroke();
    /* 구슬 — 회전하는 동안 테두리를 돌고, 멈추면 당첨 칸 안에 앉는다 */
    var bx = Math.cos(spin.ballA) * spin.ballR, by = Math.sin(spin.ballA) * spin.ballR;
    c.shadowColor = '#fff6cf'; c.shadowBlur = 12;
    var bg = c.createRadialGradient(bx - 2, by - 2, 1, bx, by, 8);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(.55, '#f4f4f4'); bg.addColorStop(1, '#b9c2cc');
    c.fillStyle = bg;
    c.beginPath(); c.arc(bx, by, 7.5, 0, Math.PI * 2); c.fill();
    c.shadowBlur = 0;
    c.restore();
    /* 위쪽 포인터 — 원판 테 안쪽에 두어 잘리지 않게 */
    c.save();
    c.translate(cx, cy - R + 1);
    c.fillStyle = '#ffd23f';
    c.shadowColor = '#ffe98a'; c.shadowBlur = 10;
    c.beginPath(); c.moveTo(0, 13); c.lineTo(-7, -1); c.lineTo(7, -1); c.closePath(); c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = '#6a4a08'; c.lineWidth = 1.4; c.stroke();
    c.restore();
    /* 결과 문구 */
    var lb = $('pt-last');
    if (lb && !spin.on) lb.innerHTML = spin.msg;
  }

  function pickWin() {
    /* 공정한 37칸 추첨 */
    return (Math.random() * 37) | 0;
  }
  function doSpin(durMs) {
    if (spin.on) return;
    var have = money(bet.cur);
    var amt = bet.amt === 'max' ? have : Math.min(bet.amt, have);
    if (amt < 1 || have < 1) { sfx('ui'); spin.msg = '<b class="bad">걸 재화가 모자랍니다</b>'; drawWheel(); return; }
    if (!pay(bet.cur, amt)) { sfx('ui'); return; }
    spin.on = true;
    spin.landed = false;
    spin.win = pickWin();
    var winSlot = WHEEL[spin.win];
    var winCol = colorOf(winSlot);
    /* 목표 회전 — 당첨 칸 한가운데가 위(포인터)에 오게, 6바퀴 더 돈다 */
    var want = -Math.PI / 2 - (spin.win + .5) * STEP;
    var base = spin.rot;
    var diff = want - base;
    diff = ((diff % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) + Math.PI * 2 * 6;
    spin.fromRot = base;
    spin.toRot = base + diff;
    spin.t = 0;
    spin.dur = (durMs > 0) ? (durMs / 1000) : 4.6;
    spin.fromR = 150; spin.toR = 118;
    spin.amt = amt; spin.cur = bet.cur; spin.winSlot = winSlot; spin.winCol = winCol;
    spin.betColor = bet.color;
    spin.msg = '';
    sfx('lever');
    refreshRes();
    syncBetUi();
    var t0 = performance.now();
    function frame(now) {
      var k = Math.min(1, (now - t0) / (spin.dur * 1000));
      var e = 1 - Math.pow(1 - k, 4);          /* easeOutQuart — 빙글빙글 돌다 «딱» */
      spin.rot = spin.fromRot + (spin.toRot - spin.fromRot) * e;
      spin.ballR = spin.fromR + (spin.toR - spin.fromR) * e;
      /* 구슬은 원판을 거꾸로 몇 바퀴 돌다가 당첨 칸에 앉는다 */
      var finalA = spin.toRot + (spin.win + .5) * STEP - Math.PI / 2;
      spin.ballA = finalA - (1 - e) * Math.PI * 2 * 5;
      if (k >= 1) {
        spin.rot = spin.toRot;
        spin.ballR = spin.toR;
        spin.ballA = finalA;
        spin.on = false;
        spin.landed = true;
        settle();
        drawWheel();
        syncBetUi();
        return;
      }
      drawWheel();
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }
  function settle() {
    /* 걸었던 색은 spin 에 기억해 둔다 (돌리는 동안 바뀌어도 결과는 그때 기준) */
    var hit = spin.winCol === spin.betColor;
    var back = hit ? spin.amt * PAY[spin.winCol] : 0;
    if (hit) gain(spin.cur, back);
    history.unshift(spin.winSlot);
    if (history.length > 8) history.pop();
    var colName = spin.winCol === 'red' ? '빨강' : spin.winCol === 'black' ? '검정' : '초록';
    var unit = spin.cur === 'token' ? '🎟' : '🪙';
    spin.msg = '<b class="' + (hit ? 'win' : 'lose') + '">' + spin.winSlot + ' · ' + colName + '</b> ' +
      (hit ? ('적중! ' + unit + back + ' 획득') : (unit + spin.amt + ' 잃음')) +
      (history.length > 1 ? '<span class="pt-hist">최근 ' + history.slice(0, 6).join(' · ') + '</span>' : '');
    if (hit) sfx(spin.winCol === 'green' ? 'win' : 'buff');
    else sfx('ui');
    var lb = $('pt-last');
    if (lb) lb.innerHTML = spin.msg;
    refreshRes();
  }

  /* ---------------- 연결 ---------------- */
  var bound = false;
  function bind() {
    if (bound) return;
    bound = true;
    var box = $('vs-portal');
    if (!box) return;
    box.addEventListener('click', function (ev) {
      var t = ev.target;
      var tab = t.closest ? t.closest('.pt-tab') : null;
      if (tab) { sfx('ui'); setTab(tab.getAttribute('data-pt')); return; }
      if (t.closest && t.closest('#pt-d1')) { doDraw(1); return; }
      if (t.closest && t.closest('#pt-d10')) { doDraw(10); return; }
      if (t.closest && t.closest('#pt-close')) { closeAndLeave(false); return; }
      if (t.closest && t.closest('#pt-leave')) { closeAndLeave(false); return; }
      if (t.closest && t.closest('#pt-next-wave')) { closeAndLeave(true); return; }
      var cur = t.closest ? t.closest('#pt-curr button') : null;
      if (cur) { sfx('ui'); bet.cur = cur.getAttribute('data-cur'); syncBetUi(); return; }
      var bb = t.closest ? t.closest('#pt-bets .pt-betb') : null;
      if (bb) { sfx('ui'); bet.color = bb.getAttribute('data-bet'); syncBetUi(); return; }
      var am = t.closest ? t.closest('#pt-amt button') : null;
      if (am) {
        sfx('ui');
        var v = am.getAttribute('data-amt');
        bet.amt = v === 'max' ? 'max' : (+v | 0);
        document.querySelectorAll('#pt-amt button').forEach(function (b) {
          b.classList.toggle('on', b.getAttribute('data-amt') === v);
        });
        syncBetUi();
        return;
      }
      if (t.closest && t.closest('#pt-spin')) {
        spin.betColor = bet.color;
        doSpin();
      }
    });
    renderOdds();
    drawWheel();
  }
  function closeAndLeave(next) {
    try { if (typeof VSURV !== 'undefined' && VSURV.leavePortal) VSURV.leavePortal(!!next); } catch (e) {}
    closePortal();
  }

  /* 포탈 밖에서도 «유물 HUD» 버튼을 쓸 수 있게 */
  function bindHud() {
    var ids = [['vs-awkb', function () { VSURV.relicAwaken(); updateHudSoon(); }],
      ['vs-dashb', function () { VSURV.relicDash(); updateHudSoon(); }],
      ['vs-starb', function () { VSURV.relicSummon(); updateHudSoon(); }],
      ['vs-ajab', function () {
        var r = VSURV.relicCreature();
        if (r && !r.ok && r.msg) { try { UI.banner(r.msg, 1200); } catch (e) {} }
        updateHudSoon();
      }]];
    ids.forEach(function (spec) {
      var el = $(spec[0]);
      if (!el || el.__ptHooked) return;
      el.__ptHooked = true;
      el.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); spec[1](); });
    });
  }
  function updateHudSoon() { try { VSURV.updateHud(); } catch (e) {} }

  /* ============================================================
     🏺 로비 «유물» 탭
     ============================================================ */
  var RELICTAB = (function () {
    'use strict';
    var $ = function (id) { return document.getElementById(id); };
    function sfx(k) { try { if (typeof SFX !== 'undefined' && SFX.play) SFX.play(k); } catch (e) {} }
    function toast(msg) {
      var el = $('lob-toast');
      if (!el) return;
      el.textContent = msg;
      el.classList.add('on');
      clearTimeout(toast.__t);
      toast.__t = setTimeout(function () { el.classList.remove('on'); }, 2200);
    }
    function leftText(ms) {
      var s = Math.ceil(ms / 1000), m = Math.floor(s / 60);
      return m + ':' + String(s % 60).padStart(2, '0');
    }
    function card(id) {
      var r = RELICS.get(id);
      if (!r) return '';
      var rr = RELICS.rarityOf(id);
      var eq = RELICS.equipped().indexOf(id) >= 0;
      var on = (id === 'm_mask') ? RELICS.maskOn() : eq;
      return '<button type="button" class="rl-card' + (eq ? ' eq' : '') + '" data-rid="' + id + '"' +
        ' style="--c:' + rr.col + '" aria-pressed="' + (eq ? 'true' : 'false') + '">' +
        '<span class="rl-ico">' + r.ico + '</span>' +
        '<span class="rl-tx"><b>' + r.nm + '<em>' + rr.nm + '</em></b><span>' + r.d + '</span></span>' +
        '<span class="rl-slot">' + (eq ? '장착 중' : '장착') + '</span>' +
        (on && id === 'm_mask' ? '<span class="rl-on">사용 중</span>' : '') +
        '</button>';
    }
    function render() {
      var box = $('lob-relic');
      if (!box || typeof RELICS === 'undefined') return;
      var div = RELICS.divineLeft();
      var bnr = $('rl-banner');
      if (bnr) {
        if (div > 0) {
          bnr.classList.remove('hidden');
          bnr.innerHTML = '✨ <b>신성의 효과</b> — 모든 전설·신화 사용 가능 · 남은 시간 <b>' + leftText(div) + '</b>';
        } else bnr.classList.add('hidden');
      }
      /* 장착 칸 */
      var sl = $('rl-slots');
      if (sl) {
        var L = RELICS.equippedLegend(), M = RELICS.equippedMyth();
        var one = function (id, lab) {
          var r = id ? RELICS.get(id) : null;
          return '<div class="rl-slotbox' + (r ? ' on' : '') + '" style="--c:' + (r ? RELICS.rarityOf(id).col : '#666') + '">' +
            '<span class="rs-lb">' + lab + '</span>' +
            '<span class="rs-nm">' + (r ? (r.ico + ' ' + r.nm) : '비어 있음') + '</span></div>';
        };
        sl.innerHTML = one(L[0], '전설 1') + one(L[1], '전설 2') + one(M, '신화 1');
      }
      /* 돌가면 사용 / 에이자의 적석 */
      var act = $('rl-actions');
      if (act) {
        var mask = RELICS.own('m_mask');
        var aja = RELICS.own('m_aja');
        var maskEq = RELICS.equippedMyth() === 'm_mask';
        var ajaN = RELICS.ajaCharges();
        act.innerHTML =
          '<div class="rl-act">' +
            '<div class="ra-tx"><b>🎭 수상한 돌가면</b><span>장착한 뒤 <b>사용</b>하면 뱀파이어 — 데미지·공격 속도 상승 + 흡혈. ⭐ 증표와 함께 쓸 수 없다</span></div>' +
            '<button type="button" id="rl-mask" class="rl-btn' + (RELICS.maskOn() ? ' on' : '') + '"' +
              (maskEq ? '' : ' disabled') + '>' + (RELICS.maskOn() ? '사용 중 — 끄기' : '사용') + '</button>' +
          '</div>' +
          '<div class="rl-act">' +
            '<div class="ra-tx"><b>💎 에이자의 적석</b><span>' +
              (aja ? ('1회용 · 남은 횟수 <b>' + ajaN + '</b> — 판 안의 💎 버튼으로 사용') : '돌가면을 얻은 뒤에만 얻을 수 있다') +
            '</span></div>' +
            '<span class="rl-state">' + (aja ? (ajaN > 0 ? '보유' : '사용 완료') : '🔒 미획득') + '</span>' +
          '</div>';
        var mb = $('rl-mask');
        if (mb && !mb.__hooked) {
          mb.__hooked = true;
          mb.addEventListener('click', function (ev) {
            ev.preventDefault(); ev.stopPropagation();
            var r = RELICS.setMaskUse(!RELICS.maskOn());
            sfx(r.ok ? 'buff' : 'ui');
            if (!r.ok) toast(r.msg);
            render();
          });
        }
      }
      /* 보관함 */
      var own = $('rl-own');
      if (own) {
        var ids = RELICS.LIST.filter(function (r) { return RELICS.RARITY[r.r].keep && r.r !== 'divine'; })
          .filter(function (r) { return RELICS.own(r.id); })
          .map(function (r) { return r.id; });
        own.innerHTML = ids.length
          ? ids.map(card).join('')
          : '<p class="rl-empty">아직 보관한 전설·신화가 없다 — 🌀 포탈에서 뽑아라</p>';
        own.querySelectorAll('.rl-card').forEach(function (el) {
          el.addEventListener('click', function (ev) {
            ev.preventDefault(); ev.stopPropagation();
            var id = el.getAttribute('data-rid');
            var r = RELICS.equip(id);
            sfx(r.ok ? 'buff' : 'ui');
            if (!r.ok) toast(r.msg);
            render();
          });
        });
      }
      var note = $('rl-note');
      if (note) {
        note.innerHTML = '전설 <b>2칸</b> · 신화 <b>1칸</b> — 장착한 유물은 <b>모든 판</b>에 적용된다 · ' +
          '일반·희귀·영웅은 포탈에서 얻은 그 판에서만 쓰인다';
      }
    }
    return { render: render };
  })();

  /* ============================================================
     🔒 5번째 잠금 탭 — 맨 아래 코드창
     ============================================================ */
  var LOCKTAB = (function () {
    'use strict';
    var $ = function (id) { return document.getElementById(id); };
    function sfx(k) { try { if (typeof SFX !== 'undefined' && SFX.play) SFX.play(k); } catch (e) {} }
    function msg(txt, ok) {
      var el = $('lk-msg');
      if (!el) return;
      el.textContent = txt;
      el.classList.toggle('ok', !!ok);
      el.classList.toggle('bad', !ok);
    }
    function apply() {
      var inp = $('lk-code');
      if (!inp || typeof RELICS === 'undefined') return false;
      var raw = (inp.value || '').trim().toLowerCase();
      if (raw === '테스트' || raw === 'test') {
        RELICS.setDivine(30 * 60 * 1000);         /* 30분 */
        msg('✨ 신성의 효과 — 30분 동안 모든 전설·신화를 쓸 수 있다', true);
        inp.value = '';
        sfx('win');
        try { RELICTAB.render(); } catch (e) {}
        return true;
      }
      msg('코드가 맞지 않습니다', false);
      sfx('ui');
      return false;
    }
    function bind() {
      var go = $('lk-go');
      if (go && !go.__hooked) {
        go.__hooked = true;
        go.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); apply(); });
      }
      var inp = $('lk-code');
      if (inp && !inp.__hooked) {
        inp.__hooked = true;
        inp.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') { ev.preventDefault(); apply(); }
        });
        inp.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
      }
    }
    return { bind: bind, apply: apply };
  })();

  /* ---------------- 부팅 ---------------- */
  function boot() {
    bind();
    bindHud();
    LOCKTAB.bind();
    try { RELICTAB.render(); } catch (e) {}
    /* 로비 «유물» 탭을 열 때마다 새로 그린다 (다른 탭을 다녀와도) */
    var nav = $('lob-nav');
    if (nav && !nav.__ptHooked) {
      nav.__ptHooked = true;
      nav.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('.ln-btn') : null;
        if (!b) return;
        var k = b.getAttribute('data-ltab');
        setTimeout(function () {
          if (k === 'relic') { try { RELICTAB.render(); } catch (e) {} }
          if (k === 'lock2') LOCKTAB.bind();
        }, 0);
      });
    }
    /* 신성 남은 시간 배너 — 1초에 한 번만 */
    setInterval(function () {
      var bnr = $('rl-banner');
      if (!bnr || document.hidden) return;
      var d = RELICS.divineLeft();
      if (d > 0) {
        bnr.classList.remove('hidden');
        bnr.innerHTML = '✨ <b>신성의 효과</b> — 모든 전설·신화 사용 가능 · 남은 시간 <b>' +
          (function (ms) { var s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); })(d) + '</b>';
      } else bnr.classList.add('hidden');
    }, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 40); });
  else setTimeout(boot, 40);

  return {
    open: openPortal,
    close: closePortal,
    isOpen: function () { return open; },
    tab: function () { return TAB; },
    setTab: setTab,
    draw: doDraw,
    /* durMs — 검증용으로 빨리 돌리기 (생략하면 4.6초) */
    spin: function (color, durMs) { if (color) bet.color = color; spin.betColor = bet.color; doSpin(durMs); },
    bet: function () { return JSON.parse(JSON.stringify(bet)); },
    setBet: function (o) { if (o) { if (o.cur) bet.cur = o.cur; if (o.color) bet.color = o.color; if (o.amt != null) bet.amt = o.amt; } syncBetUi(); },
    wheel: function () { return { rot: +spin.rot.toFixed(3), win: spin.win, landed: spin.landed, on: spin.on, slot: spin.landed ? WHEEL[spin.win] : -1 }; },
    /* 🧪 검증용 — 37칸 구성(빨강 18 · 검정 18 · 초록 1)과 배당 */
    wheelInfo: function () {
      var n = { red: 0, black: 0, green: 0 };
      WHEEL.forEach(function (v) { n[colorOf(v)]++; });
      return { slots: WHEEL.length, colors: n, pay: PAY, order: WHEEL.slice() };
    },
    relicTab: RELICTAB,
    lockTab: LOCKTAB,
    code: function (v) { var i = $('lk-code'); if (i) i.value = v; return LOCKTAB.apply(); }
  };
})();
