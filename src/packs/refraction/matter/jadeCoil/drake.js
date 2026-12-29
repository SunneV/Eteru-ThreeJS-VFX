import {DoubleSide} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../scene.js'
import {sculpt} from './skull.js'
import {spine} from './flight.js'

const look=spine+`
void pose(inout vec3 p,inout vec3 n){
  float t=uT;
  if(t<.62||t>uHit+.35){p=vec3(0.);return;}
  if(part>7.5){
    float gape=.057+.119*bell((t-2.4)*3.1)+.323*bell((t-3.81)*2.65);
    mat2 hinge=spun(gape+.18*bell((t-4.36)*5.2));
    vec2 joint=vec2(-.156,.012);
    p.yz=hinge*(p.yz-joint)+joint;
    n.yz=hinge*n.yz;
  }
  float loose=part==11.?smoothstep(.31,.67,-p.y):step(4.5,part)*outAt(5.1,5.6,part)*smoothstep(.2,.87,-p.z);
  p.y+=loose*.095*sin(7.*uT+5.4*p.z);
  p.x+=loose*.072*sin(5.3*uT+7.*p.z+uPattern);
  mat3 j=axesAt(t);
  p=pathAt(t)+j*p*(1.16*presence(t));n=j*n;
}
`
const jade=frame+`
vec3 glaze(vec3 hue,Hit h){
  float rim=fresnel(h.normal,h.view,2.4),spec=gloss(h.normal,h.view,43.);
  vec3 pearl=mix(uBody,uGlow,.79);
  return hue*(.27+.94*keyed(h.normal))+.74*pearl*spec+rim*mix(hue,uBody,.6)*.46;
}
`
const enamel=jade+`
vec3 catEye(vec3 p){
  vec2 q=vec2((p.z-.274)*10.,(p.y-.125+.32*(p.z-.26))*14.6);
  float r=length(q);
  float striae=.78+.22*sin(29.*atan(q.y,q.x)+r*7.);
  float slit=length(vec2(q.x*4.15,q.y*1.11));
  vec3 amber=mix(vec3(2.44,1.01,.026),vec3(.86,.114,.002),smoothstep(.42,.93,r))*striae;
  vec3 iris=mix(vec3(.002,.003,.008),amber,smoothstep(.69,.84,slit));
  float glint=bell(length(q-vec2(.25,.36))*5.2);
  return iris*(.85+.7*bell((uT-3.77)*3.7))+vec3(2.2)*glint;
}
vec4 paint(Hit h){
  if(h.pos.y<.016)discard;
  float partCode=floor(h.part+.5);
  vec3 p=h.rest;
  float n=strata(13.*p+uPattern);
  vec3 leaf=mix(uDeep,uBody,n*.63);
  vec3 honey=vec3(1.,.385,.033);
  float heat=bell((uT-3.84+abs(p.z)*.22)*3.1);
  vec3 gold=mix(vec3(.45,.081,.006),uGlow,.21+n*.57);
  vec3 hue=leaf;
  if(partCode==1.||partCode==8.)hue=mix(uBody,uGlow,.46+.32*n);
  if(partCode==2.)return vec4(.002,.008,.01,1.);
  if(partCode==3.||partCode==7.)hue=gold;
  if(partCode==4.)return vec4(catEye(p),1.);
  if(partCode==5.||partCode==11.)hue*=.68+.21*sin(p.z*47.);
  if(partCode==6.||partCode==10.)hue=mix(vec3(.85,.71,.47),uGlow,.52);
  if(partCode==9.)hue=mix(vec3(.084,.004,.014),vec3(.74,.069,.083),n);
  vec3 c=glaze(hue,h);
  if(partCode==0.||partCode==8.){
    vec2 cut=plates(p*10.4);
    float relief=bell((cut.y-cut.x)*12.);
    c*=.77+.53*n;
    c+=mix(honey,uGlow,n)*relief*(.15+.46*heat);
    c+=uGlow*.21*gloss(h.normal,h.view,16.);
  }
  if(partCode==3.||partCode==7.){
    float band=ink(fract(15.*p.z+5.*p.y)-.5,.064);
    c+=honey*(.17+.31*band+.27*heat)+uGlow*gloss(h.normal,h.view,22.);
  }
  if(partCode==6.||partCode==10.)c+=vec3(.25,.2,.11);
  return vec4(c,1.);
}
`
const body=spine+`
vec3 surface(vec2 q){
  float s=q.x,t=uT-lag(s),a=q.y*turn;
  vec3 local=vec3(sin(a),cos(a)*1.06,0.);
  float ripple=.035*sin(28.*a+sin(25.*s));
  return unwind(pathAt(t)+axesAt(t)*local*girth(s,t)*(1.+ripple),s,uT);
}
`
const scales=jade+`
vec4 paint(Hit h){
  vec2 v=vec2(55.,12.)*h.uv;
  float belly=smoothstep(.71,.95,-cos(h.uv.y*turn));
  float y=fract(v.y)-.5;
  float row=fract(v.x+.5*mod(floor(v.y),2.)+.81*y*y);
  float seam=ink(row-.965,.015)+.42*ink(y+.48,.028);
  float shade=.17+.46*row-.16*abs(y);
  float carrier=bell((uT-uHit-.53*h.uv.x)*15.);
  float breaks=outAt(4.76,5.09,uT-.53*h.uv.x);
  float erosion=strata(7.*h.pos+uPattern);
  if(h.pos.y<.016||breaks<1.-erosion)discard;
  float vein=ink(abs(cos(h.uv.y*turn))-.15,.063);
  vec3 scale=mix(uDeep,uBody,shade+.18*keyed(h.normal));
  scale=mix(scale,uGlow*.47,belly);
  vec3 c=glaze(scale,h)+uGlow*(.19*seam+.19*vein+.57*carrier+.53*bell((breaks+erosion-1.)*7.));
  return vec4(c,1.);
}
`
const pennant=spine+`
vec3 surface(vec2 q){
  float s=seat.x+(q.x-.5)*seat.y,t=uT-lag(s);
  float a=seat.z;
  float lift=sin(3.1416*q.x)*max(.0,.83+q.x*.65);
  float edge=q.y*lift*seat.w;
  vec3 local=vec3(sin(a),cos(a),0.)*(.79+edge);
  local.z=-edge*.97;
  local.x+=edge*.13*sin(8.*uT-s*16.);
  return unwind(pathAt(t)+axesAt(t)*local*girth(s,t),s,uT);
}
`
const frond=jade+`
vec4 paint(Hit h){
  float tip=ink(h.uv.y-.89,.074);
  float breaks=outAt(4.76,5.09,uT-.53*h.seat.x);
  if(h.pos.y<.016||breaks<1.-strata(7.*h.pos+uPattern))discard;
  vec3 c=mix(uBody*.45,uGlow,h.uv.y*h.uv.y*.64);
  return vec4(glaze(c,h)+vec3(1.,.51,.062)*tip,1.);
}
`

const tendril=spine+`
vec3 filament(float x){
  float t=uT,sign1=seat.x;
  vec3 root=vec3(.249*sign1,.002,.81);
  float phase1=turn*(1.46*x-.49*t)+seat.w;
  vec3 curl=vec3(sign1*(1.12+.27*cos(phase1)),.34*sin(phase1+1.6),.69-2.28*x);
  return mix(root,curl,smoothstep(.0,.47,x));
}
vec3 surface(vec2 q){
  float t=uT,x=q.x;
  vec3 w=filament(x);
  vec3 along=normalize(filament(x+.01)-filament(max(0.,x-.01)));
  vec3 side=normalize(cross(along,vec3(0.,1.,0.)));
  vec2 dir=unitAt(q.y*turn);
  w+=(side*dir.x+cross(along,side)*dir.y)*(.033-.023*x+.016*bell((x-.98)*54.));
  return pathAt(t)+axesAt(t)*w*1.16*presence(t);
}
`
const silk=frame+`
vec4 paint(Hit h){
  if(h.pos.y<.016)discard;
  return vec4(mix(vec3(1.,.44,.05),uGlow,h.uv.x)*(.68+.64*keyed(h.normal)),1.);
}
`

export function drake(group,context){
  const {detail,uniforms,own}=context,base={detail,uniforms}
  bodies(group,{...base,name:'Antlered jade',geometry:sculpt(context),pose:look,paint:enamel,side:DoubleSide})
  surface(group,{...base,name:'Cloud whiskers',shape:tendril,paint:silk,
    columns:detail.pick(84,58,27),rows:detail.pick(8,6,4),copies:copiesOf(2,i=>[[i?1:-1,0,0,i*.73],[0,0,0,0]])})
  surface(group,{...base,name:'Clouded scales',shape:body,paint:scales,
    columns:detail.pick(247,153,103),rows:detail.pick(28,18,11)})
  const n=own.count*5
  surface(group,{...base,name:'Dorsal fans',shape:pennant,paint:frond,
    columns:detail.pick(11,7,5),rows:detail.pick(5,3,1),copies:copiesOf(n,i=>[
      [(.6+i)/n,1.19/n,.13*Math.sin(i),1.31-.33*Math.sin(.63*i+own.pattern)],[0,0,0,0]])})
}
