import * as T from 'three'

const {clamp}=T.MathUtils
const colors={rim:0x1b1514,pupil:0x230f18,glint:0xfff9dd,tear:0xb8f0ff}
export const headRadius=.222
const eyeYaw=.365,eyePitch=-.105,eyeSurface=headRadius+.0048
export function eyeAnchor(side){
  return [side*eyeSurface*Math.cos(eyePitch)*Math.sin(eyeYaw),
    eyeSurface*Math.sin(eyePitch),eyeSurface*Math.cos(eyePitch)*Math.cos(eyeYaw)]
}

export function eyeMaterials(pal,isGhost,opacity){
  const eyeRimMat=new T.MeshBasicMaterial({
    color:colors.rim,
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
  return {eyeRimMat,eyeBaseCol,eyeHotCol,eyeGlowMat}
}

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

// Eyelid coordinates and yaw depend only on side and rim width. Keep the
// projection coefficients in double precision until writing vertex buffers.
function eyeProfile(side,margin){
  const halfWidth=.22+margin*1.15
  const samples=[]
  for(let i=0;i<EYE_RING_PTS;i++){
    const angle=(i/EYE_RING_PTS)*Math.PI*2
    const u=Math.cos(angle),v=Math.sin(angle)
    const signed=u*side
    const taper=Math.pow(clamp(1-u*u,0,1),.62)
    const lid=v>0?v*taper*(.84-.12*signed):v*taper*1.08
    const hook=signed<-.55?-.012*(Math.abs(signed)-.55):0
    const yaw=side*eyeYaw+u*halfWidth
    samples.push({signed,lid,hook,sinYaw:Math.sin(yaw),cosYaw:Math.cos(yaw)})
  }
  return {side,margin,samples}
}

const leftRim=eyeProfile(1,.017),rightRim=eyeProfile(-1,.017)
const leftGlow=eyeProfile(1,0),rightGlow=eyeProfile(-1,0)

function updateCurvedEyeGeometry(geo,{side,margin,samples},radius,open,slant){
  const pos=geo.attributes.position
  const halfHeight=Math.max(.018,.068*open+margin*.92)
  const angle=.062+slant*.055
  pos.setXYZ(0,radius*Math.cos(eyePitch)*Math.sin(side*eyeYaw),radius*Math.sin(eyePitch),
    radius*Math.cos(eyePitch)*Math.cos(side*eyeYaw))
  for(let i=0;i<samples.length;i++){
    const {signed,lid,hook,sinYaw,cosYaw}=samples[i]
    const pitch=eyePitch+lid*halfHeight+signed*angle+hook
    const ring=radius*Math.cos(pitch)
    pos.setXYZ(i+1,ring*sinYaw,radius*Math.sin(pitch),ring*cosYaw)
  }
  pos.needsUpdate=true
  // The unlit ink rim still exposes normals to geometry consumers.
  geo.computeVertexNormals()
}

function attachEyes(headPivot,{eyeRimMat,eyeGlowMat}){
  const eyeLRimGeo=buildCurvedEyeGeometry()
  const eyeRRimGeo=buildCurvedEyeGeometry()
  const eyeLGlowGeo=buildCurvedEyeGeometry()
  const eyeRGlowGeo=buildCurvedEyeGeometry()
  let lastOpen,lastSlant
  function updateEyes(open,slant){
    if(open===lastOpen&&slant===lastSlant)return
    updateCurvedEyeGeometry(eyeLRimGeo,leftRim,headRadius+0.0025,open,slant)
    updateCurvedEyeGeometry(eyeRRimGeo,rightRim,headRadius+0.0025,open,slant)
    updateCurvedEyeGeometry(eyeLGlowGeo,leftGlow,eyeSurface,open,slant)
    updateCurvedEyeGeometry(eyeRGlowGeo,rightGlow,eyeSurface,open,slant)
    lastOpen=open
    lastSlant=slant
  }
  updateEyes(1,0.15)

  const eyeLRim=new T.Mesh(eyeLRimGeo,eyeRimMat)
  const eyeRRim=new T.Mesh(eyeRRimGeo,eyeRimMat)
  const eyeLGlow=new T.Mesh(eyeLGlowGeo,eyeGlowMat)
  const eyeRGlow=new T.Mesh(eyeRGlowGeo,eyeGlowMat)
  eyeLRim.name='eye_L_rim';eyeRRim.name='eye_R_rim'
  eyeLGlow.name='eye_L_glow';eyeRGlow.name='eye_R_glow'
  headPivot.add(eyeLRim,eyeRRim,eyeLGlow,eyeRGlow)
  return updateEyes
}

// Pupil cues reveal a recessed ring and a small reflected point. A plain
// expression keeps the original unbroken luminous eye silhouette.
function attachIrises(frame,expressions,eyeBaseCol){
  const {headPivot}=frame
  const irises=[]
  if(expressions.some(e=>e.pupil!=null)){
    const irisGeo=new T.CircleGeometry(1,36)
    const pupilGeo=new T.CircleGeometry(.51,26)
    const glintGeo=new T.CircleGeometry(.16,14)
    const outer=new T.MeshBasicMaterial({color:eyeBaseCol.clone().multiplyScalar(.5)})
    const inner=new T.MeshBasicMaterial({color:colors.pupil})
    const glint=new T.MeshBasicMaterial({color:colors.glint})
    for(const side of [1,-1]){
      const iris=new T.Mesh(irisGeo,outer)
      const normal=new T.Vector3().fromArray(frame.eye(side)).normalize()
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
  return irises
}

export function attachFace(frame,expressions,materials){
  const {headPivot}=frame
  const {eyeGlowMat,eyeBaseCol,eyeHotCol}=materials
  const updateEyes=attachEyes(headPivot,materials)
  const irises=attachIrises(frame,expressions,eyeBaseCol)
  const tearMat=new T.MeshBasicMaterial({color:colors.tear,transparent:true,opacity:0.92})
  const tearGeo=new T.SphereGeometry(0.015,10,8)
  tearGeo.scale(0.72,1.35,0.72)
  const tearL=new T.Mesh(tearGeo,tearMat)
  const tearR=new T.Mesh(tearGeo,tearMat)
  tearL.visible=false;tearR.visible=false
  headPivot.add(tearL,tearR)
  const tmpEyeCol=new T.Color()

  return expState=>{
    const openAmt=clamp(expState?.eyeOpen??1.0,0.06,1.48)
    const slant=clamp((expState?.browFurrow??0.15)-(expState?.browRaise??0)*0.85,-0.75,1.25)
    const mana=clamp(expState?.manaSpark??0,0,1)
    updateEyes(openAmt,slant)

    tmpEyeCol.copy(eyeBaseCol).lerp(eyeHotCol,mana*0.72)
    eyeGlowMat.color.copy(tmpEyeCol)
    eyeGlowMat.emissive.copy(tmpEyeCol)
    eyeGlowMat.emissiveIntensity=1.65+mana*2.15
    for(const iris of irises){
      const size=Math.min(.012*openAmt,.018*(expState?.pupil??0))
      iris.visible=size>.0008
      iris.scale.setScalar(size)
    }

    const tears=expState?.tears??0
    const tDrop=expState?.tearDrop??0
    if(tears>0.32||tDrop>0.02){
      const dropY=-0.05-tDrop*0.095
      tearL.visible=tears>0.32
      tearR.visible=true
      tearL.position.set(0.088,dropY,headRadius-0.022)
      tearR.position.set(-0.088,dropY,headRadius-0.022)
      tearMat.opacity=clamp(Math.max(tears,tDrop>0?0.95:0),0,0.95)
    }else{
      tearL.visible=false;tearR.visible=false
    }
  }
}
