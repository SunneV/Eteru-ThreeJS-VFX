import {surface,copiesOf} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {pondFrame} from './mirror.js'

// The centre and height functions are shared with the six foot targets
// in motion.js. Only the free margins flutter. Curl them away on takeoff.
const frameOfReed=frame+pondFrame+`
uniform vec4 uPerch;
uniform float uPerchTip;
vec3 reach(float u,float v){
  float x=4.4*u-3.46;
  float width=1.054*pow(max(0.,sin(3.141593*u)),.532)*(1.118-.297*u);
  float away=uPerch.y;
  float r=v*width;
  float z=-1.09+.062*x+r;
  float y=2.097-.047*(x+1.23)-.034*(x+1.23)*(x+1.23)+.104*r*r+uPerch.x*(1.+.238*x);
  y+=uPerchTip*smoothstep(-1.37,.93,x);
  y+=.043*sin(17.16*u-3.34*uT+uPattern)*smoothstep(.751,1.,abs(v));
  y+=away*(.228*r*r-.785*u);
  z-=away*(1.64*u+.71*r);
  x-=away*1.436*u;
  return mix(vec3(-2.817,water,-1.387),vec3(x,y,z),uPond.x);
}
vec3 place(vec3 p){
  p.x*=uDirection;
  return p;
}
`
const blade=frameOfReed+`
vec3 surface(vec2 q){
  float v=1.-abs(q.y*4.-2.);
  vec3 p=reach(q.x,v);
  p.y-=.024*uPond.x*smoothstep(.493,.517,q.y);
  p.y+=.015*uPond.x*(1.-smoothstep(.0,.061,abs(v)));
  return place(p);
}
`
const stem=frameOfReed+`
vec3 stalk(float u){
  vec3 a=vec3(-2.817,water,-1.387);
  return mix(a,reach(0.,0.),u)+vec3(-.349,-.046,.102)*sin(u*3.141593)*uPond.x;
}
vec3 surface(vec2 q){
  vec3 p=stalk(q.y);
  vec3 t=normalize(stalk(q.y+.003)-p+vec3(0.,.000001,0.));
  vec3 b=normalize(cross(t,vec3(0.,0.,1.))),n=cross(b,t);
  vec2 section=unitAt(q.x*turn)*(.081-.039*q.y)*uPond.x;
  return place(p+section.x*b+section.y*n);
}
`
const green=(tint='')=>frame+pondFrame+`
uniform vec4 uChest,uPerch;
vec4 paint(Hit h){
  float u=h.uv.x,v=1.-abs(h.uv.y*4.-2.);
  vec3 n=h.normal;
  float mainRib=ink(v,.037*(1.-.713*u)),rim=ink(1.-abs(v),.018);
  float vein=v*19.7+.61*sin(u*7.31+uPattern)+.113*sin(v*14.);
  float grain=lattice(vec3(16.*u,44.*v,uPattern));
  float fibres=ink(fract(vein+.076*grain)-.5,.034);
  float dappling=strata(vec3(.746*u*9.,v*4.,uPattern));
  vec3 shade=vec3(.003,.026,.023);
  vec3 c=mix(shade,vec3(.129,.301,.068),.41*dappling+.24*grain+.31*u+.14*abs(v));
  if(h.uv.y>.5)c=mix(c,vec3(.012,.138,.076),.32);
  ${tint}float thread=ink(fract(vein*1.76+.15*dappling)-.5,.049);
  float gleam=ink(abs(v)-.054*(1.-.713*u),.015);
  c=mix(c,vec3(.379,.488,.103),.78*mainRib+.32*rim+.152*fibres);
  c*=.83+.146*dappling+.132*grain-.233*gleam;
  c+=vec3(.044,.094,.035)*thread*(.31+.66*dappling);
  c*=vec3(.26,.39,.43)+vec3(.93,.88,.62)*keyed(n);
  c+=vec3(.215,.249,.113)*(.337*gloss(n,h.view,37.)+.162*fresnel(n,h.view,3.));
  vec3 dist=h.pos-uChest.xyz;
  float occlusion=exp(-dot(dist.xz,dist.xz)*1.31)*uPerch.z;
  return vec4(c*(1.-.63*occlusion),1.);
}
`
const rush=frameOfReed+`
vec3 surface(vec2 q){
  float u=q.y,v=2.*q.x-1.;
  float curve=sin(u*1.573);
  float wind=.083*sin(3.16*uT+4.*u+trait.w)+.083*dot(vec2(seat.x,seat.y),breeze);
  float gust=wind+uPond.y*(.496+.12*trait.y)+.034*sin(uT*6.+trait.w)*u;
  vec3 tip=vec3(seat.x*(1.218+.491*trait.y)+gust,seat.z,seat.y*.821);
  float width=seat.w*(.236+.764*sin(3.14159*u))*(1.-pow(u,7.));
  vec3 p=vec3(-2.84,water,-1.19)+vec3(.1*trait.z,0.,.32*trait.x);
  vec3 across=vec3(-seat.y,.352*abs(v),seat.x);
  vec3 bend=mix(vec3(0.,.98,0.),tip,u);
  bend.y*=.751;
  p+=(curve*bend+across*width*v)*uPond.x;
  return place(p);
}
`
const rushDye=frame+`
vec4 paint(Hit h){
  float u=h.uv.y,v=h.uv.x;
  float stria=sin(26.*v+h.seat.y)*.038+.026*sin(32.*v+3.*u);
  float tone=.55*u+.21*h.trait.x+stria+.15*ink(v-.5,.061);
  float rib=ink(v-.5,.034);
  float glow=ink(min(v,1.-v),.041);
  float fleck=lattice(vec3(13.*v,42.*u,h.seat.y));
  vec3 c=mix(vec3(.001,.013,.011),vec3(.117,.246,.086),tone);
  c+=vec3(.047,.079,.014)*(.61*fleck+.844*rib+.639*glow);
  return vec4(c*(.41+.66*keyed(h.normal)),1.);
}
`
export function reeds({group,detail,own,uniforms,roll},bank){
  surface(group,{name:'Reed · walking surface and folding margins',uniforms,detail,
    shape:blade,paint:green(bank?.leaf),columns:detail.pick(104,72,31),rows:detail.pick(56,36,18)})
  surface(group,{name:'Reed · flexible culm',uniforms,detail,shape:stem,paint:rushDye,closed:true,
    columns:detail.pick(14,9,6),rows:detail.pick(26,16,8)})
  surface(group,{name:bank?.name??'Reed · narrow leaves in downwash',uniforms,detail,
    shape:bank?.rush??rush,paint:bank?.rushDye??rushDye,columns:detail.pick(10,6,4),rows:detail.pick(26,16,9),
    copies:bank?bank.shoots(own,roll):copiesOf(own.count,i=>{
      const a=i*2.39+own.pattern
      return [[Math.cos(a),Math.sin(a),roll.range(.528,1.49),roll.range(.092,.188)],
        [roll.next(),roll.next(),roll.next(),roll.range(0,5.2)]]
    })})
}
