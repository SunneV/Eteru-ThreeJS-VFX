// Each flush rewrites the complete live prefix. A seek may replace it again
// before a render, so never accumulate stale ranges from earlier updates.
export function uploadPrefix(attribute,count){
  if(!count)return
  attribute.clearUpdateRanges()
  if(count<attribute.count)attribute.addUpdateRange(0,count*attribute.itemSize)
  attribute.needsUpdate=true
}
