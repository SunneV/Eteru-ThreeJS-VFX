import {lift,sharpenTile} from './matte.js'
import {SHEET} from './rules.js'

// The picture of a flipbook is square and small, an effect seldom fills one: a
// bolt flies in from one side and bursts at the other. So a glance from a wide
// angle finds the square that holds what is seen of the whole take. Then only
// that square is drawn, large, and made small. Its borders fade: a particle
// with a hard edge would show the frame.
//
// A window says which square of the view the camera draws: its middle from the
// middle of the view, to the right and down, and its size, where 1 is the
// height of what the editor shows.
const GLANCE={width:426,height:240,window:{x:0,y:0,size:2.4}}
// Limit the working target even for a 512 px cell. Two samples along
// either axis at that size need the same buffer as four for a 256 px cell.
const validSide=side=>Number.isInteger(side)&&side>0&&side<=SHEET/2
const detailFor=side=>Math.min(4,Math.floor(SHEET/side))
const MARGIN=.08,LOST=.002,FADE=.07,LEAST=.4,MOST=2.1
const held=x=>x<0?0:x>1?1:x,soft=x=>{const u=held(x);return u*u*(3-2*u)}
// What the camera sees when a capture does not say it: metres from the lower to
// the upper border, and where the ground under the effect lies, from the top
// left corner, where 1 is the height of the picture.
const viewOf=({x,y,size})=>({height:8.9*size,origin:[.5-x/size,.5+(.29-y)/size]})

// Where the light lies along one axis, without the last grains of it.
function reach(sums){
  const total=sums.reduce((a,b)=>a+b,0)
  if(!total)return null
  let from=0,to=sums.length,lost=0
  while((lost+=sums[from])<total*LOST)from++
  lost=0
  while((lost+=sums[to-1])<total*LOST)to--
  return [from,to]
}
// Accumulate the glance directly. A long clip only needs the two
// histograms in memory, even when it samples nearly a hundred frames.
function survey({width,height,window}){
  const across=new Float64Array(width),down=new Float64Array(height)
  function include({data}){
    for(let j=0;j<height;j++)for(let i=0;i<width;i++){
      const a=data[(j*width+i)*4+3]
      if(a>12){across[i]+=a*a;down[j]+=a*a}
    }
  }
  return {include,fit:()=>fit(across,down,window)}
}
export function windowOf(list,glance=GLANCE){
  const frame=survey(glance)
  for(const picture of list)frame.include(picture)
  return frame.fit()
}
function fit(across,down,{x,y,size}){
  const width=across.length,height=down.length
  const h=reach(across),v=reach(down)
  if(!h)return {x:0,y:0,size:1}
  // Of a take that is larger still, keep what the editor shows, and a little more.
  let round=false
  const [left,right,top,bottom]=[[h,width,x,.9],[v,height,y,1]].flatMap(([ends,span,middle,seen])=>{
    const [a,b]=ends.map(p=>middle+(p-span/2)*size/height)
    if((b-a)*(1+2*MARGIN)<=MOST)return [a,b]
    round=true
    return [Math.max(a,-seen),Math.min(b,seen)]
  })
  const side=Math.min(MOST,Math.max(LEAST,(1+2*MARGIN)*Math.max(right-left,bottom-top)))
  return {x:(left+right)/2,y:(top+bottom)/2,size:side,round}
}
// Use the same one-dimensional falloff on both axes. For a round cut,
// cache the squared distances along each axis instead.
function feather(data,side,round){
  const edge=new Float64Array(side)
  for(let i=0;i<side;i++)edge[i]=round?(i+.5-side/2)**2:soft((Math.min(i,side-1-i)+.5)/(FADE*side))
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const a=4*(j*side+i)+3
    if(!data[a])continue
    data[a]*=round?soft((1-Math.sqrt(edge[i]+edge[j])*2/side)/.4):edge[i]*edge[j]
  }
}
// One tile from a square picture that is two to four times as large. round: the light
// goes on beyond the square, so it fades in a circle that shows no corners.
export function tile({data},side,round=false,copy?){
  const detail=detailFor(side),n=side*detail
  if(!validSide(side)||data.length!==4*n*n)throw Error('Incorrect flipbook frame dimensions')
  const out=new Uint8Array(side*side*4)
  const samples=detail*detail
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    let r=0,g=0,b=0,a=0
    for(let y=j*detail;y<(j+1)*detail;y++)for(let x=i*detail;x<(i+1)*detail;x++){
      const o=(y*n+x)*4,w=data[o+3]
      r+=w*data[o];g+=w*data[o+1];b+=w*data[o+2];a+=w
    }
    if(!a)continue
    const o=(j*side+i)*4
    out[o]=r/a+.5;out[o+1]=g/a+.5;out[o+2]=b/a+.5
    out[o+3]=a/samples+.5
  }
  lift(out)
  if(side<384)sharpenTile(out,side,copy)
  feather(out,side,round)
  return {width:side,height:side,data:out}
}
// The pictures of a take for a particle. draw(times, {width, height, window},
// each) draws RGBA8 pictures with a matte for Roblox, hands them to each and
// gives {list, view}: what each made of them, and what the camera saw.
// frame, in metres: how wide the square is, and where its middle lies seen from
// the ground under the effect.
export async function fitted(draw,times,side){
  if(!times.length||!validSide(side))throw Error('Invalid Roblox capture')
  const last=times.length-1,count=Math.min(96,Math.max(32,Math.ceil(times.length/8)))
  const glances=[...new Set(Array.from({length:count},(_,i)=>times[Math.round(i/(count-1)*last)]))]
  const frame=survey(GLANCE)
  await draw(glances,GLANCE,frame.include)
  const window=frame.fit(),copy=side<384?new Uint8Array(side*side*4):null
  const n=side*detailFor(side),{list,view=viewOf(window)}=await draw(times,{width:n,height:n,window},picture=>tile(picture,side,window.round,copy))
  const {height,origin:[x,y]}=view
  return {list,frame:{width:height,across:(.5-x)*height,up:(y-.5)*height}}
}
