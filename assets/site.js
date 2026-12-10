(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // mobile menu
  const burger = document.querySelector('.burger'), nav = document.getElementById('nav');
  if (burger) {
    const set = open => { burger.setAttribute('aria-expanded', open); nav.classList.toggle('is-open', open); };
    burger.addEventListener('click', () => set(burger.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  }

  // hero carousel: autoplay 7 s, stops on hover / focus / reduced motion
  const hero = document.querySelector('.hero');
  if (hero) {
    const slides = [...hero.querySelectorAll('.slide')], dots = [...hero.querySelectorAll('.dots button')];
    let i = 0, timer;
    const go = n => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle('is-on', k === i); s.inert = k !== i; });
      dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
    };
    const play = () => { if (!reduce) { clearInterval(timer); timer = setInterval(() => go(i + 1), 7000); } };
    const stop = () => clearInterval(timer);
    dots.forEach((d, k) => d.addEventListener('click', () => { go(k); play(); }));
    hero.querySelector('.prev').addEventListener('click', () => { go(i - 1); play(); });
    hero.querySelector('.next').addEventListener('click', () => { go(i + 1); play(); });
    hero.addEventListener('mouseenter', stop); hero.addEventListener('mouseleave', play);
    hero.addEventListener('focusin', stop);
    let x0 = null;
    hero.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) { go(i + (dx < 0 ? 1 : -1)); play(); }
      x0 = null;
    });
    go(0); play();
  }

  // before / after
  document.querySelectorAll('[data-ba] .ba-fr').forEach(fr => {
    const r = fr.querySelector('input');
    const set = () => fr.style.setProperty('--x', r.value + '%');
    r.addEventListener('input', set); set();
  });

  // lightbox over every [data-lb] on the page
  const lb = document.getElementById('lb');
  const items = [...document.querySelectorAll('[data-lb]')];
  if (lb && items.length) {
    const im = lb.querySelector('img'), cap = lb.querySelector('figcaption');
    let k = 0;
    const show = n => {
      k = (n + items.length) % items.length;
      const src = items[k].querySelector('img');
      im.src = src.currentSrc.replace('-s.webp', '.webp');
      im.alt = src.alt;
      const fc = items[k].querySelector(':scope > figcaption');
      cap.textContent = fc ? fc.textContent : src.alt;
    };
    const close = () => { lb.hidden = true; document.body.style.overflow = ''; };
    items.forEach((el, n) => el.addEventListener('click', () => { show(n); lb.hidden = false; document.body.style.overflow = 'hidden'; }));
    lb.querySelector('.lb-x').addEventListener('click', close);
    lb.querySelector('.lb-p').addEventListener('click', () => show(k - 1));
    lb.querySelector('.lb-n').addEventListener('click', () => show(k + 1));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(k - 1);
      if (e.key === 'ArrowRight') show(k + 1);
    });
  }
})();
