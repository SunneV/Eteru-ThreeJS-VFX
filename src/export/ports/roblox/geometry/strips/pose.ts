import {Vector3} from 'three'

const tangent=new Vector3(),width=new Vector3(),normal=new Vector3()
const valid=(w,k)=>w[k+3]&&Number.isFinite(w[k]+w[k+1]+w[k+2])

// Build the cross section in world space after evaluating the stroke.
// Front and back retain a bright spine when viewed along the original edge.
export function emitTubes(a,base,vertices,ends,positions,rgba,out,paint){
  const {world:w,colors:c}=a
  let start=0
  for(const end of ends){
    let area=false
    for(let i=start;i<end;i+=4){
      const k=base+vertices[i]*4,mid=k+4
      if(!valid(w,k)||!valid(w,mid)||!valid(w,k+8)){
        for(let j=0;j<4;j++)positions[(out+i+j)*3]=NaN
        continue
      }
      const prev=i>start?base+vertices[i-3]*4:mid
      const next=i+4<end?base+vertices[i+5]*4:mid
      const p=valid(w,prev)?prev:mid,q=valid(w,next)?next:mid
      tangent.set(w[q]-w[p],w[q+1]-w[p+1],w[q+2]-w[p+2])
      width.set(w[k+8]-w[k],w[k+9]-w[k+1],w[k+10]-w[k+2])
      normal.crossVectors(width,tangent)
      if(normal.lengthSq()>1e-20)area=true
      if(normal.lengthSq()<1e-16){
        if(Math.abs(width.y)>Math.abs(width.x))normal.set(0,width.z,-width.y)
        else normal.set(-width.z,0,width.x)
      }
      normal.setLength(width.length()*.22)
      const point=(out+i)*3
      for(let axis=0;axis<3;axis++){
        const depth=normal.getComponent(axis)
        positions[point+axis]=w[k+axis]
        positions[point+3+axis]=w[mid+axis]+depth
        positions[point+6+axis]=w[k+8+axis]
        positions[point+9+axis]=w[mid+axis]-depth
      }
      for(let j=0;j<4;j++){
        const v=j===2?k+8:j%2?mid:k
        const light=a.additive?Math.min(1,5*Math.max(c[v],c[v+1],c[v+2])):1
        paint(c,v,rgba,(out+i+j)*4,light)
      }
    }
    if(!area)rgba.fill(0,4*(out+start),4*(out+end))
    start=end
  }
}
