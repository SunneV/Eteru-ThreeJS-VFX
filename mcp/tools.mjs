import * as api from '../src/api/index.js'
import {mistControls} from '../src/combat/mistSettings.js'
import {defaultState} from '../src/api/state.js'
import {readFile} from 'node:fs/promises'
import {sceneLibrary,findSceneEffects} from '../src/catalog/sceneEffects.js'
import {SCENE_BY_ID} from '../src/catalog/scenes.js'

const readScene=async entry=>JSON.parse(await readFile(new URL('../'+entry.file,import.meta.url),'utf8'))
async function sceneEffect(ref){
  const [id,as]=ref.slice('scene-fx:'.length).split('/')
  const entry=Object.hasOwn(SCENE_BY_ID,id)&&SCENE_BY_ID[id]
  if(!entry)fail('Unknown scene '+id)
  const doc=await readScene(entry)
  const actor=doc.actors.find(a=>!a.rig&&a.as===as)
  if(!actor)fail('Unknown scene effect '+ref)
  return {actor,scene:entry.id,doc,previewUrl:'?scene='+id+'&solo='+as,sceneUrl:'?scene='+id+'&t='+(doc.duration*actor.at[0]).toFixed(4)}
}
import {allBlocks} from '../src/core/blocks.js'
import {slug} from './workspace.mjs'
import {changeList} from '../src/core/changeList.js'
import {libraryTool,readMyFx,myFxRef} from './library.mjs'
import {wingMotions} from '../src/combat/plan.js'
import {authorTools,createAuthorHandlers} from './author.mjs'
import {compareTools,createCompareHandlers} from './compare.mjs'
import {shaderTool,shaderHandler} from './shader.mjs'
import {performanceTools,createPerformanceHandlers} from './performance.mjs'
import {reviewTool,reviewHandler} from './review.mjs'
import {videoTool,videoHandler} from './video.mjs'

// MCP tools over the API facade. Each handler returns {text, data?, images?};
// thrown errors become MCP tool errors with their message.
const refSchema={description:'Effect reference: scene-fx:<scene>/<actor> (scene variant), 4767, "#4767", "fx:4767", "key:<pack>:<slug>" (published) or "draft:<name>", "comp:<name>", "scene:<name>" (workspace drafts).',
  anyOf:[{type:'integer',minimum:1},{type:'string'}]}
const docSchema={type:'object',description:'An eteru-vfx/1 document (see vfx_schema). Use either ref or doc.'}
const settingsSchema={type:'object',description:'Editor settings applied on top of the preset, e.g. {"style":"toon","mood":"none","density":1.3}. See vfx_schema of "settings".'}
const choice=values=>({type:'string',enum:Object.keys(values)})
const combatSchema={type:'object',additionalProperties:false,properties:{
  wingMotion:choice(wingMotions),
  wingPitch:{type:'integer',minimum:0,maximum:60},
  type:choice(api.attacks),variant:choice(Object.assign({},...Object.values(api.variants))),power:choice(api.powers),behavior:choice(api.behaviors),brainSeed:{type:'integer',minimum:0,maximum:2147483647},motion:choice(api.movements),wave:choice(api.waves),
  durability:choice({hits:1,hp:1}),wardHp:{type:'integer',minimum:50,maximum:1500},
  shell:choice({hex:1,glass:1,prism:1,tide:1}),barrierId:{type:'integer',minimum:0,maximum:999999},
  fractureMs:{type:'integer',minimum:350,maximum:3000},
  ...Object.fromEntries(Object.entries(mistControls).map(([key,{min,max}])=>[key,{type:'integer',minimum:min,maximum:max}])),
  mist:{type:'boolean'},camera:choice({cinema:1,side:1}),protector:{type:'integer',minimum:0,maximum:api.maxOpponents},fortitude:{type:'integer',minimum:1,maximum:40},
  distance:{type:'integer',minimum:api.arenaRange.min,maximum:api.arenaRange.max,description:'Initial formation distance in metres.'},
  enemies:{type:'integer',minimum:1,maximum:api.maxOpponents},count:{type:'integer',minimum:1,maximum:6},
  shots:{type:'integer',minimum:1,maximum:api.maxShots},aim:choice(api.patterns),focus:{type:'integer',minimum:0,maximum:api.maxOpponents-1},
  defenses:{type:'array',items:choice(api.reactions),maxItems:api.maxOpponents},impact:choice(api.impacts),
  force:{type:'integer',minimum:30,maximum:180},skin:choice(api.elements),seed:{type:'integer',minimum:0,maximum:2147483647},
  colors:{type:'array',items:{type:'string',pattern:'^#[0-9a-fA-F]{6}$'},maxItems:6}
}}
const actionOptions={
  weapon:choice(api.EQUIPMENT_LABELS),distance:{type:'number',minimum:4,maximum:24,default:api.DEFAULT_DISTANCE},
  scenario:choice({auto:'Auto',...api.SCENARIOS})
}
const filtersSchema={type:'object',additionalProperties:false,description:'All optional and case-insensitive.',properties:{
  weapon:actionOptions.weapon,...Object.fromEntries(Object.entries(api.CONTEXT_FILTERS).map(([k,v])=>[k,choice(v)])),
  action:{type:'string',enum:Object.keys(api.ACTION_LABELS),description:'How this effect is used in combat or in the world.'},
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
    colorRole:{type:'string'},beatAnchor:{type:'string'},array:{type:'object'},motion:{type:'object'},envelope:{type:'object'},
    speed:{type:'number'},mod:{type:'boolean',description:'Force (true) or prevent (false) a stacked mod layer.'}}}
const target={type:'string',enum:Object.keys(api.targets)}

export const tools=[
  {name:'vfx_search',title:'Search effects',annotations:{readOnlyHint:true,openWorldHint:false},
    description:`Find effects in the published catalog (${api.catalogSize()} presets) or in workspace drafts. Use scope attacks for Combat Studio recipes accepted by vfx_preview. Use scope scene-effects for timed scene variants. Search names, descriptions, elements and series or filter by type, kind, family and element. Returns one result per variant family unless filters.family is set. Entries include ref, name, kind, type, element, duration and palette.`,
    inputSchema:{type:'object',additionalProperties:false,properties:{
      query:{type:'string',description:'Words, e.g. "fire orb", or "#4767" for one ID.'},filters:filtersSchema,
      scope:{type:'string',enum:['catalog','drafts','all','scene-effects','attacks'],default:'catalog'},
      limit:{type:'integer',minimum:1,maximum:100,default:20},cursor:{type:'string',description:'"next" from the previous page.'}}}},
  {name:'vfx_get',title:'Get an effect document',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Fetch an eteru-vfx/1 document: header (name, palette, duration, taxonomy), the renderer kind and params (effect) or layers (composition). resolve=true inlines references and adds derived phases and contact events. settings=true also returns the full editor state used for exports.',
    inputSchema:{type:'object',additionalProperties:false,required:['ref'],properties:{ref:refSchema,
      ...actionOptions,
      actor:{type:'string',enum:Object.keys(api.PREVIEW_MODES),default:'auto',description:'Preview choreography for a published preset.'},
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
      revision:{type:'string',description:'For ref "editor:active", pass the revision from vfx_editor to propose a change for review without modifying the browser project.'},
      patch:{anyOf:[{type:'object'},{type:'array',items:{type:'object'}}]},save_as:{type:'string'}}}},
  {name:'vfx_editor',title:'Read shared editor project',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Read the project shared in local Live, selected layer, playhead, revision and Auto apply status (allowHandles). Use this revision with editor:active and read back the result.',
    inputSchema:{type:'object',additionalProperties:false,properties:{}}},
  {name:'vfx_compose',title:'Compose effects',annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
    description:'Build a composition (layers of components) or a scene (actors + links + outcome) from references, native blk-* blocks, actors and inputs, validate and resolve it, save it as draft:<name> and send a proposal to Live for review.',
    inputSchema:{type:'object',additionalProperties:false,required:['name'],properties:{
      level:{type:'string',enum:['composition','scene'],default:'composition'},name:{type:'string'},description:{type:'string'},
      duration:{type:'number'},loop:{type:'boolean'},colorDirector:{type:'object'},beats:{type:'array',items:{type:'object'}},
      timeWarp:{type:'array',items:{type:'object'}},postFx:{type:'array',items:{type:'object'}},
      palette:{type:'array',items:{type:'string'},description:'Three "#rrggbb" colours; default from the first layer.'},
      layers:{type:'array',items:layerSchema},actors:{type:'array',items:{type:'object'},description:'Scene actors {as, use, position, spawn, with, at}.'},
      links:{type:'array',items:{type:'object'},description:'Scene links {on:"<actor>.<event>", do:"<actor>.<action>", with}.'},
      outcome:{type:'object'},camera:{type:'object'},inputs:{type:'object'},anchors:{type:'object'},
      save_as:{type:'string',description:'Draft name; defaults to the name.'}}}},
  {name:'vfx_preview',title:'Preview frames',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Use combat for an attack-first preview without a preset, or give ref or doc. Render a few frames of an effect with the editor renderer in a headless browser and return one PNG strip. First call starts the browser (a few seconds).',
    inputSchema:{type:'object',additionalProperties:false,properties:{ref:refSchema,doc:docSchema,settings:settingsSchema,
      ...actionOptions,combat:combatSchema,
      actor:{type:'string',enum:Object.keys(api.PREVIEW_MODES),default:'off',description:'Choose auto to use the same action as the studio.'},
      frames:{type:'integer',minimum:1,maximum:8,default:4},size:{type:'integer',minimum:96,maximum:512,default:256},
      times:{type:'array',items:{type:'number',minimum:0},minItems:1,maxItems:8,description:'Seconds from the start. Combat times must fit the take. Defaults to evenly spaced frames.'},
      transparent:{type:'boolean',default:false}}}},
  {name:'vfx_export',title:'Export an effect',annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
    description:'Export to any target (vfx_engines lists them): threejs-module, json-project, index-js, bevy (0.20 WESL), bevy-018 (WGSL), godot, unity, unreal, all-engines, png, png-alpha, spritesheet, gif. Engine targets bake a flipbook atlas with the editor renderer and write the ZIP plus its unpacked files. Writes into the workspace and returns file paths and a summary; small text files are also returned inline.',
    inputSchema:{type:'object',additionalProperties:false,required:['target'],properties:{ref:refSchema,doc:docSchema,target,
      settings:settingsSchema,options:{type:'object',description:'Target options from vfx_engines, e.g. {"size":256,"columns":8,"loop":true} for engines, {"width":480,"fps":15} for gif, {"time":2.5} for png.'},
      folder:{type:'string',description:'Export folder name in the workspace; default <name>-<target>.'},
      inline:{type:'boolean',default:true,description:'Return small text files inline.'}}}},
  {name:'vfx_engines',title:'Export targets',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'List export targets with engine versions, shader languages, output files and options.',
    inputSchema:{type:'object',additionalProperties:false,properties:{}}},
  {name:'vfx_capabilities',title:'Studio & runtime capabilities',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'List native blocks, actor sockets, equipment, action filters, scenarios, motion clips, stages, export targets and live sync status.',
    inputSchema:{type:'object',additionalProperties:false,properties:{}}},
  {name:'vfx_storyboard_render',title:'Render labeled storyboard',annotations:{readOnlyHint:true,openWorldHint:false},
    description:'Render a labeled horizontal or grid multi-timestamp PNG storyboard of any preset, composition, or scene using the editor renderer.',
    inputSchema:{type:'object',additionalProperties:false,properties:{
      ref:refSchema,doc:docSchema,settings:settingsSchema,
      frames:{type:'integer',minimum:1,maximum:16,default:6},
      columns:{type:'integer',minimum:1,maximum:8,description:'Grid columns (default horizontal strip up to 6, or 4 for larger grids).'},
      size:{type:'integer',minimum:96,maximum:512,default:256},
      times:{type:'array',items:{type:'number',minimum:0},maxItems:16,description:'Timestamps in seconds (or 0..1 when normalized=true).'},
      normalized:{type:'boolean',default:false,description:'Interpret times as normalized 0..1 fractions of duration.'},
      labels:{type:'boolean',default:true,description:'Draw crisp timestamp labels onto each tile.'},
      transparent:{type:'boolean',default:false}}}},
  libraryTool,...authorTools,...compareTools,shaderTool,...performanceTools,reviewTool,videoTool(combatSchema),
  {name:'vfx_playback',title:'Control the shared playhead',
    description:'Play, pause, restart or seek the current shared Creative timeline in seconds. Requires Auto apply, a current revision and a local editor.',
    annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
    inputSchema:{type:'object',additionalProperties:false,required:['revision','action'],properties:{
      revision:{type:'string'},action:{enum:['play','pause','restart','seek']},time:{type:'number',minimum:0}
    }}}
]

const CANONICAL_BLOCKS=[
  'blk-ribbon-slash','blk-crescent-wave','blk-motion-trail','blk-impact-flash','blk-beam-tube','blk-beam-clash',
  'blk-arc-lightning','blk-charge-orb','blk-hex-barrier','blk-runic-ring','blk-water-barrier','blk-portal-gate',
  'blk-spark-burst','blk-ember-stream','blk-fire-stream','blk-volume-plume','blk-water-splash','blk-ice-ribbons',
  'blk-ground-wave','blk-ground-crack','blk-crater-burst','blk-fracture-debris','blk-vortex-singularity',
  'blk-shockwave-ring','blk-aura-halo','blk-dust-shaft','blk-light-pulse','blk-post-cue',
  'blk-aurora-weave','blk-orbital-helix','blk-astral-bloom','blk-crystal-vein','blk-solar-lensing','blk-rune-shell',
  'blk-homing-ribbons','blk-inferno-plume','blk-water-serpent','blk-twin-vortex',
  'blk-cloud-parting-blast','blk-butterfly-flower',
  'blk-aether-loom','blk-chrono-astrolabe','blk-mycelium-bloom','blk-ferro-crucible'
]
import {ACTOR_SOCKETS,ACTOR_WEAPONS,MOTION_CLIPS} from '../src/actors/index.js'
const CANONICAL_STAGES=['dungeon-hall','training-arena','meadow-aqueduct','none']

const FONT_5X7={
  '0':[0x0e,0x11,0x13,0x15,0x19,0x11,0x0e],'1':[0x04,0x0c,0x04,0x04,0x04,0x04,0x0e],
  '2':[0x0e,0x11,0x01,0x06,0x08,0x10,0x1f],'3':[0x1f,0x02,0x04,0x06,0x01,0x11,0x0e],
  '4':[0x02,0x06,0x0a,0x12,0x1f,0x02,0x02],'5':[0x1f,0x10,0x1e,0x01,0x01,0x11,0x0e],
  '6':[0x06,0x08,0x10,0x1e,0x11,0x11,0x0e],'7':[0x1f,0x01,0x02,0x04,0x08,0x08,0x08],
  '8':[0x0e,0x11,0x11,0x0e,0x11,0x11,0x0e],'9':[0x0e,0x11,0x11,0x0f,0x01,0x02,0x0c],
  '.':[0x00,0x00,0x00,0x00,0x00,0x0c,0x0c],'s':[0x00,0x00,0x0f,0x10,0x0e,0x01,0x1e],
  '#':[0x0a,0x0a,0x1f,0x0a,0x1f,0x0a,0x0a],' ':[0,0,0,0,0,0,0]
}
function stampLabel(frame,label){
  const {width,height,data}=frame
  const scale=width>=256?2:1
  const text=String(label)
  const padX=4*scale,padY=3*scale,charW=6*scale,charH=7*scale
  const boxW=Math.min(width-4,text.length*charW+padX*2),boxH=Math.min(height-4,charH+padY*2)
  const x0=4,y0=4
  for(let y=y0;y<y0+boxH;y++){
    for(let x=x0;x<x0+boxW;x++){
      const o=(y*width+x)*4
      data[o]=Math.round(data[o]*0.32+12)
      data[o+1]=Math.round(data[o+1]*0.32+16)
      data[o+2]=Math.round(data[o+2]*0.32+22)
      data[o+3]=Math.max(data[o+3],210)
    }
  }
  for(let ci=0;ci<text.length;ci++){
    const glyph=FONT_5X7[text[ci]]
    if(!glyph)continue
    const gx=x0+padX+ci*charW
    const gy=y0+padY
    for(let row=0;row<7;row++){
      const bits=glyph[row]
      for(let col=0;col<5;col++){
        if(!((bits>>(4-col))&1))continue
        for(let sy=0;sy<scale;sy++)for(let sx=0;sx<scale;sx++){
          const px=gx+col*scale+sx,py=gy+row*scale+sy
          if(px>=width||py>=height)continue
          const o=(py*width+px)*4
          data[o]=255;data[o+1]=232;data[o+2]=176;data[o+3]=255
        }
      }
    }
  }
}

const json=value=>JSON.stringify(value,null,2)
const fail=(message,code='invalid')=>{throw Object.assign(Error(message),{code})}
export function createHandlers({workspace,template,renderer,limits={}}){
  const ctx={library:{get:ref=>workspace.loadDraft(ref)}}
  const frames=request=>renderer().render(request)
  // The browser has no access to the MCP draft directory. Only expand
  // references for delivery, keeping the saved document editable.
  async function forStudio(data){
    if(!(data.saved||data.proposal)||!data.instantiable)return
    const doc=data.doc
    if((doc.layers??doc.actors??[]).some(row=>row.use)||doc.links?.some(row=>row.spawn?.use))
      return api.resolve(doc,ctx)
  }
  async function source(args){
    if(args.direct&&args.ref!=='editor:active')fail('Direct handles require the active shared project')
    if(args.doc!==undefined&&args.ref!==undefined)fail('Give either ref or doc, not both.')
    if(args.doc!==undefined)return structuredClone(args.doc)
    if(args.ref===undefined)fail('Give ref or doc.')
    if(args.ref==='editor:active'){
      const current=await workspace.editorSnapshot()
      if(args.direct&&!current.allowHandles)fail('Direct handles are disabled. Use a proposal or enable Auto apply in Live.')
      if(!args.revision||args.revision!==current.revision)fail('Project changed or missing revision. Read vfx_editor again and rebase the patch.')
      args.selectedLayer=current.selectedLayer
      return current.doc
    }
    if(String(args.ref).startsWith('myfx:'))return myFxRef(workspace,args.ref)
    return api.get(args.ref,ctx)
  }
  async function playable(doc){
    try{await api.settings(doc,{},ctx);return {instantiable:true}}
    catch(error){return {instantiable:false,reason:error.message}}
  }
  async function propose(args,doc,extra={}){
    const original=await source(args)
    const validation=api.validate(doc)
    if(!validation.ok)fail('Invalid proposal: '+validation.errors[0].path+' '+validation.errors[0].message)
    await api.settings(doc,{},ctx)
    const revision=args.ref==='editor:active'?args.revision:undefined
    const data={...extra,doc,validation,revision,proposal:true,instantiable:true}
    if(data.variants){
      for(const variant of data.variants){
        variant.changes=changeList(original,variant.doc)
        const delivered=await forStudio({...data,doc:variant.doc})
        if(delivered)variant.doc=delivered
      }
      if(Buffer.byteLength(JSON.stringify(data.variants))>2<<20)
        fail('Variants exceed 2 MiB. Request fewer styles or a smaller source.')
    }
    const liveDoc=await forStudio(data)
    if(args.save_as)data.saved=(await workspace.saveDraft(args.save_as,doc)).ref
    return {text:json(data),data,liveDoc,changes:changeList(original,doc)}
  }
  const deps={source,ctx,propose,renderer,workspace}
  return {
    ...createAuthorHandlers(deps),
    ...createCompareHandlers(deps),
    ...createPerformanceHandlers(deps),
    vfx_shader:shaderHandler(deps),
    vfx_review:reviewHandler(deps),
    vfx_video:videoHandler(deps),
    async vfx_playback({revision,action,time}){
      const doc=await source({ref:'editor:active',revision,direct:true})
      if(!['play','pause','restart','seek'].includes(action))fail('Unknown playback command')
      if(action==='seek'?(!Number.isFinite(time)||time<0||time>doc.duration):time!==undefined)fail('Provide time inside the take for seek only')
      const data={revision,playback:{action,time},queued:true}
      return {data,text:json(data)}
    },
    async vfx_library(args){
      const data=await readMyFx(workspace.root,args)
      return {text:json(data),data}
    },
    async vfx_search({query='',filters={},scope='catalog',limit=20,cursor}){
      const out={items:[],total:0,next:null}
      if(scope==='attacks'){
        for(const key of Object.keys(filters))if(!['family','type','element'].includes(key))fail('Unsupported attack filter: '+key)
        const rows=api.filterCombatCatalog({query,family:filters.family,type:filters.type})
          .filter(row=>!filters.element||row.config.skin===filters.element.toLowerCase())
        const start=Math.max(0,Number.parseInt(cursor,10)||0),end=start+Math.min(100,Math.max(1,limit))
        const items=rows.slice(start,end).map(({id,title,summary,school,config})=>({
          id,name:title,school,summary,combat:config,seconds:api.planCombat(config).duration,previewUrl:api.combatLink(config)
        }))
        const next=end<rows.length?String(end):null
        const lines=items.map(e=>e.id+' · '+e.name+' · '+e.summary)
        return {text:(lines.join('\n')||'No matches.')+(next?'\nMore results at cursor '+next:''),data:{items,total:rows.length,next}}
      }
      if(scope==='scene-effects'){
        const allowed=['type','kind','element','family','playback']
        for(const key of Object.keys(filters))if(!allowed.includes(key))fail('Unsupported scene effect filter: '+key)
        const rows=findSceneEffects(await sceneLibrary(readScene),query,filters)
        const start=Math.max(0,Number.parseInt(cursor,10)||0),end=start+Math.min(100,Math.max(1,limit))
        out.items=rows.slice(start,end)
        out.total=rows.length
        out.next=end<rows.length?String(end):null
      }else if(scope!=='drafts')Object.assign(out,api.search(query,filters,{limit,cursor}))
      if(scope==='drafts'||scope==='all'){
        const words=String(query).toLowerCase().split(/\s+/).filter(Boolean)
        const drafts=(await workspace.listDrafts()).filter(d=>words.every(w=>JSON.stringify(d).toLowerCase().includes(w)))
        out.drafts=drafts.slice(0,limit)
      }
      const lines=out.items.map(e=>e.ref+' · '+e.name+' · '+e.kind+(e.mods?'+'+e.mods.join('+'):'')+' · '+e.type+' · '+e.element+' · '+e.playback+' · '+e.seconds+' s'+(e.variants>1?' · '+e.variants+' variants':''))
      for(const d of out.drafts??[])lines.push(d.ref+' · '+d.name+' · '+d.level)
      return {text:(lines.join('\n')||'No matches.')+(out.next?'\nMore: cursor "'+out.next+'" ('+out.total+' total)':''),data:out}
    },
    async vfx_get({ref,resolve=false,settings=false,actor='auto',weapon,distance,scenario}){
      if(typeof ref==='string'&&ref.startsWith('scene-fx:')){
        const data=await sceneEffect(ref)
        if(resolve)data.doc=await api.resolve(data.doc,ctx)
        if(settings)fail('Scene effects use the parent scene and actor parameters.')
        return {text:json(data),data}
      }
      let doc=await source({ref})
      if(resolve)doc=await api.resolve(doc,ctx)
      const data={doc}
      const record=api.lookup(ref)
      if(record){
        const plan=api.actionPlan(record,actor,distance,weapon,scenario)
        data.context=api.contextTags(record)
        data.scenarios=api.scenariosFor(record)
        data.motions=api.compatibleModes(record)
        data.action=api.actionProfile(record)
        data.binding=plan
        const params=new URLSearchParams({fx:record.id,actor})
        for(const [k,v] of Object.entries({weapon,distance,scenario}))if(v!=null)params.set(k,v)
        data.previewUrl='?'+params
      }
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
    async vfx_editor(){
      const data=await workspace.editorSnapshot()
      return {text:json(data),data}
    },
    async vfx_edit(args){
      const shared=args.ref==='editor:active'
      const doc=await source(args)
      const {doc:next,changed,validation}=await api.edit(doc,args.patch,ctx)
      const data={doc:next,changed,validation}
      if(shared&&validation.ok)Object.assign(data,{proposal:true,revision:args.revision})
      if(String(args.ref).startsWith('myfx:')&&validation.ok)data.proposal=true
      const target=args.save_as??(typeof args.ref==='string'&&args.ref.startsWith('draft:')?args.ref:null)
      if(target){
        if(!validation.ok)fail('Not saved: the edited document is invalid: '+validation.errors.slice(0,5).map(e=>e.path+' '+e.message).join('; '))
        data.saved=(await workspace.saveDraft(target,next)).ref
      }
      if(validation.ok)Object.assign(data,await playable(next))
      return {text:json(data),data,changes:changeList(doc,next),liveDoc:await forStudio(data)}
    },
    async vfx_compose(args){
      const level=args.level??'composition'
      const doc={format:api.FORMAT,level,name:args.name}
      if(args.description)doc.description=args.description
      if(args.palette)doc.palette=args.palette
      for(const k of ['inputs','anchors','duration','loop','colorDirector','beats','timeWarp','postFx'])if(args[k]!==undefined)doc[k]=args[k]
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
      return {text:json(data),data,liveDoc:await forStudio(data)}
    },
    async vfx_preview(args){
      const combat=args.combat?api.combatConfig(args.combat):null
      if(combat&&['ref','doc','weapon','scenario','distance','settings'].some(k=>args[k]!=null))fail('Use combat by itself with size, times, frames or transparent.')
      if(combat&&args.actor&&args.actor!=='off')fail('Combat already supplies the actors.')
      const {resolved:doc,state}=combat
        ?{resolved:{combat},state:{...defaultState(),style:'cinematic',mood:'studio'}}
        :await api.settings(await source(args),args.settings??{},ctx)
      if(args.times!==undefined&&(!Array.isArray(args.times)||!args.times.length||args.times.length>8||
          args.times.some(t=>!Number.isFinite(t)||t<0)))fail('Provide 1 to 8 non-negative frame times in seconds.')
      if(args.frames!==undefined&&!Number.isInteger(args.frames))fail('Frame count must be an integer.')
      if(args.size!==undefined&&!Number.isInteger(args.size))fail('Frame size must be an integer.')
      const count=Math.min(8,Math.max(1,args.times?.length??args.frames??4)),size=Math.min(512,Math.max(96,args.size??256))
      const {weapon,distance,scenario}=args
      const actor=args.actor??(weapon||scenario||distance?'auto':'off')
      if(actor!=='off')api.actionPlan(state,actor,distance,weapon,scenario)
      const span=combat?api.planCombat(combat).duration:api.previewSettings(state,actor,scenario).duration/(state.rate*state.energy)
      if(combat&&args.times?.some(t=>t>span))fail('Combat frame time exceeds the take duration of '+span+' seconds.')
      const times=args.times??Array.from({length:count},(_,i)=>+(span*(i+.5)/count).toFixed(3))
      if(!Object.hasOwn(api.PREVIEW_MODES,actor))fail('Unknown actor mode')
      const list=await frames({doc,settings:state,times,width:size,height:size,transparent:!!args.transparent,actor,distance,weapon,scenario})
      const columns=Math.min(4,list.length),rows=Math.ceil(list.length/columns)
      while(list.length<columns*rows)list.push({width:size,height:size,data:new Uint8Array(size*size*4)})
      const sheet=api.composeAtlas(list,{size,pad:0,columns,rows})
      const png=await api.encodePng(sheet)
      const text=(combat?api.attacks[combat.type]+' · Seed '+combat.seed:'#'+state.id+' '+state.short)+' · '+times.length+' frames at '+times.map(t=>t+' s').join(', ')+' of '+span.toFixed(3)+' s · '+state.style+' look, '+state.mood+' sky'
      return {text,images:[{data:Buffer.from(png).toString('base64'),mimeType:'image/png'}],data:{times,seconds:span,width:sheet.width,height:sheet.height,...(combat?{combat,previewUrl:api.combatLink(combat)}:{})}}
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
    },
    async vfx_capabilities(){
      const blockMod=await import('../src/blocks/index.js').catch(()=>null)
      const stageMod=await import('../src/stage/index.js').catch(()=>null)
      const liveBlocks=allBlocks()
      const blocks=liveBlocks.length
        ?liveBlocks.map(b=>({id:b.id,name:b.name,archetype:b.archetype,role:b.role,element:b.element}))
        :(blockMod?.BLOCK_CATALOG??[]).map(b=>({id:b.id,name:b.name,archetype:b.archetype,role:b.role,element:b.element}))
      const actorSockets=ACTOR_SOCKETS
      const weapons=ACTOR_WEAPONS
      const motionClips=MOTION_CLIPS
      const stages=stageMod?.STAGE_PRESETS??CANONICAL_STAGES
      const liveStatus=workspace.getLiveStatus?.()??{state:'idle',updatedAt:0}
      const data={
        blocks,tools:tools.map(t=>t.name),
        delivery:{tool:'vfx_review',final:true,requires:['purpose','visual inspection'],resolution:[1920,1080]},
        counts:{blocks:blocks.length,actorSockets:actorSockets.length,weapons:weapons.length,motionClips:motionClips.length,stages:stages.length,kinds:api.kinds.length},
        actorSockets,
        actions:api.ACTION_LABELS,
        combat:combatSchema,
        previewModes:api.PREVIEW_MODES,
        scenarios:api.SCENARIOS,contextFilters:api.CONTEXT_FILTERS,equipment:api.EQUIPMENT_LABELS,
        weapons,
        motionClips,
        stages,
        kinds:api.kinds,
        modKinds:api.modKinds,
        targets:Object.keys(api.targets),
        liveSync:{
          sseEndpoint:'/__eteru_vfx/live',
          latestEndpoint:'/__eteru_vfx/live/latest',
          liveUrlParam:'?live=1',
          studioUrl:'http://127.0.0.1:8080/?live=1',
          status:liveStatus
        }
      }
      const text=[
        `Eteru-ThreeJS-VFX Capabilities · ${blocks.length} blocks · ${actorSockets.length} sockets · ${weapons.length} weapons · ${motionClips.length} MotionClips · ${stages.length} stages`,
        `Blocks: ${blocks.map(b=>b.id).join(', ')}`,
        `Actor Sockets: ${actorSockets.join(', ')}`,
        `Weapons: ${weapons.join(', ')}`,
        `MotionClips: ${motionClips.join(', ')}`,
        `Stages: ${stages.join(', ')}`,
        `Live Sync: /__eteru_vfx/live (${liveStatus.state||'idle'}) · open http://127.0.0.1:8080/?live=1`
      ].join('\n')
      return {text,data}
    },
    async vfx_storyboard_render(args){
      const doc=await source(args)
      const {resolved,state}=await api.settings(doc,args.settings??{},ctx)
      const span=Math.max(1e-4,state.duration/(state.rate*state.energy))
      const count=Math.min(16,Math.max(1,args.times?.length??args.frames??6))
      const size=Math.min(512,Math.max(96,args.size??256))
      const rawTimes=args.times?.slice(0,16)??Array.from({length:count},(_,i)=>+(span*(i+0.5)/count).toFixed(3))
      const times=args.normalized?rawTimes.map(p=>+(Math.max(0,Math.min(1,p))*span).toFixed(3)):rawTimes
      const list=await frames({doc:resolved,settings:state,times,width:size,height:size,transparent:!!args.transparent})
      const showLabels=args.labels!==false
      const frameLabels=times.map((t,i)=>`#${i+1} ${Number(t).toFixed(2)}s`)
      if(showLabels)list.forEach((f,i)=>stampLabel(f,frameLabels[i]))
      const columns=Math.min(list.length,Math.max(1,Math.min(8,args.columns??(list.length<=6?list.length:4))))
      const rows=Math.ceil(list.length/columns)
      while(list.length<columns*rows)list.push({width:size,height:size,data:new Uint8Array(size*size*4)})
      // Storyboard tiles are full-size. Only engine exports render inset tiles.
      const sheet=api.composeAtlas(list,{size,pad:0,columns,rows})
      const png=await api.encodePng(sheet)
      const label=resolved.name||state.short||'Storyboard'
      const text=`${label} (${resolved.level}) · ${times.length} frames (${columns}×${rows}) · ${frameLabels.join(', ')}`
      return {
        text,
        images:[{data:Buffer.from(png).toString('base64'),mimeType:'image/png'}],
        data:{name:label,level:resolved.level,times,seconds:span,columns,rows,tileSize:size,width:sheet.width,height:sheet.height,labels:frameLabels}
      }
    }
  }
}
