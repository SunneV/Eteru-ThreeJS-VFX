import {flight as honey} from '../../src/packs/insects/bee/flight.js'
import {land,press,lift} from '../../src/packs/insects/bee/score.js'
import {visits} from '../../src/packs/insects/apids/scores.js'
import {foraging} from '../../src/packs/insects/apids/actions.js'
import {flight as wasp} from '../../src/packs/insects/hornet/motion.js'
import * as hornet from '../../src/packs/insects/hornet/score.js'
import {studyOf} from '../../src/packs/insects/wasps/actions.js'
import {timetable} from '../../src/packs/insects/wasps/scores.js'
import {hinge} from '../../src/packs/insects/hymenoptera/planform.js'
import {flight as beetle} from '../../src/packs/insects/beetles/motion.js'
import {cues as cases} from '../../src/packs/insects/beetles/scores.js'
import {profiles} from '../../src/packs/insects/beetles/profiles.js'
import {axilla} from '../../src/packs/insects/beetles/fan.js'
import {socket} from '../../src/packs/insects/beetles/shoulder.js'
import {flight as net} from '../../src/packs/insects/veils/motion.js'
import {cues as sails} from '../../src/packs/insects/veils/scores.js'
import {buildsOf} from '../../src/packs/insects/veils/anatomy.js'
import {flight as hop} from '../../src/packs/insects/grasshopper/motion.js'
import * as grasshopper from '../../src/packs/insects/grasshopper/score.js'
import {flight as lady} from '../../src/packs/insects/ladybird/motion.js'
import * as ladybird from '../../src/packs/insects/ladybird/score.js'

// All anchors are in thorax space. Each shot starts just before the first
// visible event. Anax keeps its wings out and begins with the priming beat.
export function wingMotion(form,p){
  if(cases[form]){
    const build=profiles[form],pin=axilla(form,build,p.width),pivot=socket(build,p.width)
    const slip=form==='rosechafer'
    return {cue:cases[form],open:cases[form].open,follow:w=>beetle(form,p,w),
      x:(pin.x+pivot.x)/2,y:(pin.y+pivot.y)/2,half:.414+.685*pivot.z,
      azimuth:slip?-.24:-1.146,elevation:slip?.511:1.027}
  }
  if(sails[form]){
    const cue=sails[form],[front,back]=buildsOf[form].hinge
    const open=form==='demoiselle'?4.46:cue.lift-(form==='lacewing'?.59:.38)
    return {cue,open,follow:w=>net(form,p,w),x:(front[0]+back[0])/2,y:(front[1]+back[1])/2,
      half:form==='demoiselle'?.367:.434,azimuth:form==='emperor'?-.722:-.336,elevation:1.171}
  }
  // The ladybird and grasshopper use dedicated meshes. Centre between each
  // forewing pivot and the adjacent fan socket, above the midline.
  // The ladybird pivots at vault(0, 1/3) and the hopper at its tegmen cuff.
  if(form==='ladybird')return {cue:ladybird,open:ladybird.unlock,follow:w=>lady(p,w),
    x:.20243,y:.26157,half:.987,azimuth:-1.144,elevation:1.057}
  if(form==='grasshopper')return {cue:grasshopper,open:grasshopper.lift,follow:w=>hop(p,w),
    x:-.1595,y:.2895,half:.678,azimuth:-.573,elevation:.946}
  const pin=hinge(p)
  const seat={x:pin.x-pin.w/2,y:pin.y-.0165,half:.614*pin.z+.435,azimuth:-.46,elevation:1.178}
  if(form==='honeybee'||visits[form]){
    const cue=visits[form]??{land,press,lift},fly=form==='honeybee'?honey:foraging(form)
    const open=cue.press-(form==='carpenter'?.784:.45)
    return {...seat,cue,open,follow:w=>fly({...p,load:Math.min(1.24,p.load*w)})}
  }
  if(form==='hornet'||timetable[form]){
    const study=form==='hornet'?undefined:studyOf(form),cue=study??hornet
    const open=cue.lift-(study?.unfold??.532)
    return {...seat,cue,open,follow:w=>wasp(p,w,study)}
  }
  throw Error('Missing wing view for '+form)
}
