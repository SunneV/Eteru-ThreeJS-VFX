import * as T from 'three'
import {fitEyes} from './eyes.js'
import {createArmor} from './armor.js'
import {createRunes} from './runes.js'

const {clamp}=T.MathUtils
const fire=new T.Color(0xff5d14)

function haloTexture(){
  const size=48,data=new Uint8Array(size*size*4).fill(255)
  for(let i=0;i<size*size;i++){
    const u=((i%size)+.5)/size*2-1,v=(Math.floor(i/size)+.5)/size*2-1
    data[i*4+3]=255*Math.max(0,1-Math.hypot(u,v))**2
  }
  const map=new T.DataTexture(data,size,size,T.RGBAFormat)
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

function createMagic({rig,torso,head,outfit,id}){
  const falling=id==='phantom'
  const color=new T.Color(outfit.light)
  const appearance={map:haloTexture(),color,transparent:true,blending:T.AdditiveBlending,depthWrite:false}
  const ground=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial(appearance))
  ground.position.y=.016
  ground.renderOrder=2
  const wisp=new T.Sprite(new T.SpriteMaterial(appearance))
  wisp.position.y=-.09
  const gaze=new T.Sprite(new T.SpriteMaterial(appearance))
  gaze.position.set(0,-.021,.251)
  gaze.scale.set(.62,.21,1)
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color}),25)
  sparks.name='hero_sparks'
  sparks.frustumCulled=false
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const matrix=new T.Matrix4(),local=new T.Matrix4()
  const focus=outfit.weapon==='crystal_staff'?rig.sockets.staff_orb:rig.sockets.weapon_tip
  torso.add(wisp)
  wisp.visible=!falling
  head.add(gaze)
  rig.group.add(ground,sparks)
  return function updateMagic(elapsed,power,flare,mastery){
    const glow=power+flare*.63
    const pulse=.5+.5*Math.sin(elapsed*6.8)
    gaze.material.opacity=(outfit.style==='archmage_dusk'?.53:.23)*glow
    gaze.visible=glow>.01
    wisp.scale.set(.33+glow*.21,.48+pulse*.11+glow*.19,1)
    wisp.material.opacity=.79+.2*pulse
    ground.scale.setScalar(1.09+glow*.73)
    ground.material.opacity=.47+glow*.24+.09*pulse
    const bodyCount=Math.min(19,5+Math.round(13*glow))
    const haloCount=Math.ceil(6*mastery)
    sparks.count=bodyCount+haloCount
    sparks.material.color.copy(color).multiplyScalar(1.75+glow*1.65)
    for(let i=0;i<bodyCount;i++){
      const drift=i<5
      const t=(elapsed*(drift?1.41:.64)+.381966*i)%1
      const a=i*2.39+elapsed*2.67+t*2.8
      const r=drift?.058+.109*t:.34+.22*t+.23*glow
      const s=(drift?.013:.016+.008*glow)*Math.sin(t*Math.PI)
      const y=falling?.96*(1-t):drift?.24-.21*t:.11+t*(1.09+.66*glow)
      matrix.makeScale(s,s*(drift?1.4:2.4),s).setPosition(r*Math.cos(a),y,r*Math.sin(a))
      sparks.setMatrixAt(i,matrix)
    }
    if(haloCount){
      local.copy(rig.group.matrixWorld).invert().multiply(focus.matrixWorld)
      for(let i=0;i<haloCount;i++){
        const a=elapsed*(2.5+mastery)+i*2*Math.PI/haloCount
        const radius=.105+.062*mastery
        const s=(.016+.009*Math.sin(a*2.4))*(.8+mastery*.4)
        matrix.makeScale(s,s,2.1*s).setPosition(Math.cos(a)*radius,Math.sin(a)*radius,.091*Math.cos(a*2))
        sparks.setMatrixAt(bodyCount+i,matrix.premultiply(local))
      }
    }
    sparks.instanceMatrix.needsUpdate=true
  }
}

function ranks(values){
  let sum=0
  for(const key in values)sum+=values[key]
  return sum
}

// Stats are sampled on loadout changes. Animation only touches cached
// surfaces so inspecting a reward cannot add geometry to a live actor.
export function createHeroProgress(nodes,cape){
  const {rig,hero,outfit}=nodes
  const express=fitEyes(nodes)
  const eye=nodes.head.getObjectByName('eye_L_glow').material
  const light=new T.Color(outfit.light)
  const magic=createMagic(nodes)
  const armor=createArmor(nodes)
  const runes=createRunes(cape,light,hero.id)
  const weaponLights=new Map()
  rig.sockets.weapon_hilt.traverse(node=>{
    const mat=node.material
    if(mat?.emissive?.getHex()&&!weaponLights.has(mat)){
      weaponLights.set(mat,{mat,intensity:mat.emissiveIntensity,tint:mat.emissive.clone()})
    }
  })
  const glowing=[...weaponLights.values()]
  let power=0,glow=0,mastery=0
  function setProgress(run:{stats?:Record<string,number>,level?:number,ultimateLevel?:number,evolved?:Record<string,boolean>,weapons?:Record<string,number>,passives?:Record<string,number>}={}){
    armor(run.stats?.armor??0)
    const might=Math.max(0,(run.stats?.might??1)-hero.baseStats.might)
    const level=Math.max(0,(run.level??1)-1)
    const focus=Math.max(0,(run.ultimateLevel??1)-1)
    const evolutions=Object.values(run.evolved??{}).filter(Boolean).length
    const upgrades=Math.max(0,ranks(run.weapons)-1)+ranks(run.passives)
    const growth=level*.026+upgrades*.012+focus*.078+evolutions*.11+might*.32
    power=clamp(growth,0,1)
    glow=power+Math.min(.4,Math.max(0,growth-1)*.25)
    mastery=clamp(((run.weapons?.[hero.startWeapon]??1)-1)*.1+
      (run.evolved?.[hero.startWeapon]?.3:0),0,1)
    runes.setPower(power)
  }
  function update(elapsed,cast,flare,entry?){
    const intensity=glow*1.4+flare+.61*(entry?.narrow??0)
    express(elapsed,entry)
    eye.color.copy(light)
    eye.emissive.copy(light)
    eye.emissiveIntensity=.78+intensity*1.57
    runes.material.emissiveIntensity=.61+1.6*intensity+power*.43*Math.sin(elapsed*4.2)
    for(let i=0;i<glowing.length;i++){
      const {mat,tint,intensity:base}=glowing[i]
      mat.emissiveIntensity=base*(1+intensity*.39+mastery*.46)
      if(hero.id==='mage')mat.emissive.copy(tint).lerp(fire,cast)
    }
    magic(elapsed,power,flare,mastery)
  }
  setProgress()
  return {setProgress,update,dispose:runes.dispose}
}
