export const clamp=x=>Math.max(0,Math.min(1,x))
export function smooth(a,b,v){
  const u=clamp((v-a)/(b-a))
  return u*u*(3-2*u)
}

// Shared by the weighted supports and the powder that leaves a shoot.
export function detach(plant,p,load,lag){
  const exposed=clamp(Math.hypot(p.x,p.z)/plant.reach)
  return 2.24+.52*Math.sin((4*p.x+2*p.z)/plant.height)+.51*p.y/plant.height+.42*lag
    +.57*(1-plant.spring)+.32*(.61-exposed)+1.58*load
}
export const release=wind=>smooth(.35,1.10,wind)*Math.min(1.34,.73+.22*wind)
