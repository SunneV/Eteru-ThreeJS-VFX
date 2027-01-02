import {palette,worldLight} from './worldPalette.js'
import * as THREE from 'three'
import {disposeTree} from '../core/dispose.js'

export function finishWorld(group,batches,canvas,lamps){
  const {opaque,land,herb,islands,mountain,lit,water}=batches
  const {sin,hypot}=Math
  const time = { value:0 }, breeze = {value:new THREE.Vector2()}
  const aoMap=new THREE.CanvasTexture(canvas)
  const ground=land.bake(new THREE.MeshLambertMaterial({map:aoMap}),false,true)
  // With the platform removed, raise only the clearing to meet the emitter at Y=0.
  // Keep the exact flat normals of each terrain profile, computed only once.
  const lowered=ground.geometry
  let raised
  function raisedGround(){
    // Both profiles live and retire together. Their colours and UVs never
    // change, so only positions and normals need separate GPU storage.
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',lowered.attributes.position.clone())
    geometry.setAttribute('color',lowered.attributes.color)
    geometry.setAttribute('uv',lowered.attributes.uv)
    const positions=geometry.attributes.position
    for(let i=0;i<positions.count;i++) {
      const r=hypot(positions.getX(i),positions.getZ(i))
      const rise=Math.fround(.13)*(1-THREE.MathUtils.smoothstep(r,2.06,2.48))
      positions.setY(i,positions.getY(i)+rise)
    }
    geometry.computeVertexNormals()
    geometry.boundingSphere=null
    geometry.boundingBox=null
    return geometry
  }
  function setPlatform(visible){ground.geometry=visible?lowered:(raised??=raisedGround())}
  const surfaces=new THREE.MeshLambertMaterial()
  surfaces.customProgramCacheKey=()=>'world/trees'
  // Keep the emitter unobstructed when a user orbits around the trees.
  surfaces.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      if(dot(uv,uv)>1.) {
        float viewCone = dot(cameraPosition.xz,normalize(uv)) / max(0.001,length(cameraPosition.xz));
        transformed.y = mix(transformed.y,-.35,smoothstep(.72,.93,viewCone));
      }`)
  }
  opaque.bake(surfaces,true,true)
  islands.bake(new THREE.MeshLambertMaterial())
  const horizonMat=new THREE.MeshBasicMaterial({fog:false,side:THREE.DoubleSide})
  mountain.bake(horizonMat)
  lit.bake(new THREE.MeshBasicMaterial())
  const leaves=new THREE.MeshLambertMaterial({side:THREE.DoubleSide})
  leaves.customProgramCacheKey=()=>'world/leaves'
  leaves.onBeforeCompile=shader=>{
    shader.uniforms.uTime=time
    shader.uniforms.uWind=breeze
    shader.vertexShader='uniform float uTime; uniform vec2 uWind;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float sway = .62 + .22 * sin(2.06*uTime + position.x * 2.26 + position.z * 1.5)
                        + .16 * sin(3.17*uTime - position.x * 1.14 + position.z * .7);
      transformed.xz += uv.x * sway * uWind;
      transformed.y -= uv.x * .21 * dot(uWind,uWind) * sway;`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;')
  }
  herb.bake(leaves,false,true)
  const lake=new THREE.MeshBasicMaterial({side:THREE.DoubleSide})
  lake.customProgramCacheKey=()=>'world/lake'
  lake.onBeforeCompile=shader=>{
    shader.uniforms.uTime=time
    shader.uniforms.uWind=breeze
    shader.vertexShader='uniform float uTime; uniform vec2 uWind;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      if(uv.y>0.0) {
        float t = uTime * (.92 + .28*length(uWind));
        transformed.x += .37 * sin(uv.y+t*.87) - uv.x*(.52+.42*sin(t*1.8 + uv.y*7.37));
        transformed.z += .14 * sin(uv.y*5.0 + t);
      }`)
  }
  water.bake(lake)
  const skyGeom=new THREE.SphereGeometry(64,24,16)
  const horizon=new THREE.Color(palette.sky.horizon),zenith=new THREE.Color(palette.sky.zenith),skyColor=new THREE.Color()
  const colors=[],v=skyGeom.attributes.position
  for(let i=0;i<v.count;i++) {
    const color=skyColor.lerpColors(horizon,zenith,THREE.MathUtils.clamp(v.getY(i)*.026,0,1))
    colors.push(color.r,color.g,color.b)
  }
  skyGeom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  const skyMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false})
  const sky=new THREE.Mesh(skyGeom,skyMat)
  sky.renderOrder=10
  group.add(sky)

  const halo=document.createElement('canvas')
  halo.width=halo.height=96
  const cg=halo.getContext('2d')
  const g=cg.createRadialGradient(48,48,0,48,48,48)
  g.addColorStop(0,'rgba(255,235,115,1)')
  g.addColorStop(.33,'rgba(255,196,64,.55)')
  g.addColorStop(1,'rgba(255,160,50,0)')
  cg.fillStyle=g
  cg.fillRect(0,0,96,96)
  const lampMat = new THREE.SpriteMaterial({map:new THREE.CanvasTexture(halo),blending:THREE.AdditiveBlending,opacity:worldLight.day.glow,depthWrite:false})
  for(const p of lamps){
    const glow=new THREE.Sprite(lampMat)
    glow.position.set(...p as [number,number,number])
    glow.scale.set(1.35,1.35,1)
    group.add(glow)
  }
  let glowStrength=worldLight.day.glow
  function setMood(name) {
    const light=Object.hasOwn(worldLight,name)?worldLight[name]:worldLight.day
    lake.color.setHex(light.lake)
    skyMat.color.setHex(light.sky)
    horizonMat.color.setHex(light.horizon)
    glowStrength=light.glow
  }
  function update(t,wx=0,wz=0) {
    time.value=t
    const k=.95/Math.sqrt(40+wx*wx+wz*wz)
    breeze.value.set(wx*k,wz*k)
    lampMat.opacity=glowStrength*(.93+.065*sin(t*7.58)+.03*sin(t*15.19))
  }
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    const inactive=ground.geometry===raised?lowered:raised
    inactive?.dispose()
    disposeTree(group)
  }
  return {group,update,setMood,setPlatform,dispose}
}
