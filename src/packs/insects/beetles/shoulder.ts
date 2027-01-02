import {Matrix3,Vector3} from 'three'
import {smooth} from '../../../shared/meadow/motion.js'

// Distinct rigid covers attach to the mesothorax. A coupled turn of the
// long axis and the costal edge unfolds each cover about its own socket.
// The flight stroke of these forewings is small compared to the hindwings.
const angles={
  stagbeetle:[1.733,.801,.813,.073],
  rhinoceros:[1.918,.687,.876,.059],
  firefly:[1.636,.602,.736,.112]
}
export const seatArc=.741
export const baseX=.143
export function socket({rise,half},width){
  const arc=seatArc*1.623
  return new Vector3(baseX,.051+.886*rise*Math.cos(arc),width*(.004+.886*half*Math.sin(arc)))
}

function turn(out,a,b,c){
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c)
  return out.set(
    ca*cb, ca*sb*cc+sa*sc, sa*cc-ca*sb*sc,
    -sb, cb*cc, -cb*sc,
    -sa*cb, ca*sc-sa*sb*cc, ca*cc+sa*sb*sc)
}

export function shoulders(form,profile,own,uniforms){
  const rot=[new Matrix3(),new Matrix3()]
  const mount=socket(profile,own.width)
  uniforms.uSutures={value:rot}
  uniforms.uSocket={value:mount}
  const slot={value:0}
  uniforms.uSlot=slot
  if(form==='rosechafer')return f=>{
    slot.value=.147*f.slot*(1+.048*f.drive*Math.sin(f.phase))
  }
  const [spread,elevation,roll,pulse]=angles[form]
  return f=>{
    for(let i=0;i<2;i++){
      const side=i?1:-1,lift=i?f.right:f.left
      const trail=.231+.147*profile.mass
      const beat=pulse*(f.drive+f.prime)*Math.sin(f.phase-trail+side*.063)
      const swing=lift*(.42+.58*smooth(.0,.899,lift))
      const unlock=smooth(.0,.317,lift)
      const scoop=(.151+.041*profile.mass)*Math.sin(Math.PI*lift)
      turn(rot[i],spread*swing+lift*(.059*f.bank*side+.31*beat),
        lift*(elevation+beat)+scoop,roll*(.34*unlock+.66*lift))
    }
  }
}
