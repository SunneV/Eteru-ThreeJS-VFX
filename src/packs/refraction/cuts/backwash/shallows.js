import {ripples} from '../water.js'

// The return cut pushes a low ridge over the shallows. Its top folds
// forwards, loses height and drags the tips back into the receding pool.
export const flood=`
vec3 surface(vec2 uv){
  float w=2.*uv.x-1.,v=uv.y;
  float age=uT-uHit-.09-.21*w*w;
  float build=pickUp(age,3.8),drain=smoothstep(.71,1.94,age);
  float foam=lattice(vec3(11.9*w,v*2.7-uT*2.49,brush_pattern));
  float bend=1.43*w+.14*brush_direction*sin(w*7.71);
  float face=bell(5.1*(v-.73+.12*drain));
  float reach=(2.91+.48*brush_path)*(1.-.32*w*w);
  float height=(.18+.48*foam)*(1.-w*w);
  float lead=build*(reach-.86*drain+.44*(foam-.5));
  float r=lead*(.51+.49*v)+.14*face*build;
  float y=.049+height*face*build*(1.-drain);
  return vec3(brush_direction*cos(bend)*r,y,sin(bend)*r*.86);
}
`
export const froth=`
vec4 paint(Hit h){
  float w=2.*h.uv.x-1.,v=h.uv.y;
  float age=uT-uHit-.09-.21*w*w;
  float liveWash=live(.0,.11,.73,1.98,age);
  float curl=bell(7.8*(v-.76));
  vec3 q=vec3(13.71*w,7.53*v-age*4.86,h.pos.x*.32);
  float n=grit(q).z;
  float mass=liveWash-.55*abs(2.*v-1.)-.63*w*w-.24+.32*(n-.5);
  vec4 skin=waterSkin(h,q,.48+.27*curl,mass);
  skin.rgb+=uGlow*.34*curl*bell((n-.46)*4.);
  skin.a*=.86;
  return skin;
}
`

export const tide=ripples+`
vec4 mark(vec2 p,float r,float a){
  float dt=uT-uHit;
  vec4 pool=wash(p*vec2(.91,1.21),uT,2.77);
  float memory=outAt(1.41,uDuration-uHit-.04,dt);
  vec2 shift=vec2(brush_direction*pickUp(dt,2.1)*.52,0.);
  vec4 crest=wash((p-shift)*vec2(1.,1.21),dt,3.13);
  float flow=unit(crest.a+.29*bell(r*2.)*pickUp(dt,23.));
  float remaining=outAt(1.94,3.35,dt+.44*(grit(vec3(p*2.33,uSeed)).x-.5));
  float ripple=bell(8.7*(r-2.74*pickUp(dt-.83,1.67)));
  vec3 water=mix(pool.rgb,crest.rgb,flow);
  water+=uGlow*.34*ripple*live(.83,.99,1.74,2.18,dt);
  return vec4(water,unit(max(pool.a*.53,crest.a))*memory*remaining);
}
`
