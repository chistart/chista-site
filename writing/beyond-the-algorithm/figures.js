(() => {
'use strict';
const PAPER = '#1D2A52', INK = '#F1E9D6', GOLD = '#D3AC55', NIGHT = '#141D3D', MUTE = '#A3ABC6';
const PLATE = '#24346A', SOFT = '#CFC6B2', HAIR = 'rgba(241,233,214,.22)';
const PAL = ['#E46A5E', '#D9A441', '#7C8BD6', '#56B3AC', '#E3A9A0', '#F1E9D6', '#8FB07A', '#DB8645'];
const SANS = '"Inter Tight", "Helvetica Neue", Arial, sans-serif';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;

function rng(s) { s = s >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function noise1(seed) { const r = rng(seed), g = []; for (let i = 0; i < 256; i++) g.push(r() * 2 - 1); return x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return g[i & 255] * (1 - u) + g[(i + 1) & 255] * u; }; }

function canvasFig(el, opts) {
  const cv = document.createElement('canvas'); el.appendChild(cv); if (opts.aspect) el.style.aspectRatio = 'auto';
  const cx = cv.getContext('2d');
  const st = { w: 0, h: 0, t: 0, vis: false, raf: 0, last: 0, cv, cx };
  function size() {
    const r = el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(10, Math.round(r.width)), h = Math.max(10, Math.round(opts.aspect ? r.width / opts.aspect(r.width) : r.height));
    if (w === st.w && h === st.h) return;
    st.w = w; st.h = h; cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cx.setTransform(d, 0, 0, d, 0, 0); opts.resize && opts.resize(st); if (!st.vis || RM || !opts.loop) opts.draw(st, 0);
  }
  function loop(ts) {
    const dt = st.last ? Math.min(.05, (ts - st.last) / 1000) : 0; st.last = ts; st.t += dt;
    opts.draw(st, dt); st.raf = requestAnimationFrame(loop);
  }
  st.redraw = () => opts.draw(st, 0);
  st.kick = () => { if (!st.raf && (RM || !opts.loop)) opts.draw(st, 0); };
  new ResizeObserver(size).observe(el);
  new IntersectionObserver(es => es.forEach(e => {
    st.vis = e.isIntersecting;
    if (st.vis && opts.loop && !RM && !st.raf) { st.last = 0; st.raf = requestAnimationFrame(loop); }
    if (!st.vis && st.raf) { cancelAnimationFrame(st.raf); st.raf = 0; }
    if (st.vis && opts.onShow) opts.onShow(st);
  }), { rootMargin: '120px' }).observe(el);
  size();
  return st;
}
const $ = (s, r = document) => r.querySelector(s);
 
function ptr(el) {
  const p = { x: 0, y: 0, in: false, down: false, dx: 0, dy: 0, taps: [] };
  const loc = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  el.addEventListener('pointerdown', e => { [p.x, p.y] = loc(e); p.down = p.in = true; p.taps.push([p.x, p.y]); });
  el.addEventListener('pointermove', e => { const [x, y] = loc(e); if (p.down) { p.dx += x - p.x; p.dy += y - p.y; } p.x = x; p.y = y; p.in = true; });
  addEventListener('pointerup', () => { p.down = false; });
  el.addEventListener('pointercancel', () => { p.down = false; p.in = false; });
  el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') p.in = false; });
  return p;
}

function hero(fig) {
  const el = $('.cv', fig);
  const N = 96; let lines = [];
  const nz = noise1(7), nz2 = noise1(19);
  canvasFig(el, {
    loop: true,
    resize(s) { lines = []; for (let i = 0; i < N; i++) lines.push({ y: i / (N - 1), ph: i * .07 }); },
    draw(s) {
      const { cx, w, h, t } = s; cx.fillStyle = PAPER; cx.fillRect(0, 0, w, h);
      const m = 2;
      for (let i = 0; i < N; i++) {
        const L = lines[i], k = i / (N - 1);
        const chaos = Math.pow(Math.max(0, Math.sin(t * .18 + k * 2.2)), 3);
        cx.beginPath();
        const steps = 120;
        for (let j = 0; j <= steps; j++) {
          const u = j / steps, x = m + u * (w - 2 * m);
          const a = nz(u * 4 + k * 3 + t * .15) * .5 + nz2(u * 11 - t * .2 + i) * .5;
          const y = m + k * (h - 2 * m) + a * chaos * h * .09 + Math.sin(u * 9 + k * 5) * chaos * 3;
          j ? cx.lineTo(x, y) : cx.moveTo(x, y);
        }
        const red = i === 61;
        cx.strokeStyle = red ? GOLD : INK; cx.globalAlpha = red ? .95 : .18 + .5 * chaos;
        cx.lineWidth = red ? 1.6 : .8; cx.stroke();
      }
      cx.globalAlpha = 1;
    }
  });
}

function orderFig(el) {
  const box = $('.cv', el), rg = $('input', el), out = $('.val', el);
  let auto = true, amt = .25, lens = 0; const P = ptr(box);
  const R = rng(4242), J = []; for (let i = 0; i < 4000; i++) J.push([R(), R(), R(), R()]);
  const s = canvasFig(box, {
    loop: true, aspect: w => w < 600 ? 1 : 1.9,
    draw(s) {
      const { cx, w, h, t } = s;
      if (auto && !RM) { amt = .5 - .5 * Math.cos(t * .35); rg.value = Math.round(amt * 100); }
      out.textContent = amt < .15 ? 'Order' : amt > .8 ? 'Disorder' : 'In between';
      cx.fillStyle = NIGHT; cx.fillRect(0, 0, w, h);
      const n = w < 520 ? 22 : 34, cell = Math.min(w, h * 1.6) / n, rows = Math.floor(h / cell) - 2, cols = n;
      const ox = (w - cols * cell) / 2, oy = (h - rows * cell) / 2;
      lens += ((P.in ? 1 : 0) - lens) * .08;
      cx.lineCap = 'round';
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const j = J[(r * cols + c) % J.length];
        const gx = ox + (c + .5) * cell, gy = oy + (r + .5) * cell, dd = Math.hypot(gx - P.x, gy - P.y) / (Math.min(w, h) * .22);
        const k = lens * Math.exp(-dd * dd), amtS = amt; amt = amt > .6 ? amt * (1 - k) : amt + k * (1 - amt);
        const cxx = ox + (c + .5) * cell + (j[0] - .5) * cell * amt * .9;
        const cyy = oy + (r + .5) * cell + (j[1] - .5) * cell * amt * .9;
        const a = (j[2] - .5) * Math.PI * amt * 1.2 + Math.PI / 4;
        const L = cell * .48;
        if (j[3] < amt * .22) { amt = amtS; continue; }
        cx.strokeStyle = j[3] > 1 - amt * .05 ? GOLD : INK; cx.globalAlpha = .9; cx.lineWidth = Math.max(1, cell * .07);
        cx.beginPath(); cx.moveTo(cxx - Math.cos(a) * L, cyy - Math.sin(a) * L); cx.lineTo(cxx + Math.cos(a) * L, cyy + Math.sin(a) * L); cx.stroke();
        amt = amtS;
      }
      cx.globalAlpha = 1;
    }
  });
  rg.addEventListener('input', () => { auto = false; amt = rg.value / 100; s.redraw(); });
}

function timeline(el) {
  const D = [
    [1925, 'Paul Klee', 'Pedagogical Sketchbook: visual elements taught as forces and relations.'],
    [1959, 'Vera Molnár', 'Works with an “imaginary machine”: procedures by hand, before any computer.'],
    [1960, 'François Morellet', 'Digits from a telephone directory decide where colour falls.'],
    [1965, 'First computer-art exhibitions', 'Nake, Nees and Noll show plotter drawings in Stuttgart and New York.'],
    [1966, 'Systemic Painting', 'Guggenheim, New York: formal systems at the centre of painting.'],
    [1968, 'Cybernetic Serendipity', 'ICA, London: artists, engineers and musicians in one room.'],
    [1970, 'Sol LeWitt', 'Wall Drawing 86 is conceived as instructions; the hand can be delegated.'],
    [1973, 'Harold Cohen', 'Begins AARON, a program that draws.'],
    [2003, 'Philip Galanter', '“What is Generative Art?”: the autonomous system as the defining idea.'],
    [2004, 'Casey Reas', 'Software Structures, Whitney Artport: a dialogue with LeWitt.'],
    [2021, 'NFT markets', 'Long-form generative series meet a speculative market.'],
    [2023, 'Coded, LACMA', 'Museums begin to write the longer history.'],
    [2024, 'AARON and Molnár', 'Whitney and Centre Pompidou retrospectives.'],
    [2025, 'Infinite Images', 'Toledo Museum of Art: the art of algorithms.']
  ];
  const wrap = document.createElement('ol'); wrap.className = 'tl';
  wrap.innerHTML = D.map(([y, a, b], i) => `<li style="--i:${i}"><b>${y}</b><strong>${a}</strong><span>${b}</span></li>`).join('');
  $('.fwrap', el).appendChild(wrap);
  new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) wrap.classList.add('on'); }), { threshold: .05 }).observe(wrap);
}

function venn(el) {
  const box = $('.cv', el), cap = $('.vcap', el);
  const C = [
    ['Visual intelligence', 'Form and perception', '#E46A5E', 'Years of drawing and looking: a memory of how forms, rhythm, space and colour behave.'],
    ['Computation', 'Rules and systems', '#7C8BD6', 'The capacity to state a process precisely enough that it can run without you.'],
    ['Concept', 'Meaning and inquiry', '#D9A441', 'The question the work is asking — the reason it exists at all.'],
    ['Material research', 'Medium and process', '#56B3AC', 'Inventing the brush, the paper, the physics: the instrument itself.']
  ];
  let hot = -1, hp = [0, 0, 0, 0], drag = -1;
  const s = canvasFig(box, {
    loop: true, aspect: w => w < 600 ? .95 : 1.9,
    draw(s, dt) {
      const { cx, w, h, t } = s; cx.fillStyle = NIGHT; cx.fillRect(0, 0, w, h);
      const R = Math.min(w * .27, h * .29), cxm = w / 2, cym = h / 2, off = R * .66;
      cx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i++) {
        if (drag !== i && C[i].ox) { C[i].ox *= .985; C[i].oy *= .985; }
        hp[i] += ((hot === i ? 1 : 0) - hp[i]) * Math.min(1, dt * 6 || 1);
        const a = i * TAU / 4 - Math.PI / 4 + Math.sin(t * .3 + i) * .05;
        const r = R * (1 + hp[i] * .08) * (1 + .02 * Math.sin(t * .7 + i * 2));
        const x = cxm + Math.cos(a) * off + (C[i].ox || 0), y = cym + Math.sin(a) * off + (C[i].oy || 0);
        const g = cx.createRadialGradient(x, y, r * .1, x, y, r);
        g.addColorStop(0, C[i][2] + (hot < 0 || hot === i ? '70' : '28')); g.addColorStop(1, C[i][2] + (hot < 0 || hot === i ? '58' : '1c'));
        cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill();
        C[i].pos = [x + Math.cos(a) * r * .36, y + Math.sin(a) * r * .42, x, y, r];
      }
      cx.globalCompositeOperation = 'source-over';
      const fs = Math.max(13, Math.min(22, w / 34));
      cx.textAlign = 'center';
      for (let i = 0; i < 4; i++) {
        const [x, y] = C[i].pos;
        cx.fillStyle = INK; cx.font = `600 ${fs}px ${SANS}`; cx.fillText(C[i][0], x, y);
        cx.fillStyle = INK; cx.font = `400 ${Math.max(12.5, fs * .72)}px ${SANS}`; cx.fillText(C[i][1], x, y + fs * 1.05);
      }
      const pulse = 1 + .03 * Math.sin(t * 1.6);
      cx.fillStyle = NIGHT; cx.beginPath(); cx.arc(cxm, cym, Math.max(38, R * .27) * pulse, 0, TAU); cx.fill();
      cx.strokeStyle = GOLD; cx.lineWidth = 1; cx.stroke();
      cx.fillStyle = GOLD; cx.font = `600 ${Math.max(13, fs * .72)}px ${SANS}`;
      cx.fillText('Artistic', cxm, cym - 2); cx.fillText('discovery', cxm, cym + Math.max(13, fs * .72));
    }
  });
  const ctl = $('.ctl', el); C.forEach((c, i) => { const b = document.createElement('button'); b.className = 'bt'; b.textContent = c[0]; b.addEventListener('click', () => set(hot === i ? -1 : i)); ctl.appendChild(b); });
  function set(i) { hot = i; cap.textContent = i < 0 ? cap.dataset.d : C[i][3]; [...ctl.children].forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); }); s.kick(); }
  function pick(e) {
    const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, bd = 1e9;
    C.forEach((c, i) => { if (!c.pos) return; const d = Math.hypot(x - c.pos[2], y - c.pos[3]); if (d < c.pos[4] && d < bd) { bd = d; best = i; } });
    return best;
  }
  let lx = 0, ly = 0;
  box.addEventListener('pointerdown', e => { drag = pick(e); lx = e.clientX; ly = e.clientY; set(drag); });
  addEventListener('pointermove', e => { if (drag < 0) return; const c = C[drag]; c.ox = (c.ox || 0) + e.clientX - lx; c.oy = (c.oy || 0) + e.clientY - ly; lx = e.clientX; ly = e.clientY; s.kick(); });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { drag = -1; }));
  box.addEventListener('dblclick', () => { C.forEach(c => { c.ox = c.oy = 0; }); s.kick(); });
  box.addEventListener('pointermove', e => { if (drag >= 0 || e.pointerType !== 'mouse') return; const p = pick(e); if (p !== hot && p >= 0) set(p); });
  box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && drag < 0) set(-1); });
}

const PI_DIGITS = '14159265358979323846264338327950288419716939937510582097494459230781640628620899862803482534211706798214808651328230664709384460955058223172535940812848111745028410270193852110555964462294895493038196442881097566593344612847564823378678316527120190914564856692346034861045432664821339360726024914127372458700660631558817488152092096282925409171536436789259036001133053054882046652138414695194151160943305727036575959195309218611738193261179310511854807446237996274956735188575272489122793818301194912';
function chanceFig(el) {
  const box = $('.cv', el), btn = $('button', el); let off = 0, start = 0;
  const s = canvasFig(box, {
    loop: true, aspect: () => 1,
    draw(s) {
      const { cx, w, h, t } = s; cx.fillStyle = PLATE; cx.fillRect(0, 0, w, h);
      const n = 18, m = w * .08, c = (w - 2 * m) / n, shown = RM ? n * n : Math.min(n * n, Math.floor((t - start) * 60));
      cx.font = `${c * .42}px ${SANS}`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      for (let i = 0; i < n * n; i++) {
        const d = +PI_DIGITS[(i + off) % PI_DIGITS.length], x = m + (i % n) * c, y = m + Math.floor(i / n) * c;
        if (i < shown) { if (d % 2) { cx.fillStyle = d === 1 || d === 7 ? GOLD : INK; cx.fillRect(x + .5, y + .5, c - 1, c - 1); } }
        else if (i < shown + 18) { cx.fillStyle = MUTE; cx.fillText(d, x + c / 2, y + c / 2 + 1); }
      }
      cx.strokeStyle = HAIR; cx.strokeRect(m, m, n * c, n * c);
    }
  });
  btn.addEventListener('click', () => { off = (off + 324) % PI_DIGITS.length; start = s.t; s.kick(); });
}
function instructionFig(el) {
  const box = $('.cv', el), btn = $('button', el); let seed = 3, paths = [], start = 0;
  function plan(w, h) {
    const R = rng(seed * 977), out = []; const n = 7;
    for (let k = 0; k < n; k++) {
      const pts = []; let x = w * (.1 + R() * .8), y = h * (.1 + R() * .8), a = R() * TAU;
      const len = 160 + R() * 160;
      for (let i = 0; i < len; i++) { a += (R() - .5) * .35 + Math.sin(i * .05 + k) * .04; x += Math.cos(a) * 2.2; y += Math.sin(a) * 2.2;
        if (x < w * .06 || x > w * .94) a = Math.PI - a; if (y < h * .06 || y > h * .94) a = -a; pts.push([x, y]); }
      out.push(pts);
    }
    return out;
  }
  const s = canvasFig(box, {
    loop: true, aspect: () => 1,
    resize(s) { paths = plan(s.w, s.h); },
    draw(s) {
      const { cx, w, h, t } = s; cx.fillStyle = PLATE; cx.fillRect(0, 0, w, h);
      const p = RM ? 1e9 : (t - start) * 220; let used = 0;
      cx.lineCap = 'round'; cx.lineJoin = 'round';
      paths.forEach((P, k) => {
        const upto = Math.max(0, Math.min(P.length, p - used)); used += P.length;
        if (upto < 2) return;
        cx.beginPath(); for (let i = 0; i < upto; i++) i ? cx.lineTo(P[i][0], P[i][1]) : cx.moveTo(P[i][0], P[i][1]);
        cx.strokeStyle = k === 0 ? GOLD : INK; cx.lineWidth = k === 0 ? 1.6 : 1.1; cx.globalAlpha = .85; cx.stroke();
        if (upto < P.length) { const q = P[Math.floor(upto) - 1]; cx.globalAlpha = 1; cx.fillStyle = GOLD; cx.beginPath(); cx.arc(q[0], q[1], 3, 0, TAU); cx.fill(); }
      });
      cx.globalAlpha = 1;
    }
  });
  btn.addEventListener('click', () => { seed++; paths = plan(s.w, s.h); start = s.t; s.kick(); });
  box.addEventListener('pointerdown', e => {
    const r = box.getBoundingClientRect(); let x = e.clientX - r.left, y = e.clientY - r.top, a = Math.random() * TAU; const pts = [];
    for (let i = 0; i < 260; i++) { a += (Math.random() - .5) * .35; x += Math.cos(a) * 2.2; y += Math.sin(a) * 2.2; if (x < s.w * .04 || x > s.w * .96) a = Math.PI - a; if (y < s.h * .04 || y > s.h * .96) a = -a; pts.push([x, y]); }
    const done = paths.reduce((n, P) => n + P.length, 0); start = s.t - done / 220; paths.push(pts); s.kick();
  });
}
function interruptFig(el) {
  const box = $('.cv', el), rg = $('input', el); let amt = .35, seed = 11; const cuts = [];
  const s = canvasFig(box, {
    loop: false, aspect: () => 1,
    draw(s) {
      const { cx, w, h } = s; cx.fillStyle = PLATE; cx.fillRect(0, 0, w, h);
      const R = rng(seed), nz = noise1(seed), n = 26, m = w * .08, c = (w - 2 * m) / n;
      cx.lineCap = 'butt'; cx.strokeStyle = INK; cx.lineWidth = Math.max(1, c * .07);
      for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) {
        const hole = nz(q * .35 + r * .9) + nz(r * .3 - q * .7 + 40);
        const a = Math.PI / 2 + (R() - .5) * Math.PI * amt * 1.6; const keep = hole < 1.2 - amt * 1.4;
        R();
        if (!keep) continue;
        const x = m + (q + .5) * c, y = m + (r + .5) * c, L = c * .62;
        if (cuts.some(([u, v]) => (u - x) ** 2 + (v - y) ** 2 < (c * 1.6) ** 2)) continue;
        cx.beginPath(); cx.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); cx.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); cx.stroke();
      }
    }
  });
  rg.addEventListener('input', () => { amt = rg.value / 100; s.redraw(); });
  let dn = false; const at = e => { const r = box.getBoundingClientRect(); cuts.push([e.clientX - r.left, e.clientY - r.top]); s.redraw(); };
  box.addEventListener('pointerdown', e => { dn = true; at(e); }); box.addEventListener('pointermove', e => { if (dn) at(e); }); addEventListener('pointerup', () => { dn = false; });
  box.addEventListener('dblclick', () => { cuts.length = 0; s.redraw(); });
}

function colourFig(el) {
  const box = $('.cv', el), hue = $('input', el), tog = $('button', el); let H = 28, reveal = 0, target = 0;
  const s = canvasFig(box, {
    loop: true, aspect: w => w < 600 ? .75 : 1.9,
    draw(s, dt) {
      const { cx, w, h } = s; reveal += (target - reveal) * Math.min(1, (dt || 1) * 5);
      const mid = `hsl(${H},38%,52%)`;
      const L = `hsl(${(H + 180) % 360},55%,22%)`, Rr = `hsl(${(H + 20) % 360},70%,80%)`;
      cx.fillStyle = L; cx.fillRect(0, 0, w / 2, h); cx.fillStyle = Rr; cx.fillRect(w / 2, 0, w / 2, h);
      const sz = Math.min(w / 2, h) * .34;
      const yy = h / 2 - sz / 2;
      cx.fillStyle = mid; cx.fillRect(w / 4 - sz / 2, yy, sz, sz); cx.fillRect(3 * w / 4 - sz / 2, yy, sz, sz);
      if (reveal > .01) {
        const bw = sz * .26;
        cx.globalAlpha = reveal; cx.fillStyle = mid; cx.fillRect(w / 4, h / 2 - bw / 2, w / 2 * reveal, bw); cx.globalAlpha = 1;
      }
    }
  });
  hue.addEventListener('input', () => { H = +hue.value; s.kick(); });
  let hx = null; box.addEventListener('pointerdown', e => { hx = e.clientX; }); addEventListener('pointerup', () => { hx = null; });
  box.addEventListener('pointermove', e => { if (hx === null) return; H = ((H + (e.clientX - hx) * .6) % 360 + 360) % 360; hx = e.clientX; hue.value = Math.round(H); s.kick(); });
  tog.addEventListener('click', () => { target = target ? 0 : 1; tog.textContent = target ? 'Separate them' : 'Join the two squares'; s.kick(); if (RM) { reveal = target; s.redraw(); } });
}

function hyperFig(el) {
  const box = $('.cv', el), btns = el.querySelectorAll('button[data-m]'); let mode = 0;
  const V = []; for (let i = 0; i < 16; i++) V.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
  const E = []; for (let i = 0; i < 16; i++) for (let b = 0; b < 4; b++) { const j = i ^ (1 << b); if (j > i) E.push([i, j, b]); }
  const R = rng(5), sub = E.map(() => R() < .55); const Q = ptr(box); let ua = 0, ub = 0;
  const s = canvasFig(box, {
    loop: true, aspect: w => w < 600 ? 1 : 1.9,
    draw(s) {
      const { cx, w, h, t } = s; cx.fillStyle = NIGHT; cx.fillRect(0, 0, w, h);
      ua += Q.dx * .01; ub += Q.dy * .01; Q.dx = Q.dy = 0; const a = t * .45 + ua, b = t * .31 + ub, c = t * .17;
      const P = V.map(v => {
        let [x, y, z, q] = v;
        [x, q] = [x * Math.cos(a) - q * Math.sin(a), x * Math.sin(a) + q * Math.cos(a)];
        [y, z] = [y * Math.cos(b) - z * Math.sin(b), y * Math.sin(b) + z * Math.cos(b)];
        [z, q] = [z * Math.cos(c) - q * Math.sin(c), z * Math.sin(c) + q * Math.cos(c)];
        const k4 = 2.6 / (3.2 - q); x *= k4; y *= k4; z *= k4;
        const k3 = 3.4 / (4.6 - z); return [w / 2 + x * k3 * Math.min(w * .82, h) * .3, h / 2 + y * k3 * Math.min(w * .82, h) * .3, q];
      });
      cx.lineCap = 'round';
      E.forEach(([i, j, bit], k) => {
        if (mode === 1 && !sub[k]) return;
        cx.strokeStyle = mode === 2 ? PAL[bit] : INK;
        cx.globalAlpha = mode === 0 ? .35 + .3 * ((P[i][2] + P[j][2]) / 4 + .5) : .9; cx.lineWidth = mode === 1 ? 2.4 : 1.6;
        cx.beginPath(); cx.moveTo(P[i][0], P[i][1]); cx.lineTo(P[j][0], P[j][1]); cx.stroke();
      });
      cx.globalAlpha = 1;
    }
  });
  btns.forEach(b => b.addEventListener('click', () => { mode = +b.dataset.m; btns.forEach(x => x.classList.toggle('on', x === b)); s.kick(); }));
}

function materialFig(el) {
  const box = $('.cv', el), btns = el.querySelectorAll('button[data-m]'); let mode = 0, parts = [], ca = null, caRow = 0, seedAt = null, fx = null, fy = null; const P = ptr(box);
  function reset(s) {
    const R = rng(9); parts = []; for (let i = 0; i < 900; i++) { const a = R() * TAU, r = Math.sqrt(R()); parts.push({ x: s.w / 2 + Math.cos(a) * r * s.w * .6, y: s.h / 2 + Math.sin(a) * r * s.h * .6, vx: 0, vy: 0, a: R() * TAU, c: R() }); }
    ca = null; caRow = 0;
  }
  const s = canvasFig(box, {
    loop: true, aspect: w => w < 600 ? 1 : 1.9,
    resize: reset,
    draw(s, dt) {
      const { cx, w, h, t } = s, Rr = Math.min(w, h) * .33;
      if (fx === null) { fx = w / 2; fy = h / 2; }
      const tx = P.in && mode !== 1 ? P.x : w / 2, ty = P.in && mode !== 1 ? P.y : h / 2; fx += (tx - fx) * .06; fy += (ty - fy) * .06;
      const X = fx, Y = fy;
      if (mode === 0) {  
        cx.fillStyle = 'rgba(20,29,61,.24)'; cx.fillRect(0, 0, w, h);
        for (const p of parts) {
          const dx = p.x - X, dy = p.y - Y, d = Math.hypot(dx, dy) || 1, f = (Rr - d) * .002;
          p.vx += dx / d * f - dy / d * .03; p.vy += dy / d * f + dx / d * .03; p.vx *= .96; p.vy *= .96; p.x += p.vx * 60 * (dt || .016); p.y += p.vy * 60 * (dt || .016);
          cx.fillStyle = p.c < .08 ? '#E46A5E' : INK; cx.fillRect(p.x, p.y, 1.8, 1.8);
        }
      } else if (mode === 1) {  
        cx.fillStyle = NIGHT; cx.fillRect(0, 0, w, h);
        const depth = 1 + Math.floor((t * .8) % 5);
        cx.strokeStyle = INK; cx.lineWidth = .9;
        const X0 = w / 2, Y0 = h / 2; (function rec(x, y, r, d) {
          cx.globalAlpha = .25 + .15 * d; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.stroke(); if (d >= depth || r < 3) return;
          const n = P.in ? 3 + Math.round(P.x / w * 6) : 6, k = P.in ? .22 + P.y / h * .3 : .33;
          for (let i = 0; i < n; i++) { const a = i * TAU / n + d * .3 + t * .05; rec(x + Math.cos(a) * r * (1 - k), y + Math.sin(a) * r * (1 - k), r * k, d + 1); }
        })(X0, Y0, Rr, 0);
        cx.globalAlpha = 1;
      } else if (mode === 2) {  
        const n = w < 600 ? 90 : 150, c = Math.min(w, h * 1.9) / n, rows = Math.floor(h / c);
        const ox0 = (w - n * c) / 2;
        if (P.taps.length && mode === 2) { const [qx, qy] = P.taps.pop(); P.taps.length = 0; if (ca) { const gx = Math.floor((qx - ox0) / c), gy = Math.floor(qy / c); if (gx > 1 && gx < n - 2 && gy > 1 && gy < rows - 2) { ca[gy * n + gx] = 1; caRow = Math.min(caRow, 40); } } }
        if (!ca) { ca = new Uint8Array(n * rows); ca[Math.floor(rows / 2) * n + Math.floor(n / 2)] = 1; cx.fillStyle = NIGHT; cx.fillRect(0, 0, w, h); caRow = 0; }
        if (caRow++ < 110) {
          const nx = new Uint8Array(ca.length);
          for (let y = 1; y < rows - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; let k = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) k += ca[i + a * n + b] ? 1 : 0;
            nx[i] = ca[i] ? 1 : (k === 1 || k === 3) ? 1 : 0; }
          const ox = (w - n * c) / 2;
          for (let i = 0; i < ca.length; i++) if (nx[i] && !ca[i]) { cx.fillStyle = caRow % 9 === 0 ? '#E46A5E' : `rgba(237,231,221,${.35 + .6 * Math.max(0, 1 - caRow / 110)})`; cx.fillRect(ox + (i % n) * c, Math.floor(i / n) * c, c - .3, c - .3); }
          ca = nx;
        } else if (caRow > 190) ca = null;
      } else {  
        cx.fillStyle = 'rgba(20,29,61,.09)'; cx.fillRect(0, 0, w, h);
        for (let i = 0; i < 700; i++) {
          const p = parts[i]; const dx = p.x - X, dy = p.y - Y, d = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx) + Math.PI / 2 + Math.max(-1.3, Math.min(1.3, (d - Rr) / Rr * 1.4));
          const nx = p.x + Math.cos(ang) * 1.6, ny = p.y + Math.sin(ang) * 1.6;
          cx.strokeStyle = p.c < .1 ? '#E46A5E' : INK; cx.globalAlpha = .6; cx.lineWidth = .8; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(nx, ny); cx.stroke();
          p.x = nx; p.y = ny; if (p.c > .97 || nx < 0 || nx > w || ny < 0 || ny > h) { const R2 = Math.random(); p.x = Math.random() * w; p.y = Math.random() * h; }
        }
        cx.globalAlpha = 1;
      }
    }
  });
  btns.forEach(b => b.addEventListener('click', () => { mode = +b.dataset.m; btns.forEach(x => x.classList.toggle('on', x === b)); s.cx.fillStyle = NIGHT; s.cx.fillRect(0, 0, s.w, s.h); reset(s); P.taps.length = 0; s.kick(); }));
}

function processFig(el) {
  const box = $('.cv', el);
  const S = [['Question', 'Intention'], ['Invent', 'Instrument'], ['Experiment', 'Behaviour'], ['Evaluate', 'Refinement'], ['Discover', 'New language']];
  canvasFig(box, {
    loop: true, aspect: w => w < 600 ? .85 : 2.3,
    draw(s) {
      const { cx, w, h, t } = s; cx.fillStyle = PLATE; cx.fillRect(0, 0, w, h);
      const narrow = w < 600, R = narrow ? Math.min(w, h) * .25 : h * .3, X = w / 2, Y = h / 2 + (narrow ? 0 : 4);
      const sx = narrow ? 1 : Math.min(2.4, w / h * .9);
      const pt = a => [X + Math.cos(a) * R * sx, Y + Math.sin(a) * R];
      cx.strokeStyle = HAIR; cx.lineWidth = 1; cx.setLineDash([2, 5]);
      cx.beginPath(); for (let i = 0; i <= 200; i++) { const [x, y] = pt(i / 200 * TAU); i ? cx.lineTo(x, y) : cx.moveTo(x, y); } cx.stroke(); cx.setLineDash([]);
      const head = (t * .22) % 1;
      for (let k = 0; k < 40; k++) { const u = head - k * .004, [x, y] = pt(u * TAU - Math.PI / 2); cx.fillStyle = GOLD; cx.globalAlpha = 1 - k / 40; cx.beginPath(); cx.arc(x, y, 3.2 * (1 - k / 50), 0, TAU); cx.fill(); }
      cx.globalAlpha = 1;
      const fs = Math.max(15, Math.min(24, w / 40));
      S.forEach(([a, b], i) => {
        const ang = i / S.length * TAU - Math.PI / 2, [x, y] = pt(ang), near = Math.abs(((head - i / S.length) % 1 + 1) % 1) < .12;
        cx.fillStyle = PLATE; cx.beginPath(); cx.arc(x, y, 7, 0, TAU); cx.fill(); cx.strokeStyle = near ? GOLD : INK; cx.lineWidth = 1.2; cx.stroke();
        const lx = x + (Math.cos(ang) > .3 ? 16 : Math.cos(ang) < -.3 ? -16 : 0), ly = y + (Math.sin(ang) < -.5 ? -18 - fs * .95 : Math.sin(ang) > .5 ? 30 : 6);
        cx.textAlign = Math.cos(ang) > .3 ? 'left' : Math.cos(ang) < -.3 ? 'right' : 'center';
        cx.fillStyle = near ? GOLD : INK; cx.font = `400 ${fs}px ${SANS}`; cx.fillText(a, lx, ly);
        cx.fillStyle = MUTE; cx.font = `400 ${Math.max(14, fs * .66)}px ${SANS}`; cx.fillText(narrow && i === 4 ? 'Language' : b, lx, ly + fs * .95);
      });
      cx.textAlign = 'center'; cx.fillStyle = '#CFC6B2'; cx.font = `500 ${Math.max(14, fs * .8)}px ${SANS}`;
      cx.fillText(narrow ? '' : 'Each discovery opens a new question', X, Y + 5);
    }
  });
}

function repetitionFig(el) {
  const box = $('.cv', el);
  function tile(cx, x, y, s, k, research, R) {
    cx.save(); cx.translate(x, y);
    if (!research) {
      const pal = [PAL[(k) % 4], PAL[(k + 1) % 4], PAL[(k + 2) % 4]];
      cx.fillStyle = NIGHT; cx.fillRect(0, 0, s, s);
      cx.fillStyle = pal[0]; cx.beginPath(); cx.arc(s * .5, s * .5, s * .32, 0, TAU); cx.fill();
      cx.fillStyle = pal[1]; cx.fillRect(s * .18, s * .62, s * .64, s * .14);
      cx.fillStyle = pal[2]; cx.beginPath(); cx.arc(s * .5, s * .5, s * .12, 0, TAU); cx.fill();
    } else {
      cx.fillStyle = NIGHT; cx.fillRect(0, 0, s, s); const st = k; cx.strokeStyle = INK; cx.fillStyle = INK; cx.lineWidth = 1;
      if (st === 0) { cx.beginPath(); cx.arc(s * .5, s * .5, s * .32, 0, TAU); cx.stroke(); }
      else if (st === 1) { for (let i = 0; i < 6; i++) { cx.beginPath(); cx.arc(s * .5, s * .5, s * (.08 + i * .05), 0, TAU); cx.stroke(); } }
      else if (st === 2) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; cx.beginPath(); cx.arc(s * .5 + Math.cos(a) * s * .2, s * .5 + Math.sin(a) * s * .2, s * .12, 0, TAU); cx.stroke(); } }
      else if (st === 3) { for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, r1 = s * .1, r2 = s * (.2 + .15 * Math.sin(i * 1.7)); cx.beginPath(); cx.moveTo(s / 2 + Math.cos(a) * r1, s / 2 + Math.sin(a) * r1); cx.lineTo(s / 2 + Math.cos(a) * r2, s / 2 + Math.sin(a) * r2); cx.stroke(); } }
      else if (st === 4) { cx.fillStyle = GOLD; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const dx = i - 3, dy = j - 3; if (dx * dx + dy * dy <= 10) cx.fillRect(s * (.15 + i * .1), s * (.15 + j * .1), s * .08, s * .08); } }
      else { cx.beginPath(); for (let i = 0; i < 400; i++) { const a = i * .23, r = s * .32 * Math.sqrt(i / 400); const xx = s / 2 + Math.cos(a) * r, yy = s / 2 + Math.sin(a) * r; i ? cx.lineTo(xx, yy) : cx.moveTo(xx, yy); } cx.stroke(); }
    }
    cx.restore();
  }
  canvasFig(box, {
    loop: true, aspect: w => w < 600 ? 1.25 : 3.4,
    draw(s) {
      const { cx, w, h, t } = s; cx.fillStyle = PLATE; cx.fillRect(0, 0, w, h);
      const n = 6, pad = w * .05, lab = w < 600 ? 0 : w * .19, gap = 8, sz = Math.min((w - 2 * pad - lab - gap * (n - 1)) / n, h * .33);
      const fs = Math.max(14, Math.min(16, w / 70));
      const rowY = w < 600 ? [h * .2, h * .62] : [h * .1, h * .52];
      const prog = RM ? n : (t * .7) % (n + 2);
      ['The palette changes', 'The question moves'].forEach((L, r) => {
        const y = rowY[r] - (w < 600 ? sz * .15 : 0);
        cx.fillStyle = r ? GOLD : '#CFC6B2'; cx.font = `500 ${fs}px ${SANS}`; cx.textAlign = 'left';
        if (lab) { cx.fillText((r ? 'Repetition as research' : 'Repetition as formula'), pad, y + sz * .45); cx.fillStyle = MUTE; cx.font = `400 ${fs}px ${SANS}`; cx.fillText(L, pad, y + sz * .45 + fs * 1.6); }
        else { cx.fillText((r ? 'Repetition as research' : 'Repetition as formula'), pad, y - 10); }
        for (let k = 0; k < n; k++) {
          const x = pad + lab + k * (sz + gap); if (k > prog) { cx.strokeStyle = HAIR; cx.strokeRect(x, y, sz, sz); continue; }
          tile(cx, x, y, sz, k, r === 1);
        }
        cx.fillStyle = MUTE; cx.font = `400 ${w < 600 ? 13 : fs * .9}px ${SANS}`; cx.textAlign = 'center';
        if (r === 1) for (let k = 0; k < n; k++) cx.fillText((w < 600 ? '' : 'Year ') + (k + 1), pad + lab + k * (sz + gap) + sz / 2, y + sz + fs * 1.6);
      });
    }
  });
}

function marketFig(el) {
  const box = $('.cv', el);
  const N = ['Recognizable aesthetic', 'Attention', 'Recognition', 'Incentive to repeat'];
  const R = rng(3), P = []; for (let i = 0; i < 260; i++) P.push({ u: R(), sp: .05 + R() * .06, o: (R() - .5), red: R() < .07 });
  canvasFig(box, {
    loop: true, aspect: w => w < 600 ? 1 : 2.1,
    draw(s, dt) {
      const { cx, w, h, t } = s; cx.fillStyle = NIGHT; cx.fillRect(0, 0, w, h);
      const X = w / 2, Y = h / 2, rx = w < 600 ? w * .3 : Math.min(w * .36, h * .62), ry = h * .32;
      const tight = .5 + .5 * Math.sin(t * .25);
      for (const p of P) {
        p.u = (p.u + p.sp * (dt || 0)) % 1; const a = p.u * TAU - Math.PI / 2, spread = 26 * (1 - tight * .85);
        const x = X + Math.cos(a) * (rx + p.o * spread), y = Y + Math.sin(a) * (ry + p.o * spread);
        cx.fillStyle = p.red ? '#E46A5E' : INK; cx.globalAlpha = p.red ? .95 : .55; cx.beginPath(); cx.arc(x, y, p.red ? 2.6 : 1.7, 0, TAU); cx.fill();
      }
      cx.globalAlpha = 1;
      const fs = Math.max(12, Math.min(22, w / 40));
      N.forEach((n, i) => {
        const a = i / 4 * TAU - Math.PI / 2, y = Y + Math.sin(a) * ry;
        cx.font = `500 ${Math.max(14, fs)}px ${SANS}`; const tw = cx.measureText(n).width + (w < 600 ? 16 : 26), x = Math.max(tw / 2 + 6, Math.min(w - tw / 2 - 6, X + Math.cos(a) * rx));
        cx.fillStyle = NIGHT; cx.fillRect(x - tw / 2, y - fs * .9, tw, fs * 1.6); cx.strokeStyle = HAIR; cx.strokeRect(x - tw / 2, y - fs * .9, tw, fs * 1.6);
        cx.fillStyle = INK; cx.textAlign = 'center'; cx.fillText(n, x, y + fs * .25);
      });
      if (w >= 600) { cx.fillStyle = MUTE; cx.font = `400 ${Math.max(14, fs * .8)}px ${SANS}`; cx.textAlign = 'center'; cx.fillText('The loop tightens as it is rewarded', X, Y + 4); }
    }
  });
}
function shareFig(el) {
  el.querySelectorAll('.dots').forEach(d => {
    const pct = +d.dataset.p; let html = '';
    for (let i = 0; i < 100; i++) html += `<i class="${i < pct ? 'on' : ''}" style="--k:${i}"></i>`;
    d.innerHTML = html;
  });
  new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) el.classList.add('on'); }), { threshold: .3 }).observe(el);
}

function diversityFig(el) {
  const box = $('.cv', el), bSeed = $('[data-a=seed]', el), bSys = $('[data-a=sys]', el); let base = 1, gen = 0;
  const SYS = [
    (cx, s, R) => { for (let i = 0; i < 5; i++) { cx.fillStyle = PAL[Math.floor(R() * 4)]; cx.beginPath(); cx.arc(s * (.25 + R() * .5), s * (.25 + R() * .5), s * (.08 + R() * .16), 0, TAU); cx.fill(); } },
    (cx, s, R) => { cx.strokeStyle = INK; cx.lineWidth = 1; const n = 6 + Math.floor(R() * 10); for (let i = 0; i < n; i++) { const y = s * (.1 + .8 * i / n) + R() * 3; cx.beginPath(); for (let x = 0; x <= 30; x++) { const xx = s * (.1 + .8 * x / 30), yy = y + Math.sin(x * .5 + R() * 2) * s * .02 * R(); x ? cx.lineTo(xx, yy) : cx.moveTo(xx, yy); } cx.stroke(); } },
    (cx, s, R) => { const n = 4 + Math.floor(R() * 4), c = s * .8 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (R() < .5) { cx.fillStyle = R() < .2 ? GOLD : INK; cx.fillRect(s * .1 + i * c, s * .1 + j * c, c - 1, c - 1); } },
    (cx, s, R) => { cx.strokeStyle = PAL[2]; cx.lineWidth = 1.2; let x = s / 2, y = s / 2, a = R() * TAU; cx.beginPath(); cx.moveTo(x, y); for (let i = 0; i < 160; i++) { a += (R() - .5) * 1.2; x = Math.max(s * .1, Math.min(s * .9, x + Math.cos(a) * s * .03)); y = Math.max(s * .1, Math.min(s * .9, y + Math.sin(a) * s * .03)); cx.lineTo(x, y); } cx.stroke(); },
    (cx, s, R) => { for (let i = 0; i < 6; i++) { cx.fillStyle = PAL[i % 4] + '99'; cx.save(); cx.translate(s / 2, s / 2); cx.rotate(R() * TAU); cx.fillRect(-s * .3 * R(), -s * .05, s * .6, s * .1); cx.restore(); } },
    (cx, s, R) => { cx.fillStyle = PAL[3]; for (let i = 0; i < 300; i++) { const a = R() * TAU, r = s * .35 * Math.pow(R(), .5 + R()); cx.fillRect(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r, 1.5, 1.5); } },
    (cx, s, R) => { cx.strokeStyle = GOLD; cx.lineWidth = 1; for (let i = 0; i < 12; i++) { cx.beginPath(); cx.arc(s * .5, s * (.8 + i * .02), s * (.1 + i * .05 + R() * .02), Math.PI * 1.1, Math.PI * 1.9); cx.stroke(); } },
    (cx, s, R) => { cx.fillStyle = INK; const n = 3 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { cx.beginPath(); const x = s * (.2 + R() * .6), y = s * (.2 + R() * .6), r = s * (.05 + R() * .1); cx.moveTo(x, y - r); cx.lineTo(x + r, y + r); cx.lineTo(x - r, y + r); cx.fill(); } }
  ];
  const s = canvasFig(box, {
    loop: false, aspect: w => w < 600 ? .6 : 2.05,
    draw(s) {
      const { cx, w, h } = s; cx.fillStyle = PLATE; cx.fillRect(0, 0, w, h);
      const narrow = w < 600, cols = 4, rows = 3, gap = narrow ? 6 : 8, half = narrow ? w - 32 : (w - 104) / 2;
      const sz = Math.min((half - gap * (cols - 1)) / cols, narrow ? (h / 2 - 50 - gap * (rows - 1)) / rows : (h - 84 - gap * (rows - 1)) / rows);
      const fs = Math.max(14, Math.min(16, w / 70));
      [0, 1].forEach(side => {
        const ox = narrow ? (w - (cols * sz + gap * (cols - 1))) / 2 : 32 + side * (half + 40) + (half - (cols * sz + gap * (cols - 1))) / 2;
        const oy = narrow ? side * h / 2 + 40 : 52;
        cx.fillStyle = side ? GOLD : '#CFC6B2'; cx.font = `500 ${fs}px ${SANS}`; cx.textAlign = 'left';
        cx.fillText(side ? 'Different systems, different questions' : 'Many outputs, one system', ox, oy - 14);
        for (let k = 0; k < cols * rows; k++) {
          const x = ox + (k % cols) * (sz + gap), y = oy + Math.floor(k / cols) * (sz + gap);
          cx.save(); cx.translate(x, y); cx.fillStyle = NIGHT; cx.fillRect(0, 0, sz, sz); cx.beginPath(); cx.rect(0, 0, sz, sz); cx.clip();
          const R = rng(gen * 131 + k * 7 + 1 + side * 999); const f = side ? SYS[(k + base + gen) % SYS.length] : SYS[base % SYS.length];
          f(cx, sz, R); cx.restore();
        }
      });
    }
  });
  bSeed.addEventListener('click', () => { gen++; s.redraw(); });
  box.addEventListener('click', () => { gen++; s.redraw(); });
  bSys.addEventListener('click', () => { base++; s.redraw(); });
}

const MAP = { hero, order: orderFig, timeline, venn, chance: chanceFig, instruction: instructionFig, interrupt: interruptFig, colour: colourFig, hyper: hyperFig, material: materialFig, process: processFig, repetition: repetitionFig, market: marketFig, share: shareFig, diversity: diversityFig };
function boot() { document.querySelectorAll('[data-fig]').forEach(el => { try { MAP[el.dataset.fig](el); } catch (e) { console.error(el.dataset.fig, e); } }); }
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(boot);

})();
