import {pathCode} from './trajectory.js'
import {strips} from './light.js'

// A pair of bowed faces meets at the cutting edge. Trace the past pose of
// each tip separately so its strand stays attached during a bank or a seek.
const motion=pathCode+`
  float beat(float t){return .5+.5*cos(t*12.+phaseShift);}
  vec3 bladeAt(float t,float clock,float span,float bevel,float face){
    vec3 n=directionAt(t,0.);
    vec3 z=normalize(cross(n,up));
    vec3 y=cross(z,n);
    float roll=.79*sin(clock*5.7+phaseShift)+.26*cos(clock*10.4+seed);
    vec3 wing=y*cos(roll)+z*sin(roll);
    vec3 depth=cross(n,wing);
    float pulse=beat(clock),edge=abs(span);
    float angle=span*(1.09+.23*pulse);
    float radius=1.16+.23*pulse;
    float width=(.23+.14*pulse)*(1.-edge*edge);
    float arch=sin(3.14159265*bevel)*face*width*.43;
    float curl=.22*sin(4.4*span+clock*5.)*edge;
    vec3 shape=wing*sin(angle)*radius+depth*(arch+curl);
    shape+=n*((cos(angle)-1.)*radius-.41*edge*edge-width*bevel);
    return spine(t,0.,0.)+unitSize*shape;
  }
`

const faceVertex=motion+`
  varying vec4 blade;
  void main(){
    float span=position.x*2.-1.,bevel=(floor(lane.x*.5)+position.y*.5+.5)/3.;
    float sideSign=mod(lane.x,2.)<.5?1.:-1.;
    vec3 p=bladeAt(age,seconds,span,bevel,sideSign);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    float live=smoothstep(-.075,.055,age+travel)*residual(age);
    blade=vec4(span,bevel,live,sideSign);
  }
`
const facePixel=`
  varying vec4 blade;
  void main(){
    float span=abs(blade.x),u=blade.y;
    float pulse=.5+.5*cos(seconds*12.+seed*.09);
    float streak=ridge(fract(.94*span-seconds*2.+.13*u)-.48,10.);
    float edge=ridge(u,9.)+ridge(1.-u,22.)*.64;
    float facets=pow(abs(sin(26.*span+4.*u+seconds*4.)),8.);
    float inset=ridge(u-.67,28.)*(.54+.46*sin(seconds*14.+span*24.));
    float light=.14+.25*facets+.56*streak+1.6*edge+inset;
    vec3 dye=mix(ink,hue,.53+.4*facets);
    dye=mix(dye,pearl,sat(.73*edge+.7*streak+.36*inset));
    gl_FragColor=vec4(dye,strength*blade.z*light*(.54+.32*pulse));
  }
`
const trailVertex=motion+`
  varying vec3 wake;
  vec3 history(float delay,float signY){
    float t=max(-travel,age-delay);
    vec3 p=bladeAt(t,seconds-delay,signY,.15,0.);
    vec2 scatter=polar(lane.z*TAU+delay*9.);
    return p+curve(scatter)*unitSize*delay*.72*lane.w;
  }
  void main(){
    float signY=mod(lane.x,2.)<.5?-1.:1.;
    float u=position.x,edge=position.y;
    float lag=(1.-u)*(.27+.18*lane.w);
    vec3 p=history(lag,signY);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    float pulse=.41+.59*beat(seconds-lag);
    float width=(.015+.043*lane.z)*(.25+.75*u)*pulse;
    eye.xy+=normalTo(p-history(lag+.009,signY))*edge*width*pixelScale();
    gl_Position=projectionMatrix*eye;
    float live=smoothstep(-.045,.04,age+travel-lag)*residual(age-lag);
    wake=vec3(u,edge,live*pulse);
  }
`
const trailPixel=`
  varying vec3 wake;
  void main(){
    float light=wake.z*ridge(wake.y,4.)*smoothstep(.0,.97,wake.x);
    gl_FragColor=vec4(mix(hue,pearl,wake.x*.6),light*strength);
  }
`

const tipVertex=motion+`
  varying vec2 uv0;
  varying float pulse;
  void main(){
    float tip=lane.x==0.?-1.:1.;
    vec3 p=bladeAt(age,seconds,tip,.15,0.);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    uv0=vec2(2.*position.x-1.,position.y);
    pulse=smoothstep(-.075,.055,age+travel)*residual(age)*(.49+.51*beat(seconds));
    eye.xy+=uv0*(.26+.18*pulse)*pixelScale();
    gl_Position=projectionMatrix*eye;
  }
`
const tipPixel=`
  varying vec2 uv0;
  varying float pulse;
  void main(){
    float d=length(uv0);
    float rays=ridge(abs(uv0.y),35.)+ridge(abs(uv0.x),24.);
    float f=(ridge(d,4.7)*1.6+rays*ridge(d,4.))*(1.-smoothstep(.75,1.,d));
    gl_FragColor=vec4(mix(hue,pearl,sat(f*.95)),f*pulse*strength);
  }
`

export function crescent(effect,simple){
  const {add,seed}=effect
  const blade=add('Crescent cutting edge',strips(6,simple?24:48,seed+43),faceVertex,facePixel,11)
  const tips=add('Wingtip sparks',strips(2,1,seed+47),tipVertex,tipPixel,12)
  const tails=add('Wingtip filaments',strips(simple?4:10,simple?16:32,seed+45),trailVertex,trailPixel,10)
  return (age,flight)=>{
    tails.visible=age+flight>=-.05&&age<.59
    tips.visible=blade.visible=age+flight>=-.075&&age<.13
  }
}
