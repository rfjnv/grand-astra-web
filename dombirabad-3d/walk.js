// Camera convention: positive yaw clockwise from -Z, positive pitch looks up.
let walking=false,walkingFast=false
const walker={x:0,z:0,heading:0,tilt:0,height:1.68,step:0}
const walkKeys=new Set(),stick={x:0,y:0}
const clampWalk=(v,l,h)=>Math.max(l,Math.min(h,v))
const barriers=[]
function distanceSq(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],t=clampWalk(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1)
 return (x-a[0]-t*dx)**2+(z-a[1]-t*dz)**2
}
for(const [g,c,pts] of faces){
 if(g!=='landscape'||!['#584a39','#94a077','#373e3c'].includes(c))continue
 const X=pts.map(p=>p[0]),Z=pts.map(p=>p[2])
 barriers.push([Math.min(...X),Math.max(...X),Math.min(...Z),Math.max(...Z)])
}
function outsideOK(x,z){
 if(x< -43||x>46||z< -37||z>29)return false
 let inside=false
 for(let i=0;i<F.length;i++){
  let a=F[i],b=F[(i+1)%F.length]
  if(distanceSq(x,z,a,b)<.78**2)return false
  if((a[1]>z)!=(b[1]>z)&&x<a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))inside=!inside
 }
 if(inside)return false
 for(const [X,Z,a,w,d] of obstacles){
  const u=(x-X)*Math.cos(a)+(z-Z)*Math.sin(a),v=(z-Z)*Math.cos(a)-(x-X)*Math.sin(a)
  if(Math.abs(u)<w+.26&&Math.abs(v)<d+.26)return false
 }
 for(const [l,r,t,b] of barriers)if(x>l-.3&&x<r+.3&&z>t-.3&&z<b+.3)return false
 return true
}
function outsideHeight(x,z){
 const E=edges[1],dx=x-F[1][0],dz=z-F[1][1],u=dx*E.a+dz*E.b,n=dx*E.b-dz*E.a
 if(Math.abs(x-sideDoor)<1.2&&z< -16.35&&z> -17.88)return z> -17.36?0:z> -17.62?-.1:-.2
 if(n>0&&n<1.72&&u>=8.068&&u<=12.292)return n<1.49?0:-.16
 if(n>.18&&n<1.185&&u>4.618&&u<8.068)return -.32*(8.068-u)/3.45
 return -.32
}
// Sheet plans give the ramp footprint and levels. The grade and landing are illustrative.
const descent={foot:12.53,head:24.2,left:-4.15,right:1.0,street:-.32}
const gateAxis=(portals[2][0]+portals[2][1])/2
const [gateX,,gateZ]=street(gateAxis,0)
function rampLevel(x){
 const {foot,head,street}=descent
 return datum(-1)+(street-datum(-1))*clampWalk((x-foot)/(head-foot),0,1)
}
function onDescent(x=walker.x,z=walker.z){
 return x>=descent.foot&&z>descent.left&&z<descent.right&&doorCoords(x,z)[1]<=0&&walker.height<2
}
function gateLift(){
 if(storey()>0)return 0
 const d=Math.hypot(walker.x-gateX,walker.z-gateZ)
 const t=clampWalk((7-d)/4,0,1)
 return 2.54*t*t*(3-2*t)
}
// Keep the exterior portal visible on both sides of the gate plane.
function hideFacade(){return indoor()&&!onDescent()&&storey()!==-1}
function seeStreet(){return !indoor()||walker.height>=0||walker.x>7&&walker.z> -5&&visibleRamp()}
function visibleRamp(){
 return onDescent()||storey()<0||gateLift()>0
}
function placeWalker(where){
 if(where==='gate'){
  Object.assign(walker,{x:gateX+8,z:gateZ,heading:-Math.PI/2,tilt:-.12,step:0,height:1.36})
  return
 }
 const [x,,z]=street(6.25,0,23)
 const [a,,b]=street(10.18,0,0)
 const [X,Z,tx,tz,look]=where==='park'?[-1.65,-21.17,2.6,-23.35,-.135]:where==='garden'?[-29,-25.8,-38,-26,.02]:where==='court'?[-4,14,-14,2,.34]:where==='side'?[16,-31,1,-16,.42]:[x,z,a,b,.47]
 Object.assign(walker,{x:X,z:Z,heading:Math.atan2(tx-X,Z-tz),tilt:look,step:0,height:1.68+outsideHeight(X,Z)})
}
function advance(dx,dz){
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1))
 for(let j=0;j<count;j++){
  let {x,z}=walker
  if(accessible(x+dx/count,z+dz/count)){walker.x+=dx/count;walker.z+=dz/count}
  else{
   for(let k=0;k<F.length;k++){
    if(distanceSq(x,z,F[k],F[(k+1)%F.length])>1.1)continue
    const {a,b}=edges[k],along=(dx*a+dz*b)/count
    if(accessible(x+a*along,z+b*along)){walker.x+=a*along;walker.z+=b*along}
    break
   }
   if(x===walker.x&&z===walker.z){
    if(accessible(x+dx/count,z))walker.x+=dx/count
    if(accessible(walker.x,z+dz/count))walker.z+=dz/count
   }
  }
  walker.height=1.68+elevation(walker.x,walker.z)
  walker.step+=Math.hypot(walker.x-x,walker.z-z)*4.4
 }

}
function walkCamera(w,h){
 let {heading,tilt,x,z,height}=walker
 const s=Math.sin(heading),c=Math.cos(heading),t=Math.sin(tilt),v=Math.cos(tilt)
 // Lean towards the glass as the visitor approaches a window and looks out.
 if(indoor()&&storey()>=0&&storey()<7){
  for(const i of [0,1,6]){
   const e=edges[i],dx=x-F[i][0],dz=z-F[i][1],u=dx*e.a+dz*e.b,d=dz*e.a-dx*e.b
   if(d<.5||d>1.03||!windowSpans[storey()].some(([id,l,r])=>id===i&&u>l+.13&&u<r-.13))continue
   const move=(d+.012+.14*clampWalk((-tilt-.65)*1.9,0,1))*clampWalk((1.03-d)/.32,0,1)*clampWalk((s*e.b+c*e.a-.28)/.55,0,1)
   x+=move*e.b;z-=move*e.a
  }
 }
 const R=[c,0,s],U=[-s*t,v,c*t],D=[v*s,t,-v*c]
 const f=Math.min(h*.60,w*.80),near=.025,far=390
 const rows=[R,U,D].map(([i,j,k])=>[i,j,k,-i*x-j*height-k*z])
 const mat=[]
 for(let i=0;i<4;i++)mat.push(2*f/w*rows[0][i],2*f/h*rows[1][i],(far+near)/(far-near)*rows[2][i]-(i===3?2*near*far/(far-near):0),rows[2][i])
 return {rows,mat,f,near,horizon:h/2+Math.tan(tilt)*f}
}
// Additional ground and distant massing belong to the walk only.
const surroundings=[]
// WebGL shares the first faces with the orbit view. Keep its textured site
// at grade and put the basement backstop into the walk-only geometry.
const siteBase=faces.find(([g,c])=>g==='landscape'&&c==='#d1ccbe')
scenery(siteBase[1],...siteBase[2].map(([x,,z])=>[x,-3.7,z]))
function scenery(color,...p){surroundings.push(['context',color,p,6])}
for(const [l,r,b,t] of [[-200,200,-200,-16.35],[-200,200,16.35,200],[-200,-28.173,-16.35,16.35],[28.176,200,-16.35,16.35]])scenery('#b6b6a6',[l,-.43,b],[r,-.43,b],[r,-.43,t],[l,-.43,t])
for(const [l,r,c] of [[0,1.8,'#d2cfc6'],[1.8,10.2,'#656666'],[10.2,11.7,'#d2cfc6']])scenery(c,street(-150,-.35,l),street(150,-.35,l),street(150,-.35,r),street(-150,-.35,r))
for(let k=-35;k<36;k++)if(k< -5||k>6)scenery('#eeeae0',street(k*3.6,-.335,5.95),street(k*3.6+1.55,-.335,5.95),street(k*3.6+1.55,-.335,6.05),street(k*3.6,-.335,6.05))
for(let i=0;i<80;i++){
 const p=i*Math.PI/40,q=p+Math.PI/40,r=97+Math.sin(i*78)*9,h=6+5*(1+Math.cos(i*637))
 const a=r*Math.sin(p),b=r*Math.cos(p),c=r*Math.sin(q),d=r*Math.cos(q)
 scenery(['#c3c6c5','#d1ccc1','#c4c8ca'][i%3],[a,-1,b],[c,-1,d],[c,h,d],[a,h,b])
 scenery('#b1b8b7',[a,-1,b],[a*1.24,-1,b*1.24],[a*1.24,h,b*1.24],[a,h,b])
 scenery('#aeb7b7',[c,-1,d],[c*1.24,-1,d*1.24],[c*1.24,h,d*1.24],[c,h,d])
}
// Sheet 2 basement registered to grid 9 and row Ж. Floor index -1 = basement.
const basement=[[-41.98,-30.02],[-11.94,-30.02],[-8.23,-26.73],[11.49,-26.73],[28.18,1.13],[12.53,2.05],[-12.57,2.05],[-12.57,16.35],[-35.66,16.35],[-35.66,-16.55],[-41.98,-16.55]]
// Basement revision, registered to the 6 m column grid. Positions are schematic.
const garageDivider=-17.47
const garageBays=[]
function garageRow(start,count,z,dir){
 for(let i=0;i<count;i++)garageBays.push({x:start+3*i,z,dir})
}
garageRow(-15.97,2,-27.18,1)
garageRow(-9.97,8,-23.94,1)
garageRow(-3.97,6,-13.36,1)
garageRow(-9.97,4,-7.08,-1)
for(const z of [-8.65,-5.72])garageBays.push({x:9.41,z,dir:0})
const garageTurns=[[12.7,-19.38],[-14.47,-19.38],[-14.47,-1.55],[12.35,-1.55]]
function garageHit(x,z){
 return garageBays.some(b=>Math.abs(x-b.x)<(b.dir?1.09:2.36)&&Math.abs(z-b.z)<(b.dir?2.36:1.09))
}
// Local coordinates: longitudinal, height, lateral. Reuse for both cutaways and rooms.
function garageGeometry(emit,detail){
 const paint=0xfff6d9,glass=0x263643
 if(!detail){
  const zone=[[garageDivider,-29.97],[-12,-29.97],[-8.25,-26.68],[11.43,-26.68],[24.83,-4.17],[12.53,-4.17],[12.53,1.99],[garageDivider,1.99]]
  panels(zone,[],.009,0xb8c5c4,emit)
 }
 const colors=[0xf1ede2,0x485960,0x284461,0xb7bbb9,0x903634,0xe3e0da,0x637783,0x31373e]
 for(const [i,{x,z,dir}] of garageBays.entries()){
  const point=([u,h,v])=>dir?[x-dir*v,h,z+dir*u]:[x-u,h,z-v]
  const panel=(c,...p)=>emit(c,...p.map(point))
  const rect=(c,l,r,a,b,h)=>panel(c,[l,h,a],[r,h,a],[r,h,b],[l,h,b])
  for(const s of [-1,1])rect(paint,-2.43,2.43,s*1.32-.045,s*1.32+.045,.018)
  rect(paint,-2.46,-2.37,-1.36,1.36,.018)
  rect(0x454849,-2.06,2.06,-.96,.96,.022)
  const color=colors[(i*3+Math.floor(i/6))%colors.length],roof=i%3===0?1.61:1.44
  const ring=(l,r,h,w)=>[[l,h,-w],[r,h,-w],[r,h,w],[l,h,w]]
  const base=ring(-2.09,2.09,.18,.82),belt=ring(-2.14,2.14,.78,.87)
  const sill=ring(-1.73,1.24,.91,.84),top=ring(-1.27,.57,roof,.69)
  for(let j=0;j<4;j++){
   const k=(j+1)%4
   for(const [a,b,c] of [[base,belt,color],[belt,sill,color],[sill,top,glass]])
    panel(c,a[j],a[k],b[k],b[j])
  }
  panel(color,...top)
  if(!detail)continue
  for(const s of [-1,1]){
   const lamp=(u,h,v)=>[s*u,h,s*v]
   for(const d of [-1,1])panel(s>0?0xfff5dc:0xb82b24,lamp(2.135,.58,d*.4),lamp(2.135,.58,d*.8),lamp(2.15,.75,d*.8),lamp(2.15,.75,d*.4))
   panel(0xf1eee5,lamp(2.12,.39,-.24),lamp(2.12,.39,.24),lamp(2.135,.51,.24),lamp(2.135,.51,-.24))
   panel(0x181f24,[-.44,.91,.85*s],[-.34,.91,.85*s],[-.34,roof,.7*s],[-.44,roof,.7*s])
   for(const u of [-1.34,1.34]){
    const circle=(v,r)=>Array.from({length:12},(_,j)=>[u+r*Math.cos(j*Math.PI/6),.32+r*Math.sin(j*Math.PI/6),v*s])
    const tire=circle(.9,.32),inner=circle(.69,.32)
    for(let j=0;j<12;j++)panel(0x202326,tire[j],tire[(j+1)%12],inner[(j+1)%12],inner[j])
    panel(0x161a1d,...tire);panel(0xadb5b8,...circle(.91,.21));panel(0x59656c,...circle(.92,.105))
   }
  }
 }
 for(let i=1;i<garageTurns.length;i++){
  const [x,z]=garageTurns[i-1],[X,Z]=garageTurns[i],len=Math.hypot(X-x,Z-z)
  const dx=(X-x)/len,dz=(Z-z)/len
  const p=(u,v)=>[x+dx*u-dz*v,.023,z+dz*u+dx*v]
  for(const t of [.28*len,.72*len]){
   emit(0xeeb653,p(t+1.1,0),p(t-.1,.53),p(t-.1,-.53))
   emit(0xeeb653,p(t-.1,.14),p(t-1.3,.14),p(t-1.3,-.14),p(t-.1,-.14))
  }
 }
}
const cores=[
 {x:12.53,X:15.03,z:-16.15,toe:-12.82,end:-11.59,exit:1},
 {x:-8.03,X:-5.28,z:-16.15,toe:-12.82,end:-11.59,exit:-1},
 {x:-27.97,X:-25.47,z:2.75,toe:6.12,end:7.25,exit:1},
 {x:-35.47,X:-32.97,z:2.75,toe:6.12,end:7.25,exit:1}
]
for(let c of cores){c.mid=(c.x+c.X)/2;c.land=c.z+1.05}
const floors={}
function datum(f){return f===-1?-3.30:levels[f]}
function floorPlan(f){
 const walls=[],cols=[],fixtures=[],poly=f<0?basement:F
 function box(x,X,z,Z,k='wall'){walls.push({x,X,z,Z,k})}
 function V(x,z,Z,door=NaN,w=.97,k='wall'){
  if(isNaN(door))box(x-.075,x+.075,z,Z,k)
  else{V(x,z,door-w/2);V(x,door+w/2,Z);box(x-.08,x+.08,door-w/2,door+w/2,'door')}
 }
 function H(z,x,X){box(x,X,z-.075,z+.075)}
 function column(x,z){cols.push([x,z]);box(x-.2,x+.2,z-.2,z+.2,'col')}
 const axis=[-23.47,-17.47,-11.47,-5.47,.53,6.53,12.53,17.53]
 for(let z of [-10.15,-4.15])for(let x of axis)column(x,z)
 for(let x of [-23.47,-17.47])for(let z of [2.75,9.75])column(x,z)
 for(let z of [-16.15,1.85])for(let x of axis)column(x,z)
 column(20.74,-10.15);column(24.07,-4.15)
 if(f<0){
  V(garageDivider,-30.02,2.05)
  for(let x of [-39.97,-33.97,-27.97,...axis]){
   if(x<12)column(x,-22.75)
   if(x< -26)column(x,-16.75)
   if(x>=-34&&x< -26)for(let z of [-16.15,-10.15,-4.15,1.85,9.75])column(x,z)
  }
  for(let x of [-33.97,-27.97,-23.47,-17.47,-11.47,-5.47,.53,6.53])column(x,-16.75)
 }else{
  box(-14.22,-11.72,-15.91,-13.41,'shaft')
  box(-27.72,-25.22,10.02,12.52,'shaft')
  H(13.2,-27.98,-23.55);H(14.55,-27.98,-23.55)
  for(let z of [13.2,14.55]){
   V(-23.55,z,z+1.32,z+.66,.87)
   V(-25.52,z,z+1.32,z+.66,.73)
   V(-26.72,z,z+1.32,z+.65,.72)
   fixtures.push([-27.4,z+.66],[-26.12,z+.66],[-24.56,z+.28])
  }
 }
 // Shaft 2 x 2 m plus vestibule. Entrance on east.
 box(12.82,15.18,-9.85,-7.49,'lift')
 H(-9.77,15.18,16.36);H(-7.56,15.18,16.36)
 V(16.31,-9.77,-7.56,-8.66,1.02)
 if(f===0){
  V(12.53,-16.15,1.85)
  H(-4.15,12.53,24.23)
  H(-13.15,15.03,19.33)
  V(15.08,-16.13,-13.15,-13.71,.9)
  H(-9.99,12.53,15.23);V(15.23,-11.59,-10,-10.78,.88)
  H(-7.23,12.53,15.23);H(-5.65,12.53,15.23)
  V(15.23,-7.23,-4.12,-6.38,.92)
  for(let k=0;k<3;k++){
   let x=12.62+.87*k
   V(x,-5.65,-4.19);fixtures.push([x+.43,-4.65])
  }
  fixtures.push([13.3,-6.96],[14.25,-6.96])
 }
 const active=f<0?[0,1,3]:[0,1,2]
 for(let id of active){
  let {x,X,z,toe,end,exit}=cores[id]
  V(x,z,exit===1?end:toe);V(X,z,exit===1?toe:end)
  H(end,x,X);H(z,x,X)
 }
 return {poly,walls,active,cols,fixtures}
}
for(let f=-1;f<7;f++)floors[f]=floorPlan(f)
// Concept enclosure around the existing stair and lift shaft on section G–Zh.
const roofStair=cores[0]
const roofEntry={x:12.25,X:15.42,z:-16.04,Z:-7.28,left:-12.19,right:-10.65}
const roofView=[8.45,-10.35,1.33,.025]
const roofWalls=(()=>{
 const {x,X,z,Z,left,right}=roofEntry
 return [
  {x,X:x+.17,z,Z:left},{x,X:x+.17,z:right,Z},
  {x:X-.17,X,z,Z},{x:x+.17,X:X-.17,z,Z:z+.16},
  {x:x+.17,X:X-.17,z:-10.02,Z,k:'shaft'}
 ]
})()
floors[7]={poly:F,cols:[],fixtures:[],active:[0],walls:roofWalls}
function roofDoorSlide(){
 if(walker.height<datum(7)+.4)return 0
 const {x,left,right}=roofEntry
 const d=Math.hypot(walker.x-x,Math.max(left-walker.z,walker.z-right,0))
 const t=clampWalk((2.05-d)/1.39,0,1)
 return 1.65*t*t*(3-2*t)
}
function roofBlocked(x,z){
 const c=roofStair
 if(F.some((a,i)=>distanceSq(x,z,a,F[(i+1)%F.length])<.61**2))return true
 if(roofWalls.some(b=>x>b.x-.21&&x<b.X+.21&&z>b.z-.21&&z<b.Z+.21))return true
 if(z>=c.z-.22&&z<c.toe+.22&&x>c.x-.22&&x<c.X+.22){
  if(z<c.toe-.34||x<c.mid+.2||x>c.X-.2)return true
 }
 return false
}
function roofDetails(emit,parapet=true,leaf=emit){
 const {x,X,z,Z,left,right}=roofEntry,h=datum(7)
 const stone=0xe0d0bb,metal=0x363b3d,trim=0x656568
 function box(a,b,u,v,l,r,c,send=emit){
  const p=[[a,h+l,u],[b,h+l,u],[b,h+l,v],[a,h+l,v]],q=p.map(([i,,j])=>[i,h+r,j])
  send(c,...q.slice().reverse());send(c,...p)
  p.forEach((w,i)=>{const j=(i+1)%4;send(c,w,q[i],q[j],p[j])})
 }
 if(parapet)for(const {P,L} of edges){
  emit(stone,P(0,h),P(L,h),P(L,H),P(0,H))
  emit(0xece2d1,P(0,H),P(L,H),P(L,H,-.32),P(0,H,-.32))
  emit(0xb6ac9c,P(0,h,-.32),P(L,h,-.32),P(L,H,-.32),P(0,H,-.32))
 }
 for(const b of roofWalls)box(b.x,b.X,b.z,b.Z,0,2.58,stone)
 box(x,x+.17,left,right,2.21,2.58,stone)
 // Concealed ceiling, sloped standing-seam cap and a separate drip edge.
 box(x-.14,X+.14,z-.13,Z+.16,2.58,2.71,metal)
 const cap=(a,b,l,r,c)=>{
  const top=(i,j,k)=>[i,h+k+(X+.14-i)*.045,j]
  const p=[[a,z-.13],[b,z-.13],[b,Z+.16],[a,Z+.16]]
  emit(c,...p.map(([i,j])=>top(i,j,r)).reverse())
  p.forEach(([i,j],n)=>{const [u,v]=p[(n+1)%4];emit(c,top(i,j,l),top(i,j,r),top(u,v,r),top(u,v,l))})
 }
 cap(x-.14,X+.14,2.54,2.72,0x595c5b)
 for(let i=0;i<=6;i++)cap(x-.13+i*.57,x-.11+i*.57,2.72,2.748,0x747775)
 box(x-1.47,x,left-.33,right+.33,2.34,2.45,metal)
 box(x-1.36,x-.07,left-.23,right+.23,2.32,2.34,0xc7ad85)
 box(x-1.28,x-1.24,left-.16,right+.16,2.306,2.32,0xffecc3)
 box(x-.09,x+.18,left-.09,right+.09,2.16,2.3,metal)
 for(const u of [left,right])box(x-.04,x+.19,u-.04,u+.04,0,2.16,metal)
 box(x-.11,x-.05,left-.03,right+.03,.008,2.15,metal,leaf)
 for(const a of [x-.118,x-.048]){
  box(a,a+.006,left+.07,right-.07,.09,2.07,0x50575a,leaf)
  box(a-.002,a+.009,left+.16,right-.16,1.39,1.91,0x233844,leaf)
  box(a-.023,a+.025,left+.14,left+.18,.81,1.24,0xb9b7ac,leaf)
 }
 box(x+.52,X-.52,-11.56,-11.37,2.52,2.58,0xffedc8)
 // Shadow joints and louvres over the shaft.
 for(const u of [x-.018,X+.002]){
  const v=u<x?u-.055:u+.055
  box(u,u+.016,-9.51,-7.79,1.41,2.23,metal)
  for(let i=0;i<8;i++)box(Math.min(u,v),Math.max(u,v)+.016,-9.48,-7.82,1.45+i*.1,1.48+i*.1,trim)
  for(const j of [-14.41,-12.77,-10.02,-8.62])box(u,u+.016,j,j+.016,.04,2.58,0xb9aa95)
 }
 box(X,X+.025,-15.64,-10.55,1.72,2.29,metal)
 for(let j=0;j<4;j++)box(X+.025,X+.036,-15.59+j*1.26,-14.4+j*1.26,1.77,2.24,0x455861)
 // Guard the unused half of the opening inside the landing.
 const c=roofStair
 for(const a of [c.x,c.mid])box(a-.025,a+.025,c.toe-.02,c.toe+.03,0,1.09,metal)
 for(const y of [.48,1.09])box(c.x-.03,c.mid+.03,c.toe-.03,c.toe+.03,y,y+.055,metal)
}
// Transfers at landings keep the approved exterior skin unchanged.
const yardLinks=[
 [0,'stairs',13.78,-18.3,'К лестнице у лифта'],
 [0,'central',-6.65,-18.3,'К центральной лестнице'],
 [0,'west',-30,8.5,'В левое крыло'],
 [-1,'west',-34,6.85,'В подвал']
]
function yardLink(){
 const inside=indoor()
 for(const [f,spot,x,z,label] of yardLinks){
  if(!inside&&Math.hypot(walker.x-x,walker.z-z)<1.85)return {label,f,spot}
  const c=cores[spot==='stairs'?0:spot==='central'?1:f<0?3:2]
  if(inside&&storey()===f&&Math.abs(walker.height-datum(f)-1.68)<.12&&
    Math.hypot(walker.x-c.mid,walker.z-c.toe-.56)<1.38)return {label:'Выйти во двор',x,z}
 }
}
function yardTransfer(t){
 if(t.spot)roomAt(t.f,t.spot)
 else Object.assign(walker,{x:t.x,z:t.z,heading:t.x< -28?-Math.PI/2:0,tilt:-.05,height:outsideHeight(t.x,t.z)+1.68})
}
function doorCoords(x,z){
 const {a,b}=edges[1],dx=x-F[1][0],dz=z-F[1][1]
 return [dx*a+dz*b,dx*b-dz*a]
}
function inPlan(x,z,poly=F){
 let yes=false
 for(let i=0;i<poly.length;i++){
  const [a,b]=poly[i],[c,d]=poly[(i+1)%poly.length]
  if((b>z)!=(d>z)&&x<a+(c-a)*(z-b)/(d-b))yes=!yes
 }
 return yes
}
function storey(){const y=walker.height-1.68;return y< -1.65?-1:clampWalk(Math.round(y/5.3),0,7)}
function indoor(){return inPlan(walker.x,walker.z,floors[storey()].poly)}
function stairs(x,z){return cores.find(c=>x>=c.x&&x<=c.X&&z<c.toe&&z>=c.z)}
function elevation(x,z){
 const y=walker.height-1.68,f=storey()
 if(onDescent(x,z))return rampLevel(x)
 if(!inPlan(x,z,floors[f].poly))return outsideHeight(x,z)
 const c=stairs(x,z)
 if(!c||f===7&&c!==roofStair||f<0&&c===cores[2])return datum(f)
 const d=z<=c.land?1:(c.toe-z)/(c.toe-c.land),phase=(x<c.mid?d:2-d)*.5
 let best=Infinity
 for(let k=c===cores[2]?0:-1;k<(c===cores[3]?0:c===roofStair?7:6);k++){
  const h=datum(k)+(datum(k+1)-datum(k))*phase
  if(Math.abs(h-y)<Math.abs(best-y))best=h
 }
 return best
}
function blocked(f,x,z){
 if(f===7)return roofBlocked(x,z)
 if(f<0&&garageHit(x,z))return true
 if(f>0&&typeof furnished!=="undefined"&&furnished&&officeHit(x,z))return true
 const {poly,walls}=floors[f]
 for(let i=0;i<poly.length;i++)if(distanceSq(x,z,poly[i],poly[(i+1)%poly.length])<(f>=0&&i===1?.62:.39)**2)return true
 if(walls.some(b=>b.k!=='door'&&x>b.x-.195&&x<b.X+.195&&z>b.z-.195&&z<b.Z+.195))return true
 return cores.some(c=>z>=c.land-.195&&z<c.toe+.16&&Math.abs(x-c.mid)<.19)
}
function accessible(x,z){
 const f=storey(),poly=floors[f].poly,[u,n]=doorCoords(x,z)
 if(f<=0){
  const inGate=Math.abs(u-gateAxis)<1.18
  if(n>0&&n<1.25&&inGate&&Math.abs(walker.height-1.36)<.23)return true
  if(onDescent(x,z)){
   if(z<descent.left+.42||z>descent.right-.42)return false
   if(n>-.91&&!inGate)return false
   if(!onDescent()&&inPlan(walker.x,walker.z)&&!(f===-1&&walker.x<=descent.foot))return false
   return Math.abs(rampLevel(x)+1.68-walker.height)<.23
  }
  if(onDescent()&&x>=descent.foot&&!(n>0&&inGate))return false
 }
 if(f===0&&Math.abs(x-sideDoor)<.46&&Math.abs(z+16.35)<1.35)return true
 if(f===0&&Math.abs(u-10.18)<.85&&Math.abs(n)<1.42)return true
 if(!inPlan(x,z,poly))return f===0&&outsideOK(x,z)
 if(blocked(f===7&&walker.height<datum(7)+1.679?6:f,x,z))return false
 const c=stairs(x,z)
 if(c===cores[3])return false
 if(x>=descent.foot&&z>descent.left&&f<=0)return false
 if(f===0&&x>12.45&&z> -4.32)return false
 return Math.abs(elevation(x,z)-(walker.height-1.68))<.23
}
function roomAt(f,spot){
 let x,z,h=0,t=-.07
 if(f===7){
  Object.assign(walker,{x:roofView[0],z:roofView[1],height:datum(7)+1.68,heading:roofView[2],tilt:roofView[3],step:0})
  return
 }
 if(f===-1&&['park','garden','street','hall'].includes(spot))spot='production'
 if(spot==='street'||spot==='exit'){
  const [X,,Z]=street(f?12.1:4.28,0,-.69),[a,,b]=street(10.18,0,-2.5)
  x=spot==='exit'?a:X;z=spot==='exit'?b:Z;h=Math.atan2(edges[1].b,edges[1].a);t=spot==='exit'?-.09:-Math.atan2(levels[f]+1.8,8)
 }else if(spot==='park'){x=5.31;z=-15.67;t=-Math.atan2(levels[f]+1.8,6)}
 else if(spot==='garden'){x=-20.54;z=-15.67;h=-.17;t=-Math.atan2(levels[f]+1.8,9)}
 else if(['stairs','central','west'].includes(spot)){
  const c=cores[spot==='stairs'?0:spot==='central'?1:f<0?3:2]
  x=c.mid+(f===6&&c!==roofStair?.58:-.58);z=c.toe+.56;t=f===6&&c!==roofStair?-.6:.24
 }else if(spot==='lift'){x=17.57;z=-8.66;h=-Math.PI/2}
 else if(f<0&&spot==='technical'){x=-21;z=-2;h=-2.4}
 else if(f<0&&spot==='production'){x=-14.47;z=-1.55;h=1.02;t=-.15}
 else if(spot==='production'){x=6.53;z=-7;h=-1.57}
 else if(spot==='wc'){x=-21.92;z=13.9;h=-1.57}
 else if(spot==='ramp'){x=11;z=gateZ;h=Math.PI/2;t=.11}
 else {const p=street(10.18,0,-2.15);x=p[0];z=p[2];h=Math.atan2(14-x,z+11)}
 Object.assign(walker,{x,z,height:datum(f)+1.68,heading:h,tilt:t,step:0})
}
const windowSpans=Array.from({length:7},()=>[])
// Horizontal scan strips cut the stairwells out of the slabs.
function panels(poly,holes,h,c,emit=scenery){
 const zs=[...new Set([...poly.map(p=>p[1]),...holes.flatMap(b=>[b.z,b.toe])])].sort((a,b)=>a-b)
 for(let i=1;i<zs.length;i++){
  const z=zs[i-1],Z=zs[i],m=(z+Z)/2,spans=[]
  poly.forEach(([x,b],j)=>{
   const [X,d]=poly[(j+1)%poly.length]
   if((b>m)!=(d>m))spans.push(v=>x+(X-x)*(v-b)/(d-b))
  })
  for(const q of holes)if(m>q.z&&m<q.toe)spans.push(()=>q.x,()=>q.X)
  spans.sort((a,b)=>a(m)-b(m))
  for(let j=0;j<spans.length;j+=2){
   const a=spans[j],b=spans[j+1]
   emit(c,[a(z),h,z],[b(z),h,z],[b(Z),h,Z],[a(Z),h,Z])
  }
 }
}
{
   const [l,r]=portals[2],top=descent.street
   // A single moving liner overlaps both guides and seals the joints between slats.
   const seal=(u,h)=>street(u,h,-.56)
   surroundings.push(['gateLiner','#323336',[
    seal(l+.1,top),seal(r-.1,top),seal(r-.1,2.22),seal(l+.1,2.22)
   ],6])
}
const linerIndex=faces.length+surroundings.findIndex(([group])=>group==='gateLiner')
const floorStarts=[]
function construct(){
 const wall='#e1ded5',rim='#293439',base='#afa99d'
 function slab(x,X,z,Z,y,c){scenery(c,[x,y,z],[X,y,z],[X,y,Z],[x,y,Z])}
 function cube(x,X,z,Z,y,Y,c,shade='#b4b2aa'){
  slab(x,X,z,Z,Y,c);slab(x,X,z,Z,y,'#a9a69d')
  for(let a of [x,X])scenery(shade,[a,y,z],[a,y,Z],[a,Y,Z],[a,Y,z])
  for(let b of [z,Z])scenery(c,[x,y,b],[X,y,b],[X,Y,b],[x,Y,b])
 }
 for(let f=-1;f<=7;f++){
  floorStarts.push(faces.length+surroundings.length)
  const y=datum(f),H=f===-1?3:5,plan=floors[f]
  const holes=f<0?[]:f===7?[roofStair]:cores.slice(0,f===0?2:3)
  const underside=y-.3
  for(let h of [y,underside]){
   const c=h===y?(f<0?'#a0a3a1':'#c7c3b9'):'#eeeae1'
   if(f===0){
    // Match the opening to both ramp walls, including the narrow return at the rear.
    const {foot,left,right}=descent
    const at=z=>[F[1][0]+(z-F[1][1])*edges[1].a/edges[1].b,z]
    panels([...F.slice(0,2),at(left),[foot,left],[foot,right],at(right),...F.slice(2)],holes,h,c)
    if(h===0)scenery('#bab5ab',[foot,underside,left],[foot,0,left],[foot,0,right],[foot,underside,right])
   }else panels(f<0?basement:F,holes,h,c)
  }
  if(f===-1){
   // The extension runs under the garden. Step its soffit below the paving only here.
   const join=[F[1],F[0],[F[0][0],16.35]]
   panels([...basement.slice(0,4),...join,...basement.slice(8)],[],-.47,'#eeeae1')
   for(let j=1;j<join.length;j++){
    const [x,z]=join[j-1],[X,Z]=join[j]
    scenery('#bab5ab',[x,-.47,z],[X,-.47,Z],[X,-.3,Z],[x,-.3,z])
   }
  }

  // Close the exposed slab edges around each stair opening.
  for(const {x,X,z,toe} of holes){
   for(const u of [x,X])scenery('#b9b5ae',[u,underside,z],[u,y,z],[u,y,toe],[u,underside,toe])
   for(const v of [z,toe])scenery('#b9b5ae',[x,underside,v],[X,underside,v],[X,y,v],[x,y,v])
  }
  if(f===7){
   const surface=group=>(c,...pts)=>surroundings.push([group,'#'+c.toString(16).padStart(6,'0'),pts,6])
   roofDetails(surface('context'),true,surface('roofDoor'))
   break
  }
  for(let b of plan.walls){
   const {x,X,z,Z,k}=b
   if(k==='door'){
    cube(x,X,z,Z,y+2.16,y+H,wall)
    for(let v of [z,Z-.045])cube(x-.018,X+.018,v,v+.045,y,y+2.16,rim,rim)
    cube(x-.018,X+.018,z,Z,y+2.1,y+2.16,rim,rim)
    slab(x-.05,X+.05,z,Z,y+.012,'#958770')
   }else if(k==='lift'){
    cube(x,X,z,Z,y,y+H,'#bbbdb6','#b9bcb8')
    cube(X,X+.04,-9.32,-8.02,y,y+2.32,rim,rim)
    for(let v of [-9.26,-8.66])cube(X+.04,X+.06,v,v+.587,y+.02,y+2.25,'#868d8c','#788785')
    cube(X+.06,X+.075,-8.91,-8.41,y+2.39,y+2.58,rim,rim)
    cube(X+.076,X+.09,-8.8,-8.52,y+2.46,y+2.5,'#cca455','#d4ae6b')
   }else{
    // Keep the perimeter column finish and skirting behind the exterior skin.
    const back=f>=0&&k==='col'?Math.max(z,F[0][1]+.05):z
    // Clip interior finishes to the ramp lining without moving structural axes.
    const rearLimit=X>F[3][0]?F[3][1]+(X-F[3][0])*edges[2].b/edges[2].a:F[3][1]
    const limit=k==='col'&&X>F[4][0]?rearLimit-.045:Z
    const front=f<=0&&x>=descent.foot-.21&&Math.abs(Z-descent.left)<.3&&z<descent.left?descent.left-.012:Math.min(limit,Z)
    if(front<=back)continue
    const cap=f<0&&(back<F[0][1]||x<F[0][0])?-.47:y+H
    cube(x,X,back,front,y,cap,k==='shaft'?'#969d9a':'#e4e1d9',k==='shaft'?'#808a88':'#c2bfb7')
    cube(x-.008,X+.008,back-.008,front+.008,y,y+.115,'#a39784','#938d80')
   }
  }
  for(const [x,z] of plan.fixtures){
   cube(x-.17,x+.17,z-.18,z+.18,y,y+.43,'#f9f9f4','#dbdfdf')
   slab(x-.11,x+.11,z-.117,z+.117,y+.435,'#b1c3c4')
  }
  for(let x of [-23.47,-17.47,-11.47,-5.47,.53,6.53,17.53]){
   cube(x-.13,x+.13,-11.26,f<0&&x>descent.foot?descent.left:x< -12.57?16.15:1.47,y+H-.4,y+H,'#dedbd2')
  }
  for(let z=-10.15;z<2;z+=3)slab(-27.96,12.4,z,z+.017,y+.006,'#aba89e')
  if(f<0){
   garageGeometry((rgb,...p)=>scenery('#'+rgb.toString(16).padStart(6,'0'),...p.map(([x,h,z])=>[x,y+h,z])),true)
   for(const z of [-19.38,-1.55])for(const x of [-14.47,-8.47,-2.47,3.53,9.53]){
    const h=z< -17?-.54:-.37
    cube(x-1,x+1,z-.095,z+.095,h,h+.055,'#d6d5cd')
    slab(x-.97,x+.97,z-.08,z+.08,h-.01,'#fff7dc')
   }
   basement.forEach(([x,z],i)=>{
    let [X,Z]=basement[(i+1)%basement.length]
    // Shared edges instead of a second surface at identical depth.
    const finish=i%2?'#aeb4b2':'#c4c4bc'
    const band=(bottom,top,color)=>scenery(color,[x,bottom,z],[X,bottom,Z],[X,top,Z],[x,top,z])
    band(y,y+1,finish)
    band(y+1,y+1.16,'#52716b')
    band(y+1.16,i<=2||i>=8?-.47:-.3,finish)
   })
   // Ramp and flat apron meet the skew facade at the gate.
   const {foot,head,left,right,street:top}=descent
   const end=z=>F[1][0]+(z-F[1][1])*edges[1].a/edges[1].b
   const level=x=>rampLevel(x)+.008
   const point=(x,z,dy=0)=>[x,level(x)+dy,z]
   scenery('#eeeae1',[foot,4.995,left],[end(left),4.995,left],[end(right),4.995,right],[foot,4.995,right])
   scenery('#858580',point(foot,left),point(head,left),point(head,right),point(foot,right))
   scenery('#95958f',point(head,left),point(end(left),left),point(end(right),right),point(head,right))
   for(const z of [left,right]){
    const side=z===left?1:-1
    for(const [a,b] of [[foot,head],[head,end(z)]]){
     scenery('#d2d0c7',[a,y,z],[b,y,z],[b,5,z],[a,5,z])
     const k=z+side*.015,stop=b===head?b:end(k)-.04
     scenery('#716e66',point(a,k),point(stop,k),point(stop,k,.18),point(a,k,.18))
     scenery('#b38a46',point(a,k,.77),point(stop,k,.77),point(stop,k,.85),point(a,k,.85))
     const v=z+side*.28
     scenery('#f5ebc9',point(a,v,.008),point(b===head?b:end(v)-.04,v,.008),point(b===head?b:end(v+side*.09)-.04,v+side*.09,.008),point(a,v+side*.09,.008))
    }
   }
   for(let x=foot+.45;x<head;x+=.55)
    scenery('#737470',point(x,left+.4,.003),point(x+.035,left+.4,.003),point(x+.035,right-.4,.003),point(x,right-.4,.003))
   for(const x of [14,18,22]){
    cube(x-.06,x+.06,-2.72,-.42,4.88,4.98,'#fff6db','#eae4cf')
   }
   // Close the lining against the sloped frontage and both shutter tracks.
   const [l,r]=portals[2],back=-.64
   const along=z=>(z-F[1][1]+edges[1].a*back)/edges[1].b
   const a=along(left),b=along(right)
   const lining=(u,v,h,H)=>scenery('#ccc8bf',street(u,h,back),street(v,h,back),street(v,H,back),street(u,H,back))
   lining(a,b,2.22,5)
   for(const [u,v] of [[l+.14,l+.21],[r-.21,r-.14]])
    scenery('#393737',street(u,top,back),street(v,top,back),street(v,2.22,back),street(u,2.22,back))
   lining(a,l+.14,top,2.22)
   lining(r-.14,b,top,2.22)
   for(const u of [l+.14,r-.14])
    scenery('#494641',street(u,top,back),street(u,top,-.22),street(u,2.22,-.22),street(u,2.22,back))
   // Only bridge the gap behind the existing housing soffit.
   const rear=rollingGate.rear
   scenery('#181616',street(l+.14,2.22,back),street(r-.14,2.22,back),street(r-.14,2.22,rear),street(l+.14,2.22,rear))

  }
  if(f>=0)for(let i=0;i<7;i++){
   const {L,P}=edges[i]
   const depth=i===1?-.55:-.18
   function rect(l,r,b,t,c,d=depth){
    // Mitre the two inside finishes at the acute corner beside the shutter.
    const a=edges[1],q=edges[2],dot=a.a*q.a+a.b*q.b,cross=a.a*q.b-a.b*q.a
    if(i===1&&r===L)r-=(d*dot+.18+depth-d)/cross
    if(i===2&&l===0)l=(d*dot+.55+depth-d)/cross
    scenery(c,P(l,y+b,d),P(r,y+b,d),P(r,y+t,d),P(l,y+t,d))
   }
   let end=0
   function opening(l,r,b,t,door=false){
    if(!door)windowSpans[f].push([i,l,r])
    rect(end,l,0,5.00,wall)
    rect(end,l,0,.14,base,depth-.014)
    if(b>0)rect(l,r,0,b,wall)
    rect(l,r,t,5.00,wall)
    for(let a of [l,r])scenery('#aba799',P(a,y+b,depth),P(a,y+t,depth),P(a,y+t,.06),P(a,y+b,.06))
    for(let a of [b,t])scenery(a===b?'#f4f2ec':base,P(l,y+a,depth),P(r,y+a,depth),P(r,y+a,.052),P(l,y+a,.052))
    for(let a of [l,r-.07])rect(a,a+.07,b,t,rim)
    rect(l,r,t-.09,t,rim)
    if(!door){
     rect(l,r,b,b+.07,rim)
     let m=l+(r-l)*(i===1?.616:.5)
     rect(m-.049,m+.049,b,t,rim);rect(m-.046,m+.046,b,t,rim,.057)
     if(i===1)rect(m,r,b+(t-b)*.34,b+(t-b)*.34+.09,rim)
    }else{
     if(i===0){end=r;return}
     rect(l,r,2.6,2.73,rim)
     for(let a of [l+.52,r-.62])rect(a,a+.1,0,t,rim)
    }
    end=r
   }
   if(i===0)for(let m of [1.48,4.7,7.92,11.14,14.36,17.575,21.525,24.45,27.37,30.29,33.21,36.13,39.05,41.935,44.77]){if(!f&&m===17.575)opening(m-.69,m+.69,0,2.4,true);else opening(m-.665,m+.665,.89,3.8)}
   if(i===6)for(let m of [7.9,15.45,18.05,20.65,23.25,25.85,28.45,30.97])opening(m-.665,m+.665,.89,3.8)
   if(i===1){
    if(!f){opening(1.995,5.397,.08,3.75);opening(8.398,11.962,0,3.75,true)}
    else for(let m of [3.8,8.13,12.46,16.79])opening(m-1.04,m+1.04,f===6?1.13:.02,f===6?4:3.66)
   }
   if(f===0&&i===1){
    const [l,r]=portals[2]
    rect(end,l,0,5,wall);end=r
   }
   rect(end,L,0,5.00,wall);rect(end,L,0,.14,base,depth-.014)
  }
  for(let id of (f===6?[0]:plan.active)){
   const {x,X,mid,z,land,toe}=cores[id],half=(datum(f+1)-y)/2,N=f<0?10:16
   cube(x,X,z,land,y+half-.16,y+half,'#bdb5a8')
   for(let j=0;j<2;j++){
    const a=j?mid:x,b=j?X:mid,Z=t=>j?land+(toe-land)*t:toe+(land-toe)*t,Y=t=>y+half*(j+t)
    for(let k=0;k<N;k++){
     let lo=k/N,hi=(k+1)/N,z=Z(lo),w=Z(hi)
     slab(a,b,z,w,Y(hi),'#d5d1c5')
     scenery('#89877e',[a,Y(lo),z],[b,Y(lo),z],[b,Y(hi),z],[a,Y(hi),z])
     slab(a,b,z,z+(w-z)*.13,Y(hi)+.005,'#77746a')
     if(k%3===0)cube(mid-.03,mid+.03,z-.023,z+.023,Y(lo),Y(lo)+.94,rim,rim)
    }
    const rail=j?mid+.045:mid-.045
    scenery(rim,[rail,Y(0)+.89,Z(0)],[rail,Y(0)+.97,Z(0)],[rail,Y(1)+.97,Z(1)],[rail,Y(1)+.89,Z(1)])
    scenery('#aaa79e',[a,Y(0)-.14,Z(0)],[b,Y(0)-.14,Z(0)],[b,Y(1)-.14,Z(1)],[a,Y(1)-.14,Z(1)])
   }
  }
 }
}
construct()
// Keep the complete wall and its atlas. Only mask the doorway at close range.
const sideDoor=17.575+F[0][0]
function showFrontGlass(){
 const [x,,z]=street(10.18,0,0)
 return Math.hypot(walker.x-x,walker.z-z)>1.8
}
function openSideDoor(){
 return Math.hypot(walker.x-sideDoor,walker.z-F[0][1])<1.8
}
const wallGroups=/^(wall|portals|street|canopy|roof)/
function walkHidden(g,inside){return g==='gateBack'||g==='modelBase'||g==='frontGlass'||(inside&&wallGroups.test(g))}
const walkFaces=faces.map((v,i)=>{
 if(i===rollingGate.back)return ['gateBack',v[1],v[2],v[3]]
 if(i>=rollingGate.start&&i<rollingGate.end)return ['shutter',v[1],v[2],v[3]]
 if(v===siteBase)return ['modelBase',v[1],v[2],v[3]]
 if(v[0]==='doorLeaves')return ['frontGlass',v[1],v[2],v[3]]
 return v
}).concat(surroundings)
// The previous flight must be visible from the landing before entering the stairwell.
function firstVisibleLevel(){return visibleRamp()?0:indoor()?Math.max(0,storey()):1}
function raisedPanel(vertices,lift){
 if(vertices.every(p=>p[1]+lift>=2.2199))return null
 return vertices.map(([x,y,...rest])=>[x,Math.min(2.22,y+lift),...rest])
}
let walkPrimitives
// Reflection planes follow the three glazed elevations, including the angled frontage.
const glassPlanes=[0,1,6].map(i=>{
 const {a,b}=edges[i], [x,z]=F[i]
 return [b,-a,b*x-a*z+.06]
})
function reflectedRows(rows,[nx,nz,d]){
 return rows.map(([x,y,z,w])=>{
  const k=2*(x*nx+z*nz)
  return [x-k*nx,y,z-k*nz,w+k*d]
 })
}
function facingGlass([nx,nz,d]){
 return nx*walker.x+nz*walker.z>d
}
function glassSide(group){
 return group==='wall0'?0:group==='wall6'?2:1
}
function walkRaster(w,h,{rows:[R,U,D],f,near},mirror=null){
 const within=indoor(),level=storey(),index=level+1
 const sideOpen=!within&&!mirror&&openSideDoor()
 const interior=hideFacade(),doors=!interior&&!mirror&&showFrontGlass()
 const scale=.32,rw=Math.ceil(w*scale),rh=Math.ceil(h*scale)
 const reflections=mirror||within?null:glassPlanes.map(plane=>facingGlass(plane)?
  walkRaster(rw,rh,{rows:reflectedRows([R,U,D],plane),f:f*scale,near},plane):null)
 const pix=new Uint8ClampedArray(w*h*4),depth=new Float32Array(w*h)
 if(!walkPrimitives)walkPrimitives=walkFaces.map(([,color,p,m],i)=>{
  const [x,y,W,H]=maps[i]||[0,0,0,0]
  return {v:p.map(([a,b,c],j)=>[a,b,c,x+.5+((j===1||j===2&&p.length===4)?W-1:0),y+.5+(j>1?H-1:0)]),m,rgb:parseInt(color.slice(1),16),has:W>0}
 })
 const office=within&&level>0&&level<7&&typeof furnished!=='undefined'&&furnished?officeCPU(level):[]
 const lift=gateLift(),outsideVisible=seeStreet()
 const lower=floorStarts[firstVisibleLevel()],upper=floorStarts[index+2]??walkPrimitives.length
 for(let n=0;n<walkPrimitives.length+office.length;n++){
  if(n<floorStarts[0]&&!outsideVisible&&walkFaces[n][0]!=='gateLiner')continue
  if(n<walkPrimitives.length&&((walkHidden(walkFaces[n][0],interior)&&!(doors&&walkFaces[n][0]==='frontGlass'))||n>=floorStarts[0]&&(n<lower||n>=upper)))continue
  let {v,m,rgb,has}=walkPrimitives[n]||office[n-walkPrimitives.length]
  if(walkFaces[n]?.[0]==='roofDoor')v=v.map(([x,y,z,...uv])=>[x,y,z+roofDoorSlide(),...uv])
  if(lift&&(n>=rollingGate.start&&n<rollingGate.end||walkFaces[n]?.[0]==='gateLiner')){
   v=raisedPanel(v,lift)
   if(!v)continue
  }
  if(mirror){
   if(n>=floorStarts[0])break
   const group=walkFaces[n][0]
   if(group!=='landscape'&&group!=='context'&&group!=='vehicles')continue
   if(v.every(p=>p[0]*mirror[0]+p[2]*mirror[1]<=mirror[2]))continue
  }
  if(m===5&&!daylight)continue
  const poly=[]
  let prev=v[v.length-1],last=prev[0]*D[0]+prev[1]*D[1]+prev[2]*D[2]+D[3]
  for(let i=0;i<v.length;i++){
   const p=v[i],z=p[0]*D[0]+p[1]*D[1]+p[2]*D[2]+D[3]
   if((z>=near)!=(last>=near)){
    const frac=(near-last)/(z-last)
    poly.push(prev.map((u,k)=>u+(p[k]-u)*frac))
   }
   if(z>=near)poly.push(p)
   prev=p;last=z
  }
  if(poly.length<3)continue
  const a=poly.map(([x,y,z,u,v])=>{
   const q=1/(x*D[0]+y*D[1]+z*D[2]+D[3])
   return [w*.5+f*q*(x*R[0]+z*R[2]+R[3]),h*.5-f*q*(x*U[0]+y*U[1]+z*U[2]+U[3]),q,u*q,v*q]
  })
  const maskDoor=sideOpen&&walkFaces[n][0]==='wall0'
  const glass=m>0&&m<4&&!daylight
  const side=glass&&reflections?glassSide(walkFaces[n][0]):-1
  const reflected=reflections?.[side]
  const color=glass?[0,0x515e69,0x404447,0xa7b9bd][m]:rgb
  for(let i=2;i<a.length;i++){
   let [x,y,z,u,v]=a[0],[X,Y,Z,S,T]=a[i-1],[J,K,L,A,B]=a[i]
   let l=Math.max(0,Math.ceil(Math.min(x,X,J))),r=Math.min(w-1,Math.floor(Math.max(x,X,J))),t=Math.max(0,Math.ceil(Math.min(y,Y,K))),b=Math.min(h-1,Math.floor(Math.max(y,Y,K)))
   if(l>r||t>b)continue
   X-=x;Y-=y;Z-=z;S-=u;T-=v;J-=x;K-=y;L-=z;A-=u;B-=v
   let det=X*K-Y*J
   if(Math.abs(det)<1e-9)continue
   for(let j=t;j<=b;j++)for(let k=l;k<=r;k++){
    const g=((k-x)*K-(j-y)*J)/det,e=(X*(j-y)-Y*(k-x))/det
    if(g<-.000001||e<-.000001||e+g>1.000001)continue
    const d=z+g*Z+e*L
    let idx=j*w+k
    if(d<depth[idx])continue
    if(maskDoor){
     const a=(k-w*.5)/f,b=(h*.5-j)/f
     const y=walker.height+(D[1]+b*U[1])/d
     if(y>=0&&y<2.4&&Math.abs(walker.x+(D[0]+a*R[0]+b*U[0])/d-sideDoor)<.69)continue
    }
    depth[idx]=d;idx*=4
    if(reflected){
     const a=(k-w*.5)/f,b=(h*.5-j)/f,len=Math.sqrt(1+a*a+b*b)
     const [nx,nz]=glassPlanes[side]
     const dx=(D[0]+a*R[0]+b*U[0])/len,dz=(D[2]+a*R[2]+b*U[2])/len
     const y=(D[1]+b*U[1])/len,inc=dx*nx+dz*nz
     const rx=dx-2*inc*nx,rz=dz-2*inc*nz
     const sky=clampWalk(y*1.23,0,1),u=rx/Math.max(.15,y+.23),v=rz/Math.max(.15,y+.23)
     const cloud=y>.04?Math.max(0,Math.sin(u*4+Math.cos(v*5))+Math.cos(v*7+u)+.35*Math.sin(v*17+u*19)-.55)*32*sky:0
     const pos=4*(Math.floor(j*scale)*rw+Math.floor(k*scale))
     const mix=(m===2?.36:.53)+.35*(1-Math.abs(inc))**4
     const roof=reflected[pos+3]===0
     pix[idx]=27+(roof?202-115*sky+cloud:reflected[pos])*mix
     pix[idx+1]=35+(roof?220-81*sky+cloud:reflected[pos+1])*mix
     pix[idx+2]=43+(roof?233-40*sky+cloud:reflected[pos+2])*mix
    }else if(has&&baked&&!glass){
     const p=4*(2048*Math.floor((v+g*T+e*B)/d)+Math.floor((u+g*S+e*A)/d))
     pix[idx]=baked[p];pix[idx+1]=baked[p+1];pix[idx+2]=baked[p+2]
    }else{pix[idx]=color>>16;pix[idx+1]=(color>>8)&255;pix[idx+2]=color&255}
    pix[idx+3]=255
   }
  }
 }
 return pix
}
