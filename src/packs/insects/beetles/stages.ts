import {shelf} from '../../../core/shelf.js'
import {leaf} from '../../../shared/meadow/blade/leaf.js'
import {bell,smooth} from '../../../shared/meadow/motion.js'
import {bed} from '../../../shared/meadow/level.js'
import {scores} from './scores.js'
import {planFor,profiles} from './profiles.js'
import {flight} from './motion.js'
import {rig} from './rig.js'
import {body} from './body.js'
import {elytra} from './elytra.js'
import {wings} from './wings.js'
import {glowAtDusk} from './glow.js'
import {onBlade} from './shade.js'
import {petals} from './petals.js'
import {oak} from './oak.js'
import {chip} from './chip.js'

const paths=shelf(8)
const breeds={rosechafer:0,stagbeetle:1,rhinoceros:2,firefly:3}

function show(s){
  const {form}=s.record
  const key=form+'/'+s.recipe.seed+'/'+s.power
  const sample=paths.borrow(key,()=>flight(form,s.own,s.power)),pose=rig(s,sample)
  const night=form==='firefly'
  s.uniforms.uBreed={value:breeds[form]}
  if(night)glowAtDusk(s)
  if(profiles[form].wood)oak(s)
  else leaf(s,onBlade)
  if(form==='rosechafer')petals(s,sample)
  const lever=form==='rhinoceros'?chip(s,sample):null
  body(s)
  elytra(s)
  wings(s)
  const reach=s.recipe.spellReach??1
  function tick(t){
    const f=pose(t),release=bell((t-s.hit-.133)*7.31)
    lever?.(t,f)
    const arrive=smooth(.03,.894,t),scale=arrive*f.reach
    s.group.visible=scale>.001
    s.group.scale.setScalar(reach*arrive*(profiles[form].wood?f.reach:1))
    s.group.rotation.z=(1-arrive)*s.own.direction*-.421
    s.light.intensity=(night?.167+6.21*f.flash:.798+release*1.581)*scale
    if(night){
      const lamp=s.uniforms.uLamp.value
      lamp.toArray(s.light.position)
      lamp.toArray(s.picture.contact)
    }else s.light.position[1]=bed+f.stem+.18
    s.light.distance=night?2.917:4
    s.picture.hush*=.14
    s.picture.shaft=night?.037*f.flash:.042*release
    s.picture.blur=0
  }
  tick.dispose=()=>paths.giveBack(key)
  return tick
}

export const stages=Object.fromEntries(scores.map(s=>[s.form,{plan:planFor(s),default:show}]))
