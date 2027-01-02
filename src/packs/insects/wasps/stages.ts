import {dice} from '../../../core/formKit/recipe.js'
import show from '../hornet/stage.js'
import {studyOf} from './actions.js'
import {silhouettes} from './anatomy.js'
import {shell,foot,silk} from './pigment.js'
import {bankFor} from './banks.js'
import {scores} from './scores.js'

const builds={
  asianhornet:{mark:0,extension:.049,chord:1.101,size:1.007,span:1.027,girth:1.086,length:.977,rhythm:.914,load:1.164},
  yellowjacket:{mark:1,extension:-.024,chord:.943,size:.863,span:.902,girth:.977,length:.836,rhythm:1.121,load:.748},
  paperwasp:{mark:2,extension:.427,chord:.892,size:.918,span:1.033,girth:.799,length:1.143,rhythm:.847,load:.813}
}

function stage({form,id,short,seed:claims}){
  const build=builds[form]
  const study={...studyOf(form),...silhouettes[form],name:short,shell,foot,silk,bank:bankFor(form)}
  function plan(seed){
    const rng=dice(seed,id)
    return {
      count:rng.int(...claims.count as Parameters<typeof rng.int>),layout:rng.int(0,claims.layout-1),direction:rng.sign(),
      size:build.size*rng.range(.931,1.057),span:build.span*rng.range(.954,1.06),
      girth:build.girth*rng.range(.927,1.086),length:build.length*rng.range(.957,1.047),
      path:rng.range(.899,1.118),rhythm:build.rhythm*rng.range(.932,1.069),
      load:build.load*rng.range(.91,1.072),pattern:rng.range(0,40),mark:build.mark,
      extension:build.extension*rng.range(.924,1.076),chord:build.chord*rng.range(.964,1.04)
    }
  }
  return [form,{plan,default:s=>show(s,study)}]
}

export const stages=Object.fromEntries(scores.map(stage))
