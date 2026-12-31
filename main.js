(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // the Chinese pages give their own words (build/i18n.py)
  const say = (t, v) => ((window.WORDS || {})[t] || t).replace('{}', v);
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
  const setPause = v => { paused = v; stop.setAttribute('aria-pressed', v); stop.setAttribute('aria-label', say(v ? 'Play photos' : 'Pause photos')); };
  stop.onclick = () => setPause(!paused); setPause(paused);
  dots.forEach((d, i) => { d.onclick = () => turn(i); });
  $$('.hero-text > *').forEach((e, i) => e.style.setProperty('--i', i));
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('ready')));

  /* ---------- Sliders: programmes and staff ---------- */
  $$('[data-slider]').forEach(box => {
    const track = $('.track', box), keys = $$('[data-go]', box);
    const step = () => { const li = $$('li', track); return li.length > 1 ? li[1].offsetLeft - li[0].offsetLeft : track.clientWidth; };
    const ends = () => { keys[0].disabled = track.scrollLeft < 4; keys[1].disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 4; };
    keys.forEach(k => { k.onclick = () => track.scrollBy({ left: k.dataset.go * step(), behavior: still ? 'auto' : 'smooth' }); });
    track.addEventListener('scroll', ends, { passive: true }); new ResizeObserver(ends).observe(track); ends();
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

  /* ---------- Find your programme: same behaviour as the Faculty's search. The list is read from the cards in Programmes ---------- */
  const q = $('#q'), list = $('#suggest'), found = $('#found'), levels = $$('.level'), choose = $('#filter'), who = $('#who');
  const all = $$('.programmes li').map(li => ({ name: $('b', li).textContent, en: li.dataset.en || '', level: li.dataset.level, who: li.dataset.for.split(' '), href: $('a', li).href }));
  const state = { region: 'all', level: '', q: '' };
  const open = p => state.region === 'all' || p.who.includes(state.region);
  const match = text => { const words = text.toLowerCase().split(/\s+/).filter(Boolean); return all.filter(p => open(p) && words.every(w => `${p.name} ${say(p.level)} ${p.en} ${p.level}`.toLowerCase().includes(w))); };
  const node = (tag, text = '') => { const e = document.createElement(tag); e.textContent = text; return e; };
  const many = n => n ? say(n === 1 ? '{} programme' : '{} programmes', n) : say('No programmes');
  function paint() {
    $$('[data-region]').forEach(b => b.setAttribute('aria-pressed', b.dataset.region === state.region));
    $('span', choose).textContent = say({ all: 'Filter', local: 'Local student', non: 'Non-local student' }[state.region]); choose.classList.toggle('set', state.region !== 'all');
    levels.forEach(b => { $('.count', b).textContent = many(all.filter(p => p.level === b.dataset.level && open(p)).length); b.setAttribute('aria-expanded', !state.q && state.level === b.dataset.level); });
    found.hidden = !state.q && !state.level;
    if (found.hidden) return;
    const hits = state.q ? match(state.q) : all.filter(p => p.level === state.level && open(p));
    const clear = node('button', say('Close list')); clear.onclick = () => { const b = levels.find(e => e.dataset.level === state.level); state.q = state.level = q.value = ''; paint(); (!b ? q : b.offsetParent ? b : more).focus({ preventScroll: true }); };
    $('#count').replaceChildren(many(hits.length) + say({ all: '', local: ' for local students', non: ' for non-local students' }[state.region]) + (state.q ? say(' found for “{}”', state.q) : say(' at {} level', say(state.level))), clear);
    $('#results').replaceChildren(...hits.map((p, i) => { const li = node('li'), a = node('a', p.name); a.href = p.href; li.append(a); li.style.setProperty('--n', i); return li; }));
    found.classList.remove('fresh'); void found.offsetWidth; found.classList.add('fresh');
    const top = found.getBoundingClientRect().top; // a list that opens low on the screen moves up into view
    if (top > innerHeight * .7) scrollBy({ top: top - innerHeight * .3, behavior: still ? 'instant' : 'smooth' });
  }
  const more = $('button.or'); more.onclick = () => more.setAttribute('aria-expanded', more.getAttribute('aria-expanded') === 'false'); // phones: the three levels open and close
  const ask = v => { who.hidden = !v; choose.setAttribute('aria-expanded', v); };
  choose.onclick = () => ask(who.hidden);
  $$('[data-region]').forEach(b => { b.onclick = () => { state.region = b.dataset.region; paint(); ask(false); choose.focus({ preventScroll: true }); }; });
  addEventListener('pointerdown', e => { if (!who.hidden && !e.target.closest('#who, #filter')) ask(false); });
  $('#finder').addEventListener('focusout', e => { if (!who.hidden && e.relatedTarget && !e.relatedTarget.closest('#who, #filter')) ask(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !who.hidden) { ask(false); choose.focus(); } });
  levels.forEach(b => { b.onclick = () => { state.level = !state.q && state.level === b.dataset.level ? '' : b.dataset.level; state.q = q.value = ''; paint(); }; });
  let pick = -1;
  const shut = () => { list.hidden = true; pick = -1; q.setAttribute('aria-expanded', false); q.removeAttribute('aria-activedescendant'); };
  const search = text => { shut(); q.value = state.q = text.trim(); state.level = ''; paint(); };
  q.oninput = () => {
    const hits = q.value.trim().length > 1 ? match(q.value).slice(0, 6) : [];
    shut(); if (!hits.length) return;
    list.replaceChildren(...hits.map((p, i) => { const li = node('li', p.name); li.id = 's' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', false); li.onpointerdown = e => { e.preventDefault(); search(p.name); }; return li; }));
    list.hidden = false; q.setAttribute('aria-expanded', true);
  };
  q.onblur = shut;
  q.onkeydown = e => {
    const rows = [...list.children];
    if (e.key === 'Escape') return shut();
    if (list.hidden || !/^Arrow(Up|Down)$/.test(e.key)) return;
    e.preventDefault(); pick = (pick + (e.key === 'ArrowDown' ? 1 : pick < 0 ? 0 : -1) + rows.length) % rows.length;
    rows.forEach((li, i) => li.setAttribute('aria-selected', i === pick)); q.setAttribute('aria-activedescendant', 's' + pick); rows[pick].scrollIntoView({ block: 'nearest' });
  };
  $('#finder').onsubmit = e => { e.preventDefault(); search(pick > -1 && !list.hidden ? list.children[pick].textContent : q.value); };
  paint();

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
  $$('.programmes .head-row, .dates h2, .areas .head-row, .areas .mid, .stay .logos, .banner').forEach(e => e.classList.add('show'));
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
  const setRest = v => { rest = v; hold.setAttribute('aria-pressed', v); hold.setAttribute('aria-label', say(v ? 'Move cards' : 'Pause moving cards')); };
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
  const slideIn = track => build(track, v => v * .95, (r, v) => Math.min(v * .75, Math.max(v * .4, r.top - track.closest('section').getBoundingClientRect().top + 172)), p => { // done by the time a link has jumped here
    track.style.scrollSnapType = p < 1 ? 'none' : ''; // no snapping while the row still moves
    const x = `${((1 - p) ** 2 * track.clientWidth * .7).toFixed(1)}px`;
    [...track.children].forEach(e => { e.style.translate = x; e.style.opacity = clamp(p * 4); });
  });
  const collage = $('.collage'), wide = () => Math.max(.4, Math.min(innerWidth / 1440, 1.35));
  // hero: the card fills the screen by the time the first screen has gone by and the stage has held for a while
  const hero = $('.hero'), stage = $('.stage');
  // phones: the photo leaves exactly the room the words need, in every language
  const words = $('.hero-text'); new ResizeObserver(() => stage.style.setProperty('--words', `${words.offsetHeight + 50}px`)).observe(words);
  const grow = (dt, view) => {
    const r = hero.getBoundingClientRect(); if (r.bottom < 0 && grow.p === 1) return;
    const bar = r.top + scrollY, goal = clamp(scrollY / (bar + (r.height - stage.offsetHeight) * .7));
    if (goal === grow.p) return;
    grow.p = grow.p === undefined ? goal : grow.p + (goal - grow.p) * (1 - Math.exp(-dt / 90)); if (Math.abs(goal - grow.p) < .001) grow.p = goal;
    stage.style.setProperty('--p', grow.p.toFixed(4));
  };
  const builds = still ? [] : [
    grow,
    pieces(collage, ABOUT, collage, () => collage.offsetWidth / 684), pieces($('.pieces'), HEAD, $('.message'), wide), pieces($('.sides'), MEDIA, $('.media-grid'), wide),
    slideIn($('.programmes .track')), slideIn($('.team .track')),
  ];

  /* ---------- Page background: gradient at Programmes, white at the next section ---------- */
  const glow = document.createElement('div'); glow.className = 'glow'; if (!still) document.body.append(glow);
  const programmes = $('#programmes');
  const upLink = $('.up-link');
  let before = performance.now();
  function frame(now) {
    const dt = Math.min(now - before, 50), view = innerHeight; before = now;
    if (!paused && scrollY < hero.offsetHeight && (shown += dt) > 6000) { turn(slide + 1); if (!slide && !stop.offsetParent) setPause(true); } // phones have no pause button, so the photos go round once and stop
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
    upLink.classList.toggle('on', hero.getBoundingClientRect().bottom < view / 2);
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
  // a film plays in its own place, as on the Faculty site; without JavaScript the link opens it on YouTube
  $$('[data-film]').forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const box = document.createElement('div'), f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.film}?autoplay=1`; f.title = $('.item-title', a).textContent; f.allow = 'autoplay; encrypted-media; fullscreen';
    box.className = 'video playing'; box.append(f); a.replaceWith(box); f.focus();
  }));
  $('#subscribe').onclick = () => { sub.hidden = false; done.hidden = true; sub.reset(); popup.showModal(); };
  $('.x', popup).onclick = () => popup.close(); popup.onclick = e => { if (e.target === popup) popup.close(); };
  sub.onsubmit = e => { e.preventDefault(); sub.hidden = true; done.hidden = false; };
})();
