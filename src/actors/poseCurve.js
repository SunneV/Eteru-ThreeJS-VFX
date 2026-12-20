export const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
export const lerp=(a,b,t)=>a+(b-a)*t

// Match Three's endpoints even for a zero-duration cue.
export function smooth(start,end,value){
  if(value<=start)return 0
  if(value>=end)return 1
  const u=(value-start)/(end-start)
  return u*u*(3-2*u)
}

// Non-uniform PCHIP, following the time-aware, shape-preserving motion
// curves in Nightglass Kestrel. A hold or reversal must have a flat tangent.
function slope(before,after,h0,h1){
  if(h0<=0||h1<=0||before*after<=0)return 0
  const w0=2*h1+h0,w1=h1+2*h0
  return (w0+w1)/(w0*h0/before+w1*h1/after)
}

// Reuse the same timing and Hermite basis for every joint of this pose.
export function poseSegment(left,start,end,right,u){
  const h=end-start
  const s=u*u*(3-2*u),a=h*u*(1-u)*(1-u),b=h*u*u*(1-u)
  return (p0,p1,p2,p3)=>{
    if(p1===p2)return p1
    const span=p2-p1
    return p1+s*span+a*slope(p1-p0,span,start-left,h)-b*slope(span,p3-p2,h,right-end)
  }
}
