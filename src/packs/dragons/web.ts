import {ClampToEdgeWrapping,DataTexture,LinearFilter,LinearMipmapLinearFilter,RGBAFormat} from 'three'
import {forked} from '../../core/matter/forked.js'
import {FINGERS} from './flight.js'

// The lightning that lives in the wings: it grows out of the wrist, forks on
// its way over the skin and dies out towards the edge. Drawn once for both
// wings with its own mipmaps, so a thread of a few centimetres stays a thread
// and never breaks into dots. Four sails side by side along u, wrist to edge
// along v. Red and blue: how near a thread is, left and right wing, green and
// alpha: how far along it a place lies.
const WIDE=1024,HIGH=512,HALO=.42
// Metres of a sail at (x,v) from the wrist, and back.
const sizeAt=v=>.35+4.5*v
// How near a thread is by the square of the distance: it is asked millions of times.
const FINE=1024,falls=Float32Array.from({length:FINE+1},(_,i)=>(1-Math.sqrt(i/FINE))**2.2)
export function stormWeb(roll,detail){
  const small=detail.pick(1,2,2),W=WIDE/small,H=HIGH/small,own=W/4,data=new Uint8Array(W*H*4),random=()=>roll.next()
  for(let w=0;w<2;w++)for(let k=0;k<4;k++){
    const long=k<3?(FINGERS[k]+FINGERS[k+1])/2:7.9,left=k*own
    // A straight piece from a to b in metres: x across from the middle, y out.
    const draw=(ax,ay,bx,by,width,way)=>{
      const halo=HALO*(.45+.55*width),y0=Math.max(0,Math.floor((Math.min(ay,by)-halo)/long*H)),y1=Math.min(H-1,Math.ceil((Math.max(ay,by)+halo)/long*H)),dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1e-9,most=halo*halo,to=FINE/most,loud=(.35+.65*Math.min(1,width))*255,far=Math.round(Math.min(1,way)*255)
      for(let j=y0;j<=y1;j++){
        const y=(j+.5)/H*long,size=k<3?sizeAt(y/long):6,x0=Math.max(0,Math.floor(((Math.min(ax,bx)-halo)/size+.5)*own)),x1=Math.min(own-1,Math.ceil(((Math.max(ax,bx)+halo)/size+.5)*own))
        for(let i=x0,x=((x0+.5)/own-.5)*size-ax,step=size/own,z=y-ay,o=(j*W+left+x0)*4+w*2;i<=x1;i++,x+=step,o+=4){
          let u=(x*dx+z*dy)/l2;u=u<0?0:u>1?1:u
          const a=x-dx*u,b=z-dy*u,d=a*a+b*b
          if(d>=most)continue
          const near=falls[d*to|0]*loud+.5|0
          if(near>data[o]){data[o]=near;data[o+1]=far}
        }
      }
    }
    // Two or three trunks to a sail, none in the middle of its neighbour.
    const n=k===3?2:2+roll.int(0,1)
    for(let i=0;i<n;i++){
      const out=long*roll.range(.52,.88),side=((i+.5)/n-.5+roll.range(-.12,.12))*.9
      if(k<3)forked({from:[side*.3,.02],to:[side*sizeAt(out/long),out],random,draw,width:roll.range(.75,1),forks:detail.pick(6,4,3),depth:detail.pick(3,2,2),steps:6})
      // The great sail behind the arm: it comes down from the wrist's side.
      else forked({from:[-3+.1,.3+i*1.4],to:[roll.range(-.6,1.8),long*(.4+.42*i)],random,draw,width:.7,forks:5,depth:2,steps:6})
    }
  }
  const map=new DataTexture(data,W,H,RGBAFormat)
  map.wrapS=map.wrapT=ClampToEdgeWrapping
  map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;map.generateMipmaps=true
  map.anisotropy=8;map.needsUpdate=true
  return map
}
