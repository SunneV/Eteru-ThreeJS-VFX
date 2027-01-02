// Flush, double-sided glass lights use the existing lamp batch. Only a
// pair of coplanar faces is needed where a closed armor plate is behind it.
// A phase step makes the same fittings work as sequential approach lights.
export function strip(d,color,a,b,width){
  const c=b.map((v,i)=>v+width[i]),e=a.map((v,i)=>v+width[i])
  d.lights.facets(color,[a,b,c,a,c,e,c,b,a,e,c,a])
}

export function lights(d,color,a,b,width,count,guide?,phase=0){
  const point=u=>a.map((v,i)=>v+(b[i]-v)*u)
  for(let i=0;i<count;i++){
    const u=i/count
    strip(d,color,point(u),point(u+.67/count),width)
    guide?.(phase+u*5.64)
  }
}

export function deckLamp(d,side,color,y,...rim){
  const [a,b,c,e]=rim.map(([x,z])=>[x,Array.isArray(y)?y[0]+y[1]*x:y,z*side])
  const faces=[a,b,c,c,b,a]
  if(e)faces.push(a,c,e,e,c,a)
  d.lights.facets(color,faces)
}
