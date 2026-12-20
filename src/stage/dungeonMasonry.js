import * as T from 'three'
import {bakeMasonry} from './cathedralBatches.js'
import {decorateCathedral,slateTexture} from './cathedralGlass.js'

export function dungeonMaterials(isMoonlit){
  const stoneDark=new T.MeshStandardMaterial({
    color:isMoonlit?0x1d2942:0x1b1e28,
    roughness:isMoonlit?0.80:0.86,
    metalness:isMoonlit?0.16:0.12
  })
  const stoneMid=new T.MeshStandardMaterial({
    color:isMoonlit?0x354961:0x2a2f3d,
    roughness:isMoonlit?0.72:0.78,
    metalness:isMoonlit?0.18:0.16
  })
  const stoneRib=new T.MeshStandardMaterial({
    color:isMoonlit?0x576680:0x222634,
    roughness:isMoonlit?0.64:0.78,
    metalness:isMoonlit?0.20:0.16
  })
  const stoneSlab=new T.MeshPhysicalMaterial({
    color:isMoonlit?0x33465a:0x202533,
    map:isMoonlit?slateTexture():null,
    roughness:isMoonlit?0.24:0.28,
    metalness:isMoonlit?0.20:0.18,
    clearcoat:isMoonlit?0.45:0.35,
    clearcoatRoughness:isMoonlit?0.22:0.28
  })
  const ironMat=new T.MeshStandardMaterial({color:0x1f232b,roughness:0.44,metalness:0.84})
  const goldMat=new T.MeshStandardMaterial({color:isMoonlit?0xb58d55:0xc29246,roughness:0.3,metalness:isMoonlit?.38:.82})
  const crystalMat=new T.MeshStandardMaterial({
    color:isMoonlit?0xbceeff:0xa8e8ff,
    emissive:isMoonlit?0x33609f:0x3898dd,
    emissiveIntensity:isMoonlit?1.35:1.15,
    roughness:0.15,metalness:0.34
  })
  const emberMat=new T.MeshStandardMaterial({color:0xffaa44,emissive:0xff6611,emissiveIntensity:2.6,roughness:0.2})
  const crackMat=new T.MeshStandardMaterial({
    color:0x0a0b10,
    emissive:isMoonlit?0x38d8ff:0xff6a22,
    emissiveIntensity:0.0,
    roughness:0.45,
    transparent:true,
    opacity:0
  })
  const archCrackMat=new T.MeshStandardMaterial({
    color:0x0a1424,
    emissive:0x38e0ff,
    emissiveIntensity:0.0,
    roughness:0.35,
    transparent:true,
    opacity:0
  })
  const boulderMat=new T.MeshStandardMaterial({
    color:isMoonlit?0x111a2c:0x1f2430,
    roughness:0.82,
    metalness:0.18
  })

  return {stoneDark,stoneMid,stoneRib,stoneSlab,ironMat,goldMat,crystalMat,emberMat,
    crackMat,archCrackMat,boulderMat}
}

function pointedArch(spanHalf,apexY,baseY,thick,sideSign){
  // Curved Gothic pointed half-arch from (sideSign * spanHalf, baseY) to (0, apexY)
  const pts=[]
  const segs=12
  for(let i=0;i<=segs;i++){
    const u=i/segs
    const x=sideSign*spanHalf*(1-Math.pow(u,1.25))
    const y=baseY+(apexY-baseY)*Math.sin(u*Math.PI*0.5)
    pts.push(new T.Vector3(x,y,0))
  }
  const curve=new T.CatmullRomCurve3(pts)
  return new T.TubeGeometry(curve,14,thick,6,false)
}

export function addVault(group,pillars,{S,R,isMoonlit,materials}){
  const {stoneDark,stoneMid,stoneRib,goldMat,archCrackMat}=materials
  // Vault arches & ceiling cracks
  if(isMoonlit){
    // Pointed Gothic groin-vault arches reaching Y = 9.2*S + apse bays receding into mist
    const archZs=pillars.filter(p=>p.px<0).map(p=>p.pz)
    const span=(S>1.3?4.9:4.8)*S,apexY=9.2*S,baseY=6.3*S
    const left=pointedArch(span,apexY,baseY,.26*R,-1)
    const right=pointedArch(span,apexY,baseY,.26*R,1)
    const leftCrack=pointedArch(span*.62,apexY-.05*S,apexY-1.6*S,.055*R,-1)
    const rightCrack=pointedArch(span*.62,apexY-.05*S,apexY-1.6*S,.055*R,1)
    for(const az of archZs){
      const bayGroup=new T.Group()
      bayGroup.position.set(0,0,az)
      group.add(bayGroup)

      const leftArch=new T.Mesh(left,stoneDark),rightArch=new T.Mesh(right,stoneDark)
      leftArch.castShadow=true;rightArch.castShadow=true
      bayGroup.add(leftArch,rightArch)

      // Glowing cyan crack rib along ceiling apex when shattered
      if(az>=-10*S&&az<=5*S){
        bayGroup.add(new T.Mesh(leftCrack,archCrackMat),new T.Mesh(rightCrack,archCrackMat))
      }
    }
    // Longitudinal spine rib & groin diagonal ribs between bays
    const spineRib=new T.Mesh(new T.BoxGeometry(0.32*R,0.34*R,31*S),stoneDark)
    spineRib.position.set(0,9.2*S,-1.2*S)
    group.add(spineRib)
    // Adjacent bays share immutable end points. TubeGeometry retains the
    // curve, so its unique middle control point must survive construction.
    const ribStarts=archZs.map(z=>[new T.Vector3(-span,baseY,z),new T.Vector3(span,baseY,z)])
    function diagonal(start,apex){
      const control=new T.Vector3(.82*start.x,9.13*S,start.z+(apex.z-start.z)*.18)
      const curve=new T.QuadraticBezierCurve3(start,control,apex)
      group.add(new T.Mesh(new T.TubeGeometry(curve,9,.095*R,5),stoneMid))
    }
    for(let i=1;i<archZs.length;i++){
      const apex=new T.Vector3(0,apexY,(archZs[i-1]+archZs[i])*.5)
      for(let side=0;side<2;side++){
        diagonal(ribStarts[i-1][side],apex)
        diagonal(ribStarts[i][side],apex)
      }
    }
    // Dark vaulted apse backdrop + monumental moonlit Gothic Rose Window tracery
    const apseWall=new T.Mesh(new T.BoxGeometry(18*S,10.2*S,0.6*R),stoneDark)
    apseWall.position.set(0,5.0*S,-16.8*S)
    group.add(apseWall)

    decorateCathedral(group,S,R,pillars,{stoneDark,stoneMid,stoneRib,goldMat})

    // Cool silver-blue moonlit Gothic cathedral lighting (high readability of columns & vaults)
    const hemi=new T.HemisphereLight(0x90b0df,0x2b3146,1.12)
    group.add(hemi)
    const moonDir=new T.DirectionalLight(0xeeebff,1.72)
    moonDir.position.set(-6.0*S,12.5*S,5.5*S)
    group.add(moonDir)
    const rimDir=new T.DirectionalLight(0x7abcdc,0.87)
    rimDir.position.set(5.5*S,7.0*S,-9.0*S)
    group.add(rimDir)
  }else{
    // Original 3 stone vault arches spanning left-to-right at z = -5.4, 0, +5.4
    const archShape=new T.TorusGeometry(5.2*S,.34*R,8,24,Math.PI)
    const crackShape=new T.TorusGeometry(5.08*S,.06*R,6,20,Math.PI)
    for(const pz of [-5.4,0,5.4]){
      const arch=new T.Mesh(archShape,stoneDark)
      arch.position.set(0,5.6*S,pz*S)
      arch.castShadow=true
      group.add(arch)
      const crackArch=new T.Mesh(crackShape,archCrackMat)
      crackArch.position.set(0,5.6*S,pz*S)
      group.add(crackArch)
    }
  }
}

// Only the moonlit nave has enough decoration to benefit from merging.
// Destructible capitals and suspended objects retain independent pivots.
export function bakeCathedral(group,pillars,{isMoonlit,materials},chandelier,boulders){
  if(!isMoonlit)return
  const {stoneDark,stoneMid,stoneRib,goldMat,crackMat,archCrackMat}=materials
  const moving=new Set([chandelier.group,boulders.group])
  const pivots=[]
  for(const pillar of pillars)if(pillar.destructible)pivots.push(pillar.upperPivot)
  bakeMasonry(group,[stoneDark,stoneMid,stoneRib,goldMat,crackMat,archCrackMat],moving,pivots)
}
