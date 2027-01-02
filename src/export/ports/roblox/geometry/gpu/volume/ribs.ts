// Select radial samples by the interpolation error of the original
// material. Never change that selection while the wings are moving.
function anchors(tint,start,rows,n){
  const size=Math.min(n,8)
  const points=Array.from({length:size},(_,i)=>start+Math.round(i*(rows-1)/(size-1)))
  function error(i){
    const l=points[i],h=points[i+1]
    let best=-1,index
    for(let j=l+1;j<h;j++){
      const u=(j-l)/(h-l)
      let delta=(j-l)*(h-j)*.00048
      for(let d=0;d<4;d++){
        const a=tint[l*4+d],b=tint[h*4+d]
        delta+=(tint[j*4+d]-a-u*(b-a))**2
      }
      if(delta>best){best=delta;index=j}
    }
    return {best,index}
  }
  const gaps=Array.from({length:size-1},(_,i)=>error(i))
  while(points.length<n){
    let i=0
    for(let j=1;j<gaps.length;j++)if(gaps[j].best>gaps[i].best)i=j
    points.splice(i+1,0,gaps[i].index)
    gaps.splice(i,1,error(i),error(i+1))
  }
  return points
}

// Match chromatic edges across the strips, favouring short diagonals.
export function wingSurface(rows,cols){
  return ({tint,geometry},limit)=>{
    const uv=geometry.attributes.uv
    function forward(a,b,c){
      const x=vertices[a],y=vertices[b],z=vertices[c]
      return (uv.getX(y)-uv.getX(x))*(uv.getY(z)-uv.getY(x))<
        (uv.getX(z)-uv.getX(x))*(uv.getY(y)-uv.getY(x))
    }
    const vertices=[],indices=[]
    const count=Math.max(2,Math.min(cols,Math.floor(limit/16)))
    const height=Math.min(rows,Math.floor(limit/(2*count)))
    const step=new Uint8Array(height*height)
    const score=new Float32Array(height*height)
    const tone=Float32Array.from(tint as ArrayLike<number>,c=>Math.sqrt(Math.min(1,Math.max(0,c||0))))
    function diagonal(a,b){
      const x=vertices[a],y=vertices[b]
      let cost=.0045*(x%rows-y%rows)**2
      for(let i=0;i<4;i++)cost+=(tone[4*x+i]-tone[4*y+i])**2
      return cost
    }
    for(let k=0;k<2;k++)for(let j=0;j<count;j++){
      const column=Math.round(j*(cols-1)/(count-1))+k*cols
      const start=vertices.length
      vertices.push(...anchors(tone,column*rows,rows,height))
      if(!j)continue
      for(let y=height-1;y>=0;y--)for(let x=height-1;x>=0;x--){
        const id=y*height+x
        if(id===score.length-1)continue
        const a=start-height+x,b=start+y
        const l=x+1<height&&forward(a,b,a+1)?score[id+1]:Infinity
        const r=y+1<height&&forward(a,b,b+1)?score[id+height]:Infinity
        step[id]=Number(l<r)
        score[id]=diagonal(a,b)+Math.min(l,r)
      }
      if(!Number.isFinite(score[0]))throw Error('No forward route '+limit+' at '+j)
      let x=0,y=0
      while(x+1<height||y+1<height){
        const left=step[y*height+x]
        indices.push(start-height+x,start+y,left?start-height+(++x):start+(++y))
      }
    }
    return {vertices,indices}
  }
}
