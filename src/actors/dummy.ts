// Cel-shaded actor with independent rig landmarks and deterministic cloth.
import * as T from 'three'
import {createPhysicsCape} from './cape.js'
import {headRadius,eyeAnchor,eyeMaterials,attachFace} from './dummyFace.js'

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

const shoulderY=.835,shoulderRadius=.172

// Evaluate the pose in actor space, independently of the visible mesh and previous frames.
function dummyPosture(frame,bones,chest,headY,velocity,tSec,seedHash){
  const {base,tilt,center,gaze}=frame
  const {spine,chest:rib,pelvis,neck,head}=bones
  const pitch=clamp((spine[0]+rib[0])*.72+velocity.z*.038,-.52,.58)
  const roll=clamp(rib[2]*.65-velocity.x*.042,-.42,.42)
  const yaw=clamp((pelvis[1]+rib[1])*.55,-.85,.85)
  const hover=Math.sin(tSec*3.1+seedHash*.37)*.022
  const crouch=clamp(1.52-headY,-.18,.48)
  const stretch=clamp(1+velocity.length()*.012-crouch*.18+Math.sin(tSec*3.1+seedHash)*.01,.84,1.12)
  base.set(chest.x*.35,Math.max(.08,chest.y-.925+hover),chest.z*.35)
  tilt.set(pitch,yaw,roll)
  // Stretch the pill, but keep the head round with a fixed gap along the tilted axis.
  center.set(0,(shoulderY+shoulderRadius)*stretch+headRadius+.012,0)
    .applyEuler(tilt).add(base)
  gaze.set(
    clamp((neck[0]+head[0])*.62+pitch*.22,-.55,.55),
    clamp((neck[1]+head[1])*.72+yaw*.45,-1.05,1.05),
    clamp((neck[2]+head[2])*.55+roll*.28,-.45,.45)
  )
  return stretch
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
  const frame={base:new T.Vector3(),tilt:new T.Euler(),center:new T.Vector3(),gaze:new T.Euler()}
  function apply(skel,pose,previous,dt,tSec,seedHash){
    inv.copy(root.matrixWorld).invert()
    // The original humanoid head height drives crouch only, never the camera.
    const height=point.set(0,.06,0).applyMatrix4(skel.bones.head.matrixWorld).applyMatrix4(inv).y
    const chest=point.setFromMatrixPosition(skel.sockets.chest.matrixWorld).applyMatrix4(inv)
    const [x,y,z]=pose.rootPosition
    if(previous)velocity.set(x-previous[0],y-previous[1],z-previous[2]).divideScalar(dt)
    else velocity.fromArray(pose.velocity)
    velocity.applyQuaternion(rotation.copy(root.quaternion).invert())
    const stretch=dummyPosture(frame,pose.bones,chest,height,velocity,tSec,seedHash)
    const {base,tilt,center,gaze}=frame
    const width=1/Math.sqrt(stretch)
    torsoPivot.position.copy(base)
    torsoPivot.rotation.copy(tilt)
    torsoPivot.scale.set(width,stretch,width)
    headPivot.position.copy(center)
    headPivot.rotation.copy(gaze)
    headPivot.updateMatrixWorld(true)
  }
  return {dummyRoot,torsoPivot,headPivot,velocity,apply,eye:eyeAnchor,headRadius}
}

export function buildPillGeometry(seg=44){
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

function attachHands(dummyRoot,bodyMat,inkMat){
  const handGeo=new T.SphereGeometry(.112,28,20)
  const handInkGeo=buildOutlineGeometry(handGeo,.01)
  // Mesh.clone() allocates a default geometry and material before replacing
  // both. Build each node directly with the hand's two shared surfaces.
  function attach(name){
    const node=new T.Group()
    node.name=name
    const mesh=new T.Mesh(handGeo,bodyMat)
    mesh.castShadow=true
    mesh.receiveShadow=true
    node.add(mesh,new T.Mesh(handInkGeo,inkMat))
    dummyRoot.add(node)
    return node
  }
  const handLNode=attach('dummy_hand_L')
  const handRNode=attach('dummy_hand_R')
  const kickNode=attach('dummy_kick_R')
  kickNode.visible=false
  kickNode.scale.set(.91,.85,1.62)
  return {handLNode,handRNode,kickNode}
}

function attachShadows(dummyRoot,torsoPivot){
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
  return (pose,vHandL,vHandR)=>{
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
  }
}

export function evalExpressions(expressions,tSec,duration=4,seedHash=0,st:Partial<Record<'eyeOpen'|'browFurrow'|'browRaise'|'tears'|'tearDrop'|'pupil'|'manaSpark'|'mouth'|'smile'|'gazeX'|'gazeY',number>> & {talk?:boolean}={}){
  st.eyeOpen=1
  st.browFurrow=0.18
  st.browRaise=0
  st.tears=0
  st.tearDrop=0
  st.pupil=0
  st.manaSpark=0
  st.mouth=0;st.smile=0;st.gazeX=0;st.gazeY=0;st.talk=false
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
      if(cue.mouth!==undefined){st.mouth=Math.max(st.mouth,cue.mouth*w);st.talk||=Boolean(cue.talk)}
      if(cue.smile!==undefined)st.smile=st.smile*(1-w)+cue.smile*w
      if(cue.gaze){st.gazeX=st.gazeX*(1-w)+cue.gaze[0]*w;st.gazeY=st.gazeY*(1-w)+cue.gaze[1]*w}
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
  const eyes=eyeMaterials(pal,isGhost,opacity)

  const {dummyRoot,torsoPivot,headPivot,velocity}=skel.frame

  const pillGeo=buildPillGeometry(44)
  const pillMesh=new T.Mesh(pillGeo,bodyMat)
  pillMesh.name='dummy_torso'
  pillMesh.castShadow=true
  pillMesh.receiveShadow=true
  const pillInk=new T.Mesh(buildOutlineGeometry(pillGeo,0.014),inkMat)
  pillInk.name='dummy_torso_ink'
  torsoPivot.add(pillMesh,pillInk)

  const cape=hasCloak?createPhysicsCape(pal,isGhost,grad):null
  if(cape)torsoPivot.add(cape.group)

  const headGeo=new T.SphereGeometry(headRadius,36,26)
  const headMesh=new T.Mesh(headGeo,bodyMat)
  headMesh.name='dummy_head'
  headMesh.castShadow=true
  headMesh.receiveShadow=true
  const headInk=new T.Mesh(buildOutlineGeometry(headGeo,0.013),inkMat)
  headInk.name='dummy_head_ink'
  headPivot.add(headMesh,headInk)
  const updateFace=attachFace(skel.frame,expressions,eyes)
  const {handLNode,handRNode,kickNode}=attachHands(dummyRoot,bodyMat,inkMat)
  const updateShadows=attachShadows(dummyRoot,torsoPivot)
  const vHandL=new T.Vector3(),vHandR=new T.Vector3(),vInvRoot=new T.Matrix4()

  function update(tSec,pose,expState,windMag,seedHash){
    // Visuals and sockets are both sampled in the local space of the root.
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
    updateFace(expState)
    updateShadows(pose,vHandL,vHandR)
    // Under a costume nobody sees it.
    if(cape?.mesh.visible)cape.update(tSec,velocity,windMag,seedHash)
  }

  return {dummyRoot,handLNode,handRNode,update}
}
