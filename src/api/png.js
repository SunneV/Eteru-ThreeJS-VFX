import {crc32} from '../export/archive.js'

// RGBA8 PNG encoder for Node and browsers (CompressionStream, no DOM).
// Rows pick the filter with the smallest absolute sum, like most encoders.
const paeth=(a,b,c)=>{
  const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c)
  return pa<=pb&&pa<=pc?a:pb<=pc?b:c
}
function filtered(data,width,height){
  const stride=width*4,out=new Uint8Array((stride+1)*height),line=new Uint8Array(stride)
  for(let y=0;y<height;y++){
    const row=y*stride,prev=row-stride
    let best=-1,score=Infinity
    for(let f=0;f<5;f++){
      let sum=0
      for(let i=0;i<stride;i++){
        const x=data[row+i],a=i>=4?data[row+i-4]:0,b=y?data[prev+i]:0,c=y&&i>=4?data[prev+i-4]:0
        const v=(x-(f===0?0:f===1?a:f===2?b:f===3?(a+b)>>1:paeth(a,b,c)))&255
        line[i]=v;sum+=v<128?v:256-v
        if(sum>=score)break
      }
      if(sum<score){score=sum;best=f;out.set(line,y*(stride+1)+1)}
    }
    out[y*(stride+1)]=best
  }
  return out
}
function chunk(type,body){
  const bytes=new Uint8Array(12+body.length),view=new DataView(bytes.buffer)
  view.setUint32(0,body.length)
  for(let i=0;i<4;i++)bytes[4+i]=type.charCodeAt(i)
  bytes.set(body,8)
  view.setUint32(8+body.length,crc32(bytes.subarray(4,8+body.length)))
  return bytes
}
export async function encodePng({width,height,data}){
  if(!(width>0&&height>0&&data?.length===width*height*4))throw Error('PNG needs width × height × 4 bytes of RGBA')
  const stream=new Blob([filtered(data,width,height)]).stream().pipeThrough(new CompressionStream('deflate'))
  const packed=new Uint8Array(await new Response(stream).arrayBuffer())
  const head=new Uint8Array(13),view=new DataView(head.buffer)
  view.setUint32(0,width);view.setUint32(4,height);head[8]=8;head[9]=6
  const parts=[Uint8Array.of(137,80,78,71,13,10,26,10),chunk('IHDR',head),chunk('IDAT',packed),chunk('IEND',new Uint8Array(0))]
  const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0))
  let at=0
  for(const p of parts){out.set(p,at);at+=p.length}
  return out
}
// Width and height of a PNG without decoding it.
export function pngSize(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  return {width:view.getUint32(16),height:view.getUint32(20)}
}
// RGBA8 (colour type 6, 8 bit, no interlace) PNG decoder, e.g. for atlases.
export async function decodePng(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),{width,height}=pngSize(bytes)
  if(bytes[24]!==8||bytes[25]!==6||bytes[28]!==0)throw Error('Only 8-bit RGBA PNG without interlace is supported')
  const parts=[]
  for(let at=8;at<bytes.length;){
    const length=view.getUint32(at),type=String.fromCharCode(...bytes.subarray(at+4,at+8))
    if(type==='IDAT')parts.push(bytes.subarray(at+8,at+8+length))
    if(type==='IEND')break
    at+=12+length
  }
  const stream=new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))
  const raw=new Uint8Array(await new Response(stream).arrayBuffer())
  const stride=width*4,data=new Uint8Array(stride*height)
  for(let y=0;y<height;y++){
    const f=raw[y*(stride+1)],row=y*stride,src=y*(stride+1)+1
    for(let i=0;i<stride;i++){
      const a=i>=4?data[row+i-4]:0,b=y?data[row-stride+i]:0,c=y&&i>=4?data[row-stride+i-4]:0
      data[row+i]=(raw[src+i]+(f===0?0:f===1?a:f===2?b:f===3?(a+b)>>1:paeth(a,b,c)))&255
    }
  }
  return {width,height,data}
}
