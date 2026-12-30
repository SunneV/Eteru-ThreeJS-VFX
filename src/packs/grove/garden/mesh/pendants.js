import {rigAt} from '../structure/load.js'
import {weightAt} from '../structure/joints.js'
import {samplePath,tau,up,vec} from './geometry.js'

// Leaves wind around a catkin-like twig. Each emerges from the shared spine
// before bending out and down. Broad leaves twist around their own midrib.
export function pendant({out,s,rgb,random,lod,density,share}){
  const {path,width,side,shade=0,form,flex=.88}=s
  const thin=form==='trail',larch=form==='needle'
  const start=random()*tau
  const n=Math.max(lod>1?4:6,Math.round((s.count??20)*share*(.78+.22*density)))
  const cuts=lod<2?3:2
  const length=vec(path[0]).distanceTo(vec(path.at(-1)))
  const guide=samplePath(path,n,side)
  for(const {at,t,cross,face} of guide){
    for(const dir of [-1,1]){
      const root=at.clone().addScaledVector(cross,width*.019*dir*(1-t*.76))
      const id=out.point(root,face,(dir+1)*.5,t,0,shade-.16,weightAt(s,t),.074,rgb,rigAt(s,t))
      if(dir===1&&t)out.stitch(id,2)
    }
  }
  for(const [i,{at,t,cross,axis}] of guide.entries()){
    if(i===n)continue
    for(const dir of [-1,1]){
      const angle=start+2.39996*i+dir*(1.39+.32*random())
      const lateral=cross.clone().applyAxisAngle(axis,angle)
      const blade=axis.clone().cross(lateral)
      const scale=(1-.48*t*t)*(.68+.56*random())
      const reach=scale*width*(larch?.59:.48)
      const len=Math.min(length*(1-t)+.03,width*(thin?.97:.70)*scale)
      const size=width*(thin?.103:larch?.165:.174)*scale*(lod<2?1:1.51)
      const gain=shade+.28*(random()-.5)+.08*t
      const rootWeight=weightAt(s,t)
      const turn=random()-.5
      for(let j=0;j<=cuts;j++){
        const u=j/cuts,arch=Math.sin(Math.PI*u)
        const center=at.clone().addScaledVector(lateral,reach*(1-(1-u)**1.85))
          .addScaledVector(axis,len*u*.55).addScaledVector(up,-len*u*u*.51)
        const normal=lateral.clone().addScaledVector(up,.04+.62*(1-u)).normalize()
        const tangent=blade.clone().applyAxisAngle(axis,turn*u)
        for(const d of [-1,1]){
          const p=center.clone().addScaledVector(tangent,size*d*(.04+.95*arch))
          const id=out.point(p,normal,(d+1)*.5,u,larch?1:thin?2:0,gain+.08*u,rootWeight+.21*flex*u,
            .06+normal.y*.29,rgb,rigAt(s,t))
          if(d===1&&j)out.stitch(id,2)
        }
      }
    }
  }
}
