$('info').onclick=()=>show(`<article><small>GRAND ASTRA · ТАШКЕНТ</small><h2>Домбирабад</h2><div id="dataPanel"><span><b>7</b> этажей</span><span><b>≈38 м</b> высота</span><span><b>≈1 160 м²</b> пятно застройки</span><span><b>1 931,8 м²</b> подвал</span><span><b>2 218 м²</b> участок</span><span><b>770 м²</b> озеленение</span></div><button class="row" id="whole">Общий вид ↗</button><h3>Связаться</h3><a href="tel:+998900369757">+998 90 036 97 57</a><a href="https://t.me/Nurmuhammad_9757">Telegram</a><a href="mailto:grandastragroup@gmail.com">grandastragroup@gmail.com</a><p>Архитектурная визуализация по эскизному проекту. Возможны изменения.</p></article>`)||($('whole').onclick=()=>{modal.close();photo.click()})
function tabNow(){return walking?'walkBtn':solarActive?'solarBtn':!$('layers').hidden?'openLayers':!render.hidden?'sunset':'model'}
function activeTab(){for(let b of $('dock').children)b.setAttribute('aria-current',b.dataset.tab===tabNow())}
new MutationObserver(activeTab).observe(document.body,{attributes:true,attributeFilter:['class']})
activeTab()
for(let b of $('dock').children)b.onclick=()=>{
 if(document.pointerLockElement||tabNow()===b.dataset.tab&&b.dataset.tab!=='sunset')return
 if(walking&&indoor()&&b.dataset.tab==='openLayers')window.nextFloor=storey()
 if(walking)leaveWalk()
 if(solarActive)$('leaveSun').click()
 if(!$('layers').hidden)$('endLayers').click()
 if(b.dataset.tab==='openLayers')mode(false)
 $(b.dataset.tab).click()
}
setOffice(furnished)
$('officeWalk').onclick=()=>{setOffice(!furnished);drawWalk()}
// Persist the visible camera without creating a history entry per frame.
function pathForView(){
 if($('realView').open)return 'real/'+$('realView').dataset.camera
 const n=v=>Number(v.toFixed(4))
 if(walking)return 'walk/f'+(storey()+1)+'/'+[walker.x,walker.z,walker.heading,walker.tilt,walker.height].map(n).join(',')+'/'+Number(furnished)
 if(solarActive)return 'sun/'+[calendar.value,clock.value,north.value,n(yaw),n(pitch),n(zoom),n(offsetX),n(offsetY)].join(',')
 if(!$('layers').hidden)return 'layers/'+$('layers').dataset.view
 if(!render.hidden)return photo.classList.contains('on')?'overview':'render'
 return 'model/'+[yaw,pitch,zoom,offsetX,offsetY].map(n).join(',')+'/'+focusView
}
function loadView(){
 const [kind,path,cam,office]=location.hash.slice(1).replaceAll('_','').split('/')
 const valid=a=>a.every(v=>Number.isFinite(v)&&Math.abs(v)<10000)
 if(kind==='walk'&&cam){
  const f=Number(path.slice(1))-1,a=cam.split(',').map(Number)
  if(!floors[f]||a.length!==5||!valid(a))return
  let [x,z,heading,tilt,height]=a
  if(Math.abs(height-1.68-datum(f))>2.7||Math.abs(tilt)>1.49)return
  if(!inPlan(x,z,floors[f].poly)&&(f!==0||!outsideOK(x,z)&&!(Math.abs(doorCoords(x,z)[0]-gateAxis)<1.18&&Math.abs(doorCoords(x,z)[1])<1.25)))return
  $('walkBtn').click();Object.assign(walker,{x,z,heading,tilt,height});setOffice(office==='1');drawWalk()
 }else if(kind==='model'&&path){
  const a=path.split(',').map(Number)
  if(valid(a)&&a.length===5&&a[2]>=.5&&a[2]<=6){
   ;[yaw,pitch,zoom,offsetX,offsetY]=a
   focusView=['doorView','windowView','sideView'].includes(cam)?cam:'';draw()
  }
 }else if(kind==='sun'&&path){
  const [date,time,axis,...v]=path.split(',')
  const a=v.map(Number)
  if(a.length===5&&valid(a)&&a[2]>0&&a[2]<=6){
   $('solarBtn').click();calendar.value=date;clock.value=time;north.value=axis
   ;[yaw,pitch,zoom,offsetX,offsetY]=a;draw()
  }
 }else if(kind==='render'||kind==='overview')mode(true,kind==='overview')
}
loadView()
let previousHash
setInterval(()=>{
 const hash=pathForView().replace(/1(?=22)/g,'1_')
 if(previousHash===hash)return
 previousHash=hash
 try{history.replaceState(null,'','#'+hash)}catch{}
},350)
lookPad.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||document.pointerLockElement)return
 const f=storey(),down=e.clientY>innerHeight*.5+Math.tan(walker.tilt)*Math.min(innerHeight*.60,innerWidth*.80)
 lookPad.title=indoor()&&f>0&&f<7&&down&&!furnished?'Высота до перекрытия 5,0 м · Основной шаг колонн 6 м':''
})
