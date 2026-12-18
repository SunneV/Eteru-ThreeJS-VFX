// Contacts of kinetic gesture strokes, from the same beat windows that pose
// the strokes (renderer.js).
import {foldCues,phrases} from '../../engine/events/kit.js'
import {gestureBeatWindows} from './renderer.js'

const strokeCues={
  // The thrust reaches z=0 at 60% of the fist trajectory. A slash
  // passes the origin when 1-(1-v)^2.6 reaches 4.3/6.5.
  fist:[.6,'impact',1.01],slash:[.341,'cut',.58,.82,.57],claws:[.341,'cut',.63,.88,-.47],
  sword:[.341,'cut',.62,.82,.57],crossing:[.341,'cut',.72],
  crash:[.15,'quake',1.09,0,-1],cracks:[.16,'quake',.75,0,-1],blast:[.13,'blast',1.24],
  reverberate:[.16,'wave',.67],stalagmites:[.19,'quake',.6,0,1],lance:[.49,'impact',.58,1],
  wave:[.36,'wave',.43,.68],storm:[.19,'impact',.59,0,-1]
}
// Kinetic gesture strokes have a per-instance scatter of 0–4.4% of the full duration.
export const gestureContacts=s=>s.loop?[]:foldCues(s,phrases(gestureBeatWindows(s),strokeCues,.022))
