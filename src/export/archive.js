// Deterministic ZIP32 shared by the Node release builder and the browser.
// The browser appends a project without inflating the source archive.
const crcTable=Uint32Array.from({length:256},(_,i)=>{
  let n=i
  for(let j=0;j<8;j++)n=n&1?0xedb88320^(n>>>1):n>>>1
  return n
})
export function crc32(bytes){
  let n=0xffffffff
  for(const byte of bytes)n=crcTable[(n^byte)&255]^(n>>>8)
  return (n^0xffffffff)>>>0
}
const enc=new TextEncoder()
const view=bytes=>new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
const asBytes=value=>typeof value==='string'?enc.encode(value):value

export function zip(entries,source){
  const files=[],directory=[]
  let count=0,size=0,offset=0
  if(source){
    // Release ZIPs never contain an archive comment or span multiple disks.
    const old=view(source),end=source.length-22
    if(end<0||old.getUint32(end,true)!==0x06054b50)throw Error('Invalid source archive')
    count=old.getUint16(end+10,true)
    size=old.getUint32(end+12,true)
    offset=old.getUint32(end+16,true)
    if(offset+size!==end)throw Error('Invalid directory offset')
    files.push(source.subarray(0,offset))
    directory.push(source.subarray(offset,end))
  }
  for(const {name,data,compressed} of entries){
    const path=enc.encode(name),bytes=asBytes(data)
    if(path.length>65535||name.startsWith('/')||/(?:^|\/)\.\.(?:\/|$)/.test(name))throw Error('Invalid filename')
    const packed=compressed&&compressed.length<bytes.length?compressed:bytes
    const h=new DataView(new ArrayBuffer(30)),d=new DataView(new ArrayBuffer(46))
    h.setUint32(0,0x04034b50,true)
    h.setUint16(4,20,true)
    h.setUint16(6,0x800,true)
    h.setUint16(8,packed===bytes?0:8,true)
    h.setUint16(12,0x5c21,true)
    h.setUint32(14,crc32(bytes),true)
    h.setUint32(18,packed.length,true)
    h.setUint32(22,bytes.length,true)
    h.setUint16(26,path.length,true)
    d.setUint32(0,0x02014b50,true)
    d.setUint16(4,20,true)
    new Uint8Array(d.buffer).set(new Uint8Array(h.buffer,4),6)
    d.setUint32(42,offset,true)
    files.push(h.buffer,path,packed)
    directory.push(d.buffer,path)
    offset+=30+path.length+packed.length
    size+=46+path.length
    count++
  }
  if(count>=65535||size+offset>=0xffffffff)throw Error('ZIP32 size exceeded')
  const end=new DataView(new ArrayBuffer(22))
  end.setUint32(0,0x06054b50,true)
  end.setUint16(8,count,true)
  end.setUint16(10,count,true)
  end.setUint32(12,size,true)
  end.setUint32(16,offset,true)
  return new Blob([...files,...directory,end.buffer],{type:'application/zip'})
}

export function projectArchive(source,project){
  const length=view(source).getUint16(26,true)
  const name=new TextDecoder().decode(source.subarray(30,30+length)).split('/')[0]
  if(!/^Eteru-ThreeJS-VFX-\d{4}\.\d{2}\.\d+$/.test(name))throw Error('Invalid Eteru-ThreeJS-VFX archive')
  return {file:zip([{name:name+'/project.json',data:project}],source),name:name+'.zip'}
}
