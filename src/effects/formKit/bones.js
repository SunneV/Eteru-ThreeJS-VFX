import * as T from 'three'
import {limb,merged} from './solids.js'

// Bones for every effect that raises the dead. A skull looks along +z and is
// about one unit high, a hand grows along +y from the wrist.
const near=(a,b,r)=>Math.exp(-(a*a+b*b)/(r*r))
export function skull(rows=24){
  const g=new T.SphereGeometry(1,Math.round(rows*1.4),rows),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const face=Math.max(0,z),low=Math.max(0,-y)
    x*=.38*(1-.36*low*low-.12*face);y*=.46;z*=.52*(1-.1*Math.max(0,y)*face)
    // Brow, cheek bones, upper jaw, temples.
    if(face>0){
      const side=Math.abs(x)
      const socket=near(side-.155,y+.03,.092),nose=near(x,y+.175,.05)*(y<-.12?1:.7)
      z+=.035*near(side-.13,y-.085,.09)+.045*near(side-.22,y+.16,.09)+.06*near(x,y+.33,.15)-.24*socket-.13*nose
      z-=.05*near(side-.17,y+.33,.07)
    }
    x-=Math.sign(x)*.05*near(z-.16,y+.02,.13)*(Math.abs(x)>.25?1:0)
    p.setXYZ(i,x,Math.max(y,-.4+.03*Math.cos(x*9)),z)
  }
  g.deleteAttribute('uv')
  g.computeVertexNormals()
  return g
}
// Dark hollows of the same skull, 0 to 1, for its paint.
export const skullHollows=`
float skullHollows(vec3 q){
  if(q.z<.1)return 0.;
  vec2 eye=vec2(abs(q.x)-.155,q.y+.03),nose=vec2(q.x,q.y+.175);
  nose.x*=1.+2.6*clamp(nose.y*9.+.5,0.,1.);
  float eyes=smoothstep(.105,.07,length(eye*vec2(1.,1.12)));
  return max(eyes,smoothstep(.055,.035,length(nose)));
}
// Teeth: thin dark gaps in the rows above and below the bite.
float toothGaps(vec3 q){
  float row=smoothstep(.07,.05,abs(q.y+.37));
  float cell=fract(atan(q.x,q.z)*8.5)-.5;
  return row*smoothstep(.13,.05,abs(abs(cell)-.5));
}
`
export const jaw=(sides=7,rows=16)=>limb([[-.29,-.08,-.02],[-.28,-.32,.02],[-.19,-.45,.27],[0,-.5,.4],[.19,-.45,.27],[.28,-.32,.02],[.29,-.08,-.02]],
  {sides,rows,radius:v=>.05+.05*Math.sin(Math.PI*v)**2,flat:1.2})

// Two knobs and a slim shaft.
export const bone=(from,to,radius,{sides=6,rows=9,bend=0}={})=>limb([from,from.map((v,k)=>(v+to[k])/2+(k===2?bend:0)),to],
  {sides,rows,radius:v=>radius*(.56+.62*Math.exp(-((v/.1)**2))+.62*Math.exp(-(((1-v)/.1)**2)))})

// Bent fingers with knuckles. `curl` 0 is an open hand, 1 a claw.
export function hand(roll,{curl=.4,spread=1,sides=5,rows=9}={}){
  const fingers=[[-.075,.2,.2],[-.03,.24,.07],[.02,.23,-.06],[.065,.18,-.2]].map(([x,long,open])=>{
    const c=curl*roll.range(.7,1.35),a=open*spread+roll.range(-.06,.06),points=[[x*.35,0,0],[x,.13,.01]]
    let y=.13,z=.01,at=x
    for(let k=1;k<4;k++){
      const bend=c*k*.62,step=long/3*1.15
      y+=Math.cos(bend)*step
      z+=Math.sin(bend)*step
      at-=Math.sin(a)*step
      points.push([at,y,z])
    }
    return limb(points,{sides,rows,radius:v=>.013*(1.25-.6*v)*(1-.75*v**9)*(1+.5*Math.max(0,Math.cos(v*Math.PI*8)))})
  })
  const thumb=limb([[-.02,0,0],[-.1,.06,.03],[-.15,.13,.06+.05*curl],[-.15,.2,.09+.09*curl]],{sides,rows,radius:v=>.017*(1.2-.6*v)*(1-.75*v**9)*(1+.4*Math.max(0,Math.cos(v*Math.PI*6)))})
  return merged([...fingers,thumb])
}
