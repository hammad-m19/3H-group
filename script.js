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

  // Home: first screen photos. They change by themselves until someone picks one.
  var show = document.querySelector('.hh-show');
  if (show) {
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

  // Before and after slider
  document.querySelectorAll('.ba').forEach(function (b) {
    var r = b.querySelector('input');
    r.addEventListener('input', function () { b.style.setProperty('--p', r.value + '%'); });
  });
})();
