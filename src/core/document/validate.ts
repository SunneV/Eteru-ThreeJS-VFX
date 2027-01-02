import {documentSchema,kindParams,kinds,modKinds,settingsSchema} from './schema.js'

// A small JSON Schema checker for the subset used in schema.js: type, enum,
// const, pattern, length, numeric bounds, items, prefixItems, properties,
// required, additionalProperties, anyOf, $ref and oneOf with x-discriminator.
// Pure core validator: caller injects refExists/hasId when checking published refs.
const typeOf=v=>v===null?'null':Array.isArray(v)?'array':Number.isInteger(v)?'integer':typeof v
const fits=(v,type)=>[].concat(type).some(t=>t===typeOf(v)||t==='number'&&typeof v==='number'&&Number.isFinite(v))
const pointer=(path,key)=>path+'/'+String(key).replaceAll('~','~0').replaceAll('/','~1')
export function check(value,schema,root=schema,path='',errors=[]){
  const fail=message=>errors.push({path:path||'/',message})
  if(schema.$ref){
    const target=schema.$ref.replace(/^#\/\$defs\//,'')
    return check(value,root.$defs[target],root,path,errors)
  }
  if(schema.oneOf&&schema['x-discriminator']){
    const key=schema['x-discriminator']
    const branch=schema.oneOf.find(s=>s.properties?.[key]?.const===value?.[key])
    if(!branch)fail(key+' must be one of '+schema.oneOf.map(s=>s.properties[key].const).join(', '))
    else check(value,branch,root,path,errors)
    return errors
  }
  if(schema.anyOf){
    if(!schema.anyOf.some(s=>!check(value,s,root,path,[]).length))fail('does not match any allowed form')
    return errors
  }
  if('const' in schema&&value!==schema.const)return fail('must be '+JSON.stringify(schema.const)),errors
  if(schema.enum&&!schema.enum.includes(value))return fail('must be one of '+schema.enum.slice(0,40).join(', ')+(schema.enum.length>40?' …':'')),errors
  if(schema.type&&!fits(value,schema.type))return fail('must be '+[].concat(schema.type).join(' or ')),errors
  if(typeof value==='string'){
    if(schema.minLength!=null&&value.length<schema.minLength)fail('must not be empty')
    if(schema.maxLength!=null&&value.length>schema.maxLength)fail('must be at most '+schema.maxLength+' characters')
    if(schema.pattern&&!new RegExp(schema.pattern).test(value))fail('must match '+schema.pattern)
  }
  if(typeof value==='number'){
    if(!Number.isFinite(value))fail('must be finite')
    if(schema.minimum!=null&&value<schema.minimum)fail('must be ≥ '+schema.minimum)
    if(schema.maximum!=null&&value>schema.maximum)fail('must be ≤ '+schema.maximum)
    if(schema.exclusiveMinimum!=null&&value<=schema.exclusiveMinimum)fail('must be > '+schema.exclusiveMinimum)
  }
  if(Array.isArray(value)){
    if(schema.minItems!=null&&value.length<schema.minItems)fail('needs at least '+schema.minItems+' items')
    if(schema.maxItems!=null&&value.length>schema.maxItems)fail('allows at most '+schema.maxItems+' items')
    value.forEach((item,i)=>{
      const s=schema.prefixItems?.[i]??schema.items
      if(s)check(item,s,root,pointer(path,i),errors)
    })
  }
  if(value&&typeof value==='object'&&!Array.isArray(value)){
    for(const key of schema.required??[])if(!(key in value))errors.push({path:pointer(path,key),message:'is required'})
    for(const [key,item] of Object.entries(value)){
      const s=schema.properties?.[key]
      if(s)check(item,s,root,pointer(path,key),errors)
      else if(schema.additionalProperties===false)errors.push({path:pointer(path,key),message:'is not a known field'})
      else if(typeof schema.additionalProperties==='object')check(item,schema.additionalProperties,root,pointer(path,key),errors)
    }
  }
  return errors
}

// Structure, renderer params and references. Published references can be checked
// by passing hasId/refExists (the API facade supplies them from catalog/identity).
export function validate(doc,{top=true,hasId=(_id:number):boolean=>true,refExists=(_ref:string):boolean=>true}={}){
  const errors=[],warnings=[]
  if(!doc||typeof doc!=='object'||Array.isArray(doc))return {ok:false,errors:[{path:'/',message:'document must be a JSON object'}],warnings}
  check(doc,documentSchema,documentSchema,'',errors)
  if(!errors.length)semantics(doc,'',{errors,warnings,hasId,refExists},top)
  return {ok:!errors.length,errors,warnings}
}
function params(effect,path,errors){
  const kind=effect.render.kind
  const schema=kindParams(kind)
  check(effect.render.params??{},schema,schema,path+'/render/params',errors)
}
function semantics(doc,path,context,top=false){
  const {errors,warnings,hasId,refExists}=context
  if(top&&doc.id!==undefined&&!hasId(doc.id))errors.push({path:path+'/id',message:'no published item has ID '+doc.id+'; drafts have no id (use origin)'})
  if(doc.origin&&!refExists(doc.origin))errors.push({path:path+'/origin',message:'unknown published item '+doc.origin})
  if(doc.level==='effect')return params(doc,path,errors)
  const list=doc.level==='composition'?doc.layers:doc.actors,field=doc.level==='composition'?'layers':'actors'
  const names=new Set()
  const allowedSources=doc.level==='scene'?['use','effect','composition','rig']:['use','effect','composition']
  list.forEach((item,i)=>{
    const at=path+'/'+field+'/'+i
    if(names.has(item.as))errors.push({path:at+'/as',message:'duplicate name "'+item.as+'"'})
    names.add(item.as)
    const sources=allowedSources.filter(k=>item[k]!==undefined)
    if(sources.length!==1)errors.push({path:at,message:'needs exactly one of '+allowedSources.join(', ')})
    if(item.use&&!refExists(item.use))errors.push({path:at+'/use',message:'unknown reference '+item.use})
    if(item.at&&!(item.at[0]<item.at[1]))errors.push({path:at+'/at',message:'window [a, b] needs a < b'})
    if(item.override)warnings.push({path:at+'/override',message:'override reaches into the child; prefer inputs (with)'})
    if(item.effect&&!item.mod)semantics(item.effect,at+'/effect',context)
    if(item.composition)semantics(item.composition,at+'/composition',context)
    if(item.mod){
      const kind=item.effect?.render?.kind
      if(i===0)errors.push({path:at+'/mod',message:'the first layer is the main renderer, not a mod'})
      if(!modKinds.includes(kind))errors.push({path:at+'/effect/render/kind',message:'mod layers use one of '+modKinds.join(', ')})
      if(Object.keys(item.effect?.render?.params??{}).length)errors.push({path:at+'/effect/render/params',message:'mod layers share the main layer params; leave params empty'})
      if(item.at||item.anchor||item.transform||item.speed||item.with)errors.push({path:at,message:'mod layers share the main clock and space; remove at, anchor, transform, speed and with'})
    }
  })
  if(doc.level==='composition'){
    const mods=doc.layers.filter(l=>l.mod).map(l=>l.effect?.render?.kind)
    if(new Set(mods).size!==mods.length)errors.push({path:path+'/layers',message:'each mod kind may appear once'})
    if(mods.length>6)errors.push({path:path+'/layers',message:'at most 6 mod layers'})
    const main=doc.layers[0]?.effect?.render?.kind
    if(main&&mods.includes(main))errors.push({path:path+'/layers',message:'a mod layer repeats the main kind '+main})
    const keys=doc.cameraTrack?.keys??[]
    for(let i=1;i<keys.length;i++){
      if(keys[i].at<=keys[i-1].at)errors.push({path:path+'/cameraTrack/keys/'+i+'/at',message:'camera keys must increase in time'})
    }
    const beatIds=new Set()
    for(const [bi,b] of (doc.beats??[]).entries()){
      if(beatIds.has(b.id))errors.push({path:path+'/beats/'+bi+'/id',message:'duplicate beat id "'+b.id+'"'})
      beatIds.add(b.id)
    }
  }
  if(doc.level==='scene'){
    const actor=s=>s.split('.')[0]
    const rigs=new Set(doc.actors.filter(a=>a.rig).map(a=>a.as))
    for(const [i,f] of (doc.fields??[]).entries()){
      if(f.anchor&&(f.type!=='attractor'||!rigs.has(actor(f.anchor)))){
        errors.push({path:path+'/fields/'+i+'/anchor',message:'expected a rig socket on an attractor'})
      }
    }
    const effects=new Set(doc.actors.filter(a=>!a.rig).map(a=>a.as))
    for(const [i,s] of (doc.shots??[]).entries()){
      if(s.camera===undefined){
        for(const [key,way] of [['eye','path'],['aim','aimPath']])if(!s[key]&&!s[way])errors.push({path:path+'/shots/'+i+'/'+key,message:'is required without "camera"'})
      }else if(!effects.has(s.camera))errors.push({path:path+'/shots/'+i+'/camera',message:'expected the name of an effect of this scene'})
    }
    doc.actors.forEach((a,i)=>a.retime?.forEach((pair,k,all)=>{
      if(pair[0]>1||k&&pair[0]<all[k-1][0])errors.push({path:path+'/actors/'+i+'/retime/'+k,message:'parts of the window run from 0 to 1 and never back'})
    }))
    const gravityField=doc.stage?.params?.gravityField
    if(gravityField!=null){
      const matches=(doc.fields??[]).filter(f=>f.as===gravityField)
      const f=matches[0]
      if(matches.length!==1||f.type!=='attractor'||!f.at||f.at[0]>=f.at[1]){
        errors.push({path:path+'/stage/params/gravityField',message:'expected one named attractor with a nonempty time window'})
      }
    }
    for(const [i,l] of (doc.links??[]).entries()){
      if(!names.has(actor(l.on)))errors.push({path:path+'/links/'+i+'/on',message:'unknown actor "'+actor(l.on)+'"'})
      if(l.do&&!names.has(actor(l.do)))errors.push({path:path+'/links/'+i+'/do',message:'unknown actor "'+actor(l.do)+'"'})
      if(!l.do&&!l.spawn)errors.push({path:path+'/links/'+i,message:'needs do or spawn'})
    }
    if(doc.outcome?.barrier&&!names.has(doc.outcome.barrier))errors.push({path:path+'/outcome/barrier',message:'unknown actor "'+doc.outcome.barrier+'"'})
  }
}

export function validateSettings(settings){
  const schema=settingsSchema()
  const errors=settings==null?[]:check(settings,schema,schema,'',[])
  return {ok:!errors.length,errors}
}
export {kinds}
