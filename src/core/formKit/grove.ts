// A specimen's stream is independent of growth and level of detail. Derive
// separate streams for fine branches, sprays and the release of loose leaves.
export const specimenSeed=(id,seed)=>(Math.imul(id,0x85ebca6b)^Math.imul(seed,0x9e3779b1))>>>0
export const partSeed=(seed,i)=>(seed^Math.imul(i+1,0x9e3779b1))>>>0
export function crownPlan(layout){
  return {layout,path:layout^0x28092bc7,shape:layout^0xde2,debris:partSeed(layout,31073)}
}
