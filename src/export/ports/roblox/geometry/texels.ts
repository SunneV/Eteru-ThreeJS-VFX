import {Color,SRGBColorSpace,Vector2} from 'three'

// Resolve readable albedo maps once per bake. Ignore opaque external
// image sources when browser canvas permissions do not allow sampling.
function pixels(image){
  if(!image?.width||!image.height)return null
  const {width,height,data}=image
  if(data?.length===4*width*height&&
      (data instanceof Uint8Array||data instanceof Uint8ClampedArray||data instanceof Float32Array))return image
  if(typeof OffscreenCanvas!=='function'||width*height>16777216)return null
  try{
    const c=new OffscreenCanvas(width,height).getContext('2d',{willReadFrequently:true})
    c.drawImage(image,0,0)
    return c.getImageData(0,0,width,height)
  }catch{return null}
}

export function texelReader(){
  const cache=new WeakMap(),coord=new Vector2(),tint=new Color()
  return (map,uv,j,color)=>{
    if(!cache.has(map)){
      if(map.matrixAutoUpdate)map.updateMatrix()
      cache.set(map,pixels(map.image))
    }
    const image=cache.get(map)
    if(!image)return 1
    map.transformUv(coord.fromBufferAttribute(uv,j))
    const {width,height,data}=image
    const x=Math.min(width-1,Math.max(0,Math.floor(coord.x*width)))
    const y=Math.min(height-1,Math.max(0,Math.floor(coord.y*height)))
    const k=4*(y*width+x),scale=data instanceof Float32Array?1:1/255
    tint.setRGB(data[k]*scale,data[k+1]*scale,data[k+2]*scale)
    if(map.colorSpace===SRGBColorSpace)tint.convertSRGBToLinear()
    color.multiply(tint)
    return data[k+3]*scale
  }
}
