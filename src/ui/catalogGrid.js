// Attack and barrier catalogs have a fixed order. Keep the matching nodes
// mounted when a filter changes, including the active keyboard target.
export function catalogGrid(host,emptyLabel,createCard){
  const cards=new Map()
  const empty=host.ownerDocument.createElement('div')
  empty.className='acEmpty'
  const clear=host.ownerDocument.createElement('button')
  clear.dataset.clear=''
  clear.textContent='Clear filters'
  empty.append(emptyLabel+' ',clear)

  return function paint(entries,updateCard){
    const visible=new Set(entries)
    for(const [entry,card] of cards){
      if(visible.has(entry))continue
      card.element.remove()
      cards.delete(entry)
    }
    if(!entries.length){
      if(!empty.parentElement)host.append(empty)
      return
    }
    empty.remove()
    let cursor=host.firstElementChild
    for(const entry of entries){
      let card=cards.get(entry)
      if(!card){
        card=createCard(entry)
        cards.set(entry,card)
      }
      updateCard(card,entry)
      if(cursor===card.element)cursor=cursor.nextElementSibling
      else host.insertBefore(card.element,cursor)
    }
  }
}
