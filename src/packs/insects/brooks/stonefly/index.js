import {pond} from '../pond.js'
import {body} from './body.js'
import {wings} from './sail.js'
import {spindrift} from './freshet.js'
export {motion,rig} from './motion.js'

export function build(s,actor){
  body(s)
  wings(s)
  spindrift(s)
  return pond(s,actor,true)
}
