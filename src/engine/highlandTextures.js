import * as T from 'three'

const {sin,PI,max,min,floor,sqrt,abs,pow}=Math
export const sat=x=>min(1,max(0,x)), mix=(a,b,k)=>a+(b-a)*k
const smooth=x=>x*x*(3-2*x)
export const ease=(a,b,t)=>smooth(sat((t-a)/(b-a)))

const tex=(pixels,w,h=w)=>{
  const map=new T.DataTexture(pixels,w,h,T.RGBAFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  map.anisotropy=4;map.needsUpdate=true
  return map
}

// Each octave is periodic and sampled at the same 512 coordinates on both
// axes. Cache its interpolation weights and interpolate an entire scanline.
const size=512
function octave(period){
  const first=new Uint16Array(size),second=new Uint16Array(size)
  const fraction=new Float64Array(size),row=new Float64Array(size)
  for(let i=0;i<size;i++){
    const u=i/size*period
    first[i]=floor(u)
    second[i]=(first[i]+1)&(period-1)
    fraction[i]=smooth(u-first[i])
  }
  function sample(lattice,y){
    const base=first[y]<<8,next=second[y]<<8,fy=fraction[y]
    for(let x=0;x<size;x++){
      const left=first[x],right=second[x],fx=fraction[x]
      row[x]=mix(mix(lattice[base+left],lattice[base+right],fx),
        mix(lattice[next+left],lattice[next+right],fx),fy)
    }
  }
  return {sample,row}
}

// The warp reaches at most 12 + 2.7 + .3 + .07 cells on either axis.
// Store each cell and a one-cell margin, in original row-major order.
function faultGrid(lattice){
  const span=18
  const x=new Float64Array(span*span),y=new Float64Array(span*span),pigment=new Float32Array(span*span)
  for(let i=-1;i<span-1;i++)for(let j=-1;j<span-1;j++){
    const index=((j+12)%12)+((i+12)%12)*256
    const k=j+1+(i+1)*span
    x[k]=j+.1+.8*lattice[index]
    y[k]=i+.1+.8*lattice[index+27]
    pigment[k]=lattice[index+59]
  }
  return {span,x,y,pigment}
}

// Pack separate weather, crag, fine grit and stone-height channels. Broken
// Voronoi fault lines are domain-warped, then layered with sharp grains.
function minerals(rnd,lattice){
  const tile=new Uint8ClampedArray(size*size*4)
  const octaves=[4,8,16,32,64,128,256].map(octave)
  const [a0,a1,a2,a3,a4,a5,a6]=octaves.map(o=>o.row)
  const cells=faultGrid(lattice)
  for(let y=0;y<size;y++){
    const v=y/size
    for(const layer of octaves)layer.sample(lattice,y)
    for(let x=0;x<size;x++){
      const f0=a0[x],f1=a1[x],f2=a2[x],f3=a3[x],f4=a4[x],f5=a5[x],f6=a6[x],f7=rnd()
      const base=.41*f0+.24*f1+.16*f2+.094*f3+.054*f4+.027*f5+.015*f6
      const px=x/size*12+base*2.7+.3*f4+.07*f6
      const py=v*12+1.6*f1+.6*f2+.18*f5+.08*f6
      const start=floor(px)+floor(py)*cells.span
      let d1=9,d2=9,pig=0
      for(let i=0;i<3;i++){
        const offset=start+i*cells.span
        for(let j=offset;j<offset+3;j++){
          const dx=cells.x[j]-px,dy=cells.y[j]-py
          const dist=dx*dx+dy*dy
          if(dist<d1){d2=d1;d1=dist;pig=cells.pigment[j]}
          else if(dist<d2)d2=dist
        }
      }
      const fault=sqrt(d2)-sqrt(d1)
      const g=.22*f4+.3*f5+.3*f6+.18*f7
      const k=4*(x+y*size)
      tile[k]=255*base
      tile[k+1]=255*(.62*f2+.26*f3+.12*f4)
      tile[k+2]=255*g
      tile[k+3]=255*(.27*pig+.3*g+.14*f3+.13*ease(.02,.17,fault)+.16*ease(.016,.052,fault))
    }
  }
  return tex(new Uint8Array(tile.buffer),size)
}

export function highlandNoise(rnd){
  const lattice = Float32Array.from({length:256*256},rnd)
  function n(x,y,w=256){
    const i=floor(x),j=floor(y),a=smooth(x-i),b=smooth(y-j), mask=w-1
    const l=i&mask,r=(i+1)&mask,t=(j&mask)<<8,d=((j+1)&mask)<<8
    return mix(mix(lattice[t+l],lattice[t+r],a),mix(lattice[d+l],lattice[d+r],a),b)
  }
  function fb(x,y){
    return .515*n(x,y)+.26*n(x*1.94-y*.68,x*.68+y*1.94)+.135*n(4.1*x,4.1*y)+.06*n(x*8.6,y*8.6)+.03*n(x*18,y*18)
  }
  return {n,fb,mineral:minerals(rnd,lattice)}
}

const needleDrops=Float64Array.from({length:24},(_,i)=>{
  const fraction=i/24
  return .15*fraction+.12*sin(PI*fraction)
})
// Pine silhouettes drawn into a small four-species atlas once. Distant
// trees use facing cards. Cool ground haze breaks up the forest edge.
export function pineAtlas(rnd,rand){
  const A=512,pines=new Uint8Array(A*A)
  function needles(x,y,b,value){
    const x0=max(0,floor(x-b)),x1=min(A-1,x+b),y1=min(A-1,y+b)
    const radius=b*b
    for(let i=max(0,floor(y-b));i<=y1;i++){
      const dy=(y-i)**2,offset=i*A
      for(let j=x0;j<=x1;j++){
        const k=offset+j
        pines[k]=max(pines[k],sat(1.05-((x-j)**2+dy)/radius)*value)
      }
    }
  }
  for(let tree=0;tree<4;tree++){
    const cx=128*tree+63,thick=rand(1.52,2.4),top=rand(474,500),width=rand(32,54),base=rand(16,54)
    const lean=rand(-7,7),trunk=y=>cx+lean*y/top+1.5*sin(y*.02)
    for(let y=0;y<top;y++)needles(trunk(y),y,.89+thick*(1-y/top),142)
    for(let j=0;j<248;j++){
      const y=rand(base,top),slack=pow((top-y)/top,.85)
      const w=width*slack*rand(.26,1.28)*(rnd()>.5?1:-1)
      const hue=rand(128,255),start=trunk(y),length=abs(w)
      for(let k=0;k<24;k++){
        const f=k/24
        const tip=start+w*f,drop=y-needleDrops[k]*length*3.
        const x=tip+rand(-2.2,2.2), h=drop+rand(-6.9,6.6)*slack
        needles(x,h,rand(1.6,4.7)*(.48+slack),hue)
      }
    }
  }
  const silhouette=new T.DataTexture(pines,A,A,T.RedFormat)
  silhouette.generateMipmaps=true
  silhouette.magFilter=T.LinearFilter;silhouette.minFilter=T.LinearMipmapLinearFilter;silhouette.needsUpdate=true
  return silhouette
}
