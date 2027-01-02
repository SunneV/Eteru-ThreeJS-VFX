import {CELLS} from './maps.data.js'
import {mapOf,starsOf} from './countries.js'
import {freeOfStars,isWhite,keptIn,placedIn} from './signs.js'

// Where the sparks of a flag burn. A grid would cut every slanting edge into
// steps, and rows of equal lights look like a screen. So each field of colour
// gets as many sparks as it is large, and they push each other apart only a
// little: they stand loosely, but in line along every edge. Small fields are
// signs, there they push until all have the same room.
const [NX,NY]=CELLS,LOOSE=3,EVEN=9,NONE=7
const known=new Map(),grounds=new Map()
// The union of America lies between fifty large stars: it needs more and finer
// sparks, and they may come closer to a star. The crescent of Turkey is a sign.
// The eagle of Albania is a hole in the red, the one of Montenegro is gold on
// red: both need a fine edge. The great stars of Bosnia leave little blue. The
// leaf of Canada and the eagles of Mexico and Egypt are fine drawings.
const dense={us:{fine:{2:2.3},clear:.86,free:.95},tr:{fine:{1:1.35},sign:1},al:{fine:{0:1.75},sign:1},me:{fine:{1:1.62},sign:1},ba:{fine:{0:1.14}},xk:{fine:{0:1.06}},
  ca:{fine:{2:1.7},sign:1},mx:{fine:{3:4,4:4.6,5:4},sign:1},eg:{fine:{3:4.4},sign:1},pk:{fine:{2:2.3},sign:1}}

export function groundOf(code){
  if(grounds.has(code))return grounds.get(code)
  const cells=new Int8Array(NX*NY)
  let at=0
  for(const c of atob(mapOf(code)[1])){
    const byte=c.charCodeAt(0)
    // The first row is the upper one, here rows count from below.
    for(let k=(byte>>3)+1;k--;at++)cells[(NY-1-Math.floor(at/NX))*NX+at%NX]=(byte&7)===NONE?-1:byte&7
  }
  grounds.set(code,cells)
  return cells
}
// The colour at a place, below zero where nothing burns.
export const toneAt=(code,u,v)=>groundOf(code)[Math.min(NY-1,Math.max(0,Math.floor(v*NY)))*NX+Math.min(NX-1,Math.max(0,Math.floor(u*NX)))]

function cellsOf(code){
  // Around a star the ground stays dark, so that its points are seen.
  const free=freeOfStars(code,dense[code]?.clear??1.22),cells=groundOf(code).slice()
  for(let at=0;at<cells.length;at++){
    const u=(at%NX+.5)/NX,v=(Math.floor(at/NX)+.5)/NY
    if(!free(u,v)||keptIn(code,u,v))cells[at]=-1
  }
  return cells
}

// Fields: cells of one colour that touch each other.
export function fieldsOf(cells){
  const field=new Int16Array(cells.length).fill(-1),list=[]
  for(let first=0;first<cells.length;first++){
    if(cells[first]<0||field[first]>=0)continue
    const own=[first],tone=cells[first]
    field[first]=list.length
    for(let i=0;i<own.length;i++){
      const at=own[i],x=at%NX
      for(const to of [x>0?at-1:-1,x<NX-1?at+1:-1,at-NX,at+NX])if(to>=0&&to<cells.length&&field[to]<0&&cells[to]===tone){field[to]=list.length;own.push(to)}
    }
    list.push({tone,own:own.sort((a,b)=>a-b)})
  }
  return {field,list}
}

// Every cell belongs to the nearest spark of its field, and every spark moves
// into the middle of its cells. Returns how many cells each of them has.
function pushed(px,py,of,field,side,even){
  const count=px.length,bx=Math.ceil(NX/side),by=Math.ceil(NY/side),head=new Int32Array(bx*by),next=new Int32Array(count)
  const sx=new Float64Array(count),sy=new Float64Array(count),mass=new Int32Array(count)
  for(let step=0;step<EVEN;step++){
    head.fill(-1);sx.fill(0);sy.fill(0);mass.fill(0)
    for(let i=0;i<count;i++){const bin=Math.min(by-1,py[i]/side|0)*bx+Math.min(bx-1,px[i]/side|0);next[i]=head[bin];head[bin]=i}
    for(let at=0;at<field.length;at++){
      const f=field[at],x=at%NX+.5,y=(at/NX|0)+.5
      if(f<0)continue
      const left=Math.max(0,(x/side|0)-1),right=Math.min(bx-1,(x/side|0)+1),top=Math.min(by-1,(y/side|0)+1)
      let best=-1,least=1e9
      for(let j=Math.max(0,(y/side|0)-1);j<=top;j++)for(let i=left;i<=right;i++)for(let p=head[j*bx+i];p>=0;p=next[p]){
        const dx=px[p]-x,dy=py[p]-y,d=dx*dx+dy*dy
        if(d<least&&of[p]===f){least=d;best=p}
      }
      if(best>=0){sx[best]+=x;sy[best]+=y;mass[best]++}
    }
    for(let i=0;i<count;i++)if(mass[i]&&(step<LOOSE||even[of[i]])){px[i]=sx[i]/mass[i];py[i]=sy[i]/mass[i]}
  }
  return mass
}

// How far a spark may stream before it leaves its colour, as a share of the
// height. At the outer edge of the flag nothing holds it.
function reachAt(cells,x,y,tone){
  const at=Math.floor(y)*NX,start=Math.floor(x)
  let left=0,right=0
  while(start-left>0&&left<9&&cells[at+start-left-1]===tone)left++
  while(start+right<NX&&right<14&&cells[at+start+right]===tone)right++
  return Math.min(start+right>=NX?1:right/.62,start-left<=0?1:(left+.5)/.30)/NY+.010
}

// `many`: sparks of a flag without signs. Small fields are signs: they get
// more and finer sparks, and white gets more because it has to outshine the
// rest. Returns [u, v, colour, room, reach, sign]: the room and the reach as
// shares of the height, `sign` is 1 for a spark that draws a small thing.
export function formationOf(code,many){
  const key=code+many
  if(known.has(key))return known.get(key)
  const cells=cellsOf(code),{field,list}=fieldsOf(cells),room=NX*NY/many,px=[],py=[],of=[],more=dense[code]
  const small=list.map(({own,tone})=>{if(more?.sign&&more.fine[tone])return 1;const share=Math.min(1,Math.max(0,(own.length/cells.length-.004)/.05));return 1-share*share*(3-2*share)})
  const quota=list.map(({own,tone},f)=>{
    const fine=more?.fine[tone]??(1+.9*small[f])*(isWhite(code,tone)?1.15:1)
    return own.length<room*.4?0:Math.max(1,Math.round(own.length*fine/room))
  })
  const put=(x,y,f)=>{px.push(x);py.push(y);of.push(f)},left=[...quota]
  // An even sequence fills the large fields, the rest is laid along the cells.
  for(let k=1;k<many*3;k++){
    const x=k*.7548776662%1*NX,y=k*.5698402910%1*NY,f=field[Math.floor(y)*NX+Math.floor(x)]
    if(f>=0&&left[f]>0){left[f]--;put(x,y,f)}
  }
  left.forEach((n,f)=>{for(let k=0;k<n;k++){const at=list[f].own[Math.floor((k+.5)/n*list[f].own.length)];put(at%NX+.5,Math.floor(at/NX)+.5,f)}})
  const mass=pushed(px,py,of,field,Math.sqrt(room),small.map(s=>s>.4)),free=freeOfStars(code,more?.free??1.08)
  // Pushed about, a few of them came to lie on a star: these are left out.
  const sparks=px.flatMap((x,i)=>{
    const y=py[i],{tone}=list[of[i]]??{}
    return mass[i]&&free(x/NX,y/NY)?[[x/NX,y/NY,tone,Math.sqrt(mass[i])/NY,reachAt(cells,x,y,tone),+(small[of[i]]>.4)]]:[]
  })
  sparks.push(...placedIn(code,many).map(([u,v,tone,size])=>[u,v,tone,size,.012,1]))
  known.set(key,sparks)
  return sparks
}
