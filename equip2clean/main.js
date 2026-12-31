'use strict';
const P = window.Portfolio, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => 1 - (1 - clamp(x)) ** 3;
const vh = () => document.documentElement.clientHeight;
/* 0 when the thing enters at the bottom, 1 once it has risen by `span` of the screen */
const seen = (e, start = .95, span = .7) => clamp((vh() * start - e.getBoundingClientRect().top) / (vh() * span));
const near = e => { const r = e.getBoundingClientRect(); return r.bottom > -200 && r.top < vh() + 200; };

/* one small wooden or cardboard knock, only ever after a touch or click */
let ac;
const knock = (f = 170, v = .5) => {
  try { ac ??= new AudioContext(); ac.resume(); const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + .03); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .13); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .15); } catch {}
};

/* delivery note: small one that travels, big one at the end */
const note = $('.note'), row = (p, small) => `<li data-id="${p.id}"><a href="#${p.id}"><span class="box"></span>${p.title}${small ? `<small>${p.kind}</small>` : ''}</a></li>`;
$('.note ul').innerHTML = P.pieces.map(p => row(p)).join('');
$('.end-list').innerHTML = P.pieces.map(p => row(p, 1)).join('');
const endLine = $('.end-line'), count = n => {
  $('.note-n').textContent = n;
  const left = P.missed().length;
  endLine.textContent = left ? `${n} of 5 unpacked. ${left === 1 ? 'One is' : 'The rest are'} still on the van.` : 'All present and correct.';
};
count(0);
P.onReach((p, i, n) => { $$(`[data-id="${p.id}"]`).forEach(e => e.classList.add('is-in')); count(n); });
let playing = false;
const showNote = () => note.classList.toggle('is-hidden', playing || scrollY < vh() * .5 || $('.end').getBoundingClientRect().top < vh() * .85);
document.addEventListener('film:play', () => { playing = true; showNote(); });
document.addEventListener('film:pause', () => { playing = false; showNote(); });

/* 1: five sections slide out of the box, one after another, then the brush */
const reach = $('.reach'), secs = $$('.pole img:not(.pole-brush)').reverse(), brush = $('.pole-brush');
const pole = () => {
  const w = innerWidth * .176, p = P.still ? 1 : seen(reach, 1, .72); let x = innerWidth * .11 - w * 1.02;
  secs.forEach((s, i) => { x += w * (i ? .955 : .98) * ease(p * 5.4 - i); s.style.transform = `translateX(${x}px)`; });
  brush.style.transform = `translateX(${x + w * .93}px)`;
};

/* 2: the cap will not twist */
const cap = $('.cap'), say = $('.tube-say'); let from = null, turn = 0, hits = 0, atStop = false;
const angle = e => { const r = cap.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height * .54, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
const set = a => { turn = clamp(a, -3.2, 3.2); cap.style.transform = `rotate(${turn}deg)`; const hard = Math.abs(a) > 3.2; if (hard && !atStop) { knock(150 + hits * 12); hits++; talk(); } atStop = hard; };
const talk = () => {
  if (hits === 1) say.textContent = 'Harder.';
  if (hits === 2) say.textContent = 'Other way?';
  if (hits >= 3) { say.textContent = 'It’s a triangle. Pull.'; setTimeout(off, 650); }
};
const off = () => { if (cap.classList.contains('is-off')) return; from = null; cap.classList.remove('is-held'); cap.classList.add('is-off'); knock(95, .6); setTimeout(() => { say.textContent = 'There we go.'; }, 500); };
cap.addEventListener('pointerdown', e => { from = angle(e); cap.classList.add('is-held'); cap.setPointerCapture(e.pointerId); });
cap.addEventListener('pointermove', e => { if (from === null) return; let d = angle(e) - from; d = (d + 540) % 360 - 180; set(d * .5); });
const drop = () => { if (from === null) return; from = null; atStop = false; cap.classList.remove('is-held'); cap.style.transform = ''; };
cap.addEventListener('pointerup', drop); cap.addEventListener('pointercancel', drop);
cap.addEventListener('click', e => { if (e.detail === 0 || Math.abs(turn) < .4) { cap.style.transform = `rotate(${hits % 2 ? -3 : 3}deg)`; hits++; knock(150 + hits * 12); talk(); setTimeout(() => { if (!cap.classList.contains('is-off')) cap.style.transform = ''; }, 140); } turn = 0; });

/* 3: the sheet unfolds */
const sheet = $('.sheet'), folds = $$('.folds i');
const unfold = () => {
  const p = P.still ? 1 : seen(sheet, .98, .55); sheet.classList.toggle('is-folding', p < 1);
  if (p < 1) { folds[0].style.transform = `rotateY(${(1 - ease(p * 1.7)) * 172}deg)`; folds[2].style.transform = `rotateY(${-(1 - ease(p * 1.7 - .7)) * 176}deg)`; folds[0].style.zIndex = p < .3 ? 2 : 0; folds[2].style.zIndex = p < .72 ? 3 : 0; }
};

/* 4: something is in there */
const crate = $('.crate'), ape = $('.crate-ape'), lid = $('.crate-lid'); let up = 0, vel = 0, open = false;
const beast = () => {
  const p = seen(crate, .95, .75); open = p > .62 || (open && p > .4); crate.classList.toggle('is-restless', !open && p > .02);
  vel += ((open ? 1 : 0) - up) * .045; vel *= .80; up += vel;
};
const beastDraw = () => { ape.style.transform = `translateY(${(1 - up) * 105}%)`; lid.style.transform = `translate(${-up * 26}%,${-up * 190}px) rotate(${-up * 58}deg)`; lid.style.opacity = clamp(2.2 - up * 2.2); };

/* 5: the crate turns with the page, or with a hand */
const table = $('.turntable'), cube = $('.cube'); let spin = 0, goal = 0, hand = 0, hold = null;
table.addEventListener('pointerdown', e => { hold = e.clientX; table.setPointerCapture(e.pointerId); });
table.addEventListener('pointermove', e => { if (hold !== null) { hand += (e.clientX - hold) * .5; hold = e.clientX; } });
['pointerup', 'pointercancel'].forEach(n => table.addEventListener(n, () => { hold = null; }));

/* sign for it */
const box = $('.sign'), cv = $('canvas', box), cx = cv.getContext('2d'); let pen = null, ink = 0, timer;
const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (ink || !r.width) return; cv.width = r.width * d; cv.height = r.height * d; cx.scale(d, d); cx.lineCap = cx.lineJoin = 'round'; cx.strokeStyle = '#0c1f4d'; cx.lineWidth = 3.2; };
fit(); addEventListener('resize', fit);
const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
cv.addEventListener('pointerdown', e => { pen = at(e); cv.setPointerCapture(e.pointerId); box.classList.add('is-signed'); clearTimeout(timer); });
cv.addEventListener('pointermove', e => { if (!pen) return; const q = at(e); cx.beginPath(); cx.moveTo(...pen); cx.lineTo(...q); cx.stroke(); ink += Math.hypot(q[0] - pen[0], q[1] - pen[1]); pen = q; });
['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => { pen = null; if (ink > 60) timer = setTimeout(() => { if (!box.classList.contains('is-stamped')) { box.classList.add('is-stamped'); setTimeout(() => knock(80, .7), 180); } }, 900); else if (!ink) box.classList.remove('is-signed'); }));
$('.again').onclick = () => { history.replaceState(null, '', location.pathname); history.scrollRestoration = 'manual'; scrollTo({ top: 0, behavior: 'instant' }); location.reload(); };

P.loop(
  () => { if (!P.still) { if (near(crate)) beast(); goal = seen(table, 1, 1.25) * 150 - 40 + hand; spin += (goal - spin) * .12; } else spin = hand - 28; },
  () => { showNote(); if (near(reach)) pole(); if (near(sheet)) unfold(); if (!P.still && near(crate)) beastDraw(); if (near(table)) cube.style.transform = `rotateX(-9deg) rotateY(${-spin}deg)`; }
);
