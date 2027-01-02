import {copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame} from '../armature.js'
import {foil} from '../hymenoptera/foil.js'
import {dimensions} from '../hymenoptera/planform.js'

const shape=frame+bodyFrame+foil(false)

export function wings(s,paint){
  const {detail,group}=s
  return surface(group,{name:'Coupled forewings and hindwings',detail,uniforms:dimensions(s),shape,paint,
    copies:copiesOf(4,i=>[[i%2?1:-1,i>>1,0,0],[0,0,0,0]]),
    columns:detail.pick(54,36,21),rows:detail.pick(22,14,9),transparent:true,order:4})
}
