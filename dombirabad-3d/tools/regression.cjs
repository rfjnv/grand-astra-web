const fs=require('fs'),assert=require('node:assert/strict')
eval(['geometry','mesh','render','uv','walk','solar','office','layers'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
// Orbit must never draw the walk-only backstop below the street.
const baseIndex=faces.indexOf(siteBase)
assert.equal(walkFaces[baseIndex][2],siteBase[2])
assert(siteBase[2].every(p=>p[1]===-.39))
assert([true,false].every(inside=>walkHidden(walkFaces[baseIndex][0],inside)))
assert(walkFaces.slice(faces.length,floorStarts[0]).some(([g,c,p,m])=>m===6&&p.every(v=>v[1]===-3.7)))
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
