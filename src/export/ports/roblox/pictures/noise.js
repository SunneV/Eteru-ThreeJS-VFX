// The noises of formKit/glsl.js for the processor. They walk the same way, the
// dice are others: a picture shows the matter of a form, not one frame of it.
const SIZE=1<<16,table=new Float32Array(SIZE)
for(let i=0,x=1234567;i<SIZE;i++){x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);table[i]=((x^x>>>14)>>>0)/4294967296;x=x+0x6D2B79F5|0}
const P=73856093,Q=19349663,R=83492791
export const cell=(x,y,z)=>table[(Math.imul(x,P)^Math.imul(y,Q)^Math.imul(z,R))&SIZE-1]
export const held=x=>x<0?0:x>1?1:x
export const mix=(a,b,u)=>a+(b-a)*u
export const smooth=(a,b,x)=>{const u=held((x-a)/(b-a));return u*u*(3-2*u)}
// Eight corners of a cell. A step to the next one adds its factor once more, so
// three products are enough for all of them.
function meet(i,j,k,J,fx,fy,fz){
  const a=Math.imul(i,P),A=a+P|0,b=Math.imul(j,Q),B=Math.imul(J,Q),c=Math.imul(k,R),C=c+R|0,M=SIZE-1
  const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=fz*fz*(3-2*fz),bc=b^c,Bc=B^c,bC=b^C,BC=B^C
  const p=table[(a^bc)&M],q=table[(a^Bc)&M],r=table[(a^bC)&M],s=table[(a^BC)&M]
  const m=p+(table[(A^bc)&M]-p)*u,n=q+(table[(A^Bc)&M]-q)*u,o=r+(table[(A^bC)&M]-r)*u,t=s+(table[(A^BC)&M]-s)*u
  const near=m+(n-m)*v,far=o+(t-o)*v
  return near+(far-near)*w
}
export function lattice(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
  return meet(i,j,k,j+1,x-i,y-j,z-k)
}
// Its y repeats after `per` cells.
export function ringed(x,y,z,per){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),turn=n=>(n%per+per)%per
  return meet(i,turn(j),k,turn(j+1),x-i,y-j,z-k)
}
export function strata(x,y,z,octaves=4){
  let sum=0,weight=.5,total=0
  for(let i=0;i<octaves;i++){
    sum+=weight*lattice(x,y,z);total+=weight;weight*=.5
    const first=x
    x=y*2.07+17.3;y=z*2.07+17.3;z=first*2.07+17.3
  }
  return sum/total
}
// Distance to the nearest and to the second nearest cell point.
export function plates(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
  let near=8,next=8
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){
    const I=i+a,J=j+b,K=k+c,p=I+cell(I,J,K)-x,q=J+cell(I+311,J,K)-y,r=K+cell(I,J+173,K)-z,s=p*p+q*q+r*r
    if(s<near){next=near;near=s}else if(s<next)next=s
  }
  return [Math.sqrt(near),Math.sqrt(next)]
}
// Colours are linear while one paints.
export const linear=hex=>[1,3,5].map(i=>{const x=parseInt(hex.slice(i,i+2),16)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4})
export const blend=(a,b,u)=>[mix(a[0],b[0],u),mix(a[1],b[1],u),mix(a[2],b[2],u)]
export const times=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
export const plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const encoded=new Uint8Array(4097)
for(let i=0;i<encoded.length;i++){const x=i/4096;encoded[i]=Math.round(255*(x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055))}
const pale=[.5,.34,.12]
// at(u,v): colour and cover of a place, u from the left and v from the top.
// `bleed`: how many pixels a colour runs on where nothing is seen.
export function painted(width,height,at,bleed=24){
  const data=new Uint8Array(width*height*4)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const c=at((x+.5)/width,(y+.5)/height),o=(y*width+x)*4
    if(!c)continue
    // Too bright for a picture: it turns to warm white before it is cut.
    const over=Math.max(0,Math.max(c[0],c[1],c[2])-1)
    for(let k=0;k<3;k++)data[o+k]=encoded[Math.round(4096*held((c[k]+over*pale[k])/(1+over*pale[k])))]
    data[o+3]=Math.round(255*held(c[3]))
  }
  return {width,height,data:spread(data,width,height,bleed)}
}
// Hidden pixels take the colour of their neighbours: a filter that reads
// across the edge would draw a dark seam round it.
function spread(data,width,height,bleed){
  let rim=[]
  const seen=new Uint8Array(width*height)
  for(let i=0;i<seen.length;i++)if(data[i*4+3]){seen[i]=1;rim.push(i)}
  for(let step=0;step<bleed&&rim.length;step++){
    const next=[]
    for(const i of rim){
      const x=i%width
      for(const j of [x?i-1:-1,x<width-1?i+1:-1,i-width,i+width])if(j>=0&&j<seen.length&&!seen[j]){
        seen[j]=1;data.copyWithin(j*4,i*4,i*4+3);next.push(j)
      }
    }
    rim=next
  }
  return data
}
