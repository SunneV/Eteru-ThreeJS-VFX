import {path} from './brush.js'

// A tilted fan of spatters is flung in the direction of the plunge.
export const fling=`
vec3 surface(vec2 uv){
  float dt=uT-uHit-seat.w,reach=pickUp(dt,12.);
  float a=seat.x,u=uv.x*reach,b=uv.y*2.-1.;
  vec3 dir=vec3(brush_direction*cos(a),0.,sin(a));
  vec3 p=u*seat.y*dir;
  p.y=.07+u*(seat.z-1.6*u)-3.4*max(0.,dt-.12)*max(0.,dt-.12);
  p+=vec3(dir.z,.45,-dir.x)*b*(.16*trait.y+.019)*(.3+u)*(1.-u*.93);
  return p;
}
`
export const stain=`
vec4 paint(Hit h){
  if(h.pos.y<.025)discard;
  float dt=uT-uHit-h.seat.w,v=h.uv.y*2.-1.;
  float n=strata(vec3(h.uv.x*6.,v*5.,h.trait.x*12.));
  float rip=n-.36*abs(v)-smoothstep(.15,.83,dt);
  float lip=bell(8.7*(v+.33*(n-.5)))*live(.0,.049,.22,.46,dt);
  vec3 red=mix(uBody,uGlow,unit(.11+h.trait.w*.42-.24*abs(v)+.42*lip));
  vec3 dye=mix(uDeep*.36,red*(.84+uPower),step(.28,h.trait.z));
  dye+=uGlow*.41*lip;
  return vec4(dye,smoothstep(-.06,.13,rip)*outAt(.86,1.,h.uv.x)*outAt(.57,.83,dt));
}
`

export const pool=`
vec4 mark(vec2 p,float r,float a){
  float dt=uT-uHit,wet=pickUp(dt,13.),shrink=smoothstep(uHit+.72,uDuration,uT);
  vec2 q=vec2(p.x*brush_direction,p.y);
  float n=strata(vec3(q*vec2(2.35,4.71),brush_pattern));
  float small=lattice(vec3(p*21.,uSeed)),body=lattice(vec3(q*.96,brush_pattern));
  float grain=1.43*(n-.5)+.24*(small-.5)+.47*(body-.5);
  vec2 stain=vec2(q.x*(1.-.27*wet)-.45*wet,q.y+.12*q.x+.37*(body-.5));
  vec2 axis=stain/max(.002,length(stain));
  float fold=lattice(vec3(axis*4.29+q*.17,uSeed));
  float tip=pow(lattice(vec3(axis*brush_count,brush_pattern)),3.);
  float side=smoothstep(-1.3,1.93,q.x);
  float radius=.59*smoothstep(0.,.35,uT)+wet*(.21+.53*side+.52*fold+1.18*tip);
  float gaps=smoothstep(.04,.71,shrink)*smoothstep(.41,.72,n+.12*body);
  float gap=radius-length(stain)+grain-shrink*(1.12+gaps*2.);
  float wash=smoothstep(.01,.16,gap)*outAt(4.5,5.,r);
  float spots=smoothstep(.68,.81,small*.52+.48*n)*smoothstep(-2.,-.05,gap);
  float lip=bell(6.*(gap-.13));
  float flash=wet*bell(dt*4.);
  vec3 red=mix(uBody,uGlow,.39*lip);
  float vein=bell(13.*(body+.29*tip+.31*n-.78));
  float weight=.81*lip+n*.43+flash*.76+wet*(side*.28+vein*.45);
  vec3 color=mix(uDeep*.32,red,smoothstep(.29,.92,weight));
  return vec4(color*(.82+flash*.81*uPower),max(wash,spots)*live(0.,.25,uDuration-.46,uDuration-.04,uT));
}
`

// Each spray grain and its spot on the floor share the same birth and launch.
// The positive root gives the exact landing time for a backward seek as well.
export const spill=path+`
vec4 pigmentFlight(float t,out float since,out float heading){
  float early=step(.73,seat.w);
  float birth=mix(uHit+.18*pow(seat.x,3.),.19+seat.x*1.91,early);
  float dt=t-birth;
  since=-1.;heading=0.;
  if(dt<=0.)return vec4(0.);
  float a=seat.y*turn;
  vec3 origin=tip(birth);
  vec3 dir=normalize(tip(birth)-tip(birth-.02)+vec3(.001));
  vec3 v=vec3(brush_direction*2.77+cos(a)*4.91,.73+5.73*seat.z,5.74*sin(a))*brush_size;
  v=mix(v,dir*2.7+v*.35,early);
  float flight=(v.y+sqrt(max(.0,v.y*v.y+28.*origin.y)))/14.;
  since=dt-flight;
  heading=atan(v.z,v.x+.0001);
  float air=min(dt,flight);
  vec3 p=origin+v*(pickUp(air,1.62)/1.62);
  p.y=origin.y+air*(v.y-7.*air);
  return vec4(p,.012+.063*pow(trait.x,4.));
}
`
export const spatter=`
  float since,heading;
  vec4 drop=pigmentFlight(t,since,heading);
  return vec4(drop.xyz,drop.w*smoothstep(.005,.12,drop.y));
`
export const settled=spill+`
vec3 surface(vec2 uv){
  float since,heading;
  vec4 spot=pigmentFlight(uT,since,heading);
  float radius=spot.w*pickUp(since,19.)*(1.29+.76*trait.y);
  vec2 offset=spun(heading)*((uv*2.-1.)*vec2(1.91,.91)*radius);
  return vec3(spot.x+offset.x,.028,spot.z+offset.y);
}
`
export const bleeding=`
vec4 paint(Hit h){
  float r=length(h.uv*2.-1.);
  float noise=lattice(vec3(h.uv*4.5,h.trait.w*21.));
  float edge=r+.37*(noise-.5);
  vec3 paint=mix(uDeep*.26,uBody*(.66+.48*noise),step(.4,h.trait.z));
  vec3 lip=mix(uBody,uGlow,.39*noise)*bell((edge-.61)*13.)*.32;
  float fade=outAt(3.42,uDuration-.04,uT+.61*h.trait.y);
  return vec4(paint+lip,fade*outAt(.6,.81,edge));
}
`
export const pigment=`
  float r=length(vec2(f.x*(1.-.33*f.y),f.y));
  float bulge=sqrt(max(.0,1.-r*r));
  float glint=bell(length(f+vec2(.24,-.32))*7.);
  float rim=bell(13.*(r-.78));
  vec3 color=mix(uDeep*.32,uBody*(.46+.47*bulge),smoothstep(.26,.64,vTrait.z));
  color+=uGlow*(glint+.17*rim)*(.43+.67*bulge);
  return vec4(color*(.73+.39*uPower),outAt(.72,.93,r));
`
