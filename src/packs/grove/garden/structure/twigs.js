import {readKnot} from './load.js'
import {mulberry32} from '../../../../core/rng.js'
import {lerp} from './joints.js'

function bough(parent,tip,radius,random,order){
  const elbow=lerp(parent.at,tip,.45)
  const dx=tip[0]-parent.at[0],dz=tip[2]-parent.at[2]
  const side=random()*.48-.24
  elbow[0]+=side*dz
  elbow[1]-=Math.hypot(dx,dz)*(.046+.13*random())
  elbow[2]-=side*dx
  const load=Math.min(.83,parent.weight+.11+random()*.13)
  const rig=parent.rig??readKnot(parent)
  return {rig:[rig,rig,rig],path:[parent.at,elbow,tip],base:radius,tip:radius*.26,order,flex:.37,
    weights:[parent.weight,(parent.weight+load)*.5,load],length:Math.hypot(dx,tip[1]-parent.at[1],dz)}
}

// A few orders of finer wood inside the broad washes are visible from below.
// Grow towards different points of the ellipsoid, never through its surface.
export function twigs({clouds,streams},height,support,refined=false){
  const random=mulberry32(streams.path)
  const result=[]
  for(const cloud of clouds){
    if(cloud.fixed||cloud.form==='bloom'||cloud.form==='berry')continue
    const [rx,ry,rz]=cloud.radii
    if(Math.max(rx,ry,rz)<height*.04)continue
    const joint=support(cloud.at)
    if(!joint||joint.gap>Math.max(rx,ry,rz)*1.3)continue
    const radius=Math.min(.0047*height,Math.max(rx,ry,rz)*.039)
    const phase=random()*Math.PI*2
    const parent=joint.gap<radius*3?joint:{at:cloud.at,rig:cloud.rig,weight:joint.weight,order:joint.order+1}
    if(joint!==parent){
      const bridge=bough(joint,cloud.at,radius*1.12,random,parent.order)
      // A connector ends at a shared socket. Only free twigs gain flexibility.
      if(refined)bridge.weights.fill(parent.weight)
      result.push(bridge)
    }
    const {turn=0,tilt=0,at}=cloud
    const count=Math.max(rx,ry,rz)>height*.085?3:2
    for(let i=0;i<count;i++){
      const a=phase+i*2.39996323
      const x=rx*Math.cos(a)*.67,z=rz*Math.sin(a)*.67,y=ry*(random()*.61-.27)
      const u=x*Math.cos(tilt)-y*Math.sin(tilt)
      const end=[at[0]+u*Math.cos(turn)+z*Math.sin(turn),
        at[1]+x*Math.sin(tilt)+y*Math.cos(tilt),at[2]+z*Math.cos(turn)-u*Math.sin(turn)]
      const arm=bough(parent,end,radius,random,parent.order+1)
      result.push(arm)
      if(i===0&&count>2){
        const bud={at:arm.path[1],rig:arm.rig[1],weight:arm.weights[1]}
        const tip=lerp(at,end,.62)
        tip[1]+=ry*.46
        tip[0]+=rx*.21
        result.push(bough(bud,tip,radius*.49,random,arm.order+1))
      }
    }
  }
  return result
}
