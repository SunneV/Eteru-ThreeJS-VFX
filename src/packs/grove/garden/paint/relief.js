import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three'
import {mulberry32} from '../../../../core/rng.js'

// The large folds are sculpted with this height field at mesh creation.
// R/G hold the remaining tangent-space slopes, B the relief, A the depth
// of a crack. All four signals are periodic across the cylindrical seam.
const size=256,mask=size-1
const unit=t=>Math.max(0,Math.min(1,t))
const cubic=t=>t*t*(3-2*t)
const at=(x,y)=>(y&mask)*size+(x&mask)
const byte=t=>Math.round(unit(t)*255)

function lattice(rand,w,h){
  const grid=Float32Array.from({length:w*h},()=>rand()-.5)
  return (u,v)=>{
    const x=u*w,y=v*h,i=Math.floor(x),j=Math.floor(y)
    const fx=cubic(x-i),fy=cubic(y-j)
    const a=i&(w-1),b=(i+1)&(w-1),c=(j&(h-1))*w,d=((j+1)&(h-1))*w
    return (grid[c+a]*(1-fx)+grid[c+b]*fx)*(1-fy)+(grid[d+a]*(1-fx)+grid[d+b]*fx)*fy
  }
}

// A lenticular knot pushes the fibres around it before they close again.
function scar(x,y){
  const r=x*x+y*y
  if(r>1)return 0
  return (1-r)**2*(Math.sin(r*22)*.33-.56)
}

function carve(){
  const rand=mulberry32(0x8859c1b)
  const drift=lattice(rand,4,4),waves=lattice(rand,8,8),grit=lattice(rand,64,16)
  const split=lattice(rand,16,4),fissure=lattice(rand,32,8),dust=lattice(rand,128,64)
  const data=new Uint8Array(size*size*4),relief=new Float32Array(size*size)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,i=at(x,y)
    const a=(u-.275)*11,b=(v-.35)*6,c=(u-.74)*15,d=(v-.79)*8
    const pull=.091*(a*unit(1-a*a-b*b)**2+c*unit(1-c*c-d*d)**2)
    const s=u+.053*drift(u,v)+.026*waves(u,v)+.008*grit(u,v)-pull
    const broad=split(s,v)
    const fine=fissure(s+.028*broad,v)
    const channel=Math.abs(broad+fine*.38+grit(u,v)*.12)
    const dark=unit(1-channel*15)**2*(.64+.59*fine)
    const groove=unit(1-19*Math.abs(fine+.14*grit(u,v)))*(.33+.5*broad)
    const knot=scar(a,b)+scar(c,d)
    const ridged=Math.sqrt(2*channel)*.61+.185*fine
    const h=unit(.224+ridged-.41*dark-.35*groove+.115*grit(s,v)+.062*dust(u,v)+knot)
    relief[i]=h
    data[i*4+2]=byte(h)
    data[i*4+3]=byte(.94*dark+groove-.35*knot)
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=at(x,y)*4
    const dx=(relief[at(x-1,y)]-relief[at(x+1,y)])*2.7
    const dy=(relief[at(x,y-1)]-relief[at(x,y+1)])*2.7
    const scale=.5/Math.hypot(dx,dy,1)
    data[i]=byte(.5+dx*scale)
    data[i+1]=byte(.5+dy*scale)
  }
  const texture=new DataTexture(data,size,size)
  texture.name='Grove bark relief'
  texture.wrapS=texture.wrapT=RepeatWrapping
  texture.magFilter=LinearFilter
  texture.minFilter=LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.anisotropy=4
  texture.userData.shared=true
  texture.needsUpdate=true
  return {texture,relief}
}

let bark
export function barkMap(){
  return (bark??=carve()).texture
}

// A filtered height sample for the coarse displacement. Strong grooves
// survive at full-tree distance while the fine grain stays in the material.
export function furrow(u,v){
  const {relief}=bark??=carve()
  const x=Math.floor(u*size),y=Math.floor(v*size)
  return .4*relief[at(x,y)]+.15*(relief[at(x-3,y)]+relief[at(x+3,y)]+relief[at(x,y-3)]+relief[at(x,y+3)])-.55
}
