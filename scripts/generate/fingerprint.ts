import type {RenderNode} from '../../src/core/renderNode.js'
// Perceptual uniqueness fingerprint & catalog calibration (palette vs structural novelty).
import * as THREE from 'three'
import * as api from '../../src/api/index.js'
import {BLOCK_BY_ID} from '../../src/blocks/catalog.js'
import {paletteDistance} from './palettes.js'

export const DEFAULT_NOVELTY_THRESHOLD=0.22
export const PALETTE_VARIATION_THRESHOLD=0.08
const structurePenalty=0.52,unrelatedParams=0.18
// Color and spatial distances are nonnegative. Round this lower bound
// exactly as perceptualDistance rounds its total.
const differentStructureMin=+(structurePenalty+unrelatedParams).toFixed(4)

const archetypeVec=a=>{
  const map={'slash-blade':0,'beam-ray':1,'projectile-volley':2,'shield-barrier':3,'rune-seal':4,'burst-explosion':5,'shockwave-ground':6,'vortex-gravity':7,'lightning-arc':8,'fire-plume':9,'water-fluid':10,'debris-fracture':11,'aura-trail':12,'weather-sky':13}
  return map[a]??12
}

// Fast 16-bin spatial silhouette projection signature from Three.js scene graph across 3 moments.
export async function computeFingerprint(doc){
  const kindList=[]
  const collect=n=>{
    if(!n||typeof n!=='object')return
    if(n.render?.kind)kindList.push(n.render.kind)
    for(const l of n.layers??[])collect(l.effect||l.composition)
    for(const a of n.actors??[]){
      if(a.rig)kindList.push('rig:'+a.rig.type+':'+(a.rig.weapon||'sword'))
      collect(a.effect||a.composition)
    }
  }
  collect(doc)
  const structureSig=kindList.sort().join('+')
  const palette=doc.palette||doc.colors||['#201438','#ff7722','#fff4d0']
  const grid=new Float32Array(16)
  let meshCount=0,durNorm=Math.min(1,(doc.duration||3)/10)

  const inst=await api.instantiate(doc,{settings:{style:'cinematic',mood:'night'}})
  try{
    const box=new THREE.Box3(),tmp=new THREE.Vector3()
    for(const frac of [0.2,0.5,0.8]){
      inst.update(inst.duration*frac,[0,0])
      inst.group.updateMatrixWorld(true)
      inst.group.traverse((o:RenderNode)=>{
        if(o.visible&&(o.isMesh||o.isPoints||o.isLine)){
          meshCount++
          box.setFromObject(o)
          if(box.isEmpty())return
          box.getCenter(tmp)
          const gx=Math.max(0,Math.min(3,Math.floor((tmp.x+4)/2)))
          const gy=Math.max(0,Math.min(3,Math.floor(tmp.y/1.25)))
          grid[gy*4+gx]+=1
        }
      })
    }
  }finally{inst.dispose()}

  let norm=0
  for(let i=0;i<16;i++)norm+=grid[i]*grid[i]
  norm=Math.sqrt(norm)||1
  for(let i=0;i<16;i++)grid[i]/=norm

  const paramHash=Object.entries<import('../../src/core/parameterTypes.js').ParameterSpec>(doc.render?.params||doc.layers?.[0]?.effect?.render?.params||{})
    .filter(([,v])=>typeof v==='number')
    .reduce((acc,[k,v],i)=>acc+(Math.abs(v)*((i%5)+1)*0.07),0)

  return {
    structureSig,
    palette,
    archetype:archetypeVec(doc.taxonomy?.archetype||BLOCK_BY_ID[kindList[0]]?.archetype),
    durNorm,
    paramSig:+(paramHash%1).toFixed(4),
    spatial:Array.from(grid,v=>+v.toFixed(4)),
    meshNorm:Math.min(1,meshCount/45)
  }
}

// Structural fingerprint for published catalog entries.
export function fingerprintFromRecord(rec){
  const palette=rec.colors||rec.palette||['#201438','#ff7722','#fff4d0']
  const mods=(rec.mods||[]).slice().sort().join('+')
  const structureSig=rec.kind+(mods?'+'+mods:'')+(rec.pattern?':'+rec.pattern:'')+(rec.shieldMode?':'+rec.shieldMode:'')
  const paramKeys=[rec.size||1,rec.energy||1,rec.variant||0,rec.count||1,rec.realm||0,rec.branches||0]
  const paramSig=+((paramKeys.reduce((a,b,i)=>a+(Number(b)||0)*0.13*(i+1),0))%1).toFixed(4)
  return {
    id:rec.id,
    structureSig,
    palette,
    archetype:archetypeVec(rec.archetype||'aura-trail'),
    durNorm:Math.min(1,(rec.seconds||4)/10),
    paramSig,
    spatial:null,
    meshNorm:0.5
  }
}

export function perceptualDistance(a,b){
  const colorDist=paletteDistance(a.palette,b.palette)
  const sameStruct=a.structureSig===b.structureSig
  const structDist=sameStruct?0:structurePenalty
  const paramDist=sameStruct?Math.min(0.28,Math.abs((a.paramSig||0)-(b.paramSig||0))*0.9+Math.abs((a.durNorm||0)-(b.durNorm||0))*0.35):unrelatedParams
  let spatialDist=0
  if(a.spatial&&b.spatial){
    let s=0
    for(let i=0;i<16;i++)s+=(a.spatial[i]-b.spatial[i])**2
    spatialDist=Math.min(0.45,Math.sqrt(s)*0.38)
  }
  const total=+(structDist+0.42*colorDist+paramDist+spatialDist).toFixed(4)
  const paletteOnly=sameStruct&&paramDist<0.08&&spatialDist<0.08
  return {distance:total,colorDist:+colorDist.toFixed(4),sameStruct,paletteOnly}
}

export function classifyUniqueness(fp,acceptedList,threshold=DEFAULT_NOVELTY_THRESHOLD){
  let bestDist=Infinity,closest=null,bestInfo=null
  for(const ref of acceptedList){
    if(bestDist<=differentStructureMin&&fp.structureSig!==ref.structureSig)continue
    const info=perceptualDistance(fp,ref)
    if(info.distance<bestDist){bestDist=info.distance;closest=ref;bestInfo=info}
    if(bestDist===0)break
  }
  if(bestDist===Infinity)return {status:'distinct',distance:1,closestId:null}
  if(bestInfo.paletteOnly&&bestInfo.colorDist>=PALETTE_VARIATION_THRESHOLD){
    return {status:'variant',reason:'palette-only variation belongs inside existing family',distance:bestDist,closestId:closest.id??closest.name}
  }
  if(bestDist<threshold){
    return {status:'duplicate',reason:`perceptual distance ${bestDist} < ${threshold}`,distance:bestDist,closestId:closest.id??closest.name}
  }
  return {status:'distinct',distance:bestDist,closestId:closest.id??closest.name}
}

export function calibrateCatalog(records,threshold=DEFAULT_NOVELTY_THRESHOLD){
  const distinct=[],variations=[],duplicates=[],groups=new Map()
  for(const rec of records){
    const fp=fingerprintFromRecord(rec)
    const same=groups.get(fp.structureSig)??[]
    let verdict=classifyUniqueness(fp,same,threshold)
    // Outside this group a palette variation is impossible. A tie can
    // still affect the closest ID, so keep catalog order at the boundary.
    if(verdict.distance>=differentStructureMin&&(same.length||threshold>differentStructureMin))
      verdict=classifyUniqueness(fp,distinct,threshold)
    if(verdict.status==='distinct'){
      distinct.push(fp)
      same.push(fp)
      groups.set(fp.structureSig,same)
    }
    else if(verdict.status==='variant')variations.push({id:rec.id,closestId:verdict.closestId,distance:verdict.distance})
    else duplicates.push({id:rec.id,closestId:verdict.closestId,distance:verdict.distance})
  }
  return {
    total:records.length,
    distinctCount:distinct.length,
    variationCount:variations.length,
    duplicateCount:duplicates.length,
    boundarySamples:[...variations.slice(0,12),...duplicates.slice(0,12)]
  }
}
