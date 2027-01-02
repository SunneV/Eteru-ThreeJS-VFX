import {DoubleSide} from 'three'
import {bodies,copiesOf,surface} from '../../../../core/formKit/parts.js'
import {frame} from '../../../../core/choreography/variation.js'
import {model} from '../../model.js'
import {light} from '../../cuticle.js'
import {shade} from '../../contact.js'
import {bed} from './score.js'

const crown=frame+`
uniform vec4 uBed;
float level(vec2 q){
  return ${bed}+uBed.x-.057*dot(q,q)+dot(uBed.yz,q);
}
vec3 place(vec3 p){
  p.x*=uDirection;
  return p;
}
`
const stem=light+`
vec4 paint(Hit h){
  float t=h.uv.y,rib=sin(turn*h.uv.x*9.),sun=keyed(h.normal);
  vec3 c=mix(vec3(.026,.079,.014),vec3(.236,.423,.059),.88*t);
  float dry=lattice(51.*h.pos+uPattern);
  c*=.81+.144*rib+.376*dry;
  return vec4(c*(.401+sun)+vec3(.257,.326,.124)*gloss(h.normal,h.view,31.),1.);
}
`
const petals=light+shade+`
vec4 paint(Hit h){
  float u=h.uv.x,v=h.uv.y;
  float mid=ink(v-.5,.046),fibre=pow(abs(sin((v*5.+.412*u)*3.141593)),7.);
  float light=keyed(h.normal),warm=backlit(h.normal);
  float edge=smoothstep(.78,.99,u);
  // Keep the five cups legible beneath the translucent gold forewings.
  float cup=smoothstep(.11,.88,u);
  vec3 ivory=mix(vec3(.114,.162,.024),vec3(.604,.642,.821),cup);
  float veins=1.-(.196*mid+.102*fibre)*u;
  vec3 c=ivory*(.166+.472*light+.103*warm+.138*h.trait.w)*veins;
  c+=mix(vec3(.022,.048,.095),vec3(.065,.049,.016),light)*cup;
  c+=edge*vec3(.066,.079,.098)+.076*uGlow*gloss(h.normal,h.view,39.);
  return vec4(c*shadowAt(h.pos),1.);
}
`
function florets(s,blooms){
  const copy=i=>{
    const f=blooms[Math.floor(i/5)]
    return [f.seat,[f.spin+1.256637*(i%5),f.radius,f.tip,f.kind]]
  }
  const {detail,group,uniforms}=s
  surface(group,{name:'White umbel · five cupped petals per floret',detail,uniforms,
    columns:detail.pick(7,5,3),rows:detail.pick(6,4,2),copies:copiesOf(5*blooms.length,copy),
    shape:crown+`
vec3 surface(vec2 q){
  float u=q.x,v=q.y*2.-1.,r=trait.y;
  float wide=.72*sqrt(max(.0,sin(u*2.83)))*smoothstep(.0,.27,u);
  float reach=u*(1.+.081*trait.w-.123*v*v-.081*bell(v*7.));
  vec2 xz=seat.xy+spun(trait.x)*vec2(reach,v*wide)*r;
  float curl=(.346*u*u+.177*v*v-.136+trait.z*u)*r;
  float delay=length(seat.xy-vec2(.219,.0))*.069;
  float t=uT-uHit-delay;
  float shake=bell((t-.186)*4.17)*sin(t*28.62+seat.w+.25*trait.x);
  float y=level(xz)+seat.z+curl-.056+.044*shake*u;
  return place(vec3(xz.x,y,xz.y));
}
`,paint:petals})
  const m=model(detail)
  m.oval(0,[0,0,0],[.052,.049,.05],0,0,detail.pick(6,5,4))
  const n=detail.pick(3,2,1)
  for(let i=0;i<n;i++){
    const a=6.283*i/n
    m.oval(1,[.041*Math.cos(a),.041,.041*Math.sin(a)],[.016,.031,.011],-.36,a,4)
  }
  bodies(group,{name:'Anthers · warm pollen heads',side:DoubleSide,detail,uniforms,
    geometry:m.finish(),copies:copiesOf(blooms.length,i=>[blooms[i].seat,[blooms[i].spin,0,0,0]]),
    pose:crown+`
void pose(inout vec3 p,inout vec3 n){
  p.xz=spun(trait.x)*p.xz+seat.xy;
  p.y+=level(seat.xy)+seat.z-.051;
  p=place(p);n.x*=uDirection;
}
`,paint:light+shade+`
vec4 paint(Hit h){
  vec3 c=mix(vec3(.417,.469,.021),uBody,h.part);
  return vec4((lacquer(h,c,41.)+.14*h.part*uGlow)*shadowAt(h.pos),1.);
}
`})
}

function branches(s,stems){
  const {group,uniforms,detail}=s
  surface(group,{name:'Radial peduncles, branching stems and pedicels',uniforms,detail,closed:true,
    columns:detail.pick(9,6,4),rows:detail.pick(8,5,3),copies:copiesOf(stems.length,i=>stems[i]),
    shape:crown+`
vec3 surface(vec2 q){
  float t=q.y,main=seat.w;
  vec3 p=mix(seat.xyz,trait.xyz,t);
  float r=trait.w*(1.-.33*t+.31*bell((t-.97)*19.));
  float crown=smoothstep(.063,1.43,p.y);
  p.y+=uBed.x*crown+dot(p.xz,uBed.yz)-.057*dot(p.xz,p.xz);
  vec2 drift=vec2(.131,-.109)*sin(p.y*1.939)*(1.-crown);
  p.xz+=drift+.038*breeze*crown*(1.-crown);
  vec3 d=normalize(trait.xyz-seat.xyz);
  vec3 v=normalize(cross(d,vec3(.37,0.,.94)));
  vec3 w=cross(d,v);
  p+=(v*cos(q.x*turn)+w*sin(q.x*turn))*r;
  if(main<.5)p.y-=.036*sin(t*3.141593);
  return place(p);
}
`,paint:stem})
}

function bracts({group,uniforms,detail,own}){
  surface(group,{name:'Umbel · divided green bracts',detail,uniforms,
    columns:detail.pick(13,9,6),rows:detail.pick(6,4,2),
    copies:copiesOf(5*(own.count-2),i=>[[Math.floor(i/5)*6.283/(own.count-2),i%5-2,0,0],[0,0,0,0]]),
    shape:crown+`
vec3 surface(vec2 q){
  float l=q.x,w=q.y*2.-1.,smaller=abs(seat.y);
  float t=mix(.073*smaller,1.-.137*smaller,l);
  float radius=t*(1.021+.147*cos(3.*seat.x+uPattern));
  float y=.873+(.66-.084*smaller)*t-.428*t*t;
  float ridge=.019*(1.-abs(w))*sin(t*3.14);
  vec2 xz=spun(seat.x+uPattern*.7)*vec2(radius,.146*l*seat.y+.054*w*sin(l*3.14));
  float crossWind=.027*t*sin(uT*3.18+seat.x);
  return place(vec3(xz.x,y+ridge+uBed.x*(.68+.21*t)+crossWind,xz.y));
}
`,paint:light+`
vec4 paint(Hit h){
  float rib=ink(h.uv.y-.5,.033);
  vec3 c=mix(vec3(.045,.127,.013),vec3(.39,.545,.044),.39*h.uv.x+.58*rib);
  return vec4(lacquer(h,c,36.)+.059*uGlow*backlit(h.normal),1.);
}
`})
}

export function umbel(s){
  const {own:p,roll}=s
  const stems=[[[0,0,0,1],[0,.873,0,.065]]],blooms=[]
  for(let j=0;j<p.count+7;j++){
    const outer=j>6
    const a=j===0?0:outer?6.283*(j-7)/p.count+p.pattern:6.283*j/6+p.pattern*.42
    const r=j===0?0:outer?1.071+.026*p.layout+.028*Math.sin(a*3.):.551
    const x=Math.cos(a)*r,z=Math.sin(a)*r
    stems.push([[0,.873,0,0],[x,1.331,z,.026]])
    for(let i=0;i<7;i++){
      const radius=i===0?0:roll.range(.164,.211)
      const phase=a+6.283*i/6+roll.range(-.123,.123)
      const u=x+radius*Math.cos(phase),v=z+radius*Math.sin(phase)
      const height=roll.range(-.023,.024)-(i>0?.013:0)
      stems.push([[x,1.331,z,0],[u,bed+height-.047,v,.0128]])
      blooms.push({seat:[u,v,height,a],spin:roll.range(0,6.28),radius:roll.range(.137,.176),
        tip:roll.range(-.062,.172),kind:roll.next()})
    }
  }
  branches(s,stems)
  bracts(s)
  florets(s,blooms)
  return blooms
}
