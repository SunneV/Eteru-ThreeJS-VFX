import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {launch,serve} from '../scripts/cdp.mjs'
import {portTheme,battleThemes} from '../src/starfield/score.js'

test('browser: real port and battle streams reach the mix and remain silent while paused',{
  skip:process.env.VFX_BROWSER_TESTS!=='1'&&'set VFX_BROWSER_TESTS=1',timeout:60000
},async t=>{
  const server=await serve()
  t.after(()=>server.close())
  const edge=await launch({profile:resolve('build','starfield-score')})
  t.after(()=>edge.close())
  const page=await edge.page()
  await page.goto(server.origin+'/assets/audio/space/source.json')
  await page.evaluate(`(async()=>{
    const base=document.createElement('base')
    base.href=location.origin+'/'
    document.head.append(base)
    const {createScore}=await import('/src/starfield/score.js')
    window.addEventListener('pointerdown',()=>{
      const ctx=new AudioContext(),meter=ctx.createAnalyser(),songs=[]
      meter.connect(ctx.destination)
      const score=createScore(ctx,meter,0,()=>{
        const song=new Audio()
        songs.push(song)
        return song
      })
      const buffer=new Float32Array(meter.fftSize)
      window.measure=()=>{
        meter.getFloatTimeDomainData(buffer)
        const peak=buffer.reduce((max,v)=>Math.max(max,Math.abs(v)),0)
        return {peak,tracks:songs.filter(song=>song.src&&!song.paused&&song.currentTime>.3)
          .map(song=>song.src.split('/').pop())}
      }
      window.score=score
      window.finish=()=>{score.dispose();return ctx.close()}
      score.scene(null)
      score.volume(.65,false)
    },{once:true})
  })()`)
  for(const type of ['mousePressed','mouseReleased']){
    await page.call('Input.dispatchMouseEvent',{type,button:'left',clickCount:1,x:4,y:4})
  }
  for(const theme of [portTheme,...battleThemes]){
    if(theme!==portTheme)await page.evaluate('score.scene({})')
    const result=await page.evaluate(`(async()=>{
      const expected=${JSON.stringify(theme.file)}
      for(let i=0;i<80;i++){
        const info=measure()
        if(info.tracks.length===1&&info.tracks[0]===expected&&info.peak>.001)return info
        await new Promise(resolve=>setTimeout(resolve,100))
      }
      return measure()
    })()`,12000)
    assert.deepEqual(result.tracks,[theme.file])
    assert.ok(result.peak>.001&&result.peak<1)
  }
  const muted=await page.evaluate(`(async()=>{
    score.volume(.65,true)
    await new Promise(resolve=>setTimeout(resolve,300))
    const result=measure()
    await finish()
    return result
  })()`)
  assert.ok(muted.peak<1e-5)
  assert.deepEqual(muted.tracks,[])
  assert.deepEqual(page.errors,[])
})
