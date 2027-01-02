import {bell,clamp,hz,joint,smooth,track} from '../../../shared/meadow/motion.js'
import {bed} from '../../../shared/meadow/level.js'
import {supportAt} from '../ladybird/motion.js'
import {cues} from './scores.js'
import {profiles} from './profiles.js'
import {course} from './routes.js'
import {hinges} from './hinges.js'

export function barkHeight(x,z,sag){
  return bed+.041*x+.037*Math.sin(2.42*x)+sag*(1+.175*x)-.737*(1-Math.sqrt(Math.max(0,1-z*z/1.53)))
}
export const perchFor=form=>profiles[form].wood?barkHeight:supportAt

// Extension starts at the front. During push-off the outer claws of the
// rear pair carry the load for one more beat before folding aft.
export function contact(t,row,{land,lift}){
  return smooth(land-.209+.039*row,land-.086+.043*row,t)*
    (1-smooth(lift+.027*row,lift+.157+.047*row,t))
}

const rest={x:0,y:0,z:0,pitch:0,yaw:1.16,bank:0,scale:0,walk:0,stem:0,curl:0,bob:0,plant:0,
  feel:0,jaw:0,lag:0,phase:0,drive:0,sweep:0,inner:0,outer:0,left:0,right:0,leg:0,sway:0,reach:0,
  gap:0,flash:0,tail:0,clearance:0,prime:0,slot:0}

function action(form,p,act,mass){
  const gape=joint(),head=joint(),tail=joint(),lamp=joint()
  return (f,t,walkPitch,speed)=>{
    const a=t-act,brace=bell((a+.164)*4.9)
    let target=walkPitch,gap=0,flash=0
    if(form==='stagbeetle'){
      gap=smooth(-.86,-.27,a)*(1-smooth(-.111,-.043,a))
      target+=.34*smooth(-.92,-.362,a)*(1-smooth(-.061,.387,a))-.146*bell(a*16)
    }else if(form==='rhinoceros'){
      target+=-1.568*smooth(-1.138,-.687,a)*(1-smooth(-.239,.042,a))+.323*bell(a*7.2)
    }else if(form==='rosechafer'){
      target-=.161*bell(a*7.4)+.097*bell((a+.409)*11)
    }else{
      const pulse=at=>bell((t-at)*(t<at?9:4.7))
      flash=.62*pulse(1.09)+.53*pulse(3.43)+pulse(act)+.97*pulse(8.76)+.91*pulse(11.62)
      target+=.083*brace
    }
    f.gap=clamp(gape.step(gap,1691,38,1.14))
    f.jaw=head.step(target+.016*speed,537,form==='rhinoceros'?51:27,mass)
    f.flash=clamp(lamp.step(flash,978,34))
    f.tail=tail.step(.113*flash-.013*clamp(speed,-3,3)+.021*Math.sin(t*7.5+p.pattern),261,17,mass)
  }
}

function support(form,p,mass,{land,walk,stop,act,lift}){
  const wood=profiles[form].wood
  const stem=joint(),tip=joint(),chest=joint()
  const compliance=wood?.046:.176
  const stag=form==='stagbeetle',rhino=form==='rhinoceros'
  return (f,t)=>{
    const age=t-lift,dip=bell((age+.202)*8.71),brake=bell((t-stop)*8)
    f.plant=smooth(land-.249,land,t)*(1-smooth(lift,lift+.227,t))
    f.walk=p.steps*smooth(walk,stop,t)
    const transfer=Math.sin(f.walk*4*Math.PI)
    const weight=smooth(land-.037,land+.127,t)*(1-smooth(lift-.061,lift+.074,t))
    const strain=rhino?bell((t-act+.29)*5.12):stag?bell((t-act)*12.6):0
    const pressure=weight*(1+.21*brake+.61*dip+.47*bell(age*29)+.163*transfer+.48*strain)
    // Load the perch before the thorax catches up. A finite contact time
    // prevents a single sample from carrying the whole impact.
    const toe=bell((t-land)*27.46),absorb=bell((t-land-.016)*29.41)
    const recoil=(rhino?.086:stag?-.067:0)*bell((t-act-.008)*32.8)
    const landing=(wood?.447:.936)*toe
    f.stem=stem.step(-compliance*(pressure+landing)*mass,wood?328:151,wood?9.27:6.42,1+.091*mass)
    f.curl=tip.step(f.stem,146,8.48)-f.stem
    const squat=-.122*dip-.061*brake+(rhino?-.023:-.077)*strain+.027*transfer
    f.bob=chest.step(squat+(recoil-.051*absorb)*mass*mass,507,22,mass)
    const gather=(wood?.095:.068)*mass*dip
    const thrust=stag?.079*bell((t-act+.072)*9.13):0
    f.shift=.043*brake+.024*transfer-gather+thrust
  }
}

function attitude(profile,form,mass,act,land){
  const yaw=joint(1.16),bank=joint(),pitch=joint()
  const feel=joint(),leg=joint(),sway=joint()
  return (f,t,heading,step,lean,age,speed,accel,hum)=>{
    const previous=f.yaw,air=1-f.plant
    const lift=form==='stagbeetle'?.137*bell((t-act+.24)*4):0
    const lever=form==='rhinoceros'?.041*bell((t-act+.498)*8.71)+.164*bell((t-act-.027)*10):0
    const stand=profile.wood?.026:-.098
    f.yaw=yaw.step(heading+.073*lean,394,26*mass,1.21*mass)
    const spin=(f.yaw-previous)*hz
    f.bank=bank.step(lean*.119+.131*air*spin,298,17*mass,mass)
    const flare=bell((t-land+.422)*5.79),brake=smooth(land-.48,land-.167,t)*(1-smooth(-.37,.032,age))
    const climb=profile.pitch*(1-.773*brake)+.142*bell((age-.139)*5.84)+.026*clamp(speed,-3,3)+.168*flare
    const push=(profile.wood?-.093:.062)*bell((age+.214)*8.45)-.054*bell((age+.397)*8.1)
    f.pitch=pitch.step(stand*f.plant+air*climb+lift+lever+push-.0062*accel*(1-(form==='rhinoceros'?.91:0)*f.plant),241,18,mass)
    f.feel=feel.step(clamp(-.072*speed+.019*accel+.137*Math.cos(hum),-.429,.429),237,12,mass)
    f.leg=leg.step(clamp(.088*speed+.011*accel,-.34,.34),186,13,mass)
    f.sway=sway.step(-.121*spin+.034*Math.cos(step),131,13,mass)
  }
}

export function flight(form,p,power=1){
  const cue=cues[form],profile=profiles[form],floor=perchFor(form)
  const {act,land,run,open,lift,end}=cue
  const mass=profile.mass*(.71+.31*power*p.load)
  const travel=course(form,p,cue),guide=[0,0,0,0]
  const move=support(form,p,mass,cue),tilt=attitude(profile,form,mass,act,land)
  const wing=hinges(form,profile,p,mass,cue),gesture=action(form,p,act,mass)
  let lastX,lastY,vx=0
  const sample=track(end,rest,(t,f)=>{
    move(f,t)
    const age=t-lift,air=1-f.plant,step=f.walk*2*Math.PI
    const moving=smooth(0,.19,f.walk)*(1-smooth(p.steps-.21,p.steps,f.walk))
    const lean=moving*Math.sin(step+.16)
    const delay=.218*(mass/profile.mass-.91)*smooth(0,.389,age)*(1-smooth(3.25,4.07,age))
    travel(t-delay,guide)
    const hum=t*8.23*p.rhythm+p.pattern
    f.reach=1-smooth(end-1.29,end-.123,t)
    f.scale=p.size*smooth(.28,.65*land,t)*(1-smooth(end-.891,end-.151,t))
    f.x=guide[0]+run*(f.walk/p.steps-1)+air*.037*Math.sin(hum)+f.shift
    if(form==='rhinoceros'){
      // Recoil onto planted hind feet before slipping the tip beneath
      // the bark. The motion happens while all six ground targets stay put.
      f.x-=p.size*.381*smooth(-1.44,-.946,t-act)*(1-smooth(-.57,-.241,t-act))
    }
    f.z=guide[2]+.057*lean+.032*air*Math.cos(hum)
    const y=floor(f.x,f.z,f.stem)*f.plant+bed*air
    const strut=profile.ground+(profile.wood?0:form==='firefly'?.065:.041)*f.plant
    f.y=y+strut*f.scale+guide[1]+f.bob-.024*moving*Math.cos(2*step-.53)+air*.042*Math.sin(hum*.91)
    // The approach includes seeded sway, so the first sample itself
    // defines rest. Acceleration needs two complete intervals.
    const velocity=t?(f.x-lastX)*hz:0,speed=t?(f.y-lastY)*hz:0
    const accel=t>1/hz?clamp((velocity-vx)*hz,-17,17):0
    tilt(f,t,guide[3],step,lean,age,speed,accel,hum)
    gesture(f,t,.076*moving*Math.sin(step-.541),speed)
    wing(f,t,speed)
    vx=velocity;lastX=f.x;lastY=f.y
  })
  // Anchor the impulse to a downstroke without resetting the moving phase.
  const bias=Math.PI-sample(lift+.046,{}).phase%(2*Math.PI)
  const response=.89/Math.sqrt(mass)
  return (t,out)=>{
    sample(t,out)
    out.phase+=bias*smooth(open,lift-.61,t)
    // The thorax follows the pressure peak with a short delay. Feet keep
    // the body restrained during priming, then transfer the load in order.
    const recoil=(out.drive+.347*out.prime)*response
    const air=1-out.plant,beat=out.phase-.471*mass
    out.y+=recoil*(.006+.029*air)*Math.cos(beat)
    out.pitch-=recoil*(.004+.018*air)*Math.sin(beat)
    out.tail+=recoil*(.009+.021*air)*Math.sin(beat-.68)
    out.tail+=.041*out.sweep*(1-out.outer)*Math.sin(t*23.14+p.pattern)
    return out
  }
}
