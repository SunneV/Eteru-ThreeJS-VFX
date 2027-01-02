import {join} from 'node:path'
import {launch} from '../cdp.mjs'

// The conversation carries all 23 meshes and the complete renderer. Only
// the fallback stills are reduced, never the interactive camera or shaders.
async function resize(uri,width,quality){
  const img=new Image()
  img.src=uri
  await img.decode()
  const canvas=document.createElement('canvas')
  canvas.width=Math.min(img.naturalWidth,width)
  canvas.height=Math.round(img.naturalHeight*canvas.width/img.naturalWidth)
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(img,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/webp',quality)
}

export async function thumbnails(dir,images,budget){
  if(Buffer.byteLength(JSON.stringify(images))<=budget)return images
  const browser=await launch({profile:join(dir,'profiles','thumbnails')})
  try{
    const page=await browser.page()
    await page.goto('about:blank')
    await page.evaluate('window.resizeStill=('+resize.toString()+');true')
    for(const scale of [1,.92,.82,.72,.6,.52,.45,.38,.32]){
      const output={}
      for(const [key,pictures] of Object.entries(images)){
        output[key]=await page.evaluate('Promise.all('+JSON.stringify(pictures)+
          '.map((src,i)=>window.resizeStill(src,Math.round([188,106,290][i]*'+scale+'),[.6,.47,.71][i])))')
        if(!output[key].every(p=>p.startsWith('data:image/webp;base64,')))throw Error('Missing still for '+key)
      }
      if(Buffer.byteLength(JSON.stringify(output))<=budget)return output
    }
    throw Error('Not enough room for the review images')
  }finally{await browser.close()}
}
