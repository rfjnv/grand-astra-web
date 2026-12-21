const fs=require('fs'),assert=require('node:assert/strict'),vm=require('node:vm')
eval(['geometry','mesh','solar','atmosphere'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+`
const original=[faces.length,trees.length,randSeed,group,surface]
const mesh=makeExterior()
assert.deepEqual([faces.length,trees.length,randSeed,group,surface],original)
const self={postMessage(pixels){self.output=pixels}}
vm.runInNewContext(exteriorSource(),{self})
const render=data=>{self.onmessage({data});return self.output}
const frame={angle:2.1251,eye:43.5,w:180,h:150,zoom:1,phase:2,inset:.18,quick:true}
render(mesh)
const fallback=render(frame)
mesh.plate={w:2,h:2,data:new Uint8ClampedArray(16).fill(190)}
render(mesh)
const sky=render(frame)
assert.notDeepEqual(sky,fallback)
for(const phase of [0,1,3,4]){
 const pixels=render({...frame,angle:phase*1.5,phase})
 assert.equal(pixels.length,frame.w*frame.h*4)
 assert.notDeepEqual(pixels,sky)
}
console.log('Exterior worker, fallback and scene isolation passed')
`)
