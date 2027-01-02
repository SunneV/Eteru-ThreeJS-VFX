import {Vector4} from 'three'
import {smooth,bell,mix} from '../../../shared/meadow/motion.js'
import {cues} from './scores.js'

// Angles are in radians about a stationary socket. The first pair drives
// the stroke clock. The second can lead almost half a cycle in a hover.
const beats={
  emperor:{front:-.194,gap:.478,rise:.19,amplitude:.595,roll:.768,arch:.081},
  demoiselle:{front:-.207,gap:.671,rise:.294,amplitude:.694,roll:.71,arch:.071},
  lacewing:{front:-.113,gap:.729,rise:.35,amplitude:.518,roll:.602,arch:.077}
}

// The shoulder slows before the film can cross the back. A hard clamp
// would hold the wing motionless for several frames at the reversal.
function limit(angle){
  if(angle>.804)return .804+.369*Math.tanh((angle-.804)/.369)
  if(angle<-.285)return -.285-.274*Math.tanh((-angle-.285)/.274)
  return angle
}

export function hinges(form,plan){
  const axes=Array.from({length:4},()=>new Vector4())
  const bends=Array.from({length:4},()=>new Vector4())
  const {front,gap,rise,amplitude,roll,arch}=beats[form]
  const {land,lift,bed}=cues[form]
  const lace=form==='lacewing',emperor=form==='emperor'
  const gain=plan.span*plan.span
  function pose(f){
    const t=f.time
    const brace=Math.max(f.plant,smooth(lift-.15,lift,t)*(1-smooth(lift+.323,lift+.593,t)))
    const launch=bell((t-lift-.071)*3.58),brake=bell((t-land+.167)*4.12)
    const power=1+.097*launch+.085*brake+.072*f.basket
    // Raise the forewings just enough to expose the silk as it sets.
    const canopy=lace?f.probe*f.draw:0
    const low=1-smooth(.97,2.4,f.y-bed)
    for(let i=0;i<4;i++){
      const side=i%2?1:-1,hind=i>>1
      const fold=hind?f.offset:f.fold
      const bank=side*f.bank
      const phase=f.phase+hind*f.beat+.211*bank
      const a=phase-.157*Math.cos(phase),stroke=Math.sin(a),slope=Math.cos(a)
      const liftForce=f.drive*power*(1-.113*bank)
      const wind=.013*Math.sin(5.123*t+plan.pattern+.37*side+hind)
      const prime=front+gap*hind
      // The leading edge changes pitch first. Washout, then elastic
      // recoil, travel outwards as the spar changes direction.
      const sweep=prime+f.drive*(.044*slope+.017*Math.sin(2*a))-.061*brake
      // In the standing display the larger rear blades follow the
      // forewings into an open fan and rebound a fraction later.
      const fan=f.fan>0?f.fan*bell((t-4.913-.099*hind)*10.13):0
      const dihedral=emperor?.082-.09*hind+.119*bell((t-4.314-.143*hind)*8.71):
        .255-.073*hind-.106*f.fan+.221*fan
      const powered=mix(dihedral,rise-.069*hind,f.drive)+wind+
        amplitude*liftForce*stroke+bank*(.463+.215*low)*f.drive+brace*f.drive*(lace?.298:.138)*(1-.68*stroke)
      const elevation=limit(powered)-(lace?.086*hind*smooth(.733,1.123,powered):0)
      const split=emperor?0:(hind-.5)*(lace?.372:.443)*smooth(.464,1.14,Math.abs(elevation))
      const sweepUp=(lace?0:.062)*low*f.drive*(1-stroke)
      const angle=.068+roll*(.93*slope-.196*stroke)*liftForce+fan*(.226-.382*hind)
      const pitch=lace?2.482-.073*hind:1.55+.035*hind
      const furl=lace?1.462+.045*hind:1.477+.09*hind
      const tent=lace?.054-.021*hind+.093*f.probe+canopy*(.101-.052*hind):.332-.042*hind
      // Raise the tent before rotating it outward above the egg stalks.
      const unfold=lace?Math.sin(Math.PI*fold)*(.365-.082*hind):0
      const flare=f.fan*(hind-.5)*.212
      axes[i].set(mix(sweep+split+flare,furl,fold),mix(elevation+sweepUp,tent+.37*wind,fold)+unfold,
        mix(angle,pitch,fold),mix(arch+.033*stroke*f.drive,lace?.049:.022,fold))
      const recovery=amplitude*liftForce*(Math.sin(a+f.flex)-stroke)*.79
      const spring=(1+.107*hind)*gain
      const trail=f.recoil*spring*(1-.91*fold)
      bends[i].set(.043*stroke*f.drive-.021*trail,
        spring*recovery+.39*wind*(1-fold)-.017*trail-.067*fan,
        spring*liftForce*(.364*stroke-.088*slope)-.045*trail,fold)
    }
  }
  return {pose,uniforms:{uAxis:{value:axes},uBend:{value:bends}}}
}
