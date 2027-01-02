import * as T from 'three'
import {CARD_FLOATS,DRIFT_FLOATS,drift,layPlant} from '../../packs/grove/cards.js'
import {role,species} from '../../packs/grove/species.js'
import {plantFor} from '../../packs/grove/variants.js'
import {woodGeometry} from '../../packs/grove/wood.js'

// Grown plants of the grove pack as instanced geometry. All leaves of a shape
// are one buffer and all plants of that shape one draw call, so a run can grow
// its own trees without paying for them in every frame.
//
// Leaf vertex: `spot` centre of the card, `arm` way to this corner,
// `face` [normal, shade], `leaf` [role * 4 + corner, tint, phase, sky] and
// `clump`, the mound of leaves it belongs to.
// A falling leaf uses `face` for [start / 10, life / 6, seed].
export const FALLING=9
// Share of the cards on Low, Medium and High. The rest grow to cover the gaps.
export const CARD_SHARE=[.42,.68,1]
export const cardGrowth=share=>Math.pow(share,-.42)
const FALLING_LEAVES=34
// Index of the first twig in the wood of the pack.
const TWIGS=10
const GOLDEN=.6180339887,TAU=Math.PI*2

// Share of open sky over a point inside the crown.
function skyOver({lobes},x,y,z){
  let leaves=0
  for(const [lx,ly,lz,rx,ry,rz] of lobes){
    const u=(x-lx)/rx,v=(y-ly)/ry,w=(z-lz)/rz,flat=1-u*u-w*w
    if(flat<=0)continue
    const half=Math.sqrt(flat)
    leaves+=(Math.max(0,half-v)-Math.max(0,-half-v))*ry
  }
  return .16+.84*Math.exp(-leaves*1.05)
}

export function leafGeometry(plant){
  const {cards,motes}=layPlant(plant),count=cards.length/CARD_FLOATS
  const falling=[]
  for(let i=0;i<motes.length&&falling.length<FALLING_LEAVES;i+=DRIFT_FLOATS)if(motes[i+3]===drift.leaf&&i/DRIFT_FLOATS%3===0)falling.push(i)
  const total=count+falling.length
  const spot=new Float32Array(total*12),arm=new Float32Array(total*12)
  const face=new Int8Array(total*16),leaf=new Uint8Array(total*16),clump=new Uint8Array(total*4)
  const {joints}=clumpsOf(plant)
  const byte=v=>Math.round(Math.max(-1,Math.min(1,v))*127)
  function vertex(card,k,at,way,facing,[index,tint,phase,sky]:readonly number[]){
    const v=card*4+k
    spot.set(at,v*3)
    arm.set(way,v*3)
    for(let i=0;i<4;i++)face[v*4+i]=byte(facing[i])
    leaf.set([index*4+k,tint*255,phase*255,sky*255],v*4)
  }
  // Leaves drawn first hide the ones behind them: the shell of the crown
  // goes in front of its dark inside.
  const deep=k=>k===role.inner||k===role.skirt||k===role.crevice?1:0
  const order=Array.from({length:count},(_,i)=>i).sort((a,b)=>deep(cards[a*CARD_FLOATS+15])-deep(cards[b*CARD_FLOATS+15]))
  order.forEach((from,to)=>{
    const c=cards.subarray(from*CARD_FLOATS,(from+1)*CARD_FLOATS)
    const at=[c[8],c[9],c[10]],sky=skyOver(plant,c[8]+c[12]*.12,c[9]+c[13]*.12,c[10]+c[14]*.12)
    const rest=[c[15],c[11]*.5+.5,((c[7]/TAU)%1+1)%1,sky]
    clump.fill(clumpAt(plant,joints,...at as [number,number,number],c[15]),to*4,to*4+4)
    for(let k=0;k<4;k++){
      const u=(k&1)-.5,v=(k>>1)-.5
      vertex(to,k,at,[c[0]*u+c[4]*v,c[1]*u+c[5]*v,c[2]*u+c[6]*v],[c[12],c[13],c[14],c[3]],rest)
    }
  })
  const [w,h]=plant.leaves.size
  falling.forEach((from,n)=>{
    const [x,y,z,,start,life,seed,size]=motes.subarray(from,from+DRIFT_FLOATS)
    for(let k=0;k<4;k++)vertex(count+n,k,[x,y,z],[((k&1)-.5)*w*size,0,((k>>1)-.5)*h*size],
      [start/10*2-1,life/6*2-1,seed*2-1,0],[FALLING,seed,seed,1])
  })

  // One index list per quality level. Each keeps an even share of the cards.
  const index=[],ranges=CARD_SHARE.map(share=>{
    const first=index.length
    for(let i=0;i<total;i++){
      if(share<1&&(i<count?order[i]:i)*GOLDEN%1>=share)continue
      const a=i*4
      index.push(a,a+1,a+2,a+2,a+1,a+3)
    }
    return [first,index.length-first]
  })
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(spot,3))
  geometry.setAttribute('arm',new T.BufferAttribute(arm,3))
  geometry.setAttribute('face',new T.BufferAttribute(face,4,true))
  geometry.setAttribute('leaf',new T.BufferAttribute(leaf,4))
  geometry.setAttribute('clump',new T.BufferAttribute(clump,1))
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(index),1))
  geometry.userData.ranges=ranges
  return geometry
}

export function trunkGeometry(plant){
  const built=woodGeometry(plant),geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(built.index)
  for(const [name,attribute] of Object.entries(built.attributes))geometry.setAttribute(name,attribute)
  // The trunk itself has no clump: -1.
  const {ofLimb}=clumpsOf(plant),{limb}=built.attributes
  geometry.setAttribute('clump',new T.Float32BufferAttribute(Array.from({length:limb.count},(_,i)=>ofLimb.get(limb.getY(i))??-1),1))
  return geometry
}

// Middle [x, z] and radius of the trunk at a height.
export function trunkAt({limbs,wood},height){
  if(!limbs.length)return new T.Vector3()
  const [points,base,tip]=limbs[0],line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const t=Math.min(1,height/points[points.length-1][1]),p=line.getPointAt(t)
  const [flareEnd,flare]=wood.flare,root=t<flareEnd?(1-t/flareEnd)**2*flare:0
  return new T.Vector3(p.x,p.z,base+(tip-base)*Math.pow(t,wood.taper)+root)
}

// Leaves move with the bough that carries them. A clump is one mound of the
// crown with the joint it turns about: where its bough leaves the trunk, the
// upper trunk for the top of the crown, the ground for the mounds of a bush.
export const CLUMPS=16
const kept=new WeakMap()
export function clumpsOf(plant){
  const known=kept.get(plant)
  if(known)return known
  const {lobes,limbs,twigs}=plant,far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  const nearest=(list,at)=>list.reduce((best,p,i)=>far(p,at)<far(list[best],at)?i:best,0)
  const out={joints:lobes.map(([x,,z])=>[x*.3,0,z*.3]),ofLimb:new Map()}
  if(limbs.length){
    const trunk=new T.CatmullRomCurve3(limbs[0][0].map(p=>new T.Vector3(...p)))
    const boughs=limbs.slice(1).map(([points])=>({start:typeof points[0]==='number'?trunk.getPointAt(points[0]).toArray():points[0],tip:points.at(-1)}))
    const tips=boughs.map(b=>b.tip),carries=lobes.map((l,i)=>i?nearest(tips,l):-1)
    out.joints=carries.map(b=>b<0?trunk.getPointAt(.78).toArray():boughs[b].start)
    boughs.forEach((_,b)=>out.ofLimb.set(b+1,carries.indexOf(b)))
    // Twigs follow the bough or the trunk they grow from.
    const ends=[trunk.getPointAt(1).toArray(),...tips]
    twigs.forEach(([points],i)=>{
      const from=nearest(ends,points[0])
      out.ofLimb.set(TWIGS+i,from?out.ofLimb.get(from):0)
    })
  }
  kept.set(plant,out)
  return out
}
// The mound a card belongs to. Sprouts sit at the fork, not in a mound.
function clumpAt({lobes},joints,x,y,z,kind){
  let best=0,least=Infinity
  for(let i=0;i<lobes.length;i++){
    const [lx,ly,lz,rx,ry,rz]=lobes[i],[jx,jy,jz]=joints[i]
    const d=kind===role.sprout?Math.hypot(x-jx,y-jy,z-jz):Math.hypot((x-lx)/rx,(y-ly)/ry,(z-lz)/rz)
    if(d<least){least=d;best=i}
  }
  return best
}

const seedOf=(run,kind,slot)=>(Math.imul(run^0x51ed270b,0x9e3779b1)^Math.imul(kind*16+slot+1,0x85ebca6b))>>>0
export const shapeOf=(run,kind,slot)=>plantFor(kind,seedOf(run,kind,slot))
export {species}
