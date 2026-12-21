import * as T from 'three'
import {bindAngelWings} from '../../combat/angelWings.js'
import {createAngelHalos} from '../../combat/angelHalos.js'
import {sat,smooth} from '../../combat/math.js'
import {seal} from '../../combat/surfaces.js'
import {buildGeometry} from '../../core/geometry/index.js'

const guardY=2.97
const beat={
  start:0,ready:.12,release:.82,end:2.08,
  angel:{lift:.37,hover:.63,launch:.82,contact:1,flight:.18}
}
const haloNormal=new T.Vector3(0,.27,1).normalize()
const origin=new T.Vector3()

// Sweep a diamond section along each part of the weapon, keeping the
// sharpened bevels, golden ribs, gems and hilt in one vertex-coloured draw.
function relic(){
  const positions=[],colors=[]
  const sun=[2.5,1.8,.92],gold=[1.32,.56,.091],bronze=[.38,.115,.023]
  const edge=[.62,1.91,3.5],silver=[.18,.34,.81],blue=[.09,.24,.68]
  function part(rows,alongX,left,right){
    let prev
    for(const [x,y,z,w,d] of rows){
      const cross=alongX?[0,w]:[w,0]
      const section=[
        [x-cross[0],y-cross[1],z],[x,y,z+d],
        [x+cross[0],y+cross[1],z],[x,y,z-d]
      ]
      if(prev)for(let k=0;k<4;k++){
        const next=(k+1)%4
        positions.push(...prev[k],...section[k],...section[next],...prev[k],...section[next],...prev[next])
        const color=k%2?left:right
        for(let i=0;i<6;i++)colors.push(...color)
      }
      prev=section
    }
  }
  part([[0,0,0,0,0],[0,.54,0,.19,.085],[0,2.39,0,.28,.14],[0,2.74,0,.42,.18],[0,guardY,0,.26,.12]],false,edge,silver)
  part([[0,.32,.073,0,0],[0,2.42,.155,.066,.028],[0,guardY,.21,0,0]],false,sun,gold)
  for(const s of [-1,1]){
    part([[0,guardY,0,.17,.16],[s*.52,3.08,0,.085,.081],[s*.97,3.36,0,.13,.076],[s*1.35,3.5,0,0,0]],true,gold,sun)
    part([[0,guardY,.01,.17,.17],[s*.77,2.78,0,.059,.073],[s*1.17,2.74,0,.091,.058],[s*1.36,2.59,0,0,0]],true,bronze,gold)
    part([[s*.21,1.61,.043,0,0],[s*.32,2.48,.052,.059,.063],[s*.58,2.9,.05,0,0]],false,gold,sun)
  }
  part([[0,guardY,0,.12,.1],[0,3.67,0,.076,.069],[0,3.86,0,.17,.11],[0,4.14,0,0,0]],false,bronze,gold)
  part([[0,2.34,.12,0,0],[0,guardY,.18,.34,.19],[0,3.44,.12,0,0]],false,gold,sun)
  part([[0,2.61,.282,0,0],[0,guardY,.375,.145,.071],[0,3.24,.28,0,0]],false,blue,edge)
  const geometry=buildGeometry({position:[positions,3],color:[colors,3]})
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false}))
  mesh.name='Angel Strike sword'
  return mesh
}

export function angelStrike(stage,colors,emit){
  const sword=relic()
  const rig=new T.Group()
  rig.add(sword)
  stage.add(rig)
  const options={wingSpan:1,wingPitch:6,wingMotion:'falcon'}
  const back={left:new T.Vector3(),right:new T.Vector3(),quaternion:new T.Quaternion()}
  const wings=bindAngelWings(rig,colors,true,options)
  const halo=seal(rig,colors)
  const center=new T.Vector3(0,guardY,-.45)
  const rings=createAngelHalos(stage,colors,true)
  const ascent={contact:0,flight:.61}
  const p=new T.Vector3(),v=new T.Vector3()

  function feathers(t,lod,power,density){
    if(t<0||t>=1.43)return
    const count=Math.floor((16+lod*20)*density)
    for(let i=0;i<count;i++){
      const u=sat((t-.18*((i*.37)%1))/1.18)
      if(!u||u===1)continue
      const side=i%2?1:-1
      const reach=(.22+((i*.721)%1))*3.6*(1+.18*power)
      const arc=Math.sin(3*u+i*1.3)
      p.set(side*(reach+1.23*u)+.36*arc,(2.86+.5*reach)*(1-u)+.28,(i*.411%1-.5)*3+arc*.6)
      v.set(side*.78+arc,-.36,Math.cos(u*6+i))
      emit(p,v,.045,.18,colors[i%4?3:2],Math.sin(u*Math.PI)*1.6)
    }
  }

  return (cast,lod,power,density)=>{
    const t=cast.age-cast.impact
    const clock=cast.age/cast.impact
    const reveal=smooth(clock/.34)
    const plunge=sat((clock-beat.release)/beat.angel.flight)
    const fade=1-smooth((t-.63)/.54)
    const rise=(1.68+.46*smooth(clock/.72))*(1-plunge**3)
    const size=(.94+.14*power)*reveal
    rig.visible=size*fade>.001
    if(rig.visible){
      rig.position.set(0,rise-.58*smooth(t/.093),-.56*(1-plunge**3))
      rig.rotation.y=(1-reveal)*1.54
      rig.scale.setScalar(size)
      sword.scale.set(fade,fade,fade)
      rig.updateWorldMatrix(true,false)
      rig.getWorldQuaternion(back.quaternion)
      back.left.set(.14,guardY*fade,-.09).applyMatrix4(rig.matrixWorld)
      back.right.set(-.14,guardY*fade,-.09).applyMatrix4(rig.matrixWorld)
      options.wingSpan=.94+.15*power
      wings.update(clock,beat,back,'ultimate')
      // The weapon sockets sit higher than a character's shoulder girdle.
      // Bank each fan outwards until the blade drops to the floor.
      for(let i=0;i<2;i++){
        const fan=wings.roots[i]
        const opening=1-smooth((clock-.36)/.12)
        fan.rotateZ((i?1:-1)*(.36+.05*opening-.29*plunge))
        fan.scale.set(1,.66-.11*opening+.21*plunge,.76)
      }
      center.y=guardY*fade
      halo(center,haloNormal,1.28+.28*power,.83*reveal*fade,clock*.9)
    }
    rings(t,ascent,origin,1+power*.4,lod>0)
    feathers(t,lod,power,density)
  }
}
