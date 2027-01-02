// The parameter along each flight curve is shared with the camera and CPU preview.
export const unit=x=>Math.max(0,Math.min(1,x))
export function flight(s,p){
  const u=unit((p-s.cine.launch)/(s.cine.hit-s.cine.launch))
  return u*(.65+.35*u)
}
export function centerAt(s,f,out=[]){
  const c=s.cine,t=f*c.turn+c.angle
  const side=Math.sin(Math.PI*f)*c.lateral
  out[0]=side*Math.cos(t);out[1]=c.height*(1-f);out[2]=side*Math.sin(t)
  return out
}
export function headAt(s,p){return centerAt(s,flight(s,p))}
export function frontAt(s,p){
  const {hit,wave}=s.cine
  return 13.6*(1-Math.exp(-.72*Math.max(0,(p-hit)/(wave-hit))))
}
export function smooth(a,b,x){
  const t=unit((x-a)/(b-a))
  return t*t*(3-2*t)
}
