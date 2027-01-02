import {defineKind,definePack} from '../../core/registry.js'
import {hint,range,select,when} from '../../core/controls.js'
import {CYCLE,species} from './species.js'
import {entries} from './garden/list.js'

const title='Watercolor Grove'
const plants=[
  {short:'Watercolor Tree',scale:'epic',keywords:'tall crown trunk leaves canopy',
    name:'A tall painted tree leans into a gust, sheds a drift of leaves and springs back upright.'},
  {short:'Watercolor Spreading Tree',scale:'epic',keywords:'wide crown boughs ancient canopy leaves',
    name:'Wide boughs dip under a gust, lift again in turn and let go of a long stream of leaves.'},
  {short:'Watercolor Bush',scale:'medium',keywords:'shrub bush buds moss mound leaves',
    name:'A gust ripples over the mounds of a painted bush and lifts loose leaves off its crown.'}
]
const slider=(label,minimum,maximum,def,description)=>({type:'number',minimum,maximum,default:def,'x-label':label,'x-range':'editor',description})
export const params={
  growthStage:{type:'integer',minimum:0,maximum:2,default:1,'x-label':'Growth stage',description:'Branching pattern and size from sapling to mature plant.'},
  snowLoad:slider('Snow cover',0,1,0,'Snow resting on exposed shoots, bending them until a gust sets loose powder free.'),
  leafGlow:slider('Leaf glow',0,1,.52,'Sunlit tips, light veils and drifting motes.'),
  paperGrain:slider('Paper grain',0,1,.8,'Paper texture and dried paint at the leaf edges.'),
  windRibbons:slider('Wind ribbons',0,1,1,'Brush strokes that draw the wind around the crown.'),
  swayLag:slider('Crown delay',0,2,1,'How long the crown trails behind the trunk.'),
  cutaway:slider('Cutaway',0,1,0,'Opens the crown and saws the trunk to a stump, so a figure behind it stays visible.'),
  naturalLight:slider('Natural light',0,1,0,'Physical light: GGX leaves and bark, shadow and sky occlusion of the crown, light shafts and the ACES curve.'),
  touchResponse:slider('Touch response',0,2,1,'How far branches yield to the pointer or to a passing body.')
}
const keys=Object.keys(params)
const shared=keys.filter(key=>key!=='growthStage'&&key!=='snowLoad')

function catalog(){
  const original=plants.map((plant,variant)=>({
    ...plant,variant,id:species[variant].seed,colors:species[variant].colors
  }))
  const garden=entries.map(({id,name,description,tags,colors,group,variant})=>({
    id,variant,short:name,name:description,colors,
    scale:group==='shrubs'||group==='flowers'?'medium':'epic',
    keywords:'watercolor grove botanical winter snow wintergreen foliage tree wind '+group+' '+tags
  }))
  return [...original,...garden].map(({id,variant,short,name,scale,keywords,colors})=>({
    id,cat:'watercolor-grove',kind:'grove',variant,short,name,inspiration:title,element:'Nature',scaleTag:scale,keywords,
    // Keep the form key used by saved gardens. It now opens directly.
    ...(variant>=species.length&&{form:'layeredCrown'}),
    colors:[...colors],size:1,energy:1,mods:[],loop:true,duration:CYCLE,
    phases:[[0,'Calm'],[.14,'Gust'],[.41,'Release'],[.51,'Rebound'],[.85,'Settle']]
  }))
}

export default definePack({key:'grove',label:title,search:{fresh:true,localizedTitles:true},catalog,
  kinds:[defineKind({kind:'grove',defaults:{walkBehind:0,...Object.fromEntries(keys.map(k=>[k,params[k].default]))},
    params:{
      variant:{type:'integer',minimum:0,maximum:plants.length+entries.length-1,default:0,description:'Plant species.'},
      walkBehind:{type:'integer',minimum:0,maximum:1,default:0,description:'Preview of the cutaway: the swordsman walks behind the plant.'},
      ...params
    },
    controls:{measure:'field',keys,customVariation:()=>true,
      dynamics:Object.fromEntries(keys.map(k=>[k,[params[k]['x-label'],params[k].minimum,params[k].maximum,k==='growthStage'?1:.01,'',params[k].default,params[k].description]])),
      clip:[
        select('studyClipID','Plant',(s,ui)=>Object.fromEntries(ui.records.filter(e=>e.kind===s.kind).map(e=>[e.id,ui.names(e)[0]])),s=>s.id),
        hint(s=>s.name),select('walkBehind','Walk-behind preview',['Off','On']),
        ...when(s=>s.variant>=plants.length,select('growthStage','Growth stage',['Young','Adult','Mature']),range('snowLoad')),
        ...shared.map(range)
      ]},
    search:{families:['nature'],tags:'watercolor tree bush plant leaves wind foliage',
      classify:()=>({type:'environment',role:'ambient'})},
    interface:{anchors:{origin:[0,0,0]},events:[],actions:['start','stop']}
  })]})
