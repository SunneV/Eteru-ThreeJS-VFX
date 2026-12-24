// How a greeting is written: which places belong to one stroke, and when the
// pen comes by. A place looks along its way for the next one, so that a line
// runs through without a gap.
const CELL=.12,known=new Map()

function joined(places){
  const cells=new Map(),cell=v=>Math.floor(v/CELL),seen=new Set(),used=new Set(),pairs=[]
  places.forEach(([x,y],i)=>{const key=cell(x)+' '+cell(y);cells.has(key)?cells.get(key).push(i):cells.set(key,[i])})
  // Everything close to a place: [which, dx, dy, how far].
  const around=places.map(([x,y],i)=>{
    const list=[]
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const j of cells.get((cell(x)+a)+' '+(cell(y)+b))??[]){
      const dx=places[j][0]-x,dy=places[j][1]-y,d=Math.hypot(dx,dy)
      if(j!==i&&d>1e-4&&d<=CELL)list.push([j,dx,dy,d])
    }
    return list
  })
  const gaps=around.filter(l=>l.length).map(l=>Math.min(...l.map(n=>n[3]))).sort((a,b)=>a-b),step=gaps[gaps.length>>1]??.06
  places.forEach(([,,a],i)=>{
    for(const side of [-1,1]){
      const ux=Math.cos(a)*side,uy=Math.sin(a)*side
      let best=-1,least=9
      for(const [j,dx,dy,d] of around[i]){
        const along=(dx*ux+dy*uy)/d
        if(d<step*1.75&&along>.62&&d/along<least){least=d/along;best=j}
      }
      const key=Math.min(i,best)+'-'+Math.max(i,best)
      if(best<0||seen.has(key))continue
      seen.add(key);used.add(i).add(best)
      pairs.push([i,best])
    }
  })
  return {step,pairs,dots:places.map((_,i)=>i).filter(i=>!used.has(i))}
}

// Parts of letters that hang together, each with its way from where the pen is
// set down (at the top left) to its end, 0 to 1.
function drawnOf(places,pairs){
  const next=places.map(()=>[]),far=new Array(places.length).fill(-1),parts=[]
  for(const [a,b] of pairs){next[a].push(b);next[b].push(a)}
  for(let first=0;first<places.length;first++){
    if(far[first]>=0)continue
    const own=[first]
    far[first]=0
    for(const i of own)for(const j of next[i])if(far[j]<0){far[j]=0;own.push(j)}
    const start=own.reduce((m,i)=>places[i][0]*.6-places[i][1]<places[m][0]*.6-places[m][1]?i:m,own[0]),walk=[start],seen=new Set(walk)
    for(const i of walk)for(const j of next[i])if(!seen.has(j)){seen.add(j);far[j]=far[i]+1;walk.push(j)}
    const last=Math.max(6,far[walk.at(-1)]),middle=[0,1].map(k=>own.reduce((sum,i)=>sum+places[i][k],0)/own.length)
    for(const i of own)parts[i]={middle,along:far[i]/last}
  }
  return parts
}

function fuelOf({places,wide,high},pairs){
  // Where letters are full of strokes the flames stay low, or they fill them.
  const higher=places.map(()=>0),room=Math.min(places.length>400?.7:1,Math.max(.45,1.83-places.length/(wide*high)/40))
  for(const [a,b] of pairs){if(places[b][1]>places[a][1]+.02)higher[a]++;if(places[a][1]>places[b][1]+.02)higher[b]++}
  return pairs.map(([a,b])=>{
    const [low,top]=places[a][1]<places[b][1]?[a,b]:[b,a],flat=Math.abs(places[a][0]-places[b][0])/Math.hypot(places[a][0]-places[b][0],places[a][1]-places[b][1])
    return (higher[top]?Math.max(0,flat*1.5-.55):1)*room
  })
}

// order 0 begins in the middle of the page, 1 at the left, 2 at the top.
const turns=[(x,y)=>Math.abs(x),x=>.5+.5*x,(x,y)=>.5+.14*x-.36*y]
// strokes: [ax, ay, bx, by] in metres, the turn of both ends, and how much
// fire stands on it: a lot where it lies flat or ends at the top, none where
// it only runs on upwards. turn: the turn of every place in the writing, 0 to
// 1. lows: places with nothing under them, where fire drips.
export function writingOf(wish,line,order){
  const {places,wide,high}=wish
  if(!known.has(wish.code)){
    const {step,pairs,dots}=joined(places)
    known.set(wish.code,{step,pairs,dots,fuel:fuelOf(wish,pairs),parts:drawnOf(places,pairs),lows:places.map((_,i)=>i).filter(i=>places.every(([x,y])=>Math.abs(x-places[i][0])>.055||y>places[i][1]-.03||y<places[i][1]-.75))})
  }
  const {step,pairs,dots,fuel,parts,lows}=known.get(wish.code)
  const turn=parts.map(({middle:[x,y],along})=>Math.min(1,Math.max(0,.64*turns[order](x/wide*2,y/high*2)+.36*along)))
  const strokes=pairs.map(([a,b],i)=>[[...places[a].slice(0,2),...places[b].slice(0,2)].map(v=>v*line),turn[a],turn[b],fuel[i]])
  // A dot has no neighbour: it is a short stroke of its own.
  for(const i of dots){const [x,y,a]=places[i],u=Math.cos(a)*step*.15,v=Math.sin(a)*step*.15;strokes.push([[x-u,y-v,x+u,y+v].map(n=>n*line),turn[i],turn[i],1])}
  return {strokes,turn,lows}
}
