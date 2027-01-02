import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RGBAFormat,RepeatWrapping} from 'three'
import {stream} from '../rng.js'

// The hide of an old reptile: plates of horn in rows that nothing holds in line
// any more. Each has its own size and height, a keel, a worn rim that stands
// over the root of the next one, and deep cracks around it. Laid out once in a
// tile (slope in xy, height in z, the own number of a plate in w), so far away
// they melt into an even tone and do not flicker. The tips point along +u.
const n=512,ROW=11,COL=9
let tile
export function hideTile(){
  if(tile)return tile
  const random=stream(20261229,77),own=Array.from({length:ROW*COL},()=>[random(),random(),random(),random()]),height=new Float32Array(n*n),id=new Float32Array(n*n)
  const rough=Float32Array.from({length:64*64},()=>random()),soft=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
  const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,s=a*a*(3-2*a),t=b*b*(3-2*b),at=(p,q)=>rough[(q&63)*64+(p&63)];return (at(i,j)*(1-s)+at(i+1,j)*s)*(1-t)+(at(i,j+1)*(1-s)+at(i+1,j+1)*s)*t}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/n*64,y=j/n*64
    // The cracks do not run straight.
    const u=(i+.5)/n*ROW+.22*(noise(x*.5,y*.5)-.5),v=(j+.5)/n*COL+.22*(noise(x*.5+31,y*.5+17)-.5)
    let one=9,two=9,a0=0,b0=0,seed=own[0]
    for(let r=Math.floor(u)-2;r<=Math.floor(u)+2;r++)for(let c=Math.floor(v)-2;c<=Math.floor(v)+2;c++){
      const row=(r+ROW)%ROW,o=own[row*COL+(c+COL)%COL],a=u-r-.5-.44*(o[0]-.5),b=v-c-.5-(row%2?.25:-.25)-.34*(o[1]-.5)
      // Longer than wide and drawn to a point behind.
      const p=a*.86,q=b*(1+.42*Math.max(-.6,Math.min(1,a))),l=Math.sqrt(p*p+q*q)-.16*(o[2]-.5)
      if(l<one){two=one;one=l;a0=a;b0=b;seed=o}else if(l<two)two=l
    }
    const seam=two-one,plate=soft(0,.15,seam),dome=soft(.0,.62,seam)
    const fine=noise(x*2,y*2),scar=1-Math.abs(2*noise(x*.5+7,y*2+3)-1)
    height[j*n+i]=plate*(.26+.16*dome+.20*(a0+.5)+.12*seed[2]+.12*soft(.17,.0,Math.abs(b0+.03))*soft(-.5,.2,a0)+.045*fine-.06*soft(.90,1,scar))+.03*fine
    id[j*n+i]=seed[3]
  }
  const at=(i,j)=>height[((j+n)%n)*n+(i+n)%n],data=new Uint8Array(n*n*4),byte=x=>Math.round(Math.min(1,Math.max(0,x))*255)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const o=(j*n+i)*4
    data[o]=byte(.5+(at(i+1,j)-at(i-1,j))*n/ROW*.20);data[o+1]=byte(.5+(at(i,j+1)-at(i,j-1))*n/COL*.20)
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

// Plates on a body whose rest place is p and rest normal n, its tail towards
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
