// Open golden-hour sunset flower meadow, snowy alpine mountains, & ruined 7-arch Roman stone aqueduct.
// Implements the 4-phase Color Script (Golden Hour -> Crimson Impact Sky -> Stratospheric Blast -> Ashen Epilogue),
// deterministic 2-stage aqueduct demolition, falling parkour stone block, stationary floating aftermath boulders,
// scorch transition, and unobstructed macro charred rock + violet flower anchor. Pure f(tSim), 0 ShaderMaterial.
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

function makeSkyDomeGeo(radius=210){
  const geo=new T.SphereGeometry(radius,40,28)
  const pos=geo.attributes.position
  const cols=new Float32Array(pos.count*3)
  const cZenith=new T.Color(0x161f3f)
  const cMid=new T.Color(0x4f4474)
  const cRose=new T.Color(0xb86662)
  const cHoriz=new T.Color(0xf4a862)
  const tmp=new T.Color()
  for(let i=0;i<pos.count;i++){
    const yNorm=clamp(pos.getY(i)/radius,-0.25,1)
    if(yNorm<0.07)tmp.copy(cHoriz)
    else if(yNorm<0.26)tmp.copy(cHoriz).lerp(cRose,(yNorm-0.07)/0.19)
    else if(yNorm<0.55)tmp.copy(cRose).lerp(cMid,(yNorm-0.26)/0.29)
    else tmp.copy(cMid).lerp(cZenith,(yNorm-0.55)/0.45)
    cols[i*3]=tmp.r;cols[i*3+1]=tmp.g;cols[i*3+2]=tmp.b
  }
  geo.setAttribute('color',new T.BufferAttribute(cols,3))
  return geo
}

function makeSnowMountainGeo(radius,height,seg=14){
  const geo=new T.ConeGeometry(radius,height,seg,5)
  const pos=geo.attributes.position
  const cols=new Float32Array(pos.count*3)
  const cBase=new T.Color(0x28233e)
  const cMid=new T.Color(0x4c4568)
  const cSnow=new T.Color(0xebe5ec)
  const tmp=new T.Color()
  const halfH=height*0.5
  for(let i=0;i<pos.count;i++){
    const yNorm=clamp((pos.getY(i)+halfH)/Math.max(1e-4,height),0,1)
    if(yNorm<0.52)tmp.copy(cBase).lerp(cMid,yNorm/0.52)
    else tmp.copy(cMid).lerp(cSnow,smooth((yNorm-0.52)/0.28))
    cols[i*3]=tmp.r;cols[i*3+1]=tmp.g;cols[i*3+2]=tmp.b
  }
  geo.setAttribute('color',new T.BufferAttribute(cols,3))
  return geo
}

function makeScorchTexture(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  ctx.fillStyle='#000000'
  ctx.fillRect(0,0,256,256)
  const g=ctx.createRadialGradient(128,128,10,128,128,124)
  g.addColorStop(0,'rgba(24,16,16,0.98)')
  g.addColorStop(0.55,'rgba(16,13,18,0.88)')
  g.addColorStop(0.85,'rgba(14,12,16,0.45)')
  g.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=g
  ctx.fillRect(0,0,256,256)
  ctx.strokeStyle='rgba(255,96,32,0.42)'
  ctx.lineWidth=1.4
  const rng=lcg(9012)
  for(let i=0;i<18;i++){
    const a=i*(Math.PI*2/18)+rng()*0.25
    ctx.beginPath()
    ctx.moveTo(128+Math.cos(a)*8,128+Math.sin(a)*8)
    let r=12,ang=a
    for(let s=0;s<6;s++){
      r+=16+rng()*6
      ang+=(rng()-0.5)*0.32
      ctx.lineTo(128+Math.cos(ang)*r,128+Math.sin(ang)*r)
    }
    ctx.stroke()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.needsUpdate=true
  return tex
}

export function createMeadowAqueduct(params={},opts={}){
  const seed=(params.seed??opts.seed??4042)>>>0
  const rng=lcg(seed)
  const fieldR=Number(params.fieldRadius??160)
  const archCount=Math.max(3,Math.min(11,Math.round(params.archCount??7)))
  const archSpan=Number(params.archSpan??9.0)
  const archH=Number(params.archHeight??13.5)
  const aqueductZ=Number(params.aqueductZ??-14.0)
  const skyShiftAt=params.skyShiftAt??7.2
  const archBreakAt=params.archBreakAt??8.6
  const scorchAt=params.scorchAt??17.6
  const fullBlastAt=params.fullBlastAt??36.2
  const cloudPartAt=params.cloudPartAt??40.5
  const ashAt=params.ashAt??43.5
  const flowerPos=Array.isArray(params.flowerPos)?params.flowerPos:[18.0,0,16.0]

  const group=new T.Group()
  group.name='stage_meadow_aqueduct'

  // 1. Sunset sky dome (fog: false so gradient & color-script phases stay rich)
  const skyGeo=makeSkyDomeGeo(fieldR*1.32)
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

  // 2. Smooth snow-capped distant alpine mountain ridge ring (zero spiky low-poly cones)
  const mountainMat=new T.MeshStandardMaterial({
    color:0xffffff,
    vertexColors:true,
    emissive:0x1b152b,
    emissiveIntensity:0.35,
    roughness:0.94,
    metalness:0.04
  })
  const mountainGroup=new T.Group()
  mountainGroup.name='meadow_mountains'
  const peakCount=42
  for(let i=0;i<peakCount;i++){
    const a=(i/peakCount)*Math.PI*2
    const rDist=fieldR*0.86+(rng()-0.5)*14
    const h=14+rng()*19
    const rad=22+rng()*15
    const peak=new T.Mesh(makeSnowMountainGeo(rad,h,14),mountainMat)
    peak.position.set(Math.cos(a)*rDist,h*0.42-1.8,Math.sin(a)*rDist)
    peak.rotation.y=a+rng()*0.6
    peak.scale.set(1.35,1,0.82)
    mountainGroup.add(peak)
  }
  group.add(mountainGroup)

  // 3. Large seamless meadow ground + scorch basin
  const groundMat=new T.MeshStandardMaterial({
    color:0x446831,
    emissive:0x0b1406,
    emissiveIntensity:0.28,
    roughness:0.92,
    metalness:0.04
  })
  const groundGeo=new T.CircleGeometry(fieldR,72).rotateX(-Math.PI*0.5)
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
  const scorchMesh=new T.Mesh(new T.PlaneGeometry(76,58).rotateX(-Math.PI*0.5),scorchMat)
  scorchMesh.name='meadow_scorch_basin'
  scorchMesh.position.set(0,0.025,-5)
  group.add(scorchMesh)

  // 4. Instanced wildflowers (white & violet tufts on green meadow before scorch)
  const flowerCount=440
  const stemGeo=new T.CylinderGeometry(0.012,0.018,0.28,5).translate(0,0.14,0)
  const stemMat=new T.MeshStandardMaterial({color:0x558438,roughness:0.85})
  const petalGeo=new T.OctahedronGeometry(0.068,0)
  petalGeo.scale(1,0.42,1)
  const petalMatWhite=new T.MeshStandardMaterial({color:0xf8f6ff,emissive:0x504868,emissiveIntensity:0.25,roughness:0.55})
  const petalMatViolet=new T.MeshStandardMaterial({color:0xb886ff,emissive:0x4c2888,emissiveIntensity:0.3,roughness:0.48})

  const stems=new T.InstancedMesh(stemGeo,stemMat,flowerCount)
  const halfWhite=Math.floor(flowerCount*0.56)
  const halfViolet=flowerCount-halfWhite
  const whiteFlowers=new T.InstancedMesh(petalGeo,petalMatWhite,halfWhite)
  const violetFlowers=new T.InstancedMesh(petalGeo,petalMatViolet,halfViolet)
  stems.frustumCulled=false;whiteFlowers.frustumCulled=false;violetFlowers.frustumCulled=false

  const flowerMeta=[]
  for(let i=0;i<flowerCount;i++){
    const angle=rng()*Math.PI*2
    const rad=2.8+Math.pow(rng(),0.75)*42
    let fx=Math.cos(angle)*rad
    let fz=Math.sin(angle)*rad*0.72+2.5
    if(Math.hypot(fx-flowerPos[0],fz-flowerPos[2])<2.5)fx+=3.2
    const sc=0.75+rng()*0.75
    const phase=rng()*Math.PI*2
    flowerMeta.push({x:fx,z:fz,sc,phase,isWhite:i<halfWhite,idx:i<halfWhite?i:i-halfWhite})
  }
  group.add(stems,whiteFlowers,violetFlowers)

  // 5. Unobstructed charred basalt rock behind the lone finale violet flower (Shot 29)
  const basaltMat=new T.MeshStandardMaterial({color:0x1b1a20,roughness:0.95,metalness:0.06})
  const finaleRock=new T.Mesh(new T.DodecahedronGeometry(0.32,0),basaltMat)
  finaleRock.name='finale_charred_rock'
  finaleRock.position.set(flowerPos[0]-0.36,0.14,flowerPos[2]-0.38)
  finaleRock.scale.set(1.3,0.72,0.95)
  finaleRock.rotation.set(0.2,0.7,-0.15)
  group.add(finaleRock)

  // 6. Monumental 7-Arch Ruined Stone Aqueduct at Z = aqueductZ
  const stoneMain=new T.MeshStandardMaterial({color:0x8a796e,roughness:0.86,metalness:0.08})
  const stoneTrim=new T.MeshStandardMaterial({color:0xa39081,roughness:0.82,metalness:0.1})
  const stoneShadow=new T.MeshStandardMaterial({color:0x574c4c,roughness:0.9,metalness:0.08})

  const aqueductGroup=new T.Group()
  aqueductGroup.name='meadow_aqueduct'
  aqueductGroup.position.set(0,0,aqueductZ)
  group.add(aqueductGroup)

  const totalW=archCount*archSpan
  const xStart=-totalW*0.5
  const archR=archSpan*0.4
  const pierH=archH-archR-1.1
  const archUnitGeo=new T.TorusGeometry(archR,0.72,7,14,Math.PI)
  const deckSegGeo=new T.BoxGeometry(archSpan+0.6,1.15,2.5)
  const pierGeo=new T.BoxGeometry(1.75,pierH,2.35)
  const capGeo=new T.BoxGeometry(2.1,0.55,2.7)

  const centerMid=Math.floor(archCount*0.5)
  const spans=[]
  const piers=[]
  const rubble=[]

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
    piers.push({pivot:pierPivot,px,stage:distFromCenter<1.6?1:2,dir:px>=0?1:-1,tiltSign:(p%2===0?1:-1)})
  }

  for(let a=0;a<archCount;a++){
    const cx=xStart+(a+0.5)*archSpan
    const spanPivot=new T.Group()
    spanPivot.name='aq_arch_'+a
    spanPivot.position.set(cx,pierH,0)

    const archMesh=new T.Mesh(archUnitGeo,stoneShadow)
    archMesh.castShadow=true;archMesh.receiveShadow=true
    spanPivot.add(archMesh)

    const spandrelL=new T.Mesh(new T.BoxGeometry(archSpan*0.26,archR*0.65,2.1),stoneMain)
    spandrelL.position.set(-archSpan*0.37,archR*0.68,0)
    spanPivot.add(spandrelL)

    const spandrelR=new T.Mesh(new T.BoxGeometry(archSpan*0.26,archR*0.65,2.1),stoneMain)
    spandrelR.position.set(archSpan*0.37,archR*0.68,0)
    spanPivot.add(spandrelR)

    const brokenEnd=a===0||a===archCount-1
    if(!brokenEnd){
      const deck=new T.Mesh(deckSegGeo,stoneTrim)
      deck.position.set(0,archR+0.55,0)
      deck.castShadow=true;deck.receiveShadow=true
      spanPivot.add(deck)
    }else{
      const halfDeck=new T.Mesh(new T.BoxGeometry(archSpan*0.52,0.95,2.35),stoneTrim)
      halfDeck.position.set(a===0?archSpan*0.24:-archSpan*0.24,archR+0.48,0)
      spanPivot.add(halfDeck)
    }

    aqueductGroup.add(spanPivot)
    const isCenterGroup=Math.abs(a-centerMid)<=1
    spans.push({
      pivot:spanPivot,
      basePos:[cx,pierH,0],
      stage:isCenterGroup?1:2,
      outDir:cx>=0?1:-1,
      tilt:(a%2===0?1:-1)*(0.25+0.15*rng())
    })
  }

  // Giant falling parkour stone block for Shot 9 (10.0-12.8s)
  const parkourBlock=new T.Mesh(new T.BoxGeometry(3.4,1.65,2.4),stoneMain)
  parkourBlock.name='aqueduct_parkour_boulder'
  parkourBlock.visible=false
  group.add(parkourBlock)

  // Deterministic falling stone rubble blocks for both collapse stages
  const rubbleGeo=new T.DodecahedronGeometry(0.62,0)
  for(let r=0;r<48;r++){
    const stage=r<24?1:2
    const mesh=new T.Mesh(rubbleGeo,r%2===0?stoneMain:stoneShadow)
    const sx=stage===1?(rng()-0.5)*22:(r%2===0?-1:1)*(12+rng()*18)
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
      groundY:0.28+rng()*0.25
    })
  }

  // 7. Stationary floating aftermath boulders over left & right horizon (Shot 27, gravity anomaly)
  const floatingBoulders=[]
  for(let f=0;f<14;f++){
    const side=f%2===0?-1:1
    const fx=side*(11+rng()*19)
    const fy=5.5+rng()*9.5
    const fz=-18+(rng()-0.5)*10
    const fm=new T.Mesh(new T.DodecahedronGeometry(0.85+rng()*0.9,0),basaltMat)
    fm.name='floating_anomaly_boulder_'+f
    fm.position.set(fx,fy,fz)
    fm.rotation.set(rng()*3,rng()*3,rng()*3)
    fm.scale.set(1.1+rng()*0.4,0.85+rng()*0.35,1.0)
    fm.visible=false
    group.add(fm)
    floatingBoulders.push(fm)
  }

  const m4=new T.Matrix4(),q=new T.Quaternion(),eul=new T.Euler(),vPos=new T.Vector3(),vScale=new T.Vector3()
  const lushColor=new T.Color(0x446831),charredColor=new T.Color(0x16141a),ashGroundColor=new T.Color(0x181a20)
  const lushEm=new T.Color(0x0b1406),emberEm=new T.Color(0x3a1208),ashEm=new T.Color(0x050608)
  const stoneWarm=new T.Color(0x8a796e),stoneChar=new T.Color(0x363038)
  const skySunsetTint=new T.Color(0xffffff),skyCrimsonShift=new T.Color(0xc44864)
  const skyClearTint=new T.Color(0x96bbf4),skyAshTint=new T.Color(0x7c8494)

  let archBroken=false
  let scorched=false
  let blasted=false
  let cloudsParted=false
  let curLights=[]

  const evalParkourPos=t=>{
    const u=smooth((t-9.9)/2.9)
    return [9.8-1.8*u,13.6-8.4*u,-10.2+1.2*u]
  }

  function update(tSec=0,outcome=null,events=[]){
    const t=Math.max(0,tSec)
    const breakEvent=(events??[]).find(e=>e.type==='break'&&e.actor==='aqueduct')
    const tBreak1=breakEvent?.t??archBreakAt
    const ageSky=t-skyShiftAt
    const age1=t-tBreak1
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
    const ashProg=ageAsh>=0?smooth(ageAsh/2.0):0
    const fullChar=clamp(scorchProg*0.75+blastProg*0.35,0,1)
    groundMat.color.copy(lushColor).lerp(charredColor,fullChar).lerp(ashGroundColor,ashProg)
    const emberHeat=(scorched?Math.exp(-Math.max(0,ageScorch)*0.16):0)+(blasted?Math.exp(-Math.max(0,ageBlast)*0.14)*0.8:0)
    groundMat.emissive.copy(lushEm).lerp(ashEm,clamp(fullChar+ashProg,0,1)).lerp(emberEm,clamp(emberHeat*0.42*(1-ashProg),0,0.42))
    scorchMat.opacity=clamp((scorchProg*0.78+blastProg*0.25)*(1-ashProg*0.65),0,0.95)
    stoneMain.color.copy(stoneWarm).lerp(stoneChar,clamp(fullChar*0.75+ashProg*0.25,0,1))

    // Sky color script: sunset -> crimson impact shift -> blue clearing -> ashen cold epilogue
    const crimsonK=ageSky>=0?smooth(ageSky/0.7)*(1-smooth((t-fullBlastAt)/1.0)):0
    const clearK=cloudsParted?smooth(agePart/2.0)*(1-ashProg):0
    skyMat.color.copy(skySunsetTint)
    skyMat.color.lerp(skyCrimsonShift,crimsonK*0.78)
    skyMat.color.lerp(skyClearTint,clearK*0.65)
    skyMat.color.lerp(skyAshTint,ashProg*0.82)

    // Wildflower sway & wilt
    const wilt=scorched?(1-smooth(ageScorch/0.45)):1
    const liveFlowers=wilt>0.02
    stems.visible=liveFlowers;whiteFlowers.visible=liveFlowers;violetFlowers.visible=liveFlowers
    if(liveFlowers){
      for(let i=0;i<flowerCount;i++){
        const f=flowerMeta[i]
        const swayX=Math.sin(t*1.9+f.phase)*0.14
        const swayZ=Math.cos(t*1.5+f.phase*0.7)*0.1
        const s=f.sc*wilt
        eul.set(swayX,f.phase,swayZ)
        q.setFromEuler(eul)
        vPos.set(f.x,0,f.z)
        vScale.set(s,s,s)
        m4.compose(vPos,q,vScale)
        stems.setMatrixAt(i,m4)

        vPos.set(f.x+Math.sin(swayZ)*0.22*s,0.28*s,f.z+Math.sin(swayX)*0.22*s)
        vScale.set(s*(0.85+0.15*Math.sin(t*2.4+f.phase)),s,s)
        m4.compose(vPos,q,vScale)
        if(f.isWhite)whiteFlowers.setMatrixAt(f.idx,m4)
        else violetFlowers.setMatrixAt(f.idx,m4)
      }
      stems.instanceMatrix.needsUpdate=true
      whiteFlowers.instanceMatrix.needsUpdate=true
      violetFlowers.instanceMatrix.needsUpdate=true
    }

    // Two-stage aqueduct demolition
    const p1=archBroken?smooth(age1/0.85):0
    const p2=blasted?smooth(ageBlast/1.1):0
    for(const sp of spans){
      const k=sp.stage===1?Math.max(p1,p2):p2
      if(k<=0){
        sp.pivot.position.set(sp.basePos[0],sp.basePos[1],sp.basePos[2])
        sp.pivot.rotation.set(0,0,0)
        sp.pivot.visible=true
      }else{
        const drop=k*k*archH*0.82
        sp.pivot.position.set(sp.basePos[0]+sp.outDir*k*2.8,Math.max(-2.5,sp.basePos[1]-drop),sp.basePos[2]-k*2.4)
        sp.pivot.rotation.set(-k*0.65,sp.outDir*k*0.35,sp.tilt*k*1.6)
        sp.pivot.visible=k<0.96
      }
    }
    for(const pr of piers){
      const k=pr.stage===1?p1*0.45+p2*0.55:p2*0.75
      if(k<=0){
        pr.pivot.position.set(pr.px,0,0)
        pr.pivot.rotation.set(0,0,0)
      }else{
        pr.pivot.position.set(pr.px+pr.dir*k*0.8,-k*1.8,-k*1.2)
        pr.pivot.rotation.set(-k*0.28,0,pr.dir*-k*0.35*pr.tiltSign)
      }
    }

    // Parkour falling boulder visible during Shot 9 window (9.8 - 13.0s)
    if(t>=9.8&&t<=13.2){
      parkourBlock.visible=true
      const bp=evalParkourPos(t)
      parkourBlock.position.set(bp[0],bp[1],bp[2])
      parkourBlock.rotation.set(0.28+(t-9.8)*0.12,-0.32,0.18)
    }else{
      parkourBlock.visible=false
    }

    for(const r of rubble){
      const age=r.stage===1?age1:ageBlast
      if(age<0){r.mesh.visible=false;continue}
      r.mesh.visible=true
      const dt=Math.min(age,2.5)
      const px=r.start[0]+r.vel[0]*dt
      const rawY=r.start[1]+r.vel[1]*dt-6.2*dt*dt
      const py=Math.max(r.groundY,rawY)
      const pz=r.start[2]+r.vel[2]*dt
      r.mesh.position.set(px,py,pz)
      r.mesh.rotation.set(r.rot[0]*dt,r.rot[1]*dt,r.rot[2]*dt)
    }

    // Stationary floating anomaly boulders in Shot 27 (post-explosion horizon)
    const showAnomaly=t>=fullBlastAt+2.0&&t<=54.0
    for(const fm of floatingBoulders)fm.visible=showAnomaly

    const sunHex=ashProg>0.5?'#9aa8c4':(crimsonK>0.3?'#ff5244':'#ff9c54')
    const sunInt=3.0*(1-0.45*ashProg)
    curLights=[{color:sunHex,position:[-24,14,-30],intensity:sunInt,distance:72}]
  }

  function getAnchor(name,tSample=0){
    if(name==='flower')return [flowerPos[0],0.02,flowerPos[2]]
    if(name==='aqueduct_center')return [0,archH*0.55,aqueductZ]
    if(name==='sky_center')return [0,24,-12]
    if(name==='parkour_boulder'){
      const p=evalParkourPos(tSample)
      return [p[0],p[1]+0.85,p[2]]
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
