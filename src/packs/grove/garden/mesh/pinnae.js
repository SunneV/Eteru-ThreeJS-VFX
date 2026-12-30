import {rigAt} from '../structure/load.js'
import {weightAt} from '../structure/joints.js'
import {clamp,samplePath,up} from './geometry.js'

// A coconut pinna streams beside the rib. Date leaflets form a stiffer,
// narrower V and the two ranks on a cane palm rise like butterfly wings.
const foliage={
  coconut:{wing:.59,rake:.34,arch:.13,fall:.43,fold:.32,blade:.65},
  date:{wing:.52,rake:.43,arch:.19,fall:.14,fold:.54,blade:.51},
  bottle:{wing:.56,rake:.39,arch:.22,fall:.29,fold:.43,blade:.69},
  areca:{wing:.59,rake:.48,arch:.24,fall:.25,fold:.38,blade:.58},
  bamboo:{wing:.74,rake:.56,arch:.14,fall:.21,fold:.27,blade:.35}
}

function rachis(out,s,guide,rgb,low){
  const sides=low?3:5
  for(const {at,face,cross,t} of guide){
    const r=s.width*(.023-.019*t),rig=rigAt(s,t)
    for(let i=0;i<=sides;i++){
      const a=i*Math.PI*2/sides
      const normal=cross.clone().multiplyScalar(Math.cos(a)).addScaledVector(face,Math.sin(a))
      const p=at.clone().addScaledVector(normal,r)
      const cover=clamp(normal.y)*.71
      const id=out.point(p,normal,i/sides,t,3,s.shade+.12-.13*t,weightAt(s,t),cover,rgb,rig)
      if(i&&t)out.stitch(id,sides+1)
    }
  }
}

export function pinnae({s,out,rgb,lod,random,fullness=1}){
  const {count,width,pinnae,shade,flex}=s
  const leaf=foliage[pinnae],low=lod>1
  const bamboo=pinnae==='bamboo'
  const spacing=bamboo?[1,.74,.49,.33]:[1,.76,.61,.41]
  const n=Math.max(bamboo?3:6,Math.round(count*spacing[lod]*fullness))
  const guide=samplePath(s.path,n,s.side),phase=6.28*random()
  const step=s.length/n,bends=(bamboo?[3,3,2,2]:[5,4,3,2])[lod],edges=low?[-1,1]:[-1,0,1]
  const spiral=.55*random()-.275
  for(const node of guide){
    node.cross.applyAxisAngle(node.axis,spiral*node.t+.11*Math.sin(phase+node.t*5))
    node.face.crossVectors(node.cross,node.axis)
  }
  rachis(out,s,guide,rgb,low)
  for(const {at,axis,t,cross,face} of guide){
    if(!t)continue
    const belly=Math.sin((.08+.91*t)*Math.PI)**.62
    const rank=Math.cos(t*15+phase)
    const length=width*belly
    const rig=rigAt(s,t),weight=weightAt(s,t)
    for(const sign of [-1,1]){
      const wing=length*leaf.wing*(.82+.26*random()+.068*sign*rank)
      const lift=length*(leaf.arch+.08*rank+.16*(random()-.5))
      const fall=length*leaf.fall*(.76+.51*random())
      const sweep=pinnae==='areca'?.32:pinnae==='date'?.39:.47
      const reach=length*(leaf.rake+.19*t+.137*random())+step*.67+width*sweep*t**6
      const gauge=step*leaf.blade*(.86+.32*random())*belly**.43
      const roll=.45*(random()-.5)+sign*.16*rank
      const tone=shade+.121*(random()-.5)+.043*rank
      const skew=(bamboo?.233:.07)*step*sign
      for(let j=0;j<=bends;j++){
        const u=j/bends,wave=Math.sin(Math.PI*u),arc=u*(2-u)
        const center=at.clone().addScaledVector(axis,reach*u+skew*arc)
          .addScaledVector(cross,sign*wing*(.28*arc+.72*u))
          .addScaledVector(face,lift*wave).addScaledVector(up,-fall*u*u)
        const normal=face.clone().addScaledVector(cross,sign*(.9*u-.45+roll))
          .addScaledVector(axis,.49*u-.22).normalize()
        const half=gauge*(.13*arc+.87*wave**.52)
        for(const edge of edges){
          const p=center.clone().addScaledVector(axis,edge*half)
            .addScaledVector(cross,-sign*edge*half*.44)
            .addScaledVector(normal,half*((1-Math.abs(edge))*leaf.fold+edge*roll*u))
          const norm=normal.clone().addScaledVector(axis,edge*leaf.fold)
            .addScaledVector(cross,-edge*sign*.24).normalize()
          const ink=tone+.14*u-.12+.041*edge
          const cover=u?clamp(1.11*norm.y-.028)*(.96-.52*u**3)*(1-.15*t**4):clamp(face.y)*.71
          const id=out.point(p,norm,(edge+1)*.5,u,3,ink,weight+flex*.35*u,cover,rgb,rig)
          if(j&&edge>-1)out.stitch(id,edges.length)
        }
      }
    }
  }
}
