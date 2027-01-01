const button=document.createElement('button'),dot=document.createElement('div'),video=document.createElement('video')
button.style.cssText='position:fixed;bottom:12px;left:12px;z-index:2147483647;background:#091525ed;color:#bef5ff;border:1px solid #72d5f880;border-radius:20px;padding:8px 14px;font:13px sans-serif;cursor:pointer;pointer-events:auto'
button.textContent='开启手势'
dot.style.cssText='position:fixed;z-index:2147483647;pointer-events:none;border:2px solid #8ffaff;border-radius:50%;width:24px;height:24px;transform:translate(-50%,-50%);box-shadow:0 0 14px #40daff;display:none'
document.body.append(button,dot)
dot.style.cssText+=';margin:0;padding:0;inset:auto;overflow:visible'
if(dot.showPopover)dot.popover='manual'
function layer(){
 const host=[...document.querySelectorAll('dialog[open]')].at(-1)||document.body
 if(button.parentNode!==host)host.append(button)
 if(dot.parentNode!==host)host.append(dot)
 if(dot.showPopover&&!dot.matches(':popover-open'))dot.showPopover()
}
new MutationObserver(layer).observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']})
layer()
document.addEventListener?.('load',e=>{
 if(active&&e.target.matches?.('#dialWindow iframe'))assist(e.target.contentDocument)
},true)
function scrollBox(el){
 for(let a=el;a;a=a.parentElement){
  if(a.scrollHeight>a.clientHeight+2&&/auto|scroll/.test(getComputedStyle(a).overflowY))return a
 }
}
video.muted=video.playsInline=true
let stream,tracker,active=false,seq=0,last=-1,point,held,lost=0,ready=false
const clamp=x=>Math.min(1,Math.max(0,x))
function locate(x,y){
 let doc=document,el=doc.elementFromPoint(x,y),ox=0,oy=0
 if(el?.tagName==='IFRAME'&&el.contentDocument){
  const r=el.getBoundingClientRect()
  ox=r.left;oy=r.top;doc=el.contentDocument;el=doc.elementFromPoint(x-ox,y-oy)
 }
 return {el,ox,oy}
}
function emit(t,type,p){
 if(!t?.el?.isConnected)return
 const w=t.el.ownerDocument.defaultView
 if(t.el.matches('input[type=range]')&&!t.el.disabled){
  if(type==='pointerdown'||type==='pointermove'&&held){
   const b=t.el.getBoundingClientRect()
   const v=clamp((p.x-t.ox-b.left)/b.width)
   t.el.value=+t.el.min+v*(Number(t.el.max)-Number(t.el.min))
   t.el.dispatchEvent(new w.Event('input',{bubbles:true}))
  }
  if(type==='pointerup')t.el.dispatchEvent(new w.Event('change',{bubbles:true}))
 }
 t.el.dispatchEvent(new w.PointerEvent(type,{pointerId:901,pointerType:'mouse',isPrimary:true,bubbles:true,cancelable:true,view:w,clientX:p.x-t.ox,clientY:p.y-t.oy,buttons:type==='pointerdown'||type==='pointermove'&&held?1:0}))
}
// Only buttons get assisted targeting. Canvas gestures keep the original pointer path.
const controls='button,a[href],[role="button"],[role="option"]'
const exits='#close,#exitInfo,#stockExit,#dismiss,[data-hide],[data-back],#stockBack'
let marked=null,blockedUntil=0
const installed=new Set()
function assist(doc){
 if(!doc?.head||[...installed].some(s=>s.ownerDocument===doc))return
 for(const s of installed)if(!s.ownerDocument.defaultView)installed.delete(s)
 const style=doc.createElement('style')
 style.textContent=`
 [data-hand-aim]{outline:2px solid #ffba52!important;outline-offset:2px;box-shadow:inset 0 0 0 2px #ffba5255!important}
 dialog:is(#dlg,#clockinfo,#fleetView,#guide) button:is(#close,#exitInfo,#stockExit,#dismiss),#pulse button[data-hide]{
  box-sizing:border-box;min-height:48px!important;min-width:76px!important;padding:6px 12px!important;
  border:1px solid #aabeda!important;border-radius:7px!important;background:#101929!important;color:#f0f5ff!important;
  font:600 16px/1.25 sans-serif!important;position:relative;z-index:3}
 dialog button:is(#close,#stockExit,#exitInfo)::after{content:" 关闭";font-size:15px}
 #stockYears button,#list button,#clockinfo button,#fleetView #stockTools button,#pulse [role=option]{min-height:44px!important}
 [data-hand-aim],#atlas .mast nav button[data-hand-aim]{
  outline:1px solid #8ffaff!important;outline-offset:-1px!important;box-shadow:none!important;
  background-color:#38dff51a!important;color:#dcfcff!important;
  background-image:linear-gradient(#219bff,#219bff)!important;background-repeat:no-repeat!important;
  background-position:left bottom!important;background-size:var(--fill,0%) 4px!important}
 #stockYears,#list{gap:9px!important}
 #info .station-metric-picker button[data-hand-aim]{position:relative;outline-offset:-1px;outline-color:#8ffaff!important;box-shadow:inset 0 0 0 1px #8ffaff66!important}
 #info .station-metric-picker button[data-hand-aim]::after{content:"";position:absolute;bottom:0;left:0;width:var(--fill,0%);height:4px;background:#8ffaff;transition:width 75ms linear}
 `
 doc.head.append(style);installed.add(style)
}
let metric=null,metricSince=0,metricSeen=0,metricOX=0,metricOY=0
let menuLatch=null
function clearMetric(){
 metric?.style.removeProperty('--fill')
 metric=null
}
function kindOf(el){
 if(el?.parentElement?.matches('.station-metric-picker'))return 'metric'
 if(el?.matches('#pulse .left button'))return 'row'
 if(el?.matches('#atlas .mast nav button'))return 'menu'
 return el?.matches(controls)&&el!==button?'menu':''
}
function metricButton(el){return kindOf(el)?el:null}
function nearMetrics(x,y){
 const picker=document.getElementById('info')?.querySelector?.('.station-metric-picker')
 if(!picker||document.querySelector('dialog[open]'))return false
 const b=picker.getBoundingClientRect()
 return b.width>0&&x>b.left-28&&x<b.right+28&&y>b.top-28&&y<b.bottom+28
}
function visibleCenter(b){
 const r=b.getBoundingClientRect()
 return b.contains((b.ownerDocument||document).elementFromPoint(r.left+r.width/2,r.top+r.height/2))
}
function trackMetric(target,p){
 const now=performance.now()
 let candidate=metricButton(target.el)
 if(metric?.isConnected&&now-metricSeen<200&&candidate!==metric&&metric.ownerDocument===target.el?.ownerDocument){
  const r=metric.getBoundingClientRect(),kind=kindOf(metric)
  const pad=kind==='row'?Math.min(6,r.height*.25):7
  const x=p.x-metricOX,y=p.y-metricOY
  if(x>=r.left-pad&&x<=r.right+pad&&y>=r.top-pad&&y<=r.bottom+pad&&visibleCenter(metric))candidate=metric
 }
 if(candidate!==metric||now-metricSeen>220){
  clearMetric()
  metric=candidate;metricSince=now;metricOX=target.ox;metricOY=target.oy
 }
 metricSeen=now
 if(menuLatch&&(!menuLatch.isConnected||visibleCenter(menuLatch)&&candidate!==menuLatch))menuLatch=null
 if(!metric)return target
 const t={...target,el:metric,control:true,ox:metricOX,oy:metricOY}
 const kind=kindOf(metric)
 if(metric.getAttribute('aria-pressed')==='true'||metric.classList?.contains('lit')||metric===menuLatch||now<blockedUntil)return t
 const duration=kind==='menu'?(metric.id==='returnMap'?1100:850):700
 const pct=Math.min(100,100*(now-metricSince)/duration)
 metric.style.setProperty('--fill',pct+'%')
 if(pct>=100){
  if(visibleCenter(metric)){
   metric.style.removeProperty('--fill')
   blockedUntil=now+250
   if(kind==='menu')menuLatch=metric
   metric.click()
  }
  metricSince=now
 }
 return t
}
function clearAssist(){
 highlight(null)
 for(const s of installed)s.remove()
 installed.clear()
}
function highlight(el){
 if(marked===el)return
 marked?.removeAttribute('data-hand-aim')
 marked=el
 marked?.setAttribute('data-hand-aim','')
}
function aim(p){
 const t=locate(p.x,p.y),el=t.el
 if(!el)return t
 const doc=el.ownerDocument
 assist(doc)
 const direct=el.closest(controls)
 if(direct)return {...t,el:direct,control:true}
 if(el.closest('canvas,input,select,textarea,#stockStage,#face,[contenteditable]'))return t
 const x=p.x-t.ox,y=p.y-t.oy
 let best=null,min=Infinity
 const root=el.closest('dialog[open]')||doc
 for(const b of root.querySelectorAll(controls)){
  if(b.matches(':disabled,[aria-disabled=true]')||b.closest('[inert],[hidden]'))continue
  const r=b.getBoundingClientRect()
  if(!r.width||!r.height)continue
  const d=Math.hypot(Math.max(0,r.left-x,x-r.right),Math.max(0,r.top-y,y-r.bottom))
  const reach=b.matches(exits)?22:kindOf(b)==='menu'?22:12
  if(d>reach||d>=min)continue
  if(!b.contains(doc.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))continue
  best=b;min=d
 }
 return best?{...t,el:best,control:true}:t
}
function buttonPoint(t){
 const b=t.el.getBoundingClientRect()
 return {x:t.ox+b.left+b.width/2,y:t.oy+b.top+b.height/2}
}
function buttonMove(x,y,ratio){
 const t=held,now=performance.now(),dx=x-t.x,dy=y-t.y
 if(Math.hypot(dx,dy)>(metricButton(t.el)?58:38))t.drag=true
 if(t.drag){
  highlight(null)
  point.x=t.start.x+dx;point.y=t.start.y+dy
  if(t.box&&Math.abs(dy)>Math.abs(dx))t.box.scrollTop=t.top-dy*1.6
 }
 if(ratio<=.57)return
 held=null;highlight(null)
 const center=buttonPoint(t)
 if(t.drag||now-t.since<70||now<blockedUntil||!t.el.isConnected||
    t.el.matches(':disabled,[aria-disabled=true]')||!t.el.contains(locate(center.x,center.y).el))return
 blockedUntil=now+320
 if(kindOf(t.el)==='menu')menuLatch=t.el
 emit(t,'pointerdown',center);emit(t,'pointerup',center);emit(t,'click',center)
}
// Only an open palm moving across the station view can advance a stop.
let waveTrail=[],waveUntil=0,needRest=false
function stationWave(h,distance,ratio){
 const now=performance.now()
 if(held||ratio<.65||now<blockedUntil){
  waveTrail=[];waveUntil=Math.max(waveUntil,now+300);return
 }
 if(now<waveUntil||!document.getElementById('atlas')?.hidden||document.querySelector('dialog[open]')){
  waveTrail=[];return
 }
 const open=[8,12,16,20].filter(i=>distance(0,i)>1.24*distance(0,i-2)).length>=3
 if(!open){waveTrail=[];needRest=false;return}
 const palm=[5,9,13,17]
 const x=palm.reduce((s,i)=>s+h[i].x,0)/4
 const y=palm.reduce((s,i)=>s+h[i].y,0)/4
 const last=waveTrail.at(-1)
 if(last&&(now-last.time>185||Math.abs(x-last.x)>.19))waveTrail=[]
 waveTrail.push({x,y,time:now})
 while(now-waveTrail[0].time>(needRest?330:500))waveTrail.shift()
 const first=waveTrail[0],dt=now-first.time
 if(needRest){
  const xs=waveTrail.map(p=>p.x)
  if(dt>=200&&Math.max(...xs)-Math.min(...xs)<.055){needRest=false;waveTrail=[]}
  return
 }
 const crossed=waveTrail.some((p,i)=>{
  const dx=Math.abs(x-p.x)
  return i<=waveTrail.length-4&&now-p.time>=100&&dx>=.20&&Math.abs(y-p.y)<=.6*dx
 })
 if(!crossed)return
 waveTrail=[];waveUntil=now+850;needRest=true
 document.getElementById(x>first.x?'next':'prev')?.click()
}
let fistTarget=null,fistSince=0,fistLast=0,fistLocked=false,releaseSince=null
let anchor=null,lastAim=null
function destination(x,y){
 const modal=document.querySelector('dialog[open]')
 if(!modal)return document.getElementById('atlas')?.hidden&&window.landmarkAt?.(x,y)?document.getElementById('openPulse'):null
 if(modal.id==='dlg')return document.getElementById('close')
 if(modal.id==='guide')return document.getElementById('dismiss')
 if(modal.id==='pulse')return modal.querySelector('.note:not([hidden]) [data-hide]')||modal.querySelector('button[data-back]')
 if(modal.id!=='dialWindow')return null
 const frame=modal.querySelector('iframe'),doc=frame?.contentDocument
 if(!doc||frame.inert)return null
 const panel=doc.querySelector('dialog[open]')
 if(panel){
  const closeId={fleetView:'stockExit',guide:'dismiss',clockinfo:'exitInfo'}[panel.id]
  return closeId?doc.getElementById(closeId):null
 }
 const city=doc.getElementById('toCity')
 return city&&!city.closest('[inert],[hidden],[aria-busy="true"]')?city:null
}
function fistGesture(h,distance,ratio){
 const now=performance.now()
 // Compare fingertips to the middle joints in palm-relative units.
 // The thumb is free to fold across the fingers or rest outside.
 const span=Math.max(distance(0,9),distance(5,17),1)
 const curled=[8,12,16,20].map(i=>{
  const tip=distance(0,i),joint=distance(0,i-2)
  return joint>span*.48 && tip<joint+span*.045 &&
   (tip<joint-span*.07||distance(i,i-3)<span*.52)
 })
 const closed=curled[0]&&curled.filter(Boolean).length>=3
 const open=[8,12,16,20].filter(i=>distance(0,i)>1.18*distance(0,i-2)).length>=2
 if(fistLocked){
  if(open&&ratio>.5)releaseSince??=now
  else releaseSince=null
  if(releaseSince===null||now-releaseSince<150)return true
  fistLocked=false;releaseSince=null;ready=true
 }
 if(!closed){
  if(anchor&&now-fistLast<100&&!open)return true
  anchor=fistTarget=null
  if(point&&distance(0,8)>distance(0,6)*1.13)lastAim={...point,time:now}
  return false
 }
 if(held?.drag&&now-held.since>300)return false
 const palmX=innerWidth*clamp((.87-h[9].x)/.74),palmY=innerHeight*clamp((h[9].y-.1)/.74)
 if(!anchor){
  // Keep the pointer on the landmark as the index finger folds down.
  const aim=lastAim&&now-lastAim.time<350?lastAim:(point||{x:palmX,y:palmY})
  anchor={x:aim.x,y:aim.y,palmX,palmY}
  point={x:aim.x,y:aim.y}
  if(held&&!held.control)emit(held,'pointercancel',point)
  held=null;ready=false;highlight(null);waveTrail=[]
 }
 point.x+=.32*(anchor.x+palmX-anchor.palmX-point.x)
 point.y+=.32*(anchor.y+palmY-anchor.palmY-point.y)
 const target=destination(point.x,point.y)
 if(!target||target!==fistTarget||now-fistLast>250){
  fistTarget=target;fistSince=now
 }
 fistLast=now
 const progress=Math.min(100,Math.floor((now-fistSince)/50)*10)
 Object.assign(dot.style,{display:'block',left:point.x+'px',top:point.y+'px',background:target?'#ffb544':'#66ffff33'})
 if(!target){
  button.textContent=document.getElementById('atlas')?.hidden&&!document.querySelector('dialog[open]')?'请对准地标模型 · 关闭手势':'请松开拳头 · 关闭手势'
  return true
 }
 const label={stockExit:'关闭列车模型',dismiss:'关闭读表说明',exitInfo:'关闭历年数据',
  toCity:'一站一城',openPulse:'城市脉动'}[target.id]||'返回一站一城'
 button.textContent='握拳 · '+label+' '+progress+'%'
 if(progress===100){
  fistLocked=true;reset()
  waveUntil=now+900;blockedUntil=now+450
  button.textContent='请张开手掌 · 关闭手势'
  target.click()
 }
 return true
}
function reset(){
 clearMetric()
 fistTarget=null;releaseSince=null;anchor=lastAim=null
 waveTrail=[];needRest=false
 highlight(null)
 if(held&&!held.control)emit(held,'pointercancel',point)
 held=point=null;ready=false;dot.style.display='none'
 document.querySelector('#pulse[open]')?.dispatchEvent(new Event('handlost'))
}
function stop(label='开启手势'){
 active=false;seq++;fistLocked=false;reset();clearAssist();stream?.getTracks().forEach(t=>t.stop());video.srcObject=null
 worker?.terminate();worker=null;tracker?.close();tracker=null;button.textContent=label
}
function move(h){
 const distance=(a,b)=>Math.hypot((h[a].x-h[b].x)*video.videoWidth,(h[a].y-h[b].y)*video.videoHeight)
 const ratio=distance(4,8)/Math.max(1,distance(5,17))
 const x=Math.min(innerWidth-1,innerWidth*clamp((.87-h[8].x)/.74)),y=Math.min(innerHeight-1,innerHeight*clamp((h[8].y-.1)/.74))
 if(fistGesture(h,distance,ratio)){clearMetric();highlight(null);return}
 if(metric||nearMetrics(x,y)){waveTrail=[];waveUntil=performance.now()+320}
 else stationWave(h,distance,ratio)
 if(!point)point={x,y}
 if(!held&&ready&&ratio<.32){
  let target=aim(point)
  const lock=metric?.isConnected&&performance.now()-metricSince>=100&&performance.now()-metricSeen<200
  if(lock)target={el:metric,control:true,ox:metricOX,oy:metricOY}
  clearMetric()
  if(!lock&&!target.el?.closest('canvas,#face,#stockStage,input')&&Math.hypot(x-point.x,y-point.y)>44){
   const fresh=aim({x,y})
   if(fresh.control||target.control){
    target=fresh;point={x,y}
    if(!fresh.control){ready=false;highlight(null);return}
   }
  }
  held={...target,start:{...point},x,y,drag:false,since:performance.now()}
  held.box=scrollBox(held.el)
  held.top=held.box?.scrollTop
  if(!held.control)emit(held,'pointerdown',point)
  highlight(held.control?held.el:null)
 }
 const onButton=held?.control
 if(onButton){
  buttonMove(x,y,ratio)
  if(!active)return
 }else if(held&&ratio>.57){
  const t=held;held=null
  emit(t,'pointerup',point)
  if(!t.drag&&t.el?.isConnected&&!t.el.closest(':disabled,input[type=range]'))emit(t,'click',point)
 }else if(held){
  const dx=x-held.x,dy=y-held.y
  if(Math.hypot(dx,dy)>24)held.drag=true
  if(held.drag){
   point.x+=.44*(held.start.x+dx-point.x);point.y+=.44*(held.start.y+dy-point.y)
   if(held.box&&Math.abs(dy)>Math.abs(dx)&&!held.el.closest('canvas,input,#stockStage'))held.box.scrollTop=held.top-dy*1.6
   else emit(held,'pointermove',point)
  }
 }else{
  if(ratio>.57)ready=true
  point.x+=.38*(x-point.x);point.y+=(kindOf(metric)==='row'&&Math.abs(y-point.y)<40 ? .18 : .38)*(y-point.y)
  const spread=ratio>.57&&[8,12,16,20].filter(i=>distance(0,i)>1.18*distance(0,i-2)).length>=3
  const target=spread?trackMetric(aim(point),point):(clearMetric(),aim(point))
  highlight(target.control?target.el:null)
  emit(target,'pointermove',point)
  emit(target,'mousemove',point)
 }
 Object.assign(dot.style,{display:'block',left:point.x+'px',top:point.y+'px',background:held?'#ffb544':'#66ffff33'})
 button.textContent=metric?(kindOf(metric)==='row'?metric.firstChild.textContent+' · 关闭手势':'停留选择 · 关闭手势'):held?.control&&held.drag?'已取消 · 关闭手势':held?'松开确认 · 关闭手势':document.getElementById('atlas')?.hidden&&!document.querySelector('dialog[open]')?'挥手切站 · 关闭手势':'张掌停留 · 捏合拖动 · 关闭手势'
}

let worker,practiceInput,practiceReady=false,practiceGuard=0
button.hidden=!!window.tutorialActive
window.endPractice=()=>{practiceInput=null;practiceReady=false;if(active)stop()}
window.beginPractice=async callback=>{
 practiceInput=callback
 await button.onclick()
 if(!active||!practiceReady)throw new Error('Camera unavailable')
}
window.handoffPractice=keep=>{
 practiceInput=null
 if(!keep||!practiceReady)window.endPractice()
 else{reset();practiceGuard=performance.now()+5200;button.textContent='关闭手势'}
 button.hidden=false
}
const vendor=new URL('../vendor/mediapipe/',import.meta.url)
button.onclick=async()=>{
 if(active)return stop()
 active=true
 button.textContent='正在启动 · 取消'
 const id=++seq
 try{
  const capture=await navigator.mediaDevices.getUserMedia({audio:false,video:{
   facingMode:'user',width:{ideal:480},height:{ideal:360},frameRate:{ideal:30,max:30}
  }})
  if(id!==seq){capture.getTracks().forEach(track=>track.stop());return}
  stream=capture
  video.srcObject=stream
  await video.play()
  const options={baseOptions:{modelAssetPath:new URL('hand_landmarker.task',vendor).href},
   runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.55,
   minHandPresenceConfidence:.53,minTrackingConfidence:.52}

 let lastVideoTime=-1,lastInference=-Infinity,busy=false
 function ingest(landmarks){
  if(practiceInput){practiceInput(landmarks[0]);return}
  if(window.tutorialActive||performance.now()<practiceGuard||document.querySelector('#dialWindow iframe[inert]'))return
  if(landmarks[0]){lost=0;move(landmarks[0])}
  else{clearMetric();waveTrail=[];fistTarget=null;releaseSince=null;anchor=lastAim=null;if(++lost>=5){reset();button.textContent='请举手 · 关闭手势'}}
 }
  let recovering=false,workerTimeout
  async function initializeLocal(){

   const {FilesetResolver,HandLandmarker}=await import('../vendor/mediapipe/vision_bundle.mjs')
   const files=await FilesetResolver.forVisionTasks(new URL("wasm",vendor).href)
   const local=await HandLandmarker.createFromOptions(files,options)
   if(id!==seq){local.close();return}
   tracker=local
  }
  async function recoverWorker(error){
   if(id!==seq||recovering)return
   recovering=true
   clearTimeout(workerTimeout)
   worker?.terminate()
   worker=null
   busy=false
   try{await initializeLocal()}
   catch(failure){if(id===seq){stop('启动失败 · 重试');console.warn('手势识别恢复失败',failure)}}
   finally{recovering=false}
   console.warn('手势识别已切换到兼容模式',error)
  }
  try{
   if(typeof createImageBitmap!=='function')throw new Error('ImageBitmap unavailable')
   worker=new Worker(new URL('./gesture-worker.js?v=swipe2',import.meta.url))
   const currentWorker=worker
   await new Promise((resolve,reject)=>{
    currentWorker.onerror=reject
    currentWorker.onmessage=({data})=>data.type==='ready'?resolve():reject(new Error(data.message))
    currentWorker.postMessage({type:'init',options})
   })
   if(id!==seq)return
   currentWorker.onerror=recoverWorker
   currentWorker.onmessage=({data})=>{
    if(id!==seq)return
    clearTimeout(workerTimeout)
    busy=false
    if(data.type==='result')ingest(data.landmarks,data.at)
    else recoverWorker(data.message)
   }
  }catch(error){
   if(id!==seq)return
   await recoverWorker(error)
  }
  if(id===seq)practiceReady=true
  function tick(now){
   if(id!==seq)return
   requestAnimationFrame(tick)
   if(document.hidden)return
   if(recovering||busy||(!worker&&!tracker)||video.readyState<2||video.currentTime===lastVideoTime||now-lastInference<(worker?28:58))return
   lastVideoTime=video.currentTime
   lastInference=now
   if(worker){
    busy=true
    createImageBitmap(video).then(bitmap=>{
     if(id!==seq||!worker){bitmap.close();return}
     worker.postMessage({type:'frame',bitmap,at:now},[bitmap])
     workerTimeout=setTimeout(()=>recoverWorker('识别线程未返回'),1800)
    }).catch(()=>{busy=false})
   }else{
    try{ingest(tracker.detectForVideo(video,now).landmarks,now)}
    catch(error){stop('启动失败 · 重试');console.warn('手势追踪已停止',error)}
   }
  }
  requestAnimationFrame(tick)
 }catch(error){
  if(id===seq){stop('启动失败 · 重试');console.warn('摄像头或手势识别暂不可用',error)}
 }
}

document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
window.addEventListener('pagehide',()=>stop())
