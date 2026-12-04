(() => {
  'use strict';

  // WhatsApp de Kapital (formato internacional, sin "+"). Confirmar que este es el número de WhatsApp.
  const WA_NUMBER = '51999819871';
  const waUrl = (text) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;

  // Enlaces de WhatsApp con mensaje prellenado
  document.querySelectorAll('[data-wa]').forEach((a) => {
    a.href = waUrl(a.dataset.wa);
  });

  // Menú móvil
  const btn = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  const setMenu = (open) => {
    menu.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  };
  btn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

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
      msg.textContent = 'Completa nombre, empresa y servicio de interés.';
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

  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  document.getElementById('year').textContent = new Date().getFullYear();
})();
