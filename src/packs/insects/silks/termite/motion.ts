import {bell,route,smooth,track} from '../../../../shared/meadow/motion.js'
import {initial,steering} from '../choreography.js'
import {launch,landing,stop,shed,soil,mound,couple,end} from './score.js'

export const onward=12.822,entry=6.678,pace=.213,mark=-.217
const floor=.349
export function ground(x,z){
  return soil+.009*Math.sin(2.81*x+.52*z)+.011*Math.cos(z*4.037-.41*x)
}

export function spacing(p){
  return 1.711*p.size
}
export function approach(p){
  const w=p.size
  return mark+pace*w*3-spacing(p)-13*pace*w
}

function path(p){
  const k=p.layout-1,w=p.path
  return route([
    [0,mound[0],mound[1]+.333,mound[2],.42],
    [launch,mound[0],mound[1]+.333,mound[2],.42],
    [1.53,-2.739,2.617,-1.811,.318],
    [2.002,-1.193,3.491+.139*k,-1.144,.523],
    [2.368,-.437,3.518,-.311,1.778],
    [2.836,-1.121*w,2.811,.363,2.203],
    [3.186,-1.33*w,2.173,.969,.716],
    [3.549,-.799,1.632,.552,-.671],[landing,mark,soil+floor,0,0],
    [end,mark,soil+floor,0,0]
  ])
}

function walk(f,p,t,follow){
  const after=13*smooth(couple+(follow?.048:0),onward,t)
  const before=follow?13*smooth(entry,8.542,t):3*smooth(landing+.291,stop,t)
  f.walk=before+after
  const phase=f.walk*6.283
  const x=(follow?approach(p):mark)+pace*p.size*f.walk
  f.x=x+.007*Math.sin(phase)
  f.z=.021*Math.sin(phase)
  f.y=ground(f.x,f.z)+f.scale*(floor+.011*Math.sin(phase)**2)
  f.plant=1
}

export function female(p,power=1){
  const mass=.558+.444*p.load*power,course=path(p),key=[0,0,0,0]
  const steer=steering(.42,mass)
  const state={...initial,furl:0,strain:0,load:mass}
  return track(end,state,(t,f)=>{
    const delay=.17*(mass-1)*bell((t-1.623)*3.411)
    course(t-delay,key)
    const air=smooth(launch,launch+.32,t)*(1-smooth(landing-.147,landing+.02,t))
    const hum=t*9.711*p.rhythm+p.pattern
    const press=bell((t-landing-.052)*14.93)
    const leap=bell((t-launch+.128)*11.)
    f.scale=p.size
    walk(f,p,t,false)
    f.plant=1-air
    f.strain=bell((t-shed+.34)*5.311)+.471*bell((t-shed+.018)*14.022)
    const twist=bell((t-shed+.109)*3.821)*Math.sin(33.32*(t-shed)+.733)
    const settle=smooth(landing-.147,landing+.02,t)
    f.x=settle*f.x+(1-settle)*key[0]+air*.069*Math.sin(hum)
    f.y=settle*f.y+(1-settle)*key[1]+air*.074*Math.cos(hum)
    f.y-=.097*press+.076*leap+.043*f.strain
    f.z=settle*f.z+(1-settle)*key[2]+air*.059*Math.sin(hum*.87)
    f.power=smooth(launch-.37,launch-.026,t)*(1-smooth(landing-.257,landing+.086,t))
    f.furl=1-smooth(.476,launch-.183,t)+smooth(landing+.029,landing+.534,t)
    f.phase=(t-launch)*39.717*p.rhythm+.314+.224*Math.cos(hum)
    f.flex=.083*f.power*Math.cos(f.phase-.71)
    const gait=Math.sin(f.walk*6.283)
    const nod=.123*air+.046*gait-.026*settle-.143*f.strain
    steer(f,key[3]+.042*gait+.059*twist,nod,.183*twist+.036*gait)
    f.tail+=.215*twist-.122*f.strain+.014*Math.sin(hum)
    f.look+=.116*Math.sin(hum*.694)+.183*bell((t-8.336)*3.88)
    f.head+=.048*Math.sin(hum)
  })
}

export function male(p,power=1){
  const mass=.541+.351*power*p.load,steer=steering(0,mass)
  return track(end,initial,(t,f)=>{
    f.scale=.891*p.size
    walk(f,p,t,true)
    const gait=Math.sin(f.walk*6.283)
    steer(f,.034*gait,-.037+.036*gait,.041*gait)
    f.look+=.113*Math.sin(t*7.31+p.pattern)*(.943-.614*smooth(8.336,couple,t))
    f.head+=.038*Math.sin(t*p.rhythm*9.44)-.074*bell((t-8.39)*4.673)
    f.tail+=.041*gait
  })
}

export function motion(p,power){
  return {queen:female(p,power),consort:male(p,power)}
}
