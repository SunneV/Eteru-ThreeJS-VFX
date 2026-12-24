import {defineKind,definePack} from '../../core/registry.js'
import {hint,range,select,when} from '../../core/controls.js'
import {wonders} from './list.js'
import {BLOW,inside,LAST,OPEN} from './gift/timing.js'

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

// The gift under the tree. Its paper wears the colours of the wonder in it.
const GIFT=4962,within=['The seed decides',...inside.map(w=>w.short)]
function gift(){
  const at=t=>+(t/LAST).toFixed(4)
  return {
    id:GIFT,cat:'living-wonders',kind:'gift',short:'Opening Gift',inspiration:title,element:'Light',scaleTag:'epic',
    name:'A gift falls into the snow by the Christmas tree, and something in it knocks. The lid flies, the walls fall open, and one of ten living wonders grows out of the light.',
    keywords:'christmas gift present box surprise open unwrap ribbon bow confetti xmas winter snow tree holiday birthday reward loot',
    colors:['#d0521a','#ffb03e','#fff2cf'],size:1,energy:1,mods:[],loop:false,duration:LAST,
    contacts:[[OPEN,.7,.6],[BLOW,1,2.6]].map(([t,power,y])=>({at:at(t),type:'impact',power,span:.2,x:0,y,point:[0,y,0]})),
    phases:[[0,'Gather'],[OPEN,'Bloom'],[BLOW,'Impact'],[LAST-1.5,'Dissolve']].map(([t,label])=>[at(t),label])
  }
}

export default definePack({key:'wonders',label:title,search:{fresh:true},catalog:()=>[...catalog(),gift()],
  kinds:[defineKind({kind:'wonder',defaults:{...Object.fromEntries(keys.map(k=>[k,1])),greeting:1},
    params:{
      variant:{type:'integer',minimum:0,maximum:Math.max(0,wonders.length-1),default:0,description:'Wonder of the shelf.'},
      greeting:{type:'integer',minimum:0,maximum:1,default:1,description:'Christmas Evergreen: 0 leaves out the burning words.'},
      contacts:{type:'array',description:'Impact markers in normalized time.'},
      ...params
    },
    controls:{measure:'spell',keys,seedPlan:s=>wonders[s.variant]?.seed,
      dynamics:Object.fromEntries(keys.map(k=>[k,[params[k]['x-label'],params[k].minimum,params[k].maximum,.01,'×',1,params[k].description]])),
      clip:[
        select('studyClipID','Spell',(s,ui)=>Object.fromEntries(ui.records.filter(e=>e.kind===s.kind).map(e=>[e.id,e.short])),s=>s.id),
        hint((s,ui)=>ui.names?.(s)?.[1]??s.name),...keys.map(range),
        ...when(s=>wonders[s.variant]?.form==='evergreen',select('greeting','Greeting',()=>({1:'Merry Christmas',0:'None'}),s=>s.greeting??1))
      ]},
    search:{families:['spells','elements'],tags:'wonder living creature cosmos flower spectacle',classify:s=>wonders[s.variant]?.sort??wonders[0].sort},
    interface:{inputs:{greeting:{type:'integer',min:0,max:1,default:1,bind:['render.params.greeting']}},anchors:{origin:[0,0,0]},events:['impact','wave'],actions:['start','stop','fade']}
  }),defineKind({kind:'gift',defaults:{...Object.fromEntries(keys.map(k=>[k,1])),inside:0,scenery:1},
    params:{
      inside:{type:'integer',minimum:0,maximum:inside.length,default:0,'x-label':'What is inside','x-range':'editor',description:'The wonder in the gift. 0 leaves the choice to the seed, 1 to 10 are the wonders in the order of the shelf.'},
      scenery:{type:'integer',minimum:0,maximum:1,default:1,'x-label':'Place','x-range':'editor',description:'1 brings the lit tree and the snow of the land. 0 leaves them out, for a scene that has its own.'},
      contacts:{type:'array',description:'Impact markers in normalized time.'},
      ...params
    },
    controls:{measure:'spell',keys,seedPlan:()=>({inside:inside.length,wrap:5,layout:3,direction:true,size:true,pattern:true,count:[8,13]}),
      dynamics:Object.fromEntries(keys.map(k=>[k,[params[k]['x-label'],params[k].minimum,params[k].maximum,.01,'×',1,params[k].description]])),
      clip:[select('inside','What is inside',()=>Object.fromEntries(within.map((label,i)=>[i,label])),s=>s.inside??0),select('scenery','Place',()=>({1:'By the tree',0:'Only the gift'}),s=>s.scenery??1),...keys.map(range)]},
    search:{families:['spells','elements'],tags:'gift present christmas surprise wonder spectacle',classify:()=>({type:'summon',role:'ambient'})},
    interface:{inputs:{inside:{type:'integer',min:0,max:inside.length,default:0,bind:['render.params.inside']},scenery:{type:'integer',min:0,max:1,default:1,bind:['render.params.scenery']}},anchors:{origin:[0,0,0]},events:['impact','wave'],actions:['start','stop','fade']}
  })]})
