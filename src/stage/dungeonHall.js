// Gothic dungeon nave & Moonlit Gothic Cathedral stage with ribbed columns,
// pointed vault arches, reflective blue-slate floor, volumetric moonlight shaft,
// wrought-iron chandelier on 4 chains, and deterministic multi-stage destruction
// (pillar graze, pillar break, chandelier drop, ceiling shatter + 40 boulders,
// gravity levitation pull & outward blast). Pure f(tSim, outcome, events).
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

function createPointedArchHalf(spanHalf,apexY,baseY,thick,mat,sideSign){
  // Curved Gothic pointed half-arch from (sideSign * spanHalf, baseY) to (0, apexY)
  const pts=[]
  const segs=12
  for(let i=0;i<=segs;i++){
    const u=i/segs
    const x=sideSign*spanHalf*(1-Math.pow(u,1.25))
    const y=baseY+(apexY-baseY)*Math.sin(u*Math.PI*0.5)
    pts.push(new T.Vector3(x,y,0))
  }
  const curve=new T.CatmullRomCurve3(pts)
  return new T.Mesh(new T.TubeGeometry(curve,14,thick,6,false),mat)
}

export function createDungeonHall(params={},opts={}){
  const seed=(params.seed??opts.seed??1337)>>>0
  const rng=lcg(seed)
  const isMoonlit=params.mood==='moonlit'
  const S=Math.max(0.5,Number(params.hallScale??1.0))
  const R=1+(S-1)*0.48
  const showBraziers=params.braziers!==undefined?Boolean(params.braziers):!isMoonlit
  const group=new T.Group()
  group.name='stage_dungeon_hall'

  const stoneDark=new T.MeshStandardMaterial({
    color:isMoonlit?0x223352:0x1b1e28,
    roughness:isMoonlit?0.80:0.86,
    metalness:isMoonlit?0.16:0.12
  })
  const stoneMid=new T.MeshStandardMaterial({
    color:isMoonlit?0x2e456b:0x2a2f3d,
    roughness:isMoonlit?0.72:0.78,
    metalness:isMoonlit?0.18:0.16
  })
  const stoneRib=new T.MeshStandardMaterial({
    color:isMoonlit?0x3b5682:0x222634,
    roughness:isMoonlit?0.64:0.78,
    metalness:isMoonlit?0.20:0.16
  })
  const stoneSlab=new T.MeshPhysicalMaterial({
    color:isMoonlit?0x2c4164:0x202533,
    roughness:isMoonlit?0.24:0.28,
    metalness:isMoonlit?0.20:0.18,
    clearcoat:isMoonlit?0.45:0.35,
    clearcoatRoughness:isMoonlit?0.22:0.28
  })
  const ironMat=new T.MeshStandardMaterial({color:0x1f232b,roughness:0.44,metalness:0.84})
  const goldMat=new T.MeshStandardMaterial({color:isMoonlit?0x9aaec8:0xc29246,roughness:0.3,metalness:0.82})
  const crystalMat=new T.MeshPhysicalMaterial({
    color:isMoonlit?0xbceeff:0xa8e8ff,
    emissive:isMoonlit?0x50b8ff:0x3898dd,
    emissiveIntensity:isMoonlit?1.35:1.15,
    roughness:0.12,metalness:0.1,transmission:0.35,transparent:true,opacity:0.9
  })
  const emberMat=new T.MeshStandardMaterial({color:0xffaa44,emissive:0xff6611,emissiveIntensity:2.6,roughness:0.2})
  const crackMat=new T.MeshStandardMaterial({
    color:0x0a0b10,
    emissive:isMoonlit?0x38d8ff:0xff6a22,
    emissiveIntensity:0.0,
    roughness:0.45,
    transparent:true,
    opacity:0
  })
  const archCrackMat=new T.MeshStandardMaterial({
    color:0x0a1424,
    emissive:0x38e0ff,
    emissiveIntensity:0.0,
    roughness:0.35,
    transparent:true,
    opacity:0
  })
  const boulderMat=new T.MeshStandardMaterial({
    color:isMoonlit?0x111a2c:0x1f2430,
    roughness:0.82,
    metalness:0.18
  })

  // Nave floor base + reflective center slabs
  const baseFloor=new T.Mesh(new T.BoxGeometry(24*S,0.4*R,36*S),stoneDark)
  baseFloor.position.set(0,-0.22*R,0)
  baseFloor.receiveShadow=true
  group.add(baseFloor)

  const floorSlabs=[]
  const rzRange=isMoonlit?(S>1.3?7:5):4
  const rxRange=isMoonlit&&S>1.3?3:2
  const slabW=(1.78*S)*(2/rxRange)
  const slabD=(2.12*S)*(isMoonlit&&S>1.3?0.82:1)
  const stepX=(1.86*S)*(2/rxRange)
  const stepZ=(2.2*S)*(isMoonlit&&S>1.3?0.82:1)
  for(let rz=-rzRange;rz<=rzRange;rz++){
    for(let rx=-rxRange;rx<=rxRange;rx++){
      const slab=new T.Mesh(new T.BoxGeometry(slabW,0.06*R,slabD),Math.abs(rx)<=(rxRange-1)?stoneSlab:stoneMid)
      const jitter=(rng()-0.5)*0.008*R
      slab.position.set(rx*stepX,0.01+jitter,rz*stepZ)
      slab.receiveShadow=true
      group.add(slab)
      floorSlabs.push({
        mesh:slab,
        baseY:slab.position.y,
        tiltDir:[Math.sign(rx||((rng()-0.5)>0?1:-1))*(0.04+rng()*0.06),0,(rng()-0.5)*0.05],
        dist:Math.hypot(rx*stepX,rz*stepZ)
      })
    }
  }

  // Center floor crack decals
  for(let i=0;i<12;i++){
    const ang=i*Math.PI*(2/12)+(rng()-0.5)*0.22
    const len=(1.8+rng()*2.8)*S
    const crack=new T.Mesh(new T.BoxGeometry((0.04+rng()*0.04)*R,0.015*R,len),crackMat)
    crack.position.set(Math.cos(ang)*len*0.42,0.042*R,Math.sin(ang)*len*0.42)
    crack.rotation.y=-ang+Math.PI*0.5
    group.add(crack)
  }

  // Side low nave walls
  for(const sgn of [-1,1]){
    const wall=new T.Mesh(new T.BoxGeometry(0.7*R,(isMoonlit?9.2:7.4)*S,36*S),stoneDark)
    wall.position.set(sgn*(isMoonlit?8.8:8.4)*S,(isMoonlit?4.6:3.7)*S,-1.0*S)
    wall.receiveShadow=true
    group.add(wall)
  }

  // Ribbed gothic stone columns: 14 in large moonlit cathedral, 10 in standard moonlit, 6 in default dungeon mode
  const pillarPositions=isMoonlit
    ?(S>1.3
      ?[
        [-4.9*S,-14.4*S],[4.9*S,-14.4*S],
        [-4.9*S,-9.6*S],[4.9*S,-9.6*S],
        [-4.9*S,-4.8*S],[4.9*S,-4.8*S],
        [-4.9*S,0.0],[4.9*S,0.0],
        [-4.9*S,4.8*S],[4.9*S,4.8*S],
        [-4.9*S,9.6*S],[4.9*S,9.6*S],
        [-4.9*S,14.4*S],[4.9*S,14.4*S]
      ]
      :[
        [-4.8*S,-9.6*S],[4.8*S,-9.6*S],
        [-4.8*S,-4.8*S],[4.8*S,-4.8*S],
        [-4.8*S,0.0],[4.8*S,0.0],
        [-4.8*S,4.8*S],[4.8*S,4.8*S],
        [-4.8*S,9.6*S],[4.8*S,9.6*S]
      ])
    :[
      [-5.2*S,-5.4*S],[5.2*S,-5.4*S],
      [-5.2*S,0.0],[5.2*S,0.0],
      [-5.2*S,5.4*S],[5.2*S,5.4*S]
    ]

  const destructSet=new Set(Array.isArray(params.destructiblePillars)?params.destructiblePillars:(isMoonlit?(S>1.3?[6,7]:[4,5]):[2,3]))
  const grazeIndex=params.grazePillar??(isMoonlit?(S>1.3?7:3):2)
  const pillars=[]
  const lowerH=(isMoonlit?2.45:2.15)*S
  const upperPivotY=(isMoonlit?2.95:2.66)*S
  const upperH=(isMoonlit?3.35:2.85)*S

  for(const [idx,[px,pz]] of pillarPositions.entries()){
    const colRoot=new T.Group()
    colRoot.name='pillar_'+idx
    colRoot.position.set(px,0,pz)
    group.add(colRoot)

    // Plinth & lower intact shaft
    const plinth=new T.Mesh(new T.BoxGeometry(1.24*R,0.52*S,1.24*R),stoneMid)
    plinth.position.y=0.26*S
    plinth.castShadow=true;plinth.receiveShadow=true
    colRoot.add(plinth)

    const lowerShaft=new T.Mesh(new T.CylinderGeometry(0.42*R,0.46*R,lowerH,10),stoneMid)
    lowerShaft.position.y=0.52*S+lowerH*0.5
    lowerShaft.castShadow=true;lowerShaft.receiveShadow=true
    colRoot.add(lowerShaft)

    // Clustered ribbed Gothic flutes/colonnettes around lower shaft
    const ribCount=isMoonlit?8:6
    for(let r=0;r<ribCount;r++){
      const a=(r/ribCount)*Math.PI*2
      const rib=new T.Mesh(new T.CylinderGeometry(0.065*R,0.075*R,lowerH-0.02,6),stoneRib)
      rib.position.set(Math.cos(a)*0.43*R,0.52*S+lowerH*0.5,Math.sin(a)*0.43*R)
      colRoot.add(rib)
    }

    // Upper fracturing section
    const upperPivot=new T.Group()
    upperPivot.position.y=upperPivotY
    colRoot.add(upperPivot)

    const upperShaft=new T.Mesh(new T.CylinderGeometry(0.40*R,0.42*R,upperH,10),stoneMid)
    upperShaft.position.y=upperH*0.5
    upperShaft.castShadow=true;upperShaft.receiveShadow=true
    upperPivot.add(upperShaft)

    if(isMoonlit){
      for(let r=0;r<ribCount;r++){
        const a=(r/ribCount)*Math.PI*2
        const rib=new T.Mesh(new T.CylinderGeometry(0.055*R,0.065*R,upperH,6),stoneRib)
        rib.position.set(Math.cos(a)*0.40*R,upperH*0.5,Math.sin(a)*0.40*R)
        upperPivot.add(rib)
      }
    }

    const capital=new T.Mesh(new T.BoxGeometry(1.22*R,0.5*S,1.22*R),stoneDark)
    capital.position.y=upperH+0.15*S
    capital.castShadow=true
    upperPivot.add(capital)

    // Fracture debris chunks stored inside pillar (hidden until break)
    const debris=[]
    const inward=-Math.sign(px)
    for(let d=0;d<7;d++){
      const sz=(0.14+rng()*0.22)*R
      const chunk=new T.Mesh(new T.DodecahedronGeometry(sz,0),stoneMid)
      chunk.castShadow=true
      chunk.visible=false
      colRoot.add(chunk)
      debris.push({
        mesh:chunk,
        start:[inward*0.2*R,(2.4+rng()*1.4)*S,((rng()-0.5)*0.4)*R],
        vel:[inward*(1.2+rng()*1.8)*R,(1.6+rng()*2.2)*R,(rng()-0.5)*2.0*R],
        rotSpeed:[(rng()-0.5)*6,(rng()-0.5)*6,(rng()-0.5)*6],
        groundY:sz*0.65
      })
    }

    // Graze masonry chips (for pillarGrazeAt stage)
    const grazeChips=[]
    for(let g=0;g<10;g++){
      const sz=(0.06+rng()*0.11)*R
      const chip=new T.Mesh(new T.DodecahedronGeometry(sz,0),stoneRib)
      chip.visible=false
      colRoot.add(chip)
      grazeChips.push({
        mesh:chip,
        start:[inward*0.44*R,(1.8+rng()*1.4)*S,(rng()-0.5)*0.45*R],
        vel:[inward*(1.8+rng()*2.6)*R,(1.2+rng()*2.4)*R,(rng()-0.5)*3.2*R],
        rotSpeed:[(rng()-0.5)*10,(rng()-0.5)*10,(rng()-0.5)*10],
        groundY:sz*0.7
      })
    }

    let flame=null
    if(showBraziers){
      const brazier=new T.Group()
      brazier.position.set(inward*0.66*R,2.15*S,0)
      colRoot.add(brazier)
      const bowl=new T.Mesh(new T.CylinderGeometry(0.24*R,0.12*R,0.22*R,8),ironMat)
      brazier.add(bowl)
      flame=new T.Mesh(new T.ConeGeometry(0.14*R,0.34*R,7),emberMat)
      flame.position.y=0.2*R
      brazier.add(flame)
    }

    pillars.push({
      index:idx,
      px,
      pz,
      destructible:destructSet.has(idx),
      inward,
      root:colRoot,
      upperPivot,
      debris,
      grazeChips,
      flame
    })
  }

  // Vault arches & ceiling cracks
  const archCrackMeshes=[]
  if(isMoonlit){
    // Pointed Gothic groin-vault arches reaching Y = 9.2*S + apse bays receding into mist
    const archZs=(S>1.3?[-16.2,-14.4,-9.6,-4.8,0.0,4.8,9.6,14.4]:[-15.0,-12.6,-9.6,-4.8,0.0,4.8,9.6]).map(z=>z*S)
    for(const az of archZs){
      const bayGroup=new T.Group()
      bayGroup.position.set(0,0,az)
      group.add(bayGroup)

      const spanHalf=(az<=-12*S?4.2:4.9)*S
      const apexY=(az<=-12*S?8.5:9.2)*S
      const baseY=(az<=-12*S?5.2:6.3)*S
      const leftArch=createPointedArchHalf(spanHalf,apexY,baseY,0.26*R,stoneDark,-1)
      const rightArch=createPointedArchHalf(spanHalf,apexY,baseY,0.26*R,stoneDark,1)
      leftArch.castShadow=true;rightArch.castShadow=true
      bayGroup.add(leftArch,rightArch)

      // Glowing cyan crack rib along ceiling apex when shattered
      if(az>=-10*S&&az<=5*S){
        const crackLeft=createPointedArchHalf(spanHalf*0.62,apexY-0.05*S,apexY-1.6*S,0.055*R,archCrackMat,-1)
        const crackRight=createPointedArchHalf(spanHalf*0.62,apexY-0.05*S,apexY-1.6*S,0.055*R,archCrackMat,1)
        bayGroup.add(crackLeft,crackRight)
        archCrackMeshes.push(crackLeft,crackRight)
      }
    }
    // Longitudinal spine rib & groin diagonal ribs between bays
    const spineRib=new T.Mesh(new T.BoxGeometry(0.32*R,0.34*R,31*S),stoneDark)
    spineRib.position.set(0,9.2*S,-1.2*S)
    group.add(spineRib)
    for(const bz of (S>1.3?[-12.0,-7.2,-2.4,2.4,7.2,12.0]:[-7.2,-2.4,2.4,7.2]).map(v=>v*S)){
      for(const sgn of [-1,1]){
        const diag=new T.Mesh(new T.BoxGeometry(0.16*R,0.16*R,6.8*S),stoneRib)
        diag.position.set(sgn*2.4*S,7.75*S,bz)
        diag.rotation.z=sgn*0.52
        diag.rotation.y=sgn*0.68
        group.add(diag)
      }
    }
    // Dark vaulted apse backdrop + monumental moonlit Gothic Rose Window tracery
    const apseWall=new T.Mesh(new T.BoxGeometry(12.5*S,10.2*S,0.6*R),stoneDark)
    apseWall.position.set(0,5.0*S,-16.8*S)
    group.add(apseWall)

    const roseMat=new T.MeshBasicMaterial({color:0x689de8,transparent:true,opacity:0.22,side:T.DoubleSide})
    const roseDisc=new T.Mesh(new T.CircleGeometry(2.6*S,28),roseMat)
    roseDisc.position.set(0,5.6*S,-16.3*S)
    group.add(roseDisc)
    const roseRing=new T.Mesh(new T.TorusGeometry(2.6*S,0.14*R,8,28),stoneRib)
    roseRing.position.set(0,5.6*S,-16.25*S)
    group.add(roseRing)

    // Slanting volumetric moonlight shafts down the nave
    const moonBeamMat=new T.MeshBasicMaterial({
      color:0xa8d0ff,
      transparent:true,
      opacity:0.068,
      depthWrite:false,
      blending:T.AdditiveBlending,
      side:T.DoubleSide
    })
    const shaftZs=S>1.3?[-8*S,-1.2*S,5.8*S]:[-1.2*S]
    for(const [si,sz] of shaftZs.entries()){
      const moonBeam=new T.Mesh(new T.CylinderGeometry(0.95*R,3.2*R,14.5*S,24,1,true),moonBeamMat)
      moonBeam.position.set(-2.2*S,4.8*S,sz)
      moonBeam.rotation.z=-0.30
      moonBeam.rotation.x=-0.10
      moonBeam.name='moonlight_shaft'+(si?'_'+si:'')
      group.add(moonBeam)
    }

    // Cool silver-blue moonlit Gothic cathedral lighting (high readability of columns & vaults)
    const hemi=new T.HemisphereLight(0x8cb8f5,0x1d2b48,1.55)
    group.add(hemi)
    const moonDir=new T.DirectionalLight(0xc2deff,1.45)
    moonDir.position.set(-6.0*S,12.5*S,5.5*S)
    group.add(moonDir)
    const rimDir=new T.DirectionalLight(0x648cd0,0.65)
    rimDir.position.set(5.5*S,7.0*S,-9.0*S)
    group.add(rimDir)
  }else{
    // Original 3 stone vault arches spanning left-to-right at z = -5.4, 0, +5.4
    for(const pz of [-5.4,0,5.4]){
      const arch=new T.Mesh(new T.TorusGeometry(5.2*S,0.34*R,8,24,Math.PI),stoneDark)
      arch.position.set(0,5.6*S,pz*S)
      arch.castShadow=true
      group.add(arch)
      const crackArch=new T.Mesh(new T.TorusGeometry(5.08*S,0.06*R,6,20,Math.PI),archCrackMat)
      crackArch.position.set(0,5.6*S,pz*S)
      group.add(crackArch)
      archCrackMeshes.push(crackArch)
    }
  }

  // Warm amber brazier lights (when braziers enabled)
  const brazierLights=[]
  if(showBraziers){
    for(const bz of [-2.7*S,2.7*S]){
      const pl=new T.PointLight(0xff8c38,params.brazierIntensity??4.5,14*S,1.6)
      pl.position.set(0,3.2*S,bz)
      group.add(pl)
      brazierLights.push({light:pl,base:params.brazierIntensity??4.5,phase:bz})
    }
  }

  // Iron chains + crystal chandelier at nave center
  const chandPivot=new T.Group()
  chandPivot.name='chandelier'
  const chandScale=1+(S-1)*0.65
  const pivotY=(isMoonlit?9.2:8.4)*S
  const restOffsetY=(isMoonlit?-3.0:-2.65)*S
  const floorOffsetY=(isMoonlit?-8.85:-8.15)*S
  chandPivot.position.set(0,pivotY,0)
  group.add(chandPivot)

  const chains=[]
  if(isMoonlit){
    // 4 heavy wrought-iron suspension chains from ceiling anchors to outer chandelier ring
    for(let c=0;c<4;c++){
      const a=c*Math.PI*0.5+Math.PI*0.25
      const topX=Math.cos(a)*0.35*chandScale,topZ=Math.sin(a)*0.35*chandScale
      const botX=Math.cos(a)*0.95*chandScale,botZ=Math.sin(a)*0.95*chandScale
      const dx=botX-topX,dy=restOffsetY,dz=botZ-topZ
      const len=Math.hypot(dx,dy,dz)
      const ch=new T.Mesh(new T.CylinderGeometry(0.032*chandScale,0.032*chandScale,len,6),ironMat)
      ch.position.set((topX+botX)*0.5,dy*0.5,(topZ+botZ)*0.5)
      ch.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx,dy,dz).normalize())
      chandPivot.add(ch)
      chains.push(ch)
    }
  }else{
    const chain=new T.Mesh(new T.CylinderGeometry(0.035*chandScale,0.035*chandScale,2.6*S,6),ironMat)
    chain.position.y=-1.3*S
    chandPivot.add(chain)
    chains.push(chain)
  }

  const chandBody=new T.Group()
  chandBody.position.y=restOffsetY
  chandPivot.add(chandBody)

  const ring1=new T.Mesh(new T.TorusGeometry((isMoonlit?1.08:0.95)*chandScale,0.06*chandScale,8,20),isMoonlit?ironMat:goldMat)
  ring1.rotation.x=Math.PI*0.5
  chandBody.add(ring1)
  const ring2=new T.Mesh(new T.TorusGeometry(0.58*chandScale,0.042*chandScale,8,16),isMoonlit?goldMat:ironMat)
  ring2.rotation.x=Math.PI*0.5
  ring2.position.y=0.36*chandScale
  chandBody.add(ring2)

  const crystals=[]
  for(let c=0;c<8;c++){
    const a=c*Math.PI*0.25
    const shard=new T.Mesh(new T.OctahedronGeometry(0.16*chandScale,0),crystalMat)
    shard.scale.set(0.7,1.8,0.7)
    shard.position.set(Math.cos(a)*(isMoonlit?1.08:0.95)*chandScale,-0.22*chandScale,Math.sin(a)*(isMoonlit?1.08:0.95)*chandScale)
    chandBody.add(shard)
    crystals.push({mesh:shard,basePos:shard.position.clone(),angle:a,velY:(0.5+rng()*1.2)*R})
  }
  const coreCrystal=new T.Mesh(new T.OctahedronGeometry(0.28*chandScale,0),crystalMat)
  coreCrystal.scale.set(0.8,1.7,0.8)
  coreCrystal.position.y=-0.35*chandScale
  chandBody.add(coreCrystal)

  // 40 ceiling shatter boulders (for ceilingShatterAt & gravityPullAt..gravityReleaseAt)
  const boulders=[]
  const boulderGroup=new T.Group()
  boulderGroup.name='ceiling_boulders'
  group.add(boulderGroup)
  for(let b=0;b<40;b++){
    const rad=(0.18+rng()*0.28)*R
    const mesh=new T.Mesh(new T.DodecahedronGeometry(rad,0),boulderMat)
    mesh.castShadow=true
    mesh.visible=false
    boulderGroup.add(mesh)
    boulders.push({
      mesh,
      rad,
      groundY:rad*0.72,
      start:[(rng()-0.5)*7.8*S,(8.4+rng()*1.1)*S,(rng()-0.5)*11.5*S],
      fallVel:[(rng()-0.5)*1.2*S,-(1.2+rng()*2.6)*S,(rng()-0.5)*1.2*S],
      rotSpeed:[(rng()-0.5)*5,(rng()-0.5)*5,(rng()-0.5)*5],
      orbitBaseAngle:(b/40)*Math.PI*2+rng()*0.4,
      orbitSpeed:(b%2===0?1:-1)*(1.6+rng()*1.4),
      orbitRadius:(1.6+rng()*3.4)*(0.78*S),
      orbitHeightOffset:(rng()-0.5)*1.9*R,
      blastSpeed:(6.5+rng()*5.5)*(0.75*S),
      seed:rng()*6.28
    })
  }

  let fractured=false
  let grazedPillar=false
  let droppedChandelier=false
  let ceilingShattered=false
  let liveChandY=pivotY+restOffsetY

  const evalBallisticFall=(b,dt)=>{
    const g=4.9*S
    const vx=b.fallVel[0],vy0=b.fallVel[1],vz=b.fallVel[2]
    const rawY=b.start[1]+vy0*dt-g*dt*dt
    const px=b.start[0]+vx*dt
    const pz=b.start[2]+vz*dt
    if(rawY<=b.groundY){
      return {pos:[px,b.groundY,pz],vel:[vx*0.2,0,vz*0.2]}
    }
    return {pos:[px,rawY,pz],vel:[vx,vy0-2*g*dt,vz]}
  }

  const evalOrbitPos=(b,t,pullAt,releaseAt,gravCenter)=>{
    const span=Math.max(0.1,(releaseAt??(pullAt+2.5))-pullAt)
    const u=smooth((t-pullAt)/span)
    const ang=b.orbitBaseAngle+(t-pullAt)*b.orbitSpeed*(1+0.4*u)
    const r=b.orbitRadius*(1-0.38*u)
    const y=gravCenter[1]+b.orbitHeightOffset*(1-0.3*u)+Math.sin(ang*2+b.seed)*0.32
    return [
      gravCenter[0]+Math.cos(ang)*r,
      Math.max(b.groundY+0.35,y),
      gravCenter[2]+Math.sin(ang)*r
    ]
  }

  function update(tSim=0,outcome=null,events=[]){
    const t=Math.max(0,tSim)
    const evBreak=Array.isArray(events)?events.find(e=>e.type==='break'):null
    const breakAt=params.breakAt??(outcome?.result==='break'?outcome.breakAt:null)??evBreak?.t??null
    const dropAt=params.chandelierDropAt??(breakAt!=null?breakAt+0.35:null)
    const grazeAt=params.pillarGrazeAt??null
    const shatterAt=params.ceilingShatterAt??null
    const pullAt=params.gravityPullAt??null
    const releaseAt=params.gravityReleaseAt??null
    const gravCenter=Array.isArray(params.gravityCenter)?params.gravityCenter:[0,2.2,0]

    const ageBreak=breakAt!=null?t-breakAt:-1
    fractured=ageBreak>=0
    const fracProg=fractured?smooth(ageBreak/0.65):0

    const ageGraze=grazeAt!=null?t-grazeAt:-1
    grazedPillar=ageGraze>=0

    // Pillar fracture, graze chips & brazier flicker (pure function of tSim)
    for(const p of pillars){
      if(p.flame)p.flame.scale.setScalar(0.92+0.12*Math.sin(t*11.3+p.index))

      // Graze chips on target pillar
      if(p.index===grazeIndex&&grazedPillar){
        const dt=Math.min(ageGraze,1.8)
        for(const c of p.grazeChips){
          c.mesh.visible=true
          const cx=c.start[0]+c.vel[0]*dt
          const cy=Math.max(c.groundY,c.start[1]+c.vel[1]*dt-4.9*dt*dt)
          const cz=c.start[2]+c.vel[2]*dt
          c.mesh.position.set(cx,cy,cz)
          c.mesh.rotation.set(c.rotSpeed[0]*dt,c.rotSpeed[1]*dt,c.rotSpeed[2]*dt)
        }
      }else{
        for(const c of p.grazeChips)c.mesh.visible=false
      }

      if(!p.destructible||!fractured){
        p.upperPivot.rotation.set(0,0,0)
        p.upperPivot.position.set(0,upperPivotY,0)
        for(const d of p.debris)d.mesh.visible=false
      }else{
        p.upperPivot.rotation.z=-p.inward*fracProg*0.42
        p.upperPivot.rotation.x=(p.index%2===0?1:-1)*fracProg*0.14
        p.upperPivot.position.set(p.inward*fracProg*0.35*S,upperPivotY-fracProg*0.58*S,0)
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
    const activeFloorCrack=fractured||grazedPillar
    const floorCrackProg=fractured?fracProg:(grazedPillar?smooth(ageGraze/0.4)*0.45:0)
    crackMat.opacity=activeFloorCrack?floorCrackProg*0.9:0
    crackMat.emissiveIntensity=activeFloorCrack?(fractured?0.95*Math.exp(-Math.max(0,ageBreak)*0.45):0.65*Math.exp(-Math.max(0,ageGraze)*0.6)):0
    for(const s of floorSlabs){
      if(!fractured||s.dist>4.6*S){
        s.mesh.position.y=s.baseY
        s.mesh.rotation.set(0,0,0)
      }else{
        const k=fracProg*(1-s.dist/(5.2*S))
        s.mesh.position.y=s.baseY-k*0.04*S
        s.mesh.rotation.set(s.tiltDir[0]*k,0,s.tiltDir[2]*k)
      }
    }

    // Chandelier swing, chain snap & dramatic floor drop
    const ageDrop=dropAt!=null?t-dropAt:-1
    droppedChandelier=ageDrop>=0
    if(!droppedChandelier){
      for(const ch of chains)ch.visible=true
      chandPivot.rotation.z=0.025*Math.sin(t*1.4)
      chandPivot.rotation.x=0.015*Math.cos(t*1.1)
      chandBody.position.set(0,restOffsetY,0)
      chandBody.rotation.set(0,t*0.12,0)
      liveChandY=pivotY+restOffsetY
      for(const c of crystals){
        c.mesh.position.copy(c.basePos)
        c.mesh.rotation.set(0,0,0)
      }
    }else{
      for(const ch of chains)ch.visible=false
      const dt=Math.min(ageDrop,1.8)
      const gDrop=4.9*S
      const dropY=Math.max(floorOffsetY,restOffsetY-gDrop*dt*dt)
      const hitAge=Math.max(0,ageDrop-1.08)
      chandPivot.rotation.set(0,0,0)
      chandBody.position.set(0,dropY,0)
      chandBody.rotation.set(Math.min(0.45,dt*0.4),t*0.12,Math.min(0.34,dt*0.3))
      liveChandY=pivotY+dropY
      for(const c of crystals){
        const spread=hitAge>0?Math.min(1.8*S,hitAge*2.6*S):0
        c.mesh.position.set(
          c.basePos.x+Math.cos(c.angle)*spread,
          c.basePos.y+Math.max(0,c.velY*hitAge-3.5*S*hitAge*hitAge),
          c.basePos.z+Math.sin(c.angle)*spread
        )
        c.mesh.rotation.set(hitAge*4,hitAge*3,hitAge*2)
      }
    }

    // Ceiling shatter cracks + 40 boulders + gravity pull & release blast
    const ageShatter=shatterAt!=null?t-shatterAt:-1
    ceilingShattered=ageShatter>=0
    if(ceilingShattered){
      const glowProg=smooth(ageShatter/0.35)
      archCrackMat.opacity=glowProg*0.95
      archCrackMat.emissiveIntensity=1.6*glowProg*Math.exp(-Math.max(0,ageShatter-0.4)*0.22)
    }else{
      archCrackMat.opacity=0
      archCrackMat.emissiveIntensity=0
    }

    for(const b of boulders){
      if(!ceilingShattered){
        b.mesh.visible=false
        continue
      }
      b.mesh.visible=true
      if(pullAt==null||t<pullAt){
        const st=evalBallisticFall(b,ageShatter)
        b.mesh.position.set(st.pos[0],st.pos[1],st.pos[2])
        b.mesh.rotation.set(b.rotSpeed[0]*ageShatter,b.rotSpeed[1]*ageShatter,b.rotSpeed[2]*ageShatter)
      }else if(releaseAt==null||t<releaseAt){
        const dtPull=t-pullAt
        const atPull=evalBallisticFall(b,Math.max(0,pullAt-shatterAt))
        const orbit=evalOrbitPos(b,t,pullAt,releaseAt,gravCenter)
        const blend=smooth(dtPull/0.65)
        const decel=dtPull*Math.exp(-dtPull*3.2)*0.4
        const sx=atPull.pos[0]+atPull.vel[0]*decel
        const sy=Math.max(b.groundY,atPull.pos[1]+atPull.vel[1]*decel)
        const sz=atPull.pos[2]+atPull.vel[2]*decel
        b.mesh.position.set(
          sx+(orbit[0]-sx)*blend,
          sy+(orbit[1]-sy)*blend,
          sz+(orbit[2]-sz)*blend
        )
        const spin=dtPull*0.65
        b.mesh.rotation.set(b.rotSpeed[0]*spin,b.rotSpeed[1]*spin,b.rotSpeed[2]*spin)
      }else{
        const dtRel=Math.min(t-releaseAt,2.4)
        const relPos=evalOrbitPos(b,releaseAt,pullAt,releaseAt,gravCenter)
        const dx=relPos[0]-gravCenter[0],dy=relPos[1]-gravCenter[1]+0.45*S,dz=relPos[2]-gravCenter[2]
        const dLen=Math.hypot(dx,dy,dz)||1
        const vx=(dx/dLen)*b.blastSpeed
        const vy=(dy/dLen)*b.blastSpeed
        const vz=(dz/dLen)*b.blastSpeed
        const px=relPos[0]+vx*dtRel
        const rawY=relPos[1]+vy*dtRel-4.9*S*dtRel*dtRel
        const py=rawY<b.groundY?b.groundY+Math.abs(b.groundY-rawY)*0.3:rawY
        const pz=relPos[2]+vz*dtRel
        b.mesh.position.set(px,py,pz)
        b.mesh.rotation.set(b.rotSpeed[0]*t*1.6,b.rotSpeed[1]*t*1.6,b.rotSpeed[2]*t*1.6)
      }
    }

    // Brazier flicker
    for(const b of brazierLights){
      b.light.intensity=b.base*(0.92+0.08*Math.sin(t*7.4+b.phase))
    }
  }

  function getAnchor(name){
    if(name==='center')return [0,0,0]
    if(name==='chandelier')return [0,liveChandY,0]
    if(name==='ceiling')return [0,(isMoonlit?9.2:8.4)*S,0]
    if(typeof name==='string'&&name.startsWith('pillar_')){
      const idx=Number(name.slice(7))
      const p=Number.isInteger(idx)?pillars[idx]:null
      return p?[p.px,0,p.pz]:null
    }
    return null
  }

  update(0,null,[])

  return {
    group,
    preset:'dungeon-hall',
    get fractured(){return fractured},
    get grazedPillar(){return grazedPillar},
    get droppedChandelier(){return droppedChandelier},
    get ceilingShattered(){return ceilingShattered},
    getAnchor,
    update,
    dispose:()=>disposeGroupTree(group)
  }
}
