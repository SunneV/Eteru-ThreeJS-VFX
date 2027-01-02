import {track,joint,bell,clamp,smooth,route,mix,hz,stepPhase} from '../../../../shared/meadow/motion.js'
import {variation,footTarget,knee} from '../work.js'
import {earwig,bed,lift,land,end} from './score.js'

export const plan=variation(earwig,r=>({
  span:r.range(.955,1.044),pincer:r.range(.94,1.077),later:r.sign()*r.range(.024,.081),
  steps:r.int(3,5),flare:r.range(.93,1.07)
}))
export const cork=(x,z,sag)=>bed+.027*x-.017*x*x-.047*z*z+.043*z+sag*(1-.042*x*x)
// The closed packet swings out to meet the hooks. Account for the length
// of the cerci, the curved abdomen and the thickness of the stacked layers.
export function grip(p,bend,bite){
  const reach=.702*p.pincer*Math.cos(bite)+.081*Math.sin(bite)-.021
  const x=.85+.628*Math.sin(bend)/bend+reach*Math.cos(bend)-.023*Math.sin(bend)
  const y=.628*(1-Math.cos(bend))/bend+reach*Math.sin(bend)+.023*Math.cos(bend)-.158
  return Math.atan2(y,x)-.023
}
const rest={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,scale:1,walk:0,stem:0,press:0,leg:0,bob:0,
  tail:0,bite:0,head:0,phase:0,lag:0,drive:0,shell:0,release:0,a:0,b:0,left:0,right:0,raise:0,flare:0}
export function motion(p,power){
  const mass=.673+.326*power*p.load
  const path=route([
    [0,0,0,0,.02],[lift,0,0,0,.02],[5.86,.596,1.207,.13,.47],
    [6.28,1.136*p.path,1.68,.64,1.56],[6.79,.514,1.47,1.273,2.833],
    [7.23,-.522,1.81,1.07,3.567],[7.73,-1.543*p.path,1.437,.072,4.812],
    [8.14,-1.186,.891,-.42,5.714],[land,-.536,0,0,6.295],[end,-.536,0,0,6.295]
  ])
  const guide=[0,0,0,0],corkBend=joint(),thorax=joint(),head=joint(),bank=joint(),tail=joint(),jaw=joint()
  const pin=joint(),radial=joint(),apex=joint(),left=joint(),right=joint(),web=joint()
  const thrust=joint(),drag=joint(),flare=joint()
  let prevYaw=.02,prevY=bed+.34
  return track(end,rest,(t,f)=>{
    const take=t-lift,touch=t-land,air=smooth(-.015,.198,take)*(1-smooth(-.184,.009,touch))
    f.walk=p.steps*smooth(.48,2.233,t)+p.steps*smooth(10.27,12.41,t)
    const cycle=6.283185*f.walk,sway=Math.sin(cycle)*Math.sin(Math.PI*f.walk/p.steps)
    const settle=bell((take+.16)*10),hit=bell(touch*13)
    const launch=bell((take-.121)*8.97)
    f.flare=flare.step(bell((touch+.263)*5.482),321,18,mass)
    f.press=(1-air)*(1+.79*settle+.69*hit+.12*Math.sin(cycle*2))
    if(Math.round(t*hz)===Math.round(land*hz)){corkBend.kick(-.672*mass);thorax.kick(-1.51*mass)}
    f.stem=corkBend.step(-.062*f.press*mass,211,8.3,1+.12*mass)
    f.bob=thorax.step(-.093*settle-.069*hit-.02*sway-.027*bell((t-3.39)*8)+.059*launch,619,25,mass)
    const lag=.173*(mass-1)*smooth(0,.39,take)*(1-smooth(-1.1,-.26,touch))
    path(t-lag,guide)
    f.x=guide[0]+1.235*p.path*(f.walk/p.steps-1)
    f.z=guide[2]+.033*sway
    f.scale=p.size
    f.y=mix(cork(f.x,f.z,f.stem),bed,air)+.329*p.size+guide[1]-.52*(mass-1)*air+f.bob
    f.yaw=guide[3]+.042*sway
    const spin=(f.yaw-prevYaw)*hz,vy=clamp((f.y-prevY)*hz,-5,5)
    f.bank=bank.step(.081*sway+.126*spin*air,283,18,mass)
    f.pitch=.018+.147*bell((take-.172)*6)+.061*hit+.024*vy*air+.027*sway+.157*f.flare
    f.leg=smooth(-.018,.212,take)*(1-smooth(-.28,-.015,touch))
    f.head=head.step(.158*Math.sin(t*7.33*p.rhythm+p.pattern)-.087*sway+.16*settle,226,19)
    const curl=smooth(2.42,3.318,t)*(1-smooth(3.564,4.199,t))
    f.tail=tail.step(2.521*curl+.266*bell((t-2.24)*8)+.223*settle+.116*bell((take-.063)*8)+.13*hit-.076*air-.077*f.flare,515,33,mass)
    const snap=.107+.143*Math.cos(t*4.74+.83)+.158*bell((t-2.15)*8)-.08*bell((t-2.39)*19)
    f.bite=jaw.step(mix(snap+.221*bell((t-11.45)*7),.136,curl),739,29,mass)
    const set=(a,b,c,d)=>smooth(a,b,t)*(1-smooth(c,d,t))
    f.shell=clamp(pin.step(set(2.689,3.132,9.698,10.177),486,32,mass))
    f.raise=set(2.911,3.321,3.633,4.074)*grip(p,Math.max(2.39,f.tail),f.bite)
    f.release=set(3.501,3.993,9.321,9.815)
    f.a=clamp(radial.step(set(3.725,4.104,9.143,9.457),793,34,p.span))
    f.b=clamp(apex.step(set(3.914,4.338,8.998,9.305),692,28,p.span))
    const spread=d=>set(4.036+d,4.526+d,8.741+d,9.138+d)
    f.left=clamp(left.step(spread(p.later*.5),931,23,p.span),0,1.043)
    f.right=clamp(right.step(spread(-p.later*.5),921,23,p.span),0,1.043)
    f.drive=set(4.771,5.43,8.362,8.746)
    const rate=5.729*p.rhythm+.764*mass+.234*vy+.93*launch+.54*f.flare
    f.phase+=6.283185*mix(1.11,rate,f.drive)/hz
    f.lag=web.step(f.phase,13871,131,p.span)-f.phase
    prevY=f.y;prevYaw=f.yaw
    // Let the thorax answer the downstroke a fraction of a beat later.
    // The wing clock reads route velocity, never its own lift response.
    f.y+=air*thrust.step(-.061*Math.cos(f.phase)*f.drive,557,23,mass)
    f.bank+=air*drag.step(.063*Math.sin(f.phase)*f.bank,328,18,mass)
  })
}

export function contact(t,row){
  const shift=t-.025*row
  return 1-smooth(lift-.015,lift+.176,shift)*(1-smooth(land-.254,land-.05,shift))
}

// Project a free foot above the moving bark while it retracts for flight.
// back is the transpose of the thorax rotation, before mirroring.
function clearBark(f,back,toe){
  const m=back.elements
  const x=f.x+f.scale*(m[0]*toe.x+m[1]*toe.y+m[2]*toe.z)
  const y=f.y+f.scale*(m[3]*toe.x+m[4]*toe.y+m[5]*toe.z)
  const z=f.z+f.scale*(m[6]*toe.x+m[7]*toe.y+m[8]*toe.z)
  const d=Math.max(0,cork(x,z,f.stem)-y)/f.scale
  toe.x+=d*m[3]
  toe.y+=d*m[4]
  toe.z+=d*m[5]
}

export function stride(p){
  const target=footTarget()
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,side=i%2?1:-1,k=i*5,step=stepPhase(f.walk,row,side)
    const u=(Math.floor(f.walk)+step)/p.steps
    const x=(.741-.767*row+.047*Math.sin(Math.PI*.5*row))*p.size+1.235*p.path*(u-1)-(f.t>7?.536:0)
    const z=(.603+.137*Math.sin(1.427*row))*side*p.size
    const up=Math.sin(step*Math.PI)
    bones[k].set(.35-.304*row,-.046,side*.138)
    const toe=bones[k+4]
    const trail=f.leg*(1.-.711*f.flare)
    const sway=Math.sin(f.phase-.71*row+side*.23)
    const rake=.151-.529*row-.173*trail+.181*f.flare*(1-row)
    const reach=-.434-.026*row+.176*trail+.042*sway-.068*f.flare
    toe.set(rake,reach,side*(.381+.055*row-.061*trail)-.107*f.bank)
    const support=contact(f.t,row)
    target(f,back,toe,x,cork(x,z,f.stem)+up*.113,z,support)
    if(support<1)clearBark(f,back,toe)
    bend.set(.374-.731*row,.179,1.072*side)
    knee(bones,k,bend,axis,.369+.025*row,.399+.042*row,.116*(row-1),up*(1-2*step))
  }
}
