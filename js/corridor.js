window.playCorridor = function (budgets, stations, next, handoff, polygons) {
  const layer=document.createElement('div')
  layer.id='corridor'
  layer.style.cssText='position:fixed;inset:0;z-index:100000;background:#07080a;color:white;overflow:hidden'
  layer.innerHTML='<canvas aria-label="京沪高铁 · 千里文旅长廊" style="position:absolute;inset:0;width:100%;height:100%"></canvas><button class="navigation-button">跳过动画 →</button>'
  const canvas=layer.firstChild,c=canvas.getContext('2d')
  const backdrop=document.createElement('div')
  backdrop.setAttribute('aria-hidden','true')
  backdrop.style.cssText='position:absolute;inset:0;pointer-events:none;background:url("'+window.topoURL+'") center/cover;filter:grayscale(.86) contrast(1.13);opacity:.85'
  const grid=document.createElement('div')
  grid.setAttribute('aria-hidden','true')
  grid.style.cssText='position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,#7197ff19 1px,transparent 1px),linear-gradient(#7197ff19 1px,transparent 1px),radial-gradient(ellipse 65% 60% at 56% 58%,#214bb349,#10275530 57%,transparent 100%);background-size:6vw 6vw,6vw 6vw,100% 100%'
  layer.prepend(backdrop,grid)
  document.body.append(layer)
  let w,h,d,start,frame,fadeStart,ended=false,started=false
  function launch(){
    if(started)return
    started=true
    layer.lastChild.hidden=true
    layer.style.pointerEvents='none'
    handoff.fly=!ended
    next()
  }
  function finish(){
    if(ended)return
    ended=true
    cancelAnimationFrame(frame)
    document.removeEventListener('keydown',key,true)
    layer.remove()
    launch()
  }
  function key(e){if(e.key==='Escape'){e.preventDefault();finish()}}
  document.addEventListener('keydown',key,true)
  layer.lastChild.onclick=finish
  layer.lastChild.focus({preventScroll:true})
  const {sin,cos,PI,min,max}=Math
  function ramp(x){x=max(0,min(1,x));return x*x*(3-2*x)}
  function resize(){
    w=innerWidth;h=innerHeight;d=min(devicePixelRatio,2,2400/max(w,h))
    canvas.width=w*d;canvas.height=h*d

  }
  const regions=[11,13,12,37,34,32,31].map(id=>budgets[id])
  const soundedPillars=new Set()
  const cities=[0,1,2,5,14,20,22]
  // Same boundary rings as the atlas, including Sanhe and Chongming.
  // Project each region about its own latitude and fit it independently.
  const shapes=[[0],[2,3],[1],[17],[14],[11],[9,10]].map(ids=>{
    const rings=ids.map(id=>polygons[id])
    const points=rings.flat(),xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
    const cx=(min(...xs)+max(...xs))/2,cy=(min(...ys)+max(...ys))/2
    const aspect=cos(cy*PI/180)
    const width=(max(...xs)-min(...xs))*aspect,height=max(...ys)-min(...ys)
    const path=new Path2D()
    for(const ring of rings){
      ring.forEach(([lon,lat],j)=>{
        const u=(lon-cx)*aspect,v=cy-lat
        if(j)path.lineTo(u,v)
        else path.moveTo(u,v)
      })
      path.closePath()
    }
    return {path,width,height}
  })
  function text(str,x,y,size,color,weight=500,align='center'){
    c.fillStyle=color;c.font=weight+' '+size+'px Arial, Liberation Sans, Noto Sans CJK SC, sans-serif';c.textAlign=align;c.fillText(str,x,y)
  }
  function draw(now){
    if(!start)start=now
    const t=(now-start)/1000
    if(t>=4.72&&handoff.ready&&fadeStart===undefined)fadeStart=now
    const fade=fadeStart===undefined?0:(now-fadeStart)/460
    if(!started&&t>8)return finish()
    if(w!==innerWidth||h!==innerHeight)resize()
    const phone=w/h<1.06,out=ramp(fade)
    layer.style.opacity=ramp(t/.38)
    c.setTransform(d,0,0,d,0,0)
    c.globalAlpha=1
    c.clearRect(0,0,w,h)
    const approach=ramp(t/3.9)
    const departure=ramp(fade)
    const zoom=.84+.22*approach+.22*departure
    c.save()
    const scale=(phone?min(h/1780,w/660):min(w/1370,h/700))*zoom
    c.translate(w*(.5+.09*(1-approach)-.15*departure),h*(phone?.529:.55)+h*.11*departure)
    c.scale(scale,scale)
    const slope=.17+.09*approach-.05*departure
    const plane=phone?[.14,1,-.93,.19]:[1,slope,-.46+.07*approach,.63+.1*approach]
    const groundDrop=phone?0:70*out
    function ground(){
      c.translate(0,groundDrop)
      c.transform(...plane,0,0)
    }
    function project(x,y){
      return [plane[0]*x+plane[2]*y,plane[1]*x+plane[3]*y+groundDrop]
    }
    // Fit adjacent coastlines, keeping rail points and labels on the same anchors.
    const anchors=phone?[-408,-267,-174,-40,95,251,407]:[-431,-277,-158,-10,145,280,428]
    function route(x){
      let i=0
      while(i<5&&x>anchors[i+1])i++
      const u=(i-3+(x-anchors[i])/(anchors[i+1]-anchors[i]))*158
      return -94+13*sin(u/90)+9*cos(u/46)
    }
    if(fade>=.58&&!started){
      const heading=Math.atan2(plane[1],plane[0])
      const area=Math.abs(plane[0]*plane[3]-plane[1]*plane[2])
      const pitch=Math.asin(min(.96,area/(plane[0]**2+plane[1]**2)))
      const [,trackY]=project(0,route(0))
      handoff.view={heading,pitch,offsetY:h*(phone?.529:.55)+h*.11*departure+scale*trackY-h/2}
      launch()
    }
    shapes.forEach(({path,width,height},i)=>{
      const settle=ramp((t-.04-i*.145)/.46)
      if(!settle)return
      const peel=ramp((fade-.09-(6-i)*.045)/.83)
      if(peel>=1)return
      const x=anchors[i],y=route(x)
      const k=phone?min(202/width,151/height):min(156/width,194/height)
      const turn=(1-settle)*(i%2?1:-1)*1.40+peel*1.40
      const travel=(1-settle)*48-peel*55
      c.save()
      ground()
      c.translate(x+travel*.52,y+travel*(i%2?1:-1))
      c.transform(1,.24*sin(turn),.18*sin(turn),max(.05,cos(turn)),0,0)
      c.scale(k,k)
      c.globalAlpha=ramp(settle*3)*(1-peel)
      c.lineJoin='round'
      for(let depth=4;depth>0;depth--){
        c.save()
        c.translate(depth*.3/k,depth*.95/k)
        c.fillStyle=depth===4?'#0b1733':'#1b2945'
        c.fill(path,'evenodd')
        c.strokeStyle='#536e9d'
        c.lineWidth=.36/k
        c.stroke(path)
        c.restore()
      }
      const bronze=c.createLinearGradient(-width*.47,-height*.6,width*.34,height*.54)
      bronze.addColorStop(0,'#98703b')
      bronze.addColorStop(.22,'#67441f')
      bronze.addColorStop(.68,'#47321b')
      bronze.addColorStop(1,'#29344d')
      c.fillStyle=bronze
      c.fill(path,'evenodd')
      c.strokeStyle='#bca37f'
      c.lineWidth=.8/k
      c.stroke(path)
      if(settle<1||peel>0){
        c.clip(path,'evenodd')
        const edge=c.createLinearGradient(-width/2,-height/2,width/2,height/2)
        edge.addColorStop(0,'#fff0af90')
        edge.addColorStop(.28,'#d8a05c19')
        edge.addColorStop(1,'#c8996300')
        c.globalAlpha*=Math.abs(sin(turn))
        c.fillStyle=edge
        c.fillRect(-width/2,-height/2,width,height)
      }
      c.restore()
    })
    c.save();ground()
    c.globalAlpha=1-.68*out
    let end=anchors[0]+(anchors[6]-anchors[0])*ramp((t-.72)/2.25)
    function rail(a,b,color,width){
      c.beginPath()
      for(let x=a;x<b;x+=4)c.lineTo(x,route(x))
      c.lineTo(b,route(b));c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    c.shadowColor="#ffad20";c.shadowBlur=4
    rail(anchors[0],end,'#d4a04f',1.7)
    rail(max(anchors[0],end-30),end,'#ffdea0',2.2)
    c.shadowBlur=0
    const positions=[0,1,2,2.26,2.58,3,3.12,3.23,3.34,3.45,3.56,3.67,3.78,3.89,4,4.18,4.35,4.53,4.68,4.84,5,5.55,6]
    positions.forEach((n,i)=>{
      const j=min(5,Math.floor(n)),x=anchors[j]+(anchors[j+1]-anchors[j])*(n-j)
      if(x>end)return
      c.beginPath();c.arc(x,route(x),cities.includes(i)?2.7:2.1,0,PI*2);c.fillStyle='white';c.fill()
    })
    if(!phone&&out<1){
      c.save();c.translate(0,83);c.globalAlpha=1-out;c.beginPath();c.rect(-510,-70,1020*ramp((t-.46)/1.3),240);c.clip()
      for(let depth=2;depth>0;depth--){
        text('JINGHU CULTURAL',-444+depth*.6,21+depth,80,'#685343',900,'left')
        text('CORRIDOR',-444+depth*.6,103+depth,80,'#685343',900,'left')
      }
      text('JINGHU CULTURAL',-444,21,80,'#ebe6d9',900,'left')
      text('CORRIDOR',-444,103,80,'#ebe6d9',900,'left')
      text('京沪高铁  ·  千里文旅长廊',100,96,29,'#ffbf46',700,'left')
      c.restore()
    }
    c.restore()
    regions.forEach(([name,,,,,,,value],i)=>{
      if(out>=1)return
      const x=anchors[i],y=route(x)
      const age=t-1.96-i*.085
      if(age<=0)return
      c.save()
      c.globalAlpha=1-out
      c.strokeStyle='#f6dfb8'
      c.lineWidth=1.05
      c.save()
      ground()
      c.translate(x,y)
      for(const [radius,delay] of [[4,0],[11,.045],[23,.09]]){
        const ring=ramp((age-delay)/.16)
        if(!ring)continue
        c.beginPath()
        c.arc(0,0,radius*(.7+.3*ring),0,PI*2*ring)
        c.stroke()
      }
      c.restore()
      const [baseX,baseY]=project(x,y)
      const dx=phone?-190:0
      const dy=phone?-17:-(120+i%2*28)
      const line=ramp((age-.10)/.31)
      if(line>0&&!soundedPillars.has(i)){
        soundedPillars.add(i)
        if(age<.24)window.journeyAudio?.play('tap')
      }
      // Leave a small gap under the fixed triangle as the line reaches it.
      const reach=line*(1-7/Math.hypot(dx,dy))
      c.translate(baseX,baseY)
      if(line>0){
        c.beginPath()
        c.moveTo(0,0)
        c.lineTo(dx*reach,dy*reach)
        c.stroke()
      }
      const marker=ramp((age-.28)/.14)
      if(!marker){c.restore();return}
      c.translate(dx,dy)
      c.globalAlpha*=marker
      c.beginPath()
      c.moveTo(-7,-11)
      c.lineTo(7,-11)
      c.lineTo(0,0)
      c.closePath()
      c.stroke()
      c.beginPath()
      c.moveTo(0,-2)
      c.lineTo(0,-7)
      c.stroke()
      c.shadowColor='#070504'
      c.shadowBlur=1.5
      c.globalAlpha*=ramp((age-.35)/.16)
      text(name+' · '+stations[cities[i]][6],0,-40,phone?27:16,'#fff5e8',700)
      text(value+' 元',0,-20,phone?27:16,'#ffc476',700)
      c.restore()
    })
    c.restore()
    if(phone&&out<1){
      c.globalAlpha=ramp((t-1)/.7)*(1-out)
      text('JINGHU CULTURAL CORRIDOR',w/2,h*.09,w*.054,'white',900)
      text('京沪高铁 · 千里文旅长廊',w/2,h*.135,w*.044,'#ffbd43',700)
    }

    if(handoff.fly){
      c.globalAlpha=ramp(((handoff.progress||0)-.74)/.26)
      c.fillStyle='#060708';c.fillRect(0,0,w,h)
    }
    frame=requestAnimationFrame(draw)
  }
  frame=requestAnimationFrame(draw)
  return finish
}
