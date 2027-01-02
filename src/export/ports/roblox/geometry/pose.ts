import {Vector3} from 'three'
import {emitFlares} from './strips/flares.js'
import {emitLinks} from './strips/links.js'
import {emitTubes} from './strips/pose.js'
import {emitPrimitives} from './primitives.js'

const byte=x=>Math.round(Math.max(0,Math.min(1,x))*255)
const srgb=x=>byte(x<.0031308?12.92*x:1.055*x**(1/2.4)-.055)
const dx=new Vector3(),dy=new Vector3(),point=new Vector3(),normal=new Vector3(),tail=new Vector3()

function spark(w,c,k,positions,rgba,out,vertices,mode,streak){
  // Turn a point sprite into a small closed solid at its authored centre.
  // Its long axis follows the original streak, not the Roblox camera.
  let sample=k+16,best=mode?0:c[sample+3]
  for(let i=k;i<k+36;i+=4){
    const value=mode?Math.max(c[i],c[i+1],c[i+2])*c[i+3]:c[i+3]
    if(w[i+3]&&value>best&&Number.isFinite(value)){sample=i;best=value}
  }
  point.fromArray(w,k+16)
  dx.fromArray(w,k+(streak?.width??20)).sub(point)
  dy.fromArray(w,k+(streak?.head??28)).sub(point)
  if(streak)tail.fromArray(w,k+streak.tail).sub(point).multiplyScalar(-.79)
  const glyph=mode==='max'
  let exposure=1
  if(mode){
    const x=dx.length(),y=dy.length(),radius=Math.min(x,y)
    if(radius<=1e-6)return
    if(glyph)point.fromArray(w,sample)
    dx.multiplyScalar(glyph?1.68*radius/x:.93)
    dy.multiplyScalar(glyph?1.65*radius/y:1.1*Math.min(1,1.35*x/y))
    exposure=(glyph?1.45:1.09)/Math.max(1,c[sample],c[sample+1],c[sample+2])
  }
  normal.crossVectors(dx,dy).normalize()
  const thin=Math.max(.001,Math.min(dx.length(),dy.length()))
  normal.multiplyScalar(thin)
  let i=out
  for(const [x,y,z,opacity] of vertices){
    const axis=streak&&y<0?tail:dy
    positions[i*3]=point.x+x*dx.x+y*axis.x+z*normal.x
    positions[i*3+1]=point.y+x*dx.y+y*axis.y+z*normal.y
    positions[i*3+2]=point.z+x*dx.z+y*axis.z+z*normal.z
    if(mode){
      const offset=i*4
      for(let j=0;j<3;j++)rgba[offset+j]=srgb(c[sample+j]*exposure)
      rgba[offset+3]=byte((glyph?Math.sqrt(c[sample+3]):c[sample+3])*opacity)
    }else paint(c,sample,rgba,i*4,opacity)
    i++
  }
}

function alloy(low,high,glint,alpha,rgba,k){
  for(let i=0;i<3;i++){
    const channel=i===0?'r':i===1?'g':'b'
    rgba[k+i]=srgb(.78*low[channel]+high[channel]*glint+.32*glint*glint)
  }
  rgba[k+3]=byte(alpha)
}

function paint(c,j,rgba,k,opacity){
  rgba[k]=srgb(c[j])
  rgba[k+1]=srgb(c[j+1])
  rgba[k+2]=srgb(c[j+2])
  rgba[k+3]=byte(c[j+3]*opacity)
}

export function gather(plan,positions,rgba){
  rgba.fill(0)
  plan.assign?.()
  for(const {a,chosen,first,dots,vertices,ends,links,flares} of plan.layers){
    const {world:w,colors:c,n,active,offset}=a
    let out=first
    for(const i of chosen){
      if(i>=active){out+=vertices.length;continue}
      const base=4*(offset+i*n)
      if(links){
        emitLinks(a,i,base,links,positions,rgba,out,alloy)
        out+=vertices.length
        continue
      }
      if(ends){
        emitTubes(a,base,vertices,ends,positions,rgba,out,paint)
        if(flares)emitFlares(a,base,flares,positions,rgba,out,alloy)
        out+=vertices.length
        continue
      }
      if(a.primitives){
        emitPrimitives(a,base,vertices,positions,rgba,out,paint)
        out+=vertices.length
        continue
      }
      if(dots){
        if(w[base+19]&&Number.isFinite(w[base+16]))spark(w,c,base,positions,rgba,out,vertices,a.mode,a.streak)
        out+=vertices.length
        continue
      }
      let area=false,reference=-1
      const origin=out
      for(const v of vertices){
        const j=base+4*v
        if(w[j+3]&&Number.isFinite(w[j]+w[j+1]+w[j+2])){
          if(reference<0)reference=3*out
          else if(!area)area=w[j]!==positions[reference]||w[j+1]!==positions[reference+1]||w[j+2]!==positions[reference+2]
          positions[3*out]=w[j]
          positions[3*out+1]=w[j+1]
          positions[3*out+2]=w[j+2]
          // Roblox blends Neon against the background. Dark colours in an
          // additive shader should contribute little, rather than black ink.
          const light=a.additive?Math.min(1,5*Math.max(c[j],c[j+1],c[j+2])):1
          paint(c,j,rgba,4*out,light)
        }else positions[3*out]=NaN // A hidden vertex has no valid position from this pose.
        out++
      }
      // A shader can hide an expired instance by collapsing it to its
      // falling centre. Do not let that point grow the capture bounds.
      if(!area)rgba.fill(0,origin*4,out*4)
    }
  }
}
