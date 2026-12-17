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

  /* ---------- Hero: the drawing inks itself in, then the arm goes to work ---------- */
  var art = $('.hero-art');
  var tending = art ? makeTending(art) : null;
  if (tending) tending.reset();
  var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.from('.hero h1 .line', { y: '0.35em', duration: 1, stagger: 0.12 })
    .from(['.hero .lead', '.hero-actions', '.hero-sign'], { y: 14, duration: 0.9, stagger: 0.1 }, 0.15);
  if (art) {
    var arm = $('#arm', art);
    gsap.set($$('.hatch, .dot, text', art), { opacity: 0 });
    gsap.set(arm, { opacity: 0 });
    // Ink in the main outlines only; fine hatching and thin lines fade in (cheaper on slow phones).
    var keep = function (el) {
      return !el.closest('#arm') && !el.closest('#part-free') && !el.closest('#chips') && !el.closest('clipPath') && el.style.display !== 'none';
    };
    var strokes = $$('.sk:not(.faint), .chalk:not(.ghost)', art).filter(keep);
    var soft = $$('.sk-thin, .ghost, .hatch, .dot, text', art).filter(keep);
    soft.forEach(function (el) { el.__o = parseFloat(getComputedStyle(el).opacity) || 1; });
    gsap.set(soft, { opacity: 0 });
    var d = draw(strokes, { duration: 1.5, stagger: 0.006 });
    if (d) tl.add(d, 0.1);
    tl.to(soft, { opacity: function (i, el) { return el.__o; }, duration: 0.8, clearProps: 'opacity' }, 1.0)
      .to([arm, '#part-free'], { opacity: 1, duration: 0.8 }, 1.3)
      .add(function () {
        if (!tending) return;
        var go = function () { tending.start(); };
        if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 300);
      }, 2.1);
    gsap.to(art, { y: -30, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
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

  /* ---------- The machine-tending cycle ----------
     A planar inverse-kinematics solve poses the arm each frame:
     open the door, load stock, close up, cut, open, unload, close. */
  function makeTending(svg) {
    var q = function (id) { return svg.querySelector('#' + id); };
    var E = { sh: q('arm-shoulder'), el: q('arm-elbow'), wr: q('arm-wrist'), fa: q('finger-a'), fb: q('finger-b'),
      door: q('door'), jaw: q('jaw'), sp: q('spindle'), flutes: q('flutes'), chips: q('chips'), pf: q('part-free'), pv: q('part-vise'),
      scan: q('scan'), air: q('air'), ok: q('ok-mark') };
    var specks = Array.prototype.slice.call(svg.querySelectorAll('#debris .debris')).map(function (el) { return { el: el, x: +el.getAttribute('data-x'), on: null }; });
    var airLines = E.air ? Array.prototype.slice.call(E.air.querySelectorAll('.air')) : [];
    if (!E.sh || !E.el || !E.wr) return null;
    var SX = 150, SY = 385, L1 = 185, L2 = 175, L3 = 40, R2D = 180 / Math.PI;
    var P = {
      home: { x: 300, y: 215, p: 70 }, hApp: { x: 415, y: 366, p: 0 }, h: { x: 475, y: 366, p: 0 },
      hUp: { x: 475, y: 216, p: 0 }, hUpApp: { x: 415, y: 216, p: 0 },
      stockUp: { x: 215, y: 330, p: 90 }, stock: { x: 215, y: 414, p: 90 },
      mid: { x: 330, y: 290, p: 90 }, viseUp: { x: 470, y: 288, p: 90 }, vise: { x: 470, y: 324, p: 90 },
      finUp: { x: 277, y: 330, p: 90 }, fin: { x: 277, y: 414, p: 90 },
      exA: { x: 382, y: 280, p: 58 }, exB: { x: 465, y: 282, p: 66 },
      chkA: { x: 412, y: 268, p: 38 }, chkB: { x: 418, y: 262, p: 54 }
    };
    var START = { x: 300, y: 215, p: 70, g: 19, door: 0, jaw: 0, sp: 256, spx: 0, pfo: 1, scan: 0, air: 0, debris: 4, cleaned: 0, ok: 0 };
    var st = Object.assign({}, START), part = 'stock', cut = false, spin = false, lastCut = null;
    var stepEl = document.querySelector('.hero-figure .step');
    var btn = document.querySelector('.anim-toggle');
    var steps = ['Opening the door', 'Examining and cleaning the work area', 'Loading the stock', 'Examining the secured stock', 'Closing up',
                 'Cutting the part', 'Opening the door', 'Unloading the part', 'Examining and cleaning the work area', 'Closing up'];
    var numerals = ['i.', 'ii.', 'iii.', 'iv.', 'v.', 'vi.', 'vii.', 'viii.', 'ix.', 'x.'];

    function setCut(g, on) {
      g.querySelector('.part-raw').style.display = on ? 'none' : '';
      g.querySelector('.part-cut').style.display = on ? '' : 'none';
    }
    function pose() {
      var p = st.p / R2D;
      var wx = st.x - L3 * Math.cos(p) - SX, wy = st.y - L3 * Math.sin(p) - SY;
      var d = Math.max(Math.abs(L1 - L2) + 1, Math.min(L1 + L2 - 0.5, Math.hypot(wx, wy)));
      var t2 = Math.acos(Math.max(-1, Math.min(1, (d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2))));
      var t1 = Math.atan2(wy, wx) - Math.atan2(L2 * Math.sin(t2), L1 + L2 * Math.cos(t2));
      var t3 = p - t1 - t2;
      E.sh.setAttribute('transform', 'translate(' + SX + ' ' + SY + ') rotate(' + (t1 * R2D).toFixed(2) + ')');
      E.el.setAttribute('transform', 'translate(' + L1 + ' 0) rotate(' + (t2 * R2D).toFixed(2) + ')');
      E.wr.setAttribute('transform', 'translate(' + L2 + ' 0) rotate(' + (t3 * R2D).toFixed(2) + ')');
    }
    function render() {
      pose();
      E.fa.setAttribute('y', (-st.g - 4).toFixed(2));
      E.fb.setAttribute('y', st.g.toFixed(2));
      E.door.setAttribute('transform', 'translate(0 ' + st.door.toFixed(2) + ')');
      E.jaw.setAttribute('transform', 'translate(' + st.jaw.toFixed(2) + ' 0)');
      E.sp.setAttribute('transform', 'translate(' + st.spx.toFixed(2) + ' ' + st.sp.toFixed(2) + ')');
      E.pv.style.display = part === 'vise' ? '' : 'none';
      E.pf.style.display = part === 'vise' ? 'none' : '';
      E.pf.style.opacity = st.pfo;
      var t = part === 'grip' ? 'translate(' + st.x.toFixed(2) + ' ' + st.y.toFixed(2) + ') rotate(' + (st.p - 90).toFixed(2) + ')'
            : part === 'fin' ? 'translate(277 414)' : 'translate(215 414)';
      E.pf.setAttribute('transform', t);
      if (cut !== lastCut) { setCut(E.pf, cut); setCut(E.pv, cut); lastCut = cut; }
      if (E.scan) E.scan.style.opacity = st.scan;
      if (E.air) E.air.style.opacity = st.air;
      if (E.ok) E.ok.style.opacity = st.ok;
      for (var k = 0; k < specks.length; k++) {
        var on = k < Math.round(st.debris) && specks[k].x > st.cleaned;
        if (on !== specks[k].on) { specks[k].el.style.display = on ? '' : 'none'; specks[k].on = on; }
      }
    }

    /* chips */
    var NS = 'http://www.w3.org/2000/svg', pool = [], flute = 0;
    for (var i = 0; i < 16; i++) {
      var c = document.createElementNS(NS, 'path');
      c.setAttribute('class', 'chalk chip'); c.style.display = 'none'; E.chips.appendChild(c);
      pool.push({ el: c, life: 0, x: 0, y: 0, vx: 0, vy: 0 });
    }
    function spawn(x, y, vx, vy, life) {
      for (var k = 0; k < pool.length; k++) if (pool[k].life <= 0) {
        var c = pool[k];
        c.x = x; c.y = y; c.vx = vx; c.vy = vy; c.life = life; c.el.style.display = ''; return;
      }
    }
    var airPhase = 0;
    function frame() {
      if (st.air > 0.5) {
        airPhase = (airPhase - 1.8) % 22;
        for (var a = 0; a < airLines.length; a++) airLines[a].style.strokeDashoffset = airPhase;
        if (Math.random() < 0.45) {
          var pr = st.p / R2D, ex = st.x + 95 * Math.cos(pr), ey = st.y + 95 * Math.sin(pr);
          spawn(ex + Math.random() * 10, ey - Math.random() * 6, 1.6 + Math.random() * 2.4, -(Math.random() * 1.6 + 0.4), 22 + Math.random() * 14);
        }
      }
      if (spin) {
        flute = (flute + 1.6) % 10;
        E.flutes.setAttribute('transform', 'translate(0 ' + flute.toFixed(1) + ')');
        if (st.sp > 314 && Math.random() < 0.7) {
          for (var k = 0; k < pool.length; k++) if (pool[k].life <= 0) {
            var c = pool[k];
            c.x = 470 + st.spx + (Math.random() * 10 - 5); c.y = 313;
            c.vx = (Math.random() * 2 - 1) * 2.6; c.vy = -(Math.random() * 2.2 + 0.6); c.life = 26 + Math.random() * 16;
            c.el.style.display = ''; break;
          }
        }
      }
      for (var j = 0; j < pool.length; j++) {
        var p = pool[j];
        if (p.life > 0) {
          p.vy += 0.16; p.x += p.vx; p.y += p.vy; p.life--;
          p.el.setAttribute('d', 'M' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' l' + (p.vx * 1.4).toFixed(1) + ' ' + (p.vy * 1.4).toFixed(1));
          if (p.life <= 0) p.el.style.display = 'none';
        }
      }
    }

    /* the cycle */
    var cyc = gsap.timeline({ repeat: -1, paused: true, defaults: { ease: 'power2.inOut' }, onUpdate: render });
    cyc.timeScale(1.15);
    function step(n) { cyc.call(function () { if (stepEl) stepEl.innerHTML = '<em>' + numerals[n] + '</em> ' + steps[n] + '.'; }); }
    function move(pt, dur, ease) { cyc.to(st, { x: pt.x, y: pt.y, p: pt.p, duration: dur, ease: ease || 'power2.inOut' }); }
    function grip(v, dur) { cyc.to(st, { g: v, duration: dur || 0.25, ease: 'power1.inOut' }); }
    function set(fn) { cyc.call(fn); }
    function dwell() { cyc.to({}, { duration: 1.15 }); }   /* one real second at the cycle's 1.15x pace */
    function inspectAndClean() {
      move(P.exA, 1.0);
      cyc.to(st, { scan: 1, duration: 0.3 });
      move(P.exB, 1.5, 'sine.inOut');
      move(P.exA, 1.2, 'sine.inOut');
      cyc.to(st, { scan: 0, duration: 0.3 });
      set(function () { st.cleaned = 390; });
      cyc.to(st, { air: 1, duration: 0.2 });
      cyc.to(st, { x: P.exB.x, y: P.exB.y, p: P.exB.p, cleaned: 512, duration: 1.8, ease: 'sine.inOut' });
      cyc.to(st, { air: 0, duration: 0.25 });
    }
    function inspectStock() {
      move(P.chkA, 0.9);
      cyc.to(st, { scan: 1, duration: 0.3 });
      move(P.chkB, 1.1, 'sine.inOut');
      move(P.chkA, 1.1, 'sine.inOut');
      cyc.to(st, { scan: 0, ok: 1, duration: 0.35 });
    }
    function openDoor() {
      move(P.hApp, 1.0); move(P.h, 0.45); grip(4);
      cyc.to(st, { y: P.hUp.y, door: -150, duration: 1.2 });
      grip(19); move(P.hUpApp, 0.4);
    }
    function closeDoor() {
      move(P.hUpApp, 0.8); move(P.hUp, 0.4); grip(4);
      cyc.to(st, { y: P.h.y, door: 0, duration: 1.1 });
      grip(19); move(P.hApp, 0.4); move(P.home, 0.9);
    }
    dwell(); step(0); openDoor();
    dwell(); step(1); inspectAndClean();
    dwell(); step(2);
    move(P.stockUp, 1.0); move(P.stock, 0.5); grip(17);
    set(function () { part = 'grip'; });
    move(P.stockUp, 0.5); move(P.mid, 0.6); move(P.viseUp, 0.7); move(P.vise, 0.45);
    set(function () { part = 'vise'; });
    cyc.to(st, { jaw: -17, duration: 0.4 }); grip(19);
    move(P.viseUp, 0.35);
    dwell(); step(3); inspectStock();
    dwell(); step(4); cyc.to(st, { ok: 0, duration: 0.3 }); closeDoor();
    dwell(); step(5);
    set(function () { spin = true; st.cleaned = 0; });
    cyc.to(st, { sp: 320, duration: 0.8 });
    set(function () { cut = true; });
    cyc.to(st, { spx: -10, duration: 0.5, ease: 'sine.inOut' }).to(st, { spx: 10, duration: 1.0, ease: 'sine.inOut' }).to(st, { spx: 0, duration: 0.5, ease: 'sine.inOut' });
    cyc.to(st, { debris: 14, duration: 2.0, ease: 'none' }, '-=2.0');
    cyc.to(st, { sp: 256, duration: 0.7 });
    set(function () { spin = false; });
    dwell(); step(6); openDoor();
    dwell(); step(7);
    move(P.viseUp, 1.0); move(P.vise, 0.45); grip(17);
    cyc.to(st, { jaw: 0, duration: 0.4 });
    set(function () { part = 'grip'; });
    move(P.viseUp, 0.4); move(P.mid, 0.6); move(P.finUp, 0.6); move(P.fin, 0.5); grip(19);
    set(function () { part = 'fin'; });
    move(P.finUp, 0.4);
    dwell(); step(8); inspectAndClean();
    dwell(); step(9); closeDoor();
    cyc.to(st, { pfo: 0, duration: 0.5 });
    set(function () { part = 'stock'; cut = false; st.debris = 4; st.cleaned = 0; });
    cyc.to(st, { pfo: 1, duration: 0.6 });

    var userPaused = false, visible = true, started = false;
    function sync() {
      var run = started && !userPaused && visible;
      if (run) cyc.play(); else cyc.pause();
    }
    gsap.ticker.add(function () { if (started && !cyc.paused()) frame(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; sync(); }, { threshold: 0.05 }).observe(svg);
    }
    document.addEventListener('visibilitychange', function () { visible = !document.hidden; sync(); });
    if (btn) {
      btn.addEventListener('click', function () {
        userPaused = !userPaused;
        btn.textContent = userPaused ? 'Play' : 'Pause';
        btn.setAttribute('aria-pressed', String(userPaused));
        sync();
      });
    }
    return {
      reset: function () { Object.assign(st, START); part = 'stock'; cut = false; spin = false; render(); },
      start: function () { started = true; if (btn) btn.classList.add('is-ready'); sync(); }
    };
  }
})();
