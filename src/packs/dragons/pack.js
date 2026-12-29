import {defineKind,definePack} from '../../core/registry.js'
import {hint,range} from '../../core/controls.js'
import {STORM} from './timing.js'

const title='Dragons',ID=5065,{take,leaves,slams,charges,roars,leaps,gone}=STORM
const slider=(label,minimum,maximum,description)=>({type:'number',minimum,maximum,default:1,'x-label':label,'x-range':'editor',description})
const params={
  spellReach:slider('Size',.5,1.6,'Size of the dragon together with its way through the air.'),
  hitPower:slider('Weight of the hit',.4,1.6,'Brightness of the lightning and of the blow when it lands.')
}
const keys=Object.keys(params),at=t=>+(t/take).toFixed(4)
const catalog=()=>[{
  id:ID,cat:'dragons',kind:'dragon',short:'Storm Dragon',inspiration:title,element:'Lightning',scaleTag:'epic',
  name:'Lightning shows a black dragon in the clouds. It falls into the valley, turns on one huge wing, lands with its whole weight, and light climbs up its spine until it roars and the storm answers.',
  keywords:'dragon storm lightning thunder wyrm wings roar boss creature flight landing black blue clouds charge epic beast',
  colors:['#0d2f9e','#3f8bff','#e2f4ff'],size:1,energy:1,mods:[],loop:false,duration:take,
  contacts:[[slams,1.5],[roars,1.2],[leaps+.2,.6]].map(([t,power])=>({at:at(t),type:'impact',power,span:.2,x:0,y:1,point:[0,1,0]})),
  phases:[[0,'Gather'],[at(leaves),'Release'],[at(slams),'Impact'],[at(charges),'Charge'],[at(roars),'Burst'],[at(gone),'Dissolve']]
}]
export default definePack({key:'dragons',label:title,search:{fresh:true},catalog,
  kinds:[defineKind({kind:'dragon',defaults:Object.fromEntries(keys.map(k=>[k,1])),
    params:{contacts:{type:'array',description:'Impact markers in normalized time.'},...params},
    controls:{measure:'spell',keys,seedPlan:()=>({direction:true,path:3,layout:true,order:true}),
      dynamics:Object.fromEntries(keys.map(k=>[k,[params[k]['x-label'],params[k].minimum,params[k].maximum,.01,'×',1,params[k].description]])),
      clip:[hint((s,ui)=>ui.names?.(s)?.[1]??s.name),...keys.map(range)]},
    search:{families:['spells'],tags:'dragon creature boss storm lightning flight',classify:()=>({type:'summon',role:'attack'})},
    interface:{anchors:{origin:[0,0,0]},events:['impact','wave'],actions:['start','stop','fade']}})]})
