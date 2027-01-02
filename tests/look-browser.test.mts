import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import * as api from '../src/api/index.js'
import {judge} from '../mcp/look.mjs'
import {createRenderer} from '../mcp/render/browser.mjs'

test('a survey sees a whole effect, and an empty one, and leaves the page ready for frames',
  {skip:process.env.VFX_BROWSER_TESTS!=='1',timeout:120000},async()=>{
    const dir=await mkdtemp(path.join(tmpdir(),'vfx-look-'))
    const renderer=createRenderer({root:fileURLToPath(new URL('../',import.meta.url)),profiles:dir})
    try{
      const doc=await api.get(454),{state}=await api.settings(doc,{}),duration=state.duration/(state.rate*state.energy)
      const survey=await renderer.look({settings:state,duration,seeds:[455],sheet:true})
      assert.deepEqual(survey.errors,[])
      assert.equal(survey.views.length%5,0)
      assert.ok(survey.frames.some(f=>f.t===survey.peak)&&survey.seeds[0]>0)
      assert.ok(Math.max(...survey.coverage)>.1&&survey.cost.calls>0)
      assert.equal(survey.sheet.toString('latin1',0,2),'\xff\xd8')
      assert.ok(!judge(survey,doc.taxonomy).some(f=>f.level==='fault'))
      const hidden=await renderer.look({settings:{...state,main:false,mods:[]},duration})
      assert.deepEqual(judge(hidden).map(f=>f.code),['empty'])
      assert.equal(hidden.sheet,null)
      const [frame]=await renderer.render({settings:state,times:[survey.peak],width:64,height:36,transparent:true})
      assert.ok(frame.data.some(v=>v>40))
    }finally{
      await renderer.close()
      await rm(dir,{recursive:true,force:true,maxRetries:20,retryDelay:250}).catch(()=>{})
    }
  })
