/* 3H Group construction cost calculator.
   Rates: confirmed by the CEO on 20 Dec 2026. All rates are without taxes.
   When a rate changes, change it here, in the rate tables and in llms.txt. */
(function () {
  'use strict';
  var RATES = {
    house: [3250, 3400],
    commercial: [3600, 4000],
    commercialBasement: [4000, 4300],
    finish: { standard: 2650, premium: 3650, luxury: 4650 },
    plazaFinish: [2800, 3100]
  };
  var PLACE = { lahore: 1, dha: 1.035, outside: 0.95 };
  var CORNER = 1.02;
  var MARLA = 225;
  var MONTHS = {
    small: { 1: [3, 1.5], 2: [4, 2.5], 3: [5, 3] },
    large: { 1: [4, 2.5], 2: [4.5, 3], 3: [5, 3.5] }
  };
  var WORDS = {
    en: {
      each: ' per sq ft', to: ' to ', months: ' months', about: 'About ',
      enterPlot: 'Enter your plot size', enterArea: 'Enter the covered area',
      hello: 'Assalam o Alaikum 3H Group, I used your cost calculator.', estimate: 'Estimate'
    },
    ur: {
      each: ' per sq ft', to: ' se ', months: ' mahine', about: 'Taqreeban ',
      enterPlot: 'Plot ka size likhein', enterArea: 'Covered area likhein',
      hello: 'Assalam o Alaikum 3H Group, maine aap ka cost calculator use kiya.', estimate: 'Andaza'
    }
  };

  function coveredArea(marla, storeys) {
    var plot = marla * MARLA;
    var area = plot * 0.85 + plot * 0.8 * (storeys - 1) + Math.max(120, plot * 0.06);
    return Math.round(area / 10) * 10;
  }
  function estimate(v) {
    var house = v.type === 'house';
    var area = house ? coveredArea(v.marla, v.storeys) : v.area;
    var grey = house ? RATES.house : (v.basement ? RATES.commercialBasement : RATES.commercial);
    var lo = grey[0], hi = grey[1];
    if (house && v.finish !== 'grey') { lo += RATES.finish[v.finish]; hi += RATES.finish[v.finish]; }
    if (v.type === 'plaza' && v.finish !== 'grey') { lo += RATES.plazaFinish[0]; hi += RATES.plazaFinish[1]; }
    var factor = PLACE[v.place] * (v.corner ? CORNER : 1);
    lo *= factor; hi *= factor;
    var months = null;
    if (house) {
      var m = MONTHS[v.marla < 15 ? 'small' : 'large'][v.storeys];
      months = v.finish === 'grey' ? m[0] : m[0] + m[1];
    }
    return { area: area, lo: area * lo, hi: area * hi, rateLo: lo, rateHi: hi, months: months };
  }
  function money(lo, hi, to) {
    var crore = hi >= 1e7;
    var f = function (x) {
      return crore ? (Math.floor(x / 1e5 + 0.5) / 100).toFixed(2) : (Math.floor(x / 1e4 + 0.5) / 10).toFixed(1);
    };
    return 'Rs ' + f(lo) + to + f(hi) + (crore ? ' crore' : ' lakh');
  }
  function commas(n) { return Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ','); }

  function setup(root) {
    var form = root.querySelector('form');
    var w = WORDS[root.getAttribute('data-lang')] || WORDS.en;
    var $ = function (s) { return root.querySelector(s); };
    var pick = function (n) { var e = form.querySelector('input[name="' + n + '"]:checked'); return e ? e.value : ''; };
    var label = function (n) { var e = form.querySelector('input[name="' + n + '"]:checked'); return e ? e.nextElementSibling.textContent : ''; };
    function show(sel, on) { root.querySelectorAll(sel).forEach(function (e) { e.hidden = !on; }); }

    function update() {
      var type = pick('type'), house = type === 'house';
      show('[data-for="house"]', house);
      show('[data-for="commercial"]', !house);
      show('[data-for="plaza"]', type === 'plaza');
      show('[data-for="finishing"]', type !== 'factory');
      var v = {
        type: type, marla: parseFloat($('[name="marla"]').value), storeys: +pick('storeys'),
        area: parseFloat($('[name="area"]').value), basement: pick('basement') === 'yes',
        finish: house ? pick('finish') : (type === 'plaza' ? pick('plazafinish') : 'grey'),
        place: pick('place'), corner: pick('corner') === 'yes'
      };
      var ok = house ? v.marla >= 2 && v.marla <= 400 : v.area >= 200 && v.area <= 2000000;
      show('.calc-lines, .calc-wa', ok);
      if (!ok) { $('.calc-total').textContent = house ? w.enterPlot : w.enterArea; return; }
      var r = estimate(v), total = money(r.lo, r.hi, w.to);
      $('.calc-total').textContent = total;
      $('[data-out="area"]').textContent = commas(r.area) + ' sq ft';
      $('[data-out="rate"]').textContent = 'Rs ' + commas(r.rateLo) + w.to + commas(r.rateHi);
      show('[data-row="time"]', r.months !== null);
      if (r.months !== null) { $('[data-out="time"]').textContent = w.about + r.months + w.months; }
      var parts = [label('type')];
      if (house) { parts.push(v.marla + ' marla', label('storeys'), label('finish')); }
      else {
        parts.push(commas(v.area) + ' sq ft covered area', 'Basement: ' + label('basement'));
        if (type === 'plaza') { parts.push(label('plazafinish')); }
      }
      parts.push(label('place'));
      if (v.corner) { parts.push('Corner plot'); }
      $('.calc-wa').href = 'https://wa.me/923003399061?text=' + encodeURIComponent(
        w.hello + '\n' + parts.join(', ') + '\n' + w.estimate + ': ' + total + ' (without taxes)');
    }
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    form.addEventListener('submit', function (e) { e.preventDefault(); update(); });
    root.hidden = false;
    update();
  }
  if (typeof document !== 'undefined') { document.querySelectorAll('.calc').forEach(setup); }
  if (typeof module !== 'undefined') { module.exports = { estimate: estimate, money: money, coveredArea: coveredArea }; }
})();
