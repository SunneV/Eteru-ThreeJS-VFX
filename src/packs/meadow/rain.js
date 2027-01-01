import {SphereGeometry,Vector4} from 'three'
import {bodies,surface,copiesOf} from '../../core/formKit/parts.js'
import {dice} from '../../core/formKit/recipe.js'
import {bed} from '../../shared/meadow/level.js'
import {beadPath,release} from './lens.js'
import {blade} from '../../shared/meadow/blade/leaf.js'
import {crystal,water} from '../../shared/meadow/blade/dew.js'

const strike=blade+`
vec3 rim(float a,float t,float f){
  vec2 dir=unitAt(a);
  float tooth=pow(max(0.,cos(11.*a)),5.);
  float r=(.156+1.623*t)*(.734+.266*f)+.018*sin(a*7.+uPattern);
  float height=(2.6+.381*sin(a*3.+uPattern)+.84*tooth)*uPower*t-6.47*t*t;
  float scallop=(.46+.34*f+.18*tooth)*max(0.,height);
  return vec3(r*dir.x*uDirection,.026+scallop*f*f,r*dir.y);
}
`
const drops=strike+`
void pose(inout vec3 p,inout vec3 n){
  float t=uT-seat.w;
  vec3 spot=placeOnLeaf(abs(seat.x),seat.x<0.?0.:seat.y);
  float r=seat.z;
  if(seat.x>0.){
    float before=max(0.,-t),after=max(0.,t);
    vec3 fall=vec3(-.44*uDirection*uPath,4.59+4.38*before,-.126*uPath)*before;
    spot+=fall;
    if(t<0.)spot.y+=(trait.x-uLeaf.x)*(1.+.274*(5.17*seat.x-2.59));
    float squash=1.-.792*smoothstep(0.,.069,after);
    float stretch=squash+.327*smoothstep(.0,.32,before)+.058*cos(31.*t)*exp(-9.*abs(t));
    spot.y+=r*stretch*.952+.017;
    p.y*=stretch;n.y/=stretch;
    p.xz*=inversesqrt(stretch);
    r*=smoothstep(-.86,-.59,t)*(1.-smoothstep(.035,.12,after));
  }else{
    float age=max(.0,t-.093);
    vec3 lip=rim(trait.x,.093,1.);
    spot+=lip+vec3(trait.y*age*uDirection,trait.z*age-6.72*age*age,trait.w*age);
    spot.y+=(seat.y-uLeaf.x)*(1.+.274*(-5.17*seat.x-2.59));
    r*=smoothstep(.082,.115,t)*(1.-smoothstep(.388,.769,age));
  }
  p=spot+p*r;
}
`
// Surface tension keeps a small lens on the rib after the splash.
// Its position is attached until the instant the tip flicks it free.
const runner=blade+beadPath+`
uniform vec4 uRelease;
void pose(inout vec3 p,inout vec3 n){
  float t=uT-uHit;
  vec2 uvAt=beadAt(t);
  vec3 spot=placeOnLeaf(uvAt.x,uvAt.y);
  float age=max(0.,t-${release});
  if(age>0.){
    spot=uRelease.xyz+vec3(uDirection*.976,uRelease.w-5.31*age,.065)*age;
  }
  float wet=smoothstep(.13,.41,t)*(1.-smoothstep(.321,.559,age));
  float r=.147*wet*pow(uPower,.33);
  float flatten=.63+.124*sin(24.*t)*exp(-1.04*t)+.541*smoothstep(.0,.122,age);
  p.y*=flatten;n.y/=flatten;
  p.xz*=inversesqrt(flatten);
  p=spot+(p+vec3(0.,flatten*.861,0.))*r+vec3(0.,.019,0.);
}
`
const crown=strike+`
vec3 surface(vec2 q){
  float age=clamp(uT-uHit,0.,.47);
  vec3 spot=placeOnLeaf(.605,0.);
  vec3 p=rim(q.x*turn,age,q.y);
  p.y+=-.052*p.x*uDirection+.134*p.z*p.z+.047*p.z;
  return spot+p;
}
`
const film=water+`
vec4 paint(Hit h){
  float t=uT-uHit;
  if(t<=0.||t>=.456)discard;
  float top=h.uv.y;
  float lifetime=.445*sqrt(uPower);
  float fade=smoothstep(.0,.041,t)*(1.-smoothstep(.137,lifetime,t));
  float flute=sin(11.*h.uv.x*turn);
  vec4 c=water(h);
  c.rgb+=vec3(.73,.88,.96)*(.386+.28*flute)*pow(top,7.);
  return vec4(c.rgb,c.a*fade);
}
`

export function rain({group,detail,uniforms,recipe,own,record,hit,power},sample){
  const rng=dice(recipe.seed,819)
  const first=record.echoes[0][0],leave=hit+.093
  const rest=sample(leave,{}).stem,launch=(sample(leave+.004,{}).stem-rest)/.004
  const x=5.17*.987-2.59
  const stalk=t=>{
    const f=sample(t,{})
    return bed-.074*x+.019*x*x+f.stem*(1+.274*x)+.718*f.curl
  }
  const time=hit+release,y=stalk(time),speed=(stalk(time+.004)-y)/.004
  uniforms.uRelease={value:new Vector4(x*own.direction,y,0,speed)}
  bodies(group,{name:'Rain · sliding lens on the rib',detail,uniforms,
    geometry:new SphereGeometry(1,detail.pick(36,21,12),detail.pick(25,14,9)),
    pose:runner,paint:crystal,transparent:true,order:4})
  const copies=copiesOf(2+11*detail.pick(4,2,1),i=>{
    if(i<2){
      const t=i?hit:first,u=i?.605:.427
      return [[u,i?0:.141,(i?.201:.11)*Math.cbrt(power),t],[sample(t,{}).stem,0,0,0]]
    }
    const a=2*Math.PI*((i-2)%11)/11
    const speed=rng.range(1.53,4.997)
    return [[-.605,rest,rng.range(.018,.056),hit],
      [a,Math.cos(a)*speed,.27*launch+Math.sqrt(power)*rng.range(2.211,4.65),Math.sin(a)*speed*.59]]
  })
  bodies(group,{name:'Rain · two impacts and eleven fans of spray',detail,uniforms,copies,
    geometry:new SphereGeometry(1,detail.pick(25,14,9),detail.pick(17,9,5)),
    pose:drops,paint:crystal,transparent:true,order:5})
  surface(group,{name:'Rain · fluted crown at the midrib',detail,uniforms,
    columns:detail.pick(176,88,44),rows:detail.pick(24,16,8),shape:crown,
    paint:film,closed:true,transparent:true,order:4})
}
