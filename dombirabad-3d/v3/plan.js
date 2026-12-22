// Orthographic cutaways from the same plan data as the pedestrian scene.
export function layerMesh(f,mode,gap){
 const pts=[],tri=[],groups=[]
 const show=mode==='single'?[f]:Array.from({length:mode==='stack'?8:f+2},(_,j)=>j-1)
 for(const level of show){
  const {poly,walls,active}=floors[level],Y=datum(level)+(mode==='stack'?(level+1)*gap:0)
  const focus=level===f,full=mode==='cut'&&level<f
  const height=full?(level===-1?3:5):1.46
  const deck=focus?0xfff1d9:0xe2e9e6,edge=focus?0x266055:0x738789
  function face(rgb,...p){
   let j=pts.length/3,id=groups.length
   for(let [x,y,z] of p)pts.push(x,y+Y,z)
   groups.push({rgb,level})
   for(let k=2;k<p.length;k++)tri.push(j,j+k-1,j+k,id)
  }
  function side(a,b,h,H,c){face(c,[a[0],h,a[1]],[b[0],h,b[1]],[b[0],H,b[1]],[a[0],H,a[1]])}
  function block(a,b,c,d,h,H,top,light,dark){
   side(a,b,h,H,light);side(b,c,h,H,dark);side(c,d,h,H,light);side(d,a,h,H,dark)
   face(top,...[a,b,c,d].map(([x,z])=>[x,H,z]))
  }
  function box(x,X,z,Z,h,H,top,light=0xc0b9aa,dark=0x928c82){block([x,z],[X,z],[X,Z],[x,Z],h,H,top,light,dark)}
  const slab=level===0?[...F.slice(0,2),[25.02,-4.15],[12.53,-4.15],[12.53,2.052],...F.slice(4)]:poly
  panels(slab,level<0?[]:cores.slice(0,level?3:2),0,deck,face)
  slab.forEach((a,i)=>side(a,slab[(i+1)%slab.length],-.3,0,edge))
  poly.forEach((a,i)=>{
   const b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)
   const P=(u,v)=>[a[0]+(dx*u-dz*v)/len,a[1]+(dz*u+dx*v)/len]
   function wall(l,r,k){
    if(r<=l)return
    const h=k==='window'?.76:height
    block(P(l,0),P(r,0),P(r,.32),P(l,.32),0,h,k?0x93bbc4:edge,0xe2ded1,0xbdb4a4)
    if(k&&full)side(P(l,.12),P(r,.12),h,height-.4,0x748f9f)
   }
   let end=0
   const holes=(windowSpans[level]||[]).filter(v=>v[0]===i).map(([,l,r])=>[l,r,'window'])
   if(!level&&i===0)holes.push([16.885,18.265,'door'])
   if(!level&&i===1)holes.push([8.398,11.962,'door'],[14.965,18.364,'door'])
   for(let [l,r,k] of holes.sort((a,b)=>a[0]-b[0])){
    wall(end,l);if(k==='window')wall(l,r,k);end=r
   }
   wall(end,len)
  })
  if(level<0)garageGeometry(face,false)
  if(level<=0){
   face(0xbdb8aa,[12.55,.015,-4.12],[24.91,level<0?2.98:.015,-4.12],[28.04,level<0?2.98:.015,1.1],[12.55,.015,1.86])
  }
  for(const {x,X,z,Z,k} of walls){
   if(k==='door')continue
   const c=k==='lift'?0x417fa8:k==='shaft'?0xa59983:edge
   box(x,X,z,Z,0,height,c,k==='lift'?0x669bb2:0xddd6c8,k==='lift'?0x42657a:0xb2a999)
  }
  for(const idx of active){
   const {x,X,z,land,mid,toe}=cores[idx],c=idx===3?0xb25342:0xcd8740
   box(x,X,z,land,0,.72,c)
   for(let j=0;j<10;j++){
    let a=land+(toe-land)*j/10,b=a+(toe-land)/10
    box(x,mid,a,b-.016,0,.72-j*.064,c,0x835c38)
    box(mid,X,a,b-.016,0,.72+j*.064,c,0x835c38)
   }
  }
 }
 return {pts:new Float32Array(pts),tri:new Int32Array(tri),groups,tmp:new Float32Array(pts.length)}
}
