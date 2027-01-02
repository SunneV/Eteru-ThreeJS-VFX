import {body} from './body.js'
import {shell} from './case.js'
import {building} from './construction.js'
import {stream,current} from './stream.js'
import {depth} from './depth.js'
export {motion,rig} from './motion.js'

export function build(s,actor){
  body(s)
  shell(s)
  building(s)
  stream(s,actor)
  current(s)
  depth(s,actor)
}
