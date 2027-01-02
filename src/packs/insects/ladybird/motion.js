import {track,joint,bell,clamp,smooth,route,mix,hz} from '../../../shared/meadow/motion.js'
import {bed,end,lift,unlock,spread,land} from './score.js'

export const walkLength=1.13
const stop=5.38
export const leafHeight=(x,z,sag)=>bed-.074*x+.019*x*x+.134*z*z+.047*z+sag*(1+.274*x)

// Only the blade can catch a foot. Outside its widest section the curved
// height field would grow without bound and drag the claws up on departure.
export function supportAt(x,z,sag){
  const beyond=Math.max(0,Math.abs(z)-1.78),end=Math.max(0,Math.abs(x)-2.59)
  return leafHeight(x,z,sag)-3.47*(beyond*beyond+end*end)
}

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
  const abdomen=joint(),anal=joint(1)
  return (t,f,vy)=>{
    const lock=1-smooth(2.054,2.135,t)+smooth(unlock-.067,unlock,t)
    const open=delay=>1-smooth(1.683-delay,2.047-delay,t)+smooth(unlock+delay,unlock+.399+delay,t)
    const kick=bell((t-lift+.13)*8.71)
    const liftCase=delay=>open(delay)*(1-.06*kick-.065*smooth(lift+.1,lift+.73,t))
    const damping=t<3.51?22:14
    // The lip rests against the abdomen. A spring cannot carry the
    // cover through that stop and into the stored membrane.
    f.left=lock*clamp(left.step(liftCase(-p.later*.5),305,damping,mass),0,1.082)
    f.right=lock*clamp(right.step(liftCase(p.later*.5),308,damping,mass),0,1.082)
    f.sweep=1-smooth(land+.018,1.964,t)+smooth(spread-.217,spread+.475,t)
    f.fan=clamp(anal.step(1-smooth(land-.079,1.834,t)+smooth(spread+.051,spread+.562,t),671,39,p.span))
    // The aligned tips still protrude behind a closed shell. Three abdominal
    // strokes advance the apical fold while the principal fold stays put.
    const feed=smooth(2.135,2.406,t)*.345+smooth(2.429,2.679,t)*.367+smooth(2.711,2.977,t)*.288
    f.feed=feed
    const press=bell((t-2.217)*15)+bell((t-2.507)*15)+.85*bell((t-2.785)*15)
    f.press=abdomen.step(press,1062,33,mass)
    const align=1-smooth(2.074,2.213,t)
    f.inner=clamp(crease.step(align+smooth(spread-.059,spread+.338,t),512,28,.9*p.span))
    f.outer=clamp(tip.step(align+smooth(spread+.068,spread+.522,t),473,26,1.08*p.span))
    f.drive=1-smooth(land-.161,land+.134,t)+smooth(7.01,lift-.038,t)
    const hzBeat=p.rhythm*(5.72+.73*mass+.34*clamp(vy,0,2)+.55*kick)
    f.phase+=Math.PI*2*mix(.97,hzBeat,f.drive)/hz
    const front=stroke.step(f.phase,24500,181)
    f.lag=web.step(front,13500,111,p.span*p.span)-front
  }
}

const rest={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,scale:0,walk:0,stem:0,curl:0,bob:0,plant:0,
  feel:0,jaw:0,lag:0,phase:0,drive:0,sweep:0,inner:0,outer:0,left:0,right:0,leg:0,sway:0,reach:0,
  fan:1,press:0,feed:0}

export function flight(p,power){
  const mass=.78+.38*p.load*power,travel=circuit(p),guide=[0,0,0,0]
  const hinge=hinges(p,mass),stem=joint(),leafTip=joint(),chest=joint(),leg=joint()
  const head=joint(),neck=joint(),yaw=joint(1.12),roll=joint(),pitch=joint(),swing=joint()
  let prevY,lastX,lastYaw=1.12,vx=0
  const sample=track(end,rest,(t,f)=>{
    const age=t-lift,dip=bell((age+.19)*9),brake=bell((t-stop)*8)
    f.plant=smooth(land-.241,land,t)*(1-smooth(lift,lift+.227,t))
    f.walk=p.steps*smooth(3.13,stop,t)
    const step=f.walk*2*Math.PI,weight=smooth(land-.034,land+.127,t)*(1-smooth(lift-.048,lift+.074,t))
    const crossing=smooth(.0,.21,f.walk)*(1-smooth(p.steps-.21,p.steps,f.walk))
    const lean=crossing*Math.sin(step+.38)
    const pressure=weight*(1+.27*brake+.65*dip+.47*bell(age*28)+.15*Math.sin(2*step)*bell(t-4.4))
    // The tarsi take the first load. The thorax settles a little later
    // as the leaf continues past its loaded equilibrium.
    const touch=bell((t-land)*27.3),sink=bell((t-land-.019)*29.6)
    f.stem=stem.step(-mass*(.168*pressure+.156*touch),149,5.83,1+.079*mass)
    f.curl=leafTip.step(f.stem,142,8.52)-f.stem
    f.bob=chest.step(-.068*mass*mass*sink-.108*dip-.068*brake-.057*bell((t-unlock)*10),490,21,mass)
    const lag=.249*(mass-.85)*smooth(0,.41,age)*(1-smooth(3.35,4.76,age))
    travel(t-lag,guide)
    const air=1-f.plant,hum=(t-2.8)*7.9*p.rhythm+p.pattern
    f.reach=1-smooth(end-1.39,end-.11,t)
    f.scale=p.size*smooth(.389,1.008,t)*(1-smooth(11.92,end-.15,t))
    const lunge=.038*crossing*Math.sin(2*step-.27)-.087*dip+.049*brake
    f.x=guide[0]+walkLength*(f.walk/p.steps-1)+air*.037*Math.sin(hum)+lunge
    f.z=guide[2]+.051*lean+.032*air*Math.cos(hum)
    const height=leafHeight(f.x,f.z,f.stem)*f.plant+bed*air
    f.y=height+.466*f.scale+guide[1]+f.bob-.032*crossing*Math.cos(2*step-.53)+air*.055*Math.sin(hum*.86)
    f.yaw=yaw.step(guide[3]+.069*lean,384,24*mass,1.27*mass)
    const speed=t?(f.x-lastX)*hz:0,vy=t?(f.y-prevY)*hz:0,spin=(f.yaw-lastYaw)*hz
    const ax=t>1/hz?clamp((speed-vx)*hz,-17,17):0
    f.bank=roll.step(.097*crossing*Math.sin(step+1.04)+.113*spin*air,196+162*crossing,(16+6*crossing)*mass,mass)
    const flare=bell((t-land+.237)*5.67)
    const brace=.083*dip-.064*bell((age+.379)*8.71)
    f.pitch=pitch.step(-.12*f.plant+brace+.16*air+.191*flare+.256*bell((age-.113)*6)-.006*ax,221,17,mass)
    f.feel=head.step(clamp(-.1*vy+.028*ax+.143*Math.cos(hum),-.47,.47),237,12)
    f.jaw=neck.step(.105*Math.sin(step-.43)*crossing-.09*brake-.1*bell((t-unlock)*6)+.026*vy,245,21)
    f.leg=leg.step(clamp(.1*vy+.01*ax,-.38,.36),186,13,mass)
    f.sway=swing.step(-.127*spin,121,13,mass)
    hinge(t,f,vy)
    lastX=f.x;prevY=f.y;lastYaw=f.yaw;vx=speed
  })
  const zero=Math.PI-sample(lift+.05,{}).phase%(2*Math.PI)
  const strength=.032/Math.sqrt(mass)
  return (t,out)=>{
    sample(t,out)
    out.phase+=zero*smooth(unlock,spread,t)
    const stroke=strength*out.drive*(.17+.83*(1-out.plant))
    out.y+=stroke*Math.cos(out.phase-.55*mass)
    out.pitch-=.62*stroke*Math.sin(out.phase-.72*mass)
    return out
  }
}
