import {surface,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {leaf} from '../../../shared/meadow/blade/leaf.js'
import {shade} from '../contact.js'
import {cues} from './scores.js'
import {sedge} from './sedge.js'

// Keep the support equations in motion.height and the loaded part of the
// blade identical. Curl and wind only reach the free end and outer edges.
function blade(form){
  const round=form==='emperor'
  return frame+`
uniform vec4 uLeaf;
vec3 surface(vec2 q){
  float u=q.x,v=1.-abs(q.y*4.-2.),back=smoothstep(.494,.51,q.y);
  float x=4.88*u-2.67;
  float taper=pow(max(0.,sin(3.141593*u)),.638);
  float width=${round?'.517':'.712'}*taper*(1.13-.231*u);
  float z=v*width+.113*sin(4.64*u+uPattern)*smoothstep(.41,2.1,abs(x));
  float bend=uLeaf.x*(1.+.271*x)+uLeaf.y*smoothstep(.5,1.87,x);
  float y=${cues[form].bed}+${round?'-.034*x-.44*z*z':'.088*x+.188*z*z'}+bend;
  y-=${round?'.234':'.034'}*back*(1.-v*v)*taper;
  y+=.043*sin(23.*u+uPattern-2.3*uT)*smoothstep(.817,1.,abs(v));
  y+=.046*smoothstep(1.09,2.21,x)*sin(2.84*uT+uPattern);
  y*=smoothstep(-2.711,-1.366,x);
  return vec3(x*uDirection,y,z);
}
`
}

const cradleShade=shade+`
uniform vec3 uStalk;
vec3 lightThroughWater(vec3 color,vec2 uv){
  vec2 d=(vPos.xz-uStalk.xz)*vec2(4.97,7.66);
  float near=exp(-dot(d,d))*smoothstep(uHit-.128,uHit+.12,uT);
  return color*shadowAt(vPos)*(1.-.481*near);
}
`
const pigment=frame+shade+`
vec4 paint(Hit h){
  float u=h.uv.x,v=1.-abs(h.uv.y*4.-2.);
  float grain=lattice(vec3(u*22.,v*54.,uPattern));
  float fibre=ink(fract(14.14*v+.2*grain+.39*sin(11.45*u))-.5,.067);
  float rib=ink(v,.037)+.4*ink(abs(v)-.97,.024);
  float wash=lattice(vec3(4.1*u,6.32*v,uPattern));
  float edge=smoothstep(.78,.97,abs(v));
  vec3 c=mix(vec3(.004,.033,.028),vec3(.098,.293,.059),.21*u+.531*wash+.151*grain);
  c+=vec3(.147,.189,.051)*(.29*fibre+rib);
  c+=vec3(.064,.052,.016)*edge*(.41+grain);
  c*=vec3(.36,.43,.48)+vec3(.89,.83,.62)*keyed(h.normal);
  c+=vec3(.07,.091,.114)*gloss(h.normal,h.view,31.);
  return vec4(c*shadowAt(h.pos),1.);
}
`
const skirt=frame+`
uniform vec4 uLeaf;
vec3 surface(vec2 q){
  float t=q.x,v=1.-abs(q.y*4.-2.);
  float sway=.074*sin(3.2*uT-3.54*t+seat.w)+.17*dot(breeze,seat.xy);
  vec3 across=vec3(-seat.y,.32*abs(v),seat.x);
  float width=trait.x*pow(max(0.,sin(3.141593*t)),.697);
  vec3 p=vec3(-2.67,.008,.113*sin(uPattern))+vec3(.018*trait.z,0.,.021*trait.y);
  p+=vec3(seat.x*t,seat.z*sin(1.83*t),seat.y*t)+across*width*v;
  p.y+=t*t*(sway+.616*uLeaf.y+uLeaf.x)-.017*smoothstep(.494,.51,q.y)*(1.-v*v);
  p.x*=uDirection;
  return p;
}
`
export function support(s){
  const {record:{form},detail,uniforms,group,own,roll}=s
  if(form==='lacewing')return leaf(s,cradleShade)
  if(form==='demoiselle')sedge(s)
  surface(group,{name:form+' · pliant perch',detail,uniforms,shape:blade(form),paint:pigment,
    columns:detail.pick(132,78,33),rows:detail.pick(48,28,14)})
  surface(group,{name:form+' · basal leaves',detail,uniforms,shape:skirt,paint:pigment,
    columns:detail.pick(41,24,12),rows:detail.pick(12,8,4),
    copies:copiesOf(form==='demoiselle'?own.count:5,i=>{
      const a=i*2.39+own.pattern,r=roll.range(.75,1.46)
      const rise=roll.range(.75,1.61)*(form==='demoiselle'?.811:1)
      return [[r*Math.cos(a),r*Math.sin(a),rise,a],
        [roll.range(.094,.206),roll.range(-1,1),roll.range(-1,1),0]]
    })})
}
