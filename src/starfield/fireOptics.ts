import * as T from 'three'
import {compileShaderPair} from '../core/material.js'
import {common} from '../packs/space/light.js'
import {headPixel} from '../packs/space/payload.js'

// The shipyard preview has no playback envelope. Only a pooled live round
// supplies the matching uniform and needs a fade for an unconfirmed miss.
export function skin(mesh,vertex,fragment){
  const material=mesh.material
  const shader=compileShaderPair({vertex:common+vertex,fragment:common+fragment,
    chunks:['sat','ridge','sq','tau','polar','rot','hash21_a','n2'],envelope:!!material.uniforms.uPlayEnvelope})
  material.vertexShader=shader.vertexShader
  material.fragmentShader=shader.fragmentShader
  material.userData.fxShaderKey=shader.key
}

// Reuse the second quad of each payload for the actual muzzle kick. The
// width follows the physical rack and the length foreshortens toward the eye.
const muzzle=`
  uniform float bore;
  uniform vec3 mouth;
  void main(){
    if(lane.x<count){
      projectileHead();
      return;
    }
    float slot=lane.x-count;
    float t=age+travel-slot*delay;
    float life=mix(.098,.165,bore);
    float kick=step(0.,t)*(1.-smoothstep(.012,life,t));
    float size=missile()?.77:isBeam()?.86:shape==RAIL?1.06+.23*bore:.86;
    vec3 origin=count>1.?releases[int(slot)]:mouth;
    vec3 mark=contact;
    #ifdef ROCK_PATH
      if(routed)mark=firstPath.xyz;
    #endif
    vec3 aim=normalize((modelViewMatrix*vec4(mark-origin,0.)).xyz+vec3(.00001));
    vec2 axis=normalize(aim.xy+vec2(.0001));
    float recoil=.68+.37*kick+.16*bore;
    vec2 uv=vec2(1.33*position.x-.33,position.y);
    float extent=.69+length(aim.xy)*(shape==RAIL?1.96:1.04);
    vec2 cone=axis*uv.x*extent+vec2(-axis.y,axis.x)*uv.y;
    vec4 eye=modelViewMatrix*vec4(origin,1.);
    eye.xy+=cone*pixelScale()*size*recoil*step(.0001,kick);
    gl_Position=projectionMatrix*eye;
    uv0=uv;
    data=vec3(kick,1.,bore);
  }
`
const discharge=`
  ${headPixel.replace('void main()', 'void shadePayload()')}
  void shadeMuzzle(){
    float x=uv0.x,y=abs(uv0.y),power=data.z;
    float hot=length(vec2(1.8*x,y));
    float face=1.-smoothstep(.48,1.,x);
    float bore=exp(-19.*y-5.*abs(x));
    float slit=exp(-78.*y-2.9*abs(x));
    float star=exp(-79.*abs(x)-3.4*y);
    float wing=exp(-31.*abs(y-.58*x)-5.9*abs(x));
    float shock=exp(-48.*abs(hot-.29))*power;
    float mask=(1.-smoothstep(.42,.99,length(vec2(x,y))))*smoothstep(-.33,-.05,x)*face;
    vec3 light=pearl*(2.5*bore+1.85*slit+.86*star)
      +hue*(.86*exp(-5.*hot)+wing+.72*star+.37*shock);
    gl_FragColor=vec4(light,data.x*mask*strength*1.6);
  }
  void main(){
    if(data.y>.5)shadeMuzzle();
    else if(shape==9||shape==10){
      float d=length(uv0);
      float pulse=.9+.1*sin(seconds*62.+seed);
      float core=exp(-92.*d*d);
      float halo=exp(-5.3*d);
      float ring=exp(-53.*abs(d-.19));
      vec3 engine=pearl*(core*1.94+.28*ring)+hue*(.58*halo+.46*ring)*pulse;
      gl_FragColor=vec4(engine,data.x*(.36+.84*data.z)*strength*(1.-smoothstep(.53,1.,d)));
    }else{
      shadePayload();
      if(shape==13)gl_FragColor.a*=.16;
    }
  }
`

export function fitMuzzle(mesh,vertex){
  const u=mesh.material.uniforms
  u.bore={value:0}
  u.mouth={value:new T.Vector3().copy(u.launch.value)}
  skin(mesh,'\n#define main projectileHead\n'+vertex+'\n#undef main\n'+muzzle,discharge)
}

export function massGauge(size){
  return T.MathUtils.smoothstep(size,.88,1.58)
}
