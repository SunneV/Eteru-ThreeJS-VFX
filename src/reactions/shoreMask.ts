// Distances are measured in units of the contact radius. The bevel shares
// the same width in the floor shader and in the two stone emitters.
export function shoreOffset(shore){
  return shore+1.6*shore**3
}
export function waterWeight(x,z,shore){
  if(shore<=-1)return 0
  if(shore>=1)return 1
  const depth=shoreOffset(shore)-x+.074*Math.sin(6*z)+.045*Math.sin(15*z)
  const f=Math.min(1,Math.max(0,.5+depth/.18))
  return f*f*(3-2*f)
}
export function shoreSectors(shore,compact){
  const n=compact?4:16
  return Array.from({length:n},(_,i)=>{
    const angle=Math.PI*2*(i+.5)/n
    const wet=waterWeight(Math.cos(angle)*.77,Math.sin(angle)*.77,shore)
    return {angle,wet,dry:1-wet}
  })
}
