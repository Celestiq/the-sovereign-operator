(() => {
'use strict';
const P = window.Portfolio, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const vh = () => document.documentElement.clientHeight;
const stops = $$('[data-stop]'), last = stops.length - 1;   // 0 opening, 1 to 5 the pieces, 6 the end
const right = $('.is-right'), left = $('.is-left'), blade = $('img', right), heroBlades = $('.blades'), shift = $('.shift'), phone = matchMedia('(max-width:820px)');
let at = 0, since = 0, level = 0, playing = false, ended = false, pulls = 0, felt = 0;

/* gears in the bar */
const gears = P.pieces.map((p, i) => { const a = document.createElement('a'); a.href = '#' + p.id; a.textContent = i + 1; a.setAttribute('aria-label', `Gear ${i + 1}: ${p.title}`); $('.gears').append(a); return a; });
gears.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); go(i + 1); }));

/* one pull: green, a click, and you are there */
const click = new Audio('img/click.m4a'); click.preload = 'auto'; click.volume = .35;
function go(n) {
  n = Math.max(0, Math.min(last, n));
  if (!P.still) { $('b', shift).textContent = n > 0 && n < last ? n : ''; shift.classList.remove('is-on'); void shift.offsetWidth; shift.classList.add('is-on'); }
  const y = n ? stops[n].getBoundingClientRect().top + scrollY + (n === last ? 0 : 1) : 0;
  scrollTo({ top: y, behavior: 'instant' });
  const h = $('h1,h2', stops[n]); h.tabIndex = -1; h.style.outline = 'none'; h.focus({ preventScroll: true });
}
shift.addEventListener('animationend', () => shift.classList.remove('is-on'));
function pull(d) { pulls++; click.currentTime = 0; click.play().catch(() => {}); go(at + d); }
right.onclick = () => { if (at === last) { pull(1 - at); pulls = 0; } else pull(1); }; left.onclick = () => pull(-1);
$$('[data-up]').forEach(b => b.onclick = () => pull(1));

/* films: no buzzing while one plays; when it ends, it is time */
document.addEventListener('film:play', () => { playing = true; ended = false; });
document.addEventListener('film:pause', () => playing = false);
$$('.film video').forEach(v => v.addEventListener('ended', () => { playing = false; ended = true; since = performance.now(); }));

/* how close are we to the change? 0 to 1, from how far you have read, or from how long you have looked */
const ramp = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
function need(now) {
  if (playing || at === last) return 0;
  const s = stops[at], bottom = s.getBoundingClientRect().bottom, H = vh(), t = (now - since) / 1000;
  const read = ramp(H * 1.02 - bottom, 0, H * .3), film = $('.film', s);
  const looked = at === 0 ? ramp(t, 2.5, 5) : film ? (ended ? ramp(t, .3, 2.3) : 0) : ramp(t, 6, 9);
  return Math.max(read, looked);
}
let fullFor = 0;
P.loop(null, (n, now) => {
  let i = 0; stops.forEach((s, k) => { if (s.getBoundingClientRect().top <= vh() * .45) i = k; });
  if (i !== at) { at = i; since = now; ended = false; fullFor = 0; felt = 0; arrive(i); }
  if (!since) since = now;
  const want = need(now); level += (want - level) * Math.min(1, n * .12);
  if (level > .97) fullFor += n; else if (level < .5) fullFor = 0;
  right.classList.toggle('is-now', level > .9 && at !== last);
  // builds, holds for two seconds, then a short reminder every four
  const on = !P.still && level > .03 && (fullFor < 120 || fullFor % 240 < 26), a = on ? level * level : 0, r = () => (Math.random() * 2 - 1) * a;
  const s = on ? `translate(${(r() * 3.2).toFixed(2)}px,${(r() * 2).toFixed(2)}px) rotate(${(r() * .7).toFixed(2)}deg)` : 'none';
  if (blade.style.transform !== s) blade.style.transform = s;
  if (at === 0) { const h = on ? `translate(${(r() * 2.4).toFixed(2)}px,${(r() * 1.6).toFixed(2)}px)` : 'none'; if (heroBlades.style.transform !== h) heroBlades.style.transform = h; }
  // phones that can: the real thing
  const step = level > .9 ? 3 : level > .6 ? 2 : level > .3 ? 1 : 0;
  if (step > felt) { felt = step; if (!P.still && navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate([0, 18, [25, 40, 25], [45, 30, 45, 30, 90]][step]); }
  rod();
});

const call = $('.phone');
function arrive(i) {
  gears.forEach((g, k) => k === i - 1 ? g.setAttribute('aria-current', 'true') : g.removeAttribute('aria-current'));
  left.disabled = i === 0; $('span', right).textContent = i === last ? 'Again' : 'Next'; right.setAttribute('aria-label', i === last ? 'Right paddle: go again from first' : 'Right paddle: next piece');
  if (stops[i].id === 'the-call' && !P.still) { call.classList.remove('is-ringing'); void call.offsetWidth; setTimeout(() => call.classList.add('is-ringing'), 450); }
  if (i === last) $('.tally').textContent = pulls > 1 ? `You shifted ${pulls} times and never looked at a rev counter.` : 'That was all five. Pull the right paddle for another lap.';
}
call.addEventListener('animationend', () => call.classList.remove('is-ringing'));
arrive(0);

/* the rod comes apart as it crosses the screen, and closes again on the way out */
const N = 28, cv = $('.apart canvas'), cx = cv.getContext('2d'), pics = []; let drawn = -1;
new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); for (let i = 0; i < N; i++) { const m = new Image(); m.onload = () => { m.ok = true; drawn = -1; }; m.src = `img/rod_${String(i).padStart(2, '0')}.webp`; pics.push(m); } } }, { rootMargin: '900px' }).observe(cv);
function rod() {
  const r = cv.getBoundingClientRect(), H = vh(); if (r.bottom < -50 || r.top > H + 50 || !pics.length) return;
  const c = (r.top + r.height / 2) / H, t = P.still ? 1 : c > .5 ? 1 - ramp(c, .6, .92) : ramp(c, .1, .3), f = Math.round(t * (N - 1));
  if (f === drawn || !pics[f].ok) return; drawn = f; cx.drawImage(pics[f], 0, 0, cv.width, cv.height);
}
})();
