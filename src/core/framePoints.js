// Temporary coordinates for one emitter update. Each result stays valid
// until reset(), including nested interpolation and look-ahead samples.
// Retain double precision until the final write into a GPU attribute.
export function framePoints(limit=2048){
  const positions=[]
  let cursor=0
  function point(x,y,z){
    if(cursor>=limit)return [x,y,z]
    const v=positions[cursor++]
    if(!v){
      const position=[x,y,z]
      positions.push(position)
      return position
    }
    v[0]=x;v[1]=y;v[2]=z
    return v
  }
  const shift=(pos,dx=0,dy=0,dz=0)=>point(pos[0]+dx,pos[1]+dy,pos[2]+dz)
  const mix=(a,b,f)=>point(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f)
  return {point,shift,mix,reset(){cursor=0}}
}
