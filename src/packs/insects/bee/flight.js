import {joint,track,hz,clamp,smooth,mix,bell,route} from '../motion.js'
import {land,press,lift,home,disc} from './score.js'

// x points towards the mandibles, +z comes out of the picture. Heading is
// unwrapped so a crossed axis cannot introduce a sudden half-turn.
function course({path,layout,size}){
  const s=disc+.77*size,k=path,d=layout-1
  return route([
    [0,-5,2.1,-13,1.32],[.36,-4.5,2.22,-11,1.32],
    [.95,-2.16*k,3.56+.23*d,-1.62,1.12],[1.44,-1.07,3.02,.08,.56],
    [1.71,-.86,3.17,.23,.22],[2.12,-.36,2.91,.06,.36],
    [land,0,s,0,.32],[lift,0,s,0,.32],
    [5.59,.18,2.95,.18,.59],[6.06,.79*k,3.22,.58,.82],
    [6.36,1.04*k,3.07+.15*d,.93,1.68],[6.91,-.04,2.68,.97,3.02],
    [7.47,-1.08*k,2.88,.59,3.84],[7.78,-1.14*k,3.11,-.06,5.08],
    [8.14,-.59,2.94,-.09,6.26],[8.65,.42,2.82,.48,6.78],
    [8.94,.76,3.13,.53,6.18],[9.28,1.89,3.61,-1.31,5.22],
    [9.97,5.2,5.16,-12,4.99],[home,6.41,6.12,-16,4.93]
  ])
}

const initial={x:0,y:0,z:0,yaw:0,pitch:0,bank:0,scale:0,load:0,bob:0,stem:0,
  tail:0,steer:0,feel:0,leg:0,pendulum:0,phase:0,flex:0,bend:0,effort:0,drive:0,spread:0,nod:0,feed:0,brush:0,plant:0}

function gather(f,t,rhythm,load){
  const first=t-3.33+(rhythm-1)*.92,second=t-4.31+(rhythm-1)*.78
  f.brush=bell(first*5.73)+bell(second*5.94)
  f.load=load*(.19+.38*smooth(-.151,.079,first)+.43*smooth(-.149,.092,second))
}

function wingMotor({rhythm,span}){
  const leading=joint(),tip=joint(),twist=joint()
  return (f,t,dy)=>{
    f.drive=1-smooth(land-.04,land+.36,t)+smooth(press-.21,lift-.038,t)
    f.spread=1-smooth(land+.19,land+.63,t)+smooth(press-.45,press+.04,t)
    const effort=1+.081*f.load+.168*bell((t-lift-.02)*5)+.059*clamp(dy,0,2)
    f.effort=effort
    // Integrate an unwrapped motor phase at slow-motion speed. Two springs
    // transmit it to the leading edge and the more compliant distal membrane.
    f.phase+=Math.PI*2*rhythm*mix(1.17,6.16*effort,f.drive)/hz
    const spar=leading.step(f.phase,25800,172)
    f.flex=tip.step(spar,16300,128,span*span)-spar
    f.bend=twist.step(f.flex,9900,119)
  }
}

export function flight(own){
  const {size,rhythm,pattern,load,bias}=own
  const guide=course(own),aim=[0,0,0,0]
  const head=joint(),tail=joint(),roll=joint(),pitch=joint(),turn=joint(1.32)
  const rudder=joint(),leg=joint(),swing=joint(),thorax=joint(),stem=joint(),feel=joint()
  const beat=wingMotor(own)
  let prevX=-5,prevY=2.1,prevZ=-13,vx=0,vy=0,vz=0,lastYaw=1.32
  const sample=track(home,initial,(t,f)=>{
    const settled=smooth(land-.05,land+.15,t)*(1-smooth(lift-.15,lift+.04,t))
    const dip=bell((t-press-.21)*9),comb=2*Math.PI*(t-land)*rhythm
    f.feed=smooth(land+.12,land+.44,t)*(1-smooth(press-.2,press+.08,t))
    gather(f,t,rhythm,load)
    const mass=1+.32*f.load
    f.plant=smooth(land-.25,land,t)*(1-smooth(lift,lift+.24,t))
    // The leg spring takes the first impulse. The slower receptacle bends
    // under static weight, then releases the load of the push-off.
    const frame=Math.round(t*hz)
    if(frame===Math.ceil(land*hz))thorax.kick(-2.44)
    if(frame===Math.ceil((land+.045)*hz))stem.kick(-1.32)
    const pressure=settled*(1+.64*dip+.47*bell((t-lift+.063)*23))
    f.bob=thorax.step(-.107*pressure,405,19,mass)
    f.stem=stem.step(-.174*mass*pressure,133,6.3,1+.11*mass)
    const after=t-lift
    // Same thrust, different mass. A loaded bee needs more time to clear
    // the flower. The delay is repaid gradually on departure.
    const lag=.14*f.load*smooth(0,.39,after)*(1-smooth(3.21,4.78,after))
    guide(t-lag,aim)
    const air=1-smooth(1.98,land,t)+smooth(lift,lift+.33,t)
    const close=smooth(.19,1.27,t)*(1-smooth(9.14,10.22,t))
    const hover=air*close,flutter=t*6.7*rhythm+pattern
    f.x=aim[0]+.043*hover*Math.cos(flutter)+.044*f.feed*Math.sin(comb)
    f.y=aim[1]+f.bob+f.stem*f.plant-.036*f.brush+.275*bell((after-.217)*9)*smooth(0,.12,after)+hover*(.052*Math.sin(flutter)+.028*Math.cos(2.16*flutter))
    f.z=aim[2]+.051*hover*Math.sin(flutter*.72)+.042*f.feed*Math.cos(comb)
    f.scale=size*close
    const dx=(f.x-prevX)*hz,dy=(f.y-prevY)*hz,dz=(f.z-prevZ)*hz
    const ax=(dx-vx)*hz,ay=(dy-vy)*hz,az=(dz-vz)*hz
    prevX=f.x;prevY=f.y;prevZ=f.z;vx=dx;vy=dy;vz=dz
    const c=Math.cos(aim[3]),s=Math.sin(aim[3])
    const across=clamp((az*c-ax*s)*.018,-.53,.53)
    const thrust=clamp((ax*c+az*s)*.013,-.27,.27)
    f.yaw=turn.step(aim[3]+.108*f.feed*Math.sin(comb-.4),348,29+27*f.load,1+f.load*1.65)
    const rate=(f.yaw-lastYaw)*hz
    lastYaw=f.yaw
    f.bank=roll.step(air*clamp(across+.061*rate,-.67,.67)+bias*f.load,247,20+15*f.load,1+1.35*f.load)
    f.pitch=pitch.step(air*(.077-thrust+clamp(.047*dy,-.16,.145))-.142*settled-.12*dip+.207*bell((after-.07)*9),357,24)
    f.tail=tail.step(.07+.062*f.load+clamp(ay*.008,-.18,.24)-.106*settled,171,13,mass)
    f.steer=rudder.step(air*clamp(.065*rate-.16*across,-.25,.25),133,12,mass)
    f.leg=leg.step(clamp(.082*dy+thrust,-.32,.37),141,11,1+.8*f.load)
    f.pendulum=swing.step(-across-.058*rate,118,10,1+.85*f.load)
    f.nod=head.step(clamp(-.105*dy,-.22,.16)-.23*f.feed+.092*f.brush,263,19)
    f.feel=feel.step(clamp(-.14*dy-.04*ay,-.63,.65),126,9)
    beat(f,t,dy)
  })
  // Anchor the strongest downstroke to release for every load and seed.
  // Phase shifts are invisible while the wings rest on the abdomen.
  const phaseShift=Math.PI-sample(lift+.046,{}).phase%(2*Math.PI)
  return (t,out)=>{
    sample(t,out)
    out.phase+=phaseShift*smooth(land+.49,press-.59,t)
    return out
  }
}
