// Revenue calculator: meetings x show rate x close rate x customer lifetime value.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var m = $('c-m'), s = $('c-s'), c = $('c-c'), v = $('c-v');
  if (!m) return;
  var euro = function (n) { return '€' + Math.round(n).toLocaleString('en-US'); };
  function update() {
    // The value slider tops out at "€200,000+", so the result carries the plus too.
    var plus = +v.value === +v.max ? '+' : '';
    $('c-m-v').textContent = m.value;
    $('c-s-v').textContent = s.value + '%';
    $('c-c-v').textContent = c.value + '%';
    $('c-v-v').textContent = euro(v.value) + plus;
    v.setAttribute('aria-valuetext', euro(v.value) + plus);
    [s, c].forEach(function (i) { i.setAttribute('aria-valuetext', i.value + '%'); });
    [m, s, c, v].forEach(function (i) { i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%'); });
    $('o-r').textContent = euro(m.value * s.value * c.value * v.value / 10000) + plus;
  }
  [m, s, c, v].forEach(function (i) { i.addEventListener('input', update); });
  update();
})();

// On phones, crop the flight drawings to their right side so the loop and plane stay large.
(function () {
  var svg = document.querySelector('.flight');
  if (!svg || !window.matchMedia) return;
  var mq = window.matchMedia('(max-width: 720px)');
  var fly = document.querySelector('.flyby');
  function set() {
    svg.setAttribute('preserveAspectRatio', mq.matches ? 'xMaxYMax slice' : 'xMidYMax meet');
    if (!fly) return;
    fly.setAttribute('preserveAspectRatio', mq.matches ? 'xMaxYMid slice' : 'xMidYMid slice');
    // The closing route has a smaller drawing for phones, so the whole glide stays in view.
    fly.querySelectorAll('[data-phone]').forEach(function (p) {
      if (!p.dataset.wide) p.dataset.wide = p.getAttribute('d');
      p.setAttribute('d', mq.matches ? p.dataset.phone : p.dataset.wide);
    });
    var r = document.getElementById('route'), n = r.getTotalLength(), a = r.getPointAtLength(n - 6), b = r.getPointAtLength(n);
    document.getElementById('flyer').setAttribute('transform', 'translate(' + b.x + ' ' + b.y + ') rotate(' + Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + ')');
  }
  set();
  if (mq.addEventListener) mq.addEventListener('change', function () { set(); dispatchEvent(new Event('resize')); });
})();

// Leaving the hero: the sky stays put while white mist and clouds rise over it, then the page carries on in white.
// Closing section: the plane flies its route as the section scrolls into view.
(function () {
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var open = document.querySelector('.open'), hero = document.querySelector('.hero');
  var close = document.querySelector('.close'), route = document.getElementById('route'), flyer = document.getElementById('flyer');
  if (!open || !hero || !close || !route || !flyer) return;
  open.classList.add('live'); close.classList.add('live');
  var len, queued = false, lastP = -1, lastQ = -1;
  function clamp(n) { return Math.max(0, Math.min(1, n)); }
  function size() {
    len = route.getTotalLength(); route.style.strokeDasharray = len + ' ' + len;
    open.style.setProperty('--top', Math.min(0, innerHeight - hero.offsetHeight) + 'px'); lastP = lastQ = -1; draw(); }
  function draw() {
    queued = false;
    var p = clamp(scrollY / (Math.min(hero.offsetHeight, innerHeight) * .55));
    if (p !== lastP) { lastP = p; open.style.setProperty('--p', p.toFixed(4)); open.classList.toggle('gone', p === 1); }
    var box = close.getBoundingClientRect();
    close.style.setProperty('--c', clamp((innerHeight - box.top) / (Math.min(innerHeight, box.height) * .85)).toFixed(4));
    var q = clamp((innerHeight - box.top - box.height * .52) / (box.height * .56));
    if (q !== lastQ) {
      lastQ = q;
      var d = len * (.06 + .94 * q), a = route.getPointAtLength(Math.max(0, d - 6)), b = route.getPointAtLength(d);
      route.style.strokeDashoffset = len - Math.max(0, d - 70);
      flyer.style.opacity = clamp(q * 5);
      flyer.setAttribute('transform', 'translate(' + b.x + ' ' + b.y + ') rotate(' + Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + ')');
    }
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', size);
  size();
})();

// Review wall: on wide screens each column is repeated until it always fills the wall, so it scrolls without a gap.
// Click a column (or press Enter on it) to stop it, again to start it. Smaller screens swipe through the cards sideways.
(function () {
  var wall = document.querySelector('.wall');
  if (!wall || !window.matchMedia) return;
  var mq = matchMedia('(min-width: 961px) and (prefers-reduced-motion: no-preference)');
  var cols = Array.prototype.slice.call(wall.querySelectorAll('.col')), GAP = 20, SPEED = 14;
  function set() {
    wall.querySelectorAll('[data-copy]').forEach(function (n) { n.remove(); });
    wall.classList.toggle('live', mq.matches);
    cols.forEach(function (col) {
      col.classList.remove('stop');
      if (!mq.matches) { col.removeAttribute('tabindex'); col.removeAttribute('role'); col.removeAttribute('aria-label'); return; }
      var cards = Array.prototype.slice.call(col.children), one = col.offsetHeight + GAP;
      var sets = Math.ceil(wall.clientHeight / one) + 1;
      for (var i = 1; i < sets; i++) cards.forEach(function (card) {
        var copy = card.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true'); copy.setAttribute('data-copy', '');
        col.appendChild(copy);
      });
      col.style.setProperty('--n', sets);
      col.style.setProperty('--d', (one / SPEED).toFixed(1) + 's');
      col.tabIndex = 0; col.setAttribute('role', 'group'); col.setAttribute('aria-label', 'Client reviews. Press Enter to stop or start.');
    });
  }
  cols.forEach(function (col) {
    function toggle() { if (mq.matches) col.classList.toggle('stop'); }
    col.addEventListener('click', toggle);
    col.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  });
  set();
  mq.addEventListener('change', set);
  if (document.fonts) document.fonts.ready.then(set);
})();
