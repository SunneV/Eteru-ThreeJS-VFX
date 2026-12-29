import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RGBAFormat,RepeatWrapping} from 'three'
import {stream} from '../rng.js'

// The hide of a reptile: rows of keeled scales, each lies with its tip on the
// roots of the next row. They are laid out once in a tile (slope in xy, height
// in z, the own number of a scale in w), so far away they melt into an even
// sheen and do not flicker. In the tile the tips point along +u.
const n=256,ROW=14,COL=10
let tile
export function hideTile(){
  if(tile)return tile
  const random=stream(20261229,77),own=Array.from({length:ROW*COL},()=>[random(),random(),random()]),height=new Float32Array(n*n),id=new Float32Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=(i+.5)/n*ROW,v=(j+.5)/n*COL
    let best=0
    for(let r=Math.floor(u)-2;r<=Math.floor(u)+1;r++)for(let c=Math.floor(v)-1;c<=Math.floor(v)+1;c++){
      const row=(r+ROW)%ROW,col=(c+COL)%COL,[a1,a2,a3]=own[row*COL+col]
      const a=u-r-.5-.16*(a1-.5),b=v-c-.5-(row%2?.25:-.25)-.10*(a2-.5),long=(a+.25)/1.12
      if(Math.abs(long)>=1)continue
      // Round at its root, drawn to a point at its tip.
      const wide=.60*(long>0?(1-long**1.7)**.8:Math.sqrt(1-long*long)),x=Math.abs(b)/Math.max(.001,wide)
      if(x>=1)continue
      const h=.30+.42*(long+1)/2+.16*(1-x)-.24*x**6+.08*a3-.30*Math.max(0,long-.86)/.14
      if(h>best){best=h;id[j*n+i]=a3}
    }
    height[j*n+i]=best
  }
  const at=(i,j)=>height[((j+n)%n)*n+(i+n)%n],data=new Uint8Array(n*n*4),byte=x=>Math.round(Math.min(1,Math.max(0,x))*255)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const o=(j*n+i)*4
    data[o]=byte(.5+(at(i+1,j)-at(i-1,j))*n/ROW*.25);data[o+1]=byte(.5+(at(i,j+1)-at(i,j-1))*n/COL*.25)
    data[o+2]=byte(at(i,j));data[o+3]=byte(id[j*n+i])
  }
  tile=new DataTexture(data,n,n,RGBAFormat)
  tile.wrapS=tile.wrapT=RepeatWrapping
  tile.magFilter=LinearFilter;tile.minFilter=LinearMipmapLinearFilter;tile.generateMipmaps=true
  tile.anisotropy=8
  tile.userData.shared=true
  tile.needsUpdate=true
  return tile
}

// Scales on a body whose rest place is p and rest normal n, its tail towards
// -z. xyz: how far they lean the normal, w: height. `id` gets their number.
export const hide=`
uniform sampler2D uHide;
vec4 hide(vec3 p,vec3 n,float size,out float id){
  vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;
  p*=size;
  vec4 x=texture2D(uHide,vec2(-p.z*.72,p.y)),y=texture2D(uHide,vec2(-p.z*.72,p.x)),z=texture2D(uHide,vec2(-p.y,p.x));
  vec3 lean=w.x*vec3(0.,x.y-.5,.5-x.x)+w.y*vec3(y.y-.5,0.,.5-y.x)+w.z*vec3(z.y-.5,.5-z.x,0.);
  id=x.w*w.x+y.w*w.y+z.w*w.z;
  return vec4(-2.*lean,x.z*w.x+y.z*w.y+z.z*w.z);
}
`
