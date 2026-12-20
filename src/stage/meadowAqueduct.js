// Open golden-hour anime flower meadow, painted cloud horizon & god-rays, hazy alpine peaks,
// mossy weathered Roman stone aqueduct, craggy falling parkour boulder, falling masonry and grit,
// and textured grey-ash epilogue wasteland. Pure deterministic f(tSim), 0 ShaderMaterial.
import * as T from 'three'
import {lcg} from '../core/rng.js'
import {disposeTree} from '../core/dispose.js'

import {clamp,smooth} from './stageProgress.js'
import {createMeadowTerrain,makeCraggyRockGeo} from './meadowTerrain.js'
import {createAqueduct} from './meadowMasonry.js'
import {plantMeadow} from './meadowPlants.js'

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

  const {skyMat,cloudHorizMat,groundMat,scorchMat,furrowMat,groundTex,scorchTex}=createMeadowTerrain(group,rng,fieldR)

  const updatePlants=plantMeadow(group,rng,flowerPos,scorchTex)
  const rootMatrix=new T.Matrix4()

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

  const masonry=createAqueduct(group,rng,basaltMat,{archCount,archSpan,archH,aqueductX,aqueductZ,flowerPos})
  const {stoneMain,aqueductGroup}=masonry

  // Low relief, chipped stone and radial burns break up the bare ground.
  // Bake both layers once. Their opacity and light response follow the blast.
  const scatter=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
    new T.MeshStandardMaterial({roughness:.96,flatShading:true}),2250)
  const shard=new T.Object3D(),scatterRng=lcg(seed+872),shardColor=new T.Color()
  for(let i=0;i<scatter.count;i++){
    const angle=scatterRng()*Math.PI*2,r=2+Math.pow(scatterRng(),.78)*39
    const size=.02+scatterRng()**3*.33
    const x=r*Math.cos(angle)-1,z=r*Math.sin(angle)-5
    shard.position.set(x,.012,z)
    shard.rotation.set(.16*scatterRng(),angle+.8*scatterRng(),.18*scatterRng())
    const h=Math.min(1,Math.hypot(x+3.6,z-1)*.32)
    shard.scale.set(size*(.6+scatterRng()),size*.36*h,size*.72)
    shard.updateMatrix()
    scatter.setMatrixAt(i,shard.matrix)
    scatter.setColorAt(i,shardColor.setHSL(.06+scatterRng()*.06,.07,.07+scatterRng()*.19))
  }
  scatter.name='Ejecta field'
  scatter.frustumCulled=false
  group.add(scatter)

  const lushColor=new T.Color(0x96a657),charredColor=new T.Color(0x282124),ashGroundColor=new T.Color(0x525560)
  const lushEm=new T.Color(0x645818),emberEm=new T.Color(0x3e1508),ashEm=new T.Color(0x161820)
  const stoneWarm=new T.Color(0xdac6ae),stoneChar=new T.Color(0x4a4852)
  const skySunsetTint=new T.Color(0xffffff),skyCrimsonShift=new T.Color(0xc24c68)
  const skyClearTint=new T.Color(0x9dc2f6),skyAshTint=new T.Color(0xb2b6c4)

  let archBroken=false,scorched=false,blasted=false,cloudsParted=false
  const fireLights=[
    {color:'#ff6e24',position:[-3,3.2,-3.2],intensity:7.2,distance:24},
    {color:'#ffb46e',position:[-2.5,2.2,4.2],intensity:3.6,distance:16}
  ]
  const ashLights=[{color:'#c6cee6',position:[8,12,20],intensity:2.8,distance:75}]
  const sunLights=[
    {color:'#ffba74',position:[-18,12,-24],intensity:3.6,distance:85},
    {color:'#ffe6c4',position:[6,5,16],intensity:2.1,distance:45}
  ]
  const sunsetFill=fill.color.clone(),stoneEmissive=new T.Color(0x3c2d34)
  let curLights,snapshot
  function getLights(options){
    // Rendering borrows the current frame. The public view remains stable
    // when a caller keeps it across subsequent updates or a backwards seek.
    if(options?.live)return curLights
    return snapshot??=curLights.map(light=>({...light,position:light.position.slice()}))
  }

  function update(tSec=0,outcome=null,events){
    const t=Math.max(0,tSec)
    const breakEvent=events?.find(e=>e.type==='break'&&e.actor==='aqueduct')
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
    fill.color.copy(sunsetFill).lerp(skyCrimsonShift,scorchProg*(1-ashProg)*0.45).lerp(skyAshTint,ashProg)
    groundMat.color.copy(lushColor).lerp(charredColor,fullChar).lerp(ashGroundColor,ashProg)
    const emberHeat=(scorched?Math.exp(-Math.max(0,ageScorch)*0.14):0)
    groundMat.emissive.copy(lushEm).lerp(emberEm,clamp(emberHeat*0.45*(1-ashProg),0,0.45)).lerp(ashEm,ashProg)
    scatter.visible=scorchProg>.6
    scorchMat.opacity=clamp(scorchProg*.75+blastProg*.2-ashProg*.52,0,.88)
    furrowMat.opacity=ageFurrow>=0?clamp(smooth(ageFurrow/0.18)*(1-scorchProg),0,0.92):0
    stoneMain.emissive.copy(stoneEmissive).multiplyScalar(1-fullChar*0.55)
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

    updatePlants(t,scorched,ageScorch)

    masonry.update(t,age1,age1b,ageBlast)

    snapshot=null
    if(t>=20.2&&t<=35.8){
      fireLights[0].intensity=7.2+.65*Math.sin(t*7.5)+.39*Math.sin(t*13.9)
      curLights=fireLights
    }else if(ashProg>.5){
      curLights=ashLights
    }else{
      sunLights[0].color=crimsonK>.3?'#ff5a48':'#ffba74'
      curLights=sunLights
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
      const p=masonry.evalParkourPos(tSample)
      return [p.x,p.y+.95,p.z]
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
    getLights,
    update,
    dispose:()=>disposeTree(group)
  }
}
