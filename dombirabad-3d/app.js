const $=id=>document.getElementById(id)
const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)))
function show(html){
 content.innerHTML=html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function card(i,back=false){
 const item=cards[i]
 show('<img class="photo" alt="" src="'+item.image+'"><article><small>ГРАФИТ · 0'+(i+1)+'</small><h2>'+item.name+'</h2><p>'+item.text+'</p>'+(back?'<button id="back">← Все детали</button>':'')+'</article>')
 if(back)$('back').onclick=all
}
function all(){
 show('<article><h2>Детали</h2>'+cards.map(v=>'<button class="row"><img alt="" src="'+v.image+'">'+v.name+icon('M9 6l6 6-6 6')+'</button>').join('')+'</article>')
 document.querySelectorAll('.row').forEach((e,i)=>e.onclick=()=>card(i,true))
}
$('list').onclick=all
modal.querySelector('.close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
cards.forEach((v,i)=>{
 const b=document.createElement('button')
 b.className='pin';b.title=v.name;b.setAttribute('aria-label',v.name)
 b.innerHTML=icon('M5 12h14M12 5v14')
 b.onclick=()=>card(i);pins.append(b)
})
function mode(flat,original=false){
 if(!flat&&!model.disabled)draw()
 if(flat){
  render.src=original?'overview.jpg':'sunset.webp'
  render.alt=original?'Общий вид':'Домбирабад · расчётный вид с улицы'
 }
 $('sunset').classList.toggle('on',flat&&!original)
 if(flat)stopSpin()
 document.body.classList.toggle('flat',flat);render.hidden=!flat
 model.classList.toggle('on',!flat);photo.classList.toggle('on',flat&&original)
}
$('sunset').onclick=()=>mode(true);photo.onclick=()=>mode(true,true);model.onclick=()=>mode(false)
function fallback(){mode(true);model.disabled=true;all()}
let spinning=false,last=0,spinId
function stopSpin(){
 spinning=false;cancelAnimationFrame(spinId);$('spin').setAttribute('aria-pressed','false')
}
function orbit(time){
 if(!spinning)return
 if(last&&!modal.open&&!document.hidden)yaw+=Math.min(60,time-last)*Math.PI/15000
 last=time;draw();spinId=requestAnimationFrame(orbit)
}
try{
 $('marksBtn').onclick=()=>{markers=!markers;$('marksBtn').setAttribute('aria-pressed',markers);if(markers&&focusView)go('streetView');refresh()}
 draw()
 view.addEventListener('contextlost',fallback)
 let drag,frame
 function refresh(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})}
 window.onresize=refresh

 const pointers=new Map()
 $('spin').onclick=()=>{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  if(spinning){stopSpin();refresh();return}
  if(focusView||pitch>1.25)go('streetView')
  spinning=true;last=0;$('spin').setAttribute('aria-pressed','true');spinId=requestAnimationFrame(orbit)
 }
 let tween=0
 function go(id){
  cancelAnimationFrame(tween)
  const old=[yaw,pitch,zoom,offsetX,offsetY],was=focusView
  stopSpin()
  ;[yaw,pitch]=presets[id];zoom=1;offsetX=offsetY=0;matchRender=false
  focusView=['doorView','windowView','sideView'].includes(id)?id:''
  if(was||focusView||matchMedia('(prefers-reduced-motion: reduce)').matches){refresh();return}
  const target=yaw,to=pitch,delta=Math.atan2(Math.sin(target-old[0]),Math.cos(target-old[0])),t0=performance.now()
  function run(t){
   if(walking||solarActive||spinning||pointers.size||!render.hidden)return
   const u=Math.max(0,1-(t-t0)/690)**3
   yaw=u?old[0]+delta*(1-u):target;pitch=to+(old[1]-to)*u;zoom=1+(old[2]-1)*u;offsetX=old[3]*u;offsetY=old[4]*u;draw()
   if(u)tween=requestAnimationFrame(run)
  }
  run(t0)
 }
 for(const id in presets)$(id).onclick=()=>go(id)
 if(location.hash==='#site')go('topView')
 reset.onclick=()=>go('streetView')
 $('ratio').onclick=()=>{matchRender=!matchRender;zoom=1;offsetX=offsetY=0;refresh()}
 view.oncontextmenu=e=>e.preventDefault()
 view.ondblclick=()=>go('streetView')
 function magnify(f){cancelAnimationFrame(tween);zoom=Math.max(.5,Math.min(6,zoom*f));refresh()}
 function pan(dx,dy){
  const cap=Math.max(.42,zoom*.52)
  offsetX=Math.max(-cap,Math.min(cap,offsetX+dx/innerWidth))
  offsetY=Math.max(-cap,Math.min(cap,offsetY+dy/innerHeight))
  refresh()
 }
 const distance=()=>{let [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 view.onpointerdown=e=>{stopSpin();view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)}
 view.onpointermove=e=>{
  const old=pointers.get(e.pointerId);if(!old)return
  let multi=pointers.size===2,prev=multi?distance():0
  pointers.set(e.pointerId,e)
  if(multi){pan((e.x-old.x)/2,(e.y-old.y)/2);if(prev>0)magnify(distance()/prev);return}
  if(e.buttons===2||e.shiftKey){pan(e.x-old.x,e.y-old.y);return}
  yaw-=(e.x-old.x)*Math.PI*2/Math.min(innerWidth*1.25,950)/Math.max(1,zoom*.6);pitch=Math.max(0,Math.min(Math.PI/2,pitch+(e.y-old.y)*.006));refresh()
 }
 view.onlostpointercapture=view.onpointercancel=view.onpointerup=e=>pointers.delete(e.pointerId)
 view.onwheel=e=>{e.preventDefault();magnify(e.deltaY>0?.91:1.1)}
 plus.onclick=()=>magnify(1.17);minus.onclick=()=>magnify(1/1.17)
 window.onkeydown=e=>{
  if(!$("layers").hidden||walking||modal.open||!render.hidden||e.target.tagName==="INPUT")return
  if(solarActive&&e.key==="Escape")return $("leaveSun").click();if(e.key==='Escape')go('streetView')
  else if(e.key==='ArrowLeft')yaw+=.14
  else if(e.key==='ArrowRight')yaw-=.14
  else if(e.key==='ArrowDown')pitch=Math.max(.04,pitch-.1)
  else if(e.key==='ArrowUp')pitch=Math.min(Math.PI/2,pitch+.1)
  else return
  e.preventDefault();refresh()
 }
}catch(error){fallback()}

document.querySelector('.identity').onclick=()=>show('<img class="fullmark" src="Grand-Astra-1.webp" alt="Grand Astra — Founded on Integrity">')
