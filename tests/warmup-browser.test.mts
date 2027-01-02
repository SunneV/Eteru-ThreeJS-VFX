import test from 'node:test'
import assert from 'node:assert/strict'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {launch,serve} from '../scripts/cdp.mjs'

const options={skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:180000}

// Count the actual preview context only. A thumbnail can have its own canvas.
declare global {
  interface Window {warmup:{links:number,maps:number,late:string[],phases:string[]}}
}

function observe(){
  const stats=window.warmup={links:0,late:[],maps:0,phases:[]}
  const proto=WebGL2RenderingContext.prototype
  for(const key of ['linkProgram','bufferData','texStorage2D','createVertexArray']){
    const original=proto[key]
    proto[key]=function(this:WebGL2RenderingContext & {canvas:HTMLCanvasElement},...args){
      if(this.canvas.id==='view'){
        if(key==='linkProgram')stats.links++
        const pose=key==='texStorage2D'&&args[3]>2000&&args[4]>1
        if(pose)stats.maps++
        if((pose||key!=='texStorage2D')&&document.querySelector<HTMLElement>('#loader')?.hidden)stats.late.push(key)
      }
      return original.apply(this,args)
    }
  }
  new MutationObserver(()=>{
    const status=document.querySelector('#loader .sceneLoading [role="status"]')
    if(status&&status.textContent!==stats.phases.at(-1))stats.phases.push(status.textContent)
  }).observe(document,{subtree:true,childList:true})
}

async function sample(){
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  while(!document.querySelector<HTMLElement>('#loader')?.hidden&&performance.now()<90000)await frame()
  const scrub=document.querySelector<HTMLInputElement>('#scrub')
  if(!scrub||!document.querySelector<HTMLElement>('#loader')?.hidden)throw Error('Missing ready timeline')
  for(const fraction of [.02,.23,.49,.77,.95,.18]){
    scrub.value=String(Number(scrub.max)*fraction)
    scrub.dispatchEvent(new Event('input',{bubbles:true}))
    scrub.dispatchEvent(new Event('change',{bubbles:true}))
    await frame()
    await frame()
  }
  return window.warmup
}

async function switchQuickly(){
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  const loader=document.getElementById('loader')
  const pick=id=>document.querySelector<HTMLElement>('[data-rail-id="'+id+'"]').click()
  pick(5212)
  await frame()
  const interrupted=!loader.hidden
  pick(5213)
  for(let i=0;i<600;i++){
    await frame()
    if(loader.hidden&&document.getElementById('hud').textContent.includes('#5213'))break
  }
  const last=document.getElementById('hud').textContent
  const phases=window.warmup.phases.length
  pick(5211)
  await frame()
  await frame()
  return {interrupted,last,hidden:loader.hidden,reopened:window.warmup.phases.length!==phases,
    current:document.getElementById('hud').textContent}
}

test('browser: direct previews and the full duel pre-upload later poses before the first frame',options,async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const edge=await launch({profile:path.join(tmpdir(),'eteru-warmup')})
  t.after(()=>edge.close())
  for(const link of ['?fx=5211','?scene=duel-of-the-summons']){
    const page=await edge.page({init:'('+observe+')()'})
    await page.goto(server.origin+'/'+link)
    const result=await page.evaluate('('+sample+')()')
    assert.ok(result.links>0)
    assert.ok(result.phases.some(p=>p.includes('Compiling')))
    assert.ok(result.phases.some(p=>p.includes('Drawing')))
    assert.deepEqual(result.late,[])
    if(link.includes('scene=')){
      // The phoenix and dragon each have three flights and two maps per flight.
      assert.ok(result.maps>=12)
    }else{
      const changed=await page.evaluate('('+switchQuickly+')()')
      assert.ok(changed.interrupted)
      assert.match(changed.last,/#5213/)
      assert.match(changed.current,/#5211/)
      assert.ok(changed.hidden,JSON.stringify(changed))
      assert.ok(!changed.reopened)
    }
    assert.deepEqual(page.errors,[])
    await page.close()
  }
})
