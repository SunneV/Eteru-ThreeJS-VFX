import {AdditiveBlending} from 'three'
import {copiesOf,mark,surface} from '../../../core/formKit/index.js'
import {galaxy,optics,points,prepare,structure} from './light.js'

export const plan=seed=>structure(seed,6,12)

// Sparks, arcs and the edge of the opening all sample one broken line.
// Its tree does not re-roll with time. A much finer discharge races along it.
const bank=`
float zig(float k,float key){
  float n=floor(k);
  return mix(cellular(vec3(n,key,uSeed)),cellular(vec3(n+1.,key,uSeed)),fract(k))-.5;
}
float angle(){return uPlan.z*(.21+.28*uPlan.y+.18*(uFlow.y-.74));}
vec3 world(vec3 p){
  p.xy=spun(angle())*p.xy;
  return p+vec3(0.,2.86,0.);
}
float level(float y){
  float f=uT-uHit;
  float charge=smoothstep(.03,.41,uT)*smoothstep(-1.91,-.33,f+y*.77);
  return charge*(1.-smoothstep(1.86,3.13,f+y*.39));
}
vec3 shore(float y,float side){
  float f=uT-uHit,k=level(y);
  float tooth=zig(y*7.,5.)*.49+zig(y*21.,3.)*.28+zig(y*59.,1.)*.09;
  float fault=.44*sin(4.3*y+uFlow.x)+tooth;
  float reach=(.86+.26*uPlan.y)*uFlow.y;
  float mouth=(.049+burst(f,32.)*reach)*(.94+.14*sin(7.*y+uFlow.x)+.24*zig(y*11.,side));
  float width=mouth*pow(max(0.,1.-y*y),1.57)*k*(.52+.48*k);
  return vec3(fault+side*width,2.73*y*uPlan.w,.12*tooth+.18*width*side);
}

// The cross-section goes all the way from one lip down a bent crevasse
// and back up the opposite wall. A closing section takes its stars with it.
vec3 recess(float y,float side,float z,float t){
  float open=burst(t-uHit,9.3)*pow(level(y),2.);
  float k=pow(max(0.,1.-y*y),.64)*open;
  float lean=.29*sin(y*5.+z*3.+uFlow.x)+.14*zig(y*11.+2.*z,26.);
  float inset=1.-.39*z-.61*smoothstep(.71,1.,z);
  vec3 bank=shore(y,side);
  vec3 p=mix(shore(y,0.),bank,inset);
  p.y*=1.-.22*z*open;
  p.x+=k*z*(lean-side*.056*sin(z*18.));
  p.z-=z*k*(3.25+.75*uFlow.y);
  return p;
}
`
const opening=optics+bank+`
vec3 surface(vec2 v){
  float x=v.y*2.-1.;
  return world(recess(v.x*2.-1.,sign(x),1.-abs(x),uT));
}`
const forks=optics+bank+`
vec3 surface(vec2 v){
  float age=uT-uHit,y=seat.x,side=seat.y;
  float t=v.x,w=v.y*2.-1.,go=burst(age-.032*trait.z,21.);
  vec3 start=shore(y,side),end=shore(y+seat.z,-side);
  vec3 tip=start+vec3(side*seat.w,trait.y,trait.x)*(.4+.6*go);
  vec3 d=mix(mix(start,end,t),mix(start,tip,t),trait.w);
  float noise=.36*zig(7.*t,seat.x)+.21*zig(26.*t,trait.x)+.073*zig(77.*t,trait.z);
  d.xy+=vec2(.65,1.)*sin(t*PI)*noise;
  d.z+=sin(t*PI)*(.4+noise)*trait.z+.04;
  vec2 axis=mix(end,tip,trait.w).xy-start.xy;
  d.xy+=normalize(vec2(-axis.y,axis.x)+.0001)*w*(.091+.035*trait.z)*(1.-t*.8);
  return world(d);
}`

const voltage=optics+bank+`
vec4 paint(Hit h){
  float age=uT-uHit,stagger=h.trait.z,side=h.trait.w;
  float t=h.uv.x,w=abs(h.uv.y*2.-1.),flow=age-t*.077;
  float sparked=smoothstep(-.044,.026,flow+.08*stagger);
  float seal=level(h.seat.x);
  float pre=.46*smoothstep(-.91,.02,flow)*(1.-t);
  float flutter=.19+.81*peak(2.*sin(age*(8.+stagger*5.)+h.seat.x*14.+stagger*4.+t));
  float width=mix(.11,.29,flutter)*(.84+.46*bell(age,4.));
  float channel=peak(w/max(.01,width));
  float light=(.38+flutter)*mix(.36,1.,side);
  float wash=light*seal*sat(pre+sparked)*(1.-smoothstep(.59,1.,t)*side);
  vec3 c=mix(uBody*.91,uGlow*2.7,channel*flutter);
  return vec4(c*uPower,wash*(.27*peak(w*2.1)+channel));
}`
const elsewhere=optics+bank+galaxy+`
vec4 paint(Hit h){
  float y=h.uv.x*2.-1.,x=h.uv.y*2.-1.,edge=abs(x),age=uT-uHit;
  float z=1.-edge;
  vec3 ray=-h.view;
  vec3 far=normalize(ray+h.pos*.034);
  vec2 q=spun(-angle())*far.xy;
  float n=strata(vec3(q*9.,uFlow.x+uT*.16));
  float plume=strata(vec3(q*25.+2.71*n,uFlow.x-uT*.23));
  float nebula=peak((q.x+.37*q.y+.29*(n-.5))*15.);
  float opening=burst(age,51.);
  vec3 dust=mix(uDeep*.16,vec3(.94,.032,.47),plume*plume);
  vec3 stars=skyBehind(h.pos,ray)+dust*nebula*(.2+plume*2.7);
  float inset=peak((q.x+.37*q.y+.29*(n-.5)+.055)*37.);
  stars+=vec3(.11,.42,.98)*inset*plume*.75+fleck(normalize(ray+.02*h.pos),42.)*3.;
  float wall=strata(vec3(h.pos*.94+vec3(uFlow.x,0.,uT*.57)));
  float flake=strata(vec3(y*9.,x*4.,uFlow.x)+wall*2.71);
  float vein=z+.038*zig(y*18.,sign(x))+.027*zig(y*46.,sign(x))+.048*(wall-.4);
  float tier=sin(vein*15.7);
  float ledge=peak(7.*tier)*smoothstep(.07,.18,z);
  float stepLight=peak(2.*tier);
  float ripple=peak(6.*(vein-age*1.14));
  float flash=peak(4.*sin(4.1*age+7.*y+3.*z+.9*sign(x)));
  vec3 face=mix(uDeep*.12,vec3(.17,.067,.65),wall);
  face*=.19+smoothstep(-.4,.15,tier)*(.14+.69*flake*flake);
  vec3 rim=mix(uBody,vec3(.34,.81,1.),z);
  face+=rim*(ledge+stepLight*.16)*(.31+1.32*pow(flake,3.))*(.42+.59*flash);
  face+=rim*.18*ripple;
  face+=stars*(.13+.39*wall*wall);
  stars=mix(face,stars,smoothstep(.21,.76,z));
  float hot=peak((edge-.964)*24.),hem=peak((edge-.97)*8.);
  vec3 cut=uBody*(.71+.62*n)+uGlow*peak((edge-.21)*1.33)*1.67;
  float joined=(1.-smoothstep(.18,.79,level(y)))*smoothstep(1.71,2.38,age);
  vec3 c=mix(cut,stars,opening);
  c+=cut*joined*(.066+.67*peak(edge*4.7));
  c+=(uBody*hem*(.42+.47*plume)+uGlow*hot*plume)*opening;
  c+=mix(uBody,uGlow,.32)*uPower*(.051+.61*hot+.23*hem)*bell(age,17.);
  return vec4(c*sqrt(level(y)),smoothstep(.032,.16,level(y)));
}`

// A second, much thinner discharge travels through the throat behind
// the main bolt, occluded whenever it crosses the near rim.
function currents(s,p){
  const {group,detail,uniforms}=s
  surface(group,{name:'Return strokes',uniforms,detail,flat:true,columns:detail.pick(162,100,58),rows:2,
    copies:copiesOf(5,(i,n)=>[[(i+1)/(n+1),i,i%2?1:-1,p.pattern+i*1.1],[0,0,0,0]]),
    transparent:true,blending:AdditiveBlending,order:3,shape:optics+bank+`
vec3 surface(vec2 v){
  float z=seat.x,y=v.x*2.-1.;
  float side=seat.z*(.6+.23*sin(4.*y+seat.w)+.38*zig(27.*y,z)+.16*zig(68.*y,seat.w));
  vec3 p=recess(y,clamp(side,-.91,.91),z,uT);
  p.x+=(v.y-.5)*(.054+.062*seat.x)*sin(PI*v.x)*level(y);
  return world(p);
}`,paint:optics+bank+`
vec4 paint(Hit h){
  float y=h.uv.x*2.-1.,z=h.seat.x,t=uT-uHit;
  float flash=peak(2.3*sin(6.1*t+h.seat.w+.75*y+4.*z));
  float glow=peak((h.uv.y-.5)*9.)*burst(t-.21*z,13.)*level(y);
  vec3 color=mix(uBody,uGlow,z*.82);
  return vec4(color,glow*(.21+1.42*flash)*uPower);
}`})
  points(s,'Ions in the breach',1190,bank+`
vec4 mote(float f){
  float t=f*uDuration,age=t-uHit;
  float z=fract(seat.x+t*(.24+.32*trait.x)),y=(seat.y-.5)*1.83;
  vec3 p=recess(y,(seat.z-.5)*1.84,z,t);
  float k=burst(age,7.)*sin(z*PI)*level(y)*(.23+.77*trait.y);
  return vec4(world(p),(.004+.024*seat.w*seat.w)*k);
}`,{stretch:5})
}

function lips(s){
  const {group,detail,uniforms}=s
  surface(group,{name:'Ionised banks',uniforms,detail,transparent:true,flat:true,blending:AdditiveBlending,order:4,
    copies:copiesOf(2,i=>[[i*2-1,0,0,0],[0,0,0,0]]),columns:detail.pick(236,156,90),rows:detail.pick(9,5,3),
    shape:optics+bank+`
vec3 surface(vec2 v){
  float y=v.x*2.-1.,side=seat.x;
  vec3 q=shore(y,side);
  q.x+=side*(v.y-.5)*(.86+.32*zig(y*16.,side))*level(y)*sin(PI*v.x);
  q.z+=.11*sin(v.y*PI);
  return world(q);
}`,paint:optics+bank+`
vec4 paint(Hit h){
  float age=uT-uHit,y=h.uv.x*2.-1.,x=h.uv.y*2.-1.;
  float n=strata(vec3(x*2.,y*4.-uT*1.6,uFlow.x+h.seat.x));
  float arc=peak((x+.38*n-.24)*12.);
  float line=peak((x+.2*n-.16)*5.);
  float heat=.61*bell(age,5.)+.52+.33*peak(sin(y*7.+uT*6.+uSeed)*2.);
  float rim=arc*.79+line*.51+.72*peak(x*2.7)*n;
  return vec4(mix(uBody*1.27,uGlow,arc*heat),heat*rim*level(y)*uPower);
}`})
  points(s,'Ion trail',1890,bank+`
vec4 mote(float f){
  float t=f*uDuration,age=t-uHit-.1*trait.x,y=seat.x*1.93-.968;
  float side=sign(seat.y-.5),open=burst(age,2.+trait.w*6.);
  vec3 q=shore(y,side);
  vec3 v=world(q+open*vec3(side*seat.w*1.54,(trait.z-.4)*1.52,seat.z*2.-.42));
  float dt=max(0.,age);
  v.y-=dt*dt*(.31+.52*seat.z);
  float k=level(y)*(.14+open)*smoothstep(-.36,.1,v.y);
  return vec4(v.x,max(.064,v.y),v.z,(.005+.023*pow(trait.y,3.))*k);
}`)
  mark(group,{name:'Vitrified fault',detail,uniforms,radius:5.,paint:optics+bank+`
vec4 mark(vec2 p,float r,float a){
  float age=uT-uHit;
  vec2 q=spun(-angle())*p;
  float n=strata(vec3(q*vec2(4.,8.),uFlow.x));
  float edge=q.y+.41*zig(q.x*4.,1.)+.18*zig(q.x*17.,4.);
  float vein=peak((edge+.23*(n-.5))*22.);
  float live=burst(age,13.)*(1.-smoothstep(2.84,3.62,age));
  float end=1.-smoothstep(2.,3.91,abs(q.x)+.55*n);
  vec3 c=(mix(uBody,uGlow,vein)*(.32+.68*n)+uBody*bell(age,1.37))*live;
  return vec4(c,end*live*(vein+peak(edge*2.5)*n*.68));
}`})
}

export default function stormsplit(s){
  const {group,recipe,uniforms,detail,roll}=s,p=plan(recipe.seed)
  prepare(s,p)
  surface(group,{name:'The opening',uniforms,detail,flat:true,columns:detail.pick(236,156,90),rows:detail.pick(56,36,16),
    shape:opening,paint:elsewhere})
  surface(group,{name:'Branches of lightning',uniforms,detail,flat:true,columns:detail.pick(132,84,38),rows:detail.pick(5,3,2),
    transparent:true,blending:AdditiveBlending,
    copies:copiesOf(p.count*3,i=>[[roll.range(-.69,.69),roll.sign(),roll.range(-.18,.18),roll.range(.75,2.12)],
      [roll.range(-1.,1.),roll.range(-.96,.96),roll.next(),i<p.count?0:1]]),shape:forks,
    paint:voltage})
  currents(s,p)
  lips(s)
  return t=>{
    const f=t-s.hit
    s.light.intensity+=Math.max(0,Math.sin(t*23)-.23)*8*s.power*Math.sin(Math.PI*t/s.duration)**2
    if(f>0)s.light.position[1]=Math.max(.15,2.86-f*f*.31)
  }
}
