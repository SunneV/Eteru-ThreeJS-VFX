// Real stateful world-space Verlet/PBD cloth cape anchored high at the Knight's neck collar.
// Uses double-faced crimson & full gold-trimmed cel textures with zero BackSide ink blob occlusion.
import * as T from 'three'

const CAPE_NX=11
const CAPE_NY=12
const CAPE_VERTS=CAPE_NX*CAPE_NY
const MAX_HALF_ARC=1.22
const CAPE_LEN=1.02

const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v

let sharedToonGrad=null
function getToonGradient(){
  if(sharedToonGrad)return sharedToonGrad
  const data=new Uint8Array([
    158,158,158,255,
    180,180,180,255,
    244,244,244,255,
    255,255,255,255
  ])
  const tex=new T.DataTexture(data,4,1,T.RGBAFormat)
  tex.minFilter=T.NearestFilter
  tex.magFilter=T.NearestFilter
  tex.generateMipmaps=false
  tex.needsUpdate=true
  sharedToonGrad=tex
  return tex
}

function makeCapeTexture(isInner){
  if(typeof document==='undefined'){
    const col=isInner?[91,16,29,255]:[166,29,47,255]
    const tex=new T.DataTexture(new Uint8Array(col),1,1,T.RGBAFormat)
    tex.colorSpace=T.SRGBColorSpace
    tex.needsUpdate=true
    return tex
  }
  const w=256,h=256
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const ctx=c.getContext('2d')

  // Vertical crimson/burgundy fabric gradient (darker shaded near neck pleats)
  const bg=ctx.createLinearGradient(0,0,0,h)
  if(isInner){
    bg.addColorStop(0,'#420a14')
    bg.addColorStop(0.35,'#5b101d')
    bg.addColorStop(1,'#6d1424')
  }else{
    bg.addColorStop(0,'#7e1322')
    bg.addColorStop(0.28,'#a61d2f')
    bg.addColorStop(0.88,'#b22234')
    bg.addColorStop(1,'#96192a')
  }
  ctx.fillStyle=bg
  ctx.fillRect(0,0,w,h)

  // Subtle vertical cloth-fold shading streaks matching the flowing illustration
  for(let i=0;i<7;i++){
    const cx=(i+0.5)/7*w
    const fg=ctx.createRadialGradient(cx,h*0.48,4,cx,h*0.48,w*0.09)
    fg.addColorStop(0,isInner?'rgba(20,2,8,0.16)':'rgba(255,95,110,0.08)')
    fg.addColorStop(1,'rgba(0,0,0,0)')
    ctx.fillStyle=fg
    ctx.fillRect(cx-w*0.1,0,w*0.2,h)
  }

  // Full warm gold border trim along left/right edges (u < 0.085 || u > 0.915) and bottom hem (v > 0.885)
  const goldMain=isInner?'#c49432':'#ecc050'
  const goldBevel=isInner?'#8c6620':'#b88424'
  const sideW=Math.round(w*0.085)
  const hemH=Math.round(h*0.115)
  const bevel=Math.round(w*0.014)

  // Inner dark-gold bevel seam
  ctx.fillStyle=goldBevel
  ctx.fillRect(0,0,sideW+bevel,h)
  ctx.fillRect(w-sideW-bevel,0,sideW+bevel,h)
  ctx.fillRect(0,h-hemH-bevel,w,hemH+bevel)

  // Bright gold main border
  ctx.fillStyle=goldMain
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

export function createRealPhysicsCape(scene){
  template??=buildTemplate()
  const {restLocal,pinLocal,constraints}=template

  const group=new T.Group()
  group.name='knight_real_physics_cape'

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

  const grad=getToonGradient()
  const outerTex=makeCapeTexture(false)
  const innerTex=makeCapeTexture(true)
  const outerMat=new T.MeshToonMaterial({map:outerTex,gradientMap:grad,side:T.FrontSide})
  const innerMat=new T.MeshToonMaterial({map:innerTex,gradientMap:grad,side:T.BackSide})

  const outerMesh=new T.Mesh(outerGeo,outerMat)
  outerMesh.name='knight_cape_outer'
  outerMesh.castShadow=true
  outerMesh.receiveShadow=true
  outerMesh.frustumCulled=false

  const innerMesh=new T.Mesh(innerGeo,innerMat)
  innerMesh.name='knight_cape_inner'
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

  let initialized=false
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
    writeGeometry()
  }

  function projectConstraints(torsoPivot,headPivot){
    capA.set(0,0.22,0).applyMatrix4(torsoPivot.matrixWorld)
    capB.set(0,0.88,0).applyMatrix4(torsoPivot.matrixWorld)
    const abx=capB.x-capA.x,aby=capB.y-capA.y,abz=capB.z-capA.z
    const abLenSq=Math.max(1e-6,abx*abx+aby*aby+abz*abz)
    if(headPivot)headC.set(0,0,0).applyMatrix4(headPivot.matrixWorld)

    for(let iter=0;iter<4;iter++){
      for(let c=0;c<constraints.length;c++){
        const {a,b,restL,stiff}=constraints[c]
        const dx=px[b]-px[a],dy=py[b]-py[a],dz=pz[b]-pz[a]
        const dist=Math.hypot(dx,dy,dz)||1e-6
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
        const d=Math.hypot(dx,dy,dz)
        if(d<rPill&&d>1e-5){
          const s=rPill/d
          px[k]=cx+dx*s;py[k]=cy+dy*s;pz[k]=cz+dz*s
        }
        if(headPivot){
          const hdx=px[k]-headC.x,hdy=py[k]-headC.y,hdz=pz[k]-headC.z
          const hd=Math.hypot(hdx,hdy,hdz)
          const rHead=0.255
          if(hd<rHead&&hd>1e-5){
            const s=rHead/hd
            px[k]=headC.x+hdx*s;py[k]=headC.y+hdy*s;pz[k]=headC.z+hdz*s
          }
        }
        if(py[k]<0.14)py[k]=0.14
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

  function update(dt,elapsed,torsoPivot,headPivot,worldVx=0,worldVz=0,dashing=false){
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

    const clampedDt=clamp(dt||0.016,0.001,0.045)
    const substeps=3
    const subDt=clampedDt/substeps
    const subDt2=subDt*subDt
    const damping=0.965
    const speed=Math.hypot(worldVx,worldVz)
    const windBase=dashing?3.8:1.15
    const liftAmp=Math.min(8.2,speed*1.45+(dashing?5.2:0))
    const maxStep=0.25

    for(let s=1;s<=substeps;s++){
      const fPin=s/substeps
      for(let i=0;i<CAPE_NX;i++){
        const tx=prevPinX[i]+(curPinX[i]-prevPinX[i])*fPin
        const ty=prevPinY[i]+(curPinY[i]-prevPinY[i])*fPin
        const tz=prevPinZ[i]+(curPinZ[i]-prevPinZ[i])*fPin
        px[i]=ox[i]=tx
        py[i]=oy[i]=ty
        pz[i]=oz[i]=tz
      }

      const ts=elapsed-(substeps-s)*subDt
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
          const gust=(0.75+0.35*Math.sin(ts*2.8))*windBase+speed*0.42
          const windX=backDir.x*gust-worldVx*0.65+wave*(0.9+speed*0.18)*v
          const windZ=backDir.z*gust-worldVz*0.65+wave*(0.9+speed*0.18)*v
          const vertLift=liftAmp*v+Math.abs(wave)*(0.6+speed*0.15)*v

          const fx=(windX*2.6-vx/subDt*0.55)*vDrag+u*0.45*v
          const fy=-11.5+vertLift
          const fz=(windZ*2.6-vz/subDt*0.55)*vDrag

          px[k]+=vx+fx*subDt2
          py[k]+=vy+fy*subDt2
          pz[k]+=vz+fz*subDt2
        }
      }

      projectConstraints(torsoPivot,headPivot)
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

  return {group,update,reset,dispose}
}
