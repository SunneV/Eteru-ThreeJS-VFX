import * as T from 'three'
import {createActor} from './rig.js'
import {targetMeshes} from './volleyTargets.js'
import {contacts} from '../engine/events/index.js'

const gravity=9.81
const {PI,sin,cos,min,max,sqrt}=Math
const clamp=u=>min(1,max(0,u))

// The first secondary strike in a meteor shower may be off-centre. Time the
// shock wave to the impact of its central mass, not to the first spark.
function epicentre(binding,s){
  const source=binding.events?.[0]??0
  const release=binding.bindMode==='incantation'?source:0
  const scale=(s.scale??1)*(s.size??1)*(s.girth??1)
  const events=contacts(s)
  const impact=s.tripleMeteor?events.find(e=>e.x===0):events[0]
  const at=s.cine?.hit??impact?.at??.41
  // The vault's Meteor Heart pulse is offset from the world origin.
  const offset=s.variant===78&&s.influence ? .47*scale : 0
  const center=new T.Vector3(offset,0,0)
  return {hit:release+(1-release)*at,center}
}

// Closed-form free fall, then a smaller bounce. Tangential speed is lost on
// the first collision, with linear friction until the body comes to rest.
function impulse(index,height,radius){
  const speed=[3.09,3.54,2.95,3.38][index]
  const vertical=[3.76,3.15,3.57,3.34][index]
  const landing=(vertical+sqrt(vertical*vertical+2*gravity*(height-.235)))/gravity
  const rebound=(gravity*landing-vertical)*.17
  const brake=.41
  // Keep the near pair inside the far silhouettes in the default side view.
  const angle=[-.23,-2.86,1.04,2.08][index]
  const x=cos(angle),z=sin(angle),yaw=Math.atan2(-x,-z)
  const delay=radius/42
  function sample(time,result){
    const t=max(0,time-delay),u=clamp(t/landing)
    const grounded=max(0,t-landing),slide=clamp(grounded/brake)
    result.distance=radius+speed*(min(t,landing)+.56*brake*slide*(1-.5*slide))
    result.height=t<landing?height+vertical*t-.5*gravity*t*t:
      .235+max(0,grounded*(rebound-.5*gravity*grounded))
    const fall=index%2?u:1-(1-u)**1.44
    result.pitch=-(index%2?.5:2.5)*PI*fall+.29*sin(grounded*24)*(1-slide)**2
    result.roll=(.31-index*.2)*sin(PI*u)
    result.settle=slide
    result.flash=t>0?Math.exp(-t*14):0
  }
  return {x,z,yaw,delay,landing,stop:delay+landing+brake,sample}
}

export function createBlastTargets(binding,s,group){
  const {hit,center}=epicentre(binding,s)
  const k=binding.scale??s.scale??1
  const after=max(1.7,(1-hit)*(s.duration||4))
  const root=new T.Group()
  root.name='Blast opponents'
  group.add(root)
  const dummy=createActor({as:'Training dummy',rig:{
    style:'knight',weapon:'none',cloak:false,motions:[{clip:'idle_ready',at:[0,1]}]
  }})
  const parts=targetMeshes(dummy,root,4,'Blast targets')
  const anchor=name=>new T.Vector3().setFromMatrixPosition(dummy.group.getObjectByName(name).matrixWorld)
  const torso=dummy.group.getObjectByName('dummy_torso_pivot').matrixWorld
  const head=anchor('dummy_head_pivot')
  const pivotPoint=new T.Vector3(0,.49,0).applyMatrix4(torso)
  const hip=new T.Vector3(0,.218,0).applyMatrix4(torso)
  const shoulder=new T.Vector3(0,.835,0).applyMatrix4(torso)
  const height=pivotPoint.y,bodyOffset=new T.Matrix4().makeTranslation(-pivotPoint.x,-height,-pivotPoint.z)
  const radius=max(1.44,(s.cine?.radius??.92)*(s.size??1)+.66)
  const bodies=Array.from({length:4},(_,i)=>impulse(i,height,radius+i*.085))
  const pivot=new T.Object3D(),shade=new T.Color(),matrix=new T.Matrix4()
  const pose:Partial<Record<'settle'|'flash'|'height'|'distance',number>>={},lag={},left=new T.Matrix4(),right=new T.Matrix4()
  const headPose=new T.Matrix4(),rotate=new T.Matrix4()
  const joints={dummy_hand_L:left,dummy_hand_R:right,dummy_head_pivot:headPose}
  const base=new T.Vector3(),low=new T.Vector3(),high=new T.Vector3()
  const position=(body,frame,out)=>{
    pivot.position.set(center.x+k*body.x*frame.distance,k*frame.height,center.z+k*body.z*frame.distance)
    pivot.rotation.set(frame.pitch,body.yaw,frame.roll,'YXZ')
    pivot.updateMatrix()
    out.copy(pivot.matrix).multiply(bodyOffset)
  }
  pivot.scale.setScalar(k)
  const transform=new T.Matrix4()
  let lastTime=null
  function update(p){
    const time=(p-hit)*after/(1-hit)
    if(lastTime===time)return
    lastTime=time
    for(let i=0;i<bodies.length;i++){
      const body=bodies[i]
      body.sample(time,pose)
      position(body,pose,transform)
      // Capsule ends and the round head independently clear the ground even
      // when the body is upside down or tilted during its first bounce.
      low.copy(hip).applyMatrix4(transform)
      high.copy(shoulder).applyMatrix4(transform)
      const skull=base.copy(head).applyMatrix4(transform)
      transform.elements[13]+=max(0,.234*k-low.y,.188*k-high.y,.236*k-skull.y)
      const age=max(0,time-body.delay)
      const wobble=.29*sin(age*12)*(1-pose.settle)
      headPose.copy(transform).multiply(rotate.makeTranslation(head.x,head.y,head.z))
        .multiply(rotate.makeRotationX(wobble)).multiply(rotate.makeTranslation(-head.x,-head.y,-head.z))
      body.sample(time-.038,lag)
      position(body,lag,left)
      body.sample(time-.072,lag)
      position(body,lag,right)
      shade.setRGB(.53+pose.flash,.59-.37*pose.flash,.67-.55*pose.flash)
      for(const {mesh,local,source,shadow,tint} of parts){
        if(shadow){
          const spread=k*max(.5,1.14-pose.height*.19)
          matrix.makeScale(spread,spread,spread)
            .setPosition(center.x+k*body.x*pose.distance,0,center.z+k*body.z*pose.distance).multiply(local)
        }else{
          const joint=joints[source]??transform
          matrix.multiplyMatrices(joint,local)
          if(joint===left||joint===right){
            const sign=joint===left?1:-1
            const stretch=.18*clamp((age-(joint===left?.038:.072))*5)
            matrix.elements[12]+=k*sign*body.z*stretch
            matrix.elements[14]-=k*sign*body.x*stretch
            matrix.elements[13]=max(.125*k,T.MathUtils.lerp(matrix.elements[13],.125*k,pose.settle))
          }
        }
        mesh.setMatrixAt(i,matrix)
        if(tint)mesh.setColorAt(i,shade)
      }
    }
    for(const {mesh} of parts){
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
  function dispose(){
    root.removeFromParent()
    for(const {mesh} of parts)mesh.dispose()
    dummy.dispose()
  }
  update(0)
  return {update,dispose,hit,center}
}
