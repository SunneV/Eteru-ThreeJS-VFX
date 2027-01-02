import {dust,earth,field,leaf,lot,skin} from './botany.js'
import {sporophytes} from './sporophytes.js'

// The centreline is shared by the bark, moss, fork bases and acorn sockets.
export const landing=`
vec3 limbAt(float k){
  float x=k*uDirection;
  float bend=.78+.12*uLayout;
  // The low wing banks over the far fork. Only that fork is swept back.
  float brace=smoothstep(.03,.62,-k)*outAt(uLaunch+.68,uHit-.16,uT);
  float y=.181+k*k*(bend+.36*k)+.088*sin(9.*k);
  return vec3(3.41*x,y-.116*brace,.76*sin(k*4.1)-1.05*k-1.74*brace);
}
vec3 joint(float slot){
  float k=1.64*(slot+.5)/uCount-.82;
  return limbAt(k);
}
vec3 landing(float slot){
  vec3 b=joint(slot);
  float side=mod(slot,2.)*2.-1.,a=uPattern+slot*6.79;
  float h=(.84+.37*cos(a))*(side>0.?.72:1.);
  vec3 p=b+vec3(uDirection*.61*sin(slot*8.15+uPattern),h,side*(.71+.49*uPath+.37*cos(a)));
  if(side>0.)p.x=(p.x<0.?-1.:1.)*(.96+.77*abs(p.x));
  return p;
}
`

const oak=field+landing+`
// Each acorn travels with the tip of its own spur during takeoff.
vec3 socket(float i){
  vec3 b=landing(i);
  float bow=parting()+.72*downwash(length(b.xz));
  b.xz*=1.+.51*bow/max(.5,length(b.xz));
  b.y*=1.-.26*bow;
  return b;
}
vec3 spur(float i,float v){
  vec3 p=mix(joint(i),socket(i),v);
  p.y+=v*.197;
  p+=sin(3.14159*v)*vec3(.39*cos(i*4.),.153,.29*sin(i));
  p.y+=.135*sin(v*8.2)*sin(v*3.14159);
  p.y+=.15*gust(length(p))*v;
  return p;
}
vec3 wood(float v){
  if(seat.x<0.)return limbAt(2.*v-1.);
  if(seat.z<.5)return spur(seat.x,v);
  float a=seat.z*2.7+seat.x*6.38;
  vec3 b=spur(seat.x,seat.y);
  b+=v*vec3(.35*cos(a),.24+.19*sin(4.3*a),.37*sin(a));
  b.y+=.13*sin(v*3.14159);
  return b;
}
`
const branch=oak+`
vec3 surface(vec2 q){
  float v=q.y,a=q.x*turn;
  bool bole=seat.x<0.;
  float fluting=sin(9.*a+v*13.)+.46*sin(17.*a+3.*v);
  float r=bole?.23*(1.-.52*v+.19*cos(v*11.)):.116-.082*v;
  r*=seat.z>.5?.34:1.;
  float tip=2.*abs(v-.5);
  r*=outAt(.91,1.,tip);
  r*=1.+.096*fluting+.085*cos(v*27.);
  float broken=smoothstep(.88,1.,v)+outAt(0.,.08,v);
  v+=.017*broken*fluting;
  vec3 p=wood(v);
  vec3 edge=section(wood(v+.005)-p,vec3(0.,1.,0.),a);
  return p+r*edge;
}
`
const bark=leaf+`
vec4 paint(Hit h){
  float a=turn*h.uv.x,v=h.uv.y;
  vec3 shade=vec3(unitAt(a)*11.,v*(h.seat.x<0.?9.:3.));
  float n=strata(shade+vec3(3.*v,0.,0.));
  float split=ink(n-.56,.023);
  float moss=smoothstep(.63,.86,n+.16*h.normal.y);
  vec3 c=mix(uDeep,uBody,n*.8)*(.44+.83*keyed(h.normal));
  c=mix(c,vec3(.095,.234,.051),moss);
  c*=1.-.62*split;
  float sap=bell((uT-uReturn-.67*(1.-v))*9.);
  c+=mix(uGlow,vec3(.06,.32,1.),.61)*split*(.09+.73*sap);
  return pigment(h,c,.04,.14);
}
`

const moss=oak+`
vec3 surface(vec2 q){
  float k=seat.x,v=q.y;
  float a=turn*q.x,s=sin(v*3.14159);
  vec3 root=limbAt(k);
  root.z+=(trait.w-.5)*.31;
  root.y+=.135-.076*k;
  float radius=.048+.116*trait.y;
  vec3 p=above(unitAt(a)*s*vec2(1.37,.86),.83*cos(v*3.14159));
  p*=radius*(1.+.18*lattice(p*4.+uPattern));
  return root+p;
}
`
const lichen=leaf+`
vec4 paint(Hit h){
  float n=strata(h.pos*27.);
  float grain=lattice(h.pos*76.);
  float spring=bell((uT-uReturn-.47)*7.);
  vec3 c=mix(vec3(.012,.029,.008),vec3(.22,.31,.019),n*grain+.27*n);
  c*=.39+.65*keyed(h.normal);
  c+=uGlow*(.09+.16*spring)*smoothstep(.59,.83,grain)*fresnel(h.normal,h.view,3.);
  return pigment(h,c,.06,.36);
}
`

const acorn=oak+`
vec3 surface(vec2 q){
  float i=seat.x,v=q.y,a=turn*q.x;
  vec3 p=socket(i);
  float awaken=smoothstep(uReturn-.14,uReturn+.31,uT);
  float r=pow(max(0.,sin(3.14159*pow(v,.92))),.57)*(.144+.058*awaken);
  float cup=smoothstep(.57,.65,v);
  p.y+=(v-.5)*(.46+.046*awaken);
  p.xz+=unitAt(a)*r*(.93+.26*cup+.057*cup*cos(a*13.));
  p.x+=.089*(1.-v)*sin(i*7.82+uPattern);
  return p;
}
`
const amber=leaf+`
vec4 paint(Hit h){
  vec2 q=h.uv;
  float cup=smoothstep(.57,.64,q.y);
  float speck=cos(17.*turn*q.x+q.y*7.);
  float n=lattice(vec3(q*vec2(27.,9.),h.seat.x));
  float mint=smoothstep(uReturn-.16,uReturn+.16,uT);
  vec3 c=mix(uBody,uGlow,.21*n+.16*(1.-q.y));
  float glow=bell((uT-uReturn-.2-.074*sin(h.seat.x*4.))*6.);
  c=mix(c,vec3(.021,.48,1.)*(.98+.76*n+.61*glow),mint);
  c+=vec3(.19,.62,1.)*glow*ink(q.y-.46,.1);
  c=mix(c,uDeep+uBody*(.19*n+.16*(speck*.5+.5)),cup);
  c*=.36+.72*keyed(h.normal)+.39*mint;
  c+=uGlow*(.39*gloss(h.normal,h.view,24.)+.21*ink(q.y-.61,.014));
  return pigment(h,c,.17,.89);
}
`

// A wet leaf twists down its midrib. After the bounce, each side hinges
// separately at that same rib, exposing the blue underside.
const leaves=oak+`
vec3 surface(vec2 q){
  float v=q.y,x=q.x*seat.y;
  bool original=seat.x<0.;
  float lobe=.5+.5*cos(turn*(v*5.45-.18*abs(x)));
  float w=.32*pow(max(0.,sin(3.14159*pow(v,1.22))),.62);
  w*=.49+.51*sqrt(lobe);
  float edge=smoothstep(.07,.135,v);
  w=mix(.007,w,edge);
  vec3 p=vec3(x*w,v-.47,.073*x*x+.063*sin(v*4.)+.026*x*cos(22.*v));
  if(original){
    float land=uBirth-.29;
    float fall=clamp(uT/land,0.,1.);
    fall+=.075*sin(9.424778*fall);
    float fold=smoothstep(uBirth-.25,uBirth+.04,uT);
    float release=smoothstep(uBirth-.12,uBirth+.49,uT);
    float bank=(1.-fall)*.83*sin(fall*9.2+uPattern*.37)*uDirection;
    p.z+=.071*sin(7.*v+fall*8.7)*(1.-fall);
    p.xz=spun(bank+seat.y*(fold*.93-.54*release))*p.xz;
    p.xy=spun(uDirection*(1.-fall)*1.37)*p.xy;
    p.yz=spun(-1.26*fall+.31*sin(fall*14.)*(1.-fall))*p.yz;
    vec2 drift=(1.-fall)*vec2(uDirection*1.57*sin(fall*8.7),.57*cos(fall*12.));
    float bounce=.086*bell((uT-land-.084)*19.);
    vec3 b=above(drift,uOrigin+(1.-fall)*3.47+bounce);
    b+=vec3(seat.y*.93,.21,-.37)*release;
    return b+p*2.08*uSize;
  }
  float i=seat.x,t=max(0.,uT-uHit-.06-seat.w*.52);
  vec3 b=landing(i);
  vec3 origin=spur(i,seat.z)+vec3(0.,.17,0.);
  float phase=smoothstep(0.,2.18+seat.w*.91,t);
  float spin=uDirection*(phase*7.33+uPattern);
  p.xy=spun(phase*16.+i*1.71+seat.w*5.)*p.xy;
  float wave=downwash(length(b.xz)+.41*seat.z);
  p.yz=spun(phase*11.32+.91+.37*sin(i+.97*uT+seat.z*4.)+.64*wave)*p.yz;
  p.xz=spun(spin)*p.xz;
  vec2 radial=spun(spin-uPattern*uDirection+seat.w*1.38)*normalize(b.xz+vec2(.0001));
  float size=.44+.34*seat.w;
  vec3 arc=above(radial*(2.26+1.49*seat.z),.14);
  b=mix(origin,arc,smoothstep(.0,.56,phase));
  b.y+=sin(phase*3.14159)*(1.43+2.55*seat.w);
  b.y+=.13*sin(7.*t)*sin(phase*3.14159);
  return b+p*size;
}
`
const dry=leaf+`
vec4 paint(Hit h){
  float x=h.uv.x,v=h.uv.y;
  float n=strata(vec3(h.uv*vec2(5.,17.),h.seat.x));
  float eat=smoothstep(uBirth+.04,uBirth+.76,uT);
  bool source=h.seat.x<0.;
  if(source&&eat>.036+.58*n+.33*(1.-x))discard;
  if(!source&&smoothstep(uReturn-.43,uReturn+.17,uT)>.13+.29*n+.54*h.seat.w)discard;
  if(x>.83+.32*n)discard;
  float veinlet=vein(x,v,5.45);
  float lift=source?smoothstep(uBirth-.22,uBirth+.12,uT):0.;
  vec3 c=mix(uDeep,uBody,.42+.43*n+.12*sin(v*19.));
  c=mix(c,uGlow,.065+.17*x*x+.067*veinlet);
  c=mix(c,vec3(.009,.17,.69)*(.71+.68*n),lift*(.93-.29*x));
  c*=.42+.7*keyed(h.normal);
  c+=uGlow*(.19*veinlet+.16*gloss(h.normal,h.view,17.)+.13*lift*x);
  return pigment(h,c,source?.015:.29,.47);
}
`

const shade=`
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*2.7,uPattern));
  float edge=length(p*vec2(.87,1.23))+.77*(n-.5);
  float t=bell((uT-uBirth-.2*r)*6.)+.8*bell((uT-uHit-.12*r)*8.);
  float dew=bell((uT-uReturn-.61+.07*r)*8.);
  vec3 c=uDeep*.76+vec3(.081,.091,.012)*n;
  c+=mix(uBody,vec3(.046,.21,.65),dew)*(.16+.48*t+.47*dew)*n;
  return vec4(c,season(uT)*.78*outAt(.98,3.8,edge));
}
`
const glints=oak+`
vec4 mote(float q){
  float t=q*uDuration;
  bool early=seat.y<.34,late=seat.y>.7;
  float v=(t-(early?uBirth-.13:late?uReturn-.08:uHit)-trait.x*.26)/(1.11+trait.y*1.67);
  if(v<0.||v>1.)return vec4(0.);
  vec3 b=early?vec3(0.,uOrigin,0.):landing(seat.x);
  float a=trait.z*turn+uDirection*v*3.3;
  b.xz+=unitAt(a)*v*(.6+1.28*trait.y);
  b.y+=v*(1.9+3.46*trait.w-2.32*v);
  if(early){
    b.x+=(trait.z<.5?-1.:1.)*(.09+1.27*smoothstep(.0,.56,v));
    b.y-=v*1.73*trait.w;
  }
  return vec4(b,(.018+.043*trait.y)*sin(v*3.14159)*season(t));
}
`

export default function build(s){
  const n=s.own.count
  const boughs=lot(s,n+1,i=>[i-1,0,0,0])
  const forks=lot(s,n*3,i=>[i%n,.35+.24*Math.floor(i/n),Math.floor(i/n)+1,0])
  const pads=lot(s,68,(i,m)=>[(i+.5)*1.99/m-.995,0,0,0])
  const nuts=lot(s,n,i=>[i,0,0,0])
  const blades=lot(s,n*6+2,i=>{
    if(i<2)return [-1,i*2-1,0,0]
    const key=Math.floor((i-2)/2)
    return [key%n,i%2*2-1,.16+.26*Math.floor(key/n),.53+.47*Math.sin(key*2.7)]
  })
  skin(s,'Knotted boughs',[24,15,10],[54,34,20],boughs,branch,bark,{closed:true})
  skin(s,'Oak spurs',[8,6,4],[12,9,6],forks,branch,bark,{closed:true})
  skin(s,'Cushion moss',[11,8,6],[9,7,5],pads,moss,lichen,{closed:true})
  skin(s,'Amber acorns',[16,11,7],[19,12,8],nuts,acorn,amber,{closed:true})
  skin(s,'Dry disguises',[9,6,4],[55,38,27],blades,leaves,dry)
  earth(s,'Beneath the oak',shade)
  sporophytes(s,oak)
  dust(s,'Amber flecks',280,(i,m)=>[i%n,i/m,0,0],glints,'mix(uGlow,vec3(.071,.49,1.),step(.7,vSeat.y))')
}
