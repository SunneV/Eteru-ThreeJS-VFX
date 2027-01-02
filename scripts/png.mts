// Minimal 8-bit RGBA PNG writer and reader for the pixel harness.
import {crc32,deflateSync,inflateSync} from 'node:zlib'
import {unfilterRGBA} from '../src/export/png.js'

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
  if(file.length<33||file.toString('hex',0,8)!=='89504e470d0a1a0a')throw Error('Invalid PNG header')
  let width=0,height=0,offset=8
  const parts=[]
  let end=false
  while(offset<file.length){
    const length=file.readUInt32BE(offset),type=file.toString('latin1',offset+4,offset+8)
    if(offset+length+12>file.length||crc32(file.subarray(offset+4,offset+8+length))!==file.readUInt32BE(offset+8+length))
      throw Error('Invalid PNG chunk '+type)
    const data=file.subarray(offset+8,offset+8+length)
    if(type==='IHDR'){
      width=data.readUInt32BE(0);height=data.readUInt32BE(4)
      if(length!==13||data[8]!==8||data[9]!==6||data[10]||data[11]||data[12])throw Error('Only 8-bit RGBA PNG without interlace')
    }
    if(type==='IDAT')parts.push(data)
    if(type==='IEND'){end=true;break}
    offset+=12+length
  }
  if(!end||!width||!height||!parts.length)throw Error('Incomplete PNG image')
  const stride=width*4,size=(stride+1)*height
  const raw=inflateSync(Buffer.concat(parts),{maxOutputLength:size})
  return {width,height,rgba:unfilterRGBA(raw,width,height)}
}
