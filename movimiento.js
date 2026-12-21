// Movimiento de la página. Sin este archivo el sitio funciona igual, pero quieto.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  const $ = (q) => document.querySelector(q);
  root.classList.add('js');

  // 1. Lo que aparece una sola vez al entrar en pantalla
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -15% 0px' });
  document.querySelectorAll('.work > h2, .project, .index h3, .index tbody tr, .about, .tools, .contact h2, .contact__mail').forEach((el) => io.observe(el));
  // Al final de la página ya no queda más para bajar: se muestra todo
  const showEnd = () => {
    if (innerHeight + scrollY >= root.scrollHeight - 4) document.querySelectorAll('.contact h2, .contact__mail').forEach((el) => el.classList.add('seen'));
  };

  // 2. La escena fija del comienzo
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
    if (!pinned) { stages.style.visibility = hero.style.visibility = ''; return; }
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
    title.style.opacity = clamp((p - FLOOD + 0.1) / 0.2);
    const thin = innerWidth <= 640 ? 220 : 100; // en el celular, la línea fina necesita más cuerpo
    rows.forEach((row, i) => {
      const drawn = clamp((p - FLOOD + 0.05 - i * 0.05) / 0.25);
      const built = clamp((p - START - 0.1 - i * STEP) / STEP);
      row.style.setProperty('--line', drawn);
      row.firstElementChild.style.opacity = drawn;
      row.style.setProperty('--weight', Math.round(thin + (850 - thin) * built));
      row.style.setProperty('--text', clamp(built * 2));
    });
  }

  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', queue, { passive: true });
  let width = 0;
  addEventListener('resize', () => { if (innerWidth !== width || innerWidth > 800) { width = innerWidth; measure(); } });
  width = innerWidth;

  // 3. El círculo que sigue al mouse (solo con mouse; el cursor normal se sigue viendo)
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const c = document.createElement('div');
    c.className = 'cursor';
    c.setAttribute('aria-hidden', 'true');
    document.body.append(c);
    let mx = 0, my = 0, x = 0, y = 0, last = 0, running = false;
    const look = () => {
      const el = document.elementFromPoint(mx, my);
      c.classList.toggle('link', !!el?.closest('a, button'));
      c.classList.toggle('over-btn', !!el?.closest('.btn'));
      c.classList.toggle('light', !!el?.closest('.stages, .contact, .dot'));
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

  // "Enfoque" lleva al momento en que las etapas ya están construidas
  const toStages = () => scrollTo(0, scrollY + scene.getBoundingClientRect().top + innerHeight * (START + 0.1 + STEP * 4));
  document.querySelectorAll('a[href="#metodologia"]').forEach((a) => a.addEventListener('click', (e) => {
    if (pinned) { e.preventDefault(); history.pushState(null, '', '#metodologia'); toStages(); }
  }));
  document.fonts.load('850 100px Jost').catch(() => {}).then(() => {
    measure();
    if (pinned && location.hash === '#metodologia') toStages();
    else if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  });
})();
