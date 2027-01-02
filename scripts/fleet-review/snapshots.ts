import {studio} from './studio.js'

export function photography(){
  const source=document.createElement('canvas'),view=studio(source)
  const output=document.createElement('canvas')
  const context=output.getContext('2d',{willReadFrequently:true})
  function shot(key,mode,w,h,quality){
    output.width=w;output.height=h
    view.draw(key,2*w,2*h,{view:mode,time:1.55})
    context.imageSmoothingQuality='high'
    context.drawImage(source,0,0,w,h)
    const pixels=context.getImageData(0,0,w,h).data
    let visible=0,lit=0
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>60){
      visible++
      if(pixels[i-1]+pixels[i-2]+pixels[i-3]>85)lit++
    }
    if(lit<visible*.32)throw Error('Unlit hull '+key+' '+mode)
    if(visible<w*h*.014)throw Error('Missing hull '+key+' '+mode)
    return output.toDataURL('image/webp',quality)
  }
  return {frames:({key,reference})=>[shot(key,'orbit',214,138,.70),shot(key,reference,152,118,.57)],
    dispose:view.dispose}
}
