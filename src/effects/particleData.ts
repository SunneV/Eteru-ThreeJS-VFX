import * as T from 'three'

// Draw six numbers per instance in a stable order. The last two fields
// are the normalized position and the original index of the particle.
export function particleSeeds(count,random){
  const variation=new Float32Array(count*4),offsets=new Float32Array(count*4)
  for(let i=0,j=0;i<count;i++,j+=4){
    variation[j]=random();variation[j+1]=random();variation[j+2]=random();variation[j+3]=random()
    offsets[j]=random();offsets[j+1]=random();offsets[j+2]=(i+.5)/count;offsets[j+3]=i
  }
  return [variation,offsets]
}

export function noiseTexture(random,size,scale=256){
  const bytes=new Uint8Array(size*size)
  for(let i=0;i<bytes.length;i++)bytes[i]=random()*scale
  const texture=new T.DataTexture(bytes,size,size,T.RedFormat)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}
