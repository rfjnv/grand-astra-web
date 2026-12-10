(() => {
  const menu=document.querySelector('.menu'),nav=document.querySelector('#nav');
  function toggle(open){menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open)}
  menu.addEventListener('click',()=>toggle(menu.getAttribute('aria-expanded')!=='true'));
  nav.addEventListener('click',e=>{if(e.target.closest('a'))toggle(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}});
  document.querySelectorAll('[data-compare]').forEach(group=>{
    const range=group.querySelector('input'),old=group.querySelector('.old'),recent=group.querySelector('.new');
    function render(){const v=Number(range.value);group.style.setProperty('--position',v+'%');old.hidden=v<9;recent.hidden=v>91;range.setAttribute('aria-valuetext',`2017: ${v}%; 2025: ${100-v}%`)}
    range.addEventListener('input',render);render();
  });
  const lightbox=document.querySelector('#lightbox'),items=[...document.querySelectorAll('[data-full]')],pic=lightbox.querySelector('img'),caption=lightbox.querySelector('figcaption');
  let index=0,opener=null;
  function show(n){index=(n+items.length)%items.length;const el=items[index];pic.src=el.dataset.full;pic.alt=el.querySelector('img').alt;caption.textContent=el.querySelector('span')?.textContent||pic.alt;}
  items.forEach((el,i)=>el.addEventListener('click',()=>{opener=el;show(i);lightbox.showModal();lightbox.querySelector('.lb-close').focus()}));
  lightbox.querySelector('.lb-close').addEventListener('click',()=>lightbox.close());
  lightbox.querySelector('.lb-prev').addEventListener('click',()=>show(index-1));
  lightbox.querySelector('.lb-next').addEventListener('click',()=>show(index+1));
  lightbox.addEventListener('click',e=>{if(e.target===lightbox)lightbox.close()});
  lightbox.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(index+1);if(e.key==='ArrowLeft')show(index-1)});
  lightbox.addEventListener('close',()=>opener?.focus());
})();

