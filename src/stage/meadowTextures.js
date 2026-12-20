import * as T from 'three'
import {lcg} from '../core/rng.js'
import {smooth} from './stageProgress.js'

// Each octave has fixed horizontal samples and a period. Reuse them across
// rows and keep double precision until the final clamped RGBA write.
function cloudOctave(width,frequency,amplitude,values){
  const period=18*frequency
  const left=new Uint16Array(width),right=new Uint16Array(width),fraction=new Float64Array(width)
  for(let x=0;x<width;x++){
    const u=x/width*period,i=Math.floor(u)
    left[x]=i%period
    right[x]=(i+1)%period
    fraction[x]=smooth(u-i)
  }
  return (row,total)=>{
    const y=row*frequency,j=Math.floor(y),fy=smooth(y-j)
    const low=j*491,high=(j+1)*491
    for(let x=0;x<width;x++){
      const l=left[x],r=right[x],fx=fraction[x]
      const a=values[(l+low)&65535]*(1-fx)+values[(r+low)&65535]*fx
      const b=values[(l+high)&65535]*(1-fx)+values[(r+high)&65535]*fx
      total[x]+=amplitude*(a+(b-a)*fy)
    }
  }
}

// A periodic sky texture keeps the cloud silhouettes continuous through camera turns.
export function makeCloudPanoramaTexture(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  const w=canvas.width=1536,h=canvas.height=256
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  const image=ctx.createImageData(w,h),pixels=image.data
  const rng=lcg(7741),values=Float32Array.from({length:65536},()=>rng())
  const octaves=[],total=new Float64Array(w),sunX=new Float64Array(w)
  for(let x=0;x<w;x++)sunX[x]=(x/w-.517)**2*310
  let amplitude=.52
  for(let f=1;f<=32;f*=2){
    octaves.push(cloudOctave(w,f,amplitude,values))
    amplitude*=.52
  }
  for(let y=0;y<h;y++){
    const v=y/h,row=3.7/(1.18-v),sunY=(v-.78)**2*13
    const alpha=255*smooth(v*7)*smooth((1-v)*10)
    total.fill(0)
    for(const addOctave of octaves)addOctave(row,total)
    for(let x=0;x<w;x++){
      const sun=Math.exp(-(sunX[x]+sunY))
      const cover=smooth((total[x]-.3)*3.9)
      const light=(1-cover)*(0.4+sun*0.68)
      const rim=4*cover*(1-cover)*(0.3+sun*0.7)
      const n=(x+y*w)*4
      pixels[n]=66+v*63+light*94+rim*92+sun*51
      pixels[n+1]=78+v*48+light*65+rim*57+sun*20
      pixels[n+2]=113+v*43+light*39+rim*23-sun*23
      pixels[n+3]=alpha*(0.33+cover*0.64)
    }
  }
  ctx.putImageData(image,0,0)
  const tex=new T.CanvasTexture(canvas)
  tex.wrapS=T.RepeatWrapping
  tex.colorSpace=T.SRGBColorSpace
  tex.needsUpdate=true
  return tex
}

// Textured meadow / grey-ash ground detail map (eliminates flat plastic floor)
export function makeGroundDetailTexture(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  ctx.fillStyle='#b8bcc0'
  ctx.fillRect(0,0,512,512)
  const rng=lcg(5123)
  for(let i=0;i<2600;i++){
    const x=rng()*512,y=rng()*512,r=2+rng()*14
    const v=Math.round(138+rng()*88)
    ctx.fillStyle=`rgba(${v},${v+2},${v-2},0.22)`
    ctx.beginPath()
    ctx.ellipse(x,y,r,r*(0.45+rng()*0.5),rng()*3.14,0,Math.PI*2)
    ctx.fill()
  }
  for(let i=0;i<1400;i++){
    const x=rng()*512,y=rng()*512
    const v=Math.round(105+rng()*115)
    ctx.strokeStyle=`rgba(${v},${v+4},${v-4},0.26)`
    ctx.lineWidth=1+rng()*1.5
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+(rng()-0.5)*10,y-3-rng()*8)
    ctx.stroke()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(26,26)
  tex.needsUpdate=true
  return tex
}

// Weathered Roman stone masonry & olive moss texture for the aqueduct
export function makeStoneMasonryTexture(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  ctx.fillStyle='#5e5656'
  ctx.fillRect(0,0,256,256)
  const rng=lcg(3318)
  const rows=8
  const rowH=256/rows
  for(let r=0;r<rows;r++){
    const cols=4+(r%2)
    const off=(r%2)*28
    for(let c=-1;c<=cols;c++){
      const w=256/cols
      const x=c*w+off,y=r*rowH
      const shade=147+Math.round(rng()*45)
      ctx.fillStyle=`rgb(${shade+6},${shade+1},${shade-5})`
      ctx.fillRect(x+1.5,y+1.5,w-3,rowH-3)
    }
  }
  // Weathering & mossy patches
  for(let i=0;i<180;i++){
    const x=rng()*256,y=rng()*256,rad=4+rng()*18
    const moss=rng()<0.38
    ctx.fillStyle=moss?'rgba(78,96,58,0.28)':'rgba(64,58,56,0.18)'
    ctx.beginPath()
    ctx.arc(x,y,rad,0,Math.PI*2)
    ctx.fill()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.repeat.set(2,3)
  tex.colorSpace=T.SRGBColorSpace
  tex.needsUpdate=true
  return tex
}

export function makeScorchTexture(){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  ctx.clearRect(0,0,256,256)
  const g=ctx.createRadialGradient(128,128,10,128,128,124)
  g.addColorStop(0,'rgba(26,20,22,0.92)')
  g.addColorStop(0.55,'rgba(32,27,30,0.78)')
  g.addColorStop(0.85,'rgba(36,33,36,0.38)')
  g.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=g
  ctx.fillRect(0,0,256,256)
  const tex=new T.CanvasTexture(canvas)
  tex.needsUpdate=true
  return tex
}
