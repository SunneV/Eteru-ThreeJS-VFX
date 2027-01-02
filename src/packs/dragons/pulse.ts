// The light that runs through its wings. Every stroke drives a front of it out
// of the shoulder over the skin to the tips, and where a pause would be too long
// its heart sends a weaker one. `strokes`: [start, seconds, strength].
const OUT=.50,GAP=.62
export function pulsesOf(strokes,from,to){
  const list=[]
  for(const [t,long,k] of strokes)list.push([t+.26*long,Math.min(1.35,.55+.6*k)])
  list.sort((a,b)=>a[0]-b[0])
  const all=[]
  let last=from-GAP
  for(const p of [...list,[to,0]]){for(let t=last+GAP;t<p[0]-GAP*.55;t+=GAP)all.push([t,.62]);all.push(p);last=p[0]}
  return all
}
// Puts the three youngest fronts into the uniforms: how far out each is, 0 the
// shoulder and 1 the tips, and how strong.
export function pulse(all,T,{uFront,uFrontPower}:Record<string,import('three').IUniform>){
  let n=0
  for(let i=all.findLastIndex(p=>p[0]<=T);i>=0&&n<3;i--,n++){const x=(T-all[i][0])/OUT;uFront.value[n]=x;uFrontPower.value[n]=all[i][1]*Math.min(1,Math.max(0,2.3-x)*1.6)}
  for(;n<3;n++)uFrontPower.value[n]=0
}
