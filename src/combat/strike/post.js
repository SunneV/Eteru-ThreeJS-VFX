import {smooth} from '../plan.js'
import {strikeHush} from './hush.js'

// What the picture itself does at a hit. Every element has its own answer:
// fire pushes the lens, wind drags the frame along, ice leaves it still. Two
// drawn frames are strong and tiring, so one element has them, only on a
// heavy blow and never twice in a second.
const weights={quick:.45,normal:.7,heavy:1,ultimate:1.25}
const shakes={quick:.35,normal:.75,heavy:1.3,ultimate:2.05}
const rest=1.1
export const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false
export const inkLength=.066

// The blows that the picture and the camera answer to.
export function strikeMarks(c,strikes,nature){
  const weight=weights[c.power],marks=[],delay=nature.delay??0
  let last=-9,inked=-9
  for(const s of strikes){
    if(s.e.secondary)continue
    if(s.e.contact-last<.07){
      if(marks.length)marks.at(-1).crowd++
      continue
    }
    last=s.e.contact
    const drawn=nature.picture.ink&&weight>=1&&s.mode!==1&&s.e.contact-inked>=rest
    if(drawn)inked=s.e.contact
    marks.push({crowd:1,at:s.e.contact+delay,point:s.e.end,heading:s.e.heading,drawn,launch:(s.e.launch??s.e.contact)+delay,hold:s.e.hold??0,power:c.power,
      force:weight*(s.mode===1?.6:1)*(c.type==='volley'?.4:1),shake:shakes[c.power]*(s.mode===1?.6:1)*(c.type==='volley'?.45:1)})
  }
  return marks
}

// The blow that leads at `t`: one that has just landed keeps the picture for a
// moment, only then the next one may draw its breath.
export function leading(marks,t,lead,last=.7){
  let landed=null,next=null
  for(const m of marks){
    if(t>=m.at&&t<m.at+last)landed=m
    else if(!next&&t<m.at&&t>=m.at-lead)next=m
  }
  return landed&&(t-landed.at<.3||!next)?landed:next
}

export function strikePost(marks,nature){
  const look={dip:.3,early:.2,flash:0,bloom:.3,blur:1,impact:1,rush:0,veil:0,hush:1,shaft:1,...nature.picture}
  const out={},delay=nature.delay??0,hush=strikeHush(marks,marks[0]?.power??'normal',look.hush)
  return t=>{
    const mark=leading(marks,t,look.early+delay)
    out.hush=hush(t)
    if(!mark)return out.hush>.001?{hush:out.hush}:null
    const age=t-mark.at,{force}=mark,fall=k=>age<0?0:force*Math.exp(-age*k)
    // The light sinks before a blow, so that the blow is the brightest thing.
    const dip=Math.min(.62,.6*look.dip*force)*(age<0?smooth((age+look.early+delay)/(look.early+delay)):Math.exp(-age*16))
    const ink=mark.drawn&&!calm&&age>=0&&age<inkLength
    // Blows that land together blind the lens no more than one does. It closes
    // a little, so that each of them keeps its drawing.
    const glare=mark.crowd**-.7,shut=age<0?0:.42*(1-1/mark.crowd)*Math.exp(-age*1.7)
    out.exposureBoost=(1-dip+(ink?0:look.flash*glare*fall(13)))*(1-shut)
    out.bloomSpike=look.bloom*glare*fall(8)
    out.impactInk=ink?1:0
    out.inkFlip=age<inkLength*.5?1:0
    out.whiteout=Math.min(.3,look.veil*glare*fall(16))
    out.impact=Math.min(1,look.impact*fall(9))
    out.rush=Math.min(1,look.rush*fall(5))
    out.blur=Math.min(1.6,look.blur*fall(8.5))
    // Light stands in the dust of the blow, and what flies in front of it
    // cuts its shadow out of the rays.
    out.shaft=look.shaft*force*(age<0?0:smooth(age/.04)*Math.exp(-Math.max(0,age-mark.hold)*4.6))
    out.contact=mark.point.toArray()
    return out
  }
}
