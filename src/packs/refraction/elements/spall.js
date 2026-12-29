import {bodies,copiesOf,surface} from '../../../core/formKit/parts.js'
import {dice} from '../../../core/formKit/recipe.js'
import {stoneGeometry,stoneSurface,stoneTones} from '../../../core/matter/stone.js'
import {grit} from '../../../core/matter/grit.js'
import {frame} from './matter.js'

// The quick incandescent spray outruns the blocks. Gravity takes over from
// pressure, then the stones skip and slide once, independently of frame rate.
const blast=frame+`
uniform vec3 uSource;
uniform vec3 uDrive;
float launch(vec4 seat){return uT-uHit-.108*seat.z*seat.z;}
vec3 arc(float t,vec4 seat,vec4 trait){
  float up=(.26+.74*seat.y)*uDrive.y;
  float fall=(up+sqrt(up*up+19.62*uSource.y))/9.81;
  float air=min(t,fall),rest=max(0.,t-fall);
  vec2 out1=polar(seat.x);
  float away=(.24+.76*trait.y)*uDrive.x;
  vec2 pos=uSource.xz+out1*(.31+away*(rush(air,2.)+.17*rush(rest,4.)));
  pos.x+=uDrive.z*rush(air,1.66)*(.65+.38*trait.z);
  float h=uSource.y+air*(up-4.905*air)+max(0.,rest*(up*.23-4.905*rest));
  return vec3(pos.x,h,pos.y);
}
`

const flying=blast+`
void pose(inout vec3 p,inout vec3 n){
  float t=launch(seat);
  if(t<=0.){p=vec3(0.);return;}
  float r=(.055+.227*seat.w*seat.w*seat.w)*smoothstep(0.,.061,t)*(1.-smoothstep(1.47,2.52,t+.68*trait.z));
  vec3 c=arc(t,seat,trait);
  p*=r*vec3(.69+trait.x,.84,.42+.45*trait.z);
  p.xy=spun(6.28*trait.y+rush(t,.95)*(11.+13.*trait.x))*p.xy;
  p.yz=spun(rush(t,1.45)*(8.+11.*trait.w))*p.yz;
  p+=c+vec3(0.,.62*r,0.);
}
`
const crust=blast+stoneSurface+`
vec4 paint(Hit h){
  float t=launch(h.seat);
  vec3 n=normalize(cross(dFdx(h.pos),dFdy(h.pos))+1e-8);
  float heat=exp(-2.2*t)*(.3+.81*h.trait.w);
  vec3 light=stoneLight(h.rest,h.trait.z,h.pos,n,.15,heat,uSource-h.pos,heat*3.2,uDeep,uBody,uGlow);
  return vec4(light+uBody*(heat*.46*fresnel(n,h.view,2.5)),1.);
}
`

// A strip follows places occupied by the leading drop rather than its current
// velocity. Its tail stays on the path through the turn.
const trail=blast+`
vec3 surface(vec2 uv){
  float t=launch(seat),v=uv.y;
  if(t<=0.||t>.94)return vec3(0.);
  float s=max(0.,t-v*(.07+.22*trait.w));
  vec3 p=arc(s,seat,trait);
  vec3 side=normalize(cross(arc(s+.015,seat,trait)-p,eyePoint()-p)+vec3(1e-6));
  return p+side*(uv.x-.5)*(.08+.27*seat.w*seat.w)*(1.-.84*v);
}
`
const hot=blast+grit+`
vec4 paint(Hit h){
  float age=launch(h.seat),v=h.uv.y,x=abs(h.uv.x*2.-1.);
  vec4 q=grit(vec3(v*7.,h.seat.w*50.,h.uv.x*2.7));
  float heat=1.-v+.45*(q.x-.5)-x;
  float streak=smoothstep(.0,.31,heat)*smoothstep(.0,.058,v);
  float keep=1.-smoothstep(.19,.89,age+h.trait.x*.2);
  vec3 c=mix(uBody,uGlow,sat((heat-.12)*1.3));
  return vec4(c*uPower*1.65,streak*keep);
}
`

export function spall({group,detail,uniforms,point,recipe},{skin='fire',drive,origin=point}){
  const local={...uniforms,uSource:{value:origin},uDrive:{value:drive}}
  const roll=dice(recipe.seed,116),copies=copiesOf(detail.copies(detail.pick(110,64,26),10),
    ()=>[[roll.range(0,6.283),roll.next(),roll.next(),roll.next()],[roll.next(),roll.next(),roll.next(),roll.next()]])
  bodies(group,{name:'Ejected slabs',detail,uniforms:{...local,...stoneTones(skin)},
    copies,geometry:stoneGeometry(detail.pick(2,1,0),recipe.seed),pose:flying,paint:crust})
  surface(group,{name:'Torn spray',detail,uniforms:local,copies,rows:detail.pick(13,9,5),columns:2,
    shape:trail,paint:hot,transparent:true,flat:true,order:7})
}
