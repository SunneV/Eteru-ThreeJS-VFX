import * as T from 'three'
import {movingBatch} from './cathedralBatches.js'
import {smooth} from './stageProgress.js'

export function createChandelier(group,{S,R,rng,isMoonlit,materials}){
  const {ironMat,goldMat,crystalMat}=materials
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
    const up=new T.Vector3(0,1,0),direction=new T.Vector3()
    for(let c=0;c<4;c++){
      const a=c*Math.PI*0.5+Math.PI*0.25
      const topX=Math.cos(a)*0.35*chandScale,topZ=Math.sin(a)*0.35*chandScale
      const botX=Math.cos(a)*0.95*chandScale,botZ=Math.sin(a)*0.95*chandScale
      const dx=botX-topX,dy=restOffsetY,dz=botZ-topZ
      const len=Math.hypot(dx,dy,dz)
      const ch=new T.Mesh(new T.CylinderGeometry(0.032*chandScale,0.032*chandScale,len,6),ironMat)
      ch.position.set((topX+botX)*0.5,dy*0.5,(topZ+botZ)*0.5)
      ch.quaternion.setFromUnitVectors(up,direction.set(dx,dy,dz).normalize())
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
    const a=c*Math.PI*0.25,dx=Math.cos(a),dz=Math.sin(a)
    const shard=new T.Object3D()
    shard.scale.set(0.7,1.8,0.7)
    shard.position.set(dx*(isMoonlit?1.08:0.95)*chandScale,-0.22*chandScale,dz*(isMoonlit?1.08:0.95)*chandScale)
    crystals.push({mesh:shard,basePos:shard.position.clone(),dx,dz,velY:(0.5+rng()*1.2)*R})
  }
  const syncCrystals=movingBatch(chandBody,new T.OctahedronGeometry(0.16*chandScale),crystalMat,crystals)
  const coreCrystal=new T.Mesh(new T.OctahedronGeometry(0.28*chandScale,0),crystalMat)
  coreCrystal.scale.set(0.8,1.7,0.8)
  coreCrystal.position.y=-0.35*chandScale
  chandBody.add(coreCrystal)

  let liveChandY=pivotY+restOffsetY

  const dropGravity=4.9*S
  const impactTime=Math.sqrt((restOffsetY-floorOffsetY)/dropGravity)
  const crystalRest=Math.max(.8,1.8/2.6,...crystals.map(c=>c.velY/(3.5*S)))
  let lastCrystalAge

  function updateCrystals(hitAge){
    const phase=Math.min(hitAge,crystalRest)
    if(lastCrystalAge===phase)return
    lastCrystalAge=phase
    if(hitAge<0){
      for(const c of crystals){
        c.mesh.position.copy(c.basePos)
        c.mesh.rotation.set(0,0,0)
      }
    }else{
      const spread=hitAge>0?Math.min(1.8*S,hitAge*2.6*S):0
      const spin=Math.min(hitAge,.8)
      for(const c of crystals){
        c.mesh.position.set(
          c.basePos.x+c.dx*spread,
          c.basePos.y+Math.max(0,c.velY*hitAge-3.5*S*hitAge*hitAge),
          c.basePos.z+c.dz*spread
        )
        c.mesh.rotation.set(spin*4,spin*3,spin*2)
      }
    }
    syncCrystals()
  }

  function update(t,dropAt){
    // Chandelier swing, chain snap & dramatic floor drop
    const ageDrop=dropAt!=null?t-dropAt:-1
    const droppedChandelier=ageDrop>=0
    if(!droppedChandelier){
      for(const ch of chains)ch.visible=true
      chandPivot.rotation.z=0.025*Math.sin(t*1.4)
      chandPivot.rotation.x=0.015*Math.cos(t*1.1)
      chandBody.position.set(0,restOffsetY,0)
      chandBody.rotation.set(0,t*0.12,0)
      liveChandY=pivotY+restOffsetY
      updateCrystals(-1)
    }else{
      for(const ch of chains)ch.visible=false
      const dt=Math.min(ageDrop,1.8)
      const dropY=Math.max(floorOffsetY,restOffsetY-dropGravity*dt*dt)
      const hitAge=Math.max(0,ageDrop-impactTime)
      const tilt=(1-smooth(hitAge/.3))*dt
      chandPivot.rotation.set(0,0,0)
      chandBody.position.set(0,dropY,0)
      chandBody.rotation.set(Math.min(0.45,tilt*0.4),(dropAt+dt)*0.12,Math.min(0.34,tilt*0.3))
      liveChandY=pivotY+dropY
      updateCrystals(hitAge)
    }
    return droppedChandelier
  }
  return {group:chandPivot,update,get height(){return liveChandY}}
}
