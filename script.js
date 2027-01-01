// Header: shadow on scroll and the phone menu
(function () {
  'use strict';
  var navbar = document.querySelector('.navbar');
  var burger = document.querySelector('.hamburger');
  var menu = document.querySelector('.nav-menu');

  if (navbar) {
    var onScroll = function () { navbar.classList.toggle('scrolled', window.pageYOffset > 20); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  if (burger && menu) {
    var setMenu = function (open) {
      menu.classList.toggle('active', open);
      burger.classList.toggle('active', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    burger.addEventListener('click', function () { setMenu(!menu.classList.contains('active')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  // Home without 3D: first screen photos. They change by themselves until someone picks one.
  var show = document.querySelector('.hh-show');
  if (show && !document.documentElement.classList.contains('gl')) {
    var imgs = show.querySelectorAll('img'), tabs = show.querySelectorAll('.hh-tabs button'), at = 0, timer;
    var pick = function (i) {
      at = i;
      if (!imgs[i].src) imgs[i].src = imgs[i].getAttribute('data-src');
      imgs.forEach(function (m, n) { m.classList.toggle('on', n === i); });
      tabs.forEach(function (t, n) { t.setAttribute('aria-pressed', n === i ? 'true' : 'false'); });
    };
    tabs.forEach(function (t, n) { t.addEventListener('click', function () { clearInterval(timer); pick(n); }); });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.addEventListener('load', function () {
        timer = setInterval(function () {
          if (document.hidden) return;
          var next = (at + 1) % imgs.length, m = imgs[next];
          if (!m.src) { m.src = m.getAttribute('data-src'); return; }
          if (m.complete && m.naturalWidth) pick(next);
        }, 5000);
      });
    }
  }

  // Before and after slider. It glides once by itself, so people see that it moves; any touch takes over.
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches, see = 'IntersectionObserver' in window;
  document.querySelectorAll('.ba').forEach(function (b) {
    var r = b.querySelector('input'), own = false, set = function (v) { b.style.setProperty('--p', v + '%'); };
    r.step = 'any';
    var hint = document.createElement('span'); hint.className = 'ba-hint'; hint.setAttribute('aria-hidden', 'true'); hint.textContent = 'Slide to compare'; b.appendChild(hint);
    ['input', 'pointerdown', 'keydown'].forEach(function (n) { r.addEventListener(n, function () { own = true; set(r.value); b.classList.add('used'); hint.classList.add('off'); }); });
    if (calm || !see) return;
    var o = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      o.disconnect();
      var t0 = null, stops = [50, 88, 14, 50], len = 1300;
      requestAnimationFrame(function go(t) {
        if (own) return;
        if (t0 === null) t0 = t;
        var k = (t - t0) / len, i = Math.min(2, Math.floor(k)), f = Math.min(1, k - i), q = f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2, v = stops[i] + (stops[i + 1] - stops[i]) * q;
        set(v); r.value = v;
        if (k < 3) requestAnimationFrame(go);
      });
    }, { threshold: .55 });
    o.observe(b);
  });

  // The 3H mark in 3D: header and footer. Drawn on one small canvas, so scrolling stays smooth.
  var marks = [], ink = { b: ['#3B74F2', '#1E3A8A', '#2A57C4'], r: ['#FA4C66', '#D62B38', '#E63950'] }, shade = ['', 'rgba(6,10,34,.42)', 'rgba(6,10,34,.24)', 'rgba(255,255,255,.12)'];
  var towers = [[5.5, 11, 'b', .1], [17, 8, 'r', 0], [28.5, 11, 'b', .2]];
  var drawMark = function (c, deg, age) {
    var g = c.getContext('2d', { willReadFrequently: true }), q = c.width / 34, T = deg * Math.PI / 180, ct = Math.cos(T), st = Math.sin(T), cx = Math.cos(-.1745), sx = Math.sin(-.1745);
    g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, 34, 38);
    var at = function (x, y, z) { var X = x * ct + z * st, Z = z * ct - x * st, Y = y * cx - Z * sx, D = y * sx + Z * cx, k = 220 / (220 - D); return [17 + X * k, 19 + Y * k, D]; };
    var face = function (p, fill, sh) {
      var s = 0; p.forEach(function (a, i) { var b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }); if (s <= 0) return;
      g.beginPath(); p.forEach(function (a) { g.lineTo(a[0], a[1]); }); g.closePath(); g.fillStyle = fill; g.fill(); if (sh) { g.fillStyle = sh; g.fill(); }
    };
    towers.map(function (t) { return { t: t, d: at(t[0] - 17, 0, 0)[2] }; }).sort(function (a, b) { return a.d - b.d; }).forEach(function (o) {
      var t = o.t, x = t[0] - 17, h = t[1] / 2, e = Math.max(.001, 1 - Math.pow(1 - Math.min(1, Math.max(0, (age - t[3]) / .8)), 4)), y0 = 19, y1 = 19 - 31 * e, y2 = y1 - 7.8 * e, body;
      var c4 = [[-h, h], [h, h], [h, -h], [-h, -h]];
      body = g.createLinearGradient(0, 19 + y1, 0, 38); body.addColorStop(0, ink[t[2]][0]); body.addColorStop(1, ink[t[2]][1]);
      for (var k = 0; k < 4; k++) { var a = c4[k], b = c4[(k + 1) % 4]; face([at(x + a[0], y1, a[1]), at(x + b[0], y1, b[1]), at(x + b[0], y0, b[1]), at(x + a[0], y0, a[1])], body, shade[k]); face([at(x, y2, 0), at(x + b[0], y1, b[1]), at(x + a[0], y1, a[1])], ink[t[2]][2], shade[k]); }
    });
  };
  document.querySelectorAll('.brand img').forEach(function (img) {
    var c = document.createElement('canvas'), q = Math.min(3, Math.max(2, window.devicePixelRatio || 1)), m = { turn: 0 }, t0 = null, hov = null; c.className = 'm3'; c.setAttribute('aria-hidden', 'true'); c.width = 34 * q; c.height = 38 * q;
    m.draw = function (age, more) { drawMark(c, m.turn - 28 + (more || 0), age === undefined ? 9 : age); };
    img.replaceWith(c); marks.push(m);
    if (calm) { m.draw(); return; }
    requestAnimationFrame(function up(t) { if (t0 === null) t0 = t; var a = (t - t0) / 1000; m.draw(a); if (a < 1.1) requestAnimationFrame(up); });
    c.parentNode.addEventListener('pointerenter', function () { if (hov !== null) return; requestAnimationFrame(function spin(t) { if (hov === null) hov = t; var k = Math.min(1, (t - hov) / 1100); m.draw(9, 360 * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(spin); else hov = null; }); });
  });

  // Google Maps is heavy. A placeholder shows at once, the connection opens early,
  // and the map itself loads just before it is on screen, in a short pause between scrolls.
  if (see) document.querySelectorAll('.map-wrap iframe').forEach(function (map) {
    var box = map.parentNode, src = map.src, wait, near = false, skel = document.createElement('div');
    map.removeAttribute('src'); map.removeAttribute('loading'); box.classList.add('wait');
    skel.className = 'map-skel'; skel.setAttribute('aria-hidden', 'true'); skel.innerHTML = '<b>Our office in Wapda Town</b>'; box.insertBefore(skel, map);
    var load = function () {
      window.removeEventListener('scroll', stand); close.disconnect();
      // Google says it has loaded about a second before its streets are drawn, so the placeholder stays a little longer.
      map.addEventListener('load', function () { setTimeout(function () { box.classList.remove('wait'); setTimeout(function () { skel.remove(); }, 600); }, 1300); }, { once: true });
      map.src = src;
    };
    var stand = function () { clearTimeout(wait); if (near) wait = setTimeout(load, 120); };
    var early = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return; early.disconnect();
      ['https://www.google.com', 'https://maps.gstatic.com', 'https://maps.googleapis.com'].forEach(function (h) { var l = document.createElement('link'); l.rel = 'preconnect'; l.href = h; document.head.appendChild(l); });
    }, { rootMargin: '2200px 0px' });
    var close = new IntersectionObserver(function (e) { near = e[0].isIntersecting; stand(); }, { rootMargin: '1400px 0px' });
    early.observe(box); close.observe(box); window.addEventListener('scroll', stand, { passive: true });
  });

  if (calm) return;
  var root = document.documentElement, pics = [].slice.call(document.querySelectorAll('.work .w-img')), busy = false;
  var bar = null, long = 1, turned = null;
  if (navbar) { bar = document.createElement('span'); bar.className = 'read'; navbar.appendChild(bar); }
  var measure = function () { long = Math.max(1, root.scrollHeight - window.innerHeight); };
  var paint = function () { // read everything first, then write
    busy = false;
    var y = window.pageYOffset, vh = window.innerHeight, turn = Math.round(Math.sin(y * .0022) * 72) / 2;
    var boxes = pics.map(function (p) { return p.getBoundingClientRect(); }), q = words.length ? quote.getBoundingClientRect() : null;
    if (turn !== turned) { turned = turn; marks.forEach(function (m) { m.turn = turn; m.draw(); }); }
    if (bar) bar.style.transform = 'scaleX(' + Math.min(1, y / long) + ')';
    pics.forEach(function (p, i) { var b = boxes[i]; if (b.bottom > 0 && b.top < vh) p.firstElementChild.style.transform = 'translateY(' + (((b.top + b.height / 2) / vh - .5) * -18).toFixed(1) + 'px) scale(1.02)'; });
    if (q && q.top < vh && q.bottom > 0) { var n = (vh * .86 - q.top) / (vh * .5) * words.length; words.forEach(function (w, i) { w.classList.toggle('on', i < n); }); }
  };
  measure(); window.addEventListener('load', measure); window.addEventListener('resize', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
  // CEO words light up while scrolling
  var quote = document.querySelector('.about-home blockquote'), words = [];
  if (quote) {
    quote.innerHTML = quote.textContent.split(' ').map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
    words = [].slice.call(quote.children);
  }
  window.addEventListener('scroll', function () { if (!busy) { busy = true; requestAnimationFrame(paint); } }, { passive: true });
  paint();

  // Soft entrance for blocks below the first screen
  if (see) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.section-header, .work > a, .rows > a, .ba, .costs, .link-card, .svc-card, .fp-card, .j-card, .shots > *, .pfig, .rate-wrap, .calc, .contact-2 > *, .page-body h2').forEach(function (el) {
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      var i = [].indexOf.call(el.parentNode.children, el);
      if (!el.matches('h2, .calc, .ba')) el.style.setProperty('--dl', (i % 3) * .08 + 's');
      el.classList.add('rv'); io.observe(el);
    });
  }

  // Services: a photo follows the pointer
  var rows = document.querySelector('.rows');
  if (rows && window.matchMedia('(hover: hover) and (min-width: 1001px)').matches) {
    var card = document.createElement('div'), tx = 0, ty = 0, x = 0, y = 0, on = false; card.className = 'row-pic'; card.setAttribute('aria-hidden', 'true'); document.body.appendChild(card);
    var move = function () { x += (tx - x) * .14; y += (ty - y) * .14; card.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + Math.max(-7, Math.min(7, (tx - x) * .05)) + 'deg)'; if (on) requestAnimationFrame(move); };
    rows.querySelectorAll('a[data-pic]').forEach(function (a) {
      var im = null;
      a.addEventListener('pointerenter', function () { if (!im) { im = new Image(); im.alt = ''; im.src = a.getAttribute('data-pic'); card.appendChild(im); } card.querySelectorAll('img').forEach(function (i) { i.classList.toggle('on', i === im); }); });
    });
    rows.addEventListener('pointermove', function (e) { tx = Math.min(e.clientX + 26, window.innerWidth - 330); ty = e.clientY - 240; if (!on) { on = true; x = tx; y = ty; card.classList.add('on'); requestAnimationFrame(move); } });
    rows.addEventListener('pointerleave', function () { on = false; card.classList.remove('on'); });
  }

  // Big name at the foot of every page
  var foot = document.querySelector('.footer .container');
  if (foot) { var fw = document.createElement('span'); fw.className = 'foot-word'; fw.setAttribute('aria-hidden', 'true'); fw.textContent = '3H GROUP'; foot.parentNode.appendChild(fw); }
})();
