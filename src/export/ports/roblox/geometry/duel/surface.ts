export const tau=2*Math.PI
export const clamp=x=>Math.max(0,Math.min(1,x))
export function smooth(a,b,x){
  const u=clamp((x-a)/(b-a))
  return u*u*(3-2*u)
}
export const mix=(a,b,t)=>a+(b-a)*t
export const tint=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
export const rgb=({r,g,b})=>[r,g,b]
export const plus=(p,d,s=1)=>[p[0]+s*d[0],p[1]+s*d[1],p[2]+s*d[2]]
export const vec=v=>[v.x,v.y,v.z]
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export function unit(v){
  const d=Math.hypot(...v)
  return d<1e-8?[0,0,1]:v.map(x=>x/d)
}

// Mirror the wrapped trilinear sample of the source's procedural 3D texture.
export function grit(tile){
  const {data,width:n}=tile.image
  const m=n-1
  const at=(x,y,z,j)=>data[4*(((z&m)*n+(y&m))*n+(x&m))+j]
  return (X,Y,Z,j=0)=>{
    const x=Math.floor(X),y=Math.floor(Y),z=Math.floor(Z)
    const u=smooth(0,1,X-x),v=smooth(0,1,Y-y),w=smooth(0,1,Z-z)
    const plane=k=>mix(mix(at(x,y,k,j),at(x+1,y,k,j),u),mix(at(x,y+1,k,j),at(x+1,y+1,k,j),u),v)
    return mix(plane(z),plane(z+1),w)/255
  }
}

// The builder is used once per tier. Only the coordinate and colour
// buffers are touched during animation. Never replace the artist's geometry.
export class Surface{
  declare faces:number[]|null
  declare count:number
  declare ranges:Record<string,number>
  declare matrix:ArrayLike<number>|null
  declare envelope:number
  declare n:number
  declare indices:Uint32Array
  declare world:Float32Array
  declare colors:Float32Array
  constructor(){
    this.faces=[]
    this.count=0
    this.ranges={}
    this.matrix=null
  }
  begin(matrix:ArrayLike<number>|null,envelope:number){
    this.count=0
    this.matrix=matrix
    this.envelope=envelope
  }
  mark(name:string){
    if(this.faces)this.ranges[name]=this.count
  }
  finish(){
    this.n=this.count
    this.indices=Uint32Array.from(this.faces)
    this.faces=null
    this.world=new Float32Array(4*this.n)
    this.colors=new Float32Array(4*this.n)
    return this
  }
  put(x:number,y:number,z:number,color:ArrayLike<number>,light=1,opacity=1){
    const j=4*this.count++
    if(this.faces)return
    const w=this.world,c=this.colors,m=this.matrix
    w[j]=m?m[0]*x+m[4]*y+m[8]*z+m[12]:x
    w[j+1]=m?m[1]*x+m[5]*y+m[9]*z+m[13]:y
    w[j+2]=m?m[2]*x+m[6]*y+m[10]*z+m[14]:z
    w[j+3]=1
    c[j]=color[0]*light
    c[j+1]=color[1]*light
    c[j+2]=color[2]*light
    c[j+3]=clamp(opacity*this.envelope)
  }
  band(rows,cols,wrap=true){
    if(!this.faces)return
    for(let j=0;j<rows-1;j++)for(let i=0;i<cols-Number(!wrap);i++){
      const a=this.count+j*cols+i,b=this.count+j*cols+(i+1)%cols
      this.faces.push(a,b,a+cols,b,b+cols,a+cols)
    }
  }
  fan(centre,first,count,flip=false){
    if(!this.faces)return
    for(let i=0;i<count;i++){
      const a=first+i,b=first+(i+1)%count
      this.faces.push(centre,flip?b:a,flip?a:b)
    }
  }
  jewel(){
    const at=this.count
    this.fan(at,at+1,4)
    this.fan(at+5,at+1,4,true)
  }
}
