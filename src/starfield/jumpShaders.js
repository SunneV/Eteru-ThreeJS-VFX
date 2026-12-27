import {jumpBeat} from './transit.js'

const shared=`
uniform float time,stream;
uniform vec4 drive,gate;
varying vec2 point,trail,light;
`

// A finite point ahead of the actual bow respects off-axis framing and
// keeps the tunnel registered while the ship rolls into a jump.
export const vertex=shared+`
attribute vec4 lane;
uniform vec3 bow,origin;
uniform float clearance;
void main(){
  vec3 eye=(viewMatrix*vec4(origin,1.)).xyz;
  vec3 axis=mat3(viewMatrix)*bow;
  vec4 target=projectionMatrix*vec4(eye+axis*max(4.,-.84*eye.z),1.);
  vec2 center=clamp(target.xy/max(.01,target.w),vec2(-.45),vec2(.45));
  vec2 screen=vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.);
  vec2 ndc=position.xy;
  light=vec2(-1.);
  trail=vec2(0.);
  if(lane.y>0.){
    float age=fract(lane.x+drive.w*lane.y);
    float radius=.142/(1.026-age);
    float stretch=.054+.35*drive.x+(.36+.34*lane.z)*drive.z+.21*drive.y;
    float span=radius*(1.-(1.-position.y)*min(.93,stretch));
    span*=1.-.56*drive.x;
    float spin=.052*stream+.054*sin(position.x*3.+drive.w);
    float turn=.082*sin(position.x*2.+stream)*drive.z;
    float angle=position.x+spin+turn/(.37+span);
    vec2 ray=vec2(cos(angle),sin(angle));
    float size=max(.004,lane.w*(.25+.81*radius))*(.63+.37*position.y);
    ndc=center+screen*(span*ray+position.z*size*vec2(-ray.y,ray.x));
    float life=smoothstep(.04,.44,age)*(1.-smoothstep(.939,1.,age));
    light=vec2(life*(.41+.76*lane.z),lane.z);
    trail=position.yz;
  }
  point=(ndc-center)/screen;
  // The wall occludes the sky throughout the crossing, never the hull.
  vec4 front=projectionMatrix*vec4(0.,0.,min(-2.,eye.z-clearance),1.);
  gl_Position=vec4(ndc,front.z/front.w,1.);
}`

export const fragment=shared+`
uniform highp sampler3D ether;
uniform sampler2D sheet;
uniform bool eco;
uniform vec3 gas,edge;

float falloff(float x){return 1./(1.+x*x);}
vec3 ribbon(){
  float blur=min(1.,fwidth(trail.y));
  float d=trail.y/(.16+.42*blur);
  float core=falloff(d)/(1.+2.2*blur);
  float aura=.19*falloff(2.6*trail.y);
  float nose=falloff(18.*(trail.x-.89));
  float shape=trail.x*trail.x*(1.-smoothstep(.91,1.,trail.x));
  float power=(.93*shape+.73*nose)*light.x;
  vec3 tone=mix(gas,edge,smoothstep(.66,.95,light.y));
  vec3 color=mix(tone,vec3(.92,.97,1.),.52*nose);
  return color*power*(core+aura);
}

void main(){
  float focus=drive.x,hit=drive.y,flow=drive.z,run=drive.w;
  float aperture=.082+.082*flow+2.7*gate.y*gate.y;
  float radius=length(point);
  if(light.x>=0.){
    float intensity=.64*focus+1.12*flow+.58*hit;
    float clear=smoothstep(aperture*.68,aperture+.09,radius);
    gl_FragColor=vec4(ribbon()*intensity*mix(.19,1.,clear)*gate.w,0.);
    return;
  }

  // The wall is sampled in cylindrical space. Sampling a periodic volume
  // avoids a visible polar seam; a reciprocal depth makes nearby strata
  // sweep past much faster than the distant end of the corridor.
  float depth=1./(.31+radius);
  vec2 unit=point/max(radius,.001);
  vec2 side=vec2(-unit.y,unit.x);
  float bend=.19*depth+.097*sin(1.38*depth+5.1*run)+.15*stream;
  vec2 radial=unit*cos(bend)+side*sin(bend);
  vec4 cloud,threads,sparks;
  if(eco){
    cloud=texture2D(sheet,radial*.142+vec2(.17*depth+.58*run,.24*run-.058*depth));
    threads=texture2D(sheet,radial*.69+.068*cloud.yz+vec2(.24*depth+.92*run,.114*depth+.39*run));
    sparks=threads.wxyz;
  }else{
    cloud=texture(ether,vec3(radial*.142,depth*.158+run*.64));
    threads=texture(ether,vec3(radial*.71+.064*cloud.yz,depth*.24+run*.96));
    sparks=texture(ether,vec3(radial*2.35+.091*threads.yz,depth*.31+1.18*run));
  }
  float shear=.081*(cloud.r-.5)+.038*(threads.z-.5)+.013*(sparks.y-.5);
  float lane=dot(threads.yz,vec2(.46,.3))+.24*sparks.b;
  float grain=smoothstep(.28,.92,lane);
  float strand=smoothstep(.57,.84,.42*threads.x+.58*sparks.x);
  float range=radius*(1.+shear);
  float d=range-aperture;
  float wall=smoothstep(-.012,.077,d);
  float arc=depth*11.+run*38.+4.4*cloud.b+1.58*threads.w;
  float wave=.5+.5*cos(arc);
  float pulse=wave*wave*wave;
  float ridge=pulse*pulse*pulse;
  float rays=(.17+.59*grain+.51*strand)*(.28+.88*cloud.y);
  float filaments=(.12+.32*pulse+.26*ridge)*rays;
  vec3 dye=mix(gas,edge,smoothstep(.35,.91,cloud.z+.29*(threads.r-.5)));
  vec3 wallColor=vec3(.008,.015,.04)+dye*(.058+filaments)+gas*rays*ridge*.17;
  wallColor+=dye*strand*(.038+.14*grain);

  // A contracting wave converges before the pulse. At impact a second
  // wave rushes out past the camera and leaves a thin dispersive edge.
  float compress=range-mix(1.52,.052,smoothstep(.0,${jumpBeat.focus},time));
  float front=range-.054-14.2*max(0.,time-${jumpBeat.impact});
  float flare=falloff(point.y*98.)*falloff(point.x*1.93);
  float burn=falloff(radius*6.4);
  float pressure=falloff(compress*19.)*focus;
  float impact=falloff(front*36.)+.25*falloff(front*7.)+.32*falloff((front+.085)*53.);
  float halo=falloff(d*10.)*(.46+.64*cloud.r+.39*strand);
  float line=falloff(d*96.)+.31*falloff((d-.034)*118.);
  vec3 prism=vec3(falloff((d-.007)*116.),falloff(d*116.),falloff((d+.009)*116.));
  vec3 white=mix(gas,vec3(.93,.98,1.),.72);
  vec3 core=vec3(.006,.011,.029)+gas*(.11+.19*grain)*burn;
  vec3 col=mix(core,wallColor,wall);
  col+=halo*gas*.39+white*(line*.61+flare*.17)+prism*.25;
  col+=white*hit*(impact*.94+burn*.69+flare*.41)+gas*pressure*.52;
  col+=focus*gas*(.21*burn+.24*flare);
  float strength=max(gate.x,.68*focus+.74*hit);
  float uncover=smoothstep(${jumpBeat.open},${jumpBeat.open+.112},time);
  float visibility=gate.z*mix(1.,wall,uncover);
  gl_FragColor=vec4(col*strength*gate.z*mix(1.,smoothstep(-.13,.0,d),uncover),gate.x*visibility);
}`
