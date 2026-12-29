import {fault} from './fissures.js'

export const dropTime=.261
export const dropPower=2.31
export const heatCycle=`
float lockAt(vec4 key){return 1.52+.395*key.x+.034*key.z;}
float chase(float y){return y-2.77+11.41*(uT-2.13);}
`

// Time along each track is shared by the tongue of fire, the scar,
// the loose sparks and the particular shard lifted at that point.
export const tracks=`
float startAt(float side){return .061+.041*(1.-side*brush_direction);}
float crossing(float side,float s){return startAt(side)+s*(.997+.041*side);}
float front(float side,float t){return (t-startAt(side))/(.997+.041*side);}
vec2 track(float side,float s){
  float u=s+.062*sin(3.141593*s);
  float span=2.76+.27*brush_size;
  float x=span*(2.*u-1.)*brush_direction;
  float z=1.28+.29*brush_layout+.33*sin(5.94*u+brush_pattern)+.28*brush_path*sin(3.14159*u);
  return spun(.16*(brush_layout-1.))*vec2(x,z)*side;
}
`

// A shard is briefly lofted by the passing front. The first to leave
// form the point. The shoulders and grip lock into the last open seams.
export const haul=tracks+fault+heatCycle+`
const float dropTime=${dropTime},dropPower=${dropPower};
const float impactSpeed=1.6*dropPower/dropTime;
float welded(float t,vec4 key){
  return smoothstep(.91+.42*key.x+.061*key.y,lockAt(key),t);
}
float lengthScale(){return .96+.058*brush_size;}
vec3 swordPoint(float t){
  float rise=smoothstep(1.12,1.86,t);
  float poised=smoothstep(1.82,uHit-.273,t);
  float plunge=pow(unit((t-uHit+dropTime)/dropTime),dropPower);
  float side=.49*brush_direction*outAt(1.41,uHit-.029,t);
  return vec3(side,.15+.98*rise+.62*poised-1.6*plunge,-.19*side);
}
vec3 mounted(vec3 p,float t){
  float turnIn=outAt(1.23,uHit-.015,t);
  float lean=.13*bell((t-2.09)*7.4)*outAt(uHit-.17,uHit,t);
  p.xy=spun(brush_direction*(.67*turnIn+lean))*p.xy;
  float yaw=.21+.74*brush_direction*turnIn+.12*sin(5.08*t+brush_pattern);
  p.xz=spun(mix(yaw,skew(),smoothstep(uHit-.24,uHit,t)))*p.xz;
  return p;
}
vec3 suspended(vec4 centre,vec4 key,float t){
  float side=centre.w,s=key.x,age=t-crossing(side,s);
  float jump=pickUp(age,6.45);
  vec2 ground=track(side,s)+vec2(key.z-.5,key.w-.5)*.24;
  ground.x+=side*brush_direction*(.62+.23*key.z)*jump;
  ground.y+=side*.26*jump*sin(4.57*age+key.w);
  float h=-.049+(.93+.77*key.y)*jump+.29*jump*sin(5.94*age);
  h-=(.42+.18*key.z)*outAt(-.156,.009,age);
  vec3 start=vec3(ground.x,h,ground.y);
  vec3 end=swordPoint(t)+mounted(centre.xyz*lengthScale(),t);
  float spring=welded(t,key),arc=4.*spring*(1.-spring);
  vec3 p=mix(start,end,spring);
  p.xz+=arc*vec2(side*(.33+.36*key.w),-.26*brush_direction*key.y);
  p.y+=arc*(.26+.54*key.z);
  return p;
}
`

// The trail samples a fixed moment of the same rigid piece's travel.
// It naturally shortens when the fragment comes to rest in the blade.
export const bridge=haul+`
vec3 surface(vec2 q){
  float delay=(.106+.136*trait.w)*q.x;
  float tick=uT-delay;
  vec3 centre=suspended(seat,trait,tick);
  vec3 stepBack=centre-suspended(seat,trait,tick-.045);
  vec3 side=normalize(vec3(-stepBack.y,stepBack.x,.083));
  float width=(.088+.117*trait.z)*(1.-q.x)*unit(length(stepBack)*4.);
  return centre+side*width*(2.*q.y-1.);
}
`
export const slag=tracks+heatCycle+`
vec4 paint(Hit h){
  float x=h.uv.x,y=2.*h.uv.y-1.;
  float t=uT-(.106+.136*h.trait.w)*x;
  float age=t-crossing(h.seat.w,h.trait.x);
  float pulse=bell((t-1.23-.43*h.trait.x)*5.);
  float end=lockAt(h.trait);
  float hot=outAt(end-.13,end+.012,t)*smoothstep(.0,.051,age);
  float grain=lattice(vec3(x*4.3,y*3.1,h.trait.z*18.+uT*6.2));
  float thread=bell((y+.47*(grain-.5))*6.2);
  vec3 c=mix(uDeep*.61,uBody,.37+.51*grain)+uGlow*thread*(.31+.46*pulse);
  float alpha=hot*(1.-x)*(.24+.54*pulse+.26*thread);
  return vec4(c*uPower,alpha*outAt(.23,1.,abs(y)));
}
`

// Each burning edge starts on a real pair of neighbouring cuts. The
// outer sheet follows their previous positions, so the veil streams
// downward on the rise and folds back up as the point accelerates.
export const draught=haul+`
vec3 surface(vec2 q){
  float v=q.y;
  float descent=smoothstep(uHit-dropTime,uHit,uT);
  float t=uT-(.065+.124*descent)*v;
  float tick=min(t,uHit);
  vec2 edge=mix(seat.xy,seat.zw,q.x)*lengthScale();
  float side=sign(edge.x);
  float wind=lattice(vec3(edge.y*3.1-v,4.2*t+v*1.3,side+brush_pattern));
  float span=(.23+.62*wind+.11*descent)*v*smoothstep(.0,.68,edge.y);
  vec3 local=vec3(edge.x+side*span,edge.y,span*.64*sin(3.2*edge.y+side+t*4.68));
  vec3 p=swordPoint(tick)+mounted(local,tick);
  p.y-=max(.0,t-uHit)*impactSpeed;
  return p;
}
`
export const temper=heatCycle+`
vec4 paint(Hit h){
  if(h.pos.y<.024)discard;
  float side=sign(h.seat.x),y=mix(h.seat.y,h.seat.w,h.uv.x),v=h.uv.y;
  float age=uT-lockAt(h.trait);
  float ahead=bell(chase(y)*2.3);
  float draught=smoothstep(uHit-.217,uHit,uT);
  vec3 p=vec3(y*4.3-v*1.7,v*2.8-uT*5.2,side+brush_pattern);
  float fold=strata(p),curl=lattice(2.6*p+1.73*fold);
  float fuel=fold*.71+curl*.29-v*(.96-.32*draught)-.23+.26*ahead;
  float glow=bell((fuel-.071)*27.);
  float wire=bell((v+.18*(fold-.5))*23.);
  vec3 flame=uBody*(.47+.71*ahead+.71*wire+.43*glow+.24*curl);
  flame+=uGlow*(.72*wire+.15*ahead+.061*glow);
  float alpha=live(-.039,.021,.78,.96,age)*outAt(uHit-.01,uHit+.149,uT);
  alpha*=outAt(2.28,2.67,y)*outAt(.74,1.,v);
  return vec4(flame*uPower,alpha*smoothstep(-.13,.14,fuel)*(.41+.31*draught+.18*glow));
}
`
