import {defineKind,definePack} from '../../core/registry.js'
import {range,select} from '../../core/controls.js'
import {catalog,names} from './list.js'
import {SHOW} from './timing.js'

const slider=(label,minimum,maximum,description)=>({type:'number',minimum,maximum,default:1,'x-label':label,'x-range':'editor',description})
const params={
  spellReach:slider('Reach',.7,1.8,'Size of the flag and of its fireworks.'),
  hitPower:slider('Weight of the hit',.4,1.6,'Brightness of the sparks and of both blows.')
}
const keys=Object.keys(params)
// How a flag appears. The last four are there on one blow, for a show with music.
const entrances={0:'By the seed',1:'Ribbons',2:'Winding',3:'Sewn',4:'Strikes',5:'Shell',6:'Rush',7:'Scroll'}

export default definePack({key:'flags',label:'Flags',search:{fresh:true},catalog,
  // The old library has a kind `flag`, a waving banner. This one is its own.
  kinds:[defineKind({kind:'countryflag',defaults:{...Object.fromEntries(keys.map(k=>[k,1])),country:1,entrance:0,beat:0,greeting:0,free:SHOW.rip},
    params:{
      country:{type:'integer',minimum:1,maximum:names.length,default:1,'x-label':'Country','x-range':'editor',description:'The flag that burns: '+names.map((name,i)=>(i+1)+' '+name).join(', ')+'.'},
      entrance:{type:'integer',minimum:0,maximum:7,default:0,'x-label':'Entrance','x-range':'editor',description:'How the flag appears: '+Object.entries(entrances).map(([k,name])=>k+' '+name).join(', ')+'.'},
      beat:{type:'number',minimum:0,maximum:4,default:0,'x-label':'Beat','x-range':'editor',description:'Seconds of a bar of music. The flag flares up three times in it, from the staff to its free end. 0 is still. For the entrances Strikes, Shell, Rush and Scroll.'},
      greeting:{type:'integer',minimum:0,maximum:2,default:0,'x-label':'Greeting','x-range':'editor',description:'Happy New Year in the language of the country, written in sparks. 0 writes nothing. 1 writes it between the flag and the ground. 2 is for a flag high in the air: large letters right under the flag, down to 4.5 m below it, and the name of the country in gold.'},
      free:{type:'number',minimum:3,maximum:30,default:SHOW.rip,'x-label':'Lets go after','x-range':'editor',description:'Second in which the flag breaks. It waves at its own pace until then. Give the effect 2.6 seconds more.'},
      contacts:{type:'array',description:'Impact markers in normalized time.'},
      ...params
    },
    controls:{measure:'spell',keys,seedPlan:()=>({forming:7,ending:3,climbing:[3,7],layout:3,gusts:true,direction:true,size:true,pattern:true}),
      dynamics:{beat:['Beat',0,4,.05,' s',0,'Seconds of a bar of music: the flag flares up three times in it. 0 is still.'],free:['Lets go after',3,30,.05,' s',SHOW.rip,'Second in which the flag breaks.'],...Object.fromEntries(keys.map(k=>[k,[params[k]['x-label'],params[k].minimum,params[k].maximum,.01,'×',1,params[k].description]]))},
      clip:[select('country','Country',Object.fromEntries(names.map((name,i)=>[i+1,name])),s=>s.country??1),
        select('entrance','Entrance',entrances,s=>s.entrance??0),range('beat'),range('free'),
        select('greeting','Greeting',{0:'None',1:'Under the flag',2:'Large, with the country'},s=>s.greeting??0),...keys.map(range)]},
    search:{families:['spells','elements'],tags:'country flag sparks fireworks celebration sport national day',classify:()=>({type:'explosion',role:'ambient'})},
    interface:{inputs:{country:{type:'integer',min:1,max:names.length,default:1,bind:['render.params.country']},entrance:{type:'integer',min:0,max:7,default:0,bind:['render.params.entrance']},
      hitPower:{type:'number',min:.4,max:1.6,default:1,bind:['render.params.hitPower']},
      beat:{type:'number',min:0,max:4,default:0,bind:['render.params.beat']},free:{type:'number',min:3,max:30,default:SHOW.rip,bind:['render.params.free']},greeting:{type:'integer',min:0,max:2,default:0,bind:['render.params.greeting']}},anchors:{origin:[0,0,0]},events:['impact','wave'],actions:['start','stop','fade']}
  })]})
