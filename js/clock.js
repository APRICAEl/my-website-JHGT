;(()=>{
const gestureControls=new URLSearchParams(location.search).get('controls')==='gesture'
const face=$('face'),range=$('clockrange'),play=$('playtime'),panel=$('clockinfo')
const names=['特快列车','第五次大提速','第六次大提速','既有线动车组','京沪高铁开通','复兴号达速','智能复兴号','一站直达 · 计划']
const yrs=['1980年代','2004','2007','2011前','2011','2017','2021','2026']
const palette=['#92999f','#c3c8d0','#fafafa','#ffa519'],gold='#ffa519',q=ctx
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const fmt=t=>Math.floor(t/60)+'小时'+Math.floor(t%60)+'分钟'
const clockText=t=>Math.floor(t/60)+'<em>小时</em>'+Math.floor(t%60)+'<em>分钟</em>'
let ids=[0,2,4,6],featured=6,elapsed=reduced?258:0,moving=!reduced,prior=0,raf=0,dragAngle=null,leaving=false
const limit=()=>milestones[ids[0]].mins,first=()=>milestones[ids[3]].mins
function active(on){
 if(!on)window.journeyAudio?.run?.(false)
 moving=on;play.dataset.playing=String(on);play.setAttribute('aria-label',on?'暂停':'继续播放')
}
const board=$('travelRows')
function compareTime(id){
 updateEfficiency(id,elapsed)
 for(const b of board.children)b.setAttribute('aria-pressed',String(+b.dataset.id===id))
}
function buildTimes(){
 board.replaceChildren(...ids.map((id,j)=>{
  const b=document.createElement('button')
  b.type='button';b.dataset.id=id
  b.style.setProperty('--tone',palette[j])
  b.setAttribute('aria-pressed',String(id===featured))
  b.innerHTML='<span><strong>'+yrs[id]+'</strong><span class="service">'+names[id]+'</span></span><b>'+clockText(milestones[id].mins)+'</b>'
  b.onclick=()=>{active(false);featured=id;compareTime(id);render()}
  return b
 }))
}
function selectEra(i){
 updateEfficiency(i,elapsed)
 featured=i
 if(!ids.includes(i)){
 const nearest=ids.reduce((a,b)=>Math.abs(a-i)<Math.abs(b-i)?a:b)
 ids[ids.indexOf(nearest)]=i;ids.sort((a,b)=>a-b)
 }
 const m=milestones[i]
 $('feat').innerHTML=i?yrs[i]+(i===7?' 计划':'')+' · 比 1980 年代节省<b>'+Math.floor(m.saved/60)+' 小时 '+m.saved%60+' 分钟</b>':'1980 年代 · 全程基准用时<b>14 小时 59 分钟</b>'
 buildTimes()
 Array.from($('historylist').children).forEach((el,j)=>{el.classList.toggle('chosen',ids.includes(j));el.children[1].textContent=names[j]})
 slider.dispatchEvent(new CustomEvent('ridershipyear',{detail:[1980,2004,2007,2010,2011,2017,2021,2026][i]}))
}
milestones.forEach((m,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<span>'+yrs[i]+'</span><span>'+names[i]+'</span><b>'+fmt(m.mins)+'</b>'
 b.onclick=()=>{selectEra(i);panel.close();active(false);setTime(m.mins,false)}
 $('historylist').append(b)
})
let lens
function depth(r,p){return lens.scale(-r*cos(T*p))}
function polar(r,p){
 const [x,y]=lens.project(r*sin(T*p),-r*cos(T*p))
 return [x,y/lens.pitch]
}
function line(a,b,color,width=1){
 q.strokeStyle=color;q.lineWidth=width;q.beginPath();q.moveTo(...a);q.lineTo(...b);q.stroke()
}
function arc(r,a,b,col,width){
 const steps=Math.max(1,Math.ceil((b-a)*240))
 q.save();q.scale(1,1/lens.pitch);q.beginPath()
 for(let i=0;i<=steps;i++){
  const theta=T*(a+(b-a)*i/steps)
  q.lineTo(...lens.project(r*sin(theta),-r*cos(theta)))
 }
 q.strokeStyle=col;q.lineWidth=width;q.stroke();q.restore()
}
function dot(x,y,r,color){q.fillStyle=color;q.beginPath();q.arc(x,y,r,0,T);q.fill()}
const plate=document.createElement('canvas')
function base(reveal=1){
 const scale=face.clientWidth/1000
 const pitch=parseFloat(getComputedStyle(face).getPropertyValue('--squash'))
 const edge=1/(scale*pitch)
 const slim=face.clientWidth<720
 // Screen-space hairlines stay equally fine around a foreshortened ellipse.
 const ramp=x=>Math.max(0,Math.min(1,x))
 const ease=x=>1-(1-ramp(x))**3
 const axle=polar(0,0)
 const expansion=.16+.84*ease(reveal/.76)
 q.save()
 q.translate(...axle)
 q.scale(expansion,expansion)
 q.translate(-axle[0],-axle[1])
 const rings=[[130,.65,1.05],[230,.55,1.05],[285,.55,1.05],[340,.55,1.05],[395,.55,1.05],[454,.76,1.2],[498,.44,.9]]
 rings.forEach(([r,alpha,width],i)=>{
  const progress=ease((reveal-.065*i)/.24)
  if(!progress)return
  q.save()
  q.translate(...axle)
  const grow=.68+.32*progress
  q.scale(grow,grow)
  q.translate(-axle[0],-axle[1])
  arc(r,0,1,'rgba(189,206,248,'+(alpha*progress)+')',width/scale)
  q.restore()
 })
 function ray(a,b,p,col,width){
  const u=polar(a,p),v=polar(b,p),x=u[0]-v[0],y=u[1]-v[1]
  line(u,v,col,edge*width*Math.hypot(x,y*pitch)/Math.hypot(x,y)*(a?depth(a,p):1))
 }
 for(let i=0;i<24;i++){
  const progress=ease((reveal-.65-.007*i)/.16)
  if(!progress)continue
  const index=(i+18)%24
  q.globalAlpha=progress
  ray(0,707*progress,index/24,index%2?'#91aaf040':'#b3c7ff70',.7)
  if(index%2&&707*progress>=454)dot(...polar(454,index/24),1.2,'#ffffffbb')
 }
 const marks=ease((reveal-.79)/.21)
 if(!marks){q.restore();return}
 q.globalAlpha=marks
 for(let i=0;i<240;i++){
  const major=i%20===0,mid=i%4===0
  ray(454,major?440:mid?447:450,i/240,major?'#f6f6ed':mid?'#d1d8dea8':'#bdc3cb85',major?2.45:mid?1.55:1.05)
 }
 for(let i=1;i<=12;i++){
  q.save();q.translate(...polar(426,i/12));const z=depth(426,i/12);q.scale(z,z/pitch)
  q.font='500 '+(slim?10:12)/scale+'px monospace';q.textAlign='center';q.textBaseline='middle'
  q.fillStyle='#f2f3f4';q.shadowColor='#000';q.shadowBlur=4;q.fillText(String(i).padStart(2,'0'),0,0);q.restore()
 }
 ray(195,400,0,'#ffc770b0',.9)
 q.restore()
}
// Count both driving ends on EMUs and the locomotive on conventional trains.
const carsPerTrain=4
let fleet
try{
 fleet=window.mountFleet({face,carsPerTrain,labels:yrs,times:milestones,fmt,pause:()=>active(false),current:()=>featured})
}catch(error){$('stockOpen').hidden=true;console.warn('3D unavailable',error)}
function vehicle(r,p,col){
 const len=1/(T*r)
 q.save()
 for(let i=0;i<carsPerTrain-1;i++){
 let a=p-(27+i*21)*len
 arc(r,a-18*len,a,col,10*depth(r,a))
 q.shadowBlur=0
 arc(r,a-15*len,a-3*len,'#20252a',3*depth(r,a))
 }
 const [x,y]=polar(r,p),[u,v]=polar(r,p-.002),z=depth(r,p)
 q.translate(x,y);q.scale(z,z/lens.pitch);q.rotate(Math.atan2((y-v)*lens.pitch,x-u))
 q.fillStyle=col;q.beginPath();q.moveTo(-24,-7);q.lineTo(-15,-7)
 q.quadraticCurveTo(0,-5,3,0);q.quadraticCurveTo(0,6,-15,7);q.lineTo(-24,7);q.fill()
 q.fillStyle='#1a1f24';q.beginPath();q.moveTo(-14,-4);q.lineTo(-7,-2.5);q.lineTo(-5,0);q.lineTo(-7,2.5);q.lineTo(-14,4);q.fill()
 q.restore()
}
function drawHand(turn){
 const unit=1000/face.clientWidth
 const project=(r,t)=>lens.project(r*sin(T*t),-r*cos(T*t))
 const hub=project(0,turn),tip=project(454,turn)
 q.save()
 q.scale(1,1/lens.pitch)
 // Paint the soft halo beneath the crisp white needle.
 line(hub,tip,'#eff7ff12',9*unit)
 line(hub,tip,'#eff7ff35',4*unit)
 line(hub,tip,'#ffffff',1.65*unit)
 const halfSweep=.036
 const start=project(454,turn-halfSweep),end=project(454,turn+halfSweep)
 const sweep=q.createLinearGradient(...start,...end)
 sweep.addColorStop(0,'#ffffff00')
 sweep.addColorStop(.5,'#ffffffde')
 sweep.addColorStop(1,'#ffffff00')
 q.beginPath()
 q.moveTo(...start)
 for(let i=1;i<=32;i++)q.lineTo(...project(454,turn+halfSweep*(i/16-1)))
 q.strokeStyle=sweep
 q.globalAlpha=.18
 q.lineWidth=6*unit
 q.stroke()
 q.globalAlpha=1
 q.lineWidth=1.65*unit
 q.stroke()
 q.restore()
}
let dialReveal=1
function render(){
 const pitch=parseFloat(getComputedStyle(face).getPropertyValue('--squash'))
 const n=Math.min(3200,Math.round(face.clientWidth*(gestureControls?1:Math.min(2,Math.max(1.5,devicePixelRatio)))))
 if(!n)return
 const h=Math.round(n*pitch)
 if(!lens||lens.pitch!==pitch||D.width!==n||plate.width!==n||plate.height!==h){
  lens=window.dialLens(pitch)
  A.style.setProperty('--axle',lens.offset*face.clientWidth/1000+'px')
  A.style.setProperty('--hub-shift',lens.offset/pitch/10+'%')
  D.width=plate.width=n;D.height=plate.height=h
  q.setTransform(n/1000,0,0,h/1000,n/2,h/2);base();plate.getContext('2d').drawImage(D,0,0)
 }
 q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,n,h)
 if(dialReveal===1)q.drawImage(plate,0,0)
 q.setTransform(n/1000,0,0,h/1000,n/2,h/2)
 if(dialReveal<1){base(dialReveal);return}
 drawHand(elapsed/720)
 ids.forEach((id,j)=>{
 const r=395-j*55,p=Math.min(1,elapsed/milestones[id].mins),col=palette[j]
 const row=$('historylist').children[id]
 row.style.setProperty('--done',p*100+'%')
 const label=names[id]+(p===1?' · 已到达':'')
 const entry=board.children[j]
 entry.style.setProperty('--done',p*100+'%')
 if(entry.firstElementChild.lastElementChild.textContent!==label)entry.firstElementChild.lastElementChild.textContent=label
 if(row.children[1].textContent!==label)row.children[1].textContent=label
 arc(r,0,p,col,(id===featured?1.8:1.2)*1000/face.clientWidth)
 // Keep the year clear of the entire consist, including across the twelve o’clock seam.
 const span=fleet?fleet.trainSpan(r):(27+(carsPerTrain-1)*21)/r
 const pastLabel=(p+.05)%1
 if(pastLabel>span/T+.02&&pastLabel<.98){
 const [x,y]=polar(r,.95)
 q.save();q.translate(x,y);q.scale(.82,.82/pitch);q.fillStyle='#0c0e10';q.fillRect(-19,-6,38,12)
 q.textAlign='center';q.textBaseline='middle';q.font='500 13px Arial';q.scale(.88,.85);q.fillStyle=col
 q.fillText(yrs[id].slice(0,4),0,1);q.restore()
 }
 if(!fleet)vehicle(r,p,col)
 })
 fleet?.draw(ids.map(id=>[id,Math.min(1,elapsed/milestones[id].mins)]))
}
function setTime(v,follow=true){
 elapsed=Math.max(0,Math.min(899,v))
 if(follow){
  // Follow the next train to arrive, including when scrubbing backwards.
  const next=ids.slice().reverse().find(i=>milestones[i].mins>=elapsed)??ids[0]
  if(next!==featured){featured=next;compareTime(next)}
 }
 updateEfficiency(featured,elapsed)
 if($('elapsed').textContent!==fmt(elapsed))$('elapsed').innerHTML=clockText(elapsed)
 range.value=elapsed;range.style.setProperty('--progress',elapsed/899*100+'%')
 range.setAttribute('aria-valuetext',fmt(elapsed));render()
}
function loop(now){
 if(!intro||leaving)return
 if(gestureControls&&prior&&now-prior<31){raf=requestAnimationFrame(loop);return}
 const dt=prior?Math.min(100,now-prior):0;prior=now
 if(moving){
 window.journeyAudio?.run?.(true)
 let next=elapsed+dt*(elapsed<first()?.029:.047)
 if(next>=limit()){next=limit();active(false)}
 setTime(next)
 }
 raf=requestAnimationFrame(loop)
}
play.onclick=()=>{if(elapsed>=limit())setTime(0);active(!moving)}
$('rewind').onclick=()=>{setTime(0);active(true)}
function scrub(v,initial=false){
 if(initial||Math.floor(v/5)!==Math.floor(elapsed/5))window.journeyAudio?.play('tick')
 setTime(v)
}
range.oninput=()=>{active(false);scrub(+range.value,true)}
function angle(e){
 const b=D.getBoundingClientRect()
 return (Math.atan2(e.clientX-b.left-b.width/2,(b.top+b.height/2-e.clientY+lens.offset*b.height/(1000*lens.pitch))*b.width*lens.pitch/(b.height*lens.tilt))/T+1)%1
}
let pendingCar=null
D.addEventListener('jinghu:gesture-click',event=>{
 const point=event.detail
 const car=fleet?.pick(point)
 active(false)
 if(car!=null){window.journeyAudio?.play('tap');fleet.open(car);return}
 const raw=angle(point)*720
 scrub(raw+720<=899&&elapsed>raw+360?raw+720:raw,true)
})
D.onpointerdown=e=>{
 const car=fleet?.pick(e)
 if(car!=null){active(false);if(e.isTrusted)D.setPointerCapture(e.pointerId);pendingCar={car,x:e.clientX,y:e.clientY};return}
 active(false);if(e.isTrusted)D.setPointerCapture(e.pointerId);dragAngle=angle(e)
 const raw=dragAngle*720
 scrub(raw+720<=899&&elapsed>raw+360?raw+720:raw,true)
}
D.onpointermove=e=>{
 if(pendingCar){
  if(Math.hypot(e.clientX-pendingCar.x,e.clientY-pendingCar.y)<6)return
  dragAngle=angle({clientX:pendingCar.x,clientY:pendingCar.y});pendingCar=null
 }
 if(fleet)D.style.cursor=fleet.pick(e)==null?'grab':'pointer'

 if(dragAngle===null)return
 const a=angle(e);scrub(elapsed+720*((a-dragAngle+1.5)%1-.5));dragAngle=a
}
D.onlostpointercapture=D.onpointercancel=()=>{pendingCar=null;dragAngle=null}
D.onpointerup=()=>{if(pendingCar){window.journeyAudio?.play('tap');fleet.open(pendingCar.car)}pendingCar=null;dragAngle=null}
$('records').onclick=()=>{active(false);panel.showModal()}
$('how').onclick=()=>{active(false);$('guide').showModal()}
$('dismiss').onclick=()=>$('guide').close()
$('exitInfo').onclick=()=>panel.close()
$('toCity').onclick=()=>{
 if(leaving)return
 leaving=true;active(false);A.inert=true
 const action=$('toCity')
 action.setAttribute('aria-busy','true')
 action.firstElementChild.textContent='正在进入…'
 requestAnimationFrame(()=>enterCity(0,true))
}

// The beacon follows the same projected station as the map throughout the pullback.
function projectTracks(prepare=false){
 const terrain=A.querySelector('.terrain'), shaft=A.querySelector('.shaft')

 terrain.style.transform=''
 const size=terrain.getBoundingClientRect()
 const origin=shaft.getBoundingClientRect().bottom
 const shift=Math.min(-size.height*.37,innerHeight*.49-origin)
 const zoom=Math.min(1.66,innerWidth*1.28/size.width,innerHeight*.79/size.height)
 const move={delay:540,duration:1230,easing:'cubic-bezier(.48,0,.14,1)',fill:'backwards'}
 const place='translate(var(--anchorX,-50%),var(--anchorY,-50%))'
 const initial=place+' translateY('+shift+'px) scale('+zoom+')'
 if(prepare){
  terrain.style.transform=initial
  dialReveal=0
  A.classList.add('primed')
  return
 }
 A.classList.remove('primed')
 terrain.animate([{transform:initial},{transform:place+' translateY(0px) scale(1)'}],move)
 shaft.animate([{translate:'0 '+shift+'px'},{translate:'0 0px'}],move)
 shaft.animate([{opacity:0},{opacity:1}],{delay:340,duration:250,fill:'backwards'})
 shaft.querySelector('b').animate([{transform:'scaleY(0)'},{transform:'scaleY(1)'}],{delay:920,duration:660,fill:'backwards',easing:'ease-out'})
 dialReveal=0
 const started=performance.now()
 $('ridges').animate([{opacity:0},{opacity:1}],{
  delay:350,duration:2200,fill:'backwards',easing:'ease-out'
 })
 function drawProjection(now){
  dialReveal=Math.max(0,Math.min(1,(now-started-980)/1460))
  render()
  if(dialReveal<1)requestAnimationFrame(drawProjection)
 }
 render()
 requestAnimationFrame(drawProjection)
 const fleetCanvas=$('rollingStock')
 fleetCanvas?.animate([{opacity:0},{opacity:1}],{delay:2600,duration:500,fill:'backwards'})
 const reveal=A.querySelectorAll('.mast,.console,.hub,#journeyTimes,#efficiency')
 for(const item of reveal)item.animate([{opacity:0},{opacity:1}],{delay:2660,duration:640,fill:'backwards'})
 A.classList.add('projecting')
 setTimeout(()=>{
  A.classList.remove('projecting');A.inert=false;prior=0;raf=requestAnimationFrame(loop)
 },3300)
}
window.addEventListener('pagehide',()=>window.journeyAudio?.run?.(false))
window.startDial=()=>{
 cancelAnimationFrame(raf);leaving=false;A.inert=false;A.hidden=false;A.classList.remove('folding')
 prior=0;selectEra(featured);active(moving);setTime(elapsed,false);raf=requestAnimationFrame(loop)
}
if(parent!==window&&parent.renderDialRelief){
 const [x,y]=parent.renderDialRelief($('land'),$('strata'))
 const surface=$('land').parentElement
 window.lightRelief($('land'),reduced)
 surface.style.setProperty('--anchorX',(-x/12)+'%')
 surface.style.setProperty('--anchorY',(-y/6.3)+'%')
}
window.startDial()
if(!reduced){
 cancelAnimationFrame(raf);A.inert=true
 if(parent!==window && parent.stageDial){
  const prepare=()=>projectTracks(true)
  prepare()
  window.addEventListener('resize',prepare)
  parent.stageDial(window,()=>{
   window.removeEventListener('resize',prepare)
   projectTracks()
  })
 }else projectTracks()
}else if(parent!==window && parent.stageDial)parent.stageDial(window,()=>{})

new ResizeObserver(()=>{if(intro&&$('historylist').children.length)render()}).observe(face)
})()
