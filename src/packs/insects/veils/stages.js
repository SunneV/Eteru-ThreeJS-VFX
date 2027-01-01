import {shelf} from '../../../core/shelf.js'
import {bell,smooth} from '../../../shared/meadow/motion.js'
import {scores} from './scores.js'
import {flight,height,variety} from './motion.js'
import {rig} from './rig.js'
import {body} from './body.js'
import {wings} from './wings.js'
import {support} from './supports.js'
import {swarm} from './swarm.js'
import {eggs} from './eggs.js'

const paths=shelf(9)

function show(s){
  const {record:{form},group,own,power,recipe,hit,duration}=s
  const key=form+'/'+recipe.seed+'/'+power
  const sample=paths.borrow(key,()=>flight(form,own,power)),actor=rig(form,own,sample)
  Object.assign(s.uniforms,actor.uniforms)
  support(s)
  body(s)
  wings(s)
  const action=form==='lacewing'?eggs(s):form==='emperor'?swarm(s,actor):null
  const reach=recipe.spellReach??1
  function tick(t){
    const f=actor.pose(t),kick=bell((t-hit-.082)*7.08)
    const contact=action?.(f)
    if(contact)contact.toArray(s.picture.contact)
    else{
      // The demoiselle unloads the sedge and carries the focus into flight.
      s.picture.contact[0]=f.x*own.direction
      s.picture.contact[1]=f.y+f.plant*(height(form,f.x,f.z,f)-f.y)
      s.picture.contact[2]=f.z
    }
    const open=smooth(.018,.84,t)*(1-smooth(duration-.72,duration-.074,t))
    group.visible=open>.001
    group.scale.setScalar(reach*open)
    s.light.intensity=(.91+kick*1.41)*open
    s.light.position[0]=f.x*own.direction
    s.light.position[1]=f.y-.19
    s.light.position[2]=f.z
    s.light.distance=4
    s.picture.hush*=.14
    s.picture.shaft=.043*kick
    s.picture.blur=0
  }
  tick.dispose=()=>paths.giveBack(key)
  return tick
}

export const stages=Object.fromEntries(scores.map(score=>[score.form,{plan:variety(score),default:show}]))
