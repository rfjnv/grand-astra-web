// Depth-tested orthographic rendering. Fall back to the same triangles on CPU.
function renderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:false})
 const images=['atlas.webp'].map(src=>{
  const img=new Image()
  img.onload=()=>{document.getElementById('loading').hidden=true;draw()};img.onerror=()=>document.getElementById('loading').hidden=true
  img.src=src
  return img
 })
 let active=null
 function selectAtlas(){
  const img=images[Number(daylight)]
  if(active===img)return
  const loaded=img.complete&&img.naturalWidth>0
  active=loaded?img:null
  if(!gl){
   baked=null
   if(!loaded)return
   const buf=document.createElement('canvas');buf.width=buf.height=2048
   const c=buf.getContext('2d');c.drawImage(img,0,0);baked=c.getImageData(0,0,2048,2048).data
  }else{
   gl.bindTexture(gl.TEXTURE_2D,tex)
   if(loaded)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
   gl.uniform1f(gl.getUniformLocation(program,'ready'),loaded?1:0)
  }
 }
 if(!gl)return (w,h,project)=>{selectAtlas();canvas.getContext('2d').putImageData(new ImageData(walking?walkRaster(w,h,project):raster(w,h,project),w,h),0,0)}
 renderer.hardware=true;const program=gl.createProgram()
 function shader(type,src){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(program,sh)
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec3 pos,rgb,uvw;
 uniform mat4 camera;
 uniform float officeMode,gateRise,doorSlide;
 attribute vec3 origin,dims,tint;
 attribute vec4 corner;
 varying vec3 world,coord,base;
 void main(){world=pos;coord=uvw;base=rgb;if(officeMode>0.){
 world=origin+corner.xyz*dims;world.y+=officeMode;
 coord=vec3(0.,0.,8.);base=tint*corner.w;
 }
 if(uvw.z< -2.5){coord.z=9.;world.z+=doorSlide;}else if(uvw.z<-.5){coord.z=uvw.z< -1.5?10.:-1.;world.y+=gateRise;}
 if(officeMode<0.)world=pos*origin.z+vec3(origin.x,0.,origin.y);
 gl_Position=camera*vec4(world,1.);}
 `)
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 uniform sampler2D lightmap,mirrors;
 uniform vec4 observer;
 uniform vec2 viewport;
 uniform vec3 clipPlane;
 uniform float glassAlpha,gateRise;
 uniform float dayMode,ready,angle,elevation;
 varying vec3 world,coord,base;
 float hash(vec2 p){
  vec3 r=fract(p.xyx*vec3(.1031,.11369,.13787));
  r+=dot(r,r.yzx+19.19);return fract((r.x+r.y)*r.z);
 }
 float noise(vec2 p){
  vec2 f=fract(p);f=f*f*(3.-2.*f);
  vec2 i=floor(p);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 void main(){
  if(dot(clipPlane.xy,world.xz)<clipPlane.z)discard;
  if(observer.w>1.5&&abs(world.x-(${sideDoor}))<.69&&abs(world.z+16.35)<.27&&world.y>=0.&&world.y<2.4)discard;
  float m=coord.z;
  // Clip moving slats at the housing. Flattening them stacks all caps on its underside.
  if((m<0.||m>9.5)&&world.y>=2.2199)discard;
  if(m<0.)m=0.;
  if(m>4.5&&m<5.5){if(dayMode<.5)discard;m=0.;}
  vec3 c=base;
  if(m<3.5&&ready>.5)c=texture2D(lightmap,coord.xy).rgb;
  vec2 q=vec2(world.x+world.z*.78,world.y);
  if(observer.w>.5&&m>.5&&m<2.5){
   float side=floor((m-floor(m+.5))*10.+.5);
   vec3 n=side<.5?vec3(0.,0.,-1.):side<1.5?vec3(${edges[1].b},0.,${-edges[1].a}):vec3(-1.,0.,0.);
   vec3 ray=normalize(world-observer.xyz);
   vec3 dir=reflect(ray,n);
   float sky=clamp(dir.y*1.23,0.,1.);
   vec2 uv=dir.xz*(2.3/max(.15,dir.y+.23));
   float cloud=.53*noise(uv)+.28*noise(uv*2.17)+.13*noise(uv*5.3)+.06*noise(uv*13.);
   vec3 env=mix(vec3(.79,.86,.92),vec3(.34,.54,.76),sky);
   env=mix(env,vec3(.96,.97,1.),.68*smoothstep(.46,.75,cloud)*smoothstep(.02,.25,sky));
   vec2 coord2=clamp(gl_FragCoord.xy/viewport,vec2(.004),vec2(.996));
   vec4 scene=texture2D(mirrors,vec2((side+coord2.x)/3.,coord2.y));
   float fres=pow(max(0.,1.-abs(dot(n,ray))),4.);
   c=vec3(.105,.137,.169)+(scene.rgb+env*(1.-scene.a))*((m>1.5?.36:.53)+.35*fres);
  }else if(m>.5&&m<3.5&&dayMode<.5){
   float sheen=.026*(1.-abs(cos(angle)))+.012*elevation;
   if(m<1.5)c=vec3(.315,.363,.405)+sheen;
   else if(m<2.5)c=vec3(.246,.263,.277)+sheen;
   else c=vec3(.65,.717,.743)+sheen;
  }else if(m>.5&&m<3.5){
   // Reflected sky and a distant, stylised tree line.
   float phase=sin(angle)*.87-cos(angle)*.51;
   float u=(world.x+world.z)*.55+13.*sin(angle+.48);
   float v=world.y*.065-.89*elevation+.12*cos(angle);
   float horizon=.22+.34*noise(vec2(u*.32,7.))+.15*noise(vec2(u,1.))+.083*noise(vec2(u*6.,v*32.));
   float sky=smoothstep(horizon-.018,horizon+.018,v);
   float cloud=noise(vec2(u*.12,v*3.))*.7+noise(vec2(u*.54,v*9.))*.3;
   vec3 tint=mix(vec3(.14,.19,.18),vec3(.63,.73,.82)+.25*(cloud-.4)-.12*min(1.,v*.52),sky);
   float fres=pow(max(0.,1.-abs(phase)),3.);
   if(m<1.5)c=c*.52+tint*(.46+.3*fres);
   else if(m<2.5)c=c*.69+tint*.30;
   else c=c*.75+vec3(.13,.18,.19)+.04*cloud;
   c+=.02*sin(2.1*q.x+angle*3.);
  }else if(m>3.5&&m<4.5){
   c*=.75+.32*noise(q*5.)+.17*hash(floor(q*32.));
  }else{
   // Below grade the wall grain needs a vertical texture coordinate too.
   bool wall=m>8.5;
   vec2 st=abs(m-7.5)<.1?world.xz:(wall||world.y>=-.21?q:world.xz);
   if(m>9.5)c*=.78+.22*smoothstep(.0,.035,fract((world.y-gateRise+.245)/.273));
   float grain=hash(floor(st*133.))-.5;
   c+=grain*(wall?.014:world.y<-.21?.064:.031)+.024*(noise(st*1.4)-.5);
   if(!wall&&world.y<-.21&&base.g>base.r)c*=.85+.25*noise(st*4.);
   if(!wall&&world.y<.25&&world.y>-.21)c*=.87+.13*smoothstep(-.21,.25,world.y);
  }
  gl_FragColor=vec4(c,glassAlpha>0.?glassAlpha:1.);
 }`)
 gl.linkProgram(program);gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]))
 const data=[]
 let idx=-1,normalCount=0
 const batches=[[],[]], offsets=[],doors=[]
 const ext=gl.getExtension('ANGLE_instanced_arrays')
 for(let [g,color,p,kind] of walkFaces){
  offsets.push(data.length/9)
  if(ext&&idx+1>=trees[1][0]&&idx+1<treeEnd){idx++;continue}
  for(let j=0;j<2;j++)if(!walkHidden(g,j)&&idx+1<floorStarts[0]&&!(ext&&idx+1>=trees[0][0]&&idx+1<treeEnd)){
   const start=data.length/9,size=(p.length-2)*3,last=batches[j].at(-1)
   if(last&&last[0]+last[1]===start)last[1]+=size
   else batches[j].push([start,size])
  }
  if(g==='frontGlass'){
   const start=data.length/9,size=(p.length-2)*3,last=doors.at(-1)
   if(last&&last[0]+last[1]===start)last[1]+=size
   else doors.push([start,size])
  }
  if(kind===6&&!normalCount)normalCount=data.length/9
  // Classify by orientation, not by height: a ramp wall straddles street level.
  if(kind===6&&p.some(q=>q[1]!==p[0][1])&&
     p.some((q,j)=>p.some((v,k)=>j!==k&&v[0]===q[0]&&v[2]===q[2]&&v[1]!==q[1])))kind=9
  const [x,y,w,h]=maps[++idx]||[0,0,0,0]
  if((g==='portals'||g==='context')&&p.every(v=>v[1]===2.22))kind=7.5 // horizontal housing
  if(g==='shutter')kind=-1
  if(g==='gateLiner')kind=-2
  if(g==='roofDoor')kind=-3
  if(kind===1||kind===2)kind+=glassSide(g)*.1
  let rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255)
  for(let j=2;j<p.length;j++)for(let t of [0,j-1,j]){
   const u=x+.5+((t===1||(t===2&&p.length===4))?w-1:0),v=y+.5+(t>1?h-1:0)
   data.push(...p[t],...rgb,u/2048,v/2048,kind)
  }
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW)
 for(let [name,offset] of [['pos',0],['rgb',12],['uvw',24]]){
  const l=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,36,offset)
 }
 const loc=n=>gl.getAttribLocation(program,n)
 const officeMode=gl.getUniformLocation(program,'officeMode')
 const blocks=gl.createBuffer(),unit=gl.createBuffer()
 const cube=[]
 for(let i=0;i<3;i++)for(let v of [0,1])for(let k of [0,1,3,0,3,2]){
  const p=[0,0,0];p[i]=v;p[(i+1)%3]=k&1;p[(i+2)%3]=k>>1;cube.push(...p,[.8,v?1:.62,.88][i])
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,unit);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(cube),gl.STATIC_DRAW)
 const records=items.filter(b=>!b.glass).map(b=>[b.x,b.y,b.z,b.X-b.x,b.h,b.Z-b.z,...[16,8,0].map(i=>(b.color>>i&255)/255)])
 function officeDraw(){
  const f=storey()
  if(!furnished||f<1||f===7)return
  const data=records
  gl.uniform1f(officeMode,datum(f))
  gl.bindBuffer(gl.ARRAY_BUFFER,unit)
  const l=loc('corner');gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,16,0)
  const args=['origin','dims','tint'].map(loc)
  if(ext){
   gl.bindBuffer(gl.ARRAY_BUFFER,blocks);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data.flat()),gl.DYNAMIC_DRAW)
   args.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,12*i);ext.vertexAttribDivisorANGLE(a,1)})
   ext.drawArraysInstancedANGLE(gl.TRIANGLES,0,36,data.length)
   for(let a of args){ext.vertexAttribDivisorANGLE(a,0);gl.disableVertexAttribArray(a)}
  }else for(let b of data){args.forEach((a,i)=>gl.vertexAttrib3fv(a,b.slice(3*i,3*i+3)));gl.drawArrays(gl.TRIANGLES,0,36)}
  // Glass is a separate pass. Never discard opaque chair or desk fragments.
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
  gl.uniform1f(gl.getUniformLocation(program,'glassAlpha'),.18)
  for(const b of items)if(b.glass){
   gl.vertexAttrib3f(args[0],b.x,b.y,b.z);gl.vertexAttrib3f(args[1],b.X-b.x,b.h,b.Z-b.z)
   gl.vertexAttrib3f(args[2],.54,.76,.81)
   gl.drawArrays(gl.TRIANGLES,b.X-b.x<b.Z-b.z?0:24,6)
  }
  gl.uniform1f(gl.getUniformLocation(program,'glassAlpha'),0)
  gl.depthMask(true);gl.disable(gl.BLEND)
  gl.disableVertexAttribArray(l);gl.uniform1f(officeMode,0)
 }
 offsets.push(data.length/9)
 const grove=gl.createBuffer(),firstTree=offsets[trees[0][0]],endTree=offsets[treeEnd]
 gl.bindBuffer(gl.ARRAY_BUFFER,grove)
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(trees.flatMap(([,x,z,h])=>{
  const r=h/trees[0][3];return [x-trees[0][1]*r,z-trees[0][2]*r,r]
 })),gl.STATIC_DRAW)
 function groveDraw(){
  if(!ext)return
  const a=loc('origin')
  gl.uniform1f(officeMode,-1)
  gl.bindBuffer(gl.ARRAY_BUFFER,grove);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,12,0)
  ext.vertexAttribDivisorANGLE(a,1)
  ext.drawArraysInstancedANGLE(gl.TRIANGLES,firstTree,endTree-firstTree,trees.length)
  ext.vertexAttribDivisorANGLE(a,0);gl.disableVertexAttribArray(a);gl.uniform1f(officeMode,0)
 }
 const matrix=gl.getUniformLocation(program,'camera'),gateRise=gl.getUniformLocation(program,'gateRise')
 // Mirror only site geometry. Copy a small view per elevation before the main pass.
 const mirrorTex=gl.createTexture(),clip=gl.getUniformLocation(program,'clipPlane')
 const eye=gl.getUniformLocation(program,'observer')
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,mirrorTex)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 for(const wrap of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,wrap,gl.CLAMP_TO_EDGE)
 gl.uniform1i(gl.getUniformLocation(program,'mirrors'),1)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,3,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
 gl.activeTexture(gl.TEXTURE0)
 let oldW=0,oldH=0
 const siteStart=offsets[walkFaces.findIndex(([g])=>g==='modelBase')+1]
 function mirrors(w,h,project){
  const scale=Math.min(.55,510/Math.max(w,h)),W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale))
  gl.activeTexture(gl.TEXTURE1)
  if(W!==oldW||H!==oldH){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W*3,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
   oldW=W;oldH=H
  }
  gl.viewport(0,0,W,H)
  const rows=[0,1,2,3].map(i=>[0,4,8,12].map(j=>project.mat[i+j]))
  glassPlanes.forEach((plane,i)=>{
   if(!facingGlass(plane))return
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.uniform3fv(clip,plane)
   const m=reflectedRows(rows,plane)
   gl.uniformMatrix4fv(matrix,false,[0,1,2,3].flatMap(j=>m.map(row=>row[j])))
   const end=offsets[floorStarts[0]]
   if(ext){
    gl.drawArrays(gl.TRIANGLES,siteStart,firstTree-siteStart)
    gl.drawArrays(gl.TRIANGLES,endTree,end-endTree)
   }else gl.drawArrays(gl.TRIANGLES,siteStart,end-siteStart)
   groveDraw()
   gl.copyTexSubImage2D(gl.TEXTURE_2D,0,i*W,0,0,0,W,H)
  })
  gl.activeTexture(gl.TEXTURE0)
  gl.uniform3f(clip,0,0,0)
  gl.uniform2f(gl.getUniformLocation(program,'viewport'),w,h)
  gl.uniform4f(eye,walker.x,walker.height,walker.z,openSideDoor()?2:1)
 }
 return (w,h,project)=>{
  selectAtlas()
  gl.uniform1f(gl.getUniformLocation(program,'angle'),walking?-walker.heading:yaw)
  gl.uniform1f(gl.getUniformLocation(program,'elevation'),walking?walker.tilt:pitch)
  gl.uniform1f(gl.getUniformLocation(program,'dayMode'),daylight?1:0)
  gl.uniform4f(eye,0,0,0,0)
  gl.uniform1f(gateRise,walking?gateLift():0)
  gl.uniform1f(gl.getUniformLocation(program,'doorSlide'),walking?roofDoorSlide():0)
  if(walking&&!indoor())mirrors(w,h,project)
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  if(walking){gl.uniformMatrix4fv(matrix,false,project.mat);if(seeStreet())for(const [first,num] of batches[Number(hideFacade())])gl.drawArrays(gl.TRIANGLES,first,num);
   else gl.drawArrays(gl.TRIANGLES,offsets[linerIndex],offsets[linerIndex+1]-offsets[linerIndex])
   const f=storey(),i=f+1
   if(!hideFacade()&&showFrontGlass())for(const [start,count] of doors)gl.drawArrays(gl.TRIANGLES,start,count)
   const begin=offsets[floorStarts[firstVisibleLevel()]]
   const end=offsets[floorStarts[i+2]]??offsets.at(-1)
   gl.drawArrays(gl.TRIANGLES,begin,end-begin)
   if(indoor())officeDraw()
   if(!indoor()||f>=0)groveDraw()
   return}
  const o=project([0,0,0]),m=[]
  for(const p of [[1,0,0],[0,1,0],[0,0,1]]){
   const a=project(p);m.push(2*(a[0]-o[0])/w,-2*(a[1]-o[1])/h,-(a[2]-o[2])/100,0)
  }
  m.push(2*o[0]/w-1,1-2*o[1]/h,-o[2]/100,1)
  if(!focusView&&pitch<1.55){
   const k=Math.min(1,(1.55-pitch)*3)*.0065
   for(let i=0;i<16;i+=4){
    const delta=k*100*m[i+2]
    m[i+3]+=delta;m[i]+=(w/h>1&&innerWidth>1000?.16:-.13)*delta;m[i+1]+=.02*delta
   }
  }
  gl.uniformMatrix4fv(matrix,false,m)
  if(!ext)gl.drawArrays(gl.TRIANGLES,0,normalCount)
  else{gl.drawArrays(gl.TRIANGLES,0,firstTree);gl.drawArrays(gl.TRIANGLES,endTree,normalCount-endTree);groveDraw()}
 }
}
let paint
