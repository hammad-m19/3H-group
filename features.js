(function () {
  'use strict';
  var WA = '923003399061';

  // Lightbox gallery for project cards
  var lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Project photos');
  lb.innerHTML = '<button class="lb-btn lb-close" aria-label="Close">&times;</button>' +
    '<button class="lb-btn lb-prev" aria-label="Previous photo">&#8249;</button>' +
    '<img alt="">' +
    '<button class="lb-btn lb-next" aria-label="Next photo">&#8250;</button>' +
    '<div class="lb-cap"><h3></h3><p></p><div class="lb-dots"></div><a target="_blank" rel="noopener">Ask about a project like this</a></div>';
  document.body.appendChild(lb);
  var lbImg = lb.querySelector('img'), lbH = lb.querySelector('h3'), lbP = lb.querySelector('.lb-cap p'),
      lbDots = lb.querySelector('.lb-dots'), lbA = lb.querySelector('.lb-cap a');
  var photos = [], idx = 0, lastFocus = null;

  function show(i) {
    idx = (i + photos.length) % photos.length;
    lbImg.src = photos[idx];
    lbDots.textContent = photos.length > 1 ? (idx + 1) + ' of ' + photos.length : '';
    var many = photos.length > 1;
    lb.querySelector('.lb-prev').style.display = many ? '' : 'none';
    lb.querySelector('.lb-next').style.display = many ? '' : 'none';
  }
  function open(card) {
    photos = (card.getAttribute('data-gallery') || '').split('|').filter(Boolean);
    var start = parseInt(card.getAttribute('data-start') || '0', 10) || 0;
    if (!photos.length) return;
    var title = card.getAttribute('data-title') || '';
    lbH.textContent = title;
    lbP.textContent = card.getAttribute('data-desc') || '';
    lbImg.alt = title;
    lbA.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent('Assalam o Alaikum 3H Group, I saw "' + title + '" on your website and want to discuss a similar project.');
    lastFocus = document.activeElement;
    show(start);
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
    lb.querySelector('.lb-close').focus();
  }
  function close() {
    lb.classList.remove('open');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  document.querySelectorAll('.fp-card[data-gallery], .strip-item[data-gallery]').forEach(function (c) {
    c.addEventListener('click', function () { open(c); });
    if (c.tagName !== 'BUTTON') c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(c); } });
  });
  lb.querySelector('.lb-close').addEventListener('click', close);
  lb.querySelector('.lb-prev').addEventListener('click', function () { show(idx - 1); });
  lb.querySelector('.lb-next').addEventListener('click', function () { show(idx + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  var tx = null;
  lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
    tx = null;
  });

  // Filters on the projects page
  var fbtns = document.querySelectorAll('.fp-filter .filter-btn');
  fbtns.forEach(function (b) {
    b.addEventListener('click', function () {
      fbtns.forEach(function (x) { x.classList.remove('active'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('active');
      b.setAttribute('aria-pressed', 'true');
      var f = b.getAttribute('data-filter');
      document.querySelectorAll('.fp-grid .fp-card').forEach(function (c) {
        var cats = (c.getAttribute('data-cat') || '').split(' ');
        c.classList.toggle('is-hidden', !(f === 'all' || cats.indexOf(f) > -1));
      });
    });
  });

  // Count up numbers when they come into view
  var nums = document.querySelectorAll('[data-count-to]');
  function run(el) {
    var to = parseInt(el.getAttribute('data-count-to'), 10), suffix = el.getAttribute('data-suffix') || '';
    var start = null, dur = 1400;
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.5 });
    nums.forEach(function (n) { io.observe(n); });
  }

  // Quick enquiry: builds a WhatsApp message, nothing is stored
  var qf = document.getElementById('quick-enquiry-form');
  if (qf) {
    qf.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { var el = qf.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
      var lines = ['Assalam o Alaikum 3H Group, I want to discuss a project.'];
      if (v('name')) lines.push('Name: ' + v('name'));
      if (v('service')) lines.push('Work needed: ' + v('service'));
      if (v('size')) lines.push('Plot size: ' + v('size'));
      if (v('area')) lines.push('Area: ' + v('area'));
      if (v('when')) lines.push('Start: ' + v('when'));
      window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    });
  }
  // How we work: tabs
  var sbtns = document.querySelectorAll('.step-btn');
  sbtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var n = b.getAttribute('data-step');
      sbtns.forEach(function (x) { var on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
      document.querySelectorAll('.step-panel').forEach(function (p) { var on = p.id === 'step-' + n; p.classList.toggle('active', on); p.hidden = !on; });
    });
  });

  // Areas explorer
  var chips = document.querySelectorAll('.area-chip');
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      var a = c.getAttribute('data-area');
      chips.forEach(function (x) { var on = x === c; x.classList.toggle('active', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      document.querySelectorAll('.area-panel').forEach(function (p) { var on = p.getAttribute('data-area') === a; p.classList.toggle('active', on); p.hidden = !on; });
    });
  });

  // Reveal on scroll
  var rev = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
    }, { threshold: 0.12 });
    rev.forEach(function (r) { ro.observe(r); });
  } else {
    rev.forEach(function (r) { r.classList.add('in'); });
  }
})();
