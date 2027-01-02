// Each flush rewrites the complete live prefix. A seek may replace it again
// before a render, so never accumulate stale ranges from earlier updates.
export function uploadPrefix(attribute,count){
  if(!count)return
  attribute.clearUpdateRanges()
  if(count<attribute.count)attribute.addUpdateRange(0,count*attribute.itemSize)
  attribute.needsUpdate=true
}

// For pools that mostly stand still: tombs, the colours of a crowd, coffers.
// Writing to a buffer the GPU still reads from costs a phone a copy or a
// wait, so a prefix that equals the last one stays where it is.
const sent=new WeakMap()
export function uploadChanged(attribute,count){
  if(!count)return
  const {array}=attribute,size=count*attribute.itemSize
  let last=sent.get(attribute)
  if(!last)sent.set(attribute,last={data:new array.constructor(array.length),size:0})
  let i=0
  if(size<=last.size){
    while(i<size&&array[i]===last.data[i])i++
    if(i===size)return
  }
  for(;i<size;i++)last.data[i]=array[i]
  last.size=size
  uploadPrefix(attribute,count)
}
