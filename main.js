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

  // Cabecera: se esconde al bajar y vuelve al subir
  const HIDE_AFTER = 480;
  const CLICK_LOCK_MS = 1200;
  let lockUntil = 0; // tras un clic en el menú: la cabecera no se esconde y la píldora no salta entre secciones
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
  const form = document.getElementById('contacto-form');
  const msg = form.querySelector('.form-msg');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const missing = ['nombre', 'servicio'].filter((k) => !String(data.get(k) || '').trim());
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    if (missing.length) {
      missing.forEach((k) => form.elements[k].setAttribute('aria-invalid', 'true'));
      msg.textContent = 'Completa tu nombre y el servicio de interés para continuar.';
      form.elements[missing[0]].focus();
      return;
    }
    msg.textContent = '';
    const lines = [
      'Hola Kapital, quisiera comunicarme con ustedes.',
      `Nombre: ${data.get('nombre').trim()}`,
      `Servicio: ${data.get('servicio')}`,
    ];
    const empresa = String(data.get('empresa') || '').trim();
    if (empresa) lines.splice(2, 0, `Empresa: ${empresa}`);
    const extra = String(data.get('mensaje') || '').trim();
    if (extra) lines.push(`Mensaje: ${extra}`);
    window.open(waUrl(lines.join('\n')), '_blank', 'noopener');
  });

  // Tarjetas de servicio de la primera vista: llevan al formulario con el servicio ya elegido
  document.querySelectorAll('[data-pick]').forEach((a) => {
    a.addEventListener('click', () => { form.elements.servicio.value = a.dataset.pick; });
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
    const groups = [...document.querySelectorAll('.about-head, .about-stats, .pillars, .svc-tabs, .how, .reasons, .quotes, .faq-list, .contact-list, .steps, .biz-grid, .biz-flow')];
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
    services.kSelect = (i) => { stopAuto(); if (i !== current) select(i); };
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
      if (!dayVisible || document.documentElement.classList.contains('hs-on')) { dayStart = null; return; }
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
  if (!reduceMotion) document.querySelectorAll('[data-words]').forEach((tagline) => {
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
  });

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

  // Unidades (escritorio): la sección se fija y los vehículos pasan uno por uno hacia la derecha
  const fleetEl = document.querySelector('[data-hs-fleet]');
  const fleetMq = window.matchMedia('(min-width: 981px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)');
  if (fleetEl && tabs.length) {
    const fPin = fleetEl.querySelector('.fleet-pin');
    const fTrack = fleetEl.querySelector('.fleet-track');
    let fOn = false, fTick = false, step = 0, dist = 0, fLast = -1, fIdx = -1;
    const fMeasure = () => {
      fTrack.style.transform = '';
      step = fTrack.parentElement.clientWidth;
      dist = step * (tabs.length - 1);
      fleetEl.style.height = (fPin.offsetHeight + dist) + 'px';
      fLast = -1;
    };
    const fRender = () => {
      fTick = false;
      if (!fOn) return;
      const x = Math.min(Math.max(-fleetEl.getBoundingClientRect().top, 0), dist);
      if (Math.abs(x - fLast) < 0.5) return;
      fLast = x;
      fTrack.style.transform = `translate3d(${-x}px,0,0)`;
      const idx = Math.min(tabs.length - 1, Math.round(x / (step || 1)));
      if (idx !== fIdx) { fIdx = idx; selectTab(tabs[idx], false); }
    };
    const fTop = () => window.scrollY + fleetEl.getBoundingClientRect().top;
    const fSet = () => {
      fOn = fleetMq.matches;
      document.documentElement.classList.toggle('hs-on', fOn);
      if (fOn) { fIdx = -1; fMeasure(); fRender(); }
      else { fleetEl.style.height = ''; fTrack.style.transform = ''; }
    };
    window.addEventListener('scroll', () => { if (fOn && !fTick) { fTick = true; requestAnimationFrame(fRender); } }, { passive: true });
    window.addEventListener('resize', () => { if (fOn) { fMeasure(); fRender(); } });
    fleetMq.addEventListener('change', fSet);
    // Elegir una unidad en la lista baja hasta su posición en el tramo
    tabs.forEach((t, i) => {
      const go = () => { if (fOn && fIdx !== i) { fIdx = i; window.scrollTo({ top: fTop() + i * step, behavior: 'smooth' }); } };
      t.addEventListener('click', go);
      t.addEventListener('focus', go);
    });
    fSet();
    window.addEventListener('load', () => { if (fOn) { fMeasure(); fRender(); } });
  }

  // Scroll horizontal (escritorio): Servicios queda fijo y la ruedita pasa sus pestañas 1 → 2 → 3 hacia la derecha;
  // luego entra «Un día con Kapital» y la ruedita avanza las horas. No se intercepta la rueda: la página
  // sigue bajando y ese avance se traduce en movimiento lateral.
  const hsEl = document.querySelector('[data-hs]');
  const hsMq = window.matchMedia('(min-width: 981px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)');
  if (hsEl && services && day) {
    const pin = hsEl.querySelector('.hs-pin');
    const track = hsEl.querySelector('.hs-track');
    const svcTrack = services.querySelector('.svc-track');
    const svcTabs = [...services.querySelectorAll('.svc-tab')];
    const dayBar = day.querySelector('.day-bar');
    const dayStops = [...day.querySelectorAll('.day-line li')];
    let on = false, ticking = false, A = 0, B = 0, C = 0, total = 0, last = -1, svcIdx = -1, dayIdx = -2;
    const measure = () => {
      svcTrack.style.transform = '';
      track.style.transform = '';
      A = (svcTabs.length - 1) * svcTrack.parentElement.clientWidth; // pestañas de Servicios
      B = pin.clientWidth;                                           // de Servicios a Un día
      C = window.innerHeight * 1.6;                                  // las horas del día
      total = A + B + C;
      hsEl.style.height = (pin.offsetHeight + total) + 'px';
      last = -1;
    };
    const render = () => {
      ticking = false;
      if (!on) return;
      const s = Math.min(Math.max(-hsEl.getBoundingClientRect().top, 0), total);
      if (Math.abs(s - last) < 0.5) return;
      last = s;
      const a = Math.min(s, A);
      const b = Math.min(Math.max(s - A, 0), B);
      const c = Math.min(Math.max(s - A - B, 0), C) / C;
      svcTrack.style.transform = `translate3d(${-a}px,0,0)`;
      track.style.transform = `translate3d(${-b}px,0,0)`;
      pin.style.setProperty('--hp', (s / total).toFixed(4));
      const si = Math.round(a / (A / (svcTabs.length - 1) || 1));
      if (si !== svcIdx) { svcIdx = si; services.kSelect(si); }
      dayBar.style.setProperty('--p', c.toFixed(4));
      day.classList.toggle('running', c > 0);
      const di = c > 0 ? Math.min(dayStops.length - 1, Math.floor(c * dayStops.length)) : -1;
      if (di !== dayIdx) { dayIdx = di; dayStops.forEach((li, k) => li.classList.toggle('on', k === di)); }
    };
    const topFor = (offset) => window.scrollY + hsEl.getBoundingClientRect().top + offset;
    const setOn = () => {
      on = hsMq.matches;
      document.documentElement.classList.toggle('hs-on', on);
      if (on) { services.classList.remove('auto'); svcIdx = -1; dayIdx = -2; measure(); render(); }
      else { hsEl.style.height = ''; svcTrack.style.transform = ''; track.style.transform = ''; }
    };
    window.addEventListener('scroll', () => { if (on && !ticking) { ticking = true; requestAnimationFrame(render); } }, { passive: true });
    window.addEventListener('resize', () => { if (on) { measure(); render(); } });
    hsMq.addEventListener('change', setOn);
    // Elegir una pestaña de Servicios baja hasta su posición
    svcTabs.forEach((t, i) => {
      const go = () => { if (on && svcIdx !== i) { svcIdx = i; window.scrollTo({ top: topFor(i * (A / (svcTabs.length - 1))), behavior: 'smooth' }); } };
      t.addEventListener('click', go);
      t.addEventListener('focus', go);
    });
    // Enlaces internos (#servicios, #un-dia, #svc-…): se baja hasta donde esa parte queda a la vista
    const offsetOf = (el) => {
      if (!el || !hsEl.contains(el)) return null;
      if (day.contains(el)) return A + B;
      const k = svcTabs.findIndex((t) => t.getAttribute('aria-controls') === el.id);
      return k > 0 ? k * (A / (svcTabs.length - 1)) : 0;
    };
    document.addEventListener('click', (e) => {
      if (!on) return;
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      let el = null;
      try { el = document.querySelector(a.getAttribute('href')); } catch (err) { return; }
      const off = offsetOf(el);
      if (off === null) return;
      e.preventDefault();
      history.pushState(null, '', a.getAttribute('href'));
      window.scrollTo({ top: topFor(off), behavior: 'smooth' });
    });
    // Con teclado: el foco en «Un día» lleva esa pantalla a la vista
    day.addEventListener('focusin', () => { if (on && last < A + B) window.scrollTo({ top: topFor(A + B), behavior: 'instant' }); });
    setOn();
    window.addEventListener('load', () => {
      if (!on) return;
      measure(); render();
      let el = null;
      try { el = location.hash.length > 1 ? document.querySelector(location.hash) : null; } catch (err) { /* hash no válido */ }
      const off = offsetOf(el);
      if (off !== null) window.scrollTo({ top: topFor(off), behavior: 'instant' });
    });
  }

  // Cifras con línea: un cuadro recorre la línea y enciende cada parada justo cuando pasa por ella.
  // Un solo reloj mueve el cuadro y las paradas, así nunca se desfasan. Arranca al entrar en pantalla.
  const runTrack = (facts, firstDelay) => {
    const stops = [...facts.querySelectorAll('li')];
    const TRAVEL_MS = 5600;
    const LOOP_MS = 7000;
    const HIT_MS = 300;
    let visible = false;
    let t0 = null;
    let delay = firstDelay;
    let lastP = -1;
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) { t0 = null; facts.classList.remove('running'); }
    }).observe(facts);
    const hit = (li) => {
      li.classList.add('hit');
      setTimeout(() => li.classList.remove('hit'), HIT_MS);
    };
    const tick = (now) => {
      requestAnimationFrame(tick);
      if (!visible) return;
      if (t0 === null) { t0 = now + delay; delay = 600; lastP = -1; }
      if (now < t0) return;
      const t = (now - t0) % LOOP_MS;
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
  };
  if (!reduceMotion && hasIO) {
    document.querySelectorAll('.facts').forEach((f) => runTrack(f, f.classList.contains('biz-facts') ? 1900 : 2200));
  }

  // Cifras: cuentan desde 0 la primera vez que aparecen en pantalla
  const COUNT_MS = 1800;
  const fmtCount = (n) => (n >= 1000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') : String(n));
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

  // Vista «Para empresas»: misma página. Con #empresas (o #empresas-…) se oculta la portada
  // y se muestra la vista; cualquier otro enlace interno vuelve a la portada.
  const landing = document.getElementById('contenido');
  const bizView = document.getElementById('empresas');
  if (landing && bizView) {
    const baseTitle = document.title;
    const bizTitle = bizView.querySelector('h1');
    bizTitle.tabIndex = -1;
    const isBiz = (h) => h === '#empresas' || h.startsWith('#empresas-');
    const jump = (el) => {
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
      else window.scrollTo({ top: 0, behavior: 'instant' });
    };
    const showView = () => {
      const h = location.hash;
      const toBiz = isBiz(h);
      const switched = toBiz !== landing.hidden;
      landing.hidden = toBiz;
      bizView.hidden = !toBiz;
      document.title = toBiz ? 'Kapital para empresas | Transporte de personal en Lima' : baseTitle;
      if (!switched) return;
      setMenu(false);
      header.classList.remove('away');
      let target = null;
      try { target = h && h !== '#top' && h !== '#empresas' ? document.querySelector(h) : null; } catch (e) { /* hash no válido */ }
      jump(target);
      if (toBiz && !target) bizTitle.focus({ preventScroll: true });
    };
    window.addEventListener('hashchange', showView);
    showView();
    // Toda la puerta de empresas lleva a la vista, no solo su botón
    const bizDoor = document.querySelector('.door-biz');
    bizDoor.addEventListener('click', (e) => { if (!e.target.closest('a,button')) location.hash = '#empresas'; });

    // Alta de empresa: valida aquí y crea la cuenta de cliente en la app web.
    // EMPRESA_API vacía = el alta automática aún no está activa en la app; no se envía nada.
    const APP_URL = 'https://kapital-routing-app-seven.vercel.app/';
    const EMPRESA_API = '';
    const bf = document.getElementById('empresa-form');
    const bmsg = bf.querySelector('.form-msg');
    const bbtn = bf.querySelector('button[type="submit"]');
    bf.elements.ver.addEventListener('change', (e) => {
      const type = e.target.checked ? 'text' : 'password';
      bf.elements.password.type = type;
      bf.elements.password2.type = type;
    });
    bf.elements.ruc.addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 11); });
    const say = (text, ok) => { bmsg.textContent = text; bmsg.classList.toggle('ok', Boolean(ok)); };
    const checks = [
      ['razon_social', (v) => v.length >= 2, 'Escribe la razón social de tu empresa.'],
      ['ruc', (v) => /^(10|15|16|17|20)\d{9}$/.test(v), 'El RUC debe tener 11 dígitos y empezar con 10, 15, 16, 17 o 20.'],
      ['contacto', (v) => v.length >= 3, 'Escribe tu nombre y apellido.'],
      ['correo', (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), 'Escribe un correo válido.'],
      ['telefono', (v) => v.replace(/\D/g, '').length >= 9, 'Escribe un celular de al menos 9 dígitos.'],
      ['servicio', (v) => v !== '', 'Elige el servicio de interés.'],
      ['colaboradores', (v) => v !== '', 'Elige cuántos colaboradores necesitas movilizar.'],
      ['usuario', (v) => /^[a-z0-9._@-]{4,40}$/i.test(v), 'El usuario debe tener de 4 a 40 caracteres, sin espacios.'],
      ['password', (v) => v.length >= 8, 'La contraseña debe tener al menos 8 caracteres.'],
      ['password2', (v) => v === bf.elements.password.value, 'Las contraseñas no coinciden.'],
    ];
    bf.addEventListener('submit', async (e) => {
      e.preventDefault();
      bf.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
      const val = (k) => String(bf.elements[k].value || '').trim();
      const bad = checks.find(([k, ok]) => !ok(k.startsWith('password') ? bf.elements[k].value : val(k)));
      if (bad) {
        bf.elements[bad[0]].setAttribute('aria-invalid', 'true');
        say(bad[2]);
        bf.elements[bad[0]].focus();
        return;
      }
      if (!bf.elements.acepto.checked) {
        bf.elements.acepto.setAttribute('aria-invalid', 'true');
        say('Acepta la política de privacidad para continuar.');
        bf.elements.acepto.focus();
        return;
      }
      if (!EMPRESA_API) {
        say('El alta en línea se activará muy pronto. Mientras tanto, escríbenos por WhatsApp y un asesor crea tu cuenta.');
        return;
      }
      const payload = {};
      ['razon_social', 'ruc', 'contacto', 'cargo', 'correo', 'telefono', 'servicio', 'colaboradores', 'turnos', 'sede', 'usuario'].forEach((k) => { payload[k] = val(k); });
      payload.password = bf.elements.password.value;
      bbtn.disabled = true;
      say('Creando tu cuenta…', true);
      try {
        const res = await fetch(EMPRESA_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.detail || 'No pudimos crear la cuenta. Inténtalo de nuevo.');
        say('¡Listo! Tu cuenta está creada. Te llevamos a la plataforma…', true);
        setTimeout(() => { location.href = APP_URL; }, 1400);
      } catch (err) {
        say(err instanceof TypeError ? 'No hay conexión con la plataforma. Inténtalo de nuevo en un momento.' : err.message);
        bbtn.disabled = false;
      }
    });

    // Avance del formulario: cada bloque se marca cuando sus datos obligatorios están bien
    const parts = [...bf.querySelectorAll('fieldset')];
    const marks = [...bf.querySelectorAll('.biz-progress li')];
    const okField = (k) => {
      const c = checks.find(([name]) => name === k);
      const v = k.startsWith('password') ? bf.elements[k].value : String(bf.elements[k].value || '').trim();
      return c ? c[1](v) : v !== '';
    };
    const syncProgress = () => parts.forEach((fs, i) => {
      const names = [...fs.querySelectorAll('[required]')].map((el) => el.name);
      marks[i]?.classList.toggle('done', names.length > 0 && names.every(okField));
    });
    bf.addEventListener('input', syncProgress);
    bf.addEventListener('change', syncProgress);

    // Título del hero: las palabras suben una a una
    if (!reduceMotion) {
      const words = bizTitle.textContent.trim().split(/\s+/);
      bizTitle.setAttribute('aria-label', bizTitle.textContent.trim());
      bizTitle.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true" style="--i:${i}">${w}</span>`).join(' ');
    }
    document.querySelectorAll('.biz-logos li').forEach((li, i) => li.style.setProperty('--i', i));

    // Beneficios: los íconos se dibujan (pathLength común)
    const grid = bizView.querySelector('.biz-grid');
    grid.querySelectorAll('svg path, svg circle').forEach((el) => el.setAttribute('pathLength', '100'));
  }

  // Monitoreo en vivo (portada y vista para empresas): un reloj de turno (05:05 a 06:00) mueve unidades,
  // paradas, lista, indicadores y actividad. Cada monitor lleva su propio reloj y lo apaga cuando no se ve.
  const initLive = (live) => {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = live.querySelector('.live-map');
    const gRoutes = svg.querySelector('.live-routes');
    const gVehs = svg.querySelector('.live-vehs');
    const list = live.querySelector('.live-list');
    const feed = live.querySelector('.live-feed ol');
    const clockEl = live.querySelector('[data-clock]');
    const pauseBtn = live.querySelector('.live-pause');
    const kpiRuta = live.querySelector('[data-kpi="ruta"]');
    const kpiBordo = live.querySelector('[data-kpi="bordo"]');
    const kpiLlegadas = live.querySelector('[data-kpi="llegadas"]');
    const T_START = 305; // 05:05
    const T_SHIFT = 360; // 06:00, ingreso a la sede
    const MS_PER_MIN = 420; // un minuto del turno en milisegundos reales
    const HOLD_MS = 4500; // pausa al cierre del turno antes de reiniciar
    const PICK_MIN = 1.2; // minutos que dura un recojo
    const FEED_MAX = 5;
    // Rutas calculadas sobre las vías reales de Lima (OpenStreetMap) hasta la sede en San Isidro.
    // stops: [fracción del recorrido, colaboradores, vía donde se recoge]
    const ROUTES = [
      { u: 'K-027', name: 'Ruta 1 · Callao', c: '#28b6a3', d: 'M42.2 181.1L42.1 184.1L43.4 191.9L42.8 201L41 209.8L39.4 214L62.1 223.1L102.3 242.7L110.3 244.4L144.6 245.2L149.1 245.8L159 248.9L205.4 266.1L208.9 268.2L211 273.4L216.2 277.8L262.4 309.2L353 296.2', dep: 310, dur: 40, stops: [[0,3,"Av. del Pescador"],[0.3,4,"Av. de La Marina 2535"],[0.55,3,"Av. de La Marina"],[0.8,2,"Av. Javier Prado"]] },
      { u: 'K-118', name: 'Ruta 2 · San Juan de Lurigancho', c: '#38bdf8', d: 'M438.6 17.8L431.2 25.3L414.1 44.2L410.8 51.8L408.4 60.3L408.2 65.5L407.1 70L406.4 77.2L404.1 86L400.3 88L387.7 97.7L381.1 99.9L372.1 104L368.1 106.6L363.9 106.9L339.6 153.8L340.1 161.1L343.4 186.5L337.4 187.3L342.7 227.2L342.5 229L340.9 232.5L345.1 243.6L348 266.7L345.2 278.8L339.8 298.1L353 296.2', dep: 318, dur: 39, stops: [[0,5,"Av. Próceres de la Independencia"],[0.33,6,"Av. 9 de Octubre"],[0.62,4,"Av. 28 de Julio"]] },
      { u: 'K-204', name: 'Ruta 3 · Ate', c: '#f472b6', d: 'M648.7 128.3L620.9 139.6L571.8 161.1L572 161.5L574.1 160.6L575.3 160.9L583.1 180.5L585.5 184.3L588.7 199.9L588.7 224.2L590 229.6L592.2 234.5L585.5 246.7L579.6 255.9L576.9 258.5L570.7 262.7L567.8 263.1L565.2 265.1L528.3 270.3L511.2 271.3L502.1 274.1L474.7 278.2L469.8 277.4L465.9 277.8L459.5 280.6L347.9 296.3L340 297.5L339.8 298.1L353 296.2', dep: 305, dur: 49, stops: [[0,2,"Av. Nicolás de Ayllón"],[0.24,3,"Av. Los Frutales"],[0.48,4,"Av. Javier Prado"],[0.7,2,"Av. Javier Prado"]] },
      { u: 'K-311', name: 'Ruta 4 · Chorrillos', c: '#818cf8', d: 'M387.1 463.9L386.2 431L364 427.3L359.9 409.9L357.5 403.1L356.5 398.2L357.1 386.8L358.1 381.3L355.7 362.4L352.1 350.7L352.3 340L339.2 342.1L332.6 299.1L353 296.2', dep: 320, dur: 31, stops: [[0,2,"Av. República de Panamá"],[0.38,3,"Av. Paseo de la República"],[0.7,2,"Av. Andrés Aramburú"]] },
    ];
    const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
    const el = (tag, attrs, parent) => {
      const n = document.createElementNS(NS, tag);
      Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
      if (parent) parent.appendChild(n);
      return n;
    };

    // Eventos del turno, en orden de hora: recojos, llegadas y avisos del supervisor
    const EVENTS = [
      { t: 306, c: '#94a3b8', text: 'Supervisor confirmó las 4 unidades del turno.' },
      { t: 334, c: '#94a3b8', text: 'Supervisor: tráfico en la Javier Prado, K-204 mantiene su hora.' },
    ];
    ROUTES.forEach((r) => {
      r.cap = r.stops.reduce((a, [, n]) => a + n, 0);
      r.arr = r.dep + r.dur;
      r.stops.forEach(([f, n, via]) => EVENTS.push({ t: r.dep + f * r.dur, c: r.c, text: `${r.u} recogió ${n} colaboradores · ${via}` }));
      EVENTS.push({ t: r.arr, c: r.c, text: `${r.u} llegó a tu sede, ${T_SHIFT - r.arr} min antes del ingreso.` });
    });
    EVENTS.push({ t: T_SHIFT, c: '#28b6a3', text: `Turno completo: ${ROUTES.length} de ${ROUTES.length} a tiempo. Reporte enviado al centro de costos.` });
    EVENTS.sort((a, b) => a.t - b.t);

    ROUTES.forEach((r) => {
      r.g = el('g', { class: 'rg' }, gRoutes);
      el('path', { d: r.d, class: 'trail', stroke: r.c }, r.g);
      r.line = el('path', { d: r.d, class: 'route', stroke: r.c }, r.g);
      el('path', { d: r.d, class: 'hit' }, r.g);
      r.stopEls = r.stops.map(() => el('rect', { width: 10, height: 10, class: 'stop', stroke: r.c, style: `color:${r.c}` }, r.g));
      r.veh = el('g', { class: 'veh', style: `color:${r.c}` }, gVehs);
      el('circle', { r: 13, class: 'halo' }, r.veh);
      el('rect', { x: -7, y: -7, width: 14, height: 14 }, r.veh);
      el('rect', { x: -24, y: -34, width: 48, height: 18, rx: 5, class: 'tag', stroke: r.c }, r.veh);
      el('text', { y: -21 }, r.veh).textContent = r.u;
      const li = document.createElement('li');
      li.style.setProperty('--c', r.c);
      li.innerHTML = `<b class="live-u">${r.u}</b><span class="live-r">${r.name}</span><span class="live-st" data-s="prog">Programada</span><span class="live-bar-p"><i></i></span><span class="live-pax"></span><span class="live-eta"></span>`;
      list.appendChild(li);
      r.row = li;
      r.st = li.querySelector('.live-st');
      r.bar = li.querySelector('.live-bar-p i');
      r.pax = li.querySelector('.live-pax');
      r.eta = li.querySelector('.live-eta');
      r.last = { pax: -1, s: '', eta: '', p: '', got: [], gone: null };
      r.at = (p) => {
        const f = p * r.n;
        const i = Math.min(r.n - 1, Math.floor(f));
        const k = f - i;
        const o = i * 2;
        return [r.pts[o] + (r.pts[o + 2] - r.pts[o]) * k, r.pts[o + 1] + (r.pts[o + 3] - r.pts[o + 1]) * k];
      };
    });

    // Resaltado: al pasar por una fila o por una ruta, se destaca esa unidad y se atenúan las demás
    const focus = (u) => {
      live.classList.toggle('focusing', Boolean(u));
      ROUTES.forEach((r) => {
        const on = r.u === u;
        r.g.classList.toggle('on', on);
        r.veh.classList.toggle('on', on);
        r.row.classList.toggle('on', on);
      });
    };
    ROUTES.forEach((r) => {
      [r.row, r.g, r.veh].forEach((n) => {
        n.addEventListener('pointerenter', () => focus(r.u));
        n.addEventListener('pointerleave', () => focus(null));
      });
    });

    // Cada ruta se recorre una sola vez y se guarda como tabla de puntos: luego mover una unidad
    // es leer la tabla, sin volver a medir el trazo en cada cuadro.
    let measured = false;
    const STEP = 2; // un punto cada 2 unidades del mapa
    const measure = () => {
      ROUTES.forEach((r) => {
        r.len = r.line.getTotalLength();
        r.line.style.strokeDasharray = r.len;
        const n = Math.max(2, Math.ceil(r.len / STEP));
        r.pts = new Float32Array((n + 1) * 2);
        for (let i = 0; i <= n; i++) {
          const pt = r.line.getPointAtLength((i / n) * r.len);
          r.pts[i * 2] = pt.x;
          r.pts[i * 2 + 1] = pt.y;
        }
        r.n = n;
        r.stopEls.forEach((s, i) => {
          const [x, y] = r.at(r.stops[i][0]);
          s.setAttribute('x', x - 5);
          s.setAttribute('y', y - 5);
        });
      });
      measured = true;
    };
    const bump = (node, text) => {
      if (node.textContent === text) return;
      node.textContent = text;
      node.classList.add('bump');
      setTimeout(() => node.classList.remove('bump'), 500);
    };
    let shown = -1;
    const renderFeed = (t, animate) => {
      const done = EVENTS.filter((e) => e.t <= t);
      if (done.length === shown) return;
      const fresh = animate && done.length > shown && shown >= 0;
      shown = done.length;
      feed.innerHTML = done.slice(-FEED_MAX).reverse().map((e, i) =>
        `<li class="${fresh && i === 0 ? 'new' : ''}" style="--c:${e.c}"><time>${hhmm(e.t)}</time><span>${e.text}</span></li>`).join('');
    };
    const render = (t, animate) => {
      if (!measured) measure();
      const hh = hhmm(Math.min(t, T_SHIFT));
      if (clockEl.textContent !== hh) clockEl.textContent = hh;
      let enRuta = 0;
      let recogidos = 0;
      let llegadas = 0;
      const total = ROUTES.reduce((a, r) => a + r.cap, 0);
      ROUTES.forEach((r) => {
        const p = Math.min(1, Math.max(0, (t - r.dep) / r.dur));
        const started = t >= r.dep;
        const arrived = p >= 1;
        const pk = p.toFixed(4);
        if (pk !== r.last.p) {
          const [x, y] = r.at(p);
          r.veh.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
          r.line.style.strokeDashoffset = (r.len * (1 - p)).toFixed(1);
            r.last.p = pk;
        }
        if (arrived !== r.last.gone) { r.veh.classList.toggle('gone', arrived); r.last.gone = arrived; }
        let pax = 0;
        let picking = false;
        r.stops.forEach(([f, n], i) => {
          const got = started && p >= f;
          if (got !== r.last.got[i]) { r.stopEls[i].classList.toggle('got', got); r.last.got[i] = got; }
          if (got) pax += n;
          const stopT = r.dep + f * r.dur;
          if (got && t - stopT < PICK_MIN && !arrived) picking = true;
        });
        let s = 'ruta';
        if (!started) s = 'prog';
        else if (arrived) s = 'sede';
        else if (picking) s = 'recojo';
        recogidos += pax;
        if (arrived) llegadas += 1;
        else if (started) enRuta += 1;
        if (s !== r.last.s) {
          r.st.dataset.s = s;
          r.st.textContent = { prog: 'Programada', sede: 'En sede', recojo: 'Recogiendo', ruta: 'En ruta' }[s];
          r.last.s = s;
        }
        if (pax !== r.last.pax) {
          if (animate && pax > r.last.pax && r.last.pax >= 0) {
            r.row.classList.add('flash');
            setTimeout(() => r.row.classList.remove('flash'), 700);
          }
          r.pax.textContent = `${pax}/${r.cap} a bordo`;
          r.last.pax = pax;
        }
        let eta = `Llega ${hhmm(r.arr)} · ${T_SHIFT - r.arr} min antes`;
        if (!started) eta = `Sale ${hhmm(r.dep)}`;
        else if (arrived) eta = `Llegó ${hhmm(r.arr)} · ${T_SHIFT - r.arr} min antes`;
        if (eta !== r.last.eta) { r.eta.textContent = eta; r.last.eta = eta; }
      });
      bump(kpiRuta, String(enRuta));
      bump(kpiBordo, `${recogidos} de ${total}`);
      bump(kpiLlegadas, `${llegadas} de ${ROUTES.length}`);
      renderFeed(t, animate);
    };

    const TURN_MS = (T_SHIFT - T_START) * MS_PER_MIN;
    const timeAt = (ms) => {
      const k = ms % (TURN_MS + HOLD_MS);
      return k >= TURN_MS ? T_SHIFT : T_START + k / MS_PER_MIN;
    };
    if (reduceMotion || !hasIO) {
      // Vista fija a las 05:42, dibujada cuando el monitor se ve por primera vez
      const draw = () => { if (live.offsetParent) render(342, false); };
      window.addEventListener('hashchange', draw);
      draw();
      return;
    }
    let visible = false;
    let paused = false;
    let clock = 0;
    let prev = null;
    let lastT = T_START;
    let lastDraw = -Infinity;
    let raf = 0;
    const FRAME_MS = 32; // ~30 cuadros por segundo: el movimiento sigue fluido y cuesta la mitad
    const loop = (now) => {
      raf = 0;
      if (!visible || paused) { prev = null; return; } // fuera de pantalla el reloj se apaga del todo
      raf = requestAnimationFrame(loop);
      const dt = prev === null ? 0 : Math.min(now - prev, 100);
      prev = now;
      clock += dt;
      if (now - lastDraw < FRAME_MS) return;
      lastDraw = now;
      const t = timeAt(clock);
      if (t < lastT) { shown = -1; ROUTES.forEach((r) => { r.last.pax = -1; }); } // nuevo turno
      lastT = t;
      render(t, true);
    };
    const start = () => { if (!raf && visible && !paused) raf = requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      live.classList.toggle('on', visible);
      start();
    }, { threshold: 0.15 }).observe(live);
    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.textContent = paused ? 'Reanudar' : 'Pausar';
      live.classList.toggle('paused', paused);
      start();
    });

  };
  document.querySelectorAll('.live').forEach(initLive);

  // Liquid glass: refracción en los bordes de botones y avisos de vidrio (el menú tiene su propio vidrio).
  // Solo Chromium aplica backdrop-filter:url(); Safari y Firefox se quedan con el vidrio esmerilado.
  // El mapa de desplazamiento se dibuja según el tamaño real de cada capa y se activa recién al estar listo.
  if (navigator.userAgentData && !matchMedia('(prefers-reduced-transparency: reduce)').matches) {
    const NS = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('aria-hidden', 'true');
    defs.setAttribute('width', '0');
    defs.setAttribute('height', '0');
    defs.style.position = 'absolute';
    document.body.appendChild(defs);
    const lens = (el, id, bezel, scale) => {
      if (!el) return null;
      const f = document.createElementNS(NS, 'filter');
      const img = document.createElementNS(NS, 'feImage');
      const disp = document.createElementNS(NS, 'feDisplacementMap');
      f.id = id;
      for (const [k, v] of Object.entries({ x: 0, y: 0, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, v);
      img.setAttribute('result', 'map');
      img.setAttribute('preserveAspectRatio', 'none');
      for (const [k, v] of Object.entries({ in: 'SourceGraphic', in2: 'map', scale, xChannelSelector: 'R', yChannelSelector: 'G' })) disp.setAttribute(k, v);
      f.append(img, disp);
      defs.appendChild(f);
      const draw = () => {
        const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
        if (!w || !h) return;
        const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        const data = ctx.createImageData(w, h);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const px = x + .5 - w / 2, py = y + .5 - h / 2;
            const qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
            let d, nx = 0, ny = 0;
            if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); d = r - l; nx = qx / l * Math.sign(px); ny = qy / l * Math.sign(py); }
            else if (qx > qy) { d = w / 2 - Math.abs(px); nx = Math.sign(px); }
            else { d = h / 2 - Math.abs(py); ny = Math.sign(py); }
            const t = d < 0 ? 0 : Math.max(0, 1 - d / bezel);
            const m = t * t;
            const i = (y * w + x) * 4;
            data.data[i] = Math.round(128 * (1 - m * nx));
            data.data[i + 1] = Math.round(128 * (1 - m * ny));
            data.data[i + 2] = 128;
            data.data[i + 3] = 255;
          }
        }
        ctx.putImageData(data, 0, 0);
        img.setAttribute('href', c.toDataURL());
        for (const n of [f, img]) { n.setAttribute('width', w); n.setAttribute('height', h); }
      };
      draw();
      new ResizeObserver(draw).observe(el);
      return f;
    };
    let n = 0;
    const ok = [
      ['.btn-wa', 14, 28],
      ['.door-biz .door-link', 12, 24],
      ['.biz-back', 10, 20],
      ['.door-drv .btn-light', 14, 28],
      ['.svc-chip', 14, 28],
    ].flatMap(([sel, bezel, scale]) => [...document.querySelectorAll(sel)].map((el) => {
      const id = `lg-${n++}`;
      el.style.setProperty('--lg', `url(#${id})`);
      return lens(el, id, bezel, scale);
    }));
    if (ok.some(Boolean)) root.classList.add('lg-refract');
  }

  document.getElementById('year').textContent = new Date().getFullYear();
})();
