import {brush} from '../../packs/atlas/brush.js'
import {furrow} from '../../packs/atlas/furrows.js'
import {smooth} from '../../combat/math.js'

// Draw every branch in one Atlas batch. Convert the authored local-X cut
// to the same XZ chord used by the collision sweep, including the side bend.
export function furrowFx(parent){
  const painter=brush(parent,{seed:4850,colors:['#092964','#31cfff','#c8ffff'],lod:2},'line rock box')
  let x,z,dx,dz,yaw,rocks,volumes,detailStride,detail,skip
  const local={
    rand:painter.rand,
    count:n=>Math.round(painter.count(n)*detail),
    gem(a,h,b,w,y,d,color,gain,ax,ay,az,shape){
      if(shape==='rock'&&rocks++%skip)return
      painter.gem(x+dx*a-dz*b,h,z+dz*a+dx*b,w,y,d,color,gain,ax,ay+yaw,az,shape)
    },
    fog(a,h,b,w,y,d,color,gain,mode,ax=0,ay=0,az=0){
      if(volumes++%detailStride)return
      painter.fog(x+dx*a-dz*b,h,z+dz*a+dx*b,w,y,d,color,gain,mode,ax,ay+yaw,az)
    },
    line(a,h,b,c,k,d,width,color,gain){
      painter.line(x+dx*a-dz*b,h,z+dz*a+dx*b,x+dx*c-dz*d,k,z+dz*c+dx*d,width,color,gain)
    }
  }
  return (list,lod,time)=>{
    parent.visible=!!list.length
    if(!parent.visible)return
    rocks=volumes=0
    detail=(.32+.34*lod)*Math.min(1,5/list.length)
    // Each Atlas blade contributes at most 25 trench sections, two
    // shoulders apiece and a handful of ejected stones. Thin spray first.
    skip=Math.max(1,Math.ceil(list.length/8),3-lod)
    detailStride=Math.max(Math.ceil(list.length/3),3-lod)
    painter.begin(.5,0,0,1,time)
    for(const b of list){
      x=b.ax
      z=b.az
      dx=b.dx
      dz=b.dz
      yaw=-Math.atan2(dz,dx)
      const age=Math.max(0,b.age)
      const gain=smooth(age/.063)*(1-smooth(b.cooling/.084))
      const trail=1-smooth(b.cooling/.38)
      const scale=b.radius*(1.12+.48*smooth(age/.085))
      const phase=(age*2.6+.1*b.depth)%1
      furrow(local,0,0,b.length,0,b.fan*1.35,b.progress,scale,b.fan*.58,phase,
        age,gain,trail,Math.floor(x*77+z*109)&2047)
    }
    painter.end()
  }
}
