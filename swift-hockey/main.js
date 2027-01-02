(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const P = window.Portfolio, still = P.still;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const load = src => { const i = new Image(); i.src = src; i.ready = () => i.complete && i.naturalWidth > 0; return i; };
const IM = { stick: load('img/stick.webp'), puck: load('img/puck.webp'), glove: load('img/glove.webp'), print: load('img/glove_print.webp') };

/* layout, measured when the size changes */
let vw, vh, narrow, dpr, lanes = [], endTop = 0;
const top = e => e.getBoundingClientRect().top + scrollY;
const measure = () => {
  vw = document.documentElement.clientWidth; vh = document.documentElement.clientHeight; narrow = vw <= 1000; dpr = Math.min(2, devicePixelRatio || 1);
  lanes = $$('.room').map(r => { const c = getComputedStyle(r), t = top(r), L = parseFloat(c.paddingLeft), R = parseFloat(c.paddingRight), p = parseFloat(c.paddingTop), pb = parseFloat(c.paddingBottom);
    return { a: t + p * .72, b: t + r.offsetHeight - pb * .72, x: narrow || r.dataset.lane === 'r' ? vw - R / 2 : L / 2 }; });
  endTop = top($('#end')); sizeStick(); sizeNet(); grabs.forEach(g => { const k = lanes.findIndex(l => l.a > top(g.el)), n = lanes[k], m = lanes[k - 1]; g.top0 = top(g.el); g.y = mix(m.b, n.a, narrow ? .62 : .74); });
};

/* opening: the stick loads low, holds, lets go */
const sc = $('#stick'), sx = sc.getContext('2d'), SW = 261, SH = 1900, HEEL = 1745;
let st = {}, bend = 0, bv = 0, thru = 0, tv = 0, fired = false, fly = 0, tap = 0, age = 0, drawn = '';
function sizeStick() {
  const w = sc.clientWidth, h = sc.clientHeight; sc.width = w * dpr; sc.height = h * dpr; drawn = '';
  const phone = vw <= 600, s = phone ? h * .98 / SH : Math.max(h * 1.12, 780) / SH;
  st = { s, hx: phone ? w * .47 : w * .385, hy: h * (phone ? .845 : .84), lean: phone ? .39 : .384 };
  st.px = st.hx + 210 * s + (phone ? 20 : 34); st.py = st.hy + 20 * s;
}
function drawStick() {
  if (!IM.stick.ready()) return; const key = [bend, thru, sc.width].map(v => v.toFixed(3)).join(); if (key === drawn) return; drawn = key;
  const { s, hx, hy, lean } = st; sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, sc.width, sc.height);
  const ph = vw <= 600, lift = thru * (ph ? 30 : 46), a0 = lean + bend * .05 - thru * (ph ? -.02 : .26), step = 3; let x = hx + thru * (ph ? 26 : 74), y = hy - lift + Math.max(0, bend) * 3;
  // shadow on the ice
  sx.setTransform(dpr, 0, 0, dpr, 0, 0); const g = sx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(12,28,50,${.42 * (1 - thru * .6)})`); g.addColorStop(1, 'rgba(12,28,50,0)');
  sx.save(); sx.translate(x + 110 * s, hy + 62 * s); sx.scale(200 * s, 20 * s); sx.fillStyle = g; sx.beginPath(); sx.arc(0, 0, 1, 0, 7); sx.fill(); sx.restore();
  const put = (row, n, px, py, a) => { const c = Math.cos(a) * s * dpr, d = Math.sin(a) * s * dpr; sx.setTransform(c, -d, d, c, px * dpr, py * dpr); sx.drawImage(IM.stick, 0, row, SW, n, -17, 0, SW, n); };
  const base = -a0 * -1; // upright photo leans left: turn counter-clockwise
  put(HEEL, SH - HEEL, x, y, base);
  let row = HEEL;
  while (row > 0) { const k = base + bend * .34 * ss(HEEL - 60 - row, 0, 430), n = Math.min(step, row); row -= n; x -= Math.sin(k) * n * s; y -= Math.cos(k) * n * s; put(row, n + 1.4, x, y, k); }
}

/* the puck */
const air = $('#air'), pc = $('#puck'), px = pc.getContext('2d'), shade = $('#shade');
const puck = { x: 0, y: 0, k: 1, spin: 0, face: -1, kick: 0, kv: 0, lift: 0, hide: false };
const Y0 = () => vh * mix(.74, narrow ? .5 : .56, ss(scrollY / vh, .45, 1.15));
function lane(d) {
  if (!lanes.length) return vw / 2; let pb = 0, pxx = st.px;
  for (const l of lanes) { if (d < l.a) { const t = ss(d, pb || l.a - vh * .9, l.a); return at(pxx, l.x, t, pb ? 1 : .5); } if (d <= l.b) return at(l.x, l.x, 0, 0); pb = l.b; pxx = l.x; }
  return at(pxx, vw * (narrow ? .9 : .6), ss(d, pb, endTop + vh * .5), narrow ? 0 : .6);
}
let arc = 0; function at(a, b, t, h) { arc = 4 * t * (1 - t) * h; let x = mix(a, b, t); if (narrow && Math.abs(a - b) < 40) x -= arc * vw * .34; return x; }
function movePuck() {
  const d = scrollY + Y0(), lx = lane(d), ly = Y0() + puck.kick, f = ss(fly, 0, 1), up = Math.sin(Math.PI * clamp(fly)) * .9;
  puck.x = mix(st.px, lx, f); puck.y = mix(st.py, ly, f) - Math.sin(Math.PI * clamp(fly)) * vh * .12; puck.lift = Math.max(arc, up) * clamp(fly * 3);
  let k = (narrow ? .78 : .86) + puck.lift * .55, op = 1;
  if (fly <= 0) k = narrow ? .7 : .8;
  if (goal.t > 0 && goal.t < goal.hit) { const g = netPoint(), u = goal.t / goal.hit, e = u * u * (3 - 2 * u); puck.x = mix(goal.from[0], g[0], e); puck.y = mix(goal.from[1], g[1], e) - Math.sin(Math.PI * u) * 60; k = mix(k, .55, u); puck.lift = 1 - u; }
  if (goal.t >= goal.hit) op = 0;
  const s = air.offsetWidth / 2; air.style.transform = `translate3d(${puck.x - s}px,${puck.y - s}px,0) scale(${k})`; air.style.opacity = op;
  shade.style.transform = `translate(${4 + puck.lift * 34}px,${8 + puck.lift * 62}px) scale(${.96 - puck.lift * .2})`; shade.style.opacity = .9 - puck.lift * .5;
  const face = fly <= 0 ? 7 : ((Math.round(puck.spin) % 24) + 24) % 24; if (face !== puck.face && IM.puck.ready()) { puck.face = face; px.clearRect(0, 0, 240, 240); px.drawImage(IM.puck, face * 160, 0, 160, 160, 0, 0, 240, 240); }
}

/* the glove: reaches, grabs, shuts on nothing, looks, leaves */
const face = (g, k) => { const im = g.print ? IM.print : IM.glove; if (g.k === k || !im.ready()) return; g.k = k; g.cx.clearRect(0, 0, 600, 720); g.cx.drawImage(im, k * 600, 0, 600, 720, 0, 0, 600, 720); };
const makeGlove = (box, print) => { const c = document.createElement('canvas'), s = new Image(); c.width = 600; c.height = 720; s.src = print ? 'img/sleeve_print.webp' : 'img/sleeve.webp'; s.alt = ''; s.className = 'sleeve'; box.append(s, c); return { cx: c.getContext('2d'), print, k: -1 }; };
const grabs = $$('[data-grab]').map(el => { const box = document.createElement('div'); box.className = 'glove'; el.append(box); return { el, box, side: el.dataset.grab, y: 0, t: 0, was: 0, px: 0, ox: 0, ...makeGlove(box, 'print' in el.dataset) }; });
const SHUT = t => t < 9 ? 0 : t < 10 ? 1 : t < 11 ? 2 : t < 12 ? 3 : t < 44 ? 4 : t < 48 ? 3 : t < 52 ? 2 : t < 57 ? 1 : 0;
function stepGrab(g) {
  const d = scrollY + Y0() + puck.kick, near = d - g.y;
  if (!g.t && g.was < 0 && near >= 0 && near < vh * .3) { g.t = 1; g.tx = g.side === 'r' || narrow ? Math.max(puck.x, vw * (narrow ? .5 : .6)) : Math.min(puck.x, vw * .4); g.ty = Math.min(puck.y + scrollY, g.y + 14) - g.top0; }
  if (g.t) { g.t++; if (g.t === 11) puck.kv += narrow ? 13 : 19; if (near < -vh * .5) g.t = 0; }
  g.was = near;
}
function drawGrab(g) {
  const near = scrollY + Y0() - g.y, side = narrow ? 1 : g.side === 'r' ? 1 : -1, w = g.box.offsetWidth, edge = side > 0 ? vw : 0;
  const reach = ss(near, -vh * .55, -20), peek = edge + side * w * (.62 - .5 * reach); let x = peek, y = g.y - g.top0, r = side * (-80 + 6 * Math.sin(age * .05)), t = g.t;
  if (t) { const tx = g.tx + side * w * .1, rec = ss(t, 0, 5) * (1 - ss(t, 5, 8)), go = ss(t, 5, 12), out = ss(t, 56, 76); x = mix(mix(peek + side * 30 * rec, tx, go), edge + side * w * 1.1, out); y = mix(g.y - g.top0, g.ty, go);
    const j = t > 12 ? Math.exp(-(t - 12) / 7) * Math.sin((t - 12) * 1.1) : 0, look = ss(t, 40, 54) * (1 - ss(t, 56, 72)); r += side * (j * 9 - look * 9 * (1 + .25 * Math.sin(t * .45))); x += side * j * 12; }
  const on = reach > 0 && near < vh || t; g.box.style.visibility = on && !(t > 78) ? 'visible' : 'hidden'; if (!on) return;
  face(g, t ? SHUT(t) : 0); g.box.style.transform = `translate3d(${x - w / 2}px,${y - w * .5}px,0) rotate(${r}deg)`;
}

/* the net: a sheet of cord that gives, then hangs */
const nc = $('#net'), nx = nc.getContext('2d'), N = 25, M = 17, Z = new Float32Array(N * M), V = new Float32Array(N * M), HIT = [.60, .34];
const goal = { t: 0, hit: 24, from: [0, 0], drop: 0, settled: false }, LG = makeLast();
function makeLast() { const box = $('.lastglove'); box.replaceChildren(); return { box, ...makeGlove(box, false) }; }
function sizeNet() { nc.width = nc.clientWidth * dpr; nc.height = nc.clientHeight * dpr; goal.settled = false; }
const netPoint = () => { const r = nc.getBoundingClientRect(); return [r.left + r.width * (.1 + .8 * HIT[0]), r.top + r.height * (.13 + .7 * HIT[1])]; };
function stepNet() {
  for (let k = 0; k < 2; k++) { for (let j = 1; j < M; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i, dn = j < M - 1 ? Z[q + N] : Z[q]; V[q] += (.22 * (Z[q - 1] + Z[q + 1] + Z[q - N] + dn - 4 * Z[q]) - .012 * Z[q]) ; V[q] *= .965; } for (let q = 0; q < N * M; q++) Z[q] += V[q]; }
}
function drawNet() {
  const W = nc.width, H = nc.height; nx.clearRect(0, 0, W, H); const u = W / 100;
  const F = { l: .05 * W, r: .95 * W, t: .06 * H, b: .93 * H }, B = { l: .13 * W, r: .87 * W, t: .14 * H, b: .84 * H };
  nx.fillStyle = 'rgba(38,70,110,.30)'; nx.beginPath(); nx.moveTo(F.l, F.t); nx.lineTo(F.r, F.t); nx.lineTo(F.r, F.b); nx.lineTo(B.r, B.b); nx.lineTo(B.l, B.b); nx.lineTo(F.l, F.b); nx.fill();
  nx.fillStyle = 'rgba(225,238,247,.85)'; nx.beginPath(); nx.moveTo(F.l, F.b); nx.lineTo(F.r, F.b); nx.lineTo(B.r, B.b); nx.lineTo(B.l, B.b); nx.fill();
  const cx = mix(B.l, B.r, HIT[0]), cy = mix(B.t, B.b, HIT[1]), pt = (i, j) => { const z = Z[j * N + i], x = mix(B.l, B.r, i / (N - 1)), y = mix(B.t, B.b, j / (M - 1)); return [x + (cx - x) * z * .55, y + (cy - y) * z * .5 + z * 7 * u + Math.sin(i / (N - 1) * Math.PI) * j * .05 * u]; };
  nx.lineCap = nx.lineJoin = 'round'; nx.strokeStyle = 'rgba(244,249,252,.75)'; nx.lineWidth = .34 * u;
  for (let i = 0; i < N; i += 2) { const a = pt(i, 0); nx.beginPath(); nx.moveTo(mix(F.l, F.r, i / (N - 1)), F.t); nx.lineTo(...a); nx.stroke(); }
  for (let j = 0; j < M; j += 2) for (const [f, i] of [[F.l, 0], [F.r, N - 1]]) { nx.beginPath(); nx.moveTo(f, mix(F.t, F.b, j / (M - 1))); nx.lineTo(...pt(i, j)); nx.stroke(); }
  for (const [c, w, o] of [['rgba(30,54,88,.30)', .5, .35], ['#F6FAFC', .46, 0]]) { nx.strokeStyle = c; nx.lineWidth = w * u; nx.beginPath();
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const p = pt(i, j); i ? nx.lineTo(p[0] + o * u, p[1] + o * u) : nx.moveTo(p[0] + o * u, p[1] + o * u); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = pt(i, j); j ? nx.lineTo(p[0] + o * u, p[1] + o * u) : nx.moveTo(p[0] + o * u, p[1] + o * u); } nx.stroke(); }
  if (goal.t >= goal.hit) { const t = goal.t - goal.hit, hold = 15, floor = B.b + 2.2 * u; let y = cy, a = 4, sq = 1; if (t > hold) { const q = t - hold, T = 27; y = q < T ? mix(cy, floor, (q / T) ** 2) : floor - Math.abs(Math.sin((q - T) / 11 * Math.PI)) * 7 * u * Math.exp(-(q - T) / 12) * (q - T < 44 ? 1 : 0); a = q < T ? 4 + Math.round(q / 2) : 6; }
    const s = 11.5 * u; if (y > floor - 12 * u) { nx.fillStyle = 'rgba(12,28,50,.28)'; nx.beginPath(); nx.ellipse(cx, floor + 1.5 * u, s * .42, s * .1, 0, 0, 7); nx.fill(); }
    if (IM.puck.ready()) { const lay = t > hold + 27; nx.save(); nx.translate(cx, y); if (lay) nx.rotate(.66); nx.drawImage(IM.puck, (lay ? 6 : a % 24) * 160, 0, 160, 160, -s / 2, -s / 2, s, s); nx.restore(); } }
  nx.strokeStyle = '#8E0F1E'; nx.lineWidth = 3.1 * u; nx.beginPath(); nx.moveTo(F.l, F.b); nx.lineTo(F.l, F.t); nx.lineTo(F.r, F.t); nx.lineTo(F.r, F.b); nx.stroke();
  nx.strokeStyle = '#CF1F33'; nx.lineWidth = 2.3 * u; nx.stroke(); nx.strokeStyle = 'rgba(255,255,255,.45)'; nx.lineWidth = .5 * u; nx.beginPath(); nx.moveTo(F.l - .5 * u, F.b); nx.lineTo(F.l - .5 * u, F.t - .5 * u); nx.lineTo(F.r, F.t - .5 * u); nx.stroke();
}
function stepGoal() {
  const r = nc.getBoundingClientRect();
  if (!goal.t && r.top + r.height * .45 < vh * .92 && r.bottom > 0) { goal.t = 1; goal.from = [puck.x, puck.y]; goal.settled = false; }
  if (goal.t && r.top > vh * 1.15) { goal.t = 0; Z.fill(0); V.fill(0); goal.settled = false; }
  if (!goal.t || goal.settled) return; goal.t++;
  if (goal.t === goal.hit) for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const q = Math.hypot(i / (N - 1) - HIT[0], (j / (M - 1) - HIT[1]) * .75); V[j * N + i] += i && j && i < N - 1 ? .30 * Math.exp(-((q / .15) ** 2)) : 0; }
  stepNet(); if (goal.t > 420) goal.settled = true;
}
function drawLast() {
  const t = still ? 999 : goal.t, go = ss(t, 8, 22), back = ss(t, 62, 96), j = t > 22 ? Math.exp(-(t - 22) / 8) * Math.sin((t - 22) * 1.05) : 0, k = t < 17 ? 0 : t < 19 ? 1 : t < 20 ? 2 : t < 21 ? 3 : t < 70 ? 4 : t < 75 ? 3 : t < 80 ? 2 : t < 86 ? 1 : 0;
  face(LG, k); const w = nc.clientWidth, peer = ss(t, 84, 110); LG.box.style.transform = `translate(${w * (.19 * go - .12 * back)}px,${w * (.20 - .30 * go + .24 * back)}px) rotate(${-10 + 26 * go - 24 * back + j * 7 + (t < 999 ? Math.sin((t - 84) * .32) * 5 * peer * Math.exp(-(t - 84) / 40) : 0)}deg)`;
}

/* seventeen: painted one at a time as you pass */
const count = $('.count'), nums = []; for (let i = 1; i <= 17; i++) { const m = new Image(); m.src = `img/n${i}.webp`; m.alt = ''; count.append(m); nums.push(m); }
let shown = 0, wait = 0;
const stepCount = () => { const r = count.getBoundingClientRect(), on = r.top < vh * .88 && r.bottom > 0; if (r.top > vh * 1.1 && shown) { shown = 0; nums.forEach(n => n.classList.remove('is-in')); } if (on && shown < 17 && --wait <= 0) { nums[shown++].classList.add('is-in'); wait = Math.max(3, 15 - shown * 1.1) + (shown === 16 ? 14 : 0); } };

/* rookie card: tips in the hand */
const tilt = $('.tilt'), ta = $('.tilt .ads'); let rx = 0, ry = 0, mx = null;
tilt.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = tilt.getBoundingClientRect(); mx = [(e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5]; }); tilt.addEventListener('pointerleave', () => mx = null);
const drawTilt = () => { const r = tilt.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return; const q = (r.top + r.height / 2) / vh - .5, a = mx ? -mx[1] * 16 : clamp(q, -.7, .7) * -22, b = mx ? mx[0] * 22 : clamp(q, -.7, .7) * 34; rx += (a - rx) * .12; ry += (b - ry) * .12; ta.style.setProperty('--rx', rx.toFixed(2) + 'deg'); ta.style.setProperty('--ry', ry.toFixed(2) + 'deg'); };

/* some light: the sun comes in and wakes the blade */
const sun = $('.plates'), lit = $('.lit');
const drawSun = () => { const r = sun.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return; lit.style.setProperty('--b', mix(104, -2, ss((vh - r.top) / r.height, .42, 1.0)).toFixed(2) + '%'); };

if (still) {
  const once = () => { measure(); fly = 0; goal.t = 999; drawStick(); air.style.position = 'absolute'; movePuck(); air.style.opacity = 1; const s = air.offsetWidth / 2; air.style.transform = `translate3d(${st.px - s}px,${st.py - s}px,0) scale(.8)`; drawNet(); drawLast(); nums.forEach(n => n.classList.add('is-in')); lit.style.setProperty('--b', '0%'); };
  Promise.all(Object.values(IM).map(i => i.decode().catch(() => {}))).then(once); addEventListener('resize', once); return;
}
addEventListener('resize', measure); new ResizeObserver(measure).observe(document.body); measure();
let lastY = scrollY;
P.loop(() => {
  age++; const p = scrollY / vh;
  if (!fired && p > .30) { fired = true; bv -= .05; } if (fired && p < .10) { fired = false; }
  tap = age > 55 && age < 82 && p < .02 ? .34 : 0;
  const want = fired ? 0 : Math.max(tap, ss(p, 0, .24)); bv += (want - bend) * (fired ? .30 : .05); bv *= fired ? .74 : .72; bend += bv;
  tv += ((fired ? 1 : 0) - thru) * .06; tv *= .74; thru += tv; fly = clamp(fly + (fired ? .032 : -.07), 0, 1); if (fired && fly < .1) fly = .1;
  const dv = scrollY - lastY; lastY = scrollY; puck.spin += .10 + puck.lift * .25 + Math.min(1.4, Math.abs(dv) * .02) + Math.abs(puck.kv) * .05;
  puck.kv += -puck.kick * .03; puck.kv *= .88; puck.kick += puck.kv;
  grabs.forEach(stepGrab); stepGoal(); stepCount();
}, () => {
  const e = $('#end').getBoundingClientRect(); if (scrollY < vh * 1.7) drawStick(); movePuck(); grabs.forEach(drawGrab); drawTilt(); drawSun();
  if (e.top < vh) { if (!goal.settled || !goal.drawn) { drawNet(); drawLast(); goal.drawn = goal.settled; } } 
});
document.addEventListener('film:play', () => air.classList.add('is-away')); document.addEventListener('film:pause', () => air.classList.remove('is-away'));
})();
