// Sample the rendered relief once so the light follows its silhouette and entrance.
window.lightRelief=function(land,reduced){
 const w=land.width,h=land.height,pad=210
 const pixels=land.getContext('2d').getImageData(0,0,w,h).data
 const edge=[],surface=[]
 for(let x=2;x<w-2;x+=3){
  let top=true
  for(let y=1;y<h-1;y+=3){
   const i=(y*w+x)*4
   if(pixels[i+3]<160){top=true;continue}
   if(top){edge.push([x,y]);top=false}
   if(pixels[i]-pixels[i+1]<24)surface.push([x,y])
  }
 }
 if(!edge.length)return
 const layer=document.createElement('canvas'),c=layer.getContext('2d')
 layer.width=w+2*pad;layer.height=h+2*pad
 layer.setAttribute('aria-hidden','true')
 layer.style.cssText='position:absolute;pointer-events:none;left:-17.5%;top:-33.33333%;width:135%;height:166.66667%'
 land.parentElement.append(layer)
 let seed=714
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const stars=Array.from({length:230},(_,i)=>{
  const ridge=i%3!==0,pts=ridge?edge:surface
  const [x,y]=pts[Math.floor(random()*pts.length)]
  return {x:x+pad,y:y+pad+(ridge?random()*28:0),
   dx:(x/w-.5)*185+(random()-.5)*116,dy:-(45+random()*146),
   phase:random(),life:3.1+random()*4.6,rate:1.8+random()*3.5,
   size:.42+random()**3*1.05,flare:i%6===0}
 })
 function sprite(flare){
  const tile=document.createElement('canvas');tile.width=tile.height=64
  const g=tile.getContext('2d')
  g.translate(32,32)
  const glow=g.createRadialGradient(0,0,0,0,0,26)
  for(const [r,a] of [[0,1],[.15,.97],[.23,.42],[.47,.15],[1,0]])glow.addColorStop(r,'rgba(243,248,255,'+a+')')
  g.fillStyle=glow;g.fillRect(-32,-32,64,64)
  if(flare)for(let j=0;j<4;j++){
   g.rotate(Math.PI/2);g.fillStyle='#fff'
   g.beginPath();g.moveTo(-3,0);g.lineTo(0,32);g.lineTo(3,0);g.fill()
  }
  return tile
 }
 const dust=sprite(false),spark=sprite(true)
 let last=-100
 function paint(ms){
  if(!reduced)requestAnimationFrame(paint)
  if(ms-last<32||document.hidden&&!reduced)return
  last=ms
  c.clearRect(0,0,layer.width,layer.height)
  const t=ms*.001
  for(const s of stars){
   const age=(t/s.life+s.phase)%1,pulse=(.5+.5*Math.cos(t*s.rate+s.phase*97))**5
   const x=s.x+s.dx*age+6*Math.sin(t*1.4+s.phase*43),y=s.y+s.dy*age
   const shine=s.flare&&pulse>.23
   const r=shine?11+10*pulse:9*s.size*(1+.4*pulse)
   c.globalAlpha=Math.min(1,Math.sin(age*Math.PI)**.74*(.44+.27*s.size+.5*pulse))
   c.drawImage(shine?spark:dust,x-r,y-r,2*r,2*r)
  }
 }
 paint(0)
}
