// A single audio bus lives in the main page. The dial iframe can come and go
// while a train pass or a button release is still audible.
;(() => {
  function createBus() {
    const Audio = window.AudioContext || window.webkitAudioContext
    let ctx, output
    const buffers = new Map(), playing = new Map(), last = new Map()
    const sources = ['switch','pass','settle','reference-scan','close-rail-pass','highspeed-running'].map(name => {
      const file = fetch('assets/audio/'+name+'.wav?v=soft15').then(r => r.ok ? r.arrayBuffer() : null).catch(()=>null)
      return {name,file}
    })
    // The parent owns a single loop across the map and dial.
    const track=document.currentScript?.dataset.music
    const music=document.getElementById('journeyMusic')||(track?new window.Audio(track):null)
    function resumeMusic(){
      if(music && music.paused && !document.hidden)return music.play().catch(()=>{})
    }
    let running=false, pendingTrain=null
    function syncRolling(){
      if(!running||document.hidden){stop('highspeed-running');updateMusicLevel();return}
      if(ctx?.state!=='running'||playing.has('highspeed-running'))return
      buffers.get('highspeed-running')?.then(buffer=>{
        if(!buffer||!running||document.hidden||ctx.state!=='running'||playing.has('highspeed-running'))return
        const source=ctx.createBufferSource(),gain=ctx.createGain()
        source.buffer=buffer
        source.loop=true
        gain.gain.setValueAtTime(0,ctx.currentTime)
        gain.gain.linearRampToValueAtTime(.32,ctx.currentTime+.22)
        updateMusicLevel()
        source.connect(gain);gain.connect(output)
        playing.set('highspeed-running',{source,gain})
        source.onended=()=>{source.disconnect();gain.disconnect()}
        source.start()
      })
    }
    function run(on){
      if(running===on)return
      running=on
      if(on)unlock()
      syncRolling()
    }
    function updateMusicLevel(){
      if(music)music.volume=(pendingTrain||playing.has('close-rail-pass')) ? .38 : running ? .60 : .85
    }
    if(music){
      music.loop=true
      music.volume=.85
      window.addEventListener('pageshow',resumeMusic)
      resumeMusic()
    }
    function unlock(){
      if(document.hidden) return
      resumeMusic()
      syncRolling()
      if(!Audio)return
      try {
        if(!ctx){
          ctx = new Audio({latencyHint:'interactive'})
          ctx.addEventListener('statechange',()=>{syncScan();syncRolling();syncTrain()})
          output = ctx.createGain()
          output.connect(ctx.destination)
          for(const {name,file} of sources){
            buffers.set(name,file.then(data=>data && ctx.decodeAudioData(data)).catch(()=>null))
          }
        }
        if(ctx.state!=='running')ctx.resume().catch(()=>{})
      } catch {}
    }
    // Keep the sweep on the animation clock even if autoplay unlocks late.
    let scanStart=null,scanDuration=0
    function scan(at,duration=0){
      stop('scan')
      scanStart=at==null?null:at
      scanDuration=duration
      if(scanStart!==null){unlock();syncScan()}
    }
    function syncScan(){
      if(scanStart===null||ctx?.state!=='running'||document.hidden)return
      const start=scanStart,duration=scanDuration
      buffers.get('reference-scan')?.then(buffer=>{
        if(!buffer||scanStart!==start||document.hidden||ctx.state!=='running')return
        scanStart=null
        const elapsed=(performance.now()-start)/1000
        const rate=duration>0?buffer.duration/duration:1
        if(elapsed*rate>=buffer.duration)return
        const source=ctx.createBufferSource(),gain=ctx.createGain()
        const when=ctx.currentTime+Math.max(0,-elapsed)
        source.buffer=buffer
        source.playbackRate.value=rate
        gain.gain.setValueAtTime(0,when)
        gain.gain.linearRampToValueAtTime(.37,when+.045)
        source.connect(gain);gain.connect(output)
        playing.set('scan',{source,gain})
        source.onended=()=>{
          if(playing.get('scan')?.source===source)playing.delete('scan')
          source.disconnect();gain.disconnect()
        }
        source.start(when,Math.max(0,elapsed)*rate)
      })
    }
    document.addEventListener("visibilitychange",()=>document.hidden?pause():(resumeMusic(),syncScan(),syncRolling(),syncTrain()))
    function stop(id){
      const old=playing.get(id)
      if(!old)return
      playing.delete(id)
      const now=ctx.currentTime
      old.gain.gain.setTargetAtTime(0,now,.006)
      old.source.stop(now+.035)
    }
    const cues = {
      tap: ['switch',.40,1,52],
      tick: ['switch',.18,1.65,85],
      arrive: ['settle',.055,.96,1250],
      glide: ['pass',.065,2.45,500],
    }
    function play(kind,duration,direction=1){
      if(kind==='train'){
        pendingTrain={start:performance.now(),duration:duration||1.85,direction:direction<0?-1:1}
        unlock()
        syncTrain()
        return
      }
      if(!ctx||document.hidden||!cues[kind]||(kind==='arrive'&&ctx.state!=='running'))return
      const [name,volume,defaultRate,interval]=cues[kind], when=performance.now()
      if(when-(last.get(name)??-Infinity)<interval)return
      last.set(name,when)
      buffers.get(name)?.then(buffer=>{
        if(!buffer||document.hidden||last.get(name)!==when||performance.now()-when>360)return
        stop(name)
        const source=ctx.createBufferSource(),gain=ctx.createGain()
        source.buffer=buffer
        const rate=duration>0?buffer.duration/duration:defaultRate
        source.playbackRate.value=rate
        gain.gain.value=volume
        source.connect(gain)
        let end=gain
        if((name==='pass')&&ctx.createStereoPanner){
          const pan=ctx.createStereoPanner()
          pan.pan.setValueAtTime(-.55,ctx.currentTime)
          pan.pan.linearRampToValueAtTime(.55,ctx.currentTime+buffer.duration/rate)
          gain.connect(pan);end=pan
        }
        end.connect(output)
        playing.set(name,{source,gain})
        source.onended=()=>{
          if(playing.get(name)?.source===source)playing.delete(name)
          source.disconnect();gain.disconnect();end.disconnect()
        }
        source.start()
      }).catch(()=>{})
    }
    function syncTrain(){
      const cue=pendingTrain
      if(!cue||document.hidden||ctx?.state!=='running')return
      buffers.get('close-rail-pass')?.then(buffer=>{
        if(pendingTrain!==cue||document.hidden||ctx.state!=='running')return
        pendingTrain=null
        const elapsed=(performance.now()-cue.start)/1000
        if(!buffer||elapsed>=cue.duration)return
        stop('close-rail-pass')
        const source=ctx.createBufferSource(),gain=ctx.createGain()
        source.buffer=buffer
        const rate=buffer.duration/cue.duration
        source.playbackRate.value=rate
        gain.gain.value=.82
        source.connect(gain)
        const pan=ctx.createStereoPanner?.()
        if(pan){
          const progress=elapsed/cue.duration
          const crossing=.41
          const panAt=p=>cue.direction*.82*(p<crossing ? p/crossing-1 : (p-crossing)/(1-crossing))
          pan.pan.setValueAtTime(panAt(progress),ctx.currentTime)
          if(progress<crossing)pan.pan.linearRampToValueAtTime(0,ctx.currentTime+cue.duration*crossing-elapsed)
          pan.pan.linearRampToValueAtTime(panAt(1),ctx.currentTime+cue.duration-elapsed)
          gain.connect(pan);pan.connect(output)
        }else gain.connect(output)
        playing.set('close-rail-pass',{source,gain})
        updateMusicLevel()
        source.onended=()=>{
          if(playing.get('close-rail-pass')?.source===source)playing.delete('close-rail-pass')
          source.disconnect();gain.disconnect();pan?.disconnect()
          updateMusicLevel()
        }
        source.start(0,elapsed*rate)
      })
    }
    function stopPass(){
      pendingTrain=null
      stop('close-rail-pass')
      updateMusicLevel()
    }
    function silence(){
      pendingTrain=null
      last.clear()
      for(const id of playing.keys())stop(id)
    }
    function pause(){
      music?.pause()
      silence()
    }
    window.addEventListener('pagehide',pause)
    function openingReady(){
      if(!music||document.hidden)return Promise.resolve()
      return new Promise(resolve=>{
        const timer=setTimeout(resolve,1200)
        music.play().then(finish,finish)
        function finish(){clearTimeout(timer);resolve()}
      })
    }
    return {play,unlock,scan,run,openingReady,stopPass}
  }
  let bus
  try { if(parent!==window)bus=parent.journeyAudio }catch{}
  bus ||= createBus()
  if(!bus)return
  window.journeyAudio=bus
  for(const type of ['pointerdown','pointerup','keydown','click']){
    document.addEventListener(type,bus.unlock,{capture:true,passive:true})
  }
  document.addEventListener('click',event=>{
    const target=event.target.closest('button,a[href],[role=button],[role=option],summary')
    if(!target||target.disabled||target.getAttribute('aria-disabled')==='true')return
    bus.play('tap')
    if(target.matches('#backAtlas,#toCity,#playtime[aria-label="继续播放"],#cityReplay'))bus.play('glide')
  },true)
  document.addEventListener('change',event=>{
    if(event.target.matches('select'))bus.play('tap')
  },true)
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&document.querySelector('dialog[open]:not(#dialWindow)'))bus.play('tap')
  },true)
})()
