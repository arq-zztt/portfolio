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

  // 1. Una sola entrada suave, la primera vez que algo se ve
  const items = document.querySelectorAll('.rise, .bigs li, .index table, .case__photo, .case__lead, .case__body dl, .points, .portrait, .about > p, .tools');
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach((el) => { el.classList.add('reveal'); io.observe(el); });
  // Al final de la página ya no queda más para bajar: se muestra todo
  const showEnd = () => {
    if (innerHeight + scrollY >= root.scrollHeight - 4) items.forEach((el) => el.classList.add('seen'));
  };
  addEventListener('scroll', showEnd, { passive: true });
  addEventListener('load', showEnd);

  // 2. La escena fija del comienzo (solo en la portada)
  if ($('.scene')) {
  const scene = $('.scene'), view = $('.scene__view'), hero = $('.hero'), circle = $('.dot'), stages = $('.stages');
  const rows = [...stages.querySelectorAll('li')], title = stages.querySelector('h2');
  const dot = $('.punto'), face = $('.hero__face');
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const inOut = (t) => t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const FLOOD = 0.8, START = 0.8, STEP = 0.24; // en pantallas de scroll
  let box, pinned = false, queued = false;

  function measure() {
    root.classList.add('pinned');
    // Si las etapas no entran en la pantalla, la escena no se fija
    pinned = stages.firstElementChild.offsetHeight + 32 <= innerHeight && hero.scrollHeight <= hero.clientHeight + 24;
    root.classList.toggle('pinned', pinned);
    if (!pinned) {
      stages.style.visibility = hero.style.visibility = title.style.opacity = '';
      rows.forEach((row) => { row.style.opacity = ''; });
      return;
    }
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
    // La foto se desliza dentro de su marco mientras se baja
    face.style.setProperty('--shift', clamp(scrollY / (innerHeight * 0.7)));
    if (!pinned) return;
    const p = -scene.getBoundingClientRect().top / innerHeight;
    const k = inOut(clamp(p / FLOOD));
    circle.style.clipPath = `circle(${box.rad + (box.far - box.rad) * k}px at ${box.x}px ${box.y}px)`;
    // El punto arranca claro y se oscurece a medida que crece
    circle.style.background = `color-mix(in oklab, var(--color-field) ${Math.round(clamp(k * 1.6) * 100)}%, var(--color-point))`;
    hero.style.visibility = p >= FLOOD ? 'hidden' : '';
    stages.style.visibility = p > FLOOD - 0.05 ? 'visible' : 'hidden';
    title.style.opacity = clamp((p - FLOOD + 0.05) / 0.15);
    rows.forEach((row, i) => { row.style.opacity = clamp((p - START - i * STEP) / STEP); });
  }

  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', queue, { passive: true });
  let width = 0;
  addEventListener('resize', () => { if (innerWidth !== width || innerWidth > 800) { width = innerWidth; measure(); } });
  width = innerWidth;

  document.fonts.load('600 100px Jost').catch(() => {}).then(measure);
  }

  // 3. El punto que sigue al mouse (solo con mouse; el cursor normal se sigue viendo)
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const c = document.createElement('div');
    c.className = 'cursor';
    c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<span></span>';
    document.body.append(c);
    let mx = 0, my = 0, x = 0, y = 0, last = 0, running = false;
    const look = () => {
      const el = document.elementFromPoint(mx, my);
      const foto = el?.closest('[data-foto]')?.dataset.foto;
      c.classList.toggle('photo', !!foto);
      if (foto) c.firstElementChild.style.backgroundImage = `url("${foto}")`;
      c.classList.toggle('over-btn', !!el?.closest('.btn, .filter button, .copy'));
      c.classList.toggle('light', !!el?.closest('.stages, .contact, .dot, .case__head, .next, .dark'));
    };
    const follow = (now) => {
      const f = 1 - Math.exp(-Math.min(now - last, 50) / 45); // mismo retraso en cualquier pantalla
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
    root.classList.add('leave');
    try { sessionStorage.paso = '1'; } catch {}
    setTimeout(() => { location.href = url.href; }, 170);
  });
  // Al volver con el botón "atrás", la página vuelve a verse
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    root.classList.remove('leave');
    try { sessionStorage.removeItem('paso'); } catch {}
  });
})();
