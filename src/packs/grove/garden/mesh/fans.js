import {rigAt} from '../structure/load.js'
import {weightAt} from '../structure/joints.js'
import {clamp,samplePath,up,vec} from './geometry.js'

// On a costapalmate leaf each pleat shares both seams with its neighbours
// until it tears free. The raised midrib and rolled edges curl as a unit.
function pleatedFan({out,rgb,random,lod,s}){
  const {path,side,shade,flex,aperture,drape}=s
  const {at,axis,cross,face}=samplePath(path,2,side)[0]
  if(face.y<0)face.negate()
  const length=vec(path.at(-1)).distanceTo(at)
  const n=Math.max(7,Math.round(s.count*[1,.85,.67,.47][lod]))
  const nodes=lod>1?[0,.37,.61,.83,1]:[0,.21,.38,.51,.63,.74,.84,.93,1]
  const phase=random()*6.28,roll=.21+.23*random(),curl=random()*.33-.165
  let left=-1
  for(let i=0;i<n;i++){
    const right=i===n-1?1:(2*i+2+.86*random()-.43)/n-1
    const mid=(left+right)*.5,split=.4+random()*.32
    const tear=random()<.14 ? .18 : 0,tip=.04+random()*.22+tear
    const twist=(random()-.5)*.24,light=shade+.094*random()-.034
    for(const t of nodes){
      const cut=clamp((t-split)/(1-split)),free=cut*cut
      const rig=rigAt(s,t),flexion=weightAt(s,t)
      for(let j=-1;j<=1;j++){
        const u=(j<0?left:j?right:mid)*(1-free*.91)+mid*free*.91
        const a=u*aperture+twist*free,arc=Math.cos(a),flank=Math.sin(a)
        const ray=axis.clone().multiplyScalar(arc).addScaledVector(cross,flank)
        const radius=length*(1-.19*u*u+.058*Math.sin(6*u+phase)+.046*Math.cos(11*u-phase))
        const fold=(right-left)*aperture*.28*(1-Math.abs(j))*Math.sin(Math.PI*t)
        const camber=(.11-roll*u*u+curl*u)*t*t
        const hang=drape*(.36+.35*u*u)*t*t+tip*.43*free
        const p=at.clone().addScaledVector(ray,radius*(t-tip*free*.34))
          .addScaledVector(face,length*(fold+camber+.058*Math.sin(Math.PI*t)))
          .addScaledVector(up,-length*hang)
        const norm=face.clone().addScaledVector(cross,.49*j*arc+(2*roll*u-curl)*t)
          .addScaledVector(axis,-.49*j*flank).addScaledVector(ray,1.52*hang-.15*Math.cos(t*Math.PI)).normalize()
        const cover=clamp(norm.y*.61+.18-cut*.31)
        const id=out.point(p,norm,(1+j)*.5,t,3,light+.18*t-j*.061-.06,flexion+flex*.06*free,cover,rgb,rig)
        if(t&&j>-1)out.stitch(id,3)
      }
    }
    left=right
  }
}

// A palmate leaf opens around a short hinge. The ridges meet near the
// petiole, split at unequal lengths and bend independently at the tips.
export function fan({out,rgb,random,lod,s}){
  if(s.aperture)return pleatedFan({out,rgb,random,lod,s})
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
