import {dust,earth,field,leaf,lot,skin} from './botany.js'

// Wide fiddleheads upstage, lower curls in front. Their terminal buds do not
// follow the moving wind while the scales are actually making contact.
export const landing=`
vec3 landing(float slot){
  float k=slot/uCount,a=(uPattern*.078+k*turn)*uDirection;
  vec2 p=unitAt(a);
  float h=.74+.48*(.5+.5*cos(slot*5.7+uPattern))+max(0.,-p.y)*(1.56+.21*uLayout);
  p*=vec2(2.94,1.98)+.39*vec2(cos(a*3.),sin(a*5.));
  return vec3(p.x,h,p.y);
}
`

const vine=field+landing+`
float lift(){
  return smoothstep(.06,uBirth-.28,uT);
}
float unfurlPod(){
  return smoothstep(uBirth+.03,uBirth+1.6,uT);
}
float collar(){
  return .065+lift()*(uOrigin-.73)-.71*unfurlPod()-.091*downwash(.45);
}
float stem(float i){
  return smoothstep(.18+.21*sin(i*3.2+uPattern),1.78+.48*cos(i*4.+uPattern),uT);
}
vec3 pathTo(float i,float v){
  if(i<0.){
    float a=turn*i/3.+uDirection*(v*6.4-uT*.47);
    float open=unfurlPod();
    float flare=smoothstep(.57,1.,v);
    vec2 p=unitAt(a)*(.083+.51*pow(1.-min(v,1.),2.)+.043*sin(6.*v)+.34*v*open);
    float cup=sin(3.14159*v)*(.12+.26*lift())*(1.-open);
    return above(p,.05+v*(collar()-.05)+.19*flare+cup);
  }
  vec3 b=landing(i);
  float d=uDirection*(mod(i,2.)*2.-1.);
  vec2 outwards=normalize(b.xz+vec2(.0001)),side=vec2(-outwards.y,outwards.x);
  float bend=sin(v*3.141593);
  vec2 p=mix(.18*b.xz,b.xz,smoothstep(0.,.78,v));
  p+=side*bend*(sin(6.7*v+i)+.29*sin(7.*i+uT))*.59*d;
  float y=.049+(b.y-.049)*v+.32*sin(4.6*v)*bend;
  float coil=smoothstep(.52,.77,v),a=17.7*(v-1.);
  float radius=coil*(.16+.77*(1.-v))*uSize;
  y+=radius*(1.-cos(a));
  p+=radius*sin(a)*outwards;
  float arc=smoothstep(.25,1.,v);
  float breezeIn=outAt(uShed,uReturn-.26,uT);
  float front=smoothstep(-.37,1.43,b.z);
  float sweep=gust(length(b)+front*.84)+.68*downwash(length(b.xz)+front*.84);
  // A downstroke reaches the low, near leaves after the high shoots.
  // The supple lower coils yield first, keeping the terminal buds upright.
  float spread=smoothstep(.0,.58,v)*parting();
  p+=outwards*(.78+.24*front)*spread;
  y*=1.-(.67-.36*arc)*spread;
  p+=arc*(outwards*.59*sweep+breezeIn*.094*sin(i+uT*1.72)*side);
  p.x+=.51*front*sweep*arc*(b.x<0.?-1.:1.);
  y+=arc*(.052*breezeIn*cos(i+uT*1.45)-.38*sweep);
  float nod=bell((uT-uReturn-.28)*11.);
  return above(p,y-.126*arc*nod);
}
`

const coil=vine+`
vec3 surface(vec2 q){
  float i=seat.x,v=q.y*(i<0.?1.:stem(i)),a=turn*q.x;
  vec3 b=pathTo(i,v);
  float r=mix(.103,.031,v)*(1.+.11*cos(5.*a+v*21.));
  vec3 axis=pathTo(i,v+.003)-b;
  if(seat.y>.5){
    float angle=33.*v*uDirection+i;
    b+=section(axis,vec3(0.,0.,1.),angle)*r*(.8+.51*sin(v*13.));
    r*=.34;
  }
  return b+r*section(axis,vec3(0.,0.,1.),a);
}
`
const cord=leaf+`
vec4 paint(Hit h){
  float i=h.seat.x,v=h.uv.y;
  float ridges=sin((5.*turn*h.uv.x+v*21.))*.5+.5;
  float n=lattice(vec3(h.uv*vec2(17.,8.),i*5.));
  float rootward=bell((uT-uReturn-.54*(1.-v))*11.);
  float sprout=bell((uT-uHit-.37*v)*6.);
  vec3 c=mix(uDeep,uBody,.04+.17*ridges+.11*n)*(.19+.85*keyed(h.normal));
  c=mix(c,vec3(.31,.43,.018)*(.29+.81*keyed(h.normal)),.48*h.seat.y);
  c+=mix(uBody,uGlow,.29)*(.26*fresnel(h.normal,h.view,3.)+(.36*sprout+rootward)*(.42+ridges));
  return pigment(h,c,i<0.?.04:.15,.04);
}
`
const frond=vine+`
vec3 surface(vec2 q){
  float i=seat.x,x=q.x*2.-1.,v=q.y;
  float age=smoothstep(seat.z,seat.z+.19,stem(i));
  vec3 root=pathTo(i,seat.z);
  float w=pow(max(0.,sin(3.14159*pow(v,.77))),.81)*(.28+.079*cos(5.*v));
  w*=1.+.15*sin(21.*v-1.6*abs(x));
  float bend=.23+.37*trait.x;
  vec3 p=vec3(v,bend*sin(2.94*v)+.58*abs(x)*w+.078*v*sin(7.*v),x*w);
  p.yz=spun(.21*v+.46*trait.z-.31)*p.yz;
  float push=gust(length(root))+.72*downwash(length(root.xz)+.41*v)+.51*parting();
  p.xy=spun(.21*sin(uT*1.8+trait.y*7.)+.64*trait.w-.37-.54*push)*p.xy;
  p.xz=spun(atan(root.z,root.x+1e-6)+seat.y*(1.49-.55*age))*p.xz;
  return root+p*(.39+.65*trait.x)*age;
}
`
const enamel=leaf+`
vec4 paint(Hit h){
  float x=h.uv.x*2.-1.,v=h.uv.y;
  float n=lattice(vec3(h.uv*12.,h.trait.y));
  float spine=vein(x,v,9.);
  float tide=bell((uT-uReturn-.54*(1.-h.seat.z)-.22*v)*8.);
  float sx=sin(v*24.-5.9*abs(x));
  vec3 dye=mix(uDeep,uBody,.097+.07*sx+.16*v+.09*n);
  dye*=.31+.85*keyed(h.normal);
  dye+=mix(uBody,uGlow,.45)*(.12*spine+.21*gloss(h.normal,h.view,24.)+tide*(.1+.57*spine));
  return pigment(h,dye,.33+h.seat.z, .41);
}
`

// Six facets hinge about the bottom collar. A separate set of smaller
// bracts at the ends of the stems receives the descending scales.
const husk=vine+`
vec3 surface(vec2 q){
  float i=seat.x,x=q.x*2.-1.,v=q.y;
  bool bud=i>=0.;
  float t=bud?uReturn:uBirth;
  float opening=smoothstep(t-.24,t+.38,uT);
  if(!bud){
    float delay=.039*cos(turn*seat.y/seat.z+uPattern);
    opening=smoothstep(t-.29,t+.29,uT-delay)+.061*downwash(.26+v);
  }
  float close=bud?0.:unfurlPod();
  float a=turn*seat.y/seat.z+.41*v-.13+uDirection*.31*(1.-opening);
  float width=(.42+.2*v)*pow(max(0.,sin(3.14159*v)),.73);
  float azimuth=a+x*3.15/seat.z;
  width*=1.+.028*cos(v*67.+x*x*4.);
  vec3 p=above(unitAt(azimuth)*(width+.018*cos(7.*v)*sin(v*3.14)),v*1.59);
  p.xz=spun(-a)*p.xz;
  p.xy=spun(-opening*1.27)*p.xy;
  p.xz=spun(a)*p.xz;
  if(bud)return pathTo(i,stem(i))+p*(.205*stem(i))+vec3(0.,-.114*stem(i),0.);
  vec3 b=vec3(0.,collar(),0.);
  b.xz+=unitAt(a)*close*.39;
  return b+p*mix(.33,.86,smoothstep(.06,.89,uT));
}
`
const jade=leaf+`
vec4 paint(Hit h){
  float x=h.uv.x*2.-1.,v=h.uv.y;
  bool bud=h.seat.x>=0.;
  vec2 cell=h.uv*vec2(3.,11.);
  cell.x+=.5*mod(floor(cell.y),2.);
  float n=lattice(vec3(cell*2.,h.seat.y));
  float gold=ink(abs(x)-.97,.028)+ink(v-.81+.037*cos(x*3.14),.012)+ink(v-.22-.03*cos(x*3.14),.008);
  float scale=fract(cell.y-.39*cos(turn*cell.x));
  float veinlet=ink(scale-.5,.023);
  float spec=gloss(h.normal,h.view,13.),rim=fresnel(h.normal,h.view,3.);
  vec3 c=mix(uDeep,uBody,.17+.25*n+.09*sin(v*15.+x*x)+.13*scale);
  c*=.39+.68*keyed(h.normal);
  c+=uGlow*(.49*spec+.17*rim+.084*veinlet+.18*bell(x*8.));
  c=mix(c,vec3(1.,.61,.086)*(1.+spec),.92*clamp(gold,0.,1.));
  float flash=bell((uT-(bud?uReturn+.11:uBirth))*4.3);
  c+=uGlow*flash*(.16+.42*gold);
  return pigment(h,c,bud?1.12:.064,.88);
}
`

const gem=vine+`
vec3 surface(vec2 q){
  float i=seat.x,a=turn*q.x,v=q.y;
  vec3 p=above(unitAt(a)*sin(3.14159*v),1.51*cos(3.14159*v));
  float pulse=smoothstep(uReturn-.1,uReturn+.17,uT);
  vec3 b=pathTo(i,stem(i));
  b.y+=.04+.26*smoothstep(uReturn+.16,uReturn+.69,uT);
  return b+p*(.073+.115*pulse)*stem(i);
}
`
const light=leaf+`
vec4 paint(Hit h){
  float pulse=smoothstep(uReturn-.16,uReturn+.08,uT);
  vec3 c=mix(uBody,uGlow,.44+.24*keyed(h.normal));
  c*=.68+1.2*gloss(h.normal,h.view,26.)+1.38*pulse;
  return pigment(h,c,1.66,.94);
}
`

const spring=`
vec4 mark(vec2 p,float r,float a){
  float n=strata(vec3(p*2.7,uPattern+.23*uT));
  float edge=r+.37*cos(a*7.+uPattern)+.53*(n-.5);
  float reach=smoothstep(0.,.7,uT-.18*r)*outAt(1.02,3.8,edge);
  float ripple=cos(r*14.+7.*n-uT*5.2);
  vec2 q=p*4.9+vec2(sin(p.y*3.+.54*uT),cos(p.x*3.7+.61*uT));
  float streak=sin(q.x+n*4.)+.64*cos(q.y+1.91*n)+.31*sin(q.x+q.y+uT);
  float wave=bell((uT-uHit-.14*r)*4.)+bell((uT-uReturn-.74+.13*r)*6.);
  vec3 c=uDeep*(1.+n)+uBody*(.073*n+.36*wave)*smoothstep(.31,.96,ripple);
  c+=mix(uBody,uGlow,.46)*(.083+.32*wave)*ink(streak,.092)*n;
  return vec4(c,reach*season(uT)*.78);
}
`
const beads=vine+`
vec4 mote(float q){
  float t=q*uDuration,i=seat.x;
  bool fromPod=seat.y<.34,late=seat.y>.7;
  float v=(t-(late?uReturn:fromPod?uBirth-.17:uHit)-trait.x*.43)/(1.11+trait.y);
  if(v<0.||v>1.)return vec4(0.);
  vec3 b=fromPod?vec3(0.,uOrigin,0.):landing(i);
  float r=v*(.43+.97*trait.y);
  if(fromPod)r+=.24+.93*smoothstep(.0,.63,v);
  b.xz+=unitAt(uPattern+turn*trait.z+uDirection*v*3.2)*r;
  b.y+=v*(1.4+(fromPod?1.46:3.46)*trait.w-2.64*v);
  return vec4(b,(.023+.043*trait.y)*sin(v*3.14159)*season(t));
}
`

export default function build(s){
  const n=s.own.count
  const stems=lot(s,n+3,i=>[i-3,0,0,0])
  const curls=lot(s,n,i=>[i,1,0,0])
  const leaves=lot(s,n*11,i=>[i%n,Math.floor(i/n)%2*2-1,.086+.065*Math.floor(i/n),0])
  const facets=lot(s,6+n*4,i=>i<6?[-1,i,6,0]:[Math.floor((i-6)/4),(i-6)%4,4,0])
  const tips=lot(s,n,i=>[i,0,0,0])
  skin(s,'Coiling fern',[12,8,6],[82,56,36],stems,coil,cord,{closed:true})
  skin(s,'Twining tendrils',[6,5,4],[97,69,41],curls,coil,cord,{closed:true})
  skin(s,'Silk fronds',[11,8,5],[24,18,11],leaves,frond,enamel)
  skin(s,'Gold seam chrysalis',[15,10,7],[27,19,12],facets,husk,jade)
  skin(s,'Emerald dew',[11,9,6],[12,8,6],tips,gem,light,{closed:true})
  earth(s,'Forest spring',spring)
  dust(s,'Jade droplets',295,(i,m)=>[i%n,i/m,0,0],beads,'mix(uBody,uGlow,vTrait.y)')
}
