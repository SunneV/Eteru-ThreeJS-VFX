import * as T from 'three'
import {movingBatch} from './cathedralBatches.js'
import {smooth} from './stageProgress.js'

export function createNaveFloor(group,{S,R,rng,isMoonlit,materials}){
  const {stoneDark,stoneMid,stoneSlab,crackMat}=materials
  // Nave floor base + reflective center slabs
  const baseFloor=new T.Mesh(new T.BoxGeometry(24*S,0.4*R,36*S),stoneDark)
  baseFloor.position.set(0,-0.22*R,0)
  baseFloor.receiveShadow=true
  group.add(baseFloor)

  const floorSlabs=[]
  const slate=[],border=[]
  const rzRange=isMoonlit?(S>1.3?7:5):4
  const rxRange=isMoonlit&&S>1.3?3:2
  const slabW=(1.78*S)*(2/rxRange)
  const slabD=(2.12*S)*(isMoonlit&&S>1.3?0.82:1)
  const stepX=(1.86*S)*(2/rxRange)
  const stepZ=(2.2*S)*(isMoonlit&&S>1.3?0.82:1)
  for(let rz=-rzRange;rz<=rzRange;rz++){
    for(let rx=-rxRange;rx<=rxRange;rx++){
      const slab=new T.Object3D()
      const jitter=(rng()-0.5)*0.008*R
      slab.position.set(rx*stepX,0.01+jitter,rz*stepZ)
      slab.receiveShadow=true
      const data={
        mesh:slab,
        baseY:slab.position.y,
        tiltDir:[Math.sign(rx||((rng()-0.5)>0?1:-1))*(0.04+rng()*0.06),0,(rng()-0.5)*0.05],
        dist:Math.hypot(rx*stepX,rz*stepZ)
      }
      floorSlabs.push(data)
      const row=Math.abs(rx)<rxRange?slate:border
      row.push(data)
    }
  }

  const slabGeo=new T.BoxGeometry(slabW,0.06*R,slabD)
  const syncSlate=movingBatch(group,slabGeo,stoneSlab,slate)
  const syncBorder=movingBatch(group,slabGeo,stoneMid,border)
  let lastHeave=-1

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
  const wallGeo=new T.BoxGeometry(0.7*R,(isMoonlit?9.2:7.4)*S,36*S)
  for(const sgn of [-1,1]){
    const wall=new T.Mesh(wallGeo,stoneDark)
    wall.position.set(sgn*(isMoonlit?8.8:8.4)*S,(isMoonlit?4.6:3.7)*S,-1.0*S)
    wall.receiveShadow=true
    group.add(wall)
  }

  return function updateFloor(ageBreak,ageGraze,fracProg){
    const fractured=ageBreak>=0,grazedPillar=ageGraze>=0
    // Floor cracks & center slab heave
    const activeFloorCrack=fractured||grazedPillar
    const floorCrackProg=fractured?fracProg:(grazedPillar?smooth(ageGraze/0.4)*0.45:0)
    crackMat.opacity=activeFloorCrack?floorCrackProg*0.9:0
    crackMat.emissiveIntensity=activeFloorCrack?(fractured?0.95*Math.exp(-Math.max(0,ageBreak)*0.45):0.65*Math.exp(-Math.max(0,ageGraze)*0.6)):0
    if(fracProg!==lastHeave){
      for(const s of floorSlabs){
        const k=s.dist>4.6*S?0:fracProg*(1-s.dist/(5.2*S))
        s.mesh.position.y=s.baseY-k*0.04*S
        s.mesh.rotation.set(s.tiltDir[0]*k,0,s.tiltDir[2]*k)
      }
      syncSlate()
      syncBorder()
      lastHeave=fracProg
    }
    return activeFloorCrack
  }
}
