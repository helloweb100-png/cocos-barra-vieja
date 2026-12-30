/* ==========================================================================
   Cocos Barra Vieja · script.js
   Motor de scroll, cargador, hero, productos, formulario y WhatsApp.
   Todo es mejora progresiva: sin JS (o sin anime.js) la página se ve completa.
   ========================================================================== */

/* Número de WhatsApp (formato internacional sin "+"). Vacío = se oculta todo lo de WhatsApp. */
const WHATSAPP_NUMERO = "525642651560";

(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mqDesk = matchMedia('(min-width: 900px)');
  const mqWide = matchMedia('(min-width: 1024px)');
  if (RM) root.classList.add('rm');

  /* ---------- Bucle maestro: un solo requestAnimationFrame ---------- */
  const tickers = [];
  let last = performance.now();
  function loop(t) {
    const dt = Math.min(48, t - last); last = t;
    for (const tk of tickers) if (tk.active) tk.fn(t, dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- WhatsApp ---------- */
  const WA_OK = /^\d{10,15}$/.test(WHATSAPP_NUMERO);
  const waUrl = (txt) => `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(txt)}`;
  function setupWhatsApp() {
    const links = $$('[data-wa]');
    if (!WA_OK) {
      links.forEach(a => { a.hidden = true; });
      $$('.wa-only').forEach(b => { b.hidden = true; });
      const nw = $('#no-wa'); if (nw) nw.hidden = false;
      return;
    }
    links.forEach(a => {
      const what = a.dataset.wa;
      const msg = what === 'pedido'
        ? 'Hola, quiero armar mi pedido en Cocos Barra Vieja. ¿Me ayudan con disponibilidad y precio?'
        : `Hola, quiero ${what} de Cocos Barra Vieja. ¿Me confirman disponibilidad y precio?`;
      a.href = waUrl(msg);
      a.target = '_blank';
      a.rel = 'noopener';
    });
    const wrap = $('#wa-wrap'), fl = $('#wa-float'), bub = $('#wa-bubble');
    if (wrap && fl) {
      fl.href = waUrl('Hola, quiero información de Cocos Barra Vieja');
      wrap.hidden = false;
      setTimeout(() => bub && bub.classList.add('show'), 4000);
      setTimeout(() => bub && bub.classList.remove('show'), 11000);
      fl.addEventListener('click', () => bub && bub.classList.remove('show'));
    }
  }
  setupWhatsApp();

  /* ---------- Cargador «Abriendo coco» ---------- */
  const loader = $('#loader');
  let loaderEnded = false;
  function endLoader() {
    if (loaderEnded) return; loaderEnded = true;
    root.classList.remove('loading');
    if (loader) {
      loader.classList.add('done');
      setTimeout(() => { loader.style.display = 'none'; }, 700);
    }
    document.dispatchEvent(new Event('loader:done'));
  }
  (function runLoader() {
    if (!loader || RM) { endLoader(); return; }
    const pct = $('#l-pct'), coco = $('#l-coco');
    const t0 = performance.now(), DUR = 1400;
    (function step(now) {
      const k = clamp((now - t0) / DUR);
      if (pct) pct.textContent = Math.round(k * 100);
      if (now - t0 > 1200 && coco) coco.classList.add('split');
      if (k < 1) requestAnimationFrame(step);
    })(t0);
    setTimeout(endLoader, 1550);
    setTimeout(endLoader, 2200); // respaldo
  })();

  /* ---------- Entrada del hero ---------- */
  const hero = $('#inicio');
  let heroIn = false;
  function enterHero() {
    if (heroIn) return; heroIn = true;
    hero.classList.add('hero-in');
    const h1 = $('#h1'); if (h1) h1.classList.add('in');
  }
  document.addEventListener('loader:done', enterHero);
  setTimeout(enterHero, 3300);

  /* ---------- Revelados con IntersectionObserver + respaldo por geometría ---------- */
  const revealEls = $$('[data-reveal],[data-split]:not([data-hold])');
  function show(el) {
    if (el.classList.contains('in')) return;
    if (el.dataset.delay) el.style.setProperty('--d', el.dataset.delay + 'ms');
    el.classList.add('in');
    if (io) io.unobserve(el);
  }
  let io = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) show(e.target); });
    }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(el => io.observe(el));
  }
  function geoReveal() {
    const vh = innerHeight;
    for (const el of revealEls) {
      if (el.classList.contains('in')) continue;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) show(el);
    }
  }
  if (RM) revealEls.forEach(show);

  /* ---------- Contadores (anime.js si existe) ---------- */
  const counters = $$('[data-count]');
  function runCount(el) {
    if (el.dataset.done) return; el.dataset.done = '1';
    const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0);
    const o = { v: 0 };
    const fmt = v => v.toFixed(dec);
    if (RM) { el.textContent = fmt(to); return; }
    if (window.anime) {
      window.anime({ targets: o, v: to, duration: 1800, easing: 'easeOutExpo', update: () => { el.textContent = fmt(o.v); }, complete: () => { el.textContent = fmt(to); } });
    } else {
      const t0 = performance.now();
      (function s(now) {
        const k = clamp((now - t0) / 1600), e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(to * e);
        if (k < 1) requestAnimationFrame(s); else el.textContent = fmt(to);
      })(t0);
    }
  }
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); } }), { threshold: 0.4 });
    counters.forEach(c => cio.observe(c));
  } else counters.forEach(runCount);

  /* ---------- Manifiesto: palabras que se encienden + píldoras-foto ---------- */
  const mText = $('#manifest-text');
  const words = [];
  const pills = [];
  if (mText) {
    const nodes = Array.from(mText.childNodes);
    mText.textContent = '';
    nodes.forEach(n => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { mText.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span');
          s.className = 'w'; s.textContent = part;
          mText.appendChild(s); words.push(s);
        });
      } else {
        mText.appendChild(n);
        if (n.matches && n.matches('[data-pill]')) pills.push({ el: n, idx: words.length });
      }
    });
  }
  let lastCount = -1;
  function tickManifest(p) {
    const N = words.length; if (!N) return;
    const count = p * (N + 4);
    const c = Math.floor(count);
    if (c !== lastCount) {
      for (let i = 0; i < N; i++) words[i].classList.toggle('on', i < count);
      lastCount = c;
    }
    pills.forEach(pl => pl.el.style.setProperty('--pe', clamp((count - pl.idx) / 2).toFixed(3)));
  }
  if (RM) words.forEach(w => w.classList.add('on'));

  /* ---------- Motor de escenas: --p de 0 a 1 por escena ---------- */
  const sceneSel = $$('[data-scene]');
  const scenes = sceneSel.map(el => ({
    el, type: el.dataset.scene,
    from: parseFloat(el.dataset.from || 0), to: parseFloat(el.dataset.to || 1),
    p: -1, tick: null
  }));
  const byId = id => scenes.find(s => s.el.id === id);
  let prodTravel = 0;

  /* Anatomía */
  const anat = byId('el-coco');
  if (anat) {
    const nEl = $('#anat-n');
    anat.tick = (p) => {
      const st = p < 0.33 ? 1 : p < 0.66 ? 2 : 3;
      if (anat.el.dataset.step !== String(st)) {
        anat.el.dataset.step = st;
        if (nEl) nEl.textContent = '0' + st;
      }
    };
  }
  /* Manifiesto */
  const man = byId('nuestra-barra'); if (man) man.tick = tickManifest;
  /* Hero: parallax interno por scroll */
  const heroS = byId('inicio');
  const archImg = $('#arch-img');
  if (heroS) heroS.tick = (p) => { if (archImg) archImg.style.setProperty('--sy', clamp((p - 0.25) * -14, -6, 6).toFixed(2)); };
  /* Productos */
  const prodS = scenes.find(s => s.el.id === 'prod-scene');
  const track = $('#track');
  const prodN = $('#prod-n');
  if (prodS) prodS.tick = (p) => {
    if (track) track.style.setProperty('--tx', (-p * prodTravel).toFixed(1) + 'px');
    if (prodN) prodN.textContent = String(Math.min(8, Math.round(p * 7) + 1)).padStart(2, '0');
  };
  function layoutProducts() {
    if (!prodS || !track) return;
    if (mqWide.matches && !root.classList.contains('rm')) {
      const wrap = track.parentElement;
      const pad = parseFloat(getComputedStyle(wrap).paddingLeft) || 0;
      prodTravel = Math.max(0, track.scrollWidth - innerWidth + pad * 2);
      prodS.el.style.height = (prodTravel + innerHeight) + 'px';
    } else {
      prodTravel = 0;
      prodS.el.style.height = '';
      track.style.setProperty('--tx', '0px');
    }
    prodS.p = -1;
  }
  /* Expansión */
  const expS = byId('costa');
  if (expS) {
    const ease = k => 1 - Math.pow(1 - k, 3);
    expS.tick = (p) => {
      const e = ease(Math.min(1, p * 1.5));
      expS.el.style.setProperty('--e', e.toFixed(4));
      expS.el.classList.toggle('txt-on', e > 0.7);
    };
    expS.el.style.setProperty('--e', '0');
  }
  /* Flujo de pedido */
  const flowS = scenes.find(s => s.el.classList.contains('flow'));
  const nodes = $$('[data-lit]');
  if (flowS) flowS.tick = (p) => {
    nodes.forEach(n => n.classList.toggle('lit', p >= parseFloat(n.dataset.lit)));
  };
  if (RM) nodes.forEach(n => n.classList.add('lit'));

  function fixedDisabled(s) {
    return RM || (s.el.id === 'prod-scene' && !(mqWide.matches));
  }
  function setP(s, p, r) {
    s.p = p;
    s.el.style.setProperty('--p', p.toFixed(4));
    if (s.tick) s.tick(p, r);
  }
  function updateScenes() {
    const vh = innerHeight;
    for (const s of scenes) {
      const r = s.el.getBoundingClientRect();
      const vis = r.bottom > -vh * 0.25 && r.top < vh * 1.25;
      if (!vis) {
        const pp = r.top < 0 ? 1 : 0;
        if (s.p !== pp) setP(s, pp, r);
        continue;
      }
      let p;
      if (fixedDisabled(s)) p = s.type === 'hscroll' ? 0 : 1;
      else if (s.type === 'fixed' || s.type === 'hscroll') {
        const d = r.height - vh;
        p = d > 1 ? clamp(-r.top / d) : 1;
      } else p = clamp((vh - r.top) / (vh + r.height));
      if (!(s.type === 'hscroll' && fixedDisabled(s))) p = clamp((p - s.from) / (s.to - s.from));
      if (RM) p = 1;
      if (Math.abs(p - s.p) > 0.0004) setP(s, p, r);
    }
  }

  /* ---------- Tarjetas apiladas ---------- */
  const cards = $$('.sc');
  function updateStack() {
    if (!cards.length) return;
    if (!mqDesk.matches || RM) {
      cards.forEach(c => { c.style.transform = ''; const i = c.firstElementChild; if (i) i.style.removeProperty('--dim'); });
      return;
    }
    cards.forEach((c, i) => {
      if (i === cards.length - 1) return;
      const next = cards[i + 1].getBoundingClientRect();
      const cur = c.getBoundingClientRect();
      const st = 96 + i * 22;
      const range = cur.height + 24 - 22;
      const t = clamp(1 - (next.top - (st + 22)) / range);
      c.style.transform = `scale(${(1 - 0.06 * t).toFixed(4)})`;
      const inner = c.firstElementChild; if (inner) inner.style.setProperty('--dim', (t * 0.45).toFixed(3));
    });
  }

  /* ---------- Marquee con velocidad de scroll ---------- */
  const mq = $('#mq-in');
  const mqRows = $$('.mq-row', document).map(row => ({ track: $('.mq-track', row), dir: +row.dataset.dir, x: 0 }));
  let mqHover = false, vel = 0, lastY = scrollY, skew = 0, mqVis = true;
  const mqSec = $('#antojos');
  if (mqSec) {
    mqSec.addEventListener('mouseenter', () => { mqHover = true; });
    mqSec.addEventListener('mouseleave', () => { mqHover = false; });
  }
  if (mq && !RM) {
    tickers.push({
      active: true,
      fn: () => {
        const dy = scrollY - lastY; lastY = scrollY;
        vel = lerp(vel, clamp(dy / 40, -1, 1), 0.12);
        skew = lerp(skew, clamp(vel * 6, -6, 6), 0.15);
        if (!mqVis) return;
        mq.style.setProperty('--skew', skew.toFixed(2));
        const speed = mqHover ? 0 : 0.7 * (1 + Math.abs(vel) * 5);
        mqRows.forEach(r => {
          const half = r.track.scrollWidth / 2;
          if (!half) return;
          r.x += (r.dir || -1) * speed;
          if (r.dir < 0 && r.x <= -half) r.x += half;
          if (r.dir > 0 && r.x >= 0) r.x -= half;
          if (r.dir > 0 && r.x < -half) r.x += half;
          r.track.style.transform = `translate3d(${r.x.toFixed(2)}px,0,0)`;
        });
      }
    });
    if (mqSec && 'IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => { mqVis = e.isIntersecting; })).observe(mqSec);
    mqRows.forEach(r => { if (r.dir > 0) r.x = -r.track.scrollWidth / 2; });
  }

  /* ---------- Header, progreso y puntos laterales ---------- */
  const header = $('#header'), burger = $('#burger');
  const bar = $('.progress');
  const dotLinks = $$('#dots a');
  const dotSecs = dotLinks.map(a => $(a.getAttribute('href')));
  let prevY = scrollY;
  function updateHeader() {
    const y = scrollY;
    header.classList.toggle('glass', y > 40);
    if (!header.classList.contains('open')) {
      if (y > prevY + 4 && y > 300) header.classList.add('hide');
      else if (y < prevY - 4 || y < 300) header.classList.remove('hide');
    }
    prevY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.setProperty('--scroll', max > 0 ? clamp(y / max).toFixed(4) : 0);
    let act = 0;
    dotSecs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.5) act = i; });
    dotLinks.forEach((a, i) => a.classList.toggle('act', i === act));
  }
  function setMenu(open) {
    header.classList.toggle('open', open);
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    if (open) header.classList.remove('hide');
  }
  burger.addEventListener('click', () => setMenu(!header.classList.contains('open')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  mqDesk.addEventListener && mqDesk.addEventListener('change', () => { if (mqDesk.matches) setMenu(false); });

  /* ---------- Scroll / resize con requestAnimationFrame ---------- */
  let queued = false;
  function onFrame() {
    queued = false;
    updateScenes(); updateStack(); updateHeader(); geoReveal();
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(onFrame); } }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { layoutProducts(); queue(); }, { passive: true });
  addEventListener('load', () => { layoutProducts(); queue(); });
  layoutProducts();
  queue();
  setTimeout(() => { layoutProducts(); queue(); }, 2000);
  setTimeout(() => { layoutProducts(); queue(); }, 4500);

  /* ---------- Partículas (canvas) ---------- */
  function makeParticles(canvas, cMobile, cDesk, dark) {
    if (!canvas || RM) return null;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, ps = [];
    const mouse = { x: -999, y: -999 };
    const kinds = ['drop', 'flake', 'spark'];
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function make(init) {
      const k = kinds[Math.floor(Math.random() * 3)];
      return { k, x: rnd(0, w), y: init ? rnd(0, h) : h + 20, s: rnd(3, k === 'flake' ? 9 : 7), vy: rnd(0.25, 0.9), ph: rnd(0, 6.28), f: rnd(0.0006, 0.0018), a: rnd(8, 26), r: rnd(0, 6.28), vr: rnd(-0.02, 0.02), o: rnd(0.35, 0.85), push: 0 };
    }
    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = Math.max(1, w * dpr); canvas.height = Math.max(1, h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = innerWidth < 760 ? cMobile : cDesk;
      ps = Array.from({ length: n }, () => make(true));
    }
    resize();
    addEventListener('resize', resize, { passive: true });
    addEventListener('mousemove', e => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    }, { passive: true });
    const tk = {
      active: false,
      fn: (t) => {
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < ps.length; i++) {
          const p = ps[i];
          p.y -= p.vy; p.r += p.vr;
          let x = p.x + Math.sin(t * p.f + p.ph) * p.a;
          const dx = x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
          if (d < 130) { p.push += (dx / (d || 1)) * (130 - d) * 0.02; }
          p.push *= 0.95; p.x += p.push * 0.2; x += p.push;
          if (p.y < -20) { ps[i] = make(false); continue; }
          ctx.save();
          ctx.translate(x, p.y); ctx.rotate(p.r); ctx.globalAlpha = p.o;
          if (p.k === 'drop') {
            ctx.fillStyle = dark ? 'rgba(120,230,240,.8)' : 'rgba(20,184,198,.55)';
            ctx.beginPath(); ctx.arc(0, 0, p.s * 0.8, 0, 6.283); ctx.fill();
          } else if (p.k === 'flake') {
            ctx.fillStyle = '#fff'; ctx.strokeStyle = dark ? 'rgba(255,255,255,.4)' : 'rgba(107,69,36,.3)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.ellipse(0, 0, p.s * 1.1, p.s * 0.6, 0, 0, 6.283); ctx.fill(); ctx.stroke();
          } else {
            ctx.fillStyle = dark ? '#C9EA7A' : '#86B239';
            const s = p.s * 0.9;
            ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.25, -s * 0.25); ctx.lineTo(s, 0); ctx.lineTo(s * 0.25, s * 0.25); ctx.lineTo(0, s); ctx.lineTo(-s * 0.25, s * 0.25); ctx.lineTo(-s, 0); ctx.lineTo(-s * 0.25, -s * 0.25); ctx.closePath(); ctx.fill();
          }
          ctx.restore();
        }
      }
    };
    tickers.push(tk);
    return tk;
  }
  function watch(el, tk) {
    if (!tk || !el || !('IntersectionObserver' in window)) { if (tk) tk.active = true; return; }
    new IntersectionObserver(es => es.forEach(e => { tk.active = e.isIntersecting; })).observe(el);
  }
  watch(hero, makeParticles($('#hero-canvas'), 22, 46, false));
  watch($('#cierre'), makeParticles($('#close-canvas'), 18, 40, true));

  /* ---------- Burbujas ascendentes ---------- */
  $$('.bubbles').forEach(b => {
    if (RM) return;
    for (let i = 0; i < 11; i++) {
      const el = document.createElement('i');
      el.style.setProperty('--x', (Math.random() * 96).toFixed(1) + '%');
      el.style.setProperty('--s', (8 + Math.random() * 22).toFixed(0) + 'px');
      el.style.setProperty('--t', (9 + Math.random() * 10).toFixed(1) + 's');
      el.style.setProperty('--dl', (-Math.random() * 14).toFixed(1) + 's');
      el.style.setProperty('--dx', ((Math.random() - 0.5) * 80).toFixed(0) + 'px');
      b.appendChild(el);
    }
  });

  /* ---------- Puntero: hero, cursor, magnético y tilt ---------- */
  if (FINE && !RM) {
    root.classList.add('has-cursor');
    const cur = $('#cur'), lbl = $('span', cur);
    let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
    addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    tickers.push({ active: true, fn: () => {
      cx = lerp(cx, tx, 0.22); cy = lerp(cy, ty, 0.22);
      cur.style.transform = `translate3d(${cx}px,${cy}px,0) translate(-50%,-50%)`;
    } });
    document.addEventListener('mouseover', e => {
      const t = e.target.closest && e.target.closest('[data-cursor],a,button,summary,select,input,textarea');
      cur.classList.remove('big', 'lbl', 'sm');
      if (!t) return;
      if (t.dataset && t.dataset.cursor) { cur.classList.add('big', 'lbl'); lbl.textContent = t.dataset.cursor; }
      else cur.classList.add('sm');
    });
    document.addEventListener('mouseleave', () => { cur.style.opacity = 0; });
    document.addEventListener('mouseenter', () => { cur.style.opacity = 1; });

    /* Magnético */
    $$('[data-magnetic]').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1) * 8;
        const dy = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1) * 8;
        el.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
      });
      el.addEventListener('mouseleave', () => { el.style.translate = ''; });
    });
    /* Tilt 3D */
    $$('[data-tilt]').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', ((nx - 0.5) * 14).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((0.5 - ny) * 14).toFixed(2) + 'deg');
        el.style.setProperty('--gx', (nx * 100).toFixed(1) + '%');
        el.style.setProperty('--gy', (ny * 100).toFixed(1) + '%');
      });
      el.addEventListener('mouseleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });

    /* Hero: foco, profundidad y tilt del arco */
    const depth = $$('.fc', hero);
    const archT = $('#arch-tilt');
    const pt = { x: 0, y: 0, cx: 0, cy: 0 };
    hero.addEventListener('mousemove', e => {
      const r = hero.getBoundingClientRect();
      pt.x = (e.clientX - r.left) / r.width - 0.5;
      pt.y = (e.clientY - r.top) / r.height - 0.5;
      hero.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      hero.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
    hero.addEventListener('mouseleave', () => { pt.x = 0; pt.y = 0; });
    const htk = { active: false, fn: () => {
      pt.cx = lerp(pt.cx, pt.x, 0.08); pt.cy = lerp(pt.cy, pt.y, 0.08);
      if (archT) {
        archT.style.setProperty('--try', (pt.cx * 12).toFixed(2) + 'deg');
        archT.style.setProperty('--trx', (-pt.cy * 12).toFixed(2) + 'deg');
      }
      if (archImg) { archImg.style.setProperty('--ix', (pt.cx * -16).toFixed(1)); archImg.style.setProperty('--iy', (pt.cy * -16).toFixed(1)); }
      depth.forEach(d => {
        const k = parseFloat(d.dataset.depth) || 0;
        d.style.translate = `${(pt.cx * k).toFixed(1)}px ${(pt.cy * k).toFixed(1)}px`;
      });
    } };
    tickers.push(htk); watch(hero, htk);
  }
  /* Mobile: parallax interno de las fotos de producto con el scroll horizontal del carrusel */
  if (track && !RM) {
    const wrap = track.parentElement;
    const pimgs = $$('.pcard img', track);
    wrap.addEventListener('scroll', () => {
      if (mqWide.matches) return;
      const wr = wrap.getBoundingClientRect(), cxm = wr.left + wr.width / 2;
      pimgs.forEach(im => {
        const r = im.parentElement.getBoundingClientRect();
        const k = clamp(((r.left + r.width / 2) - cxm) / wr.width, -1, 1);
        im.style.setProperty('--py', '0px');
        im.style.objectPosition = im.style.objectPosition; // mantiene el punto focal
        im.style.transform = `translate3d(${(k * -18).toFixed(1)}px,0,0) scale(1.12)`;
      });
    }, { passive: true });
  }

  /* ---------- FAQ con transición de altura ---------- */
  $$('.faq-list details').forEach(d => {
    const s = $('summary', d), a = $('.ans', d);
    s.addEventListener('click', e => {
      if (RM || !a.animate) return;
      e.preventDefault();
      if (d.open) {
        const h = a.offsetHeight;
        const an = a.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 300, easing: 'ease' });
        an.onfinish = () => { d.open = false; };
      } else {
        d.open = true;
        const h = a.scrollHeight;
        a.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 380, easing: 'ease' });
      }
    });
  });

  /* ---------- Formulario → WhatsApp ---------- */
  const form = $('#form');
  if (form) {
    const fn = $('#f-nombre'), fa = $('#f-antojo'), fm = $('#f-msg');
    const setErr = (input, id, msg) => {
      $(id).textContent = msg;
      input.closest('.field').classList.toggle('bad', !!msg);
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    };
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!WA_OK) return;
      const nombre = fn.value.trim(), antojo = fa.value.trim(), msg = fm.value.trim();
      setErr(fn, '#e-nombre', nombre ? '' : 'Dinos tu nombre para saludarte.');
      setErr(fa, '#e-antojo', antojo ? '' : 'Elige qué se te antoja.');
      if (!nombre || !antojo) { (nombre ? fa : fn).focus(); return; }
      const texto = `Hola, soy ${nombre}. Me interesa: ${antojo}.${msg ? ' ' + msg + '.' : ''} Los vi en su página web de Cocos Barra Vieja, ¿me confirman disponibilidad y precio?`;
      window.open(waUrl(texto), '_blank', 'noopener');
      const ok = $('#form-ok'); if (ok) ok.hidden = false;
    });
    fn.addEventListener('input', () => { if (fn.value.trim()) setErr(fn, '#e-nombre', ''); });
    fa.addEventListener('change', () => { if (fa.value) setErr(fa, '#e-antojo', ''); });
  }

  /* Año del pie */
  const yr = $('#year'); if (yr) yr.textContent = new Date().getFullYear();

  /* Respaldo final: nada se queda oculto */
  addEventListener('load', () => setTimeout(() => { geoReveal(); }, 2000));
})();
