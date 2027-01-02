import {Euler,Matrix3,Matrix4,Vector3,Vector4} from 'three'
import {buildGeometry} from '../../core/geometry/attributes.js'
import {model} from './model.js'

export const bodyFrame=`
uniform mat3 uAttitude;
uniform vec4 uChest,uJoints,uEffort,uTools;
vec3 world(vec3 p){return uChest.xyz+uAttitude*p*uChest.w;}
void carry(inout vec3 p,inout vec3 n){p=world(p);n=uAttitude*n;}
`

// Two hinged segments of fixed length meet at the knee. Project the outside
// bend onto the plane through the leg, perpendicular to hip -> ankle.
export function solve(hip,knee,ankle,bend,axis,femur,tibia){
  axis.subVectors(ankle,hip)
  const d=axis.length(),length=Math.min(d,femur+tibia-.002)
  axis.multiplyScalar(1/d)
  ankle.copy(hip).addScaledVector(axis,length)
  const along=(femur*femur-tibia*tibia+length*length)/(2*length)
  bend.addScaledVector(axis,-bend.dot(axis)).normalize()
  knee.copy(hip).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,femur*femur-along*along)))
}

function bristles(detail,r,part,arch){
  const n=detail.pick(41,17,5),position=[],normal=[]
  for(let i=0;i<n;i++){
    const angle=2.4*i+part,u=Math.cos(angle),v=Math.sin(angle),y=.09+i/n*.83
    const l=r*(1.46+.47*Math.sin(i*1.72))
    const bow=Math.sin(y*Math.PI),x=arch*bow,z=.009*bow
    const a=x+r*.48*u,b=z+r*.48*v
    position.push(a-.006*v,y,b+.006*u,a+.006*v,y,b-.006*u,x+l*u,y+.138,z+l*v)
    for(let k=0;k<3;k++)normal.push(u,.16,v)
  }
  return buildGeometry({position:[position,3],normal:[normal,3]})
}

export function limbs(detail){
  const m=model(detail)
  for(let i=0;i<4;i++){
    const r=[.059,.063,.043,.028][i]
    const arch=i===1?-.033:.024
    m.line(i,[[0,0,0],[arch,.43,.009],[0,1,0]],
      q=>r*(.49+.54*Math.sin(q*2.97)+.43*Math.pow(q,7)),detail.pick(9,6,4))
    m.oval(i,[0,0,0],[r*.86,.131,r*.86],-.12,0,detail.pick(10,8,5))
    if(i<2)m.add(i+.5,bristles(detail,r,i,arch))
    if(i===2){
      for(const y of [.24,.49,.76])m.oval(i,[-.008,y,0],[.052,.108,.051],0,0,detail.pick(8,6,4))
    }
  }
  for(const z of [-1,1])m.line(3,[[0,.78,0],[.047,.931,z*.028],[.055,1,z*.021]],q=>.021-.018*q,4)
  return m.finish()
}

// The solver works in the unmirrored insect frame. Reflect the complete
// result after placing the toes so the support point stays in one space.
export function skeleton(sign){
  const bones=Array.from({length:30},()=>new Vector3())
  const bend=new Vector3(),axis=new Vector3(),back=new Matrix3()
  const euler=new Euler(),matrix=new Matrix4(),rotation=new Matrix3(),chest=new Vector4()
  const joints=new Vector4(),effort=new Vector4(),tools=new Vector4()
  const uniforms:Record<string,import('three').IUniform>={uAttitude:{value:rotation},uChest:{value:chest},uBones:{value:bones},
    uJoints:{value:joints},uEffort:{value:effort},uTools:{value:tools}}
  function pose(f,locate){
    const {x,y,z,scale,yaw,bank,pitch}=f
    chest.set(sign*x,y,z,scale)
    euler.set(bank,-yaw,pitch,'YZX')
    rotation.setFromMatrix4(matrix.makeRotationFromEuler(euler))
    back.copy(rotation).transpose()
    for(let i=0;i<6;i++)locate(i,f,bones,back,bend,axis)
    for(let j=0;j<9;j+=3)rotation.elements[j]*=sign
  }
  return {uniforms,pose,joints,effort,tools}
}

export const bonePlacement=`
uniform vec3 uBones[30];
void placeLimb(inout vec3 p,inout vec3 n){
  int i=int(seat.x)*5+int(part);
  vec3 root=uBones[i],arm=uBones[i+1]-root;
  vec3 y=normalize(arm),x=normalize(cross(vec3(0.,0.,1.),y)+vec3(.0001,0.,0.));
  vec3 z=cross(y,x)*seat.y;
  p=root+x*p.x*seat.z+arm*p.y+z*p.z*seat.z;
  n=normalize(mat3(x,y/max(.08,length(arm)),z)*n);
  carry(p,n);
}
`

export const jointed=bodyFrame+bonePlacement+`
void pose(inout vec3 p,inout vec3 n){placeLimb(p,n);}
`
