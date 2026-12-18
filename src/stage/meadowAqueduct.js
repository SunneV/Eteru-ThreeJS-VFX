// Open golden-hour anime flower meadow, painted cloud horizon & god-rays, hazy alpine peaks,
// mossy weathered Roman stone aqueduct, craggy falling parkour boulder, falling masonry and grit,
// and textured grey-ash epilogue wasteland. Pure deterministic f(tSim), 0 ShaderMaterial.
import * as T from 'three'
import {lcg} from '../core/rng.js'

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const smooth=(x)=>{const u=clamp(x,0,1);return u*u*(3-2*u)}

function disposeGroupTree(root){
  const resources=new Set()
  root.traverse(obj=>{
    if(obj.geometry)resources.add(obj.geometry)
    if(!obj.material)return
    for(const m of [].concat(obj.material)){
      resources.add(m)
      for(const field of Object.values(m))if(field?.isTexture)resources.add(field)
    }
  })
  resources.forEach(r=>r.dispose())
  root.removeFromParent()
}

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

// A periodic sky texture keeps the cloud silhouettes continuous through camera turns.
function makeCloudPanoramaTexture(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  const w=canvas.width=1536,h=canvas.height=256
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  const image=ctx.createImageData(w,h),pixels=image.data
  const rng=lcg(7741),values=Float32Array.from({length:65536},()=>rng())
  function noise(x,y,period){
    const i=Math.floor(x),j=Math.floor(y)
    const fx=smooth(x-i),fy=smooth(y-j)
    const l=i%period,r=(i+1)%period
    const a=values[(l+j*491)&65535]*(1-fx)+values[(r+j*491)&65535]*fx
    const b=values[(l+(j+1)*491)&65535]*(1-fx)+values[(r+(j+1)*491)&65535]*fx
    return a+(b-a)*fy
  }
  for(let y=0;y<h;y++){
    const v=y/h
    const row=3.7/(1.18-v)
    for(let x=0;x<w;x++){
      const u=x/w
      const sun=Math.exp(-((u-0.517)**2*310+(v-0.78)**2*13))
      let value=0,amplitude=0.52
      for(let f=1;f<=32;f*=2){
        value+=amplitude*noise(u*18*f,row*f,18*f)
        amplitude*=0.52
      }
      const cover=smooth((value-0.3)*3.9)
      const light=(1-cover)*(0.4+sun*0.68)
      const rim=4*cover*(1-cover)*(0.3+sun*0.7)
      const n=(x+y*w)*4
      pixels[n]=66+v*63+light*94+rim*92+sun*51
      pixels[n+1]=78+v*48+light*65+rim*57+sun*20
      pixels[n+2]=113+v*43+light*39+rim*23-sun*23
      pixels[n+3]=255*smooth(v*7)*smooth((1-v)*10)*(0.33+cover*0.64)
    }
  }
  ctx.putImageData(image,0,0)
  const tex=new T.CanvasTexture(canvas)
  tex.wrapS=T.RepeatWrapping
  tex.colorSpace=T.SRGBColorSpace
  tex.needsUpdate=true
  return tex
}

// Textured meadow / grey-ash ground detail map (eliminates flat plastic floor)
function makeGroundDetailTexture(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  ctx.fillStyle='#b8bcc0'
  ctx.fillRect(0,0,512,512)
  const rng=lcg(5123)
  for(let i=0;i<2600;i++){
    const x=rng()*512,y=rng()*512,r=2+rng()*14
    const v=Math.round(138+rng()*88)
    ctx.fillStyle=`rgba(${v},${v+2},${v-2},0.22)`
    ctx.beginPath()
    ctx.ellipse(x,y,r,r*(0.45+rng()*0.5),rng()*3.14,0,Math.PI*2)
    ctx.fill()
  }
  for(let i=0;i<1400;i++){
    const x=rng()*512,y=rng()*512
    const v=Math.round(105+rng()*115)
    ctx.strokeStyle=`rgba(${v},${v+4},${v-4},0.26)`
    ctx.lineWidth=1+rng()*1.5
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+(rng()-0.5)*10,y-3-rng()*8)
    ctx.stroke()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(26,26)
  tex.needsUpdate=true
  return tex
}

// Weathered Roman stone masonry & olive moss texture for the aqueduct
function makeStoneMasonryTexture(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  ctx.fillStyle='#5e5656'
  ctx.fillRect(0,0,256,256)
  const rng=lcg(3318)
  const rows=8
  const rowH=256/rows
  for(let r=0;r<rows;r++){
    const cols=4+(r%2)
    const off=(r%2)*28
    for(let c=-1;c<=cols;c++){
      const w=256/cols
      const x=c*w+off,y=r*rowH
      const shade=147+Math.round(rng()*45)
      ctx.fillStyle=`rgb(${shade+6},${shade+1},${shade-5})`
      ctx.fillRect(x+1.5,y+1.5,w-3,rowH-3)
    }
  }
  // Weathering & mossy patches
  for(let i=0;i<180;i++){
    const x=rng()*256,y=rng()*256,rad=4+rng()*18
    const moss=rng()<0.38
    ctx.fillStyle=moss?'rgba(78,96,58,0.28)':'rgba(64,58,56,0.18)'
    ctx.beginPath()
    ctx.arc(x,y,rad,0,Math.PI*2)
    ctx.fill()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(2,3)
  tex.colorSpace=T.SRGBColorSpace
  tex.needsUpdate=true
  return tex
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

function makeCraggyRockGeo(radius=2.1,detail=2,seedVal=808){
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

function makeScorchTexture(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  ctx.clearRect(0,0,256,256)
  const g=ctx.createRadialGradient(128,128,10,128,128,124)
  g.addColorStop(0,'rgba(26,20,22,0.92)')
  g.addColorStop(0.55,'rgba(32,27,30,0.78)')
  g.addColorStop(0.85,'rgba(36,33,36,0.38)')
  g.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=g
  ctx.fillRect(0,0,256,256)
  const tex=new T.CanvasTexture(canvas)
  tex.needsUpdate=true
  return tex
}

export function createMeadowAqueduct(params={},opts={}){
  const seed=(params.seed??opts.seed??4042)>>>0
  const rng=lcg(seed)
  const fieldR=Number(params.fieldRadius??165)
  const archCount=Math.max(3,Math.min(11,Math.round(params.archCount??7)))
  const archSpan=Number(params.archSpan??9.0)
  const archH=Number(params.archHeight??14.0)
  const aqueductX=Number(params.aqueductX??7.5)
  const aqueductZ=Number(params.aqueductZ??-21.0)
  const furrowAt=params.furrowAt??4.75
  const skyShiftAt=params.skyShiftAt??7.2
  const archBreakAt=params.archBreakAt??8.6
  const pillarBlastAt=params.pillarBlastAt??15.0
  const scorchAt=params.scorchAt??17.6
  const fullBlastAt=params.fullBlastAt??36.2
  const cloudPartAt=params.cloudPartAt??40.5
  const ashAt=params.ashAt??43.5
  const flowerPos=Array.isArray(params.flowerPos)?params.flowerPos:[18.0,0,16.0]

  const group=new T.Group()
  group.name='stage_meadow_aqueduct'
  const fill=new T.HemisphereLight(0xffeddf,0xe3b292,0.82)
  const rim=new T.DirectionalLight(0xffdbac,0.85)
  rim.position.set(5,7,-10)
  group.add(fill,rim)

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

  // 4. Instanced grass and wildflowers.
  const grassCount=9800
  const bladeGeo=new T.PlaneGeometry(0.043,0.26,1,2).translate(0,0.13,0)
  const bp=bladeGeo.attributes.position
  for(let i=0;i<bp.count;i++){
    const u=clamp(bp.getY(i)/0.26,0,1)
    bp.setX(i,bp.getX(i)*(1-0.85*u))
    bp.setZ(i,0.06*u*u)
  }
  bladeGeo.computeVertexNormals()
  const grassMat=new T.MeshStandardMaterial({color:0x8ca550,emissive:0x1a280b,emissiveIntensity:0.18,roughness:0.84,side:T.DoubleSide})
  const grassInst=new T.InstancedMesh(bladeGeo,grassMat,grassCount)
  grassInst.frustumCulled=false
  const grassMeta=[]
  for(let i=0;i<grassCount;i++){
    const ang=rng()*Math.PI*2,rad=0.8+Math.pow(rng(),0.73)*34
    grassMeta.push({
      x:Math.cos(ang)*rad,
      z:Math.sin(ang)*rad*0.76+2.2,
      sc:0.65+rng()*0.85,
      yaw:rng()*Math.PI*2,
      ph:rng()*Math.PI*2
    })
  }
  group.add(grassInst)

  const flowerCount=1100
  const stemGeo=new T.CylinderGeometry(0.006,0.009,0.24,5).translate(0,0.12,0)
  const stemMat=new T.MeshStandardMaterial({color:0x5f8c3c,roughness:0.85})
  const petalGeo=new T.OctahedronGeometry(0.067,1)
  petalGeo.scale(1,0.38,1)
  const petalMatWhite=new T.MeshStandardMaterial({color:0xfaf8ff,emissive:0xffe6be,emissiveIntensity:0.33,roughness:0.55})
  const petalMatViolet=new T.MeshStandardMaterial({color:0xb488f8,emissive:0x442878,emissiveIntensity:0.24,roughness:0.5})

  const stems=new T.InstancedMesh(stemGeo,stemMat,flowerCount)
  const halfWhite=Math.floor(flowerCount*0.83)
  const halfViolet=flowerCount-halfWhite
  const whiteFlowers=new T.InstancedMesh(petalGeo,petalMatWhite,halfWhite)
  const violetFlowers=new T.InstancedMesh(petalGeo,petalMatViolet,halfViolet)
  stems.frustumCulled=false;whiteFlowers.frustumCulled=false;violetFlowers.frustumCulled=false

  const flowerMeta=[]
  for(let i=0;i<flowerCount;i++){
    const angle=rng()*Math.PI*2
    const rad=1.8+Math.pow(rng(),0.76)*31
    let fx=Math.cos(angle)*rad
    let fz=Math.sin(angle)*rad*0.74+2.4
    if(Math.hypot(fx-flowerPos[0],fz-flowerPos[2])<2.5)fx+=3.2
    const sc=0.7+rng()*0.7
    const phase=rng()*Math.PI*2
    flowerMeta.push({x:fx,z:fz,sc,phase,isWhite:i<halfWhite,idx:i<halfWhite?i:i-halfWhite})
  }
  group.add(stems,whiteFlowers,violetFlowers)

  // Fixed soft occlusion at each root reads at grazing angles even with real-time shadows off.
  const occlusionMat=new T.MeshBasicMaterial({map:scorchTex,transparent:true,opacity:0.36,depthWrite:false})
  const occlusion=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),occlusionMat,grassCount+flowerCount)
  const rootMatrix=new T.Matrix4()
  for(const [i,f] of [...grassMeta,...flowerMeta].entries()){
    rootMatrix.makeScale(0.15*f.sc,1,0.45*f.sc)
    rootMatrix.setPosition(f.x,0.009,f.z+0.12*f.sc)
    occlusion.setMatrixAt(i,rootMatrix)
  }
  group.add(occlusion)

  // 5. Textured Ash Mound & Dark Charred Rock beside the lone finale violet flower (Shot 29)
  const basaltMat=new T.MeshStandardMaterial({color:0x645e62,roughness:0.95,metalness:0.04})
  const ashRockMat=new T.MeshStandardMaterial({color:0x817977,map:groundTex,roughness:0.96,metalness:0.02})
  const finaleRock=new T.Mesh(makeCraggyRockGeo(0.28,1,919),basaltMat)
  finaleRock.name='finale_charred_rock'
  finaleRock.position.set(flowerPos[0]+0.48,0.055,flowerPos[2]-0.12)
  finaleRock.scale.set(1.25,0.75,0.95)
  finaleRock.rotation.set(0.15,0.6,-0.12)
  group.add(finaleRock)

  const bedGeo=new T.PlaneGeometry(3.2,3.2,74,74).rotateX(-Math.PI/2)
  const bed=bedGeo.attributes.position,grain=lcg(6102)
  for(let i=0;i<bed.count;i++){
    const d=Math.hypot(bed.getX(i),bed.getZ(i))
    bed.setY(i,0.013+smooth(d/0.24)*(0.054*grain()+0.011*Math.sin(i)) - 0.09*smooth((d-1.08)/0.53))
  }
  bedGeo.computeVertexNormals()
  const finaleAshBed=new T.Mesh(bedGeo,ashRockMat)
  const crumbs=new T.InstancedMesh(new T.IcosahedronGeometry(0.012,0),basaltMat,256)
  for(let i=0;i<crumbs.count;i++){
    const angle=grain()*Math.PI*2,r=0.11+grain()*0.72,scale=0.36+grain()*1.75
    rootMatrix.makeScale(scale*1.5,scale*0.8,scale)
    rootMatrix.setPosition(Math.sin(angle)*r,0.023+0.018*grain(),Math.cos(angle)*r)
    crumbs.setMatrixAt(i,rootMatrix)
  }
  finaleAshBed.add(crumbs)
  finaleAshBed.position.set(flowerPos[0],0.005,flowerPos[2])
  finaleAshBed.visible=false
  group.add(finaleAshBed)

  // 6. Monumental Weathered Mossy 7-Arch Roman Stone Aqueduct
  const stoneTex=makeStoneMasonryTexture()
  const stoneMain=new T.MeshStandardMaterial({color:0x9c9288,map:stoneTex,roughness:0.88,metalness:0.05})
  const stoneTrim=new T.MeshStandardMaterial({color:0xd9c8b7,map:stoneTex,roughness:0.84,metalness:0.06})
  const stoneShadow=new T.MeshStandardMaterial({color:0x6d6562,map:stoneTex,roughness:0.92,metalness:0.05})

  const aqueductGroup=new T.Group()
  aqueductGroup.name='meadow_aqueduct'
  aqueductGroup.position.set(aqueductX,0,aqueductZ)
  aqueductGroup.rotation.y=-0.12
  group.add(aqueductGroup)

  const totalW=archCount*archSpan
  const xStart=-totalW*0.5
  const archR=archSpan*0.4
  const pierH=archH-archR-1.1
  // Continuous stone infill over the round opening, with courses in metre-scale UVs.
  const halfSpan=archSpan*0.5
  const stoneArch=new T.Shape()
  stoneArch.moveTo(-halfSpan,archR+0.4)
  stoneArch.lineTo(-halfSpan,0)
  stoneArch.lineTo(-archR,0)
  stoneArch.absarc(0,0,archR,Math.PI,0,true)
  stoneArch.lineTo(halfSpan,0)
  stoneArch.lineTo(halfSpan,archR+0.4)
  stoneArch.closePath()
  const archUnitGeo=new T.ExtrudeGeometry(stoneArch,{depth:2.48,bevelEnabled:false,curveSegments:14})
  archUnitGeo.translate(0,0,-1.24)
  const uv=archUnitGeo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/6,uv.getY(i)/9)
  const archLip=new T.TorusGeometry(archR+0.1,0.19,6,24,Math.PI)
  const deckSegGeo=new T.BoxGeometry(archSpan+0.6,1.25,2.7)
  const pierGeo=new T.BoxGeometry(1.95,pierH,2.55)
  const capGeo=new T.BoxGeometry(2.3,0.6,2.9)

  const centerMid=Math.floor(archCount*0.5)
  const spans=[],piers=[],rubble=[]

  for(let p=0;p<=archCount;p++){
    const px=xStart+p*archSpan
    const pierPivot=new T.Group()
    pierPivot.name='aq_pier_'+p
    pierPivot.position.set(px,0,0)
    const mesh=new T.Mesh(pierGeo,stoneMain)
    mesh.position.set(0,pierH*0.5,0)
    mesh.castShadow=true;mesh.receiveShadow=true
    pierPivot.add(mesh)
    const cap=new T.Mesh(capGeo,stoneTrim)
    cap.position.set(0,pierH+0.15,0)
    pierPivot.add(cap)
    aqueductGroup.add(pierPivot)
    const distFromCenter=Math.abs(p-archCount*0.5)
    piers.push({pivot:pierPivot,px,stage:distFromCenter<1.2?1:distFromCenter<2.3?1.5:2,dir:px>=0?1:-1,tiltSign:(p%2===0?1:-1)})
  }

  for(let a=0;a<archCount;a++){
    const cx=xStart+(a+0.5)*archSpan
    const spanPivot=new T.Group()
    spanPivot.name='aq_arch_'+a
    spanPivot.position.set(cx,pierH,0)
    const archMesh=new T.Mesh(archUnitGeo,stoneMain)
    archMesh.castShadow=true;archMesh.receiveShadow=true
    spanPivot.add(archMesh)

    const lip=new T.Mesh(archLip,stoneTrim)
    lip.position.z=1.23
    spanPivot.add(lip)

    const brokenEnd=a===0||a===archCount-1
    if(!brokenEnd){
      const deck=new T.Mesh(deckSegGeo,stoneTrim)
      deck.position.set(0,archR+0.58,0)
      deck.castShadow=true;deck.receiveShadow=true
      spanPivot.add(deck)
    }else{
      const halfDeck=new T.Mesh(new T.BoxGeometry(archSpan*0.52,0.98,2.5),stoneTrim)
      halfDeck.position.set(a===0?archSpan*0.24:-archSpan*0.24,archR+0.5,0)
      spanPivot.add(halfDeck)
    }

    aqueductGroup.add(spanPivot)
    const distMid=Math.abs(a-centerMid)
    spans.push({
      pivot:spanPivot,
      basePos:[cx,pierH,0],
      stage:distMid===0?1:distMid===1?1.5:2,
      outDir:cx>=0?1:-1,
      tilt:(a%2===0?1:-1)*(0.25+0.15*rng())
    })
  }

  // Craggy sculpted falling parkour limestone block for Shot 9 (10.0-12.8s)
  const parkourBlock=new T.Mesh(makeCraggyRockGeo(2.25,2,404),stoneMain)
  parkourBlock.name='aqueduct_parkour_boulder'
  parkourBlock.visible=false
  parkourBlock.castShadow=true
  group.add(parkourBlock)

  // Deterministic falling stone rubble blocks
  const rubbleGeo=makeCraggyRockGeo(0.68,1,505)
  for(let r=0;r<48;r++){
    const stage=r<24?1:2
    const mesh=new T.Mesh(rubbleGeo,r%2===0?stoneMain:stoneShadow)
    const sx=aqueductX+(stage===1?(rng()-0.5)*22:(r%2===0?-1:1)*(12+rng()*18))
    const sy=archH*(0.55+rng()*0.4)
    const sz=aqueductZ+(rng()-0.5)*3
    mesh.scale.set(0.6+rng()*0.8,0.45+rng()*0.65,0.6+rng()*0.75)
    mesh.visible=false
    group.add(mesh)
    rubble.push({
      mesh,stage,
      start:[sx,sy,sz],
      vel:[(rng()-0.5)*(stage===1?8:15),1.5+rng()*(stage===1?4.5:9.0),3.2+rng()*(stage===1?7.5:13.0)],
      rot:[(rng()-0.5)*7,(rng()-0.5)*7,(rng()-0.5)*7],
      groundY:0.24+rng()*0.25
    })
  }

  // Debris from the thermal updraft loses lift as the cloud layer opens.
  const floatingBoulders=[]
  for(let f=0;f<14;f++){
    const side=f%2===0?-1:1
    const fx=side*(14+rng()*21)
    const fy=3.8+rng()*7.8
    const fz=-28+(rng()-0.5)*11
    const fm=new T.Mesh(makeCraggyRockGeo(0.52+rng()*0.52,1,600+f),basaltMat)
    fm.name='falling_masonry_'+f
    fm.position.set(fx,fy,fz)
    fm.userData.height=fy
    fm.rotation.set(rng()*3,rng()*3,rng()*3)
    fm.scale.set(1.15+rng()*0.35,0.85+rng()*0.3,1.0)
    fm.visible=false
    group.add(fm)
    floatingBoulders.push(fm)
  }

  // Low relief, chipped stone and radial burns break up the bare ground.
  // Bake both layers once. Their opacity and light response follow the blast.
  const scatter=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
    new T.MeshStandardMaterial({roughness:.96,flatShading:true}),2250)
  const shard=new T.Object3D(),scatterRng=lcg(seed+872)
  for(let i=0;i<scatter.count;i++){
    const angle=scatterRng()*Math.PI*2,r=2+Math.pow(scatterRng(),.78)*39
    const size=.02+Math.pow(scatterRng(),3)*.33
    const x=r*Math.cos(angle)-1,z=r*Math.sin(angle)-5
    shard.position.set(x,.012,z)
    shard.rotation.set(.16*scatterRng(),angle+.8*scatterRng(),.18*scatterRng())
    const h=Math.min(1,Math.hypot(x+3.6,z-1)*.32)
    shard.scale.set(size*(.6+scatterRng()),size*.36*h,size*.72)
    shard.updateMatrix()
    scatter.setMatrixAt(i,shard.matrix)
    scatter.setColorAt(i,new T.Color().setHSL(.06+scatterRng()*.06,.07,.07+scatterRng()*.19))
  }
  scatter.name='Ejecta field'
  scatter.frustumCulled=false
  group.add(scatter)

  // Static instance transforms. A single uniform drives bending on the GPU
  // so stems and petals stay joined without streaming 7,000 matrices per frame.
  const windState=new T.Vector3(0,1,1)
  const meadowMatrix=new T.Matrix4()
  for(const [i,gr] of grassMeta.entries()){
    meadowMatrix.makeRotationY(gr.yaw).multiplyScalar(gr.sc)
    meadowMatrix.elements[15]=1
    meadowMatrix.setPosition(gr.x,0,gr.z)
    grassInst.setMatrixAt(i,meadowMatrix)
  }
  petalGeo.translate(0,.24,0)
  for(const [i,f] of flowerMeta.entries()){
    meadowMatrix.makeRotationY(f.phase).multiplyScalar(f.sc)
    meadowMatrix.elements[15]=1
    meadowMatrix.setPosition(f.x,0,f.z)
    stems.setMatrixAt(i,meadowMatrix)
    ;(f.isWhite?whiteFlowers:violetFlowers).setMatrixAt(f.idx,meadowMatrix)
  }
  for(const mat of [grassMat,stemMat,petalMatWhite,petalMatViolet]){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.meadowWind={value:windState}
      shader.vertexShader='uniform vec3 meadowWind;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 posXZ=instanceMatrix[3].xz;
          float gust=meadowWind.y, time=meadowWind.x;
          float lean=0.105*sin(dot(posXZ,vec2(.91,.42))+time*2.35);
          lean+=.052*cos(posXZ.y*1.65-time*3.1)+gust*.26;
          float height=max(0.,transformed.y);
          vec2 bend=vec2(lean,.065*sin(time*1.32+posXZ.x))*height*height*4.;
          transformed.xz+=transpose(mat2(instanceMatrix[0].xz,instanceMatrix[2].xz))*bend;
          transformed.y-=height*lean*lean*.48;
          transformed*=meadowWind.z;
        #endif`)
    }
    mat.customProgramCacheKey=()=> 'meadowWind1'
  }
  const lushColor=new T.Color(0x96a657),charredColor=new T.Color(0x282124),ashGroundColor=new T.Color(0x525560)
  const lushEm=new T.Color(0x645818),emberEm=new T.Color(0x3e1508),ashEm=new T.Color(0x161820)
  const stoneWarm=new T.Color(0xdac6ae),stoneChar=new T.Color(0x4a4852)
  const skySunsetTint=new T.Color(0xffffff),skyCrimsonShift=new T.Color(0xc24c68)
  const skyClearTint=new T.Color(0x9dc2f6),skyAshTint=new T.Color(0xb2b6c4)

  let archBroken=false,scorched=false,blasted=false,cloudsParted=false
  let curLights=[]

  const evalParkourPos=t=>{
    const u=smooth((t-10.15)/1.78)
    return [10.3-1.65*u,12.95-6.25*u,-11.2+1.2*u]
  }

  function update(tSec=0,outcome=null,events=[]){
    const t=Math.max(0,tSec)
    const breakEvent=(events??[]).find(e=>e.type==='break'&&e.actor==='aqueduct')
    const tBreak1=breakEvent?.t??archBreakAt
    const ageFurrow=t-furrowAt
    const ageSky=t-skyShiftAt
    const age1=t-tBreak1
    const age1b=t-pillarBlastAt
    const ageScorch=t-scorchAt
    const ageBlast=t-fullBlastAt
    const agePart=t-cloudPartAt
    const ageAsh=t-ashAt

    archBroken=age1>=0
    scorched=ageScorch>=0
    blasted=ageBlast>=0
    cloudsParted=agePart>=0

    // 4-phase Color Script progression
    const scorchProg=scorched?smooth(ageScorch/0.9):0
    const blastProg=blasted?smooth(ageBlast/0.7):0
    const ashProg=ageAsh>=0?smooth(ageAsh/1.5):0
    const fullChar=clamp(scorchProg*0.78+blastProg*0.32,0,1)
    fill.intensity=0.82-0.27*scorchProg+0.24*ashProg
    rim.intensity=0.86-0.26*scorchProg+0.15*ashProg
    fill.color.set(0xffeddf).lerp(skyCrimsonShift,scorchProg*(1-ashProg)*0.45).lerp(skyAshTint,ashProg)
    groundMat.color.copy(lushColor).lerp(charredColor,fullChar).lerp(ashGroundColor,ashProg)
    const emberHeat=(scorched?Math.exp(-Math.max(0,ageScorch)*0.14):0)
    groundMat.emissive.copy(lushEm).lerp(emberEm,clamp(emberHeat*0.45*(1-ashProg),0,0.45)).lerp(ashEm,ashProg)
    scatter.visible=scorchProg>.6
    scorchMat.opacity=clamp(scorchProg*.75+blastProg*.2-ashProg*.52,0,.88)
    furrowMat.opacity=ageFurrow>=0?clamp(smooth(ageFurrow/0.18)*(1-scorchProg),0,0.92):0
    stoneMain.emissive.set(0x3c2d34).multiplyScalar(1-fullChar*0.55)
    stoneMain.color.copy(stoneWarm).lerp(stoneChar,clamp(fullChar*0.7+ashProg*0.3,0,1))
    finaleAshBed.visible=ashProg>0.5

    // Sky & cloud panorama color script
    const scarlet=smooth(ageSky/0.45)*(1-smooth((ageSky-0.88)/1.85))
    const crimsonK=Math.max(scarlet*0.62,smooth((t-14.2)/4.1))*(1-smooth((t-fullBlastAt)/1.0))
    const clearK=cloudsParted?smooth(agePart/2.0)*(1-ashProg):0
    skyMat.color.copy(skySunsetTint)
      .lerp(skyCrimsonShift,crimsonK*0.72)
      .lerp(skyClearTint,clearK*0.6)
      .lerp(skyAshTint,ashProg*0.75)
    cloudHorizMat.color.copy(skyMat.color)
    cloudHorizMat.opacity=0.92*(1-0.3*clearK)

    // Grass & wildflower sway before scorch
    const wilt=scorched?(1-smooth(ageScorch/0.45)):1
    const liveMeadow=wilt>0.02
    grassInst.visible=liveMeadow
    occlusion.visible=liveMeadow
    occlusionMat.opacity=0.36*wilt
    stems.visible=liveMeadow;whiteFlowers.visible=liveMeadow;violetFlowers.visible=liveMeadow
    const gust=smooth((t-4.1)/.32)*(1-smooth((t-6.7)/.6))
    windState.set(t,gust,wilt)

    // Multi-stage aqueduct demolition: Shot 8 laser cut (8.6s) -> Shot 11 flame cascade pillar blast (15.0s) -> Shot 24 thermal blast (36.2s)
    const p1=archBroken?smooth(age1/0.85):0
    const p1b=age1b>=0?smooth(age1b/0.75):0
    const p2=blasted?smooth(ageBlast/1.1):0
    for(const sp of spans){
      const k=sp.stage===1?Math.max(p1,p2):sp.stage===1.5?Math.max(p1b,p2):p2
      if(k<=0){
        sp.pivot.position.set(sp.basePos[0],sp.basePos[1],sp.basePos[2])
        sp.pivot.rotation.set(0,0,0)
        sp.pivot.visible=true
      }else{
        const drop=k*k*archH*0.82
        sp.pivot.position.set(sp.basePos[0]+sp.outDir*k*2.8,Math.max(-2.5,sp.basePos[1]-drop),sp.basePos[2]+k*3.2)
        sp.pivot.rotation.set(k*0.65,sp.outDir*k*0.35,sp.tilt*k*1.6)
        sp.pivot.visible=k<0.96
      }
    }
    for(const pr of piers){
      pr.pivot.scale.y=1-0.81*p2
      const k=pr.stage===1?p1*0.45+p2*0.55:pr.stage===1.5?p1b*0.6+p2*0.4:p2*0.75
      if(k<=0){
        pr.pivot.position.set(pr.px,0,0)
        pr.pivot.rotation.set(0,0,0)
      }else{
        pr.pivot.position.set(pr.px+pr.dir*k*0.8,-k*1.8,k*1.2)
        pr.pivot.rotation.set(k*0.28,0,pr.dir*-k*0.35*pr.tiltSign)
      }
    }

    // Craggy falling parkour boulder visible during Shot 9 window (9.8 - 13.0s)
    if(t>=9.8&&t<=13.2){
      parkourBlock.visible=true
      const bp0=evalParkourPos(t)
      parkourBlock.position.set(bp0[0],bp0[1],bp0[2])
      parkourBlock.rotation.set(0.32+(t-9.8)*0.18,-0.28+(t-9.8)*0.12,0.22)
    }else{
      parkourBlock.visible=false
    }

    for(const r of rubble){
      const age=r.stage===1?age1:ageBlast
      if(age<0){r.mesh.visible=false;continue}
      r.mesh.visible=true
      const landing=(r.vel[1]+Math.sqrt(r.vel[1]**2+24.8*(r.start[1]-r.groundY)))/12.4
      const bounce=Math.max(0,age-landing)
      const dt=Math.min(age,landing)+.19*(1-Math.exp(-bounce*3.2))
      const px=r.start[0]+r.vel[0]*dt
      const rawY=r.start[1]+r.vel[1]*dt-6.2*dt*dt
      const py=Math.max(r.groundY,rawY)+Math.max(0,bounce*(1.8-4.9*bounce))
      const pz=r.start[2]+r.vel[2]*dt
      r.mesh.position.set(px,py,pz)
      r.mesh.visible=Math.hypot(px+2.2,pz-1.1)>5&&Math.hypot(px-flowerPos[0],pz-flowerPos[2])>2.6
      r.mesh.rotation.set(r.rot[0]*dt,r.rot[1]*dt,r.rot[2]*dt)
    }

    for(const [index,fm] of floatingBoulders.entries()){
      const dt=Math.max(0,t-fullBlastAt-.45-index*.035)
      const flight=1.98+index*.047
      const u=Math.min(1,dt/flight)
      fm.visible=dt>0
      fm.position.y=.35+fm.userData.height*4*u*(1-u)
      fm.rotation.set(3.2*u,index+4.4*u,.38*index+u)
    }

    // Cinematic Color-Script Key Lighting:
    //   0..7.2s: warm golden-hour sunset rim & fill
    //   20.5..35.7s: orange firelight during the ambush
    //   43.5..62.4s: cool overcast lavender-grey ash light
    const fireAmbush=(t>=20.2&&t<=35.8)
    if(fireAmbush){
      curLights=[
        {color:'#ff6e24',position:[-3.0,3.2,-3.2],intensity:7.2+.65*Math.sin(t*7.5)+.39*Math.sin(t*13.9),distance:24},
        {color:'#ffb46e',position:[-2.5,2.2,4.2],intensity:3.6,distance:16}
      ]
    }else if(ashProg>0.5){
      curLights=[
        {color:'#c6cee6',position:[8,12,20],intensity:2.8,distance:75}
      ]
    }else{
      const sunHex=crimsonK>0.3?'#ff5a48':'#ffba74'
      curLights=[
        {color:sunHex,position:[-18,12,-24],intensity:3.6,distance:85},
        {color:'#ffe6c4',position:[6,5,16],intensity:2.1,distance:45}
      ]
    }
  }

  function getAnchor(name,tSample=0){
    if(name==='flower')return [flowerPos[0],0.02,flowerPos[2]]
    if(name==='laser_cut'||name==='flame_pier'){
      const u=smooth((tSample-7.85)/1.02)
      const x=name==='flame_pier'?archSpan*1.5:archSpan*(1.15-1.8*u)
      const y=name==='flame_pier'?archH*0.3:archH*(0.05+0.93*u)
      const a=aqueductGroup.rotation.y
      return [aqueductX+x*Math.cos(a),y,aqueductZ-x*Math.sin(a)+1.15]
    }
    if(name==='aqueduct_center')return [aqueductX,archH*0.55,aqueductZ]
    if(name==='sky_center')return [0,22,-10]
    if(name==='parkour_boulder'){
      const p=evalParkourPos(tSample)
      return [p[0],p[1]+0.95,p[2]]
    }
    if(name==='center')return [0,0,0]
    return null
  }

  update(0,null,[])

  return {
    group,
    preset:'meadow-aqueduct',
    get archBroken(){return archBroken},
    get scorched(){return scorched},
    get blasted(){return blasted},
    get cloudsParted(){return cloudsParted},
    getAnchor,
    getLights:()=>curLights,
    update,
    dispose:()=>disposeGroupTree(group)
  }
}
