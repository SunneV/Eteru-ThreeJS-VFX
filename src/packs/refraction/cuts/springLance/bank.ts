import {ripples} from '../water.js'
import {current} from './current.js'

// A crown becomes a sheared skirt as the pressure front meets the bank.
// The lower folds reach the ground early. The upper lobes tear into spray.
export const fan=current+`
vec3 crown(float a,float u,float t){
  float dt=t-uHit;
  vec2 axis=vec2(cos(a),sin(a));
  float n=lattice(vec3(axis*3.8,brush_pattern+t*1.97-u));
  float scoop=.66+.84*n+.28*sin(a*brush_count+brush_pattern);
  float liveJet=live(uHit,uHit+.063,3.68,4.38,t);
  float swell=1.73+.89*bell((dt-.11)*5.31)+.93*second(t);
  float span=swell*liveJet*brush_size*pickUp(dt,41.);
  float radius=.24+u*span*mix(1.,scoop,u);
  float bend=(.67+.12*brush_direction)*axis.y-.27*axis.x;
  float x=.02+liveJet*(3.24*u+u*u*(-3.27+.28*second(t)+1.4*bend+1.04*(n-.5)));
  vec3 p=vec3(x,radius*axis);
  p.y-=.53*u*u+.97*smoothstep(3.51,4.13,t)*u;
  p.x+=.21*p.z-.72*u*u*max(0.,axis.x);
  return bank+p;
}
vec3 surface(vec2 uv){return crown(uv.x*turn,uv.y,uT);}
`
export const curtain=current+`
vec4 paint(Hit h){
  float y=h.uv.y,dt=uT-uHit;
  vec3 flow=vec3(y*5.4-dt*6.71,h.pos.yz*2.31);
  float foam=.43+.36*y+.17*second(uT);
  float air=live(uHit,uHit+.039,3.78,4.49,uT);
  float edge=.61+.58*lattice(flow*.57);
  float film=edge-y-1.69*(1.-air);
  vec4 skin=waterSkin(h,flow,foam,film);
  float pressure=bell((dt-.06)*9.)+.52*second(uT);
  float white=bell((y-.53-.26*sin(5.*h.uv.x+flow.x))*8.3);
  skin.rgb+=uBody*(.17+.41*air*bell(1.43*y))+uGlow*white*(.22+.92*pressure);
  return skin;
}
`

// Slower water folds back towards the spring. Each tongue leaves the same
// contact and sags on the way out. A second pressure wave catches its foot.
export const peel=current+`
vec3 surface(vec2 uv){
  float t=uT-uHit-seat.w,s=uv.y,v=uv.x*2.-1.;
  float head=pickUp(t,14.4),pressure=second(uT-.18*s);
  float q=s*head,a=seat.x+v*seat.y*(1.-s*.79);
  a+=.29*brush_direction*q+.24*sin(t*4.74-s*2.7+seat.x);
  float lift=live(-.02,.16,1.58,2.1,t);
  float span=(1.61+trait.x+.43*pressure)*lift;
  float radius=.14+q*span*brush_size;
  float x=q*q*seat.z+.15*sin(q*5.4+t*3.23);
  float y=cos(a)*radius-.51*q*q-.78*q*(1.-lift);
  return bank+vec3(x,y,radius*sin(a));
}
`
export const peelSkin=`
vec4 paint(Hit h){
  float age=uT-uHit-h.seat.w,s=h.uv.y,r=h.uv.x;
  vec3 flow=vec3(s*5.-uT*6.51,r*2.16,h.seat.x);
  float fade=live(.0,.11,1.59,2.16,age);
  float film=fade-.24-.61*abs(r*2.-1.)-.31*s-.13*h.trait.w;
  return waterSkin(h,flow,.48+.27*s,film);
}
`

// Water leaving the impact skirt loses pressure and falls onto the bank.
// The same arrival moves a shallow sheet and throws spray back at the spring.
const drain=current+`
vec2 poolCentre(float dt){
  return vec2(5.35-1.63*pickUp(dt,1.19),.16);
}
const float fallSpan=.39;
vec3 spill(float age,float s,float lane,float angle){
  float jet=age-fallSpan*s;
  float wave=second(uHit+jet);
  float lower=smoothstep(1.42,2.13,jet);
  vec2 aim=poolCentre(age)+vec2(.23*sin(angle+.67*jet),lane*(.57+.31*wave));
  float r=s*(.47+.53*s);
  vec2 p=mix(bank.xz,aim,r);
  float twist=.16*sin(s*5.-3.2*jet+angle);
  p.y+=twist*s*(1.-s);
  float y=1.61*(1.-s*s)*(1.-lower)+.034;
  return vec3(p.x,y,p.y);
}
`
export const runOff=drain+`
vec3 surface(vec2 uv){
  float age=uT-uHit-seat.w,front=clamp(age/fallSpan,.0,1.4);
  float s=uv.y*front,v=uv.x*2.-1.;
  float t=age-s*fallSpan;
  vec3 p=spill(age,unit(s),seat.x,seat.y);
  float width=seat.z*(.73+.58*s*s+.32*second(uHit+t));
  float n=lattice(vec3(s*5.76-uT*5.2,seat.y,v*2.7));
  p.z+=v*width;
  p.x+=.26*v*width+s*(.29*(n-.5)+.086*v*v);
  float sweep=unit((s-1.)*2.5);
  p.y+=.16*sin(3.14159*sweep)*(.44+.86*n);
  p.x-=sweep*(1.16+.42*n);
  p.z+=sweep*seat.x*.89;
  return p;
}
`
export const streak=drain+`
vec4 paint(Hit h){
  float age=uT-uHit-h.seat.w;
  float s=h.uv.y*clamp(age/fallSpan,.0,1.4),v=h.uv.x*2.-1.;
  float t=age-s*fallSpan;
  float flow=live(.0,.17,1.39,2.23,t);
  vec3 q=vec3(s*4.1-9.3*uT,v*2.13,h.seat.y);
  float rim=bell((abs(v)-.85)*8.),pulse=second(uHit+t);
  float skin=flow-.19-.54*abs(v)-.27*s+.19*pulse;
  vec4 water=waterSkin(h,q,.34+.21*s+.21*rim+.25*pulse,skin);
  water.rgb+=mix(uBody,uGlow,.47)*bell(6.7*(s-.96))*flow;
  water.a*=outAt(1.09,1.39,s)*live(.0,.13,.91,1.,h.uv.x);
  return water;
}
`
export const kick=drain+`
vec3 toe(float age){return spill(age,1.,2.*seat.y-1.,turn*trait.y);}
`
export const backsplash=`
  float when=uHit+fallSpan+1.64*seat.x;
  float dt=t-when;
  if(dt<=0.||dt>.81)return vec4(0.);
  float pulse=second(when-fallSpan)+.54*bell((when-uHit-fallSpan)*6.);
  vec3 from=toe(when-uHit);
  vec2 aim=vec2(-.37-.92*trait.y,2.*trait.z-1.);
  vec3 v=vec3(aim.x,1.1+.92*trait.x,aim.y)*(1.34+.42*trait.w+1.07*pulse);
  vec3 p=from+v*dt;
  p.y-=7.31*dt*dt;
  float radius=(.011+.031*seat.z*seat.z)*smoothstep(.0,.16,p.y)*outAt(.26,.65,dt);
  return vec4(p,radius);
`

export const mist=`
  float time=uHit+mix(1.71*seat.x,.13*seat.x,step(.68,trait.w));
  float dt=t-time;
  if(dt<=0.||dt>1.3)return vec4(0.);
  float angle=seat.y*turn;
  float rise=sin(angle);
  float launch=1.01+second(time)*.41+.54*bell(8.*(time-uHit));
  vec3 v=vec3(-.93+2.*trait.y,1.38*cos(angle),1.1*rise);
  v*=launch*(3.74+4.31*trait.x);
  float air=pickUp(dt,2.77)/2.77;
  vec3 p=bank+air*v;
  p.y-=4.9*dt*dt;
  float r=(.014+.052*pow(trait.z,3.))*mix(1.,1.4,step(.68,trait.w));
  return vec4(p,r*smoothstep(.0,.14,p.y)*outAt(.34,.79+.32*seat.z,dt));
`

export const wetTrail=ripples+drain+`
vec4 mark(vec2 p,float r,float a){
  float dt=uT-uHit,s=unit((p.x+5.35)/10.7);
  float d=abs(p.y);
  if(d>3.76)return vec4(0.);
  float gain=outAt(uDuration-.83,uDuration-.04,uT);
  if(p.x<-2.48){
    vec4 pool=wash(p+vec2(5.35,0.),uT,2.21);
    float pull=length(p+vec2(5.35,0.));
    float foam=bell((pull-1.42+.2*sin(4.7*uT+7.*a))*5.21);
    pool.rgb+=uBody*(.41+.85*foam)*live(.03,.61,2.93,3.69,uT);
    float spin=atan(p.y,p.x+5.35)*brush_direction;
    float whirl=bell((pull-1.37+.39*sin(2.*spin+3.1*pull+6.*uT))*6.11);
    pool.rgb+=uGlow*.58*whirl*live(.16,.71,2.83,3.54,uT);
    pool.a*=outAt(3.25,4.91,uT);
    return pool;
  }
  if(p.x>1.44){
    vec2 shift=poolCentre(dt);
    vec4 pool=wash((p-shift)*vec2(.91,1.3),dt-.084,2.46);
    float wave=dt-fallSpan;
    float distanceOut=length((p-shift)*vec2(.82,1.06));
    float foam=bell(10.3*(distanceOut-.17-1.77*pickUp(wave-.88,3.71)))*live(.88,.96,1.42,2.23,wave);
    pool.rgb+=uGlow*foam*.92;
    pool.a*=smoothstep(1.45,2.25,p.x);
    pool.a*=gain;
    return pool;
  }
  float age=uT-1.94-.65*sqrt(s);
  vec4 n=grit(vec3(p*vec2(2.45,4.8),uSeed));
  float centre=brush_direction*.51*sin(4.21*s);
  float strip=abs(p.y-centre+.31*(n.y-.5));
  float edge=outAt(.12,.81,strip+n.x*.43);
  float film=live(0.,.26,1.26,2.61,age)*live(-2.48,-1.96,.97,1.44,p.x);
  float rings=sin(31.*length(n.zw-.5)-age*3.1);
  return vec4(mix(uDeep,uBody*1.14,n.z)+uGlow*.21*rings*rings,.51*film*edge);
}
`
