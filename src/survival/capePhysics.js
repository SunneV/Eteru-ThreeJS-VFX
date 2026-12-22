// The four outfits share one rest shape. Cloth uses world-space Verlet
// integration so the hem trails turns and dashes independently of yaw.
import * as T from 'three'

const CAPE_NX=11
const CAPE_NY=12
const CAPE_VERTS=CAPE_NX*CAPE_NY
const MAX_HALF_ARC=1.22
const CAPE_LEN=1.02

const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v

function makeCapeTexture(isInner,fabric,trim){
  const tint=new T.Color(fabric).multiplyScalar(isInner?.3:1)
  const edge=new T.Color(trim).multiplyScalar(isInner?.61:1)
  if(typeof document==='undefined'){
    const rgb=tint.getHex()
    const col=[rgb>>16,(rgb>>8)&255,rgb&255,255]
    const tex=new T.DataTexture(new Uint8Array(col),1,1,T.RGBAFormat)
    tex.colorSpace=T.SRGBColorSpace
    tex.needsUpdate=true
    return tex
  }
  const w=256,h=256
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const ctx=c.getContext('2d')

  const bg=ctx.createLinearGradient(0,0,0,h)
  bg.addColorStop(0,tint.clone().multiplyScalar(.52).getStyle())
  bg.addColorStop(.28,tint.getStyle())
  bg.addColorStop(.85,tint.clone().multiplyScalar(1.19).getStyle())
  bg.addColorStop(1,tint.clone().multiplyScalar(.84).getStyle())
  ctx.fillStyle=bg
  ctx.fillRect(0,0,w,h)

  // Subtle vertical cloth-fold shading streaks matching the flowing illustration
  for(let i=0;i<7;i++){
    const cx=(i+0.5)/7*w
    const fg=ctx.createRadialGradient(cx,h*0.48,4,cx,h*0.48,w*0.09)
    fg.addColorStop(0,isInner?'rgba(8,9,16,0.16)':'rgba(255,255,255,0.07)')
    fg.addColorStop(1,'rgba(0,0,0,0)')
    ctx.fillStyle=fg
    ctx.fillRect(cx-w*0.1,0,w*0.2,h)
  }

  const sideW=Math.round(w*0.085)
  const hemH=Math.round(h*0.115)
  const bevel=Math.round(w*0.014)

  ctx.fillStyle=edge.clone().multiplyScalar(.45).getStyle()
  ctx.fillRect(0,0,sideW+bevel,h)
  ctx.fillRect(w-sideW-bevel,0,sideW+bevel,h)
  ctx.fillRect(0,h-hemH-bevel,w,hemH+bevel)

  ctx.fillStyle=edge.getStyle()
  ctx.fillRect(0,0,sideW,h)
  ctx.fillRect(w-sideW,0,sideW,h)
  ctx.fillRect(0,h-hemH,w,hemH)

  // Crisp cel ink hairline along outermost border (u < 0.025 || u > 0.975 || v > 0.965)
  const inkSide=Math.round(w*0.025)
  const inkBot=Math.round(h*0.035)
  ctx.fillStyle=isInner?'#12151e':'#141822'
  ctx.fillRect(0,0,inkSide,h)
  ctx.fillRect(w-inkSide,0,inkSide,h)
  ctx.fillRect(0,h-inkBot,w,inkBot)

  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=T.ClampToEdgeWrapping
  tex.wrapT=T.ClampToEdgeWrapping
  tex.needsUpdate=true
  return tex
}

let template=null
function buildTemplate(){
  const restLocal=new Float32Array(CAPE_VERTS*3)
  const pinLocal=new Float32Array(CAPE_NX*3)
  for(let j=0;j<CAPE_NY;j++){
    const v=j/(CAPE_NY-1)
    const lenMul=1+0.08
    for(let i=0;i<CAPE_NX;i++){
      const u=i/(CAPE_NX-1)*2-1
      const ang=u*MAX_HALF_ARC
      const rCollar=0.145+0.032*(1-Math.cos(ang))
      const yCollar=0.965-0.055*u*u
      const xCollar=Math.sin(ang)*rCollar
      const zCollar=-Math.cos(ang)*rCollar
      if(j===0){
        pinLocal[i*3]=xCollar
        pinLocal[i*3+1]=yCollar
        pinLocal[i*3+2]=zCollar
      }
      const lenScale=1+(lenMul-1)*u*u
      const spread=1+v*2.15
      const x=xCollar*spread
      const y=yCollar-v*CAPE_LEN*lenScale
      const z=zCollar-v*(0.28+0.24*v)
      const k=(j*CAPE_NX+i)*3
      restLocal[k]=x
      restLocal[k+1]=y
      restLocal[k+2]=z
    }
  }

  const constraints=[]
  const addC=(a,b,stiff)=>{
    // Both endpoints of a collar link already follow the torso. Relaxing
    // the second one would slide it whenever the torso stretches.
    if(b<CAPE_NX)return
    const ka=a*3,kb=b*3
    const restL=Math.hypot(
      restLocal[kb]-restLocal[ka],
      restLocal[kb+1]-restLocal[ka+1],
      restLocal[kb+2]-restLocal[ka+2]
    )
    constraints.push({a,b,restL,stiff})
  }
  for(let j=0;j<CAPE_NY;j++){
    for(let i=0;i<CAPE_NX;i++){
      const k=j*CAPE_NX+i
      if(i+1<CAPE_NX)addC(k,k+1,0.92)
      if(j+1<CAPE_NY)addC(k,k+CAPE_NX,0.99)
      if(i+1<CAPE_NX&&j+1<CAPE_NY){
        addC(k,k+CAPE_NX+1,0.62)
        addC(k+1,k+CAPE_NX,0.62)
      }
      if(j+2<CAPE_NY)addC(k,k+CAPE_NX*2,0.42)
      if(i+2<CAPE_NX)addC(k,k+2,0.35)
    }
  }
  return {restLocal,pinLocal,constraints}
}

export function createRealPhysicsCape(scene,{id='knight',fabric='#a61d2f',trim='#ecc050',gradientMap=null,drape=0}={}){
  template??=buildTemplate()
  const {restLocal,pinLocal,constraints}=template

  const group=new T.Group()
  group.name=id+'_real_physics_cape'

  const uvs=new Float32Array(CAPE_VERTS*2)
  const idx=[]
  for(let j=0;j<CAPE_NY;j++){
    const v=j/(CAPE_NY-1)
    for(let i=0;i<CAPE_NX;i++){
      const u=i/(CAPE_NX-1)
      const k=j*CAPE_NX+i
      uvs[k*2]=u
      // CanvasTexture flipY=true maps uv.y=1 to canvas top (neck collar) and uv.y=0 to bottom hem.
      uvs[k*2+1]=1-v
      if(j<CAPE_NY-1&&i<CAPE_NX-1){
        const a=k,b=k+1,c=k+CAPE_NX,d=k+CAPE_NX+1
        // Outward winding so FrontSide normal points away from the Knight's back.
        idx.push(a,b,c,b,d,c)
      }
    }
  }

  const outerPos=new Float32Array(CAPE_VERTS*3)
  const innerPos=new Float32Array(CAPE_VERTS*3)
  const outerGeo=new T.BufferGeometry()
  outerGeo.setAttribute('position',new T.BufferAttribute(outerPos,3))
  outerGeo.setAttribute('uv',new T.BufferAttribute(uvs,2))
  outerGeo.setIndex(idx)

  const innerGeo=new T.BufferGeometry()
  innerGeo.setAttribute('position',new T.BufferAttribute(innerPos,3))
  innerGeo.setAttribute('uv',new T.BufferAttribute(uvs,2))
  innerGeo.setIndex(idx)

  const outerTex=makeCapeTexture(false,fabric,trim)
  const innerTex=makeCapeTexture(true,fabric,trim)
  const outerMat=new T.MeshToonMaterial({map:outerTex,gradientMap,side:T.FrontSide})
  const innerMat=new T.MeshToonMaterial({map:innerTex,gradientMap,side:T.BackSide})

  const outerMesh=new T.Mesh(outerGeo,outerMat)
  outerMesh.name=id+'_cape_outer'
  outerMesh.castShadow=true
  outerMesh.receiveShadow=true
  outerMesh.frustumCulled=false

  const innerMesh=new T.Mesh(innerGeo,innerMat)
  innerMesh.name=id+'_cape_inner'
  innerMesh.receiveShadow=true
  innerMesh.frustumCulled=false

  group.add(outerMesh,innerMesh)
  scene.add(group)

  const px=new Float32Array(CAPE_VERTS)
  const py=new Float32Array(CAPE_VERTS)
  const pz=new Float32Array(CAPE_VERTS)
  const ox=new Float32Array(CAPE_VERTS)
  const oy=new Float32Array(CAPE_VERTS)
  const oz=new Float32Array(CAPE_VERTS)

  const prevPinX=new Float32Array(CAPE_NX)
  const prevPinY=new Float32Array(CAPE_NX)
  const prevPinZ=new Float32Array(CAPE_NX)
  const curPinX=new Float32Array(CAPE_NX)
  const curPinY=new Float32Array(CAPE_NX)
  const curPinZ=new Float32Array(CAPE_NX)

  const tmpV=new T.Vector3()
  const capA=new T.Vector3()
  const capB=new T.Vector3()
  const headC=new T.Vector3()
  const backDir=new T.Vector3()
  const rootPos=new T.Vector3()
  const prevRoot=new T.Vector3()

  let initialized=false,previousStep=0
  let needsReset=false

  function samplePins(torsoPivot,outX,outY,outZ){
    const m=torsoPivot.matrixWorld
    for(let i=0;i<CAPE_NX;i++){
      tmpV.set(pinLocal[i*3],pinLocal[i*3+1],pinLocal[i*3+2]).applyMatrix4(m)
      outX[i]=tmpV.x
      outY[i]=tmpV.y
      outZ[i]=tmpV.z
    }
  }

  function reset(torsoPivot){
    if(!torsoPivot){needsReset=true;return}
    torsoPivot.updateMatrixWorld(true)
    const m=torsoPivot.matrixWorld
    samplePins(torsoPivot,prevPinX,prevPinY,prevPinZ)
    curPinX.set(prevPinX);curPinY.set(prevPinY);curPinZ.set(prevPinZ)
    for(let k=0;k<CAPE_VERTS;k++){
      tmpV.set(restLocal[k*3],restLocal[k*3+1],restLocal[k*3+2]).applyMatrix4(m)
      px[k]=ox[k]=tmpV.x
      py[k]=oy[k]=tmpV.y
      pz[k]=oz[k]=tmpV.z
    }
    prevRoot.setFromMatrixPosition(m)
    initialized=true
    needsReset=false
    previousStep=0
    writeGeometry()
  }

  function projectConstraints(torsoPivot,headPivot,rounds){
    capA.set(0,0.22,0).applyMatrix4(torsoPivot.matrixWorld)
    capB.set(0,0.88,0).applyMatrix4(torsoPivot.matrixWorld)
    const abx=capB.x-capA.x,aby=capB.y-capA.y,abz=capB.z-capA.z
    const abLenSq=Math.max(1e-6,abx*abx+aby*aby+abz*abz)
    if(headPivot)headC.set(0,0,0).applyMatrix4(headPivot.matrixWorld)
    // Keep an abrupt turn from throwing the hem over the wearer's face
    // or through a wide hat. The lower fabric can still roll up in wind.
    const ceiling=Math.max(capB.y+.19,curPinY[(CAPE_NX-1)/2]+.105)

    for(let iter=0;iter<rounds;iter++){
      for(let c=0;c<constraints.length;c++){
        const {a,b,restL,stiff}=constraints[c]
        const dx=px[b]-px[a],dy=py[b]-py[a],dz=pz[b]-pz[a]
        const dist=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6
        const diff=(dist-restL)/dist*stiff
        const pinA=a<CAPE_NX
        if(pinA){
          px[b]-=dx*diff;py[b]-=dy*diff;pz[b]-=dz*diff
        }else{
          const h=diff*0.5
          px[a]+=dx*h;py[a]+=dy*h;pz[a]+=dz*h
          px[b]-=dx*h;py[b]-=dy*h;pz[b]-=dz*h
        }
      }
      // World-space collision against tilted pill torso capsule, head sphere & floor.
      for(let k=CAPE_NX;k<CAPE_VERTS;k++){
        const t=clamp(((px[k]-capA.x)*abx+(py[k]-capA.y)*aby+(pz[k]-capA.z)*abz)/abLenSq,0,1)
        const cx=capA.x+abx*t,cy=capA.y+aby*t,cz=capA.z+abz*t
        const dx=px[k]-cx,dy=py[k]-cy,dz=pz[k]-cz
        const rPill=0.245+(0.205-0.245)*t
        const d2=dx*dx+dy*dy+dz*dz
        if(d2<rPill*rPill&&d2>1e-10){
          const s=rPill/Math.sqrt(d2)
          px[k]=cx+dx*s;py[k]=cy+dy*s;pz[k]=cz+dz*s
        }
        if(headPivot){
          const hdx=px[k]-headC.x,hdy=py[k]-headC.y,hdz=pz[k]-headC.z
          const hd2=hdx*hdx+hdy*hdy+hdz*hdz
          const rHead=0.255
          if(hd2<rHead*rHead&&hd2>1e-10){
            const s=rHead/Math.sqrt(hd2)
            px[k]=headC.x+hdx*s;py[k]=headC.y+hdy*s;pz[k]=headC.z+hdz*s
          }
        }
        if(py[k]<.14)py[k]=.14
        if(py[k]>ceiling){
          py[k]=ceiling
          oy[k]=Math.max(ceiling,oy[k])
        }
      }
    }
  }

  function writeGeometry(){
    const oAttr=outerGeo.attributes.position
    for(let k=0;k<CAPE_VERTS;k++){
      oAttr.setXYZ(k,px[k],py[k],pz[k])
    }
    oAttr.needsUpdate=true
    outerGeo.computeVertexNormals()

    const oNorm=outerGeo.attributes.normal
    const iAttr=innerGeo.attributes.position
    for(let k=0;k<CAPE_VERTS;k++){
      const nx=oNorm.getX(k),ny=oNorm.getY(k),nz=oNorm.getZ(k)
      iAttr.setXYZ(k,px[k]-nx*0.006,py[k]-ny*0.006,pz[k]-nz*0.006)
    }
    iAttr.needsUpdate=true
    const iNorm=innerGeo.attributes.normal
    if(iNorm){
      iNorm.array.set(oNorm.array)
      iNorm.needsUpdate=true
    }else{
      innerGeo.computeVertexNormals()
    }
  }

  function update(dt,elapsed,torsoPivot,headPivot,worldVx=0,worldVz=0,dashing=false,blast=0,lod=2){
    if(!torsoPivot)return
    torsoPivot.updateMatrixWorld(true)
    headPivot?.updateMatrixWorld(true)
    rootPos.setFromMatrixPosition(torsoPivot.matrixWorld)

    if(!initialized||needsReset||rootPos.distanceTo(prevRoot)>3.5){
      reset(torsoPivot)
      return
    }
    prevRoot.copy(rootPos)

    samplePins(torsoPivot,curPinX,curPinY,curPinZ)
    backDir.set(0,0,-1).transformDirection(torsoPivot.matrixWorld).normalize()

    if(dt<=0)return
    const clampedDt=clamp(dt,.00001,.045)
    // On Low a slow frame must not order more cloth work than a fast one.
    const substeps=clamp(Math.ceil(clampedDt*180-.0001),1,lod?6:3)
    const subDt=clampedDt/substeps
    const subDt2=subDt*subDt
    // Verlet stores displacement per step. Convert it back to the new
    // interval on a frame-rate or cinematic time-scale change.
    const drag=Math.exp(-6.4*subDt)
    const carry=previousStep?Math.min(4,subDt/previousStep):1
    previousStep=subDt
    const speed=Math.hypot(worldVx,worldVz)
    const windBase=dashing?3.8:2.86
    // While hovering, let the asymmetrical cut open on the side opposite
    // the weapon. In motion, actual relative air velocity takes precedence.
    const bias=drape*(1-Math.min(1,speed*.32))
    const liftAmp=Math.min(8.2,speed*1.45+(dashing?5.2:0))
    const maxStep=0.25

    for(let s=1;s<=substeps;s++){
      const fPin=s/substeps
      const damping=s===1?drag*carry:drag
      for(let i=0;i<CAPE_NX;i++){
        const tx=prevPinX[i]+(curPinX[i]-prevPinX[i])*fPin
        const ty=prevPinY[i]+(curPinY[i]-prevPinY[i])*fPin
        const tz=prevPinZ[i]+(curPinZ[i]-prevPinZ[i])*fPin
        px[i]=ox[i]=tx
        py[i]=oy[i]=ty
        pz[i]=oz[i]=tz
      }

      const ts=elapsed-(substeps-s)*subDt
      const gust=(.89+.31*Math.sin(ts*2.8))*windBase+speed*.42
      const breeze=1.36*Math.sin(ts*.92)+.47*Math.sin(ts*1.76)
      for(let j=1;j<CAPE_NY;j++){
        const v=j/(CAPE_NY-1)
        const vDrag=0.35+0.65*v
        for(let i=0;i<CAPE_NX;i++){
          const k=j*CAPE_NX+i
          const u=i/(CAPE_NX-1)*2-1

          let vx=clamp((px[k]-ox[k])*damping,-maxStep,maxStep)
          let vy=clamp((py[k]-oy[k])*damping,-maxStep,maxStep)
          let vz=clamp((pz[k]-oz[k])*damping,-maxStep,maxStep)
          ox[k]=px[k];oy[k]=py[k];oz[k]=pz[k]

          // Subtle traveling wind flutter waves scaled by cloth length & movement speed
          const wave=Math.sin(ts*7.2-v*5.6+u*2.2)*0.55+Math.cos(ts*11.0-v*7.8-u*3.0)*0.32
          const windX=backDir.x*gust-worldVx*.65+blast*(.72+.21*wave)*v+(wave*(.9+speed*.18)+breeze-backDir.z*bias)*v
          const windZ=backDir.z*gust-worldVz*.65+blast*(.72-.16*wave)*v+(wave*(.9+speed*.18)+backDir.x*bias)*v
          const vertLift=(liftAmp+.63*Math.abs(blast))*v+Math.abs(wave)*(0.6+speed*0.15)*v

          const fx=(windX*2.6-vx/subDt*0.55)*vDrag+u*0.45*v
          const fy=-11.5+vertLift
          const fz=(windZ*2.6-vz/subDt*0.55)*vDrag

          px[k]+=vx+fx*subDt2
          py[k]+=vy+fy*subDt2
          pz[k]+=vz+fz*subDt2
        }
      }

      projectConstraints(torsoPivot,headPivot,lod?4:2)
    }

    prevPinX.set(curPinX)
    prevPinY.set(curPinY)
    prevPinZ.set(curPinZ)
    writeGeometry()
  }

  function dispose(){
    scene.remove(group)
    outerGeo.dispose()
    innerGeo.dispose()
    outerMat.dispose()
    innerMat.dispose()
    outerTex.dispose()
    innerTex.dispose()
  }

  // Move both Verlet samples and anchor history together when the portrait
  // rail changes origin. Rebasing must not inject momentum into the fabric.
  function rebase(dx,dz){
    if(!initialized)return
    for(let i=0;i<CAPE_VERTS;i++){
      px[i]+=dx;ox[i]+=dx
      pz[i]+=dz;oz[i]+=dz
    }
    for(let i=0;i<CAPE_NX;i++){
      prevPinX[i]+=dx;prevPinZ[i]+=dz
    }
    prevRoot.x+=dx;prevRoot.z+=dz
    writeGeometry()
  }
  return {group,update,reset,rebase,dispose}
}
