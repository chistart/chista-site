(() => {
'use strict';
const PAPER = '#1D2A52', PAPER2 = '#24346A', NIGHT = '#141D3D', INK = '#F1E9D6', SOFT = '#CFC6B2', MUTE = '#9AA3C0', GOLD = '#C9A24B', SEAL = '#B0322A';
const PAL = ['#B0322A', '#D9A441', '#2F7F7A', '#E3A9A0', '#6E8B5E', '#C96A2B', '#3F5BA9', '#F1E9D6'];
const TAU = Math.PI * 2;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

function rng(seed) { let a = seed >>> 0 || 1; return () => { a ^= a << 13; a >>>= 0; a ^= a >> 17; a ^= a << 5; a >>>= 0; return a / 4294967296; }; }
function mount(el, ratio) {
  const host = el.querySelector('.cv'), c = document.createElement('canvas'), x = c.getContext('2d');
  host.appendChild(c);
  const st = { c, x, w: 0, h: 0, draw: () => {} };
  const fit = () => {
    const w = host.clientWidth, h = Math.round(Math.min(w * ratio(w), innerHeight * 0.78)), d = Math.min(2, devicePixelRatio || 1);
    c.width = w * d; c.height = h * d; c.style.width = w + 'px'; c.style.height = h + 'px';
    x.setTransform(d, 0, 0, d, 0, 0); st.w = w; st.h = h; st.draw();
  };
  new ResizeObserver(fit).observe(host);
  st.fit = fit;
  return st;
}
const label = (x, t, px, py, size, col, align, weight) => {
  x.font = `${weight || 500} ${size}px 'Inter Tight', 'Helvetica Neue', Arial, sans-serif`;
  x.fillStyle = col; x.textAlign = align || 'left'; x.textBaseline = 'alphabetic'; x.fillText(t, px, py);
};

/* the hollow template: one look, four knobs */
function hollow(x, cx, cy, s, p) {
  const r = rng(7);
  const hue = p.hue, n = p.count, sz = p.size, rot = p.rot;
  x.save(); x.translate(cx, cy);
  x.fillStyle = '#F4EEDF'; x.fillRect(-s / 2, -s / 2, s, s);
  x.beginPath(); x.rect(-s / 2, -s / 2, s, s); x.clip();
  const g = x.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
  g.addColorStop(0, `hsl(${hue},62%,58%)`); g.addColorStop(1, `hsl(${(hue + 60) % 360},62%,46%)`);
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, s * 0.3 * sz, 0, TAU); x.fill();
  x.rotate(rot);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, d = s * (0.2 + 0.18 * sz);
    x.fillStyle = `hsl(${(hue + 180 + i * 7) % 360},55%,${40 + r() * 20}%)`;
    x.beginPath(); x.ellipse(Math.cos(a) * d, Math.sin(a) * d, s * 0.05 * sz, s * 0.022 * sz, a, 0, TAU); x.fill();
  }
  x.strokeStyle = 'rgba(29,42,82,.55)'; x.lineWidth = Math.max(1, s * 0.006);
  for (let k = -3; k <= 3; k++) { x.beginPath(); x.moveTo(-s, k * s * 0.09); x.lineTo(s, k * s * 0.09 + s * 0.2); x.stroke(); }
  x.restore();
}

/* runs step(dt, t) only while the study is on screen */
function live(el, step) {
  let raf = 0, last = 0, t = 0;
  const loop = ts => { const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts; t += dt; step(dt, t); raf = requestAnimationFrame(loop); };
  if (RM) { step(0, 0); return () => step(1, 0); }
  new IntersectionObserver(es => es.forEach(e => { cancelAnimationFrame(raf); raf = 0; if (e.isIntersecting) { last = 0; raf = requestAnimationFrame(loop); } }), { rootMargin: '80px' }).observe(el);
  return () => {};
}
const lerp = (a, b, k) => a + (b - a) * k, clamp01 = v => Math.max(0, Math.min(1, v)), smooth = v => v * v * (3 - 2 * v);

/* Study 1: the copy and the clock */
function clock(el) {
  const stops = ['1 day', '1 week', '1 month', '3 months', '6 months', '1 year', '2 years', '3 years'];
  const inp = el.querySelector('input'), val = el.querySelector('.val');
  const SHEET = '#F4EEDF', NAVY = '#1D2A52', FLAT = '#B9B6B4', D = 7;
  let goal = 0, t = 0, touched = false, demo = 0;
  const st = mount(el, w => w < 640 ? 2.05 : 0.62);
  /* one skeleton for both sheets: the copy starts from the same bones */
  const nodes = [], r = rng(11);
  (function grow(parent, depth, side) { const i = nodes.length; nodes.push({ parent, depth, side, a: r() - 0.5, b: r() - 0.5, c: r(), d: r() }); if (depth < D) { grow(i, depth + 1, -1); grow(i, depth + 1, 1); } })(-1, 0, 0);
  const ORIG = { spread: 0.36, jit: 0.34, shrink: 0.78, lean: 0, bend: 0.12 }, OWN = { spread: 0.58, jit: 0.62, shrink: 0.735, lean: 0.15, bend: -0.4 };
  const pos = nodes.map(() => [0, 0, 0, 0, 0, 0]);
  function tree(x, S, P, o) {
    nodes.forEach((n, i) => {
      const p = n.parent < 0 ? [0, S * 0.45, 0, S * 0.45, -Math.PI / 2, S * 0.225] : pos[n.parent];
      const ang = p[4] + (n.parent < 0 ? 0 : n.side * P.spread * (0.75 + n.c * 0.5) + n.a * P.jit + P.lean * (n.depth / D)) + Math.sin(o.time * 0.9 + n.depth * 0.7 + n.c * 2) * 0.012 * n.depth * o.sway;
      const len = n.parent < 0 ? S * 0.225 : p[5] * (P.shrink + n.b * 0.12), k = clamp01(o.reach - n.depth);
      const q = pos[i]; q[0] = p[2]; q[1] = p[3]; q[2] = p[2] + Math.cos(ang) * len * k; q[3] = p[3] + Math.sin(ang) * len * k; q[4] = ang; q[5] = len;
    });
    const wd = d => S * 0.052 * Math.pow(0.6, d);
    x.lineCap = 'round';
    nodes.forEach((n, i) => {
      const [ax, ay, bx, by, a] = pos[i]; if (o.reach <= n.depth) return;
      const w0 = wd(n.depth), w1 = wd(n.depth + 1), nx = -Math.sin(a), ny = Math.cos(a), mx = (ax + bx) / 2 + nx * P.bend * S * 0.08 * n.side, my = (ay + by) / 2 + ny * P.bend * S * 0.08 * n.side;
      x.fillStyle = o.limb; x.beginPath(); x.moveTo(ax + nx * w0, ay + ny * w0); x.quadraticCurveTo(mx + nx * (w0 + w1) / 2, my + ny * (w0 + w1) / 2, bx + nx * w1, by + ny * w1); x.arc(bx, by, w1, a + Math.PI / 2, a - Math.PI / 2, true); x.quadraticCurveTo(mx - nx * (w0 + w1) / 2, my - ny * (w0 + w1) / 2, ax - nx * w0, ay - ny * w0); x.closePath(); x.fill();
      if (o.ink > 0.02 && n.depth < 4) { x.strokeStyle = SHEET; x.globalAlpha = o.ink * 0.8; x.lineWidth = Math.max(0.6, S * 0.0022); const m = Math.round(9 - n.depth * 1.4); for (let j = 1; j < m; j++) { const f = j / m, px = lerp(ax, bx, f), py = lerp(ay, by, f), ww = lerp(w0, w1, f); x.beginPath(); x.moveTo(px + nx * ww * 0.75, py + ny * ww * 0.75); x.quadraticCurveTo(px + Math.cos(a) * ww * 0.7, py + Math.sin(a) * ww * 0.7, px - nx * ww * 0.1, py - ny * ww * 0.1); x.stroke(); } x.globalAlpha = 1; }
    });
    let li = 0;
    nodes.forEach((n, i) => {
      if (n.depth < D - 1) return; li++;
      const k = smooth(clamp01((o.leaf - n.d * 0.6) / 0.4)); if (k <= 0) return;
      const [, , bx, by, a] = pos[i], R = S * (0.013 + n.c * 0.014) * k;
      x.save(); x.translate(bx, by); x.rotate(a);
      if (o.kind === 0) { const col = o.pal[li % o.pal.length]; x.fillStyle = col; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); if (li % 3 === 0) { x.fillStyle = SHEET; x.beginPath(); x.arc(R * 0.1, 0, R * 0.52, 0, TAU); x.fill(); x.fillStyle = NAVY; x.beginPath(); x.arc(R * 0.18, 0, R * 0.26, 0, TAU); x.fill(); } else if (li % 3 === 1) { x.strokeStyle = NAVY; x.lineWidth = Math.max(0.7, S * 0.002); x.beginPath(); x.arc(0, 0, R * 1.5, 0, TAU); x.stroke(); } }
      else { const L = R * 3.4, f = 0.75 + 0.25 * Math.sin(o.time * 1.3 + n.c * 9) * o.sway; for (const sd of [-1, 1]) { x.save(); x.rotate(sd * 0.62 * f); x.fillStyle = o.pal[(li + (sd > 0 ? 1 : 0)) % o.pal.length]; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * 0.25, -L * 0.34, L * 0.8, -L * 0.24, L, 0); x.bezierCurveTo(L * 0.7, L * 0.12, L * 0.25, L * 0.14, 0, 0); x.fill(); x.strokeStyle = NAVY; x.lineWidth = Math.max(0.5, S * 0.0016); x.beginPath(); x.moveTo(0, 0); x.lineTo(L * 0.82, -L * 0.04); x.stroke(); x.restore(); } }
      x.restore();
    });
  }
  st.draw = now => {
    if (st.w < 40) return;
    const time = typeof now === 'number' ? now : 0, { x, w, h } = st, narrow = w < 640, gap = narrow ? 14 : 28, lab = narrow ? 34 : 46;
    x.fillStyle = PAPER; x.fillRect(0, 0, w, h);
    const sw = narrow ? w : (w - gap) / 2, sh = narrow ? (h - gap - lab * 2) / 2 : h - lab, S = Math.min(sw * 0.86, sh * 0.98), e = smooth(t);
    const sheet = (sx, sy, fn) => { x.save(); x.beginPath(); x.rect(sx, sy, sw, sh); x.clip(); x.fillStyle = SHEET; x.fillRect(sx, sy, sw, sh); x.translate(sx + sw / 2, sy + sh * 0.52); fn(); x.restore(); };
    sheet(0, 0, () => tree(x, S, ORIG, { time, sway: 1, reach: D + 1, limb: NAVY, ink: 1, leaf: 1, kind: 0, pal: ['#B0322A', '#D9A441', '#2F7F7A', '#E3A9A0', '#C96A2B'] }));
    const P = {}; for (const k in ORIG) P[k] = lerp(ORIG[k], OWN[k], e);
    const mixc = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.substr(i, 2), 16), parseInt(b.substr(i, 2), 16), k)).toString(16).padStart(2, '0')).join('');
    const bx = narrow ? 0 : sw + gap, by = narrow ? sh + lab + gap : 0;
    sheet(bx, by, () => tree(x, S, P, { time: time + 3, sway: e, reach: 5 + e * 3.2, limb: mixc(FLAT, '#7A2E26', clamp01(e * 1.4)), ink: clamp01(e * 2 - 0.6), leaf: clamp01((e - 0.35) / 0.65), kind: 1, pal: ['#2F7F7A', '#6E8B5E', '#D9A441', '#3F5BA9', '#E3A9A0'] }));
    const fs = narrow ? 15 : 18;
    label(x, 'The idea that came first', 0, sh + fs + 10, fs, INK, 'left', 600);
    label(x, e < 0.3 ? 'A copy: the outline, nothing inside' : e < 0.72 ? 'Something is being digested' : 'A new form that remembers its source', bx, by + sh + fs + 10, fs, e < 0.3 ? MUTE : GOLD, 'left', 600);
    val.textContent = 'Time with the idea: ' + stops[Math.round(t * (stops.length - 1))];
  };
  /* the first time it is seen, three years go by once; after that the slider is yours */
  const kick = live(el, (dt, now) => { if (!touched && !RM) { const vis = el.getBoundingClientRect(); if (vis.top < innerHeight * 0.45) demo = Math.min(1, demo + dt / 5); goal = smooth(demo); inp.value = goal * 100; } t += (goal - t) * (RM ? 1 : Math.min(1, dt * 7)); st.draw(now); });
  inp.addEventListener('input', () => { touched = true; goal = inp.value / 100; kick(); });
}

/* Study 2: four parameters */
function knobs(el) {
  const ins = [...el.querySelectorAll('input')], val = el.querySelector('.val'), [bShuf, bPile] = el.querySelectorAll('.bt');
  const p = { hue: 200, count: 8, size: 1, rot: 0 }, q = { ...p };
  let pile = 0, piled = false;
  const st = mount(el, w => w < 640 ? 1.36 : 0.36);
  const read = () => { p.hue = +ins[0].value; p.count = +ins[1].value; p.size = ins[2].value / 100; p.rot = ins[3].value / 100 * TAU; };
  const paint = () => {
    if (st.w < 40) return;
    const { x, w, h } = st; x.globalAlpha = 1; x.fillStyle = PAPER; x.fillRect(0, 0, w, h);
    const cols = w < 640 ? 3 : 6, rows = 12 / cols, gap = w < 640 ? 8 : 14, s = Math.min((w - gap * (cols - 1)) / cols, (h - gap * (rows - 1)) / rows);
    const ox = 0, oy = (h - (rows * s + (rows - 1) * gap)) / 2, big = Math.min(h, w) / s, e = smooth(pile);
    for (let k = 0; k < 12; k++) {
      const i = k % cols, j = Math.floor(k / cols), k2 = smooth(clamp01(pile * 1.5 - k * 0.045));
      const cx = lerp(ox + i * (s + gap) + s / 2, w / 2, k2), cy = lerp(oy + j * (s + gap) + s / 2, h / 2, k2), z = s * lerp(1, big, k2);
      /* laid on top of each other, each sheet counts for one twelfth */
      x.globalAlpha = lerp(1, 1 / (k + 1), k2);
      hollow(x, cx, cy, z, { hue: (q.hue + k * 9) % 360, count: Math.round(q.count), size: q.size * (0.92 + (k % 3) * 0.05), rot: q.rot + k * 0.05 });
    }
    x.globalAlpha = 1;
    val.textContent = e > 0.9 ? 'Twelve sheets in one pile' : '12 outputs, one picture';
  };
  st.draw = paint;
  const kick = live(el, dt => { const f = RM ? 1 : Math.min(1, dt * 9); let mv = 0; for (const k in p) { const d = p[k] - q[k]; q[k] += d * f; mv += Math.abs(d); } const g = piled ? 1 : 0, d = g - pile; pile = RM ? g : Math.abs(d) < 0.002 ? g : pile + Math.sign(d) * Math.min(Math.abs(d), dt / 1.1); if (mv > 0.001 || d || dt === 0) paint(); });
  ins.forEach(i => i.addEventListener('input', () => { read(); kick(); }));
  bShuf.addEventListener('click', () => {
    ins[0].value = Math.random() * 360 | 0; ins[1].value = 4 + Math.random() * 12 | 0; ins[2].value = 70 + Math.random() * 60 | 0; ins[3].value = Math.random() * 100 | 0;
    read(); kick();
  });
  bPile.addEventListener('click', () => { piled = !piled; bPile.textContent = piled ? 'Spread them out' : 'Lay them on top of each other'; bPile.classList.toggle('on', piled); kick(); });
  read(); Object.assign(q, p);
}

/* Study 3: the feed */
function feed(el) {
  const list = el.querySelector('.feed'), val = el.querySelector('.val'), [bSale, bThought, bClear] = el.querySelectorAll('.bt');
  const sale = ['New drop. Live now.', 'Minting now. Link below.', 'Only a few left.', 'Floor is moving. Don’t miss it.', 'Out now. Grab one.', 'Last call.', 'Just listed.', 'Minting today.'];
  const notes = [
    'Three weeks on one problem: how wet pigment should bleed into paper that is already wet. Here are the failed versions and what each one taught me.',
    'This series began with a hand drawing from 2019. The engine came later, to find out what the drawing was trying to become.',
    'I learned this from a painter I admire. Here is their work, and here is where my road turned away from theirs.',
    'The tenth version of the rule that decides where a line stops. The earlier nine are below, in order.'
  ];
  let posts = 0, thoughts = 0, si = 0, ni = 0;
  const thumb = (seed, kind) => {
    const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1), S = 76;
    c.width = c.height = S * d; c.style.width = c.style.height = S + 'px';
    const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0);
    if (kind === 'sale') hollow(x, S / 2, S / 2, S, { hue: seed * 47 % 360, count: 8, size: 1, rot: seed * 0.3 });
    else {
      x.fillStyle = '#F4EEDF'; x.fillRect(0, 0, S, S); const r = rng(seed * 31 + 5);
      x.strokeStyle = '#1D2A52'; x.lineWidth = 0.8;
      for (let i = 0; i < 9; i++) { x.beginPath(); let px = 8 + r() * 60, py = 8 + r() * 60; x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (r() - 0.5) * 30; py += (r() - 0.5) * 30; x.lineTo(Math.max(4, Math.min(72, px)), Math.max(4, Math.min(72, py))); } x.stroke(); }
      x.fillStyle = SEAL; x.fillRect(58, 58, 10, 10);
    }
    return c;
  };
  const add = kind => {
    const li = document.createElement('li'); li.className = 'post ' + kind;
    const body = document.createElement('div'); body.className = 'pb';
    const who = document.createElement('span'); who.className = 'who'; who.textContent = kind === 'sale' ? 'An artist' : 'An artist, thinking out loud';
    const p = document.createElement('p'); p.textContent = kind === 'sale' ? sale[si++ % sale.length] : notes[ni++ % notes.length];
    body.append(who, p);
    if (kind === 'sale') { const pr = document.createElement('span'); pr.className = 'price'; pr.textContent = (0.02 + (si % 5) * 0.015).toFixed(3) + ' ETH'; body.append(pr); }
    li.append(thumb(posts + thoughts + 3, kind), body);
    list.prepend(li);
    while (list.children.length > 7) list.lastChild.remove();
    if (!RM && li.animate) { const d = li.offsetHeight + 10; [...list.children].forEach((o, k) => o.animate(k ? [{ transform: `translateY(${-d}px)` }, { transform: 'none' }] : [{ opacity: 0, transform: `translateY(${-d * 0.4}px) scale(.96)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' })); }
    if (kind === 'sale') posts++; else thoughts++;
    val.textContent = `${posts} sales ${posts === 1 ? 'post' : 'posts'}, ${thoughts} ${thoughts === 1 ? 'thought' : 'thoughts'}`;
  };
  [bSale, bThought].forEach(b => b.addEventListener('click', () => list.setAttribute('aria-live', 'polite')));
  bSale.addEventListener('click', () => add('sale'));
  bThought.addEventListener('click', () => add('note'));
  bClear.addEventListener('click', () => { list.textContent = ''; posts = thoughts = 0; si = ni = 0; for (let i = 0; i < 4; i++) add('sale'); });
  for (let i = 0; i < 4; i++) add('sale');
  if (!RM) {
    let auto = 0;
    const io = new IntersectionObserver(es => es.forEach(e => {
      clearInterval(auto);
      if (e.isIntersecting) auto = setInterval(() => { if (posts < 40) add('sale'); }, 2600);
    }), { threshold: 0.4 });
    io.observe(el);
    [bSale, bThought, bClear].forEach(b => b.addEventListener('click', () => { clearInterval(auto); io.disconnect(); }));
  }
}

/* Study 4: written forever */
function chain(el) {
  const val = el.querySelector('.val'), [bMint, bDel] = el.querySelectorAll('.bt'), box = el.querySelector('.cv');
  const blocks = [], start = new Date(2026, 11, 22), NAVY = '#1D2A52';
  let cam = 0, camV = 0, drag = null, msg = 0, wind = 0;
  const st = mount(el, w => w < 640 ? 0.98 : 0.36);
  const geo = () => { const n = st.w < 640, bw = n ? Math.min(150, st.w * 0.4) : Math.min(210, st.h * 0.46); return { bw, bh: bw + (n ? 44 : 50), g: bw + (n ? 22 : 44), top: n ? 64 : 76 }; };
  const sheet = b => { const { bw, bh } = geo(), d = Math.min(2, devicePixelRatio || 1); if (b.cv && b.bw === bw) return b.cv; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = bw * d; c.height = bh * d; x.setTransform(d, 0, 0, d, 0, 0);
    x.fillStyle = '#F4EEDF'; x.fillRect(0, 0, bw, bh); const m = bw * 0.05; hollow(x, bw / 2, bw / 2, bw - m * 2, { hue: b.seed * 41 % 360, count: 6 + b.seed % 6, size: 1, rot: b.seed }); x.strokeStyle = 'rgba(29,42,82,.25)'; x.lineWidth = 1; x.strokeRect(m, m, bw - m * 2, bw - m * 2);
    const f = bw < 160 ? 12.5 : 14; label(x, b.date, m, bh - f - 11, f, NAVY, 'left', 600); label(x, 'Chista', m, bh - 9, f, '#B0322A', 'left', 600); b.cv = c; b.bw = bw; return c; };
  const last = () => { const { g } = geo(); return Math.max(0, blocks.length * g + 30 - st.w); };
  const mint = quiet => { const i = blocks.length, d = new Date(start.getTime() + i * 86400000 * 37);
    blocks.push({ seed: 13 + i * 7, date: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), y: quiet ? 0 : -st.h * 0.9, vy: 0, a: quiet ? 0 : 0.35, va: quiet ? 0.25 : 0, knot: quiet ? 1 : 0 });
    if (!quiet) { const n = blocks[i - 1]; if (n) n.va += 0.9; drag = null; } goal = null; kick(); };
  let goal = null;
  const step = (dt, t) => {
    if (st.w < 40) return;
    const { x, w, h } = st, { bw, bh, g, top } = geo(), end = last(), h2 = dt / 2;
    if (!drag) { const to = goal == null ? end : goal; for (let k = 0; k < 2; k++) { camV += ((to - cam) * 60 - camV * 14) * h2; cam += camV * h2; } if (RM) cam = to; }
    msg = Math.max(0, msg - dt); wind *= 0.92;
    blocks.forEach((b, i) => { for (let k = 0; k < 2; k++) {
      b.vy += (-b.y * 210 - b.vy * (b.y < -4 ? 9 : 15)) * h2; b.y += b.vy * h2;
      const nb = ((blocks[i - 1] || b).a + (blocks[i + 1] || b).a) / 2; b.va += (-Math.sin(b.a) * 26 + (nb - b.a) * 7 + wind * (0.7 + (i % 3) * 0.3) - b.va * 1.5 + Math.sin(t * 0.8 + i * 0.9) * 0.12) * h2; b.a += b.va * h2; }
      if (RM) { b.y = b.a = 0; } if (Math.abs(b.y) < 8) b.knot = Math.min(1, b.knot + dt * 4); });
    x.fillStyle = NIGHT; x.fillRect(0, 0, w, h);
    const px = i => i * g + g / 2 + 8 - cam, sag = b => Math.max(0, b.y) * 0.75;
    /* the thread */
    x.strokeStyle = GOLD; x.lineWidth = 2.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(px(-1), top - 16);
    blocks.forEach((b, i) => { const y = top + sag(b), X = px(i), P = i ? top + sag(blocks[i - 1]) : top - 16, X0 = px(i - 1); x.bezierCurveTo(X0 + g * 0.35, P + 15, X - g * 0.35, y + 15, X, y); });
    x.stroke();
    if (blocks.length) { const b = blocks[blocks.length - 1], X = px(blocks.length - 1), y = top + sag(b); x.globalAlpha = 0.5; x.setLineDash([2, 9]); x.beginPath(); x.moveTo(X, y); x.quadraticCurveTo(X + g * 0.6, y + 22, X + g * 3, top - 30); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; }
    blocks.forEach((b, i) => { const X = px(i); if (X < -bw || X > w + bw) return; x.save(); x.translate(X, top + b.y); x.rotate(b.a);
      x.strokeStyle = GOLD; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 0); x.lineTo(-bw * 0.2, 18); x.moveTo(0, 0); x.lineTo(bw * 0.2, 18); x.stroke();
      x.drawImage(sheet(b), -bw / 2, 18, bw, bh);
      x.fillStyle = GOLD; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * bw * 0.2, 20, 3.2, 0, TAU); x.fill(); }
      x.beginPath(); x.arc(0, 0, 5.5 * b.knot, 0, TAU); x.fill(); x.restore(); });
    if (msg > 0) { const a = Math.min(1, msg * 2.5, (2.6 - msg) * 6 + (RM ? 1 : 0)); x.globalAlpha = Math.max(0, a); label(x, 'It stays, attached to your name.', w / 2, h - 22, w < 640 ? 17 : 24, INK, 'center', 600); x.globalAlpha = 1; }
    val.textContent = `${blocks.length} on chain, 0 removed`;
  };
  st.draw = () => step(0, 0);
  const kick = live(el, step);
  bMint.addEventListener('click', () => mint(false));
  bDel.addEventListener('click', () => { const b = blocks[blocks.length - 1]; if (!b) return; goal = null; b.vy = RM ? 0 : 1050; b.va += 2.2; msg = 2.6; kick(); });
  box.addEventListener('pointerdown', e => { drag = { x: e.clientX, c: cam }; });
  addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - drag.x, was = cam; cam = Math.max(-40, Math.min(last() + 40, drag.c - d)); wind = Math.max(-9, Math.min(9, (cam - was) * 0.7)); if (RM) kick(); });
  const up = () => { if (drag) { goal = Math.max(0, Math.min(last(), cam)); camV = 0; drag = null; } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  box.addEventListener('pointermove', e => { if (!drag && e.pointerType === 'mouse') wind = Math.max(-5, Math.min(5, e.movementX * 0.35)); });
  for (let i = 0; i < 5; i++) mint(true);
  cam = last();
}

const MAP = { clock, knobs, feed, chain };
const boot = () => document.querySelectorAll('[data-fig]').forEach(el => { try { MAP[el.dataset.fig](el); } catch (e) { console.error(el.dataset.fig, e); } });
(document.fonts ? document.fonts.ready : Promise.resolve()).then(boot);
})();
