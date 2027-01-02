import * as T from 'three'
import {smooth,stream} from '../math.js'
import {classes} from './classes.js'
import {breath,collapse,girth,hush,isCapital,mannerOf,spineOf} from './finale.js'
import {reactorFire} from './reactor.js'
import {spall} from './rupture.js'
import {nova} from './nova.js'
import {lampMaterial,ruinMaterial,slabGeometry} from './wreck.js'

const {max,min,exp,sin}=Math

// Small panels tear off on their own. The large lofts stay with the slab
// they belong to, so a section keeps the outline of the ship it was.
function fragments(ship,spec,random,impact,big){
  const source=ship.armor.geometry,{position}=source.attributes
  const geo=new T.BufferGeometry()
  for(const [key,attribute] of Object.entries<import('three').BufferAttribute>(source.attributes))geo.setAttribute(key,attribute)
  geo.setIndex(source.index)
  const data=name=>{
    const attr=new T.BufferAttribute(new Float32Array(4*position.count),4)
    geo.setAttribute(name,attr)
    return attr
  }
  const hub=data('hub'),twist=data('twist'),burst=data('burst')
  const box=new T.Box3(),point=new T.Vector3(),axis=new T.Vector3()
  const core=new T.Vector3(),velocity=new T.Vector3(),extent=new T.Vector3(...spec.radii)
  const size=max(...spec.radii)
  let begin=0
  for(const end of ship.ends){
    box.makeEmpty()
    for(let i=begin;i<end;i++)box.expandByPoint(point.fromBufferAttribute(position,i))
    box.getCenter(core)
    const weight=min(1,box.getSize(point).length()/(size*(big?.5:1.1)))
    const free=weight<.94&&random()<(big?.62:.94)*(1-.5*weight)
    const life=1.6+random()*1.9+1.6*weight
    const delay=random()*.09+.08*weight+(impact&&big?.05*core.distanceTo(impact)/size:0)
    axis.set(random()-.5,random()-.5,random()-.5).normalize()
    velocity.copy(core).divide(extent).addScaledVector(axis,.55).normalize()
      .multiplyScalar(free?(.7+random()*2.2)*(.35+1.1*(1-weight))*Math.sqrt(size):0)
    const angular=(.7+3.6*random())*(1.15-weight)
    for(let i=begin;i<end;i++){
      hub.setXYZW(i,core.x,core.y,core.z,life)
      twist.setXYZW(i,axis.x,axis.y,axis.z,angular)
      burst.setXYZW(i,velocity.x,velocity.y,velocity.z,delay)
    }
    begin=end
  }
  return geo
}

// The common pose belongs to the chain of explosions: a slow list and one
// jolt per blast. After the core each slab leaves with its own momentum.
function breakup(spec,spine,cuts,pieces,random,big){
  const size=max(...spec.radii),axis=new T.Vector3(...spine)
  const edges=[-size,...cuts.slice(0,pieces-1),size]
  const slabs=Array.from({length:3},(_,i)=>{
    const middle=i<pieces?(edges[i]+edges[i+1])*.5:0
    const sign=i===0?-1:i===pieces-1?1:(random()>.5?.18:-.18)
    const push=axis.clone().multiplyScalar(sign)
      .addScaledVector(new T.Vector3(random()-.5,(random()-.5)*1.3,random()-.35),big?.46:.9)
    const turn=new T.Vector3(random()-.5,random()-.5,random()-.5).addScaledVector(axis,-.2).normalize()
    return {pivot:axis.clone().multiplyScalar(middle),push,turn,rate:(big?.17+.2*random():2.6+2*random())/Math.sqrt(size*.4)}
  })
  const list=new T.Vector3(.8*(random()>.5?1:-1),.22,.45).normalize()
  const matrices=slabs.map(()=>new T.Matrix4())
  const q=new T.Quaternion(),lean=new T.Quaternion(),p=new T.Vector3(),one=new T.Vector3(1,1,1),common=new T.Matrix4()
  return {matrices,update(age,core,chain,length){
    const jolt=big?(1-smooth(core*4))*chain*.011*sin(age*31)*(.4+.6*sin(age*7.3)**2):0
    lean.setFromAxisAngle(list,big?.17*chain*chain+jolt:7.4*age*exp(-.5*age))
    common.compose(p.set(0,-.05*size*chain*chain*(big?1:0),0),lean,one)
    const t=max(0,core)
    for(const [i,slab] of slabs.entries()){
      const travel=size*(big?.27*(1-exp(-1.9*t))+.105*t:1.5*(1-exp(-1.3*t)))
      q.setFromAxisAngle(slab.turn,slab.rate*(t+.8*(1-exp(-2.2*t))))
      p.copy(slab.pivot).negate().applyQuaternion(q).add(slab.pivot).addScaledVector(slab.push,travel)
      matrices[i].compose(p,q,one).premultiply(common)
    }
  }}
}

export function loss(parent,plan,unit,flight,ship,impact){
  if(!Number.isFinite(unit.destroyed))return null
  const {config}=plan,spec=classes[unit.key],manner=mannerOf(unit.key)
  const random=stream(config.seed,1319+unit.id),big=isCapital(unit.key)
  const group=new T.Group(),body={group},nose=new T.Vector3()
  group.name=spec.name+' · wreck'
  flight(unit.destroyed,body,nose)
  const center=group.position.clone(),velocity=flight.drift
  const length=collapse(unit.key),size=girth(unit.key),spine=spineOf(unit.key)
  const pieces=big&&spec.mass>1.7?manner.pieces:2
  const at=impact?impact.x*spine[0]+impact.y*spine[1]+impact.z*spine[2]:.2*size
  const first=T.MathUtils.clamp(at,-.34*size,.36*size)+.05*size*(random()-.5)
  const second=first>0?first-size*(.44+.12*random()):first+size*(.44+.12*random())
  const cuts=pieces===3?[min(first,second),max(first,second)]:[first,1e4]
  const parts=breakup(spec,spine,cuts,pieces,random,big)
  const colour=hex=>new T.Color(hex),level=value=>({value})
  const molten=colour(manner.fire).multiplyScalar(1.55),ember=colour(manner.hot).multiplyScalar(2.6)
  const uniforms={
    parts:level(parts.matrices),spine:level(new T.Vector3(...spine)),cuts:level(new T.Vector2(...cuts)),
    ruinTime:level(-1),chain:level(0),clock:level(0),ragged:level((big?.075:.13)*size),reach:level(1.5*size),
    molten:level(molten),ember:level(ember),wound:level(impact?.clone()??new T.Vector3()),sootiness:level(manner.soot)
  }
  const geometry=fragments(ship,spec,random,impact,big)
  const hull=new T.Mesh(slabGeometry(geometry,pieces),ruinMaterial(ship.armor.material,uniforms))
  hull.name='Tumbling hull sections'
  group.add(hull)
  // Whatever else a style hangs on its hull breaks along the same cuts.
  const rest=[]
  ship.group.traverse(node=>{
    if(node.isMesh&&!node.isInstancedMesh&&!node.geometry.isInstancedBufferGeometry&&node!==ship.armor)rest.push(node)
  })
  for(const mesh of rest){
    const lamps=/running lights/.test(mesh.name),matrix=new T.Matrix4()
    for(let node=mesh;node!==ship.group;node=node.parent){
      node.updateMatrix()
      matrix.premultiply(node.matrix)
    }
    const source=matrix.equals(new T.Matrix4())?mesh.geometry:mesh.geometry.clone().applyMatrix4(matrix)
    const copy=new T.Mesh(slabGeometry(source,pieces),lamps?lampMaterial(uniforms):
      ruinMaterial(mesh.material,uniforms,!!source.attributes.color))
    copy.name=lamps?'Failing windows':mesh.name+' · wreck'
    group.add(copy)
  }
  const time={value:0},shared={time,parts:uniforms.parts,core:uniforms.ruinTime,quiet:level(1)}
  const context={spec,manner,random,compact:config.compact,impact,big,length,size,spine,cuts,pieces}
  const fire=reactorFire(group,shared,ship.jets,geometry,context)
  const spray=spall(group,shared,geometry,context)
  const burst=nova(group,shared,context)
  group.traverse(node=>{node.frustumCulled=false})
  parent.add(group)
  const dead=big?Infinity:3.1
  return age=>{
    group.visible=age>=0&&age<dead
    if(!group.visible)return
    const core=age-length
    time.value=uniforms.clock.value=age
    uniforms.ruinTime.value=core
    uniforms.chain.value=min(1,age/max(.01,length-breath*.6))
    shared.quiet.value=1-.94*hush(core)
    parts.update(age,core,uniforms.chain.value,length)
    group.position.copy(center).addScaledVector(velocity,age)
    spray.visible=age<length+5.6
    burst.visible=core>-.62&&core<3.4
    fire.visible=true
  }
}
