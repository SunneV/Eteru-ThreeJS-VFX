const unit=t=>Math.max(0,Math.min(1,t))

export function buildTimeWarp(warps,duration){
  const list=(warps??[]).slice().sort((a,b)=>a.at[0]-b.at[0])
  if(!list.length){
    return {
      simDuration:duration,
      displayToSim:t=>Math.max(0,t),
      rateAt:()=>1,
      segments:[{a:0,b:1,rate:1,simA:0,simB:duration}]
    }
  }
  const cuts=new Set([0,1])
  for(const w of list){cuts.add(unit(w.at[0]));cuts.add(unit(w.at[1]))}
  const sorted=[...cuts].sort((a,b)=>a-b)
  const segments=[]
  const ramps=[]
  let simAcc=0,cursor=0
  for(let i=0;i<sorted.length-1;i++){
    const a=sorted[i],b=sorted[i+1],mid=(a+b)*.5
    if(b-a<1e-6)continue
    // Sorted starts and increasing midpoints preserve first-match priority
    // even for overlapping or nested intervals with equal start times.
    while(cursor<list.length&&list[cursor].at[1]<mid)cursor++
    const next=list[cursor]
    const active=next&&mid>=next.at[0]&&mid<=next.at[1]?next:undefined
    const rate=active?active.rate:1
    const dtSim=(b-a)*duration*rate
    segments.push({a,b,rate,simA:simAcc,simB:simAcc+dtSim,label:active?.label})
    ramps.push(Math.max(0,active?.rampSeconds??0))
    simAcc+=dtSim
  }
  return {simDuration:simAcc,...warpClock(segments,ramps,duration),segments}
}

// Ease velocity through an authored slow-motion boundary without shifting
// the timestamp of any key. Each side occupies at most half a segment.
export function warpClock(segments,ramps,duration){
  const joins=segments.map((right,i)=>{
    if(!i)return null
    const left=segments[i-1]
    const radius=Math.min(Math.max(ramps[i],ramps[i-1]),(left.b-left.a)*duration/2,(right.b-right.a)*duration/2)
    if(!radius)return null
    // A harmonic mean bounds the correction on the slower side.
    return {at:right.a*duration,radius,rate:2*left.rate*right.rate/(left.rate+right.rate)}
  })
  function evaluate(seconds,derivative){
    const t=Math.max(0,seconds)
    // The left segment owns the exact boundary, also on reverse seeks.
    let i=0,end=segments.length
    while(i<end){
      const mid=(i+end)>>>1
      if(t<=segments[mid].b*duration)end=mid
      else i=mid+1
    }
    if(i===segments.length)return derivative?1:segments.at(-1).simB+Math.max(0,t-duration)
    const seg=segments[i]
    const linear=derivative?seg.rate:seg.simA+(t-seg.a*duration)*seg.rate
    const join=joins[i]&&t-joins[i].at<joins[i].radius?joins[i]:joins[i+1]
    if(!join)return linear
    const dt=t-join.at,x=Math.abs(dt)/join.radius
    if(x>=1)return linear
    // d/dt of dt * (1 - |dt| / radius)^3. Both the correction and
    // its derivative vanish at the outer edge, and time stays monotone.
    const delta=join.rate-seg.rate
    return linear+delta*(derivative?(1-x)**2*(1-4*x):dt*(1-x)**3)
  }
  return {displayToSim:t=>evaluate(t,false),rateAt:t=>evaluate(t,true)}
}
