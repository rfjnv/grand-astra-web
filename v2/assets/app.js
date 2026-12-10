(() => {
  const menu=document.querySelector('.menu'),nav=document.querySelector('#nav');
  const toggle=open=>{menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open)};
  menu.addEventListener('click',()=>toggle(menu.getAttribute('aria-expanded')!=='true'));
  nav.addEventListener('click',e=>{if(e.target.closest('a'))toggle(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){toggle(false);menu.focus()}});
  const hdr=document.querySelector('.header'),progress=hdr.querySelector('.scroll-progress');
  let pending=false;function scroll(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;hdr.classList.toggle('scrolled',scrollY>40);const den=document.documentElement.scrollHeight-innerHeight;progress.style.width=(den>0?Math.min(100,scrollY/den*100):0)+'%'})};
  window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',scroll);scroll();
  const tabs=[...document.querySelectorAll('.portfolio-tab')];
  function choose(tab,focus=false){tabs.forEach(t=>{const active=t===tab;t.setAttribute('aria-selected',String(active));t.tabIndex=active?0:-1;document.getElementById(t.getAttribute('aria-controls')).hidden=!active});if(focus)tab.focus()}
  tabs.forEach((t,i)=>{t.addEventListener('click',()=>choose(t));t.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight'||e.key==='ArrowDown')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft'||e.key==='ArrowUp')n=(i-1+tabs.length)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();choose(tabs[n],true)})});
  document.querySelectorAll('[data-compare]').forEach(g=>{const r=g.querySelector('input'),l=g.querySelector('.old'),n=g.querySelector('.new');function render(){const v=Number(r.value);g.style.setProperty('--pos',v+'%');l.hidden=v<10;n.hidden=v>90;r.setAttribute('aria-valuetext',`2017: ${v}%; 2025: ${100-v}%`)};r.addEventListener('input',render);render()});
  const lb=document.querySelector('#lightbox'),items=[...document.querySelectorAll('[data-full]')],pic=lb.querySelector('img'),cap=lb.querySelector('figcaption');let index=0,opener;
  function show(n){if(!items.length)return;index=(n+items.length)%items.length;const el=items[index];pic.src=el.dataset.full;pic.alt=el.querySelector('img').alt;cap.textContent=el.querySelector('span')?.textContent||pic.alt}
  items.forEach((el,i)=>el.addEventListener('click',()=>{opener=el;show(i);lb.showModal();lb.querySelector('.lbclose').focus()}));lb.querySelector('.lbclose').addEventListener('click',()=>lb.close());lb.querySelector('.lbprev').addEventListener('click',()=>show(index-1));lb.querySelector('.lbnext').addEventListener('click',()=>show(index+1));lb.addEventListener('click',e=>{if(e.target===lb)lb.close()});lb.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(index+1);if(e.key==='ArrowLeft')show(index-1)});lb.addEventListener('close',()=>opener?.focus());
})();
