import {Vector3} from 'three'
import {clamp,smooth} from './load.js'

const slate=new Vector3(.076,.097,.14),gneiss=new Vector3(.445,.521,.57)
const ochre=new Vector3(.795,.722,.602),lichen=new Vector3(.47,.56,.184)
const fraction=t=>t-Math.floor(t)

// The UV gradient follows the ledge, including on the undersides of
// overhangs. Each facet retains its own original normal and pigment.
export function stone(c,u,v,lit){
  const n=v.normal,p=v.at,h=u.height,o=u.socket
  const x=(p.x-o.x)/h,y=(p.y-o.y)/h,z=(p.z-o.z)/h
  const a=x+.72*z,b=y+.13*x-.07*z
  v.uv.set(a*2.35,b*2.35)
  const {data,width}=u.uGrit.image,mask=width-1
  const at=(i,j,k)=>((Math.floor(i)&mask)+width*((Math.floor(j)&mask)+width*(Math.floor(k)&mask)))*4
  const rock=data[at(x*48,y*81,z*48)]/255,split=data[at(x*91,y*58,z*37)+1]/255
  const tone=.31+.35*lit+.13*n.y+v.shade+.18*(rock-.5)+.22*(split-.5)
  c.copy(slate).lerp(gneiss,smooth(.05,.73,tone)).lerp(ochre,.76*smooth(.57,1.08,tone))
  const moss=smooth(.41,.70,n.y*.26+.41*rock+.15+.27*split)*(1-smooth(.085,.44,-y))
  c.lerp(lichen,moss*.84).multiplyScalar((1-.41*Math.exp(-37*(x*x+y*y+z*z)))*1.21)
  c.z+=.028*(1-lit)
}

export function strata({uGrit}){
  const {data,width:n}=uGrit.image
  const width=256,height=256,pixels=new Uint8Array(width*height)
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const u=i/width,v=j/height
    const ix=(i>>3)+n*(j>>3),k=ix*4
    const wash=data[k]/255,coarse=data[k+2]/255,grit=data[(j*width+i)%(data.length/4)*4+3]/255
    const curl=.19*Math.sin(u*6.28318)+.067*Math.cos(u*56.5487+.32*Math.sin(v*18.8496))
    const seam=Math.abs(fraction(v*14+curl+.065*(wash-.5))-.5)
    const fault=Math.abs(fraction(v*9-curl*1.34+.121*(coarse-.5))-.5)
    const crack=(1-smooth(.007,.088,seam))*.42+(1-smooth(.008,.04,fault))*.29
    const rim=.115*(1-smooth(.01,.06,Math.abs(seam-.092)))
    const tone=.84+.102*(coarse-.5)+.13*(wash-.5)+.178*(grit-.5)-crack+rim
    pixels[j*width+i]=Math.round(255*clamp(tone))
  }
  return {width,height,pixels}
}
