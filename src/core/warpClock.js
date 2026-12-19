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
    const i=segments.findIndex(s=>t<=s.b*duration)
    if(i<0)return derivative?1:segments.at(-1).simB+Math.max(0,t-duration)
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
