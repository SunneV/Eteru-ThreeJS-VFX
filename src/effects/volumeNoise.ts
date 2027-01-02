import * as T from 'three'
import {lcgStep,jumpGenerator} from '../core/rng.js'

// Each RG texel stores adjacent Z slices. A bilinear lookup then needs only
// one interpolation along Z. Mirror each R value into its G destination
// immediately. A generator can also supply bytes from a running stream.
export function volumeBytes(source){
  const data=new Uint8Array(256*256*2)
  const nextByte=typeof source==='function'?source:null
  let state=nextByte?0:source|0
  for(let y=0;y<256;y++){
    const red=y*512,green=((y-17)&255)*512+1
    for(let x=0;x<256;x++){
      const byte=nextByte?nextByte():(state=lcgStep(state))>>>24
      data[red+2*x]=data[green+2*((x-37)&255)]=byte
    }
  }
  return data
}

export function volumeMap(data){
  const map=new T.DataTexture(data,256,256,T.RGFormat)
  map.magFilter=map.minFilter=T.LinearFilter
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.needsUpdate=true
  return map
}

// A seeded volume always consumes exactly 2^16 draws before the first
// particle. Generate the high bytes directly and resume at that offset.
export function seededVolume(seed){
  const noise=volumeMap(volumeBytes(seed))
  return {noise,random:jumpGenerator(seed,16)}
}
