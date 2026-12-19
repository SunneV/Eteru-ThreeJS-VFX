import {Bone,Matrix4,Vector3} from 'three'
import {sat,smooth} from './plan.js'

const pi=Math.PI
// One loaded downstroke around liftoff. Let the body coast up before
// two shorter corrections at the apex. All clocks end at the same pose.
export function wingStroke({open,rise,hang},style,side=0){
  const butterfly=style==='butterfly',flutter=style==='flutter'
  const delay=side*.008
  const time=open-1+rise
  const pulse=(u,start,width)=>Math.sin(pi*sat((u-start)/width))**2
  const launch=lag=>{
    const u=time-lag-delay
    return smooth((u+.135)/.37)*(1-smooth((u-.235)/.51))
  }
  const hover=lag=>{
    const u=hang-lag-delay
    const width=flutter?.38:butterfly?.43:.44
    return pulse(u,0,width)+pulse(u,.45,width)
  }
  const unfold=smooth((open-.25)/.54)
  const rest=(.67*unfold-.32*smooth(rise/.65))*(1-smooth((hang-.87)/.13))
  const power=flutter?1.22:butterfly?.96:1.37
  const wave=(delay,lag)=>rest-1.66*launch(delay)-power*hover(lag)
  const recover=.66*launch(.135)+.54*hover(.105)
  const clap=butterfly?smooth(open/.9)*(1-launch(.06))*(1-hover(.05))*(1-smooth((hang-.8)/.2)):0
  return {top:wave(0,0),fore:wave(.075,.036),tip:wave(.156,.077),recover,clap}
}
// Local space on the positive half of the back. The other half reflects the
// entire chain once, outside skinning. Angles are relative to the parent joint.
export function wingSkeleton(mesh,side){
  const chain=[]
  function joint(name,x,y,z){
    const bone=new Bone()
    bone.name='wing-'+side+'-'+name
    const parent=chain.at(-1),origin=new Vector3(x,y,z)
    bone.position.copy(origin)
    if(parent)bone.position.sub(parent.origin)
    const anchor=parent?.bone??mesh
    anchor.add(bone)
    chain.push({bone,origin,bind:new Matrix4().makeTranslation(-x,-y,-z),
      pose:new Matrix4(),delta:new Matrix4()})
    return bone
  }
  const scapula=joint('scapula',0,0,0)
  const shoulder=joint('humerus',.16,.09,-.08)
  const elbow=joint('radius-ulna',.67,.62,-.25)
  const wrist=joint('carpus',1.14,1.02,-.39)
  const palm=joint('metacarpus',1.55,1.24,-.52)
  const fingers=joint('primaries',2.03,1.35,-.67)
  const q=new Vector3()
  function pose(clock,style,hand){
    const {open,fold,burst,land,incidence}=clock
    const butterfly=style==='butterfly',flutter=style==='flutter'
    const spread=smooth(open/.74)
    const close=(1-spread)*.53+.47*smooth((land-.32)/.68)
    const tuck=fold*(butterfly?.79:flutter?.92:1)
    const drive=wingStroke(clock,style,hand)
    const {top,fore,tip,recover,clap}=drive
    // Keep the humerus high during takeoff. The elbow flexes on recovery,
    // the carpus counter-rotates and the outer fan catches up last.
    scapula.rotation.set(incidence+.13*fore,.12*recover+.18*close,.095*top-.07*tuck)
    shoulder.rotation.set(.10*top-.34*tuck,.24*recover+.33*tuck+.42*close,
      .16+.36*top-.25*recover-.40*tuck-.16*close+.23*burst,'ZXY')
    elbow.rotation.set(-.22*fore+.41*tuck,-.56*recover-.54*tuck,
      -.23-.66*recover+.23*fore-.42*tuck-.38*close,'ZXY')
    wrist.rotation.set(.19*tip-.38*tuck,.56*recover+.46*tuck,
      .17+.76*recover+.34*(fore-top)-.76*tuck+.2*burst,'ZXY')
    palm.rotation.set(.23*tip+.19*tuck,.31*recover+.23*tuck,
      -.16+.34*tip-.38*recover-.26*tuck-.35*burst)
    fingers.rotation.set(.23*tip,.17*recover,.20*(tip-fore)-.18*recover)
    if(butterfly){
      shoulder.rotation.y+=.37*clap
      shoulder.rotation.z+=.13*clap
      elbow.rotation.x+=.39*(fore-tip)
      wrist.rotation.y+=.24*clap
    }
    let previous=null
    for(const j of chain){
      j.bone.updateMatrix()
      if(previous)j.pose.multiplyMatrices(previous,j.bone.matrix)
      else j.pose.copy(j.bone.matrix)
      previous=j.pose
      j.delta.multiplyMatrices(j.pose,j.bind)
    }
    return tip-fore
  }
  // Blend the skin transforms at both ends of each feather independently.
  // Position changes are absolute-time, so a reverse seek has no inertia drift.
  function skin(v,u,direction=false){
    const s=sat(u)*5,i=Math.min(4,Math.floor(s))
    const a=chain[i].delta,b=chain[i+1].delta
    q.copy(v)
    if(direction){v.transformDirection(a);q.transformDirection(b)}
    else{v.applyMatrix4(a);q.applyMatrix4(b)}
    return v.lerp(q,s-i)
  }
  return {pose,skin}
}
