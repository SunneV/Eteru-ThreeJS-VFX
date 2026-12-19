import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {mkdir,mkdtemp,rm} from 'node:fs/promises'

test('MCP returns a measured heatmap and excludes the stage after a one-shot ends',
  {skip:process.env.VFX_BROWSER_TESTS!=='1',timeout:90000},async()=>{
    const root=process.env.VFX_WORKSPACE||tmpdir()
    await mkdir(root,{recursive:true})
    const dir=await mkdtemp(path.join(root,'profile-test-'))
    const server=spawn(process.execPath,['mcp/server.mjs'],{stdio:['pipe','pipe','inherit'],
      env:{...process.env,VFX_WORKSPACE:dir,VFX_BROWSER_PROFILES:path.join(dir,'profiles')}})
    const lines=createInterface({input:server.stdout})[Symbol.asyncIterator]()
    let id=0
    async function call(name,args){
      const params={name,arguments:{ref:4817,width:320,height:180,...args}}
      server.stdin.write(JSON.stringify({jsonrpc:'2.0',id:++id,method:'tools/call',params})+'\n')
      const response=JSON.parse((await lines.next()).value)
      assert.equal(response.id,id)
      assert.equal(response.result?.isError,false,response.result?.content?.[0]?.text)
      return response.result
    }
    try{
      const response=await call('vfx_profile',{times:[1.2,3],draw_call_budget:1})
      const {gpu,summary,frames}=response.structuredContent
      assert.equal(summary.budget.drawCallsExceeded,true)
      assert.equal(gpu.available,Number.isFinite(summary.gpuMs))
      assert.ok(summary.drawCalls>summary.overdraw.drawCalls)
      assert.ok(frames[0].overdraw.peak>1)
      assert.equal(frames[1].overdraw.fragments,0)
      assert.equal(frames[1].overdraw.drawCalls,0)
      assert.equal(response.content[0].mimeType,'image/png')
      assert.equal(Buffer.from(response.content[0].data,'base64').toString('ascii',1,4),'PNG')
      const noChange=await call('vfx_optimize',{times:[3],save_as:'unused',heatmap:false})
      assert.equal(noChange.structuredContent.proposal,false)
      assert.equal(noChange.structuredContent.saved,undefined)
    }finally{
      const closed=once(server,'close')
      server.stdin.end()
      await closed
      await rm(dir,{recursive:true,force:true,maxRetries:12,retryDelay:120})
    }
  })
