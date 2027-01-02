import {playBlade as playScore} from './bladeScore.js'

export function bladeCatalog(){
  const score=[
    ["Rock Splitter","A two-handed slash accelerates from the shoulder to the ground, flinging sharp chips from the trench.",1.94,"epic"],
    ["Backhand Axe","A broad axe swing casts sparks sideways. The blade then sweeps back low over the ground.",1.74,"medium"],
    ["Rising Cut","A quick parry opens into an upward cut. Tiny fragments scatter on contact.",1.46,"small"],
    ["Avalanche Hammer","The hammer strikes straight down, bounces and slams harder a second time. Cracks radiate from the impact.",2.37,"epic"],
    ["Spear Wedge","Three thrusts from different heights converge on the target. The last breaks through the guard.",1.85,"medium"],
    ["Double Counter","Two diagonal cuts change direction as the blades meet. Metal filings trace the counterattack.",1.55,"medium"],
    ["Shield Rush","A curved shield wake pushes the air ahead of it. A sudden stop throws up rubble and sparks.",1.82,"epic"],
    ["Sickle Hook","The blade hooks behind the guard, then pulls back to the middle trailing wisps of dust.",1.77,"medium"],
    ["Vaulting Thrust","A burst at takeoff leads into a high arc and a downward thrust that scatters gravel.",2.18,"epic"],
    ["Close Quarters","Rapid alternating knife cuts at rib height end with a short thrust.",1.42,"small"],
    ["Guard Breaker","Two edges clash. A disarming blow clears the way for an overhead cut.",2.07,"medium"],
    ["Glaive Sweep","Two full turns at different heights bring the outer edge down in a low sweep across the ground.",2.22,"epic"],
    ["Heel Strike","A low slide kicks up gravel before the heel sweeps upward in a sudden crescent.",1.63,"small"],
    ["Ridge Breaker","The blade scrapes the ground before the lunge, then rises sharply through the target.",2.05,"epic"],
    ["Arrow Volley","Three arrows fall at increasingly steep angles and bury their tips in the stony ground.",1.97,"medium"],
    ["Chain Whip","A wave travels down the chain, tightening the loop and snapping the tip into the target’s flank.",1.94,"medium"],
    ["Comet Cross","Three rapid katana cuts form a double cross. Their intersection explodes after a brief delay.",2.18,"medium"],
    ["Dragon Spiral","Twin spirals rise and tighten at the summit before plunging back into the ground.",2.64,"epic"],
    ["Edge of Time","A flash hangs in the air as the blade clears its sheath. A flurry of cuts tears through it before it fades.",1.89,"medium"],
    ["Constellation Bow","A spectral bowstring draws taut. Converging rays form an arrowhead and launch a volley of light.",2.25,"epic"],
    ["Zenith Strike","An uppercut lifts dust from the ground. Two colliding arcs unleash a second shock wave in midair.",2.28,"epic"],
    ["Beast Claws","Three parallel slashes meet three more from the opposite direction, trapping the target in a web of energy.",1.87,"medium"],
    ["Thousand Cuts Bloom","Petal-shaped strokes curl back into a rosette, then collapse into the center.",2.32,"medium"],
    ["Horizon Piercer","A coil of energy wraps a thrust along the horizon. A series of flashes erupts at the target.",1.89,"epic"],
    ["Meteor Cascade","Six slanted blades strike the ground before a final blow tears the surface apart.",2.68,"epic"],
    ["Soul Pressure","Streams of spiritual power converge at one point. After a short pause, the trapped energy bursts in every direction.",2.51,"epic"],
    ["Moon of Souls","Two opposing blade arcs open a rift. A massive crescent of spiritual energy emerges from its center.",2.1,"medium"],
    ["Void Dash","Three leaps between impact points draw a zigzag. Their afterimages catch the final blow.",1.65,"small"],
    ["Orbital Cut","Two tilted rings wind tightly around the clash. A vertical slash drives them apart.",2.36,"epic"],
    ["Reaper’s Mark","A broad spectral scythe carves a three-stroke mark. A fourth, tearing slash splits it down the middle.",1.78,"small"],
    ["Phantom Sickle","A crescent of spiritual energy arcs into the distance, turns and returns for a second strike.",2.2,"medium"],
    ["Final Supernova","An accelerating sequence of horizontal and vertical cuts compresses energy into a core that explodes at the end of the combo.",2.91,"epic"]
  ] as const
  const palettes=[
    ["Iron","Metal","Iron","26364a f57a27 fff7ce","Metal filings bounce off the ground just after impact."],
    ["Gust","Air","Gust","243548 a4c9d6 ffeac6","The reverse swing leaves thin trails of compressed air."],
    ["Ember","Fire","Ember","561a1c ed4d16 ffdf87","Hot particles leave a long, warm trail."],
    ["Quartz","Earth","Quartz","2e2728 bc8261 fff1cf","The heavy impact throws larger rocks and a thicker cloud of dust."],
    ["Frost","Ice","Frost","163765 65bdf4 f8fffa","Short, sharp strokes break into a fan of crystals."],
    ["Scar","Blood","Scar","34121d ce2541 ffc497","A second, shorter trail follows the main blade."],
    ["Thunder","Lightning","Thunder","291943 9b82ff d5faff","Irregular arcs leap along the cutting edge."],
    ["Thorn","Nature","Thorn","112f32 7daf54 ffe6ac","Two tendrils curl around the path of the strike."],
    ["Tide","Water","Tide","0f2945 27a8b6 fff2ca","A broad fan ripples outward a moment after the blow."],
    ["Dusk","Shadow","Dusk","150d26 774966 fbd08f","A dark edge lingers and releases a delayed flash."],
    ["Crown","Light","Crown","842b0c ffa727 fff8c9","Motes of light split into rays on contact."],
    ["Lightning","Lightning","Lightning","20125a 395cff 99ffff","Jagged branches link the blade to its afterimages."],
    ["Blaze","Fire","Blaze","720720 ff3812 fff673","The blade leaves a flowing mane of embers."],
    ["Void","Cosmos","Void","130932 a343ff ffe3fa","Fragments orbit the point of impact."],
    ["Blizzard","Ice","Blizzard","052857 16bfff d9fff6","Ice fractures in a fan of sharp lines."],
    ["Venom","Poison","Venom","330c4b 8bd523 f6ffd6","A second, toxic afterimage races behind the main cut."],
    ["Ritual","Arcane","Ritual","461468 ff4794 9dfbff","A trembling arc links the points of power."],
    ["Grove","Nature","Grove","003640 0ddca3 fff69b","Twin pairs of ribbons wind around the original trail."],
    ["Torrent","Water","Torrent","0b1764 1a9ff1 b6fff2","A second, broader wave of energy catches up to the strike."],
    ["Eclipse","Shadow","Eclipse","120821 8b2153 ffa685","The shadow of the cut hangs still until a delayed spark pierces it from within."]
  ]
  const speeds=[1,.88,1.05,1.18,.92,1.06,.87,.96,1.1,1.2]
  const list=[]
  score.forEach(([title,description,d,scaleTag],j)=>{
    for(let i=0;i<10;i++){
      const arcFlash=j>=16,variant=j*10+i
      const [tag,element,palette,colors,accent]=j>=25&&i===9?
        ['Eclipse','Shadow','Eclipse','05030b ef071e ffc399',"A black edge traps the crimson core. A delayed pressure wave breaks it into fragments."]:
        palettes[(arcFlash?10:0)+i]
      const duration=+(d*speeds[i]).toFixed(3)
      list.push({id:1981+variant,cat:arcFlash?'sword-arts':'heavy-clashes',kind:'blade',short:title+' · '+tag,name:description+' '+accent,
        colors:colors.split(' ').map(c=>'#'+c),mods:[],size:1,energy:1,duration,loop:false,variant,element,scaleTag,
        inspiration:j>=25?'Spirit Arts':arcFlash?'Kinetic Blade':'Heavy Combat',palette})
    }
  })
  return list
}

// Both the visual emitter and the director read the same contacts. In the
// director pass geometry operators are inert, so no simulation is needed.
const contactsByVariant=new Map()
export function bladeContacts(s){
  const variant=s.variant??s.id-1981
  if(!contactsByVariant.has(variant))return buildBladeContacts(variant)
  return contactsByVariant.get(variant).map(hit=>({...hit}))
}
function buildBladeContacts(variant){
  const result=[]
  const mirror=[1,4,7,9].includes(variant%10)?-1:1
  playScore(Math.floor(variant/10),{
    hit(at,point,power=1,axis=[0,0,0],ground=point[1]<.35){
      const x=mirror*(axis[0]||Math.max(-1,Math.min(1,point[0]/3)))
      const y=ground?-1:axis[1]||0
      result.push({at,power,ground,x,y})
      if(variant%10===9&&power>=1)result.push({at:at+.118,power:power*.46,ground:false,x:-x,y:-y})
    }
  })
  if(Number.isInteger(variant)&&variant>=0&&variant<320)contactsByVariant.set(variant,result.map(hit=>({...hit})))
  return result
}

// Preserve the positional callbacks exposed by catalog.js. The renderers
// and contact director use the named stroke parameters directly.
export function playBlade(index,tools){
  const {hit,cut,charge,trace,shower,quad,round,swing,slash,lunge,crescent,leap}=tools
  playScore(index,{
    hit,cut,charge,shower,quad,swing,lunge,crescent,leap,
    slash:slash&&((at,duration,{extent,rise,depth,width,curve})=>curve===undefined
      ?slash(at,duration,extent,rise,depth,width)
      :slash(at,duration,extent,rise,depth,width,curve)),
    round:round&&((at,duration,{angle,finish,height,rise,radius,width})=>
      round(at,duration,angle,finish,height,rise,radius,width)),
    trace:trace&&((at,duration,width,path,options)=>options
      ?trace(at,duration,width,path,options.role??0,options.decay)
      :trace(at,duration,width,path))
  })
}
