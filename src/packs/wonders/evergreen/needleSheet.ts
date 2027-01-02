import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RGBAFormat} from 'three'
import {mulberry32} from '../../../core/rng.js'

// Brush marks of a fir, painted in plain JavaScript like the leaves of the
// grove: the same pixels in the editor, in a capture and in the tests. A cell
// grows from its lower edge to its upper one, a clump from its middle.
// R: light of the paint, G: way from the twig (0) to the tip of a needle (1),
// B: how high snow would lie here, A: cover. R and G stay zero outside the
// paint, so filtering dries a dark rim around every stroke.
export const SIDE=1024
const HALF=SIDE/2
// Left, bottom, width and height of a cell as shares of the sheet.
export const cells={frond:[0,0,.5,.5],spray:[.5,0,.5,.5],clump:[0,.5,.5,.5],drape:[.5,.5,.5,.5]}

const {min,max,floor,ceil,hypot,sin,cos,PI,abs,round}=Math
const clamp01=x=>x<0?0:x>1?1:x

const plate=()=>({light:new Float32Array(HALF*HALF),tip:new Float32Array(HALF*HALF),snow:new Float32Array(HALF*HALF),cover:new Float32Array(HALF*HALF)})
// A stroke that swells and runs out to a point. `value` and `tip` go from its
// root to its end.
function stroke(p,[x,y]:readonly number[],[u,v]:readonly number[],wide,value,tip){
  const ax=x*HALF,ay=y*HALF,dx=(u-x)*HALF,dy=(v-y)*HALF,length=dx*dx+dy*dy||1e-9,r=wide*HALF,reach=r+1
  const x0=max(1,floor(min(ax,ax+dx)-reach)),x1=min(HALF-1,ceil(max(ax,ax+dx)+reach)),y0=max(1,floor(min(ay,ay+dy)-reach)),y1=min(HALF-1,ceil(max(ay,ay+dy)+reach))
  for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
    const px=i+.5-ax,py=j+.5-ay,t=clamp01((px*dx+py*dy)/length),d=hypot(px-t*dx,py-t*dy)
    const a=clamp01(r*(.62+1.5*t*(1-t))*(1-.72*t*t)-d+.5)
    if(a<=0)continue
    // The brush leaves more pigment at the edge of its stroke.
    const k=j*HALF+i,b=1-a,l=(value[0]+(value[1]-value[0])*t)*(1-.16*clamp01(d/r)**3)
    p.light[k]=l*a+p.light[k]*b
    p.tip[k]=(tip[0]+(tip[1]-tip[0])*t)*a+p.tip[k]*b
    p.cover[k]=a+p.cover[k]*b
  }
}
function heap(p,[x,y]:readonly number[],wide,high){
  const cx=x*HALF,cy=y*HALF,r=wide*HALF
  for(let j=max(1,floor(cy-r));j<min(HALF-1,cy+r);j++)for(let i=max(1,floor(cx-r));i<min(HALF-1,cx+r);i++){
    const q=1-((i+.5-cx)**2+(j+.5-cy)**2)/(r*r)
    // Heaps melt into each other instead of standing side by side.
    if(q>0){const k=j*HALF+i,h=high*q*q*(3-2*q);p.snow[k]=1-(1-p.snow[k])*(1-h)}
  }
}

// Points of a twig that bends by `curl` along its way.
function wayOf([x,y],angle,long,curl,steps){
  const line=[[x,y,angle]]
  for(let i=1;i<=steps;i++){
    const a=angle+curl*i/steps
    line.push([x+=cos(a)*long/steps,y+=sin(a)*long/steps,a])
  }
  return line
}
// One twig: needles below it in the shade, the twig, then the needles above
// that catch the light and hide most of it.
function twig(p,r,root,angle,long,{curl=0,needle=.078,light=.74,bare=.05,bed=.05}={}){
  const steps=max(6,round(long/.0125)),line=wayOf(root,angle,long,curl,steps),thick=.0074
  const comb=(spread,scale,shade,every)=>{
    for(let i=0;i<=steps;i+=every)for(const side of [-1,1]){
      const v=i/steps,[x,y,a]=line[i]
      if(v<bare&&long>.3)continue
      const open=(spread*(1-.62*v*v)+(r()-.5)*.24)*side,l=needle*scale*(.62+.38*min(1,v*6))*(1-.58*v*v)*(.82+.36*r()),b=a+open
      const tone=shade+(r()-.5)*.20,bend=(r()-.5)*.2
      const mid=[x+cos(b)*l*.55,y+sin(b)*l*.55],end=[mid[0]+cos(b-side*.16+bend)*l*.45,mid[1]+sin(b-side*.16+bend)*l*.45]
      stroke(p,[x,y],[(mid[0]+end[0])/2,(mid[1]+end[1])/2],thick*(.9+.3*r()),[tone-.16,tone+.12],[.12,1])
    }
  }
  comb(1.12,1.06,light-.24,1)
  for(let i=0;i<steps;i++)stroke(p,line[i],line[i+1],.0062*(1.15-.8*i/steps),[.50,.52],[0,0])
  comb(.80,.94,light,1)
  comb(.34,.72,light+.17,2)
  // The bud at the end closes the brush to a point.
  const [ex,ey,ea]=line[steps]
  for(const side of [-.22,.22,0])stroke(p,[ex-cos(ea)*.012,ey-sin(ea)*.012],[ex+cos(ea+side)*needle*.62,ey+sin(ea+side)*needle*.62],thick,[light,light+.2],[.4,1])
  if(bed)for(let i=1;i<=steps;i+=3)if(r()>.25&&i<steps*.80)heap(p,line[i],bed*(.8+.8*r())*(1-.45*i/steps),(.40+.6*r())*(1-.5*i/steps))
}

// A bough seen from above: side twigs that shorten towards the tip.
function frond(p,seed,pairs,reach,open){
  const r=mulberry32(seed),spine=wayOf([.5,.012],PI/2,.93,(r()-.5)*.16,60)
  const at=v=>spine[round(v*60)]
  const list=[]
  for(let i=0;i<pairs;i++)for(const side of [-1,1]){
    const v=.07+.80*(i+(side>0?.5:0)+(r()-.5)*.3)/pairs
    list.push({v,side,long:reach*(1-.70*v**1.25)*(.55+.45*min(1,v*5))*(.86+.28*r()),angle:open*(1-.30*v)+(r()-.5)*.16})
  }
  // The lower twigs lie under the ones that grow above them.
  for(const {v,side,long,angle} of list){
    const [x,y,a]=at(v)
    twig(p,r,[x,y],a-side*angle,long,{curl:side*(.20+.25*r()),light:.62+.20*r(),needle:.064,bed:.092})
  }
  twig(p,r,[.5,.012],PI/2,.93,{curl:spine[60][2]-PI/2,light:.84,bed:.10,needle:.070})
}
// A tuft of twigs on every side, darker behind, lighter in front.
function clump(p,seed){
  const r=mulberry32(seed)
  for(const [n,far,light,long] of [[13,.09,.52,.34],[10,.07,.66,.29],[7,.03,.82,.22]])for(let i=0;i<n;i++){
    const a=(i+(r()-.5)*.6)/n*2*PI,d=far*r()
    twig(p,r,[.5+cos(a)*d,.5+sin(a)*d],a+(r()-.5)*.4,long*(.82+.30*r()),{curl:(r()-.5)*.7,light:light+(r()-.5)*.1,needle:.070,bed:sin(a)>-.1?.085:0})
  }
}
// Twigs that hang side by side from the edge of a bough.
function drape(p,seed){
  const r=mulberry32(seed)
  for(const [n,light,long] of [[7,.54,.93],[6,.68,.78],[5,.82,.58]])for(let i=0;i<n;i++){
    const x=.17+.66*(i+.5+(r()-.5)*.5)/n,out=(x-.5)*.86
    twig(p,r,[x,.012],PI/2-out+(r()-.5)*.14,long*(.70+.30*r())*(1-.35*abs(x-.5)),{curl:out*.9+(r()-.5)*.5,light:light+(r()-.5)*.1,needle:.074,bed:0})
  }
  for(let i=0;i<22;i++)heap(p,[.08+.84*r(),.02+.10*r()],.05+.05*r(),.5+.4*r())
}

function place(data,p,[left,bottom]){
  for(let y=0;y<HALF;y++)for(let x=0;x<HALF;x++){
    const k=y*HALF+x,i=4*((bottom*SIDE+y)*SIDE+left*SIDE+x)
    data[i]=round(255*min(1,p.light[k]))
    data[i+1]=round(255*p.tip[k])
    data[i+2]=round(255*p.snow[k])
    data[i+3]=round(255*p.cover[k])
  }
}
export function paintNeedles(){
  const data=new Uint8Array(SIDE*SIDE*4),paint={frond:p=>frond(p,4961,7,.47,.98),spray:p=>frond(p,1224,4,.40,.80),clump:p=>clump(p,2512),drape:p=>drape(p,612)}
  for(const [name,brush] of Object.entries(paint)){
    const p=plate()
    brush(p)
    place(data,p,cells[name])
  }
  return data
}
// One sheet for every tree, kept for the life of the page.
let sheet
export function needleSheet(){
  if(sheet)return sheet
  sheet=new DataTexture(paintNeedles(),SIDE,SIDE,RGBAFormat)
  sheet.magFilter=LinearFilter
  sheet.minFilter=LinearMipmapLinearFilter
  sheet.generateMipmaps=true
  sheet.anisotropy=4
  sheet.userData.shared=true
  sheet.needsUpdate=true
  return sheet
}
