/* Header and menu, shared by index.html and sitemap.html */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // the Chinese pages give their own words (build/i18n.py)
  const say = (t, v) => ((window.WORDS || {})[t] || t).replace('{}', v);
  const wide = matchMedia('(min-width: 1181px)'), burger = $('.burger'), items = $$('.item'), head = $('#head');
  let y0 = scrollY;
  function header() {
    if (head.classList.contains('open')) return;
    const y = scrollY, past = y > (head.classList.contains('bar') ? 2 : 170); // from the first scroll on: down hides it, up brings it back
    if (past !== head.classList.contains('bar')) { head.classList.toggle('bar', past); head.classList.remove('ready', 'up'); requestAnimationFrame(() => requestAnimationFrame(() => head.classList.add('ready'))); }
    if (Math.abs(y - y0) > 6) { head.classList.toggle('up', y < y0); if (wide.matches) show(null); y0 = y; }
  }
  const show = it => items.forEach(e => { const on = e === it; e.classList.toggle('on', on); $('.top', e).setAttribute('aria-expanded', on); });
  const menu = open => { head.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); $('span', burger).textContent = say(open ? 'Close' : 'Menu'); $('#main').inert = open; document.body.style.overflow = open ? 'hidden' : ''; if (!open) show(null); };
  burger.onclick = () => menu(!head.classList.contains('open'));
  let wait;
  items.forEach(it => {
    let byMouse = 0;
    it.addEventListener('pointerenter', e => { if (wide.matches && e.pointerType === 'mouse') { clearTimeout(wait); wait = setTimeout(() => { show(it); byMouse = Date.now(); }, 90); } });
    $('.top', it).onclick = () => { clearTimeout(wait); if (it.classList.contains('on') && Date.now() - byMouse < 500) return; show(it.classList.contains('on') ? null : it); };
  });
  head.addEventListener('pointerleave', () => { clearTimeout(wait); if (wide.matches) wait = setTimeout(() => show(null), 180); });
  head.addEventListener('focusout', e => { if (wide.matches && e.relatedTarget && !head.contains(e.relatedTarget)) show(null); });
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const on = items.find(i => i.classList.contains('on')); if (head.classList.contains('open')) { menu(false); burger.focus(); } else if (on) { show(null); if (on.contains(document.activeElement)) $('.top', on).focus(); } });
  $$('.menu a').forEach(a => a.addEventListener('click', () => menu(false)));
  wide.addEventListener('change', () => menu(false));
  addEventListener('scroll', header, { passive: true }); header();
  window.closeMenu = () => menu(false);
})();
