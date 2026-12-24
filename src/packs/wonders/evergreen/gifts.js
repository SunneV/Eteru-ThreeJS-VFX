import {block,bodies,copiesOf,merged,surface} from '../../../core/formKit/index.js'
import {gl} from '../kit.js'
import {inked,tree,WHEN} from './tree.js'

// A gift is woven out of threads of light above its place, falls, bounces
// once and ties its bow. seat: x, z, size, moment. trait: turn, height, own
// number, colours.
const FALL=.66,DOWN=.40
const gift=tree+gl`
float sideOf(float own){return .80+.35*fract(own*13.);}
// Height of the box above its place, and how far it is squashed.
vec2 fallOf(float s){
  float f=s-${FALL},hang=.56;
  if(f<0.)return vec2(hang+.05*sin(s*5.),0.);
  if(f<${DOWN})return vec2(hang*(1.-f*f/${DOWN*DOWN}),-.10*f/${DOWN});
  float b=f-${DOWN},q=b/.42;
  return vec2(q<1.?.15*4.*q*(1.-q):0.,.24*exp(-7.*b)*cos(15.*b)+(q>1.?.10*exp(-8.*(b-.42))*sin(18.*(b-.42)):0.));
}
float landed(float s){return s-${FALL+DOWN};}
mat2 aroundOf(vec4 trait,float s){return spun(trait.x+turn*1.6*pow(max(0.,1.-s/${FALL+DOWN}),2.));}
`
const boxed=gift+gl`
void pose(inout vec3 p,inout vec3 n){
  float s=now()-seat.w,own=trait.z;
  if(s<0.){p=vec3(0.);return;}
  vec2 f=fallOf(s);
  float grown=.35+.65*smoothstep(0.,.55,s),flat1=1.-f.y;
  vec3 d=vec3(1.+.5*f.y,trait.y*flat1,(1.+.5*f.y)*sideOf(own))*seat.z*grown;
  p*=d;n=normalize(n/d);
  mat2 m=aroundOf(trait,s);
  p.xz=m*p.xz;n.xz=m*n.xz;
  float tilt=.35*(own-.5)*(1.-smoothstep(${FALL+DOWN-.1},${FALL+DOWN},s));
  p.xy=spun(tilt)*p.xy;n.xy=spun(tilt)*n.xy;
  p+=vec3(seat.x,f.x-.02,seat.y);p*=size;
}
`
const paper=inked(gift)+gl`
uniform vec3 dyes[4];
vec3 dyeOf(float k){return k<.5?dyes[0]:k<1.5?dyes[1]:k<2.5?dyes[2]:dyes[3];}
vec4 paint(Hit h){
  float t=now(),s=t-h.seat.w,own=h.trait.z,kind=floor(fract(own*31.)*4.);
  vec3 q=h.rest,p=h.pos/size,m=abs(q-vec3(0.,.5,0.));
  float left=leftOf(p.y+.15*own,lattice(p*7.),t);
  if(left<0.)discard;
  // The face in its own two directions.
  vec3 w=step(max(m.yzx,m.zxy),m);
  vec2 f=w.y>.5?q.xz:w.x>.5?vec2(q.z,q.y-.5):vec2(q.x,q.y-.5);
  vec2 net=abs(fract(f*7.+.25)-.5);
  float weave=smoothstep(0.,${FALL-.06},s),thread=min(net.x,net.y);
  if(thread>weave*.52+.03)discard;
  vec3 dye=dyeOf(h.trait.w),band=dyeOf(mod(h.trait.w+1.+floor(own*2.),4.));
  float d=0.;
  if(kind<.5)d=smoothstep(.02,-.02,abs(fract((f.x+f.y)*3.5)-.5)-.14);
  else if(kind<1.5)d=smoothstep(.17,.13,length(fract(f*5.)-.5));
  else if(kind<2.5){vec2 g=(fract(f*3.)-.5)*2.;float a=atan(g.y,g.x),r=length(g);d=smoothstep(.06,.0,abs(mod(a+.5236,1.0472)-.5236)*r-.02)*step(r,.72);}
  else d=smoothstep(.03,.0,abs(fract(f.y*4.)-.5)-.06);
  // The satin ribbon runs over the lid and down all four sides.
  float satin=smoothstep(.092,.080,w.y>.5?min(abs(q.x),abs(q.z)):abs(f.x)),lid=step(.5,h.part);
  vec3 cloth=mix(mix(dye,mix(dye,vec3(.9,.8,.6),.75),d*.8),band*1.2,satin);
  float key=keyed(h.normal),shine=pow(max(0.,dot(h.normal,normalize(KEY+h.view))),mix(18.,50.,satin)),under=.45+.55*smoothstep(-.02,.16,p.y);
  vec3 col=cloth*(.10+.72*key)*under*(1.-.35*smoothstep(.70,.77,q.y)*(1.-lid)*step(q.y,.78))+(.10+.35*satin)*shine*mix(glow,cloth,.4);
  col+=vec3(.03,.06,.11)*fresnel(h.normal,h.view,3.)+mix(dye,glow,.4)*.25*h.edge;
  float near=smoothstep(${WHEN.light-.1},${WHEN.light+.7},t)*breathOf(t);
  col+=cloth*body*.85*near*(.4+.6*max(0.,h.normal.y))+cloth*glow*starOn(p,t)*1.6;
  // Threads of light that cool down to paper.
  float hot=1.-smoothstep(${FALL-.25},${FALL+DOWN+.30},s),wire=smoothstep(.09,.0,thread);
  col=mix(col,cloth*.6+mix(deep,body,.6)*.30*(.4+.6*key),hot*.75);
  col+=mix(body,glow,.35)*hot*(wire*(2.6-1.7*weave)+1.6*h.edge+.10);
  return vec4(burnt(col,left),1.);
}
`
// Bows. seat as the gift, trait.x turn, trait.y height of the box, trait.z own
// number, trait.w colours + 10 * strand: 0..3 loops, 4 and 5 loose ends.
const tied=gift+gl`
vec3 surface(vec2 u){
  float t=now(),s=t-seat.w,j=floor(trait.w/10.),k=u.x*2.-1.,v=u.y,g=sprung((landed(s)-.10-.05*j)*1.5),own=trait.z,z=seat.z;
  if(g<=0.)return vec3(0.,-9.,0.);
  vec2 f=fallOf(s);
  float a=j<4.?j*1.5708+.55+.3*(own-.5):(j-4.)*3.14159+1.2+own,wave=.05*sin(t*2.7+own*20.+j)+.10*dot(windOf(t-.3),vec2(cos(a),sin(a)));
  vec3 out1=vec3(cos(a),0.,sin(a)),side=vec3(-out1.z,0.,out1.x),p;
  if(j<4.){
    float l=z*(.40+.06*sin(j*2.+own*9.))*g,b=3.14159*v;
    p=out1*l*sin(b)*(1.-.10*sin(b))+vec3(0.,1.,0.)*(l*(.42*sin(b)+.40*sin(2.*b)*sin(b))+.02);
    p+=side*k*z*.105*(.30+.70*sin(b));p.y+=wave*l*sin(b)*2.;
  }else{
    float l=z*.78*g,top=.5*z;
    float x=l*v,over=max(0.,x-top*.86);
    p=out1*(x-over*.72)+vec3(0.,1.,0.)*(.045*sin(v*9.)*z-over*1.0+.02)+side*k*z*.085*(1.-.25*v)+out1*wave*over*1.5;
    p+=side*(.25*wave)*v*v;
    if(v>.93)p-=out1*(1.-abs(k))*.05*z;
  }
  p.xz=aroundOf(trait,s)*p.xz;
  return (p+vec3(seat.x,f.x-.02+trait.y*(1.-f.y)*z,seat.y))*size;
}
`
const satin=inked(gift)+gl`
uniform vec3 dyes[4];
vec4 paint(Hit h){
  float t=now(),j=floor(h.trait.w/10.),own=h.trait.z,c=mod(mod(h.trait.w,10.)+1.+floor(own*2.),4.),k=h.uv.x*2.-1.,v=h.uv.y;
  vec3 p=h.pos/size,dye=c<.5?dyes[0]:c<1.5?dyes[1]:c<2.5?dyes[2]:dyes[3];
  float left=leftOf(p.y+.15*own,lattice(p*7.),t);
  if(left<0.)discard;
  float key=keyed(h.normal),fold=.6+.4*cos(k*2.2),shine=pow(max(0.,dot(h.normal,normalize(KEY+h.view))),16.),hem=smoothstep(.80,.90,abs(k));
  vec3 col=dye*1.25*(.12+.85*key)*fold+mix(glow,dye,.35)*.55*shine+mix(body,glow,.3)*.40*hem;
  float near=smoothstep(${WHEN.light-.1},${WHEN.light+.7},t)*breathOf(t);
  col+=dye*body*.9*near+dye*glow*starOn(p,t)*2.;
  col+=mix(body,glow,.5)*1.8*exp(-3.2*max(0.,landed(t-h.seat.w)-.1));
  return vec4(burnt(col,left),1.);
}
`
// How the gifts lie round the foot: a ring, a heap to one side, two groups.
const heaps=[(k,roll)=>k*6.283+roll.range(-.14,.14),(k,roll)=>1.8+(k-.5)*3.7+roll.range(-.08,.08),(k,roll)=>(k<.5?1.9:.25)+(k%.5)*2*1.4+roll.range(-.08,.08)]
export function giftsOf({roll,layout,gifts}){
  return Array.from({length:gifts},(_,i)=>{
    const a=heaps[layout]((i+.5)/gifts,roll),r=(i%2?1.30:1.92)+roll.range(-.08,.10),size=roll.range(.40,.60)*(i%2?1.12:.92)
    return {seat:[Math.cos(a)*r,Math.sin(a)*r,size,WHEN.give+i/gifts*.95+roll.range(0,.06)],trait:[roll.range(-.5,.5)-a,roll.range(.62,1.08),roll.next(),i%4]}
  })
}
export function parcels(group,{base,H,detail,gifts,dyes}){
  const own={...base,uniforms:{...base.uniforms,dyes:{value:dyes}}},bevel=detail.pick(.018,.018,0)
  const box=merged([block({size:[1,.80,1],bevel}).translate(0,.40,0),block({size:[1.07,.23,1.07],bevel}).translate(0,.885,0)],(g,i,index)=>index)
  bodies(group,{name:'Gifts',geometry:box,...own,copies:copiesOf(gifts.length,i=>[gifts[i].seat,gifts[i].trait]),pose:H+boxed,paint:H+paper})
  surface(group,{name:'Bows',columns:detail.pick(3,2,2),rows:detail.pick(18,12,8),...own,copies:copiesOf(gifts.length*6,i=>{const {seat,trait}=gifts[Math.floor(i/6)]
    return [seat,[trait[0],trait[1],trait[2],trait[3]+10*(i%6)]]}),shape:H+tied,paint:H+satin})
}
