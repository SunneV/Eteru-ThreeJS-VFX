// One tail follows the pressure front all the way to the point of contact.
// An increase of pressure leaves the source before its crest hits the wall.
export const current=`
const vec3 spring=vec3(-5.35,1.64,0.),bank=vec3(5.35,1.64,0.);
float nose(float t){float x=unit((t-1.43)/(uHit-1.43));return x*(.46+.54*x);}
float tail(float t){return smoothstep(3.15,3.81,t);}
float charge(float t){return live(.02,1.36,1.4,1.92,t);}
float second(float t){return bell((t-uHit-.88)*6.51);}
vec3 spine(float s,float t){
  float mid=sin(s*3.14159);
  float fold=s*13.7-15.2*t+brush_pattern;
  float arch=.54+.53*brush_layout;
  float bend=brush_direction*(.23+.6*brush_path);
  vec3 bow=vec3(0.,arch+.078*sin(fold),bend*sin(4.21*s)+.11*cos(fold));
  return mix(spring,bank,s)+mid*bow;
}
float sizeAt(float s,float t){
  float travel=s*10.7;
  float throat=1.+.23*bell(s*7.9);
  float rim=1.-.27*smoothstep(.86,1.,s)-.26*bell((s-.54)*5.31);
  float hit=bell(max(0.,nose(t)-s-.048)*14.9)*outAt(uHit,uHit+.14,t);
  float surge=.78*second(t+.61*(1.-s));
  float bead=bell((s-tail(t)-.05)*16.2)*smoothstep(3.1,3.6,t);
  float ripple=sin(2.61*travel-22.*t);
  float core=(.31+.12*brush_size+.05*ripple+.17*hit+.12*bead)*throat*rim;
  float lead=mix(unit((nose(t)-s)*10.),1.,smoothstep(uHit-.015,uHit+.022,t));
  float rear=mix(1.,sqrt(unit((s-tail(t))*14.)),smoothstep(3.13,3.31,t));
  return core*lead*rear*(1.+surge);
}
`

export const jet=current+`
vec3 surface(vec2 uv){
  float s=mix(tail(uT),nose(uT),uv.y),a=uv.x*turn;
  vec2 dir=vec2(cos(a),sin(a));
  float fold=lattice(vec3((s-uT*1.49)*12.8,dir*2.2));
  float width=sizeAt(s,uT)*(.85+.31*fold);
  return spine(s,uT)+vec3(0.,dir*width);
}
`
export const pressurized=current+`
vec4 paint(Hit h){
  float s=mix(tail(uT),nose(uT),h.uv.y);
  vec2 crossSection=(h.pos-spine(s,uT)).yz;
  vec3 flow=vec3(15.*(s-1.49*uT),crossSection*5.7);
  float aeration=.33+.24*bell((s-nose(uT))*9.)+.26*second(uT+.61*(1.-s));
  vec4 body=waterSkin(h,flow,aeration,.71);
  float pulse=second(uT+.61*(1.-s));
  float thread=bell(10.3*(crossSection.x+.07*sin(29.*s-12.*uT)));
  float head=bell((s-nose(uT))*8.31)*outAt(uHit,uHit+.12,uT);
  body.rgb+=uBody*(.28+.64*pulse)+uGlow*thread*(.19+.57*pulse+.73*head);
  return body;
}
`
export const rope=current+`
vec3 surface(vec2 uv){
  float s=mix(tail(uT),nose(uT),uv.y);
  float w=uv.x*turn;
  float a=seat.x+(s*seat.y-uT*8.6+.43*sin(14.5*s-uT*12.61+seat.w))*brush_direction;
  float width=sizeAt(s,uT);
  float size=seat.z*width*(.62+.36*sin(4.7*a+seat.w));
  vec2 twist=vec2(cos(a),sin(a))*(.92+1.01*sin(s*3.14159)*trait.w);
  return spine(s,uT)+vec3(0.,twist*width+vec2(cos(w),sin(w))*size);
}
`
export const threads=current+`
vec4 paint(Hit h){
  float s=mix(tail(uT),nose(uT),h.uv.y);
  vec3 flow=vec3(17.*(s-uT*1.42),h.pos.yz*4.2)+h.seat.x;
  return waterSkin(h,flow,.43+.28*h.trait.y,.27+.17*sin(15.*s-uT*6.+h.seat.z));
}
`

export const beads=`
  float s=seat.x;
  float birth=1.43+.65*sqrt(s)+1.55*seat.y;
  float dt=t-birth;
  if(dt<0.||dt>.85||s>nose(birth)||s<tail(birth))return vec4(0.);
  float a=turn*seat.z;
  vec3 dir=vec3(0.,cos(a),sin(a));
  float drift=pickUp(dt,3.87)*(1.26+.93*trait.z);
  vec3 p=spine(s,birth)+dir*(sizeAt(s,birth)+dt*(.31+2.01*trait.y));
  p.x+=drift;
  p.y-=dt*dt*5.1;
  float drop=(.01+.028*trait.x)*outAt(.1,.77,dt)*smoothstep(.0,.08,p.y);
  return vec4(p,drop);
`
