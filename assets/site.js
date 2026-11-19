(() => {
  // Fill these once they exist: every phone / WhatsApp / address slot on the site, and the floating
  // WhatsApp button, appear automatically. Example: whatsapp: '+212 6 12 34 56 78'
  const CONTACT = { phone: '', whatsapp: '', address: '' };

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';

  // Contact details: slots stay hidden until a value is set above
  const hrefFor = {
    phone: v => 'tel:' + v.replace(/[^\d+]/g, ''),
    whatsapp: v => 'https://wa.me/' + v.replace(/\D/g, ''),
    address: v => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(v)
  };
  $$('[data-contact]').forEach(el => {
    const key = el.dataset.contact;
    const value = CONTACT[key];
    if (!value) return;
    el.hidden = false;
    const link = el.matches('a') ? el : $('a', el);
    if (link) {
      link.href = hrefFor[key](value);
      if (key !== 'phone') { link.target = '_blank'; link.rel = 'noopener'; }
    }
    const text = $('[data-value]', el);
    if (text) text.textContent = value;
  });

  // Header hairline once the page scrolls
  const header = $('.top');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 8);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // One navigation: inline on desktop, dropdown on small screens
  const menuBtn = $('.menu-btn');
  const nav = $('#site-nav');
  if (menuBtn && nav) {
    const setMenu = open => { menuBtn.setAttribute('aria-expanded', String(open)); nav.classList.toggle('is-open', open); };
    menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
    $$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  }

  // Hero slider: the CSS progress bar drives autoplay, so pausing the bar pauses the slider
  const slider = $('.slider');
  if (slider) {
    const slides = $$('.slide', slider);
    const bars = $$('.bar', slider);
    let current = 0;
    const show = i => {
      current = (i + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle('is-active', k === current); s.setAttribute('aria-hidden', String(k !== current)); });
      bars.forEach((b, k) => { b.classList.toggle('is-active', k === current); b.toggleAttribute('aria-current', k === current); });
    };
    bars.forEach((b, k) => b.addEventListener('click', () => show(k)));
    $('.prev', slider).addEventListener('click', () => show(current - 1));
    $('.next', slider).addEventListener('click', () => show(current + 1));
    slider.addEventListener('animationend', e => { if (e.animationName === 'fill') show(current + 1); });
    const pause = on => slider.classList.toggle('is-paused', on);
    slider.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pause(true); });
    slider.addEventListener('pointerleave', () => pause(false));
    slider.addEventListener('focusin', () => pause(true));
    slider.addEventListener('focusout', () => pause(false));
    const stage = $('.slides', slider);
    let sx = null;
    stage.addEventListener('pointerdown', e => { sx = e.clientX; });
    stage.addEventListener('pointerup', e => {
      if (sx === null) return;
      const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 40) show(current + (dx < 0 ? 1 : -1));
    });
    stage.addEventListener('pointercancel', () => { sx = null; });
  }

  // Tabs with sliding indicator
  const tablist = $('[role="tablist"]');
  if (tablist) {
    const tabs = $$('[role="tab"]', tablist);
    const indicator = $('.tab-indicator', tablist);
    const place = t => { indicator.style.width = t.offsetWidth + 'px'; indicator.style.transform = `translateX(${t.offsetLeft}px)`; };
    const select = (t, animate) => {
      tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
      $$('[role="tabpanel"]').forEach(p => { p.hidden = p.id !== t.getAttribute('aria-controls'); });
      place(t);
      if (tablist.scrollWidth > tablist.clientWidth) tablist.scrollTo({ left: t.offsetLeft - 24, behavior: reduce ? 'auto' : 'smooth' });
      if (!animate || reduce) return;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      $('img', panel).animate([{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 300, easing: EASE });
      [...$('.copy', panel).children].forEach((el, i) => el.animate(
        [{ opacity: 0, transform: 'translateY(8px)', filter: 'blur(2px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
        { duration: 250, delay: i * 30, easing: EASE, fill: 'backwards' }
      ));
    };
    tabs.forEach(t => t.addEventListener('click', () => select(t, true)));
    tablist.addEventListener('keydown', e => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      const t = tabs[(next + tabs.length) % tabs.length];
      t.focus();
      select(t, false); // keyboard switches stay instant
    });
    const placeActive = () => place(tabs.find(t => t.getAttribute('aria-selected') === 'true'));
    placeActive();
    requestAnimationFrame(() => tablist.classList.add('is-ready'));
    addEventListener('resize', placeActive);
    if (document.fonts) document.fonts.ready.then(placeActive);
  }

  // Catalogue filters by audience
  const filters = $$('.filter');
  const themes = $$('.theme');
  filters.forEach(f => f.addEventListener('click', () => {
    filters.forEach(x => x.setAttribute('aria-pressed', String(x === f)));
    const key = f.dataset.filter;
    themes.forEach(t => {
      const show = key === 'all' || t.dataset.public.split(' ').includes(key);
      const wasShown = !t.hidden;
      t.hidden = !show;
      if (show && !wasShown && !reduce) {
        t.animate([{ opacity: 0, transform: 'translateY(6px) scale(0.98)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE });
      }
    });
  }));

  // Formats carousel: buttons, progress, mouse drag (touch uses native scrolling)
  const track = $('.track');
  if (track) {
    const cPrev = $('.c-prev');
    const cNext = $('.c-next');
    const progress = $('.track-progress i');
    const stepSize = () => $('.fcard', track).offsetWidth + parseFloat(getComputedStyle(track).columnGap || '20');
    cPrev.addEventListener('click', () => track.scrollBy({ left: -stepSize(), behavior: reduce ? 'auto' : 'smooth' }));
    cNext.addEventListener('click', () => track.scrollBy({ left: stepSize(), behavior: reduce ? 'auto' : 'smooth' }));
    let ticking = false;
    const update = () => {
      ticking = false;
      const max = track.scrollWidth - track.clientWidth;
      progress.style.transform = `scaleX(${Math.min(1, (track.scrollLeft + track.clientWidth) / track.scrollWidth)})`;
      cPrev.disabled = track.scrollLeft <= 2;
      cNext.disabled = track.scrollLeft >= max - 2;
    };
    track.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update);
    update();
    let drag = null;
    let dragged = false;
    track.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: track.scrollLeft, id: e.pointerId };
      dragged = false;
    });
    track.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!dragged && Math.abs(dx) > 4) { dragged = true; track.classList.add('is-dragging'); track.setPointerCapture(drag.id); }
      if (dragged) track.scrollLeft = drag.left - dx;
    });
    const endDrag = () => { drag = null; track.classList.remove('is-dragging'); };
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('click', e => { if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; } }, true);
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: stepSize() }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -stepSize() }); }
    });
  }

  // FAQ accordion
  $$('.faq-q').forEach(q => q.addEventListener('click', () => {
    const item = q.closest('.faq-item');
    const open = !item.classList.contains('is-open');
    item.classList.toggle('is-open', open);
    q.setAttribute('aria-expanded', String(open));
  }));

  // Copy email buttons (labels come from the page so each language keeps its own words)
  $$('.copy-btn').forEach(btn => {
    const label = $('span', btn);
    const idle = label.textContent;
    const done = btn.dataset.done || 'OK';
    let timer;
    const swap = text => {
      btn.classList.add('is-swapping');
      setTimeout(() => { label.textContent = text; btn.classList.remove('is-swapping'); }, 120);
    };
    btn.addEventListener('click', () => {
      const ok = () => { swap(done); clearTimeout(timer); timer = setTimeout(() => swap(idle), 1600); };
      const fallback = () => {
        const range = document.createRange();
        range.selectNodeContents(btn.previousElementSibling);
        const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(btn.dataset.copy).then(ok, fallback); else fallback();
    });
  });

  // "Demander une proposition" from a client profile pre-selects that profile in the contact form
  $$('[data-profile]').forEach(link => link.addEventListener('click', () => {
    const select = $('#f-type');
    if (select) select.value = link.dataset.profile;
  }));

  // Forms send through the visitor's email app.
  // shortcut: mailto needs an email app on the visitor's device; switch to a form service (Formspree, Web3Forms, Brevo) once the mailboxes exist.
  const mailto = (to, subject, body) => { location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`; };
  const contactForm = $('#contact-form');
  if (contactForm) contactForm.addEventListener('submit', e => {
    e.preventDefault();
    if (!contactForm.reportValidity()) return;
    const lines = $$('input:not([type="checkbox"]), select, textarea', contactForm)
      .filter(el => el.value.trim())
      .map(el => `${$(`label[for="${el.id}"]`, contactForm).firstChild.textContent.trim()} : ${el.value.trim()}`);
    mailto(contactForm.dataset.to, `${contactForm.dataset.subject} – ${$('#f-name').value.trim()}`, lines.join('\n'));
    $('.form-status', contactForm).hidden = false;
  });
  const nlForm = $('#newsletter-form');
  if (nlForm) nlForm.addEventListener('submit', e => {
    e.preventDefault();
    if (!nlForm.reportValidity()) return;
    mailto(nlForm.dataset.to, nlForm.dataset.subject, `${nlForm.dataset.body} ${$('#nl-email').value.trim()}`);
    $('.form-status', nlForm).hidden = false;
  });

  // Scroll-driven motion (skipped entirely if the libraries fail to load)
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const has = s => document.querySelector(s) !== null;
  const steps = $('.steps');
  const stepItems = steps ? $$('li', steps) : [];
  const light = p => stepItems.forEach((li, i) => li.classList.toggle('is-on', p >= i / (stepItems.length - 1) - 0.001));

  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    if (!window.Lenis) return;
    const lenis = new Lenis({ lerp: 0.12 });
    lenis.on('scroll', ScrollTrigger.update);
    const raf = t => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    const onAnchor = e => {
      const id = e.currentTarget.getAttribute('href');
      const target = id === '#top' ? 0 : document.querySelector(id);
      if (target === null) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -76, duration: 1.1 });
    };
    const anchors = $$('a[href^="#"]');
    anchors.forEach(a => a.addEventListener('click', onAnchor));
    return () => { anchors.forEach(a => a.removeEventListener('click', onAnchor)); gsap.ticker.remove(raf); lenis.destroy(); };
  });
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    if (has('.hero-text')) gsap.from('.hero-text > *', { y: 24, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.07 });
    if (has('.slides')) gsap.from('.slides', { y: 32, opacity: 0, duration: 1.2, ease: 'expo.out', delay: 0.15 });
    if (has('.page-hero figure')) gsap.from('.page-hero figure', { y: 32, opacity: 0, duration: 1.2, ease: 'expo.out', delay: 0.15 });
    if (has('.chip')) gsap.from('.chip', { y: 10, opacity: 0, scale: 0.96, duration: 0.8, ease: 'expo.out', stagger: 0.1, delay: 0.6 });
    if (has('.slider-ui')) gsap.from('.slider-ui', { opacity: 0, duration: 0.6, delay: 0.5 });

    if (has('.reveal')) {
      gsap.set('.reveal', { y: 24, opacity: 0 });
      ScrollTrigger.batch('.reveal', {
        start: 'top 88%',
        once: true,
        onEnter: batch => gsap.to(batch, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.07, overwrite: true })
      });
    }
    // Image reveal: clip from the bottom edge up, staggered across the bento
    if (has('.reveal-img')) gsap.fromTo('.reveal-img', { clipPath: 'inset(0% 0% 100% 0% round 16px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 16px)', duration: 1.1, ease: 'expo.out', stagger: 0.08,
      scrollTrigger: { trigger: '.bento', start: 'top 80%', once: true }
    });
    if (has('.fcard')) gsap.from('.fcard', {
      y: 32, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06,
      scrollTrigger: { trigger: '.track', start: 'top 85%', once: true }
    });
    if (has('.band img')) gsap.fromTo('.band img', { yPercent: -8 }, {
      yPercent: 8, ease: 'none',
      scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });
  if (steps) mm.add({
    motion: '(prefers-reduced-motion: no-preference)',
    desktop: '(min-width: 1024px)'
  }, ctx => {
    const { motion, desktop } = ctx.conditions;
    if (!motion) { light(1); return; }
    steps.classList.add('js-steps');
    light(0);
    const axis = desktop ? 'scaleX' : 'scaleY';
    gsap.fromTo('.rail i', { [axis]: 0 }, {
      [axis]: 1, ease: 'none',
      scrollTrigger: {
        trigger: steps, start: 'top 78%', end: desktop ? 'top 35%' : 'bottom 60%', scrub: 0.5,
        onUpdate: self => light(self.progress)
      }
    });
    return () => steps.classList.remove('js-steps');
  });
})();
