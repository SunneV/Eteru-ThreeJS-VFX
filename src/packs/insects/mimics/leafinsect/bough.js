import {surface,copiesOf} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {shade} from '../../contact.js'
import {light} from '../../materials/satin.js'

// Same centre line as spine() and offset(). Winding the tubule around
// the horizontal section keeps the contact patch under the toes.
const twig=frame+`
uniform vec4 uJoints,uEffort;
uniform float uBud;
vec3 fork(float x){
  float u=(x+4.42)/8.71;
  return vec3(x*uDirection,1.751+.141*x+.093*sin(1.43*x)+u*u*uJoints.x,
    .088*sin(1.37*x+.32)+u*u*uJoints.y);
}
`
const wood=twig+`
vec3 surface(vec2 uv){
  float x=mix(-5.41,1.497,uv.y),a=uv.x*turn;
  vec3 p=fork(x);
  float r=.09743-.046*min(.0,x+1.846);
  p.y-=.271*pow(max(0.,-x-3.74),2.);
  p.z+=.161*pow(max(0.,-x-3.74),2.);
  float knot=.043*bell((x+3.478)*9.)+.021*bell((x+2.873)*12.);
  r+=knot+.0051*cos(7.*a+1.479*x)+.0034*sin(11.*a+7.*x);
  r*=1.-smoothstep(1.369,1.521,x);
  return p+vec3(0.,r*cos(a),r*sin(a));
}
`

const bark=light+shade+`
vec4 paint(Hit h){
  curtain(h);
  float u=h.uv.y,a=h.uv.x*turn;
  if(.117*lattice(h.pos*8.796)>u)discard;
  vec3 q=vec3(7.5*u,unitAt(a)*1.61);
  float bark=lattice(q*5.31+uPattern);
  float vein=lattice(q*vec3(1.,9.,9.));
  float dotting=smoothstep(.647,.864,lattice(q*13.9));
  vec3 c=mix(vec3(.073,.021,.004),vec3(.236,.137,.031),vein);
  c=mix(c,vec3(.203,.364,.023),smoothstep(.191,.94,u+.23*bark));
  c+=vec3(.084,.073,.031)*bark+.169*dotting;
  c*=.64+.47*vein;
  c=silk(h,c,.114,.08)*shadowAt(h.pos)*smoothstep(.0,.14,u);
  return vec4(c,1.);
}
`
const young=twig+`
vec3 surface(vec2 uv){
  float u=uv.x,v=uv.y*2.-1.,x=1.37+2.92*u;
  vec3 p=fork(x);
  float w=.833*pow(max(0.,sin(3.141593*u)),.47);
  float z=v*w*(1.+.014*sin(u*84.+v+uPattern)+.023*sin(29.*u));
  float ripple=.036*sin(39.*u+v*1.72)*pow(abs(v),8.);
  float curl=(.165*z*z-uEffort.w*(.56+.667*z)*(1.-u))*smoothstep(.0,.107,u);
  float y=.079+u*uJoints.z+curl+.188*sin(4.32*u);
  return p+vec3(0.,y+ripple,z);
}
`
const fan=twig+`
vec3 surface(vec2 uv){
  float u=uv.x,v=uv.y*2.-1.,x=seat.x;
  vec3 root=fork(x);
  float reach=u*seat.z,margin=pow(abs(v),7.);
  float wind=uEffort.x;
  float angle=seat.y+.071*wind*u+uBud;
  float delay=sin(2.94*uJoints.w-2.23*u+trait.w);
  float flare=.51+.49*smoothstep(.05,.21,u);
  float w=seat.w*pow(max(0.,sin(3.141593*u)),.673)*flare;
  float z=w*v*(1.+.039*sin(38.1*u+v+trait.w)+.018*sin(u*72.));
  float y=reach*trait.x-.337*sin(2.417*u)+u*u*(trait.y+.137*wind+.111*delay-.174*uEffort.w);
  y+=.128*abs(z)+.21*z*z+.027*margin*sin(29.*u+2.*v);
  vec2 section=spun(trait.z+.139*wind+.121*delay*u)*vec2(y,z);
  vec2 tip=spun(angle)*vec2(reach,section.y);
  return root+vec3(tip.x*uDirection,section.x,tip.y);
}
`
const leaves=light+shade+`
vec4 paint(Hit h){
  curtain(h);
  float u=h.uv.x,v=h.uv.y*2.-1.,a=abs(v);
  float alt=h.trait.w;
  vec3 q=vec3(8.67*u,5.57*v,uPattern+alt);
  float pulp=lattice(q),grain=lattice(q*6.82);
  float shaft=abs(v-.009*sin(u*18.));
  float track=(u-.073*a-.104*a*a)*8.71+.069*sign(v)+.054*sin(u*11.);
  float vessel=ink(fract(track)-.5,.018);
  float vein=ink(fract(track*4.-a*.9)-.5,.052);
  float small=ink(fract(15.*a+.67*sin(8.*track))-.5,.041);
  float edge=smoothstep(.631,1.,a+.135*(grain-.519));
  float spots=smoothstep(.663,.813,lattice(q*2.941));
  vec3 sap=alt>.0?vec3(.047,.214,.054):vec3(.124,.337,.044);
  vec3 c=mix(vec3(.011,.082,.026),sap,.132+.541*pulp+.22*grain+.073*sin(track*turn)+.124*a);
  c+=vec3(.213,.368,.109)*(.438*ink(shaft,.023)+.191*vessel+.081*vein+.053*small);
  c+=vec3(.103,.121,.023)*edge;
  c=mix(c,vec3(.267,.099,.009),spots*(.14+.52*edge));
  c*=.658+.341*smoothstep(.0,.132,u);
  float skew=sin(8.791*alt);
  c*=alt>.0?(.78+.176*skew):1.;
  vec3 shade=h.pos-uChest.xyz;
  vec2 abdomen=vec2(shade.x*uDirection+.936,shade.z);
  float cover=exp(-dot(abdomen*vec2(.91,2.1),abdomen*vec2(.91,2.1)));
  c=silk(h,c,.121,.107)*shadowAt(h.pos)*(1.-.604*cover*smoothstep(.0,.43,-shade.y));
  return vec4(c,1.);
}
`

export function bough(s){
  const {group,detail,uniforms,own,roll}=s
  surface(group,{name:'Leaf spray · carrying stem',columns:detail.pick(41,23,11),
    rows:detail.pick(148,78,32),detail,uniforms,shape:wood,paint:bark,closed:true})
  const single=copiesOf(1,()=>[[0,0,0,0],[0,0,0,0]])
  surface(group,{name:'Leaf spray · new leaf under load',columns:detail.pick(102,57,29),
    rows:detail.pick(46,27,13),copies:single,detail,uniforms,shape:young,paint:leaves})
  const copies=copiesOf(own.count,i=>{
    const s=i%2?1:-1,x=-4.004+.516*i+.043*own.layout
    const a=roll.range(.547,1.328)+(i%4===0?.793:0)
    return [[x,s*a,roll.range(2.07,3.051),roll.range(.46,.79)],
      [roll.range(-.16,.056),roll.range(-.481,.171),s*roll.range(-.44,.113),i+1]]
  })
  surface(group,{name:'Leaf spray · stirred foliage',columns:detail.pick(51,29,14),
    rows:detail.pick(28,16,7),copies,detail,uniforms,shape:fan,paint:leaves})
}
