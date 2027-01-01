import {track,joint,bell,clamp,smooth,route,mix,hz} from '../../../shared/meadow/motion.js'
import {bed,end,lift,unlock,spread,land} from './score.js'

export const walkLength=1.13
const stop=5.38
export const leafHeight=(x,z,sag)=>bed-.074*x+.019*x*x+.134*z*z+.047*z+sag*(1+.274*x)

function circuit(p){
  const k=p.path,side=.14*(p.layout-1)
  return route([
    [0,-2.16,2.15,-13,1.12],[.36,-1.8,2.44,-9.6,1.12],
    [.86,-.52,1.32,-1.19,.783],[1.17,-.178,.58,-.177,.261],
    [land,0,0,0,.06],[lift,0,0,0,.06],
    [8.21,.138,1.08,.241,.88],[8.50,.73*k,1.62,.45,1.13],
    [8.87,1.045*k,1.37,.96,2.03],[9.38,-.12,1.14,1.12,3.21],
    [9.85,-1.02*k,1.34,.63,4.08],[10.34,-1.13*k,1.86+side,-.41,5.27],
    [10.94,-.38,1.22,-.12,6.51],[11.29,.47,1.21,.23,6.42],
    [11.65,1.18,1.59,.05,5.81],[12.35,3.51,2.54,-8.32,4.86],
    [end,5.63,3.8,-18,4.87]
  ])
}

function hinges(p,mass){
  const left=joint(.91),right=joint(.91),crease=joint(1),tip=joint(1),stroke=joint(),web=joint()
  return (t,f,vy)=>{
    const lock=bell((t-unlock+.036)*17)
    const open=delay=>1-smooth(2.49-delay,2.93-delay,t)+smooth(unlock+delay,unlock+.415+delay,t)
    const kick=bell((t-lift+.13)*8.71)
    const liftCase=delay=>open(delay)*(1-.105*kick-.131*smooth(lift+.1,lift+.73,t))-.017*lock
    const damping=t<3.51?21:12
    // The lip rests against the abdomen. A spring cannot carry the
    // cover through that stop and into the stored membrane.
    f.left=Math.max(0,left.step(liftCase(-p.later*.5),249,damping,mass))
    f.right=Math.max(0,right.step(liftCase(p.later*.5),253,damping,mass))
    f.sweep=1-smooth(1.98,2.539,t)+smooth(spread-.23,spread+.449,t)
    f.inner=crease.step(1-smooth(2.047,2.396,t)+smooth(spread-.039,spread+.34,t),474,23,.9*p.span)
    f.outer=tip.step(1-smooth(1.752,2.19,t)+smooth(spread+.17,spread+.615,t),389,16,1.08*p.span)
    f.drive=1-smooth(land-.15,land+.296,t)+smooth(7.01,lift-.038,t)
    const hzBeat=p.rhythm*(5.72+.73*mass+.34*clamp(vy,0,2)+.55*kick)
    f.phase+=Math.PI*2*mix(.97,hzBeat,f.drive)/hz
    const front=stroke.step(f.phase,24500,181)
    f.lag=web.step(front,13500,111,p.span*p.span)-front
  }
}

const rest={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,scale:0,walk:0,stem:0,curl:0,bob:0,plant:0,
  feel:0,jaw:0,lag:0,phase:0,drive:0,sweep:0,inner:0,outer:0,left:0,right:0,leg:0,sway:0,reach:0}

export function flight(p,power){
  const mass=.78+.38*p.load*power,travel=circuit(p),guide=[0,0,0,0]
  const hinge=hinges(p,mass),stem=joint(),leafTip=joint(),chest=joint(),leg=joint()
  const head=joint(),neck=joint(),yaw=joint(1.12),roll=joint(),pitch=joint(),swing=joint()
  let prevY=bed+2.15,lastYaw=1.12,lastX=-walkLength-2.16,vx=0
  const sample=track(end,rest,(t,f)=>{
    const age=t-lift,dip=bell((age+.19)*9),brake=bell((t-stop)*8)
    f.plant=smooth(land-.241,land,t)*(1-smooth(lift,lift+.227,t))
    f.walk=p.steps*smooth(3.13,stop,t)
    const step=f.walk*2*Math.PI,weight=smooth(land-.034,land+.127,t)*(1-smooth(lift-.048,lift+.074,t))
    const crossing=smooth(.0,.21,f.walk)*(1-smooth(p.steps-.21,p.steps,f.walk))
    const lean=crossing*Math.sin(step+.38)
    const pressure=weight*(1+.27*brake+.65*dip+.47*bell(age*28)+.15*Math.sin(2*step)*bell(t-4.4))
    if(Math.round(t*hz)===Math.ceil(land*hz)){
      stem.kick(-1.35*mass)
      chest.kick(-1.89*mass)
    }
    f.stem=stem.step(-.168*mass*pressure,149,5.83,1+.079*mass)
    f.curl=leafTip.step(f.stem,142,8.52)-f.stem
    f.bob=chest.step(-.11*dip-.052*brake-.04*bell((t-unlock)*10),490,21,mass)
    const lag=.249*(mass-.85)*smooth(0,.41,age)*(1-smooth(3.35,4.76,age))
    travel(t-lag,guide)
    const air=1-f.plant,hum=(t-2.8)*7.9*p.rhythm+p.pattern
    f.reach=1-smooth(end-1.39,end-.11,t)
    f.scale=p.size*smooth(.389,1.008,t)*(1-smooth(11.92,end-.15,t))
    f.x=guide[0]+walkLength*(f.walk/p.steps-1)+air*.037*Math.sin(hum)
    f.z=guide[2]+.051*lean+.032*air*Math.cos(hum)
    const height=leafHeight(f.x,f.z,f.stem)*f.plant+bed*air
    f.y=height+.43*f.scale+guide[1]+f.bob-.032*crossing*Math.cos(2*step-.53)+air*.055*Math.sin(hum*.86)
    f.yaw=yaw.step(guide[3]+.069*lean,384,24*mass,1.27*mass)
    const speed=(f.x-lastX)*hz,vy=(f.y-prevY)*hz,spin=(f.yaw-lastYaw)*hz
    const ax=clamp((speed-vx)*hz,-17,17)
    f.bank=roll.step(.097*crossing*Math.sin(step+1.04)+.113*spin*air,196+162*crossing,(16+6*crossing)*mass,mass)
    f.pitch=pitch.step(-.12*f.plant-.163*dip+.16*air+.256*bell((age-.113)*6)-.009*ax,221,17,mass)
    f.feel=head.step(-.1*vy+.047*ax+.143*Math.cos(hum),237,12)
    f.jaw=neck.step(.105*Math.sin(step-.43)*crossing-.09*brake-.1*bell((t-unlock)*6)+.026*vy,245,21)
    f.leg=leg.step(clamp(.1*vy+.01*ax,-.38,.36),186,13,mass)
    f.sway=swing.step(-.127*spin,121,13,mass)
    hinge(t,f,vy)
    lastX=f.x;prevY=f.y;lastYaw=f.yaw;vx=speed
  })
  const zero=Math.PI-sample(lift+.05,{}).phase%(2*Math.PI)
  return (t,out)=>{
    sample(t,out)
    out.phase+=zero*smooth(unlock,spread,t)
    return out
  }
}
