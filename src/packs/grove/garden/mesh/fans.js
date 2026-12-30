import {rigAt} from '../structure/load.js'
import {weightAt} from '../structure/joints.js'
import {clamp,samplePath,up,vec} from './geometry.js'

// A palmate leaf opens around a short hinge. The ridges meet near the
// petiole, split at unequal lengths and bend independently at the tips.
export function fan({out,rgb,random,lod,s}){
  const {path,side,shade=0,flex=.88,width,drape=.26}=s
  const {at,axis,cross,face}=samplePath(path,2,side)[0]
  const length=vec(path.at(-1)).distanceTo(at)
  const span=Math.min(1.63,Math.asin(Math.min(.998,width*.5/length)))
  const n=Math.max(7,Math.round((s.count??20)*[1,.86,.54,.39][lod]))
  const step=span*2/n,nodes=lod>1?[0,.56,.82,1]:[0,.30,.56,.72,.87,1]
  if(face.y<0)face.negate()
  for(let i=0;i<n;i++){
    const a=step*(i+.5)-span,drop=drape*(.42+.91*random()),split=.39+random()*.41
    const radius=length*(1-.19*(a/span)**4)*(.77+random()*.31)
    const exposure=shade+random()*.104-.035,spin=random()-.5
    for(const t of nodes){
      const cut=clamp((t-split)/(1-split))
      const hinge=clamp((t-.53)/.47)**2
      for(let j=-1;j<=1;j++){
        const angle=a+j*step*.53*(1-.9*cut*cut)
        const ray=axis.clone().multiplyScalar(Math.cos(angle)).addScaledVector(cross,Math.sin(angle))
        const p=at.clone().addScaledVector(ray,radius*(t-hinge*drop*.22))
        p.y-=radius*(drop*hinge*.27+t*t*.065)
        const rib=(1-Math.abs(j))*.053*Math.sin(Math.PI*t)+t*t*.05*spin
        p.addScaledVector(face,length*rib)
        const norm=face.clone().addScaledVector(cross,.51*j+.28*spin*t).addScaledVector(axis,drop*hinge+t*.12).normalize()
        const cover=clamp(norm.y*.61+.18-cut*.31)
        const id=out.point(p,norm,(j+1)*.5,t,3,exposure-j*.043+.18*t-.10,weightAt(s,t)+Math.abs(j)*.04*flex*t,cover,rgb,rigAt(s,t))
        if(t&&j>-1)out.stitch(id,3)
      }
    }
  }
}

export function blade({out,rgb,random,lod,s}){
  const {form,path,side,width,shade=0,flex=.86}=s
  const large=form==='blade',n=large?[36,26,11,7][lod]:[9,7,4,3][lod]
  const guide=samplePath(path,n,side)
  const count=large&&lod<2?5:3
  const sign=guide[0].face.dot(up)<0?-1:1
  const twist=random()-.5
  for(const {at,axis,t,cross,face} of guide){
    const norm=face.clone().multiplyScalar(sign)
    const profile=large?Math.sin(Math.PI*(.04+t*.96))**.45:(.59+.47*Math.sin(t*4.4))*(1-t**4)
    for(let i=0;i<count;i++){
      const d=i/(count-1)*2-1,edge=Math.abs(d)
      const tear=large&&edge>.9&&random()<.16&&t>.08?random()*.55:0
      const curl=edge*edge*(.13+.054*Math.sin(t*14+d*twist))+twist*t*d*.26
      const p=at.clone().addScaledVector(cross,d*width*profile*.5*(1-tear))
        .addScaledVector(norm,curl*width*profile).addScaledVector(axis,(large?.2:.052)*edge*width*profile)
      const normal=norm.clone().addScaledVector(cross,-d*.54-t*twist).normalize()
      const id=out.point(p,normal,(d+1)*.5,t,large?4:3,shade,weightAt(s,t)+.12*edge*flex*t,clamp(.17+normal.y*.74),rgb,rigAt(s,t))
      if(i&&t)out.stitch(id,count)
    }
  }
}
