import {stage,rig} from '../work.js'
import {floor} from './score.js'
import {motion,stride} from './motion.js'
import {body} from './body.js'
import {legs} from './claws.js'
import {tunnel} from './earth.js'
import {plants} from './roots.js'
import {rubble} from './rubble.js'

export {plan} from './motion.js'
export default stage(motion,(s,sample)=>{
  const skin=rig(s,stride(s.own),['uCut','uArch'])
  tunnel(s)
  plants(s)
  rubble(s,sample,skin)
  body(s)
  legs(s)
  return (f,contact)=>{
    skin.pose(f)
    skin.joints.set(f.feel,f.tail,f.lag,f.bob)
    skin.uCut.set(f.face,f.bow,f.fall,f.force)
    skin.uArch.set(f.load,f.cut,f.reach,f.open)
    contact[0]=f.face*s.own.direction
    contact[1]=floor(f.face,0)+.279
  }
})
