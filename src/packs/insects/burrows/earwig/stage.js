import {stage,rig} from '../work.js'
import {motion,stride,cork} from './motion.js'
import {body} from './body.js'
import {bark} from './bark.js'
import {wings} from './wings.js'

export {plan} from './motion.js'
export default stage(motion,s=>{
  const skin=rig(s,stride(s.own),['uCork','uFan'])
  bark(s)
  body(s)
  wings(s)
  return (f,contact)=>{
    skin.pose(f)
    skin.joints.set(f.tail,f.bite,f.head,f.leg)
    skin.tools.set(f.shell,f.release,f.a,f.b)
    skin.uFan.set(f.left,f.right,f.raise,f.flare)
    skin.effort.set(f.phase,f.lag,f.bank,f.drive)
    skin.uCork.set(f.stem,f.press,f.x,f.z)
    contact[1]=cork(0,0,f.stem)
  }
})
