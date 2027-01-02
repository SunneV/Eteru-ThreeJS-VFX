import {dice} from '../../../core/formKit/recipe.js'
import {bed} from '../../../shared/meadow/level.js'
export {bed}

export const land=1.64,walk=2.57,stop=4.96,push=6.01,lift=6.25,spread=6.51,end=12.6
export const grasshopper={
  id:5194,form:'grasshopper',short:'Blue-winged Grasshopper · Spring of the Dunes',element:'Nature',
  colors:['#192433','#3caad2','#ffe8a6'],
  name:'A blue-winged grasshopper braces its hind feet and bends a blade of dune grass. The blade flings its seeds skyward as the jumper opens two blue fans and glides away.',
  keywords:'grasshopper oedipoda caerulescens wing blue orthoptera jump leaps blue-winged grass konik polny siwoszek blekitny prostoskrzydle skok trawa',
  duration:end,hit:lift,point:[-.831,bed-.28,0],previewAt:4.84,
  echoes:[[land,.62,[-1.28,bed,0],'wave'],[spread,.42,[1.78,bed+2.21,0],'wave']],
  phases:[[0,'Bloom'],[.82,'Rise'],[land,'Gather'],[stop,'Charge'],[lift,'Impact'],[spread,'Flight'],[11.53,'Dissolve']],
  seed:{count:[19,31],layout:4,direction:true,size:true,pattern:true,path:true,rhythm:true},
  sort:{type:'growth',role:'ambient'},fit:1.32,mirror:1,
  overview:[[1.3,5.75,10.2],[0,2.52,0],41],
  camera:[
    [0,[-1.1,4.8,8.35],[-.65,1.76,0],41],
    [.071,[.76,5.2,7.67],[-1.53,3.11,0],43],
    [.133,[-.04,3.54,6.32],[-1.44,2.06,0],39],
    [.198,[1.18,3.02,5.28],[-1.33,1.9,0],36],
    [.273,[1.6,2.54,4.93],[-1.12,1.98,.1],35],
    [.328,[.12,2.91,5.32],[-.664,2.03,.04],35],
    [.39,[-.31,2.878,5.69],[-.23,2.12,.06],35],
    [.44,[-1.43,3.52,5.47],[-.18,1.97,.06],35],
    [.476,[.12,3.21,6.04],[-.02,1.92,0],37],
    [.5,[1.14,3.74,6.7],[.736,2.99,0],39],
    [.536,[3.15,7.41,6.44],[2.016,4.33,.23],43],
    [.554,[3.48,8.52,6.14],[2.02,4.34,.644],43],
    [.581,[3.73,9.17,5.57],[1.41,4.33,1.18],44],
    [.65,[1.18,7.17,7.28],[-.42,3.82,1.11],44],
    [.694,[-2.15,5.23,6.97],[-1.588,3.74,.224],43],
    [.727,[-2.493,5.03,6.77],[-1.728,3.64,-.145],42],
    [.78,[-.08,5.82,6.62],[-.454,3.52,-.7],42],
    [.855,[1.29,7.17,6.89],[.93,4.019,.21],43],
    [.929,[.64,5.61,7.57],[1.48,3.91,-.13],44],
    [.964,[.48,4.911,8.151],[.232,3.58,-.113],45],
    [1,[-1.1,4.8,8.35],[-.65,1.76,0],41]
  ]
}

export function plan(seed){
  const r=dice(seed,14551)
  return {count:r.int(...grasshopper.seed.count as Parameters<typeof r.int>),layout:r.int(0,3),
    direction:r.sign(),size:r.range(.91,1.039),span:r.range(.916,1.079),
    girth:r.range(.9,1.075),spring:r.range(.96,1.043),
    path:r.range(.837,1.116),rhythm:r.range(.897,1.082),steps:r.int(3,5),
    load:r.range(.79,1.12),pattern:r.range(0,40),stripe:r.range(-.034,.047),
    later:r.sign()*r.range(.018,.054)}
}
