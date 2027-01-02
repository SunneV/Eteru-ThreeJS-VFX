import * as T from 'three'

// The beams that burn at this moment. from.w is the radius, to.w the seed.
// uBeam: seconds since the launch, how far it is gone, heat, seconds since
// it reached the target. uWide: how far the wide front has come in metres,
// the girth it brings, how long its way takes, seconds since it set out.
export function beamLanes(count){
  const four=()=>Array.from({length:count},()=>new T.Vector4())
  return {uTime:{value:0},uFrom:{value:four()},uTo:{value:four()},uBeam:{value:four()},uWide:{value:four()},uPulse:{value:new T.Vector4()}}
}

// How fast the matter in a beam runs, in metres per second.
export const speeds={fire:19,ice:27,wind:30,light:34,lunar:8.5,eclipse:15}

// Radius of the needle in metres.
export const thread=.034

export const laneChunk=count=>/* glsl */`
  attribute vec4 aSeed;
  attribute float aSlot,aOrder;
  uniform float uTime;
  uniform vec4 uFrom[${count}],uTo[${count}],uBeam[${count}],uWide[${count}];
  vec4 dice(vec4 s,float seed){return fract(s*vec4(1.,1.7,2.3,3.1)+seed*vec4(.7548,.5698,.3819,.2360)+s.wxyz*.61);}
  float burst(float t,float k){return 1.-exp(-max(0.,t)*k);}
  void across(vec3 f,out vec3 s,out vec3 u){
    s=normalize(cross(f,abs(f.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.)));
    u=cross(s,f);
  }
  void nowhere(){gl_Position=vec4(2.,2.,2.,1.);}
`
