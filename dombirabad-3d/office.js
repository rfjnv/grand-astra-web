// Concept only. Local floor coordinates in metres.
let furnished=false
const items=[],solids=[]
function officeBox(x,z,w,d,y,h,color,solid=false,glass=false){
 const b={x:x-w/2,X:x+w/2,z:z-d/2,Z:z+d/2,y,h,color,glass}
 items.push(b);if(solid)solids.push(b)
}
function officeHit(x,z){return solids.some(b=>x>b.x-.21&&x<b.X+.21&&z>b.z-.21&&z<b.Z+.21)}
const wood=0xc4996c,iron=0x314246,sage=0x49736b
function table(x,z,w,d){
 officeBox(x,z,w,d,.71,.07,wood,true)
 for(let i of [-1,1])officeBox(x+i*(w/2-.1),z,.06,d-.1,.01,.7,iron)
}
function chair(x,z,s){
 officeBox(x,z,.52,.5,.43,.08,sage,true)
 officeBox(x,z+s*.22,.52,.08,.51,.48,sage)
 officeBox(x,z,.09,.09,.03,.4,iron);officeBox(x,z,.44,.42,.01,.04,iron)
}
function plant(x,z){
 officeBox(x,z,.45,.45,.02,.51,0xbcad99,true)
 for(let i=-1;i<=1;i++)officeBox(x+i*.14,z+i*.08,.21,.26,.53,.8-.28*Math.abs(i),i?0x527251:0x315544)
}
function lamp(x,z){
 officeBox(x,z,2,.12,2.91,.08,0xfff7dc)
 for(let i of [-1,1])officeBox(x+i*.83,z,.016,.016,3,1.99,iron)
}
for(let x of [-20.47,-14.47,-8.47,-2.47,3.53,9.53]){
 const z=-7.15
 for(let i of [-1,1])for(let j of [-1,1]){
  const a=x+i*.81
  table(a,z+j*.41,1.6,.8);chair(a,z+j*1.14,j)
  officeBox(a,z+j*.19,.08,.08,.78,.32,iron)
  officeBox(a,z+j*.19,.61,.055,.95,.36,0x253639)
  officeBox(a,z+j*.54,.42,.15,.79,.02,iron)
 }
 lamp(x,z)
}
for(let x of [-8.47,-2.47]){
 const z=-1.1
 officeBox(x,z,4.7,4.25,.004,.012,0x849f99)
 table(x,z,3,1.1);lamp(x,z)
 for(let s of [-1,1]){
  for(let i of [-1,0,1])chair(x+i*.96,z+s*.94,s)
  officeBox(x+s*2.13,z,.07,4.5,0,2.75,0x94b1b6,true,true)
  officeBox(x+s*1.5,z-2.25,1.26,.06,0,2.75,0x94b1b6,true,true)
 }
 officeBox(x,z+2.25,4.26,.06,0,2.75,0x94b1b6,true,true)
}
table(18.8,-5.8,2.7,.82);chair(18.8,-5,1);plant(21,-5.8)
table(-25.6,-13,2,.9);chair(-25.6,-14,-1);plant(-27.3,-12)
officeBox(-13.5,7,.7,5,.01,.94,wood,true)
officeBox(-20,6,4.5,4,.01,.015,0x849f99)
officeBox(-20,7.4,3,.86,.05,.42,sage,true)
officeBox(-20,7.8,3,.14,.47,.49,sage)
table(-20,5.6,1.7,.84);plant(-17,7);plant(-23,5);lamp(-20,6)
for(const b of items.filter(b=>b.glass)){
 const x=(b.X+b.x)/2,z=(b.Z+b.z)/2,w=b.X-b.x,d=b.Z-b.z
 for(const y of [.02,2.69])officeBox(x,z,w+.012,d+.012,y,.06,iron)
 for(const t of [-.5,.5])officeBox(x+(w>d?w*t:0),z+(d>w?d*t:0),.068,.068,0,2.75,iron)
}
function setOffice(on){
 furnished=on
 if(walking&&indoor()&&storey()>0&&storey()<7&&on&&officeHit(walker.x,walker.z))roomAt(storey(),'lift')
 for(const el of document.querySelectorAll('[data-office]')){
  el.textContent=on?'С мебелью · Концепт':'Пусто · Добавить мебель'
  el.setAttribute('aria-pressed',on)
 }
}
let officeCache
function officeCPU(f){
 if(officeCache?.f===f)return officeCache.faces
 const faces=[]
 for(const {x,X,z,Z,y,h,color,glass} of items){
  const a=datum(f)+y,b=a+h
  const corners=[[x,z],[X,z],[X,Z],[x,Z]]
  if(glass)continue
  for(let j=0;j<4;j++){
   const [u,v]=corners[j],[U,V]=corners[(j+1)%4]

   faces.push({v:[[u,a,v,0,0],[U,a,V,0,0],[U,b,V,0,0],[u,b,v,0,0]],m:8,rgb:(color>>1&0x7f7f7f)+(color>>2&0x3f3f3f)})
  }
  faces.push({v:corners.map(([x,z])=>[x,b,z,0,0]),m:8,rgb:color})
 }
 officeCache={f,faces};return faces
}
