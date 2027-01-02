import * as T from 'three'
import {lcg} from '../../core/rng.js'
import {fxMaterial} from '../../core/material.js'
import {depthSource,sampleParticleDepth} from '../../engine/particleDepth.js'
import {petalsPerCycle,petalCycles,flowerVertex,flowerFragment,waterVertex,waterFragment,
  vapourVertex,vapourFragment,dropVertex,dropFragment} from './lotusShaders.js'

const heartGold='#ffc46b',leaves=['#04211d','#12806a','#9fe8bd']

function instanced(columns,rows,seats,traits){
  const grid=new T.PlaneGeometry(1,1,columns,rows)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex(grid.index)
  geometry.setAttribute('position',grid.attributes.position)
  geometry.setAttribute('uv',grid.attributes.uv)
  geometry.setAttribute('seat',new T.InstancedBufferAttribute(new Float32Array(seats),4))
  geometry.setAttribute('trait',new T.InstancedBufferAttribute(new Float32Array(traits),4))
  geometry.instanceCount=seats.length/4
  return geometry
}

// Petals k and k+13 share an angle and a character. That is what makes the
// first and last frame of a cycle identical.
function crown(low,random){
  const seats=[],traits=[]
  const nature=Array.from({length:petalsPerCycle},()=>[random(),random(),random(),random()])
  for(let k=-petalsPerCycle;k<petalsPerCycle*petalCycles;k++){
    const slot=(k+petalsPerCycle)%petalsPerCycle
    seats.push(0,(slot*5%petalsPerCycle)/petalsPerCycle,k,0)
    traits.push(...nature[slot])
  }
  return instanced(low?8:16,low?12:26,seats,traits)
}

function understory(low,random){
  const seats=[3,0,0,0],traits=[random(),random(),random(),random()]
  const turn=random()
  for(let i=0;i<5;i++){
    seats.push(1,turn+i*.381966+.05*random(),i,0)
    traits.push(1.72+.42*random(),i<2?.62+.12*random():.34+.2*random(),random(),random())
  }
  return instanced(low?24:52,low?6:12,seats,traits)
}

function stamens(low,random){
  const seats=[],traits=[],count=low?34:68
  for(let i=0;i<count;i++){
    seats.push(2,i*.381966,i,0)
    traits.push(random(),random(),random(),random())
  }
  return instanced(low?4:6,low?5:9,seats,traits)
}

// Two generations share each path: one half a life ahead of the other.
function drops(count,random){
  const seats=[],traits=[]
  for(let i=0;i<count;i++){
    const seat=[random(),random(),random(),random()],size=random(),tone=random(),onset=random()
    for(let j=0;j<2;j++){
      seats.push(...seat)
      traits.push(j,size,tone,onset)
    }
  }
  return instanced(1,1,seats,traits)
}

export function lotus(group,recipe){
  const random=lcg(recipe.seed??1),low=recipe.quality==='eco'||recipe.lod>=2
  const cycle=recipe.duration||2.3,cell=value=>({value})
  const color=(hex,mix?,amount=0)=>cell(new T.Color(hex).lerp(new T.Color(mix??hex),amount))
  const [deep,body,glow]=recipe.colors
  const shared={
    phase:cell(0),grow:cell(1),wilt:cell(0),curl:cell(recipe.turbulence??1),breeze:cell(new T.Vector2()),
    deep:color(deep),body:color(body),glow:color(glow),gold:color(heartGold,glow,.22),
    leafDeep:color(leaves[0],deep,.12),leafBody:color(leaves[1],deep,.1),leafRim:color(leaves[2],glow,.2),
    bands:cell(recipe.style==='toon'?.8:0)
  }
  const grain=['hash21_a','noise2d','fbm3']
  const flower=fxMaterial({vertex:flowerVertex,fragment:flowerFragment,uniforms:shared,
    side:T.DoubleSide,fragmentChunks:grain})
  for(const [name,geometry] of [['Crown',crown(low,random)],['Pads',understory(low,random)],['Stamens',stamens(low,random)]] as const){
    const mesh=new T.Mesh(geometry,flower)
    mesh.name=name
    mesh.frustumCulled=false
    group.add(mesh)
  }

  const surface=new T.CircleGeometry(2.85,low?32:64).rotateX(-Math.PI/2)
  const water=new T.Mesh(surface,fxMaterial({vertex:waterVertex,fragment:waterFragment,uniforms:shared,
    transparent:true,depthWrite:false,fragmentChunks:grain}))
  water.name='Pool'
  water.position.y=.022
  water.renderOrder=1
  group.add(water)

  const depth=cell(null),projection=cell(new T.Vector4()),enabled=cell(0)
  const vapour=fxMaterial({vertex:vapourVertex,fragment:depthSource+vapourFragment,transparent:true,depthWrite:false,
    side:T.BackSide,defines:{STEPS:low?12:30,SILK:low?'6.':'9.5'},
    uniforms:{...shared,strength:cell(5.2*(recipe.volume??1)),
      uParticleDepth:depth,uParticleProjection:projection,uSoftDistance:enabled}})
  vapour.onBeforeRender=(renderer,scene,camera)=>{
    enabled.value=sampleParticleDepth(renderer,camera,depth,projection)?1:0
  }
  const box=new T.BoxGeometry(2,2,2)
  box.setAttribute('kind',new T.InstancedBufferAttribute(new Float32Array([1,0]),1))
  const mist=new T.InstancedMesh(box,vapour,2),place=new T.Object3D()
  for(const [i,[y,rx,ry]] of [[.26,2.75,.5],[2.15,1.38,2.05]].entries()){
    place.position.set(0,y,0)
    place.scale.set(rx,ry,rx)
    place.updateMatrix()
    mist.setMatrixAt(i,place.matrix)
  }
  mist.name='Breath'
  mist.frustumCulled=false
  mist.renderOrder=4
  group.add(mist)

  const count=Math.max(8,Math.round(84*(recipe.density??1)))
  const dew=new T.Mesh(drops(count,random),fxMaterial({vertex:dropVertex,fragment:dropFragment,uniforms:shared,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  dew.name='Dew'
  dew.frustumCulled=false
  dew.renderOrder=6
  group.add(dew)

  const {smoothstep}=T.MathUtils
  return (t,wx=0,wz=0)=>{
    const turn=t/cycle
    shared.phase.value=turn-Math.floor(turn)
    if(!recipe.loop){
      const life=Math.min(1,turn)
      shared.grow.value=.04+.96*smoothstep(life,0,.46)
      shared.wilt.value=smoothstep(life,.66,1)
    }
    shared.breeze.value.set(wx,wz).clampLength(0,9)
  }
}
