// Stream the supplied recordings at their original rate. A five-minute
// stereo buffer alone would occupy more than 110 MiB on a phone.
const root='./assets/audio/starfield/'
export const portTheme={file:'fleet-march-to-the-frontier.mp3',gain:.68}
export const battleThemes=[
  {file:'cosmic-armada.mp3',gain:.51},
  {file:'armada-final.mp3',gain:.46},
  {file:'galactic-war-finale.mp3',gain:.50}
]
const fade=1.6

type ScorePlayer=Pick<HTMLAudioElement,'paused'|'duration'|'ended'|'currentTime'|'play'|'pause'|'load'|'removeAttribute'> &
  Partial<Pick<HTMLAudioElement,'preload'|'src'|'onerror'|'onended'|'ontimeupdate'>>

export function createScore(ctx,destination,wins=0,media:()=>ScorePlayer=()=>new Audio()){
  if(!ctx.createMediaElementSource)return
  const level=ctx.createGain(),duck=ctx.createGain()
  level.gain.value=0
  level.connect(duck).connect(destination)
  const players=new Set<{song:ScorePlayer,starting?:Promise<unknown>}>(),failed=new Set()
  let live,pending,flight,desired=portTheme,cursor=wins%battleThemes.length
  let held=true,closed=false

  function release(slot){
    if(!players.delete(slot))return
    slot.starting=null
    clearTimeout(slot.timer)
    const {song,source,gain}=slot
    song.onerror=song.onended=song.ontimeupdate=null
    song.pause()
    song.removeAttribute('src')
    song.load()
    source.disconnect()
    gain.disconnect()
  }
  function retire(){
    if(!live)return
    const old=live
    live=null
    old.gain.gain.setTargetAtTime(0,ctx.currentTime,fade/5)
    old.timer=setTimeout(()=>release(old),fade*1000)
  }
  function nextBattle(){
    for(let i=0;i<battleThemes.length;i++){
      const track=battleThemes[cursor++%battleThemes.length]
      if(!failed.has(track))return track
    }
  }
  function missing(slot){
    if(!players.has(slot)||slot!==pending&&slot!==live)return
    failed.add(slot.track)
    if(live===slot)live=null
    if(pending===slot)pending=null
    release(slot)
    if(flight&&desired===slot.track)desired=nextBattle()
    sync()
  }
  function begin(slot){
    if(slot.starting||!slot.song.paused)return
    // A quick background/foreground pair can interrupt one play promise
    // and start another on the same element before the first one settles.
    const request=slot.starting={}
    const started=()=>{
      if(slot.starting!==request)return
      slot.starting=null
      if(held||closed||pending!==slot||slot.song.paused)return
      // Keep the previous song audible until the new stream has data.
      retire()
      live=slot
      pending=null
      slot.gain.gain.setTargetAtTime(slot.track.gain,ctx.currentTime,fade/5)
    }
    const blocked=error=>{
      if(slot.starting!==request)return
      slot.starting=null
      // Mobile autoplay policy can require another tap after an interruption.
      if(error.name!=='AbortError'&&error.name!=='NotAllowedError')missing(slot)
    }
    try{Promise.resolve(slot.song.play()).then(started,blocked)}
    catch(error){blocked(error)}
  }
  function open(track){
    const song=media(),source=ctx.createMediaElementSource(song),gain=ctx.createGain()
    gain.gain.value=0
    source.connect(gain).connect(level)
    const slot={track,song,source,gain}
    players.add(slot)
    pending=slot
    song.onerror=()=>missing(slot)
    song.ontimeupdate=song.onended=()=>{
      if(slot!==live||held||pending)return
      if(!song.ended&&(!Number.isFinite(song.duration)||song.duration<=fade||song.duration-song.currentTime>fade))return
      desired=flight?nextBattle():portTheme
      sync(true)
    }
    song.preload='auto'
    song.src=root+track.file
    begin(slot)
  }
  function sync(repeat=false){
    if(closed)return
    if(pending&&pending.track!==desired){
      release(pending)
      pending=null
    }
    if(held)return
    if(!desired||failed.has(desired)){retire();return}
    if(pending){begin(pending);return}
    if(!repeat&&live?.track===desired){begin(live);return}
    // An immediate retry may interrupt an earlier crossfade.
    for(const slot of players)if(slot!==live)release(slot)
    try{open(desired)}catch{retire()}
  }
  function scene(battle){
    if(flight===battle)return
    flight=battle
    desired=battle?nextBattle():portTheme
    sync()
  }
  function volume(value,paused){
    if(closed)return
    held=paused||value===0
    level.gain.setTargetAtTime(held?0:value,ctx.currentTime,.028)
    if(held){
      for(const slot of players){
        slot.starting=null
        slot.song.pause()
      }
    }else sync()
  }
  function accent(strong){
    if(closed||held)return
    const t=ctx.currentTime
    duck.gain.cancelScheduledValues(t)
    duck.gain.setTargetAtTime(strong?.46:.68,t,.035)
    duck.gain.setTargetAtTime(1,t+(strong?.58:.19),.42)
  }
  function dispose(){
    closed=true
    for(const slot of players)release(slot)
    live=pending=flight=null
    level.disconnect()
    duck.disconnect()
  }
  return {scene,volume,accent,dispose}
}
