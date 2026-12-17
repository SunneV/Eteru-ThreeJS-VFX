import test from 'node:test'
import assert from 'node:assert/strict'
import {createGif} from '../src/export/gif.js'

// A small independent reader exercises GIF code-width changes, clear codes,
// local tables and sub-block boundaries without relying on WebGL or a browser.
async function decode(blob){
  assert.equal(blob.type,'image/gif')
  const src=new Uint8Array(await blob.arrayBuffer())
  let cursor=0
  const get=()=>src[cursor++]
  const short=()=>get()+256*get()
  const take=n=>src.slice(cursor,cursor+=n)
  const text=n=>String.fromCharCode(...take(n))
  assert.equal(text(6),'GIF89a')
  const width=short(),height=short(),packed=get()
  take(2)
  if(packed&128)take(3*(2<<(packed&7)))
  const frames=[]
  let loop=null,flags=0,delay=0,transparent=0
  while(true){
    const tag=get()
    if(tag===0x3b)break
    if(tag===0x21){
      const ext=get()
      if(ext===254){
        assert.equal(text(get()),'Eteru-ThreeJS-VFX by SunneV')
      }else if(ext===255){
        assert.equal(text(get()),'NETSCAPE2.0')
        assert.equal(get(),3);assert.equal(get(),1);loop=short()
      }else{
        assert.equal(ext,249);assert.equal(get(),4)
        flags=get();delay=short();transparent=get()
      }
      assert.equal(get(),0)
      continue
    }
    assert.equal(tag,0x2c)
    assert.equal(short()+short(),0)
    assert.equal(short(),width);assert.equal(short(),height)
    const local=get()
    assert.ok(local&128)
    const palette=take(3*(2<<(local&7)))
    const min=get(),clear=1<<min,end=clear+1
    let bits=min+1,offset=0,clears=0,prior
    const bytes=[],table=Array.from({length:clear},(_,i)=>[i])
    for(let n=get();n;n=get())bytes.push(...take(n))
    const pixels=[]
    while(true){
      let code=0
      assert.ok(offset+bits<=bytes.length*8)
      for(let j=0;j<bits;j++,offset++)code|=((bytes[offset>>3]>>(offset%8))&1)<<j
      if(code===end)break
      if(code===clear){
        bits=min+1;table.length=end+1;prior=null;clears++
        continue
      }
      const entry=code===table.length?prior.concat(prior[0]):table[code]
      assert.ok(entry)
      for(const index of entry){
        const p=3*index
        assert.ok(p+2<palette.length)
        pixels.push(palette[p],palette[p+1],palette[p+2],(flags&1)&&index===transparent?0:255)
      }
      if(prior&&table.length<4096){
        table.push(prior.concat(entry[0]))
        if(table.length===1<<bits&&bits<12)bits++
      }
      prior=entry
    }
    assert.equal(pixels.length,width*height*4)
    frames.push({pixels:Uint8ClampedArray.from(pixels),delay,flags,clears})
  }
  assert.equal(cursor,src.length)
  return {frames,loop,width,height}
}

test('GIF round trip preserves exact colors, per-frame delays and the transparency cutoff',async()=>{
  const gif=createGif(3,1,{loop:false,transparent:true})
  const bytes=new Uint8ClampedArray([255,1,1,127,245,0,45,128,245,0,44,255])
  gif.add(bytes,4)
  bytes.fill(0);gif.add(bytes,7)
  const result=gif.finish()
  assert.equal(result,gif.finish())
  const {loop,frames}=await decode(result)
  assert.equal(loop,null)
  assert.equal(frames.length,2)
  assert.equal(frames[0].flags,9)
  assert.deepEqual(frames.map(f=>f.delay),[4,7])
  assert.deepEqual([...frames[0].pixels],[0,0,0,0,245,0,45,255,245,0,44,255])
  assert.deepEqual(frames[1].pixels,bytes)
  assert.throws(()=>gif.add(bytes,1),/finished/)
})

test('GIF LZW handles repeated strings, width transitions and full dictionary resets',async()=>{
  const gif=createGif(320,196)
  const pixels=new Uint8ClampedArray(320*196*4)
  let seed=5
  for(let i=0;i<pixels.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const z=i<30000?0:seed>>>24
    pixels.set([z,255-z,z,255],i)
  }
  gif.add(pixels,5)
  const {loop,frames}=await decode(gif.finish())
  assert.equal(loop,0)
  assert.ok(frames[0].clears>2)
  assert.deepEqual(frames[0].pixels,pixels)
})

test('adaptive GIF colors approximate RGB gradients and encoding is deterministic',async()=>{
  const w=104,h=78
  const pixels=new Uint8ClampedArray(w*h*4)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    pixels.set([255*x/(w-1),255*y/(h-1),124*(x/w+y/h),255],4*(x+y*w))
  }
  const exportOnce=()=>{
    const gif=createGif(w,h)
    gif.add(pixels,5)
    return gif.finish()
  }
  const a=exportOnce(),b=exportOnce()
  assert.deepEqual(new Uint8Array(await a.arrayBuffer()),new Uint8Array(await b.arrayBuffer()))
  const {frames}=await decode(a)
  let error=0
  for(let i=0;i<pixels.length;i++)error+=Math.abs(pixels[i]-frames[0].pixels[i])
  assert.ok(error/(w*h*3)<7)
})
test('GIF input validation catches bad dimensions, buffers and empty animations',()=>{
  assert.throws(()=>createGif(0,1),RangeError)
  assert.throws(()=>createGif(1,65536),RangeError)
  const gif=createGif(1,1)
  assert.throws(()=>gif.finish(),/frame/)
  assert.throws(()=>gif.add(new Uint8ClampedArray(3),1),RangeError)
  assert.throws(()=>gif.add(new Uint8ClampedArray(4),NaN),RangeError)
})
