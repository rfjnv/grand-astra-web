import {atmosphere,lighting} from './atmosphere.js'
import {finishes,streetscape,house} from './district.js'
// Three.js r169 (MIT, see LICENSE-three.txt). Read the shared survey mesh without mutating it.
import {vehicles} from './vehicles.js'
import {promenade} from './promenade.js'
import * as T from './three.js'
const canvas=document.querySelector('canvas'),status=document.querySelector('#status')
let savedZoom=1
const points=new Map(),tour=promenade(request,()=>{
 if(tour.active){stopFlight();savedZoom=camera.zoom;camera.zoom=1}
 else camera.zoom=savedZoom
 resize()
},points)
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
renderer.toneMapping=T.ACESFilmicToneMapping
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.35,580)
const {sin,cos,PI}=Math
let seed=876
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const color=c=>new T.Color(c)
const skyMap=await new T.TextureLoader().loadAsync('../skyline.webp')
skyMap.colorSpace=T.SRGBColorSpace
skyMap.wrapS=T.MirroredRepeatWrapping
const env=skyMap.clone()
env.mapping=T.EquirectangularReflectionMapping
env.needsUpdate=true
scene.environment=env
const sky=atmosphere(skyMap)
scene.add(sky)
const sun=new T.DirectionalLight(),fill=new T.HemisphereLight()
sun.castShadow=true
sun.shadow.mapSize.setScalar(innerWidth<700?1024:2048)
Object.assign(sun.shadow.camera,{left:-52,right:52,bottom:-52,top:52,near:1,far:200})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.035
sun.shadow.bias=-.00017
scene.add(sun,sun.target,fill)
// Local stone relief in metre-based UV coordinates.
function grain(scale){
 const bytes=new Uint8Array(256*256)
 for(let i=0;i<bytes.length;i++)bytes[i]=95+rand()*60+10*sin(i*.02454+sin((i>>8)*.098))
 const tex=new T.DataTexture(bytes,256,256,T.RedFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.repeat.setScalar(scale)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
const materials={},batches={}
function material(key,props){
 materials[key]=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,...props})
 batches[key]={position:[],color:[],uv:[]}
}
material('stone',{roughness:.8,bumpMap:grain(.63),bumpScale:.012})
material('road',{roughness:.91})
material('grass',{roughness:1})
// Retain the original seed offset for the building and garden.
seed=1438976560
material('metal',{roughness:.38,metalness:.42})
material('cars',{roughness:.25,metalness:.34})
material('alloy',{roughness:.29,metalness:.48,emissive:0x393d42})
material('trim',{roughness:.72})
material('led',{emissive:0xd4ecff,emissiveIntensity:.68})
material('autoGlass',{roughness:.14,metalness:.67})
for(const key of ['cars','autoGlass']){
 const mat=materials[key]
 mat.customProgramCacheKey=()=>key
 mat.onBeforeCompile=shader=>{
  shader.uniforms.horizon={value:skyMap}
  shader.uniforms.skyTint=sky.material.uniforms.tint
  shader.fragmentShader='uniform sampler2D horizon;uniform vec3 skyTint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 viewRay=normalize(vViewPosition);
   vec3 mirrorRay=inverseTransformDirection(reflect(-viewRay,normal),viewMatrix);
   vec3 cityLight=texture2D(horizon,vec2(.82+atan(mirrorRay.x,mirrorRay.z)*.63662,clamp(.41+.68*mirrorRay.y,.09,.98)),1.7).rgb*skyTint;
   float grazing=pow(1.-abs(dot(viewRay,normal)),3.);
   outgoingLight=outgoingLight*${key==='cars'?'.96':'.46'}+cityLight*(${key==='cars'?'.04':'.24'}+.43*grazing);
   #include <opaque_fragment>
  `)
 }
}
material('glass',{roughness:.105,metalness:.76,envMapIntensity:1.55})
material('warm',{roughness:.18,metalness:.72,envMapIntensity:1.4})
material('town',{roughness:.88})
material('litWindow',{roughness:.36})
finishes(material,materials)
// Seamless limestone mottling with fine pores. Keep the landscape seed independent.
function limestone(){
 const size=512,bytes=new Uint8Array(size*size*4)
 let s=731
 const random=()=>((s=s*16807%2147483647)/2147483647)
 const noise=Float32Array.from({length:256*256},random)
 function sample(x,y){
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j
  const at=(u,v)=>noise[(u&255)+256*(v&255)]
  return (1-b)*((1-a)*at(i,j)+a*at(i+1,j))+b*((1-a)*at(i,j+1)+a*at(i+1,j+1))-.5
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size
  const strata=sample(u*8,v*32+sample(u*4,v*4)*3)
  const tone=240+25*sample(u*4,v*8)+23*strata+19*sample(u*64,v*128)+13*(random()-.5)-(random()<.018?random()*88:0)
  const i=4*(y*size+x)
  bytes[i]=bytes[i+1]=bytes[i+2]=Math.min(255,tone)
  bytes[i+3]=255
 }
 const tex=new T.DataTexture(bytes,size,size)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.repeat.setScalar(.46)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
materials.stone.map=limestone()
materials.stone.bumpScale=.004
// Keep texture scale tied to the model, and wash the entry piers at night.
{
 const key='stone'
 const mat=materials[key]
 mat.customProgramCacheKey=()=>key
 mat.onBeforeCompile=shader=>{
  shader.uniforms.dusk=sky.material.uniforms.night
  shader.vertexShader='varying vec3 worldPt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldPt=position;')
  shader.fragmentShader='varying vec3 worldPt;uniform float dusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=worldPt;
   float grain=fract(sin(dot(floor(p*83.),vec3(67.13,13.17,36.27)))*3675.);

   outgoingLight*=.99+.02*grain;
   vec2 delta=p.xz-vec2(17.734,-16.35);
   float u=dot(delta,vec2(.513,.859));
   float offset=abs(dot(delta,vec2(.859,-.513)));
   if(offset<.86&&u>0.&&u<20.4){
    float edge=min(min(abs(u-1.16),abs(u-6.88)),min(abs(u-13.46),abs(u-19.3)));
    float h=abs(p.y-2.33);
    float wash=exp(-edge*edge/(.035+.105*h*h)-h*.68);
    float band=exp(-abs(p.y-5.04)*3.4);
    outgoingLight+=vec3(1.,.57,.25)*dusk*(wash*.84+band*.57);
   }
   #include <opaque_fragment>
  `)
 }
}
function polygon(key,c,pts){
 const data=batches[key],rgb=color(c)
 const v=pts.map(p=>new T.Vector3(...p))
 const n=new T.Triangle(...v.slice(0,3)).getNormal(new T.Vector3())
 for(let i=2;i<v.length;i++)for(const j of [0,i-1,i]){
  const {x,y,z}=v[j]
  data.position.push(x,y,z)
  data.color.push(rgb.r,rgb.g,rgb.b)
  data.uv.push(Math.abs(n.y)>.7?x:x*n.z-z*n.x,Math.abs(n.y)>.7?z:y)
 }
}
// Reflect the exterior only. A mirrored camera reverses its horizontal basis.
const mirrors=edges.slice(0,2).map(({a,b},i)=>{
 const normal=new T.Vector3(b,0,-a)
 const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,new T.Vector3(...edges[i].P(0,0,.06)))
 const target=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 const bounds=new T.Box3().setFromPoints([0,edges[i].L].flatMap(u=>
  [-.54,.25].map(n=>new T.Vector3(...edges[i].P(u,0,n)))))
 bounds.max.y=36
 return {plane,target,bounds,cam:new T.PerspectiveCamera()}
})
const resolution=new T.Vector2()
function reflections(){
 renderer.getDrawingBufferSize(resolution)
 const scale=Math.min(.65,Math.sqrt(320000/(resolution.x*resolution.y)))
 camera.updateMatrixWorld()
 const viewVolume=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 for(const {plane,target,cam,bounds} of mirrors){
  const distance=plane.distanceToPoint(camera.position)
  if(distance<.01||!viewVolume.intersectsBox(bounds))continue
  target.setSize(Math.ceil(resolution.x*scale),Math.ceil(resolution.y*scale))
  cam.position.copy(camera.position).addScaledVector(plane.normal,-2*distance)
  cam.up.setFromMatrixColumn(camera.matrixWorld,1).reflect(plane.normal)
  cam.lookAt(camera.getWorldDirection(new T.Vector3()).reflect(plane.normal).add(cam.position))
  cam.projectionMatrix.copy(camera.projectionMatrix)
  cam.projectionMatrix.elements[8]*=-1
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  sky.position.copy(cam.position)
  renderer.clippingPlanes=[plane]
  renderer.setRenderTarget(target)
  renderer.render(scene,cam)
 }
 renderer.clippingPlanes=[]
 renderer.setRenderTarget(null)
}
for(const mat of [materials.glass,materials.warm]){
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{
   city:{value:skyMap},dusk:sky.material.uniforms.night,skyTint:sky.material.uniforms.tint,
   streetView:{value:mirrors[1].target.texture},sideView:{value:mirrors[0].target.texture},
   viewportSize:{value:resolution}
  })
  shader.vertexShader='varying vec3 pane;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npane=position;')
  shader.fragmentShader=`
  varying vec3 pane;
  uniform sampler2D city,streetView,sideView;
  uniform vec2 viewportSize;
  uniform float dusk;
  uniform vec3 skyTint;
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 ray=normalize(pane-cameraPosition);
   vec3 N=inverseTransformDirection(normal,viewMatrix);
   vec3 ref=reflect(ray,N);
   float cosine=abs(dot(ray,N));
   float fresnel=pow(1.-cosine,4.);
   vec2 screen=gl_FragCoord.xy/viewportSize;
   screen.x=1.-screen.x;
   vec3 exterior=texture2D(city,vec2(atan(ref.x,ref.z)*.63662+.82,clamp(.61+ref.y,.02,.98))).rgb*skyTint;
   if(N.z<-.99)exterior=texture2D(sideView,screen).rgb;
   if(N.x>.85&&N.z<-.5)exterior=texture2D(streetView,screen).rgb;
   // Virtual back wall, ceiling and timber dividers seen through tinted panes.
   vec3 tangentWall=vec3(-N.z,0.,N.x);
   float floorY=5.3*floor(pane.y/5.3);
   vec3 back=pane+ray*(3.7/max(.15,cosine));
   float u=dot(back,tangentWall);
   float v=back.y-floorY;
   float bay=fract(u/3.4);
   float edge=min(bay,1.-bay);
   float slat=smoothstep(.013,.025,edge);
   float ceiling=smoothstep(3.85,4.,v);
   float lamp=(1.-smoothstep(.12,.16,abs(bay-.5)))*(1.-smoothstep(.04,.11,abs(v-3.64)));
   float wall=.28+.42*slat+.18*ceiling;
   wall*=.5+.5*smoothstep(.0,.9,v);
   wall*=.72+.28*smoothstep(.03,.38,edge);
   vec3 room=vec3(.043,.038,.033)*wall+totalEmissiveRadiance*(wall*.72+lamp*2.3);
   vec3 coating=vec3(.74,.89,.97);
   outgoingLight=mix(room+outgoingLight*.048,exterior*coating,.30+.58*fresnel);
   #include <opaque_fragment>
  `)
 }
}
for(let i=0;i<faces.length;i++){
 if(i===trees[0][0])i=treeEnd
 const [g,c,p,m]=faces[i]
 if(m===5)continue
 let key='stone',tone=c
 if(m===1||m===2){
  key=m===2||rand()<.29?'warm':'glass'
  tone=rand()<.5?'#707b83':'#596973'
 }else if(g==='vehicles')continue
 else if(c===lawn)key='grass'
 else if(g==='landscape'||g==='site'){
  if(c==='#c4bfaf')continue // the paving shader includes these joints
  if(c===path||c==='#d6c8b3'||c==='#999996')key='paving'
  else if(c==='#dbd6c9'||c==='#d6d1c2')key='sidewalk'
  else if(['#65676a','#787b7c','#57595c'].includes(c))key='road'
  else key='town'
 }
 else if(color(c).r<.13)key='metal'
 polygon(key,tone,p)
}
roofDetails((tone,...p)=>polygon('stone',tone,p),false)
const cars=obstacles.filter(([x,z])=>bays.some(([u,v])=>x===u&&z===v))
vehicles(polygon,cars)
function tile(x,z,w,d,y,c,key='town'){
 polygon(key,c,[[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]])
}
tile(-79,-79,158,158,-.46,'#708151','grass')
for(const [a,b] of [[-82,-18],[23,71]]){
 for(const [l,r,c] of [[0,1.8,'#cec8b8'],[1.8,10.2,'#65676a'],[10.2,11.7,'#d6d1c2']])
  polygon(l===1.8?'road':'sidewalk',c,[street(a,-.325,l),street(a,-.325,r),street(b,-.325,r),street(b,-.325,l)])
 for(let k=a;k<b;k+=4)polygon('town','#eeeae0',[street(k,-.31,5.95),street(k,-.31,6.05),street(k+1.7,-.31,6.05),street(k+1.7,-.31,5.95)])
}
for(const [l,r] of [[-56,-18],[23,52]]){
 polygon('sidewalk','#b6b3a2',[street(l,-.335,-4),street(l,-.335,0),street(r,-.335,0),street(r,-.335,-4)])
}
const plantLater=[]
const distantTrees=[]
streetscape(polygon,street,distantTrees)
for(let j=-45;j<55;j+=7){
 const [x,,z]=street(j,0,14)
 if(j< -3||j>25)plantLater.push([x,z,9])
}
// Low-rise, illustrative neighbourhood beyond the surveyed parcel.
for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){
 const x=i*16+rand()*4,z=j*16+rand()*4
 if(Math.hypot(x,z)<49||Math.hypot(x,z)>59||doorCoordsLocal(x,z)>-10)continue
 const w=8+rand()*5,d=7+rand()*5,h=4+Math.floor(rand()*3)*3
 const c=['#e8d6bb','#d0c3ae','#d7d0c7'][Math.floor(rand()*3)]
 const roof=['#898889','#9d9084','#978177'][Math.floor(rand()*3)]
 tour.houses.push([x,z,w,d])
 const ring=[[x,0,z],[x+w,0,z],[x+w,0,z+d],[x,0,z+d]]
 house(polygon,ring,h,c,roof)
}
function doorCoordsLocal(x,z){return (x-F[1][0])*edges[1].b-(z-F[1][1])*edges[1].a}
const lightStreet=lighting(scene,tour,street,materials,material,polygon)
for(const [key,data] of Object.entries(batches)){
 const geo=new T.BufferGeometry()
 for(const [name,values] of Object.entries(data)){
  geo.setAttribute(name,new T.Float32BufferAttribute(values,name==='uv'?2:3))
  values.length=0
 }
 geo.computeVertexNormals()
 // Average adjacent glass facets across the curved windscreen.
 if(key==='autoGlass'){
  const {position,normal}=geo.attributes,groups=new Map()
  for(let j=0;j<position.count;j++){
   const id=new T.Vector3().fromBufferAttribute(position,j).toArray().join(',')
   if(!groups.has(id))groups.set(id,[])
   groups.get(id).push(j)
  }
  for(const indices of groups.values()){
   const normals=indices.map(j=>new T.Vector3().fromBufferAttribute(normal,j))
   indices.forEach((j,k)=>{
    const avg=new T.Vector3()
    for(const n of normals)if(n.dot(normals[k])>.85)avg.add(n)
    avg.normalize();normal.setXYZ(j,avg.x,avg.y,avg.z)
   })
  }
 }
 const mesh=new T.Mesh(geo,materials[key])
 mesh.castShadow=!['road','grass','paving','sidewalk'].includes(key)
 if(['glass','warm','stone','metal'].includes(key))mesh.layers.set(1)
 mesh.receiveShadow=true
 scene.add(mesh)
}
// Clustered foliage with transparent leaf silhouettes, branching trunks and contact shade.
function paint(fn){
 const c=document.createElement('canvas');c.width=c.height=256
 fn(c.getContext('2d'))
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace
 return texture
}
const twigs=paint(ctx=>{
 // Branchlets with alternating tapered leaves and a lighter midrib.
 ctx.translate(128,128)
 for(let i=0;i<13;i++){
  ctx.save()
  ctx.rotate(i*2.4+rand()*.35)
  const length=65+rand()*45
  ctx.strokeStyle='#8e7754';ctx.lineWidth=1.6
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-8,length*.6,0,length);ctx.stroke()
  for(let j=0;j<21;j++){
   const y=9+(length-9)*(j+rand())/21
   const v=165+rand()*90,l=12+rand()*13,w=l*(.23+.12*rand())
   ctx.save();ctx.translate(-3,y);ctx.rotate((j%2?1:-1)*(.42+rand()*1.12))
   ctx.fillStyle='rgb('+v+','+v+','+(v*.87)+')'
   ctx.beginPath();ctx.moveTo(0,0)
   ctx.bezierCurveTo(w,.15*l,w,.58*l,0,l)
   ctx.bezierCurveTo(-w,.66*l,-w,.26*l,0,0);ctx.fill()
   ctx.fillStyle='#ffffff40';ctx.fillRect(-.4,0,.8,l*.82);ctx.restore()
  }
  ctx.restore()
 }
})
twigs.anisotropy=2
const shade=paint(ctx=>{
 const grad=ctx.createRadialGradient(128,128,0,128,128,128)
 grad.addColorStop(0,'#120f09b0');grad.addColorStop(.45,'#1a180f58');grad.addColorStop(1,'#15140800')
 ctx.fillStyle=grad;ctx.fillRect(0,0,256,256)
})
const branches=[],leaves=[],shades=[],obj=new T.Object3D()
function instance(list,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz)
 obj.updateMatrix();list.push([obj.matrix.clone(),color(c)])
}
function limb(start,end,radius){
 const dir=end.clone().sub(start)
 obj.position.lerpVectors(start,end,.5)
 obj.scale.set(radius,dir.length()+.012,radius)
 obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
 obj.updateMatrix()
 branches.push([obj.matrix.clone(),color('#86735c')])
}
function plant(x,z,h,shrub=false){
 if(!shrub&&doorCoordsLocal(x,z)<-7&&Math.hypot(x,z)>38)h*=.8
 const radius=h*(shrub?.78:.21+rand()*.15)
 const close=h<9&&!shrub
 const base=new T.Vector3(x,-.34,z)
 const fork=base.clone().add(new T.Vector3((rand()-.5)*h*.04,h*(.26+rand()*.09),(rand()-.5)*h*.04))
 if(!shrub){
  tour.post.push([x,z,.28+h*.016])
  limb(base,fork,h*.044)
 }
 instance(shades,'#ffffff',x,shrub?-.29:-.28,z,radius*3,radius*3,1,-PI/2)
 const tone=color(['#a4b95e','#789e50','#8dab57','#b5bd5a','#7c9d61'][Math.floor(rand()*5)])
 const count=shrub?4:close?12:8
 for(let j=0;j<count;j++){
  const a=2.4*j+rand()*.72,t=(j+rand())/count
  const reach=radius*Math.sqrt(1-t*t)*(.54+.49*rand())
  const tip=new T.Vector3(x+reach*cos(a),h*((shrub?.23:.48)+t*.42+rand()*.1)-.33,z+reach*sin(a))
  const root=fork.clone().lerp(new T.Vector3(x,h*.69,z),t*.78)
  const elbow=root.clone().lerp(tip,.48)
  elbow.x+=sin(a)*radius*.11
  elbow.z-=cos(a)*radius*.11
  elbow.y-=.044*h
  if(!shrub){
   if(!j)limb(fork,new T.Vector3(x,h*.69,z),h*.026)
   limb(root,elbow,h*.014)
   limb(elbow,tip,h*.01)
  }
  const clusters=shrub?4:close?6:4
  for(let k=0;k<clusters;k++){
   const theta=2.4*k+a,dist=k===0?0:radius*(.14+.31*rand())
   const p=tip.clone().add(new T.Vector3(dist*cos(theta),dist*(rand()-.32),dist*sin(theta)))
   if(close&&k)limb(tip,p,h*.0045)
   const size=radius*(close?.57+rand()*.51:.85+rand()*.64)
   const leaf=tone.clone().multiplyScalar(.73+t*.62+rand()*.42)
   for(let n=0;n<2;n++)instance(leaves,leaf,p.x,p.y,p.z,size,size,1,rand()*1.9-.95,theta+n*PI/2,rand()*PI)
  }
 }
}
for(const args of plantLater)plant(...args)
for(const [,x,z,h] of trees)plant(x,z,h*1.25)
for(let i=0;i<70;i++){
 const a=i*2.4,r=40+rand()*19,x=r*cos(a),z=r*sin(a)
 if(doorCoordsLocal(x,z)< -4)plant(x,z,8+rand()*10)
}
for(let k=0;k<24;k++){
 const x=-45+k*3.7
 if(doorCoordsLocal(x,-39)<-3)plant(x,-39,9+rand()*10)
 if(doorCoordsLocal(x,38)<-3)plant(x,38,11+rand()*8)
 if(k%2)plant(-47,x*.85,12+rand()*7)
}
// Illustrative trees across the road, beyond the entrance camera.
for(const [u,d,h] of [[-1,32,10],[6,34,12],[15,31,9],[22,35,14]]){
 const [x,,z]=street(u,0,d)
 plant(x,z,h)
}
for(let x=-26;x<-16;x+=.84)plant(x,-17.3,.58+rand()*.36,true)
for(let x=-9;x<-.9;x+=.7)plant(x,-23,.68+rand()*.32,true)
for(const [x,z] of [[-8,12],[2,14],[10,15],[18,16],[23,12],[-4,-33],[2,-32],[-12,-36]])plant(x,z,10+rand()*5)
for(const args of distantTrees)plant(...args)
for(const [x,z,a,L,W] of cars){
 instance(shades,'#ffffff',x,-.281,z,L*3.05,W*3.9,1,-PI/2,0,-a)
 for(const u of [-L*.61,L*.61])for(const v of [W-.09,.09-W])
  instance(shades,'#ffffff',x+u*cos(a)-v*sin(a),-.278,z+u*sin(a)+v*cos(a),.95,.59,1,-PI/2,0,-a)
}
function populate(data,geo,mat,shadow=true){
 const batch=new T.InstancedMesh(geo,mat,data.length)
 data.forEach(([matrix,c],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,c)})
 batch.castShadow=shadow;batch.receiveShadow=shadow;scene.add(batch)
}
const bark=paint(ctx=>{
 ctx.fillStyle='#d8cebf';ctx.fillRect(0,0,256,256)
 for(let i=0;i<900;i++){
  ctx.fillStyle=rand()<.5?'#5e473945':'#ffefcf60'
  ctx.fillRect(rand()*256,rand()*256,1+rand()*4,rand()*60)
 }
})
populate(branches,new T.CylinderGeometry(.31,.54,1,9),new T.MeshLambertMaterial({map:bark}))
populate(leaves,new T.PlaneGeometry(),new T.MeshLambertMaterial({map:twigs,alphaTest:.36,side:T.DoubleSide,emissive:0x60772c,emissiveMap:twigs,emissiveIntensity:.18}))
populate(shades,new T.PlaneGeometry(),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),false)
camera.layers.enable(1)
const presets=[
 [2.125,44,15,0,-5,107],
 [2.18,2.1,3.65,22.8,-7.6,21],
 [-1.29,47,16,-6,0,116],
 [PI,133,4,-3,-5,3]
]
const times=[
 [[52,42,-60],0xffe3bd,2.1,1.25,0xe4ecff,0xfff3e9,.77],
 [[47,78,-24],0xfff8e9,2.48,1.45,0x7cb3e8,0xe9f4ff,.79],
 [[3,24,-84],0xffd4a0,2.58,1.07,0x759cca,0xfff4e7,.84],
 [[-18,40,76],0x9abdf8,.49,.37,0x141f3a,0x395172,.76]
]
let state,view,time,raf=0,flight=null
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
// Blend the orbit in polar coordinates. Interpolate the lens shift separately
// so the verticals stay straight on arrival and the overhead shot never snaps.
function orbit([angle,eye,y,x,z,distance,tilt]){
 return [angle,Math.hypot(distance,eye-y),Math.atan2(eye-y,distance),x,y,z,tilt]
}
function transit(from,to,t){
 const [angle,r,pitch,x,y,z,tilt]=from.map((v,i)=>v+(to[i]-v)*t)
 return [angle,y+r*sin(pitch),y,x,z,r*cos(pitch),tilt]
}
function stopFlight(){
 if(!flight)return
 flight=null;view=-1
 pressed('views',view)
}
function animateView(now){
 const {from,to,start,duration,zoom}=flight
 const t=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/duration))
 const k=t*t*(3-2*t)
 if(t===1){
  state=[...presets[view],Number(view===3)]
  camera.zoom=1;flight=null
 }else{
  state=transit(from,to,k)
  camera.zoom=Math.pow(zoom,1-k)
  request()
 }
}
function render(){
 raf=0
 if(tour.active)tour.update(camera)
 else{
  if(flight)animateView(performance.now())
  const [angle,eye,target,x,z,distance,tilt]=state
  camera.position.set(x+sin(angle)*distance,eye,z+cos(angle)*distance)
  const elevation=Math.atan2(eye-target,distance)
  const pitch=tilt*elevation
  camera.lookAt(x,eye-distance*Math.tan(pitch),z)
  camera.updateProjectionMatrix()
  camera.projectionMatrix.elements[9]-=camera.projectionMatrix.elements[5]*Math.tan(elevation-pitch)
  camera.projectionMatrix.elements[9]+=innerWidth<780?.09:.05
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
 }
 // Build the full shadow map once per light change, before rendering the mirrors.
 if(renderer.shadowMap.needsUpdate){
  renderer.setScissor(0,0,1,1)
  renderer.setScissorTest(true)
  renderer.render(scene,camera)
  renderer.setScissorTest(false)
 }
 reflections()
 sky.position.copy(camera.position)
 renderer.render(scene,camera)
 status.hidden=true
}
function request(){if(!raf)raf=requestAnimationFrame(render)}
function pressed(id,k){
 document.querySelectorAll('#'+id+' button').forEach((b,i)=>b.setAttribute('aria-pressed',k===i))
}
function setView(i){
 const destination=[...presets[i],Number(i===3)]
 view=i
 if(!state||reduced.matches){
  flight=null;state=destination;camera.zoom=1
 }else{
  const from=orbit(state),to=orbit(destination)
  const delta=to[0]-from[0]
  const arc=Math.atan2(sin(delta),cos(delta))
  to[0]=from[0]+arc
  const duration=840+Math.abs(arc)*145+Math.abs(from[2]-to[2])*115
  flight={from,to,start:performance.now(),duration,zoom:camera.zoom}
 }
 pressed('views',i);request()
}
function setTime(i){
 time=i;pressed('lights',i)
 const [dir,light,power,ambient,high,tint,exposure]=times[i],night=i===3
 sun.position.fromArray(dir);sun.color.set(light);sun.intensity=power
 fill.color.set(night?0xadbfea:0xe6efff);fill.groundColor.set(0xe6d0b7);fill.intensity=ambient
 scene.environmentIntensity=night?.11:.46
 const u=sky.material.uniforms
 u.sun.value.copy(sun.position).normalize();u.high.value.set(high);u.tint.value.set(tint);u.night.value=+night
 const horizon=[0xffe1be,0xc5dff4,0xffac75,0x334260][i]
 u.horizon.value.set(horizon);u.gold.value=[.22,0,.94,0][i]
 scene.fog=new T.FogExp2(horizon,[.003,.0026,.0036,.0047][i])
 sun.shadow.radius=[1.85,1.25,2.35,2.65][i]
 lightStreet(i)
 materials.litWindow.emissive.set(0xffb669).multiplyScalar(night?.81:i===2?.06:0)
 materials.warm.emissive.set(0xffb269).multiplyScalar(night?1.38:i===2?.037:0)
 materials.glass.emissive.set(night?0x101925:0x000000)
 renderer.toneMappingExposure=exposure;renderer.shadowMap.needsUpdate=true;request()
}
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt(2300000/(w*h))))
 renderer.setSize(w,h,false)
 camera.near=tour.active?.055:.35
 camera.aspect=w/h;camera.fov=tour.active?(w<h?79:63):2*Math.atan(Math.max(.358,.331/camera.aspect))*180/PI;request()
}
function zoom(k){if(tour.active)return;stopFlight();camera.zoom=T.MathUtils.clamp(camera.zoom*k,.64,3.6);request()}
const gap=()=>{const [a,b]=points.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e)}
canvas.onlostpointercapture=e=>points.delete(e.pointerId)
canvas.onpointermove=e=>{
 const prev=points.get(e.pointerId)
 if(!prev)return
 const d=points.size===2?gap():0;points.set(e.pointerId,e)
 if(tour.active)return tour.look(e.clientX-prev.clientX,e.clientY-prev.clientY)
 stopFlight()
 if(d)return zoom(gap()/d)
 state[0]-=(e.clientX-prev.clientX)*5/innerWidth/camera.zoom
 if(view===1)state[0]=T.MathUtils.clamp(state[0],1.26,3.02)
 const move=(e.clientY-prev.clientY)*70/innerHeight/camera.zoom
 state[1]=T.MathUtils.clamp(state[1]+move,view===3?72:state[6]>.7?Math.min(72,state[1]):1.6,view===1?21:145)
 request()
}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001))}
document.querySelectorAll('#views button').forEach((b,i)=>b.onclick=()=>setView(i))
document.querySelectorAll('#lights button').forEach((b,i)=>b.onclick=()=>setTime(i))
const [plus,home,minus]=document.querySelectorAll('aside button')
plus.onclick=()=>zoom(1.2);minus.onclick=()=>zoom(1/1.2);home.onclick=()=>setView(0)
addEventListener('resize',resize)
resize();setView(0);setTime(2)
if(location.hash==='#walk')tour.toggle(true)
