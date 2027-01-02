import {Vector3,Vector4} from 'three'
import {stepPhase,smooth} from '../../../shared/meadow/motion.js'
import {skeleton,solve} from '../armature.js'
import {contacts} from '../contact.js'
import {fans} from './fan.js'
import {shoulders} from './shoulder.js'
import {profiles} from './profiles.js'
import {cues} from './scores.js'
import {perchFor,contact} from './motion.js'

function tripod(form,p){
  const cue=cues[form],profile=profiles[form],floor=perchFor(form)
  const {hip,half,step,ground}=profile
  const planted=new Vector3()
  const lateral=half*p.width
  const reach=hip+(form==='firefly'?.488:.614)
  const tuck=form==='firefly'?.051:form==='rhinoceros'?.157:.114
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,side=i%2?1:-1,start=5*i
    const hipJoint=bones[start],knee=bones[start+1],heel=bones[start+2],pad=bones[start+3],toe=bones[start+4]
    const swing=stepPhase(f.walk,row,side)
    const stride=cue.run*((Math.floor(f.walk)+swing)/p.steps-1)
    const place=reach*(1-row)-.047*row+(row===2&&!profile.wood?.161:0)
    const x=place*p.size+stride
    const splay=row===1?.061:profile.wood?.048:0
    const z=(lateral+.087+splay+.127*Math.sin(row*1.713))*side*p.size
    const lift=Math.sin(swing*Math.PI),high=floor(x,z,f.stem)+step*lift*(profile.wood?1:.839)
    const scale=Math.max(.65,f.scale)
    planted.set(x-f.x,high-f.y,z-f.z).applyMatrix3(back).multiplyScalar(1/scale)
    hipJoint.set(hip*(1-row),-.117,side*lateral*(row===1?.79:.736))
    // Front claws clear first. The rear pair trails the stroke for an
    // extra beat before tucking in. Extend again ahead of touchdown.
    const delay=.057*row
    const fold=1-smooth(cue.land-.592+delay,cue.land-.263+delay,f.t)+
      smooth(cue.lift+.081+delay,cue.lift+.454+delay,f.t)
    const trail=fold*(.091+.073*row+.039*Math.sin(f.phase-.71*row))
    const drag=.183*row+.148*f.leg+trail
    const height=-ground+.015-.061*row+.114*f.leg+tuck*fold
    const spread=lateral*(.971+.126*row-.069*fold)+.113+.038*side*f.bank
    toe.set(hip*(1-row)+.087-drag,height,side*spread+.097*f.sway)
      .lerp(planted,contact(f.t,row,cue))
    // Reject a foot below the moving perch even after its nominal release.
    if(f.scale>.65){
      axis.copy(toe).applyMatrix3(back.transpose()).multiplyScalar(f.scale)
      const gap=axis.y+f.y-floor(f.x+axis.x,f.z+axis.z,f.stem)
      back.transpose()
      if(gap<0)toe.add(bend.set(0,-gap/scale,0).applyMatrix3(back))
    }
    const roll=lift*(1-2*swing)
    heel.copy(toe)
    heel.y+=.113-.042*lift+.023*roll
    heel.x+=(.201+.049*row)*(row-1)+.091*(1-f.plant)+.083*roll
    // Let the tarsus roll about its planted tip. The coxa limits how
    // tightly the shin can fold underneath a banking thorax.
    heel.z=side*Math.max(side*heel.z-.089-.057*lift,side*hipJoint.z+.094)
    heel.y=Math.max(toe.y+.059-.033*lift,Math.min(heel.y,hipJoint.y-.101))
    // Give each knee a distinct plane of flexion. An outward-only pole
    // aligns with a rising ankle and flips the joint across the shell.
    bend.set(.356-.391*row-.042*fold,.369+.046*fold,side*(.892-.097*fold))
    const long=.181+.201*ground+.228*lateral+.018*row
    solve(hipJoint,knee,heel,bend,axis,long,long+.054)
    pad.copy(heel).lerp(toe,.654)
    pad.z+=side*(.041+.035*lift)
    pad.y+=.018+.032*roll
  }
}

// Lamp centre in body coordinates matches the two abdominal ventrites.
// Keep the offset in one place for the glow, branch lighting and scene lamp.
function placeLamp(f,uniforms,lamp){
  const chest=uniforms.uChest.value
  const {x,y,z}=lamp.set(-1.414*f.length,-.103+.543*f.tail,0)
    .applyMatrix3(uniforms.uAttitude.value).multiplyScalar(f.scale)
  lamp.set(x+chest.x,y+chest.y,z+chest.z)
}

export function rig({own,uniforms,record:{form}},sample){
  const {pose,uniforms:cells,joints,tools,effort}=skeleton(own.direction)
  const leaf=new Vector4(),hinges=new Vector4(),lamp=new Vector3(),f:Partial<Record<'t'|'length'|'left'|'right'|'prime'|'phase'|'feel'|'jaw'|'gap'|'tail'|'sweep'|'drive'|'lag'|'bank'|'flash'|'inner'|'outer'|'clearance'|'plant'|'stem'|'curl'|'reach'|'x'|'scale',number>>={},step=tripod(form,own)
  const {length,half,rise,neck}=profiles[form]
  const shell=new Vector4(length,half,rise,neck)
  const cases=shoulders(form,profiles[form],own,uniforms)
  const fan=fans(form,profiles[form],own,uniforms)
  const stamp=contacts(cells)
  uniforms.uNod={value:0}
  Object.assign(uniforms,cells,{uLeaf:{value:leaf},uPerch:{value:leaf},uHinges:{value:hinges},uShell:{value:shell},uLamp:{value:lamp}})
  return t=>{
    sample(t,f)
    f.t=t
    f.length=own.length
    pose(f,step)
    const lift=.5*(f.left+f.right)
    uniforms.uNod.value=-.046*lift-.028*Math.sin(Math.PI*lift)+.012*f.prime*Math.sin(f.phase)
    cases(f)
    fan(f)
    stamp()
    joints.set(f.feel,f.jaw,f.gap,f.tail)
    tools.set(f.left,f.right,f.sweep,f.drive)
    effort.set(f.phase,f.lag,f.bank,f.flash)
    hinges.set(f.inner,f.outer,f.clearance,f.plant)
    leaf.set(f.stem,f.curl,f.reach,f.x)
    if(form==='firefly')placeLamp(f,uniforms,lamp)
    return f
  }
}
