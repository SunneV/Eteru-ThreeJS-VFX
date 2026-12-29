import {AdditiveBlending} from 'three'
import {glyphs} from '../../../../core/formKit/glsl.js'
import {copiesOf,mark,surface,volume} from '../../../../core/formKit/parts.js'
import {grit} from '../../../../core/matter/grit.js'
import {eased,frame,lamp,matter,scatter,structure} from '../matter.js'
import {armillary} from './armillary.js'
import {planet,tremor} from './orbit.js'

export const plan=seed=>structure(seed,479,8,13)
const tide=frame+tremor

// The engraved wheel turns beneath a stationary bed of crushed glass.
// Light passes over one inscription at a time and is driven outward by
// the foot of the column at each impulse.
const wheel=tide+glyphs+grit+`
float wave(float t,float r){
  float age=max(0.,t);
  return step(0.,t)*peak((r-5.3*rush(age,4.1))*5.3)*exp(-age*2.35);
}
vec4 mark(vec2 p,float r,float a){
  vec4 g=grit(vec3(p*2.3,uPattern));
  float q=r/uSize;
  float turn=a-uDirection*(uT*.36+.29*quake(uT));
  float step1=TAU/uCount;
  float i=floor(turn/step1+.5);
  float sweep=turn-step1*i;
  vec2 local=q*vec2(sin(sweep),cos(sweep));
  float letter=mod(i+uCount,uCount);
  float rune=0.;
  if(q>2.31&&q<3.36)rune=ink(glyph((local-vec2(0.,2.83))/.39,uPattern+letter),.081);
  float rim=ink(q-2.37,.024)+ink(q-3.23,.032)+ink(q-3.37,.012);
  float etch=ink(abs(local.x)-.24+.17*abs(q-1.6),.015)*smoothstep(.48,.75,q)*(1.-smoothstep(2.28,2.45,q));
  float core=ink(q-1.39,.033)+ink(q-1.31,.016)+ink(q-.79,.017);
  vec2 facet=broken2(p*1.54+g.xy*.76);
  float stroke=exp(-19.*facet.x)*(.41+.61*g.z);
  float out1=quake(uT-r*.06);
  float front=wave(uT-1.25,q)+wave(uT-3.16,q)+wave(uT-uHit-.1,q);
  float write=smoothstep(.02,1.14,uT-.55*letter/uCount);
  float runes=(rim*.52+etch*.62+core*.71+rune*(.84+.32*cos(uT*3.1+letter)))*write;
  float dust=stroke*(1.-smoothstep(.93,3.87,q))*(.21+out1);
  // The last infall travels inward across the old seals. Each stroke
  // goes dark just after the wave has passed it.
  float pull=smoothstep(7.46,8.52,uT);
  float away=smoothstep(.04,.44,pull+q/3.67-1.);
  float fall=peak((q-3.51*(1.-pull)+.15*(g.z-.5))*6.)*smoothstep(.0,.11,pull);
  fall*=1.-smoothstep(.91,1.,pull);
  float land=uT-7.46-.2*(q-1.03);
  float stamp=peak(land*12.)*smoothstep(.72,1.34,q)*(1.-smoothstep(3.21,3.54,q));
  float glow=(runes+dust)*(.48+1.05*out1+.89*fall)+front*1.22+fall*(.34+.87*g.y);
  glow*=1.-.86*away;
  float stay=smoothstep(.02,.58,uT)*(1.-smoothstep(8.13,uDuration-.18,uT+.27*(g.x-.5)));
  vec3 c=vec3(.008,.003,.018)*(.36+.77*g.w)+uDeep*stroke;
  c+=(uBody*glow+uGlow*(glow*glow*.84+.26*rune))*uPower;
  c+=vec3(1.,.51,.114)*stamp*(.24+.54*rim+.77*rune+.38*stroke);
  float ink1=1.-smoothstep(2.97,3.48,q+.22*(g.x-.5));
  return vec4(c,stay*sat(ink1*.79+glow*2.+stamp*.63)*(1.-smoothstep(5.12,5.61,q)));
}
`

// A rising parcel winds into the shaft. Its flow reverses after the
// rupture and the column collapses into the hollow in the seal.
const pillar=tide+grit+`
float edge,arc,shade;
float density(vec3 p){
  float h=2.94+p.y*4.2;
  float top=altitude(uT);
  float live=smoothstep(1.13,1.48,uT)*(1.-smoothstep(7.64,8.35,uT));
  if(h<-.08||h>top+1.98||live<.001)return 0.;
  float t=uT-uHit;
  float height=sat(h/(top+.01));
  float thrust=quake(uT-h*.058);
  float shift=uT-2.*max(0.,t);
  vec2 out1=spun(uDirection*(height*2.14*uPath-shift*1.38))*p.xz;
  vec3 q=vec3(out1.x,h*.116-shift*.52,out1.y);
  vec4 a=grit(q*4.74+uPattern);
  vec4 b=grit(q*11.4+(a.xyz-.5)*1.48);
  float twist=a.x-.5+.58*(b.x-.5);
  #if OCTAVES > 1
    vec4 c=grit(q*23.6+b.wzy*1.73);
    twist+=.26*(c.x-.5);
  #endif
  float r=length(out1);
  float waist=.146+.24*peak(h*1.42)+.074*thrust+.093*height*height;
  float d=r-waist*uSize+.23*twist;
  float cap=1.-smoothstep(-.47,.76,h-top+.36*twist+.97*rush(t,4.1));
  float fire=peak((length(vec2(r*2.92,h-top))-1.16+.43*twist)*2.67)*smoothstep(-.22,.13,t);
  arc=peak(d*18.)*(.46+.76*a.y)+fire*.37;
  edge=thrust+peak(t*2.85);
  shade=.46*a.z+.54*b.y;
  float mass=cap*(1.-smoothstep(-.074,.12,d))+.21*fire;
  mass*=1.-rush(t,4.7)*smoothstep(-1.27,-.67,h-top)*(1.-smoothstep(.27,.54,r));
  return mass*smoothstep(-.09,.12,h)*live*(1.-smoothstep(.77,1.,length(p)));
}
vec3 tint(vec3 p,float d,float depth){
  float rim=arc*(.36+.79*shade)*(.68+.57*edge);
  vec3 shadow=vec3(.004,.002,.013)+uDeep*shade*.36;
  vec3 lit=(uBody*rim+uGlow*pow(rim,2.8)*.49)*uPower;
  return shadow+lit*(1.-.73*depth);
}
`

// Every streamer is fed by one inscription. The foot stays locked to the
// moving wheel. The head winds up through the void, slackening as it falls.
const strand=tide+`
vec3 pathTo(float v,float a,float width,float t){
  float top=altitude(t),after=t-uHit;
  float h=top*v;
  float twist=uLayout<.5?1.46:uLayout<1.5?3.18:4.71;
  float turn=a+uDirection*(t*.36+.29*quake(t)+twist*uPath*v+.26*sin(t*3.7-v*4.6+a)*v);
  float r=.46+2.37*pow(max(0.,1.-v),4.)+.36*v*v;
  r+=.21*sin(t*3.-v*5.7+a)*v+.54*quake(t-.05*h);
  r+=.43*peak((after-.28)*4.5)*v*v;
  vec2 out1=polar(turn)*(r+.61*width)*uSize;
  return vec3(out1.x,.041+h,out1.y);
}
`
const sweep=strand+`
vec3 surface(vec2 uv){
  float x=uv.x*2.-1.,v=uv.y;
  float width=(.066+.21*trait.z+.18*quake(uT-uv.y*.27))*(.62+v*.49);
  return pathTo(v,seat.x+x*width,.27*x,uT);
}
`
const shine=tide+grit+`
vec4 paint(Hit h){
  float y=h.uv.y,x=abs(h.uv.x*2.-1.);
  float flow=uT-2.2*max(0.,uT-uHit);
  vec4 g=grit(vec3(x*1.6,y*6.86-flow*4.23,h.trait.y*31.));
  vec4 s=grit(vec3(x*4.21,y*12.-flow*7.58,h.trait.x*19.)+1.52*g.xyz);
  float hot=.61*g.x+.39*s.z+.27*peak(x*5.);
  float d=smoothstep(.31,.77,hot)*(1.-x*x);
  d*=smoothstep(.0,.053,y)*(1.-smoothstep(.82,1.,y+.13*rush(uT-uHit,4.1)));
  d*=smoothstep(1.17,1.53,uT-.35*y)*(1.-smoothstep(7.21,8.17,uT+.35*y));
  float wave=quake(uT-y*.25);
  vec3 col=uDeep+.83*uBody*hot+uGlow*peak(x*4.)*(.23+.72*wave);
  return vec4(col*uPower,d*(.48+wave*.41));
}
`

const sparks=strand+`
vec4 mote(float clock){
  float t=clock*uDuration;
  float phase=fract((t-2.*max(0.,t-uHit))*(.37+.39*seat.x)+seat.w);
  float v=phase;
  float a=TAU*floor(seat.z*uCount)/uCount;
  vec3 p=pathTo(v,a,trait.y-.49,t);
  p+=wander(t*.18,seat.y*39.)*v*.47;
  float live=smoothstep(.27,1.26,t)*(1.-smoothstep(7.31,8.53,t));
  live*=smoothstep(.0,.14,phase)*(1.-smoothstep(.79,1.,phase));
  return vec4(p,(.008+.026*pow(trait.w,3.))*live);
}
`

export default function build(stage){
  const work=matter(stage,plan(stage.recipe.seed)),{detail,group,own,uniforms,picture,roll,hit}=work
  mark(group,{name:'Turning seal',radius:6.83,detail,uniforms,paint:wheel})
  const axis=volume(group,{name:'Column of night',detail,uniforms,density:pillar,tint:'',steps:[39,27,19],
    centre:[0,2.94,0],radii:[2.92,4.2,2.92],strength:8.3,order:4,sunk:true})
  const copies=copiesOf(own.count,i=>[[2*Math.PI*i/own.count,0,0,i],[roll.next(),roll.next(),roll.next(),0]])
  surface(group,{name:'Inflow',detail,uniforms,copies,rows:detail.pick(55,32,14),columns:detail.pick(8,5,3),
    shape:sweep,paint:shine,flat:true,transparent:true,blending:AdditiveBlending,order:5})
  scatter(work,'Streams of light',[1120,630,360],sparks)
  planet(work)
  const rings=armillary(work)
  return t=>{
    const f=t-hit,peak=x=>Math.exp(-x*x)
    const flare=.54*peak((t-1.25)*8.2)+.78*peak((t-3.16)*8.4)+peak(f*7.5)
    rings.visible=t>.016&&t<8.82
    axis.visible=t>1.13&&t<8.35
    const h=eased(1.2,2.58,t)*2.45+eased(3.14,4.44,t)*2.2
    const power=(6*eased(.0,1.17,t)+24*flare)*(1-eased(7.38,8.98,t))
    lamp(work,0,.28+h*(1-eased(7.05,8.23,t)),0,power,13)
    picture.shaft=.35*flare
    if(t<hit-.56)picture.contact[1]=.08
  }
}
