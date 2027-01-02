import {shelf} from '../../../../core/shelf.js'
import {prey} from '../../prey/fly.js'
import {pull,rig} from './motion.js'
import {larva} from './larva.js'
import {fishing} from './lines.js'
import {cave} from './cave.js'

export {plan} from './score.js'

const paths=shelf(6)
export default function show(s){
  const key=s.recipe.seed+'/'+s.power
  const path=paths.borrow(key,()=>pull(s.own,s.power)),actor=rig(s.own,path)
  Object.assign(s.uniforms,actor.uniforms)
  larva(s)
  fishing(s)
  prey(s,true)
  cave(s)

  function tick(t){
    const f=actor.pose(t)
    s.group.visible=t>.046&&t<s.duration-.046
    s.uniforms.uEnd.value.toArray(s.picture.contact)
    s.uniforms.uLamp.value.toArray(s.light.position)
    s.light.intensity=2.61+2.831*f.lure
    s.light.distance=3.641
    s.picture.hush*=.136
    s.picture.shaft=0
    s.picture.blur=0
  }
  tick.dispose=()=>paths.giveBack(key)
  return tick
}
