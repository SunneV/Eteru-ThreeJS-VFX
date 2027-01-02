// Restore only the scroll containers that were visible before a redraw.
// Scrolling the document or one of its ancestors can displace the stage.
export function retainPanels(main){
  const pos='.sf-ribbon,.sf-hangar-body,.sf-shop-body,.sf-banks,.sf-family-list,.sf-field-list,.sf-shop>nav'
  const previous=[]
  const selection=()=>main.querySelector('.sf-banks [aria-pressed=true]')?.dataset.value
  const category=()=>main.querySelector('.sf-banks')?.dataset.family
  const choice=selection(),family=category()
  const tab=main.querySelector('[data-shop]')?.dataset.shop
  for(const key of pos.split(',')){
    const el=main.querySelector(key)
    if(el)previous.push([key,el.scrollLeft,el.scrollTop])
  }
  const active=main.ownerDocument.activeElement
  const focus=main.contains(active)&&active.matches('button[data-sf]:focus-visible')?active.dataset:null
  return ()=>{
    const shop=main.querySelector('[data-shop]')?.dataset.shop
    for(const [key,x,y] of previous){
      const el=main.querySelector(key)
      if(!el||shop!==tab&&key!=='.sf-shop>nav')continue
      if(key==='.sf-banks'&&family!==el.dataset.family)continue
      el.scrollLeft=x
      el.scrollTop=y
    }
    if(focus){
      const control=main.querySelector('[data-sf="'+CSS.escape(focus.sf)+'"][data-value="'+CSS.escape(focus.value)+'"]')
      control?.focus({preventScroll:true})
    }
    reveal(main.querySelector('.sf-ribbon'))
    reveal(main.querySelector('.sf-shop>nav'))
    if(choice!==selection()||family!==category())revealChoice(main.querySelector('.sf-banks'))
  }
}

function revealChoice(list){
  const button=list?.querySelector('[aria-pressed=true]')
  if(!button||list.scrollHeight<=list.clientHeight)return
  const area=list.getBoundingClientRect(),at=button.getBoundingClientRect()
  if(at.top<area.top-.5)list.scrollTop+=at.top-area.top
  else if(at.bottom>area.bottom+.5)list.scrollTop+=at.bottom-area.bottom
}

function reveal(row){
  const button=row?.querySelector('[aria-pressed=true]')
  if(!button||row.scrollWidth<=row.clientWidth)return
  const area=row.getBoundingClientRect(),at=button.getBoundingClientRect()
  if(at.left<area.left-.5)row.scrollLeft+=at.left-area.left
  else if(at.right>area.right+.5)row.scrollLeft+=at.right-area.right
}
