import {struck} from '../../core/wardModes.js'

// A struck barrier answers the lance at the chosen hit point.
export const barrierContacts=s=>struck(s.shieldMode)&&s.force>0?[
  {at:.36,type:'impact',power:.76*s.force,span:.27,x:s.impactX??0,y:s.impactY??0}
]:[]
