const FONT_5X7={
  '0':[0x0e,0x11,0x13,0x15,0x19,0x11,0x0e],'1':[0x04,0x0c,0x04,0x04,0x04,0x04,0x0e],
  '2':[0x0e,0x11,0x01,0x06,0x08,0x10,0x1f],'3':[0x1f,0x02,0x04,0x06,0x01,0x11,0x0e],
  '4':[0x02,0x06,0x0a,0x12,0x1f,0x02,0x02],'5':[0x1f,0x10,0x1e,0x01,0x01,0x11,0x0e],
  '6':[0x06,0x08,0x10,0x1e,0x11,0x11,0x0e],'7':[0x1f,0x01,0x02,0x04,0x08,0x08,0x08],
  '8':[0x0e,0x11,0x11,0x0e,0x11,0x11,0x0e],'9':[0x0e,0x11,0x11,0x0f,0x01,0x02,0x0c],
  '.':[0x00,0x00,0x00,0x00,0x00,0x0c,0x0c],'s':[0x00,0x00,0x0f,0x10,0x0e,0x01,0x1e],
  '#':[0x0a,0x0a,0x1f,0x0a,0x1f,0x0a,0x0a],' ':[0,0,0,0,0,0,0]
}
// Decode each glyph once into contiguous runs of lit pixels.
const glyphs=new Map(Object.entries(FONT_5X7).map(([char,rows])=>{
  const runs=[]
  rows.forEach((bits,row)=>{
    let start=-1
    for(let col=0;col<=5;col++){
      const on=col<5&&(bits>>(4-col))&1
      if(on&&start<0)start=col
      if(!on&&start>=0){runs.push([row,start,col]);start=-1}
    }
  })
  return [char,runs]
}))

export function stampLabel(frame,label){
  const {width,height,data}=frame
  const scale=width>=256?2:1
  const text=String(label)
  const padX=4*scale,padY=3*scale,charW=6*scale,charH=7*scale
  const boxW=Math.min(width-4,text.length*charW+padX*2),boxH=Math.min(height-4,charH+padY*2)
  const x0=4,y0=4
  for(let y=y0;y<y0+boxH;y++){
    for(let x=x0;x<x0+boxW;x++){
      const o=(y*width+x)*4
      data[o]=Math.round(data[o]*0.32+12)
      data[o+1]=Math.round(data[o+1]*0.32+16)
      data[o+2]=Math.round(data[o+2]*0.32+22)
      data[o+3]=Math.max(data[o+3],210)
    }
  }
  for(let ci=0;ci<text.length;ci++){
    const runs=glyphs.get(text[ci])
    const gx=x0+padX+ci*charW
    if(gx>=width)break
    if(!runs)continue
    for(const [row,start,end] of runs){
      const left=gx+start*scale,right=Math.min(width,gx+end*scale)
      if(left>=right)continue
      const y=y0+padY+row*scale
      paint(data,width,height,y,left,right)
      if(scale===2)paint(data,width,height,y+1,left,right)
    }
  }
}

function paint(data,width,height,y,left,right){
  if(y>=height)return
  const stop=(y*width+right)*4
  for(let i=(y*width+left)*4;i<stop;i+=4){
    data[i]=255;data[i+1]=232;data[i+2]=176;data[i+3]=255
  }
}
