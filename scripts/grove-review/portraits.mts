import path from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {writeFile} from 'node:fs/promises'
import {build} from 'esbuild'
import {launch} from '../cdp.mjs'

// A private WebGL context draws the same material, camera and wind as the
// viewer. No video, image dependency or local site needs to be running.
export async function portraits(gallery,ids){
  const module=fileURLToPath(new URL('./stage.js',import.meta.url))
  const bundle=await build({entryPoints:[module],bundle:true,target:'es2022',
    globalName:'Preview',minify:true,format:'iife',write:false})
  const browser=await launch({profile:path.join(tmpdir(),'grove-review')})
  try{
    const page=await browser.page()
    await page.evaluate(bundle.outputFiles[0].text+`
      const canvas=document.createElement('canvas'),viewer=Preview.study(canvas)
      viewer.resize(460,460)
      window.capture=variant=>{
        viewer.open({variant,natural:.45})
        viewer.turn(.17,.175)
        viewer.draw(1.65)
        return canvas.toDataURL('image/png')
      }
      true`)
    const prefix='data:image/png;base64,'
    for(const [variant,id] of ids.entries()){
      const png=await page.evaluate('capture('+variant+')')
      if(page.errors.length)throw Error(page.errors.join(' | '))
      if(!png.startsWith(prefix))throw Error('Invalid portrait for '+id)
      await writeFile(path.join(gallery,id+'.png'),Buffer.from(png.slice(prefix.length),'base64'))
    }
    await page.evaluate('viewer.dispose()')
  }finally{await browser.close()}
}
