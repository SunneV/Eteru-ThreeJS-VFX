import {Vector3,Vector4} from 'three'

// The same slope drives the solved toes, the floret bed and loose grains.
// x in the spring track points along the insect's unmirrored flight.
export const discHeight=(height,f,x,z)=>height+f.stem-.112*(x*x+z*z)+f.slopeX*x+f.slopeZ*z

export const support=`
uniform vec4 uBloom,uSlope;
vec3 onDisc(vec2 xz,float y){
  float rise=uBloom.x+(y+dot(xz,uSlope.xy))*uBloom.y;
  return vec3(xz.x*uBloom.y,rise,xz.y*uBloom.y);
}
`

export function supportFrame({uniforms,own}){
  const slope=new Vector4(),toes=Array.from({length:6},()=>new Vector3())
  uniforms.uSlope={value:slope}
  uniforms.uToes={value:toes}
  const {uChest,uAttitude,uBones}=uniforms
  return (f,trail,height)=>{
    slope.set(own.direction*f.slopeX,f.slopeZ,own.direction*(trail.slopeX-f.slopeX),trail.slopeZ-f.slopeZ)
    if(!uBones)return
    for(let i=0;i<6;i++){
      const p=toes[i]
      p.copy(uBones.value[5*i+4]).applyMatrix3(uAttitude.value).multiplyScalar(f.scale).add(uChest.value)
      const gap=p.y-discHeight(height,f,own.direction*p.x,p.z)
      p.y=f.plant*Math.max(0,1-Math.max(0,gap)*11)
    }
  }
}
