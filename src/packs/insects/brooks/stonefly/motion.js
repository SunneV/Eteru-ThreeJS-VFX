import {Vector4} from 'three'
import {bell,clamp,hz,joint,smooth,track} from '../../../../shared/meadow/motion.js'
import {solve} from '../../armature.js'
import {puppet} from '../stage.js'
import {water,cues} from '../scores.js'

const {gather,load,hit,slack,end}=cues.stonefly
const rest={x:-1.87,y:0,z:.217,yaw:0,pitch:0,bank:0,speed:0,wind:0,
  antenna:0,look:0,nod:0,tail:0,heel:0,sail:0,fan:0,flex:0,turn:0,pressure:0,travel:0}

export function gale(t,rate){
  const first=.49*bell((t-gather-.64)*1.676)
  const breeze=smooth(load-.19,hit-.24,t)*(1-smooth(slack-1.11,slack+.71,t))
  const gust=1+.186*bell((t-hit)*7.608)-.197*bell((t-7.64)*4.109)
    +.091*bell((t-7.039)*6.81)+.139*bell((t-8.127)*6.57)
  return .053+first+breeze*gust*(1+.029*Math.sin((t-hit)*8.65*rate))
}

// Wind opens the forewings against a damped hinge. Projected area is
// the throttle. A long gust holds the wings up without an active beat.
export function motion(p,power=1){
  const mass=.609+.391*power*p.load
  const head=joint(),tail=joint(),trunk=joint(),bank=joint(),pitch=joint()
  const sail=joint(),fan=joint(),flex=joint(),antenna=joint(),yaw=joint()
  const strength=p.span*p.span
  return track(end,rest,(t,f)=>{
    const breeze=gale(t,p.rhythm),old=f.sail
    const lift=smooth(.12,.79,breeze)
    f.wind=breeze
    f.travel+=breeze/hz
    f.sail=clamp(sail.step(lift,98,17.4,mass),0,1.016)
    f.fan=clamp(fan.step(f.sail,142,18,mass),0,1.016)
    const rate=(f.sail-old)*hz
    const projected=Math.sin(1.34*f.sail)
    const force=breeze*breeze*projected*strength
    f.pressure=force
    // The gust loads the membrane after the socket has risen. On the
    // return the hinge leads, with the unsupported tip going slack last.
    const flutter=Math.sin(f.travel*9.671+p.pattern)*force
    f.flex=flex.step(.179*force-.059*rate+.039*flutter,258,14,mass)
    const prior=f.yaw
    const steer=-.553*bell((t-3.628)*.826)+.382*bell((t-7.38)*1.106)-.42*bell((t-8.97)*1.69)
    f.yaw=yaw.step(steer*p.path+.047*Math.sin(t*4.74*p.rhythm),68,12,mass)
    f.turn=(f.yaw-prior)*hz
    // A little hull drag even with the two pairs furled.
    const thrust=.377*breeze+1.482*force
    const drag=(1.34+.311*f.speed+.92*(1-f.fan))*f.speed
    f.speed+=(thrust-drag)/(hz*mass)
    f.x+=f.speed*Math.cos(f.yaw)/hz
    f.z+=f.speed*Math.sin(f.yaw)/hz
    const drift=Math.sin(t*4.947*p.rhythm+p.pattern)
    f.pitch=pitch.step(-.122*force+.019*rate+.018*drift,278,16,mass)
    f.bank=bank.step(.146*f.turn-.098*f.yaw*force+.019*drift+.024*flutter,238,16,mass)
    f.heel=trunk.step(-.047*force-.023*rate+.014*drift,264,16,mass)
    f.y=water+(.403+f.heel)*p.size
    f.nod=head.step(-.061*drift-.661*f.pitch,227,16)
    f.antenna=antenna.step(.096*drift+.126*force-.067*rate+.059*flutter,136,9,mass)
    f.look=.193*f.turn+.081*Math.sin(t*3.823)+.296*bell((t-1.69)*5.23)
    f.tail=tail.step(-.789*f.pitch-.143*force+.029*drift,177,13,mass)
  })
}

const sockets=[
  {x:.254,y:-.069,z:.113,foot:.502,width:.495,thigh:.364,shin:.395},
  {x:.029,y:-.054,z:.141,foot:-.079,width:.748,thigh:.409,shin:.476},
  {x:-.192,y:-.067,z:.139,foot:-.819,width:.634,thigh:.512,shin:.581}
]

function skate(p,power){
  const load=(.61+.39*p.load*power)/p.size
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,s=i%2?1:-1,k=i*5
    const hip=bones[k],knee=bones[k+1],heel=bones[k+2],pad=bones[k+3],toe=bones[k+4]
    const {x,y,z,foot,width,thigh,shin}=sockets[row]
    hip.set(x,y,s*z)
    const brace=f.pressure*(1-row)*.026,spread=.094*f.fan
    const u=foot+.038*Math.cos(f.time*4.1+s+row)-.077*f.speed+.059*s*f.turn
    const v=s*((width+spread)*p.span+.047*s*f.turn)
    const a=Math.cos(f.yaw),b=Math.sin(f.yaw)
    const pressure=clamp(.047+brace-.101*s*f.bank+.004*row,.019,.113)*load
    heel.set(a*u-b*v,(water-f.y)/p.size+.074-pressure,b*u+a*v).applyMatrix3(back)
    bend.set(.91-1.03*row,.854,.413*s)
    solve(hip,knee,heel,bend,axis,thigh*p.span,shin*p.span)
    const direction=(1-row)*1.03-.42*f.speed-s*f.yaw+.098*f.turn*s
    axis.set(Math.sin(direction),0,s*Math.cos(direction)).applyMatrix3(back)
    bend.set(0,1,0).applyMatrix3(back)
    pad.copy(heel).addScaledVector(axis,.143).addScaledVector(bend,-.072)
    toe.copy(pad).addScaledVector(axis,.095).addScaledVector(bend,-.002)
  }
}

export function rig(p,sample,power=1){
  const wind=new Vector4(),flow=new Vector4()
  const actor=puppet(p,sample,skate(p,power),(skin,f,contact)=>{
    skin.joints.set(f.look,f.nod,f.antenna,f.turn)
    skin.tools.set(f.tail,f.bank,f.wind,f.travel)
    wind.set(f.sail,f.fan,f.flex,f.pressure)
    flow.set(f.wind,f.speed,0,f.yaw)
    contact.y=water
  })
  actor.uniforms.uFlow={value:flow}
  actor.uniforms.uSail={value:wind}
  return actor
}
