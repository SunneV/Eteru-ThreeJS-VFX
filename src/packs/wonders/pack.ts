import {defineKind,definePack} from '../../core/registry.js'
import {hint,range,select,text,when} from '../../core/controls.js'
import {wonders} from './list.js'
import {BLOW,inside,LAST,OPEN} from './gift/timing.js'
import {records} from './midnight/records.js'
import {TITLE} from './midnight/timing.js'
import {greetings} from './midnight/words.js'

const title='Living Wonders',first=4951
const slider=(label,minimum,maximum,description)=>({type:'number',minimum,maximum,default:1,'x-label':label,'x-range':'editor',description})
const params={
  spellReach:slider('Reach',.7,1.8,'Length of the way of a shot. A spell without a way grows instead.'),
  hitPower:slider('Weight of the hit',.4,1.6,'Brightness of the spell and amount of matter it throws.')
}
const keys=Object.keys(params)

function catalog(){
  return (wonders as ((typeof wonders)[number] & {loop?:boolean})[]).map(({short,name,element,scale,keywords,colors,duration,hits,phases,loop=false},variant)=>{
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

// The New Year show: a clock, a rocket that writes, and the year itself.
const spoken={en:'en-GB',us:'en-US',pt:'pt-PT',br:'pt-BR'}
const tongues=['The seed decides',...greetings.map(code=>new Intl.DisplayNames(['en'],{type:'language'}).of(spoken[code]??code))]
const show=(kind,{own={},rows=[],defaults={},inputs={},dynamics={},seedPlan,tags,classify})=>defineKind({kind,defaults:{...Object.fromEntries(keys.map(k=>[k,1])),...defaults},
  params:{...own,contacts:{type:'array',description:'Impact markers in normalized time.'},...params},
  controls:{measure:'spell',keys,seedPlan,
    dynamics:{...dynamics,...Object.fromEntries(keys.map(k=>[k,[params[k]['x-label'],params[k].minimum,params[k].maximum,.01,'×',1,params[k].description]]))},clip:[...rows,...keys.map(range)]},
  search:{families:['spells','elements'],tags:'new year celebration spectacle '+tags,classify:()=>classify},
  interface:{inputs,anchors:{origin:[0,0,0]},events:['impact','wave'],actions:['start','stop','fade']}})
const wish={type:'integer',minimum:0,maximum:greetings.length,default:0,'x-label':'Language','x-range':'editor',description:'Language of the greeting. 0 leaves the choice to the seed, 1 to 16 are the languages of the studio in the order of its menu, 17 is American English and 18 Brazilian Portuguese.'}
const year={type:'integer',minimum:0,maximum:9999,default:2027,'x-label':'Year','x-range':'editor',description:'The number that burns.'}
const flag={type:'integer',minimum:0,maximum:1,default:1,'x-label':'Flag','x-range':'editor',description:'1 lets the flag of the country wave over its greeting, 0 leaves the greeting alone.'}
const aloft={type:'integer',minimum:0,maximum:1,default:0,description:'1 is for a shell that breaks high over the land: nothing is drawn on the ground and the rocket is first seen in the air.'}
const wishes={type:'integer',minimum:0,maximum:1,default:1,'x-label':'Wishes','x-range':'editor',description:'1 turns the sixteen greetings around the year, 0 leaves the figures alone.'}
// Words of one's own: what is written, how large, and its three moments.
const own=(label,minimum,maximum,key,description)=>({type:'number',minimum,maximum,default:TITLE[key],'x-label':label,'x-range':'editor',description})
const words={
  text:{type:'string',maxLength:80,default:TITLE.text,'x-label':'Text',description:'What is written, up to 80 signs: Latin letters, figures and . , ? ! \' & - : + / ( ). A line break begins a new line. A letter the pen does not know leaves a gap.'},
  line:own('Height of a line',.3,6,'line','Metres of a line of text. The middle of the page is 2.6 m over the ground, or higher when the page is tall.'),
  lit:own('Written after',.1,20,'lit','Second in which the last stroke is done and all letters flare up.'),
  free:own('Lets go after',.5,60,'free','Second in which the letters are torn apart. Give the effect about two seconds more.'),
  beat:own('Beat',0,4,'beat','Seconds of a bar of music. A gleam runs through the letters three times in it, from the moment they are written. 0 is still.')
}
const measured=Object.keys(words).slice(1)
const newYear=[
  show('midnight',{tags:'clock countdown midnight',classify:{type:'summon',role:'ambient'},seedPlan:()=>({layout:3,direction:true,size:true,pattern:true,count:[20,30]})}),
  show('wish',{tags:'firework greeting letters',classify:{type:'explosion',role:'ambient'},own:{language:wish,flag,aloft},defaults:{language:0,flag:1,aloft:0},seedPlan:()=>({layout:3,direction:true,size:true,pattern:true,count:[20,30]}),
    rows:[select('language','Language',Object.fromEntries(tongues.map((label,i)=>[i,label])),s=>s.language??0),select('flag','Flag',{1:'Shown',0:'Hidden'},s=>s.flag??1)],inputs:{language:{type:'integer',min:0,max:greetings.length,default:0,bind:['render.params.language']},flag:{type:'integer',min:0,max:1,default:1,bind:['render.params.flag']},aloft:{type:'integer',min:0,max:1,default:0,bind:['render.params.aloft']}}}),
  show('yearfire',{tags:'firework year number',classify:{type:'explosion',role:'ambient'},own:{year,wishes},defaults:{year:2027,wishes:1},seedPlan:()=>({layout:3,direction:true,size:true,pattern:true,count:[20,30]}),
    rows:[select('year','Year',Object.fromEntries(Array.from({length:8},(_,i)=>[2025+i,String(2025+i)])),s=>s.year??2027),select('wishes','Wishes',{1:'Sixteen languages',0:'None'},s=>s.wishes??1)],
    inputs:{year:{type:'integer',min:0,max:9999,default:2027,bind:['render.params.year']},wishes:{type:'integer',min:0,max:1,default:1,bind:['render.params.wishes']}}}),
  show('firewords',{tags:'title text letters',classify:{type:'explosion',role:'ambient'},own:words,defaults:Object.fromEntries(Object.keys(words).map(k=>[k,TITLE[k]])),seedPlan:()=>({ending:3,direction:true,pattern:true}),
    rows:[text('text','Text',80),...measured.map(range)],dynamics:Object.fromEntries(measured.map(k=>[k,[words[k]['x-label'],words[k].minimum,words[k].maximum,.05,k==='line'?' m':' s',TITLE[k],words[k].description]])),
    inputs:{text:{type:'string',default:TITLE.text,bind:['render.params.text']},...Object.fromEntries(measured.map(k=>[k,{type:'number',min:words[k].minimum,max:words[k].maximum,default:TITLE[k],bind:['render.params.'+k]}]))}})
]

export default definePack({key:'wonders',label:title,search:{fresh:true},catalog:()=>[...catalog(),gift(),...records()],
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
        ...when(s=>wonders[s.variant]?.form==='evergreen',select('greeting','Greeting',{1:'Merry Christmas',0:'None'},s=>s.greeting??1))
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
      clip:[select('inside','What is inside',Object.fromEntries(within.map((label,i)=>[i,label])),s=>s.inside??0),select('scenery','Place',{1:'By the tree',0:'Only the gift'},s=>s.scenery??1),...keys.map(range)]},
    search:{families:['spells','elements'],tags:'gift present christmas surprise wonder spectacle',classify:()=>({type:'summon',role:'ambient'})},
    interface:{inputs:{inside:{type:'integer',min:0,max:inside.length,default:0,bind:['render.params.inside']},scenery:{type:'integer',min:0,max:1,default:1,bind:['render.params.scenery']}},anchors:{origin:[0,0,0]},events:['impact','wave'],actions:['start','stop','fade']}
  }),...newYear]})
