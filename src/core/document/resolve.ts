import {contacts} from '../../engine/events/index.js'
import {kindOf} from '../registry.js'
import {resolveRolePalette} from '../creativeColor.js'
import {FORMAT,legacyShape,toRecord} from './adapter.js'
import {stateFor} from './state.js'

// resolve(doc): inline every `use`, apply `with` values, bind inputs, fill
// defaults and derive phases/events. Never mutates its argument.
// load(ref) returns the document of a reference (published or local).
const fail=(message,code='invalid')=>{throw Object.assign(Error(message),{code})}
const implicit=['palette','seed','loop','duration','name']
const defaultPhases=record=>kindOf(record.kind).phases??[[0,'Start'],[.18,'Build-up'],[.46,'Peak'],[.81,'Fade-out']]

export async function resolve(doc,load,{look='cinematic',timeMarks}:{look?:string,timeMarks?:(record:unknown)=>unknown}={}){
  const out=await component(structuredClone(doc),load,0,new Set())
  out.format??=FORMAT
  derive(out,look,timeMarks)
  return out
}

async function component(doc,load,depth,chain){
  if(depth>8)fail('components nest deeper than 8 levels')
  doc.inputs??={}
  doc.anchors??={}
  const list=doc.level==='composition'?doc.layers:doc.level==='scene'?doc.actors:[]
  for(const [i,item] of (list??[]).entries()){
    await inline(item,doc,load,depth,chain)
    // Later layers may bind "$palette" etc. to a header taken from the main layer.
    if(i===0&&doc.level==='composition')inherit(doc)
  }
  // Inputs reach into children, so they bind once the children are inline.
  bindInputs(doc)
  if(doc.level==='effect'){
    doc.render.params??={}
    doc.render.params.size??=1
    doc.render.params.energy??=1
  }
  if(doc.level==='composition'){
    for(const layer of doc.layers)if(!layer.mod)layer.at??=[0,1]
    flatten(doc)
    inherit(doc)
    if(doc.colorDirector&&doc.colorDirector.enabled!==false){
      doc.palette=resolveRolePalette(doc.colorDirector,'body',doc.palette)
      for(const layer of doc.layers){
        if(layer.mod)continue
        const sub=layer.effect??layer.composition
        if(!sub)continue
        const rendererName=sub.render?.kind??sub.name??''
        sub.palette=resolveRolePalette(doc.colorDirector,layer.colorRole||'auto',sub.palette??doc.palette,rendererName,layer.as)
      }
    }
  }
  if(doc.level==='scene'){
    for(const l of doc.links??[]){
      if(l.spawn?.use&&!l.spawn.effect){
        if(chain.has(l.spawn.use))fail('reference cycle through '+l.spawn.use)
        const child=structuredClone(await load(l.spawn.use))
        if(child.level==='scene')fail('a scene cannot be spawned by a link ('+l.spawn.use+')')
        if(child.id!==undefined)child.origin??='fx:'+child.id
        for(const k of ['format','id','key'])delete child[k]
        l.spawn.from=l.spawn.use
        delete l.spawn.use
        l.spawn.effect=await component(child,load,depth+1,new Set([...chain,l.spawn.from]))
      }else if(l.spawn?.effect){
        l.spawn.effect=await component(l.spawn.effect,load,depth+1,chain)
      }
    }
  }
  return doc
}

async function inline(item,parent,load,depth,chain){
  let child
  if(item.use){
    if(chain.has(item.use))fail('reference cycle through '+item.use)
    child=structuredClone(await load(item.use))
    if(child.level==='scene')fail('a scene cannot be a layer or an actor ('+item.use+')')
    item.from=item.use
    delete item.use
    if(child.id!==undefined)child.origin??='fx:'+child.id
    for(const k of ['format','id','key'])delete child[k]
  }else child=item.effect??item.composition
  if(item.rig){
    delete item.with
    return
  }
  if(!child)return
  if(!item.mod)for(const name of implicit)if(child[name]===undefined&&parent[name]!==undefined)child[name]=structuredClone(parent[name])
  child.inputs??={}
  const ifaceInputs=child.level==='effect'?kindOf(child.render.kind).interface?.inputs:null
  for(const [name,raw] of Object.entries(item.with??{})){
    const value=valueOf(raw,parent)
    if(child.inputs[name])child.inputs[name].value=value
    else if(ifaceInputs?.[name]){child.inputs[name]=structuredClone(ifaceInputs[name]);child.inputs[name].value=value}
    else if(implicit.includes(name))child[name]=value
    else fail('layer "'+item.as+'" sets unknown input "'+name+'"; inputs: '+[...new Set([...Object.keys(child.inputs),...Object.keys(ifaceInputs??{}),...implicit])].join(', '))
  }
  delete item.with
  const next=new Set(chain);if(item.from)next.add(item.from)
  const resolved=await component(child,load,depth+1,next)
  delete item.effect;delete item.composition
  item[resolved.level]=resolved
}

function valueOf(raw,parent){
  if(typeof raw!=='string'||!raw.startsWith('$')||raw.startsWith('$event.'))return structuredClone(raw)
  const name=raw.slice(1),input=parent.inputs?.[name]
  const value=input?(input.value??input.default):parent[name]
  if(value===undefined)fail('"'+raw+'" names no input or header field of the parent')
  return structuredClone(value)
}

// Paths: "palette", "render.params.size", "layers[0].params.size",
// "layers[*].palette". On a layer, a field it lacks is looked up on its
// component; on an effect, "params" means render.params.
function bindInputs(doc){
  for(const [name,input] of Object.entries<import('../parameterTypes.js').DocumentInput>(doc.inputs)){
    const value=input.value??input.default
    if(value===undefined)continue
    checkInput(name,input,value)
    for(const path of input.bind??[])assign(doc,path.split('.').flatMap(s=>s.split(/\[|\]/).filter(Boolean)),value,name)
  }
}
function hop(node,token){
  if(node==null||typeof node!=='object')return undefined
  if(token in node)return node[token]
  if(node.as&&(node.effect||node.composition))return hop(node.effect??node.composition,token)
  if(token==='params'&&node.render)return node.render.params??={}
  return undefined
}
function assign(node,tokens,value,name){
  const [token,...rest]=tokens
  if(token==='*'){
    if(!Array.isArray(node))fail('input "'+name+'": [*] needs an array')
    return node.forEach(item=>assign(item,rest,value,name))
  }
  if(!rest.length){
    let target=node
    while(target&&!(token in target)&&target.as&&(target.effect||target.composition))target=target.effect??target.composition
    if(!target||typeof target!=='object')fail('input "'+name+'" binds to a missing path')
    target[token]=structuredClone(value)
    return
  }
  const next=Array.isArray(node)&&/^\d+$/.test(token)?node[Number(token)]:hop(node,token)
  if(next===undefined)fail('input "'+name+'" binds to a missing path at "'+token+'"')
  assign(next,rest,value,name)
}
function checkInput(name,input,value){
  const bad=message=>fail('input "'+name+'" '+message)
  const hex=v=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v)
  if(input.type==='vec3'&&!(Array.isArray(value)&&value.length===3&&value.every(v=>typeof v==='number'&&Number.isFinite(v))))bad('needs [x, y, z]')
  if(input.type==='palette'&&!(Array.isArray(value)&&value.length===3&&value.every(hex)))bad('needs three "#rrggbb" colours')
  if(input.type==='color'&&!hex(value))bad('needs a "#rrggbb" colour')
  if(['number','integer'].includes(input.type)){
    if(typeof value!=='number'||!Number.isFinite(value))bad('needs a number')
    if(input.type==='integer'&&!Number.isInteger(value))bad('needs an integer')
    if(input.min!=null&&value<input.min||input.max!=null&&value>input.max)bad('must be within ['+input.min+', '+input.max+']')
  }
  if(input.type==='boolean'&&typeof value!=='boolean')bad('needs true or false')
  if(input.enum&&!input.enum.some(v=>JSON.stringify(v)===JSON.stringify(value)))bad('must be one of '+input.enum.join(', '))
}

// A legacy composition used as the main layer of mods unfolds into one stack.
function flatten(doc){
  const [first,...rest]=doc.layers
  const inner=first?.composition
  if(!inner||!rest.every(l=>l.mod)||!legacyShape(inner).main)return
  doc.layers=[...inner.layers,...rest]
  doc.origin??=first.from??inner.origin
  for(const name of implicit)if(doc[name]===undefined&&inner[name]!==undefined)doc[name]=inner[name]
  if(inner.phases&&doc.phases===undefined)doc.phases=inner.phases
  doc.taxonomy={...inner.taxonomy,...doc.taxonomy}
}
// A composition without its own header takes it from the main layer.
function inherit(doc){
  const main=doc.layers[0]?.effect??doc.layers[0]?.composition
  if(!main)return
  for(const name of ['description','palette','duration','loop','seed'])if(doc[name]===undefined&&main[name]!==undefined)doc[name]=structuredClone(main[name])
  if(doc.phases===undefined&&main.phases!==undefined)doc.phases=structuredClone(main.phases)
  doc.taxonomy={...main.taxonomy,...doc.taxonomy}
  if(doc.id===undefined&&!doc.origin&&main.origin)doc.origin=main.origin
}

// Phases and contact events of documents the legacy runtime can play.
function derive(doc,look,timeMarks){
  if(!legacyShape(doc).main)return
  let record
  try{record=toRecord(doc)}catch{return}
  if(record.id===undefined)return
  const derived=new Set(doc.derived??[])
  if(doc.phases===undefined){doc.phases=(timeMarks?timeMarks(record):defaultPhases(record));derived.add('phases')}
  if(doc.events===undefined){
    const state={...stateFor(record),style:look}
    doc.events=contacts(state).map(({at,type,power,span,x,y})=>({at,type,power,span,point:[x??0,y??0]}))
    derived.add('events')
  }
  if(derived.size)doc.derived=[...derived]
}
