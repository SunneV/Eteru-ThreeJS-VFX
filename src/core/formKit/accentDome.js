import {AdditiveBlending} from 'three'
import {copiesOf,surface} from './parts.js'

// A thin shell that swells out of a spot: a shock dome, a wall of pressed air,
// a charge that lets go. Its rim is torn into streaks that run up the shell,
// so it reads as gas under pressure and never as a glass ball.
const shape=`uniform float life;
vec3 surface(vec2 u){
  float b=past(life,seat.y)/seat.z;
  vec3 c=spot(seat.x,seat.y);
  if(b<0.||b>1.)return c;
  float a=u.x*6.28318531,h=u.y*mix(1.5707963,3.1415926,trait.w),r=trait.x*(1.-exp(-3.6*b))*size;
  vec3 d=vec3(cos(a)*sin(h),cos(h),sin(a)*sin(h));
  float bolt=style>1.5&&style<2.5?1.:0.;
  r*=1.+(.1+.06*bolt)*(strata(d*2.3+vec3(0.,b*1.6,trait.y*9.))-.5)*min(1.,b*5.);
  vec3 p=c+d*r*vec3(1.,trait.z,1.);
  p.y=max(p.y,.02);
  return p;
}
`
const paint=`uniform float life;
uniform vec3 deep,body,glow;
vec4 paint(Hit h){
  float b=past(life,h.seat.y)/h.seat.z;
  if(b<0.||b>1.)discard;
  float a=h.uv.x*6.28318531,id=h.trait.y*9.+pattern,facing=abs(dot(h.normal,h.view)),bolt=style>1.5&&style<2.5?1.:0.;
  vec3 d=vec3(cos(a)*sin(h.uv.y*1.57),h.uv.y,sin(a)*sin(h.uv.y*1.57));
  float slow=strata(d*2.1+vec3(id,-b*2.,0.)),fine=lattice(d*mix(8.,13.,bolt)+vec3(slow*2.,-b*6.,id));
  float thread=pow(max(0.,1.-abs(2.*fine-1.)),mix(3.,7.,bolt)),rim=pow(1.-facing,3.2),foot=smoothstep(.72,1.,h.uv.y)*(1.-h.trait.w);
  float left=smoothstep(.1+.75*b,.5+.6*b,slow+.35),fade=(1.-b)*(1.-b)*smoothstep(0.,.03,b);
  // Streaks along the way the shell grows, finer and sparser as it thins out.
  float tear=lattice(vec3(cos(a)*15.,sin(a)*15.,h.uv.y*3.5-b*5.+id)),torn=mix(smoothstep(.25+.35*b,.75+.15*b,tear*.7+slow*.45),1.,bolt);
  rim=mix(pow(1.-facing,4.6)*(.12+1.5*torn),rim,bolt);
  float light=(rim*1.1+foot*.55*(.4+.8*fine)+thread*(.16*mix(torn,1.,bolt)+.7*rim+.3*foot))*left,heat=clamp(rim+.5*foot+.6*thread*bolt,0.,1.);
  return vec4(mix(mix(deep,body,smoothstep(0.,.5,heat)),glow,smoothstep(.45,1.,heat))*(.8+.8*heat),min(1.,light)*fade);
}
`
// options: {spot,at,span,radius,tall,whole}. `tall` squeezes it, `whole`
// turns the half shell into a ball. Lists give a shell per moment.
export function dome({group,uniforms,detail,at,roll},{name='Dome',spot=0,at:when=0,span=.7,radius=3.4,tall=.8,whole=false,order=5}){
  const hits=[when].flat(),spots=[spot].flat(),sizes=[radius].flat()
  return surface(group,{name,columns:detail.pick(56,34,18),rows:detail.pick(18,11,6),closed:true,uniforms,detail,order,transparent:true,blending:AdditiveBlending,
    shape:at+shape,paint:at+paint,copies:copiesOf(hits.length,i=>[[spots[i%spots.length],hits[i],span,0],[sizes[i%sizes.length],roll.next(),tall,+whole]])})
}
