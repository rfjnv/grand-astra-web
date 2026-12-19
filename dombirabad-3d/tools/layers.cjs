const fs=require('fs'),assert=require('assert')
eval(['geometry','mesh','render','uv','walk','solar','layers'].map(n=>fs.readFileSync(''+n+'.js','utf8')).join('\n')+`
for(let mode of ['single','cut','stack'])for(let f=-1;f<=6;f++){
 let mesh=layerMesh(f,mode,10),r=layerFrame(mesh,390,460,-.38,mode==='stack'?.32:mode==='cut'?.65:.96,1,0,0)
 assert(mesh.pts.every(Number.isFinite))
 let ids=new Set([...r.ids].filter(i=>i>=0).map(i=>mesh.groups[i].level))
 assert(ids.has(f))
 if(mode==='single')assert(ids.size===1)
 if(mode==='stack')assert(ids.size===8)
 if(f===(mode==='single'?0:3))fs.writeFileSync('/tmp/'+mode+'.rgba',r.pix)
}
console.log('24 views passed')
`)
