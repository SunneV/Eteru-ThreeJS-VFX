// Rank the distinct beam cores before allocating a second or third
// transparent skin to an existing beam. Keep the existing sampled pool.
export function beamOrder(a,pool){
  if(pool.length<2)return pool
  const u=a.material?.uniforms,n=u?.uFrom?.value?.length
  if(!n||u.uTo?.value?.length!==n||u.uKindOf?.value?.length!==n)return pool
  const seat=a.geometry.attributes.seat,vs=a.material.vertexShader
  if(!seat?.isInstancedBufferAttribute||seat.count!==n*3||
    !vs?.includes('int s=int(seat.x)')||!vs.includes('l=seat.y')||
    !vs.includes('vOpen=uFrom[s].w')||!vs.includes('vPower=uTo[s].w'))return pool
  for(const i of pool)if(seat.getX(i)!==i%n||seat.getY(i)!==Math.floor(i/n))return pool
  // The source fills slots from zero on each frame. A tiny budget that
  // accommodates only one beam must therefore keep the first one.
  return pool.sort((i,j)=>i-j)
}
