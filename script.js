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
    ['input', 'pointerdown', 'keydown'].forEach(function (n) { r.addEventListener(n, function () { own = true; set(r.value); }); });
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

  // The 3H mark in 3D: header and footer
  var marks = [];
  document.querySelectorAll('.brand img').forEach(function (img) {
    var m = document.createElement('span'); m.className = 'm3'; m.setAttribute('aria-hidden', 'true');
    var t = function (c, x, d) { return '<em class="' + c + '" style="--x:' + x + 'px;--d:' + d + 's"><i></i><i></i><i></i><i></i></em>'; };
    m.innerHTML = '<span>' + t('b', 0, .1) + t('r', 13, 0) + t('b', 23, .2) + '</span>';
    img.replaceWith(m); marks.push(m);
  });

  if (calm) return;
  var root = document.documentElement, pics = [].slice.call(document.querySelectorAll('.work .w-img')), busy = false;
  var paint = function () {
    busy = false;
    var y = window.pageYOffset, vh = window.innerHeight;
    marks.forEach(function (m) { m.style.setProperty('--turn', Math.sin(y * .0022) * 36 + 'deg'); });
    if (navbar) navbar.style.setProperty('--read', Math.min(1, y / Math.max(1, root.scrollHeight - vh)));
    pics.forEach(function (p) { var b = p.getBoundingClientRect(); if (b.bottom > 0 && b.top < vh) p.firstElementChild.style.setProperty('--py', ((b.top + b.height / 2) / vh - .5) * -26 + 'px'); });
    if (words.length) { var q = quote.getBoundingClientRect(), n = (vh * .86 - q.top) / (vh * .5) * words.length; words.forEach(function (w, i) { w.classList.toggle('on', i < n); }); }
  };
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
