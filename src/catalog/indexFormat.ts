// Wire types shared by the static-index writer and the lazy reader.
// Append optional fields only. Published /2 indexes must remain readable.
export const dictionaries=['kind','type','role','archetype','element','scale','playback','collection'] as const
export type Dictionary=typeof dictionaries[number]
export type Tables=Record<Dictionary,string[]>
export type CompactRow=[
  id:number,key:string,short:string,summary:string,kind:number,type:number,role:number,
  archetype:number,element:number,scale:number,playback:number,collection:number,
  seconds:number,family:string,c0:string,c1:string,c2:string
]

export interface Shard {
  file:string
  offset:number
  count:number
  minId:number
  maxId:number
}
export interface Manifest {
  format:'eteru-index/2'
  total:number
  shardSize:number
  buckets:number
  dict:Tables
  facets:Record<'level'|'type'|'role'|'archetype'|'element'|'scale'|'playback',Record<string,number>>
  fields:string[]
  shards:Shard[]
  bucketFiles:string[]
}

// A space can never occur inside a token. Older readers ignore this key.
export const cardsKey='@ cards'
export type Cards=Record<number,CompactRow>
export type Bucket=Record<string,number[]|Cards>

export function bucketNumber(token:string,count:number){
  let h=2166136261
  for(let i=0;i<token.length;i++){
    h^=token.charCodeAt(i)
    h=Math.imul(h,16777619)
  }
  return (h>>>0)&(count-1)
}
export const bucketName=(index:number)=>index.toString(16).padStart(2,'0')

export function decodeRow(row:CompactRow,{dict:d}:Manifest){
  return {
    id:row[0],key:row[1],short:row[2],summary:row[3],
    kind:d.kind[row[4]],type:d.type[row[5]],role:d.role[row[6]],archetype:d.archetype[row[7]],
    element:d.element[row[8]],scale:d.scale[row[9]],playback:d.playback[row[10]],collection:d.collection[row[11]],
    seconds:row[12],family:row[13],palette:[row[14],row[15],row[16]]
  }
}
