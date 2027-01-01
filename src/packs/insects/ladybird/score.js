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
    [0.072,[-.11,4.71,8.52],[-.86,2.75,0],45],
    [0.119,[-.94,4.34,7.79],[-.88,2.35,.04],43],
    [0.18,[-2.52,4.76,6.43],[-.99,2.03,0],41],
    [.229,[-1.49,4.16,6.57],[-.92,1.98,0],40],
    [.278,[.04,2.77,5.89],[-.72,1.91,.04],38],
    [.321,[1.17,2.53,5.19],[-.45,1.87,.08],36],
    [.354,[1.98,3.54,4.8],[-.32,1.85,.13],35],
    [.399,[1.7,5.73,4.53],[-.1,1.86,.11],35],
    [.4416,[.63,5.91,5.06],[0,1.94,.04],36],
    [.4995,[-1.79,4.63,5.1],[-.18,2.06,.07],37],
    [.5425,[-2.65,5.03,6.38],[-.44,2.06,.04],41],
    [.6136,[.28,4.14,7.21],[-.1,2.26,0],43],
    [.6598,[1.65,4.8,7.64],[.32,3.164,.22],46],
    [.7184,[1.13,5.51,8.27],[.42,3.25,.42],46],
    [.7935,[-.54,5.34,8.483],[-.27,3.346,.19],45],
    [.8647,[-1.54,5.84,8.09],[-.16,3.358,-.21],45],
    [.9374,[-.22,5.56,8.24],[.24,3.016,-.4],44],
    [1,[-1.8,4.87,7.36],[-.34,1.42,0],42]
  ]
}

export function plan(seed){
  const rng=dice(seed,3724)
  return {
    count:rng.int(...ladybird.seed.count),layout:rng.int(0,ladybird.seed.layout-1),
    direction:rng.sign(),size:rng.range(.91,1.046),path:rng.range(.84,1.12),
    pattern:rng.range(0,40),rhythm:rng.range(.923,1.07),
    span:rng.range(.95,1.077),width:rng.range(.91,1.07),load:rng.range(.78,1.11),
    later:rng.sign()*rng.range(.028,.091),steps:rng.int(3,5)
  }
}
