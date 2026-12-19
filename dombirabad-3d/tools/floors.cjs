const fs=require('fs'),assert=require('assert')
eval(['geometry','mesh','render','uv','walk'].map(n=>fs.readFileSync(''+n+'.js','utf8')).join('\n')+`
function to(x,z){
 advance(x-walker.x,z-walker.z)
 if(Math.hypot(x-walker.x,z-walker.z)>.01) throw Error(JSON.stringify({x,z,walker}))
}
const [x,,z]=street(10.18,0,4)
Object.assign(walker,{x,z,height:1.36})
let [a,,b]=street(10.18,0,-2.15)
to(a,b);assert(indoor())
to(17,-9);to(16,-12.25);to(13.23,-12.25)
for(let [number,spot] of ['stairs','central','west'].entries()){
 const low=number===2?0:-1,c=cores[number],l=c.mid-.56,r=c.mid+.56,p=c.toe+.55,q=c.land-.52
 roomAt(low,spot)
 for(let f=low;f<6;f++){
  to(l,q);to(r,q);to(r,p);assert(storey()===f+1);to(l,p)
 }
 for(let f=5;f>=low;f--){
  to(r,p);to(r,q);to(l,q);to(l,p);assert(storey()===f)
 }
 console.log('stairs',number,low,'to 6 and back')
}
Object.assign(walker,{x:sideDoor,z:-19,height:1.36})
to(sideDoor,-14);assert(indoor());to(sideDoor,-19);assert(!indoor())
console.log('side entrance ok')
for(let f=-1;f<7;f++)for(let spot of ['hall','park','street','stairs','garden','central','west','production','lift','wc','ramp']){
 if(f===-1&&spot==='wc')continue
 roomAt(f,spot);if(!indoor()||!accessible(walker.x,walker.z)||storey()!==f)throw Error(spot+f)
 if(f===0||f===-1||f===4)fs.writeFileSync('/tmp/v'+spot+f+'.rgba',walkRaster(500,300,walkCamera(500,300)))
}
`)
