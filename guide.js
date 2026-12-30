/* Only for design-system.html */
(() => {
  const $ = s => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const views = $$('.view'), links = $$('.choose a'), menu = $('#typeMenu');
  function show(id) {
    const now = views.find(v => v.id === id) || views[0];
    views.forEach(v => { v.hidden = v !== now; });
    links.forEach(a => { if (a.hash === '#' + now.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    menu.value = now.id;
    // a live page loads when its view opens: a hidden page would measure itself wrong
    $$('iframe[data-src]', now).forEach(f => {
      f.onload = () => {
        const { at, click } = f.dataset, w = f.contentWindow;
        if (at) w.scrollTo({ top: w.document.querySelector(at).getBoundingClientRect().top + w.scrollY - 24, behavior: 'instant' });
        if (click) w.document.querySelector(click).click();
      };
      f.src = f.dataset.src; f.removeAttribute('data-src');
    });
  }
  function go(id) {
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    show(id);
    const top = $('.browse').getBoundingClientRect().top;
    if (top < 0) scrollTo({ top: scrollY + top, behavior: 'instant' });
  }
  $$('.choose a, .go').forEach(a => { a.onclick = e => { e.preventDefault(); go(a.hash.slice(1)); }; });
  menu.onchange = () => go(menu.value);
  addEventListener('popstate', () => show(location.hash.slice(1)));

  const fit = new ResizeObserver(es => es.forEach(e => e.target.style.setProperty('--z', e.contentRect.width / (e.target.classList.contains('phone') ? 390 : 1440))));
  $$('.frame').forEach(f => fit.observe(f));
  // samples can be pressed, but do not leave this page
  $$('.demo').forEach(d => { d.addEventListener('click', e => { if (e.target.closest('a')) e.preventDefault(); }); d.addEventListener('submit', e => e.preventDefault()); });
  $$('.demo [data-slider]').forEach(box => $$('[data-go]', box).forEach(k => { k.onclick = () => $$('.track', box)[0].scrollBy({ left: k.dataset.go * 260, behavior: 'smooth' }); }));
  $$('.demo button.or').forEach(b => { b.onclick = () => b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') === 'false'); });
  show(location.hash.slice(1));
})();
