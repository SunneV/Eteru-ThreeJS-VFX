import {dice} from '../../../core/formKit/recipe.js'

// Distances in body space. The width and rise describe the shell on the
// unmirrored side. The same dimensions locate shoulders, hips and covers.
export const profiles={
  rosechafer:{length:1.55,half:.603,rise:.468,ground:.458,neck:.565,hip:.366,
    mass:.94,beat:7.23,pitch:.107,span:1.82,width:1,step:.146},
  stagbeetle:{length:1.47,half:.524,rise:.368,ground:.531,neck:.579,hip:.408,
    mass:1.29,beat:5.63,pitch:.581,span:2.27,width:1.03,step:.162,wood:true},
  rhinoceros:{length:1.61,half:.721,rise:.569,ground:.554,neck:.931,hip:.412,
    mass:1.53,beat:6.16,pitch:.284,span:2.31,width:.951,step:.129,wood:true},
  firefly:{length:1.635,half:.346,rise:.243,ground:.423,neck:.512,hip:.249,
    mass:.61,beat:6.88,pitch:.164,span:1.83,width:.853,step:.103}
}

export function planFor({id,form,seed:claims}){
  const profile=profiles[form]
  return seed=>{
    const roll=dice(seed,id)
    return {
      count:roll.int(...claims.count as Parameters<typeof roll.int>),layout:roll.int(0,claims.layout-1),direction:roll.sign(),
      size:profile.width*roll.range(.919,1.049),width:roll.range(.934,1.061),
      span:profile.span*roll.range(.943,1.072),arm:roll.range(.914,1.081),
      load:roll.range(.88,1.09),length:roll.range(.957,1.074),
      path:roll.range(.853,1.14),rhythm:roll.range(.932,1.081),
      pattern:roll.range(0,40),stagger:roll.sign()*roll.range(.022,.069),
      steps:roll.int(3,5),sweep:roll.range(.915,1.067)
    }
  }
}
