import * as T from 'three'
import {lastContact} from '../events.js'
import {breaksOnHit,smooth} from '../plan.js'
import {bindBarrierOverlay} from '../barrierOverlay.js'
import {edgeOf,shapeOf,waitOf} from './blow.js'
import {wardUniforms} from './film.js'
import {createClock,handAt} from './clock.js'
import {createRinging,steel} from './ringing.js'
import {createRunes} from './runes.js'

const forward=new T.Vector3(0,0,1)
const palettes={ward:['#081a4a','#1c74d8','#8feaff']}
const radius=1.21

// What stands in front of every defender who raises a ward, a shield or time.
export function createPersonalWards(group,plan,cast,shield){
  const c=plan.config,shape=shapeOf(c),wait=waitOf(c)
  const inverse=new T.Quaternion(),point=new T.Vector3(),edge=new T.Vector3()

  // Contacts and edges in the space of the ward, the latest first.
  function feed(u,o,hits,t,root){
    inverse.copy(root.quaternion).invert()
    const last=lastContact(hits,t),scale=1/root.scale.x
    for(const [i,strike] of u.strikes.value.entries()){
      const e=hits[last-i],age=e?t-e.contact-wait:-1
      if(!e||age<0||age>4){strike.set(0,0,0,-1);continue}
      point.copy(e.end).sub(root.position).applyQuaternion(inverse).multiplyScalar(scale)
      // A held beam keeps the front fresh for as long as it leans on the ward.
      strike.set(point.x,point.y,0,Math.min(age,.05)+Math.max(0,age-Math.max(.05,e.hold)))
      edgeOf(e,plan,edge).applyQuaternion(inverse).setZ(0)
      if(edge.lengthSq()<1e-4)edge.set(1,0,0)
      edge.normalize()
      u.blows.value[i].set(edge.x,edge.y,0,shape.half*scale)
    }
    u.clock.value=t
  }
  function place(root,o,weight){
    root.visible=weight>.001
    root.position.copy(o.ward)
    root.quaternion.setFromUnitVectors(forward,o.front)
  }

  // The arms go down at once, what they held up takes its time.
  function lingering(o,hits,t){
    const weight=o.defending?o.guardWeight:0,e=hits[lastContact(hits,t)]
    return e?Math.max(weight,1-smooth((t-e.contact-e.hold-.4)/.7)):weight
  }

  function ward(o,hits){
    const root=new T.Group()
    root.name='Ward '+(o.enemy.i+1)
    root.scale.setScalar(radius)
    group.add(root)
    const seed=hits[0].seed,u=wardUniforms(palettes.ward,seed%97)
    u.blunt.value=shape.blunt/radius
    createRunes(root,u,{seed,compact:c.compact})
    return t=>{
      const weight=lingering(o,hits,t)
      place(root,o,weight)
      if(!root.visible)return
      feed(u,o,hits,t,root)
      u.rise.value=weight
      u.gain.value=Math.min(1,weight*1.6)
    }
  }
  function guard(o,hits){
    const root=new T.Group()
    root.name='Guard '+(o.enemy.i+1)
    root.scale.setScalar(.92)
    group.add(root)
    const seed=hits[0].seed,u=wardUniforms(steel,seed%97)
    u.blunt.value=shape.blunt/root.scale.x
    createRinging(root,u,{seed,compact:c.compact})
    u.gain.value=1
    return t=>{
      const e=hits[lastContact(hits,t)]
      root.visible=!!e&&t-e.contact-wait-e.hold<1.75
      if(!root.visible)return
      o.point('weapon_mid',root.position).addScaledVector(o.front,.05)
      root.quaternion.setFromUnitVectors(forward,o.front)
      feed(u,o,hits,t,root)
    }
  }
  // The dial is laid down when the defender steps aside and outlives the dodge.
  function clock(o,hits){
    const root=new T.Group(),still=.2
    root.name='Time '+(o.enemy.i+1)
    group.add(root)
    const {uniforms:u}=createClock(root,{seed:hits[0].seed,compact:c.compact})
    root.position.fromArray(o.enemy.home).setY(0)
    return t=>{
      const e=hits.find(e=>t<e.contact+e.hold+1.15)
      const lead=e?t-(e.contact-.62):-1,age=e?t-e.contact:0
      root.visible=lead>0
      if(!root.visible)return
      u.clock.value=t
      u.rise.value=smooth(lead/.34)
      u.gone.value=smooth((age-e.hold-still)/.92)
      u.passed.value=age
      u.pulse.value=age<0?0:Math.exp(-age*6)
      for(let i=0;i<12;i++)u.hands.value[i]=handAt(age-i*.013,still)
    }
  }
  function overlay(o,hits){
    const layer=bindBarrierOverlay(group,shield.id,{seed:hits[0].seed,compact:c.compact,blunt:shape.blunt/radius})
    let now=0
    const contact={gain:1,feed:(u,root)=>feed(u,o,hits,now,root)}
    const update=t=>{
      now=t
      contact.gain=lingering(o,hits,t)
      layer.update(t,o.ward,o.front,radius,contact)
    }
    update.dispose=layer.dispose
    return update
  }

  const layers=[]
  for(const o of cast.opponents){
    if(breaksOnHit(o.enemy.defense))continue
    const own=o.events.filter(e=>!e.groupWard),wards=own.filter(e=>e.defense==='ward')
    const guards=own.filter(e=>e.defense==='guard')
    if(guards.length)layers.push(guard(o,guards))
    const misses=own.filter(e=>e.defense==='evade')
    if(misses.length)layers.push(clock(o,misses))
    if(wards.length)layers.push(shield?overlay(o,wards):ward(o,wards))
  }
  return {
    update(t){for(const layer of layers)layer(t)},
    dispose(){for(const layer of layers)layer.dispose?.()}
  }
}
