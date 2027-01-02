// The pilot interface and flight clock never share the 3D resolution scale.
// The bottom rung is a safety net for auto mode on a slow graphics device.
export const graphicsModes=['auto','eco','medium','high']
export const graphicsMode=value=>graphicsModes.includes(value)?value:'auto'
const bands=[
  {name:'low',scale:.53,pixels:405000,density:.21},
  {name:'eco',scale:.72,pixels:817000,density:.39},
  {name:'medium',scale:.88,pixels:1430000,density:.68},
  {name:'high',scale:1,pixels:2950000,density:1}
]

export function graphicsQuality(mode='auto',device:{hardwareConcurrency?:number,deviceMemory?:number}=globalThis.navigator){
  const cores=device?.hardwareConcurrency??8,ram=device?.deviceMemory??8
  const initial=cores<=2||ram<=2?1:cores<=4||ram<=4?2:3
  let chosen,level,elapsed,slow,fast,count,good,overload,quiet
  function reset(){
    elapsed=slow=fast=count=0
  }
  function change(index,delay){
    level=index
    quiet=delay
    good=overload=0
    reset()
  }
  function select(value){
    chosen=graphicsMode(value)
    change(chosen==='auto'?initial:graphicsModes.indexOf(chosen),700)
  }
  select(mode)
  // The WebGL context and baked sky live for the whole session. Compare
  // requested launch profiles separately from transient auto adjustments.
  const startup=level
  const antialias=startup>1
  const skyScale=startup===1?.5:startup===2?.75:1
  // Windows span real frame time, independent of tactical slow motion.
  // Ignore tab suspension and isolated stalls. A remote desktop locked
  // to a stable 30 Hz is not an overload signal.
  function sample(ms){
    if(chosen!=='auto'||ms<=0||ms>1000||!Number.isFinite(ms))return false
    if(quiet>0){quiet-=ms;return false}
    elapsed+=ms
    count++
    if(ms>38)slow++
    if(ms<24)fast++
    if(elapsed<900||count<5)return false
    const struggling=slow/count>.32
    overload=struggling?overload+1:0
    good=fast/count>.89&&slow/count<.05?good+1:0
    const stalled=elapsed/count>71&&slow/count>.7
    reset()
    if(level>0&&(overload>=2||stalled)){
      change(Math.max(0,level-(stalled?2:1)),900)
      return true
    }
    if(level<3&&good>=9){
      change(level+1,2500)
      return true
    }
    return false
  }
  function ratio(width,height,dpr=1){
    const {scale,pixels}=bands[level]
    // Preserve native pixels in narrow windows where the cost is small.
    const area=Math.max(1,width*height)
    const native=Math.min(dpr||1,1.65)
    const floor=Math.min(native,Math.sqrt((level?272000:175000)/area))
    return Math.max(floor,Math.min(native*scale,Math.sqrt(pixels/area)))
  }
  return {sample,select,ratio,antialias,skyScale,
    get pending(){return startup!==(chosen==='auto'?initial:graphicsModes.indexOf(chosen))},
    get mode(){return chosen},
    get level(){return bands[level].name},
    get density(){return bands[level].density}}
}
