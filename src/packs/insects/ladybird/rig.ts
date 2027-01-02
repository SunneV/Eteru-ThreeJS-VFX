import {Vector3,Vector4} from 'three'
import {smooth,stepPhase} from '../../../shared/meadow/motion.js'
import {skeleton,solve} from '../armature.js'
import {contacts} from '../contact.js'
import {leafHeight,supportAt,walkLength} from './motion.js'
import {land,lift} from './score.js'

function tripod(p){
  const planted=new Vector3()
  return (i,f,bones,back,bend,axis)=>{
    const row=i>>1,side=i%2?1:-1,start=5*i
    const hip=bones[start],knee=bones[start+1],heel=bones[start+2],pad=bones[start+3],toe=bones[start+4]
    const cycles=Math.floor(f.walk),swing=stepPhase(f.walk,row,side)
    const stride=walkLength*((cycles+swing)/p.steps-1)
    const x=(.549-.574*row)*p.size+stride
    const z=(.668+.189*Math.sin(row*1.738))*side*p.size
    const rise=Math.sin(swing*Math.PI)
    const ground=leafHeight(x,z,f.stem)+(.102+.014*(1-row))*rise
    const scale=Math.max(.67,f.scale)
    planted.set(x-f.x,ground-f.y,z-f.z).applyMatrix3(back).multiplyScalar(1/scale)
    hip.set(.292-.278*row,-.11,side*(.489+.113*Math.sin(1.47*row))*p.width)
    const reach=land-.048+.024*row,leave=lift+.019*row
    const grip=smooth(reach-.168,reach,f.t)*(1-smooth(leave,leave+.172+.023*row,f.t))
    const fold=1-smooth(land-.512,land-.225,f.t)+smooth(leave+.121,leave+.531,f.t)
    toe.set(.339-.517*row-.13*f.leg-(.077+.047*row)*fold,-.404-.076*row+.108*f.leg+.128*fold,
      side*(.601+.038*row-.041*fold)+.123*f.sway).lerp(planted,grip)
    // The leaf may catch a dangling foot even after the commanded
    // release, especially when loaded. Keep the unilateral contact.
    if(f.scale>.67){
      axis.copy(toe).applyMatrix3(back.transpose()).multiplyScalar(f.scale)
      const gap=axis.y+f.y-supportAt(f.x+axis.x,f.z+axis.z,f.stem)
      back.transpose()
      if(gap<0)toe.add(bend.set(0,-gap/scale,0).applyMatrix3(back))
    }
    heel.copy(toe)
    // Roll the pads up behind the lifting toe and reach forward before
    // planting it. The tip remains locked during the support phase.
    const roll=rise*(1-2*swing)
    heel.y+=.113-.036*rise+.021*roll
    heel.x+=.12*(row-1)+.068*(1-f.plant)+.083*roll
    heel.z=side*Math.max(side*heel.z-.073-.046*rise,side*hip.z+.077)
    heel.y=Math.max(toe.y+.058-.029*rise,Math.min(heel.y,hip.y-.087))
    bend.set(.178-.24*row,.11,side*.938)
    solve(hip,knee,heel,bend,axis,.342+.024*row,.372+.023*row)
    pad.copy(heel).lerp(toe,.68)
    pad.z+=side*(.036+.035*rise)
    pad.y+=.027*roll
  }
}

export function rig(s,sample){
  const {pose,uniforms,joints,tools,effort}=skeleton(s.own.direction)
  const leaf=new Vector4(),hinges=new Vector4(),f:Partial<Record<'t'|'feel'|'jaw'|'leg'|'plant'|'left'|'right'|'sweep'|'drive'|'phase'|'lag'|'bank'|'press'|'inner'|'outer'|'fan'|'feed'|'stem'|'curl'|'reach'|'x'|'scale',number>>={},step=tripod(s.own),stamp=contacts(uniforms)
  Object.assign(s.uniforms,uniforms,{uLeaf:{value:leaf},uHinges:{value:hinges}})
  return t=>{
    sample(t,f)
    f.t=t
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
