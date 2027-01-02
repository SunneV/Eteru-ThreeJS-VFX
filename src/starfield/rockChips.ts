import * as T from 'three'
import {mulberry32} from '../core/rng.js'

interface ChipMotion {
  size?:number
  x?:number
  dx?:number
  y?:number
  dy?:number
  z?:number
  dz?:number
  angle?:number
  spin?:number
  width?:number
  heat?:number
}


// The pool is shared by entrance flakes, trailing spall and breakup slabs.
// Keep the two cones in world space after detachment from the moving rock.
export function rockChips(capacity,quality){
  const pieces=Array.from({length:capacity},():{start:number,life:number} & ChipMotion=>({start:Infinity,life:0}))
  const normal=new T.Vector3(),shot=new T.Vector3(),aim=new T.Vector3()
  const across=new T.Vector3(),up=new T.Vector3(),axis=new T.Vector3()
  let head=0

  function cone(direction){
    if(Math.abs(direction.y)<.98)across.set(-direction.z,0,direction.x).normalize()
    else across.set(direction.y,-direction.x,0).normalize()
    up.crossVectors(direction,across)
  }

  function impact(event,rock,seed){
    const site=event.entryHit?.point??event.point
    const through=event.through&&!!event.exit
    const next=mulberry32(seed^Math.imul(event.serial??rock.id+1,7309))
    const eco=quality.density<.5,collision=event.type==='collision'
    const count=event.broken?(eco?22:36):collision?(eco?3:6):through?(eco?10:17):eco?5:9
    const blast=event.broken?Math.floor(count*.68):0
    const outlet=through?blast+Math.floor((count-blast)*.4):count
    const power=T.MathUtils.clamp(Math.sqrt(event.magnitude??event.power??1),.68,1.8)
    const n=event.normal,d=event.direction
    if(n)normal.set(n.x,n.y??0,n.z)
    else normal.set(site.x-rock.x,(site.y??0)-(rock.y??0),site.z-rock.z)
    if(!normal.lengthSq())normal.set(0,1,0)
    normal.normalize()
    if(d)shot.set(d.x,d.y??0,d.z).normalize()
    if(!d||!shot.lengthSq())shot.copy(normal).negate()
    aim.copy(shot).reflect(normal).addScaledVector(normal,1.55).normalize()
    cone(aim)

    for(let i=0;i<count;i++){
      const fragment=pieces[head++%capacity],angle=next()*Math.PI*2
      const slab=i<blast&&i<6,jet=i>=blast,exit=i>=outlet
      if(i===outlet){
        aim.copy(shot)
        cone(aim)
      }
      if(jet){
        const width=Math.sqrt(next())*(exit?.52:1.04)
        axis.copy(aim).addScaledVector(across,width*Math.cos(angle)).addScaledVector(up,width*Math.sin(angle))
        if(!exit)axis.addScaledVector(normal,Math.max(0,.27-axis.dot(normal)))
        axis.normalize()
      }else{
        const y=next()*2-1,span=Math.sqrt(1-y*y)
        axis.set(Math.cos(angle)*span,y,Math.sin(angle)*span)
      }
      const from=exit?event.exit:jet?site:rock
      const radius=jet?.04:rock.radius*(slab?.42:.72)
      const speed=(.8+next()*4.6)*(slab?.48:exit?2.45:jet?1.32:1)*power
      const size=slab?rock.radius*(.32+.115*next()):(.04+.17*next()**3)*(jet?.68:rock.radius)
      const {x,y,z}=axis
      Object.assign(fragment,{start:exit?event.leaveAt??event.time:event.time,life:(slab?1.85:.7)+next()*1.7,
        x:from.x+x*radius,y:(from.y??0)+y*radius,z:from.z+z*radius,
        dx:(rock.vx??0)+x*speed,dy:y*speed,dz:(rock.vz??0)+z*speed,
        size,angle,spin:(next()-.5)*(slab?3:12),width:slab?.8:.26+.47*next(),
        heat:(collision?.22:slab?.23:exit?1.68:jet?1.24:.56)*(.3+next())})
    }
  }

  function reset(){
    head=0
    for(const piece of pieces)piece.start=Infinity
  }
  return {impact,pieces,reset}
}
