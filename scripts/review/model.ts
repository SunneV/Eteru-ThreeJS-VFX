// The file names, links to the editor and available review modes must
// agree. The same table is used for captures, the browser and the server.
export const variants={
  default:'Domyślny',powered:'Osłona',impact:'Uderzenie',absorb:'Absorpcja',break:'Przebicie',
  implode:'Implozja',cleave:'Rozcięcie',raise:'Rozproszenie',focus:'W punkt',spread:'Rozrzut',peony:'Piwonia'
}

// Revised battles can run longer after the last volley. Keep their clocks
// aligned through impact. Shield variants instead share a normalized phase.
export function referenceTime(seconds,duration,referenceDuration,battle){
  return battle?Math.min(seconds,referenceDuration):seconds/duration*referenceDuration
}

export function previewLink(row,mode){
  if(row.query)return row.query
  const opt={default:'',implode:'&mode=break&wardBreak=implode',cleave:'&mode=break&wardBreak=cleave',
    peony:'&wardShape=peony',focus:'&spread=0',spread:'&spread=1'}
  const seed=row.seed==null?'':'&seed='+row.seed
  return '?fx='+row.id+'&repeat=1'+seed+(opt[mode]??'&mode='+mode)
}

export function reviews(state,imported){
  const cut=id=>state.reviewAt?.[id]||0
  const present=note=>note.at>=cut(note.id)
  const rated=new Map(),notes=new Map(),comments=new Set()
  for(const entry of state.notes){
    const {id,mode,body,author}=entry
    if(!notes.has(id))notes.set(id,[])
    notes.get(id).push(entry)
    if(author||!present(entry))continue
    if(!/^(👍|👎)$/u.test(body))comments.add(id)
    const vote=body.match(/^(👍|👎)/u)?.[1]
    if(vote){
      rated.set(id,vote)
      rated.set(id+'-'+mode,vote)
    }
  }
  function rating(id,mode?){
    const previous=(!mode||mode==='default')&&!cut(id)&&imported.has(id)
    return rated.get(mode?id+'-'+mode:id)??(previous?'👍':'')
  }
  const recheck=row=>!!cut(row.id)&&!rating(row.id)
  return {cut,present,rating,recheck,notes,comments}
}

export function filterRows(state,review,visits,filter,query){
  const {rating,recheck,comments,cut}=review
  const ready=x=>!!state.media[x.id+'-default']
  const accepts={
    classic:x=>x.old==='still'||x.old==='animated',
    ready,unseen:x=>!visits[x.id],seen:x=>!!visits[x.id],
    recheck,unrated:x=>!rating(x.id),rated:x=>!!rating(x.id),
    bad:x=>rating(x.id)==='👎',notes:x=>comments.has(x.id)
  }
  const matches=Object.hasOwn(accepts,filter)?accepts[filter]:x=>!filter||x.old===filter||x.kind===filter
  const text=query.trim().toLowerCase().replace(/^#/,'')
  const rows=state.list.filter(x=>matches(x)&&(x.name+' '+x.id+' '+x.element).toLowerCase().includes(text))
  return rows.sort((a,b)=>{
    if(filter==='recheck')return cut(b.id)-cut(a.id)
    if(filter==='unrated'&&recheck(a)!==recheck(b))return Number(recheck(b))-Number(recheck(a))
    return Number(ready(b))-Number(ready(a))
  })
}

// Do not restart the queue of already accepted items after the last vote.
export function nextReview(rows,id,state,review){
  const i=rows.findIndex(x=>x.id===id)
  const queue=[...rows.slice(i+1),...rows.slice(0,Math.max(0,i))]
  const pending=queue.filter(x=>x.id!==id&&!review.rating(x.id))
  return pending.find(x=>state.media[x.id+'-default'])??pending[0]
}
