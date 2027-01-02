import {Vector4} from 'three'
import {copiesOf} from '../../../core/formKit/parts.js'
import {water} from './scores.js'

// A low pass of the actual foot paths gives the ripples a history in
// stream coordinates. Nothing depends on the order of the playback calls.
export function wakePath(actor,start,stop,steps){
  const points=[]
  for(let k=0;k<=steps;k++){
    const t=start+(stop-start)*k/steps
    actor.pose(t)
    for(const pad of actor.uniforms.uPads.value)points.push(new Vector4(pad.x,pad.y,pad.z,t))
  }
  return points
}

export const shore=`
const float water=${water};
uniform vec4 uFlow;
float beach(vec2 p){return length(p/vec2(5.89,4.36));}
`
// Fold an instance through its own meniscus. Scattering accumulates with
// underwater path length. At grazing angles clip to the actual ray footprint.
export const mirror=shore+`
void reflectBody(inout vec3 p,inout vec3 n){
  if(trait.x<.5)return;
  float ray=max(0.,p.y-water);
  float strength=min(1.,ray*6.)*(.006+.012*uFlow.x);
  float swell=sin(13.*p.x+19.*p.z-uT*6.)+.46*sin(22.8*p.x-34.7*p.z+7.*uT);
  p.y=water-ray+swell*strength;
  p.xz+=strength*vec2(swell,sin(p.x*19.+p.z*35.-6.*uT));
  n.y=-n.y;
}
`
export const reflectLight=shore+`
vec4 finishBody(Hit h,vec4 color){
  if(h.trait.x<.5)return color;
  if(h.view.y<=.001)discard;
  float path=max(0.,water-h.pos.y)/h.view.y;
  vec2 foot=h.pos.xz+h.view.xz*path;
  if(beach(foot)>.93)discard;
  float bands=.791+.19*sin(52.*foot.y+7.13*foot.x-6.88*uT);
  float visibility=bands*exp(-.276*path)*(1.-smoothstep(.76,.93,beach(foot)));
  vec3 scatter=vec3(.014,.092,.127);
  vec3 reflected=color.rgb*vec3(.761,.927,.986);
  return vec4(mix(scatter,reflected,visibility),color.a);
}
`
export const doubles=(count,pose)=>copiesOf(2*count,i=>[pose(i%count),[Number(i>=count),0,0,0]])
