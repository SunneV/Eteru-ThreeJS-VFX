import {ease} from './flightMotion.js'
import {root,hub} from './starFlow.js'

export function starCamera(s,p){
  const t=p*21,fixed=s.travel===0||s.viewMode==='normal'
  const launch=ease((t-.31)/1.94),rise=ease((t-.4)/3.43)
  const close=ease((t-4.1)/3),fire=ease((t-11.38)/1.8)
  const travel=ease((t-13.55)/4.21),end=ease((t-18.7)/2.13)
  const x=fixed?.58:root+2.76*travel
  const y=fixed?1.64:.59+(hub-.59)*rise-1.39*fire-.91*end
  const distance=fixed?8.7:2.32+5.29*launch-2.28*close+2.91*fire+1.49*travel-.86*end
  const d=distance*Math.max(1,s.girth??1,s.stretch??1)
  const az=fixed?.38:.23+.51*rise-.46*close-.39*fire-.21*travel
  const el=fixed?.31:.14+.41*launch-.19*close-.07*fire+.22*end
  const r=d*Math.cos(el)
  return {eye:[x+r*Math.sin(az),y+d*Math.sin(el),r*Math.cos(az)],aim:[x,y,0],lens:42,
    bank:0,rush:0,half:d*Math.tan(21*Math.PI/180),fitAspect:1.46}
}
