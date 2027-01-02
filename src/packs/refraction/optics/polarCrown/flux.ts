import {AdditiveBlending} from 'three'
import {copiesOf,dice,motes,surface} from '../../../../core/formKit/index.js'
import {optics} from '../light.js'

// A field line crosses its own belt filament at x=.5. Both ends are buried
// under the polar caps until the jets pull the loop apart.
const winding=`
vec3 coil(float t,float x,float strand,vec4 node){
  float age=t-uHit,phi=PI*(x-.5);
  float h=sin(phi),r=cos(phi),u=abs(h);
  float launch=.73*pow(u,4.);
  float open=burst(age-.31*launch,14.)*smoothstep(.59,.99,u);
  vec3 foot=threadLocal(t,crossing(node),0.,node.x,node.y);
  float core=coreAt(t),span=length(foot.xz);
  float turn=uPlan.z*(.28*sin(2.*phi)+.18*h*sin(node.x+t));
  vec2 dir=spun(turn)*(foot.xz/max(.001,span));
  float radius=mix(.29*core,span,r*r);
  float y=h*(.84*core+(.81+.135*node.z)*span*r)+foot.y*r*r;
  vec3 q=vec3(dir.x*radius,y,dir.y*radius);
  vec3 jetEnd=poleLocal(t,launch,.0,node.x,sign(h),.91+.08*node.z);
  q=mix(q,jetEnd,open);
  float turns=2.1+2.7*smoothstep(.86,4.27,t)+1.2*pinch(t);
  float angle=TAU*(strand/3.+uPlan.z*((x-.5)*turns-t*.48));
  float bore=(.025+.097*sin(PI*u))*(1.-.52*pinch(t));
  vec3 flank=vec3(-dir.y,0.,dir.x),outward=vec3(dir.x*r,h,dir.y*r);
  q+=bore*(flank*cos(angle)+outward*sin(angle));
  return world(q,t);
}
`

const conduction=`
float flux(float t,float d,float strand,vec4 node){
  float delay=1.-d+.24*node.z+.35*strand;
  return smoothstep(.33,1.48,t-delay)*(1.-smoothstep(.87,2.4,t-uHit+.64*d));
}
float train(float t,float d,vec4 node){
  return 1.23*t-.79*d+.37*node.y;
}
float packet(float t,float d,vec4 node){
  float heat=peak(5.2*sin(PI*train(t,d,node)));
  float strike=peak((t-uHit+.52*(1.-d))*8.);
  return heat*.67+strike;
}
`

function branches(s,knots,hues){
  const {group,detail,uniforms}=s
  surface(group,{name:'Magnetic braids',uniforms,detail,flat:true,transparent:true,blending:AdditiveBlending,
    columns:detail.pick(152,97,48),rows:detail.pick(4,2,1),
    copies:copiesOf(knots.length*3,i=>[knots[Math.floor(i/3)],[i%3,0,0,0]]),
    shape:hues+winding+conduction+`
vec3 surface(vec2 v){
  float d=abs(v.x*2.-1.),flow=packet(uT,d,seat);
  vec3 p=coil(uT,v.x,trait.x,seat);
  vec3 tangent=coil(uT,v.x+.001,trait.x,seat)-p;
  vec3 side=normalize(cross(eyePoint()-p,tangent)+vec3(1e-7));
  return p+(.059+.034*flow)*(v.y*2.-1.)*side;
}`,
    paint:hues+conduction+`
vec4 paint(Hit h){
  float d=abs(h.uv.x*2.-1.),w=h.uv.y*2.-1.,strand=h.trait.x;
  float flow=packet(uT,d,h.seat),hot=pinch(uT);
  float alpha=flux(uT,d,strand,h.seat);
  float depth=.62+.38*smoothstep(-1.3,1.2,dot(h.view,h.pos-focus));
  float wire=ink(w,.117)+.22*peak(2.84*w)+.085*peak(1.7*w);
  float shade=.68+.12*h.seat.y+(strand-1.)*.128+.13*d+.027*sin(uT*1.1);
  vec3 c=mix(spectrum(shade),uGlow,.052+.33*flow);
  float gather=.31+.44*smoothstep(.45,3.76,uT)-.09*hot;
  float cap=1.-.83*smoothstep(.54,.91,d);
  return vec4(c*(.46+1.85*flow)*gather*uPower,wire*alpha*depth*cap);
}`})
}

export function fieldLines(s,knots,hues,tint){
  branches(s,knots,hues)
  const {group,detail,uniforms}=s,roll=dice(s.recipe.seed,270)
  const count=detail.copies(Math.ceil(1680*detail.pick(1,.54,.24)),knots.length)
  motes(group,{name:'Current carriers',detail,uniforms,stretch:3.6,fit:true,
    copies:copiesOf(count,i=>[knots[i%knots.length],[roll.int(0,2),roll.sign(),roll.next(),roll.next()]]),
    mote:hues+winding+conduction+`
vec4 mote(float f){
  float t=f*uDuration;
  float d=fract(train(t,0.,seat)/.79+trait.z);
  float visible=flux(t,d,trait.x,seat)*smoothstep(.0,.11,d)*(1.-smoothstep(.88,1.,d));
  float flow=packet(t,d,seat);
  vec3 q=coil(t,.5+trait.y*d*.5,trait.x,seat);
  q+=wander(f,trait.w)*(.02+.13*trait.z);
  return vec4(q,(.003+.012*trait.w*trait.w)*visible*(1.+.42*flow)*(1.-.67*d*d));
}`,
    speck:optics+tint+`
vec4 speck(vec2 f,float speed){
  vec3 c=mix(spectrum(.47+.2*vSeat.y+.11*vTrait.x),uGlow,.48);
  return vec4(c*(2.27+2.1*uPower),peak(length(f)*2.12));
}`})
}
