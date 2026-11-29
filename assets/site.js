/* AENEAS — site motion and interaction */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var G = window.gsap, ST = window.ScrollTrigger;
  var hasG = !!(G && ST);
  if (hasG) { G.registerPlugin(ST); if (window.Flip) G.registerPlugin(window.Flip); ST.config({ ignoreMobileResize: true }); }
  /* scroll-linked drift only where Lenis drives the scroll; on touch screens the page scrolls on its own
     thread and layers moved by JS lag a frame behind, which reads as jitter */
  var drift = fine;
  var store = {
    get: function (k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) {} }
  };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- smooth scroll ---------- */
  var lenis = null;
  if (!reduce && fine && window.Lenis && hasG) {
    try {
      lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
      lenis.on('scroll', ST.update);
      G.ticker.add(function (t) { lenis.raf(t * 1000); });
      G.ticker.lagSmoothing(0);
    } catch (e) { lenis = null; }
  }

  /* ---------- always open a new page at the top (also inside an embedding frame) ---------- */
  (function () {
    var nav = (window.performance && performance.getEntriesByType) ? performance.getEntriesByType('navigation')[0] : null;
    if ((nav && nav.type === 'back_forward') || location.hash) return;
    var toTop = function () {
      window.scrollTo(0, 0);
      if (lenis) lenis.scrollTo(0, { immediate: true });
      if (window.self !== window.top) { try { document.documentElement.scrollIntoView({ block: 'start' }); } catch (e) {} }
    };
    toTop();
    window.addEventListener('load', toTop);
  })();

  /* ---------- header ---------- */
  var hdr = $('.hdr');
  var prog = $('.hdr .prog');
  var darkHero = !!$('[data-dark-hero]');
  var lastY = window.scrollY;
  function onScroll() {
    var y = window.scrollY;
    if (hdr) {
      var solid = y > 60 || !darkHero;
      hdr.classList.toggle('solid', solid);
      hdr.classList.toggle('over-dark', !solid && darkHero);
      var down = y > lastY && y > 320;
      if (!document.body.classList.contains('menu-open')) hdr.classList.toggle('hide', down);
    }
    if (prog) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    }
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  var mbtn = $('.menu-btn');
  if (mbtn) {
    mbtn.addEventListener('click', function () {
      var open = document.body.classList.toggle('menu-open');
      mbtn.setAttribute('aria-expanded', String(open));
      $('.mmenu').setAttribute('aria-hidden', String(!open));
      if (lenis) open ? lenis.stop() : lenis.start();
      if (open && hasG && !reduce) {
        G.fromTo('.mmenu li a', { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.05, delay: 0.2 });
        G.fromTo('.mmenu .mfoot', { opacity: 0 }, { opacity: 1, duration: 0.8, delay: 0.5 });
      }
    });
    document.addEventListener('keydown', function (e) {
      if (!document.body.classList.contains('menu-open')) return;
      if (e.key === 'Escape') { mbtn.click(); mbtn.focus(); return; }
      if (e.key === 'Tab') {
        var f = [mbtn].concat($$('.mmenu a'));
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  /* ---------- page curtain ---------- */
  function isInternal(a) {
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return false;
    var href = a.getAttribute('href') || '';
    if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|https?:|javascript:)/i.test(href)) return false;
    return true;
  }
  if (hasG && !reduce) {
    if (store.get('aeneas-nav') === '1') {
      store.set('aeneas-nav', '0');
      var c = document.createElement('div'); c.className = 'curtain'; document.body.appendChild(c);
      G.to(c, { yPercent: -100, duration: 0.65, ease: 'expo.inOut', delay: 0, onComplete: function () { c.remove(); } });
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a');
      if (e.defaultPrevented || !isInternal(a) || a.hasAttribute('data-lb') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      var href = a.href;
      store.set('aeneas-nav', '1');
      var c = document.createElement('div'); c.className = 'curtain'; document.body.appendChild(c);
      G.fromTo(c, { yPercent: 100 }, { yPercent: 0, duration: 0.45, ease: 'expo.inOut', onComplete: function () { window.location.href = href; } });
      setTimeout(function () { window.location.href = href; }, 1000);
    });
    window.addEventListener('pageshow', function (e) { if (e.persisted) $$('.curtain').forEach(function (c) { c.remove(); }); });
  }

  /* ---------- intro (first visit, home only) ---------- */
  var heroLines = $$('.hero h1 .line-mask > span, .hero2 h1 .line-mask > span');
  function heroIn(delay) {
    if (!hasG || reduce) return;
    G.fromTo(heroLines, { yPercent: 105 }, { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.12, delay: delay });
    G.fromTo('.hero .hero-row, .hero2 .h-bot', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', delay: delay + 0.6 });
    G.fromTo('.hero2 .eyebrow', { opacity: 0 }, { opacity: 1, duration: 1, delay: delay });
    G.fromTo('.hero2 .arch > *', { opacity: 0 }, { opacity: 1, duration: 1.8, ease: 'power2.out', delay: delay + 0.2 });
    G.fromTo('.hero2 .pillar', { strokeDashoffset: 1, fillOpacity: 0 }, { strokeDashoffset: 0, duration: 2.6, ease: 'power2.inOut', stagger: 0.12, delay: delay + 0.1 });
    G.to('.hero2 .pillar', { fillOpacity: 1, duration: 1.4, delay: delay + 1.6 });
  }
  var heroEl = $('.hero, .hero2');
  if (heroEl && hasG && !reduce && store.get('aeneas-intro') !== '1' && heroEl.getAttribute('data-logo')) {
    store.set('aeneas-intro', '1');
    var it = document.createElement('div');
    it.className = 'intro';
    it.innerHTML = '<div class="mark"><img alt="" src="' + heroEl.getAttribute('data-logo') + '"></div><div class="bar"><i></i></div>';
    document.body.appendChild(it);
    if (lenis) lenis.stop();
    var tl = G.timeline({ onComplete: function () { it.remove(); if (lenis) lenis.start(); } });
    tl.fromTo(it.querySelector('.mark'), { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 1.1, ease: 'power2.out' })
      .to(it.querySelector('.bar i'), { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, 0.1)
      .to(it.querySelector('.mark'), { opacity: 0, y: -20, duration: 0.6, ease: 'power2.in' }, '+=0.15')
      .to(it, { yPercent: -100, duration: 1, ease: 'expo.inOut' }, '-=0.2')
      .add(function () { heroIn(0); }, '-=0.55');
  } else if (heroEl) {
    heroIn(0.15);
  } else if (hasG && !reduce) {
    G.fromTo('.phero h1 .line-mask > span, .tphero h1 .line-mask > span', { yPercent: 105 }, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.1, delay: 0.25 });
  }

  /* ---------- hero slideshow ---------- */
  var slides = $$('.hero .slide');
  if (slides.length > 1) {
    var dots = $$('.hero .dots button');
    var cnt = $('.hero .count b');
    var place = $('.hero .place');
    var idx = 0, timer = null;
    var show = function (n) {
      slides[idx].classList.remove('on'); if (dots[idx]) dots[idx].classList.remove('on');
      idx = (n + slides.length) % slides.length;
      slides[idx].classList.add('on'); if (dots[idx]) { void dots[idx].offsetWidth; dots[idx].classList.add('on'); }
      if (cnt) cnt.textContent = '0' + (idx + 1);
      if (place) place.textContent = slides[idx].getAttribute('data-place') || '';
    };
    var play = function () { clearInterval(timer); if (!reduce) timer = setInterval(function () { show(idx + 1); }, 7000); };
    dots.forEach(function (d, i) { d.addEventListener('click', function () { show(i); play(); }); });
    if (dots[0]) dots[0].classList.add('on');
    play();
  }

  if (!hasG) return finishNoGsap();

  var mm = G.matchMedia();

  /* ---------- portico hero: arch opens to full bleed ---------- */
  var h2 = $('.hero2');
  if (h2 && !reduce) {
    mm.add('(min-width: 0px)', function () {
      var narrow = window.innerWidth < 900;
      var tl = G.timeline({ scrollTrigger: { trigger: h2, start: 'top top', end: 'bottom bottom', scrub: 0.7 } });
      tl.fromTo('.hero2 .arch', { clipPath: narrow ? 'inset(50% 15% 0% 15% round 35vw 35vw 0vw 0vw)' : 'inset(42% 35% 0% 35% round 15vw 15vw 0vw 0vw)' }, { clipPath: 'inset(0% 0% 0% 0% round 0vw 0vw 0vw 0vw)', ease: 'power2.inOut', duration: 1 }, 0)
        .to('.hero2 .h-top', { yPercent: -35, opacity: 0, ease: 'power1.in', duration: 0.55 }, 0)
        .to('.hero2 .pillar.l', { xPercent: -180, opacity: 0, ease: 'power2.in', duration: 0.6 }, 0)
        .to('.hero2 .pillar.r', { xPercent: 180, opacity: 0, ease: 'power2.in', duration: 0.6 }, 0)
        .to('.hero2 .h-bot', { opacity: 0, duration: 0.12 }, 0)
        .fromTo('.hero2 .h-end', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.25 }, 0.75);
    });
  }

  /* ---------- CTA pillars draw on scroll ---------- */
  $$('[data-cta] .pillar').forEach(function (pl) {
    if (reduce) return;
    G.fromTo(pl, { strokeDashoffset: 1, fillOpacity: 0 }, { strokeDashoffset: 0, fillOpacity: 1, ease: 'none', scrollTrigger: { trigger: pl.parentElement, start: 'top 85%', end: 'center 55%', scrub: true } });
  });

  /* ---------- parallax images ---------- */
  if (!reduce && drift) {
    $$('[data-parallax]').forEach(function (el) {
      var amt = parseFloat(el.getAttribute('data-parallax')) || 10;
      G.fromTo(el, { yPercent: -amt }, { yPercent: amt, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    $$('.hero .slides').forEach(function (el) {
      G.to(el, { yPercent: 18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    });
    $$('.hero .hero-in').forEach(function (el) {
      G.to(el, { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    });
    /* image scale settle on scroll (content stays visible) */
    $$('[data-zoom] img').forEach(function (img) {
      G.fromTo(img, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'center center', scrub: true } });
    });
    /* clip widen: image grows from inset to full bleed */
    $$('[data-widen]').forEach(function (el) {
      G.fromTo(el, { clipPath: 'inset(0% 7% 0% 7%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 25%', scrub: true } });
    });
    /* gentle drift for text blocks */
    $$('[data-drift]').forEach(function (el) {
      var d = parseFloat(el.getAttribute('data-drift')) || 40;
      G.fromTo(el, { y: d }, { y: -d * 0.25, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  /* ---------- statement word highlight ---------- */
  $$('.st-text').forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(function (w) { return '<span class="w" aria-hidden="true">' + w + '</span>'; }).join(' ');
    if (reduce) return;
    G.fromTo(el.querySelectorAll('.w'), { opacity: 0.18 }, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: true } });
  });

  /* ---------- horizontal services ---------- */
  var hsTrack = $('.hs-track');
  if (hsTrack) {
    mm.add('(min-width: 900px)', function () {
      if (reduce) return;
      var dist = function () { return Math.max(0, hsTrack.scrollWidth - window.innerWidth); };
      var tw = G.to(hsTrack, { x: function () { return -dist(); }, ease: 'none', scrollTrigger: { trigger: '.hs-pin', pin: true, start: 'top top', end: function () { return '+=' + dist(); }, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 } });
      var bar = $('.hs-bar i');
      if (bar) G.fromTo(bar, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.hs-pin', start: 'top top', end: function () { return '+=' + dist(); }, scrub: true, invalidateOnRefresh: true } });
      $$('.hs-card .im img').forEach(function (img) {
        G.fromTo(img, { xPercent: 6 }, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: img.closest('.hs-card'), containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
      });
    });
  }

  /* ---------- process line ---------- */
  $$('.p-line i').forEach(function (l) {
    if (reduce) { l.style.transform = 'scaleY(1)'; return; }
    G.fromTo(l, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: l.closest('.p-list'), start: 'top 70%', end: 'bottom 60%', scrub: true } });
  });

  /* ---------- works: staggered drift on desktop ---------- */
  mm.add('(min-width: 900px)', function () {
    if (reduce || !drift) return;
    $$('.works .work').forEach(function (w, i) {
      G.fromTo(w, { y: 60 + (i % 2) * 50 }, { y: -(20 + (i % 2) * 30), ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });

  /* ---------- cta ghost logo ---------- */
  $$('.cta-big .ghost').forEach(function (g) {
    if (reduce || !drift) return;
    G.fromTo(g, { yPercent: 20, rotate: -2 }, { yPercent: -10, rotate: 0, ease: 'none', scrollTrigger: { trigger: g.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- sections ease in as they arrive (once) ---------- */
  if (!reduce) {
    var rv = $$('main section:not(.hero2):not(.hero):not(.phero):not(.tphero):not(.bhero):not(.q2hero) :is(.eyebrow, .h2, h2, .lead)')
      .filter(function (el) { return !el.closest('[data-drift], .hs-pin, .qform, .statement, .line-mask'); });
    G.set(rv, { opacity: 0, y: 26 });
    ST.batch(rv, { start: 'top 92%', once: true, onEnter: function (els) {
      G.to(els, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.08, overwrite: true, clearProps: 'transform' });
    } });
  }

  finishCommon();
  window.addEventListener('load', function () { ST.refresh(); });

  function finishNoGsap() { finishCommon(); }

  function finishCommon() {
    /* ---------- before / after ---------- */
    $$('.ba').forEach(function (ba) {
      var input = ba.querySelector('input');
      var set = function (v) { ba.style.setProperty('--pos', v + '%'); };
      if (input) {
        input.addEventListener('input', function () { set(input.value); });
        set(input.value);
      }
      if (hasG && !reduce && 'IntersectionObserver' in window) {
        var io = new IntersectionObserver(function (es) {
          es.forEach(function (en) {
            if (!en.isIntersecting) return;
            io.disconnect();
            var o = { v: 50 };
            G.timeline().to(o, { v: 28, duration: 1.1, ease: 'power2.inOut', onUpdate: function () { set(o.v); input.value = o.v; } })
              .to(o, { v: 50, duration: 1.2, ease: 'power2.inOut', onUpdate: function () { set(o.v); input.value = o.v; } });
          });
        }, { threshold: 0.5 });
        io.observe(ba);
      }
    });

    /* ---------- FAQ accordion ---------- */
    $$('.faq details').forEach(function (d) {
      var s = d.querySelector('summary'), a = d.querySelector('.ans');
      if (!s || !a || !hasG || reduce) return;
      s.addEventListener('click', function (e) {
        e.preventDefault();
        if (d.open) {
          G.to(a, { height: 0, duration: 0.55, ease: 'power3.inOut', onComplete: function () { d.open = false; a.style.height = ''; if (ST) ST.refresh(); } });
        } else {
          d.open = true;
          G.fromTo(a, { height: 0 }, { height: a.scrollHeight, duration: 0.7, ease: 'power3.out', onComplete: function () { a.style.height = ''; if (ST) ST.refresh(); } });
        }
      });
    });

    /* ---------- project filters ---------- */
    var pg = $('.pgrid');
    if (pg) {
      var btns = $$('.filters button');
      var apply = function (cat) {
        var items = $$('.work', pg);
        var state = (hasG && window.Flip && !reduce) ? window.Flip.getState(items) : null;
        items.forEach(function (it) {
          var c = (it.getAttribute('data-cats') || '').split(' ');
          it.classList.toggle('is-out', cat !== 'all' && c.indexOf(cat) < 0);
        });
        pg.classList.toggle('filtered', cat !== 'all');
        if (state) {
          window.Flip.from(state, { duration: 0.8, ease: 'power3.inOut', scale: true, absolute: true, stagger: 0.03,
            onEnter: function (els) { return G.fromTo(els, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.7 }); },
            onLeave: function (els) { return G.to(els, { opacity: 0, scale: 0.92, duration: 0.45 }); },
            onComplete: function () { ST.refresh(); } });
        } else if (ST) { ST.refresh(); }
      };
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          apply(b.getAttribute('data-f'));
          try { history.replaceState(null, '', b.getAttribute('data-f') === 'all' ? location.pathname : '#' + b.getAttribute('data-f')); } catch (e) {}
        });
      });
      var h = (location.hash || '').slice(1);
      var start = btns.filter(function (b) { return b.getAttribute('data-f') === h; })[0];
      if (start) start.click();
    }

    /* ---------- services list hover image ---------- */
    var rows = $$('.srow[data-img]');
    if (rows.length && fine) {
      var hi = document.createElement('div'); hi.className = 'hover-img'; hi.setAttribute('aria-hidden', 'true');
      document.body.appendChild(hi);
      var imgs = {};
      rows.forEach(function (r) {
        var src = r.getAttribute('data-img');
        var im = document.createElement('img'); im.src = src; im.alt = ''; im.style.opacity = 0; hi.appendChild(im); imgs[src] = im;
        r.addEventListener('mouseenter', function () {
          Object.keys(imgs).forEach(function (k) { imgs[k].style.opacity = k === src ? 1 : 0; });
          hi.classList.add('on');
        });
        r.addEventListener('mouseleave', function () { hi.classList.remove('on'); });
      });
      var hx = 0, hy = 0, cx = 0, cy = 0, running = false;
      var loop = function () {
        cx += (hx - cx) * 0.12; cy += (hy - cy) * 0.12;
        hi.style.translate = cx + 'px ' + cy + 'px';
        if (Math.abs(hx - cx) + Math.abs(hy - cy) > 0.3) requestAnimationFrame(loop); else running = false;
      };
      window.addEventListener('mousemove', function (e) { hx = e.clientX + 160; hy = e.clientY; if (!running) { running = true; requestAnimationFrame(loop); } });
    }

    /* ---------- cursor ---------- */
    if (fine && !reduce) {
      var cur = document.createElement('div'); cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true'); cur.innerHTML = '<span></span>';
      document.body.appendChild(cur);
      var lbl = cur.querySelector('span');
      var mx = -100, my = -100, px = -100, py = -100;
      window.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; cur.classList.add('on'); });
      document.addEventListener('mouseleave', function () { cur.classList.remove('on'); });
      (function loop() { px += (mx - px) * 0.2; py += (my - py) * 0.2; cur.style.transform = 'translate(' + px + 'px,' + py + 'px)'; requestAnimationFrame(loop); })();
      document.addEventListener('mouseover', function (e) {
        var t = e.target.closest && e.target.closest('[data-cursor]');
        if (t) { lbl.textContent = t.getAttribute('data-cursor'); cur.classList.add('big'); } else { cur.classList.remove('big'); }
      });
    }

    /* ---------- lightbox ---------- */
    var gl = $$('[data-lb]');
    if (gl.length) {
      var list = gl.map(function (a) { return { src: a.getAttribute('href'), alt: (a.querySelector('img') || {}).alt || '' }; });
      var lb = null, li = 0, lim = null, lct = null, lastFocus = null;
      var render = function () { lim.src = list[li].src; lim.alt = list[li].alt; lct.textContent = (li + 1) + ' / ' + list.length; };
      var close = function () { if (!lb) return; lb.classList.remove('on'); var l = lb; lb = null; setTimeout(function () { l.remove(); }, 450); if (lenis) lenis.start(); if (lastFocus) lastFocus.focus(); };
      var open = function (i) {
        li = i; lastFocus = document.activeElement;
        lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Project photographs');
        lb.innerHTML = '<img alt=""><button class="x" type="button">Close ✕</button><button class="pv" type="button" aria-label="Previous">←</button><button class="nx" type="button" aria-label="Next">→</button><div class="ct"></div>';
        document.body.appendChild(lb);
        lim = lb.querySelector('img'); lct = lb.querySelector('.ct');
        render();
        requestAnimationFrame(function () { lb.classList.add('on'); });
        lb.querySelector('.x').addEventListener('click', close);
        lb.querySelector('.pv').addEventListener('click', function () { li = (li - 1 + list.length) % list.length; render(); });
        lb.querySelector('.nx').addEventListener('click', function () { li = (li + 1) % list.length; render(); });
        lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
        lb.querySelector('.x').focus();
        if (lenis) lenis.stop();
      };
      gl.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); open(i); }); });
      document.addEventListener('keydown', function (e) {
        if (!lb) return;
        if (e.key === 'Escape') close();
        if (e.key === 'ArrowRight') { li = (li + 1) % list.length; render(); }
        if (e.key === 'ArrowLeft') { li = (li - 1 + list.length) % list.length; render(); }
      });
    }

    /* ---------- form checks: name, email, and a UK phone number if one is given ---------- */
    function checkForm(form) {
      var name = form.querySelector('[name=name]'), email = form.querySelector('[name=email]'), phone = form.querySelector('[name=phone]');
      if (!name.value.trim()) return { el: name, msg: 'Please add your name.' };
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) return { el: email, msg: 'Please check your email address. We need it to reply.' };
      if (phone && phone.value.trim()) {
        var digits = phone.value.replace(/[\s().-]/g, '').replace(/^(\+44|0044)/, '0');
        var ok = /^0\d+$/.test(digits) && (digits.charAt(1) === '7' ? digits.length === 11 : digits.length === 10 || digits.length === 11);
        if (!ok) return { el: phone, msg: 'Please check your phone number. UK mobiles have 11 digits, e.g. 07700 900123.' };
      }
      return null;
    }
    function showProblem(form, box, problem) {
      $$('[aria-invalid]', form).forEach(function (f) { f.removeAttribute('aria-invalid'); });
      if (!problem) { if (box) box.hidden = true; return false; }
      problem.el.setAttribute('aria-invalid', 'true');
      if (box) { box.textContent = problem.msg; box.hidden = false; box.setAttribute('role', 'alert'); }
      problem.el.focus();
      return true;
    }

    /* ---------- quote form (stepped) ---------- */
    var qf = $('.qform');
    if (qf) {
      var steps = $$('.qstep', qf);
      var bar = $('.qprog .bar i'), lblN = $('.qprog .n'), lblT = $('.qprog .t');
      var back = $('.qnav .back', qf), next = $('.qnav .next', qf), nextTxt = next ? next.querySelector('.tx') : null;
      var err = $('.err', qf);
      var at = 0;
      qf.classList.add('stepped');
      var go = function (n, focus) {
        steps.forEach(function (s, i) { s.classList.toggle('is-cur', i === n); });
        at = n;
        if (bar) bar.style.width = ((n + 1) / steps.length * 100) + '%';
        if (lblN) lblN.textContent = 'Step ' + (n + 1) + ' of ' + steps.length;
        if (lblT) lblT.textContent = steps[n].getAttribute('data-title') || '';
        if (back) back.hidden = n === 0;
        if (nextTxt) nextTxt.textContent = n === steps.length - 1 ? 'Send request' : 'Continue';
        if (err) err.hidden = true;
        $$('.qidx li').forEach(function (li, i) { li.classList.toggle('done', i < n); li.classList.toggle('now', i === n); });
        if (n === steps.length - 1) {
          var dl = $('.qsum dl', qf);
          if (dl) {
            var rows = [['The work', 'service', 0], ['Property', 'property', 1], ['Size', 'size', 2], ['Budget', 'budget', 2], ['Start', 'time', 3]];
            dl.innerHTML = rows.map(function (r) { var c = qf.querySelector('[name=' + r[1] + ']:checked'); return '<div><dt>' + r[0] + '</dt><dd>' + (c ? c.value : '–') + ' <button type="button" class="ed" data-go="' + r[2] + '">Change</button></dd></div>'; }).join('');
            $$('.ed', dl).forEach(function (b) { b.addEventListener('click', function () { go(+b.getAttribute('data-go'), true); }); });
          }
        }
        if (hasG && !reduce) G.fromTo(steps[n], { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 0.6, ease: 'power3.out' });
        if (focus) { var top = (qf.closest('.qcard') || qf).getBoundingClientRect().top + window.scrollY - 100; if (lenis) lenis.scrollTo(top); else window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' }); }
        if (ST) ST.refresh();
      };
      go(0, false);
      $$('.qidx li').forEach(function (li, i) { li.addEventListener('click', function () { if (i < at) go(i, true); }); });
      if (back) back.addEventListener('click', function () { go(Math.max(0, at - 1), true); });
      qf.addEventListener('submit', function (e) {
        e.preventDefault();
        if (at < steps.length - 1) { go(at + 1, true); return; }
        if (showProblem(qf, err, checkForm(qf))) return;
        sendForm(qf, qf.getAttribute('data-done') || 'thank-you.html');
      });
      $$('.choice input[type=radio]', qf).forEach(function (r) {
        r.addEventListener('change', function () {
          var s = r.closest('.qstep');
          if (s && s.hasAttribute('data-auto') && steps.indexOf(s) < steps.length - 1) setTimeout(function () { go(steps.indexOf(s) + 1, true); }, 380);
        });
      });
    }


    /* ---------- form delivery (FormSubmit → hello@aeneasgroup.co.uk) ---------- */
    var FORM_ENDPOINT = 'https://formsubmit.co/ajax/hello@aeneasgroup.co.uk';
    function sendForm(form, done) {
      var btn = form.querySelector('[type=submit]'), label = btn ? btn.innerHTML : '';
      var fail = form.querySelector('.send-err');
      if (form._sending) return; form._sending = true;
      if (btn) { btn.disabled = true; btn.innerHTML = 'Sending…'; }
      if (fail) fail.hidden = true;
      var reset = function () { form._sending = false; if (btn) { btn.disabled = false; btn.innerHTML = label; } if (fail) fail.hidden = false; };
      fetch(FORM_ENDPOINT, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) { if (res.ok && String(res.j.success) === 'true') window.location.href = done; else reset(); })
        .catch(reset);
    }
    /* ---------- contact form ---------- */
    var cf = $('.cform');
    if (cf) {
      cf.addEventListener('submit', function (e) {
        e.preventDefault();
        if (showProblem(cf, cf.querySelector('.err'), checkForm(cf))) return;
        sendForm(cf, 'thank-you.html');
      });
    }

    /* anchor links through lenis */
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href'); if (id.length < 2) return;
        var t = document.querySelector(id); if (!t) return;
        e.preventDefault();
        if (lenis) lenis.scrollTo(t, { offset: -90 }); else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      });
    });
  }
  /* ---------- always-there "Get a quote" ----------
     Phones: a bar fixed to the foot of the screen (Get a quote + Call), where the thumb is;
     the header there shows only Menu. Computers: a small floating button, while the header
     (and its own Get a quote) is tucked away. It comes in once the reader is past the first
     screen, and steps aside over the footer, with the menu open, and on the pages that
     already hold the form. */
  (function () {
    var path = location.pathname.replace(/\.html$/, '');
    if (/\/(get-a-quote|contact|thank-you)$/.test(path) || $('[data-enquiry-form]')) return;
    var arrow = '<svg class="arr" viewBox="0 0 22 10" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M0 5h21M16 .8 21 5l-5 4.2"/></svg>';
    var phone = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2"/></svg>';
    var bar = document.createElement('div');
    bar.className = 'qbar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Get a quote');
    bar.innerHTML = '<a class="qbar-main" href="/get-a-quote">Get a quote ' + arrow + '</a>' +
      '<a class="qbar-call" href="tel:+447375918583" aria-label="Call Aeneas on 07375 918583">' + phone + '<span>Call</span></a>';
    document.body.appendChild(bar);

    var wide = window.matchMedia('(min-width: 900px)');
    /* steps aside while the page's own closing call to action, or the footer, is on screen */
    var footerInView = false;
    if ('IntersectionObserver' in window) {
      var seen = [];
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          var i = seen.indexOf(e.target);
          if (e.isIntersecting && i < 0) seen.push(e.target);
          if (!e.isIntersecting && i >= 0) seen.splice(i, 1);
        });
        footerInView = seen.length > 0; update();
      }, { rootMargin: '0px 0px -40px 0px' });
      $$('.ftr, [data-cta]').forEach(function (el) { io.observe(el); });
    }
    function update() {
      var past = window.scrollY > window.innerHeight * 0.7;
      var menu = document.body.classList.contains('menu-open');
      /* on a computer the header carries Get a quote whenever it's showing */
      var headerShowing = hdr && !hdr.classList.contains('hide');
      var on = past && !footerInView && !menu && !(wide.matches && headerShowing);
      if (on !== bar.classList.contains('on')) bar.classList.toggle('on', on);
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    if (mbtn) mbtn.addEventListener('click', function () { setTimeout(update, 0); });
    update();
  })();
})();
