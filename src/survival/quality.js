// Sample the browser frame clock. A short cluster of slow frames matters
// even when the average stays high, while a single hitch must not resize
// the render targets. Back off when a trial tier immediately overloads.
// Levels under zero belong to phones: the detail of Low in fewer pixels.
// A phone also decides twice as fast, takes two steps at once when a fight
// halves its rate, and on Low still sheds pixels instead of frames. A level
// that failed there once is left alone for longer each time: every return
// to it would cost another series of slow frames in the next fight.
export const HANDHELD={start:0,least:-2,most:1,period:.55,caution:3}
export function createQualityController({start=2,least=0,most=2,period=1.1,caution=0}={}){
  const calm=6*1.1/period
  let frames=0,seconds=0,longest=0,late=0,stable=0,trial=0,wait=calm,level=start,mode='auto',fps=0
  function sample(dt){
    if(!Number.isFinite(dt)||dt<=0||dt>1)return false
    frames++
    seconds+=dt
    longest=Math.max(longest,dt)
    if(dt>1/45)late++
    if(seconds<period)return false
    fps=frames/seconds
    const sustained=(frames-1)/(seconds-longest)
    const pressure=sustained<52||late>=4*period/1.1&&late>frames*.12
    const smooth=fps>=59&&late<=1
    const steps=period<1&&sustained<36?2:1
    frames=seconds=longest=late=0
    if(mode!=='auto'&&!(mode==='low'&&least<0))return false
    if(pressure&&level>least){
      if(caution)wait=Math.min(36*calm,wait*caution)
      else if(trial)wait=Math.min(8*calm,wait*2)
      trial=stable=0
      level=Math.max(least,level-steps)
      return true
    }
    if(trial>0){
      trial--
      if(!trial&&!caution)wait=calm
    }
    stable=smooth?stable+1:0
    if(level<(mode==='low'?-1:most)&&stable>=wait){
      level++
      stable=0
      trial=3
      return true
    }
    return false
  }
  function set(value){
    mode=value
    level=({low:Math.max(least,-1),medium:1,high:2})[value]??Math.min(level,most)
    frames=seconds=longest=stable=trial=late=0
    wait=calm
  }
  return {sample,set,get lod(){return Math.max(0,level)},get relief(){return Math.max(0,-level)},get fps(){return fps}}
}
