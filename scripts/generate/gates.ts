import type {RenderNode} from '../../src/core/renderNode.js'
// Fast Node quality gates, cost budget enforcement, taxonomy auto-assignment, and title/summary lint.
import * as api from '../../src/api/index.js'
import {ARCHETYPE_LABELS,DEFAULT_ARCHETYPE_BY_TYPE,DEFAULT_ROLE_BY_TYPE,ROLE_LABELS,TYPE_LABELS} from '../../src/catalog/taxonomy.js'
import {BLOCK_BY_ID} from '../../src/blocks/catalog.js'

const BANNED_WORDS=['test','dummy','placeholder','untitled','asdf','todo','fixme','lorem','ipsum','foo','bar']
const ELEMENT_LIST=['Fire','Ice','Arcane','Nature','Light','Shadow','Earth','Air','Storm','Water']

export function lintCandidateMeta(doc,seenTitles?){
  const issues=[]
  const name=String(doc?.name||'').trim()
  const desc=String(doc?.description||'').trim()
  if(name.length<4||name.length>64)issues.push('name length must be 4..64')
  if(desc.length<12||desc.length>220)issues.push('description length must be 12..220')
  if(/[.!?;,]$/.test(name))issues.push('name must not end with punctuation')
  const lower=name.toLowerCase()
  for(const bw of BANNED_WORDS){
    if(new RegExp(`\\b${bw}\\b`,'i').test(name+' '+desc))issues.push('banned word: '+bw)
  }
  if(seenTitles?.has(lower))issues.push('duplicate title: '+name)
  return {ok:issues.length===0,issues}
}

export function assignTaxonomy(doc){
  const t=doc.taxonomy||{}
  const kind=doc.render?.kind||doc.layers?.[0]?.effect?.render?.kind||doc.actors?.find(a=>a.effect)?.effect?.render?.kind||''
  const blk=BLOCK_BY_ID[kind]
  const type=t.type||blk?.type||'aura'
  const role=t.role||blk?.role||DEFAULT_ROLE_BY_TYPE[type]||'support'
  const archetype=DEFAULT_ARCHETYPE_BY_TYPE[type]||'aura-trail'
  const element=ELEMENT_LIST.includes(t.element)?t.element:'Arcane'
  const scale=['small','medium','epic'].includes(t.scale)?t.scale:'medium'
  const playback=doc.loop?'loop':'once'
  const summary=[
    TYPE_LABELS[type]||type,
    ROLE_LABELS[role]||role,
    element,
    scale,
    playback,
    ARCHETYPE_LABELS[archetype]||archetype,
    t.collection||'Generated Grammar'
  ].join(' · ')
  return {...t,type,role,archetype,element,scale,playback,summary}
}

export function collectCostAndTimings(doc){
  let draws=0,verts=0,instances=0
  const checkNode=(n)=>{
    if(!n||typeof n!=='object')return
    const k=n.render?.kind
    if(k&&BLOCK_BY_ID[k]){
      const b=BLOCK_BY_ID[k].budgets?.lod0||{draws:2,verts:3000,instances:40}
      draws+=b.draws;verts+=b.verts;instances+=b.instances
    }else if(k){
      draws+=2;verts+=2500;instances+=32
    }
    for(const l of n.layers??[]){
      if(l.at&&(l.at[0]<0||l.at[1]>1||l.at[0]>=l.at[1]))throw Error('invalid layer window '+JSON.stringify(l.at))
      checkNode(l.effect||l.composition)
    }
    for(const a of n.actors??[]){
      if(a.at&&(a.at[0]<0||a.at[1]>1||a.at[0]>=a.at[1]))throw Error('invalid actor window '+JSON.stringify(a.at))
      checkNode(a.effect||a.composition)
    }
    for(const ev of n.events??[]){
      if(!Number.isFinite(ev.at)||ev.at<0||ev.at>1)throw Error('event outside [0,1]')
    }
  }
  checkNode(doc)
  return {draws,verts,instances}
}

export async function runQualityGates(doc,{seenTitles=null,checkRuntime=true,maxDraws=64,maxVerts=120000}={}){
  const reasons=[]
  const v=api.validate(doc)
  if(!v.ok)reasons.push('schema: '+v.errors.slice(0,2).map(e=>e.path+' '+e.message).join('; '))
  const lint=lintCandidateMeta(doc,seenTitles)
  if(!lint.ok)reasons.push('lint: '+lint.issues.join(', '))
  let cost={draws:0,verts:0,instances:0}
  try{
    cost=collectCostAndTimings(doc)
    if(cost.draws>maxDraws||cost.verts>maxVerts)reasons.push(`budget exceeded (${cost.draws} draws, ${cost.verts} verts)`)
  }catch(err){
    reasons.push('timing: '+err.message)
  }
  if(!Number.isFinite(doc.duration)||doc.duration<=0||doc.duration>30)reasons.push('duration out of bounds')
  let bounds=null
  if(reasons.length===0&&checkRuntime){
    try{
      const inst=await api.instantiate(doc,{settings:{style:'cinematic',mood:'night'}})
      inst.update(inst.duration*0.45,[0,0])
      let finite=true,nonEmpty=false
      inst.group.traverse((o:RenderNode)=>{
        if(o.position&&(!Number.isFinite(o.position.x)||!Number.isFinite(o.position.y)||!Number.isFinite(o.position.z)))finite=false
        if(o.isMesh||o.isPoints||o.isLine)nonEmpty=true
      })
      inst.dispose()
      if(!finite)reasons.push('non-finite transforms at mid-time')
      if(!nonEmpty)reasons.push('empty frame geometry')
      bounds={finite,nonEmpty}
    }catch(err){
      reasons.push('instantiate failed: '+err.message)
    }
  }
  return {ok:reasons.length===0,reasons,cost,bounds,taxonomy:assignTaxonomy(doc)}
}
