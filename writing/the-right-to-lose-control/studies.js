(() => {
'use strict';
const STAGE = '#24346A', PAPER = '#1D2A52', INK = '#F1E9D6', GOLD = '#C9A24B', MUTE = '#9AA3C0', SOFT = '#CFC6B2', NIGHT = '#141D3D', LINE = 'rgba(241,233,214,.16)';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
const DISP = '"Inter Tight", "Helvetica Neue", Arial, sans-serif';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
function rng(s) { s = (s >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function hash(a, b = 0) { let h = (a * 374761393 + b * 668265263) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function pick(w, u) { const t = w.reduce((a, b) => a + b, 0); let s = 0; for (let i = 0; i < w.length; i++) { s += w[i] / t; if (u < s) return i; } return w.length - 1; }

 
function canvasFig(el, o) {
  const cv = document.createElement('canvas'); el.appendChild(cv); el.style.aspectRatio = 'auto';
  const cx = cv.getContext('2d');
  const st = { w: 0, h: 0, t: 0, vis: false, raf: 0, last: 0, cv, cx, dirty: true };
  function size() {
    const r = el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(10, Math.round(r.width)), h = Math.max(10, Math.round(w / o.aspect(w)));
    if (w === st.w && h === st.h) return;
    st.w = w; st.h = h; st.d = d; cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cx.setTransform(d, 0, 0, d, 0, 0); o.resize && o.resize(st); st.dirty = true; o.draw(st, 0);
  }
  function loop(ts) { const dt = st.last ? Math.min(.05, (ts - st.last) / 1000) : 0; st.last = ts; st.t += dt; o.draw(st, dt); st.raf = requestAnimationFrame(loop); }
  st.redraw = () => { st.dirty = true; if (!st.raf) o.draw(st, 0); };
  new ResizeObserver(size).observe(el);
  new IntersectionObserver(es => es.forEach(e => {
    st.vis = e.isIntersecting;
    if (st.vis && !st.raf) { st.last = 0; st.raf = requestAnimationFrame(loop); }
    if (!st.vis && st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
  }), { rootMargin: '100px' }).observe(el);
  size(); return st;
}
function pointer(el, h) {
  const loc = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let down = false, sx = 0, sy = 0, moved = false;
  el.addEventListener('pointerdown', e => { down = true; moved = false; [sx, sy] = loc(e); try { el.setPointerCapture(e.pointerId); } catch (_) {} h.down && h.down(sx, sy, e); });
  el.addEventListener('pointermove', e => { const [x, y] = loc(e); if (down && Math.hypot(x - sx, y - sy) > 6) moved = true; h.move && h.move(x, y, down, e); });
  const up = e => { if (!down) return; down = false; const [x, y] = loc(e); h.up && h.up(x, y, moved, e); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') h.leave && h.leave(); });
}
function txt(cx, s, x, y, o = {}) { cx.globalAlpha = o.a == null ? 1 : o.a; cx.fillStyle = o.c || SOFT; const sz = o.f ? (o.s || 13) : Math.max(13, Math.round((o.s || 11.5) * 1.24)); cx.font = `${o.w || 500} ${sz}px ${o.f || DISP}`; cx.textAlign = o.al || 'left'; cx.textBaseline = o.bl || 'alphabetic'; let t = String(s); if (!o.f && o.up !== true && o.keep !== true) t = t.charAt(0).toUpperCase() + t.slice(1); cx.fillText(t, x, y); cx.globalAlpha = 1; }
const fmt = n => n.toLocaleString('en-US');

const PALS = [
  { n: 'Ink', bg: '#EEEBE4', ink: '#0D0D0C', a: '#C8302A' },
  { n: 'Tide', bg: '#D6DEE0', ink: '#163242', a: '#E2A23A' },
  { n: 'Rust', bg: '#E7D3C1', ink: '#3A2418', a: '#B5481F' },
  { n: 'Night', bg: '#151514', ink: '#E9E6DF', a: '#C8302A' },
  { n: 'Rose', bg: '#F1D4DA', ink: '#2F2F86', a: '#F2B84B' }];
const DENS = ['Sparse', 'Even', 'Dense'], FORMS = ['Disc', 'Arc', 'Bar', 'None'], INTR = ['Unbroken', 'Broken', 'Shattered'];
function genes(seed, w) {
  const r = rng(seed * 9301 + 49297);
  const g = { pal: pick(w ? w.pal : [40, 30, 20, 8, 2], r()), dens: pick(w ? w.dens : [25, 55, 20], r()), form: pick(w ? w.form : [35, 30, 25, 10], r()), intr: pick(w ? w.intr : [50, 38, 12], r()), s: seed };
  g.empty = r() < (w ? w.empty : .02);
  return g;
}
function comp(cx, x, y, s, g) {
  const p = PALS[g.pal], r = rng(g.s * 7 + 3);
  cx.save(); cx.beginPath(); cx.rect(x, y, s, s); cx.clip();
  cx.fillStyle = p.bg; cx.fillRect(x, y, s, s);
  const m = s * .12;
  if (g.empty) { cx.fillStyle = p.a; const q = s * .07; cx.fillRect(x + m + r() * (s - 2 * m - q), y + m + r() * (s - 2 * m - q), q, q); cx.restore(); return; }
  const n = [6, 11, 19][g.dens], lw = Math.max(.6, s * [.028, .02, .014][g.dens]);
  cx.fillStyle = p.ink;
  for (let i = 0; i < n; i++) {
    const yy = y + m + (s - 2 * m) * (n === 1 ? .5 : i / (n - 1)), gaps = [0, r() < .55 ? 1 : 0, 1 + Math.floor(r() * 3)][g.intr];
    let xs = [x + m]; for (let k = 0; k < gaps; k++) xs.push(x + m + (s - 2 * m) * (.1 + r() * .8));
    xs.sort((a, b) => a - b); xs.push(x + s - m);
    for (let k = 0; k < xs.length - 1; k++) { const a = xs[k] + (k ? s * .035 : 0), b = xs[k + 1] - (k < xs.length - 2 ? s * .035 : 0); if (b > a) cx.fillRect(a, yy - lw / 2 + (g.intr === 2 ? (r() - .5) * s * .03 : 0), b - a, lw); }
  }
  const fx = x + m + r() * (s - 2 * m), fy = y + m + r() * (s - 2 * m), fr = s * (.12 + r() * .14);
  cx.fillStyle = p.a; cx.beginPath();
  if (g.form === 0) { cx.arc(fx, fy, fr, 0, TAU); cx.fill(); }
  else if (g.form === 1) { cx.arc(fx, fy, fr * 1.2, Math.PI, TAU); cx.closePath(); cx.fill(); }
  else if (g.form === 2) { cx.fillRect(fx - fr * .28, y + m * .6, fr * .56, s - m * 1.2); }
  cx.restore();
}

 
function carveFig(el) {
  const box = el.querySelector('.cv'), out = el.querySelector('.val'), [bAuto, bReset] = el.querySelectorAll('button'), base = el.dataset.src;
  const fig = new Image(), stone = new Image(); let ok = 0; fig.onload = stone.onload = () => { if (++ok === 2) { reset(); s.dirty = true; } };
  fig.src = base + 'sculpture.webp'; stone.src = base + 'block.webp';
  const M = document.createElement('canvas'), mx = M.getContext('2d', { willReadFrequently: true }), L = document.createElement('canvas'), lx = L.getContext('2d');
  let geo = null, chips = [], auto = 0, autoT = 0, tool = null, last = null, frame = 0, pct = 0, figMask = null;
  function layout(s) { const ar = 900 / 1200, h = s.h - 24, w = h * ar; geo = { x: (s.w - w) / 2, y: 12, w, h }; M.width = L.width = Math.round(w); M.height = L.height = Math.round(h); }
  function reset() {
    if (!geo || ok < 2) return; mx.globalCompositeOperation = 'source-over'; mx.clearRect(0, 0, M.width, M.height); mx.drawImage(stone, 0, 0, M.width, M.height);
    
    const r = rng(3); mx.globalCompositeOperation = 'destination-out'; mx.fillRect(0, 0, M.width, M.height * .2); for (let i = 0; i < 260; i++) cut(r() * M.width, (.2 + Math.pow(r(), 1.8) * .1) * M.height, M.width * .05, false, r);
    const t = document.createElement('canvas'); t.width = 60; t.height = 80; const tx = t.getContext('2d'); tx.drawImage(fig, 0, 0, 60, 80); const d = tx.getImageData(0, 0, 60, 80).data; figMask = []; for (let i = 0; i < 4800; i++) if (d[i * 4 + 3] > 128) figMask.push(i);
    chips = []; s.dirty = true;
  }
  function cut(x, y, R, fly = true, r = Math.random) {
    mx.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 7; k++) { const a = r() * TAU, d = r() * R * .55, rr = R * (.25 + r() * .4); mx.beginPath(); const n = 6, ph = r() * TAU; for (let q = 0; q < n; q++) { const aa = ph + q / n * TAU, rq = rr * (.7 + r() * .5); const px = x + Math.cos(a) * d + Math.cos(aa) * rq, py = y + Math.sin(a) * d + Math.sin(aa) * rq; q ? mx.lineTo(px, py) : mx.moveTo(px, py); } mx.closePath(); mx.fill(); }
    if (fly && chips.length < 260) for (let k = 0; k < 4; k++) chips.push({ x: geo.x + x, y: geo.y + y, vx: (Math.random() - .5) * 260, vy: -60 - Math.random() * 240, l: 1, s: 2 + Math.random() * 4, r: Math.random() * TAU });
  }
  const toM = (x, y) => [x - geo.x, y - geo.y];
  pointer(box, {
    down: (x, y) => { if (!geo) return; auto = 0; bAuto.classList.remove('on'); last = toM(x, y); cut(...last, geo.w * .045); s.dirty = true; },
    move: (x, y, dn) => { tool = [x, y]; if (dn && last && geo) { const p = toM(x, y), d = Math.hypot(p[0] - last[0], p[1] - last[1]), n = Math.ceil(d / (geo.w * .015)); for (let q = 1; q <= n; q++) cut(mix(last[0], p[0], q / n), mix(last[1], p[1], q / n), geo.w * .045, q === n); last = p; } s.dirty = true; },
    up: () => { last = null; }, leave: () => { tool = null; s.dirty = true; }
  });
  bAuto.addEventListener('click', () => { auto = auto ? 0 : 1; autoT = 0; bAuto.classList.toggle('on', !!auto); });
  bReset.addEventListener('click', () => { auto = 0; bAuto.classList.remove('on'); reset(); });
  const s = canvasFig(box, {
    aspect: w => w < 600 ? .72 : 1.55,
    resize(s) { layout(s); reset(); },
    draw(s, dt) {
      if (ok < 2 || !geo) return;
      if (auto) { autoT += dt; for (let q = 0; q < 3; q++) { const a = autoT * 2.1 + q * 2.1; cut((.5 + .36 * Math.sin(a * .83) * Math.cos(a * .21)) * M.width, clamp(.12 + autoT * .045 + .08 * Math.sin(a * 1.7), 0, .98) * M.height, geo.w * .04, q === 0); } if (pct > .78) { auto = 0; bAuto.classList.remove('on'); } s.dirty = true; }
      if (!s.dirty && !chips.length) return; s.dirty = false;
      const { cx, w, h } = s, { x, y, w: gw, h: gh } = geo;
      cx.fillStyle = '#121211'; cx.fillRect(0, 0, w, h);
      cx.drawImage(fig, x, y, gw, gh);
      
      lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, L.width, L.height); lx.drawImage(stone, 0, 0, L.width, L.height); lx.globalCompositeOperation = 'destination-in'; lx.drawImage(M, 0, 0);
      cx.save(); cx.globalAlpha = .55; cx.filter = 'blur(7px) brightness(0)'; cx.drawImage(L, x + 5, y + 9); cx.restore(); cx.filter = 'none';
      cx.drawImage(L, x, y);
      for (let i = chips.length - 1; i >= 0; i--) { const c = chips[i]; c.vy += 900 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.l -= dt * 1.3; if (c.l <= 0 || c.y > h) { chips.splice(i, 1); continue; } cx.globalAlpha = c.l; cx.fillStyle = '#C9C5BC'; cx.save(); cx.translate(c.x, c.y); cx.rotate(c.r += dt * 6); cx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s * .7); cx.restore(); }
      cx.globalAlpha = 1;
      if (tool) { cx.strokeStyle = 'rgba(245,244,240,.7)'; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(tool[0], tool[1], geo.w * .045, 0, TAU); cx.stroke(); }
      if (++frame % 6 === 0 || pct === 0) { const t = document.createElement('canvas'); t.width = 60; t.height = 80; const tx = t.getContext('2d'); tx.drawImage(M, 0, 0, 60, 80); const d = tx.getImageData(0, 0, 60, 80).data; let n = 0; for (const i of figMask) if (d[i * 4 + 3] < 100) n++; pct = n / figMask.length; }
      const P = Math.round(pct * 100);
      txt(cx, `${P}% of the figure uncovered`, 16, 26, { c: '#B8B5AE' }); txt(cx, 'Drag to carve', w - 16, 26, { c: '#8C8A84', al: 'right' });
      if (out) out.textContent = P < 35 ? 'Barely begun' : P < 75 ? 'Emerging' : P < 96 ? 'Almost free' : 'Finished?';
    }
  });
}

 
function familyFig(el) {
  const box = el.querySelector('.cv'), out = el.querySelector('.val'), [bReset] = el.querySelectorAll('button'), pop = el.querySelector('.pop');
  const N = 1000, ALL = []; for (let i = 0; i < N; i++) ALL.push(genes(i + 1));
  const KEYS = [['dens', DENS, 'density'], ['form', FORMS, 'form'], ['pal', PALS.map(p => p.n), 'ground'], ['intr', INTR, 'line']];
  let rules = [], geo = null, fade = new Float32Array(N), flash = 0;
  const banned = g => rules.some(r => g[r.k] === r.v && (!g.empty || r.k === 'pal'));
  function openPop(i, x, y) {
    const g = ALL[i]; pop.innerHTML = `<p>Remove from the system</p>` + KEYS.map(([k, names, lab]) => `<button class="bt" data-k="${k}" data-v="${g[k]}">${lab[0].toUpperCase() + lab.slice(1)}: ${names[g[k]].toLowerCase()}</button>`).join('') + `<button class="bt x">Cancel</button>`;
    const b = box.getBoundingClientRect(); pop.style.left = clamp(x - 110, 8, b.width - 236) + 'px'; pop.style.top = clamp(y + 12, 8, b.height - 220) + 'px'; pop.hidden = false;
  }
  pop.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return; pop.hidden = true; if (t.classList.contains('x')) return;
    const k = t.dataset.k, v = +t.dataset.v; if (!rules.some(r => r.k === k && r.v === v)) rules.push({ k, v, lab: KEYS.find(q => q[0] === k)[2] + ' ' + KEYS.find(q => q[0] === k)[1][v].toLowerCase() }); flash = 1; s.dirty = true;
  });
  bReset.addEventListener('click', () => { rules = []; pop.hidden = true; s.dirty = true; });
  pointer(box, { up: (x, y, moved) => { if (moved || !geo) return; const c = Math.floor((x - geo.ox) / geo.cs), r = Math.floor((y - geo.oy) / geo.cs); if (c >= 0 && c < geo.cols && r >= 0 && r < geo.rows) { const i = r * geo.cols + c; if (!banned(ALL[i])) openPop(i, x, y); } else pop.hidden = true; } });
  const s = canvasFig(box, {
    aspect: w => { const n = w < 600, cols = n ? 6 : 12, rows = n ? 6 : 4, cs = (w - 32) / cols, dot = (w - 32) / (n ? 50 : 100); return w / (40 + rows * cs + 18 + 24 + (n ? 20 : 10) * dot + 34); },
    draw(s, dt) {
      let mv = s.dirty; s.dirty = false;
      for (let i = 0; i < N; i++) { const tg = banned(ALL[i]) ? 1 : 0, nv = RM ? tg : mix(fade[i], tg, .12); if (Math.abs(nv - fade[i]) > .002) mv = true; fade[i] = Math.abs(nv - tg) < .002 ? tg : nv; }
      if (flash > 0) { flash = Math.max(0, flash - dt * 1.2); mv = true; }
      if (!mv) return;
      const { cx, w, h } = s, narrow = w < 600, pad = 16, top = 40;
      cx.fillStyle = STAGE; cx.fillRect(0, 0, w, h);
      const cols = narrow ? 6 : 12, rows = narrow ? 6 : 4, cs = (w - pad * 2) / cols, ox = pad, oy = top; geo = { cols, rows, cs, ox, oy };
      txt(cx, `the ${cols * rows} outputs you have seen`, pad, 24, { c: INK });
      for (let i = 0; i < cols * rows; i++) {
        const x = ox + (i % cols) * cs, y = oy + Math.floor(i / cols) * cs, g = ALL[i], f = fade[i];
        comp(cx, x + 3, y + 3, cs - 6, g);
        if (f > .01) { cx.globalAlpha = f * .86; cx.fillStyle = STAGE; cx.fillRect(x + 3, y + 3, cs - 6, cs - 6); cx.globalAlpha = f; cx.strokeStyle = GOLD; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(x + 6, y + cs - 6); cx.lineTo(x + 6 + (cs - 12) * f, y + cs - 6 - (cs - 12) * f); cx.stroke(); cx.globalAlpha = 1; }
      }
      
      const sy = oy + rows * cs + 18, sc = narrow ? 50 : 100, sr = N / sc, dot = (w - pad * 2) / sc;
      txt(cx, `the ${fmt(N)} outputs the system can make`, pad, sy + 14, { c: INK }); cx.fillStyle = INK; cx.fillRect(pad, sy - 4, w - pad * 2, 1);
      let gone = 0, goneSeen = 0;
      for (let i = 0; i < N; i++) {
        const x = pad + (i % sc) * dot, y = sy + 24 + Math.floor(i / sc) * dot, f = fade[i]; if (f > .5) { gone++; if (i < cols * rows) goneSeen++; }
        cx.fillStyle = f > .5 ? GOLD : i < cols * rows ? INK : '#3A4B85'; cx.globalAlpha = 1; const q = f > .5 ? dot - 1.5 : dot - 3.5; cx.fillRect(x + (dot - q) / 2, y + (dot - q) / 2, q, q);
      }
      cx.globalAlpha = 1;
      const ty = sy + 24 + sr * dot + 20;
      if (rules.length) {
        txt(cx, `${rules.length === 1 ? 'one rule' : rules.length + ' rules'} · removed ${fmt(gone)} of ${fmt(N)} · you had seen ${goneSeen}`, pad, ty, { c: GOLD });
        txt(cx, rules.map(r => 'no ' + r.lab).join(' · '), w - pad, 24, { c: GOLD, al: 'right' });
      } else txt(cx, 'tap an output you would correct', pad, ty, { c: MUTE });
      if (out) out.textContent = rules.length ? `${fmt(gone)} unseen images removed` : 'no rules yet';
    }
  });
}

 
function breedFig(el) {
  const box = el.querySelector('.cv'), out = el.querySelector('.val'), bs = el.querySelectorAll('button'), base = el.dataset.src;
  let MAN = null, fam = 'f1', path = [], A = null, B = null, kids = null, born = 0, pick = -1, look = null, hover = -1, geo = null, msg = '', cache = {};
  const load = k => cache[k] || (cache[k] = new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = base + k + '.webp'; }));
  fetch(base + 'manifest.json').then(r => r.json()).then(m => { MAN = m; start(); });
  async function start() { path = []; pick = -1; msg = ''; const p = await load(fam + '-p'); A = { im: p, i: 0 }; B = { im: p, i: 1 }; await show(); }
  async function show() { const key = fam + '-' + (path.join('-') || 'r'); kids = { im: await load(key), src: MAN[key] }; born = 0; s.dirty = true; if (out) out.textContent = `Generation ${path.length + 1}`; }
  async function choose(i) {
    if (!kids || !kids.im) return; const d = path.length;
    if (d >= 2) { pick = i; msg = 'Kept. Begin again, or meet the other family.'; s.dirty = true; return; }
    const k = { im: kids.im, i }; if (d % 2 === 0) A = k; else B = k; path.push(i); await show();
  }
  bs[0].addEventListener('click', () => { fam = 'f1'; bs[0].classList.add('on'); bs[1].classList.remove('on'); start(); });
  bs[1].addEventListener('click', () => { fam = 'f2'; bs[1].classList.add('on'); bs[0].classList.remove('on'); start(); });
  bs[2].addEventListener('click', start);
  const hit = (x, y) => geo ? geo.kids.findIndex(k => Math.abs(x - k[0]) < k[2] * .55 && Math.abs(y - k[1]) < k[2] * .55) : -1;
  pointer(box, { move: (x, y) => { look = [x, y]; const hv = hit(x, y); if (hv !== hover) { hover = hv; box.style.cursor = hv >= 0 ? 'pointer' : 'default'; } }, up: (x, y, moved) => { if (moved) return; const i = hit(x, y); if (i >= 0) choose(i); }, leave: () => { hover = -1; } });
  const sprite = (cx, im, i, x, y, S, a = 1) => { if (!im) return; cx.globalAlpha = a; cx.drawImage(im, i * 300, 0, 300, 300, x - S / 2, y - S / 2, S, S); cx.globalAlpha = 1; };
  const s = canvasFig(box, {
    aspect: w => w < 600 ? .66 : 1.75,
    draw(s, dt) {
      const { cx, w, h, t } = s, narrow = w < 600, pad = 16; born = Math.min(1, born + dt * 1.4);
      cx.fillStyle = '#24346A'; cx.fillRect(0, 0, w, h);
      if (!A) { txt(cx, 'Loading the family', pad, 28, { c: MUTE }); return; }
      const topH = narrow ? h * .46 : h * .55, PS = Math.min(topH * .92, w * (narrow ? .44 : .25));
      const px = [w * (narrow ? .27 : .33), w * (narrow ? .73 : .67)], py = topH * .52;
      [A, B].forEach((p, i) => { const bob = Math.sin(t * 1.1 + i * 2) * 4; sprite(cx, p.im, p.i, px[i], py + bob, PS); });
      txt(cx, 'Parent', px[0], py + PS * .5 + 4, { c: SOFT, al: 'center' }); txt(cx, 'Parent', px[1], py + PS * .5 + 4, { c: SOFT, al: 'center' });
      cx.strokeStyle = SOFT; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(w / 2 - 9, py - 9); cx.lineTo(w / 2 + 9, py + 9); cx.moveTo(w / 2 + 9, py - 9); cx.lineTo(w / 2 - 9, py + 9); cx.stroke();
      txt(cx, fam === 'f1' ? 'First family' : 'Second family', pad, 28, { c: INK, w: 600 });
      txt(cx, path.length ? `Generation ${path.length + 1}` : 'Parents from the drawn corpus', w - pad, 28, { c: MUTE, al: 'right' });
      cx.fillStyle = 'rgba(241,233,214,.15)'; cx.fillRect(pad, topH + 8, w - pad * 2, 1);
      const cols = narrow ? 4 : 8, rows = 8 / cols, cy0 = topH + 16, ch = (h - cy0 - (narrow ? 48 : 30)) / rows, cw = (w - pad * 2) / cols, KS = Math.min(cw, ch - 18) * 1.02; geo = { kids: [] };
      for (let i = 0; i < 8; i++) {
        const x = pad + (i % cols + .5) * cw, y = cy0 + Math.floor(i / cols) * ch + (ch - 18) / 2, a = clamp(born * 2 - i * .1, 0, 1), sc = (i === hover ? 1.08 : 1) * (.7 + .3 * a);
        geo.kids.push([x, y, KS]);
        if (kids && kids.im) sprite(cx, kids.im, i, x, y + (1 - a) * 16 + Math.sin(t * 1.4 + i) * 2, KS * sc, (pick >= 0 && pick !== i) ? .25 : a);
        if (kids && kids.src) { const g = kids.src[i], bw = Math.min(cw * .6, 72), q = bw / g.length; g.forEach((v, k) => { cx.fillStyle = v === 2 ? GOLD : v ? '#6F7BA6' : INK; cx.fillRect(x - bw / 2 + k * q + .5, y + (ch - 18) / 2 + 2, q - 1, 5); }); }
      }
      let lx = pad; const ly = h - 10;
      [[INK, narrow ? 'First parent' : 'From the first parent'], ['#6F7BA6', narrow ? 'Second parent' : 'From the second'], [GOLD, 'Mutated']].forEach(([c, l]) => { cx.fillStyle = c; cx.fillRect(lx, ly - 9, 9, 9); txt(cx, l, lx + 14, ly, { c: MUTE, s: 11 }); cx.font = `500 14px ${DISP}`; lx += cx.measureText(l).width + (narrow ? 26 : 34); });
      const hy = narrow ? ly - 18 : ly, ha = narrow ? 'left' : 'right', hx = narrow ? pad : w - pad;
      if (msg) txt(cx, msg, hx, hy, { c: GOLD, al: ha, s: 11 }); else txt(cx, path.length < 2 ? 'Tap a child to make it a parent' : 'Tap the child you would keep', hx, hy, { c: MUTE, al: ha, s: 11 });
    }
  });
}

 
function oddsFig(el) {
  const box = el.querySelector('.cv'), out = el.querySelector('.val'), [bReset] = el.querySelectorAll('button');
  const V = [{ n: 'Common field', c: '#6F7BA6' }, { n: 'Dense', c: INK }, { n: 'Saturated', c: '#E08A8F' }, { n: 'Nearly empty', c: GOLD }];
  const DEF = [62, 24, 11, 3]; let W = DEF.slice(), geo = null, drag = -1, shown = new Float32Array(V.length);
  const N = 120, U = []; for (let i = 0; i < N; i++) U.push(hash(i, 77));
  function variantOf(i) { const t = W.reduce((a, b) => a + b, 0); let s = 0; for (let k = 0; k < V.length; k++) { s += W[k] / t; if (U[i] < s) return k; } return V.length - 1; }
  function gOf(i, v) { const g = genes(i * 3 + 11); g.empty = v === 3; if (v === 1) { g.dens = 2; g.intr = 2; } if (v === 2) { g.pal = 4 - (i % 2); g.form = i % 3; } if (v === 0) { g.pal = i % 3; g.dens = 1; g.intr = Math.min(g.intr, 1); } return g; }
  bReset.addEventListener('click', () => { W = DEF.slice(); s.dirty = true; });
  const setW = (k, y) => { const { y0, y1 } = geo; W[k] = Math.round(clamp((y1 - y) / (y1 - y0), 0, 1) * 100); if (W.every(v => v === 0)) W[k] = 1; s.dirty = true; };
  pointer(box, {
    down: (x, y) => { if (!geo) return; const k = geo.bars.findIndex(b => x > b[0] - 6 && x < b[0] + b[1] + 6 && y > geo.y0 - 30 && y < geo.y1 + 30); if (k >= 0) { drag = k; setW(k, y); } },
    move: (x, y, dn) => { if (dn && drag >= 0) setW(drag, y); }, up: () => { drag = -1; }
  });
  const s = canvasFig(box, {
    aspect: w => { if (w < 600) { const cs = (w - 32) / 12; return w / (64 + 150 + 60 + 10 * cs + 30); } const rw = w - (32 + w * .34 + 40), cs = rw / 15; return w / (40 + 8 * cs + 34); },
    draw(s, dt) {
      const t = W.reduce((a, b) => a + b, 0) || 1; let mv = s.dirty; s.dirty = false;
      for (let k = 0; k < V.length; k++) { const tg = W[k] / t, nv = mix(shown[k], tg, .2); if (Math.abs(nv - shown[k]) > .0005) mv = true; shown[k] = nv; }
      if (!mv) return;
      const { cx, w, h } = s, narrow = w < 600, pad = 16;
      cx.fillStyle = STAGE; cx.fillRect(0, 0, w, h);
      
      const lw = narrow ? w - pad * 2 : w * .34, y0 = 64, y1 = narrow ? y0 + 150 : h - 34, bw = (lw - 18 * 3) / 4;
      geo = { y0, y1, bars: [] };
      txt(cx, 'The weights: drag the bars', pad, 24, { c: INK });
      V.forEach((v, k) => {
        const x = pad + k * (bw + 18), p = shown[k], bh = (y1 - y0) * clamp(W[k] / 100, 0, 1); geo.bars.push([x, bw]);
        cx.fillStyle = 'rgba(241,233,214,.07)'; cx.fillRect(x, y0, bw, y1 - y0);
        cx.fillStyle = v.c; cx.fillRect(x, y1 - bh, bw, bh);
        cx.fillStyle = INK; cx.fillRect(x - 3, y1 - bh - 1.5, bw + 6, 3);
        txt(cx, Math.round(p * 100) + '%', x, y0 - 10, { c: k === 3 ? GOLD : INK, f: DISP, w: 600, s: narrow ? 17 : 22, up: false });
        txt(cx, narrow ? (k === 3 ? 'Empty' : v.n.split(' ')[0]) : v.n, x, y1 + 16, { c: SOFT, s: narrow ? 10.5 : 11.5 });
      });
      
      const rx = narrow ? pad : pad + lw + 40, ry = narrow ? y1 + 60 : 40, rw = narrow ? w - pad * 2 : w - rx - pad;
      const cols = narrow ? 12 : 15, rows = N / cols, cs = rw / cols;
      txt(cx, 'one edition of 120', rx, ry - 12, { c: INK });
      const cnt = [0, 0, 0, 0];
      for (let i = 0; i < N; i++) { const v = variantOf(i); cnt[v]++; comp(cx, rx + (i % cols) * cs + 1.5, ry + Math.floor(i / cols) * cs + 1.5, cs - 3, gOf(i, v)); if (v === 3) { cx.strokeStyle = GOLD; cx.lineWidth = 1.5; cx.strokeRect(rx + (i % cols) * cs + 1.5, ry + Math.floor(i / cols) * cs + 1.5, cs - 3, cs - 3); } }
      const ty = ry + rows * cs + 16;
      const share = cnt[3] / N, mood = share < .06 ? 'an exception' : share < .2 ? 'a minority voice' : share < .45 ? 'a second language' : 'the everyday face of the series';
      txt(cx, `nearly empty: ${cnt[3]} of ${N} · ${mood}`, rx, ty, { c: share >= .2 ? GOLD : SOFT });
      if (out) out.textContent = mood;
    }
  });
}

 
function mintFig(el) {
  const box = el.querySelector('.cv'), out = el.querySelector('.val'), [bOne, bAll, bNew, bRank] = el.querySelectorAll('button');
  const N = 200; let ed = 1, G = [], minted = 0, run = false, acc = 0, mode = 0, top = -1, changes = 0, hist = [], hl = 0;
  const KEYS = ['pal', 'dens', 'form', 'intr', 'empty'];
  function newEd() { G = []; for (let i = 0; i < N; i++) G.push(genes(ed * 1000 + i + 7)); minted = 0; top = -1; changes = 0; hist = []; run = false; bAll.classList.remove('on'); }
  newEd();
  function rank() {
    if (!minted) return []; const f = KEYS.map(() => new Map());
    for (let i = 0; i < minted; i++) KEYS.forEach((k, j) => f[j].set(+G[i][k], (f[j].get(+G[i][k]) || 0) + 1));
    const sc = []; for (let i = 0; i < minted; i++) { let a = 0, b = 0; KEYS.forEach((k, j) => { const p = f[j].get(+G[i][k]) / minted; a += 1 / p; b += -Math.log(p); }); sc.push([i, mode ? b : a]); }
    return sc.sort((x, y) => y[1] - x[1]);
  }
  const step = () => { if (minted < N) { minted++; const r = rank(), nt = r[0][0]; if (nt !== top) { if (top >= 0) changes++; top = nt; hl = 1; } hist.push(top); } else { run = false; bAll.classList.remove('on'); } s.dirty = true; };
  bOne.addEventListener('click', () => { run = false; bAll.classList.remove('on'); step(); });
  bAll.addEventListener('click', () => { if (minted >= N) return; run = !run; bAll.classList.toggle('on', run); });
  bNew.addEventListener('click', () => { ed++; newEd(); s.dirty = true; });
  bRank.addEventListener('click', () => { mode = 1 - mode; bRank.textContent = mode ? 'Ranking: information score' : 'Ranking: sum of rarities'; const r = rank(); if (r.length && r[0][0] !== top) { top = r[0][0]; changes++; hl = 1; } s.dirty = true; });
  const s = canvasFig(box, {
    aspect: w => { if (w < 600) { const cs = (w - 32) / 14; return w / (40 + 15 * cs + 26 + w * .42 + 24); } const cs = w * .62 / 20; return w / (40 + 10 * cs + 46); },
    draw(s, dt) {
      if (run) { acc += dt; while (acc > .04) { acc -= .04; step(); } }
      if (hl > 0) { hl = Math.max(0, hl - dt * 1.5); s.dirty = true; }
      if (!s.dirty) return; s.dirty = false;
      const { cx, w, h } = s, narrow = w < 600, pad = 16;
      cx.fillStyle = STAGE; cx.fillRect(0, 0, w, h);
      const gw = narrow ? w - pad * 2 : w * .62, cols = narrow ? 14 : 20, rows = Math.ceil(N / cols), cs = gw / cols, gy = 40;
      txt(cx, `edition ${ed} · ${minted} / ${N} minted`, pad, 24, { c: INK });
      for (let i = 0; i < N; i++) {
        const x = pad + (i % cols) * cs, y = gy + Math.floor(i / cols) * cs;
        if (i < minted) comp(cx, x + 1, y + 1, cs - 2, G[i]); else { cx.fillStyle = 'rgba(241,233,214,.06)'; cx.fillRect(x + 1, y + 1, cs - 2, cs - 2); }
        if (i === top) { cx.strokeStyle = GOLD; cx.lineWidth = 2 + hl * 3; cx.strokeRect(x - hl * 3, y - hl * 3, cs + hl * 6, cs + hl * 6); }
      }
      
      const px = narrow ? pad : pad + gw + 32, py = narrow ? gy + rows * cs + 26 : gy, pw = narrow ? w * .42 : w - px - pad;
      const big = Math.min(pw, narrow ? h - py - 20 : h - py - 110);
      txt(cx, 'ranked rarest so far', px, py - 12 + (narrow ? 0 : 0), { c: GOLD });
      if (top >= 0) {
        comp(cx, px, py, big, G[top]);
        const g = G[top], tx = narrow ? px + big + 16 : px, ty = narrow ? py + 14 : py + big + 22;
        const lines = [`no. ${top + 1}`, g.empty ? 'nearly empty' : `${PALS[g.pal].n} · ${DENS[g.dens]}`, g.empty ? PALS[g.pal].n + ' ground' : `${FORMS[g.form]} · ${INTR[g.intr]}`, `changed ${changes}×`];
        lines.forEach((l, i) => txt(cx, l, tx, ty + i * 16, { c: i ? SOFT : INK, w: i ? 500 : 500 }));
      } else { cx.fillStyle = 'rgba(241,233,214,.06)'; cx.fillRect(px, py, big, big); txt(cx, 'nothing minted yet', px + 10, py + 22, { c: MUTE }); }
      
      if (!narrow && hist.length > 1) {
        const hx = pad, hy = h - 14, hw = gw; cx.fillStyle = LINE; cx.fillRect(hx, hy, hw, 1);
        for (let i = 1; i < hist.length; i++) if (hist[i] !== hist[i - 1]) { cx.fillStyle = GOLD; cx.fillRect(hx + hw * i / N - 1, hy - 7, 2, 7); }
        txt(cx, 'each tick: the title of rarest moved', hx, hy - 12, { c: MUTE, s: 11 });
      }
      if (out) out.textContent = top >= 0 ? `rarest: no. ${top + 1}` : 'not minted';
    }
  });
}

 
const MAP = { carve: carveFig, family: familyFig, breed: breedFig, odds: oddsFig, mint: mintFig };
function boot() { document.querySelectorAll('[data-fig]').forEach(el => { try { MAP[el.dataset.fig](el); } catch (e) { console.error(el.dataset.fig, e); } }); }
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(boot);
})();
