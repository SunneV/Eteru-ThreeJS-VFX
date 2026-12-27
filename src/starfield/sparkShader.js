// All dimensions are local to the hit, in world units. The long axis is
// the projected derivative of the actual path, never a camera-facing fan.
export const vertex=`
attribute vec4 start;
attribute vec4 radiusA;
attribute vec4 radiusB;
attribute vec4 drift;
attribute vec4 pigment;
uniform float time;
uniform vec2 viewport;
varying vec3 lane;
varying vec4 light;
void main(){
  float age=time-start.w;
  float life=radiusA.w;
  if(age<0.||age>=life){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float fraction=age/life;
  vec3 p=start.xyz+drift.xyz*age;
  vec3 velocity=drift.xyz;
  if(radiusB.w<0.){
    float duration=max(.001,drift.w);
    p+=radiusA.xyz*min(1.,age/duration);
    velocity+=radiusA.xyz/duration;
  }else if(radiusB.w>0.){
    // Surface charge follows an elliptic section until the field lets
    // go. After the break the tangent and hull velocity are conserved.
    float bound=min(age,drift.w);
    float decay=exp(-1.3*bound);
    float turn=radiusB.w*(1.-decay)/1.3;
    vec2 arc=vec2(cos(turn),sin(turn));
    vec3 surface=radiusA.xyz*arc.x+radiusB.xyz*arc.y;
    vec3 speed=(radiusB.xyz*arc.x-radiusA.xyz*arc.y)*radiusB.w*decay;
    if(age>bound)speed+=surface*.83;
    p+=surface+(age-bound)*speed;
    velocity+=speed;
  }else{
    // The short pressure impulse decays, leaving the hot metal in
    // ballistic motion. Fragments don't fall towards a screen edge.
    float decay=exp(-4.2*age);
    p+=radiusA.xyz*age+radiusB.xyz*((1.-decay)/4.2);
    velocity+=radiusA.xyz+radiusB.xyz*decay;
  }
  vec4 eye=viewMatrix*vec4(p,1.);
  vec4 clip=projectionMatrix*eye;
  if(clip.w<.25){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  vec4 delta=projectionMatrix*vec4(mat3(viewMatrix)*velocity,0.);
  vec2 slope=(delta.xy-clip.xy*delta.w/clip.w)*viewport/clip.w;
  float speed=length(slope);
  vec2 axis=speed>.001?slope/speed:vec2(1.,0.);
  float heat=1.-fraction;
  float width=clamp(pigment.a*viewport.y/clip.w,1.08,4.6);
  float tail=min(min(age,.038)*speed*(.67+.33*heat),min(viewport.y*.086,width*32.));
  float span=2.4*width;
  float along=mix(-tail-span,span,position.x);
  float side=position.y*span;
  clip.xy+=(along*axis+side*vec2(-axis.y,axis.x))*clip.w/viewport;
  gl_Position=clip;
  lane=vec3(along,side,tail)/width;
  float blink=.86+.14*cos(pigment.a*5688.+age*23.);
  vec3 hot=mix(pigment.rgb,vec3(1.,.98,.93),.45*heat*heat);
  light=vec4(hot,blink*(1.-smoothstep(.24,1.,fraction))*smoothstep(.23,1.78,clip.w));
}`

export const fragment=`
varying vec3 lane;
varying vec4 light;
void main(){
  float x=max(0.,lane.x)+min(0.,lane.x)/(lane.z+1.);
  float d=x*x+lane.y*lane.y;
  float core=exp(-3.9*d);
  float glow=exp(-.71*d);
  float flare=core+.25*glow;
  gl_FragColor=vec4(light.rgb+core*.31,light.a*flare);
}`
