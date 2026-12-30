import {rigAt} from '../structure/load.js'
import {weightAt} from '../structure/joints.js'
import {samplePath,tau,up,vec} from './geometry.js'

// Leaves wind around a catkin-like twig. Each emerges from the shared spine
// before bending out and down. Broad leaves twist around their own midrib.
export function pendant({out,s,rgb,random,lod,density,share,refined}){
  const {path,width,side,shade=0,form,flex=.88}=s
  const thin=form==='trail',larch=form==='needle'
  // A weeping birch carries shorter, broader triangles than the oval
  // beech blades. Both keep the same articulated twig and gust phase.
  const birch=refined&&s.style==='youngii'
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
      // Opposite leaves form a ladder down a pendulous shoot. Stagger the
      // nodes along the visible centre line and turn each pair as it ages.
      const offset=refined?(dir>0?.48+.33*random():.18*random()):0
      const node=refined?at.clone().lerp(guide[i+1].at,offset):at
      const age=t+offset/n
      const torsion=refined?.63*Math.sin(start+age*7.7)+age*.81:0
      const angle=start+2.39996*i+dir*(1.39+.32*random())+torsion
      const lateral=cross.clone().applyAxisAngle(axis,angle)
      const blade=axis.clone().cross(lateral)
      const scale=(1-.48*age*age)*(.68+.56*random())
      const drift=refined?(.41+.59*random())*(1-.46*age):0
      const reach=scale*width*(larch?.59:.48)
      const len=Math.min(length*(1-age)+.03,width*(thin?.97:birch?.646:.70)*scale*(1+.31*drift))
      const size=width*(thin?.103:larch?.165:birch?.246:.174)*scale*(lod<2?1:1.51)
      const gain=shade+.28*(random()-.5)+.08*age
      const rootWeight=weightAt(s,age)
      const turn=random()-.5
      // Each folded blade contains a curved margin cut by the material.
      // Its kind carries the number of segments so the projected width
      // follows the same contour at either level of detail.
      const botanical=refined&&!larch
      const kind=botanical?(thin?6:birch?8:7)+(cuts===2?.25:0):larch?1:thin?2:0
      for(let j=0;j<=cuts;j++){
        const u=j/cuts,arch=Math.sin(Math.PI*u)
        const center=node.clone().addScaledVector(lateral,reach*(1-(1-u)**1.85))
        if(refined)center.addScaledVector(blade,turn*reach*.66*u*u)
          .addScaledVector(up,len*drift*(.21*arch-.29*u*u))
        center.addScaledVector(axis,len*u*.55).addScaledVector(up,-len*u*u*.51)
        const normal=lateral.clone().addScaledVector(up,.04+.62*(1-u)).normalize()
        const tangent=blade.clone().applyAxisAngle(axis,turn*u*(1+drift))
        if(refined)normal.addScaledVector(blade,-turn*u*(1+drift)).addScaledVector(axis,drift*(.51-u)).normalize()
        for(const d of [-1,1]){
          const belly=refined?arch**.77*(.82+.34*u):arch
          const span=botanical?j===0||j===cuts?.43:1:.04+.95*belly
          const p=center.clone().addScaledVector(tangent,size*d*span)
          const face=refined?normal.clone().addScaledVector(tangent,.31*d*belly).normalize():normal
          const id=out.point(p,face,(d+1)*.5,u,kind,gain+.08*u,rootWeight+.21*flex*u,
            .06+face.y*.29,rgb,rigAt(s,age))
          if(d===1&&j)out.stitch(id,2)
        }
      }
    }
  }
}
