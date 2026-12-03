/* Écran de chargement KIKI ♡ — script autonome (avant le jeu) : couronne de laurier, roses, particules (étoiles, pétales, cœurs,
   bokeh), barre de chargement fluide, puis final : éclat de la barre, envol de cœurs, voile lumineux et fondu vers l'accueil.
   API pour src/main.ts : window.__kikiSplash = { set(p), finish(reveal) → Promise, kill() }. */
(function () {
  'use strict';
  var S = document.getElementById('splash');
  if (!S) return;
  var NS = 'http://www.w3.org/2000/svg';
  var fill = document.getElementById('splash-progress');
  var tip = S.querySelector('.sp-tip');
  var cap = document.getElementById('sp-cap');
  var bar = S.querySelector('.sp-bar');
  var q = location.search;
  // tests automatisés : final écourté (sauf ?splashFull) ; ?splashHold : l'écran reste affiché (captures)
  var fast = navigator.webdriver === true && !/[?&]splashFull/.test(q);
  var hold = /[?&]splashHold/.test(q);
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

  // ---------- couronne de laurier dorée autour du médaillon
  var laurel = document.getElementById('sp-laurel');
  if (laurel) {
    var R = 89, cx = 100, cy = 100;
    [-1, 1].forEach(function (side) {
      var a0 = 98, a1 = 212, d = '';
      for (var a = a0; a <= a1; a += 4) {
        var t = (side < 0 ? a : 180 - a) * Math.PI / 180;
        d += (a === a0 ? 'M' : 'L') + (cx + R * Math.cos(t)).toFixed(1) + ' ' + (cy + R * Math.sin(t)).toFixed(1);
      }
      el('path', { d: d, fill: 'none', stroke: 'url(#spGold)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, laurel);
      var i = 0;
      for (var b = a0 + 5; b <= a1 - 3; b += 6.5, i++) {
        var tt = (side < 0 ? b : 180 - b) * Math.PI / 180;
        var x = cx + R * Math.cos(tt), y = cy + R * Math.sin(tt);
        var tan = (Math.atan2(Math.cos(tt), -Math.sin(tt)) * 180 / Math.PI) * (side < 0 ? 1 : 1);
        var k = 1 - (b - a0) / (a1 - a0) * 0.5; // feuilles plus petites vers le haut
        [-1, 1].forEach(function (o) {
          var rot = tan + (side < 0 ? 1 : -1) * o * 34 + (side < 0 ? 180 : 0);
          var L = 13 * k, w = 4.2 * k;
          el('path', { d: 'M0 0C' + (L * 0.3).toFixed(1) + ' ' + (-w).toFixed(1) + ' ' + (L * 0.75).toFixed(1) + ' ' + (-w).toFixed(1) + ' ' + L.toFixed(1) + ' 0C' + (L * 0.75).toFixed(1) + ' ' + w.toFixed(1) + ' ' + (L * 0.3).toFixed(1) + ' ' + w.toFixed(1) + ' 0 0z',
            fill: 'url(#spGold)', stroke: '#c9954b', 'stroke-width': 0.45,
            transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + rot.toFixed(1) + ')' }, laurel);
        });
        if (i % 4 === 2) el('circle', { cx: (x - Math.cos(tt) * 6).toFixed(1), cy: (y - Math.sin(tt) * 6).toFixed(1), r: 1.7, fill: '#fff6fb', stroke: '#e9b8cf', 'stroke-width': 0.5 }, laurel);
      }
    });
  }

  // ---------- roses / pivoines en bas (dessinées, légères)
  function rose(g, x, y, r, hue) {
    var light = hue ? '#ffe6ef' : '#fff0f5', mid = hue ? '#f7a8c6' : '#f9bcd3', deep = hue ? '#e47aa5' : '#ec93b6';
    var gid = 'spR' + Math.round(x) + '_' + Math.round(y);
    var gr = el('radialGradient', { id: gid, cx: '0.5', cy: '0.5', r: '0.6' }, g);
    el('stop', { offset: '0', 'stop-color': deep }, gr); el('stop', { offset: '0.5', 'stop-color': mid }, gr); el('stop', { offset: '1', 'stop-color': light }, gr);
    var layers = [[9, 1, 0.5], [8, 0.78, 0.42], [7, 0.58, 0.36], [5, 0.38, 0.3], [4, 0.2, 0.22]];
    layers.forEach(function (L, li) {
      for (var n = 0; n < L[0]; n++) {
        var ang = n / L[0] * 360 + li * 23;
        var rr = r * L[1];
        el('ellipse', { cx: 0, cy: -rr * 0.5, rx: rr * L[2] * 1.15, ry: rr * 0.55, fill: 'url(#' + gid + ')', stroke: deep, 'stroke-opacity': 0.35, 'stroke-width': 0.6,
          transform: 'translate(' + x + ' ' + y + ') rotate(' + ang + ')' }, g);
      }
    });
    el('circle', { cx: x, cy: y, r: r * 0.1, fill: '#d9668f', opacity: 0.7 }, g);
  }
  function leaf(g, x, y, len, rot) {
    el('path', { d: 'M0 0C' + len * 0.3 + ' ' + (-len * 0.28) + ' ' + len * 0.75 + ' ' + (-len * 0.25) + ' ' + len + ' 0C' + len * 0.75 + ' ' + len * 0.25 + ' ' + len * 0.3 + ' ' + len * 0.28 + ' 0 0z',
      fill: '#d8b78a', stroke: '#b98f55', 'stroke-width': 0.6, opacity: 0.9, transform: 'translate(' + x + ' ' + y + ') rotate(' + rot + ')' }, g);
  }
  ['sp-fl-l', 'sp-fl-r'].forEach(function (id, side) {
    var g = document.getElementById(id);
    if (!g) return;
    leaf(g, 74, 100, 50, -58); leaf(g, 100, 118, 46, -18); leaf(g, 40, 84, 42, -112); leaf(g, 126, 140, 40, 8); leaf(g, 20, 120, 36, -150);
    rose(g, 58, 120, 46, side); rose(g, 134, 146, 30, 1 - side); rose(g, 30, 64, 22, side);
    // bouton de rose
    el('ellipse', { cx: 108, cy: 80, rx: 8, ry: 11, fill: '#f6a9c6', stroke: '#e47aa5', 'stroke-width': 0.8, transform: 'rotate(25 108 80)' }, g);
    el('path', { d: 'M100 88q8 6 16-2', fill: 'none', stroke: '#c9a46c', 'stroke-width': 1.4 }, g);
  });

  // ---------- polices prêtes → apparition du titre (évite le changement de police en cours d'animation)
  var ready = function () { S.classList.add('sp-ready'); };
  try {
    Promise.race([
      Promise.all([document.fonts.load('700 40px Fredoka'), document.fonts.load('700 24px "Dancing Script"')]),
      new Promise(function (r) { setTimeout(r, 900); }),
    ]).then(ready, ready);
  } catch (e) { ready(); }

  // ---------- particules (canvas, lutins pré-dessinés)
  var cv = document.getElementById('sp-fx');
  var ctx = cv && cv.getContext ? cv.getContext('2d') : null;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0, H = 0;
  function sprite(size, draw) { var c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); return c; }
  function heartPath(g, s) {
    g.beginPath(); g.moveTo(s * 0.5, s * 0.88);
    g.bezierCurveTo(s * 0.18, s * 0.66, s * 0.04, s * 0.48, s * 0.04, s * 0.31);
    g.bezierCurveTo(s * 0.04, s * 0.16, s * 0.15, s * 0.05, s * 0.29, s * 0.05);
    g.bezierCurveTo(s * 0.38, s * 0.05, s * 0.46, s * 0.1, s * 0.5, s * 0.18);
    g.bezierCurveTo(s * 0.54, s * 0.1, s * 0.62, s * 0.05, s * 0.71, s * 0.05);
    g.bezierCurveTo(s * 0.85, s * 0.05, s * 0.96, s * 0.16, s * 0.96, s * 0.31);
    g.bezierCurveTo(s * 0.96, s * 0.48, s * 0.82, s * 0.66, s * 0.5, s * 0.88); g.closePath();
  }
  var SP = ctx ? {
    bokehW: sprite(64, function (g, s) { var r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); }),
    bokehP: sprite(64, function (g, s) { var r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,190,218,1)'); r.addColorStop(0.5, 'rgba(255,190,218,0.4)'); r.addColorStop(1, 'rgba(255,190,218,0)'); g.fillStyle = r; g.fillRect(0, 0, s, s); }),
    star: sprite(64, function (g, s) {
      var c = s / 2, r = g.createRadialGradient(c, c, 0, c, c, c); r.addColorStop(0, 'rgba(255,248,225,0.9)'); r.addColorStop(0.3, 'rgba(255,230,170,0.25)'); r.addColorStop(1, 'rgba(255,230,170,0)');
      g.fillStyle = r; g.fillRect(0, 0, s, s);
      g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(c, 2); g.quadraticCurveTo(c + 3, c - 3, s - 2, c); g.quadraticCurveTo(c + 3, c + 3, c, s - 2); g.quadraticCurveTo(c - 3, c + 3, 2, c); g.quadraticCurveTo(c - 3, c - 3, c, 2); g.fill();
    }),
    starG: sprite(64, function (g, s) {
      var c = s / 2;
      g.fillStyle = '#f3c873'; g.beginPath(); g.moveTo(c, 6); g.quadraticCurveTo(c + 3, c - 3, s - 6, c); g.quadraticCurveTo(c + 3, c + 3, c, s - 6); g.quadraticCurveTo(c - 3, c + 3, 6, c); g.quadraticCurveTo(c - 3, c - 3, c, 6); g.fill();
      g.fillStyle = '#fffbe9'; g.beginPath(); g.arc(c, c, 3, 0, 6.3); g.fill();
    }),
    petal: [['#ffe1ec', '#f59bbf'], ['#fff0f5', '#f7b3cd'], ['#ffd9e6', '#ee86b0']].map(function (col) {
      return sprite(48, function (g, s) {
        var lg = g.createLinearGradient(0, 0, s, s); lg.addColorStop(0, col[0]); lg.addColorStop(1, col[1]); g.fillStyle = lg;
        g.beginPath(); g.moveTo(s * 0.5, s * 0.95); g.bezierCurveTo(s * 0.05, s * 0.7, s * 0.1, s * 0.15, s * 0.42, s * 0.06); g.quadraticCurveTo(s * 0.5, s * 0.16, s * 0.58, s * 0.06);
        g.bezierCurveTo(s * 0.9, s * 0.15, s * 0.95, s * 0.7, s * 0.5, s * 0.95); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(s * 0.5, s * 0.85); g.quadraticCurveTo(s * 0.45, s * 0.5, s * 0.5, s * 0.2); g.stroke();
      });
    }),
    heart: sprite(48, function (g, s) { heartPath(g, s); var lg = g.createLinearGradient(0, 0, s, s); lg.addColorStop(0, '#ffd3e4'); lg.addColorStop(1, '#ff6ea6'); g.fillStyle = lg; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.stroke(); }),
    heartG: sprite(48, function (g, s) { heartPath(g, s); var lg = g.createLinearGradient(0, 0, s, s); lg.addColorStop(0, '#fff1cf'); lg.addColorStop(1, '#e2a957'); g.fillStyle = lg; g.fill(); }),
  } : null;

  var P = [];
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  function fit() {
    if (!cv) return;
    var w = S.clientWidth, h = S.clientHeight;
    if (w < 2 || h < 2) return;
    W = w; H = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  }
  function seed() {
    var i;
    for (i = 0; i < 14; i++) P.push({ k: 'bokeh', img: i % 3 ? SP.bokehW : SP.bokehP, x: rnd(0, W), y: rnd(0, H), s: rnd(10, 40), vx: rnd(-4, 4), vy: rnd(-14, -5), a: rnd(0.18, 0.5), ph: rnd(0, 6) });
    for (i = 0; i < 18; i++) P.push({ k: 'star', img: i % 4 ? SP.star : SP.starG, x: rnd(0, W), y: rnd(0, H * 0.9), s: rnd(8, 20), vx: 0, vy: rnd(-4, -1), a: 1, ph: rnd(0, 6), sp: rnd(1.2, 2.8) });
    for (i = 0; i < 9; i++) P.push({ k: 'petal', img: SP.petal[i % 3], x: rnd(0, W), y: rnd(-H, H), s: rnd(12, 20), vx: rnd(-8, 8), vy: rnd(16, 30), a: rnd(0.55, 0.9), ph: rnd(0, 6), sw: rnd(14, 36), r: rnd(0, 6), vr: rnd(-1.4, 1.4) });
    for (i = 0; i < 6; i++) P.push({ k: 'heart', img: i % 2 ? SP.heart : SP.heartG, x: rnd(0, W), y: rnd(H * 0.3, H * 1.2), s: rnd(8, 14), vx: 0, vy: rnd(-26, -14), a: rnd(0.3, 0.6), ph: rnd(0, 6), sw: rnd(8, 18) });
  }
  function burst() {
    if (!ctx) return;
    var sr = S.getBoundingClientRect();
    var br = bar ? bar.getBoundingClientRect() : null;
    var md = S.querySelector('.sp-medal'); var mr = md ? md.getBoundingClientRect() : null;
    var pts = [];
    if (br) pts.push([br.right - sr.left, br.top - sr.top + br.height / 2, 16]);
    if (mr) pts.push([mr.left - sr.left + mr.width / 2, mr.top - sr.top + mr.height / 2, 20]);
    pts.forEach(function (o) {
      for (var i = 0; i < o[2]; i++) {
        var ang = rnd(-Math.PI * 0.95, -Math.PI * 0.05), sp = rnd(90, 300);
        var imgs = [SP.heart, SP.heartG, SP.star, SP.starG, SP.petal[0]];
        P.push({ k: 'burst', img: imgs[i % imgs.length], x: o[0] + rnd(-10, 10), y: o[1] + rnd(-10, 10), s: rnd(10, 22), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, a: 1, life: 0, max: rnd(1.1, 1.7), r: rnd(-0.6, 0.6), vr: rnd(-3, 3) });
      }
    });
  }

  // ---------- barre : progression douce (lissage + petite avancée continue, pour qu'elle ne reste jamais figée)
  var target = 0, shown = 0, creepCap = 0.24, last = performance.now(), t = 0, raf = 0, alive = true, snapped = false;
  function setBar(v) {
    var pc = (Math.max(0, Math.min(1, v)) * 100).toFixed(2) + '%';
    if (fill) fill.style.width = pc;
    if (tip) tip.style.left = pc;
  }
  function frame(now) {
    if (!alive) return;
    var dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (!snapped) {
      if (target < creepCap) target += (creepCap - target) * Math.min(1, dt * 0.35);
      shown += (target - shown) * Math.min(1, dt * 7);
      setBar(shown);
    }
    if (ctx && SP) {
      if ((W < 2 || H < 2 || Math.abs(S.clientWidth - W) > 1 || Math.abs(S.clientHeight - H) > 1) && (S.clientWidth > 1)) { var was = W; fit(); if (!was && W) seed(); }
      if (W > 1 && H > 1) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        for (var i = P.length - 1; i >= 0; i--) {
          var p = P[i], al = p.a, s = p.s;
          if (p.k === 'burst') {
            p.life += dt; if (p.life >= p.max) { P.splice(i, 1); continue; }
            p.vx *= 1 - dt * 1.6; p.vy = p.vy * (1 - dt * 1.6) - 40 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
            var u = p.life / p.max; al = u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85; s = p.s * (0.7 + u * 0.6);
          } else {
            if (reduce && p.k !== 'star') continue;
            p.y += p.vy * dt; p.x += p.vx * dt;
            if (p.k === 'petal' || p.k === 'heart') { p.ph += dt * 1.3; p.r = (p.r || 0) + (p.vr || 0) * dt; }
            if (p.k === 'star') al = Math.pow(Math.sin(t * p.sp + p.ph) * 0.5 + 0.5, 2);
            if (p.y < -40) { p.y = H + 30; p.x = rnd(0, W); }
            if (p.y > H + 40) { p.y = -30; p.x = rnd(0, W); }
          }
          var x = p.x + (p.sw ? Math.sin(p.ph) * p.sw : 0);
          ctx.globalAlpha = Math.max(0, Math.min(1, al));
          if (p.r) { ctx.save(); ctx.translate(x, p.y); ctx.rotate(p.k === 'petal' ? p.r + Math.sin(p.ph) * 0.6 : p.r); ctx.drawImage(p.img, -s / 2, -s / 2, s, s); ctx.restore(); }
          else ctx.drawImage(p.img, x - s / 2, p.y - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
      }
    }
    raf = requestAnimationFrame(frame);
  }
  fit(); if (ctx && SP && W) seed();
  raf = requestAnimationFrame(frame);

  function stop() { alive = false; cancelAnimationFrame(raf); P.length = 0; }
  var finishing = null, release = null;
  var gate = hold ? new Promise(function (r) { release = r; }) : Promise.resolve();
  window.__kikiSplash = {
    set: function (p) { if (typeof p !== 'number') return; target = Math.max(target, p); creepCap = Math.min(0.97, Math.max(creepCap, p + 0.12)); },
    finish: function (reveal) {
      if (finishing) return finishing;
      finishing = new Promise(function (res) {
        var tm = fast ? [40, 60, 90, 260] : reduce ? [250, 450, 300, 650] : [380, 900, 360, 680];
        var revealed = false;
        var doReveal = function () { if (revealed) return; revealed = true; try { if (reveal) reveal(); } catch (e) { console.error(e); } };
        gate.then(function () { target = 1; creepCap = 1; setTimeout(function () {
          snapped = true; shown = 1; setBar(1);
          S.classList.add('done');
          if (cap && cap.getAttribute('data-end')) cap.textContent = cap.getAttribute('data-end');
          if (!fast) burst();
          setTimeout(function () {
            S.classList.add('out');
            setTimeout(function () {
              doReveal();
              S.classList.add('gone');
              setTimeout(function () { stop(); if (S.parentNode) S.parentNode.removeChild(S); try { delete window.__kikiSplash; } catch (e) { window.__kikiSplash = undefined; } res(); }, tm[3]);
            }, tm[2]);
          }, tm[1]);
        }, tm[0]); });
      });
      return finishing;
    },
    release: function () { if (release) release(); },
    kill: function () { S.classList.add('gone'); setTimeout(function () { stop(); if (S.parentNode) S.parentNode.removeChild(S); }, 650); },
  };
})();
