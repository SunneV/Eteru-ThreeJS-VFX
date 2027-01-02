import {frame} from '../../../core/choreography/variation.js'
import {bodyFrame} from '../armature.js'
import {steps,wrist} from './fan.js'

// Both the film and its structural veins must pass through precisely the
// same two creases, including intermediate and reversed frame samples.
export const web=frame+bodyFrame+`
uniform vec4 uRadii[${(steps+1)*2}],uChords[${(steps+1)*2}];
uniform vec4 uHinges;
uniform float uFirstFold,uBreed;
vec3 membrane(vec2 q){
  float s=q.x,v=q.y,side=seat.x;
  float hinge=bell((s-uFirstFold)*15.9)-bell((s-${wrist/steps})*14.3);
  float crease=.019*hinge*(1.-uHinges.y)*(v-.173);
  float station=clamp(s+crease,.0,1.)*${steps}.;
  int i=min(${steps-1},int(station));
  float u=station-float(i);
  if(side>0.)i+=${steps+1};
  vec4 a=mix(uRadii[i],uRadii[i+1],u);
  vec4 b=mix(uChords[i],uChords[i+1],u);
  float radial=.172+.067*s;
  float tooth=uBreed<.5?.036:uBreed<1.5?.021:uBreed<2.5?.043:.014;
  float scallop=tooth*sin(s*36.7)*v*v*smoothstep(.467,.823,s);
  float lag=.057*uTools.w*sin(b.w-.651)*s*s;
  float ribs=.093*sin(v*26.19+s*2.7)*(1.-uHinges.y)*s;
  float flute=sin(21.3*v+2.7*s);
  float fold=smoothstep(.01,.19,uHinges.x)*(1.-smoothstep(.76,1.,uHinges.y));
  fold*=1.-smoothstep(.861,1.,s);
  float relief=.013*flute*fold+.0081*bell((v-.134)*21.)*uHinges.x;
  relief*=.13+.87*smoothstep(.03,.46,uHinges.y);
  vec3 p=a.xyz+b.xyz*(radial-v+scallop);
  p.y+=smoothstep(.0,.161,s)*(a.w*(4.*v*(1.-v)+ribs)+lag*v*v+relief);
  p.z*=side;
  return p;
}
`
