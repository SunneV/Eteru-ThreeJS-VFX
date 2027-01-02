import {AdditiveBlending} from 'three'
import {mark,surface} from '../../../../core/formKit/index.js'
import {cavity,vaultOfNight} from './vault.js'
import {glazing} from '../glass.js'
import {galaxy,optics,points,prepare,structure} from '../light.js'

export const plan=seed=>structure(seed,9,15)

// The same angular divisions meet on either side of a crack. An off-centre
// stress point and several broken arcs prevent a regular fan of triangles.
function mirror(p,r){
  const origin=[.22*Math.cos(p.pattern),.27*Math.sin(p.pattern)]
  const angles=Array.from({length:p.count},(_,i)=>(i+r.range(-.21,.21))*2*Math.PI/p.count+p.pattern)
  const rings=[.14,.36,.67,1].map((v,k)=>angles.map(a=>{
    const radial=v*(k===3?1:r.range(.78,1.18)),turn=a+r.range(-.052,.052)
    return [Math.cos(turn)*radial+origin[0]*(1-radial),Math.sin(turn)*radial+origin[1]*(1-radial)]
  }))
  const panes=[]
  for(let i=0;i<angles.length;i++){
    const j=(i+1)%p.count
    panes.push([origin,rings[0][i],rings[0][j]])
    for(let k=1;k<rings.length;k++){
      const a=rings[k-1],b=rings[k]
      if(r.chance(.5))panes.push([a[i],b[i],b[j]],[b[j],a[j],a[i]])
      else panes.push([b[i],b[j],a[j]],[a[i],b[i],a[j]])
    }
  }
  return panes
}


// Divide the fracture into three moving fronts. Each prism and its trail
// sample the same helix at different instants, including on a backwards seek.
const join=cavity+`
float lockTime(vec2 c,float key){
  float turn=(atan(c.y,c.x)-uFlow.x)*uPlan.z/TAU;
  return 1.07+.97*fract(turn*3.)+.33*length(c)+.091*key;
}
vec3 pathToMirror(float t,vec2 c,vec2 key){
  float r=length(c),lock=lockTime(c,key.x);
  float q=sat((lock-t)/1.82);
  float spiral=q*(1.22-.22*q),angle=atan(c.y,c.x);
  angle-=uPlan.z*spiral*(5.72+.35*r+.18*key.y);
  vec2 goal=proportions()*r;
  vec2 reach=vec2(4.32+.9*key.y,2.44+.18*key.y);
  vec2 p=polar(angle)*mix(goal,reach,spiral);
  float z=spiral*(1.87*cos(angle+uFlow.x)+1.55*(key.x-.56));
  return vec3(p,z)+vec3(0.,2.64+.22*spiral,0.);
}`

const spin=join+`
void movePane(inout vec3 p,inout vec3 n,vec2 c){
  float r=length(c),a=cold(r,trait.w),dt=max(0.,a),w=trait.z,open=burst(a,9.-w*6.);
  float lock=lockTime(c,w),launch=.39*(lock-1.07)+.083*trait.w;
  float show=smoothstep(launch,launch+.32,uT);
  float loose=smoothstep(0.,1.24,lock-uT);
  vec2 aim=normalize(c+.001)*(.42+trait.w*.72)*open;
  float turn=uPlan.z*((open+dt*1.35)*(w-.49)*4.8+loose*(3.74+1.79*trait.w));
  float twist=loose*(2.1+w)+uPlan.z*open*(.52+trait.w);
  p.xy*=proportions();
  p*=show*(1.-smoothstep(3.21,4.04,dt-.23*w));
  p.xz=spun(turn)*p.xz;n.xz=spun(turn)*n.xz;
  p.yz=spun(twist)*p.yz;n.yz=spun(twist)*n.yz;
  float spin=-.65*turn+loose*(3.22+2.1*w);
  p.xy=spun(spin)*p.xy;n.xy=spun(spin)*n.xy;
  vec3 center=pathToMirror(uT,c,trait.zw);
  center.xy+=aim;
  center.y+=(.18+w*.64)*open-.93*dt*dt;
  if(center.y<.08){
    p.y*=.09+.91*exp(9.*(center.y-.08));
    center.y=.079+abs(center.y)*.13*exp(-max(0.,-center.y)*.95);
  }
  center.z+=open*(.16+1.6*trait.w)*uFlow.y;
  p+=center;
}`

function tails(s,copies){
  const {group,detail,uniforms}=s
  surface(group,{name:'Comet tails of the glass',detail,uniforms,copies,columns:detail.pick(23,14,7),rows:1,
    transparent:true,blending:AdditiveBlending,flat:true,order:4,shape:optics+join+`
vec3 surface(vec2 v){
  vec2 c=(seat.xy+seat.zw+trait.xy)/3.;
  float lock=lockTime(c,trait.z);
  float t=uT-v.x*(.12+.32*trait.w);
  vec3 center=pathToMirror(t,c,trait.zw);
  float w=(.05+.19*trait.z)*(1.-v.x*.92);
  w*=smoothstep(.0,.28,t-.39*(lock-1.07)-.083*trait.w)*smoothstep(0.,.26,lock-t);
  vec3 radial=normalize(center-vec3(0.,2.64,-.001));
  return center+(v.y-.5)*w*radial;
}`,paint:optics+`
vec4 paint(Hit h){
  float x=h.uv.x,y=h.uv.y-.5;
  float core=peak(19.*y)+.42*peak(42.*(y+.26));
  float line=peak(3.6*y)*.31+core*.73;
  vec3 hue=mix(uBody,vec3(1.,.51,.19),smoothstep(.58,.93,h.trait.z));
  return vec4(mix(hue,uGlow,core*.4)*1.51,line*(1.-x)*(1.-x));
}`})
}

const silver=join+galaxy+`
vec4 paint(Hit h){
  vec2 q=restPoint(h.seat,h.trait,h.rest.xy);
  vec2 c=(h.seat.xy+h.seat.zw+h.trait.xy)/3.;
  float r=length(q),a=cold(r,h.trait.w),edge=bevel(h);
  float nearLock=uT-lockTime(c,h.trait.z);
  float loose=1.-smoothstep(-.19,.13,nearLock)+smoothstep(-.05,.17,a);
  vec3 ray=reflect(-h.view,h.normal);
  vec3 field=h.pos*.21+ray;
  float grain=strata(field*5.+uSeed);
  float mist=strata(field*14.+grain*3.);
  float ribbon=peak((field.y+.38*field.x+.38*grain-.71)*6.1);
  vec3 color=skyBehind(h.pos,ray)*.69+mix(uDeep,uBody,grain)*(.041+.32*grain*grain);
  color+=mix(vec3(.92,.094,.32),uBody,lattice(field*3.+uSeed))*ribbon*pow(mist,2.)*1.34;
  color+=uGlow*.032*pow(1.-sat(abs(ray.y)),8.);
  float shine=peak((q.x+.38*q.y-2.37+uT*.8)*7.);
  float flash=peak((a+.24-.21*r)*11.)+.52*peak(nearLock*10.);
  float split=smoothstep(-.83,-.57,a-.27*r);
  float glint=gloss(h.normal,h.view,33.)+fresnel(h.normal,h.view,5.);
  float facets=smoothstep(.0,.11,a)*(.22+.39*abs(ray.y));
  color+=uGlow*(.12*shine+glint*.62)+uBody*facets*.28;
  vec3 metal=mix(vec3(.25,.68,.94),vec3(1.,.51,.19),smoothstep(.2,.82,ray.y+.36*ray.x));
  float thin=pow(1.-sat(abs(dot(h.normal,h.view))),2.);
  color=mix(color,color*.34+metal*(.18+.46*glint)*mix(.14,1.,sat(loose+split)),edge*.92);
  color+=uGlow*edge*(flash*1.15+bell(a,4.)*1.1)*uPower;
  color+=metal*thin*.51;
  float orbit=length((q+vec2(.03,-.12))*vec2(.91,1.11));
  float angle=atan(q.y,q.x);
  float etch=ink(orbit-.82,.002)+.81*ink(orbit-.837,.001)+ink(r-.92,.008);
  float trim=ink(sin(angle*uPlan.x*2.),.061)*smoothstep(.73,.81,orbit)*step(orbit,.897);
  color+=vec3(.86,.43,.115)*(1.55*etch+1.23*trim)*(.46+.54*smoothstep(.2,.91,grain));
  float fade=smoothstep(2.23,4.04,a-.25*h.trait.w);
  float alpha=.12+.05*grain+.62*loose+edge*(.23+.46*split+.42*flash)+.62*etch+.53*trim;
  return vec4(color,sat(alpha)*(1.-smoothstep(grain-.21,grain+.02,fade*1.08)));
}`

function moonlight(s){
  const {group,detail,uniforms}=s
  mark(group,{name:'Moon pools',detail,uniforms,radius:5.1,paint:optics+`
vec4 mark(vec2 p,float r,float a){
  float t=uT-uHit;
  float n=strata(vec3(p*vec2(1.43,7.3),uSeed));
  float ht=smoothstep(1.08,1.82,t)*(1.-smoothstep(2.84,4.13,t));
  float edge=peak((r-3.4*burst(t-1.42,2.9)+.37*n)*9.)*bell(t-1.42,1.76);
  float glass=peak(abs(p.y)*1.33)*peak(abs(p.x)*.47);
  float run=length(p*vec2(.88,1.17))+.42*(n-.5);
  float ring=peak((run-1.94*burst(t-3.26,3.))*10.)*bell(t-3.26,1.4);
  float erode=smoothstep(.22,.74,n)*smoothstep(0.,.52,uDuration-uT);
  float trace=smoothstep(0.,.27,uT)*(.21+.39*ht)*glass*n*(1.-smoothstep(2.84,4.14,t));
  return vec4(mix(uDeep,uBody,n)+uGlow*max(edge,ring),sat(trace+(edge*.68+ring*.55)*erode));
}`})
  points(s,'Moondust',1750,`
vec4 mote(float f){
  float t=f*uDuration,age=t-uHit-.26*seat.z,fly=burst(age,2.57),go=max(0.,age);
  float a=TAU*seat.x+uPlan.z*(f*(1.+trait.y)*uFlow.y+4.57*burst(t,1.6));
  float r=(.32+1.75*seat.w)*smoothstep(0.,2.55,t)+fly*(.61+1.62*trait.y);
  vec3 v=vec3(polar(a)*r,(seat.z-.5)*2.6+fly*(trait.z-.31)*3.2);
  v.y+=2.64+fly*trait.y-go*go*(.38+.96*trait.z);
  float k=bell(age,1.01)+.37*smoothstep(.03,1.97,t)*(1.-smoothstep(.12,2.85,age));
  float floorTime=smoothstep(-.2,.06,v.y);
  v.y=max(.055,v.y);
  return vec4(v,(.006+.026*pow(seat.y,4.))*k*floorTime);
}`)
}

export default function moonGlass(s){
  const {recipe,roll}=s,p=plan(recipe.seed)
  prepare(s,p)
  vaultOfNight(s)
  const shards=glazing(s,'Silver shards',mirror(p,roll),spin,silver,true)
  tails(s,shards)
  moonlight(s)
  return t=>{
    const f=Math.min(1,Math.max(0,(t-5.45)/1.98))
    s.light.intensity+=9*Math.sin(Math.PI*t/s.duration)**2
    s.light.position[1]=2.64*(1-f)+.14*f
  }
}
