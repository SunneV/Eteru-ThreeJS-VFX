import {flaps} from '../../../core/formKit/flaps.js'
import {beats} from './beats.js'
import {margin,boundary} from './margin.js'
import {frame} from '../habitat.js'
import {route} from './route.js'
import {furl,railRows,rate} from './unfurl.js'

const mounts=[[.087,2.733,.17,3.24],[.084,2.542,-.39,2.63]]
const fly=flaps(mounts)

export function rig(s,outline){
  const {duration,record,own}=s
  const track=fly({seconds:duration,opens:record.birth,plan:beats(s)})
  const {map,follow}=route(s,outline,track)
  const rim=margin(outline,own)
  const uniforms={...s.uniforms,...track.uniforms,uMargin:{value:rim},uTrain:{value:outline.train},uRoute:{value:map}}
  return {uniforms,code:track.code+frame+boundary+motion,follow}
}

const motion=`
uniform sampler2D uRoute;
uniform float uTrain;
vec4 railAt(float t,float row){
  float x=(t*${rate}.+.5)/float(textureSize(uRoute,0).x);
  return textureLod(uRoute,vec2(x,(row+.5)/${railRows}.),0.);
}
${furl}
vec3 pitched(vec3 p,vec3 angles){
  p.xy=spun(angles.z)*p.xy;
  p.yz=spun(angles.y)*p.yz;
  p.xz=spun(angles.x)*p.xz;
  return p;
}
vec3 attitude(vec3 p,float t){
  vec4 body=flapAt(8,t);
  p.yz=spun(body.z)*p.yz;
  p.xy=spun(body.w)*p.xy;
  return pitched(p,railAt(t,1.).xyz);
}
vec3 flightAt(vec3 p,float t){
  vec4 rail=railAt(t,0.);
  return rail.xyz+attitude(p,t)*rail.w;
}
vec3 wingAt(vec2 uv,float k,float side,float t){
  int wing=wingOf(k,side),row=wing*2;
  vec4 motion=flapAt(row,t),free=flapAt(row+1,t);
  vec4 root=hinge[int(k)];
  float s=uv.x,v=uv.y,bend=s*(1.-s);
  vec2 p=tipAt(v,k)*s;
  float tip=uTrain*k*smoothstep(.86,2.67,-p.y);
  p+=tip*vec2(.34*free.x,.14*free.y);
  // Fold against the body first. As the membrane opens it recovers
  // its sweep angle, twist and camber. The opposite wings cannot cross.
  float tuck=smoothstep(.61,1.36,motion.x);
  motion.z*=1.-.73*tuck;
  motion.w*=1.-.46*tuck;
  motion.x-=.109*tuck;
  float camber=.48*bend-.136*k*smoothstep(.0,.13,s)+.09*s*s*sin(5.1*v+.8*uPattern)+.31*tip*free.x;
  vec3 q=flapped(vec3(p,camber*(1.-.61*tuck)),motion,root.z*(1.-.88*tuck),root.w);
  q=unroll(q,uv,k,wing,t,root.x);
  return flightAt(vec3(q.x*side,root.y-2.6+q.y,q.z),t);
}
`
