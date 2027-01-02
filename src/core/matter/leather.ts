import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RGBAFormat,RepeatWrapping} from 'three'
import {stream} from '../rng.js'
import {forked} from './forked.js'

// Thin living skin: a net of creases round small pads, a finer one inside of
// it, folds that run along v and vessels that branch. Laid out once in a tile
// with its own mipmaps (slope in xy, height in z, vessels in w), so it keeps
// its shape at a flat angle and melts into an even tone far away.
const n=512
let tile
export function leatherTile(){
  if(tile)return tile
  const random=stream(20261229,311),lattice=size=>{const v=Float32Array.from({length:size*size},()=>random());return (x,y)=>{
    x*=size;y*=size
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,s=a*a*(3-2*a),t=b*b*(3-2*b),at=(p,q)=>v[((q%size)+size)%size*size+((p%size)+size)%size]
    return (at(i,j)*(1-s)+at(i+1,j)*s)*(1-t)+(at(i,j+1)*(1-s)+at(i+1,j+1)*s)*t
  }}
  // Distance to the seam between the two nearest of size x size points.
  const net=size=>{const p=Float32Array.from({length:size*size*2},()=>.12+.76*random());return (x,y)=>{
    x*=size;y*=size
    const i=Math.floor(x),j=Math.floor(y);let one=9,two=9
    for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const o=(((j+b)%size+size)%size*size+((i+a)%size+size)%size)*2,dx=i+a+p[o]-x,dy=j+b+p[o+1]-y,l=dx*dx+dy*dy;if(l<one){two=one;one=l}else if(l<two)two=l}
    return Math.sqrt(two)-Math.sqrt(one)
  }}
  const wide=lattice(5),mid=lattice(11),fine=lattice(37),bend=lattice(4),bend2=lattice(4),pads=net(13),grains=net(34),height=new Float32Array(n*n),veins=new Float32Array(n*n)
  const soft=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)}
  // Vessels run out along v and fork, over the border of the tile and on.
  const thread=(ax,ay,bx,by,width)=>{
    const r=1.2+2.6*width,dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1e-9
    for(let y=Math.floor(Math.min(ay,by)-r);y<=Math.max(ay,by)+r;y++)for(let x=Math.floor(Math.min(ax,bx)-r);x<=Math.max(ax,bx)+r;x++){
      const u=Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/l2)),d=Math.hypot(x-ax-dx*u,y-ay-dy*u)/r
      if(d<1){const o=((y%n)+n)%n*n+((x%n)+n)%n;veins[o]=Math.max(veins[o],(1-d*d)*(.35+.65*width))}
    }
  }
  for(let i=0;i<5;i++){const x=(i+.2+.6*random())*n/5,y=random()*n;forked({from:[x,y],to:[x+(random()-.5)*n*.3,y+n*(.8+.35*random())],random,draw:thread,width:.55+.45*random(),rough:.10,forks:7,depth:3,steps:6,spread:.75})}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=(i+.5)/n,v=(j+.5)/n,a=u+.10*(bend(u,v)-.5),b=v+.10*(bend2(u,v)-.5),fold=1-Math.abs(2*mid(a*2,b)-1)
    height[j*n+i]=.15*soft(0,.30,pads(a,b))+.13*soft(0,.3,grains(u,v))+.36*fold**2+.20*wide(u,v)+.06*fine(u,v)+.26*veins[j*n+i]
  }
  const at=(i,j)=>height[((j+n)%n)*n+(i+n)%n],data=new Uint8Array(n*n*4),byte=x=>Math.round(Math.min(1,Math.max(0,x))*255)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const o=(j*n+i)*4
    data[o]=byte(.5+(at(i+1,j)-at(i-1,j))*1.9);data[o+1]=byte(.5+(at(i,j+1)-at(i,j-1))*1.9);data[o+2]=byte(at(i,j));data[o+3]=byte(veins[j*n+i])
  }
  tile=new DataTexture(data,n,n,RGBAFormat)
  tile.wrapS=tile.wrapT=RepeatWrapping
  tile.magFilter=LinearFilter;tile.minFilter=LinearMipmapLinearFilter;tile.generateMipmaps=true
  tile.anisotropy=8
  tile.userData.shared=true
  tile.needsUpdate=true
  return tile
}

// The normal `n` of a place `pos`, leant by the slope of a tile that lies on
// it by the coordinates `q`.
export const leather=`
uniform sampler2D uLeather;
vec3 leant(vec3 n,vec3 pos,vec2 q,vec2 slope){
  vec3 a=dFdx(pos),b=dFdy(pos),c=cross(b,n),d=cross(n,a);
  vec2 s=dFdx(q),t=dFdy(q);
  vec3 u=c*s.x+d*t.x,v=c*s.y+d*t.y;
  float size=inversesqrt(max(max(dot(u,u),dot(v,v)),1e-20));
  return normalize(n-(u*slope.x+v*slope.y)*size);
}
`
