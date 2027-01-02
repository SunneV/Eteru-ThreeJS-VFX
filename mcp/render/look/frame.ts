// Plain measures of RGBA pictures, for the page that draws them and for Node.
// A picture with alpha comes unmultiplied, as a 2D canvas returns it.

// The floor and the back of the preview studio. A dark effect in front of
// them is visible too, so the measures count the distance from this colour.
export const plate=[27,41,46]
export const visibleFrom=14
const {abs,max,min,round}=Math

// How far each pixel of an effect stands out from the empty studio, 0-255.
export function contrastOf({width,height,data},out=new Uint8Array(width*height)){
  for(let p=0,i=0;i<data.length;p++,i+=4){
    const a=data[i+3]/255
    out[p]=round(a*max(abs(data[i]-plate[0]),abs(data[i+1]-plate[1]),abs(data[i+2]-plate[2])))
  }
  return out
}

// Share of the picture an effect takes, and how strongly it shows there.
export function amount(contrast,w,h){
  let seen=0,energy=0
  for(const c of contrast)if(c>=visibleFrom){seen++;energy+=c*c}
  return {coverage:seen/(w*h),energy:energy/(w*h*65025)}
}

// `lit` is the same effect over black, with the light it adds. Without it the
// white and colour measures read the picture with alpha.
export function frameStats(picture,contrast=contrastOf(picture),lit=picture){
  const {width:w,height:h}=picture,{data}=lit,rim=max(2,round(h*.02))
  let seen=0,energy=0,white=0,light=0,colour=0,sumX=0,sumY=0
  const tint=[0,0,0]
  let x0=w,x1=-1,y0=h,y1=-1
  const edges=[0,0,0,0]
  for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p++){
    const c=contrast[p]
    if(c<visibleFrom)continue
    const e=c*c,i=p*4
    seen++;energy+=e;sumX+=e*x;sumY+=e*y
    const high=max(data[i],data[i+1],data[i+2]),low=min(data[i],data[i+1],data[i+2])
    if(low>=246)white++
    light+=high*e;colour+=(high-low)*e
    for(let k=0;k<3;k++)tint[k]+=data[i+k]*e
    if(y<rim)edges[0]+=e
    if(x>=w-rim)edges[1]+=e
    if(y>=h-rim)edges[2]+=e
    if(x<rim)edges[3]+=e
    if(x<x0)x0=x
    if(x>x1)x1=x
    if(y<y0)y0=y
    if(y>y1)y1=y
  }
  const n=w*h
  if(!seen)return {coverage:0,energy:0,white:0,light:0,colour:0,tint:[0,0,0],edges:[0,0,0,0],box:null,centre:null}
  const result={coverage:seen/n,energy:energy/(n*65025),white:white/n,light:light/(energy*255),colour:colour/(energy*255),tint:tint.map(v=>v/(energy*255)),
    edges:edges.map(e=>e/energy),box:[x0/w,y0/h,(x1+1)/w,(y1+1)/h],centre:[sumX/energy/w,sumY/energy/h]}
  return result as typeof result & {outside?:number}
}

// A picture of 16 x 9 cells, three bytes each, to find effects that look alike.
export function fingerprint({width:w,height:h,data},across=16,down=9){
  const sums=new Float64Array(across*down*3),out=new Uint8Array(sums.length),cell=w*h/(across*down)
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
    const at=3*(Math.floor(y*down/h)*across+Math.floor(x*across/w))
    for(let k=0;k<3;k++)sums[at+k]+=data[i+k]
  }
  for(let i=0;i<out.length;i++)out[i]=round(sums[i]/cell)
  return out
}

// Energy inside and outside the middle part of a wider view. `part` is the
// share of the width the normal picture takes.
export function outside(contrast,w,h,part){
  const left=w*(1-part)/2,top=h*(1-part)/2
  let all=0,inner=0
  for(let y=0,p=0;y<h;y++)for(let x=0;x<w;x++,p++){
    const c=contrast[p]
    if(c<visibleFrom)continue
    all+=c*c
    if(x+.5>=left&&x+.5<w-left&&y+.5>=top&&y+.5<h-top)inner+=c*c
  }
  return all?1-inner/all:0
}

// 0 for equal pictures, about 1 for two that share nothing. Only the parts
// where an effect shows count, so a small one does not pass for a still.
export function difference(a,b,mirror=0){
  let delta=0,sum=0
  for(let p=0;p<a.length;p++){
    const q=mirror?p-p%mirror+mirror-1-p%mirror:p,d=a[p]-b[q]
    delta+=d*d
    sum+=a[p]*a[p]+b[q]*b[q]
  }
  return sum?delta/sum:0
}

// Overlap of two silhouettes, 1 when they agree.
export function overlap(a,b,mirror=0,from=visibleFrom){
  let both=0,any=0
  for(let p=0;p<a.length;p++){
    const q=mirror?p-p%mirror+mirror-1-p%mirror:p,x=a[p]>=from,y=b[q]>=from
    if(x&&y)both++
    if(x||y)any++
  }
  return any?both/any:1
}
