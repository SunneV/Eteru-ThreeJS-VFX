import {track,joint,bell,clamp,smooth,route,mix,hz} from '../../../shared/meadow/motion.js'
import {bed,end,lift,push,spread,land,stop,walk} from './score.js'

export const distance=1.27
// The tarsi and the top of the ribbed blade use the same height field.
export function blade(x,z,sag){
  return bed+.083*x-.039*x*x+.163*z*z+.041*z+sag*(1+.264*x)
}

// Incoming flare, loaded strut, long turn and a descending glide. The
// spring stroke below replaces the interval between the two rails.
function paths(p,mass){
  const k=p.path,depth=.17*(p.layout-1.5)
  const arrive=route([
    [0,-5.1,2.4,-12,1.05],[.45,-3.69,2.35,-6.8,1.05],
    [.97,-1.98,1.53,-.695,.68],[1.33,-1.43,.471,-.15,.42],
    [land,-distance,0,0,0]
  ])
  const height=1.24-.45*(mass-1)
  const arc=route([
    [-.114,-1.23,-1.46,0,0],[0,0,0,0,0],[.128,.62,.692,.063,.17],[.4,1.039,1.18,.27,.68],
    [.68,1.096,1.46,.723,1.698],[.99,.84,1.57,1.05,2.62],
    [1.57,-.621*k,height+.25,1.28+depth,3.126],[2.16,-2.548*k,height-.02,.904,3.64],
    [2.83,-3.1*k,.996,-.357,4.677],[3.356,-2.362*k,.726,-1.08+depth,5.955],
    [3.84,-1.074*k,1.025,-.593,6.938],[4.43,-.262,height+.438,.448+depth,6.914],
    [4.93,.529,1.34,.66,6.174],[5.41,.84,1.011,.347,5.2],
    [6.083,1.89,2.39,-8.51,4.86],[end-lift,2.4,3.191,-14,4.78]
  ])
  return {arrive,arc}
}

function valves(p,mass){
  const ahead=joint(1),behind=joint(1),spreadL=joint(1),spreadR=joint(1)
  const shaft=joint(),tip=joint(),head=joint(),abdomen=joint(),feel=joint()
  return (t,f,vy,ax,turn)=>{
    const close=smooth(land-.038,land+.513,t)
    const open=delay=>1-close+smooth(spread-.193+delay,spread+.127+delay,t)
    // Once seated, the margins retain the folded fan against the flank.
    const free=1-smooth(land+.736,walk-.031,t)+smooth(lift-.12,lift,t)
    const edge=1-smooth(land+.173,land+.724,t)+smooth(lift+.015,lift+.31,t)
    f.leading=free*clamp(ahead.step(edge,538,31))
    f.trailing=free*clamp(behind.step(f.leading,425,22,p.span))
    f.fanL=free*clamp(spreadL.step(open(p.later*.5),475,29,p.span))
    f.fanR=free*clamp(spreadR.step(open(-p.later*.5),475,28,p.span))
    const glide=smooth(7.68,8.01,t)*(1-smooth(8.99,9.34,t))
    const crest=smooth(10.49,10.81,t)*(1-smooth(11.13,11.353,t))
    f.drive=(1-smooth(land-.33,land+.123,t)+smooth(spread-.04,spread+.289,t))*(1-.916*glide-.826*crest)
    const beat=4.816*p.rhythm+.927*mass+.285*clamp(vy,0,3)
    f.phase+=Math.PI*2*mix(.7,beat,f.drive)/hz
    const front=shaft.step(f.phase,23000,172)
    f.lag=tip.step(front,11200,144,p.span*p.span)-front
    const scan=.098*Math.sin(t*5.87+p.pattern)*(1-f.charge)*f.load
    f.gaze=head.step(.166*bell((t-stop-.21)*6)-.12*bell((t-walk+.24)*7)-.56*f.pitch+.059*turn+scan,247,16)
    // The closed tegmina limit upward flexion until the hindwings clear.
    const tail=abdomen.step(.29*f.pitch-.041*vy+.003*ax+.019*Math.sin(f.phase)*f.drive,125,13,mass)
    const clearance=smooth(.28,.92,Math.min(f.fanL,f.fanR))
    f.tail=Math.max(-.009-.254*clearance,tail)
    f.feel=feel.step(clamp(-.057*vy+.021*ax-.36*f.gaze,-.39,.38),164,9)
  }
}

const rest={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,scale:0,walk:0,load:0,stem:0,curl:0,
  spring:0,charge:0,tuck:0,reach:0,leg:0,sway:0,leading:1,trailing:1,fanL:1,fanR:1,
  drive:0,phase:0,lag:0,gaze:0,tail:0,feel:0}

export function flight(p,power){
  const mass=.704+.347*p.load*power,flex=p.spring*p.size
  const {arrive,arc}=paths(p,mass),guide=[0,0,0,0],hinges=valves(p,mass)
  const stem=joint(),tip=joint(),chest=joint(),roll=joint(),attitude=joint()
  const yaw=joint(1.05),leg=joint(),drift=joint(),tuck=joint()
  arc(1/hz,guide)
  const railX=guide[0]*hz,railY=guide[1]*hz
  let leaveY=0,launchX=0,launchY=0,prevY,prevX,lastYaw=1.05,lastSpeed=0
  const sample=track(end,rest,(t,f)=>{
    const dt=t-lift,dip=smooth(stop+.173,push-.142,t),stroke=clamp((t-push)/(lift-push))
    const extend=stroke*stroke*(1.63-.63*stroke)
    f.charge=dip*(1-extend)
    f.walk=p.steps*smooth(walk,stop,t)
    const beat=Math.PI*2*f.walk,stepping=smooth(.0,.214,f.walk)*(1-smooth(p.steps-.218,p.steps,f.walk))
    const lean=stepping*Math.sin(beat+.38)
    const effort=f.charge+.66*bell((t-push-.103)*11.23)
    f.load=smooth(land-.138,land+.027,t)*(1-smooth(lift-.01,lift+.024,t))
    const pressure=f.load*(1+.88*effort+.136*stepping*Math.cos(2*beat)+.28*bell((t-stop)*10))
    const touch=bell((t-land)*27.3),sink=bell((t-land-.019)*29.6)
    f.stem=stem.step(-mass*(.168*pressure+.136*touch),177,6.31,1+.067*mass)
    f.curl=tip.step(f.stem,125,7.23)-f.stem
    const absorb=chest.step(-.076*mass*mass*sink-.079*bell((t-stop)*9)-.027*stepping*Math.cos(2*beat),531,19,mass)
    f.scale=p.size*smooth(.276,1.048,t)*(1-smooth(11.79,end-.11,t))
    f.reach=1-smooth(11.41,end-.141,t)
    const delay=.27*(mass-1)*smooth(.237,.631,dt)*(1-smooth(4.27,5.34,dt))
    if(dt<=0)arrive(t,guide)
    else arc(dt-delay,guide)
    const air=1-smooth(land-.47,land,t)+smooth(lift+.156,lift+.728,t)
    const hum=t*9.31*p.rhythm+p.pattern
    const launch=1.31*flex
    const pressureShift=.044*bell((t-stop)*8.67)-.087*mass*f.charge+.026*stepping*Math.sin(2*beat)
    // Carry the actual velocity off the yielding grass into the ballistic
    // arc. Keeping position alone would change speed at toe release.
    const join=dt>0&&dt<.157?dt*(1-dt/.157)**2:0
    f.x=guide[0]+(dt<=0?distance*f.walk/p.steps+launch*extend:launch)+.034*air*Math.sin(hum)
    f.x+=pressureShift+(launchX-railX)*join
    f.z=guide[2]+.057*lean+.032*air*Math.cos(hum)
    const floor=blade(Math.min(f.x,0),f.z,f.stem)
    const h=floor+(.649-.121*dip)*p.size+absorb+1.159*flex*extend
    if(dt<=0)leaveY=h
    f.y=(dt<=0?mix(h,bed+.65*p.size,air):leaveY)+guide[1]+.052*air*Math.sin(.873*hum)
    f.y+=(launchY-railY)*join
    f.yaw=yaw.step(guide[3]+.052*lean,722,37,mass)
    const vx=t?(f.x-prevX)*hz:0,turn=(f.yaw-lastYaw)*hz
    const vy=t?clamp((f.y-prevY)*hz,-7,7):0
    if(dt===0){launchX=vx;launchY=(f.y-prevY)*hz}
    const ax=t>1/hz?clamp((vx-lastSpeed)*hz,-23,23):0
    f.bank=roll.step(.098*stepping*Math.sin(beat+.75)+.133*turn*air,279,17,mass)
    const aim=.092+.041*air+.165*dip*(1-smooth(lift+.18,lift+.769,t))+.036*vy*air
    f.pitch=attitude.step(aim+.151*bell((t-land+.18)*6.7)-.088*f.charge-.006*ax*air,235,16,mass)
    f.spring=1-smooth(lift+.031,lift+.519,t)
    const tuckTarget=smooth(lift+.257,lift+.741,t)*(.846-.087*vy-.077*Math.abs(turn))
    f.tuck=clamp(tuck.step(tuckTarget,151,15,mass))
    f.leg=leg.step(clamp(.063*vy+.008*ax,-.38,.38),185,14,mass)
    f.sway=drift.step(-.086*turn,183,16,mass)
    hinges(t,f,vy,ax,turn)
    prevY=f.y;prevX=f.x;lastSpeed=vx;lastYaw=f.yaw
  })
  return (t,out)=>{
    sample(t,out)
    const work=out.drive*(1-out.load)*.033/mass
    out.y+=work*Math.cos(out.phase-.46*mass)
    out.pitch-=work*.59*Math.sin(out.phase-.73*mass)
    return out
  }
}
