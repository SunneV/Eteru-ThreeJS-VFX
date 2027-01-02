// Keep the full span of every pair. The long primaries and the shorter
// secondaries together describe the trailing edge from shoulder to tip.
export function feathers(a,capacity){
  const vertices=[],indices=[],seat=a.geometry.attributes.seat
  const w=a.indices[1],h=a.n/w
  const fans=[],covers=[]
  for(let pair=0;pair<3;pair++)for(const side of [-1,1]){
    const ids=[],secondary=[],crest=[]
    for(let i=0;i<a.count;i++){
      if(seat.getX(i)!==side||seat.getZ(i)!==pair)continue
      const lift=seat.getW(i),s=seat.getY(i)
      if(lift<.02||lift<.041&&s<.47)ids.push(i)
      else if(lift>.1)crest.push(i)
      else if(lift>.04)secondary.push(i)
    }
    ids.sort((i,j)=>seat.getY(i)-seat.getY(j))
    if(ids.length<2||!crest.length)return null
    fans.push({ids,crest})
    covers.push(secondary.sort((i,j)=>seat.getY(i)-seat.getY(j)))
  }
  const total=fans.reduce((n,{ids})=>n+ids.length,0)
  const scale=Math.min(1,capacity*.96/(total*5))
  for(const {ids,crest} of fans){
    const count=Math.floor(ids.length*scale)
    if(count<2)return null
    let previous
    for(let i=0;i<count;i++){
      const s=ids[Math.round(i*(ids.length-1)/(count-1))]
      const sample=(x,y,instance=s)=>{
        const id=instance*a.n+Math.round(x*(w-1))+w*Math.round((1-y)*(h-1))
        vertices.push(id)
        return vertices.length-1
      }
      // Short, elevated coverts describe the bend of the leading edge.
      const distance=j=>Math.abs(seat.getY(j)-seat.getY(s))
      const high=crest.reduce((j,k)=>distance(k)<distance(j)?k:j)
      const root=sample(.5,0),edge=sample(.25,.75),shaft=sample(.5,.5)
      const tip=sample(.5,1),ridge=sample(.5,.43,high)
      indices.push(root,edge,ridge,root,ridge,shaft,edge,tip,ridge,ridge,tip,shaft)
      // No triangle crosses from one wing to another. Adjacent primaries
      // overlap down the shaft but end in separate, independently moving tips.
      if(previous){
        const [p,r,z,e]=previous
        indices.push(p,r,root,r,edge,root,p,z,root)
        if(vertices[z]!==vertices[ridge])indices.push(z,ridge,root)
        indices.push(r,e,edge)
      }
      previous=[root,shaft,ridge,tip]
    }
  }
  // Shorter coverts create a second contour across the moving arm.
  const feather=plume(a),perSide=Math.floor((capacity-vertices.length)/8)
  for(const [j,ids] of covers.entries()){
    const n=Math.min(ids.length,Math.floor(perSide*[.5,.3,.2][j>>1]))
    for(let i=0;i<n;i++){
      const s=ids[Math.floor((i+.5)*ids.length/n)],base=vertices.length
      for(const q of feather.vertices)vertices.push(s*a.n+q)
      for(const q of feather.indices)indices.push(base+q)
    }
  }
  return {vertices,indices}
}

// Choose the centre of a plume at both ends. The outer two columns of
// the source plane are intentionally transparent for much of the take.
export function plume(a){
  const w=a.indices[1],h=a.n/w
  const p=(x,y)=>Math.round(x*(w-1))+w*Math.round((1-y)*(h-1))
  return {vertices:[p(.5,0),p(.25,.625),p(.75,.625),p(.5,1)],
    indices:[0,1,2,1,3,2]}
}
