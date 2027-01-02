import {shelf} from '../../../core/shelf.js'
import {flight} from './flight.js'
import {rig} from './rig.js'
import {body} from './anatomy.js'
import {legs} from './legs.js'
import {wings} from './wings.js'
import {disc,home} from './score.js'
import {cuticle,shin,load} from './chitin.js'
import {coat} from './fur.js'
import {film} from './film.js'
import {pollen} from './pollen.js'
import {flower} from '../../../shared/meadow/cornflower/bloom.js'
import {bell,smooth} from '../../../shared/meadow/motion.js'

export {plan} from './plan.js'

const paths=shelf(6)

function worker(s){
  body(s,cuticle)
  coat(s)
  legs(s,shin,load)
  wings(s,film)
}

export function visit(s,fly,build,release,corolla?){
  const key=s.record.form+'/'+s.recipe.seed+'/'+s.power
  const follow=paths.borrow(key,()=>fly({...s.own,load:Math.min(1.24,s.own.load*s.power)})),actor=rig(s.own,follow)
  Object.assign(s.uniforms,actor.uniforms)
  build(s)
  const meadow=corolla?{...s,uniforms:{...s.uniforms,...corolla.pollen}}:s
  const bloom=flower(meadow,follow,disc,-.38,corolla)
  const loose=release(meadow,actor)
  const {land,lift}=follow.timing
  function tick(t){
    const f=actor.pose(t)
    const open=smooth(0,.92,t)*(1-smooth(home-1.42,home-.09,t))
    const contact=bell((t-lift-.062)*8)*s.power
    s.group.visible=bloom(t,f)
    loose.visible=t>=land&&t<home-.06
    s.light.intensity=(1.87+contact*5.45)*open
    s.light.position[1]=disc+f.stem+.1
    s.light.distance=5
    s.picture.hush*=.14
    s.picture.shaft=.048*contact
    s.picture.blur=0
  }
  tick.dispose=()=>paths.giveBack(key)
  return tick
}

export default function show(s){
  return visit(s,flight,worker,pollen)
}
