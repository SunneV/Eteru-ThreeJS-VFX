import {Color} from 'three'
import {sat} from '../../combat/math.js'
import {shadeFade} from './shades.js'

const violet=new Color(.76,.11,1.96),ice=new Color(1.3,1.87,2.4)

// Flecks cling to the moving burn edge on the archer. No floor geometry
// is involved. Once it is fully drawn, the silhouette stands on its own.
export function shadeAsh(f,s,lod){
  const closing=s.age>=s.retire
  const u=sat(closing?(s.age-s.retire)/shadeFade:s.age/Math.min(.54,s.launch+.1))
  const gain=Math.sin(Math.PI*u)
  if(gain<.03)return
  const height=.14+1.39*(closing?1-u:u)
  const n=6+lod*6
  for(let i=0;i<n;i++){
    const a=2.4*i+s.yaw+u*1.6
    const age=(i*.382+u*1.67)%1
    const t=closing?age:1-age
    const fade=gain*(1-t*t)
    const r=.19+.26*t*t+.06*Math.sin(5.1*a)
    const x=s.x+Math.sin(a)*r,z=s.z+Math.cos(a)*r
    const y=height+.12*Math.sin(i*1.7)+t*(closing?.68:-.27)
    f.line(x,y,z,x+.04*Math.cos(a),y+.15*fade,z-.04*Math.sin(a),.018*fade,i%3?violet:ice,fade)
  }
}
