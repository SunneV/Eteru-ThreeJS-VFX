import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {smooth,angular} from '../math.js'
import {carriage,socketProfile} from './carriage.js'
import {supportSlew} from './support.js'
import {gunPulse,muzzleAt} from './hardpoints.js'

const vertex=`
attribute vec3 color;
attribute vec3 forkPosition;
attribute vec3 forkNormal;
attribute vec4 profile;
attribute float pulse;
varying vec3 steel,slope,local;
void main(){
  vec3 p=mix(position,forkPosition,profile.x);
  vec3 shape=vec3(1.,p.y>0.?profile.z:1.,profile.y);
  p*=shape;
  // Keep the carriage fixed and the entire muzzle moving together.
  // The transition is wide enough that the surface cannot fold at full kick.
  float moving=smoothstep(.15,.49,p.x);
  float mouth=step(.97,p.x);
  local=p;
  p.x-=.185*pulse*moving;
  vec4 view=modelViewMatrix*instanceMatrix*vec4(p,1.);
  vec3 surface=mix(normal,forkNormal,profile.x)/shape;
  slope=normalize(normalMatrix*mat3(instanceMatrix)*surface);
  vec3 metal=color*mix(vec3(.84,.94,1.08),vec3(1.16,.83,.63),profile.w);
  steel=metal*(.38+1.23*max(0.,dot(slope,normalize(vec3(.64,.74,.28)))));
  steel+=vec3(3.2,1.27,.41)*pulse*(mouth+.3*moving);
  gl_Position=projectionMatrix*view;
}`
const fragment=`
varying vec3 steel,slope,local;
void main(){
  vec3 n=normalize(slope);
  vec3 bounce=reflect(vec3(0.,0.,-1.),n);
  float key=max(0.,dot(bounce,normalize(vec3(.64,.74,.28))));
  float shine=key*key;
  shine*=shine;
  shine*=shine;
  float edge=1.-abs(n.z);
  vec3 color=steel+vec3(.039,.08,.134)*(edge*edge+.41*max(0.,-bounce.y));
  color+=vec3(1.,.94,.83)*shine*(.04+.42*shine*shine);
  // Recesses follow the moving mantle and fade before they shimmer.
  float x=local.x,z=abs(local.z),y=local.y;
  float pixel=max(fwidth(x),fwidth(z))+.0001;
  float level=1.-smoothstep(.006,.034,pixel);
  float cover=smoothstep(.043,.061,y)*(1.-smoothstep(.2,.26,x));
  float lane=abs(z+.18*abs(x)-.096);
  float seam=1.-smoothstep(.001,pixel+.004,lane);
  float rebate=step(-.207,x)*step(x,-.034)*step(.024,z)*step(z,.071);
  float vents=rebate*smoothstep(.19,.28,abs(fract((x-.46*z)*26.)-.5));
  float band=step(.54,x)*step(x,.8)*step(z,.048);
  float groove=1.-smoothstep(.05,.13+pixel*12.,abs(fract(x*19.)-.5));
  color*=1.-level*(cover*(.45*seam+.67*vents)+.63*band*groove);
  color+=level*vec3(.049,.084,.101)*(band*(1.-groove)+cover*(1.-seam)*rebate*(1.-vents));
  gl_FragColor=vec4(color,1.);
}`

export function assignCover(actor){
  const all=actor.guns
  if(all.length<6)return
  const side=all.filter(g=>g.battery)
  const mounts=side.length?[side[0],side[4],side[5],side[9]]:all.slice(-4)
  for(const gun of mounts)gun.cover={target:new T.Vector3(),pulse:0,tracked:false}
  actor.cover=(index,target,fire,origin,sampleBody)=>{
    const gun=mounts[index%mounts.length]
    if(!sampleBody){
      gun.cover.target.copy(target)
      gun.cover.pulse=fire
      gun.cover.tracked=true
    }
    return muzzleAt(gun,(sampleBody??actor).group,target,fire,origin)
  }
}

const aim=new T.Vector3(),inverse=new T.Quaternion(),position=new T.Vector3()
const euler=new T.Euler(0,0,0,'YZX')
const pose=new T.Object3D()

function track(actor,gun,opponent,t,rate){
  const {group}=actor,{pivot,orders,slot,cover}=gun
  const active=orders.find(o=>t<=o.salvo.shots.at(-1).launch+.22/rate)??orders.at(-1)
  const shot=active?.salvo
  const guide=gun.support?supportSlew(gun,t,rate):null
  const target=cover?.tracked?cover.target:gun.support?.aim??active?.path?.sight??active?.to??opponent.group.position
  const pulse=cover?.tracked?cover.pulse:shot?gunPulse(shot,t,rate):gun.support?.pulse??0
  position.copy(pivot).multiplyScalar(group.scale.x).applyQuaternion(group.quaternion).add(group.position)
  aim.subVectors(target,position).applyQuaternion(inverse.copy(group.quaternion).invert()).normalize()
  const yaw=-Math.atan2(aim.z,aim.x),pitch=Math.asin(T.MathUtils.clamp(aim.y,-1,1))
  const idle=gun.battery?-Math.sign(pivot.z)*1.23:.42*Math.sin(slot*2.7+actor.unit.id)
  const lock=shot?smooth(1-((shot.launch-t)*rate-.085)/1.34):.72+.21*Math.sin(t*rate*.91+slot)
  const turn=cover?.tracked?1:guide??lock
  // The side rows sit on the gallery roof. Only a keel mount turns over.
  const roll=pivot.y<0?Math.PI:0
  euler.set(roll,angular(idle,yaw,turn),pitch*turn,'YZX')
  pose.quaternion.setFromEuler(euler).premultiply(group.quaternion)
  pose.position.copy(position)
  pose.scale.setScalar(group.scale.x*gun.size)
  pose.updateMatrix()
  if(cover)cover.tracked=false
  return pulse
}

export function fleetArtillery(parent,actors,packets,plan){
  const count=actors.reduce((n,actor)=>n+actor.guns.length,0)
  if(!count)return null
  for(const packet of packets)packet.gun?.orders.push(packet)
  const geometry=carriage(plan.config.compact)
  const data=new T.InstancedInterleavedBuffer(new Float32Array(count*5),5).setUsage(T.DynamicDrawUsage)
  const pulse=new T.InterleavedBufferAttribute(data,1,0)
  geometry.setAttribute('pulse',pulse).setAttribute('profile',new T.InterleavedBufferAttribute(data,4,1))
  const guns=new T.InstancedMesh(geometry,fxMaterial({vertex,fragment}),count)
  guns.instanceMatrix.setUsage(T.DynamicDrawUsage)
  guns.name='Tracking batteries'
  guns.frustumCulled=false
  parent.add(guns)
  const opponents=actors.map(actor=>actors.filter(other=>other.unit.left!==actor.unit.left))
  return t=>{
    let n=0
    for(const actor of actors){
      if(!actor.group.visible)continue
      const targets=opponents[actor.unit.id]
      for(const gun of actor.guns){
        if(gun.bare)continue
        const opponent=targets[gun.slot%targets.length]
        data.array.set(socketProfile(actor.unit.key,gun.battery),5*n+1)
        pulse.setX(n,track(actor,gun,opponent,t,plan.rate))
        guns.setMatrixAt(n++,pose.matrix)
      }
    }
    guns.visible=n>0
    guns.count=n
    if(n)data.needsUpdate=guns.instanceMatrix.needsUpdate=true
  }
}
