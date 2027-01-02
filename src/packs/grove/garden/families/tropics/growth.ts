export const TAU=2*Math.PI
export const GOLDEN=Math.PI*(3-Math.sqrt(5))

// Azimuth runs from +X towards the viewer. Cloud turn has the opposite sign.
export function out([x,y,z]:readonly number[],angle,run,rise=0,across=0){
  const c=Math.cos(angle),s=Math.sin(angle)
  return [x+c*run-s*across,y+rise,z+s*run+c*across]
}
export const up=([x,y,z]:readonly number[],rise)=>[x,y+rise,z]
export const along=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
export const direction=(angle,pitch)=>out([0,0,0],angle,Math.cos(pitch),Math.sin(pitch))

// Roll about the midrib. Tilting only the Y coordinate would narrow steep leaves.
export function side(angle,pitch=0,roll=0){
  const s=Math.sin(roll)
  return out([0,0,0],angle,-Math.sin(pitch)*s,Math.cos(pitch)*s,Math.cos(roll))
}

// Leave enough of a bend in silhouette even when seen from the catalog camera.
export const heading=g=>g.pick([0,Math.PI])+g.spread(.83)

export function roots(g,foot,radius,count){
  const start=g.random()*TAU
  for(let i=0;i<count;i++){
    const a=start+i*TAU/count+g.spread(.18)
    const length=g.between(1.7,3.2)*radius,twist=g.spread(.4)
    const ridge=out(foot,a,radius*.92,-foot[1]*g.between(.48,.72))
    const knee=out(foot,a+twist*.5,length*.78,.035-foot[1])
    const tip=out(foot,a+twist,length,-foot[1]-.08)
    g.branch([foot,ridge,knee,tip],radius*g.between(.27,.44),radius*.046,{bark:'root',flex:0})
  }
}
