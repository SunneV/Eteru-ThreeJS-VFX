import {SphereGeometry} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {light} from '../../materials/satin.js'
import {life,spine} from './larva.js'

// The upper end of a haul follows the jaws. Beads retain their distance
// from the *lower* end. They disappear one by one as they reach the mouth.
const support=`
uniform vec3 uHook;
float loadAt(float x){
  float d=abs(x-uHook.x*uDirection);
  float lag=uT-uHit-.139*d;
  float shock=sin(18.9*lag)*exp(-4.37*max(0.,lag))*smoothstep(.0,.137,lag);
  float haul=dot(uMuscles.wzyx,vec4(.42,.79,.53,.27))*exp(-.726*d);
  return .57*uPulse.w-.118*shock+.057*haul;
}
float anchorY(float x){
  return 3.407+.112*x*x+.069*sin(3.93*x)+loadAt(x);
}
`
const strand=frame+life+support+`
uniform vec3 uEnd;
float span(){
  return seat.w>.5?distance(uHook,uEnd)+.237:seat.z;
}
vec3 silkAt(float x){
  float lengthwise=span(),u=x/lengthwise;
  if(seat.w>.5){
    vec3 shaft=normalize(uEnd-uHook);
    vec3 p=uHook+x*shaft;
    float tail=max(0.,x-(lengthwise-.237));
    p.x+=tail*tail*.94*sin(uPulse.z*15.19);
    p.z+=tail*tail*.83*cos(uPulse.z*12.47);
    return p;
  }
  float anchor=seat.x;
  vec3 o=vec3(anchor*uDirection,anchorY(anchor),seat.y);
  float gust=.097*sin(uPulse.z*2.441+anchor*.413+.548*u)+.033*sin(uPulse.z*4.293-u*1.36);
  float d=abs(anchor-uHook.x*uDirection);
  float lag=uT-uHit-.146*d-.122*u;
  float response=sin(11.8*lag)*exp(-2.27*max(lag,0.))*smoothstep(.0,.083,lag);
  float pull=(uMuscles.w-uMuscles.y)*exp(-.551*d);
  o.x+=u*uDirection*(.033*anchor+gust+.169*response+.096*pull);
  o.y-=x*(1.-.0007*cos(2.93*uPulse.z+anchor));
  o.z+=u*(.094*sin(2.39*uPulse.z+u*1.32+anchor)+.123*response-.071*pull);
  return o;
}
`
const wire=strand+`
vec3 surface(vec2 uv){
  float radius=seat.w>.5?.00513:.00341;
  vec3 p=silkAt(uv.y*span());
  p.xz+=radius*unitAt(turn*uv.x);
  return p;
}
`
const threadColor=light+life+`
vec4 paint(Hit h){
  curtain(h);
  float light=exp(-.51*length(h.pos-uLamp));
  float fleck=.5+.5*cos(31.1*h.uv.y+uT*3.2+h.seat.x);
  vec3 c=mix(vec3(.096,.271,.446),uGlow,light+.076*fleck);
  c+=vec3(.119,.304,.294)*h.seat.w;
  return vec4(c,.479+.397*h.seat.w);
}
`
const pearl=strand+`
void pose(inout vec3 p,inout vec3 n){
  float x=span()-trait.x;
  if(x<=.0){
    p=vec3(0.);
    return;
  }
  float r=trait.y*smoothstep(.0,.046,x);
  float lag=sin(18.617*(uT-uHit)-trait.x*1.91)*bell((uT-uHit-.473)*1.561)*seat.w;
  float elongate=1.246+.264*lag+.061*sin(3.43*uT+trait.z);
  vec3 scale=vec3(inversesqrt(elongate),elongate,inversesqrt(elongate));
  float cap=1.-.123*p.y;
  p.xz*=cap;
  p=silkAt(x)+p*scale*r;
  n=normalize(n/scale);
}
`
const dropColor=light+life+`
vec4 paint(Hit h){
  curtain(h);
  vec3 n=h.normal,v=h.view,r=reflect(-v,n);
  vec3 source=uLamp-h.pos;
  float rim=fresnel(n,v,1.66);
  float major=h.seat.w,lower=smoothstep(.31,.91,-r.y);
  float strength=1./(1.+.96*dot(source,source));
  vec3 lit=normalize(source);
  float caustic=pow(max(0.,dot(-n,normalize(lit-.689*v))),5.4);
  float shine=pow(max(0.,dot(r,lit)),31.);
  float point=gloss(n,v,71.);
  float cool=smoothstep(.08,.69,r.y);
  vec3 c=vec3(.003,.051,.081)+vec3(.015,.194,.218)*(cool+.264*major);
  c+=vec3(.041,.37,.441)*(lower+.34*rim);
  c+=uGlow*(.473*rim+.771*caustic+1.642*shine+1.16*point);
  c+=uBody*strength*(1.63+uPulse.x);
  c*=.649+.241*major+.28*strength;
  c+=vec3(.637,1.,1.)*pow(max(0.,dot(r,normalize(vec3(.47,.67,.61)))),81.);
  return vec4(c,1.);
}
`

export function fishing(s){
  const {group,detail,own,uniforms,roll}=s
  const lines=[[0,0,own.rope+.237,1]],beads=[]
  for(let i=0;i<own.count;i++){
    let x=-2.653+(i+.5)*4.728/own.count
    x+=roll.range(-.051,.051)
    if(x>own.anchor-.362)x+=.757
    const z=roll.range(-.427,.126)-(i%2?.13:0)
    lines.push([x,z,roll.range(1.09,2.964),0])
  }
  for(const seat of lines){
    const step=own.pitch*roll.range(.86,1.227),radius=roll.range(.026,.043)
    for(let i=0;i*step<seat[2];i++){
      const rank=i===0?1.52:1
      const r=rank*(seat[3]?.045:radius)*roll.range(.811,1.138)
      const length=i>0?i*step+roll.range(-.027,.027):0
      beads.push([seat,[length,r,roll.range(0,6.283),0]])
    }
  }
  surface(group,{name:'Snares · tensioned lines',detail,uniforms,closed:true,transparent:true,
    copies:copiesOf(lines.length,i=>[lines[i],[0,0,0,0]]),columns:detail.pick(6,5,4),
    rows:detail.pick(26,17,9),shape:wire,paint:threadColor})
  hammock(s,lines)
  const n=detail.pick(12,9,6)
  bodies(group,{name:'Snares · droplets',geometry:new SphereGeometry(1,n,Math.round(n*.72)),
    copies:copiesOf(beads.length,i=>beads[i]),detail,uniforms,pose:pearl,paint:dropColor})
}

// Cross-ties land exactly on a hanging line or wrap the moving body.
// The long upper strands run all the way up to the cave roof.
const ties=frame+spine+support+`
vec3 rail(float x,float phase){
  float sag=anchorY(x);
  float end=smoothstep(2.428,3.126,abs(x));
  float bow=sin(2.11*x+phase);
  float z=-.137+.296*bow+.179*sin(3.17*x-.37*phase);
  return vec3(x*uDirection,sag+end*.694+.067*bow,z);
}
vec3 surface(vec2 uv){
  float t=uv.y,a=turn*uv.x,phase=trait.x;
  vec3 q,normal=vec3(0.,cos(a),sin(a));
  if(seat.w<.5){
    float x=mix(-3.23,3.23,t);
    q=rail(x,phase);
    q.y+=.047*sin(4.79*x+phase)+.016*cos(8.13*x-phase);
  }else if(seat.w<1.5){
    vec3 anchor=rail(seat.x,phase);
    anchor.z=seat.y;
    anchor.y=anchorY(seat.x);
    vec3 end=rail(seat.x+trait.z,phase);
    end.y+=trait.w;
    q=mix(anchor,end,t);
    q.y-=.036*sin(3.141593*t);
    normal=normal.yxz;
  }else if(seat.w<2.5){
    vec3 upper=rail(uHook.x*uDirection+trait.z,phase);
    q=mix(uHook,upper,t);
    q.y+=.058*sin(3.141593*t);
  }else{
    vec3 back=axis(seat.x);
    vec3 anchor=rail(back.x*uDirection+trait.z,phase);
    float side=sign(trait.z);
    q=mix(back,anchor,t);
    q.z+=.196*side*sin(t*3.141593);
    q.y-=.186*sin(t*3.141593);
  }
  return q+trait.y*normal;
}
`
const gossamer=light+life+`
vec4 paint(Hit h){
  curtain(h);
  float wet=.5+.5*sin(h.trait.x+34.*h.uv.y+uT*1.94);
  float glow=exp(-length(uLamp-h.pos)*.706);
  vec3 c=vec3(.113,.342,.421)+uGlow*glow+vec3(.237,.382,.419)*wet;
  return vec4(c,.222+.096*wet);
}
`
function hammock(s,lines){
  const {detail,group,uniforms,roll}=s
  const bundles=[]
  const loop=(seat,length,height,r)=>bundles.push([seat,[roll.range(0,6.284),r,length,height]])
  for(let i=0;i<detail.pick(18,12,7);i++)loop([0,0,0,0],0,0,roll.range(.004,.012))
  for(let i=1;i<lines.length;i++){
    const [x,z]=lines[i]
    for(const k of [-1,1]){
      const high=i%4===0&&k>0
      loop([x,z,0,1],k*roll.range(.249,.614),high?1.961:.058,high?.009:.005)
    }
  }
  for(const s of [-1,1]){
    loop([0,0,0,2],.281*s,0,.009)
    for(let i=1;i<8;i++)loop([i/8,0,0,3],.219*s,0,.005)
  }
  surface(group,{name:'Snares · supporting hammock',detail,uniforms,closed:true,transparent:true,
    copies:copiesOf(bundles.length,i=>bundles[i]),columns:detail.pick(5,4,3),
    rows:detail.pick(57,29,12),shape:ties,paint:gossamer})
}
