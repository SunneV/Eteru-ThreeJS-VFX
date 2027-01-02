import {Quaternion,Vector3} from 'three'
import {FIELD,GOLD,PITCH} from './score.js'

// The four openings of the summoning. The first pair stands in the great wheels
// on the lake, which touch in the middle and drive each other. The second hangs
// under the clouds before the mages, each in a ring of its own that is greater by
// the golden ratio, and looks down at the water: out of these fall the two that
// are called. Each has a space of its own, x and y across it, z out of it at the
// one who looks in; `size` is how many metres one of its metres is.
export const APART=29,TILT=1.12,HIGH=52
const level=new Quaternion(),leans=[-1,1].map(s=>new Quaternion().setFromAxisAngle(new Vector3(0,0,1),-.10*s).multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),TILT)))
export const DOORS=[[-PITCH,1.2,-4.2],[PITCH,1.2,-4.2],[-APART,HIGH,FIELD-42],[APART,HIGH,FIELD-42]].map((at,k)=>{const turn=k<2?level:leans[k-2];return {at:new Vector3(...at),turn,size:k<2?1:GOLD,way:new Vector3(0,0,1).applyQuaternion(turn)}})
// A place in the space of door `k`, in the valley.
export const outOf=(k,[x,y,z],out=new Vector3())=>out.set(x,y,z).multiplyScalar(DOORS[k].size).applyQuaternion(DOORS[k].turn).add(DOORS[k].at)
// Where the wheels on the lake touch.
export const TOUCH=outOf(0,[PITCH,0,0])
export const turning=`
vec3 turnBy(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 turnBack(vec4 q,vec3 v){return turnBy(vec4(-q.xyz,q.w),v);}
`
