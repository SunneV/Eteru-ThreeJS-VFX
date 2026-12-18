// Ocean contacts on the shader clock. Durations are the response decay.
import {contact as event} from '../../engine/events/kit.js'

export function tideContacts(s){
  switch(s.variant){
    // A pressure pulse at the point of maximum upward speed.
    case 2:return [event(.16,'splash',.48,.37,0,.91)]
    // Split, then a staggered impact as the outer columns hit the sea.
    case 3:return [event(.46,'impact',.61,.27,.39,-.54),event(.745,'quake',1.04,.46,-.15,-1)]
    case 4:return [event(.107,'splash',.65,.3,0,.93),event(.789,'splash',.32,.29,.12,-.7)]
    // The leading lip traverses the barrel from the back to the front.
    case 5:return [event(.49,'wave',.36,.63,.94,.18),event(.665,'splash',.52,.47,.69,-.74)]
    // The centre of the cutting edge crosses local z=0 at phase .48.
    case 6:return [event(.48,'cut',.66,.25,.84,.48)]
    default:return []
  }
}
