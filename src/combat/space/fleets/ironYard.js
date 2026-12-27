import {tube} from './forms.js'

// Ironclad hulls expose the breech and radiator, but keep the crew and
// magazines behind long, overlapping slopes of carburized steel.
export const pit='#0e151d',cast='#232931',steel='#3e4850',ash='#646861',nickel='#92928a'
export const oxide='#633829',red='#8e4026',brass='#a67c49'
export const ember='#b44015',hot='#ed9653',white='#c5d7d4'
export const sides=[-1,1]
export const gunmetal='#080e13'

// A shear along the keel leaves a raked cut at either end of a plate.
export function slab(d,color,x,y,z,l,h,w,rake=0){
  const a=x-l/2,b=x+l/2
  d.plate(color,[-rake,h,0],[a,y-h/2,z-w/2],[b,y-h/2,z-w/2],[b,y-h/2,z+w/2],[a,y-h/2,z+w/2])
}
export function drive(d,small){
  return (x,y,z,r)=>d.nozzle(x,y,z,r,()=>{
    const shape={sides:small?6:8,smooth:false,turn:.5}
    const at=(u,k)=>[x+r*u,y,z,r*k,r*k]
    tube(d,pit,shape,at(0,1.15),at(.68,1.31),at(1.86,1.22))
    if(small)return
    tube(d,steel,shape,at(.18,1.24),at(.35,1.33))
    tube(d,oxide,shape,at(.72,1.33),at(1.12,1.39))
  })
}

// Independent upper and lower rails expose a narrow acceleration slot.
export function driver(d,small,x,y,z,length,r,fins=5){
  const start=x-length
  const p=(u,v,h,w)=>[start+length*u,y+v*r,z,h*r,w*r]
  d.loft(cast,p(0,0,.62,.65),p(.08,0,1,1.15),p(.31,0,.98,1.08),p(.44,0,.5,.75))
  d.loft(pit,p(.32,0,.63,.74),p(.85,0,.42,.49),p(.983,0,.32,.38))
  for(const s of sides){
    d.loft(steel,p(.24,s*.81,.24,.89),p(.47,s*.58,.22,.75),p(.92,s*.4,.15,.6),p(1,s*.31,.11,.44))
    slab(d,red,start+.328*length,y+s*.84*r,z,.155*length,.115*r,1.55*r)
    slab(d.lights,ember,start+.91*length,y,z+s*.46*r,.16*length,.066*r,.064*r)
  }
  slab(d.lights,hot,x-.006*length,y,z,.014*length,.19*r,.41*r)
  if(small)return
  for(const s of sides){
    slab(d,nickel,x-.19*length,y,z+s*.51*r,.33*length,.13*r,.07*r)
    for(let i=0;i<fins;i++){
      const u=.47+.042*i
      slab(d,i===0?brass:cast,start+length*u,y,z+s*(.82-.44*(u-.47))*r,.021*length,1.38*r,.16*r,.19*r)
    }
  }
}
