import {stage,rig} from '../work.js'
import {motion} from './motion.js'
import {stride} from './legs.js'
import {body} from './body.js'
import {legs} from './tibia.js'
import {dune} from './sand.js'
import {pellet} from './ball.js'

export {plan} from './motion.js'
export default stage(motion,s=>{
  const skin=rig(s,stride(s.own),['uBall','uRut'])
  dune(s)
  pellet(s)
  body(s)
  legs(s)
  return (f,contact)=>{
    skin.pose(f)
    skin.joints.set(f.look,f.feel,f.grip,f.bank)
    skin.uBall.set(f.bx,f.by,s.own.radius,f.spin)
    skin.uRut.set(f.origin,f.sink,f.walk,f.climb)
    contact[0]=f.bx*s.own.direction
    contact[1]=f.by-s.own.radius
  }
})
