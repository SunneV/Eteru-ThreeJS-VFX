import {drawnOf,fuelOf,lowsOf} from '../../../shared/writing/pen.js'

// How a greeting is written: which places belong to one stroke. A place looks
// along its way for the next one, so that a line runs through without a gap.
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

// Where letters are full of strokes the flames stay low, or they fill them.
const roomOf=({places,wide,high})=>Math.min(places.length>400?.7:1,Math.max(.45,1.83-places.length/(wide*high)/40))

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
    known.set(wish.code,{step,pairs,dots,fuel:fuelOf(places,pairs,roomOf(wish)),parts:drawnOf(places,pairs),lows:lowsOf(places)})
  }
  const {step,pairs,dots,fuel,parts,lows}=known.get(wish.code)
  const turn=parts.map(({middle:[x,y],along})=>Math.min(1,Math.max(0,.64*turns[order](x/wide*2,y/high*2)+.36*along)))
  const strokes=pairs.map(([a,b],i)=>[[...places[a].slice(0,2),...places[b].slice(0,2)].map(v=>v*line),turn[a],turn[b],fuel[i]])
  // A dot has no neighbour: it is a short stroke of its own.
  for(const i of dots){const [x,y,a]=places[i],u=Math.cos(a)*step*.15,v=Math.sin(a)*step*.15;strokes.push([[x-u,y-v,x+u,y+v].map(n=>n*line),turn[i],turn[i],1])}
  return {strokes,turn,lows}
}
