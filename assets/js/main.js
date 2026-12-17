/* Jake Sim | Engineering Portfolio
   Motion: GSAP + ScrollTrigger. Smooth scroll: Lenis. Everything degrades to a static page. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = window.gsap, ST = window.ScrollTrigger;
  var canAnimate = !reduce && !!gsap && !!ST;
  window.__motionReady = canAnimate;
  if (!canAnimate) root.classList.remove('motion');

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Year in Roman numerals, as the colophon wants ---------- */
  function roman(n) {
    var map = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']], out = '';
    map.forEach(function (p) { while (n >= p[0]) { out += p[1]; n -= p[0]; } });
    return out;
  }
  $$('[data-roman-year]').forEach(function (el) { el.textContent = roman(new Date().getFullYear()); });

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

  /* ---------- Nav state and depth rule ---------- */
  var gauge = $('.depth-gauge'), needle = $('.depth-gauge .needle'), readout = $('.depth-gauge .readout');
  function render(y) {
    if (nav) nav.classList.toggle('is-scrolled', y > 24);
    if (gauge) {
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var p = Math.min(1, Math.max(0, y / max));
      gauge.classList.toggle('is-visible', y > window.innerHeight * 0.5);
      needle.style.transform = 'translateY(' + (p * gauge.clientHeight).toFixed(1) + 'px)';
      readout.textContent = 'depth ' + Math.round(p * 6000).toLocaleString('en-US') + ' m';
    }
  }
  render(window.scrollY);

  /* ---------- Smooth scroll ---------- */
  if (canAnimate && window.Lenis) {
    var lenis = new window.Lenis({ autoRaf: false, anchors: { offset: -72 }, lerp: 0.11 });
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

  /* Mirror writing: tap to read it on touch screens */
  $$('.mirror').forEach(function (el) {
    el.addEventListener('click', function () { el.style.transform = el.style.transform ? '' : 'none'; });
  });

  if (!canAnimate) return;

  /* ---------- Ink-drawing helper ---------- */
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
      strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut', stagger: 0.01,
      onComplete: function () { list.forEach(function (el) { el.style.strokeDasharray = ''; el.style.strokeDashoffset = ''; }); }
    }, opts || {}));
  }

  /* ---------- Hero: the study inks itself in ---------- */
  var art = $('.hero-art');
  var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.from('.hero h1 .line', { y: '0.35em', duration: 1, stagger: 0.12 })
    .from(['.hero .lead', '.hero-actions', '.hero-sign'], { y: 14, duration: 0.9, stagger: 0.1 }, 0.15);
  if (art) {
    var fills = $$('.hatch, .dot, text, .water', art);
    gsap.set(fills, { opacity: 0 });
    var strokes = $$('path, circle, ellipse, line, rect', art).filter(function (el) {
      return !el.closest('.water') && !el.closest('clipPath') && !el.classList.contains('hatch') && !el.classList.contains('dot');
    });
    var d = draw(strokes, { duration: 1.8, stagger: 0.006 });
    if (d) tl.add(d, 0.1);
    tl.to($$('.water', art), { opacity: 1, duration: 1.6 }, 0.6)
      .to($$('.hatch, .dot', art), { opacity: 1, duration: 1, stagger: 0.02 }, 1.3)
      .to($$('text', art), { opacity: 1, duration: 0.8, stagger: 0.06 }, 1.6);
    gsap.to($('.water', art), { y: 36, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to(art, { y: -40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ---------- Generic reveals ---------- */
  $$('[data-reveal]').forEach(function (el) {
    gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 86%', once: true } });
  });

  /* ---------- Plates: sketches ink themselves in when they come near ---------- */
  $$('.plate').forEach(function (plate) {
    var svg = $('.sketch', plate);
    if (!svg) return;
    var g = $('g.rough', svg) || svg;
    gsap.set(g, { autoAlpha: 0 });
    ST.create({ trigger: svg, start: 'top 82%', once: true, onEnter: function () {
      var strokes = $$('path:not(.hatch):not(.toolpath), circle:not(.dot), rect, line', g);
      var fills = $$('.hatch, .dot, text', g);
      gsap.set(fills, { opacity: 0 });
      draw(strokes, { duration: 1.5, stagger: 0.01 });
      gsap.set(g, { autoAlpha: 1 });
      gsap.to(fills, { opacity: 1, duration: 0.9, stagger: 0.01, delay: 0.8 });
      var path = $('.toolpath', g);
      if (path && prep(path)) {
        gsap.to(path, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: plate, start: 'top 65%', end: 'bottom 35%', scrub: 0.6 } });
      }
    } });
  });

  /* ---------- Method icons draw in ---------- */
  var iconStrokes = $$('.method .icon path, .method .icon circle').map(prep).filter(Boolean);
  if (iconStrokes.length) {
    gsap.to(iconStrokes, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', stagger: 0.05,
      scrollTrigger: { trigger: '.method', start: 'top 72%', once: true },
      onComplete: function () { iconStrokes.forEach(function (el) { el.style.strokeDasharray = ''; el.style.strokeDashoffset = ''; }); } });
  }

  /* ---------- Gentle parallax on plates ---------- */
  if (window.matchMedia('(min-width: 900px)').matches) {
    $$('.plate-frame').forEach(function (el) {
      gsap.fromTo(el, { y: 26 }, { y: -26, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  window.addEventListener('load', function () { ST.refresh(); });
})();
