// How a text is written: which places belong to one stroke, when the pen comes
// by, and where fire stands on it. A place is [x, y, …] in lines of text, a pair
// joins two places that lie next to each other on a stroke.

// Parts of letters that hang together, each with its way from where the pen is
// set down (at the top left) to its end, 0 to 1.
export function drawnOf(places,pairs){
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

// How much fire stands on a pair: a lot where it lies flat or ends at the top,
// none where the stroke only runs on upwards. `room` is less than one where
// letters are full of strokes, or the flames would fill them.
export function fuelOf(places,pairs,room){
  const higher=places.map(()=>0)
  for(const [a,b] of pairs){if(places[b][1]>places[a][1]+.02)higher[a]++;if(places[a][1]>places[b][1]+.02)higher[b]++}
  return pairs.map(([a,b])=>{
    const [low,top]=places[a][1]<places[b][1]?[a,b]:[b,a],flat=Math.abs(places[a][0]-places[b][0])/Math.hypot(places[a][0]-places[b][0],places[a][1]-places[b][1])
    return (higher[top]?Math.max(0,flat*1.5-.55):1)*room
  })
}

// Places with nothing under them, where fire drips.
export const lowsOf=places=>places.map((_,i)=>i).filter(i=>places.every(([x,y])=>Math.abs(x-places[i][0])>.055||y>places[i][1]-.03||y<places[i][1]-.75))

const clamp=x=>Math.min(1,Math.max(0,x)),known=new WeakMap()
// Half the length of a dot, and how far sparks sit apart on a stroke.
const DOT=.016,STEP=.075
// A text of strokes.js for the pen. pieces: [ax, ay, bx, by], the turn of both
// ends in the writing, 0 to 1, and how much fire stands on them. spots: even
// places on the strokes with their turn. lows: spots from which fire drips.
// Every line has a pen of its own. The next one is set down before the line
// over it is done. full: how much of the page is ink.
export function penned(text){
  if(known.has(text))return known.get(text)
  const {lines,wide,high,right}=text,pieces=[],spots=[],length=lines.flat().reduce((sum,s)=>sum+s.reduce((l,p,i)=>i?l+Math.hypot(p[0]-s[i-1][0],p[1]-s[i-1][1]):l,0),0)
  const full=length*.066/Math.max(.1,wide*high),room=clamp(1.5-3.4*full)*.85+.12,share=1/(1+.55*(lines.length-1))
  lines.forEach((strokes,row)=>{
    const places=[],at=new Map(),pairs=[],dots=[]
    const place=p=>{const key=p.map(v=>Math.round(v*1000)).join(' ');if(!at.has(key)){at.set(key,places.length);places.push(p)}return at.get(key)}
    for(const stroke of strokes){
      const own=stroke.map(place)
      if(own.length<2)dots.push(own[0])
      own.forEach((i,k)=>{if(k&&i!==own[k-1])pairs.push([own[k-1],i])})
    }
    const parts=drawnOf(places,pairs),fuel=fuelOf(places,pairs,room),reach=places.map(p=>p[0]),a=Math.min(...reach),b=Math.max(...reach)
    const turnOf=i=>{const [x]=parts[i].middle,u=(x-a)/Math.max(.1,b-a);return share*(.55*row+clamp(.84*(right?1-u:u)+.16*parts[i].along))}
    pairs.forEach(([i,j],k)=>{
      const p=places[i],q=places[j],from=turnOf(i),to=turnOf(j),count=Math.max(1,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/STEP))
      pieces.push([[...p,...q],from,to,fuel[k]])
      for(let n=0;n<count;n++){const m=(n+.5)/count;spots.push([p[0]+(q[0]-p[0])*m,p[1]+(q[1]-p[1])*m,from+(to-from)*m])}
    })
    for(const i of dots){const [x,y]=places[i];pieces.push([[x-DOT,y,x+DOT,y],turnOf(i),turnOf(i),.5*room]);spots.push([x,y,turnOf(i)])}
  })
  const own={pieces,spots,lows:lowsOf(spots),full}
  known.set(text,own)
  return own
}
