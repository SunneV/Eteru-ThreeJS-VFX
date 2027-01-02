import {body} from './body.js'
import {pond} from '../pond.js'
import {vortices} from './vortices.js'
import {bank} from './bank.js'
export {motion,rig} from './motion.js'

export function build(s,actor){
  body(s)
  const ripple=pond(s,actor,false)
  vortices(s,actor)
  bank(s)
  return ripple
}
