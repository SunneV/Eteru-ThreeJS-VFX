import {defineKind,definePack} from '../../core/registry.js'
import {hint,range,select} from '../../core/controls.js'
import {ULTIMATE_DURATION,ULTIMATE_IMPACT,ULTIMATE_WAVE_TIME} from './timing.js'

export const finishers=[
  {
    key:'angel',id:4926,short:'Angel Strike',element:'Light',type:'impact',
    tones:['#563116','#ffac29','#ffe786','#fffdf5','#a7fbff'],
    name:'A winged sword hangs above a seal, then drives its point into the ground and scatters golden feathers.',
    keywords:'sword angel wings blade feathers dive',release:'Unfurl'
  },{
    key:'pillar',id:4927,short:'Dawn Pillar',element:'Arcane',type:'beam',
    tones:['#1c2779','#446aff','#45edff','#eaffff','#ffdb94'],
    name:'A rising blue core falls back into the seal and erupts in an upward beam wrapped in spiralling light.',
    keywords:'dawn column pillar rising beam helix',release:'Gather'
  }
]

const hit=ULTIMATE_IMPACT/ULTIMATE_DURATION
const sweep=(ULTIMATE_IMPACT+ULTIMATE_WAVE_TIME)/ULTIMATE_DURATION
const title='Survival Ultimates'
const stageLabel='Ultimate level'
export const level={type:'integer',minimum:1,maximum:5,default:4,'x-label':stageLabel,'x-range':'editor',
  description:'Raises the power and radius of the shockwave and strengthens the cast.'}

function catalog(){
  return finishers.map(({id,short,name,element,keywords,tones,release},variant)=>({
    id,cat:'survival-ultimates',kind:'ultimates',variant,short,name,inspiration:title,
    element,scaleTag:'epic',keywords,colors:tones.slice(0,3),size:1,energy:1,mods:[],loop:false,
    duration:ULTIMATE_DURATION,contacts:[{at:hit,type:'impact',point:[0,0,0],x:0,y:0,power:.94,span:.19}],
    phases:[[0,'Seal'],[hit*.48,release],[hit,'Impact'],[sweep,'Shockwave'],[.82,'Dissolve']]
  }))
}

export default definePack({key:'ultimates',label:title,search:{fresh:true},catalog,
  kinds:[defineKind({kind:'ultimates',defaults:{ultimateLevel:level.default},preview:{action:'summon'},
    params:{
      variant:{type:'integer',minimum:0,maximum:finishers.length-1,default:0,description:'Finisher choreography.'},
      contacts:{type:'array',description:'Impact markers in normalized time.'},
      ultimateLevel:level
    },
    controls:{measure:'spell',keys:['ultimateLevel'],dynamics:{
      ultimateLevel:[stageLabel,level.minimum,level.maximum,1,'',level.default,level.description]
    },clip:[
      select('studyClipID','Finisher',(s,ui)=>Object.fromEntries(ui.records.filter(e=>e.kind===s.kind).map(e=>[e.id,e.short])),s=>s.id),
      hint(s=>s.name),range('ultimateLevel')
    ]},
    search:{families:['spells'],tags:'survival ultimate finisher seal shockwave',
      classify:e=>({type:finishers[e.variant]?.type??'impact',role:'attack'})},
    interface:{anchors:{origin:[0,0,0],impact:[0,0,0]},events:['impact'],actions:['start','stop']}
  })]})
