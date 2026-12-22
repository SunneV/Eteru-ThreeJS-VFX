// Sample the browser frame clock. A short cluster of slow frames matters
// even when the average stays high, while a single hitch must not resize
// the render targets. Back off when a trial tier immediately overloads.
// Levels under zero belong to phones: the detail of Low in fewer pixels.
export const HANDHELD={start:0,least:-2,most:1}
export function createQualityController({start=2,least=0,most=2}={}){
  let frames=0,seconds=0,longest=0,late=0,stable=0,trial=0,wait=6,level=start,mode='auto',fps=0
  function sample(dt){
    if(!Number.isFinite(dt)||dt<=0||dt>1)return false
    frames++
    seconds+=dt
    longest=Math.max(longest,dt)
    if(dt>1/45)late++
    if(seconds<1.1)return false
    fps=frames/seconds
    const sustained=(frames-1)/(seconds-longest)
    const pressure=sustained<52||late>=4&&late>frames*.12
    const smooth=fps>=59&&late<=1
    frames=seconds=longest=late=0
    if(mode!=='auto')return false
    if(pressure&&level>least){
      if(trial)wait=Math.min(48,wait*2)
      trial=stable=0
      level--
      return true
    }
    if(trial>0){
      trial--
      if(!trial)wait=6
    }
    stable=smooth?stable+1:0
    if(level<most&&stable>=wait){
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
    wait=6
  }
  return {sample,set,get lod(){return Math.max(0,level)},get relief(){return Math.max(0,-level)},get fps(){return fps}}
}
