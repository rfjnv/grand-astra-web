const daylight=false
let markers=false, baked=null
let focusView='',matchRender=false,offsetX=0,offsetY=0
const azimuth=Math.atan2(edges[1].b,-edges[1].a)
const presets={streetView:[startAngle(),.24],courtView:[.62,.53],topView:[0,Math.PI/2],doorView:[azimuth,.018],windowView:[azimuth,.015],sideView:[Math.PI-.21,.035]}
function startAngle(){return 2.66}
const start=2.66
let yaw=start,pitch=.24,zoom=1
function camera(W,H,yaw,pitch,zoom,compare=false){
 const s=Math.sin(yaw),c=Math.cos(yaw),t=Math.sin(pitch),v=Math.cos(pitch)
 const mobile=typeof innerWidth==='number'?innerWidth<=1000:W<=1000
 const wide=W/H>1.6&&mobile
 const detail=['doorView','windowView','sideView'].includes(focusView)
 if(detail){
  let [target,width,height]=focusView==='doorView'?[street(10.18,2.68),22,7]:focusView==='windowView'?[street(8.13,12.47),4.8,5.6]:[edges[0].P(24.45,18.3),30,26]
  const [x0,y0,z0]=target
  const stretch=matchRender&&focusView==='doorView'?1.96:1
  const k=Math.min(W*(mobile?.82:.73)/width,H*(mobile?.42:.65)/(height*stretch))*zoom
  return ([x,y,z])=>[W*(mobile?(wide?.55:.46):.53)+offsetX*W+k*((x-x0)*c-(z-z0)*s),H*(mobile?.45:.48)+offsetY*H+k*((s*(x-x0)+c*(z-z0))*t-(y-y0)*v*stretch),(x*s+z*c)*v+y*t]
 }
 const bounds=F.flatMap(([x,z])=>[0,38.3].map(y=>[x*c-z*s,(x*s+z*c)*t-y*v]))
 for(const [x,z] of [[-43,-31],[-36,18],[40,16],[13,-33],[0,-31]])bounds.push([x*c-z*s,(x*s+z*c)*t])
 const dim=i=>[Math.min(...bounds.map(p=>p[i])),Math.max(...bounds.map(p=>p[i]))]
 const [x,X]=dim(0),[y,Y]=dim(1)
 const k=zoom*Math.min(W*(compare?.88:mobile?.74:.65)/(X-x+3),H*(compare?.89:wide?.6:mobile?.44:.66)/(Y-y+3))
 const cx=W*(compare?.5:mobile?.435:.58)+offsetX*W-k*(x+X)/2,cy=H*(compare?.48:mobile?.49:.49)+offsetY*H-k*(y+Y)/2
 return ([x,y,z])=>[cx+k*(x*c-z*s),cy+k*((x*s+z*c)*t-y*v),(x*s+z*c)*v+y*t]
}
// Software depth buffer, also used for reproducible comparison plates.
function raster(w,h,project){
 let pix=new Uint8ClampedArray(w*h*4),dep=new Float32Array(w*h).fill(-1000)
 let idx=-1
 for(const [,color,pts,mat] of faces){
  idx++
  if(mat===5&&!daylight)continue
  const sheen=255*(.026*(1-Math.abs(Math.cos(yaw)))+.012*pitch)
  const uv=maps[idx]
  const spec=mat>0&&mat<4
  const wave=spec?Math.cos(yaw*2.5+pts[0][0]*.17+pts[0][1]*.26):0
  const a=pts.map(project),rgb=parseInt(color.slice(1),16)
  for(let i=2;i<a.length;i++){
   const [x,y,z]=a[0],[X,Y,Z]=a[i-1],[u,v,q]=a[i]
   let det=(X-x)*(v-y)-(Y-y)*(u-x)
   if(Math.abs(det)<.00001)continue
   const l=Math.max(0,Math.ceil(Math.min(x,X,u))),r=Math.min(w-1,Math.max(x,X,u)),b=Math.min(h-1,Math.max(y,Y,v))
   for(let j=Math.max(0,Math.ceil(Math.min(y,Y,v)));j<=b;j++)for(let m=l;m<=r;m++){
    let A=((m-x)*(v-y)-(j-y)*(u-x))/det,B=((X-x)*(j-y)-(Y-y)*(m-x))/det
    if(A<-.000001||B<-.000001||A+B>1.000001)continue
    let d=z+(Z-z)*A+(q-z)*B,p=j*w+m
    if(dep[p]>d)continue
    dep[p]=d;p*=4
    if(spec&&!daylight){
     pix[p]=(mat===1?80:mat===2?63:166)+sheen
     pix[p+1]=(mat===1?93:mat===2?67:183)+sheen
     pix[p+2]=(mat===1?103:mat===2?71:189)+sheen
     pix[p+3]=255;continue
    }
    if(baked&&uv&&uv[2]){
     const white=rgb===0xf7f7f5||rgb===0xfefefe
     const tx=uv[0]+Math.min(uv[2]-1,Math.floor((i===2&&a.length===4?A+B:A)*uv[2])),ty=uv[1]+Math.min(uv[3]-1,Math.floor((i===2?B:A+B)*uv[3]))
     const j=(ty*2048+tx)*4
     if(white){let gray=Math.min(255,(baked[j]+baked[j+1]+baked[j+2])*.36);pix[p]=gray;pix[p+1]=gray;pix[p+2]=gray-2;pix[p+3]=255;continue}
     const glow=spec?(wave*18+12)*(i===2?B:A+B):0
     pix[p]=baked[j]+glow;pix[p+1]=baked[j+1]+glow;pix[p+2]=baked[j+2]+glow;pix[p+3]=255;continue
    }
    pix[p]=rgb>>16;pix[p+1]=(rgb>>8)&255;pix[p+2]=rgb&255;pix[p+3]=255
   }
  }
 }
 return pix
}
function draw(){
 if(walking){drawWalk();return}
 if(solarActive){paintSun();return}
 const W=innerWidth,T=innerHeight,d=Math.min(devicePixelRatio*1.5,2,2100/Math.max(W,T))
 const w=Math.round(W*d),h=Math.round(T*d)
 if(view.width!==w||view.height!==h){view.width=w;view.height=h;view.style.width=W+'px';view.style.height=T+'px'}
 let project=camera(w,h,yaw,pitch,zoom)
 if(!paint)paint=renderer(view)
 if(!renderer.hardware&&!focusView&&pitch<1.55){
  const ortho=project
  project=pt=>{
   const [x,y,z]=ortho(pt),r=1-z*Math.min(1,(1.55-pitch)*3)*.0065,cx=w*(w/h>1&&innerWidth>1000?.58:.435)
   return [cx+(x-cx)/r,h*.49+(y-h*.49)/r,z]
  }
 }
 paint(w,h,project)
 const marks=[street(8.13,24,.55),street(10.17,2.5,.55),edges[0].P(24.45,17,.24),[-18,38.4,-9],[6,1.4,-23]]
 let taken=[]
 marks.forEach((pt,i)=>{
  let [x,y,z]=project(pt)
  if(renderer.hardware&&!focusView&&pitch<1.55){
   const k=1-z*Math.min(1,(1.55-pitch)*3)*.0065,cx=w*(w/h>1&&innerWidth>1000?.58:.435)
   x=cx+(x-cx)/k;y=h*.49+(y-h*.49)/k
  }
  x/=d;y/=d
  const el=pins.children[i],{a,b}=edges[i===2?0:1]
  el.hidden=!markers||spinning||!!focusView||zoom>1.5||(i!==4&&pitch>1.48)||(i===4&&pitch<1.48&&Math.cos(yaw)>-.24)||(i<3&&b*Math.sin(yaw)-a*Math.cos(yaw)<.14)||(i===3&&pitch<.33)||taken.some(p=>Math.hypot(x-p[0],y-p[1])<49)||x<22||x>W-22||y<25||y>T-60
  if(!el.hidden)taken.push([x,y])
  el.style.left=x+'px';el.style.top=y+'px'
 })
 for(const [id,[a,p]] of Object.entries(presets))$(id).setAttribute('aria-pressed',focusView?focusView===id:yaw===a&&pitch===p)
 $('ratio').hidden=true
 document.body.classList.toggle('detail',!!focusView||zoom>1.45)
}
