import {defineKind,definePack} from '../../core/registry.js'
import {hint,range} from '../../core/controls.js'
import {STORM} from './timing.js'
import {DUEL} from './duel/score.js'

const title='Dragons',ID=5065,{take,leaves,opens,charges,widens,spent,slams,roars,leaps}=STORM
const slider=(label,minimum,maximum,description)=>({type:'number',minimum,maximum,default:1,'x-label':label,'x-range':'editor',description})
const params={
  spellReach:slider('Size',.5,1.6,'Size of the dragon together with its way through the air.'),
  hitPower:slider('Weight of the hit',.4,1.6,'Brightness of the lightning and of the blow when it lands.')
}
const keys=Object.keys(params),at=t=>+(t/take).toFixed(4)
const catalog=()=>[{
  id:ID,cat:'dragons',kind:'dragon',short:'Storm Dragon',inspiration:title,element:'Lightning',scaleTag:'epic',
  name:'A black dragon is born in a thundercloud and drags it along. It falls, turns once around itself and throws open its wings above a valley. Its breath starts as a thread of light and tears up the ground. It lands in the crater and roars, and the storm answers.',
  keywords:'dragon storm lightning thunder wyrm wings roar beam breath dive boss creature flight landing black blue clouds charge epic beast',
  colors:['#0a3a9c','#2f9dff','#dcf4ff'],size:1,energy:1,mods:[],loop:false,duration:take,
  contacts:[[opens+.16,1.25],[widens,1.5],[spent+.04,1.6],[slams,1.4],[roars,1.1],[leaps+.2,.6]].map(([t,power])=>({at:at(t),type:'impact',power,span:.2,x:0,y:1,point:[0,1,0]})),
  phases:[[0,'Gather'],[at(leaves),'Release'],[at(charges),'Charge'],[at(widens),'Burst'],[at(slams),'Impact'],[at(leaps),'Dissolve']]
},{
  id:5066,cat:'dragons',kind:'summons',short:'Duel of the Summons',inspiration:title,element:'Fire',scaleTag:'epic',
  name:'Two spirits of flame write burning signs into a night lake. The signs lock into great rings that drive each other like one machine. A phoenix and a storm dragon are born, race, claw and burn at each other. One last blow leaves a single light over the water.',
  keywords:'duel summon phoenix dragon incantation hieroglyph rings fire lightning battle epic',
  colors:['#ee3412','#ff9317','#fff6a1'],size:1,energy:1,mods:[],loop:false,duration:DUEL.take,contacts:[],phases:[[0,'Gather'],[DUEL.bird,'Release'],[DUEL.hitA,'Impact'],[DUEL.widens,'Charge'],[DUEL.bursts,'Burst'],[DUEL.last,'Impact'],[DUEL.fades,'Dissolve']].map(([t,name])=>[+(t/DUEL.take).toFixed(4),name])
}]
export default definePack({key:'dragons',label:title,search:{fresh:true},catalog,
  kinds:[defineKind({kind:'dragon',defaults:Object.fromEntries(keys.map(k=>[k,1])),
    params:{contacts:{type:'array',description:'Impact markers in normalized time.'},...params},
    controls:{measure:'spell',keys,seedPlan:()=>({direction:true,path:3,layout:true,order:true}),
      dynamics:Object.fromEntries(keys.map(k=>[k,[params[k]['x-label'],params[k].minimum,params[k].maximum,.01,'×',1,params[k].description]])),
      clip:[hint((s,ui)=>ui.names?.(s)?.[1]??s.name),...keys.map(range)]},
    search:{families:['spells'],tags:'dragon creature boss storm lightning flight',classify:()=>({type:'summon',role:'attack'})},
    interface:{anchors:{origin:[0,0,0]},events:['impact','wave'],actions:['start','stop','fade']}}),
  defineKind({kind:'summons',defaults:{hitPower:1},params:{contacts:{type:'array',description:'Impact markers in normalized time.'},hitPower:params.hitPower},
    controls:{measure:'spell',keys:['hitPower'],seedPlan:()=>({direction:true,layout:true,order:true}),
      dynamics:{hitPower:[params.hitPower['x-label'],.4,1.6,.01,'×',1,params.hitPower.description]},clip:[hint((s,ui)=>ui.names?.(s)?.[1]??s.name),range('hitPower')]},
    search:{families:['spells'],tags:'duel summon phoenix dragon incantation rings',classify:()=>({type:'summon',role:'attack'})},
    interface:{anchors:{origin:[0,0,0]},events:['impact','wave'],actions:['start','stop','fade']}})]})
