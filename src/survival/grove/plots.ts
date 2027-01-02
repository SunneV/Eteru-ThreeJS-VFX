import {mulberry32} from '../../core/rng.js'
import {RUIN_SPACING,trailDistance} from '../trail.js'

// Trees and bushes of the meadow. A place on the map always grows the same
// plants: the seed of the run and the district decide where they stand, which
// of the shapes they take and in which colours. Trunks are obstacles, bushes
// are not. Nothing here needs Three.js or a clock.
export const TREE=0,BROAD=1,BUSH=2
// Shapes grown per species and run. Every shape is one draw call, however
// many plants use it, so this number is the price of the variety.
export const SHAPES=[5,5,4]
const MOST=[4,6]
const LANE=2.4,EDGE=10.6

// Sizes of the authored plants are for a stage. These bring a crown to twice
// or three times the height of the hero and a bush to the waist.
const sizes=[[.56,.70],[.62,.76],[.40,.56]]
const TRUNK=.21

// Leaf colours by district, as indices into palette.js.
const planting={
  lantern:{leaves:[0,0,1,1,3],wood:.35},
  ashen:{leaves:[3,3,4,3,0],wood:.62},
  sunken:{leaves:[2,2,0,2,1],wood:.42},
  royal:{leaves:[0,4,2,0,4],wood:.30}
}
const kinds=['lantern','ashen','sunken','royal']

// The first court is laid out by hand: something to walk behind in every
// direction, with the paths, the first chest and the first two foes clear.
// Its fifth tree fills the free slot between the monuments.
const court={
  trees:[[TREE,-8.6,-3.6],[BROAD,4.7,10],[TREE,10.4,-9.4],[BROAD,-10.2,9.6]],
  bushes:[[-6.5,-1.9],[2.9,8.1],[6.6,9],[8.9,-1.9],[-8.1,7.6],[-2.9,-10.2],[5.6,4.2]]
}

const hash=(seed,ix,iz)=>Math.imul(Math.imul(seed^0x2f6b1d,0x9e3779b1)^Math.imul(ix,0x5bd1e995)^Math.imul(iz,0x1b873593),0x85ebca6b)
// Slow drift between open meadow and copse across neighbouring districts.
const copse=(seed,ix,iz)=>.5+.5*Math.sin(ix*1.31+iz*.47+seed%97)*Math.cos(iz*1.13-ix*.38+seed%61)

// Gap between a point and the box of a monument.
const gap=(w,x,z)=>Math.hypot(Math.max(0,Math.abs(x-w.x)-w.hx),Math.max(0,Math.abs(z-w.z)-w.hz))

function plant(id,species,x,z,random,leaves){
  const [low,high]=sizes[species],size=low+(high-low)*random()
  const w={id,x,z,species,shape:Math.floor(random()*SHAPES[species]),size,yaw:random()*Math.PI*2,
    leaves,tone:random()*2-1,phase:random()}
  if(species===BUSH)return w
  const half=TRUNK*size/sizes[species][1]
  return Object.assign(w,{site:'tree',turn:false,hx:half,hz:half,height:species===TREE?3.4:2.9,mark:Math.floor(random()*4294967296)})
}

// `slots` are the monuments of this district, broken or not: the layout must
// not change when one of them falls. Free slots get a tree.
export function plantDistrict(seed,ix,iz,kind,slots){
  const random=mulberry32(hash(seed,ix,iz)>>>0),{leaves,wood}=planting[kinds[kind]]
  const cx=ix*RUIN_SPACING,cz=iz*RUIN_SPACING,name=ix+'/'+iz
  const trees=[],bushes=[]
  const colour=()=>leaves[Math.floor(random()*leaves.length)]
  const spot=reach=>(random()*2-1)*reach
  const addTree=(species,x,z)=>trees.push(plant(name+'/t'+trees.length,species,x,z,random,colour()))
  // Bushes around a tree take its colour, so a copse reads as one group.
  const addBush=(x,z,leaf?)=>bushes.push(plant(name+'/b'+bushes.length,BUSH,x,z,random,leaf??colour()))
  for(const w of slots)if(w.site==='tree')addTree(random()<.4?TREE:BROAD,w.x,w.z)
  const ruins=slots.filter(w=>w.site!=='tree')
  if(!ix&&!iz){
    for(const [species,x,z] of court.trees)addTree(species,x,z)
    for(const [x,z] of court.bushes)addBush(x,z)
    return {trees,bushes}
  }
  const thick=Math.min(1,wood*.6+copse(seed,ix,iz)*.7)
  const wanted=Math.min(MOST[0],Math.round(.5+thick*2.6+random()*.6))
  for(let n=0;n<26&&trees.length<wanted;n++){
    const u=spot(EDGE),v=spot(EDGE),x=cx+u,z=cz+v
    if(Math.min(Math.abs(u),Math.abs(v))<LANE+.6||trailDistance(x,z)<2.1)continue
    if(ruins.some(w=>gap(w,x,z)<(w.site==='shrine'?4.2:1.9)))continue
    if(trees.some(w=>Math.hypot(w.x-x,w.z-z)<4.1))continue
    addTree(random()<.55?TREE:BROAD,x,z)
  }
  const hosts=[...trees,...ruins.filter(w=>w.site!=='shrine')]
  const shrubs=Math.min(MOST[1],2+Math.round(thick*3+random()*1.4))
  for(let n=0;n<30&&bushes.length<shrubs;n++){
    let x=cx+spot(EDGE+.8),z=cz+spot(EDGE+.8),leaf
    if(random()<.72&&hosts.length){
      const host=hosts[Math.floor(random()*hosts.length)],a=random()*Math.PI*2,far=1.5+random()*1.3
      x=host.x+Math.cos(a)*(far+(host.turn?0:host.hx));z=host.z+Math.sin(a)*(far+(host.turn?host.hz:0))
      leaf=host.leaves
    }
    if(trailDistance(x,z)<1.9||ruins.some(w=>gap(w,x,z)<(w.site==='shrine'?3.4:.75)))continue
    if(trees.some(w=>Math.hypot(w.x-x,w.z-z)<1.1)||bushes.some(w=>Math.hypot(w.x-x,w.z-z)<1.35))continue
    addBush(x,z,leaf)
  }
  return {trees,bushes}
}
