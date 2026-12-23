import {AdditiveBlending} from 'three'
import {copiesOf,surface} from './parts.js'

// The moment of a hit in torn sheets: open bells whose rims break into
// tongues, shoot away from the spot and burn off. Frost breaks into needles,
// energy into threads.
const shape=`uniform float life;
vec3 surface(vec2 u){
  float b=past(life,trait.y)/trait.z;
  vec3 c=spot(trait.x,trait.y),x,z;
  if(b<0.||b>1.)return c;
  square(axis,x,z);
  float a=u.x*6.28318531,s=u.y,open=1.-exp(-5.5*b),id=seat.w,far=seat.y*(1.+.14*sin(3.*a+id*9.)+.08*sin(7.*a-id*5.))*(.2+.8*open)*size;
  vec3 aside=x*cos(a)+z*sin(a),p=c+aside*(.08+far*sin(seat.x*s))+axis*far*(seat.z*s-.34*s*s*(.3+b));
  p+=wander(b*.5+.12*s+.13*sin(a+id*6.),id*9.)*wild*.16*s;
  if(axis.y>.5)p.y=max(p.y,.03);
  return p;
}
`
const paint=`uniform float life;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float b=past(life,h.trait.y)/h.trait.z;
  if(b<0.||b>1.)discard;
  float a=h.uv.x*6.28318531,s=h.uv.y,id=h.seat.w,run=1.-exp(-2.6*b),frost=style>.5&&style<1.5?1.:0.,volt=style>1.5&&style<2.5?1.:0.;
  vec3 ring=vec3(cos(a),sin(a),0.);
  float slow=strata(vec3(ring.xy*1.5,s*1.1-run*1.6+id*7.+pattern)),bent=a+s*(1.3*(slow-.5)+.4*turn*b)*(1.-.8*frost);
  ring=vec3(cos(bent),sin(bent),0.);
  float n=strata(vec3(ring.xy*mix(2.7,4.6,frost)+slow*1.4*(1.-frost),s*mix(1.9,.7,frost)-run*3.1+id*11.));
  float grain=lattice(vec3(ring.xy*mix(8.,15.,max(frost,volt))+n*2.6*(1.-frost),s*mix(3.4,1.5,frost)-run*5.+id*5.));
  float threads=pow(max(0.,1.-abs(2.*grain-1.)),mix(2.6,5.,volt));
  float wave=exp(-22.*pow(s-run,2.))*(1.-b),left=1.35*(n-.5)+1.1*(slow-.5)+.72+.3*wave-.92*s-1.25*pow(b,1.35);
  if(left<=0.)discard;
  float rim=exp(-10.*left),near=pow(max(0.,1.-s),1.6)*(1.-b),open=smoothstep(.04,.5,abs(dot(h.normal,h.view)));
  float heat=clamp(.1+.45*left+.5*near+.45*(threads-.35)+.35*wave+.2*frost*rim,0.,1.);
  vec3 col=mix(mix(deep,body,smoothstep(.12,.55,heat)),glow,smoothstep(.55,1.,heat));
  float cover=smoothstep(0.,.1,left)*(.12*(1.-volt)+(.5+.3*volt)*threads+.3*rim+.42*near)*mix(.06,1.,open)*(1.-b*b);
  return vec4(col*(.75+.6*near+.7*threads*heat+.5*wave),min(.93,cover));
}
`
// options: {spot,at,span,bells:[[bend,reach,carried]…]}. A list of moments
// gives every bell of every moment its own copy.
export function crown({group,uniforms,detail,at,roll},{name='Crown',spot=0,at:when=0,span=.7,bells=[[1.5,1.6,.35],[1.2,1.9,.9],[.7,1.7,1.4]],order=5,glowing=true}){
  const hits=[when].flat(),spots=[spot].flat(),own=bells.slice(0,detail.pick(bells.length,Math.min(2,bells.length),1))
  return surface(group,{name,columns:detail.pick(56,32,18),rows:detail.pick(14,9,5),closed:true,uniforms,detail,order,transparent:true,
    ...(glowing?{blending:AdditiveBlending}:{}),shape:at+shape,paint:at+paint,
    copies:copiesOf(hits.length*own.length,i=>{
      const [bend,reach,carried]=own[i%own.length],k=Math.floor(i/own.length)
      return [[bend*roll.range(.9,1.1),reach*roll.range(.88,1.14),carried+roll.range(-.1,.1),roll.next()],[spots[k%spots.length],hits[k],span*roll.range(.85,1),0]]
    })})
}
