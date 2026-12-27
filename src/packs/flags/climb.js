import {AdditiveBlending} from 'three'
import {copiesOf,surface} from '../../core/formKit/index.js'
import {gl} from '../../shared/showKit.js'
import {SHOW} from './timing.js'

// The rising sparks: from their feet on the ground they wind up to one point,
// slow at first, then fast, and almost stand where the shell breaks.
// foot: place on the ground, the moment it leaves, how wide it winds.
export const lights3=gl`
uniform vec3 lights[3];
// The moment of the second blow.
uniform float gone;
vec3 lightOf(float h){return h<.3333?lights[0]:h<.6667?lights[1]:lights[2];}
vec3 softLight(float h){return mix(mix(lights[0],lights[1],smoothstep(.15,.5,h)),lights[2],smoothstep(.5,.85,h));}
`
export const rising=heart=>gl`
const vec3 CORE=vec3(${heart[0]},${heart[1]},${heart[2]});
vec3 riseAt(vec4 foot,float t){
  float q=clamp((t-foot.z)/(${SHOW.blow}-foot.z),0.,1.),e=1.-pow(1.-pow(q,1.6)*.9999,2.0),far=1.-e,a=e*foot.w*5.5*way*turn+pattern+foot.x*2.;
  vec3 p=mix(vec3(foot.x,.05,foot.y),CORE,e);
  p.xz+=normalize(foot.xy+1e-3)*sin(3.14159*e)*.55;
  return p+vec3(sin(a),.25*sin(a*1.7),cos(a))*.62*foot.w*sqrt(max(0.,far))*smoothstep(0.,.10,e);
}
`
export function feetOf({roll,climbing,side}){
  const turn=roll.range(0,6.283)
  return Array.from({length:climbing},(_,i)=>{
    // From one side they stand in a fan, or in a ring around the place.
    const a=side?(i+.5)/climbing*1.9-.95+(side>0?0:Math.PI):turn+(i+roll.range(-.2,.2))/climbing*6.283,r=roll.range(2.3,3.7)
    // How wide it winds follows from its place, so that shed sparks know it too.
    const x=Math.cos(a)*r*(side?.66:.8),wide=x*3.7
    return [x,Math.sin(a)*r*(side?.9:.75)+.4,SHOW.climb+roll.range(0,.22),.55+.6*(wide-Math.floor(wide))]
  })
}
const wake=gl`
vec3 surface(vec2 u){
  float t=now(),s=min(t,${SHOW.blow})-u.y*.46;
  if(t<seat.z||t>${SHOW.blow+.45})return vec3(0.,-9.,0.);
  s=max(s,seat.z);
  float old=t-s;
  vec3 p=riseAt(seat,s)+wander(s*1.4+trait.x,trait.y*9.)*.30*old*wild*u.y,go=riseAt(seat,s+.015)-riseAt(seat,s-.015)+vec3(0.,.002,0.),toEye=eyePoint()-p;
  p.y-=.4*old*old;
  return p+normalize(cross(go,toEye)+1e-5)*(u.x-.5)*(.15+.34*u.y)*sqrt(min(1.,u.y*14.+.1));
}
`
const powder=lights3+gl`
vec4 paint(Hit h){
  float t=now(),v=h.uv.y,x=abs(h.uv.x*2.-1.),on=smoothstep(0.,.10,t-h.seat.z)*(1.-smoothstep(${SHOW.blow},${SHOW.blow+.40},t));
  float n=strata(vec3(h.uv.x*2.6,v*8.-t*12.,h.trait.x*30.)),grit=lattice(vec3(h.uv.x*9.,v*60.-t*3.,h.trait.y*40.));
  float torn=smoothstep(1.,.1,x+1.1*(n-.5)+.30*v),l=torn*pow(max(0.,1.-v),1.3)*on,heart1=exp(-v*13.)*smoothstep(.7,0.,x);
  vec3 c=lightOf(h.trait.w),gold=vec3(1.,.55,.16);
  vec3 col=mix(gold,c,smoothstep(.05,.6,l))*(.35+1.1*smoothstep(.45,.85,grit))+mix(c,vec3(1.),.75)*(1.8*heart1+.35*l*l);
  return vec4(col*min(1.25,force),min(1.,l+heart1*on));
}
`
export function climbing(w){
  const {group,own,H,uniforms,detail,roll,heart}=w,feet=w.feet=feetOf({...own,roll})
  surface(group,{name:'Rising sparks',columns:3,rows:detail.pick(30,20,12),uniforms,detail,transparent:true,blending:AdditiveBlending,order:5,
    copies:copiesOf(feet.length,i=>[feet[i],[roll.next(),roll.next(),roll.next(),(i%3+.5)/3]]),shape:H+rising(heart)+wake,paint:H+powder})
}
