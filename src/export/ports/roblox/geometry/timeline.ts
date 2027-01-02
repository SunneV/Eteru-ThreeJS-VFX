// Keep a direct seek table. Each pose has a 16-byte coordinate frame,
// followed by complete, active motion islands in the fixed mesh order.
// A zero-alpha corner of a visible triangle stays in the same island.
export function timeline(sets,frames,prefix){
  const starts=new Uint32Array(frames).fill(16),ranges=[]
  let at=16
  const stride=1+Math.ceil(frames/2)
  for(const set of sets){
    for(let i=0,prev=0;i<set[0];i++){
      const cursor=1+stride*i
      const end=set[cursor],length=(end-prev)*10
      const flags=new Uint8Array(frames)
      for(let f=0;f<frames;f++){
        // Read words as numbers so the transport is little endian on any host.
        flags[f]=(set[cursor+1+(f>>1)]>>(8*(f&1)))&255
        if(flags[f])starts[f]+=length
      }
      ranges.push({at,length,flags})
      at+=length
      prev=end
    }
  }
  let bytes=prefix+4*frames
  for(let i=0;i<frames;i++){
    const n=starts[i]
    starts[i]=bytes
    bytes+=n
  }
  function encode(poses){
    const table=new Uint8Array(4*frames),view=new DataView(table.buffer)
    const blocks=[table]
    for(let f=0;f<frames;f++){
      view.setUint32(f*4,starts[f],true)
      const input=poses[f],size=(starts[f+1]??bytes)-starts[f]
      if(size===input.length){blocks.push(input);continue}
      const pose=new Uint8Array(size)
      pose.set(input.subarray(0,16))
      let cursor=16
      for(const row of ranges)if(row.flags[f]){
        pose.set(input.subarray(row.at,row.at+row.length),cursor)
        cursor+=row.length
      }
      blocks.push(pose)
    }
    return blocks
  }
  return {bytes,encode}
}
