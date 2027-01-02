import {dice} from '../../../core/formKit/recipe.js'

export const water=.842,land=1.89,lift=3.97,approach=5.49,skim=6.69,pull=7.47,end=12.73
// The forward-facing foot breaks the meniscus first. The opposite one
// drags for longer when the insect rolls away. Times are in scene seconds.
const pass=(start,end)=>({start,end,duration:end-start})
const near=pass(skim,pull-.046),far=pass(skim+.057,pull)
export const waterPass=side=>side>0?near:far

export const hornet={
  form:'hornet',short:'European Hornet · Twin Wakes',element:'Nature',
  colors:['#1c1022','#dd5918','#ffd756'],
  name:'A hornet lands on a reed, walks along its blade and takes off over the water. Her hind feet cut twin wakes and her reflection breaks into ripples as she banks away.',
  keywords:'vespa crabro hornet wasp vespidae insect reeds pond reflection wake water splash chitin szerszen europejski odbicie tafla woda',
  duration:end,hit:skim,point:[-.89,water,0],previewAt:7.09,
  echoes:[[land,.51,[-1.28,1.92,-1.06],'wave'],[lift,.54,[-.42,1.96,-1.05],'wave'],[pull,.79,[.22,water,.19],'wave']],
  phases:[[0,'Bloom'],[.76,'Rise'],[land,'Gather'],[approach,'Charge'],[skim,'Impact'],[pull,'Flight'],[11.29,'Dissolve']],
  seed:{count:[6,11],layout:3,direction:true,size:true,pattern:true,path:true,rhythm:true},
  sort:{type:'growth',role:'ambient'},fit:1.28,mirror:1,
  overview:[[1.02,5.1,9.86],[0,2.25,0],43],
  camera:[
    [0,[-1.03,5.11,9.28],[-.34,1.21,.11],44],
    [.099,[.8,4.76,8.85],[-1.06,3.073,-.36],44],
    [.158,[1.33,3.57,6.42],[-1.3,2.739,-.88],40],
    [.212,[.63,3.21,4.51],[-1.22,2.33,-1.06],36],
    [.269,[1.62,3.56,4.37],[-.58,2.42,-.95],37],
    [.315,[.24,4.31,7.88],[-.41,3.044,-.49],45],
    [.356,[-1.51,4.93,7.91],[-.48,3.937,.16],43],
    [.431,[-.29,4.95,7.94],[-.69,3.411,.06],46],
    [.508,[1.55,4.17,7.72],[-.434,2.113,0],43],
    [.553,[1.06,3.83,7.037],[.08,1.765,.1],41],
    [.592,[1.38,4.33,7.65],[.56,2.1,.19],44],
    [.63,[1.61,4.93,8.53],[.89,3.49,.42],46],
    [.7,[1.12,4.64,8.86],[.17,3.52,.78],44],
    [.767,[-.8,5.51,8.32],[-.76,3.066,.54],46],
    [.834,[-1.67,4.84,7.63],[-.23,3.013,.08],42],
    [.911,[.91,4.41,8.61],[.64,3.409,-.44],45],
    [1,[-1.03,5.11,9.28],[-.34,1.21,.11],44]
  ]
}
export function plan(seed){
  const rng=dice(seed,6631)
  return {
    count:rng.int(...hornet.seed.count as Parameters<typeof rng.int>),layout:rng.int(0,hornet.seed.layout-1),
    direction:rng.sign(),size:rng.range(.898,1.02),path:rng.range(.882,1.126),
    rhythm:rng.range(.929,1.063),pattern:rng.range(0,40),span:rng.range(.922,1.051),
    girth:rng.range(.91,1.088),length:rng.range(.94,1.065),load:rng.range(.916,1.069)
  }
}
