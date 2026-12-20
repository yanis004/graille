/* =====================================================================
   Verre liquide.
   1. Les bords des surfaces de verre réfractent ce qu'il y a derrière,
      comme une vraie lentille : une carte de déplacement est calculée pour
      la forme exacte de chaque surface, puis appliquée au fond par un filtre
      SVG (backdrop-filter). Chrome, Edge et Opera savent le faire ; ailleurs,
      le verre dépoli habituel reste en place.
   2. Les cartes s'inclinent sous le pointeur, avec un reflet qui le suit.
   Rien de tout ça quand on demande moins d'animations ou de transparence.
   ===================================================================== */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)'), solid = matchMedia('(prefers-reduced-transparency: reduce)');

  /* ---------- 1. réfraction ---------- */
  const GLASS = [
    /* sélecteur, largeur du bord qui réfracte, force, flou, saturation */
    ['header .wrap', 22, 34, 5, 1.7],
    ['.tabs', 20, 30, 5, 1.7],
    ['#fab', 14, 22, 3, 1.5],
    ['.toast', 14, 22, 4, 1.4],
    ['.vtog', 14, 22, 3, 1.6],
    ['.srch', 18, 26, 3, 1.6]
  ];
  const canRefract = !!navigator.userAgentData && CSS.supports('backdrop-filter', 'url(#g) blur(1px)') && !solid.matches;
  if (canRefract) {
    document.documentElement.classList.add('lg');
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    document.body.append(svg);
    const cache = new Map();
    /* la carte : rouge = décalage horizontal, vert = vertical (128 = immobile).
       Près du bord, on va chercher le fond plus loin vers l'intérieur : le bord
       grossit et se courbe, comme l'épaisseur d'une goutte. */
    function lensMap(w, h, r, bz) {
      const k = `${w}x${h}r${r}b${bz}`;
      if (cache.has(k)) return cache.get(k);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, hx = w / 2 - r, hy = h / 2 - r;
      for (let y = 0; y < h; y++) {
        const py = y + .5 - h / 2, ay = Math.abs(py) - hy;
        for (let x = 0; x < w; x++) {
          const px = x + .5 - w / 2, ax = Math.abs(px) - hx;
          /* distance au bord d'un rectangle aux coins arrondis (négative dedans) */
          const ox = Math.max(ax, 0), oy = Math.max(ay, 0), sd = Math.hypot(ox, oy) + Math.min(Math.max(ax, ay), 0) - r;
          let nx = 0, ny = 0;
          const inside = -sd;
          if (inside > 0 && inside < bz) {
            let vx, vy;
            if (ax > 0 && ay > 0) { const l = Math.hypot(ox, oy) || 1; vx = ox / l; vy = oy / l; }
            else if (ax > ay) { vx = 1; vy = 0; } else { vx = 0; vy = 1; }
            const t = 1 - inside / bz, m = t * t * (3 - 2 * t);
            nx = -Math.sign(px) * vx * m; ny = -Math.sign(py) * vy * m;
          }
          const i = (y * w + x) * 4;
          d[i] = 128 + nx * 127; d[i + 1] = 128 + ny * 127; d[i + 2] = 128; d[i + 3] = 255;
        }
      }
      g.putImageData(im, 0, 0);
      const u = c.toDataURL();
      if (cache.size > 40) cache.delete(cache.keys().next().value);
      cache.set(k, u); return u;
    }
    let n = 0;
    const live = new Map();
    function paint(el, conf) {
      const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
      if (w < 8 || h < 8 || w > 2400 || h > 1200) return;
      let s = live.get(el);
      if (!s) {
        const id = 'lgf' + (++n), f = document.createElementNS(NS, 'filter');
        f.id = id; f.setAttribute('filterUnits', 'userSpaceOnUse'); f.setAttribute('primitiveUnits', 'userSpaceOnUse');
        f.setAttribute('color-interpolation-filters', 'sRGB');
        f.innerHTML = `<feGaussianBlur in="SourceGraphic" stdDeviation="${conf[3]}" result="b"/><feImage result="m" preserveAspectRatio="none"/><feDisplacementMap in="b" in2="m" scale="${conf[2]}" xChannelSelector="R" yChannelSelector="G" result="d"/><feColorMatrix in="d" type="saturate" values="${conf[4]}"/>`;
        svg.append(f); s = { f, key: '' }; live.set(el, s);
      }
      const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2), key = `${w}x${h}x${r}`;
      if (s.key === key) return;
      s.key = key;
      const bz = Math.min(conf[1], h / 2, w / 2);
      for (const [a, v] of [['x', 0], ['y', 0], ['width', w], ['height', h]]) s.f.setAttribute(a, v);
      const im = s.f.querySelector('feImage');
      for (const [a, v] of [['x', 0], ['y', 0], ['width', w], ['height', h]]) im.setAttribute(a, v);
      im.setAttribute('href', lensMap(w, h, Math.round(r), bz));
      const v = `url(#${s.f.id})`;
      el.style.backdropFilter = v; el.style.webkitBackdropFilter = v;
      el.classList.add('lgx');
    }
    const ro = new ResizeObserver(es => { for (const e of es) { const c = GLASS.find(g => e.target.matches(g[0])); if (c) paint(e.target, c); } });
    const watch = () => GLASS.forEach(([sel]) => document.querySelectorAll(sel).forEach(el => { if (!el.dataset.lg) { el.dataset.lg = '1'; ro.observe(el); } }));
    watch(); addEventListener('load', watch);
    /* la notification change de taille à chaque message */
    const t = document.querySelector('.toast');
    if (t) new MutationObserver(() => { const c = GLASS.find(g => t.matches(g[0])); if (c) requestAnimationFrame(() => paint(t, c)); }).observe(t, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true, characterData: true });
    solid.addEventListener?.('change', () => location.reload());
  }

  /* ---------- 2. cartes qui s'inclinent ---------- */
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const TILT = 'button.sw, .tile, .lc .mf';
  let cur = null, raf = 0, last = null;
  function apply() {
    raf = 0; if (!cur || !last) return;
    const b = cur.getBoundingClientRect(), x = (last.clientX - b.left) / b.width, y = (last.clientY - b.top) / b.height;
    const k = cur.matches('.tile') ? 4 : 9;
    cur.style.setProperty('--ry', ((x - .5) * k).toFixed(2) + 'deg');
    cur.style.setProperty('--rx', ((.5 - y) * k).toFixed(2) + 'deg');
    cur.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
    cur.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
  }
  function leave() { if (!cur) return; cur.classList.remove('tilt'); ['--rx', '--ry'].forEach(p => cur.style.removeProperty(p)); cur = null; }
  document.addEventListener('pointermove', e => {
    if (!fine.matches || still.matches || e.pointerType !== 'mouse') return;
    const el = e.target.closest?.(TILT);
    if (el !== cur) { leave(); if (el) { cur = el; el.classList.add('tilt'); } }
    if (!cur) return;
    last = e; if (!raf) raf = requestAnimationFrame(apply);
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', leave);
  document.addEventListener('pointerdown', () => { if (cur) cur.classList.add('press'); });
  document.addEventListener('pointerup', () => { document.querySelectorAll('.press').forEach(e => e.classList.remove('press')); });

  /* ---------- 3. une lueur de verre glisse sous le lien survolé ---------- */
  const nav = document.querySelector('header nav');
  if (nav) {
    const gl = document.createElement('span'); gl.className = 'glide'; gl.setAttribute('aria-hidden', 'true'); nav.prepend(gl);
    nav.addEventListener('pointerover', e => {
      const a = e.target.closest('a'); if (!a || e.pointerType !== 'mouse') return;
      const first = !gl.classList.contains('on');
      if (first) gl.style.transition = 'none';
      gl.style.left = a.offsetLeft + 'px'; gl.style.top = a.offsetTop + 'px'; gl.style.width = a.offsetWidth + 'px'; gl.style.height = a.offsetHeight + 'px';
      if (first) { void gl.offsetWidth; gl.style.transition = ''; }
      gl.classList.add('on');
    });
    nav.addEventListener('pointerleave', () => gl.classList.remove('on'));
  }
  /* sur téléphone, un champ plus court pour que l'exemple tienne */
  const hq = document.getElementById('hq');
  if (hq && matchMedia('(max-width: 420px)').matches) hq.placeholder = 'Un resto, une chaîne…';
})();
