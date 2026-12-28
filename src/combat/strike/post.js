import {smooth} from '../plan.js'

// What the picture itself does at a hit. Every element has its own answer:
// fire pushes the lens, wind drags the frame along, ice leaves it still. Two
// drawn frames are strong and tiring, so one element has them, only on a
// heavy blow and never twice in a second.
const weights={quick:.45,normal:.7,heavy:1,ultimate:1.25}
const rest=1.1
export const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false
export const inkLength=.066

// The blows that the picture and the camera answer to.
export function strikeMarks(c,strikes,nature){
  const weight=weights[c.power],marks=[],delay=nature.delay??0
  let last=-9,inked=-9
  for(const s of strikes){
    if(s.e.secondary||s.e.contact-last<.07)continue
    last=s.e.contact
    const drawn=nature.picture.ink&&weight>=1&&s.mode!==1&&s.e.contact-inked>=rest
    if(drawn)inked=s.e.contact
    marks.push({at:s.e.contact+delay,point:s.e.end,heading:s.e.heading,drawn,force:weight*(s.mode===1?.6:1)*(c.type==='volley'?.4:1)})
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
  const look={dip:.3,early:.2,flash:0,bloom:.3,blur:1,impact:1,rush:0,veil:0,...nature.picture}
  const out={},delay=nature.delay??0
  return t=>{
    const mark=leading(marks,t,look.early+delay)
    if(!mark)return null
    const age=t-mark.at,{force}=mark,fall=k=>age<0?0:force*Math.exp(-age*k)
    // The light sinks before a blow, so that the blow is the brightest thing.
    const dip=Math.min(.62,look.dip*force)*(age<0?smooth((age+look.early+delay)/(look.early+delay)):Math.exp(-age*16))
    const ink=mark.drawn&&!calm&&age>=0&&age<inkLength
    out.exposureBoost=1-dip+(ink?0:look.flash*fall(13))
    out.bloomSpike=look.bloom*fall(8)
    out.impactInk=ink?1:0
    out.inkFlip=age<inkLength*.5?1:0
    out.whiteout=Math.min(.3,look.veil*fall(16))
    out.impact=Math.min(1,look.impact*fall(9))
    out.rush=Math.min(1,look.rush*fall(5))
    out.blur=Math.min(1.6,look.blur*fall(8.5))
    out.contact=mark.point.toArray()
    return out
  }
}
