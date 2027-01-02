import {base64} from './rbxmx.js'

// StringValue payload, separate from executable Luau. Each node stays
// below Studio's string limit, even after the 4/3 expansion to base64.
export function blocks(frames){
  const nodes=[],block=new Uint8Array(120000)
  let pos=0
  function flush(){
    const data:Uint8Array & {toBase64?:()=>string}=block.subarray(0,pos)
    const value=data.toBase64?.()??base64(data)
    nodes.push({class:'StringValue',name:'Data'+(nodes.length+1),properties:{Value:{string:value}}})
    pos=0
  }
  for(const frame of frames){
    for(let i=0;i<frame.length;){
      const size=Math.min(frame.length-i,block.length-pos)
      block.set(frame.subarray(i,i+size),pos)
      pos+=size
      i+=size
      if(pos===block.length)flush()
    }
  }
  if(pos)flush()
  return nodes
}
