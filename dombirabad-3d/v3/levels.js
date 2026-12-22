import * as T from '../studio/three.js'
import {layerMesh} from './plan.js?v=garage1'

function surface(emit){
 const positions=[],colors=[]
 function face(tone,...vertices){
  const c=new T.Color(tone)
  for(let i=2;i<vertices.length;i++)for(const v of [vertices[0],vertices[i-1],vertices[i]]){
   positions.push(...v);colors.push(c.r,c.g,c.b)
  }
 }
 emit(face)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x242321})
 const mesh=new T.Mesh(geo,mat)
 mesh.layers.set(1)
 return mesh
}

function office(glass){
 const data=items.filter(b=>!!b.glass===glass)
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({
  transparent:glass,opacity:glass?.24:1,depthWrite:!glass
 }),data.length)
 data.forEach(({x,X,z,Z,y,h,color},i)=>{
  mesh.setMatrixAt(i,new T.Matrix4().makeScale(X-x,h,Z-z).setPosition((X+x)/2,y+h/2,(Z+z)/2))
  mesh.setColorAt(i,new T.Color(color))
 })
 mesh.layers.set(1)
 return mesh
}

export function buildLevels(scene){
 const plans=new Map(),rooms=new Map()
 const desks=office(false),glass=office(true)
 scene.add(desks,glass)
 function plan(f){
  if(!plans.has(f)){
   const mesh=surface(face=>{
    if(f===7){
     panels(F,[],datum(f),0xeee7d9,face)
     for(const {P,L} of edges)face(0xb2ab9b,P(0,37.1),P(L,37.1),P(L,H),P(0,H))
     return
    }
    const {pts,tri,groups}=layerMesh(f,'single',0)
    for(let i=0;i<tri.length;i+=4){
     const v=j=>pts.subarray(tri[i+j]*3,tri[i+j]*3+3)
     face(groups[tri[i+3]].rgb,v(0),v(1),v(2))
    }
   })
   plans.set(f,mesh);scene.add(mesh)
  }
  return plans.get(f)
 }
 function room(f){
  if(!rooms.has(f)){
   const mesh=surface(face=>{
    const start=floorStarts[f+1],end=floorStarts[f+2]??walkFaces.length
    for(let i=start;i<end;i++){
     const [,tone,pts]=walkFaces[i]
     face(tone,...pts)
    }
    if(f===7){
     for(const {P,L} of edges)face(0xaca699,P(0,37.1),P(L,37.1),P(L,H),P(0,H))
    }else{
     panels(F,[],datum(f+1)-.3,0xeeeae1,face)
     if(f===0)face(0x29282a,...[street(14.95,0,-.55),street(18.37,0,-.55),street(18.37,5,-.55),street(14.95,5,-.55)])
    }
   })
   rooms.set(f,mesh);scene.add(mesh)
  }
  return rooms.get(f)
 }
 function valid(f,x,z){
  if(f===7)return inPlan(x,z)&&F.every((a,i)=>distanceSq(x,z,a,F[(i+1)%F.length])>.49)
  return inPlan(x,z,floors[f].poly)&&!blocked(f,x,z)&&!stairs(x,z)&&!(f<=0&&x>12.25&&z> -4.44)
 }
 function spawn(f,x,z){
  for(let d=0;d<6;d+=.35)for(let k=0;k<16;k++){
   const X=x+d*Math.cos(k*.393),Z=z+d*Math.sin(k*.393)
   if(valid(f,X,Z))return [X,Z]
  }
  return null
 }
 function show(mode,f){
  for(const obj of [...plans.values(),...rooms.values(),desks,glass])obj.visible=false
  if(!mode)return
  const stack=mode==='stack',inside=mode==='room'
  if(inside)room(f).visible=true
  else for(let i=stack?-1:f;i<=(stack?7:f);i++){
   const mesh=plan(i)
   mesh.visible=true
   mesh.position.y=stack?4*(i+1):0
   mesh.material.color.set(i===f?0xffffff:0x789896)
   mesh.material.emissive.set(i===f?(stack?0x5c805d:0x39362c):0x141817)
  }
  if(f>0&&f<7&&furnished){
   desks.visible=glass.visible=true
   desks.position.y=glass.position.y=datum(f)+(stack?4*(f+1):0)
  }
 }
 function spread(gap,f){
  for(const [i,obj] of plans)if(obj.visible)obj.position.y=gap*(i+1)
  desks.position.y=glass.position.y=datum(f)+gap*(f+1)
 }
 return {plans,show,valid,spawn,spread}
}
