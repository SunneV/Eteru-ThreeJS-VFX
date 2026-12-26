import * as T from 'three'
import {disposeTree} from '../engine/engine.js'
import {combatConfig,elements,isAngelic,isBlade,isRanged,breaksOnHit,planCombat,sat,smooth} from './plan.js'
import {applyBarriers,createBarriers} from './defenses.js'
import {createGroupWard,applyGroupWard} from './groupWard.js'
import {barrierOf} from './barrierCatalog.js'
import {bindBarrierOverlay} from './barrierOverlay.js'
import {calculateDamage} from './damage.js'
import {arenaCamera} from './direction.js'
import {actorAt,createCast} from './cast.js'
import {byBeat,lastContact} from './events.js'
import {createCraters} from './crater.js'
import {bladeWake} from './flight.js'
import {createAttacks} from './attacks.js'
import {volume} from './volume.js'
import {createAccents} from './accents.js'
import {seal,sparks} from './surfaces.js'
import {createSpaceCombat} from './space/runtime.js'
import {combatMist} from './mist.js'

const up=new T.Vector3(0,1,0)
const tau=2*Math.PI
const colorsOf=palette=>Array.from({length:6},(_,i)=>new T.Color(palette[i]??palette[i===4?2:1]))
const wardColor=colorsOf(['#0b245c','#155aac','#4edafa','#d8ffff'])
const clockColor=colorsOf(['#311365','#7434de','#b686ff','#fff3ff'])

export function combatSettings(input,base){
  const c=combatConfig(input)
  return {...base,style:base.style||'cinematic',mood:'studio',platform:false,repeat:true,loop:true,rate:1,energy:1,
    viewMode:'cinema',phaseTiming:null,shieldMode:undefined,cameraCadence:'native',hz:0,duration:planCombat(c).duration,
    colors:c.colors.slice(0,3),lightingPower:.38,
    ...(c.type==='space'?{scale:1,size:1,height:0,girth:1,stretch:1,air:0,lensBlur:.15}:{})}
}

function contactShadows(group,cast,player){
  // Soft contact shadows give the height of a jump even on the unlit grid.
  const penumbra=new T.CircleGeometry(1,28)
  const shade=new Float32Array(penumbra.attributes.position.count*4)
  shade[3]=.81
  penumbra.setAttribute('color',new T.BufferAttribute(shade,4))
  const shadows=[cast.hero,...cast.opponents].map(unit=>{
    const mesh=new T.Mesh(penumbra,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}))
    mesh.rotation.x=-Math.PI*.5
    group.add(mesh)
    return {mesh,actor:unit.rig.group}
  })
  return pose=>{
    for(const {actor,mesh} of shadows){
      const h=Math.max(0,actor.position.y)
      mesh.visible=actor.visible
      mesh.position.set(actor.position.x-.12,-.008,actor.position.z+.04)
      mesh.scale.set(.85+.11*h,.52+.1*h,1)
      mesh.material.opacity=(actor===cast.hero.rig.group&&(!player||player.active)?pose.visibility:actor.scale.x)/(1+h)
    }
  }
}

function equipWeapons(group,cast,colors,{blade,ranged,special}){
  // Light the cutting edge itself as it charges, including edge-on views.
  const metal=blade?cast.hero.rig.group.getObjectByName('weapon_katana'):null
  const glow=metal?.children.find(m=>m.material?.emissiveIntensity>1)?.material
  if(glow){glow.color.copy(colors[2]);glow.emissive.copy(colors[1])}
  const bladeLine=blade?new T.Mesh(new T.CylinderGeometry(.011,.019,1,7),
    new T.MeshBasicMaterial({color:colors[2],transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending})):null
  if(bladeLine)group.add(bladeLine)
  const staff=blade||ranged||special?null:new T.Mesh(new T.CylinderGeometry(.025,.013,1,7),
    new T.MeshStandardMaterial({color:'#f9edcf',emissive:colors[2],emissiveIntensity:.31,metalness:.5}))
  if(staff)group.add(staff)
  return {glow,bladeLine,staff}
}

export function createCombat(input,player=null){
  if(input?.type==='space')return createSpaceCombat(input)
  const c=combatConfig(input),plan=calculateDamage(applyBarriers(applyGroupWard(planCombat(c,player?.position))))
  const special=isAngelic(c),blade=isBlade(c.type),ranged=isRanged(c.type),volley=c.type==='volley'
  const group=new T.Group()
  group.name='Combat'
  const colors=colorsOf(c.colors)
  const shield=barrierOf(c.barrierId)
  if(shield)plan.wardPalette=shield.colors
  const eventsByBeat=byBeat(plan)
  const cast=createCast(plan,group,colors,eventsByBeat)
  const mist=combatMist(c,plan,cast,colors)
  const {setMist,attachRenderer,releaseMist}=mist
  const personal=cast.opponents.map(o=>shield&&!breaksOnHit(o.enemy.defense)&&o.events.some(e=>e.defense==='ward'&&!e.groupWard)?
    bindBarrierOverlay(group,shield.id):null)
  const wardContact=shield?{point:null,age:-1,gain:1}:null
  const updateBarriers=createBarriers(group,plan,cast)
  const updateGroup=createGroupWard(group,plan,cast)
  const updateShadows=contactShadows(group,cast,player)
  const flavor=Object.keys(elements).indexOf(c.skin)
  const updateCraters=createCraters(group,plan,colors)
  const dust=sparks(group,c.compact?1050:2600),emit=dust.emit
  const charge=seal(group,colors)
  const seedCloud=volume(group,colors,flavor,c.compact)
  const blooms=cast.opponents.map(o=>o.enemy.defense==='ward'?volume(group,wardColor,2,c.compact):volume(group,colors,flavor,c.compact))
  const ground=seal(group,colors,1)
  const {glow,bladeLine,staff}=equipWeapons(group,cast,colors,{blade,ranged,special})
  const slash=blade?bladeWake(group,colors,flavor,emit,c.compact):null
  const flashes=cast.opponents.map(()=>[seal(group,colors,1),seal(group,wardColor,2),seal(group,clockColor),seal(group,colors,1)])
  const portals=[seal(group,colors),seal(group,colors)]
  const {angel,responses,attack,dispose:disposeAttacks}=createAttacks({
    group,c,cast,plan,eventsByBeat,colors,flavor,emit,light,equipment:[staff,bladeLine].filter(Boolean)
  })
  const lights=[]
  const muzzlePoint=new T.Vector3(),anchorPoint=new T.Vector3()
  const p=new T.Vector3(),v=new T.Vector3(),d=new T.Vector3()
  function light(position,energy,color,radius=4){
    if(energy>.01&&lights.length<6)lights.push({position:position.toArray(),color,intensity:energy,distance:radius})
  }
  const {motion,gather,contact}=createAccents({
    c,player,colors,wardColor,eventsByBeat,portals,seedCloud,charge,ground,emit,light
  })
  function update(seconds){
    const t=Math.max(0,Math.min(seconds,plan.duration))
    // Sampling the air may visit other poses. Finish at the exact playhead.
    mist.update(t)
    const pose=cast.update(t),b=pose.b
    updateBarriers(t)
    updateGroup(t)
    if(player&&!player.active){
      const [x,,z]=player.position
      const step=player.stride
      cast.hero.pose('idle_ready',(player.clock*.55)%1,[x,.07*player.speed*Math.sin(step*2),z],
        player.heading+player.speed*.062*Math.sin(step))
      cast.hero.rig.group.scale.setScalar(1)
      cast.hero.rig.group.updateMatrixWorld(true)
    }
    updateShadows(pose)
    lights.length=0
    dust.clear()
    updateCraters(t)
    const muzzle=cast.hero.point(blade||ranged||special?'weapon_tip':'staff_orb',muzzlePoint)
    const anchor=angel?null:cast.hero.point(blade?'weapon_base':'hand_R',anchorPoint)
    if(angel)angel.update(t,b,eventsByBeat[b.i][0],!player||player.active)
    else{
      motion(b,pose,t)
      gather(t,b,pose,muzzle,anchor)
    }
    if(staff){
      const hand=anchor
      staff.position.lerpVectors(hand,muzzle,.5)
      d.subVectors(muzzle,hand)
      staff.scale.y=d.length()
      staff.quaternion.setFromUnitVectors(up,d.normalize())
      staff.material.emissiveIntensity=.31+.55*pose.wind*(1-pose.finish)
      staff.visible=pose.visibility>.1
    }
    if(bladeLine){
      const base=anchor
      bladeLine.visible=pose.visibility>.1
      bladeLine.position.lerpVectors(base,muzzle,.5)
      d.subVectors(muzzle,base)
      bladeLine.scale.y=d.length()
      bladeLine.quaternion.setFromUnitVectors(up,d.normalize())
      bladeLine.material.opacity=.44+.5*pose.wind*(1-pose.finish)
      if(glow)glow.emissiveIntensity=.9+2.6*pose.wind*(1-pose.finish)
    }
    slash?.(t,b,cast.hero)
    attack(t,b,muzzle,anchor)
    updateOpponents(t)
    responses.update(t,player&&!player.active?null:pose)
    dust.flush()
  }
  function updateOpponents(t){
    for(let i=0;i<cast.opponents.length;i++){
      const o=cast.opponents[i]
      const [hit,ward,clock,shock]=flashes[i]
      const last=lastContact(o.events,t)
      const latest=o.events[last]
      const cloud=blooms[i]
      const age=latest?t-latest.contact:-1
      if(!special&&latest&&latest.groupWard?.primary!==false&&latest.defense!=='evade'&&age>=0&&age<.67+latest.hold){
        const blocked=latest.defense!=='hit',f=sat(Math.max(0,age-latest.hold)/.67)
        const r=(.25+1.33*(1-(1-sat(age/.43))**3))*latest.radius*(blocked?.73:(.67+.33*c.force/100))*(volley?.64:1)
        p.copy(latest.end)
        if(!blocked)p.y+=f*(c.impact==='launch'?1.32:.51)
        cloud(p,latest.heading,r,r,r*(blocked?.28:c.impact==='push'?1.18:.82),t,
          (1-smooth((f-.07)/.91))*(blocked?.6:.92),3,f,latest.seed)
      }else cloud()
      const strength=latest?1-smooth((t-latest.contact)/.21):0
      if(personal[i]){
        wardContact.point=latest?.defense==='ward'&&!latest.groupWard&&age<.8?latest.end:null
        wardContact.age=age
        wardContact.gain=o.defending?o.guardWeight:0
        personal[i].update(t,o.ward,o.front,1.21,wardContact)
      }else if(!breaksOnHit(o.enemy.defense))ward(o.ward,o.front,1.2+.22*strength,o.defending?o.guardWeight*(.75+.25*strength):0,t)
      p.fromArray(o.enemy.home);p.y=.036
      clock(p,up,1.43,o.evading?o.guardWeight:0,-t*.47)
      if(o.evading){
        for(let j=0;j<24;j++){
          const a=j*tau/24+t*.4
          d.set(Math.cos(a),0,Math.sin(a))
          v.copy(p).addScaledVector(d,1.28)
          emit(v,up,.016,j%6?.09:.27,clockColor[2],o.guardWeight*1.4)
        }
      }
      hit(null,null,0,0,t);shock(null,null,0,0,t)
      if(special)continue
      for(let j=0;j<=last;j++){
        const e=o.events[j]
        if(e.groupWard?.primary!==false&&t<=e.contact+e.hold+.69)contact(t,e,e===latest?hit:null,shock)
      }
    }
  }
  // Update shared color uniforms in place, keeping the pose, camera and timeline.
  function recolor(next){
    c.colors=next.slice()
    colorsOf(next).forEach((value,i)=>colors[i].copy(value))
    if(glow){glow.color.copy(colors[2]);glow.emissive.copy(colors[1])}
    bladeLine?.material.color.copy(colors[2])
    staff?.material.emissive.copy(colors[2])
  }
  const framing={width:1,height:1,mode:c.camera}
  function getCamera(t,aspect=1.65){
    if(player&&!player.review){
      const {x,z}=cast.hero.rig.group.position
      const a=player.heading,dist=(volley?7.2:5.7)/Math.max(.5,Math.min(framing.height,aspect*framing.width))
      const dx=Math.sin(a),dz=Math.cos(a)
      return {eye:[x-dist*dx,2.1+dist*.29,z-dist*dz],aim:[x+3.4*dx,volley?2.16:1.17,z+3.4*dz],fov:51,roll:0}
    }
    const b=actorAt(plan,t)
    return arenaCamera(t,b,eventsByBeat[b.i],plan,cast,framing,aspect,angel)
  }
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    angel?.dispose()
    disposeAttacks()
    mist.dispose()
    responses.dispose()
    for(const layer of personal)layer?.dispose()
    updateGroup.dispose()
    updateBarriers.dispose()
    cast.dispose()
    disposeTree(group)
  }
  update(0)
  return {group,plan,cast,angel,framing,recolor,update,getLights:()=>lights,getCamera,getPostFx:angel?.post,duration:plan.duration,
    // Reads live edits (palette, mist and camera) when leaving an attack.
    get previewKey(){return player?null:JSON.stringify({...c,camera:framing.mode})},
    attachRenderer,releaseMist,setMist,get mistSupported(){return mist.supported},get atmosphere(){return mist.volume},
    dispose}
}
