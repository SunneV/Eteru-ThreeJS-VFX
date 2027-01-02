// Shared helpers for contact hooks of kinds (descriptor field `contacts`).
// Spans are the decay of the camera and light response in seconds.
export const decay={cut:.16,impact:.22,blast:.36,wave:.34,quake:.4,splash:.25}
export const contact=(at,type,power,span,x=0,y=0)=>({at,type,power,span,x,y})
// A cue with the decay of its type; strong cues decay more slowly.
export function cue(at,type,power,x=0,y=0){
  return {at,type,power:Math.min(1.5,power),span:decay[type]*(.7+.3*power),x,y}
}
// Fold simultaneous impacts into the strongest pulse instead of multiplying
// camera movement for a burst of closely spaced strokes.
export function foldCues(s,cues){
  const result=[]
  for(const c of cues.sort((a,b)=>a.at-b.at)){
    const prev=result.at(-1)
    if(prev&&(c.at-prev.at)*s.duration<.195){
      if(c.power>prev.power)result[result.length-1]=c
    }else result.push(c)
  }
  return result
}
// Stroke windows to rotated cues. `shift` is a scatter added to every onset.
export function phrases(windows,table,shift=0){
  const cues=[]
  for(const {start,span,shape,rotation=0} of windows){
    const gesture=table[shape]
    if(!gesture)continue
    const [delay,type,power,x=0,y=0]=gesture
    const a=rotation*Math.PI/180
    const at=start+span*delay+shift
    cues.push(cue(at,type,power,x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)))
  }
  return cues
}
// Force scores: contacts collected with add(at, type, amount, x, y) and
// reduced to the strongest beats by beats(gap).
const limit=x=>Math.min(1,Math.max(-1,x))
export function forces(s){
  const events=[]
  const add=(at,type,amount,x=0,y=0)=>{
    if(!(at>0&&at<1)||amount<.2)return
    const power=Math.min(1.5,amount)
    events.push({at,type,power,span:decay[type]*(.7+.3*power),x:limit(x),y:limit(y)})
  }
  // Opposing contacts on one frame and clusters of micro-impacts should not
  // generate several additive camera kicks. Prefer the strongest actual beat.
  const beats=gap=>{
    const selected=[]
    for(const event of events.sort((a,b)=>b.power-a.power)){
      const near=selected.find(e=>Math.abs(e.at-event.at)*(s.duration||3)<gap)
      if(!near)selected.push(event)
      else if(Math.abs(near.at-event.at)<.004){
        near.x=(near.x+event.x)*.5
        near.y=(near.y+event.y)*.5
      }
    }
    return selected.sort((a,b)=>a.at-b.at)
  }
  return {add,beats}
}
export const classicLook=s=>s.style==='stylized'||(s.style==='toon'||s.style==='cartoon')
