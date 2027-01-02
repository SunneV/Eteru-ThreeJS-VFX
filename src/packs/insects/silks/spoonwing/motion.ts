import {bell,joint,route,smooth,track} from '../../../../shared/meadow/motion.js'
import {initial,steering} from '../choreography.js'
import {bed,end,landing,lift,start,stop} from './score.js'

export const first=-.424,stride=.214,steps=3
export function surfaceY(x,z,f){
  return bed+f.stem-.057*(x*x+z*z)+f.slopeX*x+f.slopeZ*z
}

function path(p){
  const k=p.layout-1,w=p.path
  return route([
    [0,-2.62,3.55,-.67,.02],[.64,-1.519,3.38,-1.24,-.647],
    [1.01,-1.088,3.121+.225*k,-1.483,0],[1.592,-.893,2.883,-.624,1.072],
    [2.019,-.628,2.498,-.121,.682],[landing,first,bed+.39,0,0],
    [lift,first+stride*steps,bed+.39,0,0],[lift+.278,.554,2.927,.198,.459],
    [6.731,1.092*w,3.608,.524,.179],[7.126,1.762*w,3.721,.51,-.381],
    [7.597,2.107*w,3.651,-.389,-1.581],[8.013,1.621*w,3.491,-1.392,-2.422],
    [8.463,.259,3.021+.281*k,-1.792,-3.127],[9.055,-1.215*w,3.02,-1.059,-4.069],
    [9.671,-1.562*w,3.577,.26,-4.822],[10.23,-.619,3.311,1.117,-5.974],
    [10.923,.704,2.947,1.037,-6.736],[11.578,1.309,3.193,.012,-7.637],
    [end,1.319,3.788,-1.59,-8.311]
  ])
}

function perch(p,mass){
  const stalk=joint(),tip=joint(),rock=joint()
  return (t,f)=>{
    f.plant=smooth(landing-.266,landing+.02,t)*(1-smooth(lift,lift+.31,t))
    f.walk=steps*smooth(start,stop,t)
    const transfer=Math.sin(f.walk*Math.PI*2)
    const support=smooth(landing-.064,landing+.048,t)*(1-smooth(lift-.014,lift+.062,t))
    const dip=bell((t-4.702)*7.23)+.82*bell((t-5.144)*7.41)
    const pressure=support*(1+.719*bell((t-landing-.055)*17)+1.62*bell((t-lift+.051)*16)+.229*dip)
    const air=Math.sin(t*3.35+p.pattern)
    f.stem=stalk.step(-.069*mass*pressure+.008*air,279,7.19,1.08)
    f.slopeX=tip.step(-.114*mass*support*(first+stride*f.walk+.127*dip)+.014*air,182,6.42)
    f.slopeZ=rock.step(.035*support*transfer+.01*air+.04*bell((t-lift)*14),208,6.74)
    return transfer
  }
}

export function motion(p,power=1){
  const mass=.53+.464*p.load*power,course=path(p),key=[0,0,0,0]
  const step=perch(p,mass),steer=steering(.02,mass),tip=joint()
  const state={...initial,stem:0,slopeX:0,slopeZ:0,feed:0,load:mass}
  return track(end,state,(t,f)=>{
    const gait=step(t,f),air=1-f.plant
    const delay=.199*(mass-1)*smooth(lift,lift+.34,t)*(1-smooth(6.935,7.76,t))
    course(t-delay,key)
    const hum=t*6.9*p.rhythm+p.pattern
    const push=bell((t-lift+.161)*9.113),set=bell((t-landing-.063)*17.9)
    f.feed=bell((t-4.691)*6.92)+.923*bell((t-5.111)*7.072)
    f.power=(1-smooth(landing-.37,landing+.096,t)+smooth(lift-.23,lift+.252,t))*
      (1-.73*bell((t-8.661)*3.613)-.56*bell((t-10.414)*4.176))
    const brake=bell((t-landing+.243)*8.71)
    const stroke=(t-lift)*25.916*p.rhythm-.391+.114*Math.sin(hum)
    f.phase=stroke-.186*Math.sin(stroke-.418)+.231*brake
    f.flex=tip.step(.192*Math.sin(f.phase-1.11)*f.power+.21*push-.13*set,1246,46,mass)
    f.scale=p.size
    // Change the centre of pressure before the toes release, then unload
    // the flower. The stem and pendant wings carry the reaction separately.
    const recoil=bell((t-lift-.178)*9.14)*smooth(lift,lift+.129,t)
    f.x=air*key[0]+f.plant*(first+stride*f.walk+.012*gait-.039*push+.033*f.feed)
    f.z=air*(key[2]+.036*Math.sin(hum))+f.plant*.022*gait
    const height=surfaceY(f.x,f.z,f)+p.size*(.39-.069*set-.111*push-.041*f.feed+.013*gait*gait)
    f.y=f.plant*height+air*(key[1]+.067*Math.sin(hum)+.012*Math.cos(f.phase))
    f.y+=.138*recoil+.074*brake
    const nod=-.071-.129*f.feed+.206*bell((t-lift+.036)*13.2)
    steer(f,key[3]+.051*gait,.114*air+nod*f.plant+.13*brake-.079*recoil,.071*gait)
    f.head+=.06*Math.sin(hum)-.291*f.feed
    f.look+=f.plant*(.09*Math.sin(5.33*t)-.098*f.feed)
    f.tail+=.039*Math.sin(3.82*t+p.pattern)+.081*push-.073*recoil+.092*set
  })
}
