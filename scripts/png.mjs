// Minimal 8-bit RGBA PNG writer and reader for the pixel harness.
import {crc32,deflateSync,inflateSync} from 'node:zlib'

function chunk(type,data){
  const out=Buffer.alloc(12+data.length)
  out.writeUInt32BE(data.length,0)
  out.write(type,4,'latin1')
  data.copy(out,8)
  out.writeUInt32BE(crc32(out.subarray(4,8+data.length)),8+data.length)
  return out
}
export function encodePNG(width,height,rgba){
  const header=Buffer.alloc(13)
  header.writeUInt32BE(width,0);header.writeUInt32BE(height,4)
  header[8]=8;header[9]=6
  const raw=Buffer.alloc((width*4+1)*height)
  for(let y=0;y<height;y++)Buffer.from(rgba.buffer,rgba.byteOffset+y*width*4,width*4).copy(raw,y*(width*4+1)+1)
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
}
export function decodePNG(file){
  let width=0,height=0,offset=8
  const parts=[]
  while(offset<file.length){
    const length=file.readUInt32BE(offset),type=file.toString('latin1',offset+4,offset+8)
    const data=file.subarray(offset+8,offset+8+length)
    if(type==='IHDR'){
      width=data.readUInt32BE(0);height=data.readUInt32BE(4)
      if(data[8]!==8||data[9]!==6||data[12])throw Error('Only 8-bit RGBA PNG without interlace')
    }
    if(type==='IDAT')parts.push(data)
    offset+=12+length
  }
  const raw=inflateSync(Buffer.concat(parts)),stride=width*4,out=new Uint8Array(stride*height)
  for(let y=0;y<height;y++){
    const filter=raw[y*(stride+1)],row=raw.subarray(y*(stride+1)+1,(y+1)*(stride+1))
    for(let x=0;x<stride;x++){
      const a=x>=4?out[y*stride+x-4]:0,b=y?out[(y-1)*stride+x]:0,c=x>=4&&y?out[(y-1)*stride+x-4]:0
      const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c)
      const pred=[0,a,b,(a+b)>>1,pa<=pb&&pa<=pc?a:pb<=pc?b:c][filter]
      out[y*stride+x]=(row[x]+pred)&255
    }
  }
  return {width,height,rgba:out}
}
