import {instancedPlane} from '../../core/geometry/index.js'

// Two braided threads rise from the same seal as the stem. Their leading
// ends touch above the blossom before the first ray falls on the vault.
export function threads(detail){
  const filaments=[]
  for(const side of [-1,1])for(let i=0;i<8;i++)filaments.push(side,i,i<4?0:1,Math.cos(i*13.8))
  return instancedPlane({segX:1,segY:Math.round(92*detail),count:filaments.length/4,
    attributes:{filament:[filaments,4]}})
}

const threadVertex=`
attribute vec4 filament;
varying vec3 ribbon;
vec3 trace(float t){
  float side=filament.x,i=filament.y;
  float a=t*TAU*(.86+.25*side)+clock*1.73+i*1.88+salt;
  if(filament.z<.5){
    float wide=2.69*smoothstep(0.,.164,phase-.008*i);
    float d=wide*cos(t*PI*.5);
    float h=.145+4.57*sin(t*PI*.5);
    float wave=(.084+.071*i)*sin(a*1.56)*sin(PI*t);
    return vec3(side*(d+wave),h+.06*i,.36*d+.13*cos(a*3.));
  }
  float k=1.-t;
  float curl=(.52+.47*filament.w)*sin(t*PI);
  float height=.24+1.53*smoothstep(.04,.44,phase);
  float d=k*(.28+curl)*smoothstep(.0,.11,phase);
  return vec3(side*d*cos(a)+t*.11*sin(clock*2.08),.139+t*height,.48*t+d*sin(a));
}
void main(){
  float i=filament.y;
  float tip=filament.z<.5?smoothstep(.018,.285,phase-.013*i):smoothstep(.01,.18,phase);
  float u=uv.y*tip;
  vec3 p=trace(u);
  vec4 view=modelViewMatrix*vec4(p,1.);
  vec3 axis=mat3(modelViewMatrix)*(trace(min(u+.002,1.))-trace(max(u-.002,0.)));
  vec3 across=cross(view.xyz,axis);
  float s=uv.x*2.-1.;
  float size=(i==.0||i==4.?.118:.061);
  view.xyz+=across/max(.00001,length(across))*s*size;
  float hold=filament.z<.5?(1.-.84*smoothstep(.24,.43,phase)):1.;
  float fade=(1.-smoothstep(.734,.921,phase))*hold;
  ribbon=vec3(s,uv.y,fade*(.76+.24*sin(u*29.-clock*4.+i*1.47)));
  gl_Position=projectionMatrix*view;
}`
const threadFragment=`
varying vec3 ribbon;
void main(){
  float d=abs(ribbon.x),u=ribbon.y;
  float head=exp(-186.*(1.-u));
  float core=exp(-d*16.)+.27*exp(-d*4.8);
  vec3 color=mid*(.57*core+.13*exp(-d*2.2))+hi*(.17*core+.68*head);
  gl_FragColor=vec4(strength*color*ribbon.z,1.);
}`
export const threadInk={vertex:threadVertex,fragment:threadFragment}

export function sparks(detail,density,random){
  const seed=[],family=[]
  function scatter(kind,n){
    const count=Math.ceil(n*detail*density)
    for(let i=0;i<count;i++){
      seed.push(random(),random(),random(),random())
      family.push(kind,i%3)
    }
  }
  scatter(0,218)
  scatter(1,104)
  scatter(2,181)
  scatter(3,152)
  for(let i=0;i<3;i++){
    seed.push(0,0,0,0)
    family.push(4,i)
  }
  seed.push(0,0,0,0)
  family.push(5,0)
  return instancedPlane({count:family.length/2,attributes:{seed:[seed,4],family:[family,2]}})
}

const sparkVertex=`
attribute vec4 seed;
attribute vec2 family;
varying vec2 tile;
varying vec3 lamp;
void main(){
  float a=seed.x*TAU;
  vec2 outwards=vec2(cos(a),sin(a));
  vec3 p=vec3(0.);
  float brightness=1.,radius=.026+.094*pow(seed.w,4.),kind=family.x;
  vec2 stretch=vec2(1.);
  if(kind==.0){
    float t=clamp((phase-.419*seed.y)/(.33+.39*seed.z),0.,1.);
    float d=(.38+2.52*seed.w)*(1.-.83*t);
    float theta=a+2.17*t+sin(t*PI)*.36;
    p=vec3(cos(theta)*d,.17+(2.2+seed.x*2.6)*t,sin(theta)*d);
    brightness=sin(PI*t);
    stretch=vec2(1.,1.+3.*seed.z);
  }else if(kind<3.){
    vec4 strike=rain[int(family.y)];
    float dt=phase-strike.w;
    float offset=.063*sq(seed.y);
    vec3 impact=strike.xyz+vec3(outwards.x,0.,outwards.y)*.71*seed.z;
    impact.y=height*sqrt(max(.0,1.-dot(impact.xz,impact.xz)/sq(width)))+.14;
    if(kind==1.){
      float t=clamp((dt-offset+.139)/.139,0.,1.);
      p=impact+vec3(.86+seed.x,3.8,seed.z)*(1.-t);
      brightness=sin(t*2.78)*smoothstep(.0,.12,1.-t);
      stretch=vec2(.52,3.+4.34*seed.y);
    }else{
      float t=clamp((dt-offset)/(.155+.108*seed.w),0.,1.);
      float h=.66+1.78*seed.x;
      p=impact+vec3(outwards.x*(1.9+seed.w*1.36),h,outwards.y*2.27)*t;
      p.y-=t*t*3.19;
      brightness=1.27*smoothstep(.0,.071,t)*(1.-t*t);
      stretch=vec2(.76,1.56);
    }
  }else if(kind==3.){
    float t=clamp((phase-.17-.52*seed.w)/.33,0.,1.);
    float side=seed.x<.5?-1.:1.;
    p=vec3(side*(.48+4.53*t),1.85+1.83*sin(PI*t)+t*(seed.y*3.63-2.24),seed.z*1.87-.7);
    brightness=sin(t*PI)*smoothstep(.0,.27,phase);
    stretch=vec2(1.7,.86);
  }else if(kind==4.){
    vec4 strike=rain[int(family.y)];
    p=strike.xyz+vec3(0.,.057,.05);
    brightness=exp(-sq((phase-strike.w-.004)*43.));
    radius=1.11;
    stretch=vec2(1.45,.76);
  }else{
    p=vec3(0.,.47+smoothstep(.05,.46,phase)*2.21,.86);
    brightness=.29*smoothstep(.01,.17,phase)*(1.-smoothstep(.74,.97,phase));
    radius=1.46;
  }
  if(brightness<.004){gl_Position=vec4(2.,2.,2.,1.);tile=vec2(0.);lamp=vec3(0.);return;}
  if(kind==.0||kind==3.)p.xz+=wind*.041;
  vec4 view=modelViewMatrix*vec4(p,1.);
  vec2 delta=position.xy*stretch*radius;
  view.xy+=turn(kind==1.?-.28:kind==3.?a:.0)*delta*length(modelViewMatrix[0].xyz);
  tile=position.xy;
  lamp=vec3(brightness,kind,seed.y);
  gl_Position=projectionMatrix*view;
}`
const sparkFragment=`
varying vec2 tile;
varying vec3 lamp;
void main(){
  float d=length(tile);
  if(d>1.)discard;
  float core=exp(-18.*d*d);
  float haze=exp(-5.*d*d);
  float spike=exp(-min(abs(tile.x),abs(tile.y))*63.)*exp(-d*3.6);
  vec3 color=mix(mid,hi,lamp.z*.68)*(1.57*core+.22*haze+.96*spike);
  if(lamp.y==4.)color=mid*(.76*haze+1.41*core)+hi*1.62*spike;
  if(lamp.y==5.)color=mid*(haze+1.73*core+.38*spike);
  gl_FragColor=vec4(color*strength*lamp.x,1.);
}`
export const sparkInk={vertex:sparkVertex,fragment:sparkFragment}
