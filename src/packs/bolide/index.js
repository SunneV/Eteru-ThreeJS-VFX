import {lcg} from '../../core/rng.js'
import {fxMaterial} from '../../core/material.js'
import {instancedFromOwned} from '../../core/geometry/index.js'
import * as T from 'three'
import {headAt,flights,unit,family} from './motion.js'
import {eruption} from '../../shared/eruption.js'
import * as layers from './shaders.js'

function instances(base,attribute,size,values){
  return instancedFromOwned(base,values.length/size,{[attribute]:[values,size]})
}

// Subdivision and spherical UV seams depend only on LOD. Store plain CPU
// samples for the four levels, never live geometry or renderer resources.
// Float32BufferAttribute copies the samples into emitter-owned arrays.
const rockProfiles=new Map()
const subdivisions=[17,12,8,5]
function mantle(lod,bodies){
  const detail=subdivisions[lod]
  let samples=rockProfiles.get(detail)
  if(!samples){
    const base=new T.IcosahedronGeometry(1,detail)
    samples=Object.entries(base.attributes).map(([name,{array,itemSize}])=>({name,array,itemSize}))
    base.dispose()
    if(detail!==undefined)rockProfiles.set(detail,samples)
  }
  const geometry=new T.InstancedBufferGeometry()
  for(const {name,array,itemSize} of samples)geometry.setAttribute(name,new T.Float32BufferAttribute(array,itemSize))
  geometry.instanceCount=bodies.length
  geometry.setAttribute('body',new T.InstancedBufferAttribute(new Float32Array(bodies),1))
  return geometry
}

function motes(paths,density,count,minimum,seed){
  const rng=lcg(seed)
  const counts=paths.map((path,i)=>Math.max(minimum,Math.round(density*count*(i===0?1:path.radius*.49))))
  const data=new Float32Array(counts.reduce((sum,n)=>sum+n,0)*4)
  let cursor=0
  for(let i=0;i<counts.length;i++){
    for(let j=0;j<counts[i];j++){
      data[cursor++]=i;data[cursor++]=rng();data[cursor++]=rng();data[cursor++]=rng()
    }
  }
  return instances(new T.PlaneGeometry(1,1),'mote',4,data)
}

export function bolide(group,s){
  const paths=flights(s),n=paths.length,type=family(s),id=s.variant
  const lod=s.lod|0,detail=lod<=1,many=n>4,level=detail?1:.64
  const U=value=>({value}),vectors=()=>Array.from({length:9},()=>new T.Vector4())
  const [ink,gold,white]=s.colors.map(c=>new T.Color(c))
  const heads=vectors(),tails=vectors(),roots=vectors()
  const uniforms={
    ink:U(ink),gold:U(gold),white:U(white),heads:U(heads),tails:U(tails),roots:U(roots),
    wind:U(new T.Vector2()),clock:U(0),phase:U(0),launch:U(s.cine.launch),kind:U(type),
    seed:U((s.seed%947)*.031),heat:U(0),look:U(({natural:1,stylized:2,toon:3})[s.style]||0),
    detail:U(detail?1:0),showSky:U(1),swirl:U(s.turbulence??1)
  }
  function draw(g,layer){
    const {label,order,add,write,vertex,fragment}=layer
    const material=fxMaterial({
      uniforms,side:write?T.FrontSide:T.DoubleSide,transparent:true,forceSinglePass:true,
      depthWrite:write,depthTest:layer!==layers.sky,
      blending:add?T.AdditiveBlending:T.NormalBlending,
      chunks:['sat','rot','hash21_a'],
      vertex,fragment
    })
    const mesh=new T.Mesh(g,material)
    mesh.name='Bolide / '+label
    mesh.renderOrder=order;mesh.frustumCulled=false;group.add(mesh)
    return mesh
  }
  const sky=draw(new T.PlaneGeometry(2,2),layers.sky)
  sky.onBeforeRender=(renderer,scene)=>{uniforms.showSky.value=scene.background===null&&scene.fog===null?0:1}
  const slot=paths.map((_,i)=>i),byBody=(base)=>instances(base,'body',1,slot)
  const stoneMesh=draw(mantle(lod,slot),layers.mantle)
  const extra=type===3||type===5||type===6
  const streams=[],fronts=[]
  for(let i=0;i<n;i++){
    const main=i===0||type===2
    for(let j=0;j<(main&&detail?5:3);j++)streams.push(i,j)
    if(extra)for(let j=5;j<8;j++)streams.push(i,j)
    for(let j=0;j<(main?Math.floor(level*14):4);j++)streams.push(i,8+j)
    for(let j=0;j<(main?Math.floor(level*39):11);j++)fronts.push(i,j)
  }
  const trail=draw(instances(new T.PlaneGeometry(1,1,detail?56:28,many?9:detail?22:14),'form',2,streams),layers.trail)
  const disc=draw(byBody(new T.PlaneGeometry(2,2)),layers.disc)
  const front=draw(instances(new T.PlaneGeometry(1,1,detail?186:94,7),'form',2,fronts),layers.pressure)
  if(extra||type===1||type===7){
    const strands=[]
    for(let i=0;i<n;i++){
      const count=type===6?3:i===0?(type===3?17:11):3
      for(let j=0;j<count;j++)strands.push(i,j)
    }
    draw(instances(new T.PlaneGeometry(1,1,detail?52:24,2),'form',2,strands),layers.field)
  }
  const density=s.density??1,seed=s.seed||id+1
  const ash=draw(motes(paths,density,78,4,seed),layers.cloud)
  draw(motes(paths,density,1560,18,seed),layers.ejecta)
  const burst=draw(byBody(new T.PlaneGeometry(1,1)),layers.flash)
  burst.material.depthTest=false
  const blast=eruption(group,s)
  const launch=s.cine.launch,hit=s.cine.hit,lastHit=Math.max(...paths.map(p=>p.hit))
  const head=[],previous=[]
  return (t,wx=0,wz=0)=>{
    const p=t/s.duration
    uniforms.clock.value=t
    blast(t-hit*s.duration,p)
    uniforms.phase.value=p
    uniforms.heat.value=T.MathUtils.smoothstep(p,launch-.04,launch+.18)
    uniforms.wind.value.set(wx,wz).multiplyScalar(uniforms.swirl.value)
    sky.visible=p<launch+.162
    trail.visible=stoneMesh.visible=p<lastHit+.026
    ash.visible=front.visible=disc.visible=p>=hit
    const prevTime=Math.max(0,p-.011)
    for(let i=0;i<n;i++){
      const path=paths[i],age=t-path.hit*s.duration
      const [x,y,z]=headAt(s,p,path,head)
      const [a,b,c]=headAt(s,prevTime,path,previous)
      let alpha=unit(1-age*7)
      if(i&&type===4)alpha*=T.MathUtils.smoothstep(p,launch+.125,launch+.175)
      heads[i].set(x,y,z,alpha)
      roots[i].set(path.x,path.z,age,path.radius)
      const l=Math.max(.0001,Math.hypot(x-a,y-b,z-c))
      tails[i].set((x-a)/l,Math.min(-.1,(y-b)/l),(z-c)/l,l)
    }
  }
}
