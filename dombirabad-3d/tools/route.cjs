const fs=require('fs')
eval(['geometry','mesh','walk'].map(n=>fs.readFileSync(''+n+'.js','utf8')).join('\n')+`
placeWalker('park')
for(let X of [15,-17.75]){
 for(let i=100;i>=1;i--)advance((X-walker.x)/i,0)
 console.log(walker.x,walker.z)
 if(Math.abs(X-walker.x)>.01)throw Error('blocked')
}
`)
