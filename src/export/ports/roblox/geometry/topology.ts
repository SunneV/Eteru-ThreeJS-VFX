import {flightRows} from './flight/index.js'
import {weldedHull} from './sculpt.js'
import {appendPortals} from './portals/index.js'
import {fixedSurfaces} from './duel/index.js'
import {linkedStroke} from './strips/links.js'
import {tubes} from './strips/topology.js'
import {bindPool,visibleSurface} from './pool.js'
import {attachLights} from './lights/slots.js'
import {spread} from './spread.js'
import {reduceSurface} from './surface/index.js'
import {budgets} from './measure.js'
import {grid} from './grid.js'
import {primitives} from './primitives.js'
import {core,spark} from './particles.js'

function reduce(a,limit){
  const positions=new Float32Array(3*a.n)
  for(let i=0;i<a.n;i++){
    const j=4*i
    positions[3*i]=a.reference[j]
    positions[3*i+1]=a.reference[j+1]
    positions[3*i+2]=a.reference[j+2]
  }
  const attr=a.geometry.attributes.uv
  const uv=attr?.array?.length===a.n*2?attr.array:null
  return reduceSurface({positions,indices:a.indices,uv,colors:a.tint},limit)
}

function surface(a,limit){
  if(a.volume?.surface)return a.volume.surface(a,limit)
  if(limit>=a.n)return {vertices:Uint32Array.from({length:a.n},(_,i)=>i),indices:a.indices}
  if(a.n<=1500&&limit<=48&&!a.quad&&a.n!==2*Math.max(a.indices[1],a.indices[2])){
    const mesh=reduce(a,limit)
    if(mesh.indices.length)return mesh
  }
  return grid(a,limit)??reduce(a,limit)
}

export function topology(items,limit){
  const layers=[]
  let total=0
  function append(a,chosen,{vertices,indices,ends=undefined,links=undefined,flares=undefined},dots=false){
    if(!chosen.length||!indices.length)return
    if(indices.length%3||indices.length>59997)throw Error('Invalid 3D surface size')
    const batch=Math.floor(59997/indices.length)
    for(let start=0;start<chosen.length;start+=batch){
      const picks=chosen.slice(start,start+batch)
      const elements=picks.length*vertices.length
      const faces=new Uint16Array(picks.length*indices.length)
      for(let i=0,j=0;i<picks.length;i++)for(const p of indices)faces[j++]=i*vertices.length+p
      layers.push({a,chosen:picks,vertices,faces,elements,first:total,dots,ends,links,flares})
      total+=elements
    }
  }
  const lights=[],pendingSlots=[],curves=[]
  const reserved=appendPortals(items,limit,append)
  const {fixed,pending,remaining}=fixedSurfaces(items.filter(a=>!a.volume?.portal),limit-reserved)
  for(const a of fixed)append(a,[0],surface(a,a.n))
  for(const a of flightRows(budgets(pending,remaining),append,surface)){
    const {unit}=a
    let {budget,pool}=a
    const hull=weldedHull(a)
    if(hull&&budget<a.cost&&hull.vertices.length<=budget){
      const size=Math.min(pool.length,Math.floor(budget/hull.vertices.length))
      append(a,spread(pool,size,a.centers,a.weight),hull)
      continue
    }
    if(a.primitives){
      append(a,[pool[0]],primitives(a,budget))
      continue
    }
    if(a.track){
      lights.push(a)
      continue
    }
    if(a.strips?.columns){curves.push(a);continue}
    if(a.facets){
      const size=Math.min(pool.length,Math.floor(budget/3))
      if(size){
        const start=layers.length
        append(a,pool.slice(0,size),{vertices:[0,1,2],indices:[0,1,2]})
        pendingSlots.push(bindPool(a,pool,layers.slice(start),i=>visibleSurface(a,i)))
      }
      continue
    }
    const chain=linkedStroke(a,budget)
    if(chain){
      append(a,chain.main,chain.shape)
      pool=chain.rest
      budget-=chain.main.length*chain.shape.vertices.length
    }
    const min=a.volume?.whole?unit:Math.min(unit,unit<18?unit:unit<80?12:unit<450?16:30)
    const overlap=a.strips&&a.occupancy?Math.ceil(a.occupancy*1.14)+1:pool.length
    const count=Math.min(pool.length,overlap,Math.floor(budget/min))
    if(!count)continue
    const cap=Math.floor(budget/count)
    const first=layers.length
    const picks=spread(pool,count,a.centers,a.weight)
    append(a,picks,a.strips?tubes(a.strips,cap):surface(a,cap))
    if(a.strips&&pool.length>count&&first<layers.length){
      const ids=new Set(picks)
      pendingSlots.push(bindPool(a,picks.concat(pool.filter(i=>!ids.has(i))),layers.slice(first),i=>visibleSurface(a,i),!chain))
    }
  }
  // Return unused decimation budget to long, thin trails before sparks.
  // Never reduce them to two transparent edge samples.
  let share=curves.reduce((n,a)=>n+a.budget,0)
  const reserve=lights.reduce((n,a)=>n+a.budget,0)
  let available=share+Math.floor(.78*Math.max(0,limit-total-share-reserve))
  for(const a of curves){
    const allowance=share?Math.min(a.cost,Math.floor(a.budget*available/share)):0
    share-=a.budget
    const count=Math.min(a.pool.length,a.occupancy+1,Math.floor(allowance/32))
    if(!count)continue
    const first=layers.length,was=total
    const picks=spread(a.pool,count,a.centers,a.weight)
    append(a,picks,tubes(a.strips,Math.floor(allowance/count)))
    if(count<a.pool.length){
      const ids=new Set(picks)
      pendingSlots.push(bindPool(a,picks.concat(a.pool.filter(i=>!ids.has(i))),layers.slice(first),i=>visibleSurface(a,i)))
    }
    available-=total-was
  }
  const lightSlots=attachLights(lights,limit-total,{append,layers,core,spark})
  function assign(){
    for(const update of pendingSlots)update()
    lightSlots()
  }
  if(!total)throw Error('No visible 3D geometry. Check the selected range and active layers.')
  return {layers,total,assign}
}
