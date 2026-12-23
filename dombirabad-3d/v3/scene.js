import {atmosphere,lighting} from '../studio/atmosphere.js'
import {finishes,streetscape,house} from '../studio/district.js'
// Three.js r169 (MIT, see LICENSE-three.txt). Read the shared survey mesh without mutating it.
import {vehicles} from '../studio/vehicles.js'
import {promenade,smoothTurn} from './promenade.js?v=soft1'
import * as T from '../studio/three.js'
const canvas=document.querySelector('canvas'),status=document.querySelector('#status')
import {buildLevels} from './levels.js?v=shelter1'
const points=new Map(),tour=promenade(request,points)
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
 if(m===5||g==='roof')continue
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
panels(F,[roofStair],datum(7),'#d9d6cc',(tone,...p)=>polygon('stone',tone,p))
roofDetails((tone,...p)=>polygon('stone',tone,p),false)
const cars=obstacles.filter(([x,z])=>bays.some(([u,v])=>x===u&&z===v))
vehicles(polygon,cars)
function tile(x,z,w,d,y,c,key='town'){
 polygon(key,c,[[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]])
}
material('terrain',{roughness:1,map:materials.grass.map})
tile(-79,-79,158,158,-.46,'#708151','terrain')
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
const times=[
 [[52,42,-60],0xffe3bd,2.1,1.25,0xe4ecff,0xfff3e9,.77],
 [[47,78,-24],0xfff8e9,2.48,1.45,0x7cb3e8,0xe9f4ff,.79],
 [[3,24,-84],0xffd4a0,2.58,1.07,0x759cca,0xfff4e7,.84],
 [[-18,40,76],0x9abdf8,.49,.37,0x141f3a,0x395172,.76]
]
function pressed(id,k){
 document.querySelectorAll('#'+id+' button').forEach((b,i)=>b.setAttribute('aria-pressed',k===i))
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

const $=id=>document.getElementById(id)
const exterior=scene.children.filter(o=>o!==sky&&!o.isLight&&o!==sun.target)
const building=exterior.filter(o=>!o.layers.isEnabled(0))
const terrain=exterior.find(o=>o.material===materials.terrain)
const model=buildLevels(scene),slice=new T.Plane(new T.Vector3(0,-1,0),100)
renderer.localClippingEnabled=true
const presets=[[2.125,.26,110,0,16,-5],[2.18,.012,23,22,5,-7],[-1.29,.32,116,-6,16,0],[Math.PI,1.565,104,-3,6,-5]]
const modes=['cut','single','stack']
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const initial=location.hash.slice(1).split('/')
const number=(x,min,max,def)=>Number.isInteger(+x)&&+x>=min&&+x<=max?+x:def
let time=number(initial[3],0,3,2),level=number(initial[1],-1,7,1),cut=modes.includes(initial[2])?initial[2]:'cut'
let mode='orbit',view=number(initial[5],0,3,0),raf=0,anim=null,fade=0,messageTimer,saveTimer,drag
let spread=0,opening=null,entryPose=null,reveal=null
let state=presets[view].slice(),outside=state.slice(),planView=null
furnished=initial[4]!=='0'
const indoorLight=new T.HemisphereLight(0xfff8ee,0xe0d2bc,1.55)
scene.add(indoorLight)
const frame=()=>mode==='plans'&&(cut!=='cut'||level===-1)||mode==='room'&&level===-1
const title=f=>f<0?'Подвал':f===7?'Кровля':(f+1)+' этаж'
function say(msg){
 $('toast').hidden=false;$('toast').textContent=msg;clearTimeout(messageTimer)
 messageTimer=setTimeout(()=>$('toast').hidden=true,2300)
}
function save(){
 clearTimeout(saveTimer)
 const pose=tour.active?[walker.x,walker.z,walker.heading,walker.tilt,walker.height]:state
 const values=pose.map(n=>+n.toFixed(4)).join(',')
 history.replaceState(null,'','#'+[mode,level,cut,time,+furnished,view,values].join('/'))
}
function request(){if(!raf)raf=requestAnimationFrame(render)}
const orbitTurn=smoothTurn(request,(yaw,pitch)=>{
 state[0]-=yaw
 state[1]=T.MathUtils.clamp(state[1]+pitch,mode==='plans'?.2:0,1.565)
})
addEventListener('blur',orbitTurn.reset)
function fly(target){
 orbitTurn.reset()
 const diff=target[0]-state[0]
 target[0]=state[0]+Math.atan2(Math.sin(diff),Math.cos(diff))
 if(reduced.matches){state=target;anim=null}
 else anim={from:state.slice(),to:target,start:performance.now()}
 request()
}
// Fit the projected outline to the space between the toolbar and dock.
function planPose(){
 const stack=cut==='stack'
 const a=state[0],p=stack?.36:1.04,w=innerWidth,h=innerHeight
 const center=new T.Vector3(level<0||stack?-7:-2,stack?33:datum(level),level<0||stack?-7:-3)
 const right=new T.Vector3(cos(a),0,-sin(a))
 const axis=new T.Vector3(sin(a)*cos(p),sin(p),cos(a)*cos(p))
 const up=axis.clone().cross(right)
 const portrait=w<=780&&h>560,small=h<=560
 const availW=Math.max(w*.55,w-(portrait?45:196))
 const availH=Math.max(h*.39,h-(portrait?397:small?218:283))*(level<0&&!stack?.84:1)
 const focal=h/(2*Math.tan(19.5*PI/180))
 const dots=[]
 for(const f of stack?[-1,7]:[level])for(const [x,z] of f===-1?basement:F){
  for(const rise of [0,1.46]){
   const v=new T.Vector3(x,datum(f)+rise+(stack?4*(f+1):0),z).sub(center)
   dots.push([v.dot(right),v.dot(up),v.dot(axis)])
  }
 }
 let dist=40
 // Perspective fit, including the near corners of the basement.
 for(let k=0;k<4;k++){
  const bounds=[0,1].map(i=>{
   const coords=dots.map(v=>v[i]*focal/Math.max(2,dist-v[2]))
   return [Math.min(...coords),Math.max(...coords)]
  })
  const [[l,r],[b,t]]=bounds
  const dx=(r+l)*.5*dist/focal,dy=(t+b)*.5*dist/focal
  center.addScaledVector(right,dx).addScaledVector(up,dy)
  for(const v of dots){v[0]-=dx;v[1]-=dy}
  dist=Math.max(...dots.map(([x,y,z])=>z+2*focal*Math.max(Math.abs(x)/availW,Math.abs(y)/availH)))
 }
 return [a,p,dist/Math.max(1,1.16/camera.aspect),center.x,center.y,center.z]
}
function sync(){
 $('yard').hidden=true
 const plans=mode==='plans',room=mode==='room',isolated=frame()
 document.body.classList.toggle('plans',plans)
 $('orbit').setAttribute('aria-pressed',mode==='orbit')
 $('levels').setAttribute('aria-pressed',plans)
 $('walk').setAttribute('aria-pressed',tour.active)
 $('walk').textContent=room?'К плану':tour.active?'К обзору':'Прогулка'
 $('label').textContent=title(level)+' · '+(level>=0?'+':'')+datum(level).toFixed(2).replace('.',',')+' м'
 $('help').textContent=room?(level===7?'Спуск под козырьком':level===6?'На кровлю — по лестнице у лифта':'Прогулка'):cut==='stack'?'Выберите этаж':'Нажмите на план для входа'
 $('furn').hidden=level<=0||level===7
 $('enter').hidden=room
 $('enter').textContent=level===7?'На кровлю →':level<0?'В подвал →':'На этаж →'
 $('furn').textContent=furnished?'С мебелью':'Пусто'
 $('furn').setAttribute('aria-pressed',furnished)
 pressed('rail',7-level);pressed('cuts',modes.indexOf(cut));pressed('views',view)
 for(const o of exterior)o.visible=!isolated
 // Extend only the plan background to cover the edges of the high-angle camera.
 terrain.scale.set(plans?4:1,1,plans?4:1)
 sky.visible=!isolated
 scene.background=isolated?new T.Color(0xdce4df):null
 for(const o of building){
  o.visible=!isolated&&!room
  o.material.clippingPlanes=plans&&!isolated?[slice]:null
  o.material.clipShadows=true
 }
 const height=datum(level)+1.42
 if(plans&&!isolated&&!reduced.matches&&slice.constant!==height){
  reveal={from:Math.min(slice.constant,H+.1),height,start:performance.now()}
 }else reveal=null
 slice.constant=plans?height:H+.1
 indoorLight.visible=room||plans
 indoorLight.intensity=room?1.85:.56
 const nextGap=plans&&cut==='stack'?4:0
 if(nextGap!==spread){
  if(nextGap&&!reduced.matches)opening={start:performance.now()}
  else opening=null
  spread=nextGap
 }
 model.show(room?'room':plans?cut:null,level)
 renderer.shadowMap.needsUpdate=true
 request()
}
function switchTo(next,pose){
 orbitTurn.reset()
 const prev=mode
 if(prev==='orbit')outside=(anim?.to||state).slice()
 if(prev==='plans')planView=entryPose||(anim?.to||state).slice()
 entryPose=null
 mode=next;anim=null
 if(next==='room'){
  const at=pose||spot()
  const f=level
  tour.toggle(true,{valid:accessible})
  Object.assign(walker,{x:at[0],z:at[1],heading:at[2]??Math.atan2(-at[0]-4,at[1]+6),tilt:at[3]??-.09,height:datum(f)+1.68})
 }else if(next==='walk'){
  tour.toggle(true)
  if(pose)Object.assign(walker,{x:pose[0],z:pose[1],heading:pose[2],tilt:pose[3]})
 }else{
  tour.toggle(false)
  const dest=next==='orbit'?outside:prev==='room'&&planView?planView:planPose()
  if(prev==='walk'||prev==='room')state=dest.slice()
  else fly(dest.slice())
 }
 sync()
}
function change(next,pose){
 if(fade)return
 if(reduced.matches||(!tour.active&&next!=='walk'&&next!=='room'))return switchTo(next,pose)
 let delay=0
 if(mode==='plans'&&next==='room'&&cut!=='stack'){
  pose=pose||spot()
  entryPose=(anim?.to||state).slice()
  fly([state[0],.88,14,pose[0],datum(level),pose[1]])
  delay=455
 }
 if(delay)setTimeout(()=>document.body.classList.add('fade'),delay)
 else document.body.classList.add('fade')
 fade=setTimeout(()=>{
  switchTo(next,pose)
  requestAnimationFrame(()=>{document.body.classList.remove('fade');fade=0})
 },delay+190)
}
function spot(){
 if(level===6)return [13.2,-12.26,0,.24]
 if(level===7)return roofView.slice()
 if(level<0)return [-14.47,-1.55,1.02,-.15]
 return model.spawn(level,level===0?21:-3,level===0?-6.5:-10)||model.spawn(level,8,-6)
}
function select(f){
 if(fade)return
 const lastLevel=level
 level=f
 if(mode==='room'){planView=null;change('room');return}
 const dest=planPose()
 if(cut!=='stack'&&f>=0&&lastLevel>=0&&!anim){
  dest[1]=state[1];dest[2]=state[2];dest[3]=state[3];dest[4]=state[4]+datum(f)-datum(lastLevel);dest[5]=state[5]
 }
 fly(dest);sync()
}
for(let f=7;f>=-1;f--){
 const b=document.createElement('button')
 b.textContent=f<0||f===7?title(f):f+1
 b.setAttribute('aria-label',title(f));b.onclick=()=>select(f)
 $('rail').append(b)
}
$('levels').onclick=()=>{if(mode!=='plans')change('plans')}
$('orbit').onclick=()=>{if(mode!=='orbit')change('orbit')}
$('walk').onclick=()=>change(({orbit:'walk',plans:'room',room:'plans',walk:'orbit'})[mode])
$('enter').onclick=()=>change('room')
$('yard').onclick=()=>{
 const t=yardLink()
 if(!t)return
 yardTransfer(t);level=storey();planView=null
 switchTo(t.spot?'room':'walk',[walker.x,walker.z,walker.heading,walker.tilt])
}
$('inside').onclick=e=>{e.preventDefault();level=0;planView=null;change('room',[21.15,-6.53,-1.01,-.02])}
$('furn').onclick=()=>{
 furnished=!furnished
 if(mode==='room'&&!model.valid(level,walker.x,walker.z)){
  const [x,z]=model.spawn(level,walker.x,walker.z)||spot()
  walker.x=x;walker.z=z
 }
 sync()
}
function buttons(id,fn){[...$(id).children].forEach((b,i)=>b.onclick=()=>fn(i))}
buttons('cuts',i=>{cut=modes[i];fly(planPose());sync()})
buttons('lights',i=>{setTime(i);sync()})
buttons('views',i=>{view=i;fly(presets[i].slice());pressed('views',i)})
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75,Math.sqrt(2200000/(w*h))))
 renderer.setSize(w,h,false);camera.aspect=w/h;request()
}
function render(){
 raf=0
 orbitTurn.step()
 if(anim){
  const f=Math.min(1,(performance.now()-anim.start)/830),k=f*f*(3-2*f)
  state=anim.from.map((v,i)=>v+(anim.to[i]-v)*k)
  if(f===1)anim=null
  else request()
 }
 if(reveal){
  const t=Math.min(1,(performance.now()-reveal.start)/560)
  slice.constant=reveal.from+(reveal.height-reveal.from)*t*t*(3-2*t)
  if(t===1){reveal=null;renderer.shadowMap.needsUpdate=true}
  else request()
 }
 if(opening){
  const t=Math.min(1,(performance.now()-opening.start)/830)
  model.spread(4*t*t*(3-2*t),level)
  if(t===1)opening=null
  else request()
 }
 const ratio=camera.aspect
 camera.near=tour.active?.055:.32
 camera.fov=tour.active?(ratio<1?79:63):39
 if(tour.active){
  tour.update(camera)
  if(model.slider.visible)model.slider.position.z=roofDoorSlide()
  if(mode==='room'){
   if(!indoor()){
    const pose=[walker.x,walker.z,walker.heading,walker.tilt]
    switchTo('walk',pose)
    walker.height=outsideHeight(pose[0],pose[1])+1.68
   }else if(level!==storey()){
    level=storey();planView=null;sync()
   }
  }
  const link=yardLink()
  $('yard').hidden=!link
  if(link)$('yard').textContent=link.label
 }
 else{
  const [a,p,r,x,y,z]=state
  const distance=r*Math.max(1,(mode==='plans'?1.16:.88)/ratio)
  camera.position.set(x+sin(a)*cos(p)*distance,y+sin(p)*distance,z+cos(a)*cos(p)*distance)
  camera.lookAt(x,y,z)
  camera.updateProjectionMatrix()
  if(mode==='plans'){
   camera.projectionMatrix.elements[9]=innerWidth<=780&&innerHeight>560?-.025:.06
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
 }
 sky.position.copy(camera.position)
 if(!frame()&&mode!=='room'){
  if(renderer.shadowMap.needsUpdate){
   renderer.setScissor(0,0,1,1);renderer.setScissorTest(true)
   renderer.render(scene,camera);renderer.setScissorTest(false)
  }
  reflections();sky.position.copy(camera.position)
 }
 renderer.render(scene,camera)
 status.hidden=true
 if(!raf)save()
 else if(tour.active){clearTimeout(saveTimer);saveTimer=setTimeout(save,250)}
}
function pick(e){
 if(fade)return
 const ray=new T.Raycaster(),rect=canvas.getBoundingClientRect()
 ray.layers.enable(1)
 ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
 const hit=ray.intersectObjects([...model.plans.values()].filter(m=>m.visible),false)[0]
 if(!hit)return
 if(cut==='stack'){
  level=[...model.plans].find(([f,m])=>m===hit.object)[0]
  cut='single';sync();fly(planPose());return
 }
 const pt=model.spawn(level,hit.point.x,hit.point.z)
 if(pt)change('room',pt)
 else say('Выберите свободную точку на этаже')
}
function zoom(k){
 if(tour.active)return
 anim=null;state[2]=T.MathUtils.clamp(state[2]*k,12,410);request()
}
const gap=()=>{const [a,b]=points.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,e)
 drag=points.size===1?e:null
}
canvas.onpointermove=e=>{
 const prev=points.get(e.pointerId)
 if(!prev)return
 if(drag&&Math.hypot(e.clientX-drag.clientX,e.clientY-drag.clientY)>5)drag=null
 const d=points.size===2?gap():0
 points.set(e.pointerId,e)
 if(tour.active&&points.size>1)return
 if(tour.active)return tour.look(e.clientX-prev.clientX,e.clientY-prev.clientY)
 if(d)return zoom(gap()/d)
 if(drag)return
 anim=null
 orbitTurn.add((e.clientX-prev.clientX)*2.5/innerWidth,(e.clientY-prev.clientY)*1.4/innerHeight)
}
canvas.onpointerup=e=>{
 if(drag&&mode==='plans')pick(e)
 drag=null;points.delete(e.pointerId)
}
canvas.onlostpointercapture=e=>points.delete(e.pointerId)
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.00055))}
const [plus,home,minus]=document.querySelectorAll('aside button')
plus.onclick=()=>zoom(1.2);minus.onclick=()=>zoom(1/1.2)
home.onclick=()=>{if(mode==='plans')fly(planPose());else $('views').firstElementChild.click()}
$('link').onclick=async()=>{
 save()
 try{await navigator.clipboard.writeText(location.href);say('Ссылка скопирована')}
 catch{prompt('Ссылка на этот вид',location.href)}
}
$('shot').onclick=()=>{
 render()
 canvas.toBlob(blob=>{
  if(!blob)return say('Не удалось сохранить кадр')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob);a.download='Grand-Astra-V3.png';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 })
}
addEventListener('resize',()=>{orbitTurn.reset();resize();if(mode==='plans'){anim=null;state=planPose()}})
addEventListener('keydown',e=>{if(e.code==='Escape'&&mode==='plans'&&!fade){e.stopImmediatePropagation();change('orbit')}},true)
resize();setTime(time)
const restore=initial[6]?.split(',').map(Number)||[]
const finite=restore.every(v=>Number.isFinite(v)&&Math.abs(v)<1000)
if(initial[0]==='room'||initial[0]==='walk'){
 const valid=initial[0]==='room'?model.valid(level,...restore):tour.valid(...restore)
 const [x,z,a,t,y]=restore
 const flight=initial[0]==='room'&&finite&&restore.length===5&&Math.abs(y-1.68-datum(level))<=2.66&&
  (floors[level].active.some(i=>i!==3&&cores[i]===stairs(x,z))||level<1&&x>=descent.foot&&z>descent.left&&z<descent.right)
 switchTo(initial[0],finite&&[4,5].includes(restore.length)&&(valid||flight)?restore:null)
 if(flight){
  walker.height=y
  if(storey()!==level||Math.abs(elevation(x,z)+1.68-y)>.03){
   const [a,b]=spot()
   Object.assign(walker,{x:a,z:b,height:datum(level)+1.68})
  }
 }
}else{
 if(initial[0]==='plans'){mode='plans';slice.constant=datum(level)+1.42}
 if(finite&&restore.length===6&&restore[2]>=10&&restore[2]<=440)state=restore
 else if(mode==='plans')state=planPose()
 sync()
}
