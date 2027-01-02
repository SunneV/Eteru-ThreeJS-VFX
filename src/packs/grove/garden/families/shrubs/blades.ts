import {rigAt} from '../../structure/load.js'
import {weightAt} from '../../structure/joints.js'
import {clamp,samplePath,up} from '../../mesh/geometry.js'

// Length, half-width, angle to the stem and droop at the tip. Dimensions
// are relative to the spread of a spray on this particular branch.
const profiles={
  hazel:[.95,.36,.91,.26],holly:[1.14,.36,1.08,.12],boxwood:[.76,.31,.89,.06],
  dogwood:[1.04,.27,1.13,.19],barberry:[.74,.33,.94,.13],ninebark:[.95,.31,1.13,.22],
  hydrangea:[1.13,.42,1.24,.35],azalea:[.88,.27,.87,.17],lilac:[1.08,.42,1.16,.19],
  lavender:[1.28,.116,.68,.084],wildRose:[.79,.32,1.04,.14],forsythia:[.92,.24,.89,.19],spirea:[.80,.25,.97,.20]
}
export const hasBlade=key=>Object.hasOwn(profiles,key)

// The edge of a holly leaf sweeps up, then back down into a spine.
// Its points are part of the silhouette, including edge-on and in snow.
function margin(t,i,sign){
  const thorn=i%2===1,arc=Math.sin(Math.PI*t)
  const reach=thorn?1.13:.77
  const height=thorn?(i%4===1?.49:-.45):-.06
  return [reach*arc**.72+.022,height*sign*arc]
}

export function leafyStems({out,s,rgb,random,lod,density,share}){
  const {path,side,width,shade=0,flex=.88,blade}=s
  const spiny=blade==='holly',opposite=blade==='dogwood'||blade==='boxwood'||blade==='lilac'
  const [length,breadth,splay,sag]=profiles[blade]
  const count=Math.max(lod>1?2:3,Math.round((s.count??6)*share*(.78+.22*density)*(spiny?.68:.84)))
  const n=spiny?[8,6,3,2][lod]:lod<2?3:2
  const guide=samplePath(path,count,side)
  const start=(random()-.5)*.81
  for(const {at,t,face,cross} of guide){
    for(const dir of [-1,1]){
      const root=at.clone().addScaledVector(cross,dir*width*.024*(1-.79*t))
      const id=out.point(root,face,(dir+1)*.5,t,0,shade-.17,weightAt(s,t),.21,rgb,rigAt(s,t))
      if(t&&dir>0)out.stitch(id,2)
    }
  }
  for(const [i,{at,t,cross,axis}] of guide.entries()){
    if(i===count)continue
    for(const dir of [-1,1]){
      const slide=opposite?.39:.49+.23*dir+random()*.15
      const age=t+slide/count,force=weightAt(s,age),rig=rigAt(s,age)
      const foot=at.clone().lerp(guide[i+1].at,slide)
      const rotation=start+(opposite?1.571:2.40)*i+.36*(random()-.5)
      const radial=cross.clone().applyAxisAngle(axis,rotation).multiplyScalar(dir)
      const angle=splay+.31*(random()-.5)-.39*age*age
      const reach=axis.clone().multiplyScalar(Math.cos(angle)).addScaledVector(radial,Math.sin(angle))
      const side=axis.clone().cross(radial).normalize()
      const face=side.clone().cross(reach)
      if(face.y<0)face.negate()
      const size=width*(.69+.38*random())*(1-.43*age**4)
      const curl=(random()-.5)*.72
      const tone=shade+.13*age+.19*random()-.136
      const kind=spiny?0:n===3?7:7.25
      for(let j=0;j<=n;j++){
        const u=j/n,arch=Math.sin(Math.PI*u)
        const center=foot.clone().addScaledVector(reach,u*length*size)
          .addScaledVector(up,size*(.115*arch-sag*u*u))
          .addScaledVector(side,curl*size*u*u*.36)
        const rib=side.clone().applyAxisAngle(reach,curl*u)
        const normal=face.clone().applyAxisAngle(reach,curl*u).addScaledVector(reach,sag*(2*u-.61)).normalize()
        for(const edge of [-1,1]){
          const [span,lift]=spiny?margin(u,j,edge):[j===0||j===n?.43:1,0]
          const radius=breadth*size*(lod>1?1.29:1)
          const p=center.clone().addScaledVector(rib,edge*radius*span).addScaledVector(normal,radius*lift)
          const norm=normal.clone().addScaledVector(rib,edge*(.23-lift)).normalize()
          const id=out.point(p,norm,(edge+1)*.5,u,kind,tone+.118*u,force+.23*flex*u,
            clamp(.21+.74*norm.y),rgb,rig)
          if(j&&edge>0)out.stitch(id,2)
        }
      }
    }
  }
}
