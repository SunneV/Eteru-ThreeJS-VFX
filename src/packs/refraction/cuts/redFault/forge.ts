import {Float32BufferAttribute,OctahedronGeometry} from 'three'
import {buildGeometry} from '../../../../core/geometry/index.js'
import {copiesOf,creased,dice,merged,turned} from '../../../../core/formKit/index.js'

// Each tooth is a closed slice of the intact blade.
// Consecutive teeth use the very same oblique cut for both of their caps.
function ring(side,v,edge,layout){
  const shoulder=Math.max(0,1-Math.abs(edge-.84)*7.2)
  const width=(.228+.107*edge+(.046+.039*layout)*shoulder)*Math.min(1,.012+edge*2.7)
  const depth=.127*Math.min(1,.024+v*5)
  const section=[[0,.57],[.26,1],[.72,.59],[1,.032],[1,-.032],[.72,-.59],[.26,-1],[0,-.57]]
  return section.map(([x,z])=>[x*width*side,2.67*(v+x*(edge-v)),z*depth])
}

function hull(bottom,top){
  const points=[],n=top.length
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    points.push(...bottom[i],...bottom[j],...top[i],...bottom[j],...top[j],...top[i])
  }
  for(let i=1;i<n-1;i++){
    points.push(...bottom[0],...bottom[i+1],...bottom[i],...top[0],...top[i],...top[i+1])
  }
  const g=buildGeometry({position:[points,3]})
  g.computeVertexNormals()
  return creased(g,.978)
}

// The quillons turn back towards the point. In silhouette their two
// knife edges and the deep notch separate the guard from the blade.
function quillon(side){
  const cuts=[[.025,2.67,.18,.21],[.33,2.67,.178,.168],[.57,2.74,.082,.117],
    [.74,2.72,.103,.119],[.91,2.61,.14,.123],[1.02,2.47,.081,.064],[1.116,2.21,.007,.004]]
  const levels=cuts.map(([x,y,a,z])=>[[x*side,y+a,0],[x*side,y,z],[x*side,y-a,0],[x*side,y,-z]])
  return merged(levels.slice(1).map((level,i)=>hull(levels[i],level)))
}

function hilt(detail){
  const round=detail.pick(13,9,6)
  const grip=turned([[.139,2.8],[.127,2.93],[.102,3.21],[.119,3.49],[.14,3.55]],round)
  const cuff=y=>turned([[.132,y-.047],[.152,y-.018],[.152,y+.017],[.131,y+.042]],round)
  const crown=turned([[.115,3.51],[.191,3.6],[.164,3.708],[.02,3.87],[0,3.88]],round)
  return [merged([grip,cuff(2.92)]),merged([cuff(3.48),crown])]
}

export function forge(s){
  const {own:{count,layout},detail}=s,r=dice(s.recipe.seed,393)
  const pieces=[],edges=[]
  function add(geometry,material,centre,side,site){
    pieces.push({geometry,material,seat:[...centre,side],trait:[site,r.next(),r.next(),r.next()]})
  }
  // The edges alternate in length against the central ridge. Both
  // halves of the fuller must still meet exactly at every inner cut.
  const seams=Array.from({length:count-1},(_,i)=>(i+1+(i%2?1:-1)*r.range(.22,.37))/count)
  for(const side of [-1,1]){
    let base=ring(side,0,0,layout)
    for(let i=0;i<count;i++){
      const edge=i===count-1?1:(i+1+(i%2?-1:1)*r.range(.24,.41))/count
      const end=ring(side,seams[i]??1,edge,layout)
      const mid=[.5*(base[3][0]+end[3][0])*.48,.5*(base[0][1]+end[0][1]),0]
      add(hull(base,end),0,mid,side,.07+.74*(i+.33)/count)
      edges.push([[base[3][0],base[3][1],end[3][0],end[3][1]],pieces.at(-1).trait])
      base=end
    }
    add(quillon(side),1,[side*.57,2.61,0],side,.843)
  }
  const gem=creased(new OctahedronGeometry(1).scale(.337,.41,.26).translate(0,2.68,0))
  const [leather,brass]=hilt(detail)
  add(gem,2,[0,2.68,0],-1,.946)
  add(leather,3,[0,3.19,0],1,.919)
  add(brass,4,[0,3.64,0],1,.988)

  // The metal and glass share one draw. The pivots and departure times
  // are also instance data for short trails left by the rising fragments.
  const pivot=[],journey=[]
  for(const {geometry,seat,trait} of pieces){
    const n=geometry.index?.count??geometry.attributes.position.count
    for(let i=0;i<n;i++){pivot.push(...seat);journey.push(...trait)}
  }
  const geometry=merged(pieces.map(p=>p.geometry),(_,i,index)=>pieces[index].material)
  geometry.setAttribute('pivot',new Float32BufferAttribute(pivot,4))
  geometry.setAttribute('journey',new Float32BufferAttribute(journey,4))
  const copies=copiesOf(pieces.length,i=>[pieces[i].seat,pieces[i].trait])
  return {geometry,copies,edges:copiesOf(edges.length,i=>edges[i])}
}
