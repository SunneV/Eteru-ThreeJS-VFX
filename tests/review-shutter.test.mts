import test from 'node:test'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {createRenderer} from '../mcp/render/browser.mjs'
import {exposure,shutterSpan} from '../mcp/render/shutter.js'
import {catalog} from '../scripts/review/prepare.mjs'
import {sequence} from '../scripts/review/sequence.mjs'
import {defaultState} from '../src/api/state.js'

const samples=(t,shutter)=>{
  const frames=[]
  exposure(t,shutter,(time,x,y)=>frames.push([time-t,x,y]))
  return frames
}
test('the shutter is centered in time and space and does not skew fast motion',()=>{
  const seconds=.4/60
  const frames=samples(1,{seconds,cuts:[0,2]})
  assert.equal(frames.length,8)
  for(const [i,row] of frames.entries()){
    assert.ok(Math.abs(row[0])<seconds*.5)
    assert.ok(Math.abs(row[1])<.5&&Math.abs(row[2])<.5)
    if(i)assert.ok(Math.abs(row[0]-frames[i-1][0]-seconds/8)<1e-12)
  }
  for(const axis of [0,1,2]){
    assert.equal(new Set(frames.map(f=>f[axis])).size,8)
    assert.ok(Math.abs(frames.reduce((sum,f)=>sum+f[axis],0))<1e-12)
    if(axis)assert.ok(Math.abs(frames.reduce((sum,f)=>sum+f[axis]*f[0],0))<1e-12)
  }
})

test('subframes stay on one side of camera cuts and within the recorded battle',()=>{
  const {cuts,fps}=sequence(catalog())
  assert.ok(cuts.some(c=>c.shutter.cuts.length>2))
  for(const {start,count,shutter,plan} of cuts){
    for(let i=0;i<count;i++){
      const t=start+i/fps
      exposure(t,shutter,time=>{
        assert.ok(time>=0&&time<=plan.duration)
        for(const at of shutter.cuts)assert.equal(t>=at,time>=at)
      })
    }
    for(const at of shutter.cuts){
      exposure(at,shutter,time=>assert.equal(time,at))
      exposure(at+.00001,shutter,time=>assert.ok(time>at))
      exposure(at-.00001,shutter,time=>assert.ok(time<at))
    }
  }
})

test('browser: shutter runs on the capture GPU and leaves the normal renderer unchanged',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:120000
},async t=>{
  const dir=mkdtempSync(join(tmpdir(),'eteru-shutter-'))
  const renderer=createRenderer({root:process.cwd(),profiles:dir})
  t.after(async()=>{
    await renderer.close()
    rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:120})
  })
  const {combat,shutter}=sequence(catalog(),60,[[90014,3,4]]).cuts[0]
  const options={doc:{combat},settings:defaultState(),times:[3.54],width:480,height:270,transparent:false}
  async function record(extra?){
    const files=[]
    await renderer.render({...options,...extra,writeJpeg:async b=>files.push(b)})
    for(const b of files){
      assert.ok(b.length>4000)
      assert.equal(b.readUInt16BE(),0xffd8)
    }
    return files
  }
  const [base]=await record()
  const [exposed,next,rewind]=await record({shutter,times:[3.54,3.8,3.54]})
  assert.ok(!base.equals(exposed)&&!next.equals(exposed))
  assert.ok(exposed.equals(rewind))
  assert.ok(base.equals((await record())[0]))
  await assert.rejects(record({shutter,transparent:true}),/opaque video/)
})

test('a shutter with an angle follows the pace of the film',()=>{
  const camera={seconds:.02,angle:180,cuts:[]}
  assert.equal(shutterSpan({seconds:.02,cuts:[]},1,.9),.02)
  assert.ok(Math.abs(shutterSpan(camera,1,1-1/60)-1/120)<1e-9)
  assert.ok(Math.abs(shutterSpan(camera,1,1-.3/60)-.3/120)<1e-9,'slow motion is sharp')
  assert.equal(shutterSpan(camera,1,.5),.02)
  assert.equal(shutterSpan(camera,1),.01)
})
