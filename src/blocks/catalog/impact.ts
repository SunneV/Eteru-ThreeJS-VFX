import {stdBudgets,num,en,freezeBlock} from './parameters.js'

const matter=en('light',['fire','frost','volt','light','wind','stone'],'Matter','What the hit throws out: fire, frost, lightning, light, wind or stone.')
const ground=num(0,-40,40,'Floor height','World height of the floor below the hit. Sparks bounce on it.')

export const impactBlocks=[
  {
    id:'blk-impact-burst',
    name:'Impact Burst',
    description:'One hit with weight: uneven flash, shock wave along the wall and the floor, torn matter, bouncing sparks and lingering dust.',
    type:'impact',role:'attack',archetype:'explosion-shock',element:'Light',scale:'large',playback:'once',duration:2.6,
    params:{
      matter,
      radius:num(5,.5,40,'Radius','Reach of the hit in metres.'),
      power:num(1,.1,3,'Power','Brightness of the flash and amount of thrown matter.'),
      ground,
      normalX:num(0,-1,1,'Normal X','Direction the hit throws matter to.'),
      normalY:num(1,-1,1,'Normal Y','Direction the hit throws matter to.'),
      normalZ:num(0,-1,1,'Normal Z','Direction the hit throws matter to.')
    },
    anchors:{origin:[0,0,0],impact:[0,0,0]},
    events:[{at:.01,type:'impact',power:1,span:.3}],
    actions:['start','stop','fade','impact'],
    budgets:stdBudgets(9,16000,260)
  },
  {
    id:'blk-impact-mark',
    name:'Impact Mark',
    description:'What a hit leaves on the floor: cracks that split and cool down from their thin ends, with soot or rime around them.',
    type:'ground-mark',role:'environment',archetype:'ground-seal',element:'Earth',scale:'large',playback:'once',duration:9,
    params:{
      matter,
      radius:num(4,.5,40,'Radius','Reach of the cracks in metres.'),
      depth:num(1,.1,1,'Depth','Width of the cracks and darkness of the soot.'),
      ground,
      lift:num(.075,0,.5,'Lift','Height of the drawing above the floor.')
    },
    anchors:{origin:[0,0,0]},
    events:[{at:.01,type:'quake',power:.6,span:.2}],
    actions:['start','stop','fade'],
    budgets:stdBudgets(1,900,1)
  }
].map(freezeBlock)
