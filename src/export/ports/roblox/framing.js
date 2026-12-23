// The picture of a flipbook is square, an effect seldom is: a bolt flies in
// from one side and bursts at the other. So the take is drawn wide, then one
// square is cut out for all pictures that holds what is seen of it, and its
// borders fade. A particle with a hard edge would show the frame.
const WIDE=16/9,DETAIL=2,MARGIN=.07,LOST=.002,FADE=.07
export const wideFrame=side=>({height:side*DETAIL,width:Math.round(side*DETAIL*WIDE/2)*2})
const held=x=>x<0?0:x>1?1:x,soft=x=>{const u=held(x);return u*u*(3-2*u)}

// Where the light lies along one axis, without the last grains of it.
function reach(sums){
  const total=sums.reduce((a,b)=>a+b,0)
  if(!total)return [0,sums.length]
  let from=0,to=sums.length,lost=0
  while((lost+=sums[from])<total*LOST)from++
  lost=0
  while((lost+=sums[to-1])<total*LOST)to--
  return [from,to]
}
// The square for the whole take, in pixels of the wide picture.
export function squareOf(list,{width,height}){
  const across=new Float64Array(width),down=new Float64Array(height)
  for(const {data} of list)for(let y=0;y<height;y+=2)for(let x=0;x<width;x+=2){
    const a=data[(y*width+x)*4+3]
    if(a>12){across[x]+=a*a;down[y]+=a*a}
  }
  const [left,right]=reach(across),[top,bottom]=reach(down)
  const size=Math.round(Math.min(width,Math.max(height/DETAIL,(right-left)*(1+2*MARGIN),(bottom-top)*(1+2*MARGIN))))
  const place=(middle,span)=>size<span?Math.min(span-size,Math.max(0,Math.round(middle-size/2))):Math.round((span-size)/2)
  return {size,x:place((left+right)/2,width),y:place((top+bottom)/2,height)}
}
function cut({data},{width,height},{size,x:x0,y:y0},side){
  const out=new Uint8Array(side*side*4),step=size/side
  const border=(x,y)=>soft(Math.min(x,width-x)/(FADE*height))*soft(Math.min(y,height-y)/(FADE*height))
  const rim=(i,j)=>soft((Math.min(i,side-1-i)+.5)/(FADE*side))*soft((Math.min(j,side-1-j)+.5)/(FADE*side))
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
    const ax=x0+i*step,bx=ax+step,ay=y0+j*step,by=ay+step
    let r=0,g=0,b=0,a=0
    for(let y=Math.max(0,Math.floor(ay));y<by&&y<height;y++)for(let x=Math.max(0,Math.floor(ax));x<bx&&x<width;x++){
      const o=(y*width+x)*4,w=(Math.min(bx,x+1)-Math.max(ax,x))*(Math.min(by,y+1)-Math.max(ay,y))*data[o+3]
      r+=w*data[o];g+=w*data[o+1];b+=w*data[o+2];a+=w
    }
    if(!a)continue
    const o=(j*side+i)*4
    out[o]=r/a+.5;out[o+1]=g/a+.5;out[o+2]=b/a+.5
    out[o+3]=a/(step*step)*border((ax+bx)/2,(ay+by)/2)*rim(i,j)+.5
  }
  return {width:side,height:side,data:out}
}
// frame: how large the square is and how high its middle lies, where 1 is the
// height of the picture that the camera takes.
export function framed(list,side){
  const wide=wideFrame(side),square=squareOf(list,wide)
  return {list:list.map(picture=>cut(picture,wide,square,side)),
    frame:{size:square.size/wide.height,middle:1-(square.y+square.size/2)/wide.height}}
}
