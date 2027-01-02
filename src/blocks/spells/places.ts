import {Quaternion,Vector3} from 'three'
import {DEG,resolvePoint,toLocalVec} from '../shared.js'

// Ends of a spell between two sockets, in the space of its group. Without a
// target it runs along yaw and pitch.
export function endsOf(ctx,params){
  const from=new Vector3(),to=new Vector3(),start=new Vector3(),end=new Vector3(),along=new Vector3()
  const yaw=(params.yaw??90)*DEG,pitch=(params.pitch??0)*DEG
  const aim=new Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
  const read=t=>{
    const a=resolvePoint(ctx,params.from,t,null),b=resolvePoint(ctx,params.to,t,null),length=params.length??9
    if(a)from.fromArray(a)
    else{
      ctx.group.getWorldPosition(from)
      from.addScaledVector(aim,-length*.5)
      from.y+=1.3
    }
    if(b)to.fromArray(b)
    else to.copy(from).addScaledVector(aim,length)
    toLocalVec(ctx.group,from,start)
    toLocalVec(ctx.group,to,end)
    along.subVectors(end,start)
  }
  return {from,to,start,end,along,read}
}

// Lays a mesh that was drawn along x between two places.
const ahead=new Vector3(1,0,0),turn=new Quaternion(),dir=new Vector3()
export function layBetween(object,start,end){
  dir.subVectors(end,start)
  const span=Math.max(.001,dir.length())
  object.position.addVectors(start,end).multiplyScalar(.5)
  object.quaternion.copy(turn.setFromUnitVectors(ahead,dir.divideScalar(span)))
  return span
}

// The owner of the instance frees the meshes. A detail level that is put away
// lies under another root by then, so its group must not be cleared here.
export const release=(ctx,...accents)=>()=>{for(const a of accents)a.tick.dispose()}
