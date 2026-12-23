/* ular-listrik.js
   Ular listrik yang berenang di sela-sela tombol menu. Saat badannya menyentuh sebuah tombol,
   tombol itu "tersengat": menyala berkedip lalu bergetar, persis seperti kartu yang teraliri listrik
   di aplikasi silsilah-bani-isbadar (model animasi "Glow + Getar"):
     - kepala/denyut listrik berlapis: halo lebar + lapisan tengah + inti putih
     - 8 warna listrik yang sama (FLOW_COLORS), berganti tiap sengatan baru
     - tombol: drop-shadow + brightness berkedip, lalu getar lewat properti CSS `translate`
   Ular digambar di kanvas (tidak menghalangi klik). Sesekali ia lewat DI BAWAH tombol (hilang di
   baliknya) dan sesekali lewat DI ATAS tombol, supaya terlihat menjalin di sela-sela tombol.
   Mati otomatis bila pengguna memilih "kurangi gerakan" di perangkatnya. */
(function () {
  'use strict';
  if (!window.requestAnimationFrame || !window.Path2D || !document.querySelector) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var menu = document.querySelector('.menu');
  var els = menu ? [].slice.call(menu.querySelectorAll('.tombol')) : [];
  if (!els.length) return;

  /* ===== Pengaturan (silakan diubah) ===== */
  var PANJANG = 300;      // panjang ular (px, pada layar HP ~390px)
  var TEBAL = 8;          // setengah tebal badan terlebar (px)
  var KECEPATAN = 96;     // px per detik
  var DPR_MAX = 2;        // batas ketajaman kanvas

  var COLORS = ['#22d3ee', '#a3e635', '#f472b6', '#fbbf24', '#a78bfa', '#34d399', '#fb7185', '#60a5fa']; // = FLOW_COLORS silsilah
  var RGB = COLORS.map(function (h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; });
  var TAU = Math.PI * 2;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrap(a) { return ((a + Math.PI) % TAU + TAU) % TAU - Math.PI; }
  function rgba(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + a + ')'; }

  /* ===== Kanvas: satu DI BAWAH tombol, satu DI ATAS tombol ===== */
  function mk(z) {
    var c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:' + z;
    document.body.appendChild(c);
    return c;
  }
  var cvB = mk(0), cvT = mk(2);
  var xB = cvB.getContext('2d'), xT = cvT.getContext('2d');
  if (!xB || !xT) return;

  var W = 0, H = 0, dpr = 1, sc = 1, L = PANJANG, NS = 56, WMAX = TEBAL, V = KECEPATAN, dprMax = DPR_MAX;
  var BX = [], BY = [], TX = [], TY = [], WD = [], LX = [], LY = [], RX = [], RY = [];

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    dpr = Math.min(dprMax, window.devicePixelRatio || 1);
    [cvB, cvT].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    xB.setTransform(dpr, 0, 0, dpr, 0, 0); xT.setTransform(dpr, 0, 0, dpr, 0, 0);
    sc = clamp(Math.min(W, 560) / 390, 0.85, 1.4);
    L = PANJANG * sc; WMAX = TEBAL * sc; V = KECEPATAN * sc;
    NS = Math.round(L / 4.5) + 1;
  }

  /* ===== Bentuk tombol (untuk deteksi sentuhan & pemotongan "di atas tombol") ===== */
  var cards = els.map(function (el) {
    return { el: el, shapes: [], rect: null, cx: 0, cy: 0, touching: false, over: false,
             lastSeen: -9, lastStrong: -9, lastSoft: -9, hx: 0, hy: 0 };
  });
  var B = { l: 0, t: 0, r: 0, b: 0 };

  function measure() {
    var l = 1e9, t = 1e9, r = -1e9, b = -1e9;
    cards.forEach(function (c) {
      var rc = c.el.getBoundingClientRect();
      c.rect = rc; c.cx = rc.left + rc.width / 2; c.cy = rc.top + rc.height / 2;
      c.shapes.length = 0;
      var pil = c.el.querySelector('.pil');
      var ci = c.el.querySelector('.bulat') || c.el.querySelector('.foto');
      if (pil) {
        var p = pil.getBoundingClientRect(), R = p.height / 2;
        c.shapes.push({ t: 'cap', ax: p.left + R, ay: p.top + R, bx: p.right - R, by: p.top + R, r: R });
      }
      if (ci) {
        var q = ci.getBoundingClientRect();
        c.shapes.push({ t: 'cir', ax: q.left + q.width / 2, ay: q.top + q.height / 2, r: Math.min(q.width, q.height) / 2 });
      }
      if (rc.left < l) l = rc.left; if (rc.top < t) t = rc.top;
      if (rc.right > r) r = rc.right; if (rc.bottom > b) b = rc.bottom;
    });
    var pad = 24 * sc;
    B.l = Math.max(0, l - pad); B.t = Math.max(0, t - pad * 0.6);
    B.r = Math.min(W, r + pad); B.b = Math.min(H, b + pad * 0.6);
  }

  function sdfShape(s, x, y) {
    if (s.t === 'cir') return Math.sqrt((x - s.ax) * (x - s.ax) + (y - s.ay) * (y - s.ay)) - s.r * 0.94;
    var abx = s.bx - s.ax, t = abx > 0 ? clamp((x - s.ax) / abx, 0, 1) : 0;
    var dx = x - (s.ax + abx * t), dy = y - s.ay;
    return Math.sqrt(dx * dx + dy * dy) - s.r;
  }
  function sdfCard(c, x, y) {
    var d = 1e9;
    for (var i = 0; i < c.shapes.length; i++) { var v = sdfShape(c.shapes[i], x, y); if (v < d) d = v; }
    return d;
  }
  function addClip(p, c) {   // semua bentuk searah jarum jam -> gabungan (union)
    c.shapes.forEach(function (s) {
      if (s.t === 'cir') { p.moveTo(s.ax + s.r, s.ay); p.arc(s.ax, s.ay, s.r, 0, TAU); }
      else {
        p.moveTo(s.ax, s.ay - s.r); p.lineTo(s.bx, s.ay - s.r);
        p.arc(s.bx, s.ay, s.r, -Math.PI / 2, Math.PI / 2);
        p.lineTo(s.ax, s.ay + s.r);
        p.arc(s.ax, s.ay, s.r, Math.PI / 2, Math.PI * 1.5);
        p.closePath();
      }
    });
  }

  /* ===== Efek kartu tersengat (disalin dari silsilah: zapGlow + kartuGetar) ===== */
  function zapGlow(el, col, strong) {
    var k = strong ? 1 : 0.4;
    var f = function (b, br) { return 'drop-shadow(0 0 ' + b + 'px ' + col + ') brightness(' + br + ')'; };
    try {
      el.animate([
        { filter: f(0, 1), offset: 0 },
        { filter: f(20 * k + 3, 1 + 0.38 * k), offset: 0.10 },
        { filter: f(5, 1.04), offset: 0.20 },
        { filter: f(24 * k + 3, 1 + 0.45 * k), offset: 0.32 },
        { filter: f(8, 1.06), offset: 0.46 },
        { filter: f(16 * k, 1 + 0.22 * k), offset: 0.60 },
        { filter: f(0, 1), offset: 1 }
      ], { duration: strong ? 1200 : 650, easing: 'linear' });
    } catch (e) {}
  }
  function kartuGetar(el, amp, dur) {
    var seq = [0, -1, 0.9, -0.8, 0.6, -0.45, 0.25, -0.1, 0];
    try {
      el.animate(seq.map(function (m, i) {
        return { translate: (m * amp).toFixed(2) + 'px ' + ((i % 2 ? 0.35 : -0.35) * m * amp).toFixed(2) + 'px' };
      }), { duration: dur, easing: 'ease-out' });
    } catch (e) {}
  }
  function zapKartu(c, col, strong) {
    zapGlow(c.el, col, strong);
    kartuGetar(c.el, strong ? 5 : 1.8, strong ? 760 : 420);
  }

  /* ===== Keadaan ular ===== */
  var S = { x: 0, y: 0, th: 0, t: 0, wp: null, wpT: 0, ph: rnd(0, TAU), hist: [], entered: false, outT: 0,
            ci: 0, cFrom: RGB[0].slice(), cTo: RGB[0].slice(), cT: 1, flare: 0, pulses: [], nextPulse: 0.8 };
  var sparks = [], bolts = [];

  function colRGB() {
    var u = clamp(S.cT, 0, 1); u = u * u * (3 - 2 * u);
    return [S.cFrom[0] + (S.cTo[0] - S.cFrom[0]) * u, S.cFrom[1] + (S.cTo[1] - S.cFrom[1]) * u, S.cFrom[2] + (S.cTo[2] - S.cFrom[2]) * u];
  }
  function recolor() {
    var ci; do { ci = Math.floor(Math.random() * COLORS.length); } while (ci === S.ci && COLORS.length > 1);
    S.cFrom = colRGB(); S.cTo = RGB[ci]; S.cT = 0; S.ci = ci;
  }

  function spawn() {
    measure();
    var fromLeft = Math.random() < 0.5;
    S.x = fromLeft ? B.l - 30 * sc : B.r + 30 * sc;
    S.y = B.t + (B.b - B.t) * rnd(0.25, 0.75);
    S.th = fromLeft ? 0 : Math.PI;
    S.hist = [];
    for (var d = L + 40; d >= 0; d -= 2) S.hist.push({ x: S.x - Math.cos(S.th) * d, y: S.y - Math.sin(S.th) * d });
    S.wp = null; S.entered = false; S.outT = 0;
  }

  /* ===== Titik tujuan: menyusuri celah antar tombol, sesekali menyeberang melewati tombol ===== */
  function groupRows() {
    var cs = cards.slice().sort(function (a, b) { return a.cy - b.cy; }), rows = [];
    cs.forEach(function (c) {
      var r = rows[rows.length - 1];
      if (r && Math.abs(c.cy - r.cy) < Math.min(c.rect.height, r.h) * 0.5) {
        r.cards.push(c); r.top = Math.min(r.top, c.rect.top); r.bottom = Math.max(r.bottom, c.rect.bottom);
      } else rows.push({ cy: c.cy, h: c.rect.height, top: c.rect.top, bottom: c.rect.bottom, cards: [c] });
    });
    rows.forEach(function (r) { r.cards.sort(function (a, b) { return a.cx - b.cx; }); });
    return rows;
  }
  function cardPoint(c) {
    var s = c.shapes[0];
    if (s && s.t === 'cap') return { x: rnd(s.ax, s.bx), y: s.ay + rnd(-0.2, 0.2) * s.r };
    return { x: c.cx + rnd(-0.15, 0.15) * c.rect.width, y: c.cy + rnd(-0.15, 0.15) * c.rect.height };
  }
  function pickWp() {
    var cand = [], rows = groupRows(), pad = 10 * sc, i;
    for (i = 0; i < rows.length - 1; i++) {
      var gy = (rows[i].bottom + rows[i + 1].top) / 2 + 3 * sc;
      cand.push({ x: rnd(B.l + pad, B.r - pad), y: gy, w: 1.35 }, { x: rnd(B.l + pad, B.r - pad), y: gy, w: 1.35 });
    }
    rows.forEach(function (r) {
      if (r.cards.length > 1) {
        var a = r.cards[0].rect, b = r.cards[1].rect;
        cand.push({ x: (a.right + b.left) / 2, y: rnd(r.top, r.bottom), w: 1.0 });
      }
    });
    cards.forEach(function (c) { var p = cardPoint(c); cand.push({ x: p.x, y: p.y, w: 1.1 }); });
    cand.push({ x: B.l + pad, y: rnd(B.t, B.b), w: 0.5 }, { x: B.r - pad, y: rnd(B.t, B.b), w: 0.5 });
    var best = null, bs = -1;
    cand.forEach(function (c) {
      var dx = c.x - S.x, dy = c.y - S.y, dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 90 * sc) return;
      var dot = Math.cos(wrap(Math.atan2(dy, dx) - S.th));
      var s = c.w * (0.45 + 0.55 * (dot * 0.5 + 0.5)) * rnd(0.6, 1);
      if (s > bs) { bs = s; best = c; }
    });
    S.wp = best || { x: (B.l + B.r) / 2, y: (B.t + B.b) / 2 }; S.wpT = S.t;
  }

  /* ===== Gerak ===== */
  function step(dt) {
    S.t += dt;
    if (!S.wp || Math.hypot(S.wp.x - S.x, S.wp.y - S.y) < 28 * sc || S.t - S.wpT > 7) pickWp();
    var inside = S.x > B.l + 6 && S.x < B.r - 6 && S.y > B.t + 6 && S.y < B.b - 6;
    if (!S.entered) { if (inside) S.entered = true; }
    else if (!inside) {   // keluar jalur: balik ke dalam
      S.outT += dt;
      S.wp = { x: clamp(S.x, B.l + 50 * sc, B.r - 50 * sc), y: clamp(S.y, B.t + 50 * sc, B.b - 50 * sc) }; S.wpT = S.t;
      if (S.outT > 4) spawn();
    } else S.outT = 0;

    var diff = wrap(Math.atan2(S.wp.y - S.y, S.wp.x - S.x) - S.th);
    S.th += clamp(diff * 1.9, -2.6, 2.6) * dt;                       // menuju titik tujuan
    S.th += Math.cos(S.t * 4.2 + S.ph) * 1.5 * dt;                   // liukan ular (berkelok)
    var v = V * (1 + 0.12 * Math.sin(S.t * 1.3));
    S.x += Math.cos(S.th) * v * dt; S.y += Math.sin(S.th) * v * dt;
    var last = S.hist[S.hist.length - 1];
    if (!last || Math.abs(S.x - last.x) + Math.abs(S.y - last.y) >= 1) S.hist.push({ x: S.x, y: S.y });

    if (S.cT < 1) S.cT += dt / 0.35;
    S.flare = Math.max(0, S.flare - dt * 1.8);
    S.nextPulse -= dt;
    if (S.nextPulse <= 0) { S.pulses.push({ u: 0 }); S.nextPulse = rnd(1.4, 2.6); }
    for (var i = S.pulses.length - 1; i >= 0; i--) { S.pulses[i].u += dt * 1.15; if (S.pulses[i].u > 1.25) S.pulses.splice(i, 1); }
  }

  function widthAt(u) {
    var up = Math.min(1, u / 0.28), rise = 0.62 + 0.38 * (up * up * (3 - 2 * up));
    var down = u < 0.5 ? 1 : Math.pow(1 - (u - 0.5) / 0.5, 0.85);
    return rise * Math.max(0.04, down);
  }

  function sampleBody() {
    var N = NS, seg = L / (N - 1), h = S.hist, i = h.length - 1, px = S.x, py = S.y, k = 0, need = seg;
    BX[0] = px; BY[0] = py;
    while (k < N - 1 && i >= 0) {
      var qx = h[i].x, qy = h[i].y, dx = qx - px, dy = qy - py, dl = Math.sqrt(dx * dx + dy * dy);
      if (dl < 1e-6) { i--; continue; }
      if (dl >= need) { var f = need / dl; px += dx * f; py += dy * f; k++; BX[k] = px; BY[k] = py; need = seg; }
      else { need -= dl; px = qx; py = qy; i--; }
    }
    for (k = k + 1; k < N; k++) { BX[k] = px; BY[k] = py; }
    if (i > 200) h.splice(0, i - 1);                                  // buang riwayat yang sudah lewat ekor
    for (i = 0; i < N; i++) {
      var a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1), tx = BX[a] - BX[b], ty = BY[a] - BY[b], tl = Math.sqrt(tx * tx + ty * ty) || 1;
      tx /= tl; ty /= tl; TX[i] = tx; TY[i] = ty;
      var w = WMAX * widthAt(i / (N - 1)); WD[i] = w;
      LX[i] = BX[i] - ty * w; LY[i] = BY[i] + tx * w; RX[i] = BX[i] + ty * w; RY[i] = BY[i] - tx * w;
    }
  }

  /* ===== Sentuhan -> sengatan ===== */
  function addBolt(x, y) { bolts.push({ x: x, y: y, a: rnd(0, TAU), len: rnd(16, 40) * sc, life: 0, max: rnd(0.08, 0.17) }); }
  function addSparks(x, y, n, col) {
    for (var i = 0; i < n; i++) {
      var a = rnd(0, TAU), s = rnd(60, 200) * sc;
      sparks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: rnd(0.3, 0.7), c: i % 3 === 0 ? [255, 255, 255] : col });
    }
  }
  function detect(dt) {
    var t = S.t;
    cards.forEach(function (c) {
      var hi = -1, i;
      for (i = 0; i < NS; i += 2) { if (sdfCard(c, BX[i], BY[i]) < WD[i] * 0.7) { hi = i; break; } }
      if (hi >= 0) {
        c.lastSeen = t; c.hx = BX[hi]; c.hy = BY[hi];
        if (!c.touching) {
          c.touching = true; c.over = Math.random() < 0.55;           // lewat di atas / di bawah tombol
          if (t - c.lastStrong > 1.1) {
            recolor(); var col = RGB[S.ci];
            zapKartu(c, COLORS[S.ci], true);
            c.lastStrong = t; c.lastSoft = t; S.flare = 1; S.pulses.push({ u: 0 });
            addSparks(c.hx, c.hy, 11, col); addBolt(c.hx, c.hy); addBolt(c.hx, c.hy);
          }
        } else if (t - c.lastSoft > 0.7) {
          zapKartu(c, COLORS[S.ci], false); c.lastSoft = t; S.flare = Math.max(S.flare, 0.5);
          addSparks(c.hx, c.hy, 3, RGB[S.ci]); addBolt(c.hx, c.hy);
        }
        if (Math.random() < dt * 8) addBolt(c.hx, c.hy);
      } else if (c.touching && t - c.lastSeen > 0.15) c.touching = false;
    });
    for (var i = sparks.length - 1; i >= 0; i--) {
      var p = sparks[i]; p.life += dt;
      if (p.life >= p.max) { sparks.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(0.08, dt); p.vy = p.vy * Math.pow(0.08, dt) + 140 * dt;
    }
    for (i = bolts.length - 1; i >= 0; i--) { bolts[i].life += dt; if (bolts[i].life >= bolts[i].max) bolts.splice(i, 1); }
  }

  /* ===== Menggambar ===== */
  function bodyPath() {
    var p = new Path2D(), i;
    p.moveTo(LX[0], LY[0]);
    for (i = 1; i < NS; i++) p.lineTo(LX[i], LY[i]);
    for (i = NS - 1; i >= 0; i--) p.lineTo(RX[i], RY[i]);
    p.closePath();
    return p;
  }

  function drawSnake(ctx, body, c) {
    var N = NS, i, j;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // halo listrik di sekeliling badan
    ctx.lineWidth = 11 * sc; ctx.strokeStyle = rgba(c, 0.09 + 0.10 * S.flare); ctx.stroke(body);
    ctx.lineWidth = 6 * sc; ctx.strokeStyle = rgba(c, 0.20 + 0.22 * S.flare); ctx.stroke(body);
    // badan
    ctx.fillStyle = '#15613d'; ctx.fill(body);
    // motif belah ketupat (kulit ular)
    var l = 7 * sc;
    for (i = 5; i < N - 6; i += 3) {
      var w = WD[i] * 0.66, tx = TX[i], ty = TY[i], x = BX[i], y = BY[i];
      ctx.fillStyle = 'rgba(3,34,20,.78)';
      ctx.beginPath();
      ctx.moveTo(x + tx * l, y + ty * l); ctx.lineTo(x - ty * w, y + tx * w);
      ctx.lineTo(x - tx * l, y - ty * l); ctx.lineTo(x + ty * w, y - tx * w);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = rgba(c, 0.32 + 0.35 * S.flare);
      ctx.beginPath(); ctx.arc(x, y, 1.1 * sc, 0, TAU); ctx.fill();
    }
    // kilap di punggung
    ctx.beginPath();
    for (i = 3; i < N * 0.78; i++) {
      var sx = BX[i] + TY[i] * WD[i] * 0.4, sy = BY[i] - TX[i] * WD[i] * 0.4;
      if (i === 3) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    }
    ctx.lineWidth = 1.6 * sc; ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.stroke();
    // garis tepi neon
    ctx.lineWidth = 1.5 * sc; ctx.strokeStyle = rgba(c, 0.95); ctx.stroke(body);

    // denyut listrik merambat dari kepala ke ekor: lapisan warna + inti putih (seperti aliran di silsilah)
    S.pulses.forEach(function (p) {
      var i1 = Math.min(N - 1, Math.round(p.u * (N - 1))), i0 = Math.max(0, i1 - Math.round(N * 0.24));
      if (i1 <= i0 + 1) return;
      ctx.beginPath(); ctx.moveTo(LX[i0], LY[i0]);
      for (j = i0 + 1; j <= i1; j++) ctx.lineTo(LX[j], LY[j]);
      for (j = i1; j >= i0; j--) ctx.lineTo(RX[j], RY[j]);
      ctx.closePath(); ctx.fillStyle = rgba(c, 0.55); ctx.fill();
      ctx.beginPath(); ctx.moveTo(BX[i0], BY[i0]);
      for (j = i0 + 1; j <= i1; j++) ctx.lineTo(BX[j], BY[j]);
      ctx.lineWidth = 4 * sc; ctx.strokeStyle = rgba(c, 0.4); ctx.stroke();
      ctx.lineWidth = 1.5 * sc; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
    });

    // percikan listrik kecil menjalar di tulang punggung
    if (Math.random() < 0.35 + 0.5 * S.flare) {
      var a = 3 + Math.floor(Math.random() * Math.max(1, N - 16));
      ctx.beginPath();
      for (j = a; j < a + 10 && j < N; j++) {
        var o = (Math.random() - 0.5) * WD[j] * 1.2;
        var zx = BX[j] - TY[j] * o, zy = BY[j] + TX[j] * o;
        if (j === a) ctx.moveTo(zx, zy); else ctx.lineTo(zx, zy);
      }
      ctx.lineWidth = 3 * sc; ctx.strokeStyle = rgba(c, 0.35); ctx.stroke();
      ctx.lineWidth = 1 * sc; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke();
    }

    // kepala
    var dx = BX[0] - BX[Math.min(4, N - 1)], dy = BY[0] - BY[Math.min(4, N - 1)], dl = Math.sqrt(dx * dx + dy * dy) || 1;
    dx /= dl; dy /= dl;
    var Wh = WMAX * 1.18;
    ctx.save();
    ctx.translate(BX[0] + dx * Wh * 0.55, BY[0] + dy * Wh * 0.55); ctx.rotate(Math.atan2(dy, dx));
    // lidah bercabang
    var ph = (S.t % 2.6) / 0.5;
    if (ph < 1) {
      var tl = Wh * (1.1 + 1.2 * Math.abs(Math.sin(ph * Math.PI * 4))) * Math.sin(ph * Math.PI), x0 = Wh * 1.35;
      ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + tl, 0);
      ctx.moveTo(x0 + tl, 0); ctx.lineTo(x0 + tl + tl * 0.3, -tl * 0.22);
      ctx.moveTo(x0 + tl, 0); ctx.lineTo(x0 + tl + tl * 0.3, tl * 0.22);
      ctx.lineWidth = 1.2 * sc; ctx.strokeStyle = '#fb7185'; ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(0, 0, Wh * 1.45, Wh * 0.98, 0, 0, TAU);
    ctx.fillStyle = '#1d7a4c'; ctx.fill();
    ctx.lineWidth = 1.5 * sc; ctx.strokeStyle = rgba(c, 0.95); ctx.stroke();
    for (var side = -1; side <= 1; side += 2) {                       // mata menyala
      var ex = Wh * 0.5, ey = side * Wh * 0.52, er = Wh * 0.3;
      ctx.fillStyle = rgba(c, 0.3 + 0.4 * S.flare); ctx.beginPath(); ctx.arc(ex, ey, er * 1.9, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.fill();
      ctx.fillStyle = '#04120a'; ctx.beginPath(); ctx.ellipse(ex + er * 0.15, ey, er * 0.3, er * 0.82, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawFx(ctx, c) {
    var i, k;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    bolts.forEach(function (b) {
      var segs = 5, step = b.len / segs, x = b.x, y = b.y, a = b.a, pts = [[x, y]];
      for (k = 0; k < segs; k++) {
        a += rnd(-0.7, 0.7); x += Math.cos(a) * step; y += Math.sin(a) * step; pts.push([x, y]);
      }
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      var al = 1 - b.life / b.max;
      ctx.lineWidth = 4 * sc; ctx.strokeStyle = rgba(c, 0.45 * al); ctx.stroke();
      ctx.lineWidth = 1.3 * sc; ctx.strokeStyle = 'rgba(255,255,255,' + (0.95 * al) + ')'; ctx.stroke();
    });
    for (i = 0; i < sparks.length; i++) {
      var p = sparks[i], al = 1 - p.life / p.max;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
      ctx.lineWidth = 2.2 * sc * al + 0.4; ctx.strokeStyle = rgba(p.c, al); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function render() {
    var c = colRGB(), body = bodyPath();
    xB.clearRect(0, 0, W, H); xT.clearRect(0, 0, W, H);
    drawSnake(xB, body, c);                                          // di bawah tombol (tertutup tombol)
    var clip = null;
    cards.forEach(function (cd) { if (cd.touching && cd.over) { if (!clip) clip = new Path2D(); addClip(clip, cd); } });
    if (clip) { xT.save(); xT.clip(clip); drawSnake(xT, body, c); xT.restore(); }   // di atas tombol tertentu saja
    drawFx(xT, c);
  }

  /* ===== Putaran animasi ===== */
  var last = 0, slow = 0, frames = 0, raf = 0;
  function frame(ts) {
    raf = requestAnimationFrame(frame);
    if (document.hidden) { last = 0; return; }
    if (!last) { last = ts; return; }
    var raw = ts - last; last = ts;
    var dt = Math.min(0.05, raw / 1000);
    // perangkat lambat: turunkan ketajaman kanvas sekali saja
    if (dprMax > 1 && ++frames > 60) { slow = slow * 0.95 + raw * 0.05; if (frames > 240 && slow > 38) { dprMax = 1; resize(); } }
    measure(); step(dt); sampleBody(); detect(dt); render();
  }

  function start() {
    resize(); spawn();
    window.addEventListener('resize', function () { resize(); });
    window.addEventListener('orientationchange', function () { setTimeout(resize, 200); });
    document.addEventListener('visibilitychange', function () { last = 0; });
    raf = requestAnimationFrame(frame);
  }
  try { start(); } catch (e) { try { cancelAnimationFrame(raf); cvB.remove(); cvT.remove(); } catch (e2) {} }
})();
