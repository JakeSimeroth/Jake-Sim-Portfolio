/* Jake Sim | Engineering Portfolio
   Motion: GSAP + ScrollTrigger, smooth scroll: Lenis. Everything degrades to a static page. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = window.gsap, ST = window.ScrollTrigger;
  var canAnimate = !reduce && !!gsap && !!ST;
  window.__motionReady = canAnimate;
  if (!canAnimate) root.classList.remove('motion');

  /* ---------- Small helpers ---------- */
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Mobile nav ---------- */
  var nav = $('.nav'), toggle = $('.nav-toggle'), links = $('#nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Close' : 'Menu';
    });
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) { links.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.textContent = 'Menu'; }
    });
  }

  /* ---------- Active section in nav ---------- */
  var navLinks = $$('.nav-links a[href^="#"]');
  if ('IntersectionObserver' in window && navLinks.length) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && byId[en.target.id]) {
          navLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
          byId[en.target.id].setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Gear train, nav gear, depth gauge ---------- */
  var gears = $$('.gear').map(function (el) { return { el: el, r: parseFloat(el.dataset.ratio), p: parseFloat(el.dataset.phase) }; });
  var logo = $('.brand-gear');
  var gauge = $('.depth-gauge'), needle = $('.depth-gauge .needle'), readout = $('.depth-gauge .readout');
  var spin = { extra: 0 };
  var lastY = -1;

  function render(y) {
    var a = y * 0.09 + spin.extra;
    for (var i = 0; i < gears.length; i++) {
      var g = gears[i];
      g.el.setAttribute('transform', 'rotate(' + (g.p + g.r * a).toFixed(3) + ')');
    }
    if (logo) logo.setAttribute('transform', 'rotate(' + (a * 1.6).toFixed(2) + ' 32 32)');
    if (nav) nav.classList.toggle('is-scrolled', y > 24);
    if (gauge) {
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var p = Math.min(1, Math.max(0, y / max));
      gauge.classList.toggle('is-visible', y > window.innerHeight * 0.5);
      needle.style.transform = 'translateY(' + (p * gauge.clientHeight).toFixed(1) + 'px)';
      readout.textContent = 'Depth ' + String(Math.round(p * 6000)).padStart(4, '0') + ' m';
    }
    lastY = y;
  }
  render(window.scrollY);

  /* ---------- Smooth scroll ---------- */
  var lenis = null;
  if (canAnimate && window.Lenis) {
    lenis = new window.Lenis({ autoRaf: false, anchors: { offset: -72 }, lerp: 0.11 });
    lenis.on('scroll', function (e) { ST.update(); render(e.scroll); });
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  } else {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () { render(window.scrollY); ticking = false; });
    }, { passive: true });
  }
  window.addEventListener('resize', function () { render(window.scrollY); });

  /* ---------- Easter egg: overclock the gear train ---------- */
  var toast = $('.toast'), clicks = [], toastTimer;
  function say(msg) {
    if (!toast) return;
    toast.textContent = msg; toast.classList.add('is-on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.classList.remove('is-on'); }, 3200);
  }
  var hit = $('.gear-hit');
  if (hit) hit.addEventListener('click', function () {
    var now = Date.now();
    clicks = clicks.filter(function (t) { return now - t < 1800; }); clicks.push(now);
    if (clicks.length >= 5) {
      clicks = [];
      say('Gear train overclocked. Warranty void.');
      if (canAnimate) gsap.to(spin, { extra: '+=1440', duration: 2.6, ease: 'power3.inOut', onUpdate: function () { render(lenis ? lenis.scroll : window.scrollY); } });
    }
  });

  if (!canAnimate) return;

  /* ---------- Line drawing helper ---------- */
  function prep(el) {
    var len = 0;
    try { len = el.getTotalLength(); } catch (e) { len = 0; }
    if (!len) return null;
    el.style.strokeDasharray = len + ' ' + len;
    el.style.strokeDashoffset = len;
    return el;
  }
  function draw(els, opts) {
    var list = els.map(prep).filter(Boolean);
    if (!list.length) return null;
    return gsap.to(list, Object.assign({
      strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut', stagger: 0.012,
      onComplete: function () { list.forEach(function (el) { el.style.strokeDasharray = ''; el.style.strokeDashoffset = ''; }); }
    }, opts || {}));
  }

  /* ---------- Hero intro ---------- */
  var hero = $('.hero');
  if (hero) {
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    // Copy stays visible from first paint (good for LCP); it only settles into place.
    tl.from('.hero h1 .line', { y: '0.35em', duration: 1, stagger: 0.12 })
      .from(['.hero .lead', '.hero-actions'], { y: 14, duration: 0.9, stagger: 0.1 }, 0.15);
    var fig = $('.hero-figure');
    if (fig) {
      gsap.set($$('.label, .dim-arrow, .pitch, .center', fig), { opacity: 0 });
      var d = draw($$('.ink, .construct, .dim', fig), { duration: 1.6, stagger: 0.006 });
      if (d) tl.add(d, 0.1);
      tl.to($$('.pitch, .center', fig), { opacity: 1, duration: 1 }, 1.2)
        .to($$('.label, .dim-arrow', fig), { opacity: 1, duration: 0.8, stagger: 0.08 }, 1.6)
        .from('.hero-figure figcaption', { opacity: 0, duration: 0.8 }, 1.8);
    }
  }

  /* ---------- Generic reveals ---------- */
  $$('[data-reveal]').forEach(function (el) {
    gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
  });

  /* ---------- Plates: ink sketches draw themselves ----------
     Measuring hundreds of paths is deferred until a sketch is about to scroll into view. */
  $$('.plate').forEach(function (plate) {
    var svg = $('.sketch', plate);
    if (!svg) return;
    var art = $('g.rough', svg) || svg;
    gsap.set(art, { autoAlpha: 0 });
    ScrollTriggerOnce(svg, 'top 82%', function () {
      var strokes = $$('path:not(.hatch):not(.toolpath), circle:not(.dot), rect, line', art);
      var fills = $$('.hatch, .dot, text', art);
      gsap.set(fills, { opacity: 0 });
      var d = draw(strokes, { duration: 1.5, stagger: 0.01 });
      gsap.set(art, { autoAlpha: 1 });
      gsap.to(fills, { opacity: 1, duration: 0.9, stagger: 0.01, delay: 0.8 });
      var path = $('.toolpath', art);
      if (path && prep(path)) {
        gsap.to(path, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: plate, start: 'top 65%', end: 'bottom 35%', scrub: 0.6 } });
      }
      return d;
    });
  });
  function ScrollTriggerOnce(trigger, start, fn) {
    ST.create({ trigger: trigger, start: start, once: true, onEnter: fn });
  }

  /* ---------- Method loop ---------- */
  var link = $$('.method-link path');
  if (link.length) {
    gsap.fromTo(link, { opacity: 0 }, { opacity: 0.8, duration: 1, stagger: 0.4, scrollTrigger: { trigger: '.method', start: 'top 70%', once: true } });
  }

  /* ---------- Gentle parallax on plate frames ---------- */
  if (window.matchMedia('(min-width: 900px)').matches) {
    $$('.plate-frame').forEach(function (el, i) {
      gsap.fromTo(el, { y: 30 }, { y: -30, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  window.addEventListener('load', function () { ST.refresh(); });
})();
