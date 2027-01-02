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
  manta:[[1.71,.016,0],...pair(1.496,-.078,.485),...pair(1.157,.092,1.293),[-1.53,.22,0]],
  rivet:[[2.8,0,0],[1.84,-.05,-.13],[1.09,-.07,.27],...pair(.696,-.023,.78)],
  heron:[[3.48,-.1,0],...pair(1.36,.055,.31),...pair(.67,.43,1.74)],
  lamprey:[[2.39,0,0],...pair(1.36,.24,.27),...pair(.75,-.03,.375)],
  splinter:[[3.82,.03,0],...pair(2.68,-.08,.54),...pair(.82,-.06,1.32)],
  // A fifth weapon on the short four-post hulls uses the axial port.
  caldera:[[2.54,-.068,0]],arbalest:[[2.749,.021,0],[-2.65,.386,0]],prisma:[[3.19,.01,-.46]],
  vesper:[[-2.25,1.346,0]],rampart:[[-3.08,1.905,0]],
  monolith:[[2.86,5.55,0],[-2.37,5.92,0]],
  meridian:[[0,2.265,0],[-4,1.05,0]],
  eclipse:[[.35,.286,0],[-3.73,1.05,0]]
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

// Each entry is one independent rack. [seat, bearing, opening] in
// degrees, clockwise from +X towards +Z. Paired mounts share the feed,
// trigger and reload, but turn on different bearings.
const wings=(first,angle,arc)=>[[first,angle,arc],[first+1,-angle,arc]]
const broadside=Symbol('flanks')
const plans={
  shrike:[[0,0,74],wings(3,24,94)],
  kestrel:[[0,0,64],[3,21,110],[4,-21,110]],
  manta:[wings(3,34,112),[0,0,136],[5,180,98]],
  caldera:[[4,0,84],[1,-19,76],[0,21,112]],
  arbalest:[[4,0,28],[1,-20,70],[0,29,136],[5,180,94]],
  vesper:[[2,0,84],[0,0,64],broadside,[4,180,110]],
  aerie:[wings(5,42,126),[2,0,136],[3,136,102],[4,-136,102]],
  rampart:[[2,0,76],[4,0,30],broadside,[0,0,136],[6,180,118]],
  eclipse:[wings(0,29,100),wings(2,44,104),[8,0,136],[9,180,118]],
  monolith:[[0,22,86],[8,0,30],broadside,[1,-27,126],[9,180,118]],
  meridian:[[2,0,88],[4,0,28],broadside,[0,0,70],[[6,0,136],[7,180,104]]],
  rivet:[[0,0,104]],heron:[[0,0,86]],lamprey:[[0,0,116]],splinter:[[0,0,100]],
  solstice:[[0,0,80],[1,0,128]],thresher:[[0,0,70],wings(1,34,104)],
  anvil:[[0,0,28],[1,16,112]],prisma:[[0,0,72],wings(1,24,84)],
  crucible:[[1,-9,74],[0,0,28],[[2,0,132],[3,180,88]]],
  leviathan:[[0,0,86],wings(1,36,124)],aureole:[[0,0,130],wings(3,34,116)],
  cathedra:[[0,0,28],wings(3,24,72),[1,0,86]]
}

// Engineering bays sit under the spine, behind the forward magazines.
// The Eclipse carries its reactor inside the bridge between both wings.
const reactors={
  shrike:-.75,kestrel:-.84,manta:-.36,caldera:-.86,arbalest:-.97,
  vesper:-.93,aerie:-1.6,rampart:-1.58,eclipse:-1.72,monolith:-.53,meridian:-2.1
}
export function reactor(key){
  const {scale,radii}=classes[key]
  const x=reactors[key]==null?-.17*radii[0]:reactors[key]*scale
  return {x,y:0,z:0}
}

export function traverse(bearing,arc){
  return {center:bearing*Math.PI/180,half:arc*Math.PI/360,arc}
}

function wingsAt(key,deck){
  const flanks=deck.filter(g=>g.battery||key==='monolith'&&g.slot>=4)
  return [1,-1].map(side=>{
    const group=flanks.filter(g=>Math.sign(g.pivot.z)===side)
    const gun=group[Math.floor((group.length-1)/2)]
    return {...mount(key,gun,side),...traverse(side*90,fireArcs.broadside)}
  })
}

// Battle state is portable across replays and structuredClone. Keep
// Three vectors inside the renderer, never in the authored loadout.
export function stations(key){
  const {scale,style}=classes[key]
  const deck=hardpoints(key)
  const seats=deck.filter(g=>!g.battery).map(g=>mount(key,g))
  for(const point of ports[key]??[]){
    const pivot=new Vector3(...point).multiplyScalar(scale)
    seats.push({pivot,side:0,emitter:true,style,flank:false,size:scale*(deck.length?.24:.159)})
  }
  return plans[key].map((row,slot)=>{
    const flank=row===broadside
    const list=flank?wingsAt(key,deck):(Array.isArray(row[0])?row:[row])
      .map(([index,angle,arc])=>({...seats[index],...traverse(angle,arc)}))
    const mounts=list.map(m=>({...m,pivot:{...m.pivot},slot}))
    return {slot,broadside:flank,mounts}
  })
}

export function sockets(key,loadout){
  // Fighters on a sortie carry an axial torpedo independently of the
  // command ship's fitted bank. Their one string entry has no gun record.
  const plan=typeof loadout[0]==='string'?stations(key):null
  const mounted=[]
  for(const [index,entry] of loadout.entries()){
    if(entry==null)continue
    const weapon=entry.key??entry
    const id=entry.id??weapon,gauge=entry.size,grade=entry.grade
    const bank=entry.mounts?entry:plan[index]
    for(const gun of bank.mounts)mounted.push({...gun,weapon,id,gauge,grade,model:entry.model,pivot:new Vector3().copy(gun.pivot)})
  }
  return mounted
}
