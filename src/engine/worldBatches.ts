import * as THREE from 'three'

function grow(buffer,length){
  const next=new Float32Array(length)
  if(buffer)next.set(buffer)
  return next
}

// Each batch has one material and one draw call. Use growable typed arrays
// while building the island, then upload an exact-size view of each stream.
class Batch {
  declare mode:string
  declare group:THREE.Object3D
  declare extent:number
  declare rand:(lo?:number,hi?:number)=>number
  count=0
  capacity=0
  lowerShade=new THREE.Color()
  upperShade=new THREE.Color()
  positions:Float32Array=null
  colors:Float32Array=null
  uv:Float32Array=null
  treeX=0
  treeZ=0
  constructor(group,extent,rand,mode) {
    this.mode=mode
    this.group=group
    this.extent=extent
    this.rand=rand
  }
  add(v,color) {
    if(this.count===this.capacity){
      this.capacity=this.capacity?this.capacity*2:512
      this.positions=grow(this.positions,this.capacity*3)
      this.colors=grow(this.colors,this.capacity*3)
      if(this.mode)this.uv=grow(this.uv,this.capacity*2)
    }
    const i=this.count++,k=i*3
    this.positions[k]=v[0]
    this.positions[k+1]=v[1]
    this.positions[k+2]=v[2]
    this.colors[k]=color.r
    this.colors[k+1]=color.g
    this.colors[k+2]=color.b
    if(!this.mode)return
    const j=i*2
    if(this.mode==='land'){
      this.uv[j]=.5+.5*v[0]/this.extent
      this.uv[j+1]=.5-.5*v[2]/this.extent
    }else if(this.mode==='sway'){
      this.uv[j]=v[3]||0
    }else if(this.mode==='water'){
      this.uv[j]=v[3]
      this.uv[j+1]=v[4]
    }else if(this.mode==='grove'){
      this.uv[j]=this.treeX||0
      this.uv[j+1]=this.treeZ||0
    }
  }
  tri(a,b,c,ca,cb=ca,cc=ca) { this.add(a,ca);this.add(b,cb);this.add(c,cc) }
  quad(a,b,c,d,ca,cb=ca,cc=ca,cd=ca) {
    this.tri(a,b,d,ca,cb,cd); this.tri(b,c,d,cb,cc,cd)
  }
  band(lower,upper,bottom,top=bottom,jitter=.06) {
    for(let i=0;i<lower.length;i++) {
      const j=(i+1)%lower.length, k=this.rand(1-jitter,1+jitter)
      const a=this.lowerShade.copy(bottom).multiplyScalar(k)
      const b=this.upperShade.copy(top).multiplyScalar(k)
      this.quad(lower[i],lower[j],upper[j],upper[i],a,a,b,b)
    }
  }
  cap(edge,o,col,tip=col) {
    for(let i=0;i<edge.length;i++) this.tri(o,edge[i],edge[(i+1)%edge.length],tip,col,col)
  }
  bake(material,casts=false,receives=false) {
    const g=new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.positions.subarray(0,this.count*3),3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.colors.subarray(0,this.count*3),3))
    if(this.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv.subarray(0,this.count*2),2))
    if(!material.isMeshBasicMaterial) {
      g.computeVertexNormals()
      if(this.mode==='sway') {
        const n=g.attributes.normal
        for(let i=0;i<n.count;i++) n.setXYZ(i,0,1,0)
      }
    }
    material.vertexColors=true
    const m = new THREE.Mesh(g,material)
    m.castShadow=casts
    m.receiveShadow=receives
    this.group.add(m)
    this.positions=this.colors=this.uv=null
    return m
  }
}

export function worldBatches(group,extent,rand){
  const batch=(mode?)=>new Batch(group,extent,rand,mode)
  const opaque=batch('grove'), land=batch('land'), herb=batch('sway')
  const islands=batch(), mountain=batch(), lit=batch(), water=batch('water')
  return {opaque,land,herb,islands,mountain,lit,water}
}
