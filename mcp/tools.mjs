import * as api from '../src/api/index.js'
import {slug} from './workspace.mjs'

// MCP tools over the API facade. Each handler returns {text, data?, images?};
// thrown errors become MCP tool errors with their message.
const refSchema={description:'Effect reference: 4767, "#4767", "fx:4767", "key:<pack>:<slug>" (published) or "draft:<name>", "comp:<name>", "scene:<name>" (workspace drafts).',
  anyOf:[{type:'integer',minimum:1},{type:'string'}]}
const docSchema={type:'object',description:'An eteru-vfx/1 document (see vfx_schema). Use either ref or doc.'}
const settingsSchema={type:'object',description:'Editor settings applied on top of the preset, e.g. {"style":"toon","mood":"none","density":1.3}. See vfx_schema of "settings".'}
const filtersSchema={type:'object',additionalProperties:false,description:'All optional and case-insensitive.',properties:{
  kind:{type:'string',description:'Renderer kind, e.g. "kiln", "babylon", "volley" (vfx_schema of "kinds" lists them).'},
  type:{type:'string',description:'Effect type: '+'projectile volley beam slash explosion barrier aura buff heal portal rift seal trail footstep weather wind water-flow splash fire smoke lightning growth crystal debris ground-mark environment …'},
  role:{type:'string',enum:['attack','defense','support','movement','environment','ambient','feedback']},
  element:{type:'string',description:'Fire, Water, Ice, Lightning, Earth, Wind, Light, Shadow, Arcane, Nature, …'},
  scale:{type:'string',enum:['small','medium','epic']},playback:{type:'string',enum:['once','loop','still']},
  level:{type:'string',enum:['effect','composition']},collection:{type:'string',description:'Series, e.g. "Astral Arsenal".'},
  family:{type:'string',description:'List every variant of one family (from a search result).'},
  theme:{type:'string',enum:['blades','sieges','arcane','elements','shadows','heroes']},
  technique:{type:'string',enum:['defense','ranged','cuts','beams','impact','portals','seals','aura','flow','motion','heat','growth','other']},
  cue:{type:'string',enum:['any','multi','impact','cut','wave','quake','blast','splash'],description:'Has a timed contact of this type.'}}}
const layerSchema={type:'object',description:'One layer. Give use (a reference), kind (a renderer kind; mod kinds become stacked mod layers) or effect (an inline effect document).',
  properties:{as:{type:'string',description:'Layer name (letters, digits, - and _); defaults from the kind or reference.'},
    use:refSchema,kind:{type:'string'},params:{type:'object',description:'Renderer params for an inline kind layer.'},
    effect:{type:'object'},at:{type:'array',items:{type:'number'},description:'[a, b] fractions of the parent duration.'},
    with:{type:'object',description:'Child inputs, e.g. {"palette":"$palette"}.'},transform:{type:'object'},anchor:{type:'string'},
    speed:{type:'number'},mod:{type:'boolean',description:'Force (true) or prevent (false) a stacked mod layer.'}}}
const target={type:'string',enum:Object.keys(api.targets)}

export const tools=[
  {name:'vfx_search',title:'Search effects',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Find effects in the published catalog (4812 presets) or in the workspace drafts. Text matches names, descriptions, elements and series; filters narrow by facets. One result per variant family unless filters.family is set. Returns compact entries with ref, name, kind, type, element, duration and palette.',
    inputSchema:{type:'object',additionalProperties:false,properties:{
      query:{type:'string',description:'Words, e.g. "fire orb", or "#4767" for one ID.'},filters:filtersSchema,
      scope:{type:'string',enum:['catalog','drafts','all'],default:'catalog'},
      limit:{type:'integer',minimum:1,maximum:100,default:20},cursor:{type:'string',description:'"next" from the previous page.'}}}},
  {name:'vfx_get',title:'Get an effect document',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Fetch an eteru-vfx/1 document: header (name, palette, duration, taxonomy), the renderer kind and params (effect) or layers (composition). resolve=true inlines references and adds derived phases and contact events. settings=true also returns the full editor state used for exports.',
    inputSchema:{type:'object',additionalProperties:false,required:['ref'],properties:{ref:refSchema,
      resolve:{type:'boolean',default:false},settings:{type:'boolean',default:false}}}},
  {name:'vfx_schema',title:'Document and parameter schema',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'JSON Schema of documents ("document", "effect", "composition", "scene"), of the editor "settings", the list of renderer "kinds", or the params of one kind (e.g. "babylon") with types, enums and ranges. x-range tells where a range comes from: editor (enforced), observed (from presets) or unknown.',
    inputSchema:{type:'object',additionalProperties:false,properties:{of:{type:'string',default:'document'}}}},
  {name:'vfx_validate',title:'Validate a document',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Check a document against the schema, the params of its renderer kinds and its references, then try to resolve it. Reports errors with JSON Pointer paths, lint warnings, and whether it can be played and exported now.',
    inputSchema:{type:'object',additionalProperties:false,properties:{ref:refSchema,doc:docSchema}}},
  {name:'vfx_edit',title:'Edit a document',annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
    description:'Apply a patch and validate the result. patch is an RFC 7396 merge patch object, e.g. {"palette":["#1b0b3a","#ff5a1f","#fff2b0"]} or {"render":{"params":{"size":1.3}}}, or an RFC 6902 array, e.g. [{"op":"replace","path":"/layers/0/effect/render/params/size","value":1.3}]. Editing a published effect makes a draft (no id, origin "fx:<id>"). save_as stores the result as draft:<name>; editing draft:<name> saves back to it.',
    inputSchema:{type:'object',additionalProperties:false,required:['patch'],properties:{ref:refSchema,doc:docSchema,
      patch:{anyOf:[{type:'object'},{type:'array',items:{type:'object'}}]},save_as:{type:'string'}}}},
  {name:'vfx_compose',title:'Compose effects',annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
    description:'Build a composition (layers of components) or a scene (actors + links) from references and inputs, validate it and save it as draft:<name>. Stacked mod layers (sparks, smoke, motes, stars, shards, flame, bolt, ripple, crack, snow, rain, leaves, runes, beam) on one main effect play and export now; layers with their own time window, transform or anchor, and scenes, validate and resolve but play with the composition runtime (step 7).',
    inputSchema:{type:'object',additionalProperties:false,required:['name'],properties:{
      level:{type:'string',enum:['composition','scene'],default:'composition'},name:{type:'string'},description:{type:'string'},
      palette:{type:'array',items:{type:'string'},description:'Three "#rrggbb" colours; default from the first layer.'},
      layers:{type:'array',items:layerSchema},actors:{type:'array',items:{type:'object'},description:'Scene actors {as, use, position, spawn, with, at}.'},
      links:{type:'array',items:{type:'object'},description:'Scene links {on:"<actor>.<event>", do:"<actor>.<action>", with}.'},
      outcome:{type:'object'},camera:{type:'object'},inputs:{type:'object'},anchors:{type:'object'},
      save_as:{type:'string',description:'Draft name; defaults to the name.'}}}},
  {name:'vfx_preview',title:'Preview frames',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Render a few frames of an effect with the editor renderer in a headless browser and return one PNG strip. First call starts the browser (a few seconds).',
    inputSchema:{type:'object',additionalProperties:false,properties:{ref:refSchema,doc:docSchema,settings:settingsSchema,
      frames:{type:'integer',minimum:1,maximum:8,default:4},size:{type:'integer',minimum:96,maximum:512,default:256},
      times:{type:'array',items:{type:'number',minimum:0},maxItems:8,description:'Seconds; default spread over the take.'},
      transparent:{type:'boolean',default:false}}}},
  {name:'vfx_export',title:'Export an effect',annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
    description:'Export to any target (vfx_engines lists them): threejs-module, json-project, index-js, bevy (0.20 WESL), bevy-018 (WGSL), godot, unity, unreal, all-engines, png, png-alpha, spritesheet, gif. Engine targets bake a flipbook atlas with the editor renderer and write the ZIP plus its unpacked files. Writes into the workspace and returns file paths and a summary; small text files are also returned inline.',
    inputSchema:{type:'object',additionalProperties:false,required:['target'],properties:{ref:refSchema,doc:docSchema,target,
      settings:settingsSchema,options:{type:'object',description:'Target options from vfx_engines, e.g. {"size":256,"columns":8,"loop":true} for engines, {"width":480,"fps":15} for gif, {"time":2.5} for png.'},
      folder:{type:'string',description:'Export folder name in the workspace; default <name>-<target>.'},
      inline:{type:'boolean',default:true,description:'Return small text files inline.'}}}},
  {name:'vfx_engines',title:'Export targets',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'List export targets with engine versions, shader languages, output files and options.',
    inputSchema:{type:'object',additionalProperties:false,properties:{}}}
]

const json=value=>JSON.stringify(value,null,2)
const fail=(message,code='invalid')=>{throw Object.assign(Error(message),{code})}
export function createHandlers({workspace,template,renderer,limits={}}){
  const ctx={library:{get:ref=>workspace.loadDraft(ref)}}
  const frames=request=>renderer().render(request)
  async function source(args){
    if(args.doc!==undefined&&args.ref!==undefined)fail('Give either ref or doc, not both.')
    if(args.doc!==undefined)return structuredClone(args.doc)
    if(args.ref===undefined)fail('Give ref or doc.')
    return api.get(args.ref,ctx)
  }
  async function playable(doc){
    try{await api.settings(doc,{},ctx);return {instantiable:true}}
    catch(error){return {instantiable:false,reason:error.message}}
  }
  return {
    async vfx_search({query='',filters={},scope='catalog',limit=20,cursor}){
      const out={items:[],total:0,next:null}
      if(scope!=='drafts')Object.assign(out,api.search(query,filters,{limit,cursor}))
      if(scope!=='catalog'){
        const words=String(query).toLowerCase().split(/\s+/).filter(Boolean)
        const drafts=(await workspace.listDrafts()).filter(d=>words.every(w=>JSON.stringify(d).toLowerCase().includes(w)))
        out.drafts=drafts.slice(0,limit)
      }
      const lines=out.items.map(e=>e.ref+' · '+e.name+' · '+e.kind+(e.mods?'+'+e.mods.join('+'):'')+' · '+e.type+' · '+e.element+' · '+e.playback+' · '+e.seconds+' s'+(e.variants>1?' · '+e.variants+' variants':''))
      for(const d of out.drafts??[])lines.push(d.ref+' · '+d.name+' · '+d.level)
      return {text:(lines.join('\n')||'No matches.')+(out.next?'\nMore: cursor "'+out.next+'" ('+out.total+' total)':''),data:out}
    },
    async vfx_get({ref,resolve=false,settings=false}){
      let doc=await api.get(ref,ctx)
      if(resolve)doc=await api.resolve(doc,ctx)
      const data={doc}
      if(settings)data.settings=(await api.settings(doc,{},ctx)).state
      return {text:json(data),data}
    },
    async vfx_schema({of='document'}){
      const data=api.schema(of)
      return {text:json(data),data}
    },
    async vfx_validate(args){
      const doc=await source(args)
      const data=api.validate(doc)
      if(data.ok)Object.assign(data,await playable(doc))
      return {text:json(data),data}
    },
    async vfx_edit(args){
      const doc=await source(args)
      const {doc:next,changed,validation}=await api.edit(doc,args.patch,ctx)
      const data={doc:next,changed,validation}
      const target=args.save_as??(typeof args.ref==='string'&&args.ref.startsWith('draft:')?args.ref:null)
      if(target){
        if(!validation.ok)fail('Not saved: the edited document is invalid: '+validation.errors.slice(0,5).map(e=>e.path+' '+e.message).join('; '))
        data.saved=(await workspace.saveDraft(target,next)).ref
      }
      if(validation.ok)Object.assign(data,await playable(next))
      return {text:json(data),data}
    },
    async vfx_compose(args){
      const level=args.level??'composition'
      const doc={format:api.FORMAT,level,name:args.name}
      if(args.description)doc.description=args.description
      if(args.palette)doc.palette=args.palette
      for(const k of ['inputs','anchors'])if(args[k])doc[k]=args[k]
      if(level==='composition'){
        if(!args.layers?.length)fail('A composition needs layers.')
        const used=new Set()
        doc.layers=[]
        for(const [i,l] of args.layers.entries()){
          const {kind,params,use,effect,as,mod,...rest}=l
          const ref=use===undefined?undefined:typeof use==='number'||/^#?\d+$/.test(use)?'fx:'+String(use).replace('#',''):use
          const named=ref&&!as?await api.get(ref,ctx):null
          const base=as??kind??named?.render?.kind??named?.layers?.[0]?.effect?.render?.kind??named?.name??effect?.render?.kind??'layer'
          let name=slug(base).replace(/^[^a-z]+/,'').slice(0,40)||'layer'+i
          while(used.has(name))name+='-'+i
          used.add(name)
          const layer={as:name,...rest}
          if(ref!==undefined)layer.use=ref
          else if(effect)layer.effect=effect
          else if(kind){
            const stacked=mod??(i>0&&api.modKinds.includes(kind)&&!rest.at&&!rest.transform&&!rest.anchor&&!rest.with)
            layer.effect={level:'effect',render:{kind,params:stacked?{}:params??{}}}
            if(stacked)layer.mod=true
          }else fail('Layer '+i+' needs use, kind or effect.')
          if(mod===true)layer.mod=true
          doc.layers.push(layer)
        }
      }else{
        if(!args.actors?.length)fail('A scene needs actors.')
        doc.actors=args.actors
        for(const k of ['links','outcome','camera'])if(args[k])doc[k]=args[k]
      }
      const validation=api.validate(doc)
      const data={doc,validation}
      if(validation.ok){
        try{await api.resolve(doc,ctx)}catch(error){fail('Not saved: '+error.message)}
        Object.assign(data,await playable(doc))
        data.saved=(await workspace.saveDraft(args.save_as??args.name,doc)).ref
      }
      return {text:json(data),data}
    },
    async vfx_preview(args){
      const doc=await source(args)
      const {state}=await api.settings(doc,args.settings??{},ctx)
      const count=Math.min(8,Math.max(1,args.times?.length??args.frames??4)),size=Math.min(512,Math.max(96,args.size??256))
      const span=state.duration/(state.rate*state.energy)
      const times=args.times?.slice(0,8)??Array.from({length:count},(_,i)=>+(span*(i+.5)/count).toFixed(3))
      const list=await frames({doc,settings:state,times,width:size,height:size,transparent:!!args.transparent})
      const columns=Math.min(4,list.length),rows=Math.ceil(list.length/columns)
      while(list.length<columns*rows)list.push({width:size,height:size,data:new Uint8Array(size*size*4)})
      const sheet=api.composeAtlas(list,{size,pad:0,columns,rows})
      const png=await api.encodePng(sheet)
      const text='#'+state.id+' '+state.short+' · '+list.length+' frames at '+times.map(t=>t+' s').join(', ')+' of '+span.toFixed(3)+' s · '+state.style+' look, '+state.mood+' sky'
      return {text,images:[{data:Buffer.from(png).toString('base64'),mimeType:'image/png'}],data:{times,seconds:span,width:sheet.width,height:sheet.height}}
    },
    async vfx_export(args){
      const doc=await source(args)
      const info=api.targets[args.target]
      if(!info)fail('Unknown target '+args.target+'. Use vfx_engines.')
      const opts={...args.options,settings:args.settings,unpack:true,frames}
      if(args.target==='threejs-module'){
        const kinds=new Set()
        const scan=n=>{if(!n||typeof n!=='object')return;if(n.render?.kind)kinds.add(n.render.kind);for(const x of [...(n.layers??[]),...(n.actors??[])]){if(x.effect)scan(x.effect);if(x.composition)scan(x.composition)}}
        scan(doc)
        opts.template=await template([...kinds])
      }
      const result=await api.exportDoc(doc,args.target,opts,ctx)
      const folder=args.folder??slug((doc.name??'effect')+'-'+args.target)
      const written=await workspace.writeExport(folder,result.files)
      const inline=[]
      let budget=limits.inline??96*1024
      if(args.inline!==false)for(const f of result.files){
        if(typeof f.data!=='string'||f.data.length>32*1024||f.data.length>budget)continue
        inline.push({name:f.name,text:f.data});budget-=f.data.length
      }
      const data={target:args.target,dir:written.dir,files:written.files,notes:result.notes,inline:inline.map(f=>f.name)}
      const text=['Exported '+args.target+' to '+written.dir,...written.files.map(f=>'  '+f.path+' ('+f.bytes.toLocaleString('en-US')+' B)'),
        ...result.notes,...inline.map(f=>'\n--- '+f.name+' ---\n'+f.text)].join('\n')
      return {text,data}
    },
    async vfx_engines(){
      const data={targets:api.targets,engineOptions:api.engineOptions,
        notes:['Engine targets bake the effect into a flipbook atlas (RGBA, straight alpha, sRGB, top-left origin, 2 px gutters) and add playback shaders; they do not reproduce the 3D simulation. Use threejs-module for live 3D.',
          'Bevy 0.20 uses a .wesl material (import bevy_pbr::render::forward_io::VertexOutput; constants::MATERIAL_BIND_GROUP). Bevy 0.18 uses the legacy .wgsl #import syntax and #{MATERIAL_BIND_GROUP}.',
          'size × columns must stay ≤ 4096. Defaults: 8 × 8 frames of 384 px, fixed viewpoint, interpolation except for the toon look.',
          'settings (any target) change the look before baking, e.g. {"style":"toon"} or {"mood":"none"} for a transparent background.']}
      const lines=Object.entries(api.targets).map(([k,t])=>k+(t.engine?' · '+t.engine+' '+(t.version??'')+(t.language?' · '+t.language:''):'')+' — '+t.summary+(t.options.length?' Options: '+t.options.join(', ')+'.':''))
      return {text:lines.join('\n')+'\n\n'+data.notes.join('\n'),data}
    }
  }
}
