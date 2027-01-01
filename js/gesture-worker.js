let tracker
const vendor=new URL('../vendor/mediapipe/',self.location.href)

self.onmessage=async ({data})=>{
 try{
  if(data.type==='init'){
   const {FilesetResolver,HandLandmarker}=await import('../vendor/mediapipe/vision_bundle.mjs')
   const files=await FilesetResolver.forVisionTasks(new URL('wasm',vendor).href)
   tracker=await HandLandmarker.createFromOptions(files,data.options)
   self.postMessage({type:'ready'})
   return
  }
  const {bitmap,at}=data
  try{
   const {landmarks}=tracker.detectForVideo(bitmap,at)
   self.postMessage({type:'result',landmarks,at})
  }finally{bitmap.close()}
 }catch(error){
  self.postMessage({type:'error',message:String(error)})
 }
}
