import * as T from 'three'

const {clamp}=T.MathUtils

// Smooth continuous PBD physics cape (peleryna) anchored to upper back of the pill torso.
const CAPE_NX=9
const CAPE_NY=10
const CAPE_VERTS=CAPE_NX*CAPE_NY

// The rest shape is common to every outfit. Only the motion buffers are per actor.
let template
function buildTemplate(){
  // Precompute rest dimensions & constraints
  const capeLen=0.88
  const topHalfArc=0.82 // radians around back collar
  const restX=new Float32Array(CAPE_VERTS)
  const restY=new Float32Array(CAPE_VERTS)
  const restZ=new Float32Array(CAPE_VERTS)
  for(let j=0;j<CAPE_NY;j++){
    const v=j/(CAPE_NY-1)
    const flare=1+v*1.15
    for(let i=0;i<CAPE_NX;i++){
      const u=i/(CAPE_NX-1)*2-1 // -1..+1
      const ang=u*topHalfArc
      const colR=0.188
      const x=Math.sin(ang)*colR*(1+v*1.35)
      const y=0.84-v*capeLen+0.035*(1-u*u)*v
      const z=-Math.cos(ang)*colR-v*0.16*flare
      const k=j*CAPE_NX+i
      restX[k]=x;restY[k]=y;restZ[k]=z
    }
  }

  const heights=Array.from({length:CAPE_NY},(_,j)=>j/(CAPE_NY-1))
  const widths=Array.from({length:CAPE_NX},(_,i)=>i/(CAPE_NX-1)*2-1)
  const constraints=[]
  const addC=(a,b,stiff)=>{
    const dx=restX[b]-restX[a],dy=restY[b]-restY[a],dz=restZ[b]-restZ[a]
    constraints.push({a,b,restL:Math.hypot(dx,dy,dz),stiff})
  }
  for(let j=0;j<CAPE_NY;j++){
    for(let i=0;i<CAPE_NX;i++){
      const k=j*CAPE_NX+i
      if(i+1<CAPE_NX)addC(k,k+1,0.92)
      if(j+1<CAPE_NY)addC(k,k+CAPE_NX,0.98)
      if(i+1<CAPE_NX&&j+1<CAPE_NY){
        addC(k,k+CAPE_NX+1,0.68)
        addC(k+1,k+CAPE_NX,0.68)
      }
      if(j+2<CAPE_NY)addC(k,k+CAPE_NX*2,0.45)
    }
  }
  return {restX,restY,restZ,heights,widths,constraints}
}

export function createPhysicsCape(pal,isGhost,gradientMap){
  const group=new T.Group()
  group.name='dummy_physics_cape'
  const pos=new Float32Array(CAPE_VERTS*3)
  const uvs=new Float32Array(CAPE_VERTS*2)
  const idx=[]
  for(let j=0;j<CAPE_NY;j++){
    const v=j/(CAPE_NY-1)
    for(let i=0;i<CAPE_NX;i++){
      const u=i/(CAPE_NX-1)
      const k=j*CAPE_NX+i
      uvs[k*2]=u;uvs[k*2+1]=v
      if(j<CAPE_NY-1&&i<CAPE_NX-1){
        const a=k,b=k+1,c=k+CAPE_NX,d=k+CAPE_NX+1
        idx.push(a,c,b,b,c,d)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.BufferAttribute(uvs,2))
  geo.setIndex(idx)

  // Subtle hem border trim strip on the bottom row of the cape
  const hemPos=new Float32Array(CAPE_NX*2*3)
  const hemIdx=[]
  for(let i=0;i<CAPE_NX-1;i++){
    const a=i,b=i+1,c=CAPE_NX+i,d=CAPE_NX+i+1
    hemIdx.push(a,c,b,b,c,d)
  }
  const hemGeo=new T.BufferGeometry()
  hemGeo.setAttribute('position',new T.BufferAttribute(hemPos,3))
  hemGeo.setIndex(hemIdx)

  // Inverted ink outline backing for the cape (offset slightly inward along normal)
  const inkPos=new Float32Array(CAPE_VERTS*3)
  const inkGeo=new T.BufferGeometry()
  inkGeo.setAttribute('position',new T.BufferAttribute(inkPos,3))
  inkGeo.setIndex(idx)

  const opacity=isGhost?0.42:1
  const capeMat=new T.MeshToonMaterial({
    color:pal.cape,
    gradientMap,
    side:T.DoubleSide,
    transparent:isGhost,
    opacity
  })
  const trimMat=new T.MeshToonMaterial({
    color:pal.trim,
    gradientMap,
    side:T.DoubleSide,
    transparent:isGhost,
    opacity
  })
  const inkMat=new T.MeshBasicMaterial({
    color:pal.ink,
    side:T.BackSide,
    transparent:isGhost,
    opacity
  })

  const capeMesh=new T.Mesh(geo,capeMat)
  capeMesh.castShadow=true
  capeMesh.receiveShadow=true
  const hemMesh=new T.Mesh(hemGeo,trimMat)
  const inkMesh=new T.Mesh(inkGeo,inkMat)
  group.add(capeMesh,hemMesh,inkMesh)

  template??=buildTemplate()
  const {restX,restY,restZ,heights,widths,constraints}=template
  // Scratch PBD buffers (stateless deterministic window per update!)
  const px=new Float32Array(CAPE_VERTS),py=new Float32Array(CAPE_VERTS),pz=new Float32Array(CAPE_VERTS)
  const ox=new Float32Array(CAPE_VERTS),oy=new Float32Array(CAPE_VERTS),oz=new Float32Array(CAPE_VERTS)

  let lastTime,lastX,lastY,lastZ,lastWind,lastSeed
  function update(tSec,localVel,windMag,seedHash){
    if(tSec===lastTime&&localVel.x===lastX&&localVel.y===lastY&&localVel.z===lastZ&&
        windMag===lastWind&&seedHash===lastSeed)return
    lastTime=tSec;lastWind=windMag;lastSeed=seedHash
    lastX=localVel.x;lastY=localVel.y;lastZ=localVel.z
    const steps=9
    const dt=1/60
    const dt2=dt*dt
    const seed=seedHash*0.173

    // Initialize from rest pose draped gently backward with current drag
    const dragX=clamp(-localVel.x*0.32,-2.2,2.2)
    const dragY=clamp(-localVel.y*0.26,-1.8,2.2)
    const dragZ=clamp(-localVel.z*0.36,-2.6,1.6)
    for(let k=0;k<CAPE_VERTS;k++){
      const v=heights[Math.floor(k/CAPE_NX)]
      const bx=restX[k]+dragX*v*0.16
      const by=restY[k]+dragY*v*0.12
      const bz=restZ[k]+dragZ*v*0.22-0.06*v
      px[k]=ox[k]=bx;py[k]=oy[k]=by;pz[k]=oz[k]=bz
    }

    // Stateless deterministic 9-substep PBD settle across [tSec - steps*dt .. tSec]
    for(let s=0;s<steps;s++){
      const ts=tSec-(steps-1-s)*dt
      const gust=0.65+0.45*Math.sin(ts*2.9+seed)+0.25*Math.cos(ts*6.1+seed*1.7)
      const wPow=(0.95+windMag*2.4)*gust
      for(let j=1;j<CAPE_NY;j++){
        const v=heights[j]
        const vWeight=0.35+0.65*v
        for(let i=0;i<CAPE_NX;i++){
          const k=j*CAPE_NX+i
          const u=widths[i]
          const vx=(px[k]-ox[k])*0.86
          const vy=(py[k]-oy[k])*0.86
          const vz=(pz[k]-oz[k])*0.86
          ox[k]=px[k];oy[k]=py[k];oz[k]=pz[k]

          // Wind flutter + locomotion inertial drag + gravity
          const wave=Math.sin(ts*7.8-v*5.2+u*2.4+seed)*0.55+Math.cos(ts*11.4-v*7.1-u*3.0)*0.32
          const fx=dragX*6.8*vWeight+wave*wPow*1.55+u*0.95*v
          const fy=-9.4+dragY*6.5*vWeight+Math.abs(wave)*wPow*0.85+Math.max(0,-dragZ)*1.4*v
          const fz=dragZ*7.8*vWeight-wPow*(2.1+1.35*v)+wave*wPow*0.9

          px[k]+=vx+fx*dt2
          py[k]+=vy+fy*dt2
          pz[k]+=vz+fz*dt2
        }
      }

      projectConstraints()
    }
    writeGeometry()
  }

  function projectConstraints(){
    // Distance + shear + bend constraint projection
    for(let iter=0;iter<3;iter++){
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
      // Pill-capsule torso collision push-out so cape never penetrates white pill
      for(let k=CAPE_NX;k<CAPE_VERTS;k++){
        const cy=clamp(py[k],0.22,0.84)
        const f=(cy-0.22)/0.62
        const rPill=(0.218+(0.172-0.218)*f)+0.028
        const dx=px[k],dy=py[k]-cy,dz=pz[k]
        const d=Math.hypot(dx,dy,dz)
        if(d<rPill&&d>1e-5){
          const push=rPill/d
          px[k]=dx*push;py[k]=cy+dy*push;pz[k]=dz*push
        }
        // Floor clearance (keep cape above pill's ground hover plane)
        if(py[k]<-0.12)py[k]=-0.12
      }
    }
  }

  function writeGeometry(){
    // Write smooth deformed positions into main cape, gold/accent hem strip, and ink outline
    const attr=geo.attributes.position
    for(let k=0;k<CAPE_VERTS;k++){
      attr.setXYZ(k,px[k],py[k],pz[k])
    }
    attr.needsUpdate=true
    geo.computeVertexNormals()

    const norm=geo.attributes.normal
    const inkAttr=inkGeo.attributes.position
    for(let k=0;k<CAPE_VERTS;k++){
      const j=Math.floor(k/CAPE_NX)
      const i=k%CAPE_NX
      const edgeExpand=(i===0?-0.011:i===CAPE_NX-1?0.011:0)
      const hemExpand=(j===CAPE_NY-1?-0.012:0)
      inkAttr.setXYZ(
        k,
        px[k]+edgeExpand-norm.getX(k)*0.008,
        py[k]+hemExpand-norm.getY(k)*0.008,
        pz[k]-norm.getZ(k)*0.008
      )
    }
    inkAttr.needsUpdate=true

    // Hem trim band along bottom 2 rows
    const hAttr=hemGeo.attributes.position
    const rowPrev=(CAPE_NY-2)*CAPE_NX
    const rowBot=(CAPE_NY-1)*CAPE_NX
    for(let i=0;i<CAPE_NX;i++){
      const k1=rowPrev+i,k2=rowBot+i
      const mx=px[k1]*0.32+px[k2]*0.68
      const my=py[k1]*0.32+py[k2]*0.68
      const mz=pz[k1]*0.32+pz[k2]*0.68
      hAttr.setXYZ(i,mx+norm.getX(k2)*0.003,my+norm.getY(k2)*0.003,mz+norm.getZ(k2)*0.003)
      hAttr.setXYZ(CAPE_NX+i,px[k2]+norm.getX(k2)*0.003,py[k2]+norm.getY(k2)*0.003,pz[k2]+norm.getZ(k2)*0.003)
    }
    hAttr.needsUpdate=true
    hemGeo.computeVertexNormals()
  }

  return {group,mesh:capeMesh,update}
}
