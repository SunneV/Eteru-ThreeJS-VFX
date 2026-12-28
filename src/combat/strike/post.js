import {smooth} from '../plan.js'

// What the picture itself does at a hit. Drawn frames in black and white are
// strong and tiring, so only a heavy blow gets them and never twice in a second.
const weights={quick:.45,normal:.7,heavy:1,ultimate:1.25}
const rest=1.1
export const inkLength=.066

export function strikePost(c,strikes){
  const weight=weights[c.power],marks=[]
  let last=-9,inked=-9
  for(const s of strikes){
    if(s.e.secondary||s.e.contact-last<.07)continue
    last=s.e.contact
    const drawn=weight>=1&&s.mode!==1&&s.e.contact-inked>=rest
    if(drawn)inked=s.e.contact
    marks.push({at:s.e.contact,point:s.e.end,drawn,force:weight*(s.mode===1?.6:1)*(c.type==='volley'?.4:1)})
  }
  const out={}
  return t=>{
    let mark=null
    for(const m of marks)if(t>=m.at-.2&&t<m.at+.7)mark=m
    if(!mark)return null
    const age=t-mark.at,{force}=mark
    // The light sinks before a blow, so that the blow is the brightest thing.
    const dip=age<0?smooth((age+.2)/.2)*.34*force:.34*force*Math.exp(-age*16)
    const flash=age<0?0:Math.exp(-age*13)
    const ink=mark.drawn&&age>=0&&age<inkLength
    out.exposureBoost=1-Math.min(.42,dip)+(ink?0:.16*force*flash)
    out.bloomSpike=age<0?0:.3*force*Math.exp(-age*8)
    out.impactInk=ink?1:0
    out.inkFlip=age<inkLength*.5?1:0
    out.impact=age<0?0:Math.min(1,1.1*force*Math.exp(-age*9))
    out.blur=age<0?0:Math.min(1.6,1.7*force*Math.exp(-age*8.5))
    out.contact=mark.point.toArray()
    return out
  }
}
