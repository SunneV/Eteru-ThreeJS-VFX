import * as T from 'three'
import {disposeTree} from '../engine/engine.js'
import {combatConfig,dashProgress,elements,isBlade,isRanged,explosive,breaksOnHit,planCombat,sat,smooth,stream} from './plan.js'
import {applyBarriers,createBarriers} from './defenses.js'
import {createGroupWard,applyGroupWard} from './groupWard.js'
import {createMeteor,meteorPoint} from './meteor.js'
import {barrierOf} from './barrierCatalog.js'
import {createBarrierOverlay} from './barrierOverlay.js'
import {createSky} from './sky.js'
import {calculateDamage} from './damage.js'
import {createExplosion} from './explosion.js'
import {createLightning} from './lightning.js'
import {directCombat} from './direction.js'
import {actorAt} from './cast.js'
import {createCraters} from './crater.js'
import {createCast} from './cast.js'
import {bladeWake,flightRenderer,missilePoint} from './flight.js'
import {volume,eddy,chargeEnergy} from './volume.js'
import {seal,sparks} from './surfaces.js'
import {createResponses} from './responses.js'
import {createMist} from './mist.js'
import {mistSettings} from './mistSettings.js'
import {createAngelStrike} from './angelStrike.js'

const up=new T.Vector3(0,1,0)
const tau=2*Math.PI
const colorsOf=palette=>Array.from({length:6},(_,i)=>new T.Color(palette[i]??palette[i===4?2:1]))
const wardColor=colorsOf(['#0b245c','#155aac','#4edafa','#d8ffff'])
const clockColor=colorsOf(['#311365','#7434de','#b686ff','#fff3ff'])

export function combatSettings(input,base){
  const c=combatConfig(input)
  return {...base,style:base.style||'cinematic',mood:'studio',platform:false,repeat:true,loop:true,rate:1,energy:1,
    viewMode:'cinema',phaseTiming:null,shieldMode:undefined,cameraCadence:'native',hz:0,duration:planCombat(c).duration,
    colors:c.colors.slice(0,3),lightingPower:.38}
}

export function createCombat(input,player=null){
  const c=combatConfig(input),plan=calculateDamage(applyBarriers(applyGroupWard(planCombat(c,player?.position))))
  const blade=isBlade(c.type),ranged=isRanged(c.type),melee=c.type==='slash',volley=c.type==='volley'
  const group=new T.Group()
  group.name='Combat'
  const colors=colorsOf(c.colors)
  const shield=barrierOf(c.barrierId)
  if(shield)plan.wardPalette=shield.colors
  const cast=createCast(plan,group,colors)
  let mist,device,detail
  function setMist(enabled,settings=c){
    Object.assign(c,mistSettings(settings),{mist:enabled})
    if(!enabled){mist?.dispose();mist=null}
    else if(device){
      if(!mist){
        mist=createMist(device,detail)
        mist.bind(plan,cast,colors)
      }
      mist.configure(c)
    }
  }
  function releaseMist(renderer,quality){
    if(device!==renderer||detail!==quality)return null
    const owned=mist
    mist=null
    return owned
  }
  function attachRenderer(renderer,quality,previous){
    const ext=renderer.extensions
    if(!ext?.has('EXT_color_buffer_float')&&!ext?.has('EXT_color_buffer_half_float'))return
    device=renderer
    detail=quality
    if(c.mist&&previous){
      mist=previous.releaseMist?.(renderer,quality)
      mist?.bind(plan,cast,colors)
    }
    setMist(c.mist)
  }
  const personal=cast.opponents.map(o=>shield&&!breaksOnHit(o.enemy.defense)&&o.events.some(e=>e.defense==='ward'&&!e.groupWard)?
    createBarrierOverlay(group,shield.id):null)
  const updateBarriers=createBarriers(group,plan,cast)
  const updateGroup=createGroupWard(group,plan,cast)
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
  const flavor=Object.keys(elements).indexOf(c.skin)
  const updateCraters=createCraters(group,plan,colors)
  const dust=sparks(group,c.compact?1050:2600),emit=dust.emit
  const charge=seal(group,colors)
  const seedCloud=volume(group,colors,flavor,c.compact)
  const blooms=cast.opponents.map(o=>o.enemy.defense==='ward'?volume(group,wardColor,2,c.compact):volume(group,colors,flavor,c.compact))
  const ground=seal(group,colors,1)
  // Light the cutting edge itself as it charges, including edge-on views.
  const metal=blade?cast.hero.rig.group.getObjectByName('weapon_katana'):null
  const glow=metal?.children.find(m=>m.material?.emissiveIntensity>1)?.material
  if(glow){glow.color.copy(colors[2]);glow.emissive.copy(colors[1])}
  const bladeLine=blade?new T.Mesh(new T.CylinderGeometry(.011,.019,1,7),
    new T.MeshBasicMaterial({color:colors[2],transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending})):null
  if(bladeLine)group.add(bladeLine)
  const special=c.type==='special'
  const staff=blade||ranged||special?null:new T.Mesh(new T.CylinderGeometry(.025,.013,1,7),
    new T.MeshStandardMaterial({color:'#f9edcf',emissive:colors[2],emissiveIntensity:.31,metalness:.5}))
  if(staff)group.add(staff)
  const slash=blade?bladeWake(group,colors,flavor,emit,c.compact):null
  const flashes=cast.opponents.map(()=>[seal(group,colors,1),seal(group,wardColor,2),seal(group,clockColor),seal(group,colors,1)])
  const portals=[seal(group,colors),seal(group,colors)]
  const sky=['cloud','pillar'].includes(c.variant)?createSky(group,c,colors,emit):null
  const meteor=c.type==='meteor'?createMeteor(group,plan,cast,colors,emit):null
  const lightning=c.type==='lightning'?createLightning(group,colors,emit,c.compact):null
  const responses=createResponses(group,c,plan,cast,colors,[staff,bladeLine].filter(Boolean))
  const sweep=c.variant==='sweep'
  const explosion=explosive(c.variant)?createExplosion(group,colors,emit):null
  const flights=Array.from({length:melee||meteor||lightning||special?0:sweep||explosion?1:plan.events.length/c.count},()=>flightRenderer(group,c,colors,flavor,emit))
  const angel=special?createAngelStrike(group,colors,c,plan,cast,emit,light):null
  const lights=[]
  const eventsByBeat=plan.beats.map(b=>plan.events.filter(e=>e.beat===b.i))
  const p=new T.Vector3(),v=new T.Vector3(),d=new T.Vector3(),center=new T.Vector3(),source=new T.Vector3(),normal=new T.Vector3()
  function light(position,energy,color,radius=4){
    if(energy>.01&&lights.length<6)lights.push({position:position.toArray(),color,intensity:energy,distance:radius})
  }
  function motion(b,pose,t){
    const u=pose.u,energy=Math.sin(Math.PI*u)
    const warp=c.motion==='teleport',skip=c.motion==='blink'
    normal.set(Math.sin(b.yaw),0,Math.cos(b.yaw))
    for(const [i,ring] of portals.entries()){
      p.fromArray(i?b.stance:b.from)
      p.y=1
      ring(p,normal,1.34*energy,warp?energy:0,t*(i?3:-3),.65)
    }
    if(u>=1||warp||skip)return
    const rng=stream(c.seed,b.i+391)
    for(let i=0;i<(c.compact?24:72);i++){
      const a=i*2.39996,x=rng()
      p.fromArray(b.from).lerp(v.fromArray(b.stance),sat(u-(.16+.42*x)*rng()))
      d.fromArray(b.stance).sub(v.fromArray(b.from))
      p.y+=c.motion==='dash'?.25+rng()*1.04:.06
      p.z+=Math.cos(a)*.25
      if(c.motion==='dash')p.fromArray(b.from).lerp(v.fromArray(b.stance),dashProgress(sat(u-x*.23))).addScaledVector(up,.17+x*1.25)
      emit(p,d,.006+.009*x,c.motion==='dash'?.16+.37*x:.046,colors[4],energy*(c.motion==='dash'?1.17:.51))
    }
  }
  function gather(t,b,pose,muzzle){
    const {wind}=pose
    const active=pose.u>=1
    const release=melee?eventsByBeat[b.i][0].contact:b.release
    const gain=active?chargeEnergy(wind)*(1-smooth((t-release)/.19)):0
    const r=(blade?.42:ranged?.25:.74)*b.power
    normal.copy(muzzle).sub(cast.hero.point('hand_R')).normalize()
    center.copy(muzzle)
    const anim=t+(player?.sustain??0)
    const size=r*(.53+.67*wind)*(1+.045*Math.sin(anim*13))
    if(blade){
      const base=cast.hero.point('weapon_base')
      normal.subVectors(muzzle,base).normalize()
      center.lerp(base,.56*(1-wind))
    }
    seedCloud(center,normal,size,size,blade?size*1.52:size,anim,gain*.91,0,wind,c.seed+b.i)
    charge(center,normal,r*(.32+.71*wind),gain*(blade?.55:1),anim*1.62)
    p.fromArray(b.stance);p.y=.025
    ground(p,up,r*(1.3+wind),ranged?0:gain*.48,t)
    if(!gain)return
    if(c.power==='ultimate'){
      for(let j=0;j<68;j++){
        const a=j*tau/68+anim*3.4
        const reach=(1.34+.42*Math.cos(4*a))*(1-.56*wind)
        p.copy(center)
        p.x+=Math.cos(a)*reach;p.y+=Math.sin(a*2+anim)*r*.77;p.z+=Math.sin(a)*reach
        d.set(-Math.sin(a),Math.cos(2*a+anim)*.5,Math.cos(a))
        emit(p,d,.013,.147,colors[2],gain*1.72)
      }
    }
    if(ranged){
      const cross=c.type==='crossbow'
      for(let j=0;j<28;j++){
        const a=j*tau/28+anim*3
        v.set(-normal.z,0,normal.x)
        d.copy(v).multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a))
        p.copy(muzzle).addScaledVector(d,r*(cross?.82:1.04)).addScaledVector(normal,-(1-wind)*.42)
        emit(p,cross?normal:d,.008,cross?.14:.042,colors[2],gain)
      }
      return
    }
    const rng=stream(c.seed,b.i+722)
    for(let j=0;j<(c.compact?24:68);j++){
      const a=j*2.39996+wind*3.1,rnd=rng(),k=(anim*.93+rnd)%1
      const spread=r*(.08+(1-k)**1.37)
      d.set(Math.sin(a),Math.cos(a)*1.14,Math.sin(7*a)*.69)
      p.copy(center).addScaledVector(d,spread)
      eddy(p,t,c.seed,.18*(1-k))
      emit(p,d,.008+.01*rnd,.024+spread*.09,colors[j%2?2:3],gain*(1.2+k))
    }
    light(center,gain*2.35,c.colors[1])
  }
  function contact(t,e,ring,shock){
    const age=t-e.contact
    if(e.defense==='evade'||age<0||age>e.hold+.69)return
    const guard=e.defense==='guard'||e.defense==='ward'
    const cut=guard&&melee
    const n=cut?0:c.compact?(guard?9:15):guard?26:44
    const rng=stream(e.seed,23),u=sat(age/.62)
    const energy=e.radius*(guard?.68:c.force/100)
    const power=(1-smooth(Math.max(0,age-e.hold)/.52))
    const palette=e.defense==='ward'?wardColor:colors
    const radius=energy*(.22+1.09*(1-(1-u)**3))
    if(ring){
      ring(e.end,e.heading,radius,power*.85,t)
      center.copy(e.end);center.y=.027
      shock(center,up,radius*(c.impact==='push'?1.65:1),guard?0:power*.49,t)
    }
    for(let i=0;i<n;i++){
      const a=i*2.39996,seed=rng(),speed=1.5+3.1*seed
      const q=age-rng()*.042
      const depth=rng()
      if(q<0||q>.26+.38*seed)continue
      d.copy(e.heading).multiplyScalar((guard?-1:1)*(.18+depth*.63))
      d.addScaledVector(e.side,Math.cos(a)*.9)
      d.y+=Math.sin(a)*.83+(c.impact==='launch'&&!guard?.98:.31)
      p.copy(e.end).addScaledVector(d,energy*speed*q*(1-.64*q))
      p.y=Math.max(.035,p.y-4.9*q*q)
      eddy(p,t,e.seed,.13*sat(q*5))
      d.y-=q*1.7
      emit(p,d,(.011+seed*.016)*energy,(.043+seed*.15)*(1-u)*energy,palette[i%3===0?4:3],2*power)
    }
    const needles=cut?(c.compact?0:3):c.compact?4:9
    for(let i=0;i<needles;i++){
      d.set(Math.sin(i*2.4),Math.cos(i*2.4),.35*Math.cos(i*4.6))
      emit(e.end,d,.028*energy,.74*energy,palette[5],4*(1-smooth(age/.19)))
    }
    light(e.end,2.95*power*energy,c.colors[5]??c.colors[1],5)
  }
  function update(seconds){
    const t=Math.max(0,Math.min(seconds,plan.duration))
    // Sampling the air may visit other poses. Finish at the exact playhead.
    mist?.update(t)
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
    for(const {actor,mesh} of shadows){
      const h=Math.max(0,actor.position.y)
      mesh.visible=actor.visible
      mesh.position.set(actor.position.x-.12,-.008,actor.position.z+.04)
      mesh.scale.set(.85+.11*h,.52+.1*h,1)
      mesh.material.opacity=(actor===cast.hero.rig.group&&(!player||player.active)?pose.visibility:actor.scale.x)/(1+h)
    }
    lights.length=0
    dust.clear()
    updateCraters(t)
    const muzzle=cast.hero.point(blade||ranged||special?'weapon_tip':'staff_orb')
    if(angel)angel.update(t,b,eventsByBeat[b.i][0],!player||player.active)
    else{
      motion(b,pose,t)
      gather(t,b,pose,muzzle)
    }
    if(staff){
      const hand=cast.hero.point('hand_R')
      staff.position.lerpVectors(hand,muzzle,.5)
      d.subVectors(muzzle,hand)
      staff.scale.y=d.length()
      staff.quaternion.setFromUnitVectors(up,d.normalize())
      staff.material.emissiveIntensity=.31+.55*pose.wind*(1-pose.finish)
      staff.visible=pose.visibility>.1
    }
    if(bladeLine){
      const base=cast.hero.point('weapon_base')
      bladeLine.visible=pose.visibility>.1
      bladeLine.position.lerpVectors(base,muzzle,.5)
      d.subVectors(muzzle,base)
      bladeLine.scale.y=d.length()
      bladeLine.quaternion.setFromUnitVectors(up,d.normalize())
      bladeLine.material.opacity=.44+.5*pose.wind*(1-pose.finish)
      if(glow)glow.emissiveIntensity=.9+2.6*pose.wind*(1-pose.finish)
    }
    slash?.(t,b,cast.hero)
    const shots=eventsByBeat[b.i]
    sky?.(t,b,shots)
    lightning?.(t,b,muzzle,shots)
    if(explosion){
      explosion(t,b,shots)
      const main=shots[0],age=t-main.contact
      if(!main.groupWard&&main.defense!=='evade'&&age>=0&&age<.56){
        light(main.end,16*(1-smooth(age/.56)),c.colors[1],9)
      }
    }
    if(meteor){
      meteor(t,b,muzzle,shots)
      const event=shots[0]
      if(t>=event.launch&&t<event.strike)light(meteorPoint(event,t,source),32,c.colors[1],11)
    }
    for(const [i,flight] of flights.entries()){
      let e=shots[i]
      if(sweep){
        const last=shots.at(-1),from=cast.hero.point('hand_R')
        const ray=v.subVectors(muzzle,from).normalize()
        const distance=cast.sweepAim.distanceTo(muzzle)
        e={...e,end:source.copy(muzzle).addScaledVector(ray,distance),defense:'hit',
          hold:last.contact+last.hold-e.contact,heading:ray.clone()}
      }
      flight.update(t,e,b,muzzle)
      if(t>=e.launch&&t<e.contact){
        missilePoint(e,c.type,t,source)
        if(!volley||i%4===0)light(source,volley?1.4:3.2,c.colors[2])
      }
    }
    for(const [i,o] of cast.opponents.entries()){
      const [hit,ward,clock,shock]=flashes[i]
      const latest=o.events.findLast(e=>e.contact<=t)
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
        const point=latest?.defense==='ward'&&!latest.groupWard&&age<.8?latest.end:null
        personal[i].update(t,o.ward,o.front,1.21,point,age,o.defending?o.guardWeight:0)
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
      for(const e of o.events)if(!special&&e.groupWard?.primary!==false&&t>=e.contact&&t<=e.contact+e.hold+.69)contact(t,e,e===latest?hit:null,shock)
    }
    responses.update(t,player&&!player.active?null:pose)
    dust.flush()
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
    if(angel)return angel.camera(t,framing,aspect)
    const wideArena=plan.groupWard||c.variant==='supernova'
    const width=wideArena?20:melee?11.2:15.5
    const fov=aspect<.85?57:38
    const span=2*Math.tan(fov*Math.PI/360)
    const z=Math.max(volley?11.8:melee?9.1:10.4,width/(span*Math.max(.35,aspect*framing.width)),(volley?8.7:melee?6.8:7.8)*.685/(framing.height*span))+Math.max(0,c.enemies-2)*.65
    const x=wideArena?1.55:melee?1.73:.24,y=wideArena?2.36:volley?c.variant==='rain'?2.86:2.36:c.variant==='plunge'||c.variant==='lob'?2.1:1.28
    if(sky||c.variant==='thunder'){
      const h=Math.max(z,15.2*.685/(span*framing.height))
      return {aim:[1.24,4.37,0],eye:[1.24-h*.25,4.88+h*.105,h],fov,roll:0}
    }
    const wide={aim:[x,y,0],eye:[x-z*(melee?.36:.29),y+z*(c.enemies>1?.37:.24),z],fov,roll:0}
    const b=actorAt(plan,t),event=eventsByBeat[b.i][0]
    if(framing.mode==='cinema')return directCombat(t,b,event,cast,framing,aspect,wide)
    if(meteor&&t>=event.launch-.42&&t<event.strike+.42){
      const h=meteorPoint(event,t,source).y*smooth((t-event.launch+.42)/.42)
      const lift=Math.max(0,h-2)
      wide.aim[1]+=lift*.48
      wide.eye[1]+=lift*.57
      wide.eye[2]+=lift*1.62/framing.height
    }
    return wide
  }
  update(0)
  return {group,plan,cast,angel,framing,recolor,update,getLights:()=>lights,getCamera,getPostFx:angel?.post,duration:plan.duration,
    // Reads live edits (palette, mist and camera) when leaving an attack.
    get previewKey(){return player?null:JSON.stringify({...c,camera:framing.mode})},
    attachRenderer,releaseMist,setMist,get mistSupported(){return !!device},get atmosphere(){return mist?.volume},
    dispose(){angel?.dispose();mist?.dispose();responses.dispose();for(const layer of personal)layer?.dispose();updateGroup.dispose();updateBarriers.dispose();cast.dispose();disposeTree(group);group.removeFromParent()}}
}
