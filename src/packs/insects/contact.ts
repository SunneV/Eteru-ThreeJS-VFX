import {Vector3} from 'three'

export function contacts(uniforms){
  const pads=Array.from({length:6},()=>new Vector3())
  const {uChest,uAttitude,uBones}=uniforms
  uniforms.uPads={value:pads}
  return ()=>{
    for(let i=0;i<6;i++)pads[i].copy(uBones.value[5*i+4])
      .applyMatrix3(uAttitude.value).multiplyScalar(uChest.value.w).add(uChest.value)
  }
}

// Foot shadows use the actual six solver tips. A raised tarsus loses its
// contact shadow continuously instead of dragging six marks through a stride.
export const shade=`
uniform vec3 uPads[6];
uniform vec4 uChest;
float shadowAt(vec3 p){
  vec3 delta=uChest.xyz-p;
  float belly=exp(-1.39*delta.x*delta.x-3.71*delta.z*delta.z);
  float near=1.-smoothstep(.41,1.53,delta.y);
  float shade=.488*belly*near;
  for(int i=0;i<6;i++){
    vec3 d=uPads[i]-p;
    float foot=43.*d.x*d.x+94.*d.z*d.z+172.*d.y*d.y;
    shade+=.611*max(0.,1.-foot*.497);
  }
  return 1.-min(.867,shade*smoothstep(.35,.76,uChest.w));
}
`

export const footfalls=shade+`
vec3 lightThroughWater(vec3 color,vec2 uv){
  return color*shadowAt(vPos);
}
`
