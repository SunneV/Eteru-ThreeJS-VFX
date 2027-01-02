import {lerp,smoothstep} from '../shared.js'

function bindThreads(T,{threads,needles},{steps,harmonics,hasSockets,rad},frame){
  const {vA,vMid,vSide1,vSide2,vAxis,vUp,dummy}=frame
  const vP0=new T.Vector3(),vP1=new T.Vector3(),vDir=new T.Vector3(),vPerp=new T.Vector3()
  const samples=Float64Array.from({length:steps+1},(_,i)=>i/steps)
  const wave=samples.map(u=>Math.sin(u*Math.PI*harmonics))
  const stitchCount=threads.length

  return function updateThreads(st,snapPhase,tension,effRad,cageHalf){
    const ribbonHalfW=(0.026+0.022*tension)*(1+0.9*Math.sin(snapPhase*Math.PI))
    const bx=vSide2.x*ribbonHalfW,by=vSide2.y*ribbonHalfW,bz=vSide2.z*ribbonHalfW
    // Build hyperboloid crossing threads & needles
    const twistAngle=2.15 // ~123 deg hyperboloid waist twist
    for(let i=0;i<stitchCount;i++){
      const th=threads[i]
      const baseAng=th.angle+st.t*0.28
      const stitchStart=th.start
      const drawProg=smoothstep(stitchStart,stitchStart+0.18,st.p)
      th.mesh.visible=drawProg>0.01&&st.env>0.01

      if(hasSockets&&i%2===0){
        // Alternating threads anchor directly back to the caster's staff tip!
        vP0.copy(vA)
      }else{
        const a0=baseAng
        const r0=effRad*(hasSockets?0.72:1)
        vP0.copy(vMid).addScaledVector(vAxis,-cageHalf)
          .addScaledVector(vSide1,Math.cos(a0)*r0)
          .addScaledVector(vSide2,Math.sin(a0)*r0)
      }
      const a1=baseAng+twistAngle*(i%2===0?1:-1)
      vP1.copy(vMid).addScaledVector(vAxis,cageHalf)
        .addScaledVector(vSide1,Math.cos(a1)*effRad)
        .addScaledVector(vSide2,Math.sin(a1)*effRad)

      vDir.subVectors(vP1,vP0)
      const segLen=Math.max(0.05,vDir.length())
      vDir.divideScalar(segLen)
      vPerp.crossVectors(vDir,vAxis)
      if(vPerp.lengthSq()<1e-5)vPerp.copy(vSide1)
      else vPerp.normalize()

      const vibAmp=(0.085*tension+0.03*(1-drawProg))*Math.min(1.4,rad)
      const oscillation=Math.cos(st.t*26.0+th.phaseOffset)

      const positions=th.rib.posAttr.array
      for(let s=0;s<=steps;s++){
        const u=samples[s]*drawProg
        const px=lerp(vP0.x,vP1.x,u)
        const py=lerp(vP0.y,vP1.y,u)
        const pz=lerp(vP0.z,vP1.z,u)
        // Standing acoustic wave sin(n*pi*u)*cos(omega*t)
        const displacement=(drawProg===1?wave[s]:Math.sin(u*Math.PI*harmonics))*oscillation*vibAmp
        const wx=px+vPerp.x*displacement
        const wy=py+vPerp.y*displacement
        const wz=pz+vPerp.z*displacement
        // Keep the dust attachment in double precision until its own update.
        const fp=th.fromPts[s],offset=6*s
        positions[offset]=fp[0]=wx-bx
        positions[offset+1]=fp[1]=wy-by
        positions[offset+2]=fp[2]=wz-bz
        positions[offset+3]=wx+bx
        positions[offset+4]=wy+by
        positions[offset+5]=wz+bz
      }
      th.rib.posAttr.needsUpdate=true

      // Needle rides the thread head during stitching, then hovers poised around the corset
      const headX=lerp(vP0.x,vP1.x,drawProg)
      const headY=lerp(vP0.y,vP1.y,drawProg)
      const headZ=lerp(vP0.z,vP1.z,drawProg)
      dummy.position.set(headX,headY,headZ)
      dummy.quaternion.setFromUnitVectors(vUp,vDir)
      const nScale=drawProg>0.01?st.env*(1-0.7*snapPhase):0
      dummy.scale.set(0.036*nScale,0.28*nScale,0.036*nScale)
      dummy.updateMatrix()
      needles.setMatrixAt(i,dummy.matrix)
    }
    needles.instanceMatrix.needsUpdate=true
  }
}

function bindDust({dustSeeds,dustMesh},{rad},{vMid,dummy}){
  const dustCount=dustSeeds.length
  return function updateDust(st,snapPhase,tension){
    const size=tension*0.85+Math.sin(snapPhase*Math.PI)*1.35
    // Golden string-dust motes
    for(let i=0;i<dustCount;i++){
      const d=dustSeeds[i]
      const basePt=d.point
      let dx=basePt[0],dy=basePt[1],dz=basePt[2]
      if(snapPhase>0){
        const burst=snapPhase*d.speed*rad*1.65
        dx=vMid.x+d.x*burst
        dy=vMid.y+(d.u-0.45)*burst*1.2-0.9*snapPhase*snapPhase
        dz=vMid.z+d.z*burst
      }else{
        const jitter=0.14*tension*Math.sin(st.t*11.0+i)
        dx+=d.x*jitter
        dy+=0.08*tension*Math.cos(st.t*9.0+i)
        dz+=d.z*jitter
      }
      const sc=d.size*st.env*size
      dummy.position.set(dx,dy,dz)
      dummy.rotation.set(st.t*3+i,d.ang,0)
      dummy.scale.setScalar(Math.max(0.0001,sc))
      dummy.updateMatrix()
      dustMesh.setMatrixAt(i,dummy.matrix)
    }
    dustMesh.instanceMatrix.needsUpdate=true
  }
}

// Keep one frame of reference per loom. Needles and dust reuse the same transform.
export function createLoomMotion(T,parts,shape){
  const {upperRing,lowerRing,rosette}=parts
  const {hasSockets,rad}=shape
  const dummy=new T.Object3D()
  const vA=new T.Vector3(),vB=new T.Vector3(),vAxis=new T.Vector3(),vSide1=new T.Vector3(),vSide2=new T.Vector3()
  const vUp=new T.Vector3(0,1,0),vAlt=new T.Vector3(1,0,0)
  const vMid=new T.Vector3(),qAlign=new T.Quaternion()
  const frame={vA,vMid,vSide1,vSide2,vAxis,vUp,dummy}
  const updateThreads=bindThreads(T,parts,shape,frame)
  const updateDust=bindDust(parts,shape,frame)

  const previousA=new T.Vector3(),previousB=new T.Vector3()
  let lastTime
  function updateGeometry(st,snapPhase,tension,effRad){
    // A paused preview can still move a socket or its parent in world space.
    if(st.t===lastTime&&vA.equals(previousA)&&vB.equals(previousB))return
    previousA.copy(vA);previousB.copy(vB);lastTime=st.t
    vAxis.subVectors(vB,vA)
    const span=Math.max(0.35,vAxis.length())
    vAxis.divideScalar(span)
    const refUp=Math.abs(vAxis.dot(vUp))>0.92?vAlt:vUp
    vSide1.crossVectors(vAxis,refUp).normalize()
    vSide2.crossVectors(vAxis,vSide1).normalize()

    // Target corset center: around `to` when socket-bound, or middle of vertical loom
    const centerFrac=hasSockets?0.82:0.5
    vMid.lerpVectors(vA,vB,centerFrac)
    const cageHalf=hasSockets?Math.min(1.35,span*0.28):span*0.48

    // Position the two spindle hoops around the corset ends
    qAlign.setFromUnitVectors(vUp,vAxis)
    upperRing.position.copy(vMid).addScaledVector(vAxis,cageHalf)
    upperRing.quaternion.copy(qAlign)
    upperRing.rotateY(st.t*1.4)
    upperRing.scale.set(effRad,1,effRad)
    upperRing.visible=st.env>0.01&&snapPhase<0.75

    lowerRing.position.copy(vMid).addScaledVector(vAxis,-cageHalf)
    lowerRing.quaternion.copy(qAlign)
    lowerRing.rotateY(-st.t*1.4)
    lowerRing.scale.set(effRad*(hasSockets?0.72:1),1,effRad*(hasSockets?0.72:1))
    lowerRing.visible=upperRing.visible

    updateThreads(st,snapPhase,tension,effRad,cageHalf)
    updateDust(st,snapPhase,tension)

    // Rosette snap flare at corset center (always write transform for deterministic reverse seek)
    rosette.visible=snapPhase>0.01&&st.env>0.01
    rosette.position.copy(vMid)
    rosette.rotation.set(0,st.t*1.8,snapPhase*1.2)
    const rs=rad*(0.55+1.75*Math.sqrt(snapPhase))
    rosette.scale.set(rs,rs,rs)
  }
  return {vA,vB,vMid,updateGeometry}
}
