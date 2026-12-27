import {Vector3} from 'three'
import {classes} from '../combat/space/classes.js'
import {hardpoints} from '../combat/space/hardpoints.js'

// Full openings in degrees. The last value applies to each broadside.
export const fireArcs={beam:84,rail:28,pulse:112,ion:64,torpedo:136,broadside:90}

const pair=(x,y,z)=>[[x,y,z],[x,y,-z]]
// Dock coordinates for built-in emitters and fighters without a movable
// carriage. Hull geometry and hardpoints already contain the class scale.
const ports={
  kestrel:[[2.43,.034,0],...pair(2.12,-.066,.67),...pair(.82,.09,.86)],
  shrike:[[2.448,-.084,0],...pair(1.866,-.131,.286),...pair(.733,.023,.434)],
  manta:[[1.71,.016,0],...pair(1.496,-.078,.485),...pair(1.157,.092,1.293)],
  rivet:[[2.8,0,0],[1.84,-.05,-.13],[1.09,-.07,.27],...pair(.696,-.023,.78)],
  heron:[[3.48,-.1,0],...pair(1.36,.055,.31),...pair(.67,.43,1.74)],
  lamprey:[[2.39,0,0],...pair(1.36,.24,.27),...pair(.75,-.03,.375)],
  splinter:[[3.82,.03,0],...pair(2.68,-.08,.54),...pair(.82,-.06,1.32)],
  // A fifth weapon on the short four-post hulls uses the axial port.
  caldera:[[2.54,-.068,0]],arbalest:[[2.749,.021,0]],prisma:[[3.19,.01,-.46]]
}

// Some cinematic pivots sit in the open space between crystals, inside
// a rail driver or between jaws. The aperture belongs on the actual lip
// or nearest bearing face. Keys and slots match the cinematic hardpoints.
const lips={
  thresher:[[3.92,-.02,0],...pair(.6,.771,1.036),...pair(-1.2,.634,.91)],
  leviathan:[[6.69,-.2,0],...pair(2.53,1.514,1.925),...pair(.2,1.86,2.025)],
  anvil:[[4.8,-.7,2.02]],crucible:[[8.17,.13,3.3]],
  prisma:[[5.27,0,0],...pair(1.06,-.76,1.29),[1.08,1.487,0]],
  cathedra:[[6.63,0,0],[.03,2.34,.31],[-.068,-2.015,.41],...pair(1.735,.735,.81)]
}

function mount(key,gun,side=0){
  const {style,scale}=classes[key]
  const lip=lips[key]?.[gun.slot]
  const emitter=!!lip||gun.bare
  const pivot=lip?new Vector3(...lip).multiplyScalar(scale):gun.pivot
  const flank=!!side||key==='monolith'
  return {pivot,side,emitter,style,flank,size:gun.size*(emitter?.48:.93)}
}

export function sockets(key,weapons){
  const {scale,style}=classes[key]
  const deck=hardpoints(key)
  const selected=[]
  if(weapons.includes('broadside')){
    const flanks=deck.filter(g=>g.battery||key==='monolith'&&g.slot>=4)
    for(const side of [1,-1]){
      const group=flanks.filter(g=>Math.sign(g.pivot.z)===side)
      if(!group.length)throw Error('Missing flank on '+key)
      const gun=group[Math.floor((group.length-1)/2)]
      selected.push({...mount(key,gun,side),weapon:'broadside'})
    }
  }
  const front=deck.filter(g=>!g.battery&&!selected.some(v=>v.pivot===g.pivot)).map(g=>mount(key,g))
  for(const point of ports[key]??[]){
    const pivot=new Vector3(...point).multiplyScalar(scale)
    front.push({pivot,side:0,emitter:true,style,flank:false,size:scale*(deck.length?.24:.159)})
  }
  // The straightest gun gets the axial port. Selection order cannot move
  // an installed weapon to a different position in an otherwise equal set.
  let index=0
  for(const weapon of ['rail','beam','pulse','ion','torpedo']){
    if(!weapons.includes(weapon))continue
    const station=front[index++]
    if(!station)throw Error('Missing '+weapon+' station on '+key)
    selected.push({...station,weapon})
  }
  return selected
}
