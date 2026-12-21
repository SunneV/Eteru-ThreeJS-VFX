import * as T from 'three'
import {createBatch} from '../enemies/batch.js'
import {weaponFlame} from './fire.js'
import {storm,hive,twinMoons,star} from './familiars.js'
import {solarWings} from './solarWings.js'
import {gold,half,ornament,pair} from './finery.js'

const {sin,cos,PI}=Math

function plume({head,outfit}){
  const m=ornament(head,'Crimson plume',outfit)
  m.ring(gold,0,0,0,.068,.017,half)
  for(let i=0;i<6;i++){
    const a=PI*.5*i/5
    const points=[]
    for(let k=0;k<8;k++){
      const u=k/7
      points.push(new T.Vector3((i-2.5)*u*.019,u*(.57-.124*sin(a))-.427*u*u,-u*u*(.48+.172*cos(a))))
    }
    const path=new T.CatmullRomCurve3(points)
    const strand=new T.TubeGeometry(path,11,.035,6)
    m.part(strand,i===1?0xff6547:i>3?0x76162c:0xcf182a,0,0,0)
  }
  const mesh=m.build()
  mesh.position.set(0,.222,-.026)
  return (time,flare)=>{
    mesh.rotation.x=.066*sin(time*3.1)+.26*flare
    mesh.rotation.y=.27*sin(time*2.7)+.21*flare
    mesh.rotation.z=.074*sin(time*3.55)
  }
}

function fletching({head,outfit}){
  const m=ornament(head,'Gale feathers',outfit)
  for(const s of pair){
    const x=s*.224
    m.gem(gold,x,0,.013,.043,.063,.029)
    for(let j=0;j<3;j++){
      const tip=[s*(.355-j*.013),.25-j*.084,-.224-j*.03]
      m.rod(m.trim,[x,0,0],tip,.013)
      m.gem(j===1?m.glow:0x55be90,(tip[0]+x)*.5,tip[1]*.6,tip[2]*.5,
        .048,.184-j*.014,.035,-s*(.38+j*.11),-.68-j*.25)
    }
  }
  const mesh=m.build()
  return (time,flare)=>{
    mesh.rotation.x=-.14+.09*sin(time*3.21)-.31*flare
    mesh.rotation.z=.041*sin(time*2)
  }
}

function lanterns({rig,id,head,torso,outfit}){
  const staff=id==='mage',witch=id==='witch',weaver=id==='weaver'
  const parent=staff?rig.sockets.staff_orb:witch||weaver?head:torso
  const meshShape=weaver?new T.OctahedronGeometry(1):new T.SphereGeometry(1,10,7)
  const batch=createBatch(parent,id+'_satellites',meshShape,28,new T.MeshBasicMaterial())
  const pose=new T.Object3D(),white=new T.Color(2.5,2.4,1.9)
  const base=(staff?new T.Color(0xff6722):new T.Color(outfit.light)).multiplyScalar(2.18)
  const tint=new T.Color()
  const n=witch?3:weaver?4:3
  return (time,flare,air,lod)=>{
    const tails=lod===0?2:5
    for(let i=0;i<n;i++){
      const phase=i*2*PI/n
      for(let j=0;j<=tails;j++){
        const f=j/tails,a=phase+(staff?3.5:1.55)*(time-f*.163)
        const pulse=sin(time*4+phase)
        const range=staff?.201:witch?.417:weaver?.334:.391
        const reach=range*(1+.04*pulse+flare*.22)
        const h=staff?.052:witch?-.037:weaver?.212:.644
        const pitch=staff?.102:weaver?.051:witch?.077:.24
        pose.position.set(reach*cos(a),h+pitch*sin(a*2+time),reach*sin(a))
        if(witch)pose.position.y=.095+Math.abs(.124*sin(a))+pitch*.61*sin(a*2+time)+f*.061
        const r=(staff?.042:.036)*(1.12-.81*f)*(.95+.22*flare+.054*pulse)
        pose.scale.set(r,r*(weaver?2.16:witch?1.31:1),r)
        pose.rotation.set(0,a,cos(a)*.35)
        tint.copy(base).lerp(white,j===0?.37:0).multiplyScalar(1-.84*f)
        batch.put(pose,tint)
      }
    }
    batch.flush()
  }
}

function crown({head,outfit}){
  const m=ornament(head,'Regent orbit',outfit)
  for(let i=0;i<3;i++){
    const a=i*PI*2/3
    m.moon(m.glow,.314*sin(a),.204,.314*cos(a),.049,.77,0,a)
    m.ring(m.trim,.314*sin(a),.204,.314*cos(a),.079,.007,0,a)
  }
  const mesh=m.build()
  return (time,flare)=>{
    mesh.rotation.y=time*1.14
    mesh.position.y=.045*sin(3*time)+.157*flare
    mesh.scale.setScalar(1+.26*flare)
  }
}

function glacier({rig,outfit,left}){
  const m=ornament(rig.group,'Rime focus',outfit)
  m.gem(m.glow,0,0,0,.085,.149,.085)
  m.ring(m.trim,0,0,0,.136,.009,1.14,.36)
  for(let i=0;i<6;i++){
    const a=PI*i/3
    m.gem(i%2?m.glow:0x538fe9,.148*cos(a),.062*sin(a*2),.148*sin(a),.022,.052,.022,.52*sin(a),.4*cos(a))
  }
  const mesh=m.build()
  const blade=rig.group.getObjectByName('weapon_greatsword')
  const batch=createBatch(blade,'Rime flakes',new T.OctahedronGeometry(1),7,new T.MeshBasicMaterial())
  const pose=new T.Object3D(),glow=new T.Color(.53,1.44,2.4)
  return (time,flare,air,lod)=>{
    mesh.position.copy(left.position)
    mesh.position.y+=.36+.042*sin(time*2.7)+flare*.066
    mesh.rotation.set(.18*sin(time*2.1),time*2.37,.13*cos(time*3.14))
    mesh.scale.setScalar(Math.max(.001,1-1.42*flare))
    mesh.visible=flare<.7
    mesh.material.emissive.setRGB(.026,.29+.078*sin(time*5.),.43)
    shards(time,flare,lod)
  }
  function shards(time,flare,lod){
    // Crystals spiral out along the striking edge and reform at the guard.
    const n=3+2*lod
    for(let i=0;i<n;i++){
      const u=(time*.74+i*.382)%1,a=2.4*i+time*3
      const d=.12+.08*sin(PI*u)
      pose.position.set(d*cos(a),.04+.133*sin(a),.26+u*1.26)
      pose.rotation.set(1.37+.23*cos(a),.3*sin(a),a)
      const r=.021*(1+.89*flare)*sin(u*PI)
      pose.scale.set(r,r*2.1,r)
      batch.put(pose,glow)
    }
    batch.flush()
  }
}

function together(...parts){
  return (time,flare,air,lod)=>{
    for(let i=0;i<parts.length;i++)parts[i](time,flare,air,lod)
  }
}

export function charms(nodes){
  switch(nodes.id){
    case 'knight':return plume(nodes)
    case 'warden':return solarWings(nodes.torso)
    case 'ranger':return fletching(nodes)
    case 'mage':
    case 'witch':return together(lanterns(nodes),weaponFlame(nodes))
    case 'titan':return weaponFlame(nodes)
    case 'breaker':return glacier(nodes)
    case 'weaver':
    case 'binder':return lanterns(nodes)
    case 'regent':return crown(nodes)
    case 'shinobi':return star(nodes)
    case 'caller':return storm(nodes)
    case 'beekeeper':return hive(nodes)
    case 'duelist':return twinMoons(nodes)
    default:return null
  }
}
