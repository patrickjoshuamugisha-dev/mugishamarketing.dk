// Mugisha retail page. No library. Everything here is an extra: without it the page still reads and every link works.
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = matchMedia('(max-width: 720px)');
  var mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  // Position on the page, without the scroll movement added below
  function topOf(el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }
  // Calls back when an element comes into view and when it leaves
  function watch(el, cb, margin) {
    new IntersectionObserver(function (e) { cb(e[e.length - 1].isIntersecting); }, { rootMargin: margin || '0px' }).observe(el);
  }
  var hero = $('.hero'), open = $('.open');

  /* ---------- Closing: one plane rises out of the clouds in a curve once its place in the sky is in view, and hangs there ---------- */
  var close = $('.close'), route = $('.route'), plane = $('.r-plane');
  watch(close, function (near) { if (near) { close.classList.add('near-by'); $('img', plane).loading = 'eager'; } }, '1200px');
  if (!still) {
    close.classList.add('ready');
    new IntersectionObserver(function (e, io) { if (e[0].isIntersecting) { io.disconnect(); close.classList.add('go'); } }, { rootMargin: '0px 0px -45% 0px' }).observe(close);
    new IntersectionObserver(function (e, io) { if (e[0].isIntersecting) { io.disconnect(); flyIn(); } }, { rootMargin: '0px 0px -20% 0px' }).observe(plane);
  }
  function flyIn() {
    // From below the cloud tops, nose up, over to the side. Points are measured from where it ends, for a sky 1440 (phone 390) wide
    var small = phone.matches, k = route.clientWidth / (small ? 390 : 1440), P = small ? [[-96, 330], [-104, 170], [-66, 50], [0, 0]] : [[-190, 480], [-205, 250], [-118, 89], [0, 0]];
    var TIME = 2300, t0 = 0, end = Math.atan2(P[3][1] - P[2][1], P[3][0] - P[2][0]);
    function on(i, u) { var v = 1 - u; return (v * v * v * P[0][i] + 3 * v * v * u * P[1][i] + 3 * v * u * u * P[2][i] + u * u * u * P[3][i]) * k; }
    function way(i, u) { var v = 1 - u; return v * v * (P[1][i] - P[0][i]) + 2 * v * u * (P[2][i] - P[1][i]) + u * u * (P[3][i] - P[2][i]); }
    function frame(now) {
      t0 = t0 || now;
      var t = Math.min(1, (now - t0) / TIME), u = 1 - Math.pow(1 - t, 2.6);
      plane.style.opacity = 1;
      // It comes up behind the near clouds, and is in front of everything once it is clear of them
      if (u > .6) route.classList.add('up');
      plane.style.transform = t < 1 ? 'translate(' + on(0, u).toFixed(2) + 'px,' + on(1, u).toFixed(2) + 'px) rotate(' + (Math.atan2(way(1, u), way(0, u)) - end).toFixed(4) + 'rad) scale(' + (.74 + .26 * u).toFixed(4) + ')' : '';
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Pictures inside a clipped frame would only start loading once they are on screen. Fetch them a screen or so ahead
  $$('.shot, .seat').forEach(function (box) {
    watch(box, function (near) { if (near) $$('img[loading]', box).forEach(function (i) { i.loading = 'eager'; }); }, '1200px');
  });

  /* ---------- Scroll depth. Runs on the browser's own scroll timeline where there is one, so it never lags behind the finger ---------- */
  var scrubs = [], timeline = !still && 'ScrollTimeline' in window && 'rangeStart' in Animation.prototype ? new ScrollTimeline({ source: root, axis: 'block' }) : null;
  function scrub(el, frames, range) { if (el && !still) scrubs.push({ el: el, frames: frames, range: range, anim: null, key: '' }); }
  function measure() {
    scrubs.forEach(function (s) {
      var r = s.range(), key = r.join() + (typeof s.frames === 'function' ? [innerWidth, screenH(), hero.offsetHeight].join(':') : '');
      if (key === s.key) return;
      s.key = key; s.r = r;
      if (s.anim) s.anim.cancel();
      var f = typeof s.frames === 'function' ? s.frames() : s.frames;
      if (timeline) s.anim = s.el.animate(f, { fill: 'both', timeline: timeline, rangeStart: r[0] + 'px', rangeEnd: r[1] + 'px' });
      else { s.anim = s.el.animate(f, { duration: 1000, fill: 'both' }); s.anim.pause(); }
    });
    onScroll();
  }
  var queued = false, wasGone = null, hideHeroAfter = Infinity;
  function onScroll() {
    queued = false;
    var y = scrollY, g = y > hideHeroAfter;
    if (g !== wasGone) { wasGone = g; open.classList.toggle('gone', g); }
    if (!timeline) scrubs.forEach(function (s) { if (s.anim) s.anim.currentTime = clamp((y - s.r[0]) / (s.r[1] - s.r[0]), 0, 1) * 1000; });
  }
  // A phone's address bar slides in and out while you scroll and changes innerHeight. Measure with the height that stays put
  var probe = document.body.appendChild(document.createElement('div'));
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none';
  function screenH() { return probe.offsetHeight || innerHeight; }
  function heroEnd() { return Math.min(hero.offsetHeight, screenH()) * .62; }
  // Clouds only drift while they can be seen
  $$('.clouds').forEach(function (c) { watch(c.parentNode, function (seen) { c.style.animationPlayState = seen ? '' : 'paused'; }, '100px'); });

  if (!still) {
    open.classList.add('live');
    var out = function (share) { return function () { return [0, Math.round(heroEnd() * (share || 1))]; }; };
    var vh = function (n) { return Math.round(screenH() * n / 100) + 'px'; };
    // Two depths: far clouds barely move, the near clouds come past you and turn the page white
    scrub($('.sky .far'), function () { return [{ transform: 'none' }, { transform: 'translateY(-' + vh(34) + ') scale(1.2)' }]; }, out());
    scrub($('.sky .near'), function () { return [{ transform: 'none' }, { transform: 'translateY(-' + Math.round(hero.offsetHeight * .97) + 'px) scale(1.7)' }]; }, out());
    scrub($('.sky .haze'), function () { return [{ transform: 'none' }, { transform: 'translateY(-' + Math.round(hero.offsetHeight * 1.02) + 'px)' }]; }, out());
    // The words leave ahead of the clouds, so nothing is ever covered
    scrub($('.hero-copy'), function () { var y = function (k) { return 'translateY(-' + Math.round(hero.offsetHeight * k) + 'px)'; }; return [{ transform: 'none', opacity: 1 }, { transform: y(.2), opacity: .85, offset: .14 }, { transform: y(.42), opacity: 0, offset: .3 }, { transform: y(.42), opacity: 0 }]; }, out());
    scrub($('#how'), function () { return [{ transform: 'translateY(' + getComputedStyle(open).getPropertyValue('--lift') + ')' }, { transform: 'none' }]; }, out());

    // The range in which an element crosses the screen, as shares of the screen height
    var pass = function (el, from, to) { return function () { var y = topOf(el); return [Math.round(y - screenH() * from), Math.round(y - screenH() * to)]; }; };
    var panel = $('.c-b-in');
    scrub($('.c-b-sky'), [{ transform: 'translateY(26%)' }, { transform: 'translateY(-10%)' }], pass(panel, 1, -.4));
    scrub($('.pale-sky'), [{ transform: 'translateY(34%)' }, { transform: 'none' }], pass($('#compare'), 1.25, .55));
    // Dropping through the cloud into the last sky
    scrub($('.veil'), [{ transform: 'translateY(4%) scale(1.06)' }, { transform: 'translateY(-16%) scale(1.4)' }], pass(close, 1, 0));
    scrub($('.close .far'), [{ transform: 'translateY(60%)' }, { transform: 'none' }], pass(close, .9, 0));
    scrub($('.close .near'), [{ transform: 'translateY(40%) scale(1.25)' }, { transform: 'none' }], pass(close, .9, 0));
    scrub($('.close .wrap'), [{ transform: 'translateY(70px)' }, { transform: 'none' }], pass(close, .62, .04));
  }
  function size() {
    if (!still) {
      var height = screenH(), heroHeight = hero.offsetHeight;
      open.style.setProperty('--top', Math.min(0, height - heroHeight) + 'px');
      hideHeroAfter = heroHeight + height * .5;
    }
    measure();
  }
  addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
  size();
  // Any change in height above (fonts, an opened answer, a turned phone) moves the ranges along
  var pending = 0;
  new ResizeObserver(function () { cancelAnimationFrame(pending); pending = requestAnimationFrame(function () { size(); }); }).observe(document.body);

  /* ---------- Calculator: meetings x show rate x close rate x lifetime value of one retail buyer ---------- */
  (function () {
    var id = function (n) { return document.getElementById(n); };
    var m = id('c-m'), s = id('c-s'), c = id('c-c'), v = id('c-v'), roll = $('.roll'), out = id('o-r');
    var euro = function (n) { return '€' + Math.round(n).toLocaleString('en-US'); };
    var shown = 0, target = 0, raf = 0, was = 0, say = 0, plus = '';
    function count(now) {
      var dt = Math.min(50, now - was); was = now;
      shown += (target - shown) * (1 - Math.exp(-dt / 70));
      if (Math.abs(target - shown) < Math.max(1, target * .0006)) shown = target;
      roll.textContent = euro(shown) + plus;
      raf = shown === target ? 0 : requestAnimationFrame(count);
    }
    function update(first) {
      // The value slider tops out at "€200,000+", so the result carries the plus too.
      plus = +v.value === +v.max ? '+' : '';
      id('c-m-v').textContent = m.value;
      id('c-s-v').textContent = s.value + '%';
      id('c-c-v').textContent = c.value + '%';
      id('c-v-v').textContent = euro(v.value) + plus;
      v.setAttribute('aria-valuetext', euro(v.value) + plus);
      [s, c].forEach(function (i) { i.setAttribute('aria-valuetext', i.value + '%'); });
      [m, s, c, v].forEach(function (i) { i.style.setProperty('--p', 'calc(15px + (100% - 30px)*' + (i.value - i.min) / (i.max - i.min) + ')'); });
      target = m.value * s.value * c.value * v.value / 10000;
      if (first === true || still) { shown = target; roll.textContent = euro(target) + plus; }
      else if (!raf) { was = performance.now(); raf = requestAnimationFrame(count); }
      // Screen readers hear the result once the slider rests
      clearTimeout(say); say = setTimeout(function () { out.textContent = euro(target) + plus; }, first === true ? 0 : 500);
    }
    [m, s, c, v].forEach(function (i) { i.addEventListener('input', update); });
    update(true);
  })();

  /* ---------- Comparison on a phone: the table is swiped sideways, the bar under it shows how far ---------- */
  (function () {
    var box = $('.vs'), bar = $('.vs-bar i');
    function move() { var all = box.scrollWidth, part = box.clientWidth, more = all - part > 1; bar.style.width = part / all * 100 + '%'; bar.style.transform = 'translateX(' + (box.scrollLeft / part * 100).toFixed(2) + '%)'; return more; }
    function size() { if (move()) { box.tabIndex = 0; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'How We Compare'); } else ['tabindex', 'role', 'aria-label'].forEach(function (n) { box.removeAttribute(n); }); }
    box.addEventListener('scroll', move, { passive: true }); addEventListener('resize', size); size();
  })();

  /* ---------- Reviews: a wall whose columns all rise, without an end. On phones it is two rows that slide sideways, one each way. It only rests while a review is open ---------- */
  (function () {
    var wall = $('.wall'), one = $('.one'), cards = $$('.review', wall), GAP = 26, SPEED = [37, 45, 41], n = 0, row = false, tab = false, from = null, flight = null;
    var X = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.5 4.5l11 11m0-11l-11 11"/></svg>';
    cards.forEach(function (card) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'more'; b.setAttribute('aria-haspopup', 'dialog');
      b.setAttribute('aria-label', 'Open the review by ' + $('figcaption b', card).textContent); card.appendChild(b);
    });
    function columns() { return innerWidth > 960 ? 3 : innerWidth > 720 ? 2 : 1; }
    // Phones: two rows. With animations off it stays one plain list
    var width = 0;
    function deal() {
      width = columns(); row = width === 1 && !still; n = row ? 2 : width; GAP = width === 1 ? 20 : 26;
      wall.textContent = '';
      var cols = [];
      for (var i = 0; i < n; i++) { var c = document.createElement('div'); c.className = 'col'; wall.appendChild(c); cols.push(c); }
      // Each review goes to the shortest column, so all columns end up about as tall
      cards.forEach(function (card, i) { (row ? cols[i % 2] : cols.reduce(function (a, b) { return b.offsetHeight < a.offsetHeight ? b : a; })).appendChild(card); });
      return cols;
    }
    function set() {
      wall.classList.remove('live', 'row');
      var cols = deal();
      wall.style.gridTemplateColumns = row ? 'none' : 'repeat(' + n + ',1fr)';
      if (still) return;
      wall.classList.add('live'); wall.classList.toggle('row', row);
      cols.forEach(function (col, k) {
        var own = $$('.review', col), one = (row ? col.offsetWidth : col.offsetHeight) + GAP, sets = Math.ceil((row ? innerWidth : wall.clientHeight) / one) + 1;
        for (var i = 1; i < sets; i++) own.forEach(function (card) { var copy = card.cloneNode(true); copy.setAttribute('aria-hidden', 'true'); $('.more', copy).tabIndex = -1; col.appendChild(copy); });
        col.style.setProperty('--n', sets); col.style.setProperty('--d', (one / SPEED[k]).toFixed(1) + 's');
      });
    }
    // Opening: the card itself grows out of the wall to the middle of the screen. Closing sends it back
    function between(card, big) { var a = card.getBoundingClientRect(), b = big.getBoundingClientRect(), k = a.width / b.width; return 'translate(' + (a.left - b.left) + 'px,' + (a.top - b.top) + 'px) scale(' + k + ')'; }
    function open(card) {
      if (one.open || !one.showModal) return;
      from = card; wall.classList.add('held'); wall.classList.remove('keyed');
      var big = card.cloneNode(true); big.removeAttribute('aria-hidden'); $('.more', big).remove();
      var x = document.createElement('button'); x.type = 'button'; x.className = 'film-x'; x.innerHTML = X; x.setAttribute('aria-label', 'Close the review'); x.addEventListener('click', shut); big.appendChild(x);
      one.textContent = ''; one.appendChild(big); one.showModal(); card.classList.add('away'); one.offsetWidth; one.classList.add('on');
      if (!still) flight = big.animate([{ transform: between(card, big) }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1)' });
    }
    function shut() {
      if (!one.open || !from) return;
      var big = $('.review', one), card = from; from = null; one.classList.remove('on');
      function done() { card.classList.remove('away'); one.close(); wall.classList.remove('held'); }
      if (still) return done();
      var now = getComputedStyle(big).transform; if (flight) flight.cancel();
      var home = between(card, big);
      flight = big.animate([{ transform: now }, { transform: home }], { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      flight.onfinish = done;
    }
    wall.addEventListener('click', function (e) { var b = e.target.closest('.more'); if (b) open(b.closest('.review')); });
    one.addEventListener('click', function (e) { if (e.target === one) shut(); });
    one.addEventListener('cancel', function (e) { e.preventDefault(); shut(); });
    // With the Tab key: the wall waits, and brings the chosen review into view
    addEventListener('keydown', function (e) { tab = e.key === 'Tab'; });
    addEventListener('pointerdown', function () { tab = false; });
    wall.addEventListener('focusin', function (e) {
      if (!tab || still) return;
      var card = e.target.closest('.review'), col = card.parentNode, run = col.getAnimations()[0]; wall.classList.add('keyed'); if (!run) return;
      var time = run.effect.getComputedTiming().duration, all = ((row ? col.offsetWidth : col.offsetHeight) + GAP) / (+col.style.getPropertyValue('--n') || 2);
      var share = clamp((row ? card.offsetLeft - 40 : card.offsetTop - wall.clientHeight * .22) / all, 0, .999);
      run.currentTime = (back(col) ? Math.min(.9999, 1 - share) : share) * time;
    });
    wall.addEventListener('focusout', function () { wall.classList.remove('keyed'); });
    function back(col) { return row && col === wall.children[1]; }
    // A row follows a finger, runs on a little when you let go, and then slides on by itself
    var drag = null, roll = 0;
    function push(run, dx) { var T = run.effect.getComputedTiming().duration, col = run.effect.target, len = (col.offsetWidth + GAP) / col.style.getPropertyValue('--n'); run.currentTime = ((run.currentTime - (back(col) ? -dx : dx) / len * T) % T + T) % T; }
    wall.addEventListener('pointerdown', function (e) { var col = e.target.closest('.col'), run = row && col && col.getAnimations()[0]; cancelAnimationFrame(roll); if (run) drag = { run: run, x: e.clientX, t: e.timeStamp, v: 0, on: false }; });
    wall.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dt = Math.max(1, e.timeStamp - drag.t);
      if (!drag.on) { if (Math.abs(dx) < 7) return; drag.on = true; wall.setPointerCapture(e.pointerId); wall.classList.add('held'); }
      push(drag.run, dx); drag.v = drag.v * .4 + dx / dt * .6; drag.x = e.clientX; drag.t = e.timeStamp;
    });
    ['pointerup', 'pointercancel'].forEach(function (name) { wall.addEventListener(name, function () {
      var d = drag, last = 0; drag = null; if (!d) return;
      if (!d.on) { if (!one.open) wall.classList.remove('held'); return; }
      (function step(now) { var dt = last ? now - last : 0; last = now || 0; push(d.run, d.v * dt); d.v *= Math.pow(.995, dt); if (Math.abs(d.v) > .03) roll = requestAnimationFrame(step); else wall.classList.remove('held'); })();
    }); });
    set();
    addEventListener('resize', function () { if (columns() !== width) set(); });
    if (document.fonts) document.fonts.ready.then(set);
    watch(wall, function (seen) { wall.classList.toggle('off', !seen); });
  })();

  /* ---------- FAQ: answers open and close from wherever they are, also when clicked twice ---------- */
  (function () {
    var faq = $('.faq');
    faq.classList.add('j');
    $$('details', faq).forEach(function (d) {
      var a = $('.a', d);
      if (d.open) d.classList.add('is-open');
      function shut() { if (!d.classList.contains('is-open')) d.open = false; }
      $('summary', d).addEventListener('click', function (e) {
        e.preventDefault();
        if (d.classList.contains('is-open')) { d.classList.remove('is-open'); if (still) shut(); }
        else { d.open = true; a.offsetHeight; d.classList.add('is-open'); }
      });
      a.addEventListener('transitionend', function (e) { if (e.target === a) shut(); });
      // Found with the browser's search: the browser opens it, we follow
      d.addEventListener('toggle', function () { if (d.open) d.classList.add('is-open'); });
    });
  })();

  /* ---------- Video window ---------- */
  (function () {
    var film = $('.film'), screen = $('.film-screen'), read = $('.film-read'), words = $('.film-words'), opened = 0, v;
    // Wide film on wide screens, the tall one (laid out for its own shape) on phones
    function name() { return screen.dataset.name + (matchMedia('(max-width:720px)').matches ? '-phone' : ''); }
    // The window's own address. Opened from the page, it is one step in the history, so Back closes it. Somebody who came by the link
    // gets here from the small page video/index.html, as /#video, and has no step to go back to
    var LINK = '/video/';
    function linked() { return location.pathname === LINK || location.hash === '#video'; }
    $$('[data-film]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (film.showModal) history.pushState({ film: true }, '', LINK);
        show();
      });
    });
    function show() {
      if (!film.showModal) { location.href = name() + '.mp4'; return; }
      if (film.open) return;
      if (!v) {
        v = document.createElement('video'); v.playsInline = true; v.tabIndex = 0; v.preload = 'auto';
        v.poster = name() + '.webp'; v.src = name() + '.mp4'; v.setAttribute('aria-labelledby', 'film-t'); screen.appendChild(v);
        // The player's bar would lie over the first captions, so it comes at the first touch, move or key, and whenever the film stands still
        film.addEventListener('pointermove', function (e) { if (performance.now() - opened > 700 && Math.abs(e.movementX) + Math.abs(e.movementY) > 1) bar(); }); film.addEventListener('pointerdown', function (e) { if (e.target === v && e.pointerType !== 'mouse' && !v.controls && !v.paused) v.pause(); bar(); }); ['pause', 'ended', 'error'].forEach(function (n) { v.addEventListener(n, bar); });
        film.addEventListener('keydown', bar);
      }
      swap(false); if (v.ended) v.currentTime = 0;
      root.style.paddingRight = innerWidth - root.clientWidth + 'px'; root.style.overflow = 'hidden'; film.showModal(); opened = performance.now(); v.focus({ preventScroll: true });
      var p = v.play(); if (p) p.catch(bar);      // if the browser refuses, the play button is right there
    }
    function follow() {
      if (linked()) { if (location.pathname !== LINK) history.replaceState(null, '', LINK); show(); }
      else if (film.open) film.close();
    }
    addEventListener('popstate', follow);
    function bar() { if (film.open && v) v.controls = true; }
    // The words take the picture's place, and the button takes you back
    function swap(on) { words.hidden = !on; screen.hidden = on; read.textContent = on ? 'Watch it instead' : 'Read it instead'; }
    read.addEventListener('click', function () {
      var on = words.hidden; swap(on);
      if (v) { if (on) v.pause(); else { var p = v.play(); if (p) p.catch(function () {}); } }
      if (on) words.focus({ preventScroll: true });
    });
    $('[data-close]', film).addEventListener('click', function () { film.close(); });
    film.addEventListener('click', function (e) { if (e.target === film) film.close(); });
    film.addEventListener('close', function () { root.style.overflow = root.style.paddingRight = ''; if (v) v.pause();
      if (!linked()) return;
      if (history.state && history.state.film) history.back(); else history.replaceState(null, '', '/');
    });
    if (linked()) follow();
  })();

  /* ---------- The paper planes: still pictures until somebody moves, then the live ones take over (fly.js) ---------- */
  if (!still) (function () {
    var wakes = ['pointermove', 'pointerdown', 'scroll', 'keydown'], start = null;
    function wake(e) {
      wakes.forEach(function (n) { removeEventListener(n, wake); });
      if (e.type === 'pointerdown' && !e.target.closest('a,button')) start = { x: e.clientX, y: e.clientY };
      if (start) addEventListener('scroll', function () { start = null; }, { once: true });
      var load = function () { import('/fly.js?v=14').then(function (m) { return m.fly($$('[data-pose]'), start); }).catch(function () {}); };
      if (mouse) return load();
      var near = new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) { near.disconnect(); load(); } }, { rootMargin: '600px' });
      $$('[data-pose]').forEach(function (p) { near.observe(p); });
    }
    wakes.forEach(function (n) { addEventListener(n, wake, { passive: true }); });
  })();
})();
