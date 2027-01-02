import {AdditiveBlending} from 'three'
import {copiesOf,mark,surface} from '../../../../core/formKit/index.js'
import {glazing} from '../glass.js'
import {orrery} from './orrery.js'
import {optics,points,prepare,structure} from '../light.js'

export const plan=seed=>structure(seed,11,18)

// The cut is a common edge. Long splinters form along it. Further out,
// stress travels on different fault lines in the two halves.
function banks(p,roll){
  const cut=Array.from({length:p.count+1},(_,i)=>[-3.04+6.08*(i+roll.range(-.25,.25))/p.count,roll.range(-.054,.054)])
  const result=[]
  for(const side of [-1,1]){
    let row=cut
    for(const depth of [.35,1.13,1.98]){
      const next=cut.map(([x],j)=>{
        const taper=.19+.81*Math.sin(j*Math.PI/p.count)**.61
        return [x+roll.range(-.087,.087),side*depth*taper*roll.range(.7,1.05)]
      })
      for(let j=1;j<row.length;j++){
        const [a,b,c,d]=[row[j-1],row[j],next[j],next[j-1]]
        if(roll.chance(.5))result.push([a,b,c],[a,c,d])
        else result.push([a,b,d],[b,c,d])
      }
      row=next
    }
  }
  return result
}
const shear=`
float slant(){return uPlan.z*(.14+uPlan.y*.13+uFlow.x*.016);}
float edgeAt(float x){return uT-uHit+.13-.26*(x/6.+.5);}
`
const sail=shear+`
void movePane(inout vec3 p,inout vec3 n,vec2 c){
  float side=sign(c.y),w=trait.z,t=edgeAt(c.x)-.026*abs(c.y)-trait.w*.08;
  float dt=max(0.,t),part=burst(t,14.),throwing=burst(t-.11,2.4);
  float build=smoothstep(.017,.79,uT-.32*w-.083*(c.y+2.18));
  float turn=throwing*(2.+dt)*(trait.w-.45)*2.3;
  float wide=(1.-smoothstep(1.13,3.38,dt-.44*w))*build;
  p*=wide;
  p.xy*=uPlan.w;
  p.xz=spun(turn)*p.xz;n.xz=spun(turn)*n.xz;
  float tip=2.1*(1.-build)+throwing*side*uFlow.y*(.55+dt);
  p.yz=spun(tip)*p.yz;n.yz=spun(tip)*n.yz;
  p.xy+=c*uPlan.w+vec2(.55*side*part-.56*throwing,.27*part*side+throwing*(trait.w-.48)*1.6);
  p.xy=spun(slant())*p.xy;n.xy=spun(slant())*n.xy;
  p.z+=(1.-build)*2.*(w-.47)+throwing*(w*3.82-.72);
  float ht=p.y+2.75-dt*dt*(.78+.83*w);
  p.y=max(.056+.038*w,ht)+.23*peak((ht+.8)*1.5)*smoothstep(0.,1.,-ht);
}`

const midnight=shear+orrery+`
vec4 paint(Hit h){
  vec2 q=restPoint(h.seat,h.trait,h.rest.xy);
  vec3 ray=reflect(-h.view,h.normal);
  float timePast=edgeAt(q.x),y=abs(q.y),edge=bevel(h);
  float age=timePast-.046*y-.06*h.trait.w;
  float n=strata(vec3(q*1.85,uFlow.x));
  float cloud=strata(vec3(q*4.1+2.4*n,uT*.23));
  float blade=peak((y+.054*n)*9.)*bell(timePast,2.3);
  float fracture=peak((age+.032)*11.);
  float shift=.055+.945*smoothstep(-.12,.1,timePast-.058*y);
  float flare=gloss(h.normal,h.view,33.);
  vec3 metal=mix(uBody*(.19+.57*n),uGlow*vec3(1.,.51,.24),smoothstep(.02,.63,ray.x));
  vec3 c=silverWorld(h.pos,ray);
  c+=uGlow*(flare*.64+edge*.062);
  c+=metal*shift*(edge*.84+fresnel(h.normal,h.view,3.)*.86);
  c+=uBody*shift*(.08+.38*cloud*cloud)+uGlow*(blade*2.7+edge*fracture*.91)*uPower;
  float frost=peak((y-.062*cloud)*61.)*smoothstep(-1.06,-.4,timePast);
  c+=frost*uGlow;
  float gone=smoothstep(1.78,3.51,age-.31*h.trait.z);
  // Even the slowest shard erodes into the last glint on the ground.
  float last=smoothstep(uDuration-.66,uDuration-.07,uT);
  if(max(gone,last)>=n)discard;
  return vec4(c,1.);
}`

// A stroke leaves hot fibres where the leading edge crossed the sheet.
function blade(s,p){
  const {group,detail,uniforms,roll}=s
  surface(group,{name:'The parting stroke',detail,uniforms,columns:detail.pick(116,76,42),rows:detail.pick(8,5,3),
    copies:copiesOf(p.count,(i,n)=>[[i,roll.range(-1,1),roll.next(),i/n],[roll.next(),roll.next(),roll.sign(),roll.next()]]),
    transparent:true,blending:AdditiveBlending,flat:true,order:4,shape:optics+shear+`
vec3 surface(vec2 v){
  float x=(v.x-.5)*8.55,t=edgeAt(x);
  float lift=burst(t,4.7);
  float w=sin(PI*v.x)*(.027+.11*(1.-seat.w));
  float bend=(.043+lift*.33)*seat.y*sin(v.x*PI+seat.z*2.);
  float y=(v.y-.5)*w+bend+lift*trait.z*(.14+.24*seat.w);
  vec2 q=spun(slant())*vec2(x*uPlan.w,y);
  return vec3(q.x,q.y+2.75,.065+seat.z*.09+lift*seat.z*.83);
}
`,paint:optics+shear+`
vec4 paint(Hit h){
  float x=(h.uv.x-.5)*8.55,age=edgeAt(x);
  float wash=bell(age,3.+h.seat.z*3.)+peak(age*36.);
  float n=lattice(vec3(x*4.,h.uv.y*5.,h.seat.x));
  float end=1.-smoothstep(2.84,4.14,abs(x));
  float k=wash*end*peak((h.uv.y-.5)*4.)*(.44+n)*uPower;
  return vec4(mix(uGlow,uBody,smoothstep(.04,.57,age+h.trait.w*.26)),k);
}`})
}

function dust(s){
  const {group,detail,uniforms}=s
  points(s,'Cut glass',1840,shear+`
vec4 mote(float f){
  float t=f*uDuration,x=(seat.x-.5)*6.26;
  float dt=t-uHit-.26*x/6.-seat.y*.081;
  float go=burst(dt,3.5),wake=max(0.,dt);
  vec2 q=spun(slant())*vec2(x+go*trait.x*1.65,(seat.w-.48)*go*4.51);
  float h=q.y+2.75-wake*wake*(.48+trait.y);
  float z=.14+go*1.95*trait.z;
  float grain=.006+.024*trait.x*trait.x;
  float scatter=go*(1.-smoothstep(1.13,3.54,wake))*smoothstep(-.16,.25,h);
  return vec4(q.x,max(.05,h),z,grain*scatter);
}`,{stretch:7})
  mark(group,{name:'Fall of glass',detail,uniforms,radius:5.5,paint:optics+shear+`
vec4 mark(vec2 p,float r,float a){
  float t=uT-uHit;
  vec2 v=spun(-slant()*.58)*(p-vec2(.09,.94));
  float n=strata(vec3(v*vec2(4.,15.),uSeed));
  float swath=peak((v.y-.26*n)*1.02)*peak(v.x*.31);
  float wet=smoothstep(1.,2.52,t)*(1.-smoothstep(2.76,uDuration-uHit-.07,t));
  float scar=peak(17.*(v.y-.4*(n-.35)))*smoothstep(.68,1.57,t);
  float glow=pow(n,4.)*2.6+bell(t,2.)*1.18+scar*2.21;
  return vec4(mix(uBody,uGlow,n)*glow,sat(swath*(wet+bell(t,1.9)))*(1.-smoothstep(4.5,5.4,r)));
}`})
}

export default function glasswake(s){
  const {recipe,roll}=s,p=plan(recipe.seed)
  prepare(s,p)
  glazing(s,'Splintered sky',banks(p,roll),sail,midnight)
  blade(s,p)
  dust(s)
  return t=>{
    const f=Math.min(1,Math.max(0,(t-s.hit+.13)/.26)),tilt=p.direction*(.14+.13*p.layout+.016*p.pattern)
    const x=(f-.5)*6.1
    s.light.position[0]=x*Math.cos(tilt)
    s.light.position[1]=Math.max(.15,2.75+x*Math.sin(tilt)-Math.max(0,t-s.hit)*1.1)
    s.light.intensity+=Math.exp(-Math.abs(t-s.hit)*5)*14*s.power
  }
}
