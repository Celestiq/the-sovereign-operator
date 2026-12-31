/* The parts every portfolio page needs. No look, no brand. See references/build.md. */
window.Portfolio = (() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/* contact */
const who = window.PITCH || {};
if (who.name) $$('[data-name]').forEach(e => e.textContent = who.name);
if (who.hello) $$('[data-hello]').forEach(e => Object.assign(e, { href: who.hello, target: '_blank', rel: 'noopener' }));
if (who.email) $$('[data-mail]').forEach(e => { e.textContent = who.email; e.href = 'mailto:' + who.email + '?subject=' + encodeURIComponent(document.title); });

/* films */
const films = [], tell = (n, f) => document.dispatchEvent(new CustomEvent(n, { detail: f }));
$$('.film[data-src]').forEach(f => {
  const { src, poster, title, len } = f.dataset, v = el('video', { preload: 'none', playsInline: true, poster, src }), b = el('button', { className: 'film-play', textContent: 'Play film' });
  v.setAttribute('aria-label', title); b.setAttribute('aria-label', `Play ${title}${len ? `, ${len} seconds` : ''}`);
  f.append(v, b); films.push(v);
  const go = () => { f.classList.add('is-on'); v.controls = true; v.play().catch(() => {}); };
  b.onclick = go; v.addEventListener('click', () => { if (!f.classList.contains('is-on')) go(); });
  v.onplay = () => { films.forEach(o => o !== v && o.pause()); tell('film:play', f); };
  v.onpause = () => tell('film:pause', f);
  v.onended = () => { f.classList.remove('is-on'); v.controls = false; b.textContent = 'Play again'; v.load(); };
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); }).observe(f);
});

/* dialogs */
const dialog = (id, label, ...top) => {
  const x = el('button', { className: 'dlg-x', textContent: '×' }), d = el('dialog', { id }, el('form', { method: 'dialog', className: 'dlg-bar' }, ...top, x));
  x.setAttribute('aria-label', 'Close'); d.setAttribute('aria-label', label); d.addEventListener('click', e => { if (e.target === d) d.close(); }); document.body.append(d); return d;
};
const sizesBar = el('div', { className: 'dlg-sizes' }), adImg = el('img', { alt: '' }), adDlg = dialog('pf-ad', 'Ad, full size', sizesBar); adDlg.append(adImg);
$$('.ads[data-sizes]').forEach(a => {
  const list = a.dataset.sizes.split(',').map(s => { const i = s.indexOf(':'); return [s.slice(0, i).trim(), s.slice(i + 1).trim()]; });
  const show = k => { adImg.src = list[k][1]; adImg.alt = a.dataset.alt || a.dataset.title;
    sizesBar.replaceChildren(...list.map(([n], i) => { const b = el('button', { type: 'button', textContent: n, onclick: () => show(i) }); b.setAttribute('aria-pressed', i === k); return b; })); if (!adDlg.open) adDlg.showModal(); };
  list.forEach(([n, src], k) => { const b = el('button', { onclick: () => show(k) }, el('img', { src, loading: 'lazy', alt: k ? '' : a.dataset.alt || '' })); b.setAttribute('aria-label', `${a.dataset.title}, ${n}. Enlarge.`); a.append(b); });
});

/* pieces: the index, and "has it been seen" */
const pieces = $$('[data-piece]').map(e => ({ el: e, id: e.dataset.piece, title: e.dataset.title, kind: e.dataset.kind, thumb: e.dataset.thumb, mark: $('[data-mark]', e) || $('h2', e) || e }));
const all = dialog('pf-all', 'All pieces', el('h2', { textContent: document.body.dataset.allTitle || 'Everything' }));
all.append(el('ul', {}, ...pieces.map(p => el('li', {}, el('a', { href: '#' + p.id, onclick: () => all.close() }, el('img', { src: p.thumb, alt: '', loading: 'lazy' }), p.title, el('small', { textContent: p.kind }))))));
$$('[data-all]').forEach(b => b.addEventListener('click', () => all.showModal()));
const reached = new Set(), waiting = new Map(), fns = [];
const check = now => pieces.forEach((p, i) => {
  if (reached.has(p.id)) return; const r = p.mark.getBoundingClientRect(), vh = document.documentElement.clientHeight;
  const s = p.el.getBoundingClientRect(), seen = (r.bottom > 0 && r.top < vh * .86) || (s.top < vh * .5 && s.bottom > vh * .5); // heading on screen, or the visitor landed further down the section
  if (!seen || p.hold?.()) return waiting.delete(p.id);
  if (!waiting.has(p.id)) waiting.set(p.id, now); else if (now - waiting.get(p.id) > 280) { reached.add(p.id); fns.forEach(f => f(p, i, reached.size)); }
});

/* steady 60 steps a second on any screen */
const loops = []; let last = 0, owed = 0;
const tick = now => { check(now); owed = Math.min(5, owed + (now - last) / 16.67); last = now; const n = Math.floor(owed + .05); owed -= n; loops.forEach(l => { for (let i = 0; i < n; i++) l.step?.(); l.draw?.(n, now); }); requestAnimationFrame(tick); };
requestAnimationFrame(tick);
return { still, pieces, reached,
  onReach: f => fns.push(f),                                   // f(piece, index, howManyReached)
  hold: (id, f) => { const p = pieces.find(q => q.id === id); if (p) p.hold = f; }, // while f() is true the piece does not count yet, e.g. doors still shut
  missed: () => pieces.filter(p => !reached.has(p.id)),
  reset: () => { reached.clear(); waiting.clear(); },
  loop: (step, draw) => loops.push({ step, draw }),            // draw(stepsThisFrame, now)
  progress: (e, from = 1, to = 0) => { const r = e.getBoundingClientRect(), vh = document.documentElement.clientHeight; return Math.min(1, Math.max(0, (vh * from - r.top) / (vh * (from - to)))); } // 0 when e's top is at `from` of the screen, 1 at `to`
};
})();
