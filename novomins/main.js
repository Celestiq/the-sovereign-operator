(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const PIECES = [
  ['cupboard', 'Back of the Cupboard', 'Film, 30 seconds', 'poster_cupboard'], ['empty-jar', 'The Empty Jar', 'Ad', 'empty_jar_feed'],
  ['two-thousand', '2,000 Gummies', 'Film, 22 seconds', 'poster_two-thousand'], ['the-2000', 'The 2,000', 'Ad', 'the_2000_feed'],
  ['the-receipt', 'The Receipt', 'Ad', 'the_receipt_feed'], ['pea-talks', 'The Pea Talks', 'Film, 27 seconds', 'poster_pea-talks'],
  ['the-treaty', 'The Treaty', 'Ad', 'peas_treaty_feed']];

/* ---------- who made it */
const who = window.PITCH || {};
if (who.name) $$('[data-name]').forEach(e => e.textContent = who.name);
if (who.hello) $('[data-hello]').href = who.hello;
if (who.email) { const m = $('[data-mail]'); m.textContent = who.email; m.href = 'mailto:' + who.email + '?subject=' + encodeURIComponent('Vitamins you’ll finish'); }

/* ---------- films: one tap, sound on */
const films = [];
$$('.film').forEach(f => {
  const { film, title, len } = f.dataset, v = document.createElement('video'), b = document.createElement('button');
  Object.assign(v, { preload: 'none', playsInline: true, poster: `img/poster_${film}.webp`, src: `video/${film}.mp4` });
  v.setAttribute('aria-label', title);
  b.className = 'pill'; b.innerHTML = `Play film <i class="play" aria-hidden="true"></i>`; b.setAttribute('aria-label', `Play ${title}, ${len} seconds`);
  f.append(v, b); films.push(v);
  const go = () => { f.classList.add('on'); b.hidden = true; b.style.display = 'none'; v.controls = true; v.play().catch(() => {}); };
  b.onclick = go; v.onclick = () => { if (!f.classList.contains('on')) go(); };
  v.onplay = () => { films.forEach(o => o !== v && o.pause()); jar.away(true); f.dispatchEvent(new Event('filmplay')); };
  v.onpause = () => jar.away(false);
  v.onended = () => { f.classList.remove('on'); v.controls = false; b.hidden = false; b.style.display = ''; b.firstChild.data = 'Play again '; v.load(); };
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); }).observe(f);
});

/* ---------- ads */
const big = $('#big'), bigImg = $('#big > img');
const showBig = (ad, s, alt) => { bigImg.src = `img/${ad}_${s}.webp`; bigImg.alt = alt; $$('.seg button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.s === s); b.onclick = () => showBig(ad, b.dataset.s, alt); }); if (!big.open) big.showModal(); };
$$('.ads').forEach(a => ['feed', 'story'].forEach(s => {
  const b = document.createElement('button'), h = s === 'feed' ? 1350 : 1920;
  b.innerHTML = `<img src="img/${a.dataset.ad}_${s}.webp" width="1080" height="${h}" loading="lazy" alt="">`;
  b.firstChild.alt = s === 'feed' ? a.dataset.alt : ''; b.setAttribute('aria-label', `${a.dataset.title}, ${s} size. Enlarge.`);
  b.onclick = () => showBig(a.dataset.ad, s, a.dataset.alt); a.append(b);
}));
const all = $('#all');
$('ul', all).innerHTML = PIECES.map(([id, t, k, im]) => `<li><a href="#${id}"><img src="img/${im}.webp" alt="" loading="lazy">${t}<small>${k}</small></a></li>`).join('');
$$('[data-all]').forEach(b => b.onclick = () => all.showModal());
all.addEventListener('click', e => { if (e.target.closest('a')) all.close(); });
[all, big].forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));

/* ---------- the jar */
const load = src => { const i = new Image(); i.src = src; return i; };
const GUM = [0, 1, 2, 3, 4, 5, 0].map(i => load(`img/r${i}.webp`)), PINK = [0, 1, 2].map(i => load(`img/g${i}.webp`));
const jar = (() => {
  const el = $('#jar'), inn = $('.jar-in', el), cv = $('canvas', el), c = cv.getContext('2d'), tile = $('.tile', el), left = $('.left', el);
  const R = 94, W0 = 44, W1 = 516, FL = 778, SH = 175; // inside of the glass, in canvas pixels
  let g = [], taken = new Set(), awake = 0, squash = 0, ready = false;
  const add = (i, delay) => g.push({ i, x: 280 + (i % 2 ? 40 : -40), y: still ? FL - R - Math.floor(i / 2) * 150 : -140 - delay * 150, vx: (i % 2 ? 1 : -1) * 1.5, vy: 0, a: i * .5, va: 0 });
  const wake = () => awake = 140;
  const step = () => {
    for (const p of g) { p.vy += .55; p.vx *= .992; p.x += p.vx; p.y += p.vy; p.a += p.va; }
    for (let k = 0; k < 6; k++) {
      for (let a = 0; a < g.length; a++) for (let b = a + 1; b < g.length; b++) {
        const p = g[a], q = g[b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, o = 2 * R * .97 - d;
        if (o > 0) { const nx = dx / d, ny = dy / d; p.x -= nx * o / 2; p.y -= ny * o / 2; q.x += nx * o / 2; q.y += ny * o / 2;
          const rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny; if (rv < 0) { const j = -rv * .62; p.vx -= nx * j; p.vy -= ny * j; q.vx += nx * j; q.vy += ny * j; } } }
      for (const p of g) {
        const neck = p.y < SH, l = neck ? 100 : W0, r = neck ? 460 : W1;
        if (p.x < l + R) { p.x = l + R; if (p.vx < 0) p.vx *= -.35; } if (p.x > r - R) { p.x = r - R; if (p.vx > 0) p.vx *= -.35; }
        if (p.y > FL - R) { p.y = FL - R; if (p.vy > 0) p.vy *= -.32; p.vx *= .97; p.va = p.vx / R; } } }
    for (const p of g) p.va = lerp(p.va, p.vx / R, .1);
  };
  const draw = () => { c.clearRect(0, 0, 560, 800); for (const p of g) { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.drawImage(GUM[p.i], -R, -R, 2 * R, 2 * R); c.restore(); } };
  const label = () => { const n = 7 - taken.size; left.textContent = n ? `${n} left` : 'All gone'; el.setAttribute('aria-label', `See all seven pieces. ${n} left in the jar.`); };
  const place = () => {
    const slot = $('#jarSlot').getBoundingClientRect(), end = $('#endSlot').getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight, small = vw < 821;
    const cs = small ? .17 : .32, corner = { x: vw - 280 * cs - (small ? 24 : 46), y: vh - 400 * cs - (small ? 32 : 54), s: cs };
    const t = ease(clamp((vh * .92 - slot.bottom) / (vh * .5) * 1 + .0)), u = ease(clamp((vh * 1.02 - end.top) / (vh * .55)));
    const hs = slot.height / 400, es = end.height / 400;
    let x = lerp(slot.left, corner.x, t), y = lerp(slot.top, corner.y, t), s = lerp(hs, corner.s, t);
    if (u > 0) { x = lerp(x, end.left, u); y = lerp(y, end.top, u); s = lerp(s, es, u); }
    el.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    const dock = t * (1 - clamp(u * 2.5)); tile.style.opacity = left.style.opacity = clamp((dock - .6) * 2.5); el.classList.toggle('docked', dock > .95);
  };
  const frame = k => {
    if (awake > 0 && k) { while (k-- > 0) { awake--; step(); } draw(); }
    if (Math.abs(squash) > .001) { squash *= .9; const q = Math.sin(squash * 26) * squash; inn.style.transform = `scale(${1 + q * .5},${1 - q * .5})`; }
  };
  return {
    fill() { g = []; taken.clear(); for (let i = 0; i < 7; i++) add(i, i); wake(); awake = 420; label(); if (still) { for (let i = 0; i < 300; i++) step(); draw(); } ready = true; },
    place, frame, taken, el, get state() { return { awake, g: g.map(p => [Math.round(p.x), Math.round(p.y)]) }; },
    shake(v) { if (Math.abs(v) < 2 || !g.length) return; const k = clamp(v / 70, -1, 1); for (const p of g) if (p.y > FL - R - 420) { p.vy -= Math.abs(k) * (1.5 + Math.random() * 2.4); p.vx += k * (Math.random() - .5) * 5; } awake = Math.max(awake, 110); },
    away(on) { el.classList.toggle('away', on && el.classList.contains('docked')); },
    take(i, slot) {
      if (taken.has(i) || !ready) return; taken.add(i);
      const top = g.reduce((a, b) => b.y < a.y ? b : a); g.splice(g.indexOf(top), 1); wake(); label(); squash = .34;
      const img = `url(img/r${[0, 1, 2, 3, 4, 5, 0][top.i]}.webp)`; slot.style.setProperty('--g', img);
      const r = slot.getBoundingClientRect(), vis = r.bottom > 0 && r.top < innerHeight;
      if (still || !vis) { slot.classList.add('full', 'quiet'); if (still) draw(); return; }
      const f = document.createElement('div'); f.className = 'fly'; f.style.background = img + ' center/100%'; document.body.append(f);
      const j = cv.getBoundingClientRect(), x0 = j.left + j.width / 2, y0 = j.top, t0 = performance.now(), D = 950;
      const go = now => {
        const t = clamp((now - t0) / D), s = slot.getBoundingClientRect(), k = t * (2 - t) * .3 + t * .7, sz = s.width / 56;
        const x = lerp(x0, s.left + s.width / 2, k), y = lerp(y0, s.top + s.height / 2, t) - Math.sin(Math.PI * Math.pow(t, .8)) * innerHeight * .26;
        f.style.transform = `translate(${x - 28}px,${y - 28}px) rotate(${-720 * t}deg) scale(${lerp(.9, 1, t) * sz})`;
        if (t < 1) requestAnimationFrame(go); else { f.remove(); slot.classList.add('full'); }
      }; requestAnimationFrame(go);
    }
  };
})();

/* ---------- each piece takes a gummy when you have properly reached it */
const slots = $$('.slot'), cup = $('.cupboard'); let cupOpen = still ? 1 : 0;
const seen = new Map();
const check = now => {
  slots.forEach((s, i) => {
    if (jar.taken.has(i)) return;
    const r = s.getBoundingClientRect(), ok = r.top > -40 && r.bottom < innerHeight * .86 && (i || cupOpen > .7);
    if (!ok) return seen.delete(i);
    if (!seen.has(i)) seen.set(i, now); else if (now - seen.get(i) > 280) { jar.take(i, s); ending(); }
  });
};
const WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const ending = () => {
  const miss = PIECES.map((p, i) => [p, i]).filter(([, i]) => !jar.taken.has(i)), n = miss.length;
  $('#endTitle').textContent = n ? (n === 7 ? 'Still full.' : `${WORDS[n]} left.`) : 'You finished it.';
  $('#endLine').textContent = n ? 'You skipped a few. They’re still in the jar.' : 'Seven pieces, one empty jar. I’d like to fill the next one with you.';
  if (n === 1) $('#endLine').textContent = 'So close. There’s one still in the jar.';
  $('#missed').innerHTML = miss.map(([p]) => `<a href="#${p[0]}">${p[1]}</a>`).join('');
};
$('#refill').onclick = () => { slots.forEach(s => s.classList.remove('full', 'quiet')); seen.clear(); scrollTo(0, 0); jar.fill(); ending(); };

/* ---------- cupboard: scrolling opens the doors, the eyes watch you */
const stage = $('.cup-stage');
const doors = () => {
  if (still) return; const r = cup.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight));
  cupOpen = ease(clamp((p - .12) / .72)); const a = innerWidth < 821 ? .44 : .29, o = a + cupOpen * (1 - a); // ajar to begin with
  stage.style.setProperty('--o', o.toFixed(4)); stage.style.setProperty('--dark', clamp(1.5 - cupOpen * 3.4).toFixed(3));
};
$$('.door').forEach(d => d.onclick = () => $('#cupboard').scrollIntoView());
const pairs = $$('.pair'); let mx = innerWidth / 2, my = innerHeight / 2;
const look = () => pairs.forEach(p => { const r = p.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; const dx = mx - r.left - r.width / 2, dy = my - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160); p.style.setProperty('--ex', dx / d * k * 42 + '%'); p.style.setProperty('--ey', dy / d * k * 42 + '%'); });
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; look(); }, { passive: true });

/* ---------- 2,000 gummies, all of them real */
const pour = (() => {
  const st = $('.pool-stage'), cv = $('#pour'), c = cv.getContext('2d'), num = $('.count b'), clr = $('.clear'), film = $('.film', st), N = 2000;
  const X = new Float32Array(N), Y = new Float32Array(N), PX = new Float32Array(N), PY = new Float32Array(N), A = new Float32Array(N), K = new Uint8Array(N);
  let W = 0, H = 0, d = 10, n = 0, on = false, open = false, done = false, calm = 0, spr = [], sheet = load('img/cubes.webp'), three = [], ptr = null, dpr = 1, vis = false;
  const size = () => {
    const w = st.clientWidth, h = st.clientHeight; if (w === W && h === H) return; const kx = W ? w / W : 1, ky = H ? h / H : 1; W = w; H = h; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr;
    d = Math.sqrt(W * H * .66 * .86 / N); for (let i = 0; i < n; i++) { X[i] *= kx; PX[i] = X[i]; Y[i] *= ky; PY[i] = Y[i]; } calm = 0;
    const s = Math.ceil(d * 1.42 * dpr), u = sheet.width / 8 || 64; spr = [...Array(8)].map((_, i) => { const q = document.createElement('canvas'); q.width = q.height = s; if (sheet.complete && sheet.width) q.getContext('2d').drawImage(sheet, i * u, 0, u, sheet.height, 0, 0, s, s); return q; });
  };
  let its = 4, cost = 0, head = new Int32Array(1), next = new Int32Array(N);
  const step = () => {
    const add = Math.min(N - n, 13); for (let i = 0; i < add; i++) { const k = n++; X[k] = PX[k] = W * (.5 + (Math.random() - .5) * .94); Y[k] = -Math.random() * 90 - d; PY[k] = Y[k] - 5 - Math.random() * 3; PX[k] += (Math.random() - .5) * 7; A[k] = Math.random() * 6.28; K[k] = k % 8; }
    let mv = 0;
    for (let i = 0; i < n; i++) {
      let vx = (X[i] - PX[i]) * .985, vy = (Y[i] - PY[i]) * .985; const q = Math.abs(vx) + Math.abs(vy); mv += q; if (q < .09 && !open) vx = vy = 0; const m = d * .9; vx = clamp(vx, -m, m); vy = clamp(vy, -m, m);
      PX[i] = X[i]; PY[i] = Y[i]; X[i] += vx; Y[i] += vy + (open ? .7 : .34); A[i] += vx * .06;
      if (ptr && !open) { const dx = X[i] - ptr.x, dy = Y[i] - ptr.y, r = ptr.r, e = dx * dx + dy * dy; if (e < r * r) { const l = Math.sqrt(e) || 1, f = (r - l) * .3; X[i] += dx / l * f + ptr.vx * .16; Y[i] += dy / l * f + ptr.vy * .16; } }
    }
    const cols = Math.ceil(W / d) + 1, rows = Math.ceil((H + 200) / d) + 2; if (head.length < cols * rows) head = new Int32Array(cols * rows);
    for (let it = 0; it < its; it++) {
      head.fill(-1); for (let i = 0; i < n; i++) { const cx = clamp(X[i] / d | 0, 0, cols - 1), cy = clamp((Y[i] + 200) / d | 0, 0, rows - 1), q = cy * cols + cx; next[i] = head[q]; head[q] = i; }
      for (let i = 0; i < n; i++) {
        const cx = clamp(X[i] / d | 0, 0, cols - 1), cy = clamp((Y[i] + 200) / d | 0, 0, rows - 1);
        for (let yy = Math.max(0, cy - 1); yy <= Math.min(rows - 1, cy + 1); yy++) for (let xx = Math.max(0, cx - 1); xx <= Math.min(cols - 1, cx + 1); xx++)
          for (let j = head[yy * cols + xx]; j >= 0; j = next[j]) if (j > i) { const dx = X[j] - X[i], dy = Y[j] - Y[i], e = dx * dx + dy * dy; if (e < d * d && e > 1e-6) { const l = Math.sqrt(e), f = (d - l) / l * .42; X[i] -= dx * f; Y[i] -= dy * f; X[j] += dx * f; Y[j] += dy * f; } }
        const r = d / 2; if (X[i] < r) X[i] = r; else if (X[i] > W - r) X[i] = W - r; if (!open && Y[i] > H - r) { Y[i] = H - r; PX[i] = lerp(PX[i], X[i], .5); }
      }
    }
    if (open) { let gone = true; for (let i = 0; i < n; i++) if (Y[i] < H + 60) { gone = false; break; } if (gone) { done = true; n = 0; st.classList.add('cleared'); clr.hidden = true; } }
    calm = n === N && !open && !ptr && mv / n < .1 ? calm + 1 : 0;
  };
  const draw = () => {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); const s = d * 1.42 * dpr / 2;
    for (let i = 0; i < n; i++) { if (Y[i] < -d || Y[i] > H + d) continue; const q = Math.cos(A[i]), w = Math.sin(A[i]); c.setTransform(q, w, -w, q, X[i] * dpr, Y[i] * dpr); c.drawImage(spr[K[i]], -s, -s); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (open) { const R = clamp(W * .045, 24, 50), y1 = H - R - 8; three.forEach((p, i) => { p.t++; if (p.t < 0) return; p.v += .8; p.y += p.v; if (p.y > y1) { p.y = y1; p.v *= -.38; } c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.drawImage(PINK[i], -R, -R, 2 * R, 2 * R); c.restore(); }); }
  };
  const drain = () => { if (open || !on) return; open = true; const fw = film.offsetWidth / 2, small = W < 700, R = clamp(W * .045, 24, 50);
    three = [0, 1, 2].map(i => ({ x: small ? W / 2 + (i - 1) * R * 2.2 : W / 2 + fw + R * 1.5 + i * R * 2.25, y: -R, v: 0, t: -34 - i * 9, a: [-.2, .15, -.08][i] })); num.parentNode.innerHTML = '<b style="min-width:0">3</b> from Novomins'; clr.hidden = true; };
  clr.onclick = drain; film.addEventListener('filmplay', drain);
  // the play button sits above the pile so the film is always one tap away
  const pb = $('.pill', film); pb.classList.add('playtop'); st.append(pb);
  let lx = 0, ly = 0, off;
  cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; ptr = { x, y, vx: clamp(x - lx, -40, 40), vy: clamp(y - ly, -40, 40), r: clamp(W * .07, 38, 84) }; lx = x; ly = y; clearTimeout(off); off = setTimeout(() => ptr = null, 90); calm = 0; });
  cv.addEventListener('pointerleave', () => ptr = null);
  if (still) { num.parentNode.remove(); st.classList.add('cleared'); }
  else { new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (e.intersectionRatio > .35) on = true; }, { threshold: [0, .35, .6] }).observe(st); new ResizeObserver(size).observe(st); sheet.onload = () => { W = 0; size(); }; }
  let extra = 0;
  return { frame(k) { if (!k || !on || !vis || still) return; if (done) { if (extra++ < 200) draw(); return; } if (calm > 40) return; const s0 = performance.now(), m = Math.min(k, its < 4 ? 1 : 3); for (let i = 0; i < m && !done; i++) step(); cost = lerp(cost, (performance.now() - s0) / m, .1); if (cost > 7) its = 2; draw(); if (!open) { num.textContent = n.toLocaleString('en-GB'); if (n === N) clr.hidden = false; } },
    get state() { return { cost: +cost.toFixed(2), its, n, on, open, done, calm, d, W, H }; } };
})();

/* ---------- receipt prints as you scroll, in little jerks like a till */
const printer = $('.printer');
const print = () => { if (still) return; const r = printer.getBoundingClientRect(), p = clamp((innerHeight * .8 - r.top) / (innerHeight * .62)); printer.style.setProperty('--p', (Math.round(p * 28) / 28).toFixed(3)); };

/* ---------- pea talks */
const news = ['Dad opens with three peas', 'Counter-offer: none', 'Dinosaur plate declared non-negotiable', 'Gummy passes in four seconds', 'Mum calls for calm', 'One pea moved. Then moved back', 'Pudding sources decline to comment'];
$('#tick').innerHTML = [...news, ...news].map(t => `<span>${t}</span>`).join('');
(() => {
  const pea = $('.pea'), img = $('img', pea), plate = $('.plate'), say = $('.table-say'), tab = $('.table'); let x = 0, y = 0, a = 0, drag = null, busy = false, tries = 0, moved = false;
  const LINES = ['He moved it back.', 'Talks continue.', 'He has looked at it.', 'He says it’s touching the plate.', 'Dad has left the room.', 'Same time tomorrow.'];
  const set = () => { pea.style.transform = `translate(${x}px,${y}px)`; img.style.transform = `rotate(${a}deg)`; };
  const roll = (tx, ty, ms, hop = 0) => new Promise(ok => { const x0 = x, y0 = y, a0 = a, t0 = performance.now(), R = pea.offsetWidth / 2; if (still) { x = tx; y = ty; set(); return ok(); }
    const f = n => { const t = clamp((n - t0) / ms), k = ease(t); x = lerp(x0, tx, k); y = lerp(y0, ty, k) - Math.sin(Math.PI * t) * hop; a = a0 + (x - x0) / R * 57.3; set(); t < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); });
  const target = () => { const p = plate.getBoundingClientRect(), t = tab.getBoundingClientRect(); return { x: p.left - t.left + p.width / 2 - pea.offsetLeft - pea.offsetWidth / 2, y: p.top - t.top + p.height * .42 - pea.offsetTop - pea.offsetHeight * .8, w: p.width }; };
  const onPlate = async () => { busy = true; const t = target(); await roll(t.x, t.y, 180); say.textContent = 'Is that… a yes?'; await new Promise(r => setTimeout(r, 1100)); await roll(t.x - t.w * .62, 0, 420, 36); await roll(0, 0, 900); say.textContent = LINES[tries++ % LINES.length]; busy = false; };
  pea.addEventListener('pointerdown', e => { if (busy) return; drag = { x: e.clientX - x, y: e.clientY - y }; moved = false; pea.setPointerCapture(e.pointerId); });
  pea.addEventListener('pointermove', e => { if (!drag) return; const nx = e.clientX - drag.x; if (Math.abs(nx - x) + Math.abs(e.clientY - drag.y - y) > 2) moved = true; a += (nx - x) / pea.offsetWidth * 114; x = clamp(nx, -pea.offsetLeft, tab.clientWidth - pea.offsetLeft - pea.offsetWidth); y = clamp(e.clientY - drag.y, -pea.offsetTop, 24); set(); });
  const drop = () => { if (!drag) return; drag = null; const t = target(); if (moved) { if (Math.abs(x - t.x) < t.w * .55 && Math.abs(y - t.y) < 90) onPlate(); else { busy = true; roll(x, 0, 260).then(() => roll(0, 0, 700)).then(() => busy = false); } } };
  pea.addEventListener('pointerup', drop); pea.addEventListener('pointercancel', drop);
  pea.addEventListener('click', async () => { if (busy || moved) return; busy = true; const t = target(); await roll(t.x, t.y, 900, 50); onPlate(); });
})();

/* ---------- sign the treaty in crayon */
(() => {
  const cv = $('#sig'), c = cv.getContext('2d'), box = $('.sign'), rub = $('.rub'); let last = null, len = 0, dpr = 1;
  const fit = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; len = 0; box.classList.remove('done'); rub.hidden = true; };
  let w = 0; new ResizeObserver(() => { if (cv.clientWidth !== w) { w = cv.clientWidth; fit(); } }).observe(cv);
  const at = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const dab = (x, y) => { for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 3.6; c.globalAlpha = .25 + Math.random() * .6; c.fillStyle = Math.random() < .8 ? '#E8447A' : '#F77391'; c.fillRect((x + Math.cos(a) * r) * dpr, (y + Math.sin(a) * r) * dpr, 1.5 * dpr, 1.5 * dpr); } };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); last = at(e); dab(last.x, last.y); });
  cv.addEventListener('pointermove', e => { if (!last) return; for (const q of (((l) => l?.length ? l : [e])(e.getCoalescedEvents?.()))) { const p = at(q), d = Math.hypot(p.x - last.x, p.y - last.y); for (let i = 0; i < d; i += 1.1) dab(lerp(last.x, p.x, i / d), lerp(last.y, p.y, i / d)); len += d; last = p; } });
  let stamp; const up = () => { last = null; clearTimeout(stamp); if (len > 60) stamp = setTimeout(() => { if (!last) { box.classList.add('done'); rub.hidden = false; } }, 900); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); rub.onclick = fit;
})();

/* ---------- one loop */
let sy = scrollY, last = 0, owed = 0; // physics runs at 60 steps a second whatever the screen does
const layout = () => { jar.place(); doors(); print(); };
const tick = now => { if (scrollY !== sy) { jar.shake(scrollY - sy); sy = scrollY; look(); } layout(); check(now); owed = Math.min(5, owed + (now - last) / 16.67); last = now; const k = Math.floor(owed + .05); owed -= k; jar.frame(k); pour.frame(k); requestAnimationFrame(tick); };
jar.fill(); ending(); layout(); look(); requestAnimationFrame(tick);
window.__page = { jar, pour };
})();
