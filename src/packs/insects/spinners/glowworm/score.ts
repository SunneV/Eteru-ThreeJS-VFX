import {dice} from '../../../../core/formKit/recipe.js'

export const hit=5.55,duration=13.7
export const glowworm={
  id:5223,form:'glowworm',contactGain:.086,short:'New Zealand Glowworm · A Living Constellation',element:'Nature',
  colors:['#052033','#00acb8','#a8fff3'],
  name:'A glowworm hangs beaded threads from its silken hammock beneath a cave roof. When a midge strikes one of them, the larva hauls up the line with its mouth.',
  keywords:'Arachnocampa luminosa titiwai fungus gnat glowworm keroplatidae New Zealand diptera larva cave bioluminescence sticky silk fishing line droplets swiecaca larwa jaskinia',
  duration,hit,point:[1.206,1.173,.44],previewAt:4.639,
  echoes:[[7.41,.481,[1.187,2.52,.411],'wave'],[10.941,.627,[1.198,3.126,.419],'wave']],
  phases:[[0,'Bloom'],[1.31,'Rise'],[2.38,'Gather'],[4.66,'Charge'],[hit,'Impact'],[7.06,'Return'],[12.857,'Dissolve']],
  seed:{count:[16,24],layout:4,direction:true,size:true,pattern:true,path:true,rhythm:true},
  sort:{type:'growth',role:'ambient'},fit:1.415,mirror:1,
  overview:[[1.476,2.21,9.221],[.014,2.601,.14],38],
  camera:[
    [0,[1.33,1.411,9.164],[.031,2.533,.09],39],
    [.079,[-1.124,1.491,6.634],[-.614,2.881,.133],37],
    [.156,[-1.05,2.011,4.817],[-.59,3.12,.173],35],
    [.263,[1.335,2.021,6.421],[.211,2.601,.145],36],
    [.352,[2.816,1.947,6.04],[.419,2.389,.127],36],
    [.403,[2.629,1.341,5.417],[.646,2.276,.216],36],
    [.494,[2.422,1.42,5.43],[.558,2.283,.211],36],
    [.621,[1.652,1.793,5.658],[.416,2.532,.136],35],
    [.767,[2.981,2.34,4.627],[.419,3.047,.058],34],
    [.864,[2.513,2.286,4.53],[.133,3.244,.243],35],
    [.93,[2.143,1.912,7.467],[-.019,2.671,.08],37],
    [1,[1.33,1.411,9.164],[.031,2.533,.09],39]
  ]
}

export function plan(seed){
  const r=dice(seed,377)
  return {count:r.int(...glowworm.seed.count as Parameters<typeof r.int>),layout:r.int(0,3),
    direction:r.sign(),size:r.range(.918,1.076),pattern:r.range(0,40),
    path:r.range(.842,1.139),rhythm:r.range(.894,1.11),load:r.range(.93,1.093),
    pitch:r.range(.17,.204),rope:r.range(2.07,2.326),anchor:r.range(1.151,1.302),
    hue:r.range(.111,.337),pulse:r.range(0,6.283),reach:r.range(.953,1.046)}
}
