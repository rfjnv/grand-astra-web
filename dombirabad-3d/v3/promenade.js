// Drain only the requested angle. No extra spin after a swipe.
export function smoothTurn(request,apply){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let yaw=0,pitch=0,last=0
 function reset(){yaw=pitch=last=0}
 function add(x,y){
  if(!last)last=performance.now()-12
  yaw+=x;pitch+=y
  request()
 }
 function step(){
  if(!last)return
  const now=performance.now()
  const k=reduced.matches?1:1-Math.exp(-Math.min(65,now-last)/42)
  last=now
  const finish=Math.max(Math.abs(yaw),Math.abs(pitch))*(1-k)<.00025
  const x=finish?yaw:yaw*k,y=finish?pitch:pitch*k
  apply(x,y)
  if(finish)reset()
  else{yaw-=x;pitch-=y;request()}
 }
 return {add,step,reset}
}

// Walk the exterior using the main model's footprint, stairs, cars and furniture.
export function promenade(request,points){
 const button=document.querySelector('#walk'),pad=document.querySelector('#pad')
 const places=document.querySelector('#places'),door=document.querySelector('#inside')
 const keys=new Set(),post=[],houses=[]
 let active=false,last=0,stickX=0,stickY=0,owner=null
 let forward=0,strafe=0
 const sin=Math.sin,cos=Math.cos
 const spots=['entry','park','garden','court']
 const rotation=smoothTurn(request,(yaw,pitch)=>{
  walker.heading-=yaw
  walker.tilt=clampWalk(walker.tilt+pitch,-1.35,1.48)
 })
 function clear(){
  rotation.reset()
  forward=strafe=0;keys.clear();points.clear();stickX=stickY=0;owner=null;last=0
  pad.firstElementChild.style.transform=''
 }
 function valid(x,z){
  if(inside)return inside.valid(x,z)
  return outsideOK(x,z)&&!post.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r)&&
   !houses.some(([a,b,w,h])=>x>a-.4&&x<a+w+.4&&z>b-.4&&z<b+h+.4)
 }
 function place(i){
  clear()
  if(i===0){
   const [x,,z]=street(10.18,0,11.1)
   Object.assign(walker,{x,z,tilt:.21,heading:Math.atan2(-edges[1].b,-edges[1].a)})
  }else if(i===2){
   Object.assign(walker,{x:-29,z:-26,heading:2.45,tilt:.15})
  }else if(i===3){
   Object.assign(walker,{x:1,z:10,heading:1.24,tilt:.14})
  }else placeWalker(spots[i])
  walker.height=outsideHeight(walker.x,walker.z)+1.68
  for(const [j,b] of [...places.children].entries())b.setAttribute('aria-pressed',i===j)
  request()
 }
 let inside=null
 function toggle(on,room=null){
  active=on;clear();inside=room
  document.body.classList.toggle('walking',on)
  document.body.classList.toggle('inside',!!room)
  if(on&&!room)place(0)
  door.hidden=true
 }
 for(const [i,b] of [...places.children].entries())b.onclick=()=>place(i)
 const controls=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']
 addEventListener('keydown',e=>{
  if(!active)return
  if(e.code==='Escape')return button.click()
  if(controls.includes(e.code)){e.preventDefault();keys.add(e.code);request()}
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',clear)
 document.addEventListener('visibilitychange',clear)
 function stick(e){
  if(e.pointerId!==owner)return
  const rect=pad.getBoundingClientRect(),x=e.clientX-rect.left-rect.width/2,y=e.clientY-rect.top-rect.height/2
  const radius=rect.width*.32,m=Math.max(radius,Math.hypot(x,y))
  stickX=x/m;stickY=-y/m
  pad.firstElementChild.style.transform='translate('+stickX*radius+'px,'+(-stickY*radius)+'px)'
  request()
 }
 pad.onpointerdown=e=>{
  if(owner!==null)return
  owner=e.pointerId;pad.setPointerCapture(owner);stick(e)
 }
 pad.onpointermove=stick
 pad.onlostpointercapture=e=>{if(e.pointerId===owner){owner=null;stickX=stickY=0;pad.firstElementChild.style.transform=''}}
 function look(dx,dy){
  const size=Math.min(innerWidth,innerHeight)
  rotation.add(dx*1.7/size,dy*1.3/size)
 }
 function update(camera){
  rotation.step()
  const now=performance.now(),dt=last?Math.min(.096,(now-last)/1000):.016
  const held=k=>Number(keys.has(k))
  const aim=stickY+held('KeyW')-held('KeyS')+held('ArrowUp')-held('ArrowDown')
  const side=stickX+held('KeyD')-held('KeyA'),turn=held('ArrowRight')-held('ArrowLeft')
  const ease=1-Math.exp(-dt*14)
  forward+=(aim-forward)*ease;strafe+=(side-strafe)*ease
  const ahead=Math.abs(forward)<.006?0:forward,right=Math.abs(strafe)<.006?0:strafe
  walker.heading+=turn*dt*1.05
  const {heading:a,tilt:t}=walker
  if(ahead||right||turn){
   last=now
   const distance=dt*(held('ShiftLeft')||held('ShiftRight')?4.7:2.65)/Math.max(1,Math.hypot(ahead,right))
   const dx=(sin(a)*ahead+cos(a)*right)*distance,dz=(-cos(a)*ahead+sin(a)*right)*distance
   const n=Math.ceil(Math.hypot(dx,dz)/.09)
   if(inside)advance(dx,dz)
   else for(let j=0;j<n;j++){
    if(valid(walker.x+dx/n,walker.z))walker.x+=dx/n
    if(valid(walker.x,walker.z+dz/n))walker.z+=dz/n
   }
   if(ahead||right)for(const b of places.children)b.setAttribute('aria-pressed',false)
   request()
  }else last=0
  const {x,z}=walker
  if(!inside)walker.height=1.68+outsideHeight(x,z)
  camera.position.set(x,walker.height,z)
  camera.rotation.set(t,-a,0,'YXZ')
  camera.updateProjectionMatrix()
  const [u,d]=doorCoords(x,z)
  door.hidden=!!inside||!(Math.abs(u-10.18)<2.3&&d>0&&d<4)
 }
 return {get active(){return active},update,look,toggle,post,houses,valid}
}
