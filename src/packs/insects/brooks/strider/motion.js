import {Vector4} from 'three'
import {bell,clamp,hz,joint,smooth,track} from '../../../../shared/meadow/motion.js'
import {solve} from '../../armature.js'
import {puppet} from '../stage.js'
import {cues,water} from '../scores.js'

const {gather,hit,brake,end}=cues.strider
export const strokes=[[gather,.62],[3.29,.418],[hit,1]]
const rest={x:-1.93,y:0,z:.18,pitch:0,yaw:0,bank:0,speed:0,turn:0,
  row:0,press:0,lift:0,brake:0,look:0,nod:0,tail:0,feel:0,thrust:0}

// A fast loaded sweep, an unloaded return and a slow drift. The two
// steering feet open across the direction of travel to increase drag.
function stroke(t,p,f){
  f.row=f.press=f.lift=f.thrust=0
  for(const [at,power] of strokes){
    const u=(t-at)*p.rhythm
    const draw=smooth(-.79,-.205,u)
    const drive=smooth(-.213,.199,u),recover=smooth(.241,.931,u)
    f.row+=power*(.81*draw-1.602*drive+.792*recover)
    f.press+=power*smooth(-.38,-.114,u)*(1-smooth(.11,.246,u))
    f.lift+=power*(.51*bell((u+.48)*6.32)+bell((u-.508)*6.15))
    // The tarsus has to load the meniscus before the body can accelerate.
    f.thrust+=power*bell(10.21*(u-.019))*p.rhythm
  }
  f.brake=smooth(brake-.352,brake+.186,t)*(1-smooth(9.03,9.96,t))
}

export function motion(p,power=1){
  const mass=.63+.37*power*p.load,heave=joint(),pitch=joint(),bank=joint()
  const rudder=joint(),tail=joint(),neck=joint(),yaw=joint(),feel=joint()
  const turn=(.79+.18*p.layout)*p.path
  return track(end,rest,(t,f)=>{
    stroke(t,p,f)
    const sway=Math.sin(t*5.79*p.rhythm+p.pattern)
    const aim=-.49*bell((t-2.37)*1.31)+.429*bell((t-6.24)*.748)-.478*bell((t-9.17)*1.4)
    const old=f.yaw
    f.yaw=yaw.step(aim*turn+.05*sway,97,14,mass)
    f.turn=rudder.step((f.yaw-old)*hz,132,15,mass)
    const force=9.43*f.thrust
    const drag=(.837+.119*f.speed+3.74*f.brake)*f.speed
    f.speed+=(force-drag)/(hz*mass)
    f.x+=(f.speed*Math.cos(f.yaw)+.032*sway)/hz
    f.z+=(f.speed*Math.sin(f.yaw)+.036*Math.sin(t*3.47))/hz
    const pressure=.118*f.press+.058*f.brake-.029*f.lift
    f.y=water+p.size*(.381+heave.step(-pressure*mass+.012*sway,373,17,mass))
    f.pitch=pitch.step(.039+.013*(force-drag)-.094*f.brake-.048*f.press+.024*f.lift,317,15,mass)
    f.bank=bank.step((.146+.027*f.speed)*f.turn-.037*sway,207,14,mass)
    f.tail=tail.step(-.766*f.pitch+.031*sway-.047*f.lift+.034*f.row,102,9,mass)
    f.nod=neck.step(.051*sway-.537*f.pitch-.124*f.press,186,14,mass)
    f.look=.183*Math.sin(t*4.74)+.207*f.turn+.31*bell((t-4.39)*4.81)
    f.feel=feel.step(clamp(.116*sway-.012*force+.116*f.brake,-.24,.19),143,12,mass)
  })
}

const reach=[
  {x:.373,y:-.069,z:.084,femur:.326,tibia:.331,span:.464,pad:.193},
  {x:.023,y:-.041,z:.122,femur:.848,tibia:1.027,span:1.723,pad:.542},
  {x:-.187,y:-.059,z:.105,femur:.942,tibia:1.123,span:1.887,pad:.614}
]

function skate(p,power){
  const load=(.61+.39*p.load*power)/p.size
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,s=i%2?1:-1,k=i*5
    const hip=bones[k],knee=bones[k+1],heel=bones[k+2],pad=bones[k+3],toe=bones[k+4]
    const {x,y,z,span,femur,tibia,pad:foot}=reach[row]
    const drift=.036*Math.sin(f.time*4.52+s+p.pattern)
    let angle=.897+.084*s*f.look+drift,rise=0,pressure=.035-.016*f.press+.022*f.brake
    if(row===1){
      angle=.049+f.row-.094*s*f.turn+.072*f.brake+drift+.024*f.lift*s
      rise=.391*f.lift
      pressure=.044+.081*f.press+.025*f.brake-.024*s*f.bank
    }else if(row===2){
      angle=-1.228+.492*f.brake+.166*s*f.turn+drift
      pressure=.049+.043*f.brake-.039*s*f.bank
    }
    const length=span*p.span,dx=Math.sin(angle),dz=s*Math.cos(angle)
    const height=rise-pressure*load
    hip.set(x,y,z*s)
    // Heading is applied here. Bank and pitch are cancelled with the
    // inverse attitude to keep the waterline fixed under every tarsus.
    const u=dx*length+x,v=dz*length+s*z
    const a=Math.cos(f.yaw),b=Math.sin(f.yaw)
    heel.set(a*u-b*v,(water-f.y)/p.size+height+.021,b*u+a*v).applyMatrix3(back)
    bend.set(row===0?.73:.45,.976,.149*s)
    solve(hip,knee,heel,bend,axis,femur*p.span,tibia*p.span)
    const rake=angle+(row===1?.108*f.row:-.15)
    axis.set(Math.sin(rake-f.yaw*s),0,s*Math.cos(rake-f.yaw*s)).applyMatrix3(back)
    bend.set(0,1,0).applyMatrix3(back)
    pad.copy(heel).addScaledVector(axis,foot*.726).addScaledVector(bend,-.021)
    toe.copy(pad).addScaledVector(axis,foot*.274).addScaledVector(bend,.006)
  }
}

export function rig(p,sample,power=1){
  const flow=new Vector4()
  const actor=puppet(p,sample,skate(p,power),(skin,f,contact)=>{
    skin.joints.set(f.look,f.nod,f.feel,f.turn)
    skin.tools.set(f.tail,f.bank,f.brake,f.press)
    flow.set(f.thrust+.227*f.speed,f.speed,f.brake,f.yaw)
    const pads=skin.uniforms.uPads.value
    contact.lerp(pads[2],.5).lerp(pads[3],1/3)
    contact.y=water
  })
  actor.uniforms.uFlow={value:flow}
  return actor
}
