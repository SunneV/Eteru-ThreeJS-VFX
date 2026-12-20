import * as T from 'three'
import {lcg} from '../../core/rng.js'
import {dynamics} from './dynamics.js'
import {surface,volume} from './material.js'

const {sin,cos,PI,min,max,abs}=Math
const TAU=2*PI
const axis=new T.Vector3(0,1,0)
const shapes={
  crystal:()=>new T.OctahedronGeometry(1),
  rock:()=>new T.IcosahedronGeometry(1),
  box:()=>new T.BoxGeometry(2,2,2),
  orb:()=>new T.SphereGeometry(1,16,10),
  cone:()=>new T.ConeGeometry(1,2,10)
}

function batch(group,name,geometry,material,limit,order){
  const mesh=new T.InstancedMesh(geometry,material,limit)
  mesh.count=0
  mesh.name=name
  mesh.renderOrder=order
  mesh.frustumCulled=false
  const pigment=new T.InstancedBufferAttribute(new Float32Array(4*limit),4)
  geometry.setAttribute('pigment',pigment)
  const buffers=[mesh.instanceMatrix,pigment]
  if(name==='Medium'){
    const medium=new T.InstancedBufferAttribute(new Float32Array(limit),1)
    geometry.setAttribute('medium',medium)
    buffers.push(medium)
  }
  for(const attr of buffers)attr.setUsage(T.DynamicDrawUsage)
  group.add(mesh)
  return {mesh,pigment,limit,buffers}
}

export function brush(group,r,mask){
  const clock={value:0},low=r.quality==='eco'||r.lod>=2
  const variant=r.variationProfile
  const random=Float32Array.from({length:4096},lcg(r.seed??1))
  const palette=[...r.colors,'#ffffff','#060414'].map(c=>c.isColor?c:new T.Color(c))
  const spectrum=Array.from({length:96},(_,i)=>new T.Color().setHSL(i/96,1,.54,T.SRGBColorSpace))
  const hex=new T.Color(),direction=new T.Vector3(),rotation=new T.Euler()
  const transform=new T.Object3D(),point=new T.Vector3(),plane=new T.Quaternion()
  const batches=[]
  const solids=new Map()
  const clouds=batch(group,'Medium',new T.BoxGeometry(2,2,2),volume(clock,random[0]*12,low,r.flameCore),256,4)
  batches.push(clouds)
  const lines=mask==null||/line|ring/.test(mask)?
    batch(group,'Filaments',new T.CylinderGeometry(1,1,2,low?6:10,1,true),surface(true),3000,6):null
  if(lines)batches.push(lines)
  // Prepare all mesh types before the engine installs material and disposal hooks.
  for(const [name,geometry] of Object.entries(shapes)){
    if(mask!=null&&!mask.includes(name))continue
    const slot=batch(group,name,geometry(),surface(false),512,2)
    solids.set(name,slot)
    batches.push(slot)
  }
  // A mini consisting of solid shapes or strokes retains a local volume.
  // Place its density along the actual instance axes, including curved paths.
  function halo(slot,step){
    const matrices=slot.mesh.instanceMatrix.array,ink=slot.pigment.array
    for(let i=0;i<slot.mesh.count;i+=step){
      const offset=4*i
      transform.matrix.fromArray(matrices,16*i)
      transform.matrix.decompose(transform.position,transform.quaternion,transform.scale)
      const p=transform.position,s=transform.scale
      const w=slot===lines?max(.055,3*s.x):max(.046,1.66*s.x)
      const h=max(.052,1.5*s.y),d=slot===lines?w:max(.046,1.66*s.z)
      hex.fromArray(ink,offset)
      clouds.buffers[2].setX(clouds.mesh.count,0)
      write(clouds,p.x,p.y,p.z,w,h,d,hex,.48*ink[offset+3])
    }
  }
  const transport=dynamics(r)
  let fade=0,time=0
  // Let highlights die before the smoke. Keep short combat strokes and
  // authored long performances on their own attack and release curves.
  const tail=r.kind==='atlas'&&!r.mini&&r.duration<10
  const smooth=x=>x*x*(3-2*x)
  function envelope(slot){
    if(!tail)return fade
    const mode=slot===clouds?slot.buffers[2].array[slot.mesh.count]:-1
    const length=mode===1?.108:mode===2?.22:mode===3?.17:slot===lines?.19:.14
    return fade*smooth(min(1,(1-time)/length))
  }
  function write(slot,x,y,z,rx,ry,rz,color,alpha){
    const {mesh,pigment,limit}=slot
    if(mesh.count>=limit)throw Error('Volume Atlas capacity exceeded: '+mesh.name)
    const c=typeof color==='number'?palette[color]:typeof color==='string'?hex.set(color):color
    transform.position.set(x,y,z)
    transform.scale.set(abs(rx),abs(ry),abs(rz))
    transform.updateMatrix()
    mesh.setMatrixAt(mesh.count,transform.matrix)
    pigment.setXYZW(mesh.count,c.r,c.g,c.b,alpha*envelope(slot))
    mesh.count++
  }
  function gem(x,y,z,rx,ry,rz,color,alpha=1,ax=0,ay=0,az=0,shape='crystal'){
    if(alpha<=0||abs(rx*ry*rz)<1e-10)return
    transform.rotation.set(ax,ay,az)
    write(solids.get(shape),x,y,z,rx,ry,rz,color,min(1,alpha))
  }
  function fog(x,y,z,rx,ry,rz,color,alpha=1,mode=0,ax=0,ay=0,az=0){
    if(alpha<=0||abs(rx*ry*rz)<1e-10)return
    if(variant){
      rx*=variant.scatter;rz*=variant.scatter
      if(mode!==3)ry*=.65+.35*variant.depth
    }
    transform.rotation.set(ax,ay,az)
    clouds.buffers[2].setX(clouds.mesh.count,mode)
    write(clouds,x,y,z,rx,ry,rz,color,alpha)
  }
  function line(x,y,z,X,Y,Z,radius,color,alpha=1){
    if(alpha<=0||radius<=0)return
    if(variant)radius*=variant.thickness
    direction.set(X-x,Y-y,Z-z)
    const length=direction.length()
    if(length<.00001)return
    transform.quaternion.setFromUnitVectors(axis,direction.multiplyScalar(1/length))
    write(lines,(x+X)/2,(y+Y)/2,(z+Z)/2,radius*1.72,length*.51,radius*1.72,color,alpha)
  }
  function ring(x,y,z,radius,thickness,color,alpha=1,ax=0,ay=0,az=0,start=0,span=TAU){
    plane.setFromEuler(rotation.set(ax,ay,az))
    const n=max(3,Math.ceil(min(1,abs(span)/TAU)*(low?28:48)))
    let px,py,pz
    for(let i=0;i<=n;i++){
      const a=start+span*i/n
      point.set(radius*cos(a),0,radius*sin(a)).applyQuaternion(plane)
      const X=x+point.x,Y=y+point.y,Z=z+point.z
      if(i)line(px,py,pz,X,Y,Z,thickness,color,alpha)
      px=X;py=Y;pz=Z
    }
  }
  const density=T.MathUtils.clamp(r.density??1,.1,2)*(low?.56:1)
  return {fog,gem,line,ring,variant,wx:0,wz:0,rand:i=>random[i&4095],
    hue:u=>spectrum[Math.floor(96*(u-Math.floor(u)))%96],
    count:n=>max(1,Math.round(n*density)),
    begin(t,wx,wz,gain=1,phase=t,edge=.06){
      time=t
      clock.value=phase*(r.turbulence??1)
      fade=gain*smooth(min(1,t/edge,(1-t)/edge))
      this.wx=wx;this.wz=wz
      for(const {mesh} of batches)mesh.count=0
    },
    end(){
      if(r.mini&&!clouds.mesh.count){
        const source=lines??solids.get(r.mini)
        if(source?.mesh.count)halo(source,Math.ceil(source.mesh.count/(low?48:120)))
      }
      transport(batches,time,this.wx,this.wz)
      for(const {mesh,buffers} of batches){
        mesh.visible=mesh.count>0
        if(!mesh.visible)continue
        for(const attr of buffers){
          attr.clearUpdateRanges()
          attr.addUpdateRange(0,mesh.count*attr.itemSize)
          attr.needsUpdate=true
        }
      }
    }
  }
}
