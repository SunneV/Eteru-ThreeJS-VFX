// A breaking wave in vertical section. The middle rolls before the shoulders.
// The inner fold unwinds into a plunging jet while the heel still rises.
export const wave=`
float pour(float t){return smoothstep(1.81,uHit,t);}
float heightAt(float t){
  return live(.81,2.13,uHit+.14,4.19,t);
}
vec3 curl(float s,float w,float t){
  float middle=max(0.,1.-w*w),foam=sin(3.14159*s);
  float push=heightAt(t-.19*abs(w)),fold=pour(t-.24*abs(w));
  float a=mix(-.87,1.48+1.96*fold,s);
  float curve=1.-.46*smoothstep(.64,1.,s)*fold;
  float scale=2.06*brush_size*(.83+.17*middle);
  float ripple=lattice(vec3(5.*w,3.*s-t*1.41,brush_pattern));
  float x=-cos(a)*scale*curve-.31-1.42*pow(1.-s,4.);
  float y=(1.48+scale*curve*sin(a))*(.79+.21*middle);
  float depth=(1.36+.36*brush_layout)*w+.64*cos(a)*brush_path;
  x+=w*w*(-.22-.26*brush_layout)+.43*(ripple-.5);
  y+=.48*foam*(ripple-.5)+.21*middle*foam;
  y*=smoothstep(.0,.13,s);
  float crash=smoothstep(.79,1.,s)*pow(fold,4.);
  x-=.77*crash*middle;
  y=mix(y,.11,crash*middle);
  depth+=.62*brush_path*crash*middle;
  float release=max(0.,t-uHit-.071-.26*(1.-s)-.17*abs(w));
  float drop=4.9*release*release;
  float boil=smoothstep(.04,.31,drop)*bell((y*push-drop)*2.1);
  y=max(.0,y*push-drop)+boil*(.19+.41*ripple);
  x+=.47*boil*foam+.41*pickUp(release,1.47);
  depth+=.57*w*boil;
  float onward=pickUp(t-uHit,1.86)*(2.41-s*.91);
  float run=smoothstep(.69,1.68,t);
  x=mix(-2.87,x,run)+onward;
  return vec3(brush_direction*x,.07+y,depth-.39*w*w);
}
`
export const roller=wave+`
vec3 surface(vec2 uv){
  float w=uv.x*2.-1.,s=uv.y*smoothstep(.69,1.96,uT);
  vec3 p=curl(s,w,uT);
  float ridge=sin(uv.y*3.14159);
  p.y+=.36*seat.x*ridge*smoothstep(.08,.51,p.y);
  p.z+=.45*seat.x*ridge;
  p.x+=.22*brush_direction*seat.x;
  return p;
}
`
export const wall=`
vec4 paint(Hit h){
  float w=h.uv.x*2.-1.,s=h.uv.y;
  vec3 flow=vec3(9.*w+h.seat.x,6.*s-uT*3.87,h.pos.z*.65);
  float contact=bell(3.6*(uT-uHit));
  float air=.31+.41*smoothstep(.46,.93,s)+.09*contact+.39*bell(3.41*h.pos.y);
  float fall=live(1.01,1.48,uHit+.32,4.32,uT-.22*abs(w));
  float settle=outAt(.07,.59,h.pos.y)*smoothstep(.21,.72,uT-uHit);
  float breakup=settle*smoothstep(.22,.62,grit(flow*1.71).z);
  float film=fall-.16-.77*pow(abs(w),3.)-.41*s*s-.33*abs(h.seat.x)-.77*breakup;
  vec4 skin=waterSkin(h,flow,air-.42*settle,film);
  skin.a*=1.-settle*.61;
  float shaft=grit(flow*vec3(3.21,.38,1.51)).z;
  float stretch=grit(flow*vec3(6.11,.48,1.51)).x;
  float charge=.14+.26*bell(1.47*w)+.17*contact;
  float lip=bell(10.47*(s-.84+.092*(shaft-.5)));
  float bands=bell(8.13*(stretch-.57+.14*shaft));
  skin.rgb=mix(skin.rgb,skin.rgb*uBody*.74,.28*bands*(1.-lip));
  skin.rgb+=uGlow*.34*lip*(.23+.72*shaft);
  skin.rgb+=uBody*charge*(shaft+.24)+uGlow*pow(shaft,5.)*stretch*.24;
  return skin;
}
`

// A narrow wash runs out under the moving heel, then folds into its base.
export const foot=wave+`
vec3 surface(vec2 uv){
  float w=uv.x*2.-1.,s=uv.y*2.-1.;
  vec3 root=curl(.0,w,uT);
  float ridge=bell(2.6*s);
  float froth=lattice(vec3(11.*w,s*3.-uT*1.17,brush_pattern));
  float reach=.36+.23*heightAt(uT)+.41*froth;
  root.x+=brush_direction*s*reach;
  root.z+=.14*s*brush_path;
  root.y=.048+ridge*(.13+.25*froth);
  return root;
}
`
export const foamFoot=`
vec4 paint(Hit h){
  float w=h.uv.x*2.-1.,s=h.uv.y*2.-1.;
  float age=live(.99,1.49,uHit+.32,4.52,uT);
  float film=age-.21-.68*abs(s)-.47*w*w;
  vec3 flow=vec3(9.*w,s*4.-uT*2.41,h.pos.y*5.12);
  return waterSkin(h,flow,.58+.17*abs(s),film);
}
`

// A rolled body at the lip keeps the advancing edge thick until the
// middle breaks. Its shoulders last longer and shear into the fingers.
export const crestBody=wave+`
vec3 surface(vec2 uv){
  float w=uv.x*2.-1.,a=uv.y*turn;
  float lump=lattice(vec3(5.3*w,brush_pattern,uT*1.41));
  float s=(.89+.11*lump)*smoothstep(.72,1.94,uT);
  vec3 p=curl(s,w,uT);
  vec3 tangent=normalize(p-curl(max(.0,s-.031),w,uT)+vec3(.00001,.0,.0));
  vec3 width=curl(s,w+.024,uT)-p;
  vec3 normal=normalize(cross(tangent,width)+vec3(.0,.00001,.0));
  float n=lattice(vec3(8.1*w,cos(a)*1.71,sin(a)*1.71)+uT*1.72);
  float reach=live(.91,1.86,uHit-.13,3.08,uT-.29*abs(w));
  float weight=(.071+.18*n)*reach*(1.-.72*w*w);
  p+=normal*weight*cos(a)+tangent*weight*sin(a);
  p.y+=.1*reach*(n-.5);
  return p;
}
`
export const breakingLip=`
vec4 paint(Hit h){
  float a=turn*h.uv.y,w=h.uv.x*2.-1.;
  float t=uT-.29*abs(w);
  float activeLip=live(1.09,1.76,uHit-.12,3.07,t);
  vec3 flow=vec3(w*13.,sin(a)*2.34,cos(a)*2.34)-vec3(.0,t*3.,t*1.17);
  float film=activeLip-.51-.51*w*w-.28*grit(flow).z;
  vec4 skin=waterSkin(h,flow,.64+.19*keyed(h.normal),film);
  skin.rgb+=uBody*.33*bell((t-2.57)*4.2);
  skin.a*=.88;
  return skin;
}
`

export const fingers=wave+`
vec3 surface(vec2 uv){
  float s=uv.y,t=uT-seat.z,raise=smoothstep(.91,2.01,t);
  float w=seat.x+(uv.x-.5)*seat.y*(1.-s*.62);
  float head=raise*(.79+.21*trait.z);
  float through=head*(.29+.71*s);
  vec3 p=curl(through,w,t);
  float away=pickUp(t-1.73,.95)*s*s;
  vec3 fan=vec3(trait.x*1.06*brush_direction,.41+1.24*trait.y,trait.w*1.29);
  p+=fan*away;
  p.x-=brush_direction*.18*(1.-s);
  p.y+=.14*sin(s*11.+seat.w);
  p.y-=4.2*pow(max(0.,t-uHit-.31),2.)*s;
  return p;
}
`
export const foam=`
vec4 paint(Hit h){
  float s=h.uv.y,v=h.uv.x;
  float film=live(1.02,1.82,uHit+.24,3.98,uT-h.seat.z)-.26-.69*abs(2.*v-1.)-.69*bell(s*3.);
  vec3 flow=vec3(v*2.,s*7.-uT*5.96,h.trait.z*19.);
  return waterSkin(h,flow,.38+.39*s,film);
}
`

// Breakup is tied to the collapsing portion of the wall. A piece still
// airborne cannot make a second splash at the floor.
export const breakup=`
  float born=uHit+.34+.77*seat.x;
  float age=t-born;
  if(age<.0||age>.89)return vec4(0.);
  float w=2.*seat.z-1.,s=.16+.72*seat.w;
  vec3 from=curl(s,w,born);
  if(from.y>.41)return vec4(0.);
  float speed=1.46+2.21*trait.z;
  vec3 drift=vec3(brush_direction*(.54+trait.x),.38+.66*trait.y,w*.91+.36*(trait.w-.5));
  vec3 p=from+drift*speed*pickUp(age,1.64)/1.64;
  p.y-=5.53*age*age;
  float fade=live(.0,.046,.16,.74,age)*smoothstep(.0,.13,p.y);
  return vec4(p,(.012+.036*pow(trait.w,2.))*fade);
`
