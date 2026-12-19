// Run in DevTools, then walk for 30 seconds.
(()=>{
 let first=performance.now(),last=first,frames=[]
 function frame(){
  const now=performance.now()
  frames.push(now-last);last=now
  if(now-first<30000)return requestAnimationFrame(frame)
  frames.sort((a,b)=>a-b)
  console.table({fps:frames.length*1000/(now-first),medianMs:frames[frames.length>>1],worstMs:frames.at(-1),over50:frames.filter(n=>n>50).length})
 }
 requestAnimationFrame(frame)
})()
