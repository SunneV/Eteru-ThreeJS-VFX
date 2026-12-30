// A growth ring closes around a damaged shoot, producing a shallow eye in
// the centre of a raised collar. The cylindrical phase must stay periodic.
// The pigment and the displacement sample the same deflected fibres.
export function burl(seed,ancient,old,root){
  const level=(root?.48:.29)+.15*Math.sin(seed*13.72)
  const amount=ancient?.92:old?.72:.52
  const span=root?5.4:7.6
  const result={height:0,phase:0}
  return (angle,t)=>{
    const a=angle+seed*3.47+Math.sin(7*t+seed)*.52
    const u=Math.sin(a)*1.28,v=(t-level)*span
    const d=u*u+v*v
    const inside=d<1&&Math.cos(a)>0
    const rim=inside?1-d:0
    const tilt=.019*Math.sin(a*2+9.4*t)+.014*Math.cos(a-12.31*t)
    const outer=inside?.34*rim*rim-.47*rim**9:0
    const ridges=.074*Math.sin(3*a+5.6*t+.7*Math.sin(t*21.31))
    result.phase=amount*(tilt-.086*u*rim*rim)
    result.height=amount*(ridges+outer)*Math.min(t*13,1,(1-t)*13)
    return result
  }
}
