import {dice} from '../../../core/formKit/recipe.js'
import {joint,track,hz,smooth,clamp,bell,mix} from '../../../shared/meadow/motion.js'
import {cues} from './scores.js'
import {circuit} from './paths.js'

// Odonates only shuffle to a better grip. A lacewing walks the blade.
export const builds={
  emperor:{start:-.267,finish:.091,height:.496,steps:[1,2],rate:6.74,bow:.143},
  demoiselle:{start:-.394,finish:.219,height:.482,steps:[2,3],rate:3.85,bow:.177},
  lacewing:{start:-.8,finish:.61,height:.566,steps:[3,5],rate:5.21,bow:.115}
}
export function variety({id,form,seed}){
  return value=>{
    const r=dice(value,id+268)
    return {count:r.int(...seed.count as Parameters<typeof r.int>),layout:r.int(0,seed.layout-1),direction:r.sign(),
      size:r.range(.902,1.046),length:r.range(.962,1.036),span:r.range(.959,1.042),
      girth:r.range(.936,1.054),load:r.range(.88,1.107),steps:r.int(...builds[form].steps as Parameters<typeof r.int>),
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
  look:0,nod:0,feel:0,basket:0,feed:0,probe:0,draw:0,fan:0,beat:0,offset:0,recoil:0}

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
    f.basket=form==='emperor'?smooth(7.044,hit,t)*(1-smooth(hit+.512,hit+.967,t)):0
    f.feed=form==='emperor'?smooth(hit+.043,hit+.353,t)*(1-smooth(hit+.448,hit+.813,t)):0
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
    const turn=form==='emperor'?scan-.309*bell((t-6.894)*5.8):.13*step
    f.yaw=yaw.step(heading+.107*step+.31*turn,471,24*mass,mass)
    const spin=(f.yaw-lastYaw)*hz,air=1-f.plant
    const bankGoal=mix(clamp(spin*.136,-.64,.64),.106*step,f.plant)
    f.bank=bank.step(bankGoal*(1-.706*f.basket),311,18*mass,mass)
    const thrust=clamp(.009*ax,-.18,.19)
    const angle=.08-thrust+clamp(.047*vy,-.22,.177)+.11*f.basket
    f.pitch=pitch.step(mix(angle,-.048+.036*step+.122*f.fan+.046*f.probe,f.plant),251,19,mass)
    const free=form==='lacewing'?smooth(6.488,6.712,t)*(1-smooth(7.236,7.863,t)):0
    const tilt=.037+clamp(.005*ay,-.118,.133)+air*.043-.098*f.fan-.04*step-.071*free
    // Counter the nose-up recovery while carrying prey. The long
    // abdomen follows the waist with enough clearance over the rush.
    const trim=f.basket*(.146+.5*clamp(f.pitch,0,.27))
    f.tail=tail.step(tilt-trim,177,14,mass*p.length)
    f.tip=tip.step(f.tail,103,10,mass)
    f.rudder=hinge.step(clamp(spin*.087,-.41,.41)+.078*free,117,13,mass)
    f.sway=swing.step(-.062*spin+.29*thrust,138,11,mass)
    const gaze=turn+.046*Math.sin(t*5.31+p.pattern)-.088*spin
    f.look=head.step(gaze*(1-.853*f.basket),278,18)
    f.nod=neck.step(-.78*f.pitch-.133*f.basket-.114*f.feed+.044*Math.sin(t*6.86+p.pattern),254,17)
    f.feel=antenna.step(clamp(-.072*vy-.008*ay,-.37,.35)+.139*Math.sin(t*7.54),126,12)
    prevX=f.x;prevY=f.y;dx=vx;dy=vy;lastYaw=f.yaw
  }
}

function wingbeat(form,p,mass){
  const {land,lift,hit}=cues[form],{rate}=builds[form]
  const spar=joint(),film=joint(),hinge=joint(),rear=joint(),curl=joint()
  const emperor=form==='emperor',display=form==='demoiselle'
  return (t,f)=>{
    const down=smooth(land+.12,land+.53,t)*(1-smooth(lift-.59,lift-.24,t))
    // The demoiselle coasts over the crests of its bounds. The lacewing
    // floats more slowly with a shallow beat before the next climb.
    const glide=display?bell((t-7.63)*4.89)+.58*bell((t-9.492)*5.82)+.31*bell((t-10.426)*5.11):
      emperor?bell((t-8.72)*3.2):.415*bell((t-8.583)*4.33)+.497*bell((t-10.519)*3.77)
    const brake=bell((t-land+.191)*4.1)
    const kick=bell((t-lift-.118)*3.73)
    const strike=emperor?bell((t-hit+.196)*6.14):0
    f.drive=(1-smooth(land-.17,land+.22,t)+smooth(lift-.38,lift-.018,t))*(1-.83*glide)
    const goal=emperor?0:down*(1-.94*f.fan)
    // The hind pair tucks first and emerges last. A separate damped
    // response to angular velocity carries the tips past each reversal.
    const before=f.fold
    f.fold=clamp(hinge.step(goal,539,31,mass))
    f.offset=clamp(rear.step(goal+.461*goal*(1-goal),519,30,mass))
    f.recoil=curl.step((f.fold-before)*hz,863,28,p.span*mass)
    const motor=1+.082*brake+.089*kick+.112*strike+.032*Math.sin(5.18*t+p.pattern)
    f.phase+=Math.PI*2*rate*p.rhythm*(.217+.783*f.drive)*motor/hz
    const edge=spar.step(f.phase,26400,186)
    f.flex=film.step(edge,12700,111,p.span*p.span)-edge
    // Anax accelerates with both pairs pulling together, then recovers
    // a counterstroke in the hover. A courtship flight stays less regular.
    if(emperor){
      const thrust=Math.max(.967*bell((t-lift-.051)*3.4),.978*f.basket,strike)
      f.beat=mix(2.893+.124*Math.sin(5.09*t+p.pattern),.213,thrust)-.421*brake
    }else if(display)f.beat=1.037+.188*Math.sin(6.11*t+p.pattern)-.616*kick+.148*brake
    else f.beat=.469+.119*Math.sin(4.76*t+p.pattern)-.29*kick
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
    // A counterstroking hover almost cancels the heave. Follow the
    // target with the head while the thorax stays in place.
    const drift=air*(form==='emperor'?1-.84*bell((t-6.19)*3.38):1)
    f.scale=p.size*smooth(.13,.96,t)*(1-smooth(end-1.41,end-.156,t))
    f.x=mix(start,finish,u)+aim[0]+drift*.038*Math.sin(hum)
    // Shift the weight to the forefeet as the silk takes the egg.
    if(form==='lacewing')f.x+=.121*smooth(6.53,6.909,t)*(1-smooth(7.369,8.049,t))
    f.z=aim[2]+step*.051+.046*drift*Math.cos(hum*.867)
    const top=height(form,f.x,f.z,f)
    f.y=mix(cues[form].bed,top,f.plant)+rise*p.size+aim[1]+f.bob+drift*.042*Math.sin(hum*.762)
    if(t>land){
      const pop=form==='lacewing'?.142:form==='emperor'?.276:.212
      f.y+=pop/mass*bell((t-lift-.29)*7.17)*smooth(lift,lift+.24,t)
    }
    turn(t,f,aim[3],step)
    wings(t,f)
  })
  const pin=Math.PI-sample(lift+.052,{}).phase%(2*Math.PI)
  return (t,out)=>{
    sample(t,out)
    out.phase+=pin
    // Feed the net stroke back after steering, so differentiation of the
    // route never amplifies the small beat through the head or abdomen.
    const air=out.drive*(1-out.plant)
    const fore=Math.sin(out.phase),hind=Math.sin(out.phase+out.beat)
    const heave=(fore+hind)*air/mass
    out.y-=(form==='demoiselle'?.012:.006)*heave
    out.pitch-=.0081*(fore-hind)*air
    out.nod+=.0046*(fore-hind)*air
    out.tip+=.0083*heave
    return out
  }
}
