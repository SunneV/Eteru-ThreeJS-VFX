import {dice} from '../../../core/formKit/recipe.js'
import {joint,track,hz,smooth,clamp,bell,mix} from '../../../shared/meadow/motion.js'
import {cues} from './scores.js'
import {circuit} from './paths.js'

// Odonates only shuffle to a better grip. A lacewing walks the blade.
export const builds={
  emperor:{start:-.48,finish:.08,height:.64,steps:[1,2],rate:6.74,bow:.143},
  demoiselle:{start:-.46,finish:.25,height:.59,steps:[2,3],rate:3.85,bow:.177},
  lacewing:{start:-.8,finish:.61,height:.566,steps:[3,5],rate:5.21,bow:.115}
}
export function variety({id,form,seed}){
  return value=>{
    const r=dice(value,id+268)
    return {count:r.int(...seed.count),layout:r.int(0,seed.layout-1),direction:r.sign(),
      size:r.range(.902,1.046),length:r.range(.941,1.052),span:r.range(.911,1.063),
      girth:r.range(.91,1.084),load:r.range(.88,1.107),steps:r.int(...builds[form].steps),
      path:r.range(.823,1.134),rhythm:r.range(.921,1.089),pattern:r.range(0,40)}
  }
}
export function height(form,x,z,f){
  const base=cues[form].bed
  if(form==='lacewing')return base-.074*x+.019*x*x+.134*z*z+.047*z+f.stem*(1+.274*x)+.718*f.curl*smooth(.83,2.46,x)
  const bend=f.stem*(1+.271*x)+f.curl*smooth(.5,1.87,x)
  return form==='emperor'?base-.034*x-.44*z*z+bend:base+.088*x+.188*z*z+bend
}

const rest={x:0,y:0,z:0,pitch:0,yaw:0,bank:0,scale:0,phase:0,flex:0,
  plant:0,walk:0,stem:0,curl:0,bob:0,fold:0,drive:0,sway:0,tip:0,rudder:0,tail:0,
  look:0,nod:0,feel:0,basket:0,probe:0,draw:0,fan:0,beat:0,offset:0}

function landing(form,p,mass){
  const {land,lift,walk,stop,hit}=cues[form],{bow}=builds[form]
  const stem=joint(),tip=joint(),chest=joint()
  return (t,f)=>{
    const press=bell((t-lift+.128)*10)
    if(Math.round(t*hz)===Math.ceil(land*hz)){
      stem.kick(-11*bow*mass)
      chest.kick(-1.64*mass)
    }
    f.walk=p.steps*smooth(walk,stop,t)
    f.plant=smooth(land-.31,land,t)*(1-smooth(lift,lift+.31,t))
    f.probe=form==='lacewing'?smooth(stop,hit,t)*(1-smooth(6.53,6.95,t)):0
    f.draw=form==='lacewing'?smooth(hit+.2,6.53,t):0
    f.basket=form==='emperor'?smooth(6.84,hit,t)*(1-smooth(7.86,8.35,t)):0
    f.fan=form==='demoiselle'?smooth(4.46,4.91,t)*(1-smooth(5.2,5.66,t)):0
    const weight=smooth(land-.023,land+.114,t)*(1-smooth(lift-.027,lift+.067,t))
    const step=Math.sin(f.walk*4*Math.PI)
    const pressure=weight*(1+.93*press+.127*step+.36*f.probe*(1-f.draw)+.23*f.fan)
    f.stem=stem.step(-bow*mass*pressure,159,5.69,mass)
    f.curl=.738*(tip.step(f.stem,166,10)-f.stem)
    f.bob=chest.step(-.092*press-.029*step-.048*f.probe*(1-f.draw),412,18,mass)
  }
}

function steering(form,p,mass){
  const yaw=joint(1.2),bank=joint(),pitch=joint(),tail=joint(),tip=joint(),hinge=joint()
  const swing=joint(),head=joint(),neck=joint(),antenna=joint()
  let prevX=0,prevY=0,lastYaw=1.2,dx=0,dy=0
  return (t,f,heading,step)=>{
    const vx=(f.x-prevX)*hz,vy=(f.y-prevY)*hz,ax=(vx-dx)*hz,ay=(vy-dy)*hz
    const scan=.59*bell((t-4.19)*4.84)-.4*bell((t-3.74)*5.01)
    const turn=form==='emperor'?scan:.13*step
    f.yaw=yaw.step(heading+.107*step+.31*turn,471,24*mass,mass)
    const spin=(f.yaw-lastYaw)*hz,air=1-f.plant
    const bankGoal=mix(clamp(spin*.136,-.64,.64),.106*step,f.plant)
    f.bank=bank.step(bankGoal,311,18*mass,mass)
    const thrust=clamp(.009*ax,-.18,.19)
    const angle=.08-thrust+clamp(.047*vy,-.22,.177)+.11*f.basket
    f.pitch=pitch.step(mix(angle,-.048+.036*step+.122*f.fan+.046*f.probe,f.plant),251,19,mass)
    const tilt=.037+clamp(.005*ay,-.118,.133)+air*.043-.098*f.fan-.04*step
    f.tail=tail.step(tilt,177,14,mass*p.length)
    f.tip=tip.step(f.tail,103,10,mass)
    f.rudder=hinge.step(clamp(spin*.087,-.41,.41),117,13,mass)
    f.sway=swing.step(-.062*spin+.29*thrust,138,11,mass)
    f.look=head.step(turn+.046*Math.sin(t*5.31+p.pattern)-.11*spin,278,18)
    f.nod=neck.step(-.78*f.pitch-.124*f.basket+.044*Math.sin(t*6.86+p.pattern),254,17)
    f.feel=antenna.step(clamp(-.072*vy-.008*ay,-.37,.35)+.139*Math.sin(t*7.54),126,12)
    prevX=f.x;prevY=f.y;dx=vx;dy=vy;lastYaw=f.yaw
  }
}

function wingbeat(form,p,mass){
  const {land,lift}=cues[form],{rate}=builds[form]
  const spar=joint(),film=joint(),hinge=joint(),rear=joint()
  return (t,f)=>{
    const down=smooth(land+.12,land+.53,t)*(1-smooth(lift-.59,lift-.24,t))
    const glide=form==='demoiselle'?bell((t-7.63)*4.89):form==='emperor'?bell((t-8.72)*3.2):0
    f.drive=(1-smooth(land-.17,land+.22,t)+smooth(lift-.38,lift-.018,t))*(1-.83*glide)
    const goal=form==='emperor'?0:down*(1-.94*f.fan)
    f.fold=clamp(hinge.step(goal,539,31,mass))
    f.offset=clamp(rear.step(goal,404,24,mass))
    f.phase+=Math.PI*2*rate*p.rhythm*(.217+.783*f.drive)*(1+.13*f.basket)/hz
    const edge=spar.step(f.phase,26400,186)
    f.flex=film.step(edge,12700,111,p.span*p.span)-edge
    f.beat=form==='emperor'?2.74-2.27*f.basket-1.78*bell((t-lift)*3.4):form==='demoiselle'?.91:.42
  }
}

export function flight(form,p,power=1){
  const {land,lift,end}=cues[form],{start,finish,height:rise}=builds[form]
  const mass=.633+.399*power*p.load,path=circuit(form,p),aim=[0,0,0,0]
  const perch=landing(form,p,mass),turn=steering(form,p,mass),wings=wingbeat(form,p,mass)
  const sample=track(end,rest,(t,f)=>{
    perch(t,f)
    const lag=.259*(mass-.794)*smooth(lift,lift+.334,t)*(1-smooth(lift+1,lift+1.79,t))
    path(t-lag,aim)
    const u=f.walk/p.steps,step=Math.sin(2*Math.PI*f.walk)
    const hum=t*8.116*p.rhythm+p.pattern,air=1-f.plant
    f.scale=p.size*smooth(.13,.96,t)*(1-smooth(end-1.41,end-.156,t))
    f.x=mix(start,finish,u)+aim[0]+air*.038*Math.sin(hum)
    f.z=aim[2]+step*.051+.046*air*Math.cos(hum*.867)
    const top=height(form,f.x,f.z,f)
    f.y=mix(cues[form].bed,top,f.plant)+rise*p.size+aim[1]+f.bob+air*.042*Math.sin(hum*.762)
    if(t>land)f.y+=.21*bell((t-lift-.29)*7.17)*smooth(lift,lift+.24,t)
    turn(t,f,aim[3],step)
    wings(t,f)
  })
  const pin=Math.PI-sample(lift+.052,{}).phase%(2*Math.PI)
  return (t,out)=>{sample(t,out);out.phase+=pin;return out}
}
