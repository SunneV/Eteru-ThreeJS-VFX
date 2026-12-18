// Gothic dungeon nave stage with 6 ribbed columns, destructible pillars,
// stone vault arches, cracking floor slabs, iron chains + crystal chandelier,
// and warm amber braziers. Pure deterministic update(tSim, outcome, events).
import * as T from 'three'
import {lcg} from '../core/rng.js'

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const smooth=(x)=>{const u=clamp(x,0,1);return u*u*(3-2*u)}

function disposeGroupTree(root){
  const resources=new Set()
  root.traverse(obj=>{
    if(obj.geometry)resources.add(obj.geometry)
    if(!obj.material)return
    for(const m of [].concat(obj.material)){
      resources.add(m)
      for(const field of Object.values(m))if(field?.isTexture)resources.add(field)
    }
  })
  resources.forEach(r=>r.dispose())
  root.removeFromParent()
}

export function createDungeonHall(params={},opts={}){
  const seed=(params.seed??opts.seed??1337)>>>0
  const rng=lcg(seed)
  const group=new T.Group()
  group.name='stage_dungeon_hall'

  const stoneDark=new T.MeshStandardMaterial({color:0x1b1e28,roughness:0.86,metalness:0.12})
  const stoneMid=new T.MeshStandardMaterial({color:0x2a2f3d,roughness:0.78,metalness:0.16})
  const stoneSlab=new T.MeshPhysicalMaterial({color:0x202533,roughness:0.28,metalness:0.18,clearcoat:0.35,clearcoatRoughness:0.28})
  const ironMat=new T.MeshStandardMaterial({color:0x22252c,roughness:0.44,metalness:0.82})
  const goldMat=new T.MeshStandardMaterial({color:0xc29246,roughness:0.3,metalness:0.82})
  const crystalMat=new T.MeshPhysicalMaterial({
    color:0xa8e8ff,emissive:0x3898dd,emissiveIntensity:1.15,
    roughness:0.12,metalness:0.1,transmission:0.35,transparent:true,opacity:0.9
  })
  const emberMat=new T.MeshStandardMaterial({color:0xffaa44,emissive:0xff6611,emissiveIntensity:2.6,roughness:0.2})
  const crackMat=new T.MeshStandardMaterial({color:0x0a0b10,emissive:0xff6a22,emissiveIntensity:0.0,roughness:0.5,transparent:true,opacity:0})

  // Nave floor base + reflective center slabs
  const baseFloor=new T.Mesh(new T.BoxGeometry(22,0.4,26),stoneDark)
  baseFloor.position.set(0,-0.22,0)
  baseFloor.receiveShadow=true
  group.add(baseFloor)

  const floorSlabs=[]
  for(let rz=-4;rz<=4;rz++){
    for(let rx=-2;rx<=2;rx++){
      const w=1.78,d=2.12
      const slab=new T.Mesh(new T.BoxGeometry(w,0.06,d),Math.abs(rx)<=1?stoneSlab:stoneMid)
      const jitter=(rng()-0.5)*0.008
      slab.position.set(rx*1.86,0.01+jitter,rz*2.2)
      slab.receiveShadow=true
      group.add(slab)
      floorSlabs.push({
        mesh:slab,
        baseY:slab.position.y,
        baseRot:[0,0,0],
        tiltDir:[Math.sign(rx||((rng()-0.5)>0?1:-1))*(0.04+rng()*0.06),0,(rng()-0.5)*0.05],
        dist:Math.hypot(rx*1.86,rz*2.2)
      })
    }
  }

  // Center floor crack decals
  const crackMeshes=[]
  for(let i=0;i<10;i++){
    const ang=i*Math.PI*0.2+(rng()-0.5)*0.25
    const len=1.8+rng()*2.6
    const crack=new T.Mesh(new T.BoxGeometry(0.04+rng()*0.04,0.015,len),crackMat)
    crack.position.set(Math.cos(ang)*len*0.42,0.042,Math.sin(ang)*len*0.42)
    crack.rotation.y=-ang+Math.PI*0.5
    group.add(crack)
    crackMeshes.push(crack)
  }

  // Side low nave walls
  for(const sgn of [-1,1]){
    const wall=new T.Mesh(new T.BoxGeometry(0.65,7.4,24),stoneDark)
    wall.position.set(sgn*8.4,3.7,0)
    wall.receiveShadow=true
    group.add(wall)
  }

  // 6 ribbed gothic stone columns (3 left, 3 right) + stone vault arches
  const pillarPositions=[
    [-5.2,-5.4],[5.2,-5.4],
    [-5.2,0.0],[5.2,0.0],
    [-5.2,5.4],[5.2,5.4]
  ]
  const destructSet=new Set(Array.isArray(params.destructiblePillars)?params.destructiblePillars:[2,3])
  const pillars=[]

  for(const [idx,[px,pz]] of pillarPositions.entries()){
    const colRoot=new T.Group()
    colRoot.name='pillar_'+idx
    colRoot.position.set(px,0,pz)
    group.add(colRoot)

    // Plinth & lower intact shaft
    const plinth=new T.Mesh(new T.BoxGeometry(1.18,0.52,1.18),stoneMid)
    plinth.position.y=0.26
    plinth.castShadow=true;plinth.receiveShadow=true
    colRoot.add(plinth)

    const lowerShaft=new T.Mesh(new T.CylinderGeometry(0.42,0.46,2.15,10),stoneMid)
    lowerShaft.position.y=1.58
    lowerShaft.castShadow=true;lowerShaft.receiveShadow=true
    colRoot.add(lowerShaft)

    // Ribbed flutes around lower shaft
    for(let r=0;r<6;r++){
      const a=r*Math.PI/3
      const rib=new T.Mesh(new T.CylinderGeometry(0.06,0.07,2.12,6),stoneDark)
      rib.position.set(Math.cos(a)*0.42,1.58,Math.sin(a)*0.42)
      colRoot.add(rib)
    }

    // Upper fracturing section
    const upperPivot=new T.Group()
    upperPivot.position.y=2.66
    colRoot.add(upperPivot)

    const upperShaft=new T.Mesh(new T.CylinderGeometry(0.4,0.42,2.85,10),stoneMid)
    upperShaft.position.y=1.42
    upperShaft.castShadow=true;upperShaft.receiveShadow=true
    upperPivot.add(upperShaft)

    const capital=new T.Mesh(new T.BoxGeometry(1.16,0.48,1.16),stoneDark)
    capital.position.y=2.98
    capital.castShadow=true
    upperPivot.add(capital)

    // Fracture debris chunks stored inside pillar (hidden until break)
    const debris=[]
    const inward=-Math.sign(px)
    for(let d=0;d<7;d++){
      const sz=0.14+rng()*0.22
      const chunk=new T.Mesh(new T.DodecahedronGeometry(sz,0),stoneMid)
      chunk.castShadow=true
      chunk.visible=false
      colRoot.add(chunk)
      debris.push({
        mesh:chunk,
        start:[inward*0.2,(2.4+rng()*1.4),((rng()-0.5)*0.4)],
        vel:[inward*(1.2+rng()*1.8),1.6+rng()*2.2,(rng()-0.5)*2.0],
        rotSpeed:[(rng()-0.5)*6,(rng()-0.5)*6,(rng()-0.5)*6],
        groundY:sz*0.65
      })
    }

    // Brazier sconce mounted on inner face of pillar
    const brazier=new T.Group()
    brazier.position.set(inward*0.66,2.15,0)
    colRoot.add(brazier)
    const bowl=new T.Mesh(new T.CylinderGeometry(0.24,0.12,0.22,8),ironMat)
    brazier.add(bowl)
    const flame=new T.Mesh(new T.ConeGeometry(0.14,0.34,7),emberMat)
    flame.position.y=0.2
    brazier.add(flame)

    pillars.push({
      index:idx,
      destructible:destructSet.has(idx),
      inward,
      root:colRoot,
      upperPivot,
      debris,
      flame
    })
  }

  // Stone vault arches spanning left-to-right at z = -5.4, 0, +5.4
  for(const pz of [-5.4,0,5.4]){
    const arch=new T.Mesh(new T.TorusGeometry(5.2,0.34,8,24,Math.PI),stoneDark)
    arch.position.set(0,5.6,pz)
    arch.castShadow=true
    group.add(arch)
  }

  // Warm amber brazier lights (2 central aisle point lights)
  const brazierLights=[]
  for(const bz of [-2.7,2.7]){
    const pl=new T.PointLight(0xff8c38,params.brazierIntensity??4.5,14,1.6)
    pl.position.set(0,3.2,bz)
    group.add(pl)
    brazierLights.push({light:pl,base:params.brazierIntensity??4.5,phase:bz})
  }

  // Iron chains + crystal chandelier at nave center
  const chandPivot=new T.Group()
  chandPivot.name='chandelier'
  chandPivot.position.set(0,8.4,0)
  group.add(chandPivot)

  const chain=new T.Mesh(new T.CylinderGeometry(0.035,0.035,2.6,6),ironMat)
  chain.position.y=-1.3
  chandPivot.add(chain)

  const chandBody=new T.Group()
  chandBody.position.y=-2.65
  chandPivot.add(chandBody)

  const ring1=new T.Mesh(new T.TorusGeometry(0.95,0.055,8,20),goldMat)
  ring1.rotation.x=Math.PI*0.5
  chandBody.add(ring1)
  const ring2=new T.Mesh(new T.TorusGeometry(0.55,0.04,8,16),ironMat)
  ring2.rotation.x=Math.PI*0.5
  ring2.position.y=0.35
  chandBody.add(ring2)

  const crystals=[]
  for(let c=0;c<8;c++){
    const a=c*Math.PI*0.25
    const shard=new T.Mesh(new T.OctahedronGeometry(0.16,0),crystalMat)
    shard.scale.set(0.7,1.8,0.7)
    shard.position.set(Math.cos(a)*0.95,-0.22,Math.sin(a)*0.95)
    chandBody.add(shard)
    crystals.push({mesh:shard,basePos:shard.position.clone(),angle:a,velY:0.5+rng()*1.2})
  }
  const coreCrystal=new T.Mesh(new T.OctahedronGeometry(0.28,0),crystalMat)
  coreCrystal.scale.set(0.8,1.7,0.8)
  coreCrystal.position.y=-0.35
  chandBody.add(coreCrystal)

  let fractured=false
  let droppedChandelier=false

  function update(tSim=0,outcome=null,events=[]){
    const t=Math.max(0,tSim)
    const evBreak=Array.isArray(events)?events.find(e=>e.type==='break'):null
    const breakAt=params.breakAt??(outcome?.result==='break'?outcome.breakAt:null)??evBreak?.t??null
    const dropAt=params.chandelierDropAt??(breakAt!=null?breakAt+0.35:null)

    const ageBreak=breakAt!=null?t-breakAt:-1
    fractured=ageBreak>=0
    const fracProg=fractured?smooth(ageBreak/0.65):0

    // Pillar fracture & tilt (pure function of ageBreak)
    for(const p of pillars){
      p.flame.scale.setScalar(0.92+0.12*Math.sin(t*11.3+p.index))
      if(!p.destructible){
        p.upperPivot.rotation.set(0,0,0)
        p.upperPivot.position.set(0,2.66,0)
        for(const d of p.debris)d.mesh.visible=false
        continue
      }
      if(!fractured){
        p.upperPivot.rotation.set(0,0,0)
        p.upperPivot.position.set(0,2.66,0)
        for(const d of p.debris)d.mesh.visible=false
      }else{
        p.upperPivot.rotation.z=-p.inward*fracProg*0.42
        p.upperPivot.rotation.x=(p.index%2===0?1:-1)*fracProg*0.14
        p.upperPivot.position.set(p.inward*fracProg*0.35,2.66-fracProg*0.58,0)
        for(const d of p.debris){
          d.mesh.visible=true
          const dt=Math.min(ageBreak,1.6)
          const px=d.start[0]+d.vel[0]*dt
          const py=Math.max(d.groundY,d.start[1]+d.vel[1]*dt-4.9*dt*dt)
          const pz=d.start[2]+d.vel[2]*dt
          d.mesh.position.set(px,py,pz)
          d.mesh.rotation.set(d.rotSpeed[0]*dt,d.rotSpeed[1]*dt,d.rotSpeed[2]*dt)
        }
      }
    }

    // Floor cracks & center slab heave
    crackMat.opacity=fractured?fracProg*0.9:0
    crackMat.emissiveIntensity=fractured?0.9*Math.exp(-ageBreak*0.45):0
    for(const s of floorSlabs){
      if(!fractured||s.dist>4.6){
        s.mesh.position.y=s.baseY
        s.mesh.rotation.set(0,0,0)
      }else{
        const k=fracProg*(1-s.dist/5.2)
        s.mesh.position.y=s.baseY-k*0.04
        s.mesh.rotation.set(s.tiltDir[0]*k,0,s.tiltDir[2]*k)
      }
    }

    // Chandelier swing & drop
    const ageDrop=dropAt!=null?t-dropAt:-1
    droppedChandelier=ageDrop>=0
    if(!droppedChandelier){
      chandPivot.rotation.z=0.025*Math.sin(t*1.4)
      chandPivot.rotation.x=0.015*Math.cos(t*1.1)
      chandBody.position.set(0,-2.65,0)
      chandBody.rotation.set(0,t*0.12,0)
      for(const c of crystals){
        c.mesh.position.copy(c.basePos)
        c.mesh.rotation.set(0,0,0)
      }
    }else{
      const dt=Math.min(ageDrop,1.8)
      const dropY=Math.max(-8.15,-2.65-4.9*dt*dt)
      const hitAge=Math.max(0,ageDrop-1.06)
      chandBody.position.set(0,dropY,0)
      chandBody.rotation.set(Math.min(0.45,dt*0.4),t*0.12,Math.min(0.32,dt*0.28))
      for(const c of crystals){
        const spread=hitAge>0?Math.min(1.6,hitAge*2.4):0
        c.mesh.position.set(
          c.basePos.x+Math.cos(c.angle)*spread,
          c.basePos.y+Math.max(0,c.velY*hitAge-3.5*hitAge*hitAge),
          c.basePos.z+Math.sin(c.angle)*spread
        )
        c.mesh.rotation.set(hitAge*4,hitAge*3,hitAge*2)
      }
    }

    // Brazier flicker
    for(const b of brazierLights){
      b.light.intensity=b.base*(0.92+0.08*Math.sin(t*7.4+b.phase))
    }
  }

  update(0,null,[])

  return {
    group,
    preset:'dungeon-hall',
    get fractured(){return fractured},
    get droppedChandelier(){return droppedChandelier},
    update,
    dispose:()=>disposeGroupTree(group)
  }
}
