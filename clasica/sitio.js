(() => {
  'use strict';
  const $ = (sel, node = document) => node.querySelector(sel);
  const all = (sel, node = document) => Array.from(node.querySelectorAll(sel));
  const header = $('header'), toggle = $('#toggle'), chooser = $('.chooser');
  const mobile = matchMedia('(max-width:960px)');
  const openMenu = visible => {
    header.classList.toggle('opened', visible);
    toggle.setAttribute('aria-expanded', String(visible));
    if (!visible) chooser.open = false;
  };
  toggle.onclick = () => openMenu(!header.classList.contains('opened'));
  document.addEventListener('click', e => {
    if (!chooser.contains(e.target)) chooser.open = false;
    if (!header.contains(e.target) || e.target.closest('a')) openMenu(false);
  });
  header.addEventListener('focusout', e => {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) openMenu(false);
    else if (e.relatedTarget && !chooser.contains(e.relatedTarget)) chooser.open = false;
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || $('dialog[open]')) return;
    if (chooser.open) { chooser.open = false; $('summary').focus(); }
    else if (header.classList.contains('opened')) { openMenu(false); toggle.focus(); }
  });
  mobile.addEventListener('change', () => openMenu(false));
  window.addEventListener('pageshow', () => openMenu(false));
  window.addEventListener('hashchange', () => openMenu(false));
  if ($('.hero')) {
    const setHeader = () => document.body.classList.toggle('past', scrollY > 8);
    addEventListener('scroll', setHeader, {passive:true});
    addEventListener('pageshow', setHeader);
    setHeader();
  }
  const viewer = $('#viewer'), media = $('.media'), controls = $('.controls');
  let slides = [], current = 0;
  const previous = $('.prev'), next = $('.next');
  const render = pos => {
    current = (pos + slides.length) % slides.length;
    const {src,alt} = slides[current];
    const img = new Image();
    img.alt = alt;
    img.src = src;
    media.replaceChildren(img);
    $('span', controls).textContent = alt;
  };
  const change = step => { if (slides.length) render(current + step); };
  previous.onclick = () => change(-1);
  next.onclick = () => change(1);
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') change(-1);
    if (e.key === 'ArrowRight') change(1);
  });
  $('.close').onclick = () => viewer.close();
  viewer.addEventListener('close', () => {
    $('video', media)?.pause();
    media.replaceChildren();
    slides = [];
  });
  // Cada ampliación se limita a su instrumento o serie.
  for (const shot of all('.shot')) {
    shot.onclick = () => {
      const model = shot.closest('.model');
      if (model) {
        const views = all('.view', model);
        slides = views.map(b => ({src:b.dataset.src, alt:model.dataset.model+' · '+b.textContent}));
        current = views.findIndex(b => b.getAttribute('aria-pressed') === 'true');
      } else {
        const buttons = all('.shot').filter(b => b.dataset.group === shot.dataset.group);
        slides = buttons.map(b => $('img', b));
        current = buttons.indexOf(shot);
      }
      controls.hidden = false;
      render(current);
      viewer.showModal();
    };
  }
  for (const model of all('.model')) {
    const views = all('.view', model), button = $('.shot', model), photo = $('img',button);
    views.forEach(view => view.onclick = () => {
      views.forEach(b => b.setAttribute('aria-pressed', String(view === b)));
      photo.src = view.dataset.src;
      photo.alt = model.dataset.model+' · '+view.textContent;
      button.setAttribute('aria-label','Ampliar foto · '+photo.alt);
    });
  }
  document.addEventListener('play',e => {
    for (const player of all('audio,video')) if (e.target !== player) player.pause();
  },true);
  for (const button of all('[data-movie]')) {
    button.onclick = () => {
      controls.hidden = true;
      const video = document.createElement('video');
      video.setAttribute('aria-label', 'Juan Ures en el taller');
      video.controls = video.playsInline = true;
      video.src = button.dataset.movie;
      media.replaceChildren(video);
      viewer.showModal();
      video.play().catch(() => { /* Los controles nativos quedan disponibles. */ });
    };
  }
})();
