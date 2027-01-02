import {lcg} from '../../core/rng.js'
import * as T from 'three'

// Interpolate the X rows once per lattice slice. Two adjacent slices are
// enough for any Z sample. Keep the original operation order and precision
// until each octave is accumulated in the Float32 volume.
function octave(next,d,amp,n,density,ridge){
  const samples=new Float32Array(d**3)
  for(let i=0;i<samples.length;i++)samples[i]=next()-.5
  const lo=new Uint8Array(n),hi=new Uint8Array(n),weight=new Float64Array(n)
  for(let i=0;i<n;i++){
    const x=i*d/n,l=Math.floor(x),a=x-l
    lo[i]=l;hi[i]=(l+1)%d;weight[i]=a*a*(3-2*a)
  }
  function slice(rows,z){
    for(let y=0;y<d;y++){
      const base=(z*d+y)*d
      for(let x=0;x<n;x++){
        const f=weight[x]
        rows[y*n+x]=samples[base+lo[x]]*(1-f)+samples[base+hi[x]]*f
      }
    }
  }
  let front=new Float64Array(d*n),back=new Float64Array(d*n),plane=0,j=0
  slice(front,0);slice(back,1)
  for(let z=0;z<n;z++){
    if(plane!==lo[z]){
      const tmp=front;front=back;back=tmp
      plane=lo[z]
      slice(back,hi[z])
    }
    const tz=weight[z]
    for(let y=0;y<n;y++){
      const a=lo[y]*n,b=hi[y]*n,ty=weight[y]
      for(let x=0;x<n;x++){
        const near=(1-ty)*front[a+x]+ty*front[b+x]
        const far=(1-ty)*back[a+x]+ty*back[b+x]
        const h=near*(1-tz)+far*tz
        density[j]+=h*amp
        ridge[j++]+=Math.abs(h)*amp
      }
    }
  }
}

// Tileable 3D fractal field. Two channels store signed billows and ridged
// turbulence. Only the CPU copy of the field survives a preset switch.
let volumeBytes
export function turbulenceTexture(){
  const n=96, count=n*n*n
  if(!volumeBytes){
    const next=lcg(4718593)
    const density=new Float32Array(count), ridge=new Float32Array(count)
    for(let d=4,amp=1.16;d<=64;d*=2,amp*=.57)octave(next,d,amp,n,density,ridge)
    const packed=volumeBytes=new Uint8Array(count*2)
    for(let j=0;j<count;j++){
      packed[j*2]=Math.max(0,Math.min(255,128+density[j]*220))
      packed[j*2+1]=Math.min(255,ridge[j]*380)
    }
  }
  const f=new T.Data3DTexture(volumeBytes,n,n,n)
  f.format=T.RGFormat;f.minFilter=f.magFilter=T.LinearFilter
  f.wrapS=f.wrapT=f.wrapR=T.RepeatWrapping
  f.unpackAlignment=1;f.needsUpdate=true
  return f
}
