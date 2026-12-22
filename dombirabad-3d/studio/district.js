import * as T from './three.js'

// Separate random sequence so surface detail never moves trees or parked cars.
function generator(seed){
 return ()=>((seed=seed*16807%2147483647)/2147483647)
}
function surface(kind){
 const random=generator(745),canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#fafafa';ctx.fillRect(0,0,512,512)
 // Periodic noise, filtered at several scales before adding aggregate.
 for(const size of [4,16,64,256]){
  const layer=document.createElement('canvas')
  layer.width=layer.height=size+2
  const brush=layer.getContext('2d')
  const values=Array.from({length:size*size},()=>Math.floor(random()*255))
  for(let y=0;y<size+2;y++)for(let x=0;x<size+2;x++){
   const v=values[((y+size-1)%size)*size+(x+size-1)%size]
   brush.fillStyle='rgb('+v+','+v+','+v+')'
   brush.fillRect(x,y,1,1)
  }
  ctx.globalAlpha=kind==='grass'?.19:kind==='road'?.094:.044
  ctx.drawImage(layer,1,1,size,size,0,0,512,512)
 }
 ctx.globalAlpha=1
 const pixels=ctx.getImageData(0,0,512,512)
 for(let i=0;i<pixels.data.length;i+=4){
  const speck=(random()-.5)*(kind==='road'?92:42)-(random()<.055?random()*65:0)
  for(let c=0;c<3;c++)pixels.data[i+c]+=speck
 }
 ctx.putImageData(pixels,0,0)
 if(kind==='grass'){
  for(let i=0;i<36000;i++){
   const x=random()*512,y=random()*512
   ctx.strokeStyle=random()<.5?'#405a3955':'#d8f3b577'
   ctx.lineWidth=.6+random()
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random()*7-3,y+random()*7);ctx.stroke()
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.repeat.setScalar(kind==='grass'?.32:.45)
 map.anisotropy=4
 return map
}
export function finishes(material,materials){
 for(const key of ['road','grass','paving','sidewalk']){
  if(key==='sidewalk'||key==='paving')material(key,{roughness:.88})
  const mat=materials[key]
  mat.map=key==='sidewalk'?materials.paving.map:surface(key)
  mat.bumpMap=mat.map
  mat.bumpScale=key==='grass'?.012:.004
  mat.customProgramCacheKey=()=>key
  mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 groundPt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ngroundPt=position;')
   shader.fragmentShader='varying vec3 groundPt;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 p=groundPt.xz;
    vec2 delta=p-vec2(17.7339,-16.35);
    vec2 axis=normalize(vec2(10.442,17.4817));
    vec2 streetUV=vec2(dot(delta,axis),dot(delta,vec2(axis.y,-axis.x)));
    float variation=texture2D(map,p*.071).r;
    ${key==='road'?`
     float n=streetUV.y;
     float tracks=min(abs(abs(n-6.)-1.23),abs(abs(n-6.)-2.94));
     float shoulder=min(abs(n-1.8),abs(n-10.2));
     float wear=exp(-tracks*tracks*6.)*.135+exp(-shoulder*4.)*.35;
     outgoingLight*=1.01+.51*variation-wear;
    `:key==='grass'?`
     outgoingLight*=mix(vec3(.81,1.03,.86),vec3(1.31,1.51,1.18),smoothstep(.38,.93,variation));
    `:`
     vec2 uv=${key==='sidewalk'?'streetUV/vec2(.9,.6)':'(p+vec2(34.,22.))/.7'};
     vec2 dist=abs(fract(uv+.5)-.5);
     vec2 aa=max(fwidth(uv),vec2(.0001));
     vec2 joint=1.-smoothstep(vec2(.004),vec2(.007)+aa*.6,dist);
     joint*=min(vec2(1.),.023/aa);
     float shade=fract(sin(dot(mod(floor(uv),64.),vec2(17.15,39.27)))*5413.);
     outgoingLight*=(1.04+.085*shade)*(1.-.38*max(joint.x,joint.y));
    `}
    #include <opaque_fragment>
   `)
  }
 }
}
export function streetscape(polygon,street,plantLater){
 const random=generator(281)
 const quad=(c,a,b,n,m,y,key='town')=>polygon(key,c,[street(a,y,n),street(b,y,n),street(b,y,m),street(a,y,m)])
 // Flush crossings at the gates and parking access.
 for(const side of [1.8,10.2]){
  const outer=side<6?side-.17:side+.17
  for(let i=-74;i<70;i++){
   const y=side<6&&i<22?-.306:-.259
   quad('#b3ac9d',i,i+1,side,outer,y-.005)
   quad('#d3ccbe',i+.007,i+.993,side,outer,y)
   for(const n of [side,outer])polygon('town','#918c81',[street(i,-.47,n),street(i+1,-.47,n),street(i+1,y,n),street(i,y,n)])
  }
 }
 // Narrow drainage slots at the outside edge of the road.
 for(let i=-60;i<66;i+=14){
  quad('#38393a',i,i+.66,9.86,10.17,-.302)
  for(let j=0;j<12;j++)quad('#7c7b76',i+j*.055,i+j*.055+.024,9.87,10.16,-.299)
 }
 // A few irregular repaired seams, with no repeating crack texture.
 for(let i=-52;i<62;i+=6+random()*12){
  let u=i,n=2+random()*4
  for(let j=0;j<24;j++){
   const v=u+random()*.28-.108,m=n+.04+random()*.13
   quadSeam(u,n,v,m)
   u=v;n=m
  }
 }
 function quadSeam(u,n,v,m){
  polygon('town','#555559',[street(u,-.319,n),street(u+.008,-.319,n),street(v+.008,-.319,m),street(v,-.319,m)])
 }
 quad('#bcae9f',-80,78,38,39,-.41,'sidewalk')
 quad('#cbc1ac',-80,78,11.7,13.1,-.342,'sidewalk')
 // Concept skyline across the street, outside the walkable parcel.
 for(let j=-6;j<=6;j++){
  const a=j*13.8,b=a+9+random()*3.5,n=44+random()*5,d=n+10
  const h=3.8+3*Math.floor(random()*3)
  const ring=[[a,n],[b,n],[b,d],[a,d]].map(([u,v])=>street(u,0,v))
  const tint=['#c9b599','#dfd9c4','#cec6b8','#b0a698'][Math.floor(random()*4)]
  house(polygon,ring,h,tint,j%2?'#746961':'#808688',random)
  quad('#aaa292',a-.7,b+.7,n-2,d+.8,-.416,'paving')
  const center=(a+b)*.5
  quad('#c8bfae',center-.84,center+.84,39,n-2,-.413,'paving')
  for(const u of [a-1,b-1]){
   const [x,,z]=street(u,0,37-random()*10)
   plantLater.push([x,z,6+random()*8])
  }
  const [x,,z]=street(a+1,0,15+random()*3)
  plantLater.push([x,z,5+random()*3])
 }
}
export function house(polygon,ring,h,c,roof,random=generator(Math.abs(Math.floor(ring[0][0]*387+ring[0][2]*971))||1)){
 const rise=.65+random()*1.65
 const windowWidth=.12+.07*random()
 const mid=ring[0].map((v,i)=>(v+ring[2][i])/2)
 for(let k=0;k<4;k++){
  const [a,,b]=ring[k],[u,,v]=ring[(k+1)%4]
  const length=Math.hypot(u-a,v-b)
  const sign=Math.sign((a-mid[0])*(v-b)-(b-mid[2])*(u-a))
  const P=(s,y,d=0)=>[a+s*(u-a)+sign*(v-b)*d/length,y,b+s*(v-b)-sign*(u-a)*d/length]
  const panel=(key,tone,l,r,y,t,d)=>polygon(key,tone,[P(l,y,d),P(r,y,d),P(r,t,d),P(l,t,d)])
  panel('town',c,0,1,-.5,h,0)
  panel('town','#81796e',0,1,-.49,.38,.023)
  panel('town','#ede2cc',0,1,h-.31,h-.15,.06)
  panel('town','#514c47',0,1,h-.15,h,.095)
  const ridge=s=>[mid[0]+(s[0]-mid[0])*.44,h+rise,mid[2]+(s[2]-mid[2])*.44]
  polygon('town',roof,[P(0,h),P(1,h),ridge(ring[(k+1)%4]),ridge(ring[k])])
  for(let j=0;j<3;j++)for(let y=.84;y<h-1;y+=3){
   if(k===0&&j===1&&y<1){
    panel('town','#eae0cb',.402,.598,-.49,2.43,.041)
    panel('town','#403936',.425,.575,-.49,2.23,.087)
    panel('town','#716356',.495,.505,-.49,2.23,.102)
    panel('town',roof,.38,.62,2.29,2.47,.21)
    continue
   }
   const l=.17+.33*j-windowWidth/2,r=l+windowWidth
   panel('town','#eee3d0',l-.013,r+.013,y-.09,y+1.66,.025)
   panel(random()<.21?'litWindow':'town','#42505a',l,r,y,y+1.55,.048)
   panel('town','#aaa192',(l+r)/2-.006,(l+r)/2+.006,y,y+1.55,.069)
   panel('town','#ddd6c7',l-.02,r+.02,y-.115,y,.085)
  }
 }
 polygon('town',roof,ring.map(([x,,z])=>[mid[0]+(x-mid[0])*.44,h+rise,mid[2]+(z-mid[2])*.44]))
}
