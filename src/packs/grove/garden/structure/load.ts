// Dimensionless cantilever approximation. Forces accumulate inwards, then
// deflections propagate outwards. The vertex shader receives four coefficients
// per knot, never an evolving simulation state. This keeps seeking reversible.
export const fixed=Object.freeze([0,0,0,0])
const rock=Object.freeze([0,0,0,-1])

export function rigAt(stem,t){
  const rig=stem.rig
  if(!rig)return fixed
  const p=Math.max(0,Math.min(1,t))*(rig.length-1)
  if(Number.isInteger(p))return rig[p]
  const i=Math.floor(p),a=rig[i],b=rig[i+1]
  return a.map((v,k)=>v+(b[k]-v)*(p-i))
}

export function weightOf(stem,parent,height){
  const arm=stem.length/height
  const radius=(stem.base??stem.width*.028)/height
  const area=stem.width?stem.width/height*arm*.42:0
  const result={stem,parent,arm,radius,area,mass:arm*radius*radius*1.42+area*.012}
  return result as typeof result & {knots?:unknown[]}
}

function compliance({stem,arm,radius,mass,area},height){
  if(stem.bark==='root')return fixed
  const a=stem.path[0],b=stem.path.at(-1)
  const horizontal=Math.hypot(a[0]-b[0],a[2]-b[2])/height/Math.max(arm,1e-5)
  const angle=Math.min(1,horizontal+.06)
  // End-load displacement scales with L^3 / r^4. A saturating response
  // limits rotations of the flexible tips where linear theory breaks down.
  const length=Math.min(.76,arm),give=.28+.94*(stem.flex??.32)
  const stiffness=39000*Math.max(.0014,radius)**4
  const lever=give*length*length/stiffness
  const sag=angle*length*.076*Math.tanh(mass*lever)
  const ice=angle*length*.153*Math.tanh(area*.053*lever)
  const sway=length*.093*Math.tanh((area*.021+mass*.55)*lever)
  const lag=Math.min(.39,Math.sqrt((mass+area*.019)*lever)*.24)
  return [sag,ice,sway,lag]
}

export function readKnot(knot){
  return knot?.owner?rigAt(knot.owner.stem,knot.t):fixed
}

export function distribute(bones,leaves,height){
  for(const [item,joint] of leaves){
    if(!joint?.owner)continue
    const area=item.radii?Math.PI*item.radii[0]*item.radii[2]:item.radius*item.radius*3
    joint.owner.area+=area/(height*height)
    joint.owner.mass+=area/(height*height)*(item.form==='fruit'?.045:.008)
  }
  for(let i=bones.length-1;i>=0;i--){
    const {parent,mass,area}=bones[i]
    if(!parent?.owner)continue
    const transfer=.21+.79*parent.t
    parent.owner.mass+=mass*transfer
    parent.owner.area+=area*transfer
  }
  const limits=[.066,.112,.094,.92]
  for(const bone of bones){
    const {parent,stem,knots}=bone,origin=readKnot(parent)
    const tip=compliance(bone,height)
    stem.rig=knots.map((knot,i)=>{
      if(stem.fixed)return rock
      if(knot.owner!==bone)return readKnot(knot)
      const t=i/(knots.length-1),curve=t*t*(1.5-.5*t)
      return origin.map((v,k)=>Math.min(limits[k],v+tip[k]*curve))
    })
  }
  for(const [item,joint] of leaves)item.rig=item.fixed?rock:readKnot(joint)
}
