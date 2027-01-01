(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], P = window.Portfolio, root = document.documentElement;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), part = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const wall = $('.wall'), clock = $('.clock'), hh = $('b', clock), price = $('em', clock), nav = $('.nav'), lamp = $('.lamp'), sun = $('.sun');

/* ---- the night: scroll position becomes a time. minutes since midnight of the first day ---- */
const H = (h, m = 0) => h * 60 + m;
let marks = [];
const measure = () => {
  const vh = root.clientHeight, top = id => $(id).offsetTop, size = id => $(id).offsetHeight, mid = id => top(id) + Math.min(size(id), vh) / 2 - vh / 2;
  const reached = (sel, at) => { const e = $(sel); return e.getBoundingClientRect().top + scrollY - vh * at; };   // scroll position when e sits at `at` of the screen
  marks = [[0, H(18)], [Math.max(60, top('#nightshift') * .55), H(21, 30)], [mid('#nightshift'), H(22, 40)], [top('#tariffs') - vh * .5, H(23, 35)],
    [Math.max(mid('#tariffs') - vh * .02, reached('#tariffs .film', .55)), H(24)], [mid('#label'), H(25, 15)], [mid('#neighbours'), H(27, 5)], [mid('#staff'), H(29, 50)], [Math.max(top('#end') - 40, 0), H(31)]];
  for (let i = 1; i < marks.length; i++) marks[i][0] = Math.max(marks[i][0], marks[i - 1][0] + 1);
  const last = root.scrollHeight - vh; marks.at(-1)[0] = Math.min(marks.at(-1)[0], last - 4);
};
const timeAt = y => { let i = marks.findIndex(m => m[0] >= y); if (i < 0) return marks.at(-1)[1]; if (!i) return marks[0][1]; const [a, t] = marks[i - 1], [b, u] = marks[i]; return t + (u - t) * (y - a) / (b - a); };
addEventListener('resize', measure); addEventListener('load', measure); new ResizeObserver(measure).observe(document.body); measure();

let now = H(18), dark = 0, want = 0, shownT = '', cheap = null;
lamp.onclick = () => { want = want ? 0 : 1; lamp.setAttribute('aria-pressed', !!want); lamp.textContent = want ? 'Turn it back on' : 'Turn out the light'; };

/* ---- rain, only while it is raining on the wall ---- */
const cv = $('canvas', wall), cx = cv.getContext('2d'); let drops = [], W = 0, Hh = 0;
const fit = () => { const d = Math.min(devicePixelRatio || 1, 1.5); W = root.clientWidth; Hh = root.clientHeight; cv.width = W * d; cv.height = Hh * d; cx.setTransform(d, 0, 0, d, 0, 0); drops = Array.from({ length: Math.round(W * Hh / 9000) }, () => ({ x: Math.random() * W * 1.1, y: Math.random() * Hh, v: 17 + Math.random() * 15, l: 34 + Math.random() * 46, a: .1 + Math.random() * .2 })); };
addEventListener('resize', fit); fit(); let wetBefore = false;

P.loop(() => { dark += (want - dark) * .16; drops.forEach(d => { d.y += d.v; d.x -= d.v * .05; if (d.y > Hh + 80) { d.y = -80; d.x = Math.random() * W * 1.1; } }); }, () => {
  const y = scrollY, vh = root.clientHeight, t = now = timeAt(y);
  const m = Math.floor(t / 5) * 5, s = String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  if (s !== shownT) hh.textContent = shownT = s;
  const c = t >= H(24) - .01 && t < H(30);
  if (c !== cheap) { cheap = c; price.textContent = c ? '7p' : '25p'; clock.classList.toggle('is-cheap', c); }
  $('.tariffs').classList.toggle('is-cheap', t >= H(24) - .01);
  const night = Math.max(part(t, H(18, 20), H(21)), t < H(21) ? dark : 0), rain = P.still ? 0 : part(t, H(20, 40), H(21, 40)) * (1 - part(t, H(24), H(24, 30)));
  wall.style.setProperty('--night', night); wall.style.setProperty('--morning', part(t, H(29, 30), H(30, 20))); wall.style.setProperty('--dim', part(t, H(21, 20), H(22, 20)) * (W < 821 ? .86 : .45) * (t < H(28) ? 1 : 0));
  if (rain > .01) { cx.clearRect(0, 0, W, Hh); cx.strokeStyle = '#C9D6FF'; cx.lineWidth = 1.1; drops.forEach(d => { cx.globalAlpha = d.a * rain; cx.beginPath(); cx.moveTo(d.x, d.y); cx.lineTo(d.x + d.l * .05, d.y - d.l); cx.stroke(); }); wetBefore = true; }
  else if (wetBefore) { cx.clearRect(0, 0, W, Hh); wetBefore = false; }
  const r = $('#staff').getBoundingClientRect(), k = P.still ? .5 : clamp((vh - r.top) / (vh + r.height));
  sun.style.setProperty('--sx', (62 - 74 * k) + '%'); sun.style.setProperty('--sy', (-22 + 44 * k) + '%');
});

/* ---- the sticker goes on once, when its 25p is on screen ---- */
const slap = $('.slap');
if (P.still) slap.classList.add('is-stuck'); else new IntersectionObserver(([e], o) => { if (e.isIntersecting) { setTimeout(() => slap.classList.add('is-stuck'), 650); o.disconnect(); } }, { threshold: .9 }).observe(slap);

/* ---- party or stealth ---- */
const party = $('.party');
$$('[data-set]').forEach(b => b.onclick = () => { party.dataset.mode = b.dataset.set; $$('[data-set]').forEach(x => x.setAttribute('aria-pressed', x === b)); });

document.addEventListener('film:play', () => nav.classList.add('is-up')); document.addEventListener('film:pause', () => nav.classList.remove('is-up'));
})();
