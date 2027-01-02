import {joint,track,route,hz,smooth,clamp,bell,mix} from '../../../shared/meadow/motion.js'
import {water,end,skim,pull,approach,land,lift,waterPass} from './score.js'
import {jointDrive,resting} from '../hymenoptera/drive.js'

const defaults={land,lift,approach,skim,release:pull,pass:waterPass}
export const walkLength=.891,perchStart=-1.321
export const centre=x=>-1.09+.062*x
export const high=(x,z,f)=>2.097-.047*(x+1.23)-.034*(x+1.23)**2+.104*(z-centre(x))**2
  +f.stem*(1+.238*x)+f.curl*smooth(-1.37,.93,x)

function routeOverPond(p,mass){
  const k=p.path,z=(p.layout-1)*.172,rest=water+p.size*(.946-.074*mass)
  return route([
    [0,-5.3,1.92,-17,1.18],[.41,-4.52,2.1,-13,1.18],
    [1.01,-2.16,4.14,-3.96,1.05],[1.35,-1.69,3.8,-1.89,.71],
    [1.71,-1.466,3.07,-1.233,.107],
    [land,perchStart,2.691,-1.171,.028],[lift,perchStart+walkLength,2.631,-1.14,.043],
    // Accelerate along the reed before committing to the tight turn.
    [4.157,-.139,3.169,-.684,.544],[4.374,.141,3.714,.146,1.978],
    [4.68,-.54*k,3.539,.21,2.73],
    [4.99,-1.19*k,3.415,-.114,3.83],[5.27,-1.52*k,3.547,-.52,5.874],
    [approach,-1.53*k,3.45+z,-.58,6.399],[5.917,-1.315*k,3.262,-.361,6.433],
    [6.358,-.782*k,2.044,-.172,6.468],
    [skim,-.31,rest,0,6.387],[pull,1.16,rest+.12,.206,6.603],
    [7.67,1.377*k,2.68,.37,7.03],[8.12,1.246*k,3.7,.76,8.143],
    [8.51,.68,3.56,1.01,9.163],[9.01,-.556*k,2.94+z,1.03,9.643],
    [9.44,-1.216*k,2.83,.56,10.354],[9.97,-1.014*k,3.42,-.42,12.223],
    [10.52,-.049,2.648,.24,13.763],[10.78,.234,2.84,.49,13.513],
    [11.26,1.24*k,3.57,.14,12.403],[11.77,2.19,3.85,-1.94,11.903],
    [12.41,5.74,4.72,-12,11.213],[end,7.51,5.32,-18,11.143]
  ])
}

const rest={...resting,x:0,y:0,z:0,pitch:0,yaw:0,bank:0,scale:0,rate:0,phase:0,flex:0,
  plant:0,walk:0,stem:0,curl:0,tuck:0,bob:0,fold:0,drive:0,power:0,sway:0,drag:0,reach:0,
  tilt:0,tip:0,rudder:0,lash:0,leg:0,head:0,feel:0,buzz:0,reed:0,dip:0}

function attitude(mass,p,study){
  const {land,lift,skim,release}=study??defaults
  const yaw=joint(1.18),bank=joint(),pitch=joint(),tail=joint(),tip=joint(),hinge=joint(),rudder=joint()
  const head=joint(),antenna=joint(),swing=joint(),leg=joint(),bend=joint()
  let prevX=-5.3,prevY=1.92,prevZ=-17,dx=0,dy=0,dz=0,lastYaw=1.18
  return (t,f,heading)=>{
    const vx=(f.x-prevX)*hz,vy=(f.y-prevY)*hz,vz=(f.z-prevZ)*hz
    const ax=(vx-dx)*hz,ay=(vy-dy)*hz,az=(vz-dz)*hz
    const c=Math.cos(heading),s=Math.sin(heading)
    const across=clamp(.015*(az*c-ax*s),-.45,.45),thrust=clamp(.013*(ax*c+az*s),-.26,.32)
    const climb=bell((t-release-.052)*6.93),touch=bell((t-skim-.047)*10)
    const step=f.walk*2*Math.PI
    f.yaw=yaw.step(heading+f.plant*.048*Math.sin(step),423,26*mass,mass)
    f.rate=(f.yaw-lastYaw)*hz
    const bankGoal=clamp(across+.106*f.rate,-.671,.671)*(1-.91*f.reach)
      +.088*bell((t-skim+.039)*12.8)-.104*bell((t-release+.124)*9.3)+(f.heel??0)
    f.bank=bank.step(mix(bankGoal,.082*Math.sin(step+.71)*smooth(.0,.13,f.walk)*(1-smooth(1.87,2,f.walk))+(f.brace??0),f.plant),272,17*mass,mass)
    const angle=.065-thrust+.133*climb+clamp(.069*vy,-.22,.157)+.079*touch
    // Pitch up to brake, then rock onto the front feet and spring off the
    // hind pair. The tail and head catch up through their own joints.
    const nod=.141*bell((t-land+.193)*8)-.066*bell((t-land+.02)*14)
    const launch=bell((t-lift-.092)*7.57)
    const push=.204*launch-.093*bell((t-lift+.131)*12.38)
    const target=mix(angle,-.064+.036*Math.cos(step)+(f.nod??0),f.plant)
    f.pitch=pitch.step(target+mass*(nod+push),251,19,mass)
    // The thorax initiates each change. The waist carries the first two
    // tergites and then the distal segments catch up with the bend.
    const slope=.087+clamp(.0067*ay,-.134,.124)-.113*f.reach+.054*f.drag+.09*launch
    f.tilt=tail.step(mix(slope,-.044+(f.heave??0),f.plant),171,13,mass*p.length)
    f.tip=tip.step(f.tilt,96,10,mass)
    f.rudder=hinge.step(clamp(.089*f.rate+.26*across,-.42,.42),164,13,mass)
    f.lash=rudder.step(f.rudder,91,9,mass)
    f.leg=leg.step(clamp(.059*vy+.57*thrust,-.36,.41),159,12,mass)
    f.sway=swing.step(-.069*f.rate-.31*across,137,11,mass)
    f.feel=antenna.step(clamp(-.138*vy-.016*ay,-.742,.73),115,11)
    f.head=head.step(-.73*f.pitch-.129*f.reach+.077*Math.sin(t*5.7+p.pattern)+(f.glance??0),283,22)
    const gust=bell((t-(land+.02))*4)+.92*bell((t-(lift-.01))*5.91)+1.08*bell((t-9.65)*4.88)
    f.reed=bend.step(.372*gust*mass+.137*touch,92,4.34,1)
    // The first pull from the reed and the two contacts with the water
    // are separate loads. Retain the drag from the trailing foot.
    f.power=1+.113*(mass-1)+.061*clamp(vy,0,2)+.159*touch+.134*climb+.107*launch+.061*f.drag
    prevX=f.x;prevY=f.y;prevZ=f.z;dx=vx;dy=vy;dz=vz;lastYaw=f.yaw
  }
}

function touchdown(mass,study){
  const {land,lift,approach,release}=study??defaults
  const twig=joint(),thorax=joint(),blade=joint()
  return (t,f)=>{
    const press=bell((t-lift+.128)*12.14)
    const stride=smooth(study?.start??2.226,study?.stop??3.526,t)
    f.walk=2*stride
    const pad=study?.006:0
    f.plant=smooth(land-.229,land-pad,t)*(1-smooth(lift+pad,lift+.206,t))
    f.tuck=smooth(lift+.23,approach-.034,t)*(1-smooth(release+.67,release+2.106,t))
    f.fold=smooth(land+.14,land+.437,t)*(1-smooth(lift-(study?.unfold??.532),lift-.288,t))
    f.drive=1-smooth(land-.199,land+.181,t)+smooth(lift-.368,lift-.026,t)
    study?.gesture(f,t)
    if(Math.round(t*hz)===Math.ceil(land*hz)){
      twig.kick(-1.799*mass)
      thorax.kick(-2.282*mass)
    }
    const load=smooth(land-.021,land+.111,t)*(1-smooth(lift-.04,lift+.071,t))
    const bob=Math.sin(f.walk*4*Math.PI)
    f.stem=twig.step(-.168*mass*load*(1+.91*press+.146*bob+(f.pressure??0)),163,5.81,mass)
    // Only the free end lags. The impulse travels into the thin point,
    // leaving a decaying ripple after the feet have let go.
    f.curl=.809*(blade.step(f.stem,178,11.38,.997)-f.stem)
    f.bob=thorax.step(-.094*press-.029*bob,396,21,mass)
  }
}

export function flight(p,power,study?){
  const mass=.663+.39*p.load*power,route=(study?.route??routeOverPond)(p,mass),aim=[0,0,0,0]
  const {lift,skim,release,pass}=study??defaults
  const actuate=jointDrive(p,study?.land??land,lift,mass)
  const turn=attitude(mass,p,study),bow=joint(),trail=joint(),spar=joint(),film=joint()
  const brace=touchdown(mass,study),far=pass(-1),near=pass(1)
  const jump=joint(),lastToe=Math.ceil((lift+.058)*hz)
  const state=study?{...rest,scan:0,groomNear:0,groomFar:0,glance:0,nod:0,heave:0,heel:0,brace:0,pressure:0,hover:0}:rest
  const sample=track(end,state,(t,f)=>{
    brace(t,f)
    const brake=.207*(mass-.746)*smooth(release,release+.431,t)*(1-smooth(10.43,12.05,t))
      +.226*(mass-.817)*smooth(lift,lift+.413,t)*(1-smooth(4.53,5.36,t))
    route(t-brake,aim)
    f.reach=smooth(skim-.401,skim,t)*(1-smooth(release,release+.225,t))
    const bowWave=bell((t-skim+.008)*15)+.69*bell((t-far.start-.019)*19)
    const dragging=.5+.5*(1-smooth(near.end-.037,near.end+.043,t))
    f.drag=trail.step(f.reach*dragging*smooth(skim-.035,far.start+.116,t),198,14,mass)
    f.dip=bow.step(-.057*mass*bowWave,414,13)
    const hum=8.61*p.rhythm*t+p.pattern,air=1.-f.reach
    f.buzz=Math.sin(hum*1.41)
    f.x=mix(aim[0]+air*.043*Math.sin(hum),perchStart+.5*walkLength*f.walk,f.plant)
    f.z=mix(aim[2]+.066*air*Math.cos(hum*.855),centre(f.x)+.047*Math.sin(f.walk*Math.PI*2),f.plant)
    const perch=high(f.x,f.z,f)+p.size*(study?.clearance??.703)+f.bob
    f.y=mix(aim[1]+f.dip+.041*air*f.buzz+.022*Math.sin(hum),perch,f.plant)
    f.scale=p.size*smooth(.28,1.01,t)*(1-smooth(11.71,end-.1,t))
    // Transfer the thrust of the last pair of feet to the free body.
    // The wing stroke catches the jump as the legs trail behind.
    if(Math.round(t*hz)===lastToe)jump.kick((study?.thrust??3.27)/mass)
    f.y+=jump.step(0,127,13.2,mass)+.111/mass*bell((t-lift-.316)*7.21)*smooth(lift,lift+.288,t)
    study?.soar(f,t,p,mass)
    turn(t,f,aim[3])
    // The small body corrections during station keeping leave more
    // time for the distal membrane to catch up with the leading edge.
    const holding=f.hover??0
    const tempo=1+.739*(f.power-1)
    f.phase+=Math.PI*2*7.83*p.rhythm*tempo*(.138+.862*f.drive)*(1-.18*holding)/hz
    const edge=spar.step(f.phase,26200,181)
    f.flex=film.step(edge,14520,124*(1+1.29*holding),p.span*p.span)-edge
    actuate(f,t,f.fold,f.drive)
    // Hold the stroke plane high over the rebounding blade and the
    // water. Let the feet trail below the wing tips during the skim.
    f.brake+=1.436*bell((t-lift-.362)*5.843)+.847*f.reach
  })
  const pin=Math.PI-sample(lift+.039,{}).phase%(2*Math.PI)
  return (t,out)=>{
    sample(t,out)
    out.phase+=pin
    const free=out.drive*(1-out.plant)*(1-out.reach)
    const reaction=.013*Math.sin(out.phase-.184)*free/mass
    out.y-=reaction
    out.pitch-=.701*reaction
    out.head+=.562*reaction
    return out
  }
}
