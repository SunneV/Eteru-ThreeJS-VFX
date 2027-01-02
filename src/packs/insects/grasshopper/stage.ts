import {shelf} from '../../../core/shelf.js'
import {bell,smooth} from '../../../shared/meadow/motion.js'
import {flight} from './motion.js'
import {rig,thrustPoint} from './rig.js'
import {body} from './body.js'
import {wings} from './wings.js'
import {scatter} from './awns.js'
import {ears} from './ears.js'
import {grassBlade} from './grass.js'
import {lift} from './score.js'

export {plan} from './score.js'

const paths=shelf(6)
export default function show(s){
  const key=s.recipe.seed+'/'+s.power
  const sample=paths.borrow(key,()=>flight(s.own,s.power)),pose=rig(s,sample)
  grassBlade(s)
  scatter(s,sample)
  ears(s)
  body(s)
  wings(s)
  const reach=s.recipe.spellReach??1
  function tick(t){
    const f=pose(t),arrival=smooth(.024,.919,t),snap=bell((t-lift-.156)*9.1)
    s.group.visible=f.reach>.001&&arrival>.001
    s.group.scale.setScalar(reach*arrival)
    s.group.rotation.z=(1-arrival)*s.own.direction*-.379
    s.light.intensity=(.71+snap*1.1)*f.reach*arrival
    thrustPoint(s.own,f.stem,s.picture.contact)
    s.light.position[0]=s.picture.contact[0]
    s.light.position[1]=s.picture.contact[1]
    s.light.distance=4
    s.picture.hush*=.164
    s.picture.shaft=.044*snap
    s.picture.blur=0
  }
  tick.dispose=()=>paths.giveBack(key)
  return tick
}
