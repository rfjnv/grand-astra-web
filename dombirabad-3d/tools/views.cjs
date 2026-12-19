const fs=require('fs'),{execFileSync}=require('child_process')
eval(['geometry','mesh','render','uv','walk'].map(n=>fs.readFileSync(''+n+'.js','utf8')).join('\n')+`
baked=fs.readFileSync('/tmp/8v-rgba.bin')
for(let [file,a,t,scale,key] of [['site.jpg',0,Math.PI/2,1],['overview.jpg',2.55,.32,1],['side.jpg',2.93,.05,1.1,'sideView'],['front.jpg',azimuth,.09,1.02],['door.jpg',azimuth,.04,1.15,'doorView'],['sunset.webp',2.45,.1,1.02]]){
 focusView=key||'';yaw=a;pitch=t
 const w=2000,h=1500
 let project=camera(w,h,a,t,scale,true)
 const rgba=raster(w,h,project)
 for(let i=0;i<rgba.length;i+=4)if(!rgba[i+3]){
  const y=i/4/w/h
  rgba[i]=185+65*y;rgba[i+1]=212+33*y;rgba[i+2]=229+5*y;rgba[i+3]=255
 }
 execFileSync('convert',['-size',w+'x'+h,'-depth','8','rgba:-','-resize',file==='sunset.webp'?'1800':'1100','-quality','93',''+file],{input:Buffer.from(rgba)})
}
`)
