import {slowEnemy} from '../conditions.js'
import {nearest,TAU} from '../arena.js'
import {strikeArea} from '../damage.js'
import {fly,lift,release,trajectory} from './flight.js'

const amber='#ffbc48'

export function rain(run,p,target){
  const selected=run.selected
  selected.clear()
  const mainAngle=Math.atan2(target.x-run.x,target.z-run.z)
  for(let i=0;i<p.count&&run.amber.length<48;i++){
    const t=i&&nearest(run,run.x,run.z,p.range,selected)||target
    selected.add(t.id)
    const s=trajectory('amber','rain',p,t,.16+i*p.interval,i)
    const spread=t===target&&i>0
    const a=mainAngle+i*2.399963
    const d=spread?p.radius*(.49+.43*(i%3)):0
    const x=t.x+(t.vx||0)*.26+Math.sin(a)*d,z=t.z+(t.vz||0)*.26+Math.cos(a)*d
    lift(s,x-1.42*Math.sin(mainAngle),5.35+.47*(i%3),z-1.42*Math.cos(mainAngle))
    s.curve=.21*Math.cos(a)
    release(s,x,.095,z)
    s.settled=0
    run.amber.push(s)
  }
}

function slow(run,s){
  for(const e of run.enemies){
    if(e.hp<=0||(e.x-s.x)**2+(e.z-s.z)**2>(s.radius+e.radius)**2)continue
    slowEnemy(e,.17,s.p.slowMult)
  }
}

export function advanceRain(run,dt){
  for(let i=run.amber.length-1;i>=0;i--){
    const s=run.amber[i],p=s.p
    s.age+=dt
    if(!s.settled){
      if(s.age<s.launch||!fly(run,s,dt,true))continue
      const {x,z,radius}=s
      run.mist?.emitImpulse(x,z,0,0,radius*1.72,.92,0,1.27,.23)
      run.fx?.ring(x,z,radius,amber)
      run.fx?.cue('amberHit',run.fx.pan(x,z),.89+.065*(s.index%4))
      // Stone roofs intercept the volley. They cannot grow a trap underneath.
      if(s.y>.19){run.amber.splice(i,1);continue}
      strikeArea(run,'amber',x,z,radius,p.damage,.36)
      s.settled=.001
    }
    s.settled+=dt
    slow(run,s)
    if(s.settled<p.duration)continue
    if(p.evolved){
      strikeArea(run,'amber',s.x,s.z,s.radius*1.29,p.damage*.6,1.2)
      run.fx?.ring(s.x,s.z,s.radius*1.29,'#fff2b0')
      run.mist?.emitImpulse(s.x,s.z,Math.sin(s.index*TAU/p.count),0,s.radius*1.7,1.4,.15,1.8,.29)
    }
    run.amber.splice(i,1)
  }
}
