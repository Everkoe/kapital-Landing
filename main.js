(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;

  // WhatsApp de Kapital (formato internacional, sin "+"). Confirmar que este es el número de WhatsApp.
  const WA_NUMBER = '51999819871';
  const waUrl = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
  document.querySelectorAll('[data-wa]').forEach((a) => { a.href = waUrl(a.dataset.wa); });

  // Menú: barra flotante; en móvil se abre como panel a pantalla completa
  const header = document.querySelector('.site-header');
  const menuBtn = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  const setMenu = (open) => {
    header.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  menuBtn.addEventListener('click', () => setMenu(!header.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('open')) { setMenu(false); menuBtn.focus(); }
  });

  // Cabecera: se esconde al bajar y vuelve al subir; la foto del hero se mueve más lento que la página
  const HIDE_AFTER = 480;
  const CLICK_LOCK_MS = 1200;
  let lockUntil = 0; // tras un clic en el menú: la cabecera no se esconde y la píldora no salta entre secciones
  const heroImg = document.querySelector('.hero-photo img');
  const heroText = document.querySelector('.hero-text');
  let lastY = window.scrollY;
  let scrollTicking = false;
  const onScroll = () => {
    scrollTicking = false;
    const y = window.scrollY;
    header.classList.toggle('scrolled', y > 24);
    const goingDown = y > lastY + 4;
    const goingUp = y < lastY - 4;
    const busy = header.classList.contains('open') || header.contains(document.activeElement) || Date.now() < lockUntil;
    if (goingDown && y > HIDE_AFTER && !busy) header.classList.add('away');
    else if (goingUp || y <= HIDE_AFTER) header.classList.remove('away');
    if (goingDown || goingUp) lastY = y;
    if (!reduceMotion && heroImg && y < window.innerHeight * 1.2) {
      heroImg.style.translate = `0 ${(y * 0.3).toFixed(1)}px`;
      heroText.style.opacity = String(Math.max(1 - y / (window.innerHeight * 0.75), 0));
    }
  };
  onScroll();
  window.addEventListener('scroll', () => {
    if (!scrollTicking) { scrollTicking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  header.addEventListener('focusin', () => header.classList.remove('away'));

  // Modo claro / oscuro: se recuerda la elección y, si no hay, se sigue al sistema
  const root = document.documentElement;
  const themeBtn = document.querySelector('.theme-btn');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const syncThemeUi = () => {
    const light = root.dataset.theme === 'light';
    themeBtn.setAttribute('aria-pressed', String(light));
    themeBtn.setAttribute('aria-label', light ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro');
    if (themeMeta) themeMeta.setAttribute('content', light ? '#f6f9fc' : '#020617');
  };
  syncThemeUi();
  themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.classList.add('theme-anim');
    root.dataset.theme = next;
    try { localStorage.setItem('kapital-theme', next); } catch (e) { /* sin almacenamiento */ }
    syncThemeUi();
    setTimeout(() => root.classList.remove('theme-anim'), 350);
  });

  // Formulario: arma el mensaje y abre WhatsApp (sitio estático, sin backend)
  const form = document.getElementById('cotizar');
  const msg = form.querySelector('.form-msg');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const missing = ['nombre', 'empresa', 'servicio'].filter((k) => !String(data.get(k) || '').trim());
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    if (missing.length) {
      missing.forEach((k) => form.elements[k].setAttribute('aria-invalid', 'true'));
      msg.textContent = 'Completa nombre, empresa y servicio de interés para continuar.';
      form.elements[missing[0]].focus();
      return;
    }
    msg.textContent = '';
    const lines = [
      'Hola Kapital, quisiera una cotización.',
      `Nombre: ${data.get('nombre').trim()}`,
      `Empresa: ${data.get('empresa').trim()}`,
      `Servicio: ${data.get('servicio')}`,
    ];
    const extra = String(data.get('mensaje') || '').trim();
    if (extra) lines.push(`Mensaje: ${extra}`);
    window.open(waUrl(lines.join('\n')), '_blank', 'noopener');
  });

  // Aparición de secciones: una sola vez, al entrar en pantalla
  const once = (els, cls, options) => {
    if (!hasIO) { els.forEach((el) => el.classList.add(cls)); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add(cls); io.unobserve(en.target); }
      });
    }, options);
    els.forEach((el) => io.observe(el));
  };
  once([...document.querySelectorAll('.reveal')], 'in', { threshold: 0.12 });
  once([document.getElementById('steps')], 'in', { threshold: 0.35 });

  // Listas que entran una a una y fotos que se descubren con el corte diagonal de la K
  if (!reduceMotion) {
    const groups = [...document.querySelectorAll('.about-head, .about-stats, .pillars, .svc-tabs, .how, .reasons, .quotes, .faq-list, .contact-list, .steps')];
    groups.forEach((g) => {
      g.classList.add('stg');
      [...g.children].forEach((child, i) => child.style.setProperty('--i', String(Math.min(i, 8))));
    });
    once(groups, 'in', { threshold: 0.15 });
    const photos = [...document.querySelectorAll('.about-photo, .svc-panel .frame')];
    photos.forEach((p) => p.classList.add('wipe'));
    once(photos, 'in', { threshold: 0.3 });
    document.querySelectorAll('.values').forEach((v) => [...v.children].forEach((li, k) => li.style.setProperty('--j', k)));
  }

  // Menú: marca la sección visible y una píldora se desliza hasta ella
  const navLinks = [...menu.querySelectorAll('a[href^="#"]')];
  const pill = menu.querySelector('.menu-pill');
  let currentLink = null;
  const movePill = (link) => {
    if (!pill) return;
    if (!link) { pill.classList.remove('on'); return; }
    const wasHidden = !pill.classList.contains('on');
    pill.classList.toggle('instant', wasHidden || reduceMotion);
    pill.style.setProperty('--x', link.offsetLeft + 'px');
    pill.style.setProperty('--w', link.offsetWidth + 'px');
    pill.classList.add('on');
  };
  const setCurrent = (link) => {
    currentLink = link;
    navLinks.forEach((a) => {
      if (a === link) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    movePill(link);
  };
  navLinks.forEach((a) => {
    a.addEventListener('click', () => { lockUntil = Date.now() + CLICK_LOCK_MS; setCurrent(a); });
    a.addEventListener('mouseenter', () => movePill(a));
    a.addEventListener('focus', () => movePill(a));
  });
  menu.addEventListener('mouseleave', () => movePill(currentLink));
  menu.addEventListener('focusout', (e) => { if (!menu.contains(e.relatedTarget)) movePill(currentLink); });
  window.addEventListener('resize', () => movePill(currentLink));
  if (hasIO) {
    const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const visible = new Set();
    const no = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) visible.add(en.target); else visible.delete(en.target); });
      if (Date.now() < lockUntil) return;
      const active = sections.find((s) => visible.has(s));
      if (active) setCurrent(navLinks.find((a) => a.getAttribute('href') === '#' + active.id));
      else if (window.scrollY + window.innerHeight / 2 < sections[0].offsetTop) setCurrent(null);
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => no.observe(s));
  }

  // Servicios: pestañas que cambian el panel en el sitio; avanzan solas hasta que el usuario elige una
  const services = document.querySelector('.services');
  if (services) {
    const tabs = [...services.querySelectorAll('.svc-tab')];
    const panels = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    let current = 0;
    const select = (i, focus) => {
      current = (i + tabs.length) % tabs.length;
      tabs.forEach((t, k) => {
        const on = k === current;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        panels[k].classList.toggle('active', on);
        panels[k].inert = !on;
      });
      // En móvil las pestañas son una fila desplazable: trae la activa a la vista sin mover la página
      const row = tabs[current].parentElement;
      if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: tabs[current].offsetLeft - row.offsetLeft, behavior: reduceMotion ? 'auto' : 'smooth' });
      if (focus) tabs[current].focus();
    };
    const stopAuto = () => services.classList.remove('auto');
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => { stopAuto(); select(k); });
      t.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        stopAuto();
        select(current + step, true);
      });
      t.querySelector('.svc-bar i').addEventListener('animationend', () => {
        if (services.classList.contains('auto')) select(current + 1);
      });
    });
    // Enlaces a un servicio concreto (hero, footer): abren su pestaña
    document.querySelectorAll('a[href^="#svc-"]').forEach((a) => {
      a.addEventListener('click', () => {
        const k = panels.findIndex((p) => '#' + p.id === a.getAttribute('href'));
        if (k >= 0) { stopAuto(); select(k); }
      });
    });
    const fromHash = panels.findIndex((p) => '#' + p.id === location.hash);
    if (fromHash >= 0) select(fromHash);
    if (!reduceMotion && hasIO && fromHash < 0) {
      services.classList.add('auto');
      new IntersectionObserver(([e]) => services.classList.toggle('playing', e.isIntersecting), { threshold: 0.4 }).observe(services);
    }
  }

  // Un día con Kapital: el vehículo recorre la jornada y enciende la parada en la que está
  const day = document.querySelector('.day');
  if (day && !reduceMotion && hasIO) {
    const bar = day.querySelector('.day-bar');
    const stopsEls = [...day.querySelectorAll('.day-line li')];
    const DAY_LOOP_MS = 12000;
    let dayVisible = false;
    let dayStart = null;
    let lastIdx = -1;
    new IntersectionObserver(([e]) => { dayVisible = e.isIntersecting; }, { threshold: 0.3 }).observe(day);
    const dayTick = (now) => {
      requestAnimationFrame(dayTick);
      if (!dayVisible) { dayStart = null; return; }
      dayStart ??= now - (lastIdx >= 0 ? (lastIdx / stopsEls.length) * DAY_LOOP_MS : 0);
      const p = ((now - dayStart) % DAY_LOOP_MS) / DAY_LOOP_MS;
      const idx = Math.min(stopsEls.length - 1, Math.floor(p * stopsEls.length));
      bar.style.setProperty('--p', p.toFixed(4));
      day.classList.add('running');
      if (idx !== lastIdx) {
        stopsEls.forEach((li, k) => li.classList.toggle('on', k === idx));
        lastIdx = idx;
      }
    };
    requestAnimationFrame(dayTick);
  }

  // Frase principal: cada palabra se enciende al cruzar la mitad de la pantalla
  const tagline = document.querySelector('[data-words]');
  if (tagline && !reduceMotion) {
    const words = tagline.textContent.trim().split(/\s+/);
    const full = tagline.textContent.trim();
    tagline.innerHTML = `<span class="sr-only">${full}</span>` + words.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
    const spans = [...tagline.querySelectorAll('.w')];
    let ticking = false;
    const update = () => {
      ticking = false;
      const r = tagline.getBoundingClientRect();
      const vh = window.innerHeight;
      const progress = Math.min(Math.max((vh * 0.7 - r.top) / (r.height + vh * 0.2), 0), 1);
      const lit = Math.round(progress * spans.length);
      spans.forEach((s, i) => s.classList.toggle('on', i < lit));
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  // Flota: pestañas con teclado
  const tabs = [...document.querySelectorAll('.fleet-tabs [role="tab"]')];
  const selectTab = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).classList.toggle('active', on);
    });
    if (focus) tab.focus();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t, false));
    t.addEventListener('keydown', (e) => {
      const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      if (e.key === 'Home') { e.preventDefault(); selectTab(tabs[0], true); }
      else if (e.key === 'End') { e.preventDefault(); selectTab(tabs[tabs.length - 1], true); }
      else if (keys[e.key]) { e.preventDefault(); selectTab(tabs[(i + keys[e.key] + tabs.length) % tabs.length], true); }
    });
  });

  // Mapa: pausa manual y sin movimiento si el usuario lo pide
  const mapSvg = document.querySelector('.map svg');
  const pauseBtn = document.querySelector('.map-pause');
  if (mapSvg && pauseBtn) {
    const setPaused = (p) => {
      if (p) mapSvg.pauseAnimations(); else mapSvg.unpauseAnimations();
      pauseBtn.setAttribute('aria-pressed', String(p));
      pauseBtn.textContent = p ? 'Reanudar' : 'Pausar';
    };
    pauseBtn.addEventListener('click', () => setPaused(pauseBtn.getAttribute('aria-pressed') !== 'true'));
    if (reduceMotion) setPaused(true);
  }

  // Datos del hero: un cuadro recorre la línea y enciende cada parada justo cuando pasa por ella.
  // Un solo reloj mueve el cuadro y las paradas, así nunca se desfasan.
  const facts = document.querySelector('.facts');
  if (facts && !reduceMotion) {
    const stops = [...facts.querySelectorAll('li')];
    const START_MS = 2200;
    const TRAVEL_MS = 5600;
    const LOOP_MS = 7000;
    const HIT_MS = 300;
    let visible = true;
    let lastP = -1;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(facts);
    const hit = (li) => {
      li.classList.add('hit');
      setTimeout(() => li.classList.remove('hit'), HIT_MS);
    };
    const tick = (now) => {
      requestAnimationFrame(tick);
      if (!visible || now < START_MS) return;
      const t = (now - START_MS) % LOOP_MS;
      const p = t < TRAVEL_MS ? t / TRAVEL_MS : 1;
      if (p < lastP) lastP = -1;
      stops.forEach((li, k) => {
        const at = k / stops.length;
        if (lastP < at && p >= at) hit(li);
      });
      lastP = p;
      facts.style.setProperty('--p', p.toFixed(4));
      facts.classList.toggle('running', t < TRAVEL_MS);
    };
    requestAnimationFrame(tick);
  }

  // Cifras: cuentan desde 0 la primera vez que aparecen en pantalla
  const COUNT_MS = 1800;
  const fmtCount = (n) => (n >= 10000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') : String(n));
  const runCount = (el) => {
    const target = Number(el.dataset.to);
    const unit = target >= 10000 ? 1000 : 1;
    let t0;
    const step = (now) => {
      t0 ??= now;
      const k = Math.min(1, (now - t0) / COUNT_MS);
      const eased = 1 - Math.pow(1 - k, 4);
      el.textContent = fmtCount(Math.round((target * eased) / unit) * unit);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const counters = [...document.querySelectorAll('.count')];
  if (!reduceMotion && counters.length) {
    counters.forEach((el) => { el.textContent = fmtCount(0); });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        runCount(e.target);
      });
    }, { threshold: 0.6 });
    counters.forEach((el) => io.observe(el));
  }

  document.getElementById('year').textContent = new Date().getFullYear();
})();
