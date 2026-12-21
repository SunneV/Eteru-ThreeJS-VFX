import * as T from 'three'
import {createModel,createBatch} from '../enemies/batch.js'
import {disposeTree} from '../../core/dispose.js'
import {TAU} from '../arena.js'

const {sin,cos,PI}=Math
const slots=8,lifetime=.82,stride=.54
const white=0xffffff,dim=0x9b9ba9

// Each impression is a small, raised inlay. All live steps share one
// instance buffer, including the fragments lifting as the mark cools.
function stamp(id){
  const m=createModel()
  function shard(x,z,yaw=0,r=.047,h=.12,c=white){
    m.part(new T.OctahedronGeometry(1),c,x,.03,z,r,.038,h,0,yaw)
  }
  function spokes(n,r,h,w=.024){
    for(let i=0;i<n;i++){
      const a=i*TAU/n
      shard(r*sin(a),r*cos(a),a,w,h,i%2?dim:white)
    }
  }
  function arc(r,span=TAU){
    m.part(new T.TorusGeometry(r,.012,4,18,span),white,0,.03,0,1,1,1,PI*.5,0,-.5*span)
  }
  switch(id){
    case 'knight':for(const s of [-1,1])shard(.063*s,0,-s*.59);break
    case 'mage':shard(0,.02,0,.061);shard(.068,-.052,-.38,.026,.067,dim);arc(.153,PI);break
    case 'ranger':shard(-.036,0,.48);shard(.060,-.044,-.52,.038,.071);break
    case 'weaver':spokes(5,.095,.102);break
    case 'shinobi':spokes(4,.092,.056,.048);break
    case 'caller':shard(-.026,.061,.55,.033,.1);shard(.026,-.061,.55,.033,.1);shard(0,0,PI*.5,.022,.081);break
    case 'binder':arc(.08);arc(.179,PI*1.41);break
    case 'duelist':arc(.147,PI*1.39);shard(-.044,0,0,.031,.072);break
    case 'titan':shard(0,0,.83,.082,.132);spokes(3,.141,.064);break
    case 'warden':arc(.094);spokes(8,.123,.064,.019);break
    case 'breaker':spokes(6,.087,.089);break
    case 'beekeeper':m.part(new T.CylinderGeometry(.124,.132,.033,6,1,true),white,0,.042,0);shard(0,0,0,.041,.067);break
    case 'regent':for(let i=-1;i<=1;i++)shard(i*.078,0,i*.32,.035,i?.086:.141);break
    case 'witch':arc(.153,PI*1.13);arc(.116,PI*.96);break
    case 'phantom':for(let i=-1;i<=1;i++)shard(i*.066,0,i*.12,.022,i?.124:.176);break
  }
  return m.build()
}

export function footfalls(scene,id,outfit){
  const surface=new T.MeshBasicMaterial({transparent:true,opacity:.72,blending:T.AdditiveBlending,
    side:T.DoubleSide,depthWrite:false,vertexColors:true})
  surface.forceSinglePass=true
  const batch=createBatch(scene,id+'_steps',stamp(id),slots,surface)
  const pose=new T.Object3D(),color=new T.Color(),light=new T.Color(outfit.light)
  const marks=Array.from({length:slots},()=>({x:0,z:0,yaw:0,age:lifetime}))
  let lastX=0,lastZ=0,ready=false,partial=0,index=0
  function reset(){
    for(const m of marks)m.age=lifetime
    partial=index=0
    ready=false
    batch.mesh.visible=false
  }
  function update(x,z,dt,walking,lod){
    const dx=x-lastX,dz=z-lastZ,d=Math.hypot(dx,dz)
    if(ready&&walking&&d>0&&d<1.12){
      partial+=d
      if(partial>=stride){
        partial%=stride
        const mark=marks[index]
        const side=index%2?.103:-.103
        mark.age=0
        mark.x=x+(dz*side-dx*partial)/d
        mark.z=z-(dx*side+dz*partial)/d
        mark.yaw=Math.atan2(dx,dz)
        index=(index+1)%slots
      }
    }else if(!walking||d>=1.12)partial=0
    lastX=x;lastZ=z;ready=walking
    for(const mark of marks){
      if(mark.age>=lifetime)continue
      mark.age+=dt
      const u=mark.age/(lod?lifetime:.54)
      if(u>=1)continue
      pose.position.set(mark.x,.091+.118*u*u,mark.z)
      pose.rotation.y=mark.yaw
      pose.scale.setScalar(1+.26*sin(PI*u)-u*u*.63)
      color.copy(light).multiplyScalar(1.7*(1-u)**2)
      batch.put(pose,color)
    }
    batch.flush()
  }
  function suspend(value){
    if(value)batch.mesh.removeFromParent()
    else scene.add(batch.mesh)
  }
  return {reset,update,suspend,dispose:()=>disposeTree(batch.mesh)}
}
