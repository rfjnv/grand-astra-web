// A separate exterior renderer. All distances use the main project's metres.
function makeExterior(){
 // Fixtures exist only in the exterior scene.
 const garden=[[-34,-21.6],[-27,-21.6],[-19,-21.6],[-11,-21.6],[-4,-21.6],[-32.5,-13],[-32.5,-3],[-32.5,6]]
 const count=faces.length,previous=group,treeCount=trees.length,seed=randSeed,material=surface
 let model
 try{
  group='bollard'
  for(const [x,z] of garden){
   box(x-.09,-.34,z-.09,.18,.74,.18,metal,metal,metal)
   group='diffuser'
   box(x-.085,.4,z-.085,.17,.15,.17,metal,'#ffeac4','#f7dfba')
   group='bollard'
  }
  // Temporary neighbouring vegetation contributes to the exterior shadow map only.
  group='landscape'
  for(const [x,z,h] of [[-24,-35,13],[-14,-34,16],[-4,-35,12],[2,-31,10],[-1,-37,15],[-8,-39,13],[-24,22,12],[-8,18,17],[1,15,14],[10,17,16],[18,14,14],[24,13,15],[28,10,10],[16,9,11],[7,12,12],[-43,2,13],[-43,13,15]])tree(x,z,h)
  // Model a continuous kerb and the opposite verge past the original site tile.
  for(const [l,r] of [[-53,-18],[23,48]]){
   road('#626366',l,r,1.8,10.2,-.32)
   road('#bcb5a3',l,r,0,1.8,-.32)
   road('#c8c2b0',l,r,10.2,11.7,-.32)
   for(let j=l+1;j<r-2;j+=4)road('#dedbcf',j,j+1.8,5.95,6.05,-.31)
  }
  for(const n of [1.74,10.16])road('#ccc5b6',-53,48,n,n+.13,-.24)
  road('#78874d',-53,48,11.7,23,-.31)
  for(const u of [-24,-16,30,39]){
   const [x,,z]=street(u,0,14)
   tree(x,z,11+random()*5)
  }
  model=sunGeometry()
 }finally{faces.length=count;group=previous;surface=material;trees.length=treeCount;randSeed=seed}
 model.garden=garden
 model.plants=trees.map(([,x,z])=>[x,z])
 model.front=edges[1].a
 model.depth=edges[1].b
 for(const [i,g] of model.groups.entries()){
  if(!(g.m>0&&g.m<4))continue
  const pts=faces[i][2]
  g.p=pts[0]
  g.du=pts[1].map((v,j)=>v-g.p[j])
  g.u2=g.du.reduce((s,v)=>s+v*v,0)||1
 }
 return model
}
function atmosphereEngine(mesh){
 const {min,max,sin,cos,pow,abs,exp,sqrt,floor,hypot,PI,atan2}=Math
 const sat=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t
 const smooth=x=>{x=sat(x);return x*x*(3-2*x)}
 const frac=x=>x-floor(x)
 let seed=739
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 const tex=Float32Array.from({length:65536},rand)
 function noise(x,y){
  let a=floor(x),b=floor(y),u=x-a,v=y-b
  const i=(a+b*257)&65535
  return mix(mix(tex[i],tex[(i+1)&65535],u),mix(tex[(i+257)&65535],tex[(i+258)&65535],u),v)
 }
 function fb(x,y){
  return .46*noise(x,y)+.26*noise(x*2.12,y*2.12)+.15*noise(x*4.41,y*4.41)+.08*noise(x*9.21,y*9.21)+.05*noise(x*18.6,y*18.6)
 }
 // Cylindrical environment, mirrored at the join. Sample in world space for reflections.
 const plate=mesh.plate
 function sample(u,v){
  const px=abs(frac(u/PI+.5)*2-1)*(plate.w-1)
  return 4*(floor(sat(v)*(plate.h-1))*plate.w+floor(px))
 }
 const {pts,groups}=mesh,xyz=new Float32Array(pts.length),screen={...mesh,pts:xyz}
 const identity=[1,0,0,0,0,1,0,0,0,0,1,0]
 const keys=[
 // Zenith, horizon, ambient light, direct light, light elevation and bearing, artificial lights
 [[46,84,142],[255,198,151],[.51,.57,.69],[.99,.59,.28],.21,4.33,.36],
 [[28,98,166],[220,237,250],[.59,.68,.8],[.56,.49,.36],.88,6.99,0],
 [[90,128,175],[255,220,191],[.69,.72,.79],[.48,.335,.19],.31,6.275,.14],
 [[22,40,84],[199,130,125],[.3,.35,.49],[.36,.19,.1],-.05,3.37,.91],
 [[5,13,34],[56,81,123],[.14,.2,.32],[.18,.23,.32],.315,4.32,1]
 ]
 let oldKey='',dep,ids,shadowKey='',shadow

 function render({w,h,angle,eye,zoom,phase,quick,scheme=1,inset=0}){
  const quiet=scheme===0,signature=scheme===2
  // Offsets in metres along the side wall, centred between window bays.
  const accents=[3.09,12.75,22.99,31.75,40.49]
  const portals=[1.12,6.94,13.42,19.23]
  const wash=(offset,height,width,reach)=>exp(-((offset/(width+.015*height))**2)-height/reach)
  const pool=(dx,dz,radius)=>max(0,1-(dx*dx+dz*dz)/(radius*radius))**2
  const idx=min(3,floor(phase)),t=smooth(phase-idx)
  const shadeSize=quick?448:1536
  const [zen,hor,amb,sun,alt,bearingKey,lights]=keys[idx].map((k,i)=>Array.isArray(k)?k.map((v,j)=>mix(v,keys[idx+1][i][j],t)):mix(k,keys[idx+1][i],t))
  const moon=phase>3,night=smooth((phase-2.85)/1.15)
  const golden=smooth(1-abs(phase-2))

  const e=alt,a=bearingKey
  const sx=sin(a)*cos(e),sz=-cos(a)*cos(e),sy=sin(e)
  const sa=sin(angle),ca=cos(angle),ratio=w/h
  const dist=94,focal=min(w*1.34,h*1.21)*zoom
  const X=sa*dist,Z=ca*dist-5,Y=eye
  const cx=w*.5,cy=h*(.48-inset*.39)+(18-Y)*focal/dist
  const key=[w,h,angle,eye,zoom,inset].join()
  if(key!==oldKey){
   dep=new Float32Array(w*h);ids=new Int32Array(w*h)
   for(let j=0;j<pts.length;j+=3){
    const x=pts[j]-X,y=pts[j+1]-Y,z=pts[j+2]-Z,q=1/(-x*sa-z*ca)
    xyz[j]=cx+focal*q*(x*ca-z*sa);xyz[j+1]=cy-focal*q*y;xyz[j+2]=q
   }
   projectSun(screen,w,h,identity,dep,ids);oldKey=key
  }
  const K=shadeSize/112,ux=cos(a)*K,uz=sin(a)*K,vx=-sin(a)*sy*K,vy=cos(e)*K,vz=cos(a)*sy*K
  const key2=[shadeSize,sx,sy,sz].join()
  if(shadowKey!==key2){
   shadow=new Float32Array(shadeSize*shadeSize)
   projectSun(mesh,shadeSize,shadeSize,[ux,0,uz,shadeSize/2,vx,vy,vz,shadeSize/2-15*vy,sx,sy,sz,0],shadow)
   shadowKey=key2
  }
  const skyR=moon?166:255,skyG=moon?198:165,skyB=moon?255:77
  const soft=c=>c<212?c:212+43*(1-exp((212-c)/43))
  const pixels=new Uint8ClampedArray(w*h*4)
  const gRain=quick?0:1,star=night*.96
  const grain=()=>rand()-.5
  function visibility(x,y,z,L){
   let i=floor(x*ux+z*uz+shadeSize/2+.5),j=floor(x*vx+y*vy+z*vz+shadeSize/2-15*vy+.5)
   if(i<2||i>shadeSize-3||j<2||j>shadeSize-3)return 1
   let d=x*sx+y*sy+z*sz+.04+.098/(L+.01),m=i+j*shadeSize
   if(quick)return shadow[m]>d?0:1
   return ((shadow[m]<d)*4+(shadow[m+1]<d)+(shadow[m-1]<d)+(shadow[m+shadeSize]<d)+(shadow[m-shadeSize]<d))*.125
  }
  for(let j=0,o=0;j<h;j++)for(let i=0;i<w;i++,o++){
   const dx=(i-cx)/focal,dy=(cy-j)/focal,rx=dx*ca-sa,rz=-dx*sa-ca
   const len=sqrt(1+dx*dx+dy*dy),cosine=(rx*sx+dy*sy+rz*sz)/len
   const delta=max(0,1-cosine),halo=exp(-delta*25),glare=exp(-delta*440)
   const g=groups[ids[o]]
   let r,b,l
   const d=g?1/dep[o]:dy<0?-(Y+.41)/dy:1e5
   const x=X+d*rx,y=Y+d*dy,z=Z+d*rz
   if(!g&&(plate?d>98+6*noise(atan2(rx,rz)*47,9):d>116)){
    const v=sat(dy/len),a1=pow(sat(v*1.62),.62)
    r=mix(hor[0],zen[0],a1);l=mix(hor[1],zen[1],a1);b=mix(hor[2],zen[2],a1)
    const s=atan2(rx,rz),s1=s*3.2+53
    const cl=fb(s1*2.7+phase*.09,15/(.55+v)),cloud=smooth((cl-.46)*3.95)*.78
    const clight=(cl-.4)*100
    r=mix(r,(235+clight)*(1-.9*night),cloud)
    l=mix(l,(202+clight+28*(1-lights))*(1-.84*night),cloud)
    b=mix(b,(173+clight+58*(1-lights))*(1-.71*night),cloud)
    if(star&&noise(i*.91,j*2.4)>.98&&dy>.12){r+=160*star;l+=160*star;b+=160*star}
    const glow=halo*(moon?.095:.29)+glare*(moon?.23:.69)
    r+=skyR*glow;l+=skyG*glow;b+=skyB*glow
    const disk=sat((.00024-delta)*60000)*smooth((sy+.015)*28)
    if(disk>0){
     const tone=moon?212+fb(dx*240,dy*240)*59-32:310
     r=mix(r,moon?tone*.92:tone,disk);l=mix(l,tone,disk);b=mix(b,moon?tone*1.1:202,disk)
    }
    if(plate){
     const v=.425-(dy/len+(Y-30)/350)*1.34
     const p=sample(s+.37,v),buf=plate.data
     const weight=smooth(v*6)*(1-smooth((phase-2)*1.1))*(.68+.32*golden)
     const blend=weight*(1-sat(disk+glare*.9+halo*.38))
     r=mix(r,buf[p]*(.85+.15*golden),blend)
     l=mix(l,buf[p+1]*(.94+.06*golden),blend)
     b=mix(b,buf[p+2]*(1.16-.16*golden),blend)
     if(v>.45&&weight<1){
      const shade=1-(1-weight)*smooth((v-.45)*7)
      r=r*shade+(1-shade)*(buf[p]*amb[0]*.54+4)
      l=l*shade+(1-shade)*(buf[p+1]*amb[1]*.62+6)
      b=b*shade+(1-shade)*(buf[p+2]*amb[2]*.82+13)
     }
    }else{
     const ridge=.034*fb(s1*2,12)+.028*fb(s1*10,49)
     if(dy<ridge){r=r*.61+21;l=l*.65+24;b=b*.72+34}
     const u=s*23,city=tex[(floor(u)+300)&65535]
     if(dy<city*.045-.003){
      const q=city*.4+.2,lit=lights>.62&&noise(floor(u*11),floor(dy*450))>.73
      r=lit?202:r*q+14;l=lit?154:l*q+19;b=lit?86:b*q+23
     }
     const tree=fb(s1*24,7)*.048+noise(s1*280,11)*.009+.004-(Y-5)/148
     if(dy<tree){
      const f=.64*fb(s1*108,dy*440)+.36*grain()
      r=(20+f*72)*amb[0];l=(39+f*91)*amb[1];b=(31+f*44)*amb[2]
     }
    }
   }else{
    let R=90,G=94,B=96,nx=0,ny=1,nz=0,m=0
    const ground=!g||y<-.22
    if(g){
     R=g.rgb>>16;G=g.rgb>>8&255;B=g.rgb&255;m=g.m
     const sign=g.x*rx+g.y*dy+g.z*rz>0?-1:1
     nx=g.x*sign;ny=g.y*sign;nz=g.z*sign
    }
    const dot=max(0,nx*sx+ny*sy+nz*sz)
    const lit=dot>0&&sy>.01?visibility(x,y,z,dot):0
    const direct=dot*lit*(m===4?.84:1)
    const street=(x-17.734)*.859-(z+16.35)*.513
    const asphalt=ground&&(street>1.8&&street<10.2||!g||R<140&&B>=G)
    if(!g){
     const lane=abs(street-6)<.068&&frac((x*.513+z*.859)/4)<.44
     if(lane||abs(street-10)<.06)R=G=B=209
     else if(street>10.2||street<1.8){R=134;G=139;B=126}
    }
    const q=x*.79+z
    let ao=1
    if(!quick&&g){
     const v=dep[o]
     for(const k of [-3,3,-w*3,w*3,-w*9,9,-9]){
      const diff=(dep[o+k]-v)*d*d
      if(diff>.21&&diff<4)ao-=.07
     }
    }
    let texture=1+.035*grain()*gRain
    if(ground)texture+=.19*grain()*gRain+.22*(noise(x*1.3,z*1.3)-.5)
    if(!g&&street>10.2){
     const u=(x*.513+z*.859)/2.4,v=(street-10.2)/1.2
     const joint=min(frac(u+floor(v)*.5),frac(v))
     const pattern=.93+.13*noise(floor(u+floor(v)*.5),floor(v))
     texture*=pattern*(joint<.019?.72:1)
    }
    else if(m===4)texture=.68+.58*noise(x*13+z*3,y*9)+.24*grain()
    else if(R>160)texture+=.035*(noise(q*1.23,y*2)-.5)
    if(m===4){R*=.96;G*=.86;B*=.57;texture*=.79+.36*noise(x+z,y)}
    if(g&&!ground&&R>175&&abs(ny)<.2&&m===0){
     const u=x*nz-z*nx,vein=noise(u*4,y*32+noise(u,y)*4)
     texture*=.963+.054*noise(floor(u/1.4),floor(y/.98))+.05*(vein-.5)-.09*sat((vein-.81)*8)
    }
    if(ground){
     const curb=min(abs(street-1.8),abs(street-10.2))
     texture*=1-.26*exp(-curb*6)
     if(street>1.8&&street<10.2){
      const seam=abs(frac((z*.859+x*.513+fb(x*.9,z*.9)*.43)/6.7)-.5)
      texture*=.93+.14*noise(x*.31,z*.31)-.29*exp(-seam*340)
     }
     if((z< -27||z>9)&&street<1.75){
      R=94;G=104;B=60;texture*=.72+.43*fb(x*.7,z*.7)
     }
    }
    const bounce=ao*texture*(.92+.13*ny+.085*nx-.08*nz)
    r=R*(amb[0]*bounce+sun[0]*direct*texture)
    l=G*(amb[1]*bounce+sun[1]*direct*texture)
    b=B*(amb[2]*bounce+sun[2]*direct*texture)
    if(m>0&&m<4){
     const f=rx*nx+rz*nz+dy*ny
     const u=atan2(rx-2*f*nx,rz-2*f*nz),horizon=.015+.052*noise(u*39,2)+.014*noise(u*250,1)
     const sky=smooth((dy/len-horizon)*99+.5)
     const refl=pow(max(0,cosine-2*f*(nx*sx+ny*sy+nz*sz)/len),120)
     const pane=frac((x-g.p[0])*g.du[0]/g.u2+(z-g.p[2])*g.du[2]/g.u2)
     const lamp=lights*(y<5?(signature?1.12:.86):g.lit?.63:.025)
     const shade=.54+.22*noise(u*20,dy*28)+.08*sin(48*pane)
     const warmth=lamp*(.74+.14*sin(37*pane)+.14*noise(73*pane,1))
     const bright=clamp01(1-abs(frac(y/5.3)-.69)*30)
     r=(27+83*sky)*amb[0]*shade+warmth*(242+94*bright)+refl*253
     l=(51+102*sky)*amb[1]*shade+warmth*(162+74*bright)+refl*167
     b=(61+116*sky)*amb[2]*shade+warmth*(86+48*bright)+refl*76
     if(plate){
      const p=sample(u+.37,.43-dy/len*.88+(y-14)*.002)
      const reflect=(.44+.19*(1-abs(f/len)))*(.97-lights*.94)*(.82+.18*shade)
      r=r*(.64+lights*.36)+plate.data[p]*reflect
      l=l*(.64+lights*.36)+plate.data[p+1]*reflect
      b=b*(.64+lights*.36)+plate.data[p+2]*reflect
     }
    }else if(asphalt){
     const wet=pow(sat(1-abs(dy/len)),5)*(.26+.49*lights)
     const streak=lights*max(0,noise(x*.56+z*.27,z*.06)-.44)*.74
     r+=wet*(hor[0]*.35+streak*215);l+=wet*(hor[1]*.38+streak*147);b+=wet*(hor[2]*.42+streak*71)
    }
    if(lights>0&&g&&!(m>0&&m<4)){
     const u=(x-17.7339)*mesh.front+(z+16.35)*mesh.depth
     const front=['street','wall1','canopy','portals','ramp'].includes(g.group)
     let stone=0,entry=0,garden=0,parking=0
     if(front&&R>100){
      if(y>=5.3){
       const edge=abs(frac((u-1.635)/4.33+.5)-.5)*4.33
       const h=y-5.3
       stone=(quiet?.29:signature?1.04:1.31)*wash(edge,h,.46,quiet?6:20)
       stone+=(quiet?.16:signature?.68:.45)*exp(-abs(37.84-y)*1.28)
       if(!quiet)stone+=.42*wash(edge,abs(37.84-y),.44,8)
      }else{
       entry=(signature?1.57:.85)*exp(-abs(y-5.04)*2.6)
       const h=abs(y-2.15)
       for(const pos of portals){
        const off=abs(u-pos)
        if(off<1.5)entry+=(quiet?.28:signature?1.75:.83)*wash(off,h,.15+.19*h,1.65)*smooth(h*6)
       }
       if(g.group==='ramp')entry+=(signature?1:.38)*(ny>.5?.44:1)
       if(signature)entry+=.37*exp(-abs(u-10.18)*.46)
      }
     }else if(g.group==='wall0'&&R>100){
      for(const pos of accents){
       const off=abs(x+28.173-pos)
       if(off<2.5)stone+=(quiet?.17:signature?.81:1.02)*wash(off,max(0,y),.58,quiet?5:17)
      }
     }
     if(g.group==='diffuser')entry=signature?2.4:1.4
     if(y<.04||m===4||g.group==='landscape'&&y<6){
      if(street>0&&street<6)entry+=(signature?1:.43)*pool(u-10.18,street,5.2)
      if(z< -16.4||x< -28){
       for(const [px,pz] of mesh.garden)entry+=(signature?.84:.41)*pool(x-px,z-pz,2.6)
       if(signature)for(const [px,pz] of mesh.plants)garden+=pool(x-px,z-pz,2.3)*max(0,1-y/6)
       if(x> -2&&z< -16.4)parking=(signature?.63:.38)*(pool(x-3,z+21,6.8)+pool(x-12,z+21,6.8))
      }
     }
     const gain=lights*ao*texture
     r+=gain*(stone*163+entry*193+garden*(m===4?86:118)+parking*131)
     l+=gain*(stone*119+entry*125+garden*(m===4?114:91)+parking*110)
     b+=gain*(stone*77+entry*65+garden*32+parking*89)
    }
    if(ground&&street>1.8&&street<10.2){
     const shade=.81+.19*smooth((noise(x*.22,z*.31)+.35*noise(x*2,z*2)-.56)*5)
     r*=shade;l*=shade;b*=shade
    }
    if(golden){
     r=mix(r,soft(r),golden);l=mix(l,soft(l),golden);b=mix(b,soft(b),golden)
    }
    const haze=smooth((d-100)/70)*.41
    r=mix(r,hor[0]*.7,haze);l=mix(l,hor[1]*.7,haze);b=mix(b,hor[2]*.7,haze)
    if(halo>.01&&!moon){r+=halo*39;l+=halo*19;b+=halo*8}
   }
   const edge=1-.22*((i/w-.5)**2+(j/h-.5)**2)
   pixels[o*4]=r*edge;pixels[o*4+1]=l*edge;pixels[o*4+2]=b*edge;pixels[o*4+3]=255
  }
  return pixels
 }
 return render
}

// Keep the main thread free while calculating shadows. Only queue the latest view.
function exteriorSource(){
 return ['const daylight=false,clamp01=x=>Math.max(0,Math.min(1,x))',projectSun.toString(),atmosphereEngine.toString(),
  'let paint;self.onmessage=({data})=>{if(data.groups){paint=atmosphereEngine(data);return}const pixels=paint(data);self.postMessage(pixels,[pixels.buffer])}'].join('\n')
}
function installExterior(){
 const view=$('realView'),canvas=$('realCanvas'),ctx=canvas.getContext('2d'),wait=$('realWait')
 const range=$('lightRange'),play=$('lightPlay'),steps=[...$('lightSteps').children]
 const choices=[...$('lightSchemes').children]
 let scheme=1
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let worker,paint,current,next,refine,auto,playing=false,dir=1,angle=2.1251,eye=43.5,zoom=1,phase=2
 const limit=(v,a,b)=>Math.min(b,Math.max(a,v))
 const points=new Map()
 let pending=false
 function start(){
  if(worker||paint||pending)return
  pending=true
  const img=new Image()
  img.onload=img.onerror=()=>{
   let plate
   if(img.naturalWidth)try{
    const temp=document.createElement('canvas'),w=temp.width=img.naturalWidth,h=temp.height=img.naturalHeight
    const ctx=temp.getContext('2d')
    ctx.drawImage(img,0,0)
    plate={w,h,data:ctx.getImageData(0,0,w,h).data}
   }catch{}
   pending=false
   initialise(plate)
   run()
  }
  img.src='skyline.webp'
 }
 function initialise(plate){
  if(worker||paint)return
  const mesh=makeExterior();mesh.plate=plate
  try{
   const url=URL.createObjectURL(new Blob([exteriorSource()],{type:'text/javascript'}))
   worker=new Worker(url)
   URL.revokeObjectURL(url)
   worker.onmessage=e=>finish(e.data)
   worker.onerror=()=>{
    worker.terminate();worker=null
    paint=atmosphereEngine(mesh);next=next||current;current=null;run()
   }
   worker.postMessage(mesh)
  }catch{worker?.terminate();worker=null;paint=atmosphereEngine(mesh)}
 }
 function run(){
  if(pending||current||!next||!view.open)return
  current=next;next=null
  if(worker)worker.postMessage(current)
  else setTimeout(()=>finish(paint(current)),0)
 }
 function finish(pixels){
  const {w,h,quick}=current
  current=null
  if(!view.open)return
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.putImageData(new ImageData(pixels,w,h),0,0)
  wait.hidden=true;view.classList.add('ready')
  if(next)run()
  else if(playing)auto=setTimeout(()=>{
   phase=limit(phase+dir*.025,0,4)
   if(phase===0||phase===4)dir=-dir
   refresh(true)
  },36)
 }
 function refresh(quick=true){
  if(!view.open)return
  clearTimeout(auto);clearTimeout(refine)
  range.value=phase
  steps.forEach((b,i)=>b.setAttribute('aria-pressed',i===Math.round(phase)))
  choices.forEach((b,i)=>b.setAttribute('aria-pressed',i===scheme))
  view.dataset.camera=[phase,angle,eye,zoom,scheme].map(v=>+v.toFixed(4)).join(',')
  const W=view.clientWidth,H=view.clientHeight
  const scale=Math.min(devicePixelRatio||1,Math.sqrt((quick?(playing?183000:88000):1480000)/(W*H)))
  const inset=Math.min(.25,(view.querySelector('.realBase').offsetHeight+12)/H)
  next={angle,eye,zoom:zoom*(1-inset*.39),inset,phase,scheme,w:Math.max(1,Math.round(W*scale)),h:Math.max(1,Math.round(H*scale)),quick}
  run()
  if(quick&&!playing)refine=setTimeout(()=>refresh(false),240)
 }
 function motion(on){
  playing=on;clearTimeout(auto)
  play.textContent=on?'Ⅱ':'▶'
  play.setAttribute('aria-pressed',on)
 }
 function open(){
  if(view.open)return
  stopSpin();mode(false)
  view.showModal()
  if(!reduced)view.animate([{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'scale(1)'}],{duration:620,easing:'ease-out'})
  requestAnimationFrame(()=>{if(view.open){start();refresh()}})
 }
 function close(){
  motion(false);clearTimeout(refine);points.clear();next=null
  if(reduced)view.close()
  else view.animate([{opacity:1},{opacity:0}],320).onfinish=()=>view.close()
 }
 view.oncancel=e=>{e.preventDefault();close()}
 $('realExit').onclick=close
 $('realBtn').onclick=open
 choices.forEach((b,i)=>b.onclick=()=>{motion(false);scheme=i;refresh(false)})
 steps.forEach((b,i)=>b.onclick=()=>{motion(false);phase=i;refresh()})
 range.oninput=()=>{motion(false);phase=+range.value;refresh()}
 play.onclick=()=>{motion(!playing);if(phase===4)dir=-1;if(phase===0)dir=1;refresh()}
 function magnify(k){zoom=limit(zoom*k,.67,3.8);refresh()}
 const [plus,reset,minus]=view.querySelectorAll('.realZoom button')
 plus.onclick=()=>magnify(1.2)
 minus.onclick=()=>magnify(1/1.2)
 reset.onclick=()=>{angle=2.1251;eye=43.5;zoom=1;refresh()}
 canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.001))}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e)}
 canvas.onlostpointercapture=e=>points.delete(e.pointerId)
 function gap(){
  const [a,b]=points.values()
  return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))
 }
 canvas.onpointermove=e=>{
  const p=points.get(e.pointerId)
  if(!p)return
  const old=points.size>1?gap():0
  points.set(e.pointerId,e)
  if(old)return magnify(gap()/old)
  angle=(angle-(e.clientX-p.clientX)*5/view.clientWidth/zoom)%(2*Math.PI)
  eye=limit(eye+(e.clientY-p.clientY)*65/view.clientHeight,1.65,48)
  refresh()
 }
 window.addEventListener('resize',()=>refresh())
 window.addEventListener('keydown',e=>{
  if(!view.open)return
  e.stopImmediatePropagation()
  if(e.target===range)return
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){angle+=e.key==='ArrowRight'?.1:-.1;refresh()}
  if(e.key==='+'||e.key==='-')magnify(e.key==='+'?1.1:1/1.1)
 },true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){motion(false);refresh(false)}})
 if(/^#real(\/|$)/.test(location.hash)){
  const path=location.hash.slice(6).replaceAll('_',''),v=path.split(',').map(Number)
  if(path==='night')phase=4
  else if((v.length===4||v.length===5)&&v.every(Number.isFinite)){
   if([0,1,2].includes(v[4]))scheme=v[4]
   phase=limit(v[0],0,4);angle=v[1]%(2*Math.PI);eye=limit(v[2],1.65,48);zoom=limit(v[3],.67,3.8)
  }
  open()
 }
}
if(typeof document!=='undefined')installExterior()
