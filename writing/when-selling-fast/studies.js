(() => {
'use strict';
const PAPER = '#1D2A52', PAPER2 = '#24346A', NIGHT = '#141D3D', INK = '#F1E9D6', SOFT = '#CFC6B2', MUTE = '#A3ABC6', GOLD = '#D3AC55', SEAL = '#B0322A';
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

/* Study 1: the copy and the clock */
function clock(el) {
  const stops = ['1 day', '1 week', '1 month', '3 months', '6 months', '1 year', '2 years', '3 years'];
  const inp = el.querySelector('input'), val = el.querySelector('.val');
  let t = 0, goal = 0, raf = 0;
  const st = mount(el, w => w < 640 ? 1.25 : 0.5);
  function tree(x, ox, oy, len, ang, depth, P, r, out) {
    const ex = ox + Math.cos(ang) * len, ey = oy + Math.sin(ang) * len;
    out.push([ox, oy, ex, ey, depth]);
    if (depth >= P.depth) return;
    const k = P.kids;
    for (let i = 0; i < k; i++) {
      const sp = (i - (k - 1) / 2) * P.spread + (r() - 0.5) * P.jit;
      tree(x, ex, ey, len * (P.shrink + (r() - 0.5) * 0.08), ang + sp + P.lean, depth + 1, P, r, out);
    }
  }
  function drawOrganism(x, cx, cy, S, P, mode) {
    const r = rng(P.seed), segs = [];
    tree(x, cx, cy + S * 0.42, S * 0.24, -Math.PI / 2, 0, P, r, segs);
    x.lineCap = 'round';
    if (mode.flat > 0) {
      x.globalAlpha = mode.flat; x.strokeStyle = mode.flatCol;
      for (const [a, b, c, d, dep] of segs) { x.lineWidth = Math.max(2, S * 0.05 / (1 + dep * 0.55)); x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
      for (const [, , c, d, dep] of segs) if (dep === P.depth) { x.fillStyle = mode.flatCol; x.beginPath(); x.arc(c, d, S * 0.028, 0, TAU); x.fill(); }
      x.globalAlpha = 1;
    }
    if (mode.own > 0) {
      x.globalAlpha = mode.own;
      for (const [a, b, c, d, dep] of segs) { x.strokeStyle = dep < 2 ? INK : SOFT; x.lineWidth = Math.max(1, S * 0.03 / (1 + dep * 0.7)); x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + c) / 2 + (d - b) * 0.18, (b + d) / 2 - (c - a) * 0.18, c, d); x.stroke(); }
      let i = 0;
      for (const [, , c, d, dep] of segs) {
        if (dep < P.depth) continue;
        const col = P.pal[i++ % P.pal.length], rr = S * (0.012 + (i % 3) * 0.006);
        x.fillStyle = col; x.beginPath(); x.arc(c, d, rr, 0, TAU); x.fill();
        if (i % 2) { x.strokeStyle = INK; x.lineWidth = 1; x.beginPath(); x.arc(c, d, rr * 1.7, 0, TAU); x.stroke(); }
        if (i % 4 === 0) { x.fillStyle = NIGHT; x.beginPath(); x.arc(c, d, rr * 0.4, 0, TAU); x.fill(); }
      }
      x.globalAlpha = 1;
    }
  }
  const ORIG = { seed: 11, depth: 6, kids: 2, spread: 0.5, jit: 0.25, shrink: 0.76, lean: 0, pal: [GOLD, SEAL, '#E3A9A0', '#2F7F7A'] };
  st.draw = () => {
    if (st.w < 40) return;
    const { x, w, h } = st; x.clearRect(0, 0, w, h); x.fillStyle = PAPER2; x.fillRect(0, 0, w, h);
    const narrow = w < 640, S = narrow ? Math.min(w * 0.8, h * 0.42) : Math.min(w * 0.38, h * 0.78);
    const A = narrow ? [w / 2, h * 0.25] : [w * 0.27, h * 0.48], B = narrow ? [w / 2, h * 0.73] : [w * 0.73, h * 0.48];
    drawOrganism(x, A[0], A[1], S, ORIG, { flat: 0, own: 1 });
    const e = t * t * (3 - 2 * t);
    const COPY = { seed: 24, depth: 6, kids: 2, spread: 0.5 + e * 0.35, jit: 0.25 + e * 0.5, shrink: 0.76 - e * 0.08, lean: e * 0.22, pal: ['#2F7F7A', '#3F5BA9', '#D9A441', '#E3A9A0'] };
    const flatCol = '#8B93B5';
    if (e < 0.98) drawOrganism(x, B[0], B[1], S, { ...ORIG, depth: 4 }, { flat: 1 - e, flatCol, own: 0 });
    if (e > 0.02) drawOrganism(x, B[0], B[1], S, COPY, { flat: 0, own: e });
    const fs = narrow ? 14 : 16;
    label(x, 'The idea that came first', A[0], narrow ? h * 0.47 + 8 : h * 0.95, fs, MUTE, 'center');
    label(x, e < 0.35 ? 'A copy: the outline, nothing inside' : e < 0.75 ? 'Something is being digested' : 'A new form that remembers its source', B[0], narrow ? h * 0.98 : h * 0.95, fs, e < 0.35 ? MUTE : GOLD, 'center');
    val.textContent = 'Time with the idea: ' + stops[Math.round(t * (stops.length - 1))];
  };
  // the picture follows the slider with a little weight, so growth reads as growth
  const follow = () => { t += (goal - t) * 0.16; if (Math.abs(goal - t) < 0.002) t = goal; st.draw(); raf = t === goal ? 0 : requestAnimationFrame(follow); };
  inp.addEventListener('input', () => { goal = inp.value / 100; inp.setAttribute('aria-valuetext', stops[Math.round(goal * (stops.length - 1))]); if (RM) { t = goal; st.draw(); } else if (!raf) raf = requestAnimationFrame(follow); });
}

/* Study 2: four parameters */
function knobs(el) {
  const ins = [...el.querySelectorAll('input')], val = el.querySelector('.val');
  const p = { hue: 200, count: 8, size: 1, rot: 0 }; let run = 0;
  const st = mount(el, w => w < 640 ? 1.05 : 0.42);
  const read = () => { p.hue = +ins[0].value; p.count = +ins[1].value; p.size = ins[2].value / 100; p.rot = ins[3].value / 100 * TAU; };
  st.draw = () => {
    if (st.w < 40) return;
    const { x, w, h } = st; x.fillStyle = PAPER2; x.fillRect(0, 0, w, h);
    const cols = w < 640 ? 3 : 6, rows = w < 640 ? 3 : 2, gap = 12;
    const s = Math.min((w - gap * (cols + 1)) / cols, (h - gap * (rows + 1)) / rows);
    const ox = (w - (cols * s + (cols - 1) * gap)) / 2, oy = (h - (rows * s + (rows - 1) * gap)) / 2;
    let k = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++, k++) {
      const q = { hue: (p.hue + k * 9) % 360, count: p.count, size: p.size * (0.92 + (k % 3) * 0.05), rot: p.rot + k * 0.05 };
      hollow(x, ox + i * (s + gap) + s / 2, oy + j * (s + gap) + s / 2, s, q);
    }
    val.textContent = `${cols * rows} outputs, one picture`;
  };
  ins.forEach(i => i.addEventListener('input', () => { cancelAnimationFrame(run); read(); st.draw(); }));
  el.querySelector('.bt').addEventListener('click', () => {
    const from = ins.map(i => +i.value), to = [Math.random() * 360, 4 + Math.random() * 12, 70 + Math.random() * 60, Math.random() * 100], t0 = performance.now();
    cancelAnimationFrame(run);
    const go = now => { const k = RM ? 1 : Math.min(1, (now - t0) / 450), e = 1 - Math.pow(1 - k, 3); ins.forEach((i, n) => { i.value = from[n] + (to[n] - from[n]) * e; }); read(); st.draw(); if (k < 1) run = requestAnimationFrame(go); };
    run = requestAnimationFrame(go);
  });
  read();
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
    if (kind === 'sale') posts++; else thoughts++;
    val.textContent = `${posts} sales ${posts === 1 ? 'post' : 'posts'}, ${thoughts} ${thoughts === 1 ? 'thought' : 'thoughts'}`;
  };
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
  const val = el.querySelector('.val'), [bMint, bDel] = el.querySelectorAll('.bt');
  const blocks = [];
  let shake = 0, msg = '', msgT = 0, raf = 0, made = 0;
  const st = mount(el, w => w < 640 ? 0.9 : 0.34);
  const start = new Date(2026, 8, 22);
  const mint = () => {
    const d = new Date(start.getTime() + made * 86400000 * 37);
    blocks.push({ seed: 13 + made * 7, date: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), born: performance.now() });
    made++; loop();
  };
  const loop = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); };
  const tick = now => {
    st.draw(now);
    const busy = blocks.some(b => now - b.born < 600) || now < shake || now < msgT;
    if (busy && !RM) raf = requestAnimationFrame(tick);
  };
  st.draw = now => {
    if (st.w < 40) return;
    now = now || performance.now();
    const { x, w, h } = st; x.fillStyle = NIGHT; x.fillRect(0, 0, w, h);
    const narrow = w < 640, cols = narrow ? 3 : 7, bw = Math.min(130, (w - 40) / cols - 14), bh = bw + 40, gap = 14;
    const rows = Math.ceil(Math.max(1, blocks.length) / cols);
    const oy = Math.max(24, (h - rows * (bh + gap) - 40) / 2);
    const vis = blocks.slice(-cols * Math.max(1, Math.floor((h - 60) / (bh + gap))));
    vis.forEach((b, i) => {
      const row = Math.min(cols, vis.length), cx = (w - (row * bw + (row - 1) * gap)) / 2 + (i % cols) * (bw + gap), cy = oy + Math.floor(i / cols) * (bh + gap);
      const k = RM ? 1 : Math.min(1, (now - b.born) / 600), ease = 1 - Math.pow(1 - k, 3);
      const sx = now < shake && b === blocks[blocks.length - 1] ? Math.sin(now / 28) * 6 * (shake - now) / 500 : 0;
      x.save(); x.globalAlpha = ease; x.translate(cx + sx, cy + (1 - ease) * -24);
      x.strokeStyle = 'rgba(241,233,214,.35)'; x.lineWidth = 1; x.strokeRect(0, 0, bw, bh);
      hollow(x, bw / 2, bw / 2 + 6, bw - 12, { hue: b.seed * 41 % 360, count: 6 + b.seed % 6, size: 1, rot: b.seed });
      label(x, b.date, 6, bh - 22, 13, SOFT);
      label(x, 'Chista', 6, bh - 6, 13, GOLD, 'left', 600);
      x.restore();
      if (i % cols) { x.strokeStyle = 'rgba(201,162,75,.6)'; x.beginPath(); x.moveTo(cx - gap, cy + bh / 2); x.lineTo(cx, cy + bh / 2); x.stroke(); }
    });
    if (!blocks.length) label(x, 'Nothing minted yet.', w / 2, h / 2, 15, MUTE, 'center');
    if (now < msgT) { x.globalAlpha = Math.min(1, (msgT - now) / 400); label(x, msg, w / 2, h - 18, narrow ? 14 : 16, INK, 'center', 600); x.globalAlpha = 1; }
    val.textContent = `${blocks.length} on chain, 0 removed`;
  };
  bMint.addEventListener('click', mint);
  bDel.addEventListener('click', () => {
    if (!blocks.length) return;
    shake = performance.now() + 500; msg = 'It stays. Attached to your name.'; msgT = performance.now() + 2200; loop();
    if (RM) st.draw(msgT - 1);
  });
  for (let i = 0; i < 3; i++) { mint(); blocks[i].born = -1e6; }
}

const MAP = { clock, knobs, feed, chain };
const boot = () => document.querySelectorAll('[data-fig]').forEach(el => { try { MAP[el.dataset.fig](el); } catch (e) { console.error(el.dataset.fig, e); } });
(document.fonts ? document.fonts.ready : Promise.resolve()).then(boot);
})();
