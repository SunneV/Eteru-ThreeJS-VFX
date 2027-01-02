import {SphereGeometry} from 'three'
import {bodies,copiesOf,surface} from '../../../core/formKit/parts.js'
import {frame} from '../../../core/choreography/variation.js'
import {dice} from '../../../core/formKit/recipe.js'
import {bed} from '../../../shared/meadow/level.js'
import {light} from '../cuticle.js'
import {shade} from '../contact.js'
import {understory} from './understory.js'

// Preserve the analytical patch used by the leg solver along the crown.
const bark=frame+`
uniform vec4 uLeaf;
vec3 branch(float x,float a){
  float wave=.037*sin(2.42*x);
  float elbow=smoothstep(2.42,3.713,-x),tip=smoothstep(2.681,3.16,x);
  float dry=smoothstep(.837,1.173,abs(a));
  float flute=.028*sin(19.*a+.81*x)+.021*sin(35.*a-1.42*x);
  float r=1.+dry*(flute+.059*sin(6.41*a+x*1.49+uPattern)+.057*cos(2.7*x-.21))-.293*tip;
  float pressure=uLeaf.x*(1.+.175*x);
  float y=${bed}+.041*x+wave+pressure-.737*(1.-r*cos(a))-1.16*elbow+.161*tip;
  return vec3((x+.274*elbow)*uDirection,y,1.236932*r*sin(a)-.233*tip-.195*elbow);
}
`
const shape=bark+`
vec3 surface(vec2 q){
  float a=turn*(q.x-.5);
  float x=q.y*6.834-3.69;
  float taper=smoothstep(.0,.024,min(q.y,1.-q.y));
  float rough=.204*sin(a*7.)+.123*cos(a*13.)+.073*sin(a*17.);
  x+=sign(x)*rough*(1.-smoothstep(.0,.067,min(q.y,1.-q.y)));
  vec3 p=branch(x,a);
  vec3 axis=branch(x,0.)-vec3(0.,.737-.204*smoothstep(2.681,3.16,x),0.);
  return mix(axis,p,taper);
}
`
const paint=light+shade+`
uniform float uBreed;
float barkCell(vec2 p){
  vec2 root=floor(p);
  vec2 uv=fract(p);
  float near=9.,far=9.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    vec2 shift=vec2(float(i),float(j));
    vec2 d=shift+cellular3(vec3(root+shift,uPattern)).xy-uv;
    float s=dot(d,d);
    far=min(far,max(s,near));
    near=min(s,near);
  }
  return sqrt(far)-sqrt(near);
}
vec4 paint(Hit h){
  float x=h.pos.x*uDirection,a=turn*(h.uv.x-.5);
  vec3 p=vec3(x,a,uPattern);
  float knots=lattice(p*vec3(1.71,3.8,1.));
  float d=lattice(p*vec3(6.7,31.,1.));
  float dust=lattice(h.pos*57.+uPattern);
  float wave=.11*sin(x*2.7)+.573*knots+.26*d+.142*dust;
  vec2 wood=vec2(1.94*x+wave,7.88*a+1.481*wave);
  float crack=barkCell(wood);
  float scale=1.-smoothstep(.064,.31,length(fwidth(wood)));
  float occlusion=1.-smoothstep(.0,.148,crack);
  float striation=sin(134.*a+9.133*knots+17.83*wave+1.34*x);
  float grain=knots*.37+d*.337+dust*.311;
  vec3 c=mix(vec3(.031,.009,.009),vec3(.409,.189,.078),grain*grain);
  c*=.661+.583*grain-.692*occlusion+.143*striation*scale;
  c+=vec3(.116,.059,.022)*ink(abs(crack-.184),.063)*scale;
  float moss=smoothstep(.579,.936,knots*.69+.29*d+.152*dust)*smoothstep(.19,.931,abs(a));
  vec3 tone=uBreed<1.5?vec3(.054,.144,.016):vec3(.081,.179,.146);
  c=mix(c,tone*(.54+.793*d+.136*striation),moss);
  if(uBreed>1.5)c=c*vec3(.697,.984,1.246)+vec3(.009,.013,.024)*grain;
  float end=1.-smoothstep(.016,.039,min(h.uv.y,1.-h.uv.y));
  float rings=.539+.151*sin(613.*abs(h.uv.y)+4.3*knots);
  c=mix(c,vec3(.441,.166,.061)*rings,end);
  vec3 n=h.normal;
  vec3 dx=dFdx(h.pos),dy=dFdy(h.pos);
  vec3 width=cross(dy,n),height=cross(n,dx);
  float area=dot(dx,width);
  float relief=scale*(.0079*grain-.0162*occlusion+.0021*striation);
  n=normalize(n-(dFdx(relief)*width+dFdy(relief)*height)*sign(area)/max(.000001,abs(area)));
  c*=.233+.871*keyed(n);
  c+=vec3(.069,.034,.011)*gloss(n,h.view,37.)*dust;
  return vec4(c*shadowAt(h.pos),1.);
}
`
const weep=bark+`
void pose(inout vec3 p,inout vec3 n){
  float wet=trait.x;
  vec3 at=branch(seat.x,seat.y);
  float sway=sin(uT*9.7+seat.x)*uLeaf.x*2.43;
  vec3 scale=vec3(1.,seat.w+sway,.819)*seat.z;
  p.xz*=1.-wet*.34*p.y;
  p=at+p*scale;
  p.y-=seat.z*.239*wet;
  n=normalize(n/scale);
}
`
const resin=light+`
vec4 paint(Hit h){
  float sun=keyed(h.normal);
  float grain=lattice(h.pos*39.+uPattern);
  float edge=fresnel(h.normal,h.view,2.1);
  vec3 dry=mix(vec3(.059,.084,.013),vec3(.267,.331,.074),grain*sun);
  vec3 sap=mix(vec3(.211,.046,.006),vec3(.829,.237,.016),(.62+.31*grain)*sun);
  sap+=vec3(.411,.196,.054)*edge+vec3(.952,.914,.773)*gloss(h.normal,h.view,81.);
  return vec4(mix(dry,sap,h.trait.x),1.);
}
`

export function oak(stage){
  const {group,record:{form},detail,uniforms,recipe,own}=stage
  surface(group,{name:'Oak · bending bough and fissured ridges',detail,uniforms,shape,paint,closed:true,
    columns:detail.pick(84,58,32),rows:detail.pick(108,69,39)})
  understory(stage,bark)
  if(form!=='stagbeetle')return
  const rng=dice(recipe.seed,921)
  const copies=copiesOf(own.count,i=>{
    const side=i%4?1:-1
    const base=-.937
    const x=i<5?base+rng.range(-.407,.261):rng.range(-2.814,2.783)
    const a=side*rng.range(1.027,1.891)
    const wet=i<5||i%4===0
    return [[x,a,rng.range(.037,.129),wet?rng.range(1.18,2.153):.537],[wet?1:0,0,0,0]]
  })
  const geometry=new SphereGeometry(1,detail.pick(15,9,6),detail.pick(11,7,5))
  bodies(group,{name:'Oak · amber sap and lichen',detail,uniforms,geometry,copies,pose:weep,paint:resin})
}
