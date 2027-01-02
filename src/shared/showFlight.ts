// A camera path without a stop: a natural cubic spline through its marks, so
// place, speed and acceleration run on from mark to mark. A mark is
// [seconds, degrees round the stage, distance, height of the eye, height of
// the aim, lens, and how far it looks aside].
export function spline(times,values){
  const n=times.length,bend=Array(n).fill(0),c=Array(n).fill(0)
  for(let i=1;i<n-1;i++){
    const a=times[i]-times[i-1],b=times[i+1]-times[i],p=2*(a+b)-a*c[i-1]
    c[i]=b/p
    bend[i]=(6*((values[i+1]-values[i])/b-(values[i]-values[i-1])/a)-a*bend[i-1])/p
  }
  for(let i=n-2;i>0;i--)bend[i]-=c[i]*bend[i+1]
  return (i,t)=>{
    const h=times[i+1]-times[i],u=(times[i+1]-t)/h,v=(t-times[i])/h
    return u*values[i]+v*values[i+1]+((u*u*u-u)*bend[i]+(v*v*v-v)*bend[i+1])*h*h/6
  }
}
export function flightOf(marks){
  const times=marks.map(m=>m[0]),ways=marks[0].slice(1).map((_,k)=>spline(times,marks.map(m=>m[k+1])))
  return t=>{
    const s=Math.min(times.at(-1),Math.max(times[0],t))
    let i=0
    while(i<times.length-2&&times[i+1]<s)i++
    const [turn,distance,eye,aim,lens,aside=0]=ways.map(way=>way(i,s)),a=turn*Math.PI/180
    return [[Math.sin(a)*distance,eye,Math.cos(a)*distance],[aside,aim,0],lens]
  }
}
