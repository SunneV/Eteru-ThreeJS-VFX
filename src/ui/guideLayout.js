// Finds room for the notes of the view guide. Rectangles are {x,y,w,h} in
// CSS pixels, so the search needs no document and gives one answer per input.
const GAP=12,NEAR=34,EDGE=10,HIDDEN=.3
const right=r=>r.x+r.w,bottom=r=>r.y+r.h
const shared=(a,b)=>Math.max(0,Math.min(right(a),right(b))-Math.max(a.x,b.x))*Math.max(0,Math.min(bottom(a),bottom(b))-Math.max(a.y,b.y))
const grow=(r,by)=>({x:r.x-by,y:r.y-by,w:r.w+2*by,h:r.h+2*by})
const clamp=(value,low,high)=>Math.max(low,Math.min(high,value))

// One axis of an arrow: across a gap it joins the facing edges, along a
// shared stretch it runs through the middle. It stays off rounded corners.
function axis(a,size,b,length,across){
  const gap=b-a-size>0?1:a-b-length>0?-1:0
  if(across&&gap)return gap>0?[a+size,b]:[a,b+length]
  const inset=Math.min(26,length/3),own=Math.min(20,size/3)
  const to=clamp((Math.max(a,b)+Math.min(a+size,b+length))/2,b+inset,b+length-inset)
  return [clamp(to,a+own,a+size-own),to]
}
// The arrow from a note to its area, drawn over the wider of the two gaps.
export function between(card,target){
  const wide=Math.max(target.x-right(card),card.x-right(target)),high=Math.max(target.y-bottom(card),card.y-bottom(target))
  const [fx,tx]=axis(card.x,card.w,target.x,target.w,wide>=high),[fy,ty]=axis(card.y,card.h,target.y,target.h,high>wide)
  return {from:{x:fx,y:fy},to:{x:tx,y:ty},length:Math.hypot(tx-fx,ty-fy)}
}
const side=(a,b,p)=>Math.sign((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x))
const crosses=(a,b)=>side(a.from,a.to,b.from)*side(a.from,a.to,b.to)<0&&side(b.from,b.to,a.from)*side(b.from,b.to,a.to)<0
function passes(line,rect){
  for(let i=1;i<12;i++){
    const x=line.from.x+(line.to.x-line.from.x)*i/12,y=line.from.y+(line.to.y-line.from.y)*i/12
    if(x>rect.x&&x<right(rect)&&y>rect.y&&y<bottom(rect))return true
  }
  return false
}

function best(i,targets,cards,placed,area,step,taken){
  const {w,h}=cards[i],target=targets[i]
  let found=null
  for(let y=area.y+EDGE;y+h<=bottom(area)-EDGE;y+=step)for(let x=area.x+EDGE;x+w<=right(area)-EDGE;x+=step){
    const card={x,y,w,h}
    if(shared(card,target)||placed.some(p=>shared(grow(card,GAP),p.card))||taken.some(r=>shared(grow(card,GAP),r)))continue
    const line=between(card,target)
    let cost=line.length<NEAR?(NEAR-line.length)*4:line.length-NEAR+(line.length/90)**2*12
    if(found&&cost>=found.cost)continue
    for(let k=0;k<targets.length;k++)if(k!==i){
      const covered=shared(card,targets[k])
      if(covered)cost+=60+900*covered/Math.min(w*h,targets[k].w*targets[k].h)
      if(passes(line,targets[k]))cost+=70
    }
    for(const p of placed){
      if(passes(line,p.card)||passes(p.line,card))cost+=500
      if(crosses(line,p.line))cost+=260
    }
    if(!found||cost<found.cost)found={card,line,cost}
  }
  return found
}

// Notes go down in several orders, then each one may move again now that all
// the others are known. The calmest result wins. `taken` holds rectangles
// that must stay free. Returns null when the notes do not all fit, cross an
// arrow or hide too much of what they explain. Then the caller shows them
// one by one.
export function arrange(targets,cards,area,step=14,taken=[]){
  const all=targets.map((_,i)=>i),by=key=>[...all].sort((a,b)=>key(a)-key(b))
  const orders=[all,[...all].reverse(),by(i=>targets[i].x),by(i=>-cards[i].h*cards[i].w),by(i=>targets[i].w*targets[i].h),by(i=>targets[i].y)]
  const find=(i,placed)=>best(i,targets,cards,placed,area,step,taken)
  let winner=null
  for(const order of orders){
    const result=[]
    for(const i of order){
      const spot=find(i,result.filter(Boolean))
      if(!spot)break
      result[i]=spot
    }
    if(result.filter(Boolean).length<all.length)continue
    for(let round=0,moved=true;moved&&round<3;round++){
      moved=false
      for(const i of order){
        const {card}=result[i],spot=find(i,result.filter((_,k)=>k!==i))
        moved||=spot.card.x!==card.x||spot.card.y!==card.y
        result[i]=spot
      }
    }
    const cost=result.reduce((sum,spot)=>sum+spot.cost,0)
    if(!winner||cost<winner.cost)winner={cost,result}
  }
  if(!winner||winner.result.some(({line})=>winner.result.some(other=>other.line!==line&&passes(line,other.card))))return null
  const covers=winner.result.reduce((sum,{card},i)=>sum+targets.reduce((most,target,k)=>k===i?most:Math.max(most,shared(card,target)),0),0)
  if(covers>HIDDEN*cards.reduce((sum,{w,h})=>sum+w*h,0))return null
  return winner.result.map(({card,line})=>({...card,...line}))
}
