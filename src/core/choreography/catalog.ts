import {defineKind,definePack} from '../registry.js'
import {hint,range,select} from '../controls.js'

const sliders={
  spellReach:['Reach',.8,1.5,'Scale of the effect and its path.'],
  hitPower:['Weight of the hit',.4,1.6,'Energy released at contact.']
}
const edit=f=>Object.fromEntries(Object.entries(sliders).map(([key,row])=>[key,f(...row)]))

// Catalog construction stays renderer-free. One time base drives hit events,
// labels, camera keys and the matching stage even when a take is retimed.
export function choreographedPack({key,cat=key,title,first=undefined,records,tags=undefined}){
  const recordOf=s=>records[s.variant]??records[0]
  function preset(record,variant){
    const {short,name,element,keywords,duration,colors,hit,point,previewAt,echoes=[],phases}=record
    // Interleaved collections own stable IDs per score. Older packs keep
    // their contiguous block and their existing variant numbers.
    const id=first===undefined?record.id:first+variant
    if(!Number.isSafeInteger(id)||id<1)throw Error('Missing catalog ID for '+short)
    // Scale all impulses together so a tiny physical action can keep its
    // timeline contact without kicking a macro lens like a heavy strike.
    const gain=record.contactGain??1
    const strikes=[[hit,1.2,point,'impact'],...echoes].sort((a,b)=>a[0]-b[0])
    return {
      id,cat,kind:key,variant,short,name,element,inspiration:title,
      scaleTag:record.scale??'epic',keywords:record.reference?record.reference+' '+keywords:keywords,colors:[...colors],duration,loop:false,size:1,energy:1,mods:[],previewAt,
      contacts:strikes.map(([t,power,spot,type])=>({at:t/duration,type,power:power*gain,span:.2,x:spot[0],y:spot[1],point:[...spot]})),
      phases:phases.map(([t,label])=>[t/duration,label])
    }
  }

  return definePack({key,label:title,search:{fresh:true,localizedTitles:true},catalog:()=>records.map(preset),
    kinds:[defineKind({kind:key,defaults:edit(()=>1),
      params:{
        variant:{type:'integer',minimum:0,maximum:records.length-1,default:0,description:'Form on the '+title+' shelf.'},
        contacts:{type:'array',description:'Physical contacts in normalized time.'},
        previewAt:{type:'number',description:'Representative moment in seconds.'},
        ...edit((label,minimum,maximum,description)=>({type:'number',minimum,maximum,default:1,'x-label':label,'x-range':'editor',description}))
      },
      controls:{measure:'spell',keys:Object.keys(sliders),customVariation:()=>true,seedPlan:s=>recordOf(s).seed,
        dynamics:edit((label,min,max,description)=>[label,min,max,.01,'×',1,description]),
        clip:[
          select('studyClipID','Spell',(s,ui)=>Object.fromEntries(ui.records.filter(e=>e.kind===s.kind).map(e=>[e.id,ui.names(e)[0]])),s=>s.id),
          hint((s,ui)=>ui.names?.(s)?.[1]??s.name),...Object.keys(sliders).map(range)
        ]},
      search:{families:['spells','elements'],tags,classify:s=>recordOf(s).sort},
      interface:{anchors:{origin:[0,0,0]},events:['impact','wave','splash','quake'],actions:['start','stop','fade']}
    })]
  })
}
