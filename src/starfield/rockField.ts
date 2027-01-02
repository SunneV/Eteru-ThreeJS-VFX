import * as T from 'three'
import {mulberry32} from '../core/rng.js'
import {disposeTree} from '../core/dispose.js'
import {noiseVolume} from '../core/volume.js'
import {basalt} from './rockMaterial.js'
import {rockSurface} from './rockSurface.js'
import {rockChips} from './rockChips.js'

function batch(root,geometry,material,size){
  const mesh=new T.InstancedMesh(geometry,material,size)
  geometry.deleteAttribute('uv')
  for(const name of ['geology','scorch']){
    const attribute=new T.InstancedBufferAttribute(new Float32Array(size*4),4)
    geometry.setAttribute(name,attribute.setUsage(T.DynamicDrawUsage))
  }
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=mesh.visible=false
  mesh.count=0
  root.add(mesh)
  return mesh
}

function finish(mesh,n){
  mesh.count=n
  mesh.visible=!!n
  if(!n)return
  mesh.instanceMatrix.needsUpdate=true
  mesh.geometry.attributes.geology.needsUpdate=true
}

function spin(matrix,rock,time){
  const phase=rock.phase??0,angle=phase+time*(rock.spin??0)
  matrix.rotation.set(angle,phase,angle*.39)
}

export function rockField(scene,quality){
  const root=new T.Group(),matrix=new T.Object3D()
  root.name='Navigable asteroid belt'
  scene.add(root)
  const volume=noiseVolume({T,jumpRng:mulberry32})
  volume.minFilter=T.LinearMipmapLinearFilter
  volume.generateMipmaps=true
  const bridge=new T.Vector4(),pilotView=new T.Vector3()
  const time={value:0},gateDepth={value:0},material=basalt(volume,bridge,time,gateDepth)
  const compact=quality.level==='eco'||quality.level==='low'
  const rocks=batch(root,new T.SphereGeometry(1,compact?18:32,compact?11:19),material,44)
  const chips=batch(root,new T.IcosahedronGeometry(1,compact?0:1),material,128)
  const debris=rockChips(chips.instanceMatrix.count,quality)
  const scars=Array.from({length:rocks.instanceMatrix.count},()=>new T.Vector3())
  const rebuild=rockSurface(),cutBodies=new Map()
  let last

  function release(rock,body){
    body.mesh.removeFromParent()
    body.mesh.geometry.dispose()
    body.mesh.dispose()
    cutBodies.delete(rock)
  }

  function reset(){
    for(const [rock,body] of cutBodies)release(rock,body)
    debris.reset()
    for(const scar of scars)scar.setScalar(0)
    last=null
  }

  function excavate(rock){
    let body=cutBodies.get(rock)
    if(!body){
      body={}
      cutBodies.set(rock,body)
    }
    const geometry=rebuild(rock,body,quality.density===undefined?compact:quality.density<.5)
    if(geometry){
      const params=new T.InstancedBufferAttribute(new Float32Array([rock.phase??0,rock.radius,0,-1]),4)
      geometry.setAttribute('geology',params)
      // Keep the basalt shader and identity instance shared across both
      // topologies. Move the body via its matrix, never upload its vertices
      // again until another impact actually changes the solid.
      if(!body.mesh){
        const mesh=body.mesh=new T.InstancedMesh(geometry,material,1)
        mesh.boundingSphere=new T.Sphere(new T.Vector3(),1.02)
        mesh.matrixAutoUpdate=false
        mesh.name='Excavated asteroid '+rock.id
        root.add(mesh)
      }else{
        body.mesh.geometry.dispose()
        body.mesh.geometry=geometry
      }
      body.mesh.visible=!!geometry.index.count
    }
    body.mesh.matrix.copy(matrix.matrix)
    body.mesh.matrixWorldNeedsUpdate=true
  }

  function impact(event,battle){
    const rock=battle.rocks[event.rock],site=event.entryHit?.point??event.point
    if(!rock||!site)return
    if(!rock.cuts?.length&&scars[rock.id]){
      spin(matrix,rock,event.time)
      scars[rock.id].set(site.x-rock.x,(site.y??0)-(rock.y??0),site.z-rock.z)
        .normalize().applyQuaternion(matrix.quaternion.invert())
    }
    debris.impact(event,rock,battle.seed)
  }

  function draw(battle,events,camera,clearance=0){
    gateDepth.value=clearance
    root.visible=!!battle?.rocks
    if(!root.visible){
      if(last)reset()
      return
    }
    const pilot=battle.units?.[0]
    bridge.w=0
    if(pilot?.hp>0){
      pilotView.copy(pilot).applyMatrix4(camera.matrixWorldInverse)
      bridge.set(pilotView.x,pilotView.y,pilotView.z,Math.max(pilot.radius,pilot.rise))
    }
    if(last!==battle){
      if(last)reset()
      last=battle
    }
    for(const e of events)if(e.type==='rockHit'||e.type==='debrisHit'||e.type==='collision')impact(e,battle)
    const now=time.value=battle.time
    if(cutBodies.size)for(const [rock,body] of cutBodies){
      if(!rock.hp||!rock.cuts?.length||battle.rocks[rock.id]!==rock)release(rock,body)
    }
    let n=0
    for(const rock of battle.rocks){
      if(!rock.hp||n>=rocks.instanceMatrix.count)continue
      matrix.position.set(rock.x,rock.y??0,rock.z)
      spin(matrix,rock,now)
      matrix.scale.setScalar(rock.radius)
      matrix.updateMatrix()
      if(rock.cuts?.length){
        excavate(rock)
        continue
      }
      rocks.setMatrixAt(n,matrix.matrix)
      const scar=scars[rock.id]
      const heat=rock.struck===undefined?0:Math.exp(-5*(now-rock.struck))
      rocks.geometry.attributes.geology.setXYZW(n,rock.phase??0,rock.radius,0,rock.stone?0:-2)
      rocks.geometry.attributes.scorch.setXYZW(n++,scar.x,scar.y,scar.z,heat)
    }
    finish(rocks,n)
    if(n)rocks.geometry.attributes.scorch.needsUpdate=true
    n=0
    for(const piece of debris.pieces){
      const t=now-piece.start
      if(t<0||t>=piece.life)continue
      const size=piece.size*(1-(t/piece.life)**3)
      matrix.position.set(piece.x+t*piece.dx,piece.y+t*piece.dy,piece.z+t*piece.dz)
      matrix.rotation.set(piece.angle+t*piece.spin,t*2,piece.angle-t*piece.spin*.73)
      matrix.scale.set(size*piece.width,size,size*1.42)
      matrix.updateMatrix()
      chips.setMatrixAt(n,matrix.matrix)
      chips.geometry.attributes.geology.setXYZW(n++,piece.angle,piece.size,piece.heat*Math.exp(-t*3),1)
    }
    finish(chips,n)
  }
  return {draw,dispose(){
    reset()
    volume.dispose()
    disposeTree(root)
  }}
}
