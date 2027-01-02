import {BufferAttribute,BufferGeometry} from 'three'
import {BURSTS} from './clockTime.js'
import {CLOCK} from './timing.js'

// The glass of the dial is cut from the start, in the way it is going to
// break: cracks run from the middle to the rim, new ones join them on their
// way, and short ones tie them together. All pieces share their corners, so
// nothing is seen of it before.
export const GLASS=2.5
// Rings of a web, how often a tie is missing, how often a piece is split, how
// crooked the cracks are.
const ways=[{rings:[.20,.38,.58,.79],open:.07,split:.16,bent:.16},{rings:[.24,.50,.78],open:.20,split:.55,bent:.10},{rings:[.17,.36,.60,.82],open:.14,split:.34,bent:.34}]
const NOON=Math.PI/2,wrapped=a=>Math.atan2(Math.sin(a),Math.cos(a))

function pieces({roll,layout,count}){
  const {rings,open,split,bent}=ways[layout],marks=[0,...rings,1],last=marks.length-1,step=2*Math.PI/count,loud=2*roll.int(0,Math.floor(count/2)-1),across=2*Math.round((loud+count/2)/2)%count
  // Every second crack starts in the middle, the others on some ring. One
  // crack goes right across the dial and is the first to be heard.
  const rays=Array.from({length:count},(_,i)=>({from:i%2?roll.int(1,2)+(roll.chance(.25)?1:0):0,main:i%2===0,burst:i===loud||i===across?0:i%2?roll.int(2,4):roll.int(1,3)}))
  const nodes=rays.map((ray,i)=>{let off=roll.range(-.2,.2);return marks.map((m,j)=>{
    // Two cracks never cross.
    off=Math.max(-.34,Math.min(.34,off+roll.range(-1,1)*bent*(j<last?1:.4)))
    const a=(i+off)*step
    const r=GLASS*(j===0?0:j===last?1:m*(1+roll.range(-.13,.13)))
    return [Math.cos(a)*r,Math.sin(a)*r]})})
  const out=[]
  for(let j=0;j<last;j++){
    const now=rays.map((r,i)=>i).filter(i=>rays[i].from<=j)
    for(const [n,i] of now.entries()){
      const k=now[(n+1)%now.length],between=[]
      for(let x=(i+1)%count;x!==k;x=(x+1)%count)if(rays[x].from===j+1)between.push(x)
      const tie=j===last-1?0:.42,ray=x=>rays[x].main?1:.66
      // [corner, strength of the crack that starts there]
      const inner=j?[[nodes[k][j],.42]]:[],cell=[[nodes[i][j],ray(i)],[nodes[i][j+1],tie],...between.map(x=>[nodes[x][j+1],tie]),[nodes[k][j+1],ray(k)],...inner]
      out.push({cell,i,k,j})
    }
  }
  // The twelve lies on one large piece of its own: all cells of the two outer
  // rings round noon make it.
  const low=last-2,seats=rays.map((r,i)=>({i,off:wrapped(i*step-NOON)})).filter(({i})=>rays[i].from<=low)
  const right=seats.filter(s=>s.off<-.22).sort((a,b)=>b.off-a.off)[0].i,left=seats.filter(s=>s.off>.22).sort((a,b)=>a.off-b.off)[0].i
  const under=new Set();for(let x=right;x!==left;x=(x+1)%count)under.add(x)
  const own=out.filter(c=>c.j>=low&&under.has(c.i)),order=x=>(x.i-right+count)%count,arc=(j,at)=>own.filter(c=>c.j===j).sort((a,b)=>order(a)-order(b)).flatMap(at)
  for(const c of own)c.gone=true
  const outer=arc(last-1,c=>c.cell.slice(1,c.cell.length-2)),inner=arc(low,c=>[[c.cell[0][0],.42]]).slice(1).reverse()
  const noon=[[nodes[right][low],rays[right].main?1:.66],[nodes[right][low+1],rays[right].main?1:.66],...outer,[nodes[left][last],rays[left].main?1:.66],[nodes[left][low+1],rays[left].main?1:.66],[nodes[left][low],.42],...inner]
  // Some ties are missing: two pieces are one long splinter. Others are split.
  const done=[noon]
  for(const p of out){
    if(p.gone)continue
    const above=out.find(q=>!q.gone&&q!==p&&q.j===p.j+1&&q.i===p.i&&q.cell.length===4&&p.cell.length===4)
    if(p.j>0&&above&&roll.chance(open)){above.gone=true;done.push([p.cell[0],[...above.cell[0]],above.cell[1],above.cell[2],[above.cell[3][0],p.cell[2][1]],p.cell[3]]);continue}
    if(p.j>0&&p.cell.length===4&&roll.chance(split)){
      const [a,b,c,d]=p.cell
      if(roll.chance(.5))done.push([a,b,[c[0],.3]],[[a[0],.3],c,d]);else done.push([a,[b[0],.3],d],[b,c,[d[0],.3]])
      continue
    }
    done.push(p.cell)
  }
  // The second at which the crack along an edge springs open. Both pieces ask
  // for the same edge, so it follows from nothing but its place.
  const when=(from,to,power)=>{
    const [x,y]=from.map((v,j)=>(v+to[j])/2),i=((Math.round(Math.atan2(y,x)/step)%count)+count)%count,r=Math.hypot(...from)/GLASS,late=.09*((i*.618+r*3.1)%1)
    if(rays[i].burst&&Math.max(r,Math.hypot(...to)/GLASS)>.9)return CLOCK.blow-.24+late
    const burst=rays[i].burst+(power<.5?2:0)+(r>.45&&rays[i].burst?1:0)
    return BURSTS[Math.min(BURSTS.length-1,burst)]+(burst?late:r*.05)
  }
  return {cells:done as [number[],number][][],when}
}
// One mesh of all pieces. `home` = middle and own number, one more for the
// piece with the twelve. `rim` = metres to the nearest cut, which side of it (0 on a side
// wall), strength of that cut. `run` = metres along the cut, its length, the
// second at which it opens.
export function shards(own,front=.03,back=-.05){
  const {cells,when}=pieces(own),position=[],normal=[],home=[],rim=[],run=[]
  for(const [n,cell] of cells.entries()){
    const mid=[0,1].map(j=>cell.reduce((s,[p])=>s+p[j],0)/cell.length),id=(n+.5)/cells.length+(n?0:1)
    // Corners run clockwise in the web, the front needs them the other way.
    const put=(p,z,way,edge,go)=>{position.push(p[0],p[1],z);normal.push(...way);home.push(...mid,id);rim.push(...edge);run.push(...go)}
    for(const [i,[a,deep1]] of cell.entries()){
      const [b]=cell[(i+1)%cell.length],x=b[0]-a[0],y=b[1]-a[1],long=Math.hypot(x,y)
      if(long<1e-4)continue
      let out=[y/long,-x/long,0]
      const far=(a[0]-mid[0])*out[0]+(a[1]-mid[1])*out[1],[c,d]=far>0?[a,b]:[b,a],deep=Math.abs(far),power=Math.max(.05,deep1)
      if(far<0)out=out.map(v=>-v)
      // A crack runs outwards, whichever of its two pieces looks at it.
      const [from,to]=Math.hypot(...a)<Math.hypot(...b)?[a,b]:[b,a],ux=(to[0]-from[0])/long,uy=(to[1]-from[1])/long,side=Math.sign(ux*(mid[1]-from[1])-uy*(mid[0]-from[0]))||1
      const open=when(from,to,power),at=p=>[(p[0]-from[0])*ux+(p[1]-from[1])*uy,long,open]
      for(const [p,h] of [[mid,deep],[c,0],[d,0]])put(p,front,[0,0,1],[h,side,power],at(p))
      for(const [p,h] of [[mid,deep],[d,0],[c,0]])put(p,back,[0,0,-1],[h,side,power],at(p))
      for(const [p,z] of [[c,front],[c,back],[d,front],[d,front],[c,back],[d,back]])put(p,z,out,[1,0,1],at(p))
    }
  }
  const g=new BufferGeometry()
  for(const [name,data] of Object.entries({position,normal,home,rim,run}))g.setAttribute(name,new BufferAttribute(new Float32Array(data),3))
  return g
}
