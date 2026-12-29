import {tracks} from './haul.js'

// The hottest part of a front stays on the soil. Tongues of flame roll
// back over the cooler wake. Several staggered sections give the roller
// real thickness when seen down the length of a track.
export const surge=tracks+`
vec3 surface(vec2 q){
  float side=seat.x,v=q.y;
  float f=front(side,uT),head=unit(f);
  float tail=min(head,.57+.14*trait.z);
  float s=head-q.x*tail;
  float rip=1.-q.x;
  vec2 ground=track(side,s);
  float grain=lattice(vec3(s*10.4-v*1.6,v*2.7-uT*5.3,seat.w+brush_pattern));
  float peak=pow(.5+.5*sin(s*41.+seat.w+grain*5.),2.);
  float heat=live(-.05,.17,.97,1.42,f);
  float curl=(.18+.39*grain)*sin(3.84*v-.17);
  float swell=(.46+.47*grain+.39*peak)*(.61+.51*bell((q.x-.21)*3.94));
  float height=seat.z*heat*rip*(1.39*swell+.46*bell((f-.17)*5.));
  ground.x+=side*brush_direction*(curl-.47*v*v+.13*(grain-.5))*height;
  ground.y+=seat.y*(.78+.61*v)+.19*(grain-.5)+.19*v*sin(4.21*s+seat.w);
  return vec3(ground.x,.038+v*height,ground.y);
}
`
export const flame=tracks+`
vec4 paint(Hit h){
  float u=h.uv.x,v=h.uv.y;
  float f=front(h.seat.x,uT);
  vec3 p=vec3(8.7*u+uT*1.74,2.4*v-uT*3.35,h.seat.w+brush_pattern);
  float fold=strata(p),ember=lattice(3.26*p+fold*2.3);
  float core=fold*.71+ember*.29-.46*v-.33*u;
  float heat=smoothstep(.03,.51,core);
  float rip=bell((core-.147)*23.)*smoothstep(.0,.51,fold);
  float body=bell((v+.13*(fold-.51)-.137)*13.);
  float rake=.51*bell((u-.14)*4.3);
  float film=bell((v-.091-rake-.33*(ember-.5))*33.);
  vec3 fire=mix(uDeep*.26,uBody*1.47,.038+.86*heat+.067*ember+.32*rip);
  fire+=uGlow*(.49*body+.12*rip+.43*film+.31*bell(u*9.)*heat);
  float alpha=smoothstep(-.072,.127,core)*outAt(.78,1.,v);
  alpha*=live(.0,.12,.98,1.39,f)*live(.0,.063,.71,1.,u);
  return vec4(fire*(.69+.38*uPower),alpha*(.51+.36*h.trait.w));
}
`

export const tread=tracks+`
vec3 surface(vec2 q){
  float s=q.x*1.13-.065;
  vec2 p=track(seat.x,s);
  p.y+=(q.y*2.-1.)*(.76+.31*brush_path);
  return vec3(p.x,.029,p.y);
}
`
export const cinders=tracks+`
vec4 paint(Hit h){
  float side=h.seat.x,s=h.uv.x*1.13-.065;
  float age=uT-crossing(side,s);
  vec3 p=vec3(2.6*h.pos.xz,uSeed);
  float n=strata(p),hair=lattice(p*4.7+n);
  float v=h.uv.y*2.-1.+.29*(n-.5);
  float rim=abs(v)+.15*(hair-.48);
  float flash=bell(age*8.);
  float hot=smoothstep(-.21,-.012,age)*outAt(.0,1.16,age+.6*(n-.43));
  float channels=bell((rim-.24)*37.)+.73*bell((rim-.091)*28.);
  float melt=smoothstep(.46,.79,hair+.52*(n-.5))*bell(v*2.93);
  float ash=outAt(.13,.88,rim+.21*(n-.5))*smoothstep(-.073,.17,age);
  vec3 c=vec3(.024,.007,.023)*(.52+.49*hair)+uDeep*hot*.29;
  c+=uBody*hot*(.46*channels+.92*melt+.86*flash);
  c+=uGlow*(.37*channels+.24*melt)*flash*uPower;
  float alpha=live(-.065,.024,.98,1.065,s)*outAt(1.47,2.31,uT+.39*(n-.53));
  return vec4(c,alpha*unit(.82*ash+flash*bell(v*1.77)+.28*hot*channels));
}
`

export const sparks=`
  float side=seat.x<.5?-1.:1.;
  float s=seat.y;
  float born=crossing(side,s)+.058*trait.y;
  float age=t-born;
  if(age<0.||age>1.91)return vec4(.0);
  vec2 base=track(side,s);
  vec3 origin=vec3(base.x,.061,base.y+.39*(trait.x-.5));
  float kick=side*brush_direction*(1.9+2.94*trait.x);
  vec3 velocity=vec3(kick,1.4+3.46*seat.w,3.7*(trait.z-.5));
  float size=(.007+.021*pow(trait.w,3.))*smoothstep(.0,.049,age);
  if(seat.z<.68){
    vec3 p=hop(origin,velocity,age,14.4,.23);
    return vec4(p,size*outAt(.11,.72,age));
  }
  float settle=1.56+.47*s;
  float weld=smoothstep(1.01+.39*s,settle,t);
  vec3 target=vec3((.228+.107*s)*min(1.,.012+s*2.7)*side,2.67*s,.13*(trait.x-.5));
  vec3 p=origin+.18*velocity*pickUp(age,6.);
  p.y+=.21*sin(age*6.+trait.w*4.)+.66*seat.w*pickUp(age,4.2);
  float launch=min(t,settle);
  p=mix(p,swordPoint(launch)+mounted(target*lengthScale(),launch),weld);
  p.xz+=2.9*weld*(1.-weld)*(trait.xz-.47);
  // Fines left outside the closing seams scatter on the upstroke.
  float fly=max(.0,t-settle);
  p.xz+=vec2(side*(1.63+trait.y),1.88*(trait.x-.5))*fly;
  p.y+=fly*(3.74*seat.w-1.42-6.12*fly);
  return vec4(p,size*outAt(settle-.088,settle+.19+.29*trait.z,t));
`
