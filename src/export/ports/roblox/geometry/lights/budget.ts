import {spread} from '../spread.js'

// Fixed low-discrepancy tie-break, independent of time and engine RNG.
function tie(i){
  const x=(i+1)*.6180339887498949
  return x-Math.floor(x)
}
// A field can mix one head, impact and afterglow with hundreds of short
// sparks. Their radius distinguishes them even between survey peaks.
function anchors(a,ids,peak){
  if(a.mode||ids.length<49||!a.radius)return []
  const ranked=ids.slice().sort((i,j)=>a.radius[j]-a.radius[i]||i-j)
  const typical=a.radius[ranked[Math.floor(.25*ids.length)]]
  const floor=Math.max(typical*3.5,a.radius[ranked[0]]*.18)
  return ranked.filter(i=>a.radius[i]>floor&&peak[i]>.12).slice(0,6)
}

function priority(a){
  const {mode,track}=a
  const {ids,integrated,peak,high,live,frames,centers}=track.profile()
  const rank=new Float32Array(integrated.length)
  const glyph=mode==='max',field=mode==='streak'
  for(const i of ids){
    const value=integrated[i]
    // A long thin luminous mark must outrank a short bright speck.
    rank[i]=glyph?value:field?(.4+tie(i))*(.8+.2*Math.min(1,value)):(.2+tie(i))*Math.sqrt(value*peak[i])
  }
  ids.sort((i,j)=>rank[j]-rank[i]||i-j)
  const cut=glyph?.32*(rank[ids[Math.floor(ids.length*.2)]]||0):0
  const first=glyph?ids.filter(i=>rank[i]>cut).length:0
  const population=Math.max(1,high*.35+.65*live/Math.max(1,frames))
  const share=population**.62*(a.volume?.share??(field?2.5:1))
  // A sparse small population benefits from one spare slot for handover.
  const desired=ids.length<=8||high>=.85*ids.length?ids.length:high+Number(ids.length<=48)
  return {a,ids,first,centers,share,n:0,cores:0,anchors:anchors(a,ids,peak),cap:glyph?first:Math.min(ids.length,desired)}
}

// Called after the real non-sprite topology has been appended. This also
// spends a surface simplifier's unused allowance without touching its shape.
export function distribute(rows,remaining){
  if(!Number.isSafeInteger(remaining)||remaining<0||remaining>9600)throw RangeError('Invalid remaining vertex budget')
  const plans=rows.map(priority)
  const protectedCount=plans.reduce((s,p)=>s+p.first,0)
  const reserve=Math.min(Math.floor(remaining*.68/6),protectedCount)
  for(const p of plans)if(p.first){
    p.n=Math.floor(reserve*p.first/protectedCount)
    remaining-=6*p.n
  }
  function grant(price,score,key){
    while(remaining>=price){
      let best,high=0
      for(const row of plans){
        const s=score(row)
        if(s>high){high=s;best=row}
      }
      if(!best)break
      best[key]++
      remaining-=price
    }
  }
  for(const p of plans)if(p.anchors.length){
    const n=Math.min(p.anchors.length,Math.floor(remaining*.27/32))
    if(!n)continue
    const front=p.anchors.slice(0,n)
    p.ids=front.concat(p.ids.filter(id=>!front.includes(id)))
    p.cores=p.n=n
    remaining-=n*32
  }
  // Small populations can contain broad luminous discs or smoke.
  for(const p of plans)if(!p.a.mode&&p.ids.length<=48&&p.a.best>.45){
    p.n=Math.min(p.cap,Math.floor(remaining/6))
    remaining-=p.n*6
    p.cores=Math.min(p.n,Math.floor(remaining/26),Math.max(1,Math.floor(remaining*.055/26)),Math.ceil(p.n*.42))
    remaining-=26*p.cores
  }
  grant(6,p=>p.n<p.cap?p.share/(p.n+.5):0,'n')
  grant(26,p=>!p.a.mode&&p.cores<p.n?p.share/(p.cores+1):0,'cores')
  for(const p of plans)if(p.centers&&p.n&&p.n<p.ids.length){
    const keep=spread(p.ids,p.n,p.centers)
    const used=new Set(keep)
    p.ids=keep.concat(p.ids.filter(i=>!used.has(i)))
  }
  return plans.map(p=>({...p,cost:p.n*6+p.cores*26,chosen:p.ids.slice(0,p.n)}))
}
