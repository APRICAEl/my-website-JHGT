const stock=['CR400BF-Z','CR400BF-Z-coach'].map(name=>{
 const img=new Image();img.src='assets/'+name+'.png';return img
})
async function loadStock(){
 const T=window.THREE,loader=new window.JinghuGLTFLoader()
 const scenes=await Promise.all(['CR400BF-Z','CR400BF-Z-coach'].map(async name=>(await loader.loadAsync('models/user-fleet/'+name+'.glb')).scene))
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
 renderer.setSize(800,224)
 if('outputColorSpace' in renderer)renderer.outputColorSpace=T.SRGBColorSpace
 else renderer.outputEncoding=T.sRGBEncoding
 scenes.forEach((model,j)=>{
 const bounds=new T.Box3().setFromObject(model),mid=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
 model.position.copy(mid).multiplyScalar(-1)
 const obj=new T.Group(),world=new T.Scene()
 obj.add(model);if(!j)obj.rotation.y=Math.PI
 const camera=new T.OrthographicCamera(-.51,.51,.1428,-.1428,.01,30)
 camera.position.set(0,3,5);camera.lookAt(0,0,0)
 obj.scale.set(1/size.x,1/22,1/22)
 const sun=new T.DirectionalLight(0xfff9e9,2.1);sun.position.set(2,5,4)
 world.add(obj,new T.HemisphereLight(0xffffff,0xc7d7ff,1.8),sun)
 renderer.render(world,camera)
 const image=document.createElement('canvas');image.width=800;image.height=224
 image.getContext('2d').drawImage(renderer.domElement,0,0)
 stock[j]=image
 model.traverse(n=>{if(n.isMesh){n.geometry.dispose();n.material.dispose()}})
 })
 renderer.dispose()
}
loadStock().catch(e=>console.warn('使用列车模型预渲染图',e))
