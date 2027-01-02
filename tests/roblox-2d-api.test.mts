import test from 'node:test'
import assert from 'node:assert/strict'
import {exportDoc,pngSize,resolve} from '../src/api/index.js'

test('explicit 2D bakes the native phoenix, keeps its seed and sizes a selected range',async()=>{
  const doc={...await resolve('fx:419'),seed:834}
  let requested=0
  const frames=async({times,width,height,transparent,matte,settings})=>{
    assert.equal(settings.seed,doc.seed)
    assert.equal(transparent,true)
    assert.equal(matte,true)
    assert.ok(times.length*width*height*4<=32*1024**2,'bounded capture batch')
    if(width===height)requested+=times.length
    const data=new Uint8Array(width*height*4)
    data.set([80,175,238,240],4*(Math.floor(height/2)*width+Math.floor(width/2)))
    return times.map(()=>({width,height,data}))
  }
  const export2d=options=>exportDoc(doc,'roblox',{unpack:true,robloxMode:'2d',frames,...options})
  const full=await export2d({columns:8})
  assert.equal(requested,full.spec.frames)
  assert.ok(full.files.some(f=>f.name.endsWith('/EteruEffect.rbxmx')))
  assert.ok(!full.files.some(f=>f.name.endsWith('/EteruPhoenix.rbxmx')))
  requested=0
  const clip=await export2d({range:[.4,.405],interpolate:false})
  assert.equal(clip.spec.columns,2)
  assert.equal(clip.spec.size,512)
  assert.equal(clip.spec.interpolate,false)
  assert.equal(requested,clip.spec.frames)
  const [image]=clip.files.filter(f=>f.name.endsWith('.png'))
  assert.deepEqual(pngSize(image.data),{width:1024,height:1024})
})
