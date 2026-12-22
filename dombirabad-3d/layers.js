// Orthographic cutaways from the same plan data as the pedestrian scene.
function layerMesh(f,mode,gap){
 const pts=[],tri=[],groups=[]
 const show=mode==='single'?[f]:Array.from({length:mode==='stack'?9:f+2},(_,j)=>j-1)
 for(const level of show){
  const {poly,walls,active}=floors[level],Y=datum(level)+(mode==='stack'?(level+1)*gap:0)
  const focus=level===f,full=mode==='cut'&&level<f
  const height=full?(level===-1?3:5):1.46
  const deck=focus?0xfff1d9:0xe2e9e6,edge=focus?0x266055:0x738789
  function face(rgb,...p){
   let j=pts.length/3,id=groups.length
   for(let [x,y,z] of p)pts.push(x,y+Y,z)
   groups.push({rgb,level})
   for(let k=2;k<p.length;k++)tri.push(j,j+k-1,j+k,id)
  }
  function side(a,b,h,H,c){face(c,[a[0],h,a[1]],[b[0],h,b[1]],[b[0],H,b[1]],[a[0],H,a[1]])}
  function block(a,b,c,d,h,H,top,light,dark){
   side(a,b,h,H,light);side(b,c,h,H,dark);side(c,d,h,H,light);side(d,a,h,H,dark)
   face(top,...[a,b,c,d].map(([x,z])=>[x,H,z]))
  }
  function box(x,X,z,Z,h,H,top,light=0xc0b9aa,dark=0x928c82){block([x,z],[X,z],[X,Z],[x,Z],h,H,top,light,dark)}
  if(level===7){
   panels(F,[roofStair],0,deck,face)
   roofDetails((c,...pts)=>face(c,...pts.map(([x,y,z])=>[x,y-datum(7),z])))
   const {mid,X,toe}=roofStair
   for(let j=0;j<12;j++)box(mid,X,toe-(j+1)*.18,toe-j*.18,-.17-j*.16,-.01-j*.16,0xc0894d)
   continue
  }
  const slab=level===0?[...F.slice(0,2),[25.02,-4.15],[12.53,-4.15],[12.53,2.052],...F.slice(4)]:poly
  panels(slab,level<0?[]:cores.slice(0,level?3:2),0,deck,face)
  slab.forEach((a,i)=>side(a,slab[(i+1)%slab.length],-.3,0,edge))
  poly.forEach((a,i)=>{
   const b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
   const P=(u,v)=>[a[0]+(dx*u-dz*v)/len,a[1]+(dz*u+dx*v)/len]
   function wall(l,r,k){
    if(r<=l)return
    const h=k==='window'?.76:height
    block(P(l,0),P(r,0),P(r,.32),P(l,.32),0,h,k?0x93bbc4:edge,0xe2ded1,0xbdb4a4)
    if(k&&full)side(P(l,.12),P(r,.12),h,height-.4,0x748f9f)
   }
   let end=0
   const holes=(windowSpans[level]||[]).filter(v=>v[0]===i).map(([,l,r])=>[l,r,'window'])
   if(!level&&i===0)holes.push([16.885,18.265,'door'])
   if(!level&&i===1)holes.push([8.398,11.962,'door'],[14.965,18.364,'door'])
   for(let [l,r,k] of holes.sort((a,b)=>a[0]-b[0])){
    wall(end,l);if(k==='window')wall(l,r,k);end=r
   }
   wall(end,len)
  })
  if(level<0)garageGeometry(face,false)
  if(level<=0){
   face(0xbdb8aa,[12.55,.015,-4.12],[24.91,level<0?2.98:.015,-4.12],[28.04,level<0?2.98:.015,1.1],[12.55,.015,1.86])
  }
  for(const {x,X,z,Z,k} of walls){
   if(k==='door')continue
   const c=k==='lift'?0x417fa8:k==='shaft'?0xa59983:edge
   box(x,X,z,Z,0,height,c,k==='lift'?0x669bb2:0xddd6c8,k==='lift'?0x42657a:0xb2a999)
  }
  if(focus&&level>0&&typeof furnished!=="undefined"&&furnished)for(const b of items)if(b.y<2)box(b.x,b.X,b.z,b.Z,b.y,Math.min(1.5,b.y+b.h),b.color,b.color,b.color)
  for(const idx of active){
   const {x,X,z,land,mid,toe}=cores[idx],c=idx===3?0xb25342:0xcd8740
   box(x,X,z,land,0,.72,c)
   for(let j=0;j<10;j++){
    let a=land+(toe-land)*j/10,b=a+(toe-land)/10
    box(x,mid,a,b-.016,0,.72-j*.064,c,0x835c38)
    box(mid,X,a,b-.016,0,.72+j*.064,c,0x835c38)
   }
  }
 }
 return {pts:new Float32Array(pts),tri:new Int32Array(tri),groups,tmp:new Float32Array(pts.length)}
}
function layerFrame(mesh,w,h,angle,tilt,magnify,ox,oy){
 const s=Math.sin(angle),c=Math.cos(angle),p=Math.sin(tilt),q=Math.cos(tilt)
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
 for(let i=0;i<mesh.pts.length;i+=3){
  const x=mesh.pts[i],y=mesh.pts[i+1],z=mesh.pts[i+2],u=c*x-s*z,v=p*(s*x+c*z)-q*y
  l=Math.min(l,u);r=Math.max(r,u);t=Math.min(t,v);b=Math.max(b,v)
 }
 const k=(magnify<=1?.86*magnify:.86+.45*(magnify-1))*Math.min(w/(r-l),h/(b-t))
 const depth=new Float32Array(w*h),ids=new Int32Array(w*h),pix=new Uint8ClampedArray(w*h*4)
 projectSun(mesh,w,h,[c*k,0,-s*k,w*(.5+ox)-(l+r)*k/2,s*p*k,-q*k,c*p*k,h*(.5+oy)-(t+b)*k/2,s*q,p,c*q,0],depth,ids)
 const radius=Math.max(1,Math.round(k*.22))
 for(let i=0;i<ids.length;i++){
  if(ids[i]<0)continue
  const rgb=mesh.groups[ids[i]].rgb,j=i*4,d=depth[i]+.35
  let light=1
  if(depth[i-radius*w-radius]>d)light-=.095
  if(depth[i-2*radius*w-radius]>d)light-=.06
  if(depth[i+radius]>d)light-=.055
  if(depth[i-1]>d||depth[i-w]>d)light-=.12
  pix[j]=(rgb>>16)*light;pix[j+1]=(rgb>>8&255)*light;pix[j+2]=(rgb&255)*light;pix[j+3]=255
 }
 return {pix,ids,at:(x,y,z)=>[w*(.5+ox)+k*(c*x-s*z-(l+r)/2),h*(.5+oy)+k*(p*(s*x+c*z)-q*y-(t+b)/2)]}
}
function installLayers(){
 const screen=$('layers'),canvas=$('layerCanvas'),ctx=canvas.getContext('2d'),buttons=$('layerLevels')
 let selected=0,mode='single',angle=-.38,tilt=.96,mag=1,ox=0,oy=0,mesh,frame,raf,timer
 const gap=$('layerGap'),touch=new Map()
 const label=f=>f===7?'Кровля':f<0?'Подвал':(f+1)+' этаж'
 function paintLayers(fast=false){
  if(screen.hidden)return
  screen.dataset.view=[selected,mode,+gap.value,Number(furnished),angle,tilt,mag,ox,oy].map(n=>typeof n==='number'?+n.toFixed(4):n).join(',')
  const ratio=Math.min(devicePixelRatio*1.5,(fast?850:1920)/Math.max(canvas.clientWidth,canvas.clientHeight))
  const w=canvas.width=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=canvas.height=Math.max(1,Math.round(canvas.clientHeight*ratio))
  if(!mesh)mesh=layerMesh(selected,mode,+gap.value)
  frame=layerFrame(mesh,w,h,angle,tilt,mag,ox,oy)
  ctx.putImageData(new ImageData(frame.pix,w,h),0,0)
  if(mode==='single'&&tilt>.58&&!fast){
   const labels=[[-3,-7,'Зал'],[14,-8.6,'Лифт'],[-6.6,-14,'Лестница'],[13.8,-14,'Лестница']]
   if(selected<0)labels.splice(0,1,[-2,-19,'Паркинг · 22 места'],[-26,-8,'Техническое помещение'],[18,-1,'Пандус'],[-34,5,'Лестница'])
   if(selected===0)labels.unshift([18,-11.6,'Холл'])
   if(selected>=0)labels.push([-25.5,14,'Санузлы'],[-27,4,'Лестница'])
   if(selected===7)labels.splice(0,labels.length,[13.8,-14,'Спуск на 7 этаж'])
   const visible=[]
   ctx.save();ctx.scale(ratio,ratio);ctx.textAlign='center';ctx.font='12px Arial'
   for(let [x,z,text] of labels){
    const [X,Z]=frame.at(x,datum(selected)+.8,z).map((a,i)=>a/ratio-(selected===7&&i===1?34:0))
    const L=ctx.measureText(text).width/2+7
    if(X<L||Z<11||X+L>canvas.clientWidth||Z+11>canvas.clientHeight||visible.some(([u,v,l])=>Math.abs(X-u)<L+l+3&&Math.abs(Z-v)<24))continue
    visible.push([X,Z,L]);ctx.fillStyle='#173d35e8';ctx.beginPath();ctx.roundRect(X-L,Z-10,L*2,20,8);ctx.fill()
    ctx.fillStyle='white';ctx.fillText(text,X,Z+4)
   }
   ctx.restore()
  }

 }
 function refresh(){
  if(!raf)raf=requestAnimationFrame(()=>{raf=0;paintLayers(true)})
  clearTimeout(timer);timer=setTimeout(()=>paintLayers(),130)
 }
 function resetView(){angle=-.38;tilt=mode==='stack'?.32:mode==='cut'?.65:.96;mag=1;ox=oy=0}
 function update(){
  $("officeLayer").hidden=selected<1||selected===7;$("officeLayer").onclick=()=>{setOffice(!furnished);update()}
  $("layers").dataset.floor=selected
  $('layerLabel').textContent=label(selected)+' · '+(selected<0?'−':'+')+Math.abs(datum(selected)).toFixed(2).replace('.',',')+' м'+(selected<0?' · 1 931,8 м²':'')
  $('layerVisit').textContent=selected===7?'На кровлю →':'На этаж →'
  $('layerGapRow').hidden=mode!=='stack'
  $('layerHint').textContent=mode==='stack'?'Нажмите на этаж, чтобы открыть его':mode==='cut'?'Показаны выбранный этаж и все уровни ниже':'Охра — лестницы · Синий — лифт'
  for(let b of buttons.children)b.setAttribute('aria-pressed',+b.dataset.level===selected)
  for(let b of screen.querySelectorAll('[data-section]'))b.setAttribute('aria-pressed',b.dataset.section===mode)
  mesh=null;refresh()
 }
 for(let f=-1;f<=7;f++){
  const b=document.createElement('button');b.textContent=f===7?'К':f<0?'−1':f+1;b.dataset.level=f;b.title=label(f);b.setAttribute('aria-label',label(f))
  b.onclick=()=>{selected=f;update()};buttons.append(b)
 }
 for(let b of screen.querySelectorAll('[data-section]'))b.onclick=()=>{mode=b.dataset.section;resetView();update()}
 function openLayers(){
  if(window.nextFloor!==undefined){selected=window.nextFloor;delete window.nextFloor;mode='single';resetView()}
  stopSpin();screen.hidden=false;document.body.classList.add('layering');update()
 }
 function closeLayers(){screen.hidden=true;document.body.classList.remove('layering');touch.clear();draw()}
 $('openLayers').onclick=openLayers;$('endLayers').onclick=closeLayers
 $('layerVisit').onclick=()=>{closeLayers();$('walkBtn').click();visit(selected,selected===0?'hall':'production')}
 $('layerTop').onclick=()=>{mode='single';resetView();tilt=Math.PI/2;angle=0;update()}
 $('layerReset').onclick=()=>{resetView();refresh()}
 function zoomBy(f){mag=Math.min(6,Math.max(.5,mag*f));refresh()}
 $('layerPlus').onclick=()=>zoomBy(1.22);$('layerMinus').onclick=()=>zoomBy(1/1.22)
 gap.oninput=update
 canvas.onwheel=e=>{e.preventDefault();zoomBy(e.deltaY<0?1.12:1/1.12)}
 canvas.oncontextmenu=e=>e.preventDefault()
 let moved=false,x0,y0
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,e);moved=touch.size>1;x0=e.clientX;y0=e.clientY
 }
 function dist(){let [a,b]=touch.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 canvas.onpointermove=e=>{
  let a=touch.get(e.pointerId);if(!a)return
  const dx=e.clientX-a.clientX,dy=e.clientY-a.clientY,multi=touch.size===2,d=multi?dist():0
  touch.set(e.pointerId,e)
  if(Math.hypot(e.clientX-x0,e.clientY-y0)>5)moved=true
  if(multi||e.shiftKey||e.buttons===2){
   ox+=dx/canvas.clientWidth/(multi?2:1);oy+=dy/canvas.clientHeight/(multi?2:1)
   if(d>3)zoomBy(dist()/d)
  }else{angle-=dx*.008;tilt=Math.max(.06,Math.min(Math.PI/2,tilt+dy*.006))}
  refresh()
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>touch.delete(e.pointerId)
 canvas.onpointerup=e=>{
  touch.delete(e.pointerId)
  if(moved||!frame||!mesh||mode==='single')return
  const r=canvas.getBoundingClientRect(),id=frame.ids[Math.floor((e.clientY-r.y)*canvas.height/r.height)*canvas.width+Math.floor((e.clientX-r.x)*canvas.width/r.width)]
  if(id>=0){selected=mesh.groups[id].level;mode='single';resetView();update()}
 }
 window.addEventListener('resize',()=>{if(!screen.hidden)refresh()})
 window.addEventListener('keydown',e=>{
  if(screen.hidden)return
  if(e.key==='Escape')closeLayers()
  if(e.target!==gap&&['ArrowDown','ArrowUp'].includes(e.key)){selected=Math.min(7,Math.max(-1,selected+(e.key==='ArrowUp'?1:-1)));update()}
 },true)
 if(location.hash.startsWith('#layers')){
  const [level,m,g,on,...a]=(location.hash.replaceAll('_','').split('/')[1]||'').split(',')
  const vals=a.map(Number)
  if(floors[+level]&&['single','stack','cut'].includes(m)&&vals.length===5&&vals.every(n=>Number.isFinite(n)&&Math.abs(n)<100)&&vals[2]>0){
   selected=+level;mode=m;gap.value=g;furnished=on==='1';[angle,tilt,mag,ox,oy]=vals
  }
  openLayers()
 }
}
if(typeof document!=='undefined')installLayers()
