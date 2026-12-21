// Coordinates in metres. +X to the right on sheet 2, +Z down, +Y up.
const {footprint:F,levels,portals,parapet:H}=survey
const rollingGate={};const faces=[];let surface=0
let group='site'
function face(color,...points){faces.push([group,color,points,surface])}
function flat(color,y,...ids){face(color,...ids.map(i=>[F[i][0],y,F[i][1]]))}
const edges=F.map(([x,z],i)=>{
 const [X,Z]=F[(i+1)%F.length],L=Math.hypot(X-x,Z-z),a=(X-x)/L,b=(Z-z)/L
 return {L,a,b,P:(u,y,n=0)=>[x+a*u+b*n,y,z+b*u-a*n]}
})
const stone='#f5ddc7',pale='#ffeede',dark='#343435',metal='#45433f'
function facade(i){
 const {P,L}=edges[i],front=i===1,side=i===0
 const wall=front?stone:side?'#ffe9d5':i===4?'#eed8c4':i===2?'#f6e0cd':i===5?'#ffe8d5':'#f9e5d1'
 function rect(l,r,b,t,n,col){face(col,P(l,b,n),P(r,b,n),P(r,t,n),P(l,t,n))}
 function block(l,r,b,t,d,n,col,shade='#a9a399',cap='#f5f1e8'){
  rect(l,r,b,t,n,col)
  for(const u of [l,r])face(shade,P(u,b,d),P(u,t,d),P(u,t,n),P(u,b,n))
  for(const y of [b,t])face(y===t?cap:shade,P(l,y,d),P(r,y,d),P(r,y,n),P(l,y,n))
  rect(l,r,b,t,d,shade)
 }
 function glass(l,r,b,t,n,seed,split=true){
  const m=(l+r)*.5
  const stile='#17191a',w=r-l,h=t-b
  rect(l,r,b,t,n,stile)
  surface=1
  rect(l+.075,r-.075,b+.07,t-.15,n+.012,front?'#756578':'#6c6370')
  surface=0
  // In street view larger local u is screen left.
  if(split){
   const bar=r-w*.384
   block(bar-.073,bar+.073,b,t-.09,n+.013,n+.065,stile,'#2b2928')
   const z=b+h*.34
   rect(bar,r,z,z+.091,n+.033,stile)
   block(l,r,t-.16,t,n+.01,n+.066,'#141414',stile)
   rect(l,r,b,b+.064,n+.023,stile)
  }
 }
 group='wall'+i
 rect(0,L,front?5.3:0,37.1,0,wall)
 block(0,L,37.1,H,-.39,0,wall,'#afa99e',pale)
 if(front){
  group='portals'
  // u increases to the viewer's left. The glazing is behind the wall plane.
  // Sheet 5 locates the ramp, sheet 7 provides relative heights only.
  const floor=-.32, edge=.17, back=-.54
  const frame='#f5dcc4',soffit='#b88d67',joint='#bb9980'
  const surround=(a,b,y,t,n,c=frame)=>block(a,b,y,t,back-.025,n,c,'#d4af90','#ffe6c8')
  function course(a,b,y,t,n,c,step){
   rect(a,b,y,t,n,c)
   for(let z=a+step;z<b-.07;z+=step)rect(z,z+.015,y,t,n+.003,joint)
  }
  let from=0
  portals.forEach(([l,r],j)=>{
   const mid=(l+r)/2,centre=j===1,gate=j===2
   const w=centre?1.14:1.33,h=centre?5.11:4.56,lintel=4.04,outerL=l-w,outerR=r+w
   // Solid piers and header only, no wall across any opening.
   rect(from,l,floor,5.30,0,'#f7dfc9')
   rect(l,r,centre?4.61:lintel,5.30,0,'#f7dfc9')
   for(let u=from+.36;u<outerL;u+=1.34)rect(u,u+.015,floor,4.56,.006,'#928578')
   for(let y of [.98,2.36,3.83])rect(from,l,y,y+.014,.007,'#94877a')
   from=r
   if(!centre)course(outerL,outerR,h,5.12,.009,'#f7dfc9',1.34)
   for(const [a,b] of [[outerL,l],[r,outerR]]){
    const inner=a===l-w?b-.42:a+.42
    const A=a===l-w?a:inner,B=a===l-w?inner:b
    surround(A,B,floor,h,edge)
    block(a===l-w?inner:a,a===l-w?b:inner,floor,h,back-.02,.032,'#e4c5aa','#b5977b')
    rect(A,B,floor,floor+.08,edge+.002,'#b6a28e')
    for(let y of [1.21,2.66,4.04]){
     rect(A,B,y,y+.024,edge+.005,joint);rect(a,b,y,y+.024,.034,joint)
     const u=inner+(a===outerL?.002:-.002)
     face(joint,P(u,y,edge),P(u,y+.024,edge),P(u,y+.024,.034),P(u,y,.034))
    }
    
    rect(A,A+.018,floor,h,edge+.006,'#c8ab91')
   }
   surround(l-.42,r+.42,lintel,centre?4.61:h,centre?-.14:edge,centre?'#e8ccb2':frame)
   if(centre)surround(l-.42,r+.42,4.61,h,edge)
   for(let u of [mid-.62,mid+.62]){
    rect(u,u+.02,lintel,h,centre?-.135:edge+.006,joint)
    if(centre)rect(u,u+.02,4.61,h,edge+.006,joint)
   }
   if(!centre)rect(outerL,outerR,lintel,lintel+.023,edge+.008,joint)
   if(centre)rect(outerL,outerR,4.6,4.62,edge+.008,joint)
   // Two reveals with separate inner stops.
   for(let [a,b] of [[l,l+.105],[r-.105,r]])block(a,b,floor,lintel,back,-.14,'#c69e7c','#171412')
   block(l,r,3.92,4.03,back,-.14,soffit,'#171412')
   if(centre)group='doorLeaves'
   if(gate)rollingGate.back=faces.length
   rect(l,r,floor,lintel,back,'#151617')
   const A=l+.14,B=r-.14
   if(gate){
    rollingGate.rear=back+.01
    block(A,B,2.22,3.76,rollingGate.rear,-.24,'#302b29','#181616')
    rollingGate.start=faces.length
    for(let i=0;i<9;i++){
     let y=-.245+i*.273
     block(A+.055,B-.055,y,y+.263,back+.01,-.30,i%2?'#272423':'#282524','#141313','#45403c')
     rect(A+.055,B-.055,y,y+.013,-.295,'#171616')
    }
    rollingGate.end=faces.length
    for(let u of [A,B-.055])block(u,u+.055,-.27,2.22,back,-.22,'#504b46','#1e1b1a')
    block(l,r,floor,-.25,back,.12,'#b6afa6','#8c8278','#dad5cd')
   }else{
    // Separate upper transom, fixed lights and door leaves.
    let sill=centre?0:-.12
    const pane=(a,b,y,t,base)=>{
     surface=2
     rect(a,b,y,t,back+.023,base)
     surface=0
     rect(a,b,t-.065,t,back+.028,'#262727')
     rect(a,a+.045,y,t,back+.031,'#202322')
    }
    const bar=(a,b,y,t)=>block(a,b,y,t,back+.035,-.28,'#191a1a','#29292a','#454441')
    let x=[A,A+(B-A)*.27,A+(B-A)*.73,B]
    for(let i=0;i<3;i++){
     const a=x[i],b=x[i+1]
     pane(a,b,2.69,3.68,['#bf8456','#f6b874','#c99464'][i])
     pane(a,b,sill+.065,2.62,['#795338','#63402b','#936140'][i])
     surface=5;rect(a,b,sill+.085,sill+.59,back+.033,centre?'#d59555':'#ca8749');surface=0
     if(i)bar(a-.045,a+.045,sill,3.72)
    }
    for(let u of [A,B-.065])bar(u,u+.065,sill,3.72)
    for(let y of [sill,2.62,3.68])bar(A,B,y,y+.077)
    if(centre){
     bar(A,B,1.30,1.4)
     bar(mid-.04,mid+.04,.02,1.32)
     for(let u of [mid-.085,mid+.075])block(u,u+.018,.82,1.22,-.29,-.235,'#afa598')
    }else block(l,r,floor,sill,back,.04,'#958c81')
    group='portals'
   }
  })
  rect(from,L,floor,5.3,0,'#f7dfc9')
  for(let y of [.98,2.36,3.83])rect(from,L,y,y+.014,.008,'#94877a')
  group='canopy'
  for(let j=0;j<10;j++)for(const [a,b] of [[0,7.27],[13.09,L]]){
   rect(a,b,4.56+j*.054,4.614+j*.054,.022,'#'+(0xf7dfc9-j*0x010408).toString(16))
  }
  block(-.07,L+.07,5.10,5.30,-.035,.79,'#f8ddbb','#ffbd61','#4e4e4f')
  block(-.07,L+.07,5.245,5.30,.78,.82,'#38393a','#272625')
  rect(0,L,5.035,5.063,.026,'#ffe18a')
  group='ramp'
  const [l,r]=portals[1],end=l-.33,begin=end-3.45
  block(l-.33,r+.33,floor,0,-.56,1.49,'#aba69e','#847e78','#e5dfd6')
  block(l-.33,r+.33,floor,-.16,1.485,1.72,'#99958e','#7b766f','#d4d0c9')
  for(const n of [.185,1.185])face('#938a80',P(begin,floor,n),P(end,floor,n),P(end,0,n))
  face('#cec6b9',P(begin,floor,.185),P(end,0,.185),P(end,0,1.185),P(begin,floor,1.185))
  face('#eee7dc',P(begin,floor,1.13),P(end,0,1.13),P(end,0,1.185),P(begin,floor,1.185))
  for(const [a,b] of [[0,7.27],[13.09,L]])for(let x=a+.78;x<b;x+=1.34)rect(x,x+.015,4.56,5.1,.029,'#826e5a')
  group='street'
  const axes=[3.8,8.13,12.46,16.79]
  for(let j=0;j<4;j++){
   let m=axes[j]
   rect(m-1.33,m+1.33,5.3,31.8,.03,'#e9cfb9')
   for(let h=1;h<6;h++)glass(m-1.04,m+1.04,levels[h]+.02,levels[h]+3.66,.07,j+h)
   for(let u of [m-1.62,m+1.33])block(u,u+.29,5.3,37.95,.01,.29,'#ffe9d6','#b9ad9c')
   for(let u of [m-1.33,m+1.22])block(u,u+.11,5.3,31.8,.04,.17,'#d6b491')
   rect(m-1.33,m+1.33,32.32,37.57,.05,'#c6bcae')
   rect(m-1.2,m+1.2,32.49,37.35,.07,'#e8dece')
   glass(m-1.04,m+1.04,32.93,35.8,.1,j)
   block(m-1.16,m+1.16,36.12,36.33,.08,.25,'#d3c6b4')
  }
  for(let j=0;j<=4;j++){
   let l=j?axes[j-1]+1.62:0,r=j===4?L:axes[j]-1.62
   block(l,r,5.31,H,.012,.42,pale,'#b7aea2')
   for(let y=6.3;y<H;y+=1.33)rect(l,r,y,y+.023,.426,'#d7cebd')
  }
  block(0,L,31.78,32.26,.03,.45,stone)
  block(0,L,37.85,H,.03,.46,pale)
 }else{
  // Blank courtyard walls follow continuous wall lines on the plans.
  for(let u=2;u<L;u+=2)rect(u,u+.022,0,H,.005,'#d7bda6')
  for(let y=.5;y<H;y+=1.325)rect(0,L,y,y+.022,.007,'#d8bfa8')
  if(i===3)for(let j=0;j<18;j++)rect(L-(j+1)*.16,L-j*.16,0,37.1,.008,'#'+(0xf9e5d1-(18-j)*0x020202).toString(16));
  rect(0,L,0,.46,.009,'#79766f')
  const exits=side?[[16.75,18.4],[20.7,22.35],[41.15,42.72]]:i===6?[[6.8,9]]:[]
  const axes=side?[1.48,4.7,7.92,11.14,14.36,17.575,21.525,24.45,27.37,30.29,33.21,36.13,39.05,41.935,44.77]:i===6?[7.9,15.45,18.05,20.65,23.25,25.85,28.45,30.97]:[]
  for(let [j,m] of axes.entries()){
   const exit=exits.find(([l,r])=>m>l&&m<r)
   const l=m-.665,r=m+.665
   const bottom=exit?3.55:.46
   rect(l,r,bottom,H,.023,'#f6e3cf')
   for(let f=exit?1:0;f<7;f++){
    const y=levels[f]+.89,t=y+2.91
    glass(l,r,y,t,.045,j+f,false)
    block(m-.031,m+.031,y,t,.055,.092,metal)
    block(l,r,y-.062,y,.04,.205,'#a49685')
    block(l,r,t,t+.074,.04,.21,'#827665')
   }
   for(let y=bottom+1.325;y<H;y+=1.325){
    const z=y%5.3
    if(z<.84||z>3.9)rect(l,r,y,y+.014,.028,'#cebfac')
   }
   for(const u of [l-.13,r])block(u,u+.13,bottom,H,.01,.21,'#fff1df','#beaa95')
  }
  for(const [l,r] of exits){
   block(l-.18,r+.18,0,3.5,.16,.22,metal)
   glass(l,r,.02,3.33,.24,0)
   for(let j=0;j<3;j++)block(l-.35,r+.35,-.32,-.1*j,0,1+j*.26,'#b6b0a8')
  }

 }
}
for(let i=0;i<7;i++)facade(i)
group='roof'
for(let tri of [[0,1,3],[1,2,3],[0,3,4],[0,4,6],[4,5,6]])flat('#d9d6cc',37.1,...tri)
group='site'
function land(c,...pts){face(c,...pts.map(([x,z])=>[x,-.33,z]))}
const strip=(c,y,x,X,z,Z)=>face(c,[x,y,z],[X,y,z],[X,y,Z],[x,y,Z])
const street=edges[1].P
function road(c,l,r,d,n,y){face(c,street(l,y,d),street(r,y,d),street(r,y,n),street(l,y,n))}
group='landscape'
function box(x,y,z,w,h,d,top,light,shade){
 strip(top,y+h,x,x+w,z,z+d)
 for(let a of [x,x+w])face(shade,[a,y,z],[a,y,z+d],[a,y+h,z+d],[a,y+h,z])
 for(let b of [z,z+d])face(light,[x,y,b],[x+w,y,b],[x+w,y+h,b],[x,y+h,b])
}
let randSeed=512
function random(){randSeed=randSeed*16807%2147483647;return randSeed/2147483647}
const trees=[]
function tree(x,z,h){
 trees.push([faces.length,x,z,h])
 const radius=h*.28
 const palette=['#344733','#425538','#4b6039','#536d40','#647843','#768a46','#87984e','#99a85f','#b0b96c']
 box(x-.085,-.28,z-.085,.17,h*.68,.17,'#584a39','#665544','#524838')
 for(let j=0;j<17;j++){
  let turn=j*2.4, cy=(j/17), r=radius*(.62-.37*cy)
  let X=x+r*Math.cos(turn),Y=h*(.39+.54*cy),Z=z+r*Math.sin(turn)
  face('#493e31',[x,Y-h*.24,z],[x+.14,Y-h*.23,z+.08],[X,Y,Z])
  surface=4
  for(let n=0;n<36;n++){
   let a=random()*6.283,b=Math.acos(random()*2-1),R=radius*(.29+random()*.25)*(1-.23*cy)
   let u=X+R*Math.sin(b)*Math.cos(a),v=Y+R*Math.cos(b),w=Z+R*Math.sin(b)*Math.sin(a)
   const B=Math.floor(3.3+cy*2+Math.cos(b)*1.6+Math.cos(a+1)*1.4+random()*1.6)
   const points=Array.from({length:5},(_,i)=>[u+R*.42*Math.cos(i*2.513),v+R*(random()-.5)*.85,w+R*.42*Math.sin(i*2.513)])
   face(palette[Math.min(8,Math.max(0,B))],...points.slice(0,3))
   if(n%2===0)face(palette[Math.min(8,Math.max(0,B-1))],points[2],points[3],points[4])
  }
  surface=0
 }

}
// Sheet 1, fitted to long facade and wing. Concept landscaping.
const obstacles=[]
function pad(col,h,...p){face(col,...p.map(([x,z])=>[x,h,z]))}
function line(c,h,x,z,X,Z,w){
 let k=w/2/Math.hypot(X-x,Z-z),a=(Z-z)*k,b=(x-X)*k
 pad(c,h,[x+a,z+b],[X+a,Z+b],[X-a,Z-b],[x-a,z-b])
}
function disc(x,z,y,r,c){
 let q=a=>[x+r*Math.cos(a),y,z+r*Math.sin(a)]
 for(let i=0;i<24;i++)face(c,[x,y,z],q(i*Math.PI/12),q((i+1)*Math.PI/12))
}
const path='#e8e2d4',lawn='#91ad68',paintLine='#f5f1df'
strip('#d1ccbe',-.39,-36,32,-31,18)
strip('#b0b998',-.38,-43,-36,-31,-16)
strip(path,-.35,-36,-28,-30,16.35)
strip(path,-.34,-33,12,-28,-16.35)
pad(path,-.34,[10,-27],[12,-27],[18,-16.35],[10,-16.35])
pad('#999996',-.335,[-12.55,2],[28.2,1],[32,7.6],[-12.55,8.4])
strip('#999996',-.335,-12.55,-7,8.4,17)
strip('#d6c8b3',-.337,-7,31,8.4,17)
road('#dbd6c9',-18,23,0,1.8,-.327)
road('#65676a',-18,23,1.8,10.2,-.324)
for(let n of [1.92,10])road('#eeeae0',-18,23,n,n+.09,-.31)
for(let j=-17;j<22;j+=4)road('#eeede7',j,j+1.8,5.95,6.05,-.31)
road('#d6d1c2',-18,23,10.2,11.7,-.33)
strip(lawn,-.302,-41.75,-35.25,-30.4,-16.35)
strip(lawn,-.303,-35.25,-12,-30.4,-22.1)
pad(lawn,-.303,[-12,-30.4],[-9,-27.2],[-9,-22.1],[-12,-22.1])
strip(lawn,-.303,-9,-.38,-26.65,-22.1)
strip(lawn,-.303,-34.5,-29,-16.35,.85)
strip(lawn,-.303,-34.5,-29,2,15.6)
strip(lawn,-.303,-28,-15.6,-19,-16.96)
strip(lawn,-.303,-8.6,-1.65,-19,-16.96)
for(let x=-34;x< -2;x+=1.4)line('#c4bfaf',-.327,x,-22,x,-16.45,.023)
for(let z=-22;z< -16.5;z+=1.4)line('#c4bfaf',-.326,-35,z,-1,z,.023)
const paths=[[-37,-16.4,-37,-26],[-37,-26,-31,-25.6],[-31,-25.6,-25,-26.6],[-25,-26.6,-23,-25.5],[-23,-25.5,-18,-25.2],[-18,-25.2,-17.7,-22],[-31.6,-16.5,-31.6,1]]
for(let p of paths)line('#e2d9c4',-.282,...p,1.17)
for(let [x,z] of [[-37,-26],[-23,-25.5],[-31.6,-7.85]]){
 disc(x,z,-.27,1.94,'#ada28e');disc(x,z,-.255,1.81,path)
 disc(x,z,-.24,1.36,'#d5b387')
 for(let j=0;j<6;j++){
  const a=j*Math.PI/3,X=x+1.34*Math.sin(a),Z=z+1.34*Math.cos(a)
  box(X-.27,-.25,Z-.27,.54,.45,.54,'#b77b48','#94623d','#704b32')
  obstacles.push([X,Z,0,.28,.28])
 }
}
for(const [x,z] of [[-40,-29],[-40,-22],[-39,-18],[-34,-28],[-30,-24],[-26,-28],[-20,-28],[-14,-27],[-11,-24],[-6,-24],[-2,-23.6],[-33,-13],[-30,-4],[-32,4],[-31,10],[-33,14],[-25,-18],[-18,-18],[-5,-18]])tree(x,z,4.2+random()*2.3)
const treeEnd=faces.length
for(const [x,z] of [[-35.55,-17.75],[11.05,-26.35]]){
 box(x-.13,-.3,z-.13,.26,.92,.26,'#fa4934','#ce3325','#992c24')
 box(x-.24,.23,z-.09,.48,.18,.18,'#d94427','#b1241a','#751d19')
 obstacles.push([x,z,0,.17,.17])
}
const bays=[]
pad('#787b7c',-.293,[-.2,-26.44],[11.6,-26.44],[14.45,-21.93],[-.2,-21.93])
pad('#787b7c',-.293,[-1.5,-20.43],[15.17,-20.43],[17.5,-16.47],[-1.5,-16.47])
for(let row of [0,1]){
 const sign=row?-1:1,z=row?-18.5:-24.14,start=row?.57:2.1,step=row?3.03:2.82
 for(let i=0;i<(row?5:4);i++){
  const x=start+i*step
  bays.push([x,z,sign])
  // Each shared boundary is drawn once, clipped to the asphalt.
  const left=row?-1.5:-.2, right=row?15.17:11.6
  const edge=t=>right+(row?2.33:2.85)*(z+t+(row?20.43:26.44))/(row?3.96:4.51)
  function mark(center){
   let lo=-1.58,hi=1.58
   while(lo<hi&&(center+sign*lo<left+.05||center+sign*lo>edge(lo)-.05))lo+=.02
   while(hi>lo&&(center+sign*hi<left+.05||center+sign*hi>edge(hi)-.05))hi-=.02
   if(hi>lo)line(paintLine,-.286,center+sign*lo,z+lo,center+sign*hi,z+hi,.07)
  }
  if(!i)mark(x-step/2)
  mark(x+step/2)
 }
}
// Three original vehicle meshes. Local axes: length, width, height.
function car(i,col,type,reverse=false){
 const [x,z,s]=bays[i],a=Math.PI*s/4+(reverse?Math.PI:0)
 const suv=type==='suv',hatch=type==='hatch',L=hatch?1.94:suv?2.11:2.18,W=suv?.903:.857
 const R=suv?.351:.313,ax=L*.613,H=suv?1.67:hatch?1.49:1.43,Y=suv?1.037:.936
 obstacles.push([x,z,a,L,W])
 const P=([u,v,h])=>[x+Math.cos(a)*u-Math.sin(a)*v,h-.288,z+Math.sin(a)*u+Math.cos(a)*v]
 const Q=(c,...p)=>face(c,...p.map(P))
 const tone=(c,k)=>'#'+[1,3,5].map(n=>Math.min(255,Math.round(parseInt(c.slice(n,n+2),16)*k)).toString(16).padStart(2,'0')).join('')
 const C=k=>tone(col,k),rubber='#1b1e23',black='#14191e',silver='#c3cbd0'
 const panel=(c,A,B,C,D)=>Q(c,A,B,C,D)
 function solid(c,u,v,h,l,w,t){
  const p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([b,d])=>[u+b*l/2,v+d*w/2,h])
  const q=p.map(([b,d])=>[b,d,h+t]);Q(c,...q)
  for(let k=0;k<4;k++){const j=(k+1)%4;Q(tone(c,k%2?.76:.87),p[k],p[j],q[j],q[k])}
  Q(tone(c,.52),...p)
 }
 surface=7;group='vehicles'
 solid('#353637',0,0,.028,L*1.83,1.56,.008)
 solid(black,0,0,.185,L*1.93,W*1.59,.16)
 const rear=suv||hatch?-L+.14:-1.61
 const waist=u=>Y-.045*u-.105*Math.max(0,u-1.15)
 const width=u=>W-.2*Math.max(0,Math.abs(u)-L+.34)
 const stations=[-L,-L+.15,-L+.36,-ax,-.74,-.22,.5,.96,ax,L-.34,L-.13,L].sort((a,b)=>a-b)
 function arch(u){return Math.abs(Math.abs(u)-ax)<R+.09?R+Math.sqrt((R+.09)**2-(Math.abs(u)-ax)**2):.176}
 for(const b of [-ax,ax])for(let j=0;j<=12;j++)stations.push(b+(R+.08999)*Math.cos(Math.PI*j/12))
 stations.sort((a,b)=>a-b)
 for(const sign of [-1,1]){
  function slice(u){
   const w=width(u)*sign,y=waist(u),low=arch(u)
   return [[u,w*.98,low],[u,w,y-.115],[u,w*.992,y-.052],[u,w*.94,y],[u,w*.78,y+.025],[u,0,y+.047]]
  }
  let p=slice(stations[0])
  for(const u of stations.slice(1)){
   let q=slice(u)
   for(let j=0;j<5;j++)Q(C([.73,.89,1.04,.95,1][j]),p[j],q[j],q[j+1],p[j+1])
   p=q
  }
  solid(suv?rubber:C(.56),0,sign*(W-.029),.153,2*(ax-R-.092),.087,.097)
  for(const b of [-ax,ax]){
   const point=(r,v,t)=>[b+r*Math.cos(t),sign*v,R+r*Math.sin(t)]
   const ring=(r,v,d,w,c,n=24,span=Math.PI*2)=>{
    for(let k=0;k<n;k++){
     const t=k*span/n,T=(k+1)*span/n
     Q(tone(c,.84+.16*Math.sin(t)),point(r,v,t),point(r,v,T),point(d,w,T),point(d,w,t))
    }
   }
   ring(R+.09,W+.004,R+.06,W+.013,suv?rubber:C(.64),14,Math.PI)
   ring(R+.064,W+.009,R+.065,W-.24,black,14,Math.PI)
   ring(R,W-.195,R,W-.032,rubber)
   ring(R,W-.032,R*.91,W+.006,'#333539')
   ring(R*.91,W+.006,R*.68,W+.01,'#202329')
   ring(R*.68,W+.011,R*.61,W+.012,silver)
   ring(R*.62,W+.003,.008,W+.003,'#34373d',16)
   for(let j=0;j<(suv?6:5);j++){
    const t=j*Math.PI*2/(suv?6:5)
    for(let d of [-1,1])Q(silver,point(.034,W+.018,t-.24),point(.034,W+.018,t+.24),point(R*.64,W+.014,t+d*.22+.065),point(R*.64,W+.014,t+d*.22-.065))
   }
   ring(.051,W+.022,.004,W+.023,'#909ba3',10)
  }
  const rt=rear+(suv||hatch?.29:.77),ft=hatch?.27:.38,front=1.05
  const cuts=[[rear,rt],[-.37,-.37],[-.254,-.254],[front,ft]]
  const bottom=u=>[u,sign*(W*.94+.002),waist(u)]
  const top=u=>[u,sign*W*.751,H-.055]
  for(let j=0;j<3;j++){
   let [l,m]=cuts[j],[r,n]=cuts[j+1]
   const f=(u,v,t)=>[u*(1-t)+v*t,sign*(W*(.94-.189*t)+.002),waist(u)*(1-t)+(H-.055)*t]
   const p=f(l,m,.52),q=f(r,n,.52)
   Q(j===1?black:'#23313d',bottom(l),bottom(r),q,p)
   Q(j===1?black:'#405365',p,q,top(n),top(m))
   Q(silver,bottom(l),bottom(r),[r,sign*W*.948,waist(r)-.019],[l,sign*W*.948,waist(l)-.019])
  }
  for(const [u,v] of [[rear,rt],[front,ft]]){
   Q(C(.9),bottom(u),[u,sign*.65,waist(u)+.025],[u,0,waist(u)+.047],[u,0,waist(u)+.064])
   Q(C(.9),bottom(u),[u,0,waist(u)+.064],[u,sign*(W*.94-.012),waist(u)+.018])
   const k=u===front?1:-1
   Q(C(.92),bottom(u),top(v),top(v+k*.086),bottom(u+k*.065))
   for(let j=0;j<6;j++){
    const edge=(t,b)=>[u+(v-u)*t,b*(W*(.94-.189*t)-.012),waist(u)*(1-t)+(H-.055)*t+(b===0?.063:.018)+.027*Math.sin(Math.PI*t)]
    Q(tone('#41576b',.67+j*.095),edge(j/6,sign),edge(j/6,0),edge((j+1)/6,0),edge((j+1)/6,sign))
   }
  }
  Q(C(.97),top(rt-.086),top(ft+.086),[ft+.086,sign*.5,H],[rt-.086,sign*.5,H])
  Q(C(1.03),[ft+.086,sign*.5,H],[rt-.086,sign*.5,H],[rt-.086,0,H+.012],[ft+.086,0,H+.012])
  if(suv)solid('#61666a',-.49,.56*sign,H+.004,1.65,.045,.038)
  for(let u of [-1.04,-.31,.98]){
   const lower=u<-.9?.646:.256
   solid(C(.46),u,sign*(W+.001),lower,.011,.009,waist(u)-lower-.104)
   if(u<0)solid(silver,u+.152,sign*(W+.012),waist(u)-.145,.175,.034,.032)
  }
  solid(black,.78,sign*.858,Y-.016,.14,.21,.05)
  solid(col,.753,sign*.99,Y+.014,.166,.195,.098)
  solid('#52616c',.665,sign*.99,Y+.021,.012,.172,.073)
 }
 for(let k of [-1,1]){
  const w=width(L),y=waist(L*k)
  solid(C(.78),k*(L-.078),0,.18,.155,2*w,y-.18)
  solid(black,k*L,0,.215,.024,1.38,.087)
  solid('#191e25',k*(L+.007),0,.355,.023,k>0?1.04:.65,k>0?.316:.189)
  if(k>0)for(let j=0;j<5;j++)solid('#505861',L+.024,0,.39+j*.055,.009,.99,.012)
  solid('#e7e7df',k*(L+.03),0,.406,.012,.448,.105)
  for(let d of [-1,1]){
   const c=k>0?'#a4b1b9':'#a21f28'
   solid(c,k*(L+.011),d*.573,y-.181,.023,.399,1.22e-1)
   solid(k>0?'#f2f6fa':'#ff4f37',k*(L+.028),d*.573,y-.098,.014,.388,.025)
   Q(c,[k*L,d*w,y-.18],[k*(L-.33),d*(W+.005),y-.121],[k*(L-.33),d*(W+.006),y-.059],[k*L,d*w,y-.059])
  }
 }
 surface=0
}
car(0,'#eeeae1','sedan');car(2,'#455f79','suv');car(4,'#777d80','hatch');car(6,'#f5f4ef','suv');car(7,'#a54138','sedan')

// Continuous paved aisle between the two rows.
group='landscape';surface=7
pad('#57595c',-.296,[-.2,-21.94],[14.45,-21.94],[15.17,-20.42],[-1.5,-20.42])
surface=0
