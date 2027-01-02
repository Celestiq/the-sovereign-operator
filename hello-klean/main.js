(() => {
'use strict';
const P = window.Portfolio, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const inOut = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, wait = ms => new Promise(r => setTimeout(r, ms));
const knock = t => t <= 0 ? 0 : Math.exp(-7 * t) * Math.sin(20 * t);          // how everything settles: it runs in, overshoots a little, stops
const near = (el, m = 200) => { const r = el.getBoundingClientRect(); return r.bottom > -m && r.top < root.clientHeight + m; };

/* ---- the opening: yellow words become beads, run in from the hose and stop in the carbon */
const h1 = $('.open h1'), head = $('.head'), again = $('.again'), waste = $$('.waste', h1);
[...h1.childNodes].forEach(n => { if (n.nodeType !== 3) return; const f = document.createDocumentFragment();
  n.textContent.split(/(\s+)/).forEach(t => { if (!t) return; if (!t.trim()) return f.append(t); const s = document.createElement('span'); s.className = 'w'; s.textContent = t; f.append(s); }); n.replaceWith(f); });
const items = $$('.w, .waste', h1), SPOT = [[.515, .475], [.45, .53], [.395, .46]];
const beads = waste.map(() => { const b = new Image(96, 96); b.src = 'img/bead_y.webp'; b.alt = ''; b.className = 'bead'; b.style.opacity = 0; head.append(b); return b; });
const put = (b, x, y) => { b.style.left = x * 100 + '%'; b.style.top = y * 100 + '%'; };
const reflow = change => { const was = items.map(e => e.getBoundingClientRect()); items.forEach(e => e.getAnimations().forEach(a => a.cancel())); change();
  items.forEach((e, i) => { const n = e.getBoundingClientRect(); if (!n.width || !was[i].width) return; const dx = was[i].left - n.left, dy = was[i].top - n.top; if (Math.abs(dx) + Math.abs(dy) > 1) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 430, easing: 'cubic-bezier(.5,0,.1,1)' }); }); };
let run = 0, filtered = !root.classList.contains('is-unfiltered');
const fly = (i, id) => new Promise(done => {
  const w = waste[i], b = beads[i], r = w.getBoundingClientRect(), h = head.getBoundingClientRect(), from = [(r.left + r.width / 2 - h.left) / h.width, (r.top + r.height / 2 - h.top) / h.height];
  const ghost = w.cloneNode(true); Object.assign(ghost.style, { position: 'absolute', display: 'inline-block', left: from[0] * 100 + '%', top: from[1] * 100 + '%', translate: '-50% -50%', zIndex: 3, font: getComputedStyle(h1).font, letterSpacing: getComputedStyle(h1).letterSpacing }); ghost.setAttribute('aria-hidden', 'true'); head.append(ghost);
  ghost.animate([{ scale: '1', opacity: 1 }, { scale: '.12 .3', opacity: 1, offset: .85 }, { scale: '.06 .2', opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).onfinish = () => ghost.remove();
  reflow(() => { w.style.display = 'none'; });
  const visible0 = (0 - h.left) / h.width, hose = [Math.max(.035, visible0 + .03), SPOT[i][1] * .35 + .5 * .65], [sx, sy] = SPOT[i]; let t0;
  const step = now => { if (id !== run) return done(); t0 ??= now; const t = (now - t0) / 1000;
    if (t < .24) return requestAnimationFrame(step); b.style.opacity = 1;
    const u = clamp((t - .24) / .62), v = (t - .86) / .62;
    if (u < 1) { const k = inOut(u), m = 1 - k, cx = hose[0] - .03, cy = lerp(from[1], hose[1], .45); put(b, m * m * from[0] + 2 * m * k * cx + k * k * hose[0], m * m * from[1] + 2 * m * k * cy + k * k * hose[1]); }
    else if (v < 1) { const k = v * (1.25 - .25 * v); put(b, lerp(hose[0], sx, k), lerp(hose[1], sy, clamp(k * 1.5))); }
    else { put(b, sx + .008 * knock((v - 1) * .62), sy); if (v > 2) { put(b, sx, sy); return done(); } }
    requestAnimationFrame(step); };
  requestAnimationFrame(step);
});
const settle = () => beads.forEach((b, i) => { put(b, ...SPOT[i]); b.style.opacity = 1; });
const filterIn = async () => { const id = ++run; filtered = true; again.textContent = 'Take the filter out'; if (P.still) { reflow(() => waste.forEach(w => w.style.display = 'none')); return settle(); }
  const all = []; for (let i = 0; i < waste.length; i++) { all.push(fly(i, id)); await wait(450); if (id !== run) return; } await Promise.all(all); };
const filterOut = () => { run++; filtered = false; again.textContent = 'Put the filter in'; $$('.head > .waste').forEach(g => g.remove()); beads.forEach(b => b.style.opacity = 0); reflow(() => waste.forEach(w => w.style.display = 'inline-block')); };
again.onclick = () => filtered ? filterOut() : filterIn();
if (!filtered) again.textContent = 'Put the filter in'; if (filtered) settle(); else (document.fonts?.ready || Promise.resolve()).then(async () => { h1.style.minHeight = h1.offsetHeight + 'px'; await wait(1000); if (!run) filterIn(); });
let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; h1.style.minHeight = ''; } });

/* ---- the threads: out of the ring's real holes, down into the first film */
const stream = $('.stream'), svg = $('.threads'), film = $('.thread .film'), NS = 'http://www.w3.org/2000/svg', lines = [], white = [];
const N = 26; for (let i = 0; i < N; i++) { const a = document.createElementNS(NS, 'path'), b = document.createElementNS(NS, 'path'); a.setAttribute('fill', 'none'); b.setAttribute('fill', 'none'); a.setAttribute('stroke', i % 3 ? '#3F86CB' : '#5B9BDA'); b.setAttribute('stroke', '#8FC1EE'); b.setAttribute('stroke-dasharray', '3 7'); svg.append(a, b); lines.push([a, b]); }
for (let i = 0; i < 5; i++) { const m = document.createElementNS(NS, 'image'); m.setAttribute('href', 'img/bead_w.webp'); svg.append(m); white.push({ m, line: [4, 19, 11, 22, 8][i], q: -i * 210, len: 0 }); }
let top = 0, tall = 1;
const lay = () => { const s = stream.getBoundingClientRect(), h = head.getBoundingClientRect(), f = film.getBoundingClientRect(), mm = h.width * .0029, cx = h.left - s.left + h.width * .804, cy = h.top - s.top + h.height * .5, thick = clamp(h.width / 620, 1.3, 2.6); top = cy; tall = f.top - s.top + 60 - cy;
  const holes = []; [36.6, 33.4, 30.5].forEach((r, j) => { for (let i = 0; i < 36; i++) { const a = (i + .5 * (j % 2)) * Math.PI / 18, y = Math.sin(a); if (y > .28) holes.push([cx + Math.cos(a) * r * mm, cy + y * r * mm]); } });
  holes.sort((a, b) => a[0] - b[0]); const end = f.top - s.top + 30;
  lines.forEach(([a, b], i) => { const [x, y] = holes[Math.round(i * (holes.length - 1) / (N - 1))], X = f.left - s.left + f.width * (.08 + .84 * i / (N - 1)), H = end - y, d = `M${x.toFixed(1)} ${y.toFixed(1)}C${x.toFixed(1)} ${(y + H * .5).toFixed(1)} ${X.toFixed(1)} ${(y + H * .45).toFixed(1)} ${X.toFixed(1)} ${end.toFixed(1)}`;
    a.setAttribute('d', d); b.setAttribute('d', d); a.setAttribute('stroke-width', thick); b.setAttribute('stroke-width', thick * .55); });
  white.forEach(w => { w.len = lines[w.line][0].getTotalLength(); const z = clamp(h.width * .016, 11, 22); w.z = z; w.m.setAttribute('width', z); w.m.setAttribute('height', z); }); };
lay(); new ResizeObserver(lay).observe(stream); head.firstElementChild.addEventListener('load', lay); document.fonts?.ready.then(lay);
let grow = P.still ? 1 : 0, shown = -1, tick = 0;
P.loop(() => { tick++; if (!P.still && filtered) grow = Math.min(1, grow + (run ? .009 : 0) * (.25 + grow * 2)); if (!filtered) grow = Math.max(.12, grow - .03); }, () => {
  if (!near(stream, 0)) return;
  if (grow !== shown) { shown = grow; const all = stream.offsetHeight; svg.style.clipPath = `inset(0 0 ${Math.max(0, all - top - tall * grow)}px 0)`; }
  if (P.still) { white.forEach(w => w.m.style.display = 'none'); return; }
  lines.forEach(([, b], i) => b.setAttribute('stroke-dashoffset', -((tick * 1.1 + i * 3) % 10)));
  white.forEach(w => { if (grow < .5 || !w.len) return w.m.setAttribute('opacity', 0); const q = (tick * 2.4 + w.q) % (w.len + 260); if (q < 0 || q > w.len) return w.m.setAttribute('opacity', 0); const p = lines[w.line][0].getPointAtLength(q); w.m.setAttribute('opacity', 1); w.m.setAttribute('x', p.x - w.z / 2); w.m.setAttribute('y', p.y - w.z / 2); });
});

/* ---- steam: wipe it, and it slowly comes back. "hi." stays */
const room = $('.steam'), cv = $('canvas', room), cx2 = cv.getContext('2d'), fog = new Image();
const HI = [[[.08, 0], [.07, .85], [.08, 1.93]], [[.09, 1.33], [.3, .97], [.56, 1], [.66, 1.35], [.68, 1.92]], [[1.0, .93], [1.0, 1.45], [1.02, 1.93]], [[1.01, .46], [1.03, .5]], [[1.36, 1.88], [1.39, 1.9]]];
const cover = (alpha = 1) => { const k = Math.max(cv.width / fog.width, cv.height / fog.height), w = fog.width * k, h = fog.height * k; cx2.globalCompositeOperation = 'source-over'; cx2.globalAlpha = alpha; cx2.drawImage(fog, (cv.width - w) / 2, (cv.height - h) / 2, w, h); cx2.globalAlpha = 1; };
const rub = (pts, width, alpha) => { cx2.globalCompositeOperation = 'destination-out'; cx2.lineCap = cx2.lineJoin = 'round'; for (const [w, a] of [[1, .5], [.86, .6], [.7, .8]]) { cx2.strokeStyle = `rgba(0,0,0,${a * alpha})`; cx2.lineWidth = width * w; cx2.beginPath(); cx2.moveTo(...pts[0]); if (pts.length === 2) cx2.lineTo(...pts[1]); else { for (let i = 1; i < pts.length - 1; i++) cx2.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); cx2.lineTo(...pts.at(-1)); } cx2.stroke(); } };
const hi = alpha => { const c = room.getBoundingClientRect(), t = $('.hint', room).getBoundingClientRect(), u = innerWidth > 820 ? 72 : 52, x = t.left - c.left + 8, y = t.bottom - c.top + 26; HI.forEach(s => rub(s.map(([a, b]) => [x + (a + .04 * (2 - b)) * u, y + b * u]), u * .24, alpha)); };
const dress = () => { const r = room.getBoundingClientRect(); cv.width = Math.round(r.width); cv.height = Math.round(r.height); if (!fog.naturalWidth) return; cover(); hi(1); };
fog.onload = () => { dress(); new ResizeObserver(() => { if (Math.abs(cv.width - room.offsetWidth) > 1 || Math.abs(cv.height - room.offsetHeight) > 1) dress(); }).observe(room); }; fog.src = 'img/fog.webp';
let last = null, wet = 0, at = 0;
room.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && !e.isPrimary || !fog.naturalWidth) return; const r = cv.getBoundingClientRect(), p = [e.clientX - r.left, e.clientY - r.top], now = performance.now(); if (last && now - at < 120) { rub([last, p], innerWidth > 820 ? 46 : 38, 1); wet = 900; } last = p; at = now; });
for (const n of ['pointerleave', 'pointerup', 'pointercancel']) room.addEventListener(n, () => last = null);
let steps = 0; P.loop(() => { if (wet > 0 && near(room, 0)) { wet--; if (++steps % 12 === 0 && performance.now() - at > 900) { cover(.045); hi(.3); } } });

/* ---- the end: the three words lie in the carbon; one white bead passes through and becomes the button */
const tube = $('.tube-in'), tags = $$('.waste', tube), pass = $('.pass'), hello = $('.end .btn.big');
if (!P.still) { tags.forEach(t => t.style.opacity = 0); hello.style.opacity = 0;
  const seen = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; seen.disconnect();
    const W = tube.offsetWidth, run = (el, from, d, o = {}) => el.animate([{ transform: `translateX(${from}px)`, easing: 'cubic-bezier(.3,.3,.5,1)' }, { transform: 'translateX(10px)', offset: .78, easing: 'ease-in-out' }, { transform: 'translateX(-4px)', offset: .89, easing: 'ease-in-out' }, { transform: 'none' }], { duration: 950, delay: d, fill: 'backwards', ...o });
    [1, 2, 0].forEach((i, k) => { tags[i].style.opacity = 1; run(tags[i], -W * .8, k * 260); });
    const a = tube.getBoundingClientRect(), b = hello.getBoundingClientRect(), x = b.left + b.width / 2 - a.left - pass.offsetWidth / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
    $('.tube').style.overflow = 'visible';
    const edge = a.left < 0 ? -a.left : 0, out = Math.min(W * .9, edge + root.clientWidth - pass.offsetWidth - 8);
    pass.animate([{ opacity: 1, transform: `translate(${edge - 40}px,-50%) rotate(0)`, easing: 'linear' }, { opacity: 1, transform: `translate(${out}px,-50%) rotate(300deg)`, offset: .62, easing: 'cubic-bezier(.3,0,.5,1)' }, { opacity: 1, transform: `translate(${x}px,calc(-50% + ${y}px)) rotate(420deg)` }], { duration: 1700, delay: 800 }).onfinish = () => { hello.style.opacity = 1; hello.animate([{ transform: 'scale(.2,.55)' }, { transform: 'scale(1.05,.97)', offset: .6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); };
  }, { threshold: .6 }); seen.observe($('.tube')); }
})();
