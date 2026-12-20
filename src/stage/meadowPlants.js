import * as T from 'three'
import {clamp,smooth} from './stageProgress.js'

export function plantMeadow(group,rng,flowerPos,scorchTex){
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

  group.add(stems,whiteFlowers,violetFlowers)

  // Fixed soft occlusion at each root reads at grazing angles even with real-time shadows off.
  const occlusionMat=new T.MeshBasicMaterial({map:scorchTex,transparent:true,opacity:0.36,depthWrite:false})
  const occlusion=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),occlusionMat,grassCount+flowerCount)
  const matrix=new T.Matrix4()
  petalGeo.translate(0,.24,0)
  function plant(index,x,z,scale,yaw){
    matrix.makeScale(.15*scale,1,.45*scale)
    matrix.setPosition(x,.009,z+.12*scale)
    occlusion.setMatrixAt(index,matrix)
    matrix.makeRotationY(yaw).multiplyScalar(scale)
    matrix.elements[15]=1
    matrix.setPosition(x,0,z)
    if(index<grassCount){
      grassInst.setMatrixAt(index,matrix)
      return
    }
    const flower=index-grassCount
    stems.setMatrixAt(flower,matrix)
    if(flower<halfWhite)whiteFlowers.setMatrixAt(flower,matrix)
    else violetFlowers.setMatrixAt(flower-halfWhite,matrix)
  }
  for(let i=0;i<grassCount;i++){
    const angle=rng()*Math.PI*2,radius=.8+Math.pow(rng(),.73)*34
    const scale=.65+rng()*.85,yaw=rng()*Math.PI*2
    rng() // Keep the historical phase draw so all subsequent placements match.
    plant(i,Math.cos(angle)*radius,Math.sin(angle)*radius*.76+2.2,scale,yaw)
  }
  for(let i=0;i<flowerCount;i++){
    const angle=rng()*Math.PI*2,radius=1.8+Math.pow(rng(),.76)*31
    let x=Math.cos(angle)*radius
    const z=Math.sin(angle)*radius*.74+2.4
    if(Math.hypot(x-flowerPos[0],z-flowerPos[2])<2.5)x+=3.2
    plant(i+grassCount,x,z,.7+rng()*.7,rng()*Math.PI*2)
  }
  group.add(occlusion)

  // Static instance transforms. A single uniform drives bending on the GPU
  // so stems and petals stay joined without streaming thousands of matrices per frame.
  const windState=new T.Vector3(0,1,1)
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
  return function updatePlants(t,scorched,ageScorch){
    // Grass & wildflower sway before scorch
    const wilt=scorched?(1-smooth(ageScorch/0.45)):1
    const liveMeadow=wilt>0.02
    grassInst.visible=liveMeadow
    occlusion.visible=liveMeadow
    occlusionMat.opacity=0.36*wilt
    stems.visible=liveMeadow;whiteFlowers.visible=liveMeadow;violetFlowers.visible=liveMeadow
    const gust=smooth((t-4.1)/.32)*(1-smooth((t-6.7)/.6))
    windState.set(t,gust,wilt)
  }
}
