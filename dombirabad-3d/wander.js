const stickPad=$('stickPad'),mapPad=$('mapPad'),lookPad=$('lookPad')
let lookId,stickId,lookX,lookY,animation=0,prevTime=0,settle=0
const fine=matchMedia('(pointer:fine) and (hover:hover)'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
function pref(k,v){try{return localStorage.getItem('8v.'+k)??v}catch{return v}}
function save(k,v){try{localStorage.setItem('8v.'+k,v)}catch{}}
let scaleWalk=1,lastScale=0,avgTime=0,forward=0,rightward=0,unlock=-1000,hintTimer,miniInverse
function hint(){
 const el=$('walkHint'),first=!pref('seen','')
 el.hidden=false
 el.textContent=first?'Клик — обзор мышью · WASD — идти · Shift — быстрее · Esc — курсор':'WASD · Shift · E · M · Esc'
 clearTimeout(hintTimer);hintTimer=setTimeout(()=>el.hidden=true,first?3000:5000)
 if(fine.matches)save('seen','1')
}
addEventListener('pointerdown',e=>{if(e.pointerType==='touch')document.body.classList.add('touch')},true)
$('mouseSpeed').value=pref('speed','1');$('invert').checked=pref('invert','0')==='1'
$('mouseSpeed').oninput=()=>{save('speed',$('mouseSpeed').value);$('speedLabel').textContent=$('mouseSpeed').value+'×'}
$('mouseSpeed').oninput()
$('invert').onchange=()=>save('invert',+$('invert').checked)
$('settings').onclick=()=>{clearMovement();$('opts').showModal()}
$('orient').onclick=()=>{$('orient').ariaPressed=String($('orient').ariaPressed!=='true');drawMap()}
$('expand').onclick=()=>$('floorPlanBtn').click()
function drawMap(){
 const c=mapPad.getContext('2d'),f=storey(),inside=indoor(),{x,z,heading}=walker
 const up=$('orient').ariaPressed==='true',a=up?heading:+north.value*Math.PI/180
 const zoom=inside?(f<0?3.85:4.6):3.3
 const cx=up?x:inside?(f<0?-7:0):0,cz=up?z:inside?(f<0?-7:0):-4
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,360,360)
 c.save();c.translate(180,164);c.scale(zoom,zoom);c.rotate(-a);c.translate(-cx,-cz)
 miniInverse=c.getTransform().inverse()
 if(!inside){
  c.fillStyle='#adc698';c.fillRect(-42,-30,33,9);c.fillRect(-35,-17,7,33)
  c.fillStyle='#829194';c.fillRect(-1,-26,14,4);c.fillRect(-1,-20,17,4)
  c.save();c.translate(...F[1]);c.rotate(Math.atan2(edges[1].b,edges[1].a))
  c.fillStyle='#bac5c6';c.fillRect(-80,-10,160,8)
  c.fillStyle='#193932';c.font='bold 5px Arial';c.fillText('Улица',-4,-4);c.restore()
  c.fillStyle='#183934';c.font='bold 5px Arial';c.fillText('Сад',-33,-24);c.fillText('P',4,-21)
 }
 drawFloor(c,f,false,true)
 c.translate(x,z);c.rotate(heading)
 const ang=Math.atan(innerWidth/(2*Math.min(innerHeight*.6,innerWidth*.8)))
 c.beginPath();c.moveTo(0,0);c.arc(0,0,13,-Math.PI/2-ang,-Math.PI/2+ang);c.closePath();c.fillStyle='#1561ce60';c.fill()
 c.beginPath();c.arc(0,0,8/zoom,0,7);c.fillStyle='#145bb3';c.fill();c.strokeStyle='#fff';c.lineWidth=3/zoom;c.stroke();c.restore()
 c.translate(32,34);c.rotate(+north.value*Math.PI/180-a);c.fillStyle='#164d40';c.font='bold 24px Arial';c.fillText('С',-9,-9);c.beginPath();c.moveTo(0,-6);c.lineTo(-9,16);c.lineTo(0,11);c.lineTo(9,16);c.fill()
 const txt=onDescent()?'Пандус · '+(walker.height-1.68).toFixed(2).replace('.',',')+' м':inside?(f<0?'Подвал':f===7?'Кровля':(f+1)+' этаж')+' · '+(f>=0?'+':'')+datum(f).toFixed(2).replace('.',','):'Участок'
 if($('mapText').textContent!==txt)$('mapText').textContent=txt
}
function movePoint(x,z,f,inside){
 if(inside?(!inPlan(x,z,floors[f].poly)||blocked(f,x,z)||(f!==7&&stairs(x,z))||f<=0&&x>12.42&&z> -4.39):!outsideOK(x,z))return false
 clearMovement()
 const go=()=>{Object.assign(walker,{x,z,height:1.68+(inside?datum(f):outsideHeight(x,z)),tilt:-.12});drawWalk()}
 if(reduced.matches)go()
 else {view.animate([{opacity:1},{opacity:.05},{opacity:1}],300);setTimeout(()=>{if(walking)go()},145)}
 return true
}
mapPad.onclick=e=>{
 const r=mapPad.getBoundingClientRect(),{x,y}=miniInverse.transformPoint(new DOMPoint((e.clientX-r.x)*720/r.width,(e.clientY-r.y)*720/r.height))
 if(!movePoint(x,y,storey(),indoor()))$('mapText').textContent='Занято'
}
let roomSpot='hall'
const sheets=['sheet0.webp','sheet1.webp','sheet2.webp','sheet3.webp','sheet4.webp'].map(src=>{let img=new Image();img.dataset.src=src;return img})
const planDlg=$('floorDialog'),planCanvas=$('planCanvas')
$('mapFloor').innerHTML=$('floorChoice').innerHTML
function extent(f){return f<0?[-43,-31,72,49]:[-29,-17.7,58,35]}
function drawFloor(c,f,overlay,mini=false){
 const {poly,walls,active}=floors[f]
 c.beginPath();for(let [x,z] of poly)c.lineTo(x,z);c.closePath()
 if(!overlay){c.fillStyle='#edece4';c.fill()}
 c.strokeStyle='#214c40';c.lineWidth=mini?.58:.145;c.stroke()
 if(f<0){
  c.save()
  c.fillStyle='#92a7a9'
  for(const b of garageBays){
   const w=b.dir?.9:2.14,d=b.dir?2.14:.9
   c.fillRect(b.x-w,b.z-d,2*w,2*d)
  }
  c.strokeStyle='#b27027';c.lineWidth=mini?.38:.14;c.setLineDash([.65,.4])
  c.beginPath();for(const p of garageTurns)c.lineTo(...p);c.stroke()
  c.restore()
 }
 for(let {x,X,z,Z,k} of walls){
  if(k==='door')continue
  c.fillStyle=k==='lift'?'#5080a4':k==='shaft'?'#998b75':'#204d40'
  c.fillRect(x,z,X-x,Z-z)
 }
 for(let id of active){
  let {x,X,z,toe,mid,land}=cores[id]
  c.fillStyle=id===3?'#91352788':'#c38e3985';c.fillRect(x,z,X-x,toe-z)
  c.fillStyle='#866326';c.fillRect(mid,z+1,.065,toe-land)
  for(let j=0;j<11;j++)c.fillRect(x,land+j*(toe-land)/11,X-x,.04)
 }
 if(f<=0){c.fillStyle='#b9945c55';c.beginPath();c.moveTo(12.63,-4.1);c.lineTo(24.82,-4.1);c.lineTo(28,1.03);c.lineTo(12.63,1.85);c.closePath();c.fill()}
}
function renderPlan(){
 const f=+$('mapFloor').value,n=Math.min(f+1,4),img=sheets[n],overlay=f>=0&&f<7&&$('underlay').checked
 $('underlay').parentElement.hidden=f<0||f===7
 $('sheetNum').textContent=f<0?'Паркинг · 22 места · 906 м²':''
 const [x,z,w,h]=extent(f),c=planCanvas.getContext('2d')
 planCanvas.width=26*w;planCanvas.height=26*h
 c.fillStyle='#fafbf8';c.fillRect(0,0,w*26,h*26)
 if(overlay&&!img.src)img.src=img.dataset.src
 if(overlay&&img.naturalWidth){c.globalAlpha=.76;c.drawImage(img,0,0,w*26,h*26);c.globalAlpha=1}
 c.scale(26,26);c.translate(-x,-z)
 drawFloor(c,f,overlay)
 if(f===storey()){
  c.translate(walker.x,walker.z);c.rotate(walker.heading)
  c.fillStyle='#126efa44';c.beginPath();c.moveTo(-2,-3.6);c.lineTo(0,0);c.lineTo(2,-3.6);c.fill()
  c.fillStyle='#1462ed';c.strokeStyle='#fff';c.lineWidth=.18;c.beginPath();c.arc(0,0,.56,0,Math.PI*2);c.fill();c.stroke()
 }

 $('planHelp').textContent='Нажмите на свободное место для перехода. Синим отмечена ваша позиция, охрой — лестницы.'
}
$('mapFloor').onchange=$('underlay').onchange=renderPlan
$('floorPlanBtn').onclick=()=>{
 if(document.pointerLockElement)document.exitPointerLock()
 clearMovement();$('mapFloor').value=storey();renderPlan();planDlg.showModal()
}
for(let img of sheets)img.onload=()=>{if(planDlg.open)renderPlan()}
$('closePlan').onclick=()=>planDlg.close()
planCanvas.onclick=e=>{
 const f=+$('mapFloor').value,[a,b,w,h]=extent(f),r=planCanvas.getBoundingClientRect()
 const x=a+(e.clientX-r.left)*w/r.width,z=b+(e.clientY-r.top)*h/r.height
 if(!movePoint(x,z,f,true)){$('planHelp').textContent='Выберите свободное место на плане.';return}
 roomSpot=f===7?'stairs':'production';$('spotChoice').value=roomSpot;planDlg.close()
}
function allowedSpot(f,spot){
 if(f===7)return spot==='stairs'
 if(f<0)return ['stairs','central','west','production','technical','lift','ramp'].includes(spot)
 if(spot==='ramp'||spot==='technical')return false
 return spot!=='hall'||f===0
}
$('yard').onclick=()=>{
 const t=yardLink()
 if(!t)return
 clearMovement();yardTransfer(t);roomSpot=t.spot||'hall';$('spotChoice').dataset.floor='';drawWalk()
}
function updateFloor(){
 const link=yardLink()
 $('yard').hidden=!link
 if(link)$('yard').textContent=link.label
 const inside=indoor(),f=storey(),on=stairs(walker.x,walker.z)
 $("officeWalk").hidden=!inside||f<1||f===7
 document.body.classList.toggle('inside',inside)
 $('floorPanel').hidden=!inside||onDescent()
 $('levelHint').hidden=$('outdoors').hidden=!inside
 const gateNearby=!inside&&Math.hypot(walker.x-gateX,walker.z-gateZ)<8.5
 $('entryPanel').hidden=inside||gateNearby
 if(gateNearby){
  $('levelHint').hidden=false
  $('levelHint').textContent=gateLift()>=2.48?'Пройдите вперёд к спуску':'Подойдите к воротам — они откроются'
 }
 $('liftRide').hidden=!inside||f===7||Math.hypot(walker.x-16.4,walker.z+8.66)>1.65
 if(inside){
  $('floorChoice').value=f
  if($('spotChoice').dataset.floor!==String(f)){
   $('spotChoice').querySelector('[value="stairs"]').textContent=f===7?'Спуск на 7 этаж':f===6?'На кровлю':'Лестница у входа'
   $('spotChoice').querySelector('[value="production"]').textContent=f<0?'Паркинг':'Основной зал'
   for(const option of $('spotChoice').options)option.hidden=option.disabled=!allowedSpot(f,option.value)
   $('spotChoice').dataset.floor=f
   if(!allowedSpot(f,roomSpot))roomSpot=f===7?'stairs':'production'
   $('spotChoice').value=roomSpot
  }
  const height=walker.height-1.68
  const msg=(onDescent()?'Пандус в подвал':on?'Лестница':f<0?'Подвал':f===7?'Кровля':f===0?'Первый этаж':'Этаж '+(f+1))+' · '+(height>=0?'+':'')+height.toFixed(2).replace('.',',')+' м'
  if($('levelHint').textContent!==msg)$('levelHint').textContent=msg
 }
}
function visit(f,spot){
 if(!allowedSpot(f,spot))spot=f===7?'stairs':'production'
 clearMovement();roomSpot=spot;roomAt(f,spot);$('spotChoice').value=spot;drawWalk()
}
$('spotChoice').onchange=e=>visit(storey(),e.target.value)
$('floorChoice').onchange=e=>visit(+e.target.value,roomSpot)
$('liftRide').onclick=()=>{
 clearMovement();show('<article><h2>Лифт</h2><p>Быстрый переход к лифту на выбранном этаже</p>'+Array.from($('floorChoice').options).filter(o=>o.value!=='7').map(o=>'<button class="row" data-lift="'+o.value+'">'+o.textContent+' · '+datum(+o.value).toFixed(2).replace('.',',')+' м</button>').reverse().join('')+'</article>')
 for(let b of modal.querySelectorAll('[data-lift]'))b.onclick=()=>{modal.close();visit(+b.dataset.lift,'lift')}
}
$('enterHall').onclick=()=>visit(0,'hall')
$('outdoors').onclick=()=>jumpTo('door')
function drawWalk(){
 updateFloor()
 const W=innerWidth,H=innerHeight
 const ratio=scaleWalk*Math.min(devicePixelRatio,(renderer.hardware?1920:670)/Math.max(W,H))
 const w=Math.round(W*ratio),h=Math.round(H*ratio)
 if(view.width!==w||view.height!==h){view.width=w;view.height=h;view.style.width=W+'px';view.style.height=H+'px'}
 const camera=walkCamera(w,h)
 const horizon=camera.horizon/ratio
 view.style.background='linear-gradient(#71a6d9 '+(horizon-H*.86)+'px,#ecf1f3 '+horizon+'px,#c2c2b8 '+(horizon+1)+'px)'
 paint(w,h,camera);drawMap()
}
function walkMove(){
 if(!walking)return
 if(!animation)animation=requestAnimationFrame(tickWalk)
}
function tickWalk(now){
 animation=0
 if(!walking||planDlg.open||modal.open)return
 const dt=prevTime?Math.min(.1,(now-prevTime)/1000||.016):.016;prevTime=now
 const target=fine.matches?16.67:33.33
 if(dt<.1){
  avgTime=avgTime?avgTime*.9+dt*100:target
  if(now-lastScale>550){
   scaleWalk=clampWalk(scaleWalk+(avgTime>target*1.18?-.05:avgTime<target*1.06?.025:0),.6,1);lastScale=now
  }
 }
 const key=k=>Number(walkKeys.has(k))
 let f=key('KeyW')-key('KeyS')+stick.y,r=key('KeyD')-key('KeyA')+stick.x
 const rotate=key('ArrowRight')-key('ArrowLeft'),lift=key('ArrowUp')-key('ArrowDown')
 walker.heading+=rotate*dt*1.9;walker.tilt=clampWalk(walker.tilt+lift*dt*1.4,-1.48353,1.48353)
 const ease=(v,t)=>v+clampWalk(t-v,-dt*10,dt*10)
 f=forward=ease(forward,f);r=rightward=ease(rightward,r)
 const speed=dt*((key('ShiftLeft')||key('ShiftRight'))?6:3.15)/Math.max(1,Math.hypot(r,f))
 const s=Math.sin(walker.heading),c=Math.cos(walker.heading)
 advance((s*f+c*r)*speed,(-c*f+s*r)*speed)
 drawWalk()
 if(f||r||rotate||lift)walkMove();else prevTime=0
}
function releaseStick(){
 stickId=null;stick.x=stick.y=0;stickPad.firstElementChild.style.transform=''
}
function clearMovement(){forward=rightward=prevTime=0;walkKeys.clear();releaseStick();lookId=null}
function leaveWalk(){
 if(document.pointerLockElement===lookPad)document.exitPointerLock()
 clearMovement();walking=walkingFast=false;cancelAnimationFrame(animation);animation=0;clearTimeout(settle)
 document.body.classList.remove('walking','inside');$('walkUI').hidden=true;view.style.background='';draw()
}
function jumpTo(id){
 clearMovement();placeWalker(id);drawWalk()
}
$('walkBtn').onclick=()=>{
 stopSpin();mode(false);walking=true;hint()
 document.body.classList.add('walking');$('walkUI').hidden=false
 jumpTo('door')
}
$('walkExit').onclick=leaveWalk
for(const b of document.querySelectorAll('[data-place]'))b.onclick=()=>jumpTo(b.dataset.place)
function adjustStick(e){
 const p=stickPad.getBoundingClientRect(),r=p.width*.32
 let x=e.clientX-p.left-p.width/2,y=e.clientY-p.top-p.height/2
 const l=Math.max(r,Math.hypot(x,y));x/=l;y/=l
 stick.x=x;stick.y=-y
 stickPad.firstElementChild.style.transform='translate('+x*r+'px,'+y*r+'px)'
 walkMove()
}
stickPad.onpointerdown=e=>{
 if(stickId!=null)return
 stickId=e.pointerId;stickPad.setPointerCapture(stickId);adjustStick(e)
}
stickPad.onpointermove=e=>{if(e.pointerId===stickId)adjustStick(e)}
stickPad.onpointerup=stickPad.onpointercancel=stickPad.onlostpointercapture=e=>{if(e.pointerId===stickId)releaseStick()}
lookPad.onpointerdown=e=>{
 if(lookId!=null||document.pointerLockElement===lookPad)return
 lookId=e.pointerId;lookX=e.clientX;lookY=e.clientY;lookPad.setPointerCapture(lookId)
}
function turn(x,y){
 walker.heading+=x;walker.tilt=clampWalk(walker.tilt-y,-1.48353,1.48353);walkMove()
}
lookPad.onpointermove=e=>{
 if(e.pointerId!==lookId||document.pointerLockElement===lookPad)return
 const k=2.6/Math.max(350,Math.min(innerWidth,innerHeight))
 turn((e.clientX-lookX)*k,(e.clientY-lookY)*k);lookX=e.clientX;lookY=e.clientY
}
lookPad.onpointercancel=lookPad.onpointerup=lookPad.onlostpointercapture=e=>{if(e.pointerId===lookId)lookId=null}
lookPad.onclick=async e=>{
 if(!walking||!fine.matches||e.pointerType==='touch'||document.pointerLockElement||!lookPad.requestPointerLock)return
 try{await lookPad.requestPointerLock({unadjustedMovement:true})}catch{try{await lookPad.requestPointerLock()}catch{}}
}
document.addEventListener('mousemove',e=>{
 if(walking&&document.pointerLockElement===lookPad){
  const k=.0022*+$('mouseSpeed').value
  turn(e.movementX*k,e.movementY*k*($('invert').checked?-1:1))
 }
})
document.addEventListener('pointerlockchange',()=>{
 clearMovement();const on=document.pointerLockElement===lookPad
 document.body.classList.toggle('locked',on)
 if(!on)unlock=performance.now()
})
window.addEventListener('keydown',e=>{
 if(!walking||planDlg.open||modal.open||$('opts').open||e.ctrlKey||e.altKey||e.metaKey)return
 if(e.repeat)return
 if(e.code==='KeyM')return $('floorPlanBtn').click()
 if(e.code==='KeyE'){
  if(!$('yard').hidden){if(document.pointerLockElement)document.exitPointerLock();$('yard').click();return}
  if(!$('liftRide').hidden){if(document.pointerLockElement)document.exitPointerLock();$('liftRide').click()}
  else if(!indoor()&&!$('entryPanel').hidden)visit(0,'hall')
  else if(storey()===0)jumpTo('door')
  return
 }
 if(e.code==='Escape'){if(document.pointerLockElement)document.exitPointerLock();else if(performance.now()-unlock>250)leaveWalk();return}
 if(!/^(Key[WASD]|Arrow(Left|Right|Up|Down)|Shift(Left|Right))$/.test(e.code))return
 e.preventDefault();walkKeys.add(e.code);walkMove()
})
window.addEventListener('keyup',e=>walkKeys.delete(e.code))
window.addEventListener('blur',clearMovement)
document.addEventListener('visibilitychange',clearMovement)
modal.addEventListener('toggle',clearMovement)
if(location.hash==="#cars"&&paint){$("walkBtn").click();jumpTo("park")}
if(location.hash==='#walk'&&paint) document.getElementById('walkBtn').click()

if(paint&&['#inside','#window'].includes(location.hash)){
 $('walkBtn').click()
 if(location.hash==='#window')visit(3,'park')
 else visit(0,'hall')
}
if(location.hash==='#entry'&&paint){
 $('walkBtn').click()
 const [x,,z]=street(10.18,0,5)
 Object.assign(walker,{x,z,heading:Math.atan2(-edges[1].b,-edges[1].a),tilt:.015,height:1.36})
 drawWalk()
}

if(paint&&['#plans','#basement','#lift'].includes(location.hash)){
 $('walkBtn').click()
 if(location.hash==='#basement')visit(-1,'production')
 else if(location.hash==='#lift')visit(0,'lift')
 else {visit(0,'hall');$('floorPlanBtn').click()}
}
