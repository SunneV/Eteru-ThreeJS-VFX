import * as T from 'three'
import {smooth,sat,stream} from './plan.js'
import {volume} from './volume.js'
import {seal} from './surfaces.js'

// A low, turbulent bank of clouds or an overhead solar gate. The emitting
// altitude is shared by the aiming mark, the bolt and the camera.
export function createSky(group,c,colors,emit){
  const cloud=c.variant==='cloud'
  const up=new T.Vector3(0,1,0),p=up.clone(),delta=p.clone(),down=new T.Vector3(0,-1,0)
  const mark=seal(group,colors,1)
  const gate=cloud?null:seal(group,colors)
  const inner=cloud?null:seal(group,colors,1)
  const storm=['#071323','#172338','#435476','#a2d0ff'].map(v=>new T.Color(v))
  const billows=cloud?Array.from({length:9},()=>volume(group,storm,0)):[]
  const corona=volume(group,colors,1)
  return (t,b,shots)=>{
    const e=shots[0]
    const wind=smooth((t-b.ready+.09)/(e.launch-b.ready+.09))
    const after=t-e.contact-e.hold
    const gain=wind*(1-smooth(after/.57)),age=t-e.launch
    const pulse=cloud?Math.max(0,Math.sin(age*39))**6:0
    const flash=smooth((age+.125)/.14)*(1-smooth(after/.28))
    const size=.66+.31*b.power
    p.copy(e.end);p.y=.018
    mark(p,up,(.49+1.41*wind)*size,gain*(e.groupWard?0:.57),-t*1.35)
    const source=e.origin
    gate?.(source,down,(1+1.61*wind)*size,gain,t*.69)
    inner?.(source,down,(.84+.89*wind)*size,gain,-t*.47)
    corona(source,down,size*1.34,size*1.34,size*.88,t,gain*(.45+.47*flash),0,wind,e.seed)
    if(gain<.002)return
    if(cloud){
      storm[2].set('#435476').lerp(colors[1],flash*.68)
      storm[3].set('#acc5df').lerp(colors[3],pulse*.7)
      const rand=stream(e.seed,23)
      for(const [j,draw] of billows.entries()){
        const a=j*2.39996+t*.26
        const reach=Math.sqrt(j/8)*2.65*(1+.66*(1-wind))
        const s=(1.68+rand()*.84)*(.63+.37*gain)
        p.copy(source)
        p.x+=Math.cos(a)*reach;p.y+=.36+rand()*.52+.2*Math.cos(a*2.3);p.z+=Math.sin(a)*reach*.8
        draw(p,up,s*1.42,s,s*.87,t*.46,gain*.94,0,.61+.3*pulse,e.seed+j)
      }
    }
    const rng=stream(e.seed,39)
    for(let i=0;i<97;i++){
      const a=i*2.39996+t*.83,f=(rng()+t*(cloud?1.63:.92))%1
      const d=(cloud?2.54:1.55)*Math.sqrt(rng())*size
      p.set(source.x+d*Math.cos(a),source.y,source.z+d*Math.sin(a))
      if(cloud){
        p.y-=f*2.43
        delta.set(.08,-1,.014)
        emit(p,delta,.007,.13,colors[2],gain*(1-f)*.94)
      }else{
        p.y-=f*Math.min(source.y-e.end.y,Math.max(0,age)*25+.38)
        delta.set(-Math.sin(a),.34,Math.cos(a))
        emit(p,delta,.014,.074,colors[i%3?2:3],gain*(1-f)*1.5)
      }
    }
  }
}
