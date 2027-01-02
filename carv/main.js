'use strict';
/* The page is a run. Every 6 px of it remembers how it was skied: 0 not at all, 1 clean. Smears are kept as stretches. */
(() => {
const P = Portfolio, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
history.scrollRestoration = 'manual';
const CELL = 6, MINT = '#12DDB2', cv = $('#snow'), cx = cv.getContext('2d'), map = $('#run'), mx = map.getContext('2d');
const ids = P.pieces.map(p => p.id);
let W = 0, H = 0, D = 1, pts = [], cells = new Uint8Array(0), skids = [], y0 = 0, y1 = 0, phone = false;

/* the line: one gate beside each piece, joined by rounded turns */
const mid = e => { const r = e.getBoundingClientRect(); return r.top + scrollY + r.height / 2; };
function measure() {
  const oldPh = y1 ? { y0, y1, cells, skids } : null;
  W = root.clientWidth; H = root.clientHeight; D = Math.min(2, devicePixelRatio || 1); phone = W <= 1000;
  cv.width = W * D; cv.height = H * D;
  const s = $('.gate.start').getBoundingClientRect(), edge = phone ? W * .875 : W * .84, far = phone ? W * .115 : W * .15, end = $('.end').getBoundingClientRect().top + scrollY;
  const box = (id, sel) => { const r = $(`#${id} ${sel}`).getBoundingClientRect(); return [r.top + scrollY, r.bottom + scrollY]; }, held = $('.held').getBoundingClientRect();
  pts = [[s.top + scrollY - 40, s.left]];
  for (const id of ids) {                                   // stay in the free side while there are words beside it, cross over behind the work
    const e = $('#' + id), x = e.matches(phone ? '.a:not(.flip), .b.flip' : '.a') ? edge : far, c = box(id, '.copy');
    if (id === 'one-turn') pts.push([held.top + scrollY + 40, W * .16], [held.bottom + scrollY - (phone ? 10 : 30), W * (phone ? .1 : .07)]);   // into the held turn and out of it again
    if (phone) pts.push([c[0] + (id === 'one-turn' ? 20 : -6), x], [c[1] + 30, x]); else if (id !== 'one-turn') pts.push([mid(e), x]);
  }
  pts.push([end + 60, W * .5]); y0 = pts[0][0]; y1 = end; round();
  const n = Math.ceil((y1 - y0) / CELL) + 1;
  if (!oldPh) cells = new Uint8Array(n);
  else if (n !== cells.length || oldPh.y0 !== y0) { const c = new Uint8Array(n), k = oldPh.cells.length / n; for (let i = 0; i < n; i++) c[i] = oldPh.cells[Math.min(oldPh.cells.length - 1, Math.floor(i * k))]; cells = c; const f = (y1 - y0) / (oldPh.y1 - oldPh.y0); skids = oldPh.skids.map(s => ({ a: y0 + (s.a - oldPh.y0) * f, b: y0 + (s.b - oldPh.y0) * f })); }
  dirty = true;
}
const raw = y => { let i = 1; while (i < pts.length - 1 && y > pts[i][0]) i++; const [a, p] = pts[i - 1], [b, q] = pts[i], t = Math.min(1, Math.max(0, (y - a) / (b - a || 1))); return p + (q - p) * (.5 - .5 * Math.cos(Math.PI * t)); };
let line = [];                                               // the same line with every corner rounded off, one value each 10 px
function round() { line = []; for (let y = y0 - 200; y <= y1 + 300; y += 10) line.push(raw(y)); for (let k = 0; k < 3; k++) { const l = line, r = 9; line = l.map((_, i) => { let s = 0; for (let j = -r; j <= r; j++) s += l[Math.min(l.length - 1, Math.max(0, i + j))]; return s / (2 * r + 1); }); } }
const X = y => { const i = Math.min(line.length - 2, Math.max(0, (y - y0 + 200) / 10)), k = Math.floor(i); return line[k] + (line[k + 1] - line[k]) * (i - k); };
const slope = y => (X(y + 3) - X(y - 3)) / 6, bendSide = y => { const c = X(y + 60) - 2 * X(y) + X(y - 60); return c > 0 ? -1 : 1; };   // tails slide to the outside of the curve

/* how it was skied */
const hist = []; let shown = 0, prev = 0, skidTo = -1, jump = false, dirty = true, fade = 0, lastY = 0;
const head = () => { const a = y0 - 0, s = scrollY, k = Math.min(1, s / (H * .8)); const from = Math.min(a, H * .98); return s + from + (H * .66 - from) * k; };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const t = document.querySelector(a.getAttribute('href')); if (t && Math.abs(t.getBoundingClientRect().top) > H * 1.4) { jump = true; quiet = 0; } });
let quiet = 0;
function ski(now) {
  const s = scrollY; hist.push([now, s]); while (hist[0][0] < now - 800) hist.shift();
  const at = ms => { let v = hist[0]; for (const h of hist) if (h[0] <= now - ms) v = h; return v[1]; };
  const fast = (s - at(250)) / H / .25, before = (at(250) - at(700)) / H / .45;
  if (Math.abs(s - lastY) > H * 1.6) jump = true;                       // dropped somewhere else entirely: that was the lift
  if (jump) { quiet = s === lastY ? quiet + 1 : 0; shown = prev = head(); if (quiet > 14) jump = false; lastY = s; hist.length = 0; hist.push([now, s]); dirty = true; return; }
  if (s !== lastY) { dirty = true; fade += ((s > lastY ? 1 : 0) - fade) * .25; } lastY = s;
  shown += (head() - shown) * .22; if (Math.abs(head() - shown) < .3) shown = head(); else dirty = true;
  const y = Math.min(shown, y1);
  if (y > prev) {
    if (fast > 5 && before < fast * .25 && y > skidTo && y > y0 && y < y1 - 200) { const b = Math.min(y1 - 40, y + H * .5); skids.push({ a: y, b }); skidTo = b; }      // from nothing to flat out: the skis let go
    for (let i = Math.max(0, Math.floor((prev - y0) / CELL)); i <= (y - y0) / CELL && i < cells.length; i++) cells[i] = 1;
  }
  prev = y;
}
const was = y => cells[Math.round((y - y0) / CELL)] || 0, inSkid = y => skids.find(s => y >= s.a && y <= s.b);

/* drawing: used for the slope and, small, for the view from the lift */
function tracks(c, a, b, step, px, gap, wide, upto) {
  let run = [[], []]; c.lineCap = c.lineJoin = 'round';
  const flush = () => { for (const r of run) if (r.length > 1) { c.beginPath(); r.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = MINT; c.lineWidth = wide; c.stroke(); } run = [[], []]; };
  for (let y = a; y <= b; y += step) {
    if (y > upto || !was(y) || inSkid(y)) { flush(); continue; }
    const m = slope(y) * px.sx / px.sy, l = Math.hypot(1, m), [x, yy] = px(X(y), y);
    run[0].push([x - gap / l, yy + gap * m / l]); run[1].push([x + gap / l, yy - gap * m / l]);
  } flush();
  for (const s of skids) { if (s.b < a || s.a > b) continue;
    for (let k = 0; k < 15; k++) { const o = k / 14, h = Math.sin(k * 91.7) * .5 + .5; c.beginPath(); let on = false;
      for (let y = s.a + h * (s.b - s.a) * .07; y <= Math.min(s.b - h * (s.b - s.a) * .05, upto); y += step) { if (!was(y)) { on = false; continue; }
        const t = (y - s.a) / (s.b - s.a), w = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), .7), side = bendSide((s.a + s.b) / 2), m = slope(y) * px.sx / px.sy, l = Math.hypot(1, m), d = -gap * side + side * o * (gap * 2 + gap * 3.4 * w), [x, yy] = px(X(y), y);
        const q = [x + d / l, yy - d * m / l]; on ? c.lineTo(...q) : c.moveTo(...q); on = true; }
      c.strokeStyle = `rgba(${k % 3 ? '132,156,188' : '96,122,158'},${.34 + h * .3})`; c.lineWidth = gap * (.34 + h * .3); c.stroke(); } }
}
const upRoom = (x, y) => [x, y - scrollY]; upRoom.sx = upRoom.sy = 1;
function slopeDraw() {
  cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, W, H); const g = phone ? 8 : 13, upto = Math.max(shown, prev);
  tracks(cx, Math.max(y0, y0 + Math.floor((scrollY - 300 - y0) / 4) * 4), scrollY + H + 40, 4, upRoom, g, phone ? 3.5 : 5, 1e9);
  const y = shown - scrollY; if (P.still || shown >= y1 - 30 || fade < .03) return;                       // the skis, seen from above, tips downhill
  const dk = $('.dark').getBoundingClientRect(), night = y > dk.top && y < dk.bottom, m = slope(shown), x = X(shown), L = phone ? 62 : 96, w = phone ? 6.5 : 10; cx.save(); cx.globalAlpha = Math.min(1, fade * 1.4); cx.translate(x, y); cx.rotate(-Math.atan(m) + (inSkid(shown) ? .5 * bendSide(shown) : 0));
  for (const k of [-1, 1]) { const X0 = k * g; cx.fillStyle = night ? '#fff' : '#121F38'; cx.strokeStyle = night ? '#0B142A' : '#ffffffcc'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(X0 - w * .42, -L * .5); cx.quadraticCurveTo(X0 - w * .3, 0, X0 - w * .55, L * .36); cx.quadraticCurveTo(X0 - w * .5, L * .5, X0, L * .52); cx.quadraticCurveTo(X0 + w * .5, L * .5, X0 + w * .55, L * .36); cx.quadraticCurveTo(X0 + w * .3, 0, X0 + w * .42, -L * .5); cx.closePath(); cx.stroke(); cx.fill(); }
  cx.restore();
}

/* the view from the lift */
const title = id => $('#' + id).dataset.title;
function viewDraw() {
  const w = map.clientWidth, h = map.clientHeight; if (!w) return; map.width = w * D; map.height = h * D; mx.setTransform(D, 0, 0, D, 0, 0);
  const top = h * (phone ? .45 : .47), low = h * .97, fit = phone ? .5 : .62, px = (x, y) => [w * .5 + (x / W - .5) * w * fit, top + (y - y0) / (y1 - y0) * (low - top)]; px.sx = w * fit / W; px.sy = (low - top) / (y1 - y0);
  tracks(mx, y0, y1, 12, px, phone ? 3.6 : 4.4, phone ? 2.6 : 3.2, 1e9);
  $('.marks').replaceChildren(...ids.map(id => { const e = $('#' + id).getBoundingClientRect(), y = mid($('#' + id)), left = X(y) < W / 2; let out = X(y); for (let d = -e.height / 2; d < e.height / 2; d += 40) if (Math.abs(px(0, y + d)[1] - px(0, y)[1]) < 12) out = left ? Math.min(out, X(y + d)) : Math.max(out, X(y + d)); const [x, yy] = px(out, y), a = document.createElement('a'); a.href = '#' + id; a.textContent = title(id); a.className = left ? 'is-left' : ''; a.style.left = x + (left ? -16 : 16) + 'px'; a.style.top = yy + 'px'; return a; }));
  const by = s => ids.map(id => [Math.abs(mid($('#' + id)) - (s.a + s.b) / 2), id]).sort((a, b) => a[0] - b[0])[0][1];
  const skipped = ids.filter(id => { const r = $('#' + id).getBoundingClientRect(), a = r.top + scrollY, n = Math.floor(r.height / CELL); let k = 0; for (let i = 0; i < n; i++) k += was(a + i * CELL); return k < n * .3; });
  const done = cells.some(c => c), name = s => `“${title(s)}”`;
  $('.tip p').textContent = !done ? 'Have a run first.' : skids.length ? 'Next run, try rounder turns.' : 'Now those are lovely.';
  $('.why').textContent = !done ? 'You came straight here on the lift.' : skids.length ? `See the smear by ${name(by(skids[0]))}? That’s where you set off in a hurry and the skis let go.` : 'Two clean lines, and not a smear between them.';
  $('.skipped').textContent = done && skipped.length ? `You took the lift past ${skipped.map(name).join(' and ')}.` : '';
}
new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) viewDraw(); }), { rootMargin: '0px 0px 25% 0px', threshold: [0, .2, .5] }).observe($('.end'));
$('#again').onclick = () => { jump = true; quiet = 0; cells.fill(0); skids = []; skidTo = -1; P.reset(); scrollTo({ top: 0, behavior: P.still ? 'auto' : 'smooth' }); };

/* One turn, held open: a pair of boots for each step of scrolling */
const held = $('.held'), pairs = Array.from({ length: 8 }, (_, i) => { const im = new Image(); im.alt = ''; im.decoding = 'async'; held.append(im); return im; });
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { pairs.forEach((im, i) => im.src = `img/turn${i}.webp`); o.disconnect(); } }, { rootMargin: '150% 0px' }).observe(held);
let pair = -1;
const hold = () => { let k = P.still ? 7 : Math.round(P.progress(held, .62, phone ? .16 : .1) * 7); while (k > 0 && !pairs[k].complete) k--; if (k !== pair) { pairs.forEach((im, i) => im.classList.toggle('is-on', i === k)); pair = k; } };

const start = () => { measure(); shown = prev = head(); if (P.still) { cells.fill(1); } hold(); slopeDraw(); };
start(); document.fonts.ready.then(measure); addEventListener('load', measure); addEventListener('resize', () => { measure(); viewDraw(); });
new ResizeObserver(() => measure()).observe(document.body);
P.loop(null, (n, now) => { if (!P.still) ski(now); hold(); if (dirty || (P.still && scrollY !== lastY)) { lastY = scrollY; dirty = false; slopeDraw(); } });
})();
