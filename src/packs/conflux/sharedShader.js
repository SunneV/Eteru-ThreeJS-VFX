const common=`
  uniform float seconds,phase,launch,hit,wave,recipe,reaction,chaos,look,salt;
  uniform vec3 hot,cold,light,center;
  uniform vec2 air;
  const float TAU=6.28318530718;
  vec3 tone(float index){
    return index<.5?cold:index<1.5?hot:light;
  }
  float finish(float f){
    if(look>2.5)return floor(f*4.+.55)*.25;
    if(look>1.5)return mix(f,floor(f*6.+.4)*.1667,.66);
    return look>.5?f*.83:f;
  }
`

export function confluxPass(vertex,fragment){
  return {vertex:common+vertex,fragment:common+fragment}
}
