import {groupKey} from '../catalog/groups.js'
import {attachThumb,stillFor} from './thumbs.js'

const ROW_HEIGHT=94,ROW_GAP=6,ROW_STRIDE=ROW_HEIGHT+ROW_GAP,OVERSCAN=3,MAX_SPACER_PX=10_000_000

// The scrolling space can be much taller than the viewport. Only visible
// rows and a short overscan are mounted, even across filter changes.
export function createLibraryRows(cardInner){
  const pool=[]
  let view,space,rows,options,active=0,frame=0

  function createRow(){
    const node=view.ownerDocument.createElement('button')
    node.type='button'
    node.className='listRow'
    Object.assign(node.style,{position:'absolute',left:'0',right:'2px',top:'0'})
    return {node}
  }

  function release(row){
    row.detach?.()
    row.detach=null
    row.id=null
    row.still=null
    row.node.remove()
  }

  function update(row,index,top){
    const {state,fav,span,exact}=options
    const e=rows[index],node=row.node
    const favorite=fav.has(e.id),current=groupKey(e)===groupKey(state)
    const still=stillFor(e)
    if(node.parentNode!==space)space.appendChild(node)
    if(node.dataset.index!==String(index))node.dataset.index=String(index)
    node.style.transform='translateY('+top+'px)'
    node.classList.toggle('isFocus',index===active)
    node.classList.toggle('current',current)
    if(row.id===e.id&&row.favorite===favorite&&row.style===state.style&&row.exact===exact&&row.still===still)return
    row.detach?.()
    const {html,tip}=cardInner(e,fav,span(e))
    node.dataset.act='id:'+e.id
    node.title=tip
    node.setAttribute('aria-label',tip)
    node.innerHTML=html
    const box=!still&&node.querySelector('.thumb.mark')
    row.detach=box?attachThumb(box,e,state):null
    Object.assign(row,{id:e.id,favorite,style:state.style,exact,still})
  }

  function paint(){
    if(!view||!rows.length)return
    const total=rows.length,height=view.clientHeight||800
    const visible=Math.max(1,Math.ceil(height/ROW_STRIDE))
    const rawHeight=total*ROW_STRIDE-ROW_GAP
    const scaled=rawHeight>MAX_SPACER_PX,scroll=view.scrollTop||0
    const maxScroll=Math.max(1,MAX_SPACER_PX-height)
    const first=scaled
      ?Math.min(total-visible,Math.floor(scroll/maxScroll*(total-visible)))
      :Math.min(total-1,Math.floor(scroll/ROW_STRIDE))
    const count=Math.min(total,visible+OVERSCAN*2)
    const start=Math.max(0,Math.min(total-count,first-OVERSCAN))
    const base=scaled?scroll+(start-first)*ROW_STRIDE:start*ROW_STRIDE
    while(pool.length<count)pool.push(createRow())
    for(let i=0;i<count;i++)update(pool[i],start+i,base+i*ROW_STRIDE)
    for(let i=count;i<pool.length;i++)if(pool[i].node.parentNode)release(pool[i])
  }

  function queuePaint(){
    if(frame)return
    if(!globalThis.requestAnimationFrame){paint();return}
    frame=requestAnimationFrame(()=>{frame=0;paint()})
  }

  function close(){
    if(frame)globalThis.cancelAnimationFrame?.(frame)
    frame=0
    if(view)view.onscroll=null
    for(const row of pool)release(row)
    space?.remove()
    view=space=rows=options=null
  }

  function bind(host,matching,config){
    if(host!==view){
      close()
      view=host
      space=view.ownerDocument.createElement('div')
      space.className='resultsSpace'
      view.replaceChildren(space)
      view.onscroll=queuePaint
    }
    active=0
    rows=matching
    options=config
    view.scrollTop=0
    space.style.height=Math.min(MAX_SPACER_PX,Math.max(0,rows.length*ROW_STRIDE-ROW_GAP))+'px'
    paint()
  }

  function keydown(e){
    if(!view||e.target!==view||!rows.length)return
    const height=view.clientHeight||800,page=Math.max(1,Math.floor(height/ROW_STRIDE))
    const step={ArrowDown:1,ArrowUp:-1,PageDown:page,PageUp:-page,Home:-rows.length,End:rows.length}[e.key]
    if(step!==undefined){
      e.preventDefault()
      active=Math.max(0,Math.min(rows.length-1,active+step))
      const top=active*ROW_STRIDE
      if(top<view.scrollTop)view.scrollTop=top
      else if(top+ROW_HEIGHT>view.scrollTop+height)view.scrollTop=top+ROW_HEIGHT-height
      paint()
    }else if(e.key==='Enter'||e.key===' '){
      e.preventDefault()
      pool.find(({node})=>node.parentNode===space&&Number(node.dataset.index)===active)?.node.click()
    }
  }

  return {bind,paint,keydown,close,dispose(){close();pool.length=0}}
}
