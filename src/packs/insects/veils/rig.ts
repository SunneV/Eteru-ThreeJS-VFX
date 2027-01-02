import {Vector3,Vector4} from 'three'
import {skeleton,solve} from '../armature.js'
import {smooth,stepPhase,mix} from '../../../shared/meadow/motion.js'
import {builds,height} from './motion.js'
import {cues} from './scores.js'
import {hip as rootOf} from './thorax.js'
import {buildsOf} from './anatomy.js'
import {hinges} from './strokes.js'
import {contacts} from '../contact.js'

export function grip(form,t,row){
  const {land,lift}=cues[form]
  const lead=form==='emperor'?.073:form==='demoiselle'?.056:.031
  return smooth(land-.31,land-lead*(2-row),t)*(1-smooth(lift+.034*row,lift+.28,t))
}

function step(form,walk,row,side){
  if(form==='lacewing')return stepPhase(walk,row,side)
  // The emperor replaces a pair of opposed grips in sequence. The
  // demoiselle shifts the near side first, then draws up the rear feet.
  const second=Number((side>0)!==(form==='emperor'&&row===1))
  const at=form==='emperor'?.037+.308*row+.115*second:.027+.471*second+.099*row
  return smooth(at,at+(form==='emperor'?.184:.284),walk-Math.floor(walk))
}

// Parallel-transport the preferred bend from a vertical limb. Simply
// projecting it can flip a knee as a planted foot passes under the hip.
function carryPole(axis,bend){
  const lateral=axis.x*bend.x+axis.z*bend.z
  const twist=lateral/Math.max(.5,1-axis.y)
  bend.x-=twist*axis.x
  bend.z-=twist*axis.z
  bend.y+=lateral
}

// Each row runs from forelegs to hindlegs. Spreads are relative to the
// blade width. Fixed leg lengths live in thorax space, like the hip sockets.
const stance={
  emperor:{x:[.449,.062,-.325],spread:[.934,1.13,.934],width:.261,rise:.103,
    femur:[.286,.32,.354],foot:.128,claw:.085},
  demoiselle:{x:[.467,.021,-.318],spread:[.812,1.13,.934],width:.309,rise:.094,
    femur:[.281,.315,.349],foot:.113,claw:.085},
  lacewing:{x:[.593,-.039,-.671],spread:[.934,1.295,.934],width:.523,rise:.147,
    femur:[.365,.355,.421],foot:.137,claw:.092}
}

// An ankle can extend towards the hip as the load rolls forward. Keep
// both parts of the tarsus at their own lengths, even during a catch.
function articulate(bones,k,form,side,row,f,roll,hold,bend,axis){
  const hip=bones[k],knee=bones[k+1],heel=bones[k+2],pad=bones[k+3],toe=bones[k+4]
  const lace=form==='lacewing',rush=form==='emperor'
  const {femur,foot,claw}=stance[form]
  const bone=femur[row],shin=bone*1.117
  const reach=axis.subVectors(hip,toe).length()
  axis.normalize()
  const extend=smooth(bone+shin-.104,bone+shin+.126,reach)
  const span=mix((lace?.119:.139)+.009*row+.012*f.basket,foot+claw-.006,extend)
  const carry=row===1?f.feed:0
  heel.set(.106*(row-1)+.068*roll-.088*f.basket,.094+.031*hold-.098*carry,
    side*((rush?.029:-.026)*hold+(.072+.039*(row-1))*f.basket-.057*carry))
  heel.normalize().lerp(axis,extend).setLength(span).add(toe)
  if(row===0){
    // Carry the elbow forward as the middle foot passes. On an outward
    // step the tibia must instead clear the eye as the head turns.
    const forward=heel.x-.714*Math.abs(heel.z)
    const pole=lace?.188+.143*hold*smooth(.012,.118,forward):.377
    bend.set(pole,lace?-.253:-.682+(rush?.451:.267)*hold+.179*f.feed,side)
  }else if(lace){
    axis.subVectors(heel,hip).normalize()
    const spread=side*axis.z
    const arc=row===1?-.282:-.31
    // A folded middle leg clears the rear coxa on the inside of a turn.
    const tuck=row===1?.193*(1-hold):0
    bend.set(arc*spread,.344+.073*axis.y,side*(tuck-arc*axis.x))
  }else{
    bend.set(.51-.77*row,-.171-.143*f.basket-.334*carry,.745*side)
    carryPole(axis.subVectors(heel,hip).normalize(),bend)
  }
  solve(hip,knee,heel,bend,axis,bone,shin)
  bend.set(.239*(1-row),0,side)
  carryPole(axis.subVectors(toe,heel).normalize(),bend)
  solve(heel,pad,toe,bend,axis,foot,claw)
}

// The middle tarsi carry the midge. The front pair guards it until
// the labrum takes the catch. Follow the same nod, turn and counter-roll
// as the head in body.js, without any dependence on the previous frame.
export function mandibles(f,point,take=0){
  const base=buildsOf.emperor.neck
  const arm=.568-base-.013*take,y=-.209+.077*take
  const x=arm*Math.cos(f.nod)-y*Math.sin(f.nod)
  const low=arm*Math.sin(f.nod)+y*Math.cos(f.nod)
  const z=x*Math.sin(f.look),roll=-.628*f.bank
  return point.set(base+x*Math.cos(f.look),
    low*Math.cos(roll)-z*Math.sin(roll),z*Math.cos(roll)+low*Math.sin(roll))
}

function gather(toe,side,row,f,goal){
  if(f.feed<=0)return
  mandibles(f,goal)
  if(row===0){
    goal.x+=.217
    goal.y-=.092
    goal.z=goal.z*.22+.218*side
  }else if(row===1)goal.z+=.038*side
  else{
    goal.x-=.317
    goal.y-=.326
    goal.z=goal.z*.17+.144*side
  }
  toe.lerp(goal,f.feed)
}

function feet(form,p){
  const planted=new Vector3()
  const {start,finish}=builds[form],lace=form==='lacewing',rush=form==='emperor'
  const {width,rise,x:offset,spread}=stance[form]
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,side=i%2?1:-1,k=i*5
    const hip=bones[k],toe=bones[k+4]
    const swing=step(form,f.walk,row,side)
    const stride=mix(start,finish,(Math.floor(f.walk)+swing)/p.steps)
    const up=Math.sin(swing*Math.PI),hold=grip(form,f.time,row)
    const x=stride+offset[row]*p.size
    const z=side*p.size*(spread[row]*width)
    const y=height(form,x,z,f)+up*rise
    const scale=Math.max(.56,f.scale)
    planted.set(x-f.x,y-f.y,z-f.z).applyMatrix3(back).multiplyScalar(1/scale)
    rootOf(form,row,side,hip)
    if(lace)toe.set(.407-.451*row-.06*f.feel,-.492-.095*row+.06*f.feel,side*(.138+.107*row)+.17*f.sway)
    else{
      const gathering=f.basket,scoop=Math.sin(gathering*Math.PI)
      const furl=smooth(.08,.81,1-f.plant)*(1-gathering)
      toe.set(mix(.354-.262*row,.557-.163*row,gathering)+.108*scoop+.034*furl,
        -.421-.082*row-.032*gathering-.147*scoop+.052*furl,
        side*(.184+.036*row-.147*gathering+.182*scoop-.1*furl)+.139*f.sway*(1-gathering))
      if(rush&&row===1)toe.z-=side*.031*gathering
      if(rush)gather(toe,side,row,f,bend)
    }
    toe.lerp(planted,hold)
    // Project in world Y, including the instant the unloaded blade kicks up.
    if(f.scale>.56){
      axis.copy(toe).applyMatrix3(back.transpose()).multiplyScalar(f.scale)
      back.transpose()
      const a=axis.x+f.x,b=axis.z+f.z
      const gap=axis.y+f.y-height(form,a,b,f)
      if(gap<0&&a>-2.4&&a<1.88&&Math.abs(b)<width*1.67)
        toe.add(bend.set(0,-gap/scale,0).applyMatrix3(back))
    }
    articulate(bones,k,form,side,row,f,up*(1-2*swing),hold,bend,axis)
  }
}

// The newest egg and the ovipositor share this point until the silk sets.
export function cradle(p,f,out){
  const x=.61-(.23+buildsOf.lacewing.length*p.length)*p.size,z=.119
  const y=height('lacewing',x,z,f)+.036
  return out.set(x,y+.422*f.draw,z)
}

export function rig(form,p,sample){
  const skin=skeleton(p.direction),locate=feet(form,p),f:Partial<Record<'time'|'look'|'nod'|'feel'|'probe'|'tail'|'tip'|'rudder'|'sway'|'phase'|'flex'|'bank'|'drive'|'stem'|'curl'|'x'|'y'|'z'|'scale'|'plant'|'fold'|'draw',number>>={}
  const wings=hinges(form,p)
  const leaf=new Vector4(),tail=new Vector3(),tip=new Vector3()
  const uniforms:Record<string,import('three').IUniform>={...skin.uniforms,...wings.uniforms,uLeaf:{value:leaf},uPin:{value:tail}}
  if(form==='lacewing')uniforms.uStalk={value:tip}
  const stamp=contacts(uniforms)
  function pose(t){
    sample(t,f)
    f.time=t
    skin.pose(f,locate)
    stamp()
    skin.joints.set(f.look,f.nod,f.feel,f.probe)
    skin.tools.set(f.tail,f.tip,f.rudder,f.sway)
    skin.effort.set(f.phase,f.flex,f.bank,f.drive)
    wings.pose(f)
    leaf.set(f.stem,f.curl,1,f.x)
    if(form==='lacewing'){
      cradle(p,f,tip)
      tip.x*=p.direction
      tail.set(tip.x-f.x*p.direction,tip.y-f.y,tip.z-f.z)
      const rotation=uniforms.uAttitude.value
      tail.applyMatrix3(rotation.transpose()).multiplyScalar(1/Math.max(.56,f.scale))
      rotation.transpose()
    }
    return f
  }
  return {uniforms,pose}
}
