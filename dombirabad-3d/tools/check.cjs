const fs=require('fs'),assert=require('assert')
eval(['geometry','mesh','walk','office'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
for(let f=1;f<=6;f++){
 for(let b of solids){
  for(let c of floors[f].walls.concat(cores.map(c=>({...c,Z:c.end+1.5})))){
   const gap=c.k==='col'?.6:0
   if(b.X>c.x-gap&&b.x<c.X+gap&&b.Z>c.z-gap&&b.z<c.Z+gap)throw Error(JSON.stringify({b,c}))
  }
  for(let x of [b.x,b.X])for(let z of [b.z,b.Z])assert(inPlan(x,z))
 }
 furnished=true
 for(let spot of ['lift','production','park','street','garden','wc','stairs','central','west']){roomAt(f,spot);assert(!officeHit(walker.x,walker.z),spot)}
}
console.log('ok')
`)
