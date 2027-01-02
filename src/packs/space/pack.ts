import {defineKind,definePack} from '../../core/registry.js'
import {wardLoops} from '../../core/wardModes.js'
import {select,range,pair,when,hint} from '../../core/controls.js'
import {catalog,launchX,spaceFields,spaceWeapons,weaponType} from './catalog.js'
import {fieldContacts,fieldMarks,fieldModes,isShot,shotContacts,shotMarks,weaponDuration} from './timing.js'

const variant=rows=>({type:'integer',minimum:0,maximum:rows.length-1,default:0,description:'Index of the shape in its Space Game shelf.'})
const entries=rows=>select('studyClipID','Variation',(s,ui)=>Object.fromEntries(rows.map(row=>[row.id,ui.names(row)[0]])),s=>s.id)
const clip=rows=>[entries(rows),hint((s,ui)=>ui.names(s)[1])]
const modes=Object.keys(fieldModes)
const tune=(minimum,maximum,initial,description)=>({type:'number',minimum,maximum,default:initial,description})
const paletteSeed=()=>({direction:true,size:true,pattern:true,path:true})
function parse(s,data){
  if(Object.hasOwn(fieldModes,data.shieldMode))s.shieldMode=data.shieldMode
  s.loop=wardLoops(s.shieldMode)
  if(typeof data.repeat!=='boolean')s.repeat=s.loop
}
const field=defineKind({
  kind:'spacefield',params:{variant:variant(spaceFields),
    force:tune(0,2,1,'Strength of the arriving shot. Zero leaves the field undisturbed.'),
    shockRadius:tune(.3,1.8,1,'Reach of the surface wave and impact rings.'),
    spall:tune(0,2,1,'Amount of material released by the impact.'),
    veil:tune(0,1,.7,'How well the field hides until something strikes it. 0 keeps it in view, 1 leaves a breath of light on the edge.'),
    impactX:tune(-1.65,1.65,0,'Horizontal offset of the contact on the shell.'),
    impactY:tune(-1.65,1.65,0,'Vertical offset of the contact on the shell.'),
    shieldMode:{type:'string',enum:modes,default:'absorb',description:'Response of the force field at contact.'}},
  interface:{inputs:{shieldMode:{type:'enum',enum:modes,default:'absorb',bind:['render.params.shieldMode']}},
    anchors:{origin:[0,0,0],impact:[-2.6,3,0]},events:['contact','impact','break'],actions:modes},
  marks:fieldMarks,contacts:fieldContacts,loopMarks:false,score:{barrier:true},
  controls:{measure:'field',shieldModes:modes,parse,seedPlan:paletteSeed,
    clip:clip(spaceFields),fields:[select('shieldMode','Behavior',fieldModes),range('veil'),
      ...when(s=>isShot(s.shieldMode),range('force'),range('shockRadius'),range('spall'),pair('impactX','impactY'))]},
  search:{families:['space'],tags:'space starship shield plating energy',
    taxonomy:{type:'barrier',role:'defense',archetype:'shield-barrier'}}
})
const weapon=defineKind({
  kind:'spaceweapon',params:{variant:variant(spaceWeapons),
    spread:tune(0,1,.82,'Radius of the salvo around the first contact. Zero focuses every shot.'),
    flight:{type:'number',minimum:.16,maximum:2,default:1,description:'Travel time from muzzle to contact, in seconds.'}},
  preview:s=>({origin:[launchX(s),3,0]}),
  duration:weaponDuration,marks:shotMarks,contacts:shotContacts,
  controls:{measure:'sweep',keys:['flight','spread'],seedPlan:paletteSeed,
    dynamics:{flight:['Flight time',.16,2,.01,' s',1,'Travel time from muzzle to contact.']},
    clip:clip(spaceWeapons),fields:[range('flight'),...when(s=>s.spread!==undefined,range('spread'))]},
  interface:{inputs:{flight:{type:'number',min:.16,max:2,default:1,bind:['render.params.flight']},
      spread:{type:'number',min:0,max:1,default:.82,bind:['render.params.spread']}},
    anchors:{origin:[0,0,0],muzzle:[-6,3,0],target:[6,3,0],impact:[6,3,0]},events:['launch','impact'],actions:['launch','start','stop']},
  search:{families:['space'],tags:'space starship fleet weapons',
    classify:s=>({type:weaponType(s.variant),role:'attack'})}
})

export default definePack({key:'space',label:'Space Game',
  categories:[{key:'space-fields',label:'Force fields',facets:{role:'defense'}},{key:'space-weapons',label:'Space weapons',facets:{role:'attack'}}],
  search:{fresh:true,localizedTitles:true},catalog,kinds:[field,weapon]})
