import {dice} from '../../../../core/formKit/recipe.js'

export const hit=6.48,duration=12.4
export const mantis={
  id:5208,form:'mantis',contactGain:.188,short:'Orchid Mantis · A Flower Strikes',element:'Nature',
  colors:['#5c1741','#ed7297','#fff2c8'],
  name:'Four petal-shaped thighs and an upturned abdomen hide a young orchid mantis on a leaf. Her forelegs snap shut around a fly, shaking a drop of water loose.',
  keywords:'orchid mantis hymenopus coronatus mantodea nymph flower mimic ambush grasp strike fly petal modliszka storczykowa kamuflaz chwyt orchidea',
  duration,hit,point:[1.68,2.39,.19],previewAt:5.2,
  echoes:[[2.83,.41,[-1.16,1.57,.51],'wave'],[7.06,.54,[2.98,.83,1.72],'splash']],
  phases:[[0,'Bloom'],[.76,'Rise'],[2.82,'Gather'],[5.6,'Charge'],[hit,'Impact'],[7.23,'Return'],[11.51,'Dissolve']],
  seed:{count:[18,29],layout:4,direction:true,size:true,pattern:true,path:true,rhythm:true},
  sort:{type:'growth',role:'ambient'},fit:1.41,mirror:1,
  overview:[[1.6,4.84,9.23],[.04,2.14,0],39],
  camera:[
    [0,[1.74,4.64,8.35],[0,2.24,0],42],
    [.075,[2.71,4.85,6.42],[-.41,2.23,-.24],37],
    [.156,[3.17,4.02,5.25],[-.72,2.47,0],35],
    [.245,[2.32,3.81,5.51],[-.271,2.58,.11],36],
    [.314,[1.36,3.42,6.41],[.31,2.64,.08],36],
    [.414,[1.64,3.33,5.96],[.209,2.683,.12],35],
    [.502,[2.801,3.649,4.641],[.571,2.647,.09],36],
    [.536,[3.304,3.324,4.146],[.521,2.416,.191],35],
    [.611,[4.037,3.436,3.579],[.46,2.36,.13],35],
    [.707,[3.94,3.12,3.81],[.14,2.64,.11],34],
    [.795,[4.31,3.59,2.94],[.03,2.615,.072],34],
    [.902,[2.94,4.95,5.62],[-.32,2.38,-.1],37],
    [1,[1.74,4.64,8.35],[0,2.24,0],42]
  ]
}

export function plan(seed){
  const r=dice(seed,15903)
  return {count:r.int(...mantis.seed.count as Parameters<typeof r.int>),layout:r.int(0,3),
    direction:r.sign(),size:r.range(.934,1.058),pattern:r.range(0,40),
    path:r.range(.79,1.17),rhythm:r.range(.89,1.126),load:r.range(.91,1.116),
    lobe:r.range(.87,1.15),bow:r.range(-.085,.128),curl:r.range(-.09,.125),
    reach:r.range(.961,1.044),blush:r.range(.67,1.23),sweep:r.range(-.061,.078)}
}
