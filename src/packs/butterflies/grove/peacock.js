import {dust,earth,field,leaf,lot,season,skin} from './botany.js'

export const landing=`
vec3 landing(float slot){
  float k=slot/uCount,a=uDirection*(uPattern*.18+k*turn);
  vec2 p=unitAt(a);
  float r=2.57+.39*cos(uPattern+slot*8.15)+.15*uLayout;
  float y=.51+.34*(.5+.5*cos(a*5.1))+.71*max(0.,-p.y);
  return vec3(r*p.x,y,r*p.y*.81);
}
`

const garden=field+landing+`
float sprout(float i){
  return i<0.?smoothstep(-.19,uBirth-.79,uT):smoothstep(.17+i*.043,1.54+.34*cos(i*4.3+uPattern),uT);
}
float bloom(float i){
  float t=i<0.?uBirth-.84:1.23+.36*sin(i*3.59+uPattern);
  return smoothstep(t,t+.81,uT);
}
vec3 stalk(float i,float v){
  vec3 flower=i<0.?vec3(0.,uOrigin-.105,0.):landing(i)-vec3(0.,.052,0.);
  float stretch=sprout(i),r=length(flower);
  vec2 p=flower.xz*(.76+.24*stretch*v);
  p+=unitAt(i*9.3+uPattern)*sin(v*3.14159)*(.19+.11*sin(i));
  p+=v*(.18*gust(r)*flower.xz+.067*unitAt(i+1.9*uT)*outAt(uShed,uReturn-.16,uT));
  float h=.039+v*(flower.y-.039)*stretch;
  h-=v*(.17*gust(r)+.1*bell((uT-uReturn-.22)*11.));
  // The head yields under the feet. Its neighbours follow the air front.
  float wind=downwash(length(flower.xz));
  float bow=parting()+.68*wind;
  p+=flower.xz*(.13*v*v*bow);
  float flex=i<0.?.28:.34*smoothstep(.26,1.07,flower.y);
  h-=v*v*(flex*bow+(i<0.?.066*bell((uT-uBirth)*9.):0.));
  return above(p,h);
}
float sizeOf(float i){
  return i<0.?1.18:.45+.146*(.5+.5*sin(i*1.73+uPattern));
}
vec3 eyespot(vec3 b){
  bool upper=b.z<0.;
  float x=(b.x<0.?-1.:1.)*(upper?2.17:1.52)*uSize;
  return vec3(x,uHeight+(upper?1.31:-.96),upper?.08:-.055);
}
vec3 tilt(vec3 p,float i){
  float r=length(landing(i).xz),nod=gust(r);
  float look=smoothstep(uHit-.04,uHit+.61,uT)*outAt(uShed-.24,uShed+.68,uT);
  float pitch=.27+.18*cos(i*3.+uT*1.19)+.41*nod;
  if(i<0.)pitch=.39+.11*sin(uT*1.78)+.43*nod-.23*parting();
  if(i<0.)p.yz=spun(mix(pitch,.087,look))*p.yz;
  else{
    vec3 b=landing(i);
    vec3 normal=normalize(eyespot(b)-b);
    float turnTo=.86*look;
    p.xy=spun(-asin(clamp(normal.x,-.998,.998))*turnTo)*p.xy;
    p.yz=spun(mix(pitch,atan(normal.z,normal.y),turnTo))*p.yz;
  }
  return p;
}
vec3 head(float i,vec3 p){
  return stalk(i,1.)+tilt(p,i)*(sizeOf(i)*sprout(i));
}
`

const stems=garden+`
vec3 surface(vec2 q){
  float i=seat.x,v=q.y;
  vec3 p=stalk(i,v);
  return p+(.122-.051*v)*sizeOf(i)*section(stalk(i,v+.012)-p,vec3(0.,0.,1.),turn*q.x);
}
`
const greens=leaf+`
vec4 paint(Hit h){
  float x=2.*h.uv.x-1.,v=h.uv.y;
  float n=strata(vec3(h.uv*vec2(8.,3.),h.trait.z*6.));
  float rib=vein(x,v,7.);
  float s=bell((uT-uReturn-.38*(1.-v))*7.);
  vec3 c=mix(vec3(.012,.036,.038),vec3(.39,.46,.017),.12+.32*n+.21*v);
  c*=.14+.74*keyed(h.normal);
  c+=uGlow*(.082*rib+.14*gloss(h.normal,h.view,17.)+.23*s);
  return pigment(h,c,h.seat.x<0.?.05:.71,.06);
}
`
const lobes=garden+`
vec3 surface(vec2 q){
  float i=seat.x,v=q.y,x=q.x*2.-1.,w=sin(3.14159*v)*(.25+.083*cos(v*22.));
  float a=turn*seat.y+.67*sin(i+uPattern);
  vec3 p=vec3(v,.34*sin(v*3.59)+.14*x*x*w,x*w);
  p.xy=spun(.21*sin(uT*1.88+trait.w*9.)-.32*gust(2.)+.21)*p.xy;
  p.xz=spun(a)*p.xz;
  return stalk(i,seat.z)+p*sprout(i)*(.51+.57*trait.y);
}
`

const petals=garden+`
vec3 surface(vec2 q){
  float i=seat.x,v=q.y,x=q.x*2.-1.,inner=seat.z;
  float wave=gust(length(stalk(i,1.)));
  float time=uT-uReturn;
  float open=smoothstep(.04+.15*inner,1.,bloom(i));
  float lengthwise=(.95-.17*inner)*(.89+.21*trait.z);
  float width=mix(.142,.203,step(0.,i));
  float side=pow(max(0.,sin(3.141592*pow(v,1.34))),.61)*width;
  float a=turn*seat.y+uPattern*.5+.14*inner;
  float curl=.29*inner+.071*cos(a*5.+uT)+.19*wave;
  vec3 stemTip=i<0.?vec3(0.,uOrigin,0.):landing(i);
  float gustAt=downwash(length(stemTip.xz)+.83*v);
  curl-=(.16*parting()+.34*gustAt)*smoothstep(.29,.92,stemTip.y);
  float tiltUp=mix(1.71+trait.y*.15,curl,open);
  float release=smoothstep(.06+.36*trait.z,.95,time);
  float tip=1.-.11*x*x*v-.053*bell(x*5.)*v;
  vec3 p=vec3(lengthwise*v*tip,.072*x*x*sin(v*3.)+.12*v*v+.024*sin(v*14.+a)*v+.011*smoothstep(.55,1.,v)*cos(x*9.),side*x);
  p.xy=spun(tiltUp+.12*trait.x-.19*sin(v*3.)+.64*release)*p.xy;
  p.x+=.165-.06*inner;
  p.y+=.045*(inner-1.);
  p.xz=spun(a+.29*release)*p.xz;
  vec3 b=head(i,p);
  b.xz+=unitAt(a+uDirection*release)*release*.82;
  b.y+=release*(.74+1.12*trait.z);
  return b;
}
`
const satin=leaf+`
vec4 paint(Hit h){
  float v=h.uv.y,x=2.*h.uv.x-1.,i=h.seat.x;
  float n=lattice(vec3(h.uv*vec2(20.,4.),h.trait.y*4.));
  float ribs=sin(27.*x+3.1*v+.49*cos(x*14.));
  float heart=bell((v-.26-.05*x*x)/.16);
  float flash=bell((uT-uBirth-.14*v)*5.)+bell((uT-uReturn-.21*v)*6.);
  float tip=smoothstep(.41,.97,v);
  float dye=clamp(.16+.58*tip+.24*h.trait.w+.089*ribs+.1*n-.37*heart,0.,1.);
  vec3 c=mix(vec3(.74,.034,.002),uGlow,dye);
  if(i>=0.)c=mix(c,uBody,.37*(1.-tip)+h.trait.w*.18);
  c=mix(c,uDeep,heart*.58);
  float light=keyed(h.normal)+.36*fresnel(h.normal,h.view,2.);
  c*=.28+.55*light+.18*n;
  c+=uGlow*(.12*gloss(h.normal,h.view,17.)+.041*ribs+.19*flash);
  c=max(c,vec3(.0));
  return pigment(h,c,i<0.?.06:.53+i*.046,.76);
}
`
const centre=garden+`
vec3 surface(vec2 q){
  float i=seat.x,a=turn*q.x,v=q.y;
  vec3 b;
  if(seat.w<.5){
    b=above(unitAt(a)*.265*sin(v*3.14159),.139*cos(v*3.14159));
  }else{
    float r=seat.y;
    b=above(unitAt(seat.z)*r*.243,.138-.084*r*r);
    b+=above(unitAt(a)*.026*sin(v*3.14159),.039*cos(v*3.14159));
    b.y+=.031*bell((uT-uHit-.1*r)*8.);
  }
  return head(i,b);
}
`
const pistil=leaf+`
vec4 paint(Hit h){
  float i=h.seat.x,n=h.trait.w;
  float light=bell((uT-uBirth)*5.)+.7*bell((uT-uHit-.31)*5.)+1.7*bell((uT-uReturn-.11)*5.);
  vec3 c=mix(uDeep,vec3(.93,.22,.003),.26+h.seat.w*.63*n);
  c*=.42+.63*keyed(h.normal);
  c+=uGlow*(.28*gloss(h.normal,h.view,24.)+.35*n*h.seat.w+.46*light);
  return pigment(h,c,i<0.?.07:.69,.39);
}
`
const dawn=`
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*2.7,uPattern));
  float petal=cos(a*13.+r*.59+uPattern)*.5+.5;
  float sun=bell((r-uT*2.46)*1.12)+bell((uT-uHit-.18*r)*5.);
  float ray=petal*petal*petal*petal;
  float dapple=smoothstep(.17,.8,n);
  float edge=r-.66*petal+.45*(n-.5);
  float reach=smoothstep(.09,.55,uT-.13*r)*outAt(.91,3.8,edge);
  vec3 c=mix(uDeep,uBody,.23*dapple)+uGlow*(.43*sun+.05)*(.39+ray)*dapple;
  return vec4(c,reach*season(uT)*(.46+.39*dapple));
}
`

// Sample the animated wing at release. The UV radius follows the seeded
// contour, so a narrow petal of wing still sheds pollen from its eyespot.
const pollen=season+landing+`
vec3 releaseAt(vec3 target,float t){
  float k=target.z<0.?0.:1.,side=target.x<0.?-1.:1.;
  float v=mix(.43,.462,k);
  float r=mix(2.08,1.43,k)*uSize/max(.1,tipAt(v,k).x);
  return wingAt(vec2(r,v),k,side,t);
}
vec4 mote(float q){
  float t=q*uDuration,i=seat.x;
  bool first=seat.y<.39,late=seat.y>.76;
  float emitted=uHit+(landing(i).z<0.?.05:.118)+.08*trait.x;
  float start=first?uBirth-.23+trait.x*.39:late?uReturn-.13+trait.x*.39:emitted;
  float v=(t-start)/(.88+trait.y*(first||late?1.14:.69));
  if(v<0.||v>1.)return vec4(0.);
  vec3 b=late?landing(i):vec3(0.,uOrigin,0.);
  float spread=1.28+trait.w*2.28;
  if(first||late){
    float r=late?v*spread*.66:.17+v*spread+.58*smoothstep(.0,.46,v);
    b.xz+=unitAt(trait.z*turn+uDirection*v)*r;
    b.y+=v*(2.+(late?3.7:1.76)*trait.w-3.1*v);
  }else{
    vec3 eye=releaseAt(landing(i),emitted);
    b=mix(eye,landing(i),v);
    float outward=sign(eye.x)*(.68+.97*trait.z);
    b+=sin(v*3.14159)*vec3(outward,.21+.37*trait.y,.94+trait.w*.61);
  }
  float radius=first||late?.017+.044*trait.y:.032+.056*trait.y;
  return vec4(b,radius*sin(v*3.14159)*season(t));
}
`

export default function build(s,motion){
  const n=s.own.count
  const stalk=lot(s,n+1,i=>[i-1,0,0,0])
  const foliage=lot(s,(n+1)*5,i=>[Math.floor(i/5)-1,(i%5)/5,.17+.076*(i%5),0])
  const blades=lot(s,36+n*18,i=>i<36?[-1,(i%18)/18,Math.floor(i/18),0]:
    [Math.floor((i-36)/18),(i%9)/9,Math.floor(i/9)%2,0])
  const seeds=lot(s,92+n*34,i=>{
    if(i<=n)return [i-1,0,0,0]
    const j=i-n-1,k=j<91?j:(j-91)%33
    return [j<91?-1:Math.floor((j-91)/33),Math.sqrt(k/(j<91?91:33)),k*2.399963,1]
  })
  skin(s,'Arched stalks',[10,7,5],[19,15,9],stalk,stems,greens,{closed:true})
  skin(s,'Butter lobes',[10,7,5],[21,13,9],foliage,lobes,greens)
  skin(s,'Cloth of gold',[11,8,5],[15,11,7],blades,petals,satin)
  skin(s,'Spiralled anthers',[6,5,4],[6,5,3],seeds,centre,pistil,{closed:true})
  earth(s,'First sunlight',dawn)
  dust({...s,uniforms:motion.uniforms},'Eyespot pollen',360,(i,m)=>[i%n,i/m,0,0],
    motion.code+pollen,`vSeat.y<.39||vSeat.y>.76?mix(uBody,uGlow,.36+.64*vTrait.y)
      :mix(vec3(.17,.48,1.31),vec3(.87,.41,1.14),vTrait.z)`)
}
