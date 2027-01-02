// Preserve authored contact frames. Integrals of the velocity profiles
// below equal one on either side of impact, with strictly positive speed.
const authored=new Set(['crucible','deflect','wake','roses','furrows','festival','breaker','tremor'])
const {sin,PI}=Math
export function atlasTime(study,t){
  if(authored.has(study.paint)||t===0||t===1)return t
  const hit=study.hit
  if(hit){
    if(t===hit)return hit
    if(t<hit){
      // A restrained windup accelerates through the last part of the cast.
      const u=t/hit,k=study.family==='flight'?.34:.53
      return hit*(u-k*sin(PI*u)/PI)
    }
    // Preserve the fast leading edge, linger at peak spread, then disperse.
    const u=(t-hit)/(1-hit),k=study.type==='feedback'?.58:.39
    return hit+(1-hit)*(u+k*sin(2*PI*u)/(2*PI)+.17*sin(PI*u)/PI)
  }
  const beat=study.family==='air'?2:study.family==='fields'?1:3
  const k=study.family==='air'?.23:.34
  return t-k*sin(beat*2*PI*t)/(beat*2*PI)
}
