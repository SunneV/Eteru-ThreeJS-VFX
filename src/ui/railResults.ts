import {byId} from '../catalog/collection.js'
import {cards,filters,queryCards,groupKey,variations} from '../catalog/groups.js'
import {fitsContext} from '../catalog/contextFilters.js'

export function railCollection(items){
  const seen=new Set()
  const collection=[]
  for(const item of items||[]){
    const id=Number(item?.id??item)
    if(!byId.has(id)||seen.has(id))continue
    seen.add(id);collection.push(byId.get(id))
  }
  return collection
}

export function railResults({scope,search,collection,facets,recentOrder,state,fav,recent}){
  let rows
  const f=filters()
  if(scope!=='collection')f.group=scope
  // Preserve a stable stepping order while choosing items in Recent.
  // The global MRU list is refreshed on re-entry to this filter.
  if(scope==='recent'){
    const known=new Set(recentOrder),allowed=new Set(recent)
    recentOrder=[...recent.filter(id=>!known.has(id)),...recentOrder.filter(id=>allowed.has(id))]
  }
  if(scope==='collection'){
    if(!search)rows=collection
    else{
      const matches=queryCards(f,search,fav,recent,state.style)
      if(/^#?\d+$/.test(search)){
        const keys=new Set(collection.map(groupKey))
        rows=matches.filter(e=>keys.has(groupKey(e)))
      }else{
        const keys=new Set(matches.map(groupKey))
        rows=collection.filter(e=>keys.has(groupKey(e)))
      }
    }
  }else rows=scope==='all'&&!search?cards:queryCards(f,search,fav,scope==='recent'?recentOrder:recent,state.style)
  if(Object.keys(facets).length){
    const selected=[]
    const showVariants=scope==='all'&&!/^#?\d+$/.test(search)
    for(const row of rows){
      if(fitsContext(row,facets))selected.push(row)
      else if(showVariants){
        const variant=variations(row).find(e=>fitsContext(e,facets))
        if(variant)selected.push(variant)
      }
    }
    rows=selected
  }
  return {rows,recentOrder}
}
