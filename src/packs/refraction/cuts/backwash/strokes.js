// The first cut skims the pool. Its end feeds the heel of the breaker.
export const sweep=`
float swing(float t){return smoothstep(.16,1.31,t);}
vec3 scythe(float s,float v){
  float a=-.89+s*3.88;
  float gather=.44+.56*smoothstep(.0,.28,s);
  float r=2.86*brush_size*gather+.56*v*sin(3.14159*s);
  float z=(-1.42*sin(a)+v*.41)*gather;
  return vec3(brush_direction*cos(a)*r,.09+(1.02+.56*v)*sin(s*3.14159),z);
}
`
export const skim=sweep+`
vec3 surface(vec2 uv){
  float rise=swing(uT);
  float s=uv.x*rise;
  float taper=.04+.96*sqrt(max(0.,1.-pow(uv.x,6.)));
  return scythe(s,((uv.y-.5)*seat.y+seat.x)*taper);
}
`
export const firstWash=`
vec4 paint(Hit h){
  float u=h.uv.x,v=h.uv.y;
  vec3 flow=vec3(16.*u-uT*9.3,4.*v,h.seat.x);
  float fill=live(.09,.3,.76,1.9,uT-.29*u);
  float film=fill-.31-.6*abs(2.*v-1.)-.31*bell(10.*u)-.36*bell(8.*(1.-u));
  return waterSkin(h,flow,.54+.31*v,film);
}
`

// At contact the narrower return stroke clears the hollow of the wave.
// Water already lifted out of it falls along a ballistic arc.
export const returnCut=`
vec3 surface(vec2 uv){
  float age=uT-uHit-seat.w;
  float reach=pickUp(age,21.);
  float a=seat.x+(uv.y-.5)*seat.y*(1.-uv.x*.67);
  float s=uv.x*reach;
  vec2 ground=vec2(brush_direction*cos(a),sin(a));
  float radius=s*seat.z+.41*pickUp(age,1.36);
  float h=(1.56+2.36*trait.z)*s*brush_size-.88*s*s;
  h*=outAt(.06,1.28,age);
  h-=3.9*pow(max(0.,age-.19),2.)*s*s;
  return vec3(ground.x*radius,max(.051,.12+h),ground.y*radius);
}
`
export const plume=`
vec4 paint(Hit h){
  float s=h.uv.x,v=h.uv.y,age=uT-uHit-h.seat.w;
  float film=live(.0,.041,.14,1.04,age)-.14-.67*abs(v*2.-1.)-.51*s;
  vec3 flow=vec3(s*5.-3.46*age,v*2.7,h.trait.x*23.);
  return waterSkin(h,flow,.54+.42*s,film);
}
`
// The return stroke travels across the floor before it climbs into a hook.
// The lower blade stays attached to the pool. The upper one tears into threads.
export const hook=`
vec3 surface(vec2 uv){
  float age=uT-uHit;
  float front=pickUp(age,10.41),tail=smoothstep(.18,.84,age);
  float s=mix(tail,front,uv.x);
  float f=uv.y*2.-1.,w=f*seat.y+seat.x;
  float span=sin(s*3.14159);
  float x=.31+3.46*s-.36*smoothstep(.79,1.,s);
  float y=.11+.34*s+(1.71+.56*brush_path)*s*s*s;
  float z=1.47*span-.31*s+w*.24;
  float weight=.89*span+.11;
  x-=w*s*.66*weight;
  y+=w*(1.-s*.58)*weight+.16*span*sin(8.9*s+seat.z);
  y*=outAt(.17,.84,age);
  return vec3(brush_direction*x,max(.04,y),z);
}
`
export const edge=`
vec4 paint(Hit h){
  float v=h.uv.y,s=h.uv.x,age=uT-uHit;
  vec3 flow=vec3(s*8.-age*9.51,v*4.3,h.seat.z);
  float split=live(.0,.049,.26,.81,age);
  float film=split-.26-.63*abs(2.*v-1.)-.18*s-.34*bell(8.*s);
  return waterSkin(h,flow,.28+.44*v+.15*s,film);
}
`
export const drifting=`
  if(seat.x<.14){
    float born=.23+seat.y*1.04,age=t-born;
    if(age<0.||age>.91)return vec4(0.);
    float s=swing(born);
    vec3 origin=scythe(s,0.);
    vec3 forward=normalize(origin-scythe(s-.021,0.));
    vec3 dir=forward*(1.1+1.23*trait.x)+(trait.yzw-.31)*1.71;
    vec3 p=origin+dir*pickUp(age,3.8)*.26;
    p.y-=3.17*age*age;
    float r=(.011+.021*seat.w)*outAt(.13,.74,age);
    return vec4(p,r*smoothstep(.01,.12,p.y));
  }
  float burst=step(.49,seat.x);
  float birth=mix(1.14+seat.y*1.76,uHit+.41*seat.y,burst);
  float age=t-birth;
  if(age<0.||age>1.41)return vec4(0.);
  float w=seat.z*2.-1.;
  float u=.29+.69*seat.w;
  vec3 p=mix(curl(u,w,birth),vec3(0.,.16,0.),burst);
  vec3 dir=vec3(brush_direction*(trait.x*1.71-.52),.31+trait.y,trait.z*2.08-1.04);
  float drag=pickUp(age,2.34)/2.34;
  p+=dir*mix(3.81,7.53,burst)*drag;
  p.y-=4.94*age*age;
  float r=(.009+.033*pow(trait.w,3.))*outAt(.69,1.36,age);
  return vec4(p,r*smoothstep(.01,.12,p.y));
`
