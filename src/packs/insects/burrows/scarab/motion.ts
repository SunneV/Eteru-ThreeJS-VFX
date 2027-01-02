import {bell,joint,track,smooth,mix,hz} from '../../../../shared/meadow/motion.js'
import {variation} from '../work.js'
import {scarab,bed,sink,summit,descent,end} from './score.js'

export const plan=variation(scarab,r=>({
  radius:r.range(1.017,1.103),pace:r.range(.393,.443),steps:r.int(8,11),
  clockwise:r.sign(),pause:r.range(-.087,.093),crest:r.range(.91,1.109)
}))
export const start=p=>5*p.pace*p.path-.687
export const sand=(x,z,f)=>{
  const cuts=smooth(f.bx-.369,f.bx+.106,x)*(1-smooth(f.origin,f.origin+.373,x))
  const furrow=.063*cuts*bell(1.739*z)
  const dent=f.sink*bell(1.82*(x+.687))*bell(1.683*z)
  return bed-furrow-dent
}

const rest={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,scale:1,walk:0,grip:0,
  origin:0,bx:0,by:0,turn:0,spin:0,sink:0,climb:0,look:0,feel:0}
function roll(p,mass){
  const pocket=joint(),settle=joint(),shock=joint(),brace=joint()
  return (t,f)=>{
    if(Math.round(t*hz)===Math.round(sink*hz)){
      pocket.kick(2.156*mass)
      settle.kick(-1.928*mass)
      shock.kick(-2.436*mass)
      brace.kick(-1.72*mass)
    }
    const heave=bell((t-11.506)*7.19)
    const advance=smooth(.446,sink,t)
    const leave=smooth(11.45,13.63,t)
    f.walk=5*advance+4*leave
    // The tarsus sets first. While the fore tibia anchors, the beetle
    // closes the gap to the ball and rolls it into the next purchase.
    const phase=2*Math.PI*f.walk
    const thrust=.114*Math.sin(phase)*mass
    const strut=(1-Math.cos(phase))*.5
    f.press=brace.step(.103*strut+.132*heave+.104*bell((t-sink+.131)*9.26),438,19,mass)
    f.origin=start(p)
    f.bx=f.origin-p.pace*p.path*(f.walk-thrust)
    f.spin=(f.origin-f.bx)/p.radius
    f.sink=Math.max(0,pocket.step(.185*mass*smooth(sink-.153,sink+.117,t),225,17,mass))
    f.by=sand(f.bx,0,f)+p.radius
    f.grip=settle.step(.298*thrust-.094*heave-.042*strut,286,13.487,mass)
    f.bank=shock.step(.134*Math.sin(phase)+.031*Math.sin(7.16*t),218,13,mass)
  }
}

export function motion(p,power){
  const mass=.529+.433*power*p.load*p.radius
  const push=roll(p,mass),neck=joint(),feet=joint(),bearing=joint()
  let heading=0
  return track(end,rest,(t,f)=>{
    push(t,f)
    const climb=smooth(4.704,summit,t)*(1-smooth(descent,11.347,t))
    const turn=.32*smooth(6.931,7.46+p.pause,t)+.397*smooth(7.61+p.pause,8.314,t)+.283*smooth(8.513,9.183,t)
    const top=smooth(.23,.94,climb),grip=smooth(0,.387,climb)
    f.climb=6*climb
    f.turn=p.steps*turn
    const swing=Math.sin(6.283185*(f.climb+f.turn))
    const yoke=feet.step(swing*.029,429,22,mass)
    const angle=Math.PI*.5*climb
    const h=p.radius+.397*p.size+f.grip+yoke
    const dx=p.radius+(.681-f.press+.024*Math.sin(t*7.37*p.rhythm))*p.size
    f.x=f.bx+mix(dx,h*Math.cos(angle),grip)
    const riding=bed+.969*p.size+f.grip-.079*f.sink+.039*Math.sin(f.walk*6.283185)
    f.y=mix(riding,f.by+h*Math.sin(angle),grip)
    f.z=.043*Math.sin(6.283185*f.walk)+.033*swing
    f.scale=p.size
    f.yaw=turn*6.283185*p.clockwise+.027*swing
    f.pitch=mix(-.924+f.grip+.52*f.press-.036*Math.cos(t*9.471*p.rhythm),angle-Math.PI*.5,grip)+.044*swing
    f.bank+=.073*swing
    const pause=bell((t-7.54-p.pause)*13)+bell((t-8.422)*12)+bell((t-9.218)*8.71)
    const turnSpeed=(turn-heading)*hz*p.clockwise
    heading=turn
    f.bank+=bearing.step(.109*turnSpeed,223,13,mass)
    f.look=neck.step(.073*Math.sin(t*4.48)+.238*pause+.195*(1-top)-.67*f.press,312,19,mass)
    f.feel=.523+.319*Math.sin(t*8.179*p.rhythm+p.pattern)+.43*pause
  })
}
