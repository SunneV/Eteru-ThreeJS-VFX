import {bell,route,smooth,track} from '../../../../shared/meadow/motion.js'
import {initial,steering} from '../choreography.js'
import {end,free,skim} from './score.js'

function column(p){
  const k=p.layout-1,w=p.path
  return route([
    [0,-1.621,2.62,-.591,.563],[.884,-.753,1.98,.241,.382],
    [1.251,-.613,2.286,.303,.132],[1.881,-.341,3.896,.223,-.214],
    [2.458,.33,4.412+.147*k,.147,-.129],[2.942,.746,4.236,.151,.117],
    [3.859,1.076,2.118,.471,.228],[4.184,1.357,1.919,.328,-.789],
    [4.756,1.072*w,3.34,-.791,-2.16],[5.383,-.31,4.351,-1.041,-3.366],
    [5.881,-.914*w,4.021,-.517,-4.531],[6.243,-.776,2.678,.337,-5.371],
    [6.66,-.114,1.353,.687,-6.127],[skim,.281,1.112,.731,-6.232],
    [7.089,.627,1.123,.737,-6.309],[7.329,.742,1.589,.681,-6.397],
    [8.157,.856,3.145,.416,-6.803],[9.071,1.318*w,4.474+.17*k,-.234,-7.327],
    [9.67,1.291,3.952,-.844,-8.347],[10.561,.183,2.272,-1.071,-9.443],
    [11.037,-.909*w,1.887,-.767,-10.07],[11.634,-1.23,2.731,.057,-11.214],
    [12.36,-.573,4.276,.836,-12.031],[end,.267,4.896,1.012,-12.666]
  ])
}

export function motion(p,power=1){
  const mass=.529+.449*p.load*power,course=column(p),key=[0,0,0,0]
  const steer=steering(.563,mass)
  const state={...initial,drift:0,fan:0,skim:0,load:mass}
  return track(end,state,(t,f)=>{
    const delay=.283*(mass-1)*smooth(7.089,7.477,t)*(1-smooth(8.129,8.948,t))
    course(t-delay,key)
    const drift=bell((t-3.221)*1.99)+bell((t-5.837)*1.788)+bell((t-10.062)*1.914)
    const frost=t*6.563*p.rhythm+p.pattern
    f.skim=smooth(6.287,skim,t)*(1-smooth(7.046,7.586,t))
    const snag=bell((t-skim-.062)*12.719)
    const release=bell((t-free-.19)*7.773)
    const flare=bell((t-4.109)*5.411)+bell((t-10.847)*4.217)
    f.drift=drift
    f.fan=.113+.557*drift+.218*f.skim+.074*Math.sin(frost+.82)+.196*flare+.137*snag
    f.power=(.937-.839*drift+.114*bell((t-7.293)*5.82))*(1-.459*f.skim)
    f.power+=.143*release+.089*flare
    const beat=(t-skim)*37.923*p.rhythm+.232*Math.sin(frost)+.796
    f.phase=beat-.183*Math.sin(beat+.169)+.157*release
    f.flex=.117*Math.sin(f.phase-1.11)*f.power
    f.scale=p.size
    f.x=key[0]+.069*Math.cos(frost*.663)-.038*snag
    f.y=key[1]+.029*Math.sin(frost)+.012*f.power*Math.sin(f.phase)-.039*snag+.118*release+.073*flare
    f.z=key[2]+.051*Math.sin(frost*.849)
    const lift=.198+.171*bell((t-1.724)*2.46)+.119*bell((t-7.629)*2.357)
    steer(f,key[3],lift-.186*drift-.146*f.skim+.074*snag+.091*release+.101*flare)
    f.head+=.078*Math.sin(frost)
    f.look+=.123*Math.sin(frost*.77)
    f.tail+=.085*Math.sin(frost*.644)-.084*drift+.063*snag-.091*release
  })
}
