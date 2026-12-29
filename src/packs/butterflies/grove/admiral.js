import {dust,earth,field,leaf,lot,skin} from './botany.js'

// The returning spiral winds between the original samaras.
export const landing=`
vec3 landing(float slot){
  float k=slot/uCount,a=uPattern*.21+uDirection*k*(8.4+.67*uLayout);
  vec2 p=unitAt(a)*(.92+k*2.88)*uSize;
  return vec3(p.x,.14,p.y);
}
`

const tree=field+landing+`
vec3 keyBed(float i){
  if(i<0.)return vec3(0.,uOrigin-.31,0.);
  return above(spun(.45*uDirection)*landing(i).xz*.84,.096);
}
vec3 bole(float v){
  float x=.76*v+1.19*v*v+.41*sin(7.*v);
  float z=-1.87*v+.26*sin(v*5.);
  float y=3.12*v+.36*sin(v*5.)+.14*v*uLayout;
  // The young trunk grows behind the keys, clear of the ascending wings.
  float arc=smoothstep(.0,.27,v);
  float lean=arc*outAt(uLaunch+.92,uHit-.16,uT);
  x+=1.02*lean;
  y*=1.-.31*lean;
  float rise=smoothstep(uHit-.84,uHit-.025,uT);
  z-=2.68*arc*(1.-rise*rise);
  return vec3(uDirection*x,y,z)+v*v*vec3(.11*sin(uT*1.6)+.19*gust(2.),-.24*gust(2.),0.);
}
vec3 branch(float i,float v){
  float k=(i+.5)/uCount,t=.24+.74*k;
  vec3 p=bole(t);
  float side=mod(i,2.)*2.-1.,a=uPattern+i*7.31;
  float bend=1.16+.38*sin(i*3.59+uPattern)-.32*side-.4*k*side;
  vec3 fork=vec3(side*uDirection*bend,.48+.26*cos(a),.81*sin(a));
  float wind=downwash(length(p.xz)+.46*v);
  fork.y-=.31*wind;
  fork.z-=.62*outAt(uHit-.62,uHit-.016,uT)+.18*wind;
  p+=v*fork+sin(v*3.1416)*vec3(-.12*fork.x,.22,-.23);
  p.y+=.063*sin(v*8.6);
  p.y+=v*(.049*sin(uT*1.85+i)+(.14-.42*k)*gust(length(p)));
  return p;
}
vec3 twig(float i,float j,float v){
  float t=.36+.202*j;
  float a=2.21*j+i*8.9+uPattern;
  vec3 p=branch(i,t);
  p+=v*vec3(.39*cos(a),.17+.28*cos(i+j),.39*sin(a));
  p.y+=.093*sin(v*3.14159)+.12*v*gust(length(p));
  return p;
}
float forkTime(float i){
  return .98+1.41*(.24+.74*(i+.5)/uCount);
}
float unfurl(float i){
  float t=forkTime(i);
  return smoothstep(t,t+.53,uT);
}
float splitTime(float i,float j){
  float t=forkTime(i)+.219+.104*j;
  return smoothstep(t,t+.34,uT);
}
vec3 wood(float v){
  float i=seat.x;
  if(seat.y<.5)return bole(v*clamp((uT-.98)/1.41,0.,1.));
  if(seat.y<1.5)return branch(i,v*unfurl(i));
  if(seat.y>3.5)return twig(i,seat.z,v*splitTime(i,seat.z));
  bool second=seat.y>2.5;
  float t=second?uReturn-.12:.67+i*.031;
  vec3 p=second?landing(i):keyBed(i);
  float q=v*smoothstep(t,t+.42,uT);
  vec2 root=(spun(uDirection*(1.-q)*.69)*p.xz)*q;
  root+=sin(q*14.+i)*sin(3.14159*q)*.118*unitAt(i);
  return above(root,.06+.075*q+.028*sin(19.*q+i));
}
`
const limb=tree+`
vec3 surface(vec2 q){
  float a=q.x*turn,v=q.y;
  if(seat.y>3.5&&splitTime(seat.x,seat.z)<.001)return vec3(0.);
  if(seat.y>.5&&seat.y<1.5&&unfurl(seat.x)<.001)return vec3(0.);
  vec3 p=wood(v);
  float r=(seat.y<.5?.255:seat.y<1.5?.113:seat.y<3.5?.054:.041)*(1.-.83*v);
  if(seat.y<.5)r+=.133*bell(v*9.)+.03*bell((v-.66)*15.);
  r*=1.+.117*sin(5.*a+v*11.)+.068*cos(3.*a-v*18.);
  return p+r*section(wood(v+.006)-p,vec3(0.,1.,.04),a);
}
`
const bark=leaf+`
vec4 paint(Hit h){
  float v=h.uv.y;
  float t=h.seat.y>3.5?1.:h.seat.y>2.5?uReturn-.12:h.seat.y>1.5?.67+h.seat.x*.031:.97;
  float n=strata(vec3(h.uv*vec2(23.,5.),h.trait.y*4.));
  float seam=ink(n-.67,.025);
  float sap=bell((uT-t-.15-.43*v)*5.)+bell((uT-uHit-.1-v*.34)*6.);
  vec3 c=mix(uDeep,vec3(.33,.054,.016),n*n)*(.27+.89*keyed(h.normal));
  c+=(.066+sap*.77)*mix(uBody,uGlow,.35)*(.85*seam+.22+fresnel(h.normal,h.view,3.)*.28);
  return pigment(h,c,t,.14);
}
`

const maple=tree+`
vec3 surface(vec2 q){
  float i=seat.x;
  bool sapling=seat.y>1.5,flying=seat.y>.5&&!sapling;
  float v=q.y,a=(q.x-.5)*4.56;
  float ray=.5+.5*cos(a*8.6);
  float jag=.43+.58*ray*ray+.056*cos(a*42.);
  float lengthwise=v*jag*(1.-.39*abs(a)/2.28);
  vec3 p=vec3(sin(a)*lengthwise,cos(a)*lengthwise,.14*v*v+.13*sin(3.*a)*v);
  float open=sapling?smoothstep(uReturn-.09,uReturn+.35+trait.y*.22,uT):splitTime(i,seat.z);
  p.x*=.14+.86*open;
  p.z+=abs(p.x)*(1.-open);
  p.xy=spun(seat.w+.31*sin(uT*2.+trait.x*17.))*p.xy;
  p.yz=spun(.21+.73*trait.z+.28*gust(2.)+.5*downwash(1.7+.23*i))*p.yz;
  p.xz=spun((trait.w-.5)*1.62)*p.xz;
  vec3 b=twig(i,seat.z,open);
  float size=(.36+.38*trait.x)*uSize;
  if(sapling){
    b=landing(i);
    size=.57+.21*trait.z;
    b.y+=.14*open;
  }
  if(flying){
    float t=max(0.,uT-uHit-.06-.41*trait.w);
    float flight=smoothstep(0.,1.62+trait.z,t);
    p.xz=spun(t*(3.+6.*trait.x))*p.xz;
    p.yz=spun(4.6*t)*p.yz;
    vec2 swept=spun(uDirection*(.9*t+.8*flight))*unitAt(5.*trait.y+i)*(2.2+1.41*trait.z);
    b.xz=mix(b.xz,swept,smoothstep(0.,1.13+trait.z,t));
    b.y=mix(b.y,.07,smoothstep(.0,.97,flight))+sin(flight*3.14159)*(.33+1.47*trait.x);
    size*=.66;
  }
  return b+p*size*open;
}
`
const crimson=leaf+`
vec4 paint(Hit h){
  float a=(h.uv.x-.5)*4.56,v=h.uv.y;
  float x=fract(a*8.6/turn+.5)*2.-1.;
  float n=lattice(vec3(h.uv*12.,h.trait.w*21.));
  if(v>.963+.07*(n-.5)+.047*cos(a*46.))discard;
  float thread=vein(x,v,6.)*smoothstep(.0,.4,v);
  float light=keyed(h.normal)+fresnel(h.normal,h.view,2.)*.37;
  float young=step(1.5,h.seat.y);
  vec3 c=mix(uDeep,vec3(.88,.003,.008),.29+.48*n+.21*v);
  c=mix(c,vec3(.95,.101,.002),.66*h.trait.y*h.trait.y);
  c*=.19+.57*light+.19*v;
  c+=mix(uBody,uGlow,.28)*(.12*thread+.069*v*v+young*.39+bell((uT-uHit-.3)*4.)*.23);
  float t=young>.5?uReturn-.08:1.38+1.03*h.seat.x/uCount+.115*h.seat.z;
  return pigment(h,c,t,.1+.86*young);
}
`

const samara=tree+`
vec3 surface(vec2 q){
  float i=seat.x,v=q.y,x=q.x*2.-1.;
  bool mainKey=i<0.;
  float t0=mainKey?1.01:.67+.031*i;
  float t=clamp(uT/t0,0.,1.);
  float yaw=uPattern+i*2.37+uDirection*(1.-t)*(mainKey?14.:15.+i);
  float open=smoothstep(t0-.07,t0+.38,uT);
  float release=mainKey?parting():0.;
  float wind=downwash(length(keyBed(i).xz));
  float fan=sin(3.14159*pow(v,1.23));
  vec3 p;
  if(seat.z<.5){
    p=vec3(v,.124*sin(v*3.)+.067*x*x,(.31*x-.13)*pow(max(.0,fan),.64));
    p.yz=spun(.37+.44*seat.y+.3*cos(i+uT*1.72))*p.yz;
    p.xz=spun(seat.y*.7)*p.xz;
    float angle=.25+.17*cos(yaw*2.)+.18*open+.069*seat.y;
    p.xy=spun(mix(angle,.09,release)-.17*wind)*p.xy;
    p.x*=seat.y;
  }else{
    p=above(unitAt(turn*q.x)*.144*sin(v*3.14159),.227*(v-.32));
    p.x+=.084*seat.y;
  }
  p.xz=spun(yaw)*p.xz;
  p.yz=spun(.26*(1.-open)*sin(yaw*1.46))*p.yz;
  vec3 b=keyBed(i);
  b.xz+=unitAt(yaw*.39)*(.97-.97*t);
  b.y+=(1.-t)*(3.26+sin(.4*yaw)*.27)+.14*bell((uT-t0-.11)*17.);
  b.xz+=unitAt(yaw)*seat.y*.39*release;
  b.y+=mainKey?.31*open-.23*release:.0;
  return b+p*(mainKey?1.28:.57+.14*sin(i))*uSize;
}
`
const amber=leaf+`
vec4 paint(Hit h){
  float v=h.uv.y,x=h.uv.x;
  float grain=lattice(vec3(h.uv*vec2(12.,17.),h.trait.w));
  float rib=ink(fract(x*9.+v*v*4.)-.5,.042)+ink(x-.087,.014);
  vec3 c=mix(vec3(.19,.012,.002),vec3(.86,.34,.058),.81*v+.23*grain);
  if(h.seat.z>.5)c=mix(uDeep,uBody,.48*grain);
  float hot=bell((uT-uBirth-.09)*4.4);
  c=c*(.48+.65*keyed(h.normal))+uGlow*(.096*rib+.17*gloss(h.normal,h.view,9.)+.75*hot*(1.-v));
  return pigment(h,c,.034,.21);
}
`

const soil=`
vec4 mark(vec2 p,float r,float a){
  float t=uT-.77,ridge=sin(11.*a+r*4.*uDirection);
  float n=strata(vec3(p*2.1,uPattern));
  float s=outAt(1.,4.35,r+.37*ridge+.5*(n-.5))*smoothstep(.13,.74,n);
  float reach=smoothstep(.0,.72,t-.068*r);
  float pulse=bell((uT-uHit-.17*r)*7.)+bell((uT-uReturn-.09*r)*7.);
  vec3 c=mix(uDeep,uBody,.23*n);
  c+=uBody*(.19+pulse)*s*(.47+.4*ridge);
  return vec4(c,season(uT)*reach*s*.82);
}
`
const chaff=tree+`
vec4 mote(float q){
  float t=q*uDuration;
  bool late=seat.y>.65;
  float k=late?uReturn-.12:uHit+.01;
  float v=(t-k-trait.z*.29)/(.68+trait.w*1.73);
  if(seat.y<.32)v=(t-uBirth+.21-trait.z*.21)/(1.46+trait.w*1.16);
  if(v<0.||v>1.)return vec4(0.);
  vec3 p=late?landing(seat.x):keyBed(seat.x);
  float a=uDirection*(v*5.+seat.x)+uPattern;
  p.xz+=unitAt(a)*v*(.36+1.14*trait.x);
  p.y+=v*(late?1.87:4.7)*(.3+.7*trait.y)+.22*sin(v*9.);
  if(seat.y<.32){
    p.xz+=normalize(keyBed(seat.x).xz)*v*(1.46+.47*downwash(1.6));
    p.y-=v*2.74*trait.y;
  }
  return vec4(p,(.019+.037*trait.x)*sin(v*3.14159)*season(t));
}
`

export default function build(s){
  const n=s.own.count
  const keys=lot(s,(n+1)*4,i=>[(i>>2)-1,i%2*2-1,(i>>1)%2,0])
  const wood=lot(s,3*n+1,i=>[i%n,i===3*n?0:1+Math.floor(i/n),0,0])
  const shoots=lot(s,4*n,i=>[i%n,4,Math.floor(i/n),0])
  const blades=lot(s,16*n,i=>{
    const j=Math.floor(i/n),angle=(Math.floor(j/4)-1)*1.21
    return [i%n,j<11?0:j<14?1:2,j%4,j<14?angle+.44*Math.sin(i*2.7):j===14?-.98:.98]
  })
  skin(s,'Helicopter keys',[12,8,5],[19,12,8],keys,samara,amber)
  skin(s,'Twisting maple',[9,7,5],[34,23,14],wood,limb,bark,{closed:true})
  skin(s,'Forks of the crown',[6,5,4],[12,8,5],shoots,limb,bark,{closed:true})
  skin(s,'Scarlet fingers',[50,36,26],[5,4,3],blades,maple,crimson)
  earth(s,'Beneath the maple',soil)
  dust(s,'Papery husks',260,(i,m)=>[i%n,i/m,0,0],chaff,'mix(uBody,uGlow,.38+.6*vTrait.x)')
}
