import * as T from 'three'
import {fxMaterial} from '../../core/material.js'

// The breached section ignites first. Each real exhaust socket then flashes
// through the failing stern, followed by slower pockets of incandescent gas.
const vertex=`
attribute vec4 origin,release;
uniform float time;
varying vec3 local;
varying vec4 energy;
void main(){
  float age=time-release.w;
  float t=max(0.,age);
  float span=origin.w;
  float cycle=t/(.92+.83*span);
  float pressure=1.-exp(-t*12.);
  float front=1.-exp(-t*2.7);
  float vents=sin(17.*span);
  float lobe=n2(position.xy*2.3+position.z+vents+time);
  float radius=span*pressure*(.85+.61*front)*(.78+.46*lobe);
  vec3 center=origin.xyz+release.xyz*front;
  vec3 p=center+position*radius;
  vec3 viewNormal=normalize(normalMatrix*position);
  local=position;
  energy=vec4(cycle,pressure,vents,abs(viewNormal.z));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragment=`
varying vec3 local;
varying vec4 energy;
void main(){
  float u=energy.x;
  vec3 n=normalize(local);
  vec2 flow=n.xy*2.73+n.z*vec2(.73,1.21)+energy.z;
  float plume=n2(flow+vec2(-.83,1.81)*u);
  float eddy=n2(2.42*flow+plume*2.7-2.1*u);
  float detail=n2(flow*7.+eddy*2.+3.4*u);
  float density=.52*plume+.34*eddy+.14*detail;
  float fuel=density+.43*energy.w;
  float heat=clamp(.48+.91*fuel-1.93*u,0.,1.);
  float smoke=smoothstep(.15,.83,density);
  vec3 ash=mix(vec3(.019,.011,.029),vec3(.113,.071,.061),smoke);
  vec3 fire=mix(vec3(.81,.057,.006),vec3(3.13,.53,.025),smoothstep(.17,.8,heat));
  fire=mix(fire,vec3(3.2,1.74,.61),smoothstep(.89,1.,heat));
  vec3 dye=mix(ash,fire,smoothstep(.09,.48,heat));
  float fade=(1.-smoothstep(.38,1.,u))*smoothstep(.12,.58,fuel-.38*u);
  gl_FragColor=vec4(dye,fade*energy.y*(.38+.53*energy.w));
}`

export function reactorFire(parent,time,jets,spec,random,compact,impact){
  const origins=[],releases=[]
  const [length,h,width]=spec.radii
  const height=Math.min(h,width*1.12)
  const wave=.16+.075*spec.mass
  function ignite(x,y,z,r,delay,dx){
    origins.push(x,y,z,r)
    releases.push(dx,(random()-.5)*height,(random()-.5)*width,delay)
  }
  ignite(impact?.x??.59*length,impact?.y??.01,impact?.z??0,.29*height,.014,.44)
  ignite(-.1*length,.19*height,0,.45*height,wave*.42,-.15)
  for(const [x,y,z,r] of jets){
    ignite(x+.32,y,z,.27+1.12*r,wave*.87+random()*.25,-.42-random()*1.04)
  }
  const n=compact?5:12
  for(let i=0;i<n;i++){
    const u=i/n
    ignite((.57-1.11*u)*length,(random()-.5)*height*.33,(random()-.5)*width*.61,
      (.155+.235*random())*height,.029+wave*u+.116*random(),.6-1.2*random())
  }
  const base=new T.IcosahedronGeometry(1,compact?1:3)
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',base.attributes.position)
  geo.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(origins),4))
  geo.setAttribute('release',new T.InstancedBufferAttribute(new Float32Array(releases),4))
  geo.instanceCount=origins.length/4
  base.dispose()
  const material=fxMaterial({vertex,fragment,uniforms:{time},chunks:['hash21_a','n2'],
    transparent:true,depthWrite:false,side:T.FrontSide})
  const fire=new T.Mesh(geo,material)
  fire.renderOrder=9
  fire.frustumCulled=false
  fire.name='Magazine and reactor vents'
  parent.add(fire)
  return fire
}
