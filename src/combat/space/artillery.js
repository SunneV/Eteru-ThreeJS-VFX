import * as T from 'three'
import {fxMaterial} from '../../core/material.js'
import {smooth,angular} from '../math.js'
import {machine} from './drydock.js'
import {supportSlew} from './support.js'
import {gunPulse,muzzleAt} from './hardpoints.js'

const vertex=`
attribute vec3 color;
attribute float pulse;
varying vec3 steel;
void main(){
  vec3 p=position;
  float moving=smoothstep(.22,.41,p.x);
  float mouth=step(.97,p.x);
  p.x-=.185*pulse*moving;
  vec4 view=modelViewMatrix*instanceMatrix*vec4(p,1.);
  vec3 n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
  float rim=1.-abs(dot(n,normalize(-view.xyz)));
  float sun=.48+1.65*max(0.,dot(n,normalize(vec3(.64,.74,.28))));
  steel=color*sun+vec3(.074,.131,.205)*rim*rim;
  steel+=vec3(3.2,1.27,.41)*pulse*(mouth+.3*moving);
  gl_Position=projectionMatrix*view;
}`
const fragment=`
varying vec3 steel;
void main(){gl_FragColor=vec4(steel,1.);}`

// The two rails surround a central bore. Backward travel is shared by
// the firing point and the shader so the shot never leaves a floating tip.
function carriage(compact){
  const {loft,panel,shape}=machine()
  loft('#232b36',[-.27,0,0,.098,.159],[-.13,.027,0,.203,.249],[.17,.04,0,.15,.235],[.32,.022,0,.091,.143])
  loft('#64717a',[-.26,.092,0,.046,.16],[-.09,.191,0,.082,.23],[.21,.163,0,.055,.149])
  panel('#101923',.043,-.124,0,.41,.145,.42)
  for(const s of [-1,1]){
    const z=.096*s
    loft('#657782',[.21,0,z,.072,.076],[.47,0,z,.065,.067],[.975,0,z,.039,.037])
    panel('#2f3c4c',.904,0,z,.157,.109,.106)
    if(compact)continue
    panel('#976245',.443,0,z,.072,.146,.159)
    panel('#141e25',.545,0,z,.076,.15,.142)
    panel('#44505b',-.014,.055,.249*s,.234,.118,.043)
    panel('#c66627',-.084,.169,.207*s,.2,.04,.06)
  }
  panel('#253441',.679,0,0,.642,.077,.081)
  return shape()
}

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
  const roll=gun.battery?Math.sign(pivot.z)*Math.PI*.5:pivot.y<0?Math.PI:0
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
  const pulse=new T.InstancedBufferAttribute(new Float32Array(count),1).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('pulse',pulse)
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
        pulse.setX(n,track(actor,gun,opponent,t,plan.rate))
        guns.setMatrixAt(n++,pose.matrix)
      }
    }
    guns.visible=n>0
    guns.count=n
    if(n)pulse.needsUpdate=guns.instanceMatrix.needsUpdate=true
  }
}
