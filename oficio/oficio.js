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
  const song = $('#track'), listen = $('.listen');
  if(song && listen) {
    const sync = () => {
      const active = !song.paused && !song.ended;
      listen.setAttribute('aria-pressed', String(active));
      listen.setAttribute('aria-label',(active?'Pausar':'Escuchar')+' En años y años');
      $('span', listen).textContent=active?'Pausar':'Escuchar';
    };
    for (const event of ['playing','pause','ended','emptied']) song.addEventListener(event,sync);
    listen.onclick = () => {
      if(song.paused) song.play().catch(() => {location.hash='musica'; sync()});
      else song.pause();
    };
  }
  // La galería acepta un movimiento lateral sin capturar el desplazamiento vertical.
  const swipe = (area, move) => {
    let start;
    area.addEventListener('touchstart', e => {
      start = e.touches.length === 1 && e.target.closest('img') ? e.touches[0] : null;
    }, {passive:true});
    area.addEventListener('touchcancel', () => { start = null; }, {passive:true});
    area.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > Math.max(48, 1.7 * Math.abs(dy))) move(dx < 0 ? 1 : -1);
    }, {passive:true});
  };
  for (const stage of all('.showcase')) {
    const images = all('.shot',stage);
    const show = pos => {
      const n=(pos + images.length)%images.length;
      images.forEach((img,i)=>img.hidden=i!==n);
      const photo = $('img',images[n]);
      if (stage.contains(document.activeElement) && document.activeElement.closest('.shot')) images[n].focus({preventScroll:true});
      photo.loading='eager';
      $('[role=status]',stage).textContent=photo.alt;
    };
    const forward = delta => show(images.findIndex(item=>!item.hidden)+delta);
    swipe(stage, forward);
    all('[data-go]',stage).forEach(btn=>btn.onclick=()=>forward(Number(btn.dataset.go)));
    stage.addEventListener('keydown',event=>{
      if(event.key==='ArrowRight')forward(1);
      if(event.key==='ArrowLeft')forward(-1);
    });
  }
  const picker = all('[data-number]');
  if (picker.length) {
    const select = value => {
      let current = picker.find(b=>b.dataset.number===value) || picker[0];
      picker.forEach(b=>{
        const selected=b===current;
        b.setAttribute('aria-pressed',String(selected));
        document.getElementById(b.getAttribute('aria-controls')).hidden=!selected;
      });
    };
    picker.forEach(b=>b.onclick=()=>{
      select(b.dataset.number);
      try {
        const url=new URL(location.href);
        url.searchParams.set('om',b.dataset.number);
        url.hash='';
        history.replaceState(null,'',url);
      } catch { /* La ficha también funciona al abrir un archivo local. */ }
    });
    select(new URL(location.href).searchParams.get('om'));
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
  swipe(media, change);
  previous.onclick = () => change(-1);
  next.onclick = () => change(1);
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') change(-1);
    if (e.key === 'ArrowRight') change(1);
  });
  $('.close').onclick = () => viewer.close();
  viewer.addEventListener('close', () => {
    if (slides.length && slides[current]?.closest?.('.showcase')) {
      const group=slides[current].closest('.showcase');
      all('.shot',group).forEach(b=>b.hidden= !b.contains(slides[current]));
      slides[current].closest('.shot').focus({preventScroll:true});
    }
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
  for (const model of all('.model:not(.blueprint)')) {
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
