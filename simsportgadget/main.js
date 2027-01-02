(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const P = window.Portfolio, still = P.still, VH = () => document.documentElement.clientHeight;
document.documentElement.classList.add('js');

/* ---------- which side is the next one on? The bar says so first, then it pulls up. */
const lanes = $$('.beside').map(el => ({ el, side: el.closest('[data-side]').dataset.side, room: el.closest('.room'), here: false, words: $('.white .words', el.closest('main')) && el.closest('.white') ? $('.white .words') : null }));
const bars = { left: $$('.bar.is-left,.spill.is-left'), right: $$('.bar.is-right,.spill.is-right') }, call = $('#call');
let lit = null, playing = false, clearAt = 0;
const light = side => { if (side === lit) return; lit = side;
  for (const k in bars) bars[k].forEach(b => b.classList.toggle('is-on', k === side));
  if (side) call.textContent = 'Next one on your ' + side + '.'; };
document.addEventListener('film:play', () => playing = true); document.addEventListener('film:pause', () => playing = false);
const born = performance.now();
lanes.forEach(l => l.words?.classList.add('is-inway'));
const look = now => {
  const vh = VH(); let next = null;
  for (const l of lanes) {
    const box = l.el.parentElement.getBoundingClientRect(), top = l.el.offsetTop + box.top;   // layout place, not the moved one
    if (!l.here) {
      const ready = l !== lanes[0] || now - born > 1500 || scrollY > 40;
      if (top < vh * (l === lanes[0] ? 1 : .74) && ready || top < 0) { l.here = true; l.el.classList.add('is-here'); l.words?.classList.remove('is-inway'); clearAt = now + (still ? 0 : 430); l.just = true; }
      else if (!next && top < vh * (l === lanes.at(-1) ? .98 : 1.3) && (l !== lanes[0] || now - born > 250)) next = l;
    } else if (top > vh * 1.45 && l !== lanes[0]) { l.here = false; l.el.classList.remove('is-here'); l.words?.classList.add('is-inway'); }
    if (l.just && now < clearAt) next = l; else l.just = false;
  }
  light(next && !playing ? next.side : null);
};
P.loop(null, (n, now) => look(now));

/* ---------- the DF-8: SSG's own patterns, in their own order */
const unit = $('.df8 .grid'), say = $('.say'), G = k => `img/g_${k}.webp`;
const show = { gear: { seq: ['g6'], ms: 1000 }, yellow: { seq: ['yel', null], ms: 300, say: 'Yellow flag. Something’s happened ahead.' }, pit: { seq: ['pitb', 'pitw'], ms: 340, say: 'Your pit limiter’s still on.' },
  fuel: { seq: ['fuel', null], ms: 1100, say: 'Low fuel. Pit now.' }, left: { seq: ['l2', 'l3', 'l4', 'l0', 'l1'], ms: 136, say: 'Car on your left.' } };
Object.values(show).flatMap(s => s.seq).filter(Boolean).forEach(k => { new Image().src = G(k); });
let now = show.gear, from = 0, shown = '';
const paint = t => { const k = now.seq[still ? 0 : Math.floor((t - from) / now.ms) % now.seq.length]; if (k === shown) return; shown = k; unit.classList.toggle('is-out', !k); if (k) unit.src = G(k); };
$$('[data-ask]').forEach(b => { b.setAttribute('aria-pressed', 'false'); b.onclick = () => { $$('[data-ask]').forEach(o => o.setAttribute('aria-pressed', o === b)); now = show[b.dataset.ask]; from = performance.now(); shown = ''; say.textContent = now.say; paint(from); }; });
const near = e => { const r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < VH(); };
P.loop(null, (n, t) => { if (near(unit)) paint(t); });

/* ---------- the road from Two tries, drawn by the film's own little rasteriser */
const cv = $('.road'), gx = cv.getContext('2d'); let GW, GH, img, buf, hy, d = 0, drawn = -1, roomy;
const K = {}, col = h => K[h] ?? (K[h] = (v => (0xff000000 | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0)(parseInt(h.slice(1), 16)));
const R = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const px = (x, y, k) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < GW && y < GH) buf[y * GW + x] = k; };
const rect = (x, y, w, h, k) => { for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) px(i, j, k); };
const disc = (x, y, rx, ry, k) => { for (let j = Math.floor(y - ry); j <= y + ry; j++) for (let i = Math.floor(x - rx); i <= x + rx; i++) if (((i + .5 - x) / rx) ** 2 + ((j + .5 - y) / ry) ** 2 < 1) px(i, j, k); };
const SKY = ['#3F9BEA', '#57ABF0', '#72BCF5', '#93CEF8', '#BCE2FA'].map(col), GR = [col('#57B447'), col('#6CC757')], RD = [col('#8E8A88'), col('#979391')], KR = [col('#E9402F'), col('#F6F3EA')], GV = [col('#D9C08A'), col('#E2CB98')], WH = col('#F6F3EA');
const size = () => { const w = cv.clientWidth, h = cv.clientHeight, q = w > 820 ? 5 : 4; GW = Math.ceil(w / q); GH = Math.ceil(h / q); cv.width = GW; cv.height = GH; img = gx.createImageData(GW, GH); buf = new Uint32Array(img.data.buffer); hy = Math.round(w > 820 ? Math.min(GH * .84, ($('.about').getBoundingClientRect().top - cv.getBoundingClientRect().top + 70) / q) : VH() / q * .66); roomy = w > 820; drawn = -1; };
const world = () => {
  const cx = GW / 2, f = 150, h = 1.9, z0 = 9.5, cur = .004 * Math.sin(d / 90), cu = z => cur * Math.max(0, z - z0) ** 2;
  for (let y = 0; y < hy; y++) buf.fill(SKY[Math.min(4, Math.floor(y / hy * 5 + (y & 1 ? .15 : 0)))], y * GW, y * GW + GW);
  for (let x = 0; x < GW; x++) { const u = (x - cx) * 1.2; let m = 9 + 6 * Math.sin(u * .031) + 4 * Math.sin(u * .083 + 2); for (let y = Math.round(hy - m); y <= hy; y++) px(x, y, col('#7FA9C9')); m = 4 + 3 * Math.sin(u * .06 + 1) + 2 * Math.sin(u * .17); for (let y = Math.round(hy - m); y <= hy; y++) px(x, y, col('#3F9A55')); }
  for (let y = hy; y < GH; y++) { const z = h * f / (y + .5 - hy), zz = z + d, st = Math.floor(zz / 7) & 1, s2 = Math.floor(zz / 2.6) & 1, g = GR[Math.floor(zz / 9) & 1], dash = (zz / 3.5 | 0) & 1;
    for (let x = 0; x < GW; x++) { const X = (x + .5 - cx) * z / f - cu(z), a = X < 0 ? -X : X; buf[y * GW + x] = a < .1 && dash || a > 6.75 && a < 7 ? WH : a < 7.2 ? RD[st] : a < 8.2 ? KR[s2] : a < 10.4 ? GV[st] : g; } }
  const obj = []; for (let i = Math.floor(d / 9) - 1; i < d / 9 + 20; i++) { const z = i * 9 - d; if (z < 3) continue; for (const s of [-1, 1]) if (R(i * 3.3 + s) > .25) obj.push([z, s * (13 + R(i + s * 9) * 9), R(i * 1.7 + s)]); }
  obj.sort((a, b) => b[0] - a[0]); for (const [z, X, t] of obj) { const s = f / z, x = cx + (X + cu(z)) * s, y = hy + h * s, q = 1 + t * .5; if (x < -60 || x > GW + 60 || roomy && X > 0 && z < 55) continue; rect(x - .25 * s, y - 2 * s, .5 * s, 2 * s, col('#7A4F2E')); disc(x, y - 3.6 * s * q, 1.9 * s * q, 2 * s * q, col('#2E8B45')); disc(x - .5 * s * q, y - 4.2 * s * q, 1.2 * s * q, 1.2 * s * q, col('#4DAE52')); }
  gx.putImageData(img, 0, 0);
};
size(); new ResizeObserver(size).observe(cv);
P.loop(() => { if (!still && !playing) d += .3; }, () => { const k = Math.floor(d * 2); if (k !== drawn && near(cv)) { drawn = k; world(); } });
})();
