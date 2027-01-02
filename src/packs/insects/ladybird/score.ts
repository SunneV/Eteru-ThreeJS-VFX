import {dice} from '../../../core/formKit/recipe.js'
import {bed} from '../../../shared/meadow/level.js'
export {bed}

export const land=1.48,unlock=5.63,spread=6.36,lift=7.9,end=12.85
export const ladybird={
  form:'ladybird',short:'Seven-spot Ladybird · Morning Dew',element:'Nature',
  colors:['#151129','#ed2f16','#ffca78'],
  name:'A seven-spot ladybird lifts her red wing cases and unfolds the pleated wings beneath them. The leaf snaps back at takeoff and throws its dew into the air.',
  keywords:'ladybird ladybug coccinella septempunctata beetle elytra coleoptera dewdrops dew leaf biedronka rosa lisc chrzaszcz siedmiokropka',
  duration:end,hit:lift,point:[0,bed,0],previewAt:5.13,echoes:[[land,.62,[-1.13,bed,0],'wave'],[unlock,.32,[.1,bed+.67,0],'wave']],
  phases:[[0,'Bloom'],[.79,'Rise'],[land,'Gather'],[spread,'Charge'],[lift,'Impact'],[8.55,'Flight'],[11.66,'Dissolve']],
  seed:{count:[18,31],layout:3,direction:true,size:true,pattern:true,path:true,rhythm:true},
  sort:{type:'growth',role:'ambient'},fit:1.26,mirror:1,
  overview:[[1.2,5.08,8.48],[0,2.1,0],40],
  camera:[
    [0,[-1.8,4.87,7.36],[-.34,1.42,0],42],
    [0.072,[-.11,4.71,7.53],[-1.06,2.75,0],43],
    [0.119,[-.94,4.62,6.86],[-1.1,2.35,.04],40],
    [0.18,[-2.52,4.68,5.61],[-1.19,2.03,0],38],
    [.229,[-1.49,4.16,5.41],[-1.13,1.98,0],38],
    [.278,[.04,2.77,5.27],[-.72,1.91,.04],36],
    [.321,[1.17,2.53,4.86],[-.45,1.87,.08],36],
    [.354,[1.98,3.54,4.54],[-.32,1.85,.13],35],
    [.399,[1.7,5.4,4.1],[-.1,1.86,.11],35],
    [.4416,[.63,5.71,4.81],[0,2.28,.04],37],
    [.4995,[-1.79,5.31,5.01],[-.18,2.37,.07],38],
    [.5425,[-2.65,5.97,5.48],[-.44,2.21,.04],40],
    [.6136,[.28,4.31,6.71],[-.1,2.51,0],42],
    [.6598,[1.65,4.8,7.36],[.32,3.46,.22],44],
    [.7184,[1.13,5.51,7.56],[.42,3.55,.62],44],
    [.7935,[-.54,5.34,7.81],[-.47,3.84,.19],44],
    [.8647,[-1.54,5.84,7.36],[-.16,3.61,-.21],43],
    [.9374,[-.22,5.56,7.33],[.34,3.44,-.4],44],
    [.971,[-.81,5.34,7.81],[.14,3.39,-.43],46],
    [1,[-1.8,4.87,7.36],[-.34,1.42,0],42]
  ]
}

export function plan(seed){
  const rng=dice(seed,3724)
  return {
    count:rng.int(...ladybird.seed.count as Parameters<typeof rng.int>),layout:rng.int(0,ladybird.seed.layout-1),
    direction:rng.sign(),size:rng.range(.91,1.046),path:rng.range(.84,1.12),
    pattern:rng.range(0,40),rhythm:rng.range(.923,1.07),
    span:rng.range(.95,1.077),width:rng.range(.91,1.07),load:rng.range(.78,1.11),
    later:rng.sign()*rng.range(.028,.091),steps:rng.int(3,5)
  }
}
