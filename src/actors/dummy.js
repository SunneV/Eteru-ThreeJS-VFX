// Minimalist cel-shaded anime VFX dummy with inverted-hull ink outlines, floating spherical hands,
// expressive glowing curved anime eyes (mimika), soft ground contact shadows, and a deterministic
// PBD physics cape (peleryna). Zero ShaderMaterial usage; 100% seek-deterministic f(t).
import * as T from 'three'

const PI=Math.PI
const clamp=(v,lo,hi)=>v<lo?lo:v>hi?hi:v
const smoothstep=(a,b,x)=>{
  const t=clamp((x-a)/Math.max(1e-6,b-a),0,1)
  return t*t*(3-2*t)
}

export const DUMMY_PALETTES={
  silhouette:{body:'#f3f5f8',shadow:'#c4ccd8',ink:'#151820',eye:'#ff6b3d',eyeHot:'#ffd27a',cape:'#282d3a',trim:'#525c75'},
  mannequin:{body:'#f5f6f8',shadow:'#c9cfd9',ink:'#151820',eye:'#ff703c',eyeHot:'#ffd882',cape:'#3a404f',trim:'#7d879b'},
  knight:{body:'#eef2f8',shadow:'#bcc6d6',ink:'#141822',eye:'#ff8d2c',eyeHot:'#ffe28a',cape:'#7a1f2c',trim:'#e5b54c'},
  mage:{body:'#f2f5fb',shadow:'#c0cbe0',ink:'#141824',eye:'#3ce0ff',eyeHot:'#d8ffff',cape:'#223266',trim:'#5ad8ff'},
  archmage_ivory:{body:'#f7f8fc',shadow:'#cbd2e0',ink:'#161922',eye:'#ff4c36',eyeHot:'#ffe08c',cape:'#f4f6fb',trim:'#e8ba4a'},
  archmage_dusk:{body:'#34394a',shadow:'#1d202c',ink:'#0d0f16',eye:'#c478ff',eyeHot:'#b4f4ff',cape:'#1e1a2f',trim:'#9a68f0'},
  archmage_witch:{body:'#282d3b',shadow:'#161924',ink:'#0c0e14',eye:'#3ef096',eyeHot:'#d2ffe8',cape:'#141824',trim:'#34d884'}
}

let sharedToonGrad=null
function getToonGradient(){
  if(sharedToonGrad)return sharedToonGrad
  // 4-band crisp anime cel ramp: cool cel shadow -> mid -> crisp white lit plane
  const data=new Uint8Array([
    158,158,158,255,
    176,176,176,255,
    244,244,244,255,
    255,255,255,255
  ])
  const tex=new T.DataTexture(data,4,1,T.RGBAFormat)
  tex.minFilter=T.NearestFilter
  tex.magFilter=T.NearestFilter
  tex.generateMipmaps=false
  tex.needsUpdate=true
  tex.userData={shared:true}
  sharedToonGrad=tex
  return tex
}

let sharedShadowTex=null
function getShadowTexture(){
  if(sharedShadowTex)return sharedShadowTex
  const n=64,data=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++){
    for(let x=0;x<n;x++){
      const dx=(x/(n-1))*2-1,dy=(y/(n-1))*2-1
      const r=Math.hypot(dx,dy)
      const a=Math.pow(clamp(1-r,0,1),1.85)*0.52
      const idx=(y*n+x)*4
      data[idx]=10;data[idx+1]=12;data[idx+2]=18;data[idx+3]=Math.round(a*255)
    }
  }
  const tex=new T.DataTexture(data,n,n,T.RGBAFormat)
  tex.minFilter=T.LinearFilter
  tex.magFilter=T.LinearFilter
  tex.generateMipmaps=false
  tex.needsUpdate=true
  tex.userData={shared:true}
  sharedShadowTex=tex
  return tex
}

// Smooth tapered pill/teardrop torso matching the uploaded VFX dummy silhouette:
// slightly fuller rounded base (r=0.218m) tapering cleanly to rounded shoulder dome (r=0.172m).
const shoulderY=.835,shoulderRadius=.172,headRadius=.222
const eyeYaw=.365,eyePitch=-.105,eyeSurface=headRadius+.0048

// Evaluate the pose in actor space, independently of the visible mesh and previous frames.
function dummyPosture(bones,chest,headY,velocity,tSec,seedHash){
  const {spine,chest:rib,pelvis,neck,head}=bones
  const pitch=clamp((spine[0]+rib[0])*.72+velocity.z*.038,-.52,.58)
  const roll=clamp(rib[2]*.65-velocity.x*.042,-.42,.42)
  const yaw=clamp((pelvis[1]+rib[1])*.55,-.85,.85)
  const hover=Math.sin(tSec*3.1+seedHash*.37)*.022
  const crouch=clamp(1.52-headY,-.18,.48)
  const stretch=clamp(1+velocity.length()*.012-crouch*.18+Math.sin(tSec*3.1+seedHash)*.01,.84,1.12)
  const base=new T.Vector3(chest.x*.35,Math.max(.08,chest.y-.925+hover),chest.z*.35)
  const tilt=new T.Euler(pitch,yaw,roll)
  // Stretch the pill, but keep the head round with a fixed gap along the tilted axis.
  const center=new T.Vector3(0,(shoulderY+shoulderRadius)*stretch+headRadius+.012,0)
    .applyEuler(tilt).add(base)
  const gaze=new T.Euler(
    clamp((neck[0]+head[0])*.62+pitch*.22,-.55,.55),
    clamp((neck[1]+head[1])*.72+yaw*.45,-1.05,1.05),
    clamp((neck[2]+head[2])*.55+roll*.28,-.45,.45)
  )
  return {base,tilt,stretch,center,gaze}
}

// Both the mesh rig and the sampling rig own the same lightweight landmarks.
export function createDummyFrame(root){
  const dummyRoot=new T.Group(),torsoPivot=new T.Group(),headPivot=new T.Group()
  dummyRoot.name='cel_dummy_root'
  torsoPivot.name='dummy_torso_pivot'
  headPivot.name='dummy_head_pivot'
  root.add(dummyRoot)
  dummyRoot.add(torsoPivot,headPivot)
  const inv=new T.Matrix4(),rotation=new T.Quaternion(),point=new T.Vector3()
  const velocity=new T.Vector3()
  function apply(skel,pose,previous,dt,tSec,seedHash){
    inv.copy(root.matrixWorld).invert()
    // The original humanoid head height drives crouch only, never the camera.
    const height=point.set(0,.06,0).applyMatrix4(skel.bones.head.matrixWorld).applyMatrix4(inv).y
    const chest=point.setFromMatrixPosition(skel.sockets.chest.matrixWorld).applyMatrix4(inv)
    const [x,y,z]=pose.rootPosition
    if(previous)velocity.set(x-previous[0],y-previous[1],z-previous[2]).divideScalar(dt)
    else velocity.fromArray(pose.velocity)
    velocity.applyQuaternion(rotation.copy(root.quaternion).invert())
    const {base,tilt,stretch,center,gaze}=dummyPosture(pose.bones,chest,height,velocity,tSec,seedHash)
    const width=1/Math.sqrt(stretch)
    torsoPivot.position.copy(base)
    torsoPivot.rotation.copy(tilt)
    torsoPivot.scale.set(width,stretch,width)
    headPivot.position.copy(center)
    headPivot.rotation.copy(gaze)
    headPivot.updateMatrixWorld(true)
  }
  const eye=side=>[side*eyeSurface*Math.cos(eyePitch)*Math.sin(eyeYaw),
    eyeSurface*Math.sin(eyePitch),eyeSurface*Math.cos(eyePitch)*Math.cos(eyeYaw)]
  return {dummyRoot,torsoPivot,headPivot,velocity,apply,eye,headRadius}
}

function buildPillGeometry(seg=44){
  const pts=[]
  const rBot=.218,rTop=shoulderRadius,yBot=.218,yTop=shoulderY
  const botSteps=12
  for(let i=0;i<=botSteps;i++){
    const a=-PI*0.5+(i/botSteps)*PI*0.5
    pts.push(new T.Vector2(Math.max(1e-4,Math.cos(a)*rBot),yBot+Math.sin(a)*rBot))
  }
  const midSteps=10
  for(let i=1;i<midSteps;i++){
    const f=i/midSteps
    const r=rBot+(rTop-rBot)*smoothstep(0,1,f)
    pts.push(new T.Vector2(r,yBot+(yTop-yBot)*f))
  }
  const topSteps=12
  for(let i=0;i<=topSteps;i++){
    const a=(i/topSteps)*PI*0.5
    pts.push(new T.Vector2(Math.max(1e-4,Math.cos(a)*rTop),yTop+Math.sin(a)*rTop))
  }
  const geo=new T.LatheGeometry(pts,seg)
  geo.computeVertexNormals()
  return geo
}

// Displace geometry along unit vertex normals for crisp BackSide anime ink outline.
function buildOutlineGeometry(srcGeo,thickness){
  const geo=srcGeo.clone()
  geo.computeVertexNormals()
  const pos=geo.attributes.position
  const norm=geo.attributes.normal
  for(let i=0;i<pos.count;i++){
    pos.setXYZ(
      i,
      pos.getX(i)+norm.getX(i)*thickness,
      pos.getY(i)+norm.getY(i)*thickness,
      pos.getZ(i)+norm.getZ(i)*thickness
    )
  }
  pos.needsUpdate=true
  return geo
}

// Curved anime almond/wedge eye mesh projected directly onto the spherical head surface.
// Deformed dynamically per-frame for crisp anime eye mimika (slant, open/blink, shock, fury).
const EYE_RING_PTS=40
function buildCurvedEyeGeometry(){
  // Fan from the center to the curved eyelid.
  const pos=new Float32Array((EYE_RING_PTS+1)*3)
  const idx=[]
  for(let i=0;i<EYE_RING_PTS;i++){
    idx.push(0,1+i,1+((i+1)%EYE_RING_PTS))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(pos,3))
  geo.setIndex(idx)
  return geo
}

function updateCurvedEyeGeometry(geo,side,radius,openAmt,slantAmt,scaleMargin=0){
  // side: +1 = actor's left (+X), -1 = actor's right (-X)
  const pos=geo.attributes.position
  const baseYaw=side*eyeYaw
  const basePitch=eyePitch
  const halfW=0.22+scaleMargin*1.15
  const halfH=Math.max(0.018,0.068*openAmt+scaleMargin*0.92)
  const project=(yaw,pitch,i)=>{
    const cp=Math.cos(pitch),sp=Math.sin(pitch)
    const sy=Math.sin(yaw),cy=Math.cos(yaw)
    pos.setXYZ(i,radius*cp*sy,radius*sp,radius*cp*cy)
  }
  project(baseYaw,basePitch,0)
  for(let i=0;i<EYE_RING_PTS;i++){
    const a=(i/EYE_RING_PTS)*PI*2
    const u=Math.cos(a) // -1..+1 horizontal (inward = -side, outward = +side)
    const v=Math.sin(a) // -1..+1 vertical
    const uSigned=u*side // -1 = inner corner (near nose), +1 = outer corner
    // Sharp tapered almond corners (pinched at uSigned = ±1)
    const taper=Math.pow(clamp(1-u*u,0,1),0.62)
    // Upper lid slightly flatter/sharper than rounded lower lid
    const lidY=v>0?v*taper*(0.84-0.12*uSigned):v*taper*1.08
    // Fierce anime slant (\ /) lifts outer corner and dips inner corner
    const tilt=uSigned*(0.062+slantAmt*0.055)
    // Inner corner slightly sharper downward hook
    const innerHook=uSigned<-0.55?-0.012*(Math.abs(uSigned)-0.55):0
    const yaw=baseYaw+u*halfW
    const pitch=basePitch+lidY*halfH+tilt+innerHook
    project(yaw,pitch,1+i)
  }
  pos.needsUpdate=true
  geo.computeVertexNormals()
}

// Smooth continuous PBD physics cape (peleryna) anchored to upper back of the pill torso.
const CAPE_NX=9
const CAPE_NY=10
const CAPE_VERTS=CAPE_NX*CAPE_NY

function createPhysicsCape(pal,isGhost){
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
    gradientMap:getToonGradient(),
    side:T.DoubleSide,
    transparent:isGhost,
    opacity
  })
  const trimMat=new T.MeshToonMaterial({
    color:pal.trim,
    gradientMap:getToonGradient(),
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

  const constraints=[]
  const addC=(a,b,stiff)=>{
    const dx=restX[b]-restX[a],dy=restY[b]-restY[a],dz=restZ[b]-restZ[a]
    constraints.push([a,b,Math.hypot(dx,dy,dz),stiff])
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

  // Scratch PBD buffers (stateless deterministic window per update!)
  const px=new Float32Array(CAPE_VERTS),py=new Float32Array(CAPE_VERTS),pz=new Float32Array(CAPE_VERTS)
  const ox=new Float32Array(CAPE_VERTS),oy=new Float32Array(CAPE_VERTS),oz=new Float32Array(CAPE_VERTS)

  function update(tSec,localVel,windMag,seedHash){
    const steps=9
    const dt=1/60
    const dt2=dt*dt
    const seed=seedHash*0.173

    // Initialize from rest pose draped gently backward with current drag
    const dragX=clamp(-localVel[0]*0.32,-2.2,2.2)
    const dragY=clamp(-localVel[1]*0.26,-1.8,2.2)
    const dragZ=clamp(-localVel[2]*0.36,-2.6,1.6)
    for(let k=0;k<CAPE_VERTS;k++){
      const v=Math.floor(k/CAPE_NX)/(CAPE_NY-1)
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
        const v=j/(CAPE_NY-1)
        const vWeight=0.35+0.65*v
        for(let i=0;i<CAPE_NX;i++){
          const k=j*CAPE_NX+i
          const u=i/(CAPE_NX-1)*2-1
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

      // Distance + shear + bend constraint projection
      for(let iter=0;iter<3;iter++){
        for(let c=0;c<constraints.length;c++){
          const [a,b,restL,stiff]=constraints[c]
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

  return {group,update}
}

export function evalExpressions(expressions,tSec,duration=4,seedHash=0){
  const st={
    eyeOpen:1.0,
    browFurrow:0.18,
    browRaise:0.0,
    tears:0.0,
    tearDrop:0.0,
    pupil:0,
    manaSpark:0.0
  }
  const dur=Math.max(1e-5,duration)
  const tNorm=clamp(tSec/dur,0,1)
  if(Array.isArray(expressions)){
    for(const cue of expressions){
      if(!cue)continue
      let a=0,b=1
      if(Array.isArray(cue.at)&&cue.at.length>=2){
        a=cue.at[0];b=cue.at[1]
        if(a>1||b>1){a/=dur;b/=dur}
      }else if(cue.start!==undefined&&cue.end!==undefined){
        a=cue.start/dur;b=cue.end/dur
      }
      const pad=Math.min(0.018,(b-a)*(cue.fade??0.22))
      if(tNorm<a-pad||tNorm>b+pad)continue
      const wIn=smoothstep(a-pad,a+pad,tNorm)
      const wOut=cue.hold?1:(1-smoothstep(b-pad,b+pad,tNorm))
      const localU=clamp((tNorm-a)/Math.max(1e-5,b-a),0,1)
      const w=wIn*wOut*(cue.ramp?localU:1)
      if(cue.blink!==undefined)st.eyeOpen=st.eyeOpen*(1-w)+(1-clamp(cue.blink,0,0.96))*w
      if(cue.eyeWide!==undefined)st.eyeOpen=st.eyeOpen*(1-w)+(1+cue.eyeWide*0.48)*w
      if(cue.eyeOpen!==undefined)st.eyeOpen=st.eyeOpen*(1-w)+cue.eyeOpen*w
      if(cue.browAngry!==undefined)st.browFurrow=st.browFurrow*(1-w)+(0.2+cue.browAngry*0.95)*w
      if(cue.grimace!==undefined)st.browFurrow=Math.max(st.browFurrow,(0.3+cue.grimace*0.75)*w)
      if(cue.browSad!==undefined)st.browRaise=st.browRaise*(1-w)+cue.browSad*0.9*w
      if(cue.pupil!==undefined)st.pupil=Math.max(st.pupil,clamp(cue.pupil,0,1)*w)
      if(cue.manaSpark!==undefined)st.manaSpark=Math.max(st.manaSpark,cue.manaSpark*w)
      if(cue.tears!==undefined)st.tears=Math.max(st.tears,cue.tears*w)
      if(cue.tearPool!==undefined)st.tears=Math.max(st.tears,cue.tearPool*0.75*w)
      if(cue.tearDrop!==undefined&&cue.tearDrop>0)st.tearDrop=Math.max(st.tearDrop,localU*cue.tearDrop*w)
    }
  }
  const blinkPeriod=4.1+(seedHash%7)*0.23
  const bPhase=(tSec+seedHash*0.31)%blinkPeriod
  if(bPhase>blinkPeriod-0.14&&st.eyeOpen>0.65){
    const u=(bPhase-(blinkPeriod-0.14))/0.14
    const blink=Math.sin(u*PI)
    st.eyeOpen=Math.max(0.08,st.eyeOpen*(1-blink*0.88))
  }
  return st
}

// Build the complete minimalist cel-shaded VFX dummy directly onto the actor skeleton.
// Keeps the actor sockets accurate while hiding the articulated limbs and replacing them
// with the clean floating pill torso, sphere head, glowing curved anime eyes, floating sphere hands,
// soft ground contact shadows, and optional PBD physics cape.
export function buildCelDummy(skel,style,hasCloak,colors,isGhost,expressions=[]){
  const pal={...(DUMMY_PALETTES[style]??DUMMY_PALETTES.silhouette)}
  if(Array.isArray(colors)&&colors.length===3&&!DUMMY_PALETTES[style]){
    pal.body=colors[1];pal.eye=colors[2]
  }
  const opacity=isGhost?0.42:1
  const grad=getToonGradient()

  const bodyMat=new T.MeshToonMaterial({
    color:pal.body,
    gradientMap:grad,
    transparent:isGhost,
    opacity
  })
  const inkMat=new T.MeshBasicMaterial({
    color:pal.ink,
    side:T.BackSide,
    transparent:isGhost,
    opacity
  })
  const eyeRimMat=new T.MeshBasicMaterial({
    color:0x1b1514,
    transparent:isGhost,
    opacity
  })
  const eyeBaseCol=new T.Color(pal.eye)
  const eyeHotCol=new T.Color(pal.eyeHot)
  const eyeGlowMat=new T.MeshStandardMaterial({
    color:pal.eye,
    emissive:pal.eye,
    emissiveIntensity:1.75,
    roughness:0.15,
    metalness:0.0,
    transparent:isGhost,
    opacity
  })

  const {dummyRoot,torsoPivot,headPivot,velocity}=skel.frame

  // 1. Hovering tapered pill torso (pivots smoothly around its center of mass)
  const pillGeo=buildPillGeometry(44)
  const pillMesh=new T.Mesh(pillGeo,bodyMat)
  pillMesh.name='dummy_torso'
  pillMesh.castShadow=true
  pillMesh.receiveShadow=true
  const pillInk=new T.Mesh(buildOutlineGeometry(pillGeo,0.014),inkMat)
  pillInk.name='dummy_torso_ink'
  torsoPivot.add(pillMesh,pillInk)

  // 2. Optional deterministic PBD physics cape (peleryna) mounted to pill shoulders
  const cape=hasCloak?createPhysicsCape(pal,isGhost):null
  if(cape)torsoPivot.add(cape.group)

  // 3. Hovering spherical head + crisp curved glowing anime eyes + mimika tear drop
  const headR=headRadius
  const headGeo=new T.SphereGeometry(headR,36,26)
  const headMesh=new T.Mesh(headGeo,bodyMat)
  headMesh.name='dummy_head'
  headMesh.castShadow=true
  headMesh.receiveShadow=true
  const headInk=new T.Mesh(buildOutlineGeometry(headGeo,0.013),inkMat)
  headInk.name='dummy_head_ink'
  headPivot.add(headMesh,headInk)

  const eyeLRimGeo=buildCurvedEyeGeometry()
  const eyeRRimGeo=buildCurvedEyeGeometry()
  const eyeLGlowGeo=buildCurvedEyeGeometry()
  const eyeRGlowGeo=buildCurvedEyeGeometry()
  updateCurvedEyeGeometry(eyeLRimGeo,1,headR+0.0025,1,0.15,0.017)
  updateCurvedEyeGeometry(eyeRRimGeo,-1,headR+0.0025,1,0.15,0.017)
  updateCurvedEyeGeometry(eyeLGlowGeo,1,eyeSurface,1,0.15,0)
  updateCurvedEyeGeometry(eyeRGlowGeo,-1,eyeSurface,1,0.15,0)

  const eyeLRim=new T.Mesh(eyeLRimGeo,eyeRimMat)
  const eyeRRim=new T.Mesh(eyeRRimGeo,eyeRimMat)
  const eyeLGlow=new T.Mesh(eyeLGlowGeo,eyeGlowMat)
  const eyeRGlow=new T.Mesh(eyeRGlowGeo,eyeGlowMat)
  eyeLRim.name='eye_L_rim';eyeRRim.name='eye_R_rim'
  eyeLGlow.name='eye_L_glow';eyeRGlow.name='eye_R_glow'
  headPivot.add(eyeLRim,eyeRRim,eyeLGlow,eyeRGlow)

  // Pupil cues reveal a recessed ring and a small reflected point. A plain
  // expression keeps the original unbroken luminous eye silhouette.
  const irises=[]
  if(expressions.some(e=>e.pupil!=null)){
    const irisGeo=new T.CircleGeometry(1,36)
    const pupilGeo=new T.CircleGeometry(.51,26)
    const glintGeo=new T.CircleGeometry(.16,14)
    const outer=new T.MeshBasicMaterial({color:eyeBaseCol.clone().multiplyScalar(.5)})
    const inner=new T.MeshBasicMaterial({color:0x230f18})
    const glint=new T.MeshBasicMaterial({color:0xfff9dd})
    for(const side of [1,-1]){
      const iris=new T.Mesh(irisGeo,outer)
      const normal=new T.Vector3().fromArray(skel.frame.eye(side)).normalize()
      iris.position.copy(normal).multiplyScalar(eyeSurface+.0013)
      iris.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal)
      const pupil=new T.Mesh(pupilGeo,inner),specular=new T.Mesh(glintGeo,glint)
      pupil.position.z=.04
      specular.position.set(-.31,.32,.08)
      iris.add(pupil,specular)
      headPivot.add(iris)
      irises.push(iris)
    }
  }

  // Expressive glowing cel tear drop (shown only when exp.tears > 0.35 or exp.tearDrop > 0.02)
  const tearMat=new T.MeshBasicMaterial({color:0xb8f0ff,transparent:true,opacity:0.92})
  const tearGeo=new T.SphereGeometry(0.015,10,8)
  tearGeo.scale(0.72,1.35,0.72)
  const tearL=new T.Mesh(tearGeo,tearMat)
  const tearR=new T.Mesh(tearGeo,tearMat)
  tearL.visible=false;tearR.visible=false
  headPivot.add(tearL,tearR)

  // 4. Two detached floating spherical hands with crisp ink outlines
  const handR=0.112
  const handGeo=new T.SphereGeometry(handR,28,20)
  const handInkGeo=buildOutlineGeometry(handGeo,0.01)

  const handLNode=new T.Group()
  handLNode.name='dummy_hand_L'
  const handLMesh=new T.Mesh(handGeo,bodyMat)
  handLMesh.castShadow=true
  handLMesh.receiveShadow=true
  handLNode.add(handLMesh,new T.Mesh(handInkGeo,inkMat))
  dummyRoot.add(handLNode)

  const handRNode=new T.Group()
  handRNode.name='dummy_hand_R'
  const handRMesh=new T.Mesh(handGeo,bodyMat)
  handRMesh.castShadow=true
  handRMesh.receiveShadow=true
  handRNode.add(handRMesh,new T.Mesh(handInkGeo,inkMat))
  dummyRoot.add(handRNode)
  const kickNode=handRNode.clone()
  kickNode.name='dummy_kick_R'
  kickNode.visible=false
  kickNode.scale.set(.91,.85,1.62)
  dummyRoot.add(kickNode)

  // 5. Soft ground contact shadows under pill body AND both floating hands
  const shadMatBody=new T.MeshBasicMaterial({
    map:getShadowTexture(),transparent:true,depthWrite:false,opacity:0.62
  })
  const shadMatHand=new T.MeshBasicMaterial({
    map:getShadowTexture(),transparent:true,depthWrite:false,opacity:0.42
  })
  const shadGeo=new T.PlaneGeometry(1,1).rotateX(-PI*0.5)
  const bodyShadow=new T.Mesh(shadGeo,shadMatBody)
  const handLShadow=new T.Mesh(shadGeo,shadMatHand)
  const handRShadow=new T.Mesh(shadGeo,shadMatHand)
  bodyShadow.name='dummy_shadow_body'
  handLShadow.name='dummy_shadow_handL'
  handRShadow.name='dummy_shadow_handR'
  bodyShadow.renderOrder=1;handLShadow.renderOrder=1;handRShadow.renderOrder=1
  dummyRoot.add(bodyShadow,handLShadow,handRShadow)

  // Reusable scratch vectors (zero per-frame allocations)
  const vHandL=new T.Vector3(),vHandR=new T.Vector3(),vInvRoot=new T.Matrix4()
  const tmpEyeCol=new T.Color()

  function update(tSec,pose,expState,windMag,seedHash){
    // Compute root-local positions of key skeleton landmarks so sockets & visuals stay 1:1 locked!
    skel.root.updateMatrixWorld(true)
    vInvRoot.copy(skel.root.matrixWorld).invert()

    skel.sockets.hand_L.getWorldPosition(vHandL).applyMatrix4(vInvRoot)
    skel.sockets.hand_R.getWorldPosition(vHandR).applyMatrix4(vInvRoot)

    // Clearance is solved on the rig before the weapon and hands are sampled.
    handLNode.position.copy(vHandL)
    handRNode.position.copy(vHandR)
    kickNode.visible=pose.clip==='spinning_kick'
    if(kickNode.visible){
      skel.sockets.foot_R.getWorldPosition(kickNode.position).applyMatrix4(vInvRoot)
      const u=pose.clipPhase
      const fade=T.MathUtils.smoothstep(u,.04,.22)*(1-T.MathUtils.smoothstep(u,.78,.96))
      kickNode.scale.set(.91*fade,.85*fade,1.62*fade)
    }

    // Update glowing curved anime eyes (mimika!)
    const openAmt=clamp(expState?.eyeOpen??1.0,0.06,1.48)
    const slant=clamp((expState?.browFurrow??0.15)-(expState?.browRaise??0)*0.85,-0.75,1.25)
    const mana=clamp(expState?.manaSpark??0,0,1)
    updateCurvedEyeGeometry(eyeLRimGeo,1,headR+0.0025,openAmt,slant,0.017)
    updateCurvedEyeGeometry(eyeRRimGeo,-1,headR+0.0025,openAmt,slant,0.017)
    updateCurvedEyeGeometry(eyeLGlowGeo,1,eyeSurface,openAmt,slant,0)
    updateCurvedEyeGeometry(eyeRGlowGeo,-1,eyeSurface,openAmt,slant,0)

    tmpEyeCol.copy(eyeBaseCol).lerp(eyeHotCol,mana*0.72)
    eyeGlowMat.color.copy(tmpEyeCol)
    eyeGlowMat.emissive.copy(tmpEyeCol)
    eyeGlowMat.emissiveIntensity=1.65+mana*2.15
    for(const iris of irises){
      const size=Math.min(.012*openAmt,.018*(expState?.pupil??0))
      iris.visible=size>.0008
      iris.scale.setScalar(size)
    }

    // Expressive glowing tear droplets when crying or epilogue tearDrop triggers
    const tears=expState?.tears??0
    const tDrop=expState?.tearDrop??0
    if(tears>0.32||tDrop>0.02){
      const dropY=-0.05-tDrop*0.095
      tearL.visible=tears>0.32
      tearR.visible=true
      tearL.position.set(0.088,dropY,headR-0.022)
      tearR.position.set(-0.088,dropY,headR-0.022)
      tearMat.opacity=clamp(Math.max(tears,tDrop>0?0.95:0),0,0.95)
    }else{
      tearL.visible=false;tearR.visible=false
    }

    // Update ground contact shadows (only visible near ground; fade softly when soaring high!)
    const alt=Math.max(0,pose.rootPosition?.[1]??0)
    const groundVis=clamp(1-alt*0.18,0,1)
    const shadowY=-alt+0.012
    bodyShadow.visible=groundVis>0.03
    handLShadow.visible=groundVis>0.03
    handRShadow.visible=groundVis>0.03
    if(groundVis>0.03){
      const bScale=0.82+alt*0.12
      bodyShadow.position.set(torsoPivot.position.x-0.06,shadowY,torsoPivot.position.z-0.05)
      bodyShadow.scale.set(bScale*0.85,1,bScale*1.15)
      shadMatBody.opacity=0.58*groundVis
      handLShadow.position.set(vHandL.x-0.08,shadowY+0.001,vHandL.z-0.06)
      handLShadow.scale.setScalar(0.34+vHandL.y*0.08)
      handRShadow.position.set(vHandR.x-0.08,shadowY+0.001,vHandR.z-0.06)
      handRShadow.scale.setScalar(0.34+vHandR.y*0.08)
      shadMatHand.opacity=0.38*groundVis
    }

    // Step deterministic PBD physics cape (peleryna)
    if(cape){
      cape.update(tSec,velocity.toArray(),windMag,seedHash)
    }
  }

  return {dummyRoot,handLNode,handRNode,update}
}
