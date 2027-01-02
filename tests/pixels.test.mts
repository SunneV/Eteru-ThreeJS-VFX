import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {compareShots} from '../scripts/pixels.mjs'
import {encodePNG,decodePNG} from '../scripts/png.mjs'
import {encodePng,decodePng,unfilterRGBA} from '../src/export/png.js'

async function fixture(t){
  const root=await mkdtemp(path.join(os.tmpdir(),'vfx-pixels-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  const [base,next,out]=['base','next','out'].map(name=>path.join(root,name))
  const shot={id:1,kind:'dust',look:'toon',time:.41,file:'00001-toon-41.png'}
  const index={shots:[shot],size:[10,10],gpu:{renderer:'Test GPU'},browser:'Test Browser',view:'normal',errors:[]}
  const save=(dir,meta?)=>writeFile(path.join(dir,'index.json'),JSON.stringify({...index,...meta}))
  const image=(dir,rgba)=>{
    const data=new Uint8Array(10*10*4)
    data.set(rgba)
    return writeFile(path.join(dir,shot.file),encodePNG(10,10,data))
  }
  for(const dir of [base,next]){
    await mkdir(dir)
    await save(dir)
    await image(dir,[7,11,13,255])
  }
  return {shot,index:meta=>save(next,meta),pixels:rgba=>image(next,rgba),
    check:async(exact=true)=>(await compareShots(base,next,out,{exact})).summary}
}

test('exact image comparison catches a single alpha step without changing the historical RGB tolerance',async t=>{
  const {check,pixels}=await fixture(t)
  assert.equal((await check()).pass,true)
  await pixels([7,11,13,254])
  const alpha=await check()
  assert.deepEqual([alpha.pass,alpha.changed,alpha.changedRGBA,alpha.changedPixels,alpha.maxAlpha],[false,0,1,1,1])
  assert.equal((await check(false)).pass,true)
  await pixels([8,12,13,255])
  const rgb=await check(false)
  assert.deepEqual([rgb.pass,rgb.exactMatch,rgb.changedPixels,rgb.changedChannels],[true,false,1,2])
  await pixels([10,11,13,255])
  assert.equal((await check(false)).pass,false)
})

test('matching pixels alone cannot certify different render settings, sample sets or broken pages',async t=>{
  const {index,shot,check}=await fixture(t)
  const other={...shot,id:2,file:'00002-toon-41.png'}
  for(const metadata of [{errors:['renderer failed']},{browser:'Other'},{gpu:{}},{view:'cinema'},
    {shots:[other]},{shots:[shot,other]}]){
    await index(metadata)
    assert.equal((await check()).pass,false)
  }
  for(const [metadata,reason] of [[{shots:[]},/Empty/],[{shots:[shot,shot]},/Duplicate/],
    [{shots:[{...shot,file:'../image.png'}]},/filename/],[{size:[2,1]},/size/]]){
    await index(metadata)
    await assert.rejects(check(),reason)
  }
})

test('synchronous and browser PNG decoders agree on filtered rows and reject corrupted data',async()=>{
  const width=7,height=11
  const data=Uint8Array.from({length:width*height*4},(_,i)=>(i*31+i*i)%256)
  const png=encodePNG(width,height,data)
  assert.deepEqual((await decodePng(png)).data,data)
  assert.deepEqual(decodePNG(Buffer.from(await encodePng({width,height,data}))).rgba,data)
  assert.throws(()=>decodePNG(png.subarray(0,-12)),/Incomplete/)
  png[30]^=1
  assert.throws(()=>decodePNG(png),/chunk/)
  assert.throws(()=>unfilterRGBA(Uint8Array.of(5,1,2,3,4),1,1),/filter/)
  assert.throws(()=>unfilterRGBA(Uint8Array.of(0,1,2,3),1,1),/rows/)
})
