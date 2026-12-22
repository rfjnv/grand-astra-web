import * as T from './three.js'

// A repeatable cloud field in sky space, shared by the view and glass reflections.
export function atmosphere(photo){
 let seed=851
 const pixels=Uint8Array.from({length:256*256},()=>255*((seed=seed*16807%2147483647)/2147483647))
 const field=new T.DataTexture(pixels,256,256,T.RedFormat)
 field.wrapS=field.wrapT=T.RepeatWrapping
 field.magFilter=T.LinearFilter;field.minFilter=T.LinearMipmapLinearFilter
 field.generateMipmaps=true;field.needsUpdate=true
 const uniforms={photo:{value:photo},field:{value:field},tint:{value:new T.Color()},high:{value:new T.Color()},
  horizon:{value:new T.Color()},sun:{value:new T.Vector3()},night:{value:0},gold:{value:0}}
 return new T.Mesh(new T.SphereGeometry(370,48,28),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
   varying vec3 dir;
   uniform sampler2D photo,field;
   uniform vec3 tint,high,horizon,sun;
   uniform float night,gold;
   float noiseAt(vec2 p){return texture2D(field,p).r;}
   float clouds(vec2 p){
    return .43*noiseAt(p)+.27*noiseAt(p*2.13)+.17*noiseAt(p*4.42)+.09*noiseAt(p*9.1)+.04*noiseAt(p*18.3);
   }
   void main(){
    vec3 d=normalize(dir);
    float u=atan(d.x,d.z)*.63662+.82;
    vec3 city=texture2D(photo,vec2(u,clamp(.63+d.y*1.12,.01,.99))).rgb*tint;
    float a=max(dot(d,sun),0.);
    float y=max(0.,d.y);
    vec3 air=mix(horizon,high,1.-exp(-3.6*y));
    air+=vec3(.59,.17,.032)*gold*pow(a,6.);
    vec2 p=d.xz*vec2(.018,.033)/(y+.075)+vec2(.613,.274);
    float density=clouds(p);
    float cover=smoothstep(.49,.71,density)*smoothstep(.015,.24,y);
    vec3 vapor=mix(vec3(1.18,1.21,1.27),vec3(1.49,.65,.34),gold);
    vapor=mix(vapor,vec3(.062,.078,.119),night);
    air=mix(air,vapor*(1.65-density+pow(a,14.)*.41),cover*.76);
    vec3 c=mix(city,air,smoothstep(-.008,.155,d.y));
    c=mix(c,horizon,.14*exp(-abs(d.y)*11.));
    float r=length(d-sun);
    float disk=1.-smoothstep(.011,.014,r);
    vec3 glow=mix(vec3(1.,.73,.39),vec3(.48,.63,1.),night);
    c+=glow*(.16*pow(a,19.)+.43*pow(a,280.))*(1.-cover*.72);
    float maria=noiseAt(d.xz*1.7)+.35*noiseAt(d.xz*4.5);
    vec3 body=mix(vec3(5.,3.7,2.35),vec3(.88,.94,1.)*(.73+maria),night);
    c=mix(c,body,disk*(1.-cover*.68));
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }))
}

// Bake the street and path light footprints once instead of adding a light per post.
export function lighting(scene,tour,street,materials,material,polygon){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const ctx=canvas.getContext('2d'),level={value:0}
 ctx.fillStyle='#000';ctx.fillRect(0,0,1024,1024)
 ctx.translate(512,512);ctx.scale(8,8);ctx.globalCompositeOperation='lighter'
 material('post',{metalness:.48,roughness:.39})
 material('diffuser',{roughness:.32,emissive:0xffcb87,emissiveIntensity:0})
 const dots=[]
 function post(x,z,h,dx=0,dz=0){
  const tall=h>4,r=tall?.066:.054,y=h-.32
  tour.post.push([x,z,.31])
  const ring=(Y,w)=>Array.from({length:9},(_,i)=>[x+w*Math.cos(i*Math.PI/4),Y,z+w*Math.sin(i*Math.PI/4)])
  function band(lo,hi,w,v,lit=false){
   const a=ring(lo,w),b=ring(hi,v)
   for(let i=0;i<8;i++)polygon(lit?'diffuser':'post',lit?'#eee3cc':'#374041',[a[i],a[i+1],b[i+1],b[i]])
  }
  band(-.49,.015,r*1.6,r*1.45)
  band(.015,y-.14,r*1.28,r*.78)
  const X=x+dx,Z=z+dz
  if(tall){
   const point=(s,w,Y)=>[x+dx*s-dz*w,Y,z+dz*s+dx*w]
   function bar(l,b,w,Y,t,lit){
    const edge=H=>[point(l,w,H),point(l,-w,H),point(b,-w,H),point(b,w,H)]
    const a=edge(Y),q=edge(Y+t)
    const face=(...p)=>polygon(lit?'diffuser':'post',lit?'#f9edda':'#343c43',p)
    face(...a);face(...q)
    for(let i=0;i<4;i++)face(a[i],q[i],q[(i+1)%4],a[(i+1)%4])
   }
   bar(-.035,.85,.027,y-.18,.081,false)
   bar(.73,1.27,.109,y-.2,.103,false)
   bar(.76,1.24,.093,y-.227,.026,true)
  }else{
   band(y-.14,y-.035,.081,.081,true)
   band(y-.035,y,.091,.091)
   polygon('post','#323c41',ring(y,.091).slice(0,8))
  }
  dots.push([X,y-(tall?.25:.09),Z,tall])
  ctx.save();ctx.translate(X,Z)
  if(tall)ctx.rotate(Math.atan2(dz,dx))
  ctx.scale(tall?8:2.4,tall?10:2.4)
  const grad=ctx.createRadialGradient(0,0,0,0,0,1)
  grad.addColorStop(0,tall?'#fff':'#ccc');grad.addColorStop(.32,'#999');grad.addColorStop(.69,'#252525');grad.addColorStop(1,'#000')
  ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 for(const u of [-34,-17,.5,19,37,55]){
  const [x,,z]=street(u,0,10.65),[X,,Z]=street(u,0,9.38)
  post(x,z,6.2,X-x,Z-z)
 }
 for(const [x,z] of [[-.63,-22.84],[-7,-22.86],[-14,-22.86],[-21,-22.86],[-28,-22.86],[-32.6,-12],[-32.6,-5],[-32.6,3],[-32.6,10]])post(x,z,1.04)
 post(13.7,-23.5,4.8,-1.1,0)
 post(9,9.4,5.2,0,-1.2)
 post(-6,9.4,5.2,0,-1.2)
 const mask=new T.CanvasTexture(canvas)
 mask.flipY=false
 const halo=document.createElement('canvas');halo.width=halo.height=64
 const brush=halo.getContext('2d'),g=brush.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'#fff');g.addColorStop(.15,'#ffffff58');g.addColorStop(.5,'#ffffff10');g.addColorStop(1,'#ffffff00')
 brush.fillStyle=g;brush.fillRect(0,0,64,64)
 const glow=new T.SpriteMaterial({map:new T.CanvasTexture(halo),color:0xffc586,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 for(const [x,y,z,tall] of dots){
  const s=new T.Sprite(glow)
  s.position.set(x,y,z);s.scale.setScalar(tall?2.6:.81);scene.add(s)
 }
 for(const key of ['grass','road','sidewalk','paving','town','cars','post']){
  const mat=materials[key],compile=mat.onBeforeCompile,cache=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>cache+'-lamps-'+key
  mat.onBeforeCompile=(shader,renderer)=>{
   compile.call(mat,shader,renderer)
   Object.assign(shader.uniforms,{lamps:{value:mask},level})
   shader.vertexShader='varying vec3 lampPt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlampPt=position;')
   shader.fragmentShader='varying vec3 lampPt;uniform sampler2D lamps;uniform float level;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float pool=texture2D(lamps,lampPt.xz/128.+.5).r;
    outgoingLight+=diffuseColor.rgb*vec3(1.,.64,.32)*pool*level*.87*(1.-smoothstep(.3,2.2,lampPt.y));
    #include <opaque_fragment>
   `)
  }
 }
 return i=>{
  level.value=i===3?1:i===2?.14:0
  materials.diffuser.emissiveIntensity=level.value*3.4
  glow.opacity=level.value*.66;glow.visible=level.value>0
 }
}
