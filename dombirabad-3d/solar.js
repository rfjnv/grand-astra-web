// Local civil time UTC+5. Approximate NOAA fractional year equations.
const rad=Math.PI/180
function sunAt(date,min,axis=0){
 const year=+date.slice(0,4),start=Date.UTC(year,0,1)
 const g=2*Math.PI*((Date.parse(date)-start)/86400000+min/1440-.5)/((Date.UTC(year+1,0,1)-start)/86400000)
 const {sin:S,cos:C,asin,atan2}=Math
 const eq=229.18*(.000075+.001868*C(g)-.032077*S(g)-.014615*C(2*g)-.040849*S(2*g))
 const dec=.006918-.399912*C(g)+.070257*S(g)-.006758*C(2*g)+.000907*S(2*g)-.002697*C(3*g)+.00148*S(3*g)
 const lat=41.26*rad,noon=720+300-4*69.20-eq,h=(min-noon)*rad/4
 const y=S(lat)*S(dec)+C(lat)*C(dec)*C(h)
 const az=atan2(-C(dec)*S(h),C(lat)*S(dec)-S(lat)*C(dec)*C(h))
 const span=4*Math.acos((C(90.833*rad)-S(lat)*S(dec))/(C(lat)*C(dec)))/rad
 const a=az+axis*rad
 return {a,y,el:asin(y)/rad,az:(az/rad+360)%360,rise:noon-span,set:noon+span}
}
function sunGeometry(){
 const tri=[],groups=[],pts=[]
 for(let [i,[group,color,p,m]] of faces.entries()){
  const j=pts.length/3
  for(const point of p)pts.push(...point)
  const [a,b,c]=p,u=b.map((x,k)=>x-a[k]),v=c.map((x,k)=>x-a[k])
  let x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0],l=Math.hypot(x,y,z)||1
  const rgb=parseInt(color.slice(1),16)
  groups.push({x:x/l,y:y/l,z:z/l,rgb,m,group,floor:Math.floor((a[1]+.1)/5.3),lit:((Math.floor(a[0]*4)+Math.floor(a[2]*7)+Math.floor(a[1]*2))*71%13+13)%13>5})
  for(let k=2;k<p.length;k++)tri.push(j,j+k-1,j+k,i)
 }
 return {pts:new Float32Array(pts),tri:new Int32Array(tri),groups,tmp:new Float32Array(pts.length)}
}
// Rasterise either the camera or the sun's orthographic depth map.
function projectSun(mesh,w,h,M,depth,ids){
 const {pts:p,tri:T,groups,tmp:q}=mesh
 depth.fill(-1e4);if(ids)ids.fill(-1)
 for(let i=0;i<p.length;i+=3){
  let x=p[i],y=p[i+1],z=p[i+2]
  for(let k=0;k<3;k++){let j=k*4;q[i+k]=M[j]*x+M[j+1]*y+M[j+2]*z+M[j+3]}
 }
 for(let t=0;t<T.length;t+=4){
  let id=T[t+3],g=groups[id]
  if((!daylight&&g.m===5)||(!ids&&(g.group==='site'||g.group==='landscape'&&g.y*g.y>.99&&p[T[t]*3+1]<0)))continue
  let i=T[t]*3,j=T[t+1]*3,k=T[t+2]*3
  let x=q[i],y=q[i+1],z=q[i+2],a=q[j]-x,b=q[j+1]-y,c=q[k]-x,d=q[k+1]-y
  let den=a*d-b*c
  if(Math.abs(den)<.000001)continue
  let left=Math.max(0,Math.ceil(x+Math.min(a,c,0))),right=Math.min(w-1,Math.floor(x+Math.max(a,c,0)))
  let top=Math.max(0,Math.ceil(y+Math.min(0,b,d))),bottom=Math.min(h-1,Math.floor(y+Math.max(0,b,d)))
  const U=q[j+2]-z,V=q[k+2]-z
  for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
   const r=((col-x)*d-(row-y)*c)/den,s=((row-y)*a-(col-x)*b)/den
   if(r<-.00001||s<-.00001||r+s>1.00001)continue
   const pos=row*w+col,D=z+r*U+s*V
   if(D>=depth[pos]){depth[pos]=D;if(ids)ids[pos]=id}
  }
 }
}
const clamp01=x=>Math.min(1,Math.max(0,x))
let solarMesh,cacheFrame,shadowKey='',solarActive=false
const N=768,shadeDepth=new Float32Array(N*N)
function solarFrame(w,h,sun,cx,cy,scale){
 if(!solarMesh)solarMesh=sunGeometry()
 const mesh=solarMesh
 const {cos:C,sin:S}=Math,sa=S(yaw),ca=C(yaw),sp=S(pitch),cp=C(pitch)
 const key=[w,h,cx,cy,scale,yaw,pitch,daylight].join()
 if(cacheFrame?.key!==key){
  const dep=new Float32Array(w*h),ids=new Int32Array(w*h)
  projectSun(mesh,w,h,[ca*scale,0,-sa*scale,cx,sa*sp*scale,-cp*scale,ca*sp*scale,cy,sa*cp,sp,ca*cp,0],dep,ids)
  cacheFrame={key,dep,ids}
 }
 const {dep,ids}=cacheFrame
 const a=sun.a,up=sun.y,flat=C(sun.el*rad),sx=S(a)*flat,sz=-C(a)*flat
 const K=N/98,ux=C(a)*K,uz=S(a)*K,vx=-S(a)*up*K,vy=flat*K,vz=C(a)*up*K
 const sk=[a,up,daylight].join()
 if(up>0&&sk!==shadowKey){
  projectSun(mesh,N,N,[ux,0,uz,N/2,vx,vy,vz,N/2-16*vy,sx,up,sz,0],shadeDepth)
  shadowKey=sk
 }
 const day=clamp01((sun.el+7)/15),lit=clamp01(sun.el/8),amber=1-clamp01(sun.el/30)
 const out=new Uint8ClampedArray(w*h*4)
 const gr=mesh.groups,colors=new Float32Array(gr.length*7)
 for(let j=0;j<gr.length;j++){
  const g=gr[j],i=7*j,glass=g.m>0&&g.m<4
  const side=g.x*sa*cp+g.y*sp+g.z*ca*cp
  let dot=(side>=0?1:-1)*(g.x*sx+g.y*up+g.z*sz)
  if(g.m===4)dot=.45
  let color=g.rgb
  if(glass)color=g.m===3?0xb9cdd3:daylight?0x788d9f:0x596976
  const strength=lit*Math.max(0,dot)**.62*(glass?.32:.51)
  const light=glass&&g.m!==3&&(g.lit||g.m===2)?1-day:0
  for(let m=0;m<3;m++){
   const val=color>>(16-8*m)&255
   colors[i+m]=val*(.135+.063*m+day*(.51-.047*m)+.06*Math.abs(g.y))+light*(175-m*46)
   colors[i+3+m]=val*strength*(1.05-amber*.30*m)
  }
  colors[i+6]=Math.min(.86,.084/Math.max(.08,dot))
 }
 for(let row=0;row<h;row++){
  const dy=(row-cy)/scale
  for(let col=0;col<w;col++){
   let p=row*w+col,id=ids[p],D=dep[p],dx=(col-cx)/scale
   if(id<0){if(sp<.02)continue;D=(-.42+dy*cp)/sp}
   const along=dy*sp+D*cp,x=ca*dx+sa*along,y=-dy*cp+sp*D,z=-sa*dx+ca*along
   let i=id*7,shadow=1
   if(up>0){
    const u=Math.round(ux*x+uz*z+N/2),v=Math.round(vx*x+vy*(y-16)+vz*z+N/2)
    if(u>=0&&u<N&&v>=0&&v<N&&shadeDepth[v*N+u]>sx*x+up*y+sz*z+(id<0?.24:colors[i+6]))shadow=0
   }
   p*=4
   if(id<0){
    if(shadow||!lit)continue
    out[p]=29;out[p+1]=42;out[p+2]=63;out[p+3]=100*lit*clamp01((160-Math.max(Math.abs(x),Math.abs(z)))/60);continue
   }
   out[p]=colors[i]+shadow*colors[i+3]
   out[p+1]=colors[i+1]+shadow*colors[i+4]
   out[p+2]=colors[i+2]+shadow*colors[i+5]
   out[p+3]=255
  }
 }
 return out
}
