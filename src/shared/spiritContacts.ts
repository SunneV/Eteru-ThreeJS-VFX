// Contacts of spirit calligraphy, shared by curse and breath. Contacts come
// from the same score that draws the strokes (see catalog.js).
import {foldCues,phrases} from '../engine/events/kit.js'
import {gestureWindows} from './spiritTechniques.js'

// Delay is relative to each gesture's local lifetime. It is the arrival
// of the tip, onset of a flash or emission of debris, never the casting pose.
const gestures={
  arc:[.36,'cut',.34,-1],hook:[.36,'cut',.38,1],scoop:[.36,'cut',.36,0,1],
  slice:[.26,'cut',.53,1],cross:[.36,'cut',.67,-.5,-.5],twin:[.36,'cut',.56],
  dart:[.4,'impact',.42,1],fall:[.48,'quake',.83,0,-1],
  palm:[.36,'impact',.78],roar:[.28,'wave',.77],bolt:[.41,'impact',.91,0,-1],
  quake:[.41,'quake',1.14,0,-1],comet:[.47,'blast',1.15,.42,-.8],
  repel:[.1,'wave',.98],punch:[.38,'impact',1.16,1],nail:[.44,'quake',.96,0,-1],
  sting:[.47,'impact',.52,1],fault:[.25,'quake',.61],tooth:[.4,'impact',.59,0,-1],
  divide:[.22,'blast',.58],split:[.55,'impact',.51],
  strike:[.46,'blast',1.15,0,-1],sparkline:[.24,'cut',.47,1],talon:[.49,'cut',.65,.71,-.7],
  scorch:[.26,'cut',.53,1],rail:[.27,'cut',.4,1],oar:[.29,'splash',.44,.35,-.65],
  crest:[.38,'splash',.6,.6,-.4],cascade:[.53,'splash',.55,0,-1],furrow:[.34,'quake',.54]
}
export const spiritContacts=s=>s.loop?[]:foldCues(s,phrases(gestureWindows(s),gestures))
