// Signs with rays: the wheel of India and the suns of Argentina and the
// Philippines. A map of cells is too coarse for them, so each ray is a line of
// sparks of its own, and no other spark burns between the rays.
const TURN=Math.PI*2,around=(n,put)=>Array.from({length:n},(_,k)=>put(k/n*TURN,k)).flat()
// The middle: across and up. `inner` and `outer`: the ring in which nothing
// but the rays may burn, `half`: only so far to both sides of each eighth.
const signs={
  in:{x:.5,y:.5,tone:3,inner:-1,outer:.166,draw:wheel},
  ar:{x:.5,y:.5,tone:2,inner:.066,outer:.158,draw:may},
  ph:{x:27.71/144,y:.5,tone:3,inner:.103,outer:.212,half:.31,draw:eights}
}
// A line from the middle outwards. `sway`: how far it swings to its side.
const line=(a,from,to,room,sway=0)=>{
  const n=Math.max(2,Math.round((to-from)/room)+1),c=Math.cos(a),s=Math.sin(a)
  return Array.from({length:n},(_,i)=>{const k=i/(n-1),r=from+(to-from)*k,side=sway*Math.sin(k*TURN);return [c*r-s*side,s*r+c*side,room]})
}
const ring=(r,n,room)=>around(n,a=>[[Math.cos(a)*r,Math.sin(a)*r,room]])
// India: twenty-four spokes between the hub and the rim. Far away every second
// one is left out, or they would melt into a disc.
function wheel(step){
  const spokes=step<.029?24:12
  return [...around(spokes,a=>line(a,.056,.124,step*.52)),...ring(.147,Math.round(TURN*.147/step/.60/12)*12,step*.74),[0,0,step*1.2],...ring(.026,8,step*.62)]
}
// Argentina: sixteen straight rays and sixteen that wave, in turn.
function may(step){
  const rays=step<.024?32:16
  return around(rays,(a,k)=>k%2?line(a,.086,.138,step*.52,.0042):line(a,.082,.152,step*.56))
}
// The Philippines: eight bundles, a long ray between two short ones.
function eights(step){
  return around(8,a=>[...line(a,.116,.205,step*.80),...[-1,1].flatMap(side=>line(a+side*.215,.124,.178,step*.60))])
}

export const raysIn=(code,step)=>{const sign=signs[code];return sign?sign.draw(step).map(([x,y,room])=>[sign.x+x/1.5,sign.y+y,sign.tone,room]):[]}
export function inRays(code,u,v){
  const sign=signs[code]
  if(!sign)return false
  const x=(u-sign.x)*1.5,y=v-sign.y,r=Math.hypot(x,y),part=TURN/8,off=Math.abs(((Math.atan2(y,x)/part+.5)%1+1)%1-.5)*part
  return r>sign.inner&&r<sign.outer&&off<(sign.half??9)
}
