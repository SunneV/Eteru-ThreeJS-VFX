import {Vector3} from 'three'
import {emitPrimitives} from './primitives.js'

const byte=x=>Math.round(Math.max(0,Math.min(1,x))*255)
const srgb=x=>byte(x<.0031308?12.92*x:1.055*x**(1/2.4)-.055)
const dx=new Vector3(),dy=new Vector3(),point=new Vector3(),normal=new Vector3()

function spark(w,c,k,positions,rgba,out,vertices){
  // Turn a point sprite into a small closed solid at its authored centre.
  // Its long axis follows the original streak, not the Roblox camera.
  let sample=k+16
  for(let i=k;i<k+36;i+=4)if(c[i+3]>c[sample+3])sample=i
  point.fromArray(w,k+16)
  dx.fromArray(w,k+20).sub(point)
  dy.fromArray(w,k+28).sub(point)
  normal.crossVectors(dx,dy).normalize()
  const thin=Math.max(.001,Math.min(dx.length(),dy.length()))
  normal.multiplyScalar(thin)
  let i=out
  for(const [x,y,z,opacity] of vertices){
    positions[i*3]=point.x+x*dx.x+y*dy.x+z*normal.x
    positions[i*3+1]=point.y+x*dx.y+y*dy.y+z*normal.y
    positions[i*3+2]=point.z+x*dx.z+y*dy.z+z*normal.z
    paint(c,sample,rgba,i*4,opacity)
    i++
  }
}

function paint(c,j,rgba,k,opacity){
  rgba[k]=srgb(c[j])
  rgba[k+1]=srgb(c[j+1])
  rgba[k+2]=srgb(c[j+2])
  rgba[k+3]=byte(c[j+3]*opacity)
}

export function gather(plan,positions,rgba){
  rgba.fill(0)
  for(const {a,chosen,first,dots,vertices} of plan.layers){
    const {world:w,colors:c,n,active,offset}=a
    let out=first
    for(const i of chosen){
      if(i>=active){out+=vertices.length;continue}
      const base=4*(offset+i*n)
      if(a.primitives){
        emitPrimitives(a,base,vertices,positions,rgba,out,paint)
        out+=vertices.length
        continue
      }
      if(dots){
        if(w[base+19]&&Number.isFinite(w[base+16]))spark(w,c,base,positions,rgba,out,vertices)
        out+=vertices.length
        continue
      }
      let area=false
      const origin=out
      for(const v of vertices){
        const j=base+4*v
        if(w[j+3]&&Number.isFinite(w[j]+w[j+1]+w[j+2])){
          if(!area&&out>origin)area=w[j]!==positions[3*origin]||w[j+1]!==positions[3*origin+1]||w[j+2]!==positions[3*origin+2]
          positions[3*out]=w[j]
          positions[3*out+1]=w[j+1]
          positions[3*out+2]=w[j+2]
          // Roblox blends Neon against the background. Dark colours in an
          // additive shader should contribute little, rather than black ink.
          const light=a.additive?Math.min(1,5*Math.max(c[j],c[j+1],c[j+2])):1
          paint(c,j,rgba,4*out,light)
        }
        out++
      }
      // A shader can hide an expired instance by collapsing it to its
      // falling centre. Do not let that point grow the capture bounds.
      if(!area)rgba.fill(0,origin*4,out*4)
    }
  }
}
