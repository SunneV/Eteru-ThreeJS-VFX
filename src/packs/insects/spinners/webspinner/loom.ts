import {DoubleSide} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {light} from '../../materials/satin.js'
import {radius,rise} from './rig.js'
import {threads,spin,silkColor,recoil} from './threads.js'
import {finish} from './score.js'

// A translucent mat of much finer fibres fills the spaces behind the
// individual load-bearing threads. It advances only where feet have passed.
const tunnel=frame+recoil+`
uniform float uRoof,uBark;
vec3 surface(vec2 uv){
  float x=mix(-3.937,1.98,uv.x);
  float a=3.141593*uv.y;
  float looseEnd=1.-smoothstep(-3.937,-2.16,x);
  x+=looseEnd*(.618*abs(cos(a))+.113*sin(a*7.86+uPattern));
  float s=cos(a);
  float mouth=1.+.088*sin(5.41*x+uBark)+s*.037*cos(8.13*x);
  float z=${radius}*s*uSize*mouth+looseEnd*.093*sin(7.*a+1.195*x);
  float loose=sin(14.61*x+2.6*a+uPattern);
  float pleat=.016*loose+.018*sin(19.73*x-5.73*a);
  float y=1.573+.021*sin(x*3.71+z*2.39+uBark)+.047*sin(z*7.61+x*.67)
    +.013*sin(13.71*z+x*2.87)-.013*z*z;
  float r=1.+.067*sin(6.43*x+uBark)-.19*looseEnd;
  return vec3(x*uDirection,y+sin(a)*(${rise}*uRoof*r+deflection(x)+pleat)+.013,z);
}
`
const film=light+`
uniform float uFront,uBark;
vec4 paint(Hit h){
  curtain(h);
  float x=h.pos.x*uDirection,a=h.uv.y;
  float longwise=sin(3.141593*a);
  float wriggle=.113*sin(9.43*a+2.216*x+uPattern);
  float gap=uFront-x-.248*longwise+wriggle;
  if(gap<-.173)discard;
  vec2 q=vec2(4.1*x,8.84*a);
  float nap=lattice(vec3(q*vec2(4.8,1.3),uPattern));
  float wave=x+.14*sin(6.78*a+x)+.021*sin(34.1*a+uPattern);
  float cord=ink(fract((wave-.632*a)*17.9)-.5,.024);
  float crossTie=ink(fract((wave+1.513*a)*21.36)-.5,.019);
  float haze=lattice(vec3(q*vec2(11.9,4.14),uPattern));
  float edge=smoothstep(-.156,.136,gap+.117*(nap-.487))*smoothstep(-3.98,-3.645,x+.131*nap);
  float old=1.-smoothstep(-1.621,-.531,x);
  float glint=gloss(h.normal,h.view,62.);
  float cover=(.024+.029*nap+.017*haze+.098*cord+.072*crossTie+.047*old);
  cover*=.53+.47*(1.-longwise)+.31*fresnel(h.normal,h.view,2.51);
  float sail=strata(vec3(.9*x,3.8*a,uBark));
  cover*=.31+1.029*smoothstep(.33,.73,sail)-.23*longwise;
  float fiber=ink(fract(46.43*a+.79*sin(2.81*x+a*8.331)+.41*haze)-.5,.034);
  cover+=.094*fiber;
  vec3 c=mix(vec3(.19,.317,.451),vec3(.896,.947,.871),.279+.39*nap+.142*cord);
  c+=glint*vec3(.26,.36,.51);
  return vec4(c,cover*edge);
}
`

export function gallery(s,at){
  const {group,detail,own,uniforms}=s
  const head=uniforms.uFront={value:0}
  const copies=copiesOf(detail.pick(3,2,1),i=>[[2.17*i,Math.min(1,i),.0007*i,1-.26*i],[0,0,0,0]])
  bodies(group,{name:'Silk · successive footprints',geometry:threads(detail,own,at),
    detail,uniforms,copies,pose:spin,paint:silkColor,side:DoubleSide,transparent:true,order:4})
  surface(group,{name:'Silk · gallery wall',columns:detail.pick(186,94,46),
    rows:detail.pick(55,31,16),detail,uniforms,shape:tunnel,paint:film,transparent:true})
  const f:{walk?:number}={}
  return t=>{
    at(Math.min(finish,t),f)
    head.value=-.411+.46*Math.max(0,f.walk-1)
  }
}
