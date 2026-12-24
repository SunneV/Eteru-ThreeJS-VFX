import {CLOCK,HIGH,TICKS,tickAt,WISH,YEAR} from './timing.js'

const first=4963
const at=(t,last)=>+(t/last).toFixed(4)
const contact=(last,[t,power,y,type='impact',span=.2])=>({at:at(t,last),type,power,span,x:0,y,point:[0,y,0]})
const record=(i,kind,{last,hits,phases,...rest})=>({id:first+i,cat:'living-wonders',kind,inspiration:'New Year',element:'Light',scaleTag:'epic',size:1,energy:1,mods:[],loop:false,duration:last,
  contacts:hits.map(h=>contact(last,h)),phases:phases.map(([t,label])=>[at(t,last),label]),...rest})

// The three parts of the New Year show. Each is an effect of its own.
export const records=()=>[
  record(0,'midnight',{last:CLOCK.last,short:'Five to Midnight',colors:['#6a3a12','#e2a548','#fff0d2'],
    name:'A clock of light hangs in the night at five to twelve. Every tick sends a stream of golden sparks into its heart. The hands meet, it holds its breath, and it breaks.',
    keywords:'clock midnight new year eve countdown time hands dial numerals shatter glass gears gold classic celebration',
    hits:[[tickAt(TICKS),.7,HIGH],[CLOCK.blow,1,HIGH]],phases:[[0,'Gather'],[CLOCK.first,'Charge'],[CLOCK.strike,'Hold'],[CLOCK.blow,'Impact'],[CLOCK.last-2.2,'Dissolve']]}),
  record(1,'wish',{last:WISH.last,short:'Rocket of Wishes',colors:['#c23a12','#ffb03e','#fff2cf'],
    name:'A rocket breaks in the night, and its stars write Happy New Year in one of sixteen languages. Above the words, sparks gather to the flag of the country and wave until everything comes down as glitter.',
    keywords:'firework rocket happy new year eve greeting letters text language wishes celebration party stars flag country',
    hits:[[WISH.blow,1,HIGH+.3]],phases:[[0,'Gather'],[WISH.blow,'Impact'],[WISH.written,'Bloom'],[WISH.fall,'Dissolve']]}),
  record(2,'yearfire',{last:YEAR.last,short:'Year of Fire',colors:['#b8320c','#ffa52e','#fff1c8'],
    name:'The new year burns in the night. Fire pours from its figures like water, wishes in sixteen languages turn around it, and the last blow opens a sky of gold.',
    keywords:'new year eve 2027 numbers date fireworks lancework waterfall gold willow celebration countdown party',
    hits:[[YEAR.light,.7,HIGH],[YEAR.blow,1,HIGH]],phases:[[0,'Gather'],[YEAR.light,'Bloom'],[YEAR.blow,'Impact'],[YEAR.last-2,'Dissolve']]})
]
