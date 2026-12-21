// Movimiento de la página. Sin este archivo el sitio funciona igual, pero quieto.
(() => {
  const root = document.documentElement;
  const $ = (q) => document.querySelector(q);

  // Filtro de proyectos
  const filter = $('.filter');
  if (filter) {
    filter.hidden = false;
    filter.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      filter.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      document.querySelectorAll('[data-tipo]').forEach((el) => {
        el.hidden = b.dataset.filtro !== 'todos' && el.dataset.tipo !== b.dataset.filtro;
        el.classList.add('seen');
      });
    });
  }

  // Copiar el email
  const copy = $('[data-copiar]');
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(copy.dataset.copiar); copy.textContent = 'Email copiado'; }
      catch { copy.textContent = 'No se pudo copiar'; }
      setTimeout(() => { copy.textContent = 'Copiar email'; }, 2000);
    });
  }

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { root.classList.remove('enter'); return; }
  root.classList.add('js');

  // Títulos que giran: se separan en letras (los lectores de pantalla leen el título entero)
  document.querySelectorAll('.spin').forEach((h) => {
    const text = h.textContent.trim();
    let i = 0;
    h.setAttribute('aria-label', text);
    h.innerHTML = text.split(' ').map((w) => `<span class="w" aria-hidden="true">${[...w].map((l) => `<span class="l" style="--i:${i++}">${l}</span>`).join('')}</span>`).join(' ');
  });

  // 1. Lo que aparece una sola vez al entrar en pantalla
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -15% 0px' });
  document.querySelectorAll('.rise, .spin, .bigs li, .index tbody tr, .case__photo, .case__lead, .points li, .about, .tools, .contact__mail').forEach((el) => { if (!el.closest('.scene')) io.observe(el); });
  // Al final de la página ya no queda más para bajar: se muestra todo
  const showEnd = () => {
    if (innerHeight + scrollY >= root.scrollHeight - 4) document.querySelectorAll('.rise, main > :not(.scene) .spin, .points li, .index tbody tr').forEach((el) => el.classList.add('seen'));
  };

  addEventListener('scroll', showEnd, { passive: true });
  addEventListener('load', showEnd);

  // 2. La escena fija del comienzo (solo en la portada)
  if ($('.scene')) {
  const scene = $('.scene'), view = $('.scene__view'), hero = $('.hero'), circle = $('.dot'), stages = $('.stages');
  const rows = [...stages.querySelectorAll('li')], title = stages.querySelector('h2');
  const dot = $('.mass').lastElementChild;
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const inOut = (t) => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  const FLOOD = 0.9, START = 1, STEP = 0.5; // en pantallas de scroll
  let box, pinned = false, queued = false;

  function measure() {
    root.classList.add('pinned');
    // Si las etapas no entran en la pantalla, la escena no se fija
    pinned = stages.firstElementChild.offsetHeight + 32 <= innerHeight && hero.scrollHeight <= hero.clientHeight + 1;
    root.classList.toggle('pinned', pinned);
    if (!pinned) { title.classList.add('seen'); stages.style.visibility = hero.style.visibility = ''; return; }
    // Lugar exacto del punto de "obra."
    const ctx = document.createElement('canvas').getContext('2d'), cs = getComputedStyle(dot);
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = ctx.measureText('.'), r = dot.getBoundingClientRect(), v = view.getBoundingClientRect();
    const base = document.createElement('span');
    base.style.cssText = 'display:inline-block;width:0;height:0';
    dot.append(base);
    const y = base.getBoundingClientRect().bottom - v.top;
    base.remove();
    // Centro y radio del punto; "far" es la esquina más lejana, para cubrir toda la pantalla
    const x = r.left - v.left + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
    const cy = y - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    const rad = (m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 2 + 1;
    box = { x, y: cy, rad, far: Math.hypot(Math.max(x, v.width - x), Math.max(cy, v.height - cy)) + 2 };
    draw();
  }

  function draw() {
    queued = false;
    showEnd();
    if (!pinned) return;
    const p = -scene.getBoundingClientRect().top / innerHeight;
    const k = inOut(clamp(p / FLOOD));
    circle.style.clipPath = `circle(${box.rad + (box.far - box.rad) * k}px at ${box.x}px ${box.y}px)`;
    hero.style.visibility = p >= FLOOD ? 'hidden' : '';
    stages.style.visibility = p > FLOOD - 0.1 ? 'visible' : 'hidden';
    // El título gira cada vez que el círculo termina de llenar la pantalla
    title.classList.toggle('seen', p > FLOOD - 0.04);
    const thin = innerWidth <= 640 ? 220 : 100; // en el celular, la línea fina necesita más cuerpo
    rows.forEach((row, i) => {
      const drawn = clamp((p - FLOOD + 0.05 - i * 0.05) / 0.25);
      const built = clamp((p - START - 0.1 - i * STEP) / STEP);
      row.style.setProperty('--line', drawn);
      row.firstElementChild.style.opacity = drawn;
      row.style.setProperty('--weight', Math.round(thin + (500 - thin) * built));
      row.style.setProperty('--text', clamp(built * 2));
    });
  }

  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', queue, { passive: true });
  let width = 0;
  addEventListener('resize', () => { if (innerWidth !== width || innerWidth > 800) { width = innerWidth; measure(); } });
  width = innerWidth;

  document.fonts.load('600 100px Jost').catch(() => {}).then(measure);
  }

  // 3. El círculo que sigue al mouse (solo con mouse; el cursor normal se sigue viendo)
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const c = document.createElement('div');
    c.className = 'cursor';
    c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<span>Ver</span>';
    document.body.append(c);
    let mx = 0, my = 0, x = 0, y = 0, last = 0, running = false;
    const look = () => {
      const el = document.elementFromPoint(mx, my);
      c.classList.toggle('link', !!el?.closest('a, button'));
      const ver = el?.closest('[data-ver]');
      c.classList.toggle('view', !!ver);
      c.classList.toggle('photo', !!ver?.dataset.foto);
      if (ver?.dataset.foto) c.style.setProperty('--foto', `url("${new URL(ver.dataset.foto, location.href)}")`);
      c.classList.toggle('over-btn', !!el?.closest('.btn, .filter button, .copy'));
      c.classList.toggle('light', !!el?.closest('.stages, .contact, .dot, .case__head, .next, .dark'));
    };
    const follow = (now) => {
      const f = 1 - Math.exp(-Math.min(now - last, 50) / 90); // mismo retraso en cualquier pantalla
      last = now; x += (mx - x) * f; y += (my - y) * f;
      c.style.transform = `translate(${x}px, ${y}px)`;
      running = Math.hypot(mx - x, my - y) > 0.2;
      if (running) requestAnimationFrame(follow);
    };
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      if (!c.classList.contains('on')) { x = mx; y = my; c.classList.add('on'); }
      look();
      if (!running) { running = true; last = performance.now(); requestAnimationFrame(follow); }
    }, { passive: true });
    addEventListener('scroll', () => { if (c.classList.contains('on')) requestAnimationFrame(look); }, { passive: true });
    root.addEventListener('pointerleave', () => c.classList.remove('on'));
  }

  // 4. El paso de una página a otra
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/^(https?|file):$/.test(url.protocol) || url.pathname === location.pathname) return;
    e.preventDefault();
    const r = a.getBoundingClientRect(), x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
    const v = document.createElement('div');
    v.className = 'veil';
    v.style.setProperty('--x', `${x}px`);
    v.style.setProperty('--y', `${y}px`);
    v.style.setProperty('--far', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 2}px`);
    document.body.append(v);
    v.offsetWidth;
    v.classList.add('full');
    try { sessionStorage.paso = '1'; } catch {}
    setTimeout(() => { location.href = url.href; }, 490);
  });
  // Al volver con el botón "atrás", se saca el círculo que quedó puesto
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    document.querySelectorAll('.veil').forEach((v) => v.remove());
    try { sessionStorage.removeItem('paso'); } catch {}
  });
})();
