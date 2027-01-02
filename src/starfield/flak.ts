import {Color,InstancedMesh,LatheGeometry,MeshStandardMaterial,Object3D,Vector2,Vector3} from 'three'
import {mulberry32} from '../core/rng.js'
import {barrelLength} from './pointDefense.js'

const up=new Vector3(0,1,0)

// All housings on a ship share one draw. Their gimbals stay on the last
// intercept bearing until another target enters that port's arc.
export function flakBattery(group,ports){
  if(!ports?.length)return
  const lip=[[.92,-.98],[.92,-.15],[.66,.08],[.43,.14],[.43,1.52],[.52,1.6],[.52,barrelLength],[.29,barrelLength],[.29,1.1]]
  const geometry=new LatheGeometry(lip.map(([x,y])=>new Vector2(x,y)),8)
  const material=new MeshStandardMaterial({color:'#73848d',metalness:.63,roughness:.36,emissive:'#19150e'})
  const battery=new InstancedMesh(geometry,material,ports.length)
  battery.name='Point defense'
  group.add(battery)
  const mount=new Object3D(),aim=new Vector3()
  function pose(slot,point?,muzzle?){
    const port=ports[slot]
    mount.position.copy(port)
    mount.scale.setScalar(port.radius)
    if(point){
      group.worldToLocal(aim.copy(point)).sub(mount.position).normalize()
      group.localToWorld(muzzle.copy(port).addScaledVector(aim,barrelLength*port.radius))
    }else aim.set(.44,.8,Math.sign(port.z)*.38).normalize()
    mount.quaternion.setFromUnitVectors(up,aim)
    mount.updateMatrix()
    battery.setMatrixAt(slot,mount.matrix)
    battery.instanceMatrix.needsUpdate=true
  }
  for(let i=0;i<ports.length;i++)pose(i)
  // Port bounds never leave the parent hull, even after a hard slew.
  battery.computeBoundingSphere()
  battery.boundingSphere.radius+=.35
  return pose
}

// Two hot darts converge at the interception. A destroyed craft sheds
// fragments along its last velocity, including in the return leg.
export function flakSpray(pool,seed,quality){
  const muzzle=new Vector3(),end=new Vector3(),path=new Vector3(),side=new Vector3()
  const a=new Vector3(),b=new Vector3(),zero=new Vector3(),carry=new Vector3()
  const tint=new Color(),hot=new Color(1,.79,.34)
  return (actor,hit)=>{
    const {time,point,miss,kill}=hit
    end.copy(miss??point)
    if(actor.flak)actor.flak(hit.port,end,muzzle)
    else muzzle.copy(hit.origin)
    path.subVectors(end,muzzle)
    side.crossVectors(path,up).normalize().multiplyScalar(.09)
    if(actor.unit.id)tint.setRGB(1,.28,.09)
    else tint.setRGB(.45,.84,1)
    const travel=.04+.002*path.length()
    for(const sign of [-1,1]){
      a.copy(path).addScaledVector(side,sign)
      pool.add(muzzle,time,a,travel*1.52,zero,-1,zero,travel,tint,.082)
    }
    if(miss)return
    const next=mulberry32(seed^hit.serial)
    carry.copy(hit.drift).multiplyScalar(kill?.32:.52)
    const count=Math.ceil((kill?56:13)*(quality?.density??1))
    for(let i=0;i<count;i++){
      const y=2*next()-1,theta=next()*Math.PI*2,r=Math.sqrt(1-y*y)
      a.set(r*Math.cos(theta),y,r*Math.sin(theta)).multiplyScalar((kill?6:3)*(.32+next()))
      b.copy(a).multiplyScalar(1.47*next())
      if(kill)tint.setRGB(1,.13,.025).lerp(hot,next()**2)
      const life=(kill?.92:.33)*(.34+next())
      pool.add(end,time+travel,a,life,b,0,carry,0,tint,.024+.061*next()**3)
    }
  }
}
