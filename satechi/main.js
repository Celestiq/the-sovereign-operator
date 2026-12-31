(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], P = window.Portfolio, still = P.still, root = document.documentElement;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), part = (x, a, b) => clamp((x - a) / (b - a)), ease = x => x * x * (3 - 2 * x);
const touch = matchMedia('(hover:none)').matches;

/* ---- the laptop color, which the whole page follows ---- */
const C = [
  { id: 'citrus', n: 'Citrus', k: 'c', c: '#CBD48C', l: '#E6EDC3', s: '#98A85A' },
  { id: 'blush',  n: 'Blush',  k: 'b', c: '#F0C1B8', l: '#FBE7E3', s: '#C98884' },
  { id: 'indigo', n: 'Indigo', k: 'i', c: '#516183', l: '#8496B8', s: '#2F3E60' },
  { id: 'silver', n: 'Silver', k: 's', c: '#D5D6D1', l: '#F4F4F2', s: '#96999C' }];
let now = C[0], picked = false;
const say = $('.say'), hub = $('.hubseq'), bagFilm = $('#bag video'), bagPiece = P.pieces.find(p => p.id === 'bag');
const url = (t, c) => t.replace('%', c.k);
const paint = c => {
  now = c; root.dataset.c = c.id; $('meta[name=theme-color]').content = c.c;
  $$('[data-tint]').forEach(e => { e.src = url(e.dataset.tint, c); });
  hub.style.backgroundImage = `url(img/hub_${c.k}.webp)`;
  if (!$('#bag .film').classList.contains('is-on')) bagFilm.poster = `img/poster_bag_${c.k}.webp`;
  const th = $('#pf-all a[href="#bag"] img'); if (th) th.src = `img/poster_bag_${c.k}.webp`;
  $('.answer').textContent = c.n + '.';
  $$('[data-pick]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pick === c.id && (picked || !b.closest('.lids'))));
  if (picked) say.textContent = `${c.n}. Good news, the hub comes in ${c.n.toLowerCase()} too. Keep scrolling.`;
};
const load = c => Promise.all([`img/lap_${c.k}.webp`, `img/hub_${c.k}.webp`, `img/bag_${c.k}.webp`].map(s => { const i = new Image(); i.src = s; return i.decode().catch(() => {}); }));
const choose = async (c, b) => {
  const r = b.getBoundingClientRect(); picked = true;
  if (c === now) return paint(c);
  await Promise.race([load(c), new Promise(f => setTimeout(f, 350))]); // never keep the visitor waiting for a picture
  root.style.setProperty('--fx', r.left + r.width / 2 + 'px'); root.style.setProperty('--fy', r.top + r.height / 2 + 'px');
  if (document.startViewTransition && !still) document.startViewTransition(() => paint(c)); else paint(c);
};
const button = (c, inside) => { const b = document.createElement('button'); b.dataset.pick = c.id; for (const k of ['c', 'l', 's']) b.style.setProperty('--' + k, c[k]); b.innerHTML = inside; b.onclick = () => choose(c, b); return b; };
$$('.dots').forEach(d => C.forEach(c => { const b = button(c, ''); b.setAttribute('aria-label', c.n); d.append(b); }));
C.forEach(c => $('.lids').append(button(c, `<span class="lid"></span><span>${c.n}</span>`)));
paint(C[0]);

/* ---- nav: out of the way going down, back when you scroll up ---- */
const nav = $('.nav'); let lastY = scrollY, playing = false;
document.addEventListener('film:play', () => { playing = true; nav.classList.add('is-up'); });
document.addEventListener('film:pause', () => { playing = false; });
nav.addEventListener('focusin', () => nav.classList.remove('is-up'));
addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - lastY) < 6) return; nav.classList.toggle('is-up', playing || (y > lastY && y > 120)); lastY = y; }, { passive: true });

/* ---- the detective: torch and cat ---- */
const night = $('.night'), art = $('.night .art'), lit = $('.lit'), hint = $('.hint'), cat = $('.catspot'), T = { x: .18, y: .8, tx: .18, ty: .8 }; let found = false, held = 0;
const aim = e => { const r = art.getBoundingClientRect(); T.tx = (e.clientX - r.left) / r.width; T.ty = (e.clientY - r.top) / r.height; held = performance.now(); };
night.addEventListener('pointermove', aim); night.addEventListener('pointerdown', aim);
const torch = () => {
  const r = art.getBoundingClientRect(), vh = root.clientHeight; if (r.bottom < 0 || r.top > vh) return;
  if (!held || (touch && performance.now() - held > 2500)) { // nobody is holding the torch: it sweeps the street as you scroll
    const q = clamp((vh - r.top) / (vh + r.height)); T.tx = .30 + .42 * q; T.ty = .62 - .16 * Math.sin(q * 7);
  }
  T.x += (T.tx - T.x) * .16; T.y += (T.ty - T.y) * .16;
  lit.style.setProperty('--x', T.x * 100 + '%'); lit.style.setProperty('--y', T.y * 100 + '%'); const R = Math.max(96, r.width * .1); lit.style.setProperty('--r', R + 'px');
  const c = cat.getBoundingClientRect(), dx = r.left + T.x * r.width - c.left, dy = r.top + T.y * r.height - c.top;
  if (!found && held && Math.hypot(dx, dy) < R * .7) { found = true; hint.textContent = 'You found the cat. Case closed.'; }
};
if (touch) hint.textContent = "There's one in this street. Drag the light to find it.";

/* ---- the poster: take a tab, leave it behind, get told ---- */
const strip = $('.strip'), ping = $('.ping'), posterRoom = $('#poster'); let left = false, told = false, pingT;
for (let i = 0; i < 6; i++) { const b = document.createElement('button'); b.className = 'tab'; b.innerHTML = '<span>satechi.com</span>'; b.setAttribute('aria-label', 'Tear off a tab'); b.onclick = () => { b.classList.add('is-torn'); b.tabIndex = -1; left = true; $('.tabs p').textContent = 'Taken. Don’t leave it behind.'; }; strip.append(b); }
const hush = () => { ping.classList.remove('is-in'); clearTimeout(pingT); };
const tell = () => {
  const s = document.createElement('span'), b = document.createElement('button'); s.textContent = 'You left your tab behind.'; b.className = 'pill'; b.textContent = 'Go back';
  b.onclick = () => { hush(); posterRoom.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); $('.tabs p').textContent = 'That’s how the cover works.'; };
  ping.replaceChildren(s, b); ping.classList.add('is-in'); nav.classList.add('is-up'); pingT = setTimeout(hush, 6000);
};
document.addEventListener('film:play', hush);

/* ---- bag, desk day, ending ---- */
const bag = $('.bag'), shelf = $('.shelf'), jungle = $('.jungle'), set = $('.set'), lap = $('.set .lap'), clock = $('.clock');
const end = $('.end'), stage = $('.stage'), wrap = $('.lapwrap'); let frame = 0, clicked = false, hubT;
const slide = on => { if (on === clicked) return; clicked = on; clearInterval(hubT); if (still) { frame = 6; return hubDraw(); } hubT = setInterval(() => { frame += on ? 1 : -1; if (frame <= 0 || frame >= 6) { frame = clamp(frame, 0, 6); clearInterval(hubT); } hubDraw(); }, 45); };
const hubDraw = () => { hub.style.backgroundPosition = `${frame / 6 * 100}% 0`; };
const draw = () => {
  const vh = root.clientHeight, vw = root.clientWidth;
  torch();
  if (left && !told && posterRoom.getBoundingClientRect().bottom < vh * .25) { told = true; if (!playing) tell(); }
  // bag
  let r = shelf.getBoundingClientRect();
  if (!still && r.bottom > -50 && r.top < vh + 50) { const q = ease(part((vh - r.bottom) / vh, .12, .72)), go = r.right + 40; bag.style.transform = `translateX(${-q * go}px) rotate(${-Math.sin(q * Math.PI) * 5}deg)`; }
  // one day on the desk
  r = set.getBoundingClientRect();
  if (r.bottom > -300 && r.top < vh + 900) {
    const q = still ? .5 : part((vh - r.top) / vh, .1, 1.0), up = ease(part(q, .05, .4)), down = ease(part(q, .66, .95));
    jungle.style.setProperty('--sun', up - down); jungle.style.setProperty('--n', (.5 * (1 - part(q, .04, .3)) + .5 * part(q, .78, .98)).toFixed(3)); jungle.style.setProperty('--warm', Math.max(1 - part(q, .15, .42), part(q, .6, .78)).toFixed(3));
    const inn = part(q, .1, .3), out = part(q, .68, .92), on = q > .33 && q < .66, m = 1 - (1 - inn) ** 2, o = out * out;
    set.classList.toggle('is-on', on);
    lap.style.transform = `translate(${-190 * (1 - m) - 190 * o}%,${-130 * (1 - m) * (1 - m * .3) - 150 * o}%) rotate(${-14 * (1 - m) - 10 * o}deg)`; lap.style.opacity = on ? 0 : q <= .1 || q >= .92 ? 0 : 1;
    const min = Math.round((340 + q * 860) / 5) * 5, h = Math.floor(min / 60); clock.textContent = `${(h + 11) % 12 + 1}:${String(min % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
  }
  // the page shrinks onto the laptop
  r = end.getBoundingClientRect();
  if (r.top < vh && r.bottom > 0) {
    const q = still ? 1 : clamp(-r.top / (r.height - vh)), z = ease(part(q, .06, .72)), W = wrap.offsetWidth, sw = W * .4655, sh = W * .7083 * .412, s0 = Math.max(vw / sw, vh / sh) * 1.03;
    const s = Math.exp(Math.log(s0) * (1 - z)), cy = wrap.offsetTop + W * .7083 * .38; // 38% down the picture is the middle of the screen
    wrap.style.transform = `translateY(${(vh / 2 - cy) * (1 - z)}px) scale(${s})`;
    wrap.style.setProperty('--ts', Math.min(1, vw * .84 / (sw * s * .5)).toFixed(3)); // keep the question whole on tall screens
    stage.classList.toggle('is-out', q > .7); if (q > .84) slide(true); else if (q < .74) slide(false);
  }
};
P.loop(null, draw);
document.fonts?.ready.then(draw);
})();
