import {twigs} from './structure/twigs.js'
import {link} from './structure/joints.js'
import {mulberry32} from '../../../core/rng.js'
import {crownPlan,specimenSeed} from '../../../core/formKit/grove.js'
import {species} from '../species.js'
import {entries} from './list.js'
import {grow as northern} from './families/north/index.js'
import {grow as temperate} from './families/broadleaf/index.js'
import {grow as tropical} from './families/tropics/index.js'
import {grow as shrub} from './families/shrubs/index.js'
import {grow as cliff} from './families/cliffs/index.js'
import {grow as giant} from './families/ancients/index.js'

const growers={conifers:northern,sculpted:northern,broadleaf:temperate,orchard:temperate,
  palms:tropical,exotic:tropical,shrubs:shrub,flowers:shrub,ancients:giant,cliffs:cliff}

// Separate streams for architecture and surface detail: a cheaper mesh must
// have the exact same branch forks, flowers, buds and distribution of fruit.
function nursery(spec,seed,stage){
  const stream=specimenSeed(spec.id,seed)
  const random=mulberry32(stream)
  const scale=[.63,1,1.26][stage]
  const point=xyz=>xyz.map(v=>v*scale)
  const branches=[],sprays=[],clouds=[],accents=[]
  let mount
  const api={
    mount:({rocks,at})=>{
      mount={at:point(at),rocks:rocks.map(({hub,base,shade,facets})=>({
        hub:point(hub),base:point(base),shade,facets:facets.map(edge=>edge.map(point))
      }))}
    },
    key:spec.key,seed,stage,random,sap:spec.sap,
    between:(lo,hi)=>lo+(hi-lo)*random(),spread:amp=>amp*(2*random()-1),
    count:(lo,hi)=>lo+Math.floor(random()*(hi-lo+1)),pick:a=>a[Math.floor(random()*a.length)],
    branch:(path,base,tip,o:{profile?:string}={})=>{
      const baseB={...o,path:path.map(point),base:base*scale,tip:tip*scale}
      const b:typeof baseB & {ancient?:boolean}=baseB
      if(o.profile)b.profile=point(o.profile)
      if(spec.group==='ancients')b.ancient=true
      return branches.push(b)
    },
    spray:(path,width,o={})=>sprays.push({...o,path:path.map(point),width:width*scale}),
    cloud:(at,radii,o={})=>clouds.push({...o,at:point(at),radii:point(radii)}),
    accent:(at,radius,o={})=>accents.push({...o,at:point(at),radius:radius*scale})
  }
  growers[spec.group](api)
  const result={branches,sprays,clouds,accents,stream,streams:crownPlan(stream),scale,mount}
  return result as typeof result & {twigs?:unknown[]}
}

function bounds({branches,sprays,clouds,accents,mount}){
  let high=0,radius=0,x0=Infinity,x1=-Infinity
  const visit=([x,y,z],r,h=r)=>{
    x0=Math.min(x0,x-r);x1=Math.max(x1,x+r)
    radius=Math.max(radius,Math.hypot(x,z)+r)
    high=Math.max(high,y+h)
  }
  for(const a of branches)for(const p of a.path)visit(p,a.tip)
  if(mount)for(const rock of mount.rocks){
    for(const rows of rock.facets)for(const corner of rows)visit(corner,0)
  }
  const lobes=[]
  for(const {at,radii:[rx,ry,rz],tilt=0} of clouds){
    const c=Math.cos(tilt),s=Math.sin(tilt)
    const w=Math.hypot(rx*c,ry*s),h=Math.hypot(ry*c,rx*s)
    visit(at,Math.max(w,rz)*1.12,h*1.14)
    lobes.push([...at,w,h,rz])
  }
  for(const {path,width} of sprays){
    for(const p of path)visit(p,width*.53,width*.29)
    const a=path[0],b=path.at(-1),center=a.map((v,i)=>(v+b[i])*.5)
    lobes.push([...center,...a.map((v,i)=>Math.abs(v-b[i])*.48+width*.38)])
  }
  for(const {at,radius} of accents)visit(at,radius)
  const height=Math.max(.15,high)
  if(!lobes.length)lobes.push([0,height*.55,0,radius,height*.42,radius])
  return {height,lobes,extent:[radius,height],focus:[(x0+x1)*(mount?.46:.18),height*.506]}
}

const cache=new Map()
export function layout(variant,seed,stage=1){
  const spec=entries[variant-species.length]
  if(!spec)throw Error('Unknown garden plant '+variant)
  seed=(seed??spec.id)>>>0
  stage=Math.max(0,Math.min(2,Math.round(stage)))
  const key=variant+'/'+seed+'/'+stage
  if(cache.has(key))return cache.get(key)
  const parts=nursery(spec,seed,stage),box=bounds(parts)
  parts.twigs=twigs(parts,box.height,link(parts,box.height))
  const template=species[spec.group==='shrubs'||spec.group==='flowers'?2:0]
  const {motion}=template,wind=spec.wind
  const plant={garden:spec,key:spec.key,seed,stage,colors:spec.colors,wood:parts.branches.length>0,
    ...parts,...box,light:template.light,
    motion:{...motion,lag:.16+.12*wind,crown:1+.16*wind}}
  if(cache.size>=12)cache.delete(cache.keys().next().value)
  cache.set(key,plant)
  return plant
}
