import * as T from 'three'
import {lcg} from '../core/rng.js'
import {clamp,smooth} from './stageProgress.js'
import {makeCloudPanoramaTexture,makeGroundDetailTexture,makeScorchTexture} from './meadowTextures.js'

function makeSkyDomeGeo(radius=215){
  const geo=new T.SphereGeometry(radius,44,30)
  const pos=geo.attributes.position
  const cols=new Float32Array(pos.count*3)
  const cZenith=new T.Color(0x4068a5)
  const cUpper=new T.Color(0x768ab7)
  const cMid=new T.Color(0xb8a3b6)
  const cHoriz=new T.Color(0xf6cfa0)
  const tmp=new T.Color()
  for(let i=0;i<pos.count;i++){
    const yNorm=clamp(pos.getY(i)/radius,-0.25,1)
    if(yNorm<0.04)tmp.copy(cHoriz)
    else if(yNorm<0.20)tmp.copy(cHoriz).lerp(cMid,(yNorm-0.04)/0.16)
    else if(yNorm<0.48)tmp.copy(cMid).lerp(cUpper,(yNorm-0.20)/0.28)
    else tmp.copy(cUpper).lerp(cZenith,(yNorm-0.48)/0.52)
    cols[i*3]=tmp.r;cols[i*3+1]=tmp.g;cols[i*3+2]=tmp.b
  }
  geo.setAttribute('color',new T.BufferAttribute(cols,3))
  return geo
}

function makeSnowMountainGeo(radius,height,seedOff=1){
  const geo=new T.ConeGeometry(radius,height,32,14)
  const pos=geo.attributes.position
  const cols=new Float32Array(pos.count*3)
  const cBase=new T.Color(0x77728a)
  const cMid=new T.Color(0x9898ae)
  const cSnow=new T.Color(0xf0f3fa)
  const tmp=new T.Color()
  const halfH=height*0.5
  for(let i=0;i<pos.count;i++){
    let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const yNorm=clamp((y+halfH)/Math.max(1e-4,height),0,1)
    const ang=Math.atan2(z,x)
    // Offset summits and fold the faces into ridges so adjacent peaks overlap.
    const ridge=1+0.18*Math.sin(ang*3+seedOff)+0.1*Math.cos(ang*5-seedOff*1.7)
    x*=ridge;z*=ridge
    const crease=Math.sin(ang*11+seedOff+yNorm*3.1)
    const ridgeNoise=0.58*crease+0.42*Math.cos(x*2+z*2.7+seedOff)
    y+=height*(0.14*ridgeNoise*Math.sin(Math.PI*yNorm)+0.05*Math.cos(ang*7+seedOff)*(1-yNorm))
    x+=radius*0.65*Math.sin(seedOff)*yNorm
    z+=radius*0.45*Math.cos(seedOff*3)*yNorm
    pos.setXYZ(i,x,y,z)
    const snowLine=0.52+0.13*Math.sin(ang*4+seedOff)+ridgeNoise*0.13
    if(yNorm<snowLine)tmp.copy(cBase).lerp(cMid,yNorm/snowLine)
    else tmp.copy(cMid).lerp(cSnow,smooth((yNorm-snowLine)/0.24))
    tmp.multiplyScalar(0.86+0.13*crease)
    cols[i*3]=tmp.r;cols[i*3+1]=tmp.g;cols[i*3+2]=tmp.b
  }
  geo.setAttribute('color',new T.BufferAttribute(cols,3))
  geo.computeVertexNormals()
  return geo
}

export function makeCraggyRockGeo(radius=2.1,detail=2,seedVal=808){
  const geo=new T.IcosahedronGeometry(radius,detail)
  const pos=geo.attributes.position
  const rng=lcg(seedVal)
  const planes=Array.from({length:7},()=>{
    const a=rng()*Math.PI*2,b=(rng()-0.5)*Math.PI
    return [Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b),0.72+rng()*0.25]
  })
  for(let i=0;i<pos.count;i++){
    let x=pos.getX(i),y=pos.getY(i)*0.72,z=pos.getZ(i)*0.84
    const n=1+0.12*Math.sin(x*2.3+y*1.9)+0.08*Math.cos(z*2.7-x*1.7)
    x*=n;y*=n;z*=n
    for(const [nx,ny,nz,lim] of planes){
      const d=(x*nx+y*ny+z*nz)/radius
      if(d>lim){
        const cut=(d-lim)*radius*0.65
        x-=nx*cut;y-=ny*cut;z-=nz*cut
      }
    }
    pos.setXYZ(i,x,y,z)
  }
  geo.computeVertexNormals()
  return geo
}

export function createMeadowTerrain(group,rng,fieldR){
  // 1. Anime Sunset Sky Dome + Painted Cloud & God-Ray Horizon Cylinder
  // The valley-wide camera pulls back to 56 m. Keep the opposite sky inside its 260 m far plane.
  const skyGeo=makeSkyDomeGeo(fieldR*1.21)
  const skyMat=new T.MeshBasicMaterial({
    color:0xffffff,
    vertexColors:true,
    side:T.BackSide,
    depthWrite:false,
    fog:false
  })
  const skyMesh=new T.Mesh(skyGeo,skyMat)
  skyMesh.name='meadow_sky_dome'
  skyMesh.frustumCulled=false
  group.add(skyMesh)

  const cloudTex=makeCloudPanoramaTexture()
  const cloudHorizMat=new T.MeshBasicMaterial({
    color:0xffffff,
    map:cloudTex,
    transparent:true,
    opacity:0.92,
    side:T.BackSide,
    depthWrite:false,
    fog:false
  })
  const cloudHoriz=new T.Mesh(new T.CylinderGeometry(fieldR*1.1,fieldR*1.1,162,72,1,true),cloudHorizMat)
  cloudHoriz.position.set(0,76,0)
  cloudHoriz.frustumCulled=false
  group.add(cloudHoriz)

  // 2. Distant Hazy Snow-Capped Alpine Mountain Ring (soft aerial perspective, pushed far back to r ~ 142m)
  const mountainMat=new T.MeshStandardMaterial({
    color:0xffffff,
    vertexColors:true,
    flatShading:true,
    emissive:0x595672,
    emissiveIntensity:0.32,
    roughness:0.95,
    metalness:0.02
  })
  const mountainGroup=new T.Group()
  mountainGroup.name='meadow_mountains'
  const peakCount=52
  for(let i=0;i<peakCount;i++){
    const a=(i/peakCount)*Math.PI*2
    const rDist=fieldR*0.88+(rng()-0.5)*12
    const h=12+rng()*12
    const rad=12+rng()*17
    const peak=new T.Mesh(makeSnowMountainGeo(rad,h,i*1.7+1),mountainMat)
    peak.position.set(Math.cos(a)*rDist,h*0.36-2.4,Math.sin(a)*rDist)
    peak.rotation.y=a+rng()*0.5
    peak.scale.set(1.45,0.88,0.82)
    mountainGroup.add(peak)
  }
  group.add(mountainGroup)

  // 3. Textured Sunlit Meadow Ground -> Charred Basin -> Grey-Ash Wasteland
  const groundTex=makeGroundDetailTexture()
  const groundMat=new T.MeshStandardMaterial({
    color:0x96a657,
    map:groundTex,
    emissive:0x142009,
    emissiveIntensity:0.22,
    roughness:0.93,
    metalness:0.02
  })
  // Rings of planted terrain get denser near the duel where the camera skims the grass.
  const groundGeo=new T.RingGeometry(0.001,fieldR,128,104).rotateX(-Math.PI*0.5)
  const plane=groundGeo.attributes.position
  const grades=new Float32Array(plane.count*3)
  for(let i=0;i<plane.count;i++){
    const x=plane.getX(i),z=plane.getZ(i),r=Math.hypot(x,z)
    const sunPatch=0.11*Math.sin(0.33*x+0.22*z)+0.085*Math.cos(0.47*x-0.65*z)+0.048*Math.sin(2.4*x+z)
    const shade=0.86+sunPatch+0.12*Math.cos((x-1)*0.17)
    const distance=smooth((r-24)/65)
    const fold=2.4*Math.sin(x*0.088)+1.4*Math.sin(0.15*z+0.63)
    plane.setY(i,smooth((r-31)/40)*(2.6+fold))
    grades[i*3]=shade
    grades[i*3+1]=shade*(1-distance*0.05)
    grades[i*3+2]=shade+distance*0.43
  }
  groundGeo.setAttribute('color',new T.BufferAttribute(grades,3))
  groundGeo.computeVertexNormals()
  groundMat.vertexColors=true
  const groundMesh=new T.Mesh(groundGeo,groundMat)
  groundMesh.name='meadow_ground'
  groundMesh.receiveShadow=true
  group.add(groundMesh)

  const scorchTex=makeScorchTexture()
  const scorchMat=new T.MeshBasicMaterial({
    color:0xffffff,
    map:scorchTex,
    transparent:true,
    opacity:0,
    depthWrite:false,
    polygonOffset:true,
    polygonOffsetFactor:-2
  })
  const scorchMesh=new T.Mesh(new T.PlaneGeometry(82,64).rotateX(-Math.PI*0.5),scorchMat)
  scorchMesh.name='meadow_scorch_basin'
  scorchMesh.position.set(0,0.025,-5)
  group.add(scorchMesh)

  // The scorched track remains visible after the bolts are gone.
  const furrowMat=new T.MeshStandardMaterial({color:0x1e1815,roughness:0.96,transparent:true,opacity:0})
  const furrowMesh=new T.Mesh(new T.PlaneGeometry(11.5,0.72).rotateX(-Math.PI*0.5),furrowMat)
  furrowMesh.position.set(-4.2,0.03,1.85)
  furrowMesh.rotation.y=0.06
  group.add(furrowMesh)

  return {skyMat,cloudHorizMat,groundMat,scorchMat,furrowMat,groundTex,scorchTex}
}
