import {stage,rig} from '../work.js'
import {motion,minim,stride} from './motion.js'
import {ant} from './ant.js'
import {sap} from './sap.js'
import {leaf} from './leaf.js'

export {plan} from './motion.js'
export default stage(motion,s=>{
  const p=s.own,skin=rig(s,stride(p),['uCut','uHaul','uSail','uMinim'])
  const mount={...s,own:{...p,direction:1},uniforms:{...s.uniforms}}
  const rider=rig(mount,stride(p,true),[])
  const small:Partial<Record<'walk'|'sag'|'pitch'|'bank'|'x'|'y'|'z',number>>={}
  leaf(s)
  sap(s)
  ant(s,false)
  ant(mount,true)
  return (f,contact)=>{
    skin.pose(f)
    skin.joints.set(f.head,f.jaw,f.tail,f.scan)
    skin.uCut.set(f.sag,f.cut,f.yaw,f.ride)
    skin.uHaul.set(f.haulX,f.haulY,f.haulZ,f.bend)
    skin.uSail.set(f.lean,f.twist,f.roll,f.load)
    small.walk=f.ride
    small.sag=f.sag
    minim(p,small,f.sag)
    small.pitch+=.246*f.load
    small.bank-=.187*f.load
    rider.pose(small)
    rider.joints.set(-.087+.164*Math.sin(6.327*f.t)-.26*f.load,.127*Math.sin(16.33*f.t),
      .193*Math.cos(8.13*f.t)+.218*f.load,.287*Math.cos(7.783*f.t))
    skin.uMinim.set(small.x,small.y,small.z,p.minim)
    contact[0]=p.direction*(f.x+f.dx)
    contact[1]=f.y+f.dy
    contact[2]=f.z+f.dz
  }
})
