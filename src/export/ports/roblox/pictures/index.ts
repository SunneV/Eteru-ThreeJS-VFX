import {encodePng} from '../../../png.js'
import {linear} from './noise.js'
import {feather,scales} from './feather.js'
import {billow,burning,flames,glare,streak} from './fire.js'
import {corona,sunFace} from './sun.js'
import {crater,seal} from './circle.js'

// The pictures that a native effect of Roblox is drawn with, painted on the
// processor out of the seed and the three colours of the record. A Beam reads
// only pictures that were uploaded, so they lie next to the model as files.
// Each one: what it shows, and how it is painted, its foot below.
export const pictures={
  Feather:{shows:'a long feather whose end burns',paint:c=>feather({...c,width:256,height:1024,long:2.6,torn:1.05,point:.74,dark:.42,id:11.3})},
  Covert:{shows:'a short feather of the rows above',paint:c=>feather({...c,width:256,height:512,long:1.15,torn:.62,point:.86,dark:.12,id:29.7})},
  Scales:{shows:'the small feathers of the body',paint:c=>scales({...c,size:256})},
  Flame:{shows:'a sheet of fire that streams without an end',paint:c=>flames({...c,width:256,height:512})},
  Fire:{shows:'a flipbook of one flame, 8 × 8 pictures',paint:c=>burning({...c,size:1024})},
  Blast:{shows:'a flipbook of one billow of an explosion, 8 × 8 pictures',paint:c=>billow({...c,size:1024})},
  Streak:{shows:'a thread of light',paint:c=>streak({...c,width:64,height:512})},
  Glow:{shows:'a soft light',paint:c=>glare({...c,size:256})},
  Sun:{shows:'the face of the sun',paint:(c,r)=>sunFace({...c,size:768,spots:r.storm[0]})},
  Corona:{shows:'the fire round the sun',paint:(c,r)=>corona({...c,size:1024,rays:r.storm[2]})},
  Circle:{shows:'the circle of the summoning',paint:(c,r)=>seal({...c,size:1024,signs:r.signs,star:r.star})},
  Crater:{shows:'the split ground after the hit',paint:c=>crater({...c,size:1024})}
}
// A Beam starts at the top of its picture, so what lies on beams is turned
// over. A particle shows a picture the way it is.
const upright=['Fire','Blast']
export function turned({width,height,data}){
  const out=new Uint8Array(data.length),row=width*4
  for(let y=0;y<height;y++)out.set(data.subarray(y*row,(y+1)*row),(height-1-y)*row)
  return {width,height,data:out}
}
const breath=()=>new Promise(resolve=>setTimeout(resolve))
let last:{key?:string,files?:unknown[]}={}
// One after another, so the page that asks for them can draw its progress. The
// same seed and colours are painted once: a new size or tempo changes nothing.
export async function paintedFiles(record,{progress,signal}:{progress?:(...args:unknown[])=>void,signal?:AbortSignal}={}){
  const key=record.seed+record.colors.join()
  if(last.key===key)return last.files
  const [deep,body,glow]=record.colors.map(linear),look={deep,body,glow,pattern:record.seed%97*.41+3.3}
  const files=[],all=Object.entries(pictures)
  for(const [name,{paint}] of all){
    progress?.(files.length,all.length)
    await breath()
    if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
    const image=paint(look,record)
    files.push({name:'pictures/Eteru'+name+'.png',data:await encodePng(upright.includes(name)?image:turned(image))})
  }
  last={key,files}
  return files
}
