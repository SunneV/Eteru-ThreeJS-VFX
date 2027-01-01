import {shelf} from '../../../core/shelf.js'
import {bell} from '../../../shared/meadow/motion.js'
import {flight} from './motion.js'
import {rig} from './rig.js'
import {body} from './body.js'
import {bristles} from './bristles.js'
import {wings} from './wings.js'
import {reeds} from './reeds.js'
import {pond} from './pond.js'
import {pads} from './pads.js'
import {spray} from './spray.js'
import {skim,pull,water} from './score.js'

export {plan} from './score.js'
const paths=shelf(6)

export default function show(s){
  const key=s.recipe.seed+'/'+s.power
  const path=paths.borrow(key,()=>flight(s.own,s.power)),actor=rig(s.own,path)
  Object.assign(s.uniforms,actor.uniforms)
  body(s)
  bristles(s)
  wings(s)
  reeds(s)
  pads(s)
  pond(s,actor)
  spray(s,actor)
  function tick(t){
    const f=actor.pose(t),kick=bell((t-skim-.052)*8.71)+.771*bell((t-pull-.079)*8)
    const sheet=actor.uniforms.uPond.value
    s.group.visible=sheet.x>.0001
    s.light.intensity=(1.03+kick*1.76)*sheet.x
    s.light.position[0]=f.x*s.own.direction
    s.light.position[1]=water+.018
    s.light.position[2]=f.z
    s.picture.hush*=.224
    s.picture.shaft=.063*kick
    s.picture.blur=0
  }
  tick.dispose=()=>paths.giveBack(key)
  return tick
}
