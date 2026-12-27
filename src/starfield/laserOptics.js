import {compileShaderPair} from '../core/material.js'
import {common} from '../packs/space/light.js'
import {pathCode,wakeVertex} from '../packs/space/trajectory.js'

// Keep the catalog trajectory, moving emitters and exact contact times.
// A camera looking down the barrels needs a narrower pair and a short,
// directional flash to separate the two leading edges from the wake.
const optics=pathCode+`
  varying vec2 uv0;
  varying vec2 data;
  void main(){
    float base=step(.5,lane.x);
    vec3 p=base>.5?releases[0]:spine(age,0.,0.);
    float ageAt=age+travel;
    float on=step(.0,ageAt)*(1.-smoothstep(.19,.62,age));
    float onset=exp(-15.*max(0.,ageAt));
    float hit=step(0.,age)*exp(-10.*max(0.,age));
    float kick=mix(hit,onset,base);
    float size=mix(.81,1.08,base)*(.84+.9*kick);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    uv0=vec2(2.*position.x-1.,position.y);
    eye.xy+=uv0*vec2(2.28,1.)*size*pixelScale();
    data=vec2((.45+1.6*kick)*on,base);
    gl_Position=projectionMatrix*eye;
  }`
const flare=`
  varying vec2 uv0;
  varying vec2 data;
  void main(){
    vec2 p=uv0*vec2(2.28,1.);
    float r=length(p);
    float slit=exp(-abs(p.y)*93.-abs(p.x)*2.1);
    float haze=exp(-7.3*r),spark=exp(-320.*r*r);
    float glint=exp(-91.*abs(p.x+.21*p.y)-16.*abs(p.y));
    float angle=atan(p.y,p.x+.00001);
    float lens=.24*exp(-abs(r-.21)*44.)*(.54+.46*sin(angle*5.+seconds*12.));
    vec3 color=hue*(haze*.91+slit*.62+lens*data.y)+pearl*(spark*1.52+glint*.49+.21*slit);
    gl_FragColor=vec4(color,data.x*strength*(1.-smoothstep(.68,1.,length(uv0))));
  }`
const filament=`
  varying vec4 beam;
  varying vec3 data;
  uniform float travel;
  void main(){
    float u=beam.x,r=abs(beam.y);
    float filament=exp(-r*r*132.);
    float glow=exp(-5.4*r);
    float pulse=fract(.11+u*.88-(age+travel)*2.32);
    float charge=exp(-57.*sq(pulse-.42));
    float wave=.7+.21*data.x+.33*charge;
    vec3 color=pearl*filament*1.55+hue*(1.09*glow+.17*exp(-2.6*r));
    if(data.z>.5)color=(hue+pearl*.23)*exp(-r*r*6.7)*.8;
    gl_FragColor=vec4(color,beam.z*wave*strength*(1.-smoothstep(.68,1.,r)));
  }`

function skin(mesh,vertex,fragment){
  const material=mesh.material
  const shader=compileShaderPair({vertex:common+vertex,fragment:common+fragment,
    chunks:['sat','ridge','sq','tau','polar','rot','hash21_a','n2'],envelope:true})
  material.vertexShader=shader.vertexShader
  material.fragmentShader=shader.fragmentShader
  material.userData.fxShaderKey=shader.key
}

export function laserOptics(group,twin){
  const tip=group.getObjectByName('Muzzle and payload')
  const core=group.getObjectByName('Ionised wake')
  const u=tip.material.uniforms
  u.weight.value*=twin?1.32:1.55
  if(twin)u.spread.value*=.29
  u.turbulence.value*=.43
  skin(tip,optics,flare)
  skin(core,wakeVertex,filament)
}
