import {planCombat,readCombat} from '../../src/api/index.js'
import {cutPlan} from '../../src/combat/space/cutPlan.js'
import {shotPlan} from '../../src/combat/space/shotPlan.js'
import {sampleRate} from '../../src/combat/space/sound.js'
import {stereo} from './sound.mjs'

// Cut on movement and keep the roles on screen across a return volley.
// Times are local to the same battles the viewer can open in the editor.
export const shots=[
  [90009,.08,2.88],[90002,2.24,4.85],[90009,3.8,6.65],
  [90016,.21,4.22],[90014,2.02,6.82],[90016,5.57,7.88],
  [90008,.34,2.93],[90015,2.36,4.65],[90008,4.17,5.78],[90015,6.05,9.37],
  [90012,.13,3.47],[90013,1.36,4.75],[90011,2.05,3.88],[90013,5.13,7.27],
  [90012,4.85,7.78],[90010,3.43,5.04],[90011,8.05,10.18],[90010,5.25,10.83]
]
export function sequence(rows,fps=60,edits=shots){
  let frames=0
  const cuts=edits.map(([id,start,end])=>{
    const row=rows.find(r=>r.id===id)
    const combat=readCombat(new URLSearchParams(row?.query))
    if(!row||combat?.type!=='space')throw Error('Missing battle '+id)
    const plan=planCombat(combat)
    const count=Math.round((end-start)*fps)
    if(!(start>=0&&count>0&&start+(count-1)/fps<=plan.duration))throw Error('Bad cut '+id)
    const boundaries=cutPlan(plan,shotPlan(plan)).flatMap(c=>[c.start/plan.rate,c.end/plan.rate])
    const shutter={seconds:.4/fps,cuts:[0,...boundaries,plan.duration]}
    const cut={id,combat,plan,start,at:frames/fps,count,shutter}
    frames+=count
    return cut
  })
  return {cuts,frames,fps,duration:frames/fps}
}

// Let the previous sound finish across the edit while the next one
// fades in. Convert from absolute frame positions to avoid sample drift.
export function soundtrack({cuts,duration},render=stereo){
  const n=Math.round(duration*sampleRate),fade=Math.round(sampleRate*.136)
  const pcm=new Float32Array(2*n)
  for(const [index,cut] of cuts.entries()){
    const [left,right]=render(cut.plan)
    const offset=Math.round(cut.start*sampleRate)
    const at=Math.round(cut.at*sampleRate)
    const until=Math.round((cuts[index+1]?.at??duration)*sampleRate)
    const end=Math.min(n,until+fade,at+left.length-offset)
    for(let i=at;i<end;i++){
      const source=offset+i-at
      const gain=Math.min(1,(i-at)/fade,(end-i)/fade,(n-i)/(sampleRate*.51))
      pcm[2*i]+=left[source]*gain
      pcm[2*i+1]+=right[source]*gain
    }
  }
  return pcm
}
