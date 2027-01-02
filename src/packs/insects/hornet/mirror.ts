import {copiesOf} from '../../../core/formKit/parts.js'
import {bodyFrame} from '../armature.js'
import {water} from './score.js'

export const pondFrame=`
const float water=${water};
uniform vec4 uPond;
float shore(vec2 xz){
  return length(xz/vec2(3.69,2.526))/max(.001,uPond.x);
}
`

// Submit the articulated model and its virtual image in the same draw.
// The reflected copy retains the real depth of each body segment.
export const reflection=bodyFrame+pondFrame+`
uniform vec4 uSkates;
vec3 mirrorPoint(vec3 p){
  if(trait.x<.5)return p;
  float wave=sin(p.x*19.+p.z*8.46-uT*17.)+sin(p.z*28.-p.x*7.31+uT*15.);
  float bend=.006+.009*uPond.z;
  if(uTools.w>0.){
    vec2 a=p.xz-uSkates.xy,b=p.xz-uSkates.zw;
    float d=sqrt(min(dot(a,a),dot(b,b)));
    float crest=sin(31.*d-21.*uT+.49*wave);
    bend+=uTools.w*(.007+.024*(1.-smoothstep(.0,1.37,d)));
    wave+=crest*.73;
  }
  return vec3(p.x+wave*bend,2.*water-p.y+wave*bend*.71,p.z-wave*bend);
}
void imageOf(inout vec3 p,inout vec3 n){
  p=mirrorPoint(p);
  if(trait.x>.5)n.y=-n.y;
}
`

export const reflected=pondFrame+`
uniform vec4 uChest;
vec4 finishImage(Hit h,vec4 color){
  if(h.trait.x<.5)return color;
  if(h.view.y<=.001)discard;
  vec2 hit=h.pos.xz+h.view.xz*((water-h.pos.y)/h.view.y);
  float mask=(1.-smoothstep(.69,.921,shore(hit)))*(1.-smoothstep(1.321,2.053,uChest.y-water));
  if(mask<.03)discard;
  float distortion=.879+.111*sin(52.*hit.y-uT*13.+9.*hit.x);
  float depth=exp(-.201*abs(h.pos.y-water));
  vec3 deep=vec3(.008,.045,.089);
  vec3 mirror=mix(deep,color.rgb*vec3(.841,.944,1.),distortion*depth*.973);
  return vec4(mix(deep,mirror,mask),color.a);
}
`

export const images=(count,pose)=>copiesOf(count*2,i=>[pose(i%count),[i<count?0:1,0,0,0]])
