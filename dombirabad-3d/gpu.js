// Depth-tested orthographic rendering. Fall back to the same triangles on CPU.
function renderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true})
 const images=['atlas.webp','lightmap-day.webp'].map(src=>{
  const img=new Image()
  img.onload=()=>draw()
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
 if(!gl)return (w,h,project)=>{selectAtlas();canvas.getContext('2d').putImageData(new ImageData(raster(w,h,project),w,h),0,0)}
 const program=gl.createProgram()
 function shader(type,src){
  const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(program,sh)
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec3 pos,rgb,uvw;
 uniform mat4 camera;
 varying vec3 world,coord,base;
 void main(){world=pos;coord=uvw;base=rgb;gl_Position=camera*vec4(pos,1.);}
 `)
 shader(gl.FRAGMENT_SHADER,`
 precision highp float;
 uniform sampler2D lightmap;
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
  float m=coord.z;
  if(m>4.5){if(dayMode<.5)discard;m=0.;}
  vec3 c=base;
  if(m<3.5&&ready>.5)c=texture2D(lightmap,coord.xy).rgb;
  vec2 q=vec2(world.x+world.z*.78,world.y);
  if(m>.5&&m<3.5&&dayMode<.5){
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
  }else if(m>3.5){
   c*=.75+.32*noise(q*5.)+.17*hash(floor(q*32.));
  }else{
   vec2 st=world.y<-.21?world.xz:q;
   float grain=hash(floor(st*133.))-.5;
   c+=grain*(world.y<-.21?.064:.031)+.024*(noise(st*1.4)-.5);
   if(world.y<-.21&&base.g>base.r)c*=.85+.25*noise(st*4.);
   if(world.y<.25&&world.y>-.21)c*=.87+.13*smoothstep(-.21,.25,world.y);
  }
  gl_FragColor=vec4(c,1.);
 }`)
 gl.linkProgram(program);gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]))
 const data=[]
 let idx=-1
 for(let [,color,p,kind] of faces){
  const [x,y,w,h]=maps[++idx]||[0,0,0,0]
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
 const matrix=gl.getUniformLocation(program,'camera')
 return (w,h,project)=>{
  selectAtlas()
  gl.uniform1f(gl.getUniformLocation(program,'angle'),yaw)
  gl.uniform1f(gl.getUniformLocation(program,'elevation'),pitch)
  gl.uniform1f(gl.getUniformLocation(program,'dayMode'),daylight?1:0)
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  const o=project([0,0,0]),m=[]
  for(const p of [[1,0,0],[0,1,0],[0,0,1]]){
   const a=project(p);m.push(2*(a[0]-o[0])/w,-2*(a[1]-o[1])/h,-(a[2]-o[2])/100,0)
  }
  m.push(2*o[0]/w-1,1-2*o[1]/h,-o[2]/100,1)
  gl.uniformMatrix4fv(matrix,false,m);gl.drawArrays(gl.TRIANGLES,0,data.length/9)
 }
}
let paint
