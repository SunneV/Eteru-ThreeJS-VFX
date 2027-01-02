import {dice} from '../../../core/formKit/recipe.js'
import {visit} from '../bee/stage.js'
import {wings} from '../bee/wings.js'
import {legs} from '../bee/legs.js'
import {load} from '../bee/chitin.js'
import {insect} from './anatomy.js'
import {shins} from './pigment.js'
import {scopa} from './scopa.js'
import {iridescence} from './wings.js'
import {foraging} from './actions.js'
import {blossom} from './blossom.js'
import {pollen} from './pollen.js'
import {scores} from './scores.js'

const builds={
  bumblebee:{pelt:0,chord:1.074,socket:.076,size:1.04,span:.984,waist:1.28,rhythm:.862,load:.921},
  masonbee:{pelt:1,chord:.897,socket:.013,size:.906,span:.875,waist:1.036,rhythm:1.127,load:.714},
  carpenter:{pelt:2,chord:1.141,socket:.059,size:1.073,span:1.133,waist:1.155,rhythm:.946,load:.605}
}

function stage({form,id,seed:claims}){
  const build=builds[form],fly=foraging(form)
  function plan(seed){
    const rng=dice(seed,id)
    return {
      count:rng.int(...claims.count as Parameters<typeof rng.int>),layout:rng.int(0,claims.layout-1),direction:rng.sign(),
      size:build.size*rng.range(.951,1.046),span:build.span*rng.range(.95,1.051),
      waist:build.waist*rng.range(.937,1.067),path:rng.range(.86,1.154),
      rhythm:build.rhythm*rng.range(.948,1.062),load:build.load*rng.range(.83,1.08),
      pattern:rng.range(0,40),bias:rng.range(-.083,.083),length:rng.range(.948,1.049),
      pelt:build.pelt,chord:build.chord*rng.range(.986,1.016),socket:build.socket
    }
  }
  function draw(s){
    insect(s)
    legs(s,shins,form==='bumblebee'?load:null,form==='carpenter'?scopa:null)
    wings(s,iridescence)
  }
  return [form,{plan,default:s=>visit(s,fly,draw,pollen,blossom(form))}]
}

export const stages=Object.fromEntries(scores.map(stage))
