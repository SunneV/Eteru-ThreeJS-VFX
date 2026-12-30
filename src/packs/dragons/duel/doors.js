import {Quaternion,Vector3} from 'three'
import {GOLD,PITCH} from './score.js'

// The four openings of the summoning, two and two alike. The first pair stands in
// the great wheels on the lake. The second hangs under the clouds in wheels that
// are greater by the golden ratio, tilted down at whoever stands on the water:
// out of these come the two that are called. The wheels of a pair touch in the
// middle and drive each other, below as well as above. Each has a space of its
// own, x and y across it, z out of it at the one who looks in; `size` is how many
// metres one of its metres is.
export const TILT=.73,HIGH=PITCH*GOLD
const level=new Quaternion(),leans=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),TILT)
export const DOORS=[[-PITCH,1.2,-4.2],[PITCH,1.2,-4.2],[-HIGH,43,-38],[HIGH,43,-38]].map((at,k)=>({at:new Vector3(...at),turn:k<2?level:leans,size:k<2?1:GOLD,way:new Vector3(0,0,1).applyQuaternion(k<2?level:leans)}))
// A place in the space of door `k`, in the valley.
export const outOf=(k,[x,y,z],out=new Vector3())=>out.set(x,y,z).multiplyScalar(DOORS[k].size).applyQuaternion(DOORS[k].turn).add(DOORS[k].at)
// Where the wheels of a pair touch.
export const TOUCH=[outOf(0,[PITCH,0,0]),outOf(2,[PITCH,0,0])]
export const turning=`
vec3 turnBy(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 turnBack(vec4 q,vec3 v){return turnBy(vec4(-q.xyz,q.w),v);}
`
