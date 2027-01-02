import {form,ink,finish} from './light.js'
const link=`
varying vec4 strand;
varying float strength;
`
export const threadVertex=link+form+`
attribute vec4 info;
vec3 flight(float trail){
  float kind=info.x,turn=info.y,age=info.z;
  if(kind==0.){
    float lead=max(0.,p-trail*.105);
    float v=smoothstep(.15,.37,lead);
    float u=.33+lead*(5.6+.34*turn)+turn*.5;
    return body(u,sat(v),0.)+vec3(0.,.079,.001);
  }
  if(kind==1.){
    float phi=TAU*trail+age+zt*.77;
    vec2 d=wheel(phi);
    if(hand==1.){
      // Two precessing elliptical paths anchored over the levitating sphere.
      float tilt=turn*.88+.18*sin(zt);
      vec3 q=vec3(d.x*3.93,d.y*3.52*sin(tilt),d.y*3.52*cos(tilt));
      float a=zt*.32;
      vec2 w=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;
      return vec3(w.x,2.98+q.y,w.y);
    }
    if(hand==5.)return vec3(3.12*d.x,2.93+2.86*d.y,turn*.62*sin(phi+zt));
    float positionY=mix(.1,5.3,trail);
    float radius=3.37-.49*trail;
    return vec3(radius*d.x,positionY,radius*d.y);
  }
  float k=kind==2.?phaseA:phaseB;
  vec3 target=kind==2.?hitA:hitB;
  vec3 course=normalize(kind==2.?vec3(-2.87,4.52,3.54):vec3(5.,3.72,4.48));
  if(hand==5.&&kind==3.&&k>=0.)course=vec3(-.72,.44,.55);
  float seconds=(hand==5.&&kind==3.&&k>0.?k:-k);
  return target+course*(max(0.,seconds)*24.+trail*3.);
}
void main(){
  float t=uv.x,k=info.x;
  vec3 at=flight(t);
  vec3 tangent=flight(t+.001)-at;
  vec3 axis=mat3(modelViewMatrix)*tangent;
  vec2 normal=normalize(vec2(-axis.y,axis.x)+vec2(.0000001));
  float width=.23,fade=1.;
  float area=smoothstep(0.,.038,t);
  if(k==0.){
    float inlet=smoothstep(.001,.043,p-.083*t);
    fade=inlet*(1.-smoothstep(.338,.424,p))*(info.y>0.?.18:1.);
    width=(.033+.21*area)*(1.-t)+.015;
  }else if(k==1.){
    width=.094;
    fade=smoothstep(.12,.314,p)*(1.-smoothstep(.801,.956,p));
    if(hand==2.)fade*=.42*sin(t*PI);
  }else{
    float local=k==2.?phaseA:phaseB;
    float release=hand==5.&&k==3.?.25:.063;
    fade=smoothstep(-.32,-.18,local)*(1.-smoothstep(0.,release,local));
    width=.027+.063*(1.-t);
  }
  vec4 view=modelViewMatrix*vec4(at,1.);
  view.xy+=normal*position.y*2.*width*length(modelMatrix[0].xyz);
  gl_Position=projectionMatrix*view;
  strand=vec4(k,t,position.y*2.,info.z);
  strength=fade;
}`
export const threadFragment=link+ink+`
void main(){
  float kind=strand.x,t=strand.y,d=strand.z;
  float silk=1.-smoothstep(.42,.93,abs(d));
  float core=exp(-4.3*d*d);
  float thread=stroke(abs(d)-.43,.052);
  float eye=exp(-sq((t-.05)*13.));
  vec3 c=lit(.43*eye)*(silk*.76+core*.84+thread*.49+eye*core*2.7);
  float a=strength;
  if(kind==1.){
    float angle=t*TAU+strand.w;
    float bead=fract(18.*t+.5)-.5;
    float knot=exp(-sq(bead*15.));
    float lead=pow(.5+.5*cos(angle-zt*2.47),36.);
    c=lit(.68)*(.23*thread+core*(.41+1.95*knot+1.45*lead));
  }else{
    a*=(1.-t)*(1.-smoothstep(.78,1.,t));
    if(kind>1.)c=lit(.72)*(1.56*core+1.37*eye);
  }
  gl_FragColor=vec4(c*stylePower,a);
`+finish+`}`

