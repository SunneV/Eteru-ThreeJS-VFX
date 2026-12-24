import {defineKind,definePack} from '../../core/registry.js'
import {hint,range,select} from '../../core/controls.js'
import {wonders} from './list.js'

const title='Living Wonders',first=4951
const slider=(label,minimum,maximum,description)=>({type:'number',minimum,maximum,default:1,'x-label':label,'x-range':'editor',description})
const params={
  spellReach:slider('Reach',.7,1.8,'Length of the way of a shot. A spell without a way grows instead.'),
  hitPower:slider('Weight of the hit',.4,1.6,'Brightness of the spell and amount of matter it throws.')
}
const keys=Object.keys(params)

function catalog(){
  return wonders.map(({short,name,element,scale,keywords,colors,duration,hits,phases,loop=false},variant)=>{
    const at=t=>+(t/duration).toFixed(4)
    return {
      id:first+variant,cat:'living-wonders',kind:'wonder',variant,short,name,inspiration:title,element,scaleTag:scale,keywords,
      colors:[...colors],size:1,energy:1,mods:[],loop,duration,
      contacts:hits.map(([t,power,y=1,type='impact',span=.2])=>({at:at(t),type,power,span,x:0,y,point:[0,y,0]})),
      phases:phases.map(([t,label])=>[at(t),label])
    }
  })
}

export default definePack({key:'wonders',label:title,search:{fresh:true},catalog,
  kinds:[defineKind({kind:'wonder',defaults:Object.fromEntries(keys.map(k=>[k,1])),
    params:{
      variant:{type:'integer',minimum:0,maximum:Math.max(0,wonders.length-1),default:0,description:'Wonder of the shelf.'},
      contacts:{type:'array',description:'Impact markers in normalized time.'},
      ...params
    },
    controls:{measure:'spell',keys,seedPlan:s=>wonders[s.variant]?.seed,
      dynamics:Object.fromEntries(keys.map(k=>[k,[params[k]['x-label'],params[k].minimum,params[k].maximum,.01,'×',1,params[k].description]])),
      clip:[
        select('studyClipID','Spell',(s,ui)=>Object.fromEntries(ui.records.filter(e=>e.kind===s.kind).map(e=>[e.id,e.short])),s=>s.id),
        hint((s,ui)=>ui.names?.(s)?.[1]??s.name),...keys.map(range)
      ]},
    search:{families:['spells','elements'],tags:'wonder living creature cosmos flower spectacle',classify:s=>wonders[s.variant]?.sort??wonders[0].sort},
    interface:{anchors:{origin:[0,0,0]},events:['impact','wave'],actions:['start','stop','fade']}
  })]})
