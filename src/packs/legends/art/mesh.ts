import * as T from 'three'

// Tick-local scratch. Poses are evaluated synchronously and never retain vectors:
// the two geometries own all coordinates once the tick returns.
const vectors=[]
let cursor=0
export function rewind(){cursor=0}
export function point(x=0,y=0,z=0){
  if(cursor===vectors.length)vectors.push(new T.Vector3())
  return vectors[cursor++].set(x,y,z)
}
export const TAU=Math.PI*2
export const copy=a=>point().copy(a)
export const shift=(p,d,k=1)=>copy(p).addScaledVector(d,k)
export const up=(p,h)=>point(p.x,p.y+h,p.z)
export const mix=(a,b,t)=>copy(a).lerp(b,t)
export const radial=(a,r=1,h=0)=>point(r*Math.cos(a),h,r*Math.sin(a))
export const ease=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
export const arc=u=>Math.max(0,Math.sin(Math.PI*u))
export const Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1)
// Tangents at 45 degrees preserve the unit circle of the flare shader.
const tangent=Math.SQRT2-1
const octagon=[[1,tangent],[tangent,1],[-tangent,1],[-1,tangent],
  [-1,-tangent],[-tangent,-1],[tangent,-1],[1,-tangent]]
const diagonal=Math.hypot(1,tangent)
const reach=(surface,w)=>surface<.5?w:w*(w>.2?diagonal:Math.SQRT2)

// Cross-sections use the same fixed side counts at every point of a tube.
const circles=new Map()
function crossSection(sides){
  let samples=circles.get(sides)
  if(!samples){
    samples=new Float64Array((sides+1)*2)
    for(let i=0;i<=sides;i++){
      const angle=TAU*i/sides
      samples[2*i]=Math.cos(angle)
      samples[2*i+1]=Math.sin(angle)
    }
    circles.set(sides,samples)
  }
  return samples
}

// Long, narrow ridges can pass Three's sphere test outside the frame.
// Test the local box against all six planes before issuing the draw.
const planes=new T.Frustum(),clip=new T.Matrix4()
type CulledMesh=T.Mesh & {skippedCount?:number}
function checkBounds(this:CulledMesh,renderer,scene,camera,geometry){
  if(!this.frustumCulled)return
  clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.matrixWorld)
  planes.setFromProjectionMatrix(clip,camera.coordinateSystem,camera.reversedDepth)
  if(!planes.intersectsBox(geometry.boundingBox)){
    this.skippedCount=geometry.drawRange.count
    geometry.drawRange.count=0
  }
}
function restoreRange(this:CulledMesh){
  if(this.skippedCount){
    this.geometry.drawRange.count=this.skippedCount
    this.skippedCount=0
  }
}

// The ink attribute stores palette position, radiance, surface and extrusion width.
// Fixed-size streaming buffers let a complete cast reuse two GPU allocations.
export class Batch {
  declare limit:number
  declare detail:number
  declare sides:number
  declare vertices:number
  declare count:number
  declare geometry:T.BufferGeometry
  declare position:T.BufferAttribute
  declare normal:T.BufferAttribute
  declare uv:T.BufferAttribute
  declare ink:T.BufferAttribute
  declare index:T.BufferAttribute
  declare streams:(T.BufferAttribute|T.InterleavedBufferAttribute)[]
  declare mesh:T.Mesh
  constructor(parent:T.Object3D,material:T.Material,limit:number,detail:number,name:string){
    this.limit=limit
    this.detail=detail
    this.sides=detail<.65?6:10
    const geometry=this.geometry=new T.BufferGeometry()
    const stream=(size:number,items=limit,Type:Float32ArrayConstructor|Uint16ArrayConstructor=Float32Array)=>
      new T.BufferAttribute(new Type(items*size),size).setUsage(T.DynamicDrawUsage)
    this.position=stream(3)
    this.normal=stream(3)
    this.uv=stream(2)
    this.ink=stream(4)
    this.index=stream(1,limit*6,Uint16Array)
    geometry.setAttribute('position',this.position)
    geometry.setAttribute('normal',this.normal)
    geometry.setAttribute('uv',this.uv)
    geometry.setAttribute('ink',this.ink)
    geometry.setIndex(this.index)
    this.streams=Object.values(geometry.attributes)
    geometry.boundingBox=new T.Box3()
    geometry.boundingSphere=new T.Sphere()
    this.mesh=new T.Mesh(geometry,material)
    this.mesh.onBeforeRender=checkBounds
    this.mesh.onAfterRender=restoreRange
    this.mesh.name=name
    this.mesh.renderOrder=material.transparent?12:0
    parent.add(this.mesh)
    this.begin()
    this.end()
  }
  begin(){
    this.vertices=this.count=0
    this.geometry.boundingBox.makeEmpty()
  }
  end(){
    const {geometry,vertices,count}=this
    if(vertices>this.limit||count>this.index.count)throw Error('Legend geometry limit exceeded: '+this.mesh.name)
    this.mesh.visible=count>0
    geometry.setDrawRange(0,count)
    if(!count){
      geometry.boundingSphere.set(this.mesh.position,0)
      geometry.boundingBox.set(this.mesh.position,this.mesh.position)
      return
    }
    // The box diagonal can be much larger than an arc or a thread cage.
    // Exclude the inactive suffix of the reused buffers from both tests.
    const sphere=geometry.boundingSphere
    const center=geometry.boundingBox.getCenter(sphere.center)
    const points=this.position.array,ink=this.ink.array
    let radius=0,maxSquared=0
    for(let i=0;i<vertices;i++){
      const x=points[i*3]-center.x,y=points[i*3+1]-center.y,z=points[i*3+2]-center.z
      const halfWidth=reach(ink[i*4+2],ink[i*4+3])
      const squared=x*x+y*y+z*z
      if(halfWidth===0)maxSquared=Math.max(maxSquared,squared)
      else radius=Math.max(radius,Math.sqrt(squared)+halfWidth)
    }
    sphere.radius=Math.max(radius,Math.sqrt(maxSquared))
    for(const a of this.streams)this.upload(a,vertices*a.itemSize)
    this.upload(this.index,count)
  }
  upload(attribute,length){
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(0,length)
    attribute.needsUpdate=true
  }
  vertex(p,n,u,v,tone,gain,surface,width=0){
    const i=this.vertices++
    this.position.setXYZ(i,p.x,p.y,p.z)
    this.normal.setXYZ(i,n.x,n.y,n.z)
    this.uv.setXY(i,u,v)
    this.ink.setXYZW(i,tone,gain,surface,width)
    const {min,max}=this.geometry.boundingBox
    const d=reach(surface,width)
    min.set(Math.min(min.x,p.x-d),Math.min(min.y,p.y-d),Math.min(min.z,p.z-d))
    max.set(Math.max(max.x,p.x+d),Math.max(max.y,p.y+d),Math.max(max.z,p.z+d))
  }
  triangle(i,j,k){
    this.index.setXYZ(this.count,i,j,k)
    this.count+=3
  }
  quad(i,step){
    this.triangle(i,i+1,i+step)
    this.triangle(i+step,i+1,i+step+1)
  }
  facet(a,b,c,tone,gain,kind=0){
    const n=copy(b).sub(a).cross(copy(c).sub(a)).normalize()
    const i=this.vertices
    this.vertex(a,n,a.x+.43*a.y,a.z+.91*a.y,tone,gain,kind)
    this.vertex(b,n,b.x+.43*b.y,b.z+.91*b.y,tone,gain,kind)
    this.vertex(c,n,c.x+.43*c.y,c.z+.91*c.y,tone,gain,kind)
    this.triangle(i,i+1,i+2)
  }
  grid(rows,cols,kind,sample){
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const u=i/rows,v=j/cols
      const {p,n,tone,gain}=sample(u,v)
      if(i<rows&&j<cols)this.quad(this.vertices,cols+1)
      this.vertex(p,n,u,v,tone,gain,kind)
    }
  }
  bulb(at,radius,tone,gain,kind=1){
    if(radius<.001)return
    this.grid(this.sides-3,this.sides+2,kind,(u,v)=>{
      const n=radial(TAU*v,arc(u),Math.cos(Math.PI*u))
      return {p:shift(at,n,radius),n,tone,gain}
    })
  }
  // Sample the trajectory once per longitudinal ring. The normal is the
  // gradient of the elliptical cross-section in a moving local frame.
  tube(resolution,kind,axis,sample,sides=this.sides){
    const rows=Math.max(4,Math.round(resolution*this.detail))
    const circle=crossSection(sides)
    let now=sample(0),last=now
    const p=point(),n=point()
    for(let i=0;i<=rows;i++){
      const next=i===rows?now:sample((i+1)/rows)
      const dir=copy(next.p).sub(last.p).normalize()
      const side=point().crossVectors(dir,axis)
      if(side.lengthSq()<1e-8)side.set(1,0,0)
      side.normalize()
      const above=point().crossVectors(side,dir)
      if(now.roll){
        side.applyAxisAngle(dir,-now.roll)
        above.crossVectors(side,dir)
      }
      const {p:center,w,h=w,tone,gain}=now
      for(let j=0;j<=sides;j++){
        const x=circle[2*j],y=circle[2*j+1]
        p.copy(center).addScaledVector(side,x*w).addScaledVector(above,y*h)
        n.copy(side).multiplyScalar(x*h).addScaledVector(above,y*w).normalize()
        if(i<rows&&j<sides)this.quad(this.vertices,sides+1)
        this.vertex(p,n,i/rows,j/sides,tone,gain,kind)
      }
      last=now;now=next
    }
  }
  ribbon(resolution,sample){
    const steps=Math.max(2,Math.round(resolution*this.detail))
    let now=sample(0),last=now
    const tangent=point()
    for(let i=0;i<=steps;i++){
      const next=i===steps?now:sample((i+1)/steps)
      tangent.subVectors(next.p,last.p).normalize()
      if(i<steps)this.quad(this.vertices,2)
      const {p,w,tone,gain}=now
      this.vertex(p,tangent,i/steps,-1,tone,gain,0,w)
      this.vertex(p,tangent,i/steps,1,tone,gain,0,w)
      last=now;now=next
    }
  }
  streak(a,b,w,tone,gain){
    if(w<.001||gain<.001)return
    this.ribbon(2,u=>({p:mix(a,b,u),w:w*arc(u),tone,gain}))
  }
  ring(at,r,w,tone,gain){
    if(w<.001||gain<.001)return
    this.ribbon(68,u=>({p:shift(at,radial(TAU*u),r),w,tone,gain}))
  }
  flare(at,r,tone,gain,style=1){
    if(r<.001||gain<.001)return
    r=Math.fround(r)
    if(r>.2){
      const base=this.vertices
      for(const [x,y] of octagon)this.vertex(at,Y,x,y,tone,gain,style,r)
      for(let j=1;j<=6;j++)this.triangle(base,base+j,base+j+1)
      return
    }
    this.quad(this.vertices,2)
    for(let i=0;i<4;i++)this.vertex(at,Y,i%2*2-1,i<2?-1:1,tone,gain,style,r)
  }
}
