import {lichen} from './lichen.js'
import {DoubleSide} from 'three'
import {buildGeometry} from '../../../core/geometry/attributes.js'
import {bodies,copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {dice} from '../../../core/formKit/recipe.js'

// A small cushion of curved phyllids. Copies follow the actual bark normal
// and its recoil, with the tallest leaves bending a little farther behind.
function cushion(detail){
  const n=detail.pick(41,21,9),position=[],normal=[],index=[]
  for(let i=0;i<n;i++){
    const a=2.4*i,r=Math.sqrt(i/n),x=Math.cos(a),z=Math.sin(a)
    const length=.074+.073*(1-r)+.032*Math.sin(13.45*i)
    const width=detail.pick(.019,.024,.029)*(1+.31*Math.cos(a*16.72))
    const start=position.length/3
    for(const [k,s] of [[0,-.52],[0,.52],[.594,-1],[.594,1],[1,0]]){
      const offset=.176*r+.098*k*k
      position.push(x*offset-z*width*s,length*k,z*offset+x*width*s)
      normal.push(.73*x,.86-.281*k,.73*z)
    }
    index.push(start,start+1,start+2,start+1,start+3,start+2,start+2,start+3,start+4)
  }
  return buildGeometry({position:[position,3],normal:[normal,3]},index)
}

const moss=`
void pose(inout vec3 p,inout vec3 n){
  float a=seat.y;
  vec3 root=branch(seat.x,a);
  vec3 x=normalize(branch(seat.x+.014,a)-root);
  vec3 across=normalize(branch(seat.x,a+.015)-root);
  vec3 normal=normalize(cross(across,x))*uDirection;
  vec3 z=normalize(cross(x,normal));
  mat3 base=mat3(x,normal,z);
  float tip=p.y;
  p.xz=spun(seat.w)*p.xz;
  n.xz=spun(seat.w)*n.xz;
  p.y-=.036;
  p.x+=uLeaf.y*tip*.514;
  p=base*p*seat.z+root;
  n=base*n;
}
`
const velvet=frame+`
vec4 paint(Hit h){
  float blade=smoothstep(.03,.143,h.rest.y);
  float gold=smoothstep(.59,.96,h.trait.x);
  vec3 base=vec3(.014,.049,.008),tip=mix(vec3(.157,.367,.043),vec3(.427,.476,.066),gold);
  vec3 c=mix(base,tip,blade)*(.39+.725*keyed(h.normal));
  c+=vec3(.068,.086,.011)*blade*fresnel(h.normal,h.view,2.4);
  return vec4(c,1.);
}
`
const support=`
vec3 twig(float t){
  float hand=sign(seat.y);
  vec3 p=branch(seat.x,seat.y);
  float sway=.067*uLeaf.y+.021*sin(3.46*uT+seat.x);
  p.x+=uDirection*seat.z*t;
  p.y+=t*(seat.w-.197*t)+sway*t*t;
  p.z+=hand*(.386*t+.098*sin(3.79*t));
  return p;
}
`
const stem=support+`
vec3 surface(vec2 q){
  float u=q.y;
  vec3 p=twig(u);
  vec3 d=normalize(twig(u+.01)-p),x=normalize(cross(d,vec3(0.,1.,0.)));
  vec3 z=cross(d,x);
  vec2 section=unitAt(q.x*turn)*(.036-.026*u);
  return p+section.x*x+section.y*z;
}
`
const wood=frame+`
vec4 paint(Hit h){
  vec3 c=mix(vec3(.049,.018,.009),vec3(.218,.156,.036),h.uv.y);
  return vec4(c*(.36+.84*keyed(h.normal)),1.);
}
`
const leaves=support+`
vec3 surface(vec2 q){
  float u=q.x,v=2.*q.y-1.;
  float curve=sqrt(max(0.,sin(3.14159*u)));
  float lobes=.751+.249*cos(28.4*u+.829*v);
  float w=v*curve*lobes*.374;
  vec3 p=vec3(u,.124*abs(w)+.083*sin(3.41*u),w);
  p.y+=u*u*(trait.z+.063*sin(uT*3.94+seat.x-3.31*u)+uLeaf.y*.213);
  p.yz=spun(trait.z-.18)*p.yz;
  p.xz=spun(trait.y)*p.xz;
  p.x*=uDirection;
  return twig(trait.x)+p*trait.w;
}
`
const pigment=frame+`
vec4 paint(Hit h){
  float u=h.uv.x,v=abs(h.uv.y*2.-1.);
  float grain=lattice(vec3(h.uv*vec2(12.,9.),h.seat.x));
  float rib=ink(v,.039);
  float secondary=ink(abs(fract(4.713*u-.736*v+.037*grain)-.45),.026);
  float age=smoothstep(.8,2.8,h.seat.x);
  vec3 green=mix(vec3(.021,.079,.031),vec3(.161,.286,.034),u*.674+grain*.241);
  vec3 c=mix(green,vec3(.427,.181,.019),age*.657);
  c+=vec3(.143,.136,.021)*(.74*rib+secondary*.46+ink(1.-v,.033));
  return vec4(c*(.412+.794*keyed(h.normal)),1.);
}
`

export function understory(stage,bark){
  if(stage.record.form==='rhinoceros')return lichen(stage,bark+moss)
  const {group,detail,own,recipe,uniforms}=stage
  const rng=dice(recipe.seed,857)
  const arms=[[-2.413,1.135,-.591,.131],[-2.759,-1.683,-.73,.183],[2.116,1.227,.611,-.119]]
  const buds=arms.map(([x,a,s,y])=>[x+rng.range(-.131,.131),a,s,y])
  const copies=copiesOf(3,i=>[buds[i],[0,0,0,0]])
  surface(group,{name:'Oak · shoots rooted in the branch',detail,uniforms,copies,
    columns:detail.pick(11,7,5),rows:detail.pick(23,14,7),shape:bark+stem,paint:wood,closed:true})
  const blades=copiesOf(9,i=>{
    const seat=buds[Math.floor(i/3)]
    const angle=[1.43,.736,-.087][i%3]*Math.sign(seat[1])
    const shift=seat[2]<0?Math.PI-angle:angle
    return [seat,[.497+.251*(i%3),shift,rng.range(-.491,.097),rng.range(.596,.997)]]
  })
  surface(group,{name:'Oak · lobed leaves on the broken bough',detail,uniforms,copies:blades,
    columns:detail.pick(44,23,14),rows:detail.pick(12,8,4),shape:bark+leaves,paint:pigment})
  const colonies=copiesOf(own.count*3,i=>{
    const x=[-2.147,-.294,.763,2.186][i%4]+rng.range(-.631,.574)
    const a=(i%5?1:-1)*rng.range(.853,1.763)
    return [[x,a,rng.range(.451,1.279),rng.range(0,6.28)],[rng.next(),0,0,0]]
  })
  bodies(group,{name:'Moss · curling cushions in the bark fissures',detail,uniforms,copies:colonies,
    geometry:cushion(detail),pose:bark+moss,paint:velvet,side:DoubleSide})
}
