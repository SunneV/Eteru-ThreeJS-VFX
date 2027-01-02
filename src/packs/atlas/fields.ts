import {tau,sat} from './fieldsMotifs.js'
import {wake} from './fogFlow.js'
import {wellspring,embers,compass,matrix,bind,dunes,venom,relic} from './fieldsGlyphs.js'
import {vault,mantle,rampart,parry,buckler,glacier,march,door} from './fieldsIce.js'
import {briar,meadow,restore,revive,roses,pyre} from './fieldsGarden.js'
import {lens,quasar,chains,gravity} from './fieldsVoid.js'
export {installFields} from './fieldsSurfaces.js'

const {sin,cos,PI,abs,max}=Math

function polar(f,t,span,z,r){
  const u=sat(t/.94),start=-PI/2-span/2
  f.ring(0,.068,z,r,.026,1,1,0,0,0,start,span)
  f.ring(0,.079,z,r*u,.027,2,.97,0,0,0,start,span)
  const closed=span===tau,n=closed?36:20
  for(let i=0;i<(closed?n:n+1);i++){
    const a=start+i*span/n,x=r*cos(a),v=r*sin(a)
    if(!closed&&(i===0||i===n))f.line(0,.068,z,x,.068,z+v,.026,1)
    const h=.14+.51*u**4
    const pulse=.55+.45*sin(i*7+18*t)
    f.line(x,.05,z+v,x,h+.19*pulse,z+v,.009,1,.61)
    f.fog(x*u,.11,z+v*u,.24,.47+.51*u*pulse,.24,1,.31)
    f.fog(x,.12,z+v,.24,h+.17,.24,1,.34)
    const lift=(f.rand(i)+t*1.6)%1
    f.line(x*u,lift*.84,z+v*u,x*u,lift*.84+.059,z+v*u,.012,2,(1-lift)*u)
  }
}

function circle(f,t){
  polar(f,t,tau,0,2.1)
  f.fog(0,.13,0,2.01*t,.52,2.01*t,1,.49)
}

function sector(f,t){
  polar(f,t,1.52,1.52,3.54)
}

function lane(f,t){
  const p=sat(t/.94),x=4.64*(p-.5)
  for(let j=-1;j<=1;j+=2){
    f.line(-2.32,.05,j,2.32,.05,j,.028,1)
    f.line(j*2.32,.05,-1,j*2.32,.05,1,.028,1)
  }
  for(let i=0;i<=26;i++){
    const u=i/26,d=4.64*(u-.5),q=max(0,1-7*abs(p-u))
    for(let j=-1;j<=1;j+=2){
      f.line(d,.04,j,d,.14+q*.37,j,.009,1)
      f.fog(d,.11,j,.25,.32+.44*q,.27,1,.29)
    }
    const rise=(f.rand(i)+t*1.42)%1,z=2*u-1
    f.line(x,rise*.89,z,x,rise*.89+.12,z,.011,2,1-rise)
    f.fog(x,.12,z,.19,.32+.65*f.rand(i),.18,1,.28)
  }
  f.line(x,.13,-1,x,.13,1,.028,2)
  f.fog(x,.22,0,.42,.71,1.64,1,.89)
  f.fog((x-2.32)/2,.05,0,2.32*p,.43,1.26,1,.63)
}

export const painters={
  wellspring,embers,compass,vault,matrix,bind,briar,dunes,venom,rampart,parry,door,
  revive,meadow,lens,chains,circle,sector,lane,relic,restore,mantle,wake,buckler,
  glacier,march,gravity,quasar,roses,pyre
}
