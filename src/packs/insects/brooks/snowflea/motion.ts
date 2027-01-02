import {Vector3,Vector4} from 'three'
import {bell,hz,joint,smooth,track} from '../../../../shared/meadow/motion.js'
import {solve} from '../../armature.js'
import {puppet} from '../stage.js'
import {cues} from '../scores.js'
import {height,travel} from './path.js'

const {leap,hit,hop,settle,end}=cues.snowflea
const rest={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,look:0,nod:0,tail:0,feel:0,bob:0,thump:0,
  swing:0,tuck:0,gather:0,release:0,landing:0,rise:0}
export function motion(p,power=1){
  const mass=.669+.331*p.load*power,path=travel(p,power)
  const trunk=joint(),head=joint(),pitch=joint(),bank=joint(),tail=joint(),feel=joint()
  const main=Math.ceil(hit*hz),second=Math.ceil(settle*hz)
  const lift=Math.ceil(leap*hz),skip=Math.ceil(hop*hz)
  const crush=(t,at)=>smooth(0,.067,t-at)*bell((t-at-.076)*8.74)
  const sample=track(end,rest,(t,f)=>{
    path.phase(t,f)
    const step=Math.sin(f.walk*4*Math.PI)
    const breath=Math.sin(t*5.247*p.rhythm+p.pattern)
    const i=Math.round(t*hz)
    if(i===lift||i===skip){
      const thrust=(i===lift?1:.64)/mass
      tail.kick(-1.78*thrust)
      feel.kick(-3.11*thrust)
      bank.kick(.54*thrust)
    }
    if(i===main||i===second){
      const strength=mass*(i===main?1:.64)
      pitch.kick(-3.244*strength)
      bank.kick(-1.083*strength)
      tail.kick(1.48*strength)
      feel.kick(-3.643*strength)
    }
    const sway=.036*step+.021*breath
    f.bob=trunk.step(sway,288,15,mass)*(1-f.still)
    const trim=f.tuck*path.arc(t)
    f.yaw=.058*f.swing+.039*breath+.088*f.tuck+.143*trim
    f.bank=bank.step(.081*f.swing+.024*breath+.096*f.tuck+.176*trim,278,15,mass)
    const up=.374*f.release+.168*f.gather-.119*f.landing
    f.pitch=pitch.step(.093+up+.064*step+.197*f.tuck+.434*trim,234,17,mass)
    f.tail=tail.step(-.82*f.pitch-.127*f.release+.046*breath,134,11,mass)
    f.feel=feel.step(.076*breath-.124*f.gather-.26*f.release-.32*trim+.23*f.landing,178,11,mass)
    f.look=.193*breath+.18*f.swing+.316*bell((t-3.74)*5.1)
    f.nod=head.step(-.46*f.pitch+.121*step-.186*bell((t-3.68)*5.1),213,15)
    f.thump=crush(t,hit)+.633*crush(t,settle)
    f.y=f.floor+(.763+f.bob+f.bend)*p.size+f.rise
  })
  return {sample,path}
}

const limbs=[
  {x:.238,y:-.069,z:.117,thigh:.514,shin:.562,foot:.206,claw:.136},
  {x:.035,y:-.061,z:.14,thigh:.711,shin:.746,foot:.267,claw:.169},
  {x:-.176,y:-.037,z:.126,thigh:.972,shin:1.021,foot:.347,claw:.213}
]

function grip(p,path){
  const anchor=new Vector3()
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,s=i%2?1:-1,k=i*5
    const hip=bones[k],knee=bones[k+1],heel=bones[k+2],pad=bones[k+3],toe=bones[k+4]
    const {x,y,z,thigh,shin,foot,claw}=limbs[row]
    hip.set(x,y,s*z)
    path.toe(anchor,f.time,row,s)
    toe.set(anchor.x-f.x,anchor.y-f.y,anchor.z-f.z).applyMatrix3(back).multiplyScalar(1/p.size)
    const extend=smooth((thigh+shin)*p.span-.046,(thigh+shin)*p.span+.172,hip.distanceTo(toe))
    const yaw=.73*(1-row)-.261*f.tuck
    bend.set(-Math.sin(yaw),.896+.451*f.gather,-s*Math.cos(yaw)).normalize().applyMatrix3(back)
    axis.subVectors(hip,toe).normalize()
    const l=foot+claw
    heel.copy(bend).lerp(axis,extend).setLength(l*(.826+.162*extend)).add(toe)
    axis.subVectors(heel,hip).normalize()
    const forward=.519-.302*row+.68*f.gather-.551*f.release
    bend.set(forward*axis.z*s+.279,.764,-forward*axis.x*s+.277*s)
    solve(hip,knee,heel,bend,axis,thigh*p.span,shin*p.span)
    bend.set(.361*(1-row)+.153,-.43,-s*.294).applyMatrix3(back)
    solve(heel,pad,toe,bend,axis,foot,claw)
  }
}

export function rig(p,{sample,path}){
  const spring=new Vector4()
  const actor=puppet(p,sample,grip(p,path),(skin,f,contact)=>{
    skin.joints.set(f.look,f.nod,f.feel,f.swing)
    skin.tools.set(f.tail,f.bank,f.thump,f.release)
    spring.set(f.gather,f.release,f.landing,f.tuck)
    contact.y=height(f.x,f.z)
  })
  actor.uniforms.uSpring={value:spring}
  actor.path=path
  return actor
}
