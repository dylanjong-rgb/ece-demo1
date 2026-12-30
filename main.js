(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, clamp = v => Math.min(1, Math.max(0, v));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!still) root.classList.add('move');

  /* ---------- Hero photos: change by themselves until paused ---------- */
  const slides = $$('.film img'), dots = $$('.dot'), stop = $('.slides .pause');
  let slide = 0, shown = 0, paused = still;
  const turn = n => {
    n %= slides.length; shown = 0; if (n === slide) return;
    const old = slides[slide], next = slides[n]; slide = n;
    dots.forEach((d, i) => i === n ? d.setAttribute('aria-current', true) : d.removeAttribute('aria-current'));
    slides.forEach(s => { s.classList.toggle('was', s === old); s.classList.toggle('on', s === next); });
  };
  const setPause = v => { paused = v; stop.setAttribute('aria-pressed', v); stop.setAttribute('aria-label', v ? 'Play photos' : 'Pause photos'); };
  stop.onclick = () => setPause(!paused); setPause(paused);
  dots.forEach((d, i) => { d.onclick = () => turn(i); });
  $$('.hero-text > *').forEach((e, i) => e.style.setProperty('--i', i));
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));

  /* ---------- Sliders: programmes and staff ---------- */
  $$('[data-slider]').forEach(box => {
    const track = $('.track', box), keys = $$('[data-go]', box);
    const step = () => { const li = $$('li:not([hidden])', track); return li.length > 1 ? li[1].offsetLeft - li[0].offsetLeft : track.clientWidth; };
    const ends = () => { keys[0].disabled = track.scrollLeft < 4; keys[1].disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 4; };
    keys.forEach(k => { k.onclick = () => track.scrollBy({ left: k.dataset.go * step(), behavior: still ? 'auto' : 'smooth' }); });
    track.addEventListener('scroll', ends, { passive: true }); new ResizeObserver(ends).observe(track); track.ends = ends; ends();
    // a mouse can drag the row; touch already slides it
    let from = null, moved = false;
    track.addEventListener('pointerdown', e => { moved = false; if (e.pointerType === 'mouse' && e.button === 0) from = { x: e.clientX, left: track.scrollLeft }; });
    addEventListener('pointermove', e => {
      if (!from) return;
      const d = e.clientX - from.x;
      if (!moved && Math.abs(d) > 5) { moved = true; track.classList.add('dragging'); }
      if (moved) track.scrollLeft = from.left - d;
    });
    const drop = () => {
      if (!from) return;
      from = null; if (!moved) return;
      const x = track.scrollLeft; track.classList.remove('dragging'); const to = track.scrollLeft;
      if (to !== x && !still) { track.classList.add('dragging'); track.scrollLeft = x; track.scrollTo({ left: to, behavior: 'smooth' }); setTimeout(() => { if (!from) track.classList.remove('dragging'); }, 500); }
    };
    addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
    track.addEventListener('dragstart', e => e.preventDefault());
    track.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
  });

  /* ---------- Find your programme: filters the cards below ---------- */
  const form = $('#finder'), found = $('#found'), clear = $('#clear'), cards = $$('.programmes li');
  const filter = () => {
    const q = form.q.value.trim().toLowerCase(), level = form.level.value, words = q.split(/\s+/).filter(Boolean);
    let n = 0;
    cards.forEach(c => { const text = c.textContent.toLowerCase(), ok = (!level || c.dataset.level === level) && words.every(w => text.includes(w)); c.hidden = !ok; n += ok; });
    const on = !!(q || level); clear.hidden = !on;
    found.textContent = on ? (n ? `${n} programme${n > 1 ? 's' : ''} found` : 'No programme found. Try another word or level.') : '';
    const track = $('.programmes .track'); track.scrollLeft = 0; track.ends();
  };
  form.onsubmit = e => { e.preventDefault(); filter(); $('#programmes').scrollIntoView(); $('#programmes h2').focus({ preventScroll: true }); };
  clear.onclick = () => { form.reset(); filter(); $('#programmes h2').focus({ preventScroll: true }); };

  /* ---------- Figures: each digit rolls once when it comes into view ---------- */
  const rolls = $$('[data-roll]');
  rolls.forEach(e => {
    const text = e.textContent; if (still) return;
    e.innerHTML = `<span class="sr">${text}</span><span class="roll" aria-hidden="true">` + [...text].map(c => /\d/.test(c) ? `<span><i data-to="${10 + +c}">${Array.from({ length: 20 }, (_, i) => `<b>${i % 10}</b>`).join('')}</i></span>` : `<span>${c}</span>`).join('') + '</span>';
  });
  const roll = e => $$('i[data-to]', e).forEach((i, n) => { i.style.transition = `transform ${1.4 + n * .35}s cubic-bezier(.2,.75,.2,1)`; i.style.transform = `translateY(${-i.dataset.to}em)`; });

  /* ---------- Entrances ---------- */
  // lists rise item by item, the rest as one part
  $$('.dates ul, .cols').forEach(e => e.classList.add('rise'));
  $$('.programmes .head-row, .programmes .foot-row, .dates h2, .areas .head-row, .areas .mid, .stay .logos, .banner').forEach(e => e.classList.add('show'));
  $$('.mosaic, .rise').forEach(b => [...b.children].forEach((e, i) => e.style.setProperty('--i', i)));
  const seen = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; seen.unobserve(e.target); e.target.matches('[data-roll]') ? roll(e.target) : e.target.classList.add('in'); }), { rootMargin: '0px 0px -10% 0px' });
  [...$$('.show, .rise'), ...(still ? [] : rolls)].forEach(e => seen.observe(e));

  /* ---------- Areas of expertise: the top row moves left, the bottom row right ---------- */
  const areas = $('.areas'), hold = $('.areas .pause');
  const rows = $$('.row').map((row, i) => {
    const ul = $('ul', row), own = [...ul.children];
    // two more copies, so the row never shows an end. They are hidden from screen readers and the Tab key
    for (let k = 0; k < 2; k++) own.forEach(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', true); $('a', c).tabIndex = -1; ul.append(c); });
    ul.classList.add('rise'); [...ul.children].forEach((li, n) => li.style.setProperty('--i', n % own.length)); seen.observe(ul);
    return { ul, own, way: i ? 1 : -1, x: 0, push: 0, w: 0, card: 0 };
  });
  const size = () => rows.forEach(r => { r.card = r.own[0].offsetWidth; r.w = r.card * r.own.length; if (!r.x) r.x = r.way > 0 ? -r.w * .75 : -r.card * .3; });
  size(); addEventListener('resize', size);
  let rest = still, over = false;
  const setRest = v => { rest = v; hold.setAttribute('aria-pressed', v); hold.setAttribute('aria-label', v ? 'Move cards' : 'Pause moving cards'); };
  hold.onclick = () => setRest(!rest); setRest(rest);
  $$('.areas [data-go]').forEach(k => { k.onclick = () => rows.forEach(r => { r.push -= k.dataset.go * r.card; }); });
  const strip = $('.rows'); strip.addEventListener('pointerenter', e => { over = e.pointerType === 'mouse'; }); strip.addEventListener('pointerleave', () => { over = false; });
  // a card reached with the Tab key comes to the middle
  strip.addEventListener('focusin', e => { strip.scrollLeft = 0; rows.forEach(r => { r.ul.parentNode.scrollLeft = 0; const n = r.own.indexOf(e.target.closest('li')); if (n >= 0 && e.target.matches(':focus-visible')) { r.push = 0; r.x = innerWidth / 2 - r.card * (n + .5); if (r.x > 0) r.x = Math.min(r.x, r.card); } }); });

  /* ---------- Building blocks: parts follow the scroll into place, and go back on the way up ----------
     Logo pieces: the first one leads, then each slides in along a slope of the logo; colour pieces make a quarter turn.
     Rows of cards: the whole row slides in from the right as one. */
  // name: direction x, direction y, distance, turn
  const ABOUT = { big: [1, 1, 150, 0], little: [-1, 1, 130, 0], green: [-1, -1, 170, -90], blue: [1, 1, 190, 90], tint: [-1, 1, 170, -90], mint: [1, -1, 200, 90], orange: [1, 1, 240, 180] };
  const HEAD = { tint: [-1, 1, 170, 0], green: [1, -1, 170, -90], blue: [1, 1, 170, 90], orange: [1, 1, 230, 180] };
  const MEDIA = { blue: [1, -1, 130, 90], orange: [1, 1, 130, 180], mint: [-1, 1, 130, -90] };
  const build = (box, from, to, draw) => {
    let p = -1;
    return (dt, view) => {
      const r = box.getBoundingClientRect(); if (!r.height || r.top > view * 1.5 || (r.bottom < 0 && p === 1)) return;
      const a = from(view), goal = clamp((a - r.top) / (a - to(r, view)));
      if (p === goal) return;
      p = p < 0 ? goal : p + (goal - p) * (1 - Math.exp(-dt / 110)); if (Math.abs(goal - p) < .001) p = goal;
      draw(p);
    };
  };
  const pieces = (home, parts, box, scale) => {
    const list = Object.entries(parts).map(([name, b]) => [$('.' + name, home), ...b]);
    return build(box, v => v * .85, (r, v) => v * .5 - r.height / 2, p => {
      const c = scale();
      list.forEach(([e, x, y, far, turn], i) => {
        // t: how far this piece is. It presses in a few pixels at the end, then settles
        const t = clamp((p - (i && .16 + i * .06)) / .45), go = ((1 - t) ** 2 * far - (i ? 7 : 0) * Math.sin(Math.PI * clamp((t - .72) / .28))) * c;
        e.style.translate = `${(x * go).toFixed(1)}px ${(y * go).toFixed(1)}px`;
        e.style.rotate = `${(45 + turn * (1 - t) ** 2).toFixed(1)}deg`; e.style.opacity = clamp(t * 4);
      });
    });
  };
  const slideIn = track => build(track, v => v * .95, (r, v) => Math.min(v * .75, Math.max(v * .4, r.top - track.closest('section').getBoundingClientRect().top + 110)), p => { // done by the time a link has jumped here
    track.style.scrollSnapType = p < 1 ? 'none' : ''; // no snapping while the row still moves
    const x = `${((1 - p) ** 2 * track.clientWidth * .7).toFixed(1)}px`;
    [...track.children].forEach(e => { e.style.translate = x; e.style.opacity = clamp(p * 4); });
  });
  const collage = $('.collage'), wide = () => Math.max(.4, Math.min(innerWidth / 1440, 1.35));
  const builds = still ? [] : [
    pieces(collage, ABOUT, collage, () => collage.offsetWidth / 684), pieces($('.pieces'), HEAD, $('.message'), wide), pieces($('.sides'), MEDIA, $('.media-grid'), wide),
    slideIn($('.programmes .track')), slideIn($('.team .track')),
  ];

  /* ---------- Page background: gradient at Programmes, white at the next section ---------- */
  const glow = document.createElement('div'); glow.className = 'glow'; if (!still) document.body.append(glow);
  const programmes = $('#programmes');
  const hero = $('.hero'), upLink = $('.up-link');
  let before = performance.now();
  function frame(now) {
    const dt = Math.min(now - before, 50), view = innerHeight; before = now;
    if (!paused && scrollY < view && (shown += dt) > 6000) { turn(slide + 1); if (!slide && !stop.offsetParent) setPause(true); } // phones have no pause button, so the photos go round once and stop
    const b = areas.getBoundingClientRect();
    if (b.top < view && b.bottom > 0) {
      const focus = strip.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
      rows.forEach(r => {
        const go = r.push * (still ? 1 : 1 - Math.exp(-dt / 160)); r.push -= go; r.x += go;
        if (!rest && !over && !focus) r.x += r.way * dt * .028;
        if (!focus) { if (r.x <= -r.w) r.x += r.w; if (r.x > 0) r.x -= r.w; }
        r.ul.style.transform = `translateX(${r.x.toFixed(2)}px)`;
      });
    }
    if (!still) { const o = clamp((programmes.getBoundingClientRect().bottom / view - .3) / .45); glow.style.opacity = o; }
    builds.forEach(b => b(dt, view));
    upLink.classList.toggle('on', scrollY > view);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- Version A / B: the same sections in another order. B is the default, ?v=a opens version A ---------- */
  const ORDER = { a: ['programmes', 'dates', 'about', 'expertise'], b: ['about', 'programmes', 'expertise', 'dates'] };
  const setVersion = v => {
    root.dataset.v = v;
    ORDER[v].forEach(id => $('#people').before($('#' + id)));
    $$('[data-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.set === v));
    if (!still) rolls.forEach(e => { $$('i[data-to]', e).forEach(i => { i.style.transition = i.style.transform = ''; }); seen.observe(e); });
    size();
  };
  $$('[data-set]').forEach(b => { b.onclick = () => {
    if (b.dataset.set === root.dataset.v) return;
    const url = new URL(location); url.searchParams.set('v', b.dataset.set); url.hash = ''; history.replaceState(null, '', url);
    closeMenu(); setVersion(b.dataset.set); scrollTo({ top: 0, behavior: 'instant' });
  }; });
  if (new URLSearchParams(location.search).get('v') === 'a') setVersion('a');

  /* ---------- Subscribe pop-up ---------- */
  const popup = $('#popup'), sub = $('form', popup), done = $('#popDone');
  $('#subscribe').onclick = () => { sub.hidden = false; done.hidden = true; sub.reset(); popup.showModal(); };
  $('.x', popup).onclick = () => popup.close(); popup.onclick = e => { if (e.target === popup) popup.close(); };
  sub.onsubmit = e => { e.preventDefault(); sub.hidden = true; done.hidden = false; };
})();
