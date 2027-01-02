import {smooth,bell,joint} from '../../../shared/meadow/motion.js'
import {gather} from '../bee/forage.js'
import {visits} from './scores.js'
import {flight} from '../bee/flight.js'
import * as paths from './routes.js'

const envelope=(t,start,end,edge)=>smooth(start,start+edge,t)*(1-smooth(end-edge,end,t))
export const shakes=rhythm=>[4.34-(rhythm-.86)*.87,5.286-(rhythm-.86)*.96]
export const sweeps=rhythm=>[4.236,4.848,5.493].map(x=>x-.894*(rhythm-1.12))

function bumblebee(p){
  const {land}=visits.bumblebee
  const [first,second]=shakes(p.rhythm),jolt=joint(),bend=joint()
  return {
    guide:paths.bumblebee(p),weight:1.027+.174*p.load,
    gather(f,t,pass){
      f.walk=2*smooth(land+.176,land+1.403,t)
      gather(f,t,pass,p.load)
      // During sonication the wing joints are disengaged. The thorax
      // vibrates against the flower while the wings stay swept back.
      const hum=.78*bell((t-first)*6.82)+bell((t-second)*5.97)
      const beat=2*Math.PI*(8.41*t+3.03*p.rhythm*t)+p.pattern
      f.vibration=hum*Math.sin(beat)
      f.brace=.282*hum+.322*f.vibration
      f.heave=-.074*hum
    },
    shift(f,t){
      const shake=jolt.step(.037*f.vibration,7310,81)
      const through=bend.step(shake,2560,53)
      f.y+=shake
      f.x+=.45*shake
      f.stem+=.41*through
      f.slopeZ+=.624*through
      f.slopeX-=.371*through
    }
  }
}

function masonbee(p){
  const {land}=visits.masonbee
  const [a,b,c]=sweeps(p.rhythm),rock=joint()
  const catchAt=(t,center)=>smooth(center-.086,center+.144,t)
  return {
    guide:paths.masonbee(p),weight:.789+.147*p.load,
    gather(f,t){
      f.walk=2*smooth(land+.137,land+1.186,t)
      f.feed=.418*envelope(t,3.763,5.817,.242)
      f.scoop=bell((t-a)*6.68)+bell((t-b)*6.26)+bell((t-c)*6.27)
      f.load=p.load*(.04+.314*catchAt(t,a)+.322*catchAt(t,b)+.324*catchAt(t,c))
      f.scoop*=smooth(land+1.186,land+1.346,t)
      f.heave=.349*f.scoop
      f.prowl=.176*Math.sin((t-a)*5.04)*f.feed
      f.brace=.173*f.scoop
    },
    shift(f,t){
      const gather=rock.step(f.scoop,388,19)
      f.x-=.118*gather
      f.y-=.094*gather
      f.z+=.089*gather*Math.sin((t-a)*5.19)
      f.slopeX+=.043*gather
    },
    settle(f,t){
      f.pitch+=.272*f.scoop+.123*bell((t-visits.masonbee.lift-.355)*6.31)
    }
  }
}

function carpenter(p){
  const {land,press,lift}=visits.carpenter
  const petal=joint(),head=joint()
  return {
    guide:paths.carpenter(p),weight:1.043+.239*p.load,
    gather(f,t){
      f.walk=2*smooth(land+.225,land+1.398,t)
      f.feed=envelope(t,3.829,5.625,.404)
      f.load=p.load*(.37+.319*smooth(4.14,4.59,t)+.311*smooth(4.956,5.375,t))
      const pull=.91*bell((t-4.351)*5.12)+bell((t-5.096)*5.38)
      f.brush=.246*pull
      f.prowl=.127*f.feed*Math.sin(t*5.16)
      f.brace=.11*pull
      f.heave=-.161*pull
    },
    shift(f,t){
      const drink=head.step(f.brush,194,17)
      const fan=petal.step(envelope(t,5.46,lift,.348)*Math.sin(t*20.8*p.rhythm),691,37)
      f.x+=.149*drink
      f.y-=.31*drink
      f.slopeZ+=.049*fan
      f.slopeX+=.052*drink-.024*fan
      // Settle into a head-on hover, then look across the flower before
      // banking out of it. The wings keep working through the pause.
      const hold=envelope(t,7.17,8.17,.302)
      f.prowl+=hold*.197*Math.sin(5.41*t+p.pattern)
      f.y+=hold*.055*Math.cos(6.921*t+p.pattern)
    },
    unfold(f,t){
      f.spread=Math.max(f.spread,smooth(press-.784,press-.297,t))
      f.drive=Math.max(f.drive,.439*smooth(press-.541,press-.13,t))
    }
  }
}

const actions={bumblebee,masonbee,carpenter}
export const foraging=form=>own=>flight(own,{...actions[form](own),timing:visits[form]})
