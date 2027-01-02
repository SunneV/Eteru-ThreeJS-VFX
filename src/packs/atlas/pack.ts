import {defineKind,definePack} from '../../core/registry.js'
import {hint,range,select} from '../../core/controls.js'
import {studies as air} from './airData.js'
import {studies as fields} from './fieldsData.js'
import {studies as flight} from './flightData.js'
import {studies as impacts} from './impactsData.js'
import {labels} from './mini.js'
import {windows} from './windows.js'
import {anatomy} from './parts.js'
import {themes,bouquetStats} from './bouquet.js'

const tones={
  fire:'Fire 80152a ff5616 fff0a3',ice:'Ice 22437c 59ceff ebfaff',
  water:'Water 182381 168aff 8bffff',wind:'Air 42627a 8fc9d3 efffff',
  earth:'Earth 60362a cb9049 ffe4a9',lightning:'Lightning 2622ac 397aff b6faff',
  holy:'Light 936331 ffb747 fffde3',venom:'Poison 243d19 9ce52c f5ff9b',
  leaf:'Nature 095543 46d79a dfffa1',shadow:'Shadow 180c33 9025d8 ff75d1',
  arcane:'Arcane 391181 a364ff fce1ff',solar:'Light a54711 ffa21e fffbc9',
  blood:'Blood 6d030e f72720 ffb253',ink:'Shadow 130f1e 545367 fffefe',
  rainbow:'Cosmos 5612ae f63898 fff7bd',ash:'Air 342e42 837e95 ddd9eb',
  rose:'Nature '+themes.carmine.colors.map(c=>c.slice(1)).join(' ')
}
export const atlas=Object.entries({flight,fields,air,impacts})
  .flatMap(([family,list])=>list.map(s=>({...s,family}))).sort((a,b)=>a.id-b.id)

const isBouquet=s=>!s.mini&&atlas[s.variant]?.paint==='roses'

// Shared by the preset inspector, editable layers and document schema.
const dynamics={
  atlasGravity:['Gravity',-2,2,.05,'',0,'Positive gravity pulls down. Negative gravity lifts.'],
  atlasMorph:['Shape morph',0,2,.01,'×',1,'A value of 1 preserves the original shape.'],
  atlasForce:['Point force',-2,2,.05,'',0,'Negative force attracts. Positive force repels.'],
  atlasX:['Point X',-4,4,.05,' m',0,'Local horizontal position of the force.'],
  atlasY:['Point Y',0,4,.05,' m',1.5,'Local height of the force.'],
  atlasZ:['Point Z',-4,4,.05,' m',0,'Local depth of the force.']
}
const physicsHint='Positive gravity pulls down. Negative force attracts and positive force repels. Move the point with X, Y and Z.'
const motionKeys=Object.keys(dynamics)
const motionParams=Object.fromEntries(Object.entries(dynamics).map(([key,[label,minimum,maximum,,,value,description]])=>
  [key,{type:'number',minimum,maximum,default:value,description,'x-label':label,'x-range':'editor'}]))

export function atlasCatalog(){
  return atlas.map(({id,title,note,source,parts,hit,type,tone,family,paint},variant)=>{
    const [element,...colors]=tones[tone].split(' ')
    const point=paint==='crucible'?[-1.45,.04,0]:type==='projectile'?[1.61,paint==='comet'?.35:1.47,0]:
      type==='beam'?[paint==='deflect'?-.27:2.23,1.48,0]:[0,0,0]
    const phases=paint==='crucible'?[[0,'Blade'],[.45/21,'Unravel'],[2/21,'Vortex'],[6.5/21,'Bloom'],
      [10.3/21,'Ignition'],[13.18/21,'Sweep'],[17.72/21,'Aftershocks'],[19.12/21,'Cool']]:hit?[[0,'Gather'],[hit*.58,'Release'],[hit,'Contact'],[.82,'Dissolve']]:
      [[0,'Form'],[.22,'Rise'],[.51,'Sustain'],[.82,'Dissolve']]
    return {
      id,cat:'volume-atlas',kind:'atlas',variant,short:title,name:note,
      inspiration:'Volume Atlas',element,scaleTag:family==='impacts'?'epic':'medium',
      colors:colors.map(c=>'#'+c),...(paint==='roses'?structuredClone(themes.carmine):{}),size:1,energy:1,mods:[],loop:false,phases,
      duration:paint==='crucible'?21:paint==='deflect'?5:paint==='roses'?8:type==='feedback'?1.25:family==='impacts'?3.6:family==='flight'?2.65:4,
      contacts:hit?[{at:hit,type:'impact',point,power:.7,span:.18,x:0,y:0}]:[],
      keywords:[family,type,parts,source?'00gamedevs 00vchannel '+source:'eteru original'].join(' ')
    }
  })
}

export default definePack({key:'atlas',label:'Volume Atlas',catalog:atlasCatalog,
  search:{fresh:true},
  kinds:[defineKind({kind:'atlas',
    defaults:Object.fromEntries(motionKeys.map(key=>[key,motionParams[key].default])),
    params:{...motionParams,variant:{type:'integer',minimum:0,maximum:atlas.length-1,default:0,description:'Volume Atlas study index.'},
      leafPalette:{type:'array',minItems:3,maxItems:3,items:{type:'string',pattern:'^#[0-9a-fA-F]{6}$'},description:'Foliage shadow, body and veins.'},
      auraPalette:{type:'array',minItems:3,maxItems:3,items:{type:'string',pattern:'^#[0-9a-fA-F]{6}$'},description:'Spark, flame and filament colors.'},
      roseIce:{type:'boolean',description:'Chill the flame and grow ice crystals in the mist.'},
      mini:{type:'string',enum:Object.keys(labels),description:'Isolate one animated material or geometry channel.'},
      miniFrom:{type:'number',minimum:0,maximum:1,description:'First source phase.'},
      miniTo:{type:'number',minimum:0,maximum:1,description:'Last source phase.'},
      contacts:{type:'array',description:'Contact markers in normalized time.'}},
    controls:{measure:'spell',customVariation:isBouquet,
      bouquet:s=>isBouquet(s)?{themes,stats:bouquetStats(s.seed)}:null,
      title:'Study and physics',keys:motionKeys,dynamics,physicsHint,clip:[
      select('studyClipID','Study',(s,ui)=>Object.fromEntries(ui.records.filter(e=>e.kind===s.kind).map(e=>[e.id,e.short])),s=>s.id),
      hint(s=>s.name),range('atlasGravity'),range('atlasMorph'),range('atlasForce'),hint(physicsHint),
      range('atlasX'),range('atlasY'),range('atlasZ')
    ]},
    search:{families:['spells'],tags:'volumetric volume atlas',classify:e=>({type:atlas[e.variant].type}),
      ward:e=>atlas[e.variant].type==='barrier',
      minis:e=>windows[e.id]?.map(([key,start,end,phase])=>({
        key:key+'-'+phase,label:labels[key]+(phase==='full'?'':phase==='windup'?' · Build':' · Hit'),
        params:{mini:key,miniFrom:start/100,miniTo:end/100}
      })),
      stages:e=>anatomy(atlas[e.variant])},
    interface:{anchors:{origin:[0,0,0],center:[0,1.5,0]},events:['impact'],actions:['start','stop']}
  })]})
