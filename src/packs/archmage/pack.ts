import {defineKind,definePack} from '../../core/registry.js'
import {hint,range,select} from '../../core/controls.js'
import {spells} from './spells.js'

const title='Archmage Duel',first=4931
const slider=(label,minimum,maximum,description)=>({type:'number',minimum,maximum,default:1,'x-label':label,'x-range':'editor',description})
const params={
  spellReach:slider('Reach',.7,1.8,'Length of the way of a shot. A spell without a way grows instead.'),
  hitPower:slider('Weight of the hit',.4,1.6,'Brightness of the spell and amount of matter it throws.')
}
const keys=Object.keys(params)

function catalog(){
  return spells.map(({short,name,element,scale,keywords,colors,duration,hits},variant)=>{
    const at=t=>+(t/duration).toFixed(4),last=hits.at(-1)?.[0]
    return {
      id:first+variant,cat:'archmage-duel',kind:'archmage',variant,short,name,inspiration:title,element,scaleTag:scale,keywords,
      colors:[...colors],size:1,energy:1,mods:[],loop:false,duration,
      contacts:hits.map(([t,power]:readonly number[])=>({at:at(t),type:'impact',power,span:.2,x:0,y:1})),
      phases:last?[[0,'Gather'],[at(last*.62),'Release'],[at(last),'Impact'],[at(last+(duration-last)*.5),'Dissolve']]:[[0,'Gather'],[.2,'Release'],[.8,'Dissolve']]
    }
  })
}

const kinds=[['beam','attack'],['beam','attack'],['barrier','defense'],['volley','attack'],['volley','attack'],['volley','attack'],['slash','attack'],['beam','attack'],
  ['explosion','attack'],['explosion','attack'],['beam','attack'],['wind','defense'],['rift','attack'],['trail','movement'],['seal','support'],['explosion','attack'],
  ['growth','ambient'],['impact','attack'],['impact','attack'],['impact','attack']]
const sorts=kinds.map(([type,role])=>({type,role}))

export default definePack({key:'archmage',label:title,search:{fresh:true},catalog,
  kinds:[defineKind({kind:'archmage',defaults:Object.fromEntries(keys.map(k=>[k,1])),
    params:{
      variant:{type:'integer',minimum:0,maximum:spells.length-1,default:0,description:'Spell of the duel.'},
      contacts:{type:'array',description:'Impact markers in normalized time.'},
      ...params
    },
    controls:{measure:'spell',keys,seedPlan:s=>spells[s.variant]?.seed,
      dynamics:Object.fromEntries(keys.map(k=>[k,[params[k]['x-label'],params[k].minimum,params[k].maximum,.01,'×',1,params[k].description]])),
      clip:[
        select('studyClipID','Spell',(s,ui)=>Object.fromEntries(ui.records.filter(e=>e.kind===s.kind).map(e=>[e.id,e.short])),s=>s.id),
        hint((s,ui)=>ui.names?.(s)?.[1]??s.name),...keys.map(range)
      ]},
    search:{families:['spells'],tags:'archmage duel mage spell cathedral valley scene',classify:s=>sorts[s.variant]??sorts[0]},
    interface:{anchors:{origin:[0,0,0]},events:['impact'],actions:['start','stop','fade']}
  })]})
