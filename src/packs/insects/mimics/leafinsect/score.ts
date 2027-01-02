import {dice} from '../../../../core/formKit/recipe.js'

export const hit=6.62,duration=13
export const leafinsect={
  id:5210,form:'leafinsect',contactGain:.046,short:'Giant Leaf Insect · A Leaf Takes a Step',element:'Nature',
  colors:['#383109','#91b329','#f6e686'],
  name:'A giant leaf insect rocks with the leaves around her. She feels for a new foothold and the young leaf bends as she transfers her weight.',
  keywords:'leaf insect pulchriphyllium giganteum phyllium phasmatodea female mimicry camouflage swaying tegmina veins walking leaf lisciec olbrzymi kamuflaz lisc',
  duration,hit,point:[1.62,2.112,.139],previewAt:5.72,
  echoes:[[2.14,.316,[-1.11,2.32,.42],'wave'],[8.83,.479,[1.97,1.98,-.21],'wave']],
  phases:[[0,'Bloom'],[1.46,'Rise'],[3.25,'Gather'],[5.07,'Charge'],[hit,'Impact'],[8.13,'Rise'],[12.18,'Dissolve']],
  seed:{count:[6,10],layout:4,direction:true,size:true,pattern:true,path:true,rhythm:true},
  sort:{type:'growth',role:'ambient'},fit:1.438,mirror:1,
  overview:[[1.13,8.615,7.728],[.01,2.095,0],39],
  camera:[
    [0,[.01,9.21,2.53],[-.57,2.14,.17],41],
    [.09,[-.42,8.46,1.14],[-.984,2.34,.04],39],
    [.2,[.57,7.21,2.514],[-1.051,2.341,.01],37],
    [.306,[2.06,5.63,3.83],[-.817,2.317,.02],37],
    [.413,[3.233,4.209,3.83],[-.114,2.23,.009],34],
    [.507,[3.712,3.541,3.641],[.188,2.27,.013],33],
    [.591,[3.961,3.992,3.343],[.271,2.25,.04],34],
    [.664,[3.626,4.46,3.618],[.175,2.36,.017],35],
    [.76,[.87,6.52,4.018],[.494,2.47,.014],36],
    [.89,[-.31,7.77,2.742],[.741,2.444,.05],36],
    [1,[.01,9.21,2.53],[-.57,2.14,.17],41]
  ]
}

export function plan(seed){
  const r=dice(seed,33621)
  return {count:r.int(...leafinsect.seed.count as Parameters<typeof r.int>),layout:r.int(0,3),
    size:r.range(.943,1.059),direction:r.sign(),path:r.range(.87,1.157),
    rhythm:r.range(.918,1.111),pattern:r.range(0,40),load:r.range(.871,1.146),
    span:r.range(.931,1.092),ruffle:r.range(.78,1.281),bud:r.range(-.047,.113),
    blush:r.range(.45,1.14),spot:r.range(.79,1.17)}
}
