// Shader tools shared by the authored forms. They hold maths and light, never
// a look: colour, drawing and motion belong to the form.
export const noise3=`
float cellular(vec3 p){
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
vec3 cellular3(vec3 p){
  p=fract(p*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yxz+33.33);
  return fract((p.xxy+p.yxx)*p.zyx);
}
float lattice(vec3 p){
  vec3 i=floor(p),f=p-i;
  f=f*f*(3.-2.*f);
  vec2 e=vec2(0.,1.);
  return mix(
    mix(mix(cellular(i),cellular(i+e.yxx),f.x),mix(cellular(i+e.xyx),cellular(i+e.yyx),f.x),f.y),
    mix(mix(cellular(i+e.xxy),cellular(i+e.yxy),f.x),mix(cellular(i+e.xyy),cellular(i+e.yyy),f.x),f.y),f.z);
}
// Octaves fall with the level of detail, the mean stays at one half.
float strata(vec3 p){
  float sum=0.,weight=.5,total=0.;
  for(int i=0;i<OCTAVES;i++){
    sum+=weight*lattice(p);
    total+=weight;
    p=p.yzx*2.07+17.3;
    weight*=.5;
  }
  return sum/total;
}
// Distance to the nearest and second nearest cell point: cracks and plates.
vec2 plates(vec3 p){
  vec3 i=floor(p),f=p-i;
  vec2 best=vec2(8.);
  for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){
    vec3 g=vec3(float(x),float(y),float(z));
    vec3 d=g+cellular3(i+g)-f;
    float s=dot(d,d);
    if(s<best.x)best=vec2(s,best.x);
    else if(s<best.y)best.y=s;
  }
  return sqrt(best);
}
`
// Smooth wandering for paths. Whole multiples of `turn` keep a loop closed,
// a one-shot may pass any clock.
export const wander=`
vec3 wander(float turn,float id){
  vec3 a=vec3(id*1.71,id*2.93+1.7,id*4.17+4.1);
  float w=6.28318530718*turn;
  return .56*sin(vec3(w,w,-w)+a*6.1)+.29*sin(vec3(2.*w,-3.*w,2.*w)+a.yzx*7.7)+.15*sin(vec3(-5.*w,4.*w,3.*w)+a.zxy*9.3);
}
mat2 spun(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
`
export const lighting=`
const vec3 KEY=vec3(-.459,.788,.410);
float keyed(vec3 n){return smoothstep(-.3,1.,dot(n,KEY));}
float gloss(vec3 n,vec3 v,float power){return pow(max(0.,dot(n,normalize(KEY+v))),power);}
float fresnel(vec3 n,vec3 v,float power){return pow(1.-clamp(dot(n,v),0.,1.),power);}
// Anti-aliased line of a half width around zero distance.
float ink(float d,float width){
  float a=max(fwidth(d),.0004);
  return 1.-smoothstep(max(0.,width-a),width+a,abs(d));
}
float banded(float x,float bands){return bands>0.?mix(x,floor(x*4.+.5)*.25,bands):x;}
`
// A written sign in the square -1..1: two strokes, a bow and a hook that `id`
// picks. Returns the distance to the pen, draw it with `ink`.
export const glyphs=`
float strokeAt(vec2 q,vec2 a,vec2 b){vec2 d=b-a;return length(q-a-d*clamp(dot(q-a,d)/dot(d,d),0.,1.));}
float glyph(vec2 q,float id){
  float a=cellular(vec3(id,3.1,1.)),b=cellular(vec3(id,7.7,2.)),c=cellular(vec3(id,1.3,5.)),e=cellular(vec3(id,9.1,8.));
  float x=.5*(a-.5);
  float d=strokeAt(q,vec2(x,-.72),vec2(x+.3*(b-.5),.72));
  float side=a>.5?1.:-1.;
  d=min(d,strokeAt(q,vec2(x,.62-.5*b),vec2(x+side*.55,.72*(c-.35))));
  if(c>.35)d=min(d,strokeAt(q,vec2(x+side*.55,.72*(c-.35)),vec2(x+side*.12,-.6*e)));
  vec2 o=q-vec2(x-side*.3,-.3+.7*e);
  if(e>.3)d=min(d,max(abs(length(o)-.26),side*(o.x)-.2*b));
  if(b>.62)d=min(d,strokeAt(q,vec2(-.42,-.72+.3*c),vec2(.42,-.72+.2*a)));
  return d;
}
`
// A single feather in the square -1..1, quill at the bottom: cover, place
// from quill to tip, light of the barbs. The cover is zero outside.
export const featherShape=`
vec3 featherShape(vec2 f){
  float v=(f.y+1.)*.5,x=f.x-.22*f.y*f.y;
  if(v<0.||v>1.)return vec3(0.);
  float wide=.6*pow(max(0.,sin(3.1416*pow(v,.72))),.75),barb=.5+.5*sin((f.y-abs(x)*.9)*38.);
  float cover=smoothstep(wide,wide-.16,abs(x))*(.6+.4*barb),quill=smoothstep(.05,.02,abs(x))*step(v,.9);
  return vec3(max(cover,quill),v,.55*barb+.6*quill);
}
`
// Noise that streams along `run` and still closes a loop: two layers take
// turns while the other one jumps back. `turns` is whole over the loop.
export const streamed=`
float streamed(vec3 q,vec3 run,float turns){
  float a=fract(turns),b=fract(turns+.5),w=abs(2.*a-1.);
  float n=mix(strata(q-run*(a-.5)),strata(q-run*(b-.5)+17.3),w);
  return .5+(n-.5)/sqrt(w*w+(1.-w)*(1.-w));
}
`
