// Study rail of the current kind: one dolly for the whirlpool hero, breaker
// rails for the waves and a slow orbit for the loops.
import {arc,studyLight,studyShots} from '../../engine/lenses.js'

const {min,max,sin,cos,PI,exp}=Math
const tau=2*PI
const ramp=(t,a,b)=>min(1,max(0,(t-a)/(b-a)))
const ease=(t,a,b)=>{const u=ramp(t,a,b);return u*u*(3-2*u)}

function breakers(s,p){
  const age=(p-s.cine.hit)*s.duration
  const peak=s.id===4772,pre=ease(p,0,s.cine.hit)
  if(age<0)return arc(2.18-.7*pre,.28-.16*pre,10.2-3.1*pre,.3-.47*pre,39)
  const rise=ease(age,0,.92),out=ease(age,.54,2.38)
  return arc(1.22+1.01*rise-1.11*out,.105+.38*rise+.34*out,8.52+4.41*rise+2.42*out+(peak?1.31:0),
    -.26+.38*rise+.18*out,46-6*rise,-.043*(1-rise),.48*exp(-age*3.1))
}
function water(s,p){
  const t=p*s.duration
  if(s.id===4767){
    // One dolly, with periodic yaw and bank. The markers only label its path.
    const lift=ease(t,.53,3.53),fold=ease(t,3.84,5.46),dive=ease(t,6.83,7.53)
    const close=ease(t,4.59,6.74),wide=ease(t,6.93,8.35),home=ease(t,8.37,10.4)
    const turn=tau*p-1.04
    const aim=.34+1.93*lift+.15*fold-1.17*dive+.88*wide-1.79*home
    const pitch=.98-.78*lift+.33*fold-.3*close+.13*dive+.62*home
    const radius=13.72-.87*lift-3.52*close+5.45*wide-1.06*home
    const rush=.3*ease(t,6.88,7.29)*(1-ease(t,7.29,7.83))
    return arc(aim,pitch,radius,.77*sin(turn),40-4*close+5*wide-home,.029*cos(turn),rush)
  }
  if(!s.loop)return breakers(s,p)
  const a=sin(p*tau),k=.5-.5*cos(p*tau),pool=s.id===4769
  return arc(pool?.74:2.72,pool?1.03+.23*k:.14+.32*k,pool?14.51:12-.58*k,a*.37,38)
}
function shots(s){
  if(s.id===4767)return [[0,'Vortex'],[2.34/10.4,'Lift'],
    [3.47/10.4,'High bank'],[4.64/10.4,'Inward spiral'],
    [6.07/10.4,'Pearl close-up'],[7.29/10.4,'Waterline'],[7.85/10.4,'Pullback']]
  if(s.loop)return studyShots(s)
  return [[0,'Condensation'],[s.cine.hit,'Spray'],[s.cine.wave,'Recession']]
}
function lamp(s,p){
  const t=p*s.duration
  const y=s.id===4769?.86:s.id===4767?.91+1.67*ease(t,1.3,4.1)*(1-ease(t,6.88,7.38)):1.55
  let power=6+14*exp(-((y-1)**2)*3)
  if(s.id===4767)power+=23*ease(t,5.97,6.82)*(1-ease(t,7.25,8.12))
  return studyLight(s,p,y,power,.84,s.id===4767&&s.repeat)
}
export const currentCamera={story:true,study:true,rail:true,shots,frame:water,light:lamp,
  cuts:s=>[s.cine?.hit,s.cine?.wave]}
