import * as api from '../src/api/index.js'
import {check} from '../src/core/document/validate.js'
import {ensureCreativeComposition} from '../src/catalog/creativeConvert.js'
import {applyGizmos, handles} from './author/gizmo.mjs'
import {directSpell, styles} from './author/director.mjs'
import {purposes} from './author/purpose.mjs'

const number = {type:'number'}
const vector = {type:'array',items:number,minItems:3,maxItems:3}
const path = {type:'array',items:vector,minItems:2,maxItems:16}
const style = {type:'string',enum:Object.keys(styles)}
const layer = {type:'string',minLength:1,description:'Layer alias or $selected. Defaults to the selection shared in Live, or the only layer.'}
const base = {
  ref:{anyOf:[{type:'integer',minimum:1},{type:'string',minLength:1}],description:'Catalog ID, key, draft, composition reference or editor:active. Supply exactly one of ref and doc.'},
  doc:{type:'object',description:'An eteru-vfx/1 effect or composition document.'},
  revision:{type:'string',description:'Revision from vfx_editor, required for editor:active.'},
  save_as:{type:'string',minLength:1,description:'Optional workspace draft name for the first proposed document.'},
  layer
}
const ordering = {
  purpose:{type:'string',enum:purposes,default:'projectile',description:'Choreography and layer budget. Stationary purposes adapt the selected renderer to a native block while keeping its palette, seed and alias.'},
  preserve_core:{type:'boolean',default:false,description:'For stationary purposes keep the selected renderer as a visible extra core. Its own animation and cost remain.'},
  name:{type:'string',minLength:1,maxLength:100},
  duration:{type:'number',exclusiveMinimum:0,maximum:600,description:'Take length in seconds.'},
  impact:{type:'number',minimum:.2,maximum:.86,description:'Contact or peak as a fraction of the full clip.'},
  from:{...vector,description:'Projectile launch [x,y,z] in metres.'},
  to:{...vector,description:'Projectile impact or stationary ground centre [x,y,z] in metres.'},
  path:{...path,description:'Explicit world-space spline knots. Replaces from and to.'}
}
const step = {
  type:'object',required:['handle'],additionalProperties:false,properties:{
    handle:{type:'string',enum:handles},layer,
    axis:{type:'string',enum:['x','y','z','xy','xz','yz','xyz','free'],description:'Affected components for a spatial edit, in the order shown.'},
    value:{description:'Absolute value. Axis scalar, plane pair, XYZ triple, normalized clip [start,end], path points, or a partial object from vfx_schema for structured handles.'},
    delta:{anyOf:[number,{type:'array',items:number,minItems:1,maxItems:3}],description:'Relative change instead of value. Moving a clip keeps its length.'},
    action:{type:'string',enum:['set','insert','remove','reverse','duplicate'],default:'set'},
    index:{type:'integer',minimum:0,description:'Zero-based knot, camera key, cue, or reorder destination. Knot insertion follows this point.'},
    id:{type:'string',minLength:1,description:'Marker ID, or optional new alias for a duplicate.'},
    at:{type:'number',minimum:0,maximum:1,description:'Normalized camera key time.'}
  }
}
function tool(name,title,description,props,required=[]) {
  return {name,title,description,annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
    inputSchema:{type:'object',additionalProperties:false,required,properties:{...base,...props}}}
}
export const authorTools = [
  tool('vfx_gizmo','Edit Creative Studio handles',
    'Apply an ordered batch as one proposal. Use metres, degrees, seconds for duration and normalized fractions for clips, markers and keys. Move preserves the flight path. Examples: {"handle":"move","axis":"xz","delta":[1,-2]}, {"handle":"knot","index":1,"value":[0,3,1]}, {"handle":"cameraKey","at":0.5,"value":{"eye":[2,4,8],"aim":[0,1,0]}}. See docs/AUTHOR.md for all handles.',
    {direct:{type:'boolean',default:false,description:'Require Auto apply in the shared project. Otherwise the tab chooses manual or automatic review.'},
      edits:{type:'array',items:step,minItems:1,maxItems:64}},['edits']),
  tool('vfx_director','Direct a spell',
    'Direct a projectile, detonation, healing pulse, shield, ground marker or atmosphere. Stationary plans adapt the source renderer by default. Use preserve_core to retain it. Review the choreography, light and core choice in plan.',
    {...ordering,style:{...style,default:'precise'}}),
  tool('vfx_variants','Compare spell directions',
    'Direct two to four takes of one purpose with different timing, motion and framing. Stationary plans adapt the selected renderer unless preserve_core is true. The first is proposed and optionally saved. Full alternatives are in variants[].doc.',
    {...ordering,styles:{type:'array',items:style,minItems:2,maxItems:4,uniqueItems:true}})
]

function validateInput(args,definition) {
  const errors = check(args,definition.inputSchema)
  if (errors.length) throw Error(errors.slice(0,4).map(e=>e.path+' '+e.message).join(', '))
  if (args.path && (args.from || args.to)) throw Error('Provide either path or from/to.')
  if (args.purpose && args.purpose!=='projectile' && (args.path || args.from))
    throw Error('Stationary purposes use to as their centre. Only projectile accepts from or path.')
}
function asComposition(original) {
  const doc = structuredClone(original)
  if (doc.level === 'scene') throw Error('Select an effect or a composition. Use vfx_edit for scene actors and shots.')
  const validation = api.validate(doc)
  if (!validation.ok) throw Error('Invalid source document '+validation.errors[0].path+' '+validation.errors[0].message)
  if (doc.id) {
    doc.origin ??= 'fx:'+doc.id
    delete doc.id
    delete doc.key
  }
  for (const key of doc.derived ?? []) if (['events','phases'].includes(key)) delete doc[key]
  delete doc.derived
  if (doc.level === 'effect' || doc.layers.some(l=>l.mod)) return ensureCreativeComposition(doc)
  // A single, untransformed effect is otherwise treated as a legacy preset
  // by the playback adapter, ignoring envelope and motion edits.
  if (doc.layers.length===1 && doc.layers[0].effect) doc.layers[0].transform ??= {position:[0,0,0]}
  return doc
}

export function createAuthorHandlers({source,ctx,propose}) {
  return Object.fromEntries(authorTools.map(definition=>[definition.name,async supplied=>{
    // Snapshot metadata is added by source. Never trust a client-supplied selection.
    const args = {...supplied}
    validateInput(args,definition)
    const original = await source(args)
    const doc = asComposition(original)
    if (!args.layer && !args.selectedLayer && doc.layers.length && (original.id || doc.layers.length===1))
      args.layer = doc.layers[0].as
    if (definition.name === 'vfx_gizmo') {
      const edited = applyGizmos(doc,args)
      await api.settings(doc,{},ctx)
      return propose(args,doc,{edited,...(args.direct?{direct:true}:{})})
    }
    const names = definition.name === 'vfx_variants' ? args.styles ?? ['swift','heavy','spiral'] : [args.style ?? 'precise']
    if (new Set(names).size !== names.length) throw Error('Choose distinct styles.')
    const variants = []
    for (const style of names) {
      const candidate = structuredClone(doc)
      const plan = directSpell(candidate,args,style)
      if (args.name && names.length===1) candidate.name = args.name
      await api.settings(candidate,{},ctx)
      variants.push({name:candidate.name,doc:candidate,plan})
    }
    const first = variants[0]
    return propose(args,first.doc,variants.length>1 ? {variants} : {plan:first.plan})
  }]))
}
