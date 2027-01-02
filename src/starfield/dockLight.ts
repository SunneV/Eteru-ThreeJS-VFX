import * as T from 'three'
import {fxMaterial} from '../core/material.js'

const circuits=`
attribute vec4 panel;
uniform float time,departure;
varying vec3 world,paint;
vec3 circuit(vec3 p){
  if(panel.w<.5)return panel.rgb;
  float release=smoothstep(.04,.22,departure);
  if(panel.w<1.5)return panel.rgb*.86;
  if(panel.w<2.5)return mix(panel.rgb*1.47,vec3(.11,1.,.72)*2.1,release);
  if(panel.w<3.5){
    float lead=fract(.098*p.x-time*(.46+.47*release));
    return panel.rgb*(.13+1.93*exp(-7.3*lead));
  }
  float blink=cos(time*4.3+p.x*.18);
  return panel.rgb*(.16+4.*smoothstep(.85,1.,blink));
}`

const vertex=circuits+`
varying vec3 bay;
varying float lit;
void main(){
  vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
    p=instanceMatrix*p;
  #endif
  world=(modelMatrix*p).xyz;
  bay=p.xyz;
  lit=panel.w;
  paint=circuit(p.xyz);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

// A manual orbit can approach a service tower from outside. Cut away
// just the foreground portion, never the ship or a distant backdrop.
const sight=`
varying vec3 world,paint;
uniform vec3 clearance;
void sightline(){
  vec3 ray=world-cameraPosition;
  if(dot(ray,ray)<.25)discard;
  if(cameraPosition.y<0.||cameraPosition.z<-.1){
    vec3 n=normalize(ray/clearance),p=world/clearance;
    vec3 delta=p-n*dot(p,n);
    if(dot(p,n)<0.&&dot(delta,delta)<1.)discard;
  }
}`
const fragment=sight+`
varying vec3 bay;
varying float lit;
uniform vec3 footprint;
uniform float time,departure;
float line(float u,float size,float edge){
  return 1.-smoothstep(edge,edge+max(.001,fwidth(u)),abs(fract(u/size+.5)-.5)*size);
}
void main(){
  sightline();
  if(lit>.5){gl_FragColor=vec4(paint,1.);return;}
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec3 view=normalize(cameraPosition-world);
  vec3 key=normalize(vec3(.26,.87,-.68));
  float diffuse=max(0.,dot(n,key));
  float rim=1.-abs(dot(n,view));
  float sheen=pow(max(0.,dot(n,normalize(key+view))),17.);
  vec2 plane=abs(n.y)>.54?bay.xz:abs(n.z)>.57?bay.xy:bay.zy;
  float detail=1.-smoothstep(.055,.185,length(fwidth(plane)));
  float band=floor(plane.y*1.72);
  vec2 tiles=vec2(plane.x+4.*fract(band*.3147),plane.y);
  float tile=fract(dot(floor(tiles*vec2(.457,1.72)),vec2(.331,.733)));
  float seam=max(line(tiles.x,2.19,.003),line(tiles.y,1./1.72,.003));
  float grid=line(tiles.x,.547,.002);
  float finish=1.+(.2*tile-.1-.23*seam-.071*grid*step(.45,tile))*detail;
  vec3 sky=vec3(.087,.154,.244)+vec3(.29,.42,.55)*diffuse;
  float warm=max(0.,dot(n,normalize(vec3(-.72,.27,.36))));
  vec3 c=paint*(sky+vec3(.32,.18,.084)*warm)*finish;
  c+=vec3(.47,.71,1.)*(.078*sheen+.084*rim*rim*rim);
  vec2 uv=world.xz/footprint.xz;
  float shadow=exp(-1.75*dot(uv,uv))*smoothstep(-.1,.45,-world.y);
  float z=abs(bay.z);
  float signal=fract(bay.x*.098-time*.46);
  float strip=exp(-3.8*abs(z-3.5)-abs(bay.y)*3.);
  float frame=exp(-2.2*abs(z-7.9)-abs(bay.y+1.)*1.3);
  float ring=exp(-4.2*abs(length(bay.xz)-2.74)-abs(bay.y)*3.);
  vec3 hot=vec3(.75,.28,.05),cool=vec3(.045,.33,.79);
  c+=cool*strip*(.095+.52*exp(-6.*signal));
  c+=hot*frame*.16;
  c+=mix(hot,cool,smoothstep(.04,.21,departure))*.082*ring;
  vec2 shaft=vec2((bay.x-5.64)*.21,(bay.z+6.6)*.19);
  c+=cool*.12*exp(-dot(shaft,shaft));
  c*=1.-.86*shadow;
  c*=1.-.68*exp(-2.26*abs(z-10.74)-.42*abs(bay.y));
  c*=.79-.46*smoothstep(14.,55.,distance(cameraPosition,world));
  gl_FragColor=vec4(c,1.);
}`

const beaconVertex=circuits+`
attribute vec4 light;
varying vec2 uv0;
void main(){
  world=(modelMatrix*vec4(light.xyz,1.)).xyz;
  vec4 p=viewMatrix*vec4(world,1.);
  paint=circuit(light.xyz);
  uv0=position.xy;
  p.xy+=uv0*light.w;
  p.z+=.055;
  gl_Position=projectionMatrix*p;
}`
const beaconPixel=sight+`
varying vec2 uv0;
void main(){
  sightline();
  float d=length(uv0);
  float core=.54*exp(-29.*d*d)+.175*exp(-6.*d*d);
  float flare=.17*exp(-14.*abs(uv0.y)-2.4*abs(uv0.x));
  gl_FragColor=vec4(paint,(core+flare)*(1.-smoothstep(.7,1.,d)));
}`

export function portLight(lamps,group){
  const time={value:0},departure={value:0}
  const clearance={value:new T.Vector3()},footprint={value:new T.Vector3()}
  const uniforms={time,departure,clearance,footprint}
  const surface=fxMaterial({vertex,fragment,uniforms,side:T.DoubleSide})
  const g=new T.InstancedBufferGeometry()
  const pos=[],tint=[],dye=new T.Color()
  for(const {p,r,tint:[color,circuit]} of lamps){
    pos.push(...p,r)
    tint.push(...dye.setHex(color).toArray(),circuit)
  }
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setAttribute('light',new T.InstancedBufferAttribute(new Float32Array(pos),4))
  g.setAttribute('panel',new T.InstancedBufferAttribute(new Float32Array(tint),4))
  g.setIndex([0,1,2,0,2,3])
  g.instanceCount=lamps.length
  const halos=new T.Mesh(g,fxMaterial({vertex:beaconVertex,fragment:beaconPixel,uniforms,
    transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  halos.name='Approach beacons'
  halos.frustumCulled=false
  group.add(halos)
  function update(actor,clock,progress){
    time.value=clock
    departure.value=progress
    footprint.value.copy(actor.radii)
    clearance.value.copy(actor.radii).multiplyScalar(1.33).addScalar(.41)
  }
  return {surface,update}
}
