import {defineBlock} from '../../core/blocks.js'
import {blockMeta} from '../shared.js'

export const FRAG_COMMON=`
uniform vec3 uShadow;
uniform vec3 uMid;
uniform vec3 uHigh;
uniform float uTime;
uniform float uPhase;
uniform float uEnv;
uniform float uSeed;
uniform float uIntensity;
varying vec2 vUv;
varying vec3 vNormalV;
varying vec3 vPos;
`

// The runtime exposes independent, editable parameter records and the
// default draw budgets. The catalog also has field descriptions and
// tighter per-block budgets for the inspector. Keep these views separate.
export function definePrismatic({id,description=undefined,build}){
  const spec=blockMeta(id)
  const params={}
  for(const [key,{description:help,...field}] of Object.entries<import('../../core/parameterTypes.js').ParameterSpec>(spec.params)){
    if(field.enum)field.enum=field.enum.slice()
    params[key]=field
  }
  const anchors=Object.fromEntries(Object.entries<number[]>(spec.anchors).map(([key,point])=>[key,point.slice()]))
  defineBlock({
    ...spec,description:description??spec.description,params,anchors,
    events:spec.events.map(event=>({...event})),budgets:undefined,build
  })
}
