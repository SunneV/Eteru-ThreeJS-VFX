import type {FieldSample} from './frameTypes.js'
// One-file native VFX Block plug-in registry (architecture contract §1 + Step 8).
// A block implements { id, name, archetype, role, params, anchors, events, actions, budgets, build(ctx, params) }.
// Every registered block automatically integrates with schema(), validate(), Node Graph, Timeline, Inspector, Debug, and MCP.
import * as T from 'three'
import * as glsl from './glsl/index.js'
import {fxMaterial,applyPlayEnvelope} from './material.js'
import {lcg,jumpGenerator} from './rng.js'
import * as geo from './geometry/index.js'
import {defineKind,definePack,definePackRuntime,defineRuntime,register,registerRuntime,packOf,isPackLoaded} from './registry.js'

const blockSpecs=new Map()
const blockRuntimes=new Map()
let blocksPackRegistered=false
let blocksRuntimeRegistered=false

const validId=v=>typeof v==='string'&&/^blk-[a-z0-9-]+$/.test(v)

export function defineBlock(spec){
  if(!validId(spec?.id))throw Error('defineBlock: `id` must match ^blk-[a-z0-9-]+$')
  if(typeof spec.name!=='string'||!spec.name.trim())throw Error('defineBlock '+spec.id+': `name` is required')
  if(typeof spec.build!=='function')throw Error('defineBlock '+spec.id+': `build(ctx, params)` function is required')

  const normalized=Object.freeze({
    id:spec.id,
    name:spec.name,
    description:spec.description??spec.name,
    archetype:spec.archetype??'aura-trail',
    role:spec.role??'attack',
    type:spec.type??'aura',
    element:spec.element??'Arcane',
    scale:spec.scale??'medium',
    playback:spec.playback??'once',
    previewSurface:spec.previewSurface??false,
    duration:spec.duration??2.5,
    params:Object.freeze({...spec.params}),
    anchors:Object.freeze({...spec.anchors}),
    events:Object.freeze([...(spec.events??[])]),
    actions:Object.freeze([...(spec.actions??['start','stop','fade'])]),
    budgets:Object.freeze(spec.budgets??{lod0:{draws:4,verts:24000,instances:512},lod1:{draws:4,verts:16000,instances:320},lod2:{draws:2,verts:8000,instances:128},lod3:{draws:1,verts:3000,instances:48}}),
    build:spec.build
  })
  blockSpecs.set(spec.id,normalized)
  blockRuntimes.set(spec.id,normalized)
  return normalized
}

export function registerBlockLight(list:ReadonlyArray<{
  id:string,type:string,role:string,archetype:string,params:Record<string,import('./parameterTypes.js').ParameterSpec>,
  anchors:object,events:{type:string}[],actions:unknown
}>=[...blockSpecs.values()]){
  if(blocksPackRegistered||!list.length)return
  blocksPackRegistered=true
  if(packOf('blocks'))return
  const kinds=list.map(b=>defineKind({
    kind:b.id,
    phases:[[0,'Start'],[0.25,'Active'],[0.65,'Peak'],[0.9,'Fade']],
    search:{taxonomy:{type:b.type,role:b.role,archetype:b.archetype},collection:'Native Blocks'},
    params:b.params,
    interface:{
      inputs:Object.fromEntries(Object.entries<import('./parameterTypes.js').ParameterSpec>(b.params).map(([k,s])=>[k,{type:s.type||'number',min:s.minimum,max:s.maximum,default:s.default,enum:s.enum,label:s.label||k}])),
      anchors:Object.keys(b.anchors),
      events:b.events.map(e=>e.type),
      actions:b.actions
    }
  }))
  register(definePack({key:'blocks',label:'Native Blocks',kinds}))
}

export function registerBlockRuntime(list=[...blockRuntimes.values()]){
  registerBlockLight(list)
  if(blocksRuntimeRegistered||isPackLoaded('blocks')||!list.length)return
  blocksRuntimeRegistered=true
  const rtKinds=list.map(b=>defineRuntime({
    kind:b.id,
    render:(group,recipe)=>{
      const ctx=createBlockContext({
        group,
        palette:recipe.colors??['#201438','#ff7722','#fff4d0'],
        seed:recipe.seed??1,
        lod:recipe.lod??0,
        style:recipe.style??recipe.look??'cinematic',
        size:recipe.size??1,
        scale:recipe.scale??1,
        duration:recipe.duration??b.duration,
        anchors:recipe._anchors,
        fields:recipe._fields,
        emitLight:recipe._emitLight,
        emitPost:recipe._emitPost,
        debug:recipe._debug
      })
      const inst=b.build(ctx,{...defaultsForBlock(b),...recipe})
      const tick=(t,wx=0,wz=0,extra={})=>{
        inst.update?.(t,{wx,wz,t,duration:recipe.duration??b.duration,lod:recipe.lod??0,...extra})
      }
      if(inst.dispose)tick.dispose=()=>inst.dispose()
      return tick
    }
  }))
  registerRuntime(definePackRuntime({key:'blocks',kinds:rtKinds}))
}

export function defaultsForBlock(specOrId){
  const b=typeof specOrId==='string'?blockSpecs.get(specOrId):specOrId
  if(!b)return {}
  const out={}
  for(const [k,s] of Object.entries<import('./parameterTypes.js').ParameterSpec>(b.params??{}))if(s&&'default' in s)out[k]=s.default
  return out
}

function retintHex(hex,style){
  const col=new T.Color(hex)
  if(style==='natural')col.lerp(new T.Color().setScalar(.24*col.r+.64*col.g+.12*col.b),.19).multiplyScalar(.79)
  else if(style==='toon'||style==='cartoon'||style==='ink')col.offsetHSL(0,.15,.02)
  else if(style==='stylized')col.offsetHSL(.015,.07,.035)
  return '#'+col.getHexString()
}

function stillFields(_pos,out:FieldSample={}){
  out.wind??=[0,0]
  out.gravity??=[0,-9.81,0]
  out.vortex=null
  return out
}

export function fieldProbe(ctx,y){
  const position=[0,y,0],sample={}
  return ()=>ctx.fields(position,sample)
}

interface BlockOptions {
  group?:T.Group
  palette?:string[]
  style?:string
  lod?:number
  seed?:number
  size?:number
  scale?:number
  duration?:number
  anchors?:{get:(...args:unknown[])=>unknown,sample:(...args:unknown[])=>unknown,set:(...args:unknown[])=>void}
  fields?:(point:number[],out:FieldSample)=>FieldSample
  emitLight?:(...args:unknown[])=>void
  emitPost?:(post:import('./frameTypes.js').FilmFrame)=>void
  debug?:(...args:unknown[])=>void
}
export function createBlockContext(opts:BlockOptions={}){
  const group=opts.group??new T.Group()
  const palette=(opts.palette??['#201438','#ff7722','#fff4d0']).map(h=>retintHex(h,opts.style||'cinematic'))
  const lod=Math.max(0,Math.min(3,Number(opts.lod??0)|0))
  const lodFactor=[1,0.7,0.42,0.2][lod]
  const rng=lcg((opts.seed??1)>>>0)
  const result={
    T,
    group,
    glsl,
    material:fxMaterial,
    applyPlayEnvelope,
    geo,
    rng,
    jumpRng:n=>jumpGenerator((opts.seed??1)>>>0,n),
    lod,
    lodFactor,
    style:opts.style||'cinematic',
    isFilm:['cinematic','natural'].includes(opts.style||'cinematic'),
    palette,
    colors:palette,
    seed:(opts.seed??1)>>>0,
    size:opts.size??1,
    scale:opts.scale??1,
    duration:opts.duration??2.5,
    anchors:opts.anchors??{get:()=>null,sample:()=>null,set:()=>{}},
    fields:opts.fields??stillFields,
    emitLight:opts.emitLight??(()=>{}),
    emitPost:opts.emitPost??(()=>{}),
    debug:opts.debug??(()=>{})
  }
  return result as typeof result & {pathMotion?:unknown,bendPath?:unknown,loop?:boolean}
}

export const blockOf=id=>blockSpecs.get(id)??null
export const hasBlock=id=>blockSpecs.has(id)
export const allBlocks=()=>[...blockSpecs.values()]
export const blockBuilderOf=id=>blockRuntimes.get(id)?.build??null
