import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {stream} from '../math.js'
import {classes} from './classes.js'
import {reactorFire} from './reactor.js'
import {spall} from './rupture.js'

// One draw for the intact panels, pylons and engine housings. Vertices of
// each piece share a centre of mass, a spin axis and an ejection velocity.
const vertex=`
attribute vec3 color;
attribute vec4 hub,twist,burst;
uniform float time;
varying vec3 tint;
varying vec4 scar;
vec3 tumble(vec3 v,vec3 axis,float angle){
  return v*cos(angle)+cross(axis,v)*sin(angle)+axis*(dot(axis,v)*(1.-cos(angle)));
}
void main(){
  float t=max(0.,time-burst.w);
  float shrink=1.-smoothstep(.84*hub.w,hub.w,t);
  float a=t*twist.w;
  vec3 p=hub.xyz+t*burst.xyz+tumble(position-hub.xyz,twist.xyz,a)*shrink;
  vec3 n=normalize(normalMatrix*tumble(normal,twist.xyz,a));
  vec4 view=modelViewMatrix*vec4(p,1.);
  float rim=1.-abs(dot(n,normalize(-view.xyz)));
  float sun=.17+.83*max(0.,dot(n,normalize(vec3(.72,.67,.23))));
  vec3 steel=color*sun+vec3(.043,.106,.23)*rim*rim;
  float hot=exp(-t*(2.+.33*hub.w))*(.37+1.6*rim*rim)*smoothstep(.0,.067,t);
  tint=steel+hot*vec3(.76,.22,.025);
  scar=vec4(position-hub.xyz+twist.xyz,t/hub.w);
  gl_Position=projectionMatrix*view;
}`
const fragment=`
varying vec3 tint;
varying vec4 scar;
void main(){
  vec2 spot=scar.xy*vec2(.86,1.12)+scar.z*vec2(-.76,1.28);
  float grain=n2(spot*3.1+2.7*n2(spot));
  float pits=n2(spot*12.3+.91*grain);
  float crack=abs(grain-.269*pits-.237);
  float soot=smoothstep(.04,.31,scar.w);
  float rim=1.-smoothstep(.0,.029+min(.12,fwidth(crack)),crack);
  float fire=exp(-scar.w*3.1)*rim*(.29+1.29*pits)*smoothstep(.0,.031,scar.w);
  vec3 metal=mix(tint,tint*(.16+.38*grain)+vec3(.019,.011,.014),soot);
  float burn=(.65*grain+.35*pits)-mix(-.36,1.14,smoothstep(.21,.98,scar.w));
  float cut=1.-smoothstep(.0,.056+min(.19,fwidth(burn)),burn);
  if(burn<0.)discard;
  vec3 plasma=cut*(.58+.97*pits)*vec3(2.47,.38,.037);
  gl_FragColor=vec4(metal+fire*vec3(2.9,.256,.013)+plasma,1.);
}`

function fragments(ship,spec,random,impact){
  const source=ship.armor.geometry.attributes
  const geo=new T.BufferGeometry()
  for(const key of ['position','normal','color'])geo.setAttribute(key,source[key])
  const data=name=>{
    const attr=new T.BufferAttribute(new Float32Array(4*source.position.count),4)
    geo.setAttribute(name,attr)
    return attr
  }
  const hub=data('hub'),twist=data('twist'),burst=data('burst')
  const box=new T.Box3(),point=new T.Vector3(),axis=new T.Vector3()
  const core=new T.Vector3(),velocity=new T.Vector3(),extent=new T.Vector3(...spec.radii)
  let begin=0
  for(const end of ship.ends){
    box.makeEmpty()
    for(let i=begin;i<end;i++)box.expandByPoint(point.fromBufferAttribute(source.position,i))
    box.getCenter(core)
    const span=box.getSize(point).length()
    const weight=Math.min(.91,span/(extent.x*1.35))
    const heat=1-weight
    const distance=impact?core.distanceTo(impact)/extent.length():.54-core.x/(extent.x*2)
    const delay=random()*.067+weight*.038+(.139+.054*spec.mass)*distance
    const life=1.27+random()*1.34+2.61*weight
    const angular=(.53+2.83*random())*(.36+1.41*heat)
    axis.set(random()-.5,random()-.5,random()-.5).normalize()
    velocity.copy(core).divide(extent).addScaledVector(axis,.49)
    velocity.x-=.19
    velocity.normalize().multiplyScalar((.57+random()*1.7+Math.sqrt(spec.mass))*(.23+heat))
    for(let i=begin;i<end;i++){
      hub.setXYZW(i,core.x,core.y,core.z,life)
      twist.setXYZW(i,axis.x,axis.y,axis.z,angular)
      burst.setXYZW(i,velocity.x,velocity.y,velocity.z,delay)
    }
    begin=end
  }
  return geo
}

export function loss(parent,plan,unit,flight,ship,impact){
  if(!Number.isFinite(unit.destroyed))return null
  const {config}=plan,spec=classes[unit.key]
  const random=stream(config.seed,1319+unit.id)
  const group=new T.Group(),body={group},nose=new T.Vector3()
  group.name=spec.name+' · wreck'
  flight(unit.destroyed,body,nose)
  const center=group.position.clone(),velocity=flight.drift
  const time={value:0}
  const geometry=fragments(ship,spec,random,impact)
  const hull=new T.Mesh(geometry,fxMaterial({vertex,fragment,uniforms:{time},fragmentChunks:['hash21_a','n2']}))
  hull.name='Tumbling hull sections'
  hull.frustumCulled=false
  group.add(hull)
  const fire=reactorFire(group,time,ship.jets,spec,random,config.compact,impact)
  const spray=spall(group,time,geometry,spec,random,config.compact)
  parent.add(group)
  return age=>{
    group.visible=age>=0&&age<5.3
    if(!group.visible)return
    time.value=age
    group.position.copy(center).addScaledVector(velocity,age)
    fire.visible=age<2.1
    spray.visible=age<2.93
  }
}
