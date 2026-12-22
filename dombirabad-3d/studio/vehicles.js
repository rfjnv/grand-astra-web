// Detailed bodies share the parking centres and collision envelopes of the survey model.
export function vehicles(polygon,slots){
 const {sin,cos,PI,sqrt,abs,max,min}=Math
 const paints=['#e5e5df','#31516f','#767f85','#edece9','#a53229']
 for(const [index,[x,z,a,L,W]] of slots.entries()){
  const suv=W>.88,hatch=L<2,paint=paints[index]||'#768694'
  const R=suv?.354:.318,A=L*.61,H=suv?1.68:hatch?1.49:1.45
  const point=([u,v,h])=>[x+cos(a)*u-sin(a)*v,h-.288,z+sin(a)*u+cos(a)*v]
  const trim='#171b20',chrome='#bcc6ce',pane='#354655',red='#a31318',led='#fafaff'
  function face(c,...points){
   const key=c===pane?'autoGlass':c===paint?'cars':c===chrome?'alloy':c===led?'led':'trim'
   polygon(key,c,points.map(point))
  }
  function strip(c,p,q){
   for(let j=1;j<p.length;j++)face(c,p[j-1],p[j],q[j],q[j-1])
  }
  function box(c,u,v,y,l,w,h){
   const ring=t=>[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([i,j])=>[u+l*i/2,v+w*j/2,y+t])
   strip(c,ring(0),ring(h));face(c,...ring(h).slice(0,4));face(c,...ring(0).slice(0,4))
  }
  const width=u=>W-.046*(u/L)**2-.124*max(0,(abs(u)-L+.32)/.32)**2
  const belt=u=>(suv?1.016:.936)-.046*u-.10*max(0,u-1.23)**2-.05*max(0,-u-1.58)**2
  const arch=u=>R+sqrt(max(0,(R+.064)**2-(abs(u)-A)**2))
  const rear=suv||hatch?-L+.13:-1.69,roofRear=suv||hatch?rear+.31:-.91
  const front=1.14,roofFront=suv?.46:.32
  const stations=Array.from({length:65},(_,i)=>L*(i/32-1))
  for(const b of [-A,A])for(let j=0;j<=24;j++)stations.push(b+(R+.064)*cos(PI*j/24))
  stations.sort((a,b)=>a-b)
  box(trim,0,0,.17,L*1.91,W*1.56,.22)
  for(const s of [-1,1]){
   const profile=u=>{
    const w=width(u),y=belt(u),lo=abs(abs(u)-A)<=R+.064?arch(u):.176
    return [[w-.05,lo],[w-.018,lo+.02],[w-.009,max(lo+.025,y-.21)],[w,y-.09],[w-.008,y-.05],[w-.036,y-.016],[w-.088,y],[w*.72,y+.017],[0,y+.038]].map(([v,h])=>[u,v*s,h])
   }
   let last=profile(-L)
   for(const u of stations.slice(1)){
    const next=profile(u);strip(paint,last,next);last=next
   }
   for(const b of [-A,A]){
    const wheel=(r,v,t)=>[b+r*cos(t),s*(width(b)+v),R+r*sin(t)]
    function ring(c,r,v,d,w,n=32,span=2*PI){
     for(let k=0;k<n;k++){
      const t=k*span/n,q=(k+1)*span/n
      face(c,wheel(r,v,t),wheel(r,v,q),wheel(d,w,q),wheel(d,w,t))
     }
    }
    ring(trim,R+.064,-.22,R+.064,-.006,24,PI)
    ring(trim,R+.064,-.006,R*.96,-.04,24,PI)
    ring(suv?trim:paint,R+.064,-.006,R+.038,.004,24,PI)
    ring(trim,R,-.216,R,-.036)
    ring('#292b2f',R,-.036,R*.93,.002)
    ring('#22252a',R*.93,.002,R*.72,.006)
    ring(chrome,R*.72,.006,R*.675,.006)
    ring(trim,R*.675,-.005,.001,-.005)
    ring('#41464b',R*.53,0,.001,0)
    for(let j=0;j<10;j++){
     const t=j*PI/5
     face(chrome,wheel(.045,.023,t-.3),wheel(.045,.023,t+.3),wheel(R*.69,.01,t+.17),wheel(R*.69,.01,t+.014))
    }
    ring(chrome,.056,.023,.001,.023,16)
    ring(trim,.032,.024,.001,.024,16)
   }
   const glass=(k,t)=>{
    const u=rear+(front-rear)*k,v=roofRear+(roofFront-roofRear)*k
    return [u+(v-u)*t,s*((width(u)-.078)*(1-t)+W*.78*t+.028*sin(t*PI)),belt(u)*(1-t)+(H-.063+.039*sin(PI*k))*t]
   }
   const split=(-.28-rear)/(front-rear)
   const cuts=[0,.061,split-.021,split+.021,.965,1]
   for(let j=1;j<cuts.length;j++){
    const l=cuts[j-1],r=cuts[j]
    for(let k=0;k<8;k++){
     const t=k/8,q=(k+1)/8
     face(j===1||j===5?paint:j===3?trim:pane,glass(l,t),glass(r,t),glass(r,q),glass(l,q))
    }
    face(chrome,glass(l,0),glass(r,0),glass(r,0).map((v,i)=>v+[0,.009*s,-.019][i]),glass(l,0).map((v,i)=>v+[0,.009*s,-.019][i]))
   }
   for(const k of [0,1]){
    const windshield=(t,f)=>{
     const [u,v,y]=glass(k,t)
     return [u+(k?1:-1)*(.048*sin(PI*t))*(1-f*f),v*f,y+(.045+.019*t)*(1-f*f)]
    }
    for(let j=0;j<10;j++)for(let i=0;i<6;i++){
     const t=j/10,q=t+.1,l=i/6,r=(i+1)/6
     face(j===9?paint:pane,windshield(t,l),windshield(t,r),windshield(q,r),windshield(q,l))
    }
   }
   const roof=k=>{
    const [u,v,y]=glass(k,1)
    return [[u,v,y],[u,v*.95,y+.034],[u,v*.83,y+.053],[u,0,y+.064]]
   }
   for(let j=0;j<12;j++)strip(paint,roof(j/12),roof((j+1)/12))
   if(suv)box('#555c61',-.5,s*.58,H+.039,1.58,.045,.038)
   box(trim,0,s*(W-.035),.162,2*(A-R-.065),.071,.049)
   for(const u of [-.98,-.28,.88]){
    const low=abs(u)>.8?arch(u):.23
    box(trim,u,s*width(u),low,.009,.009,max(.01,belt(u)-low-.079))
    if(u<0)box(chrome,u+.13,s*width(u+.13),belt(u)-.137,.163,.035,.029)
   }
   box(trim,.81,s*W,belt(.81),.094,.21,.043)
   box(paint,.78,s*(W+.12),belt(.81)+.025,.131,.19,.091)
   box(pane,.709,s*(W+.12),belt(.81)+.035,.013,.164,.069)
  }
  for(const k of [-1,1]){
   const u=k*L,w=width(u),y=belt(u)
   box(paint,u-k*.067,0,.178,.135,2*w-.054,y-.18)
   box(trim,u,0,.235,.028,w*1.76,.088)
   box(trim,u,0,.368,.031,k>0?.877:.56,k>0?.297:.168)
   if(k>0)for(let j=0;j<6;j++)box('#687178',u+.019,0,.389+j*.046,.01,.851,.009)
   box('#dfdfda',u+k*.035,0,.41,.015,.455,.106)
   for(const s of [-1,1]){
    const lens=k>0?'#77838d':red
    box(lens,u+k*.011,s*(w-.155),y-.147,.027,.316,.107)
    box(k>0?led:'#ff3825',u+k*.028,s*(w-.155),y-.077,.013,.309,.018)
    for(let j=0;j<6;j++){
     const edge=(t,h)=>[u-k*t,s*(width(u-k*t)+.006),y-.132+t*.146+h]
     const t=j*.059,q=t+.059
     face(lens,edge(t,0),edge(q,0),edge(q,.091-q*.15),edge(t,.091-t*.15))
    }
   }
  }
 }
}
