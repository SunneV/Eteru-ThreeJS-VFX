import {shelf} from '../../../core/shelf.js'
import {flight} from './motion.js'
import {rig} from './rig.js'
import {body} from './body.js'
import {cases} from './cases.js'
import {fans} from './fans.js'
import {footfalls} from '../contact.js'
import {leaf} from '../../../shared/meadow/blade/leaf.js'
import {beads} from '../../../shared/meadow/blade/dew.js'
import {bell,smooth} from '../../../shared/meadow/motion.js'
import {bed,lift} from './score.js'

export {plan} from './score.js'
const paths=shelf(6)

export default function show(s){
  const key=s.recipe.seed+'/'+s.power
  const sample=paths.borrow(key,()=>flight(s.own,s.power)),pose=rig(s,sample)
  leaf(s,footfalls)
  body(s)
  cases(s)
  fans(s)
  beads(s,sample)
  const reach=s.recipe.spellReach??1
  function tick(t){
    const f=pose(t),release=bell((t-lift-.109)*7)
    // The branch carries the walker into frame as one assembly so even
    // the first step has a fixed support beneath all planted tarsi.
    const arrival=smooth(.026,1.02,t)
    s.group.visible=f.reach>.001&&arrival>.001
    s.group.scale.setScalar(reach*arrival)
    s.group.rotation.z=(1-arrival)*s.own.direction*-.613
    s.light.intensity=(.81+release*1.72)*f.reach*arrival
    s.picture.contact[1]=bed+f.stem
    s.light.position[1]=bed+f.stem+.18
    s.light.distance=4
    s.picture.hush*=.14
    s.picture.shaft=.044*release
    s.picture.blur=0
  }
  tick.dispose=()=>paths.giveBack(key)
  return tick
}
