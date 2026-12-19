// Coordinates in metres. +X to the right on sheet 2, +Z down, +Y up.
const {footprint:F,levels,portals,parapet:H}=survey
const faces=[];let surface=0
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
     const u=a===outerL?b:a
     face(joint,P(u,y,edge),P(u,y+.024,edge),P(u,y+.024,back),P(u,y,back))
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
   rect(l,r,floor,lintel,back,'#151617')
   const A=l+.14,B=r-.14
   if(gate){
    block(A,B,2.22,3.76,back+.01,-.24,'#302b29','#181616')
    for(let i=0;i<9;i++){
     let y=-.245+i*.273
     block(A+.055,B-.055,y,y+.263,back+.01,-.30,i%2?'#272423':'#282524','#141313','#45403c')
     rect(A+.055,B-.055,y,y+.013,-.295,'#171616')
    }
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
  const windows=side?[.4,3,6.9,10.9,16.9,20.9,23,26.5,30,33,38.25,41,44]:i===6?[14.7,17.3,19.9,22.5,25.1,27.7,29.3]:[]
  for(let [j,l] of windows.entries()){
   const r=l+1.5
   rect(l,r,.48,37.91,.023,'#f3d9c0')
   for(let f=0;f<7;f++)glass(l+.03,r-.03,levels[f]+.85,levels[f]+3.74,.045,j+f,false)
   block(l-.13,l,0,H,.01,.14,wall)
   block(r,r+.12,0,H,.01,.14,wall)
  }
  const exits=side?[[16.75,18.4],[20.7,22.35],[41.15,42.72]]:i===6?[[6.8,9]]:[]
  for(const [l,r] of exits){
   block(l-.18,r+.18,0,3.5,.16,.22,metal)
   glass(l,r,.02,3.33,.24,0)
   for(let j=0;j<3;j++)block(l-.35,r+.35,-.32,-.1*j,0,1+j*.26,'#b6b0a8')
  }
  const balconies=side?survey.balconies:i===6?[[6.35,9.15]]:[]
  group='balconies'+i
  for(const [l,r] of balconies)for(let f=1;f<=6;f++){
   let y=levels[f]
   const step=(r-l)/3
   rect(l,r,y,y+5.02,.15,'#ebd2bd')
   for(let j=0;j<3;j++){
    const a=l+j*step
    rect(a,a+step,y,y+3.64,.17,'#242426')
    surface=1;rect(a+.05,a+step-.05,y+.05,y+3.49,.18,['#92989c','#a8abae','#8f969a'][j])
    surface=0;rect(a+.05,a+step-.05,y+3.32,y+3.49,.19,'#78797a')
    surface=3;rect(a+.03,a+step-.03,y,y+1.44,1.19,['#bac9cc','#d0dcdd','#c4d2d5'][j])
   }
   surface=0;rect(l,r,y-1.03,y-.26,.16,'#e7cbb3')
   block(l,r,y-.26,y,0,1.2,'#f7e0ca','#91887b')
   for(let u of [l,r-.05])block(u,u+.05,y,y+1.45,.06,1.2,'#c0c7c6','#a3aead')
   rect(l,r,y,y+1.44,1.18,'#97a4a8')
   for(let j=0;j<=3;j++)rect(l+(r-l)*j/3-.022,l+(r-l)*j/3+.022,y,y+1.44,1.2,'#e9eeea')
   block(l,r,y+1.42,y+1.46,1.15,1.22,'#f4f3ed')
  }
 }
}
for(let i=0;i<7;i++)facade(i)
group='roof'
for(let tri of [[0,1,3],[1,2,3],[0,3,4],[0,4,6],[4,5,6]])flat('#d9d6cc',37.1,...tri)
group='site'
function land(c,...pts){face(c,...pts.map(([x,z])=>[x,-.33,z]))}
land('#d8d4c8',[-33,-27],[11.6,-27],[28.8,1.55],[-33,3.5])
land('#d8d4c8',[-33,3.5],[-11.8,2.7],[-11.8,17.45],[-33,17.45])
const strip=(c,y,x,X,z,Z)=>face(c,[x,y,z],[X,y,z],[X,y,Z],[x,y,Z])
strip('#a4ae91',-.31,-32,-28.6,-24,5)
strip('#abb394',-.31,-28.6,0,-26,-23.3)
strip('#aab595',-.31,-27,-14,-19.9,-17.1)
strip('#abaea3',-.32,-28,12,-23,-20)
const street=edges[1].P
function road(c,l,r,d,n,y){face(c,street(l,y,d),street(r,y,d),street(r,y,n),street(l,y,n))}
road('#d2cfc6',-12.5,21,0,1.8,-.325)
road('#535257',-12.5,21,1.8,7.1,-.324)
for(let j=-12;j<20;j+=3.6)road('#eeede7',j,j+1.55,4.4,4.5,-.315)
// Indicative context outside the building. Deterministic positions.
group='landscape'
function box(x,y,z,w,h,d,top,light,shade){
 strip(top,y+h,x,x+w,z,z+d)
 for(let a of [x,x+w])face(shade,[a,y,z],[a,y,z+d],[a,y+h,z+d],[a,y+h,z])
 for(let b of [z,z+d])face(light,[x,y,b],[x+w,y,b],[x+w,y+h,b],[x,y+h,b])
}
strip('#d9d6ca',-.39,-36,32,-29,21)
strip('#c3c7af',-.38,-35,30,17.6,20.5)
strip('#b7be9c',-.37,-35,-32,-28,18)
strip('#b3bc9c',-.36,-10,25,4,13)
for(let z=3;z<17;z+=1.4)strip('#c9c6ba',-.355,-11,27,z,z+.032)
for(let x=-10;x<28;x+=1.4)strip('#c9c6ba',-.355,x,x+.033,3,17)
for(let x=-4;x<11;x+=2.7)strip('#f8f4e5',-.295,x,x+.07,-26.8,-23.1)
for(let n of [1.82,7])road('#eeeae0',-14,23,n,n+.12,-.29)
road('#999d98',-15,24,1.8,7.15,-.335)
road('#d2ccbd',-15,24,7.15,9,-.34)
for(let n=2;n<7;n+=.8)road('#efebe1',-11,-8,n,n+.44,-.28)
for(let i=0;i<7;i++){
 const {P,L}=edges[i]
 if(i!==1)face('#aca99e',P(0,-.278),P(L,-.278),P(L,-.278,.54),P(0,-.278,.54))
}
let randSeed=512
function random(){randSeed=randSeed*16807%2147483647;return randSeed/2147483647}
function tree(x,z,h){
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
for(const [x,z] of [[6,-26],[-30,-19],[-31,-10],[-31,2],[-32,13],[-22,-25],[-14,-25],[-7,-25],[-24,-18],[-17,-18],[-8,9],[1,9],[10,9],[21,9],[26,12],[-6,19],[18,19],[-26,19]])tree(x,z,5.2+random()*3.7)
for(const [x,z] of [[-28,-17],[-12,-26],[-8,6],[5,12],[13,5]])box(x,-.27,z,6,.83,.68,'#94a077','#788960','#637451')
for(const [x,z] of [[-27,-22],[4,-21],[13,14],[-32,9]]){
 box(x,-.3,z,.09,4.1,.09,'#373e3c','#505957','#39413f')
 box(x-.38,3.8,z-.14,.84,.12,.32,'#656d69','#39413f','#414843')
}
