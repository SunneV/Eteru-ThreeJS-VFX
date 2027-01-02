// Detached rolls take over when a crest stops driving the air. Age and
// rotation use the fixed pressure tick. Never tie shedding to the display FPS.

interface EddyMotion {
  size?:number
  spin?:number
  seed?:number
  x?:number
  dx?:number
  dz?:number
  z?:number
}

const CAPACITY=22
export function createEddyTrail(){
  const rolls=Array.from({length:CAPACITY},():{age:number,life:number} & EddyMotion=>({age:1,life:0}))
  let serial=0
  function shed(x,z,dx,dz,size,spin,life){
    let target,threshold=size*Math.abs(spin)
    for(const item of rolls){
      if(item.age>=item.life){target=item;break}
      const residual=item.size*Math.abs(item.spin)*(1-item.age/item.life)
      if(residual<threshold){target=item;threshold=residual}
    }
    if(!target)return
    target.x=x;target.z=z
    target.dx=dx;target.dz=dz
    target.size=size
    target.spin=spin
    target.life=life
    target.age=0
    target.seed=++serial
  }

  function advance(dt,capacity,draw){
    let active=0
    for(const item of rolls){
      if(item.age>=item.life)continue
      item.age+=dt
      const t=item.age/item.life
      if(t>=1||active>=capacity)continue
      const drift=.65*t*(2-t)*item.size
      const r=item.size*(.77+.42*t)
      const wave=Math.sin(item.seed*12.23+t*item.spin)
      const bend=(.32+.18*wave)*drift*Math.sign(item.spin)
      const x=item.x+item.dx*drift-item.dz*bend
      const z=item.z+item.dz*drift+item.dx*bend
      const energy=Math.sin(Math.PI*Math.sqrt(t))*(1-.46*t)
      // Roll up a displaced ridge instead of filling the whole vortex.
      draw(x,z,r,item.spin*energy,-.133*energy,-.62*energy)
      active++
    }
  }

  function clear(){
    for(const item of rolls)item.age=item.life
    serial=0
  }
  return {advance,clear,shed}
}
