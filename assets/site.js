(() => {
  // opening curtain: take it out of the page once it has played
  const cur = document.querySelector('.curtain');
  if (cur) setTimeout(() => cur.remove(), 2400);

  // mobile menu: toggle, close on link, Escape returns focus to the button
  const burger = document.querySelector('.burger'), nav = document.getElementById('nav');
  if (burger) {
    const set = open => { burger.setAttribute('aria-expanded', open); nav.classList.toggle('is-open', open); };
    burger.addEventListener('click', () => set(burger.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { set(false); burger.focus(); }
    });
  }

  // before / after: a label shows only while its image is actually visible
  document.querySelectorAll('[data-ba] .ba-fr').forEach(fr => {
    const r = fr.querySelector('input'), l = fr.querySelector('.ba-tag.l'), rt = fr.querySelector('.ba-tag.r');
    const set = () => {
      const v = +r.value;
      fr.style.setProperty('--x', v + '%');
      l.style.opacity = v < 12 ? 0 : 1;
      rt.style.opacity = v > 88 ? 0 : 1;
      r.setAttribute('aria-valuetext', v + '%');
    };
    r.addEventListener('input', set); set();
  });

  // lightbox: click or Enter/Space on any [data-lb]; arrows, Escape, focus kept inside, focus returned on close
  const lb = document.getElementById('lb');
  const items = [...document.querySelectorAll('[data-lb]')];
  if (lb && items.length) {
    const im = lb.querySelector('img'), cap = lb.querySelector('figcaption');
    const btns = [...lb.querySelectorAll('button')];
    let k = 0, opener = null;
    const show = n => {
      k = (n + items.length) % items.length;
      const src = items[k].querySelector('img');
      im.src = src.currentSrc.replace('-s.webp', '.webp');
      im.alt = src.alt;
      const fc = items[k].querySelector(':scope > figcaption');
      cap.textContent = fc ? fc.textContent : src.alt;
    };
    const open = n => { opener = document.activeElement; show(n); lb.hidden = false; document.body.style.overflow = 'hidden'; btns[0].focus(); };
    const close = () => { lb.hidden = true; document.body.style.overflow = ''; if (opener) opener.focus(); };
    items.forEach((el, n) => {
      el.addEventListener('click', () => open(n));
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(n); } });
    });
    lb.querySelector('.lb-x').addEventListener('click', close);
    lb.querySelector('.lb-p').addEventListener('click', () => show(k - 1));
    lb.querySelector('.lb-n').addEventListener('click', () => show(k + 1));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(k - 1);
      if (e.key === 'ArrowRight') show(k + 1);
      if (e.key === 'Tab') {
        const i = btns.indexOf(document.activeElement);
        e.preventDefault();
        btns[(i + (e.shiftKey ? -1 : 1) + btns.length) % btns.length].focus();
      }
    });
  }
})();
