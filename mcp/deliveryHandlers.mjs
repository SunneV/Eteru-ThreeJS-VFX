import * as api from '../src/api/index.js'
import {weaponOf,fieldOf} from '../src/combat/space/plan.js'
import {defaultState} from '../src/api/state.js'
import {slug} from './workspace.mjs'
import {stampLabel} from './stampLabel.mjs'

async function contactSheet(list,size,columns){
  const rows=Math.ceil(list.length/columns)
  while(list.length<columns*rows)list.push({width:size,height:size,data:new Uint8Array(size*size*4)})
  // Full tiles only. Engine atlas gutters do not apply to a preview.
  const sheet=api.composeAtlas(list,{size,pad:0,columns,rows})
  const png=await api.encodePng(sheet)
  return {sheet,rows,images:[{data:Buffer.from(png).toString('base64'),mimeType:'image/png'}]}
}

export function deliveryHandlers({workspace,source,ctx,frames,template,limits,fail}){
  return {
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
      const columns=Math.min(4,list.length)
      const {sheet,images}=await contactSheet(list,size,columns)
      const subject=combat?.type==='space'?'Space Combat · '+weaponOf(combat.weaponId).short+' / '+fieldOf(combat.fieldId).short+' · '+combat.response:api.attacks[combat?.type]
      const text=(combat?subject+' · Seed '+combat.seed:'#'+state.id+' '+state.short)+' · '+times.length+' frames at '+times.map(t=>t+' s').join(', ')+' of '+span.toFixed(3)+' s · '+state.style+' look, '+(combat?.type==='space'?'orbital':state.mood)+' sky'
      return {text,images,data:{times,seconds:span,width:sheet.width,height:sheet.height,...(combat?{combat,previewUrl:api.combatLink(combat)}:{})}}
    },
    async vfx_export(args){
      const doc=await source(args)
      const info=api.targets[args.target]
      if(!info)fail('Unknown target '+args.target+'. Use vfx_engines.')
      const opts={...args.options,settings:args.settings,unpack:true,frames}
      // exportDoc resolves references, nested layers and link spawns before
      // computing the kind set. A scan of the raw draft can miss all three.
      if(args.target==='threejs-module')opts.loadTemplate=template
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
      const {sheet,rows,images}=await contactSheet(list,size,columns)
      const label=resolved.name||state.short||'Storyboard'
      const text=`${label} (${resolved.level}) · ${times.length} frames (${columns}×${rows}) · ${frameLabels.join(', ')}`
      return {
        text,
        images,
        data:{name:label,level:resolved.level,times,seconds:span,columns,rows,tileSize:size,width:sheet.width,height:sheet.height,labels:frameLabels}
      }
    }
  }
}
