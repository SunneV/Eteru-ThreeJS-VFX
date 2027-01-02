import {bell,joint,route,smooth,track} from '../../../../shared/meadow/motion.js'
import {duration,hit} from './score.js'

const walk=route([
  [0,0],[2.614,0],[3.161,.25],[3.714,.5],[4.43,1],[4.986,1],
  [5.341,1.127],[5.91,1.218],[6.291,1.294],[hit,1.445],[6.887,1.5],
  [7.651,2],[8.572,2.5],[9.306,3],[10.187,3.5],[10.921,4],
  [11.314,4.5],[12.197,5],[duration,5]
])

export function spine(x,f){
  const u=(x+4.42)/8.71
  return 1.751+.141*x+.093*Math.sin(1.43*x)+u*u*f.bough
}

export function offset(x,f){
  const u=(x+4.42)/8.71
  return .088*Math.sin(1.37*x+.32)+f.whip*u*u
}

export function plant(x,z,f){
  const u=Math.max(0,(x-1.37)/2.92)
  const curl=(.165*z*z-f.press*(.56+.667*z)*(1-u))*smooth(0,.107,u)
  return spine(x,f)+.079+u*f.flex+curl+.188*Math.sin(4.32*u)
}

export function pace(p,power){
  const mass=p.load*power,rate=Math.sqrt(mass),keys=[]
  const bough=joint(),whip=joint(),sway=joint(),stem=joint(),knee=joint(),blade=joint()
  const tail=joint(),neck=joint(),search=joint(),fan=joint(),breath=joint()
  const base={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,bough:0,whip:0,walk:0,wave:0,
    turn:0,lean:0,swing:0,load:0,flex:0,lift:0,nod:0,probe:0,wind:0,rattle:0,press:0}
  return track(duration,base,(t,f)=>{
    walk(t,keys)
    const w=keys[0],s=t*p.rhythm,d=t-hit,age=2*Math.PI*w
    const gust=bell((t-2.084)*1.817)-.79*bell((d+.461)*2.09)+.53*bell((t-10.038)*1.612)
    const wind=p.path*(.34*Math.sin(2.472*s)+.29*Math.sin(4.201*s)+gust)
    const push=bell((d-.014)*12.48)+.48*bell((t-7.574)*11.7)
    // The thin lamina yields first. The petiole transmits the load to
    // the twig and the neighbouring leaves only after the tarsus lands.
    const touch=smooth(0,.072,d)*(1-smooth(.11,.29,d))
    f.press=blade.step(.204*mass*touch+.06*mass*bell((t-7.642)*14.2),311,14,rate)
    const bridge=smooth(5.03,5.614,t)*(1-smooth(6.39,hit,t))
    const rock=.107*Math.sin(age*2-.871)+.082*Math.cos(s*4.792)
    const tilt=.093*Math.sin(age-.49)+.094*Math.cos(s*3.1)
    f.wave=s
    f.walk=w
    f.wind=wind
    f.bough=bough.step(.516*wind-.153*mass-.28*push-.517*f.press,72,5.18,rate)
    f.whip=whip.step(-.396*wind+.171*Math.sin(s*3.52)+.372*f.press,89,7.19,rate)
    f.load=smooth(hit-.037,hit+.113,t)*(.368+.622*smooth(hit,11.316,t))
    f.flex=stem.step(.279*wind-.287-(.439*push+.314*f.load)*mass-.411*f.press,162,9,mass)
    f.swing=sway.step(rock+.101*wind+.07*bridge,143,12,mass)
    f.lift=knee.step(.057*Math.cos(age*2)+.048*bridge-.163*push*mass,239,14,mass)
    f.x=-.82+.37*w+f.swing
    f.z=offset(f.x,f)+.58*tilt+.031*wind
    f.y=spine(f.x,f)+p.size*(.543+f.lift-.027*(mass-1)+.019*Math.sin(s*3.18))
    f.bank=tilt+.137*wind-.346*f.press
    f.pitch=.164+.113*Math.cos(1.34*f.x)+.051*Math.sin(s*3.42)-.098*bridge-.146*push
    f.yaw=tilt-.111*Math.sin(age)+.139*Math.cos(1.4*f.x)
    f.lean=tail.step(-.151*wind+.091*rock+.081*push-.192*f.press,89,6.32,mass)
    f.turn=neck.step(.251*tilt+.262*bridge+.111*Math.sin(3.094*s),229,16,rate)
    f.nod=search.step(.041+.238*bridge+.113*Math.sin(s*3.37)+.173*push,192,11,mass)
    f.probe=bridge
    f.rattle=fan.step(.061*wind+.116*push+.271*f.press,222,10.38,mass)
    f.lean+=breath.step(.056*Math.sin(s*3.72),153,16,mass)
  })
}
