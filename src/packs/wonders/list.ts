// The wonders in catalogue order. Seconds and metres. `seed` tells what the
// seed decides (each form has a `plan` that keeps the promise), `camera` is
// [phase, eye, aim, lens].
interface Wonder {
  form:string
  short:string
  element:string
  scale:string
  colors:string[]
  duration:number
  name:string
  keywords:string
  hits:[at:number,strength:number,extent:number,kind?:string,amount?:number][]
  phases:[time:number,name:string][]
  sort:{type:string,role:string}
  seed:Record<string,true|number|[number,number]>
  camera:[phase:number,eye:number[],aim:number[],lens:number][]
  flight?:number[][]
  fit?:number
}
export const wonders:Wonder[]=[
  {form:'devouredStar',short:'Devoured Star',element:'Cosmos',scale:'epic',colors:['#c2300a','#ff9a3d','#fff3da'],duration:10,
    name:'A star strays too close to a black hole. It is drawn out into a glowing thread, the disc catches fire and two jets break out of the poles.',
    keywords:'black hole singularity gravity lens accretion disc star tidal disruption jet cosmos space gargantua',
    hits:[[5.1,1,.2],[9.05,.8,3.2]],phases:[[0,'Gather'],[1.2,'Approach'],[5.1,'Impact'],[8.2,'Dissolve']],sort:{type:'rift',role:'attack'},
    seed:{layout:3,direction:true,size:true,pattern:true,path:true,count:[12,18]},
    camera:[[0,[-1.6,3.7,10.6],[0,3.2,0],44],[.28,[1.0,3.75,8.8],[0,3.2,0],42],[.5,[3.0,3.9,8.2],[0,3.2,0],44],[.56,[2.8,3.7,9.6],[0,3.4,0],52],[.80,[.3,4.1,7.9],[0,3.45,0],48],[1,[-1.8,4.2,9.4],[0,3.2,0],46]]},
  {form:'veiltailDuel',short:'Veiltail Duel',element:'Water',scale:'epic',colors:['#ff2b4a','#1f6dff','#fff0d2'],duration:9.4,
    name:'Two fighting fish swim through the air, one of fire and one of deep water. They circle with open silk fins, strike once and close into a slow wheel.',
    keywords:'betta fighting fish koi veil silk fins yin yang duel water ink spirit animal dance',
    hits:[[4.95,1,3]],phases:[[0,'Gather'],[1.6,'Sweep'],[4.95,'Impact'],[7.6,'Dissolve']],sort:{type:'summon',role:'attack'},
    seed:{layout:3,direction:true,size:true,pattern:true,path:true,count:[22,34]},
    camera:[[0,[-1.0,2.8,10.4],[0,3.0,0],46],[.3,[.8,3.1,8.9],[0,3.25,0],47],[.5,[1.4,3.0,7.4],[0,3.2,0],44],[.56,[1.2,3.1,8.4],[0,3.2,0],50],[.80,[-.3,3.3,7.8],[0,3.35,0],46],[1,[-1.4,3.6,8.2],[0,3.3,0],44]]},
  {form:'spiderLily',short:'Red Spider Lily',element:'Fire',scale:'epic',colors:['#c4061f','#ff3a24','#ffe2b0'],duration:9,
    name:'A red spider lily opens flower by flower and draws fire out of the earth. Its long stamens shoot it into the night, and a field of lilies opens and burns.',
    keywords:'spider lily higanbana lycoris flower red petals stamens firework japan autumn bloom embers',
    hits:[[4.9,1,2.6]],phases:[[0,'Gather'],[1.15,'Bloom'],[4.9,'Impact'],[6.9,'Dissolve']],sort:{type:'growth',role:'attack'},
    seed:{layout:3,order:3,size:true,pattern:true,path:true,count:[6,9]},
    camera:[[0,[-.5,1.5,6.05],[0,1.5,0],44],[.3,[.84,2.71,6.05],[0,2.75,0],46],[.53,[1.26,2.56,5.71],[0,2.85,0],46],[.6,[1.09,2.67,7.9],[0,2.5,0],52],[1,[-1.51,2.79,8.23],[0,2.2,0],50]]},
  {form:'frozenThunder',short:'Frozen Thunder',element:'Lightning',scale:'epic',colors:['#2446d8','#6cc8ff','#f4fbff'],duration:8,
    name:'A bolt strikes and freezes before it can fade. The light runs about in a tree of ice, cracks it from within and bursts out in every direction.',
    keywords:'lightning ice crystal tree frozen bolt thunder shatter storm frost trapped',
    hits:[[1.35,.8,.2],[5,1,2.6]],phases:[[0,'Gather'],[1.35,'Strike'],[5,'Impact'],[6.4,'Dissolve']],sort:{type:'lightning',role:'attack'},
    seed:{layout:3,direction:true,size:true,pattern:true,path:true,count:[22,32]},
    camera:[[0,[-1.03,2.74,9.98],[0,3.6,0],50],[.2,[.52,2.6,8.94],[0,3.2,0],50],[.55,[2.24,2.67,7.4],[0,3.1,0],50],[.64,[2.24,2.84,9.8],[0,3.1,0],54],[1,[-.52,3.09,9.98],[0,2.4,0],48]]},
  {form:'moonMedusa',short:'Moon Medusa',element:'Water',scale:'epic',colors:['#6a1fe0','#2f9dff','#ffd6f6'],duration:10.6,
    name:'A jellyfish of moonlight swims up through the air, her young around her. One great beat sends light down every thread and out as a stinging wave.',
    keywords:'jellyfish medusa jelly deep sea tentacles bioluminescence glow swim ocean spirit bell lace',
    hits:[[5.85,1,3.2]],phases:[[0,'Gather'],[.9,'Rise'],[5.85,'Impact'],[7.7,'Dissolve']],sort:{type:'summon',role:'attack'},
    seed:{layout:3,direction:true,size:true,pattern:true,path:true,count:[26,40]},
    camera:[[0,[-.96,1.52,5.76],[0,1.6,0],46],[.36,[.72,2.22,5.76],[0,2.3,0],46],[.53,[1.2,2.64,5.92],[0,2.8,0],48],[.62,[1.04,2.7,7.68],[0,3.1,0],52],[.8,[-.48,3.34,7.36],[0,3.9,0],50],[1,[-1.12,4.02,7.68],[0,4.9,0],50]]},
  {form:'goldenWillow',short:'Golden Willow',element:'Light',scale:'epic',colors:['#b8500c','#ffb545','#fff4d2'],duration:9.6,
    name:'A shell climbs into the night and breaks. A willow of gold hangs in the sky, its branches sink, crumble and crackle out on the ground.',
    keywords:'firework kamuro willow gold shell burst festival new year sparks crackle night sky hanabi',
    hits:[[.45,.35,.2],[2.35,1,5]],phases:[[0,'Gather'],[.45,'Rise'],[2.35,'Impact'],[6,'Dissolve']],sort:{type:'explosion',role:'ambient'},
    seed:{layout:3,direction:true,size:true,pattern:true,path:true,count:[130,190]},
    fit:1.2,camera:[[0,[-.8,1.5,8.6],[0,1.2,0],50],[.18,[.2,1.7,10.4],[0,4.9,0],58],[.26,[.6,1.8,12.4],[0,5.3,0],64],[.6,[1.4,2.2,12.4],[0,4.4,0],64],[1,[2.0,2.6,11.8],[0,3.3,0],60]]},
  {form:'singingSand',short:'Singing Sand',element:'Earth',scale:'epic',colors:['#a8480f','#f0b45c','#fff2cf'],duration:9.6,
    name:'A bronze bell sounds over a plate of sand. With each stroke the grains leap and lie down in a new, finer figure, until the last one lifts them all.',
    keywords:'chladni cymatics sand sound bell resonance vibration pattern mandala music wave figure zen',
    hits:[[1.1,.4,.2],[3,.5,.2],[4.9,.6,.2],[6.8,1,.4]],phases:[[0,'Gather'],[1.1,'Strike'],[6.8,'Impact'],[8.1,'Dissolve']],sort:{type:'environment',role:'ambient'},
    seed:{layout:3,direction:true,size:true,pattern:true,path:true,count:[5,8]},
    fit:1.25,camera:[[0,[.0,3.06,7.38],[0,1.8,0],48],[.3,[.63,4.81,7.21],[0,1.3,.1],48],[.7,[-.72,5.51,6.86],[0,1.1,.2],48],[.84,[-.54,4.48,7.92],[0,1.6,0],50],[1,[-.18,4.0,8.64],[0,2.2,0],50]]},
  {form:'silverShoal',short:'Silver Shoal',element:'Water',scale:'epic',colors:['#0c3f8f','#4fc3e8','#f2fbff'],duration:9.8,
    name:'Two thousand silver fish wind themselves into a ball. A marlin shoots through its heart: the shoal tears open, flashes, and closes behind it.',
    keywords:'fish shoal school bait ball marlin hunter ocean sea silver bubbles underwater swarm caustics',
    hits:[[4.9,1,2.75]],phases:[[0,'Gather'],[2.2,'Rise'],[4.9,'Impact'],[7.5,'Dissolve']],sort:{type:'summon',role:'attack'},
    seed:{layout:3,direction:true,size:true,pattern:true,path:true,count:[1700,2300]},
    camera:[[0,[-1.23,1.95,8.27],[0,2.3,0],50],[.36,[.7,2.26,7.39],[0,2.7,0],50],[.48,[1.23,2.17,6.86],[0,2.7,0],50],[.56,[1.06,2.27,8.45],[0,2.8,0],54],[1,[-1.06,3.03,9.15],[0,4.0,0],54]]},
  {form:'irisBubble',short:'Iris Bubble',element:'Water',scale:'epic',colors:['#7a5cff','#58d6ff','#ffe3f1'],duration:9.8,
    name:'A soap bubble as tall as a door swells out of a pool, full of mist. Its colours run and thin until it tears in slow motion, and the mist stands alone.',
    keywords:'soap bubble iridescent rainbow film pop burst mist droplets slow motion dream thin film',
    hits:[[5.7,1,2.75]],phases:[[0,'Gather'],[2.3,'Rise'],[5.7,'Impact'],[7.2,'Dissolve']],sort:{type:'explosion',role:'ambient'},
    seed:{layout:3,direction:true,size:true,pattern:true,path:true,count:[8,15]},
    camera:[[0,[-1.01,1.54,6.05],[0,1.2,0],46],[.28,[.5,2.12,6.22],[0,2.2,0],46],[.54,[1.18,2.53,5.54],[0,2.7,0],46],[.7,[.92,2.52,6.89],[0,2.6,0],48],[1,[-.67,2.3,7.56],[0,2.3,0],48]]},
  {form:'realityGlitch',short:'Reality Glitch',element:'Arcane',scale:'epic',colors:['#4a16c9','#ff3fa4','#d8fbff'],duration:9.4,
    name:'A block of air shows another place. Its slices slip out of step, the picture hangs, bursts into cubes, runs backwards and goes out like an old screen.',
    keywords:'glitch reality broken screen cube voxel pixel signal portal other world synthwave rewind error digital',
    hits:[[5.05,1,2.15]],phases:[[0,'Gather'],[1.1,'Rise'],[5.05,'Impact'],[6.65,'Return'],[8.35,'Dissolve']],sort:{type:'rift',role:'attack'},
    seed:{layout:3,direction:true,size:true,pattern:true,count:[11,17]},
    camera:[[0,[-1.38,2.09,6.81],[0,2.0,0],44],[.34,[.64,2.28,6.62],[0,2.1,0],44],[.52,[1.38,2.56,6.62],[0,2.1,0],44],[.6,[1.47,2.66,9.02],[0,2.2,0],50],[1,[-.83,2.28,7.91],[0,2.1,0],48]]},
  {form:'evergreen',short:'Christmas Evergreen',element:'Nature',scale:'epic',colors:['#d0521a','#ffb03e','#fff2cf'],duration:20,
    name:'A spark sinks into the snow and a Christmas tree grows out of it, bough by bough, until glass, gifts and lamps cover it. At its top a great star opens, and its fire writes Merry Christmas into the night.',
    keywords:'christmas tree xmas evergreen fir pine winter holiday star baubles ornaments garland lamps lights gifts presents snow new year',
    hits:[[13,1,5.6,'wave',1.8]],phases:[[0,'Gather'],[1.3,'Growth'],[5,'Bloom'],[9.15,'Rise'],[13,'Impact'],[18.3,'Dissolve']],sort:{type:'growth',role:'ambient'},
    seed:{layout:3,order:3,direction:true,size:true,pattern:true,path:true,count:[44,62],arms:[4,6],star:true},
    fit:.70,camera:[[0,[-1.5,3.4,13.2],[0,3.7,0],38],[1,[1.5,3.4,13.2],[0,3.7,0],38]],
    flight:[[0,-172,5.6,1.25,.75,42],[1.4,-166,5.3,1.2,.75,42],[3.2,-151,6.2,2.1,2.1,44],[5.1,-118,6.2,3.6,3.6,44],[6.6,-80,5.8,3.1,2.9,42],[8.3,-38,5.5,1.65,1.15,42],[9.9,-12,5.8,1.65,1.35,42],[11.4,13,6.0,3.4,3.6,43],[13,28,10.4,3.7,3.8,42],[14.3,35,12.9,3.8,3.8,39.5],[20,44,13.3,3.7,3.82,38]]}
]
