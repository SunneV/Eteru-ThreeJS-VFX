import {Vector4} from 'three'

// Pick three separated positions on the outer whorl. The seed can rotate
// the whole flower without tying release order to the mesh tessellation.
export function departures({count,pattern,direction},duration){
  const turn=2*Math.PI
  return [.33,2.52,4.21].map((angle,i)=>{
    const phase=direction===1?angle:Math.PI-angle
    const index=Math.round(count*(phase-pattern)/turn)
    return {index:((index%count)+count)%count,time:duration-2.413+.259*i}
  })
}

export function falling({own,uniforms,duration},follow,height,lift){
  const keys=departures(own,duration),poses=[],speeds=[]
  for(const {time} of keys){
    const f=follow(time,{}),a=follow(time-.047,{}),b=follow(time-.103,{})
    const pitch=f.lean??0
    const dx=((a.lean??0)-pitch)*height/.047
    poses.push(new Vector4(height+f.stem,own.direction*f.slopeX,f.slopeZ,pitch))
    speeds.push(new Vector4(time,dx,(f.stem-a.stem)/.047+lift,b.stem-f.stem))
  }
  uniforms.uPeelPose={value:poses}
  uniforms.uPeelDrift={value:speeds}
  uniforms.uLean={value:0}
  const indices=keys.map(k=>k.index)
  return (i,roll)=>{
    const k=indices.indexOf(i)
    return k<0?roll:2+k
  }
}

// Work about the petal's own centre. Rotate into the detached frame once,
// then undo the current parent lean. A falling petal cannot be pulled back
// by the next oscillation of the stalk.
export const freePetal=`
uniform vec4 uPeelPose[3],uPeelDrift[3];
uniform float uLean;
vec3 tumblePetal(vec2 xz,float y,float span,float age,int k,float s){
  vec4 origin=uPeelPose[k],motion=uPeelDrift[k];
  float a=seat.x+seat.w*.048+.027*sin(seat.x*4.+uPattern);
  vec2 dir=unitAt(a),across=vec2(-dir.y,dir.x);
  float wind=.75+.21*uPower+.19*trait.x;
  vec2 hinge=dir*(.437+.491*span);
  vec3 center=vec3(hinge.x,origin.x-.351+.053*seat.w+dot(hinge,origin.yz),hinge.y);
  vec3 p=vec3(xz.x,origin.x+y+dot(xz,origin.yz),xz.y)-center;
  float roll=age*(3.46+1.14*trait.z)+.429*sin(7.*age);
  float drift=(1.-exp(-1.59*age))/1.59;
  float lag=age-drift;
  float handed=trait.y>.5?1.:-1.;
  float tip=2.*s-1.;
  p.xz=spun(-a)*p.xz;
  p.y+=.092*tip*tip*sin(roll*1.67-1.6*s)*smoothstep(.0,.28,age);
  p.yz=spun(roll*handed+.31*tip*sin(4.7*age))*p.yz;
  p.xy=spun(.21*sin(6.241*age)-.384*lag)*p.xy;
  p.xz=spun(a+handed*(2.72*lag+.18*sin(5.11*age)))*p.xz;
  center.xy=spun(origin.w)*center.xy;
  p.xy=spun(origin.w)*p.xy;
  center.xz+=dir*drift*1.849+across*(.651*handed*drift+.261*sin(4.1*age)*lag);
  center.x+=motion.y*drift+uDirection*(.28+.163*trait.y)*wind*age;
  center.y+=(1.351+.56*trait.z+motion.z)*drift-(1.784-.238*wind)*lag;
  center.y+=.137*lag*sin(6.9*age+seat.x);
  p+=center;
  p.xy=spun(-uLean)*p.xy;
  return p;
}
`
