import * as T from 'three'
import {makeStoneMasonryTexture} from './meadowTextures.js'
import {makeCraggyRockGeo} from './meadowTerrain.js'
import {landingTime,smooth} from './stageProgress.js'

export function createAqueduct(group,rng,basaltMat,{archCount,archSpan,archH,aqueductX,aqueductZ,flowerPos}){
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
  const halfDeckGeo=new T.BoxGeometry(archSpan*.52,.98,2.5)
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
      const halfDeck=new T.Mesh(halfDeckGeo,stoneTrim)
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
    const piece={
      mesh,stage,
      start:[sx,sy,sz],
      vel:[(rng()-0.5)*(stage===1?8:15),1.5+rng()*(stage===1?4.5:9.0),3.2+rng()*(stage===1?7.5:13.0)],
      rot:[(rng()-0.5)*7,(rng()-0.5)*7,(rng()-0.5)*7],
      groundY:0.24+rng()*0.25,landing:0,lastTime:null
    }
    piece.landing=landingTime(sy,piece.vel[1],piece.groundY,12.4)
    rubble.push(piece)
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
    floatingBoulders.push({mesh:fm,flight:1.98+f*.047,delay:f*.035,lastTime:null})
  }

  const parkourPosition=new T.Vector3()
  function evalParkourPos(t){
    const u=smooth((t-10.15)/1.78)
    return parkourPosition.set(10.3-1.65*u,12.95-6.25*u,-11.2+1.2*u)
  }

  let lastFirst,lastPillar,lastBlast
  function collapse(age1,age1b,ageBlast){
    // Multi-stage aqueduct demolition: Shot 8 laser cut (8.6s) -> Shot 11 flame cascade pillar blast (15.0s) -> Shot 24 thermal blast (36.2s)
    const p1=age1>=0?smooth(age1/0.85):0
    const p1b=age1b>=0?smooth(age1b/0.75):0
    const p2=ageBlast>=0?smooth(ageBlast/1.1):0
    if(p1===lastFirst&&p1b===lastPillar&&p2===lastBlast)return
    lastFirst=p1
    lastPillar=p1b
    lastBlast=p2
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
  }
  function update(t,age1,age1b,ageBlast){
    collapse(age1,age1b,ageBlast)
    // Craggy falling parkour boulder visible during Shot 9 window (9.8 - 13.0s)
    if(t>=9.8&&t<=13.2){
      parkourBlock.visible=true
      parkourBlock.position.copy(evalParkourPos(t))
      parkourBlock.rotation.set(0.32+(t-9.8)*0.18,-0.28+(t-9.8)*0.12,0.22)
    }else{
      parkourBlock.visible=false
    }

    for(const r of rubble){
      const age=r.stage===1?age1:ageBlast
      if(age<0){r.mesh.visible=false;continue}
      const landing=r.landing
      const bounce=Math.max(0,age-landing)
      const dt=Math.min(age,landing)+.19*(1-Math.exp(-bounce*3.2))
      // After the exponential slide rounds to a constant the pose is
      // identical. Visibility still depends on the authored flower anchor.
      const moving=dt!==r.lastTime||bounce<1.8/4.9
      r.lastTime=dt
      const px=r.start[0]+r.vel[0]*dt
      const rawY=r.start[1]+r.vel[1]*dt-6.2*dt*dt
      const py=Math.max(r.groundY,rawY)+Math.max(0,bounce*(1.8-4.9*bounce))
      const pz=r.start[2]+r.vel[2]*dt
      if(moving){
        r.mesh.position.set(px,py,pz)
        r.mesh.rotation.set(r.rot[0]*dt,r.rot[1]*dt,r.rot[2]*dt)
      }
      r.mesh.visible=Math.hypot(px+2.2,pz-1.1)>5&&Math.hypot(px-flowerPos[0],pz-flowerPos[2])>2.6
    }

    for(let index=0;index<floatingBoulders.length;index++){
      const rock=floatingBoulders[index],fm=rock.mesh
      const dt=Math.max(0,ageBlast-.45-rock.delay)
      const u=Math.min(1,dt/rock.flight)
      if(u===rock.lastTime)continue
      rock.lastTime=u
      fm.visible=dt>0
      fm.position.y=.35+fm.userData.height*4*u*(1-u)
      fm.rotation.set(3.2*u,index+4.4*u,.38*index+u)
    }
  }

  return {aqueductGroup,stoneMain,update,evalParkourPos}
}
