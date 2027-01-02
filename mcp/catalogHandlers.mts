import * as api from '../src/api/index.js'
import {readFile} from 'node:fs/promises'
import {fleetRecipes} from './fleetCatalog.mjs'
import {sceneLibrary,findSceneEffects} from '../src/catalog/sceneEffects.js'
import {SCENE_BY_ID} from '../src/catalog/scenes.js'
import {allBlocks} from '../src/core/blocks.js'
import {ACTOR_SOCKETS,ACTOR_WEAPONS,MOTION_CLIPS} from '../src/actors/index.js'

interface OptionalDetails {
  context?:unknown
  scenarios?:string[]
  motions?:unknown[]
  action?:ReturnType<typeof import('../src/api/actions.js').actionProfile>
  binding?:unknown
  previewUrl?:string
  settings?:Record<string,unknown>
}


const CANONICAL_STAGES=['dungeon-hall','cathedral','training-arena','meadow-aqueduct','still-water','none']

export function catalogHandlers({workspace,ctx,source,playable,tools,combatSchema,json,fail}){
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

  return {
    async vfx_search({query='',filters={} as {type?:string,family?:string,element?:string},scope='catalog',limit=20,cursor}){
      const baseOut={items:[],total:0,next:null}
      const out:typeof baseOut & {drafts?:{ref:string,name:string,level:string}[]}=baseOut
      if(scope==='attacks'||scope==='fleets'){
        for(const key of Object.keys(filters))if(!['family','type','element'].includes(key))fail('Unsupported attack filter: '+key)
        const fleet=scope==='fleets'||filters.type?.toLowerCase()==='space'||filters.family?.toLowerCase()==='space'
        const rows=fleet?await fleetRecipes(query,filters):
          api.filterCombatCatalog({query,family:filters.family,type:filters.type})
            .filter(row=>!filters.element||row.config.skin===filters.element.toLowerCase())
        const start=Math.max(0,Number.parseInt(cursor,10)||0),end=start+Math.min(100,Math.max(1,limit))
        const items=rows.slice(start,end).map(({id,title,summary,school,config,tags})=>({
          id,name:title,school,summary,tags,combat:config,seconds:api.planCombat(config).duration,previewUrl:api.combatLink(config)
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
        const drafts=[]
        for(const draft of await workspace.listDrafts()){
          const text=words.length?JSON.stringify(draft).toLowerCase():''
          if(words.every(w=>text.includes(w)))drafts.push(draft)
          if(drafts.length===limit)break
        }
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
      const baseData={doc}
        const data:typeof baseData & OptionalDetails=baseData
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
    async vfx_engines(){
      const data={targets:api.targets,engineOptions:api.engineOptions,
        notes:['Roblox supports robloxMode "3d" (animated MeshParts) and "2d" (flipbook). Other shader targets bake the effect into a flipbook atlas (RGBA, straight alpha, sRGB, top-left origin, 2 px gutters) and add playback shaders; they do not reproduce the 3D simulation. Use threejs-module for live 3D.',
          'Bevy 0.20 uses a .wesl material (import bevy_pbr::render::forward_io::VertexOutput; constants::MATERIAL_BIND_GROUP). Bevy 0.18 uses the legacy .wgsl #import syntax and #{MATERIAL_BIND_GROUP}.',
          'size × columns must stay ≤ 4096. Defaults: 8 × 8 frames of 384 px, fixed viewpoint, interpolation except for the toon look.',
          'settings (any target) change the look before baking, e.g. {"style":"toon"} or {"mood":"none"} for a transparent background.']}
      const lines=Object.entries<import('../src/core/capabilities.js').VariantValue<typeof api.targets>>(api.targets).map(([k,t])=>k+(t.engine?' · '+t.engine+' '+(t.version??'')+(t.language?' · '+t.language:''):'')+' — '+t.summary+(t.options.length?' Options: '+t.options.join(', ')+'.':''))
      return {text:lines.join('\n')+'\n\n'+data.notes.join('\n'),data}
    },
    async vfx_capabilities(){
      const blockMod=await import('../src/blocks/index.js').catch(()=>null)
      const stageMod=await import('../src/stage/index.js').catch(()=>null)
      const liveBlocks=allBlocks()
      const catalog=liveBlocks.length?liveBlocks:(blockMod?.BLOCK_CATALOG??[])
      const blocks=catalog.map(({id,name,archetype,role,element})=>({id,name,archetype,role,element}))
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
        `Eteru VFX Capabilities · ${blocks.length} blocks · ${actorSockets.length} sockets · ${weapons.length} weapons · ${motionClips.length} MotionClips · ${stages.length} stages`,
        `Blocks: ${blocks.map(b=>b.id).join(', ')}`,
        `Actor Sockets: ${actorSockets.join(', ')}`,
        `Weapons: ${weapons.join(', ')}`,
        `MotionClips: ${motionClips.join(', ')}`,
        `Stages: ${stages.join(', ')}`,
        `Live Sync: /__eteru_vfx/live (${liveStatus.state||'idle'}) · open http://127.0.0.1:8080/?live=1`
      ].join('\n')
      return {text,data}
    }
  }
}
