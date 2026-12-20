import {tau,sat,ease} from './fieldsMotifs.js'
import {wellspring,embers,compass,matrix,bind,dunes,venom,relic} from './fieldsGlyphs.js'
import {vault,mantle,rampart,parry,buckler,glacier,march,door} from './fieldsIce.js'
import {briar,meadow,restore,revive,roses,pyre} from './fieldsGarden.js'
import {lens,quasar,chains,gravity} from './fieldsVoid.js'

const {sin,cos,PI,abs,max,exp}=Math

function polar(f,t,span,z,r){
  const u=sat(t/.94),start=-PI/2-span/2
  f.ring(0,.068,z,r,.026,1,1,0,0,0,start,span)
  f.ring(0,.079,z,r*u,.027,2,.97,0,0,0,start,span)
  const closed=span===tau,n=closed?36:20
  for(let i=0;i<(closed?n:n+1);i++){
    const a=start+i*span/n,x=r*cos(a),v=r*sin(a)
    if(!closed&&(i===0||i===n))f.line(0,.068,z,x,.068,z+v,.026,1)
    const h=.14+.26*u**4
    f.line(x,.05,z+v,x,h,z+v,.013,1,.9)
    f.fog(x*u,.06,z+v*u,.27,.25+.29*u,.27,1,.56)
    f.line(0,.04,z,x*u,.04,z+v*u,.012,1,.37)
  }
  for(let j=1;j<=16;j++){
    f.ring(0,.035,z,u*r*j/16,.034,1,.33,0,0,0,start,span)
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
  for(let i=0;i<=36;i++){
    const u=i/36,d=4.64*(u-.5),q=max(0,1-7*abs(p-u))
    f.line(d,.04,-1,d,.04,1,.035,1,p>=u ? .56 : .13)
    for(let j=-1;j<=1;j+=2)f.line(d,.04,j,d,.14+q*.37,j,.013,1)
  }
  f.line(x,.13,-1,x,.13,1,.028,2)
  f.fog(x,.22,0,.42,.71,1.64,1,.89)
  f.fog((x-2.32)/2,.05,0,2.32*p,.43,1.26,1,.63)
}

// Analytic wake: each bank samples the probe's crossing time, including
// the recovery phase. Scrubbing back to any frame restores the same trail.
function wake(f,t){
  const u=6.4*t-3.2,v=.55*sin(1.7*u)
  f.gem(u,.91,v,.18,.91,.18,4,1,0,0,0,'box')
  for(let i=0;i<92;i++){
    const x=(i%14-6.5)*.37+.22*f.rand(i)+.18*t*f.wx
    const z=(Math.floor(i/14)-3)*.51+.27*f.rand(i+120)+.15*t*f.wz
    const age=u-x,path=z-.55*sin(1.7*x)
    const pressure=ease((age+.61)/.86)*exp(-max(0,age)*1.32)*exp(-path*path*1.73)
    const h=.38+.21*sin(i+6*t)+.56*pressure
    f.fog(x,.14,z+(path>0?1:-1)*.84*pressure,.75,h,.78,i%3?1:2,.48,1)
  }
}

export const painters={
  wellspring,embers,compass,vault,matrix,bind,briar,dunes,venom,rampart,parry,door,
  revive,meadow,lens,chains,circle,sector,lane,relic,restore,mantle,wake,buckler,
  glacier,march,gravity,quasar,roses,pyre
}
