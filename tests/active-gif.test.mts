import test from 'node:test'
import assert from 'node:assert/strict'
import {delivery} from '../src/ui/delivery.js'

// Failing before the first frame exercises the same restoration path as cancel.
test('active GIF selection keeps the document and restores combat framing on failure',async()=>{
  const fields={width:{value:'384'},fps:{value:'12'},loop:{checked:true},part:{value:'ab'}}
  const budget:{textContent?:string}={},calls=[]
  const baseDialog={
    addEventListener(name,fn){this[name]=fn},
    querySelector(selector){
      if(selector==='#outBudget')return budget
      if(selector==='[data-abort]')return {}
      return fields[selector.match(/data-output="(\w+)"/)?.[1]]
    }
  }
  const dialog:typeof baseDialog & {change?:(event:{target:{dataset:{output:string}}})=>void}=baseDialog
  const media=delivery({btn:()=>'',icon:()=>'',esc:s=>s,dialog,showModal(){}})
  const settings={duration:10,energy:1,rate:1}
  const stage={
    configure(){assert.fail('This would unload the active document')},
    invalidate(){calls.push('invalidate')}
  }
  const capture={name:'Test',prepare(){calls.push('prepare');return ()=>calls.push('restore')}}
  media.setup('gif',settings,[.2,.3],false,capture)
  assert.match(budget.textContent,/12 frames/)
  fields.part.value='all'
  dialog.change({target:{dataset:{output:'part'}}})
  assert.match(budget.textContent,/120 frames/)
  const prior=globalThis.document
  try{
    Object.assign(globalThis,{document:{createElement(){throw Error('Canvas unavailable')}}})
    await assert.rejects(media.bake(settings,stage),/Canvas unavailable/)
    assert.deepEqual(calls,['prepare','restore','invalidate'])
  }finally{
    if(prior===undefined)delete globalThis.document
    else globalThis.document=prior
  }
})
