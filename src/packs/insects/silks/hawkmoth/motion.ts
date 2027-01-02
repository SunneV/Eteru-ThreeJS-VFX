import {bell,joint,route,smooth,track} from '../../../../shared/meadow/motion.js'
import {initial,steering} from '../choreography.js'
import {end,first,withdraw,second,finish} from './score.js'

export function anchors(p){
  const k=p.layout-1
  return [[.174+.09*k,1.812+.15*k,-1.132*p.path],
    [1.667-.124*k,2.596-.13*k,1.044*p.path]]
}

function routeOf(p,a,b){
  const k=p.layout-1,w=p.size
  return route([
    [0,-3.773,2.406,-2.177,.79],[.73,-3.131,3.249,-1.371,.368],
    [1.245,a[0]-2.536*w,a[1]+1.02*w,a[2]+.362,-.138],
    [1.64,a[0]-2.554*w,a[1]+1.22*w,a[2]+.174,-.089],
    [2.109,a[0]-2.443*w,a[1]+1.109*w,a[2]-.033,.033],
    [first,a[0]-2.358*w,a[1]+.934*w,a[2]+.062,-.058],
    [3.179,a[0]-2.286*w,a[1]+.946*w,a[2]+.189,-.093],
    [withdraw,a[0]-2.321*w,a[1]+.963*w,a[2]+.112,-.037],
    [4.427,a[0]-2.59*w,a[1]+1.167*w,a[2]+.022,.071],
    [4.824,-3.476,2.617,a[2]-.223,.094],[5.159,-3.522,2.766,a[2]-.089,.53],
    [5.648,-1.609,3.43+.146*k,-.234,.612],[6.061,-.491,3.858,1.126,.529],
    [6.423,b[0]-2.649*w,b[1]+1.157*w,b[2]+.259,-.022],
    [6.747,b[0]-2.511*w,b[1]+1.237*w,b[2]+.121,-.086],
    [second,b[0]-2.331*w,b[1]+.931*w,b[2]+.163,-.074],
    [7.928,b[0]-2.252*w,b[1]+.926*w,b[2]-.139,.143],
    [finish,b[0]-2.307*w,b[1]+.941*w,b[2]+.041,.039],
    [9.426,-1.541,3.798,1.316,-.161],[9.787,-1.846,3.418,1.329,.146],
    [10.196,-1.327,3.244,1.518,.309],[10.742,-.121,3.807,1.574,-.299],
    [11.536,1.071,4.987,.343,-1.254],[end,1.62,4.482,-2.497,-1.43]
  ])
}

function swaying(f,t,p,mass){
  const air=t*4.29+p.pattern
  f.wind=.033*Math.sin(air)+.016*Math.sin(2.6*t+p.pattern*.3)
  f.first=smooth(first-.036,first+.036,t)*(1-smooth(withdraw-.067,withdraw+.061,t))
  f.second=smooth(second-.036,second+.036,t)*(1-smooth(finish-.064,finish+.061,t))
  f.feed=f.first+f.second
  f.draw=smooth(1.34,2.275,t)*(1-smooth(withdraw+.046,4.825,t))
    +smooth(6.221,7.017,t)*(1-smooth(finish+.066,9.857,t))
  f.press=f.first*(.37+.73*bell((t-first-.128)*8.71))*mass
  f.push=f.second*(.61+1.23*bell((t-second-.134)*8.47))*mass
}

export function motion(p,power=1){
  const mass=.577+.406*p.load*power,course=routeOf(p,...anchors(p) as [number[],number[]]),key=[0,0,0,0]
  const steer=steering(.79,mass),stem=joint(),secondStem=joint(),fan=joint()
  const state={...initial,first:0,second:0,feed:0,draw:0,wind:0,press:0,push:0,bend:0,lean:0,fluff:0}
  return track(end,state,(t,f)=>{
    swaying(f,t,p,mass)
    f.bend=stem.step(f.press,294,8.71,p.path)
    f.lean=secondStem.step(f.push,349,9.11,p.path)
    const delay=.163*(mass-1)*bell((t-5.586)*2.918)
    course(t-delay,key)
    const air=t*p.rhythm*11.407+p.pattern,hover=f.feed
    const retreat=bell((t-4.609)*5.128)+bell((t-9.309)*5.073)
    const dart=bell((t-5.499)*3.905)+bell((t-10.591)*3.133)
    const brake=bell((t-1.144)*4.81)+bell((t-6.327)*5.48)+.685*bell((t-9.687)*5.14)
    const recoil=bell((t-withdraw-.187)*8.71)+bell((t-finish-.158)*8.03)
    f.scale=p.size
    f.x=key[0]+.043*Math.sin(air)+.026*Math.cos(air*1.719)+hover*.014*f.wind-.091*recoil+.061*brake
    f.z=key[2]+.052*Math.cos(air*.596)+.019*Math.sin(air*1.67)+.092*dart-.034*brake
    f.y=key[1]+.039*Math.sin(air*.863)+.014*Math.cos(air*2.381)-.041*(f.bend+f.lean)+.097*brake-.051*recoil-.063*dart
    f.phase=(t-second)*61.956*p.rhythm+.314+.325*Math.sin(air)+.372*Math.sin(t*5.79)
    // Compress the power stroke and let the tip unwind on the recovery.
    f.phase-=.133*Math.sin(f.phase-.491)
    f.power=.919+.138*retreat+.162*dart+.087*brake+.041*recoil+.049*bell((t-second)*7.291)
    f.flex=.162*Math.sin(f.phase-1.11)*f.power
    steer(f,key[3]+.025*Math.cos(air),.136+.218*retreat-.145*dart-.029*hover+.132*brake+.071*recoil)
    f.tail+=.093*brake-.064*dart+.039*Math.cos(air-.821)
    f.head-=.133*f.draw+.031*Math.sin(air)
    f.look+=.032*Math.sin(air*.633)
    f.antenna+=.032*Math.sin(air*1.29)
    f.fluff=fan.step(.071+.373*retreat+.186*hover+.243*Math.abs(f.bank),234,13,mass)
  })
}
