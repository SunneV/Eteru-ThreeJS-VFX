import * as T from 'three'
import {mulberry32} from '../../core/rng.js'

// Brush marks of the grove, painted in plain JavaScript: the same pixels in
// the editor, in a headless capture and in the tests. RGB stays zero outside
// the paint, so filtering darkens each leaf edge like a dried watercolour rim.
// Luminance is in R, a paper grain in G and coverage in A.
export const SHEET=[1024,512]
export const cell={cluster:[0,0,512,512],leaf:[512,256,256,256],bud:[768,256,256,256],wisp:[512,0,512,256]}
// Texture rectangle [u, v, width, height] of a cell. Rows run bottom up.
export const uvRect=name=>{
  const [x,y,w,h]=cell[name]
  return [x/SHEET[0],y/SHEET[1],w/SHEET[0],h/SHEET[1]]
}

const {min,max,floor,ceil,hypot,sin,cos,PI}=Math
const LINES=5
const clamp01=x=>x<0?0:x>1?1:x

// A plate is painted in its design units and rasterised at `sx`, `sy`.
function plate(width,height,sx=1,sy=sx){
  return {width,height,sx,sy,light:new Float32Array(width*height),alpha:new Float32Array(width*height)}
}
function blend(p,i,coverage,[value,opacity],erase?){
  const a=coverage*opacity
  if(!(a>0))return
  if(erase){p.light[i]*=1-a;p.alpha[i]*=1-a;return}
  p.light[i]=value*a+p.light[i]*(1-a)
  p.alpha[i]=a+p.alpha[i]*(1-a)
}

// Scanline fill of one closed outline with exact horizontal coverage.
function fill(p,outline,shade,erase=false){
  const pts=outline.map(([x,y])=>[x*p.sx,y*p.sy])
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  for(const [x,y] of pts){x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)}
  x0=max(0,floor(x0));x1=min(p.width,ceil(x1));y0=max(0,floor(y0));y1=min(p.height,ceil(y1))
  if(x1<=x0||y1<=y0)return
  const row=new Float32Array(x1-x0)
  for(let y=y0;y<y1;y++){
    row.fill(0)
    for(let k=0;k<LINES;k++){
      const at=y+(k+.5)/LINES,cuts=[]
      for(let i=0;i<pts.length;i++){
        const a=pts[i],b=pts[(i+1)%pts.length]
        if(a[1]<=at!==b[1]<=at)cuts.push(a[0]+(b[0]-a[0])*(at-a[1])/(b[1]-a[1]))
      }
      cuts.sort((a,b)=>a-b)
      for(let i=0;i+1<cuts.length;i+=2){
        const from=max(x0,cuts[i]),to=min(x1,cuts[i+1])
        for(let x=floor(from);x<to;x++)row[x-x0]+=max(0,min(x+1,to)-max(x,from))/LINES
      }
    }
    for(let x=x0;x<x1;x++){
      const coverage=row[x-x0]
      if(coverage>0)blend(p,y*p.width+x,min(1,coverage),shade((x+.5)/p.sx,(y+.5)/p.sy),erase)
    }
  }
}

// Round brush along a polyline: coverage is the distance to the spine.
function stroke(p,line,width,shade){
  const radius=width/2,soft=.5/min(p.sx,p.sy),reach=radius+2*soft
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
  for(const [x,y] of line){x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y)}
  x0=max(0,floor((x0-reach)*p.sx));x1=min(p.width,ceil((x1+reach)*p.sx))
  y0=max(0,floor((y0-reach)*p.sy));y1=min(p.height,ceil((y1+reach)*p.sy))
  if(x1<=x0||y1<=y0)return
  const w=x1-x0,near=new Float32Array(w*(y1-y0)).fill(Infinity)
  for(let i=0;i+1<line.length;i++){
    const [ax,ay]=line[i],dx=line[i+1][0]-ax,dy=line[i+1][1]-ay,length=dx*dx+dy*dy||1e-9
    const fx=max(x0,floor((min(ax,ax+dx)-reach)*p.sx)),tx=min(x1,ceil((max(ax,ax+dx)+reach)*p.sx))
    const fy=max(y0,floor((min(ay,ay+dy)-reach)*p.sy)),ty=min(y1,ceil((max(ay,ay+dy)+reach)*p.sy))
    for(let y=fy;y<ty;y++)for(let x=fx;x<tx;x++){
      const px=(x+.5)/p.sx-ax,py=(y+.5)/p.sy-ay,t=clamp01((px*dx+py*dy)/length)
      const d=hypot(px-t*dx,py-t*dy),j=(y-y0)*w+x-x0
      if(d<near[j])near[j]=d
    }
  }
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const coverage=clamp01((radius-near[(y-y0)*w+x-x0])/(2*soft)+.5)
    if(coverage>0)blend(p,y*p.width+x,coverage,shade((x+.5)/p.sx,(y+.5)/p.sy))
  }
}

// Cubic spans [x0,y0, then six numbers per span] flattened to points.
function curve([x,y,...spans],steps=14){
  const out=[[x,y]]
  for(let i=0;i<spans.length;i+=6){
    const [ax,ay,bx,by,cx,cy]=spans.slice(i,i+6)
    for(let k=1;k<=steps;k++){
      const t=k/steps,s=1-t,a=s*s*s,b=3*s*s*t,c=3*s*t*t,d=t*t*t
      out.push([a*x+b*ax+c*bx+d*cx,a*y+b*ay+c*by+d*cy])
    }
    x=cx;y=cy
  }
  return out
}
const quadratic=(x,y,ax,ay,bx,by)=>curve([x,y,x+(ax-x)*2/3,y+(ay-y)*2/3,bx+(ax-bx)*2/3,by+(ay-by)*2/3,bx,by],18)

// Linear gradient between two points: stops are [offset, value, opacity].
function gradient(x0,y0,x1,y1,stops){
  const dx=x1-x0,dy=y1-y0,length=dx*dx+dy*dy
  return (x,y)=>{
    const t=clamp01(((x-x0)*dx+(y-y0)*dy)/length)
    let i=1
    while(i<stops.length-1&&t>stops[i][0])i++
    const a=stops[i-1],b=stops[i],k=clamp01((t-a[0])/(b[0]-a[0]))
    return [a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
  }
}

// Paint one shape given in its own frame.
function stamp(p,x,y,turn,scale,outline,shade){
  const c=cos(turn)*scale,s=sin(turn)*scale,k=1/(scale*scale)
  fill(p,outline.map(([u,v])=>[x+u*c-v*s,y+u*s+v*c]),
    (px,py)=>shade(((px-x)*c+(py-y)*s)*k,((py-y)*c-(px-x)*s)*k))
}

function pointedLeaf(p,x,y,length,width,turn,value,opacity){
  const low=max(108,min(255,floor(value-24))),high=max(134,min(255,floor(value+18)))
  stamp(p,x,y,turn,1,curve([-.46*length,0,-.12*length,-width,.34*length,-.7*width,.66*length,0,
    .34*length,.7*width,-.12*length,width,-.46*length,0]),
    gradient(-.4*length,0,.64*length,0,[[0,low,opacity],[.72,high,opacity],[1,low-10,opacity]]))
}

// Leaf cluster: a dense core and a ring of three-leaf sprigs around it.
function cluster({leaves,sprigs,reach,length,edge,edgeLength,drop}){
  const p=plate(512,512),r=mulberry32(9088)
  for(let i=0;i<leaves;i++){
    const angle=r()*PI*2,far=Math.sqrt(r())*reach
    const y=sin(angle)*far*.9,size=length[0]+r()*length[1]
    pointedLeaf(p,256+cos(angle)*far,256+y,size,size*(.3+r()*.12),angle+(r()-.5)*1.05,186+r()*64-y*drop[0]/512,.96)
  }
  for(let i=0;i<sprigs;i++){
    const middle=i/sprigs*PI*2+(r()-.5)*.18,far=edge+r()*68
    for(let k=-1;k<=1;k++){
      const angle=middle+k*(.14+r()*.08),d=far+(k===0?18:4)
      const y=sin(angle)*d*.9,size=(edgeLength[0]+r()*edgeLength[1])*(k===0?1.15:.92)
      pointedLeaf(p,256+cos(angle)*d,256+y,size,size*(.22+r()*.09),angle+(r()-.5)*.28,196+r()*56-y*drop[1]/512,.98)
    }
  }
  return p
}

function singleLeaf(){
  const p=plate(256,256),at=pts=>pts.map(([x,y])=>[x+128,y+128])
  const outline=at(curve([-104,0,-48,-78,48,-68,114,0,48,68,-48,78,-104,0],24))
  fill(p,outline,gradient(30,100,236,156,[[0,175,1],[.52,255,1],[1,195,1]]))
  stroke(p,outline,5,()=>[118,.68])
  stroke(p,at(quadratic(-92,0,0,-4,92,0)),3.5,()=>[255,.58])
  return p
}

function leafBud(){
  const p=plate(256,256,256/192)
  for(const [x,y,length,width,turn,value] of [[86,127,54,19,-2.55,195],[106,127,52,18,-.58,202],[90,121,62,20,-2.1,214],
    [102,121,60,20,-1.04,220],[94,115,68,21,-1.78,232],[99,115,64,19,-1.32,240],[96,111,56,17,-1.56,250]]){
    stamp(p,x,y,turn,1,curve([0,0,.24*length,-width,.72*length,-.72*width,length,0,.72*length,.72*width,.24*length,width,0,0]),
      gradient(0,0,length,0,[[0,value-28,.96],[.65,min(255,value+18),.98],[1,value-6,.94]]))
  }
  return p
}

function pigmentWisp({size:[w,h],swing,width}){
  const p=plate(512,256,512/w,256/h),r=mulberry32(5521)
  for(let i=0;i<16;i++){
    const x0=w*(.12+r()*.28),x1=w*(.58+r()*.34),y0=h*(.22+r()*.56),dy=(r()-.5)*swing
    const shade=gradient(x0,y0,x1,y0+dy,[[0,255,0],[.35,245,.24+r()*.26],[.75,220,.18+r()*.22],[1,210,0]])
    stroke(p,quadratic(x0,y0,(x0+x1)/2,y0+dy*1.2,x1,y0+dy*.4),width[0]+r()*width[1],shade)
  }
  return p
}

// Dry brush of the wind ribbons. Only its coverage is used.
function windBrush({length:w,rub}){
  const h=128,p=plate(512,h,512/w,1),r=mulberry32(8849)
  stroke(p,curve([w*.04,h*.52,w*.32,h*.34,w*.68,h*.68,w*.96,h*.48],32),18,
    gradient(0,0,w,0,[[0,255,0],[.18,255,.82],[.65,255,.92],[1,255,0]]))
  for(let i=0;i<28;i++){
    const x=r()*w*.25,run=w*(.4+r()*.52),y=h*(.2+r()*.6),wave=(r()-.5)*28
    const shade=gradient(x,0,x+run,0,[[0,255,0],[.2,255,.65+r()*.3],[.72,255,.7+r()*.28],[1,255,0]])
    stroke(p,curve([x,y,x+run*.33,y+wave,x+run*.66,y-wave*.75,x+run,y+wave*.2],28),2+r()*5,shade)
  }
  for(let i=0;i<20;i++){
    const x=r()*w,y=h*(.18+r()*.64),rx=rub[0]+r()*rub[1],ry=1.2+r()*3.5,opacity=.2+r()*.32,turn=(r()-.5)*.25
    const c=cos(turn),s=sin(turn)
    fill(p,Array.from({length:28},(_,k)=>{
      const a=k/28*PI*2,u=cos(a)*rx,v=sin(a)*ry
      return [x+u*c-v*s,y+u*s+v*c]
    }),()=>[0,opacity],true)
  }
  return p
}

// Paper grain follows the strokes of the cluster at half its resolution.
function grainAt(x,y){
  x*=.5;y*=.5
  const g=sin(x*.41+y*.29)*cos(x*.19-y*.47)*.65+sin(x*1.07-y*.79)*.35
  return max(0,min(255,Math.round(128+g*90)))
}
function place(data,p,[left,bottom,w,h]:readonly number[]){
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=p.alpha[y*w+x]
    if(a<1/512)continue
    const i=4*((bottom+h-1-y)*SHEET[0]+left+x),value=Math.round(p.light[y*w+x]/a)
    data[i]=data[i+2]=value
    data[i+1]=grainAt(x,y)
    data[i+3]=Math.round(a*255)
  }
}

// Box filtered levels. From the fourth level on the cluster keeps its share
// of opaque texels, so crowns do not thin out or shimmer in the distance.
const CUT=.44*255
function opaque(level,size,scale=1){
  let n=0
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(level.data[4*(y*level.width+x)+3]*scale>=CUT)n++
  return n/(size*size)
}
function mipmaps(data,[width,height]:readonly number[],levels){
  const chain=[{data,width,height}],share=opaque(chain[0],512)
  for(let l=1;l<levels;l++){
    const a=chain[l-1],w=a.width>>1,h=a.height>>1,next=new Uint8Array(w*h*4)
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<4;c++){
      const i=4*(2*y*a.width+2*x)+c,row=4*a.width
      next[4*(y*w+x)+c]=(a.data[i]+a.data[i+4]+a.data[i+row]+a.data[i+row+4]+2)>>2
    }
    chain.push({data:next,width:w,height:h})
  }
  for(let l=3;l<levels;l++){
    const level=chain[l],size=512>>l
    let lo=1,hi=3
    if(opaque(level,size)>=share)continue
    for(let i=0;i<12;i++){
      const mid=(lo+hi)/2
      if(opaque(level,size,mid)<share)lo=mid
      else hi=mid
    }
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=4*(y*level.width+x)+3
      level.data[i]=min(255,Math.round(level.data[i]*hi))
    }
  }
  return chain
}

function sharedTexture(texture){
  texture.userData.shared=true
  texture.needsUpdate=true
  return texture
}
function leafTexture(spec){
  const data=new Uint8Array(SHEET[0]*SHEET[1]*4)
  if(spec.paintSprays){
    const p=plate(512,512)
    spec.paintSprays(p,{stamp})
    place(data,p,cell.cluster)
  }else place(data,cluster(spec),cell.cluster)
  place(data,singleLeaf(),cell.leaf)
  place(data,leafBud(),cell.bud)
  place(data,pigmentWisp(spec.wisp),cell.wisp)
  const texture=new T.DataTexture(data,...SHEET,T.RGBAFormat)
  texture.mipmaps=mipmaps(data,SHEET,7)
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.anisotropy=4
  return sharedTexture(texture)
}
function brushTexture(spec){
  const p=windBrush(spec.brush),{width:w,height:h}=p,data=new Uint8Array(w*h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)data[(h-1-y)*w+x]=Math.round(p.alpha[y*w+x]*255)
  const texture=new T.DataTexture(data,w,h,T.RedFormat)
  texture.wrapS=T.RepeatWrapping
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.unpackAlignment=1
  return sharedTexture(texture)
}

// One pair of sheets per species, kept for the life of the page.
const sheets=new WeakMap()
export function sheetsOf(spec){
  let pair=sheets.get(spec)
  if(!pair)sheets.set(spec,pair={leaf:leafTexture(spec),brush:brushTexture(spec)})
  return pair
}
