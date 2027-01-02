// Cache key poses in object space. No camera resolution or screen scale
// participates in the 3D budget.
export function geometrySpec(s,{range=null,loop=s.repeat}={}){
  const [a,b]=range??[0,1],span=s.duration/(s.energy*s.rate),duration=(b-a)*span
  if(!(0<=a&&b<=1&&b>a&&Number.isFinite(duration)&&duration>0))throw Error('Invalid capture range')
  const fps=duration<=5?48:duration<=12?30:duration<=25?24:duration<=60?16:10
  const frames=Math.max(2,Math.min(1440,Math.ceil(duration*fps-1e-6)+Number(!loop)))
  return {id:s.id,mode:'3d',start:a*span,duration,frames,loop:!!loop,maxVertices:9200}
}
