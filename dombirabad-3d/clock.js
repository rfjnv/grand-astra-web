const panel=$('clockPanel'),clock=$('minutes'),north=$('axis'),calendar=$('sunDate'),screenSun=$('sunCanvas'),ctxSun=screenSun.getContext('2d')
const localDate=new Date(Date.now()+5*3600000).toISOString().slice(0,10)
calendar.value=localDate
let solarTimer,previousView,skyFrame=0
const two=n=>String(n).padStart(2,'0'),hhmm=m=>two(Math.floor(Math.round(m)/60))+':'+two(Math.round(m)%60)
function paintSun(){
 const minute=+clock.value,axis=+north.value,date=calendar.value||localDate
 const sun=sunAt(date,minute,axis),noon=sunAt(date,720)
 const day=clamp01((sun.el+7)/15),gold=clamp01(1-Math.abs(sun.el-2)/12)
 const cols=(a,b,c)=>'rgb('+a.map((n,i)=>Math.round((n+(b[i]-n)*day)*(1-gold)+gold*c[i])).join(',')+')'
 document.body.style.background='linear-gradient(170deg,'+cols([9,19,39],[167,204,227],[94,119,160])+','+cols([44,57,77],[247,244,234],[255,211,157])+' 70%)'
 $('timeRead').textContent=hhmm(minute)
 $('solarInfo').innerHTML='Ташкент · '+(sun.el<-6?'Ночь':sun.el<0?'Сумерки':minute<noon.rise+70?'Утро':minute>noon.set-90?'Вечер':'День')+'<br>Высота '+Math.round(sun.el)+'° · '+['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'][Math.round(sun.az/45)%8]
 $('rise').textContent='↑ '+hhmm(noon.rise);$('setTime').textContent='↓ '+hhmm(noon.set)
 clock.style.setProperty('--track','linear-gradient(90deg,#203657,#db9161 '+noon.rise/14.4+'%,#ffda81 50%,#db9161 '+noon.set/14.4+'%,#203657)')
 $('axisBtn').textContent='Север '+axis+'°'
 const W=innerWidth,H=innerHeight,wide=H<=540&&W>H,top=W<=830&&!wide?H*.04+115:Math.max(H*.04+70,76)
 const d=Math.min(1.75,(solarTimer?800:1200)/Math.max(W,H)),w=Math.round(W*d),h=Math.round(H*d)
 const areaH=Math.max(100,(wide?H:panel.getBoundingClientRect().top)-top),areaW=wide?W-316:W
 const scale=Math.min(areaW/79,areaH/78)*zoom*d
 const cx=(W-areaW*.5+offsetX*W)*d,cy=(top+areaH*.5+H*offsetY)*d+17*scale*Math.cos(pitch)
 if(screenSun.width!==w||screenSun.height!==h){screenSun.width=w;screenSun.height=h;screenSun.style.width=W+'px';screenSun.style.height=H+'px'}
 ctxSun.putImageData(new ImageData(solarFrame(w,h,sun,cx,cy,scale),w,h),0,0)
 // Heading relative to the screen, with the current solar bearing.
 const x=w-38*d,y=top*d+31*d
 ctxSun.save();ctxSun.translate(x,y);ctxSun.scale(d,d)
 ctxSun.fillStyle='#ffffffde';ctxSun.beginPath();ctxSun.arc(0,0,29,0,7);ctxSun.fill()
 ctxSun.rotate(yaw+axis*rad);ctxSun.fillStyle='#254e44';ctxSun.beginPath();ctxSun.moveTo(0,-13);ctxSun.lineTo(5,8);ctxSun.lineTo(0,5);ctxSun.lineTo(-5,8);ctxSun.fill()
 ctxSun.font='bold 10px Arial';ctxSun.textAlign='center';ctxSun.fillText('С',0,-16)
 ctxSun.rotate(sun.az*rad);if(sun.y>0){ctxSun.fillStyle='#e88c24';ctxSun.beginPath();ctxSun.arc(0,-24,4,0,7);ctxSun.fill()}ctxSun.restore()
}
function redrawSky(){if(!skyFrame)skyFrame=requestAnimationFrame(()=>{skyFrame=0;if(solarActive)paintSun()})}
function pauseDay(){clearInterval(solarTimer);solarTimer=null;$('playDay').textContent='▶';$('playDay').setAttribute('aria-label','Проиграть сутки');redrawSky()}
$('solarBtn').onclick=()=>{
 stopSpin();previousView=[yaw,pitch,zoom,focusView,offsetX,offsetY,matchRender]
 mode(false);solarActive=true;panel.hidden=screenSun.hidden=false;document.body.classList.add('solar')
 focusView='';yaw=start;pitch=.65;zoom=1;offsetX=offsetY=0;$('solarTop').textContent='Сверху';draw()
}
$('leaveSun').onclick=()=>{
 pauseDay();solarActive=false;panel.hidden=screenSun.hidden=true;document.body.classList.remove('solar');document.body.style.background=''
 ;[yaw,pitch,zoom,focusView,offsetX,offsetY,matchRender]=previousView;cacheFrame=null;draw()
}
$('playDay').onclick=()=>{
 if(solarTimer)return pauseDay()
 $('playDay').textContent='Ⅱ';$('playDay').setAttribute('aria-label','Пауза')
 solarTimer=setInterval(()=>{if(!modal.open&&!document.hidden){clock.value=(+clock.value+6)%1440;redrawSky()}},105)
}
clock.oninput=()=>{pauseDay();redrawSky()}
calendar.onchange=north.oninput=redrawSky
$('solarTop').onclick=()=>{
 const overhead=pitch>1.54;pitch=overhead?.65:Math.PI/2;yaw=overhead?start:0;zoom=overhead?1:.65;offsetX=offsetY=0
 $('solarTop').textContent=overhead?'Сверху':'Фасад';redrawSky()
}
$('axisBtn').onclick=()=>{const p=$('axisPanel');p.hidden=!p.hidden;$('axisBtn').setAttribute('aria-expanded',!p.hidden);redrawSky()}
$('zeroNorth').onclick=()=>{north.value=0;redrawSky()}
