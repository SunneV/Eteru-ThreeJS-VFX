import {bell,clamp,hz,joint,mix,smooth,stepPhase,track} from '../../../../shared/meadow/motion.js'
import {variation,footTarget,knee} from '../work.js'
import {leafcutter,bite,free,lift,end} from './score.js'
import {top,edge,width} from './blade.js'
import {march,neck} from './jaws.js'

export const plan=variation(leafcutter,r=>({
  radius:r.range(1.194,1.323),depth:r.range(.916,1.112),cuts:r.int(10,12),bites:r.int(23,30),
  strides:r.int(10,13),minim:r.range(.218,.264),mast:r.range(1.751,1.879)
}))

const rest={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,scale:0,walk:0,cut:0,sag:0,bob:0,dx:0,dy:0,dz:0,
  head:0,jaw:0,tail:0,scan:0,haulX:0,haulY:0,haulZ:0,bend:0,lean:0,twist:0,roll:0,ride:0,load:0}
function balance(p,mass){
  const mast=joint(),twist=joint(),tip=joint(),roll=joint(),brace=joint()
  return (t,f,step)=>{
    const hoist=smooth(lift-.27,lift+.58,t)
    const carry=smooth(6.53,7.21,t)
    const swing=carry*(.112*step+.066*Math.sin(t*5.13)+.238*bell((t-11.48)*4.1))
    f.ride=3*smooth(.67,3.874,t)+2*smooth(7.127,9.79,t)+smooth(10.49,11.97,t)
    const lever=(p.radius-.623+.178*f.ride)*p.minim
    const lean=p.mast*hoist+carry*(.058+.091*lever)+mass*swing
    const delay=mast.step(lean,123,9.43,mass*p.radius)
    f.lean=delay
    // The corner stays locked between the mandibles. Turn the leaf with
    // the carrier while its far edge and the passenger trail that turn.
    const drag=carry*(f.yaw-3.063)
    f.twist=twist.step(1.379*smooth(lift+.162,lift+1.273,t)-.87*swing-.184*drag,98,12.7,mass)
    f.bend=tip.step((delay-lean)*.112+.039*swing-.016*lever*hoist,181,9.1,mass)
    f.roll=roll.step(-.29*carry+.093*Math.sin(t*4.631)*carry+swing*.731+.487*drag,79,6.7,mass)
    f.load=brace.step((lean-delay)*mass+.47*swing,286,16,mass)
  }
}

export function motion(p,power){
  const mass=.517+.472*p.load*power,blade=joint(),chest=joint(),tail=joint(),head=joint(-.186)
  const sail=balance(p,mass)
  return track(end,rest,(t,f)=>{
    const cut=smooth(bite,free,t),cycle=cut*6.2831853*p.bites
    f.cut=clamp(cut-.094*Math.sin(cycle)/p.bites)
    f.walk=smooth(.41,1.17,t)+p.cuts*cut+5*smooth(6.481,7.958,t)+p.strides*smooth(7.901,12.83,t)
    const step=Math.sin(6.2831853*f.walk),tap=Math.sin(cycle)
    const trim=smooth(bite-.14,bite,t)*(1-smooth(free,free+.038,t))
    const brace=bell((t-lift+.364)*8)
    const carry=smooth(5.83,6.417,t)
    march(p,f.walk,f)
    f.scale=p.size
    f.jaw=trim*(.126+.161*tap)+.051*Math.sin(t*9.36)*(1-trim)*(1-carry)
    f.yaw+=.056*step
    sail(t,f,step)
    f.head=head.step(mix(-.147-.174*trim-.056*brace+.028*tap,.222+.034*step,carry)-.111*f.load,619,28,mass)
    f.tail=tail.step(.147*step+.173*brace-.117*carry-.263*f.load,229,13,mass)
    f.scan=.26*Math.sin(t*6.62*p.rhythm+p.pattern)-.274*trim+.175*carry-.359*f.load
    f.pitch=.041*step-.036*trim+.034*carry-.097*f.load
    f.bank=.083*step-.052*trim-.112*f.load
    if(Math.round(t*hz)===Math.round(lift*hz)){
      blade.kick(.71*mass)
      chest.kick(.83*mass)
    }
    const force=(1+.134*step+.413*brace+.097*tap+.286*carry+.836*f.load)*mass
    f.sag=blade.step(-.097*force,137,8.94,mass)
    f.bob=chest.step(.027*step-.047*(mass-.68)*carry-.031*brace-.106*f.load,377,17,mass)
    neck(p,f,smooth(5.835,6.214,t))
  })
}

export function minim(p,r,sag){
  r.x=.623-.178*r.walk
  r.z=width(r.x)-p.depth*(.309+.114*Math.cos(2.42*r.x))
  r.y=top(r.x,r.z,sag)+.389*p.minim
  r.scale=p.minim
  r.yaw=Math.PI+.173*Math.sin(5.172*r.x)
  r.pitch=.048*Math.sin(r.walk*6.283)
  r.bank=.113*Math.cos(r.walk*6.283)
}

export function stride(p,rider=false){
  const target=footTarget(),step:Partial<Record<'walk'|'x'|'yaw'|'z',number>>={}
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,side=i%2?1:-1,k=i*5
    const u=stepPhase(f.walk,row,side)
    step.walk=Math.floor(f.walk)+u
    if(rider)minim(p,step,f.sag)
    else march(p,step.walk,step)
    const front=(.643-.716*row)*f.scale,wide=(row===1?.782:.617)*side*f.scale
    const x=step.x+Math.cos(step.yaw)*front-Math.sin(step.yaw)*wide
    const limit=rider?width(x):edge(p,x),low=rider?edge(p,x):-width(x)
    const z=clamp(step.z+Math.sin(step.yaw)*front+Math.cos(step.yaw)*wide,low+.043,limit-.037)
    const rise=Math.sin(Math.PI*u),y=top(x,z,f.sag)+.127*rise*f.scale
    bones[k].set(.287-.275*row,-.092,.123*side)
    target(f,back,bones[k+4],x,y,z)
    bend.set(.723-.817*row,.964,side*.69)
    knee(bones,k,bend,axis,.457+.034*row,.463+.061*row,.172*(row-1),rise*(1-2*u))
  }
}
