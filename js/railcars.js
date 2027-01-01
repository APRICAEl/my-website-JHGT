// Off-axis camera. Fit the outer rim while shifting the axle toward the horizon.
window.dialLens=function(pitch){
 const k=.00066,R=498,B=1-(R*k)**2,f=Math.sqrt(B)*.99
 const tilt=pitch*B/f,d=Math.sqrt(1-tilt**2)/k,offset=-pitch*k*R*R
 const scale=z=>f/(1-z*k)
 return {pitch,tilt,d,offset,f,scale,project(x,z){
  const t=scale(z)
  return [x*t,offset+z*tilt*t]
 }}
}
/* The dial and the inspection view share the same Blender meshes. */
window.mountFleet=function({face,carsPerTrain,labels,times,fmt,pause,current}){
 const gestureControls=new URLSearchParams(location.search).get('controls')==='gesture'
 const T=window.THREE,data=window.JinghuFleet, dialog=$('fleetView')
 const types=[
  [0,'东风 4B','红色内燃机车 · 22 型绿皮客车','DF4B'],
  [1,'东风 11G','内燃机车 · 25T 型客车','DF11G'],
  [2,'和谐号','蓝白涂装 · 动力分散式动车组','CRH2A'],
  [2,'和谐号','蓝白涂装 · 动力分散式动车组','CRH2A'],
  [3,'和谐号','银灰车身 · 长流线鼻锥','CRH380A'],
  [4,'复兴号','红色飘带 · 350 公里级动车组','CR400AF'],
  [5,'智能复兴号','金色腰线 · 智能动车组','CR400BF-Z'],
  [5,'智能复兴号','计划用时 · 沿用 2021 年车型示意','CR400BF-Z']
 ]
 const displayEras=[0,1,2,4,5,6]
 const dialModels=[],emptyGeometry=new T.BufferGeometry()
 const cache=new Map(),mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.10,side:T.DoubleSide})
 function geometry(id){
  if(cache.has(id))return cache.get(id)
  const [colors,xyz,faces]=data[id],palette=colors.map(s=>new T.Color('#'+s))
  // Match the red locomotive even while the detailed DF4B is loading.
  if(id===0)palette[colors.indexOf('e77c25')].setHex(0xc91820)
  const positions=[],shades=[],ix=[],shared=new Map()
  for(let i=0;i<faces.length;){
   const color=faces[i++],smooth=faces[i++],n=faces[i++],poly=[]
   for(let v=0;v<n;v++){
    const k=faces[i++],key=k*256+color
    let idx=smooth?shared.get(key):undefined
    if(idx===undefined){
     idx=positions.length/3
     positions.push(xyz[3*k],xyz[3*k+1],xyz[3*k+2])
     shades.push(...palette[color].toArray())
     if(smooth)shared.set(key,idx)
    }
    poly.push(idx)
   }
   for(let j=2;j<n;j++)ix.push(poly[0],poly[j-1],poly[j])
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  g.setIndex(ix);g.computeVertexNormals();cache.set(id,g)
  return g
 }
 function lightScene(){
  const scene=new T.Scene()
  const sun=new T.DirectionalLight(0xfff4e1,1.65),rim=new T.DirectionalLight(0xb7daff,1.15)
  sun.position.set(5,9,6);rim.position.set(-3,5,-5)
  scene.add(sun,rim,new T.HemisphereLight(0xedf6ff,0x9aa8c0,1.28))
  return scene
 }
 const render=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 const canvas=render.domElement
 canvas.id='rollingStock';canvas.setAttribute('aria-hidden','true')
 face.append(canvas)
 const scene=lightScene(),camera=new T.PerspectiveCamera(30,1,.1,5000)
 const studio=new T.Scene(),orbit=new T.PerspectiveCamera(29,2,.1,600)
 const units=Array.from({length:4*carsPerTrain},()=>{
  let mesh=new T.Mesh(geometry(10),mat)
  scene.add(mesh);return mesh
 })
 const gangwayGeometry=new T.BoxGeometry(1.45,1,1)
 const gangwayMaterial=new T.MeshStandardMaterial({color:0x27303a,roughness:.84})
 const gangways=Array.from({length:4*(carsPerTrain-1)},()=>{
  const mesh=new T.Mesh(gangwayGeometry,gangwayMaterial)
  mesh.visible=false
  scene.add(mesh)
  return mesh
 })
 let lastWidth=0,squash=0,state=[],hits=[],selected=6,yaw=.79,tilt=.28,drag=null
 function size(w,h){
  const dpi=gestureControls?Math.min(1,1600/w):Math.min(2,Math.max(devicePixelRatio,1.4),2300/w)
  const x=Math.round(w*dpi),y=Math.round(h*dpi)
  if(canvas.width!==x||canvas.height!==y)render.setSize(x,y,false)
 }
 const trainScale=width=>width<720?2.42:1.92
 const carStep=(r,width)=>2*Math.asin(10.85*trainScale(width)/r)
 function draw(epochs=state){
  state=epochs
  if(dialog.open||!face.clientWidth||!state.length)return
  const w=face.clientWidth
  const pitch=parseFloat(getComputedStyle(face).getPropertyValue('--squash'))
  if(lastWidth!==w||pitch!==squash){
   lastWidth=w;squash=pitch
   size(w,w*squash)
   const {tilt,d,f,offset}=window.dialLens(pitch)
   camera.aspect=1/pitch
   camera.fov=2*Math.atan(500*pitch/(f*d))*180/Math.PI
   camera.position.set(0,d*tilt,d*Math.sqrt(1-tilt**2))
   camera.lookAt(0,0,0);camera.updateProjectionMatrix()
   camera.projectionMatrix.elements[9]=offset/(500*pitch)
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
   camera.updateMatrixWorld()
  }
  hits=[]
  const scale=trainScale(w)
  for(let j=0;j<4;j++){
   const [id,p]=epochs[j],r=395-j*55,family=types[id][0],step=carStep(r,w)
   for(let k=0;k<carsPerTrain;k++){
    const train=units[j*carsPerTrain+k],rear=family>=2&&k===carsPerTrain-1
    const head=k===0||rear
    const dialModel=dialModels[family]
    const source=head?dialModel?.head:dialModel?.importedCoach
    if(train.userData.source!==source){
     train.clear()
     if(source)train.add(source.clone(true))
     train.userData.source=source
    }
    train.geometry=source?emptyGeometry:!head&&dialModel?dialModel.coach:geometry(2*family+(head?0:1))
    train.material=!head&&dialModel?dialModel.coachMaterial:mat
    const angle=p*Math.PI*2-(k+.5)*step,rad=r*Math.cos(step/2)
    const fit=!head&&!source?dialModel?.coachFit:null
    train.scale.set(scale,scale*1.13*(fit?.y??1),scale*1.09*(fit?.z??1))
    if(k<carsPerTrain-1){
     const gangway=gangways[j*(carsPerTrain-1)+k]
     gangway.visible=Boolean(dialModel)
     if(dialModel){
      const joint=p*Math.PI*2-(k+1)*step
      const height=dialModel.height*1.13*scale
      gangway.position.set(r*Math.sin(joint),height*.57,-r*Math.cos(joint))
      gangway.rotation.y=-joint
      gangway.scale.set(scale*.8,height*.65,dialModel.width*scale*.94)
      gangway.material=dialModel.jointMaterial
     }
    }
    train.rotation.y=-angle+(rear?Math.PI:0)
    train.position.set(rad*Math.sin(angle),0,-rad*Math.cos(angle))
    train.updateMatrixWorld(true)
    const end=x=>new T.Vector3(x,2,0).applyMatrix4(train.matrixWorld).project(camera)
    const a=end(-11),b=end(11)
    hits.push({id,x:500*a.x,y:-500*squash*a.y,u:500*(b.x-a.x),v:-500*squash*(b.y-a.y)})
   }
  }
  render.render(scene,camera)
 }
 function pick(e){
  const b=face.getBoundingClientRect()
  const x=((e.clientX-b.left)/b.width-.5)*1000,y=((e.clientY-b.top)/b.height-.5)*1000*squash
  let nearest=lastWidth<650?21:10,hit=null
  for(const car of hits){
   const {u,v}=car,dx=x-car.x,dy=y-car.y
   const k=Math.max(0,Math.min(1,(dx*u+dy*v)/(u*u+v*v)))
   const d=Math.hypot(dx-k*u,dy-k*v)
   if(d<nearest){nearest=d;hit=car.id}
  }
  return hit
 }
 const viewport=$('stockStage'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const title=$('stockName'),detail=$('stockDetail'),label=$('stockLabel')
 const accents=[0x587f61,0xb16642,0x557ea7,0x8097b8,0xa84b52,0xb38c50].map(color=>new T.Color(color))
 const mix=(a,b,t)=>a+(b-a)*t
 const soften=t=>t*t*t*(10-15*t+6*t*t)
 const top=new T.DirectionalLight(0xfff9ef,2.55)
 const edge=new T.DirectionalLight(0xc4dcff,1.9)
 top.position.set(-5,13,7)
 edge.position.set(4,5,-12)
 studio.add(top,edge,new T.HemisphereLight(0xb8c9df,0x343a43,.56))
 let environment
 function setupReflections(){
  if(environment)return
  const room=new T.Scene()
  room.background=new T.Color(0x151920)
  function panel(w,h,x,y,z,color,intensity){
   const material=new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity),side:T.DoubleSide})
   const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
   mesh.position.set(x,y,z)
   mesh.lookAt(0,0,0)
   room.add(mesh)
  }
  panel(30,5,-5,12,4,0xfff8eb,4)
  panel(26,2,2,7,-12,0xc4dbff,3.4)
  panel(14,5,4,1,13,0xa2bad6,.85)
  const pmrem=new T.PMREMGenerator(render)
  environment=pmrem.fromScene(room,.035)
  studio.environment=environment.texture
  pmrem.dispose()
  room.traverse(object=>{object.geometry?.dispose();object.material?.dispose()})
 }
 const models=accents.map((_,family)=>{
  const material=new T.MeshPhysicalMaterial({
   vertexColors:true,side:T.DoubleSide,roughness:.32,metalness:.26,
   clearcoat:.68,clearcoatRoughness:.24
  })
  const sweep={value:24},strength={value:0}
  const tailAxis={value:new T.Vector4(0,0,0,0)}
  material.onBeforeCompile=shader=>{
   shader.uniforms.stockTailAxis=tailAxis
   shader.uniforms.stockSweep=sweep
   shader.uniforms.stockStrength=strength
   shader.vertexShader='varying vec3 stockLocal;\n'+shader.vertexShader
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nstockLocal = position;')
   shader.fragmentShader='uniform vec4 stockTailAxis;\nvarying vec3 stockLocal;\nuniform float stockSweep;\nuniform float stockStrength;\n'+shader.fragmentShader
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
    '#include <roughnessmap_fragment>\nfloat glass = smoothstep(.004,.018,diffuseColor.b - diffuseColor.r) * (1.0 - smoothstep(.045,.12,diffuseColor.b));\nroughnessFactor = mix(roughnessFactor,.15,glass);')
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
    'float band = (stockLocal.x-stockSweep + .6*stockLocal.z)/2.5;\nfloat reflection = exp(-band*band);\noutgoingLight += vec3(.24,.27,.30)*reflection*stockStrength*(.28+.72*max(0.0,normal.y));\n#include <opaque_fragment>')
   // Opaque depth writes keep hidden wheels and interior surfaces hidden.
   // Fade premultiplied canvas pixels into the actual showroom backdrop.
   shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
    float tailFraction=dot(stockTailAxis,vec4(-vViewPosition,1.0));
    gl_FragColor *= 1.0 - 0.78*smoothstep(0.51,1.0,tailFraction);`)
  }
  const group=new T.Group()
  studio.add(group)
  return {group,sweep,strength,tailAxis,material,paint:[]}
 })
 // Preserve the GLB's natural proportions in the showroom. The clock uses
 // a separate, standardized wheelbase to follow its concentric arcs.
 function assemble(family,loaded,headLength){
  const model=models[family],{group,material,paint}=model
  group.clear()
  paint.length=0
  const head=loaded?loaded.head.clone(true):new T.Mesh(geometry(2*family),material)
  if(loaded)head.children[0].scale.setScalar(1)
  const body=loaded?.importedCoach?.clone(true)??new T.Mesh(loaded?.coach||geometry(2*family+1),loaded?.coachMaterial||material)
  const join=new T.Mesh(gangwayGeometry,loaded?.jointMaterial||gangwayMaterial)
  const fit=loaded?.coachFit
  if(!loaded?.importedCoach)body.scale.set(1,fit?.y??1,fit?.z??1)
  join.scale.set(.65,(loaded?.height??4)*.68,(loaded?.width??3.4)*.86)
  // Share materials within a train, but never tint its counterpart on the clock.
  const copies=new Map()
  for(const template of [head,body,join])template.traverse(part=>{
   if(!part.isMesh)return
   const base=part.material
   if(!copies.has(base)){
    const m=base.clone()
    m.onBeforeCompile=material.onBeforeCompile
    copies.set(base,m)
    paint.push({material:m,color:m.color.clone(),emissiveIntensity:m.emissiveIntensity})
   }
   part.material=copies.get(base)
  })
  let x=0
  const gap=.31
  const sections=[]
  for(let i=0;i<carsPerTrain;i++){
   const rear=i===carsPerTrain-1&&family>=2
   const motor=i===0||rear
   const length=motor?headLength:22
   const car=(motor?head:body).clone(true)
   car.name='car-'+(i+1)
   car.position.x=x-length/2
   if(rear)car.rotation.y=Math.PI
   group.add(car)
   x-=length
   if(i<carsPerTrain-1){
    const bellows=join.clone()
    bellows.position.set(x-gap/2,(loaded?.height??4)*.54,0)
    group.add(bellows)
    x-=gap
   }
  }
  // The narrow nose should fill the frame, without clipping a long train
  // when the viewer turns it broadside. Bound each half-metre section.
  const bins=new Map(),v=new T.Vector3()
  group.rotation.set(0,0,0)
  group.position.set(0,0,0)
  group.updateMatrixWorld(true)
  group.traverse(part=>{
   if(!part.isMesh)return
   const pts=part.geometry.attributes.position
   for(let i=0;i<pts.count;i++){
    v.fromBufferAttribute(pts,i).applyMatrix4(part.matrixWorld)
    const key=Math.floor(v.x*2)
    if(!bins.has(key))bins.set(key,new T.Box3())
    bins.get(key).expandByPoint(v)
   }
  })
  for(const {min,max} of bins.values()){
   for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z])
    sections.push(new T.Vector3(x,y,z))
  }
  model.trainLength=-x
  model.sections=sections
  model.frame=null
 }
 models.forEach((_,i)=>assemble(i,null,22))
 const nose={yaw:.538,tilt:.025},side={yaw:.055,tilt:.055}
 const diesel={yaw:.846,tilt:.025}
 const frontView=i=>i<2?diesel:nose
 function resetFront(){pose=null;({yaw,tilt}=frontView(types[selected][0]))}
 const preset=$('stockView')
 const accent=new T.Color()
 let studioFrame=0,pose=null,slide=null,shown=-1,carousel=0,lastPaint=0
 const back=$('stockBack'),hint=$('stockHint'),views=[],ray=new T.Raycaster()
 let solo=false
 function mode(value){
  solo=value
  back.hidden=!solo
  hint.textContent=solo?'拖动旋转列车':'左右滑动切换 · 点击列车独显'
  viewport.style.cursor=solo?'grab':'pointer'
  viewport.setAttribute('aria-label',solo?'拖动或按方向键旋转列车':'左右方向键切换车型，回车独显')
 }
 function isolate(i=types[selected][0]){
  if(slide||solo)return
  if(i!==types[selected][0])selected=displayEras[i]
  resetFront();mode(true);inspect()
 }
 back.onclick=()=>{resetFront();mode(false);inspect()}
 function step(d){show(displayEras[(types[selected][0]+d+6)%6])}
 function updateCopy(){
  const [,name,sub,code]=types[selected]
  shown=selected
  title.textContent=name+'  '+code
  detail.textContent=sub+' · 六节编组'
  label.textContent=labels[selected]+'  /  '+fmt(times[selected].mins)
  for(const [k,b] of Array.from($('stockYears').children).entries())
   b.setAttribute('aria-pressed',types[selected][0]===types[displayEras[k]][0])
 }
 // Off-axis perspective: solve for the shortest dolly distance at the
 // current angle, then move the principal point to frame both ends.
 const point=new T.Vector3()
 function fitTrain(model,yaw,tilt){
  const {group,sections,frame}=model
  if(frame&&frame.yaw===yaw&&frame.tilt===tilt&&frame.aspect===orbit.aspect)return frame
  group.rotation.set(tilt,-yaw,0)
  const tan=Math.tan(orbit.fov*Math.PI/360),hx=tan*orbit.aspect
  // Keep the same perspective on narrow stages by fitting against the reference width.
  const highSpeed=model!==models[0]&&model!==models[1]
  const reference=highSpeed?Math.max(1,2.96/orbit.aspect):1
  let near=-Infinity
  const positions=new Float32Array(sections.length*3)
  let n=0
  for(const v of sections){
   point.copy(v).applyQuaternion(group.quaternion)
   positions[n++]=point.x;positions[n++]=point.y;positions[n++]=point.z
   near=Math.max(near,point.z)
  }
  let xmin,xmax,ymin,ymax
  function fits(distance){
   xmin=ymin=Infinity;xmax=ymax=-Infinity
   for(let j=0;j<n;j+=3){
    const k=1/(distance-positions[j+2])
    const x=positions[j]*k/hx,y=positions[j+1]*k/tan
    if(x<xmin)xmin=x
    if(x>xmax)xmax=x
    if(y<ymin)ymin=y
    if(y>ymax)ymax=y
   }
   return xmax-xmin<(highSpeed?1.79:1.83)*reference&&ymax-ymin<1.68*reference
  }
  let lo=near+.5,hi=near+Math.max(400,200/orbit.aspect)
  for(let i=0;i<18;i++){
   const mid=(lo+hi)*.5
   if(fits(mid))hi=mid
   else lo=mid
  }
  fits(hi)
  return model.frame={yaw,tilt,aspect:orbit.aspect,distance:hi,reference,halfWidth:(xmax-xmin)*.5,x:(xmin+xmax)*.5,y:(ymin+ymax)*.5}
 }
 function inspect(now=performance.now()){
  if(!dialog.open)return
  const w=viewport.clientWidth,h=viewport.clientHeight
  if(!w||!h)return
  if(pose){
   const t=Math.min(1,Math.max(0,(now-pose.start)/850))
   const f=soften(t)
   yaw=mix(pose.a,pose.b,f)
   tilt=mix(pose.c,pose.d,f)
   if(t===1)pose=null
  }
  const t=slide?Math.min(1,Math.max(0,(now-slide.start)/(gestureControls?680:1200))):1
  const f=soften(t),current=types[selected][0]
  carousel=slide?(mix(slide.from,slide.to,f)+6)%6:current
  if(t>=.48&&shown!==selected)updateCopy()
  for(const el of [title,detail,label])el.style.opacity=Math.max(.2,Math.abs(2*t-1))
  const lower=Math.floor(carousel)
  accent.copy(accents[lower]).lerp(accents[(lower+1)%6],carousel-lower)
  dialog.style.setProperty('--stock-accent',accent.getStyle())
  const broadside=Math.abs(Math.cos(yaw))>.88
  preset.textContent=!solo?'单独查看':broadside?'车头视角':'查看全列'
  size(w,h)
  orbit.aspect=w/h
  orbit.fov=2*Math.atan(Math.tan(17*Math.PI/180)*Math.max(1,1.38/orbit.aspect))*180/Math.PI
  orbit.far=1500
  orbit.updateProjectionMatrix()
  const baseX=orbit.projectionMatrix.elements[0],baseY=orbit.projectionMatrix.elements[5]
  orbit.position.set(0,0,0)
  for(const model of models)model.group.visible=false
  // Along the same carousel as the reference, recede and rotate the
  // neighbouring sets, then draw the nearest set last in its own lens.
  views.length=0
  const offset=i=>(i-carousel+9)%6-3
  // Pack the projected silhouettes, including the last coach, before drawing.
  // Anchor the two trains crossing the centre so neither jumps at halfway.
  const row=(solo?[current]:models.map((_,i)=>i).filter(i=>Math.abs(offset(i))<2.45))
   .sort((a,b)=>offset(a)-offset(b)).map(i=>{
    const slot=offset(i),center=Math.exp(-2.8*slot*slot)
    const view=solo?{yaw,tilt}:frontView(i)
    const angle=.79+(view.yaw-.79)*center+.24*Math.sin(slot*1.6)
    const frame=fitTrain(models[i],angle,mix(.22,view.tilt,center))
    const scale=mix(.53,1,center)/frame.reference
    return {i,slot,center,frame,scale,radius:frame.halfWidth*scale,x:0}
   })
  const gap=Math.max(.055,20/w)
  for(let j=1;j<row.length;j++){
   const left=row[j-1],right=row[j]
   right.x=left.x+Math.max(.84,left.radius+right.radius+gap)
  }
  const pivot=row.findIndex(item=>item.slot>=0)
  const right=row[pivot],left=row[pivot-1]||right
  const origin=mix(right.x,left.x,right.slot)
  const visible=row.filter(item=>Math.abs(item.x-origin)<=1+item.radius)
  visible.sort((a,b)=>Math.abs(b.slot)-Math.abs(a.slot))
  for(const [k,{i,center,frame,scale,x}] of visible.entries()){
   const {group,sweep,strength,paint}=models[i]
   group.visible=true
   const shade=mix(.052,1,center)

   group.position.set(0,0,-frame.distance)
   // Project view coordinates onto the whole train, including the reversed rear cab.
   const axis=models[i].tailAxis.value
   if(solo)axis.set(0,0,0,0)
   else{
    group.updateMatrix()
    const e=group.matrix.elements
    axis.set(e[0],e[1],e[2],frame.distance*e[2]).multiplyScalar(-(i<2?1:Math.min(1,2*(1-center)))/models[i].trainLength)
   }
   for(const {material,color,emissiveIntensity} of paint){
    material.color.copy(color).multiplyScalar(shade)
    material.emissiveIntensity=emissiveIntensity*shade
    material.envMapIntensity=.86*shade
   }
   sweep.value=mix(15,-2,f)
   strength.value=t===1?0:Math.sin(Math.PI*t)*shade
   orbit.projectionMatrix.elements[0]=baseX*scale
   orbit.projectionMatrix.elements[5]=baseY*scale
   orbit.projectionMatrix.elements[8]=frame.x*scale-(x-origin)
   orbit.projectionMatrix.elements[9]=frame.y*scale+.065*(1-center)
   orbit.projectionMatrixInverse.copy(orbit.projectionMatrix).invert()
   render.autoClear=k===0
   if(k)render.clearDepth()
   render.render(studio,orbit)
   if(!solo&&t===1)views.unshift({i,group,camera:orbit.clone()})
   group.visible=false
  }
  render.autoClear=true
  if(t===1)slide=null
  lastPaint=now
  if(pose||slide){
   cancelAnimationFrame(studioFrame)
   studioFrame=requestAnimationFrame(animateStudio)
  }
 }
 function animateStudio(now){
  if(!dialog.open)return
  if((gestureControls||(!pose&&!slide))&&now-lastPaint<31)studioFrame=requestAnimationFrame(animateStudio)
  else inspect(now)
 }
 function show(id){
  if(id===selected)return
  const from=carousel,to=types[id][0]
  const previous=frontView(types[selected][0])
  selected=id
  if(solo&&!pose&&Math.abs(yaw-previous.yaw)<.001&&Math.abs(tilt-previous.tilt)<.001)resetFront()
  slide=solo||reduced.matches||from===to?null:{from,to:from+((to-from+9)%6-3),start:performance.now()}
  inspect()
 }
 function open(id=current()){
  if(dialog.open){show(id);return}
  pause()
  setupReflections()
  dialog.showModal()
  viewport.append(canvas)
  selected=id
  resetFront()
  mode(false)
  pose=slide=null
  updateCopy()
  inspect()
 }
 preset.onclick=()=>{
  if(!solo)return isolate()
  const target=Math.abs(Math.cos(yaw))>.88?frontView(types[selected][0]):side
  const delta=Math.atan2(Math.sin(target.yaw-yaw),Math.cos(target.yaw-yaw))
  if(reduced.matches){yaw=target.yaw;tilt=target.tilt}
  else pose={start:performance.now(),a:yaw,b:yaw+delta,c:tilt,d:target.tilt}
  inspect()
 }
 const liveries=[
  {'f9d259':'Gold'},
  {'eef4f6':'Enamel','244e9b':'Cobalt'},
  {'f6f8fa':'Enamel','1765bd':'Cobalt'},
  {'e0e7ed':'Enamel','1d477b':'Cobalt'},
  {'f6f8fa':'Enamel','d7162b':'Crimson'},
  {'fbf9f0':'Enamel','e3a127':'Gold','a11b22':'Crimson'}
 ]
 const loader=new window.JinghuGLTFLoader()
 const codes=['DF4B','DF11G','CRH2A','CRH380A','CR400AF','CR400BF-Z']
 codes.forEach((code,family)=>{
  loader.load('models/user-fleet/'+code+'.glb?v=revised1',({scene})=>{
   const bounds=new T.Box3().setFromObject(scene)
   const center=bounds.getCenter(new T.Vector3())
   scene.position.set(-center.x,-bounds.min.y,-center.z)
   const aligned=new T.Group()
   aligned.add(scene)
   aligned.rotation.y=Math.PI

   const dialHead=new T.Group()
   dialHead.add(aligned)
   const size=bounds.getSize(new T.Vector3())
   dialHead.children[0].scale.set(21.65/size.x,1,1)
   const materials=new Map()
   let endRoof=0,endWidth=0
   const sample=new T.Vector3()
   scene.traverse(part=>{
    if(!part.isMesh)return
    materials.set(part.material.name.split('.')[0],part.material)
    const points=part.geometry.getAttribute('position')
    for(let i=0;i<points.count;i++){
     sample.fromBufferAttribute(points,i)
     if(sample.x<bounds.max.x-.65)continue
     endRoof=Math.max(endRoof,sample.y-bounds.min.y)
     endWidth=Math.max(endWidth,Math.abs(sample.z-center.z))
    }
   })
   const enamel=materials.get('Enamel')
   const coach=geometry(2*family+1).clone()
   const coachMaterial=enamel.clone()
   coachMaterial.color.set(0xffffff)
   coachMaterial.vertexColors=true
   const jointMaterial=enamel.clone()
   if(family===0)jointMaterial.color.setHex(0x1b4c37)
   else jointMaterial.color.multiplyScalar(.67)
   const colors=coach.getAttribute('color')
   const palette={...liveries[family],'11283c':'Windshield','425163':'Steel'}
   const replacements=new Map(Object.entries(palette).map(([hex,name])=>[hex,materials.get(name)?.color]))
   const color=new T.Color()
   for(let i=0;i<colors.count;i++){
    color.fromBufferAttribute(colors,i)
    const next=replacements.get(color.getHexString())
    if(next)colors.setXYZ(i,next.r,next.g,next.b)
   }
   const vertices=coach.getAttribute('position')
   let coachRoof=0,coachHalfWidth=0
   // Compare the roof and sides at the carriage ends, away from roof equipment.
   for(let i=0;i<vertices.count;i++){
    if(Math.abs(vertices.getX(i))<9)continue
    coachRoof=Math.max(coachRoof,vertices.getY(i))
    coachHalfWidth=Math.max(coachHalfWidth,Math.abs(vertices.getZ(i)))
   }
   const height=endRoof||size.y,width=endWidth?2*endWidth:size.z
   const coachFit={y:height/coachRoof,z:width/(2*coachHalfWidth)}
   dialModels[family]={head:dialHead,coach,coachMaterial,jointMaterial,coachFit,height,width}
   function refreshTrain(){
    assemble(family,dialModels[family],size.x)
    if(dialog.open)inspect()
    else draw()
   }
   refreshTrain()
   if(['DF4B','CRH2A','CR400BF-Z'].includes(code)){
    loader.load('models/user-fleet/'+code+'-coach.glb',({scene:carriage})=>{
     const bounds=new T.Box3().setFromObject(carriage)
     const center=bounds.getCenter(new T.Vector3())
     const length=bounds.max.x-bounds.min.x
     if(!Number.isFinite(length)||length<=0)return
     const coach=new T.Group()
     carriage.position.set(-center.x,-bounds.min.y,-center.z)
     coach.add(carriage)
     coach.scale.x=22/length
     dialModels[family].importedCoach=coach
     refreshTrain()
    },undefined,error=>console.warn('无法加载车厢模型 '+code,error))
   }
  },undefined,error=>console.warn('无法加载列车模型 '+code,error))
 })
 $('stockOpen').onclick=()=>open(displayEras[0])
 $('stockExit').onclick=()=>dialog.close()
 dialog.onclose=()=>{cancelAnimationFrame(studioFrame);drag=pose=null;face.append(canvas);lastWidth=0;drag=null;draw()}
 for(const i of displayEras){
  const button=document.createElement('button');button.textContent=labels[i]
  button.onclick=()=>show(i);$('stockYears').append(button)
 }
 viewport.onpointerdown=e=>{pose=null;if(e.isTrusted)viewport.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,tilt]}
 viewport.onpointermove=e=>{
  if(!drag||!solo)return
  yaw=drag[2]-(e.clientX-drag[0])*.006
  tilt=Math.max(.025,Math.min(1.43,drag[3]+(e.clientY-drag[1])*.005));inspect()
 }
 viewport.onpointerup=e=>{
  if(!drag)return
  const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
  drag=null
  if(solo||slide)return
  if(Math.abs(dx)>34&&Math.abs(dx)>Math.abs(dy))return step(dx<0?1:-1)
  if(Math.hypot(dx,dy)>8)return
  const b=viewport.getBoundingClientRect()
  const uv=new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height)
  for(const {i,camera,group} of views){
   ray.setFromCamera(uv,camera)
   if(ray.intersectObject(group,true).length){isolate(i);return}
  }
 }
 viewport.onpointercancel=viewport.onlostpointercapture=()=>{drag=null}
 dialog.addEventListener('jinghu:gesture-model',event=>{
  if(!dialog.open||![-1,1].includes(event.detail))return
  const direction=event.detail
  step(direction)
  if(solo&&!reduced.matches)canvas.animate(
   [{translate:direction*28+'px 0',opacity:.55},{translate:'0 0',opacity:1}],
   {duration:330,easing:'cubic-bezier(.2,.75,.25,1)'}
  )
  window.journeyAudio?.play('tap')
 })
 viewport.onkeydown=e=>{
  if(!solo){
   if(e.key==='Enter'||e.key===' '){e.preventDefault();isolate()}
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
   return
  }
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
  e.preventDefault();pose=null
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowLeft'?.14:-.14
  else tilt=Math.max(.025,Math.min(1.43,tilt+(e.key==='ArrowUp'?.11:-.11)))
  inspect()
 }
 new ResizeObserver(()=>{if(dialog.open)inspect();else{lastWidth=0;draw()}}).observe(viewport)
 window.addEventListener('resize',()=>{lastWidth=0;if(dialog.open)inspect();else draw()})
 return {draw,pick,open,trainSpan:r=>carsPerTrain*carStep(r,face.clientWidth)}
}
