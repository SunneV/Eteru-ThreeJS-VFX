import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {trackedContact} from './approach.js'
import {systems} from './catalog.js'
import {facing,sectorAngle} from './tactics.js'
import {chargeOf,shieldColors} from './shieldStyle.js'
import {vertex,fragment} from './sectorShader.js'

export const planeLevel=ship=>Math.min(0,ship.y)-Math.min(ship.rise*.65,ship.radius*.4)
export const ringRadius=ship=>ship.radius*1.09+.18
export const sectorSpan=sectorAngle-.073
const slots=6*(1+Math.max(...systems.map(system=>system.foes.length)))

// Use the nearest point on a strip. A circle of tolerance around every
// vertex leaves gaps at high zoom and steals course clicks at low zoom.
export function pickSector(segments,x,y,tolerance){
  let best=tolerance*tolerance,sector=-1
  for(let i=0;i<segments.length;i++){
    const line=segments[i]
    for(let n=1;n<line.length;n++){
      const a=line[n-1],b=line[n]
      if(!a.visible||!b.visible)continue
      const dx=b.x-a.x,dy=b.y-a.y,px=x-a.x,py=y-a.y
      const t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy||1)))
      const d=(px-t*dx)**2+(py-t*dy)**2
      if(d<best){best=d;sector=i}
    }
  }
  return sector
}

// The falling edge trails the instantaneous charge briefly. It advances
// on the simulation clock and is indexed by ship ID even after a kill.
export function sectorHistory(){
  const values=new Float32Array(slots)
  const stamps=new Float64Array(slots)
  let previous
  return (battle,unit,side,level)=>{
    if(previous!==battle){
      values.fill(0)
      previous=battle
    }
    const i=unit.id*6+side
    const dt=battle.time-stamps[i]
    values[i]=dt<0||!unit.shields?level:Math.max(level,values[i]-dt*1.47)
    stamps[i]=battle.time
    return values[i]
  }
}

export function sectorRings(scene){
  const strip=new T.PlaneGeometry(1,2,34,1)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(strip.index)
  geometry.setAttribute('position',strip.attributes.position)
  function stream(key){
    const data=new T.InstancedBufferAttribute(new Float32Array(slots*4),4)
    data.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(key,data)
    return data
  }
  const rings=stream('ring'),status=stream('status')
  const pigment=stream('pigment'),hint=stream('hint')
  const screenSize={value:new T.Vector2()},opacity={value:1},clock={value:0}
  const trailing=sectorHistory()
  const material=fxMaterial({vertex,fragment,uniforms:{screenSize,opacity,clock,arc:{value:sectorSpan}},
    transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,colorspace:false})
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false
  mesh.name='Shield sectors'
  mesh.renderOrder=-470
  mesh.visible=false
  scene.add(mesh)
  return function display(battle,active,width,height,hover){
    mesh.visible=active>0
    if(!mesh.visible)return
    opacity.value=active
    clock.value=battle.time
    const contact=trackedContact(battle)
    let index=0
    screenSize.value.set(width,height)
    for(const unit of battle.units){
      if(unit.hp<=0)continue
      const floor=planeLevel(unit),radius=ringRadius(unit)
      const palette=shieldColors(unit),hero=unit.id===0,primary=unit===contact
      const threat=hero&&!contact?-1:facing(unit,hero?contact:battle.units[0])
      const weight=hero?7.2:primary?4.8:3.3
      for(let i=0;i<6;i++){
        const fraction=chargeOf(unit,i)
        const focused=hero&&hover===i
        const charging=unit.shields&&unit.cool[i]<=0&&fraction<1&&unit.energy>0
        pigment.setXYZW(index,palette.r,palette.g,palette.b,trailing(battle,unit,i,fraction))
        hint.setXYZW(index,focused?1.6:i===threat?.75:0,charging?1:0,hero||primary?1:.73,unit.shields?1:0)
        rings.setXYZW(index,unit.x,floor,unit.z,radius)
        status.setXYZW(index,unit.heading+i*sectorAngle,fraction,unit.flash[i],weight)
        index++
      }
    }
    geometry.instanceCount=index
    rings.needsUpdate=status.needsUpdate=pigment.needsUpdate=hint.needsUpdate=true
  }
}
