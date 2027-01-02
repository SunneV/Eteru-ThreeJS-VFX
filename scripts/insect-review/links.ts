import {slug} from '../../src/core/slug.js'

export const validSeed=value=>Number.isInteger(value)&&value>=0&&value<=4294967295
export const cueKey=(group,label)=>(group==='moments'?'detal-':'')+slug(label.replaceAll('ł','l'))

// The first three fields also work in older reviews. Omit optional
// fields when a link starts the full cycle with a single camera.
export function studyLink(id,seed,weight,paired,action=''){
  const fields=[id,seed,weight]
  if(paired||action)fields.push(paired?2:1)
  if(action)fields.push(action)
  return '#'+fields.join('/')
}

export function readLink(hash){
  const [id,seed,weight,views,action]=hash.slice(1).split('/')
  return [Number(id),seed?Number(seed):undefined,Number(weight),Number(views),action]
}
