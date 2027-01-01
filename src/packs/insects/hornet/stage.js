import {shelf} from '../../../core/shelf.js'
import {bell,mix,smooth} from '../../../shared/meadow/motion.js'
import {flight} from './motion.js'
import {rig} from './rig.js'
import {body} from './body.js'
import {bristles} from './bristles.js'
import {wings} from './wings.js'
import {reeds} from './reeds.js'
import {pond} from './pond.js'
import {pads} from './pads.js'
import {spray} from './spray.js'
import {water,waterPass} from './score.js'

export {plan} from './score.js'
const paths=shelf(6)

export default function show(s,study){
  const key=s.record.form+'/'+s.recipe.seed+'/'+s.power
  const path=paths.borrow(key,()=>flight(s.own,s.power,study)),actor=rig(s.own,path,study)
  Object.assign(s.uniforms,actor.uniforms)
  body(s,study)
  bristles(s,study)
  wings(s,study)
  reeds(s,study?.bank)
  pads(s,study?.bank)
  const pass=study?.pass??waterPass
  const wakes=pond(s,actor,pass,study?.bank)
  const splash=spray(s,actor,pass)
  const near=pass(1),far=pass(-1),skim=near.start,release=far.end
  const from=Math.min(near.end,far.start),to=Math.max(near.end,far.start)
  const trace=s.uniforms.uTrace.value,first=trace[0],last=trace.at(-1),feet=s.uniforms.uSkates.value
  function tick(t){
    const f=actor.pose(t),kick=bell((t-skim-.052)*8.71)+.771*bell((t-release-.079)*8)
    const sheet=actor.uniforms.uPond.value
    s.group.visible=sheet.x>.0001
    wakes(t)
    splash(t)
    s.light.intensity=(1.03+kick*1.76)*sheet.x
    // Follow the planted foot. If the taps are separate, cross between their
    // fixed prints instead of pulling the highlight up with the airborne foot.
    const blend=smooth(from,to,t)
    const a=t<skim?first:t>near.end?last:feet
    const b=t<far.start?first:t>release?last:feet
    const x=mix(a.z,b.x,blend),z=mix(a.w,b.y,blend)
    s.picture.contact[0]=x
    s.picture.contact[2]=z
    const held=smooth(skim-.401,skim,t)*(1-smooth(release,release+.225,t))
    s.light.position[0]=mix(f.x*s.own.direction,x,held)
    s.light.position[1]=water+.018
    s.light.position[2]=mix(f.z,z,held)
    s.picture.hush*=.224
    s.picture.shaft=.063*kick
    s.picture.blur=0
  }
  tick.dispose=()=>paths.giveBack(key)
  return tick
}
