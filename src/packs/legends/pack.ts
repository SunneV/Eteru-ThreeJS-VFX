import {defineKind,definePack} from '../../core/registry.js'
import {hint,select} from '../../core/controls.js'

// Fixed public identities. Timings are fractions of a three second source take.
const spells:[number,string,string,string,string,[number,string][],number?][]=[
  [4817,'Fire Sweep','Fire','8d1630 ff641d fff1a6',
    'A curved sheet of flame sheds embers as it curls away from the ignition point.',
    [[0,'Ignition'],[.16,'Sweep'],[.49,'Breakaway'],[.74,'Cinders']]],
  [4818,'Ice Ridge','Ice','145493 42cfff e4feff',
    'A running fracture drives successive faceted spires up through the floor.',
    [[0,'Crack'],[.14,'Rise'],[.47,'Crest'],[.62,'Shatter']],.14],
  [4819,'Kitsunebi','Arcane','38218e 18aeff b4fffa',
    'Fox fire tails unfold in a fan before striking the same point.',
    [[0,'Kindle'],[.18,'Fan'],[.49,'Convergence'],[.68,'Sparks']]],
  [4820,'Akai Ito','Arcane','550d38 f22a4d ffd2a8',
    'Scarlet threads wrap a suspended core, tighten and spring apart.',
    [[0,'Thread'],[.22,'Weave'],[.47,'Tension'],[.64,'Release']]],
  [4821,'Tsukuyomi','Arcane','322475 9692ff fff3d8',
    'A slanting cut parts a textured moon and reveals its inner faces.',
    [[0,'Moonrise'],[.36,'Suspension'],[.56,'Cut'],[.68,'Separation']]],
  [4822,'Ryūmon','Water','06444e 24c596 ffe391',
    'A horned river dragon turns through a climbing spiral, its tail tracing the dive.',
    [[0,'Breach'],[.2,'Spiral'],[.48,'Turn'],[.69,'Dive']]],
  [4823,'Kintsugi Quake','Earth','48292d ef8d20 fff393',
    'Veins of gold split the ground and illuminate the broken edges of lifted slabs.',
    [[0,'Fracture'],[.18,'Uplift'],[.44,'Suspension'],[.63,'Fall']],.18],
  [4824,'Hoshi Fall','Arcane','32195f a348ff fff0fe',
    'A falling star strikes the ground, lifting a broken rim of stone around the crater.',
    [[0,'Approach'],[.26,'Contact'],[.28,'Aftershock']],.26],
  [4825,'Koi Ascension','Water','006977 ff6548 fff4de',
    'Two koi gather speed, leap in sequence and bank back into intersecting wakes.',
    [[0,'Ripples'],[.15,'Breach'],[.43,'Crest'],[.65,'Descent']]]
]

export function legendsCatalog(){
  return spells.map(([id,short,element,tones,name,phases,hit],variant)=>({
    id,kind:'legends',cat:'arcane-forms',short,name,duration:3,variant,loop:false,
    colors:tones.split(' ').map(value=>'#'+value),element,energy:1,size:1,scaleTag:'epic',
    inspiration:'Arcane Forms',mods:[],keywords:'arcane legends spell '+element,phases,
    contacts:hit?[{at:hit,type:'impact',point:[0,variant===7?.07:0,0],x:0,y:-.9,power:variant===7?1:.6,span:.24}]:[],
    ...(variant===7?{impactBlur:1,holdMs:135}:{})
  }))
}

export default definePack({key:'legends',label:'Arcane Forms',search:{fresh:true},catalog:legendsCatalog,
  kinds:[defineKind({kind:'legends',
    controls:{measure:'spell',clip:[
      select('studyClipID','Spell',(s,ui)=>Object.fromEntries(ui.records.filter(e=>e.kind===s.kind).map(e=>[e.id,e.short])),s=>s.id),
      hint(s=>s.name)
    ]},
    search:{families:['spells'],tags:'arcane legends magic cast',taxonomy:{role:'attack'}},
    interface:{anchors:{origin:[0,0,0],impact:[0,0,0]},events:['impact'],actions:['start','stop']}
  })]})
