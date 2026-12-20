import {jumpGenerator} from '../../core/rng.js'
import {studies} from './fieldsData.js'

const original=studies.find(s=>s.paint==='roses').id
export const themes={
  carmine:{colors:['#780c37','#f22554','#ffbaa1'],leafPalette:['#121939','#43ac8f','#93b77f'],
    auraPalette:['#ff5387','#f22554','#ffbd51'],roseIce:false},
  ice:{colors:['#142465','#53c8ff','#ebffff'],leafPalette:['#14254e','#4381be','#90fff9'],
    auraPalette:['#4172ff','#289dff','#adffff'],roseIce:true},
  amber:{colors:['#a32a0f','#ff9815','#fff5a4'],leafPalette:['#0b2927','#8dba40','#ecfc9a'],
    auraPalette:['#ff6231','#ff7913','#ffdf77'],roseIce:false},
  violet:{colors:['#39116e','#ca66ff','#ffe4fa'],leafPalette:['#24163f','#8370cb','#efbeff'],
    auraPalette:['#fd72ed','#9341f7','#ffbef9'],roseIce:false}
}

// Keep the original performance for the catalog seed. All other arrangements
// reserve independent digits for the satellite count, central whorl and foliage.
// A separate stream places the sockets so tessellation and dust cannot move buds.
export function bouquet(seed=original){
  const n=seed>>>0
  if(n===original)return {shed:19,flowers:[
    [0,1.82,-.21,1.03,.14,.64,.07,35,13,1,0],
    [-1.36,.91,.27,.59,-.61,.71,.17,23,7,.9,0],
    [1.62,1.16,.33,.54,.52,.33,.23,17,7,.54,0]
  ]}
  const random=jumpGenerator(n,5)
  const between=(a,b)=>a+(b-a)*random()
  const count=1+((n+1)%4)
  const side=random()<.5?-1:1
  const flowers=[[
    -side*(count===1 ? .36 : .12),between(1.63,2.1),between(-.48,-.09),between(.82,1.09),
    between(-.33,.48),between(.43,.88),between(.04,.1),28+((n>>>2)%12),9+Math.floor(n/48)%8,1,random()*6.28
  ]]
  for(let i=0;i<count;i++){
    const sign=i%2?-side:side,front=i>=2
    const radius=front?between(.32,.44):between(.43,.65)
    const x=sign*(front?(count===3 ? .24 : .68):between(1.32,1.68))
    const y=front?between(.56,.94):between(.88,1.49)
    const z=front?between(1.12,1.47):between(.06,.57)
    flowers.push([x,y,z,radius,sign*between(.13,.72),between(.35,.91),.112+i*.041+random()*.04,
      13+Math.floor(13*random()),4+Math.floor(6*random()),between(.51,1.02),random()*6.28])
  }
  return {flowers,shed:12+Math.floor(20*random())}
}

export function bouquetStats(seed){
  const {flowers,shed}=bouquet(seed)
  return {roses:flowers.length,petals:flowers.reduce((n,f)=>n+f[7],0),
    leaves:flowers.reduce((n,f)=>n+f[8],0),shed}
}
