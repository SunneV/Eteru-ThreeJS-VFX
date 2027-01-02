import {honeybee,home,disc} from '../bee/score.js'

export const visits={
  bumblebee:{land:2.332,press:6.173,lift:6.673},
  masonbee:{land:2.664,press:5.683,lift:6.183},
  carpenter:{land:2.451,press:5.913,lift:6.413}
}

// Drop around the flank to see the scopa behind the near tibia. Pull
// away before she opens her wings and backs off the flower.
const brush=[
  ...honeybee.camera.slice(0,4),
  [.22,[1.391,3.719,7.166],[0,2.411,0],41],
  [.269,[1.088,3.163,6.072],[-.157,2.234,.137],39],
  [.33,[-1.147,2.461,5.886],[-.117,1.982,.143],38],
  [.378,[-3.84,2.205,4.157],[-.381,1.931,-.014],37],
  [.424,[-4.184,2.113,3.863],[-.479,1.857,-.081],36],
  [.464,[-3.779,2.164,4.351],[-.436,1.951,-.043],36],
  [.512,[-1.983,3.282,6.533],[-.316,2.412,-.124],42],
  [.561,[.021,3.911,7.429],[-.339,3.034,-.156],43],
  [.623,[1.21,3.697,7.546],[.059,3.263,.188],44],
  ...honeybee.camera.slice(-5)
]

// The broad wings open almost a second before release and need headroom
// through the vertical hover. Approach the jaw from below during the drink.
const hover=[
  honeybee.camera[0],
  [.09,[-.251,4.61,8.43],[-.81,3.349,0],45],
  [.133,[.26,4.27,8.21],[-.604,3.172,.142],44],
  [.183,[1.15,3.978,7.97],[-.366,3.114,.167],43],
  [.231,[1.386,3.68,7.17],[0,2.51,0],41],
  [.311,[1.62,3.354,6.237],[0,2.1,0],39],
  [.388,[1.791,2.561,5.456],[0,1.926,.019],38],
  [.435,[1.274,2.699,5.893],[-.112,2.119,0],39],
  [.484,[1.191,3.187,7.217],[-.084,2.492,0],41],
  [.551,[.644,3.218,7.547],[0,2.584,0],43],
  [.603,[1.031,3.748,7.831],[.137,3.409,.281],44],
  [.68,[1.376,4.132,8.234],[.197,3.637,.521],45],
  [.727,[-.789,4.381,8.338],[-.272,3.712,.619],46],
  [.79,[-1.271,4.671,8.341],[-.473,3.544,.476],46],
  [.858,[-1.374,4.045,8.15],[.239,3.638,.457],45],
  [.914,[-1.077,4.258,8.651],[.214,3.446,0],44],
  honeybee.camera.at(-1)
]

const camera={bumblebee:honeybee.camera,masonbee:brush,carpenter:hover}

function visit(bee){
  const {land,press,lift}=visits[bee.form]
  return {
    ...bee,element:'Nature',duration:home,hit:lift,point:[0,disc,0],
    echoes:[[land,.58,[0,disc,0],'wave'],[bee.previewAt<lift?bee.previewAt:5.34,.72,[0,disc,0],'wave']],
    phases:[[0,'Bloom'],[.84,'Rise'],[land,'Gather'],[press,'Charge'],[lift,'Impact'],[lift+.44,'Flight'],[10.11,'Dissolve']],
    seed:honeybee.seed,sort:honeybee.sort,mirror:1,fit:1.28,
    overview:[[.5,4.6,8.94],[0,2.2,0],41],camera:camera[bee.form]
  }
}

export const scores=[
  visit({
    id:5195,form:'bumblebee',short:'Buff-tailed Bumblebee · Pollen Tremor',
    colors:['#19142b','#ffb82b','#fff5cd'],previewAt:4.58,
    name:'A bumblebee braces her feet and shakes two clouds of pollen from the flower. The bent stem throws her upward and her loaded legs swing wide on the turn.',
    keywords:'bombus terrestris bumble bee pollinator buzz pollen fur nectar trzmiel ziemny pylki drgania chaber'
  }),
  visit({
    id:5196,form:'masonbee',short:'Red Mason Bee · Copper Brush',
    colors:['#211428','#df6022','#ffd689'],previewAt:5.37,
    name:'A red mason bee rocks back and sweeps pollen into the brush beneath her abdomen. She lifts backwards, checks her flight and darts away with a trail of grains.',
    keywords:'osmia bicornis rufa mason bee pollinator scopa ventral brush copper fur pollen murarka ogrodowa szczotka pylek'
  }),
  visit({
    id:5197,form:'carpenter',short:'Violet Carpenter Bee · Hover',
    colors:['#100d26','#7a50ec','#b8e3ff'],previewAt:7.45,
    name:'A carpenter bee lowers her head to drink and fans the petals with violet wings. She rises into a suspended hover before sweeping across the flower.',
    keywords:'xylocopa violacea carpenter bee pollinator nectar violet iridescent hover zadrzechnia fioletowa zawis nektar'
  })
]
