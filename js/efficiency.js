// Scales share one reference journey. Keep the red needle independent of the clock playhead.
const updateEfficiency=(()=>{
 const canvas=$('efficiency'),c=canvas.getContext('2d')
 const base=milestones[0].mins, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const start=Math.PI/2,sweep=1.5*Math.PI,gold='#ffb029',red='#ff5039',white='#f7f7f5'
 const labels=['1980年代','2004','2007','2011前','2011','2017','2021','2026']
 const angle=f=>start+sweep*f
 const point=(r,a)=>[r*Math.cos(a),r*Math.sin(a)]
 function arc(r,a,b,color,width){
  c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function label(text,x,y,size,color,weight=500){
  c.fillStyle=color;c.font=weight+' '+size+'px Arial,"Noto Sans CJK SC",sans-serif'
  c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y)
 }
 const formatSaved=minutes=>Math.floor(minutes/60)+'小时'+minutes%60+'分钟'
 let waiting=true
 const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
 let elapsed=0,id=-1,value=0,from=0,to=0,began=0,frame=0,last=-100
 function paint(ms){
  if(waiting&&!reduced){
   began=ms
   if(window.frameElement?.style.opacity==='0'){frame=requestAnimationFrame(paint);return}
   waiting=false
  }
  const t=reduced?2:(ms-began)/1000
  const p=reduced?1:Math.min(1,Math.max(0,(ms-began)/880))
  if(!reduced)frame=requestAnimationFrame(paint)
  if(ms-last<(t<1.5?15:48)&&!reduced)return
  last=ms
  value=from+(to-from)*(1-(1-p)**4)
  c.setTransform(2,0,0,2,360,360);c.clearRect(-180,-180,360,360)
  const bg=c.createRadialGradient(0,0,30,0,0,180)
  bg.addColorStop(0,'#070b14f5');bg.addColorStop(.72,'#070910e8');bg.addColorStop(1,'#06091200')
  c.fillStyle=bg;c.fillRect(-180,-180,360,360)
  c.globalAlpha=.16+.84*ease((t-.28)/.75)
  const drift=reduced?0:ms*.00019
  for(let i=0;i<3;i++)arc(174,drift+i*T/3,drift+i*T/3+1.78,'#d2ddff47',.95)
  arc(166,start,angle(1),'#73819a66',2)
  arc(166,start,angle(value),gold,3)
  for(let i=0;i<=100;i++){
   const a=angle(i/100),big=i%10===0,mid=i%5===0
   c.beginPath();c.moveTo(...point(160,a));c.lineTo(...point(big?146:mid?150:155,a))
   c.lineWidth=big?2.6:1.2;c.strokeStyle=i>=80?red:i<=value*100?gold:big?white:'#a1aabc';c.stroke()

  }
  for(const r of [94,98,102])arc(r,start,angle(1),'#8191ad85',1.1)
  arc(98,start,angle(1-value),white,4.5)
  for(let i=0;i<=15;i++){
   const a=angle(i/15)
   c.beginPath();c.moveTo(...point(91,a));c.lineTo(...point(105,a));c.strokeStyle='#060910';c.lineWidth=2;c.stroke()
  }
  // The moving light is elapsed time on the same scale as the white duration arc.
  const marker=angle(Math.min(elapsed/base,1-value))
  c.save();c.shadowBlur=12;c.shadowColor=gold;c.fillStyle=gold
  c.beginPath();c.arc(...point(98,marker),6,0,T);c.fill()
  c.shadowBlur=0;c.fillStyle=white;c.beginPath();c.arc(...point(98,marker),3,0,T);c.fill();c.restore()
  c.save();c.rotate(angle(value));c.shadowColor='#ff3118';c.shadowBlur=9
  c.beginPath();c.moveTo(81,-3);c.lineTo(164,0);c.lineTo(81,3);c.closePath();c.fillStyle=red;c.fill();c.restore()
  for(let i=0;i<=100;i+=10){
   const [x,y]=point(124,angle(i/100))
   c.font='600 '+(i===100?19:22)+'px Arial,sans-serif'
   c.textAlign='center';c.textBaseline='middle';c.lineWidth=4;c.strokeStyle='#080b13'
   c.strokeText(String(i),x,y);c.fillStyle=i>=80?red:white;c.fillText(String(i),x,y)
  }
  c.globalAlpha=1
  label('用时缩短',0,-42,17,'#c8d1e0')
  label((value*100).toFixed(1)+'%',0,-5,39,white,700)
  const saved=milestones[id].saved
  label(formatSaved(saved),0,31,18,white)
  c.beginPath();c.moveTo(31,56);c.lineTo(31,104);c.lineTo(54,127);c.lineTo(96,127)
  c.strokeStyle='#ffa51980';c.lineWidth=1.2;c.stroke()
  label(labels[id],90,80,id===0?21:id===3?25:33,gold,700)
  label(id===7?'计划':id===0?'基准':'年份',90,108,14,'#f7c77c')
 }
 return (next,minutes=0)=>{
  const changed=minutes!==elapsed
  elapsed=minutes
  if(id===next){
   if(reduced&&changed)paint(performance.now())
   return
  }
  id=next;from=value;to=1-milestones[id].mins/base
  canvas.setAttribute('aria-label',labels[id]+(id===7?'计划':'')+'比1980年代节省'+formatSaved(milestones[id].saved)+'，缩短'+(100*to).toFixed(1)+'%')
  cancelAnimationFrame(frame);last=-100;began=performance.now();paint(began)
 }
})()
