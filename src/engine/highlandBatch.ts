import * as T from 'three'

function grow(source){
  const next=new source.constructor(source.length*2)
  next.set(source)
  return next
}

// Indexed triangles use one UV pair per position. Estimate capacity for
// each seeded feature and grow on demand when a preset exceeds it.
export class HighlandBatch<Output=T.Mesh> {
  declare positions:Float32Array
  declare uv:Float32Array
  declare indices:Uint32Array
  declare addMesh:(name:string,geometry:T.BufferGeometry,material:T.Material)=>Output
  count=0
  indexCount=0
  constructor(addMesh:HighlandBatch<Output>['addMesh'],capacity:number){
    this.addMesh=addMesh
    this.positions=new Float32Array(capacity*3)
    this.uv=new Float32Array(capacity*2)
    this.indices=new Uint32Array(capacity*6)
  }
  vertex(x,y,z,u=0,v=0){
    const i=this.count++
    if(i*3===this.positions.length){
      this.positions=grow(this.positions)
      this.uv=grow(this.uv)
    }
    this.positions[i*3]=x
    this.positions[i*3+1]=y
    this.positions[i*3+2]=z
    this.uv[i*2]=u
    this.uv[i*2+1]=v
    return i
  }
  triangle(a,b,c){
    if(this.indexCount===this.indices.length)this.indices=grow(this.indices)
    this.indices[this.indexCount++]=a
    this.indices[this.indexCount++]=b
    this.indices[this.indexCount++]=c
  }
  quad(a,b,c,d){
    this.triangle(a,b,d)
    this.triangle(b,c,d)
  }
  bake(name,mat,norm=true){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(this.positions.subarray(0,this.count*3),3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(this.uv.subarray(0,this.count*2),2))
    const Index=this.count>65535?T.Uint32BufferAttribute:T.Uint16BufferAttribute
    geometry.setIndex(new Index(this.indices.subarray(0,this.indexCount),1))
    if(norm)geometry.computeVertexNormals()
    this.positions=this.indices=this.uv=null
    return this.addMesh(name,geometry,mat)
  }
}
