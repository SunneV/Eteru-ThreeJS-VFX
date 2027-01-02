// A lathe, ribbon or plane is most efficiently reduced in parameter space.
// Include both end points to keep caps, root joints and seams aligned.
function gridSize(a){
  const {indices:t,n}=a
  const w=Math.max(t[0],t[1],t[2])-Number(Math.min(t[1],t[2])>1)
  if(w<2||n%w||w===n)return null
  const h=n/w
  if(t.length>6*(w-1)*(h-1)||t.length<6*(w-1)*(h-2))return null
  for(let j=0;j<t.length;j+=3){
    const x=t[j],y=t[j+1],z=t[j+2]
    const span=Math.max(x,y,z)-Math.min(x,y,z)
    if(span!==w&&span!==w+1)return null
  }
  return [w,h]
}

export function grid(a,limit){
  const size=gridSize(a)
  if(!size||limit<4)return null
  const [w,h]=size
  const minRows=h===3&&limit>=6?3:2
  let width=2,height=minRows,loss=Infinity
  const minColumns=w===3&&limit>=3*minRows?3:2
  for(let x=minColumns;x<=Math.min(w,Math.floor(limit/minRows));x++){
    const y=Math.min(h,Math.floor(limit/x))
    const error=((w-1)/(x-1))**2+((h-1)/(y-1))**2
    if(error<loss){loss=error;width=x;height=y}
  }
  const vertices=[],indices=[]
  const reverse=a.indices[1]%w===1&&a.indices[1]<w
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    vertices.push(Math.round(y*(h-1)/(height-1))*w+Math.round(x*(w-1)/(width-1)))
    if(x&&y){
      const d=y*width+x,b=d-width,c=d-1,f=b-1
      if(reverse)indices.push(f,b,c,c,b,d)
      else indices.push(f,c,b,c,d,b)
    }
  }
  return {vertices,indices}
}
