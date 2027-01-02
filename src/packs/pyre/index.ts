import {pyreHold} from '../../engine/events/flames.js'
import {pyreCatalog} from './catalog.js'
import {mythos} from '../../shared/mythos.js'

export function pyre(group,r){
  if(!r.score)r={...r,score:pyreCatalog()[r.variant||0].score}
  const pause=pyreHold(r.variant)
  const tick=mythos(group,r,{culture:1,hold:pause})
  if(!pause)return tick
  const [stop,hold]=pause
  return (time,wx,wz)=>{
    const x=time/r.duration
    const frozen=x>stop&&x<stop+hold
    const t=x<stop?x:frozen?stop:stop+(x-stop-hold)*(1-stop)/(1-stop-hold)
    const drift=frozen?1-.97*Math.sin(Math.PI*(x-stop)/hold):1
    tick(t*r.duration,(wx||0)*drift,(wz||0)*drift)
  }
}
