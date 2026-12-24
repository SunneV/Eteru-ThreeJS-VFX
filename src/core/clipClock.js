import {clamp} from './ballistics.js'

// `retime` holds pairs [part of the window, second of the effect]. Between
// them the speed changes without a jolt and never turns back. Two pairs at
// one part cut, a pair with the same second as the one before holds.
function runsOf(pairs){
  const runs=[]
  for(const pair of pairs){
    const run=runs.at(-1)
    if(run&&pair[0]>run.at(-1)[0])run.push(pair)
    else runs.push([pair])
  }
  return runs.map(run=>{
    const n=run.length,rise=run.slice(1).map((b,i)=>(b[1]-run[i][1])/(b[0]-run[i][0]))
    // Harmonic mean of both sides (Fritsch and Butland): monotone, flat at a turn.
    const slope=run.map((_,i)=>{
      const before=rise[i-1],after=rise[i]
      if(before===undefined||after===undefined)return after??before??0
      return before*after<=0?0:2*before*after/(before+after)
    })
    return {from:run[0][0],to:run[n-1][0],at(u){
      if(n===1)return run[0][1]
      let i=0
      while(i<n-2&&run[i+1][0]<=u)i++
      const [a,x]=run[i],[b,y]=run[i+1],h=b-a,k=clamp((u-a)/h,0,1),q=1-k
      return x*q*q*(1+2*k)+y*k*k*(3-2*k)+h*k*q*(q*slope[i]-k*slope[i+1])
    }}
  })
}

// The clock of one actor: which second of its effect belongs to a moment of
// the scene. `beyond` is how far the window has run ahead of the effect, so
// wind and light go on while a story waits.
export function clipClock(retime,span){
  if(!retime?.length)return null
  const runs=runsOf(retime),local=u=>(runs.findLast(r=>u>=r.from)??runs[0]).at(u),first=local(0)
  const runOf=second=>runs.find(r=>r.at(r.from)<=second&&second<=r.at(r.to))
  return {local,beyond:u=>u*span+first-local(u),
    // False for a second that was cut out.
    shows:second=>Boolean(runOf(second)),
    // The first moment at which the effect shows this second.
    when(second){
      const run=runOf(second)
      if(!run)return second<first?0:1
      let a=run.from,b=run.to
      for(let i=0;i<24;i++){const m=(a+b)/2;if(run.at(m)<second)a=m;else b=m}
      return b
    }}
}
