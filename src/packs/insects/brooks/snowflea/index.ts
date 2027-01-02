import {body} from './body.js'
import {snowfield} from './bed.js'
import {spray} from './spray.js'
import {hummocks} from './moss.js'
export {motion,rig} from './motion.js'

export function build(s,actor){
  body(s)
  snowfield(s,actor)
  spray(s,actor)
  hummocks(s)
}
