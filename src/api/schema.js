import {effects,patternNames} from '../catalog/collection.js'
import {controlsOf} from '../core/registry.js'
import {rates,shots} from '../engine/shots.js'
import {looks} from '../engine/looks.js'
import {FORMAT} from './document.js'
import {roles,types} from './catalog.js'
import {base,defaults,layerKinds,moods,numberFields,qualities,styles} from './state.js'

// JSON Schemas (draft 2020-12) of the three document levels, the editor
// settings and the parameters of every renderer kind. validate.js checks
// documents against these same objects, so the docs cannot drift from the
// checks. Ranges: "editor" = the editor's slider limits (enforced), "observed"
// = min/max over published presets (enforced only for variant indices),
// "unknown" = the renderer reads the value but no limit is defined yet.
export const kinds=[...new Set(effects.map(e=>e.kind))].sort()
export const modKinds=Object.keys(layerKinds)
export const eventTypes=['contact','impact','cut','quake','splash','blast','wave','break']
const name={type:'string',pattern:'^[a-z][a-z0-9_-]{0,47}$',description:'Local name, unique among siblings, e.g. "core" or "sparks".'}
const color={type:'string',pattern:'^#[0-9a-fA-F]{6}$',description:'sRGB colour "#rrggbb".'}
const unit={type:'number',minimum:0,maximum:1}
const vec3={type:'array',items:{type:'number'},minItems:3,maxItems:3,description:'[x, y, z] in metres, y up.'}
const ref={type:'string',pattern:'^(fx:[1-9][0-9]*|key:[a-z0-9-]+:[a-z0-9-]+|(comp|scene|draft):[a-z0-9][a-z0-9-]{0,63})$',
  description:'Component reference: "fx:<id>" published preset, "key:<pack>:<slug>" stable key, "comp:<slug>" / "scene:<slug>" / "draft:<slug>" local library.'}
const window={type:'array',prefixItems:[unit,unit],minItems:2,maxItems:2,
  description:'[a, b] time window as fractions of the parent duration; the child plays its whole timeline inside it. Default [0, 1].'}
const values={type:'object',description:'Input values for the child: {input: value}. "$name" takes the parent input or header field (e.g. "$palette"), "$event.<field>" an event field in scene links.'}

const header={
  format:{const:FORMAT},
  level:{enum:['effect','composition','scene']},
  id:{type:'integer',minimum:1,description:'Public ID of a published item (from ids.lock.json). Drafts have none.'},
  key:{type:'string',pattern:'^[a-z0-9-]+:[a-z0-9-]+$',description:'Stable internal identity <pack>:<slug> of a published item.'},
  origin:{...ref,description:'Draft only: the published item it was derived from. Legacy renderers key some looks by that ID.'},
  name:{type:'string',minLength:1,maxLength:120},
  description:{type:'string',maxLength:2000,description:'One sentence of what happens and when it hits.'},
  taxonomy:{type:'object',additionalProperties:false,properties:{
    type:{enum:types},role:{enum:roles},element:{type:'string'},scale:{enum:['small','medium','epic']},
    playback:{enum:['once','loop','still']},collection:{type:'string',description:'Themed series (shelf), e.g. "Astral Arsenal".'},
    family:{type:'string',description:'Variant group: same component, other inputs.'},tags:{type:'array',items:{type:'string'}}}},
  palette:{type:'array',items:color,minItems:3,maxItems:3,description:'Three colours: shadow, body, highlight.'},
  duration:{type:'number',exclusiveMinimum:0,maximum:600,description:'Seconds of one take at energy 1 (displayed length = duration / energy).'},
  loop:{type:'boolean'},
  seed:{type:'integer',minimum:0,maximum:4294967295,description:'Random seed. Published presets use their ID.'},
  phases:{type:'array',items:{type:'array',prefixItems:[unit,{type:'string'}],minItems:2,maxItems:2},
    description:'[[start 0..1, title], ...] in local normalized time. Derived when absent.'},
  inputs:{type:'object',additionalProperties:{$ref:'#/$defs/input'},description:'Exposed parameters of this component.'},
  anchors:{type:'object',additionalProperties:vec3,description:'Named local points: origin, muzzle, target, impact, ground or custom.'},
  events:{type:'array',items:{$ref:'#/$defs/event'},description:'Out events in local normalized time. Derived when absent.'},
  actions:{type:'array',items:{type:'string'},description:'In actions a scene link may trigger, e.g. impact, break, raise, launch, start, stop, fade.'},
  derived:{type:'array',items:{type:'string'},description:'Header fields filled by resolve(), never authored.'}
}
const effectBody={type:'object',required:['level','render'],additionalProperties:false,properties:{
  ...header,level:{const:'effect'},
  render:{type:'object',required:['kind'],additionalProperties:false,properties:{
    kind:{enum:kinds,description:'Renderer. See schema("<kind>") for its params.'},
    params:{type:'object',description:'Renderer parameters, validated per kind.'}}}}}
const layer={type:'object',required:['as'],additionalProperties:false,properties:{
  as:name,use:ref,effect:{$ref:'#/$defs/effect'},composition:{$ref:'#/$defs/composition'},
  at:window,speed:{type:'number',exclusiveMinimum:0,maximum:16},anchor:{type:'string',description:'Parent anchor "<layer>.<anchor>" to attach to.'},
  with:values,transform:{$ref:'#/$defs/transform'},
  mod:{type:'boolean',description:'Legacy stacked layer: shares the main layer params, seed + 127·i, density ×0.82. Needs an inline effect of a mod kind with empty params.'},
  override:{type:'object',description:'Escape hatch: deep params of the child. Flagged by lint.'},
  from:{...ref,description:'Set by resolve(): the reference this inline component came from.'}}}
const compositionBody={type:'object',required:['level','layers'],additionalProperties:false,properties:{
  ...header,level:{const:'composition'},layers:{type:'array',items:{$ref:'#/$defs/layer'},minItems:1,maxItems:64}}}
const actor={type:'object',required:['as'],additionalProperties:false,properties:{
  as:name,use:ref,effect:{$ref:'#/$defs/effect'},composition:{$ref:'#/$defs/composition'},
  position:vec3,rotation:vec3,scale:{type:'number',exclusiveMinimum:0},with:values,at:window,
  spawn:{type:'object',additionalProperties:false,properties:{count:{type:'integer',minimum:1,maximum:64},
    pattern:{type:'string'},interval:{type:'number',minimum:0,maximum:10},from:vec3,
    to:{anyOf:[vec3,{type:'string',description:'"<actor>.<anchor>"'}]}}},
  from:{...ref,description:'Set by resolve().'}}}
const link={type:'object',required:['on'],additionalProperties:false,properties:{
  on:{type:'string',pattern:'^[a-z][a-z0-9_-]*\\.[a-z][a-z0-9:_-]*$',description:'"<actor>.<event>", e.g. "volley.contact".'},
  do:{type:'string',pattern:'^[a-z][a-z0-9_-]*\\.[a-z][a-z0-9_-]*$',description:'"<actor>.<action>", e.g. "barrier.impact".'},
  spawn:{type:'object',properties:{use:ref,effect:{$ref:'#/$defs/effect'},at:{type:'string'}}},with:values}}
const sceneBody={type:'object',required:['level','actors'],additionalProperties:false,properties:{
  ...header,level:{const:'scene'},actors:{type:'array',items:{$ref:'#/$defs/actor'},minItems:1,maxItems:64},
  links:{type:'array',items:{$ref:'#/$defs/link'},maxItems:256},
  outcome:{type:'object',additionalProperties:false,properties:{rule:{enum:['integrity','none']},barrier:{type:'string'},
    result:{enum:['auto','protect','break']}}},
  camera:{type:'object',properties:{hint:{type:'string'}}}}}
const defs={
  effect:effectBody,composition:compositionBody,scene:sceneBody,layer,actor,link,
  input:{type:'object',required:['type'],additionalProperties:false,properties:{
    type:{enum:['number','integer','boolean','string','color','palette','enum']},min:{type:'number'},max:{type:'number'},
    default:{},value:{},enum:{type:'array'},label:{type:'string'},
    bind:{type:'array',items:{type:'string'},description:'Paths inside this component, e.g. "layers[*].palette" or "layers[0].params.size".'}}},
  event:{type:'object',required:['at','type'],properties:{at:unit,
    type:{type:'string',pattern:'^('+eventTypes.join('|')+'|phase:.+)$'},power:{type:'number',minimum:0},
    span:{type:'number',minimum:0},point:{type:'array',items:{type:'number'},minItems:2,maxItems:3}}},
  transform:{type:'object',additionalProperties:false,properties:{position:vec3,rotation:vec3,
    scale:{anyOf:[{type:'number',exclusiveMinimum:0},vec3]}}}
}
const top=body=>({...body,required:['format',...body.required,'name']})
export const documentSchema={$schema:'https://json-schema.org/draft/2020-12/schema',$id:'https://eteru.dev/schema/eteru-vfx-1.json',
  title:'eteru-vfx/1 document',description:'Effect, composition or scene. A component exposes inputs, anchors, events and actions.',
  oneOf:[top(effectBody),top(compositionBody),top(sceneBody)],'x-discriminator':'level',$defs:defs}

// Parameter docs of one renderer kind, from its published presets.
const known={
  size:'Overall size of the preset (metres at scale 1). resolve() fills 1 when absent.',energy:'Playback rate multiplier; displayed length = duration / energy. resolve() fills 1 when absent.',
  variant:'Variant index inside the renderer family.',cat:'Legacy numeric library category, kept for saved projects.',
  paletteName:'Display name of the palette.',influence:'Sub-series label.',contacts:'Authored contact events [{at, type, power, span, x, y}].',
  cine:'Camera rig cues for the cinematic director.',count:'Number of projectiles.',interval:'Seconds between shots.',
  pattern:'Volley formation.',shieldMode:'Barrier behaviour.',source:'Grammar: where the strike comes from.',
  flight:'Grammar: how it travels.',impact:'Grammar: how it lands.',sequence:'Ordered motifs of the score.',
  score:'Motifs of the score.',script:'Timed motif script, e.g. "B3 D13". Copy from a preset of the same kind.',
  spiritScore:'Timed brush script. Copy from a preset of the same kind.',cues:'Timed cue script. Copy from a preset of the same kind.'
}
const instance=Object.keys(defaults).filter(k=>k!=='main')
const enums={...controlsOf({kind:'volley'}).options,pattern:Object.keys(patternNames),shieldMode:[...controlsOf({kind:'bastion'}).shieldModes,'active']}
const cache=new Map()
function kindParams(kind){
  if(cache.has(kind))return cache.get(kind)
  const seen=new Map(),records=effects.filter(e=>e.kind===kind)
  const skip=new Set(['id','kind','mods','short','name','colors','duration','loop','phases','element','scaleTag','inspiration','keywords'])
  for(const e of records)for(const [field,value] of Object.entries(e)){
    if(value===undefined||skip.has(field))continue
    const key=field==='palette'?'paletteName':field
    const row=seen.get(key)??{types:new Set(),min:Infinity,max:-Infinity,strings:new Set(),n:0,int:true}
    const type=Array.isArray(value)?'array':value===null?'null':typeof value
    row.types.add(type);row.n++
    if(type==='number'){row.min=Math.min(row.min,value);row.max=Math.max(row.max,value);row.int&&=Number.isInteger(value)}
    if(type==='string')row.strings.add(value)
    seen.set(key,row)
  }
  const properties={}
  for(const [key,row] of seen){
    const p={description:(known[key]??'Renderer parameter.')+' Used by '+row.n+' of '+records.length+' presets.'}
    const kinds=[...row.types]
    if(kinds.length===1&&kinds[0]==='number'){
      p.type=row.int&&['variant','cat','count','branches','realm','finish'].includes(key)?'integer':'number'
      const range=numberFields[key]
      if(range){p.minimum=range[1];p.maximum=range[2];p['x-range']='editor';p['x-label']=range[0]}
      else if(key==='variant'){p.minimum=0;p.maximum=row.max;p['x-range']='observed'}
      else p['x-range']='unknown'
      p['x-observed']=[row.min,row.max]
    }else if(kinds.length===1&&kinds[0]==='string'){
      p.type='string'
      if(enums[key]){p.enum=enums[key];p['x-range']='editor'}
      else if(['source','flight','impact','arms'].includes(key)&&row.strings.size<=80){p.enum=[...row.strings].sort();p['x-range']='observed'}
      else p.examples=[...row.strings].slice(0,3)
    }else p.type=kinds.length===1?kinds[0]:kinds
    properties[key]=p
  }
  for(const key of instance){
    const [label,min,max]=numberFields[key]
    properties[key]={type:'number',minimum:min,maximum:max,default:defaults[key],'x-range':'editor','x-label':label,
      description:'Instance tuning ('+label+'), default '+defaults[key]+'. Same as the editor slider.'}
  }
  const schema={$schema:'https://json-schema.org/draft/2020-12/schema',title:kind+' params',type:'object',
    additionalProperties:false,properties,
    'x-presets':records.length,'x-example':records[0]?.id,'x-mod-kind':modKinds.includes(kind)}
  cache.set(kind,schema)
  return schema
}

// Look, camera, wind and scene settings of exports, previews and instances.
export function settingsSchema(){
  const properties={}
  for(const [key,value] of Object.entries({...base,...defaults})){
    const range=numberFields[key]
    if(range)properties[key]={type:'number',minimum:range[1],maximum:range[2],'x-label':range[0]}
    else if(typeof value==='boolean')properties[key]={type:'boolean'}
    else if(typeof value==='number')properties[key]={type:'number'}
  }
  Object.assign(properties,{
    style:{enum:Object.keys(styles),description:'Look: '+Object.entries(styles).map(([k,[l]])=>k+' = '+l).join(', ')},
    mood:{enum:Object.keys(moods),description:'Sky and light: '+Object.entries(moods).map(([k,[l]])=>k+' = '+l).join(', ')},
    quality:{enum:Object.keys(qualities)},viewMode:{enum:['normal','cinema'],description:'normal = fixed viewpoint, cinema = director camera.'},
    shot:{enum:Object.keys(shots)},cadence:{enum:rates},cameraCadence:{enum:['effect',...rates.slice(1)]},
    lod:{enum:['auto','0','1','2','3']},hz:{enum:[0,15,24,30,60,90,120,144,165,240]},
    repeat:{type:'boolean',description:'Play the take in a loop.'},platform:{type:'boolean'},main:{type:'boolean',description:'Show the main layer.'}
  })
  return {$schema:'https://json-schema.org/draft/2020-12/schema',title:'Editor settings',type:'object',additionalProperties:false,
    properties,'x-looks':Object.keys(looks)}
}

export function schema(of='document'){
  if(of==='document')return documentSchema
  if(['effect','composition','scene'].includes(of))return {$schema:documentSchema.$schema,...top(defs[of]),$defs:defs}
  if(of==='settings')return settingsSchema()
  if(of==='kinds')return {kinds:kinds.map(k=>({kind:k,presets:kindParams(k)['x-presets'],example:'fx:'+kindParams(k)['x-example'],mod:modKinds.includes(k)})),modKinds}
  if(kinds.includes(of))return kindParams(of)
  throw Object.assign(Error('Unknown schema "'+of+'". Use document, effect, composition, scene, settings, kinds or a renderer kind.'),{code:'not_found'})
}
export {kindParams}
