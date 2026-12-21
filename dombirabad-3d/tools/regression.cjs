const fs=require('fs'),assert=require('node:assert/strict')
eval(['geometry','mesh','render','uv','walk','solar','office','layers'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
// Orbit must never draw the walk-only backstop below the street.
const baseIndex=faces.indexOf(siteBase)
assert.equal(walkFaces[baseIndex][2],siteBase[2])
assert(siteBase[2].every(p=>p[1]===-.39))
assert([true,false].every(inside=>walkHidden(walkFaces[baseIndex][0],inside)))
assert(walkFaces.slice(faces.length,floorStarts[0]).some(([g,c,p,m])=>m===6&&p.every(v=>v[1]===-3.7)))
// The side entrance must not remove the textured wall above its opening.
const sideWall=faces.findIndex(([g,,p])=>g==='wall0'&&p.some(q=>q[1]===0)&&p.some(q=>q[1]>37))
assert(sideWall>=0&&walkFaces[sideWall]===faces[sideWall])
assert(!walkHidden(walkFaces[sideWall][0],false))
Object.assign(walker,{x:10.1768,z:-24.3067})
assert(!openSideDoor())
Object.assign(walker,{x:sideDoor,z:-17})
assert(openSideDoor())
// A reflected camera must preserve points on the pane and invert twice.
for(const plane of glassPlanes){
 const [a,b,d]=plane,unit=[[1,0,0,0],[0,1,0,0],[0,0,1,0]]
 const reflected=reflectedRows(unit,plane)
 const onGlass=[a*d-b,2,b*d+a,1]
 reflected.forEach((row,i)=>assert(Math.abs(row.reduce((s,x,j)=>s+x*onGlass[j],0)-onGlass[i])<1e-7))
 reflectedRows(reflected,plane).forEach((row,i)=>row.forEach((x,j)=>assert(Math.abs(x-unit[i][j])<1e-7)))
}
for(const distance of [1,5]){
 const [x,,z]=street(10.18,0,distance)
 Object.assign(walker,{x,z})
 assert.equal(showFrontGlass(),distance>1.8)
}
// Each basement stripe fills the gap between adjacent finishes, without overlap.
const bands=walkFaces.map((v,i)=>v[1]==='#52716b'?i:-1).filter(i=>i>=0)
assert.equal(bands.length,basement.length)
for(const i of bands){
 const [below,paint,above]=walkFaces.slice(i-1,i+2).map(v=>v[2])
 assert.deepEqual(below.slice(2).reverse(),paint.slice(0,2))
 assert.deepEqual(paint.slice(2).reverse(),above.slice(0,2))
}
Object.assign(walker,{x:25.9658,z:-1.6918,height:1.36})
assert(indoor()&&onDescent()&&!hideFacade())
assert(!walkHidden('portals',hideFacade()))
// Walk both directions through the left portal without a floor teleport.
const liner=walkFaces.findIndex(([g])=>g==='gateLiner')
assert.equal(liner,linerIndex)
Object.assign(walker,{x:5,z:-2,height:-1.62})
assert(!seeStreet()&&gateLift()===0)
// Finished walls must stay within the sharp return behind the gate.
for(const [,,p] of walkFaces.slice(floorStarts[0],floorStarts[3])){
 for(const [x,y,z] of p)if(x>12.732&&z>0&&y>=0){
  assert(z<=F[3][1]+(x-F[3][0])*edges[2].b/edges[2].a+.00001)
  assert(doorCoords(x,z)[1]<.00001)
 }
}
assert(liner>=faces.length&&liner<floorStarts[0])
const [lo,hi]=portals[2]
assert.deepEqual(walkFaces[liner][2],[street(lo+.1,descent.street,-.56),street(hi-.1,descent.street,-.56),street(hi-.1,2.22,-.56),street(lo+.1,2.22,-.56)])
Object.assign(walker,{x:gateX,z:gateZ,height:1.36})
assert(descent.street+gateLift()>=2.22)
for(const [group,,vertices] of walkFaces){
 if(group!=='shutter'&&group!=='gateLiner')continue
 assert.equal(raisedPanel(vertices,gateLift()),null)
 for(const lift of [.1,.5,1.3,2.4]){
  const visible=raisedPanel(vertices,lift)
  if(visible)assert(visible.some(p=>p[1]<2.22))
 }
}
placeWalker('gate')
const startX=walker.x
assert.equal(gateLift(),0)
for(const direction of [-1,1]){
 const target=direction<0?10:startX
 for(let i=0;i<310&&Math.abs(walker.x-target)>.001;i++){
  const before=walker.height
  advance(direction*Math.min(.09,Math.abs(target-walker.x)),0)
  assert(Math.abs(walker.height-before)<.03)
  if(Math.abs(walker.x-gateX)<2)assert(gateLift()>2.4)
  if(Math.abs(walker.x-18)<.05)assert(!accessible(walker.x,descent.left+.05))
 }
 assert(Math.abs(walker.x-target)<.001)
 assert.equal(storey(),direction<0?-1:0)
 assert(Math.abs(walker.height-(direction<0?-1.62:1.36))<.001)
}
assert.equal(gateLift(),0)
assert.equal(stone,'#f5ddc7')
assert.equal(faces.filter(([g,c])=>g==='landscape'&&c===paintLine).length,11)
assert.equal(items.filter(v=>v.glass).length,10)
assert(items.every(b=>!b.glass||b.color===0x94b1b6))
assert(items.some(b=>b.color===sage&&!b.glass))
for(const [x,z,height,index] of [[11.6429,-21.5022,1.36,1],[14.7362,-12.0485,1.68,0],[13.4195,-14.632,-.3087,0]]){
 Object.assign(walker,{x,z,height})
 assert.equal(firstVisibleLevel(),index)
}
const layer=layerMesh(-1,'single',10)
for(const [w,h] of [[1600,830],[390,460]]){
 const frame=layerFrame(layer,w,h,-.3711,1.2,1.22,0,0)
 for(let i=0;i<layer.pts.length;i+=3){
  const [x,z]=frame.at(...layer.pts.slice(i,i+3))
  assert(x>0&&x<w&&z>0&&z<h)
 }
}
console.log('Scene checks passed')
`)
