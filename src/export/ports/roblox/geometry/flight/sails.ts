// The last row of a sail lies beyond its ragged edge. In opaque meshes
// even one clipped corner erases the entire adjacent face. Keep the
// nearest live point on each longitudinal fibre, sampled over the take.
export function studySail(a,instance,start){
  if(a.count!==10||!a.material?.uniforms?.uWeb||!a.material.uniforms.uSkin)return
  const mask=a.sailMask??=new Uint8Array(a.n*a.count)
  for(let i=0;i<a.n;i++)if(a.colors[start+4*i+3]>.01)mask[instance*a.n+i]=1
}

function chart(a){
  const w=a.indices[1],h=a.n/w
  const vertices=[],indices=[]
  function sample(s,x,y,inside=false){
    const base=s*a.n,i=Math.round(x*(w-1)),j=Math.round((1-y)*(h-1))
    let k=base+j*w+i
    if(inside&&a.sailMask&&!a.sailMask[k]){
      for(let d=1;d<h;d++){
        if(j+d<h&&a.sailMask[k+d*w]){k+=d*w;break}
        if(j>=d&&a.sailMask[k-d*w]){k-=d*w;break}
      }
    }
    vertices.push(k)
    return vertices.length-1
  }
  return {vertices,indices,sample,w,h}
}

// All ten sails remain attached to the original wrist and fingers.
// The three outer fans on each wing collapse to one point at the wrist.
export function sails(a,capacity){
  const {vertices,indices,sample,w,h}=chart(a)
  // Two rows can meet on the same live texel at a torn edge.
  function face(i,j,k){
    if(vertices[i]!==vertices[j]&&vertices[i]!==vertices[k]&&vertices[j]!==vertices[k])indices.push(i,j,k)
  }
  let nx=3,ny=3,score=0
  for(let x=3;x<=w;x+=2)for(let y=3;y<=h;y++){
    const cost=6*(1+x*(y-1))+2*x*y+2*x*Math.ceil(y/2)
    const quality=cost/(1+Math.abs(Math.log((y-1)/(x-1)*.68))*.22)
    if(cost<=capacity&&quality>score){nx=x;ny=y;score=quality}
  }
  for(let side=0;side<2;side++)for(let k=0;k<5;k++){
    const s=2*k+side,rows=k===4?Math.ceil(ny/2):ny
    let previous
    for(let j=0;j<rows;j++){
      const line=[]
      for(let i=0;i<nx;i++){
        const point=k<3&&j===0&&i?line[0]:sample(s,i/(nx-1),j/(rows-1),true)
        line.push(point)
        if(!j||!i)continue
        const l=previous[i-1],r=previous[i],b=line[i-1]
        face(l,r,b)
        face(r,point,b)
      }
      previous=line
    }
  }
  return {vertices,indices}
}

// Never spend scarce vertices on both copies of a tube seam. The last
// row forms a hook past the cut edge of the membrane and has radius zero.
export function fingers(a,capacity){
  const {vertices,indices,sample,w,h}=chart(a)
  const n=Math.floor(capacity/8)
  const sides=Math.min(w-1,Math.max(3,Math.floor(Math.sqrt(n*.28))))
  const rows=Math.min(h-1,Math.floor((n-1)/sides))
  if(rows<2)return {vertices,indices}
  for(let s=0;s<8;s++){
    const first=vertices.length
    for(let j=0;j<rows;j++)for(let i=0;i<sides;i++){
      const p=sample(s,i/sides,j/(rows-1)*.9),q=first+j*sides+(i+1)%sides
      if(j)indices.push(p-sides,q-sides,p,q-sides,q,p)
    }
    const tip=sample(s,0,1)
    for(let i=0;i<sides;i++)indices.push(tip-sides+i,tip-sides+(i+1)%sides,tip)
  }
  return {vertices,indices}
}
