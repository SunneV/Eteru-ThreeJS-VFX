import {Color} from 'three'
import {copiesOf,surface} from './parts.js'

// Dust, steam or smoke pushed out by a hit and left to thin out: soft lit
// squares that face the eye. `lit` is the colour of a side in the light,
// `flow` where the air carries them in their time.
const shape=`uniform float life;
uniform vec4 pushOf;
uniform vec3 flow;
vec3 surface(vec2 u){
  float b=past(life,seat.y)/seat.z;
  vec3 c=spot(seat.x,seat.y);
  if(b<0.||b>1.)return c;
  float a=trait.x*6.2832,q=1.-exp(-3.*b);
  c+=vec3(cos(a),0.,sin(a))*pushOf.x*(.35+.65*trait.y)*q*size+vec3(0.,pushOf.y*(.3+.7*trait.w)*b+.2*q,0.);
  c+=flow*b*(.6+.4*trait.z);
  c+=wander(b*.4+trait.x,seat.w*7.)*wild*.22*b;
  float r=pushOf.z*(.55+.45*trait.z)*(.35+.65*q+.35*b)*size;
  vec3 toEye=normalize(eyePoint()-c),right=normalize(cross(vec3(0.,1.,0.),toEye)+1e-5),up=cross(toEye,right);
  return c+right*(u.x-.5)*2.*r+up*(u.y-.5)*2.*r;
}
`
const paint=`uniform float life,dense;
uniform vec3 shade,lit,body;
vec4 paint(Hit h){
  float b=past(life,h.seat.y)/h.seat.z;
  vec2 p=(h.uv-.5)*2.;
  float r=length(p),id=h.seat.w*5.7+pattern;
  if(b<0.||b>1.||r>1.)discard;
  vec2 q=p*spun(h.trait.x*6.+b*1.2*turn);
  float n=strata(vec3(q*1.6,id+b*1.1)),fine=strata(vec3(q*3.7+n,id+4.+b*1.6)),k=n*.65+fine*.35;
  float cover=smoothstep(.12,.62,(1.-r)*1.1+(k-.55)*1.5-.35*b);
  float light=clamp(.45+.4*dot(p,vec2(-.4,.75))+1.1*(k-.5),0.,1.),heat=exp(-7.*b)*(1.-r);
  return vec4(mix(shade,lit,light*light*(3.-2.*light))+body*heat*1.4,cover*dense*(1.-b)*smoothstep(0.,.08,b));
}
`
const soot={shade:{value:new Color('#080707')},lit:{value:new Color('#4d423d')}}
// `dark` makes it black smoke. push: how far out, how far up, radius of one puff.
export function puffs({group,uniforms,detail,at,roll},{name='Puffs',spot=0,at:when=0,span=1.2,count=12,push=[1.6,.7,.8],shade,lit,dark=false,dense=.55,flow=[0,0,0],order=4}){
  const hits=[when].flat(),spots=[spot].flat()
  return surface(group,{name,columns:1,rows:1,detail,order,transparent:true,uniforms:{...uniforms,...(dark?soot:{}),pushOf:{value:[...push,0]},flow:{value:flow},...(shade?{shade,lit}:{}),dense:{value:dense}},
    shape:at+shape,paint:at+paint,copies:copiesOf(detail.copies(count,4),(i,n)=>[[spots[i%spots.length],hits[i%hits.length]+roll.range(0,.02),span*roll.range(.6,1),i+1],
      [(i+roll.range(.1,.9))/n,roll.next(),roll.next(),roll.next()]])})
}
