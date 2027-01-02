import {Vector3,Vector4} from 'three'
import {stepPhase} from '../../../shared/meadow/motion.js'
import {skeleton,solve} from '../armature.js'
import {contacts} from '../contact.js'
import {leafHeight,walkLength} from './motion.js'

function tripod(p){
  const planted=new Vector3()
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,side=i%2?1:-1,start=5*i
    const hip=bones[start],knee=bones[start+1],heel=bones[start+2],pad=bones[start+3],toe=bones[start+4]
    const cycles=Math.floor(f.walk),swing=stepPhase(f.walk,row,side)
    const stride=walkLength*((cycles+swing)/p.steps-1)
    const x=(.549-.574*row)*p.size+stride
    const z=(.47+.173*Math.sin(row*1.95))*side*p.size
    const lift=Math.sin(swing*Math.PI)
    const ground=leafHeight(x,z,f.stem)+(.136+.019*(1-row))*lift
    const scale=Math.max(.67,f.scale)
    planted.set(x-f.x,ground-f.y,z-f.z).applyMatrix3(back).multiplyScalar(1/scale)
    hip.set(.292-.278*row,-.043,side*.244)
    toe.set(.339-.517*row-.13*f.leg,-.404-.086*row+.148*f.leg,
      side*(.382+.087*row)+.29*f.sway).lerp(planted,f.plant)
    // The leaf may catch a dangling foot even after the commanded
    // release, especially when loaded. Keep the unilateral contact.
    if(f.scale>.67){
      axis.copy(toe).applyMatrix3(back.transpose()).multiplyScalar(f.scale)
      const gap=axis.y+f.y-leafHeight(f.x+axis.x,f.z+axis.z,f.stem)
      back.transpose()
      if(gap<0)toe.add(bend.set(0,-gap/scale,0).applyMatrix3(back))
    }
    heel.copy(toe)
    // Roll the pads up behind the lifting toe and reach forward before
    // planting it. The tip remains locked during the support phase.
    const roll=lift*(1-2*swing)
    heel.y+=.136+.047*lift+.043*roll
    heel.x+=.12*(row-1)+.068*(1-f.plant)+.083*roll
    heel.z-=.067*side
    bend.set(.81-.87*row,.18,.98*side)
    solve(hip,knee,heel,bend,axis,.297+.028*row,.335+.023*row)
    pad.copy(heel).lerp(toe,.68)
    pad.z+=side*(.036+.035*lift)
    pad.y+=.027*roll
  }
}

export function rig(s,sample){
  const {pose,uniforms,joints,tools,effort}=skeleton(s.own.direction)
  const leaf=new Vector4(),hinges=new Vector4(),f={},step=tripod(s.own),stamp=contacts(uniforms)
  Object.assign(s.uniforms,uniforms,{uLeaf:{value:leaf},uHinges:{value:hinges}})
  return t=>{
    sample(t,f)
    pose(f,step)
    stamp()
    joints.set(f.feel,f.jaw,f.leg,f.plant)
    tools.set(f.left,f.right,f.sweep,f.drive)
    effort.set(f.phase,f.lag,f.bank,f.press)
    hinges.set(f.inner,f.outer,f.fan,f.feed)
    leaf.set(f.stem,f.curl,f.reach,f.x)
    return f
  }
}
