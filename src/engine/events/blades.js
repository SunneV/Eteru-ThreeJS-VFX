// Normalized ages are in effect time. Decay is measured in real seconds.
// Contacts come from the same score that draws the blade (see blade.js).
import {bladeContacts} from '../../effects/collections/blade.js'
import {gestureWindows} from '../../packs/spirit/index.js'
import {gestureBeatWindows} from '../../packs/gesture/renderer.js'

const decay={cut:.16,impact:.22,blast:.36,wave:.34,quake:.4,splash:.25}
function event(at,type,power,x=0,y=0) {
  return {at,type,power:Math.min(1.5,power),span:decay[type]*(.7+.3*power),x,y}
}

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
const strokeCues={
  // The thrust reaches z=0 at 60% of the fist trajectory. A slash
  // passes the origin when 1-(1-v)^2.6 reaches 4.3/6.5.
  fist:[.6,'impact',1.01],slash:[.341,'cut',.58,.82,.57],claws:[.341,'cut',.63,.88,-.47],
  sword:[.341,'cut',.62,.82,.57],crossing:[.341,'cut',.72],
  crash:[.15,'quake',1.09,0,-1],cracks:[.16,'quake',.75,0,-1],blast:[.13,'blast',1.24],
  reverberate:[.16,'wave',.67],stalagmites:[.19,'quake',.6,0,1],lance:[.49,'impact',.58,1],
  wave:[.36,'wave',.43,.68],storm:[.19,'impact',.59,0,-1]
}
function phrases(s) {
  const isGesture=s.kind==='gesture'
  const windows=isGesture?gestureBeatWindows(s):gestureWindows(s)
  const cues=[]
  for(const {start,span,shape,rotation=0} of windows){
    const gesture=(isGesture?strokeCues:gestures)[shape]
    if(!gesture)continue
    const [delay,type,power,x=0,y=0]=gesture
    const a=rotation*Math.PI/180
    // Kinetic gesture strokes have a per-instance scatter of 0–4.4% of the full duration.
    const at=start+span*delay+(isGesture?.022:0)
    cues.push(event(at,type,power,x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)))
  }
  return cues
}

function elements(s) {
  const move=Math.floor((s.variant??s.id-1741)/10)
  switch(move){
    case 1:return [event(.56,'splash',.42,1)]
    // The breaker peaks at .44 and its lip lands when the crest has folded.
    case 2:return [event(.44,'wave',.49),event(.815,'splash',1.12,0,-1)]
    case 4:return [event(.34,'impact',.59,0,1),event(.815,'impact',.55,0,-1)]
    // Basalt travels left to right with a .37 delay across the whole row.
    case 6:return [event(.094,'quake',.81,-.77),event(.284,'quake',1.04),event(.442,'quake',.77,.77)]
    // Four successive rows. Each clears ground near h=.11, separated by .34/3.
    case 8:return [0,1,2,3].map(i=>event(.11+i*.34/3,'quake',.61+.13*i,0,1))
    case 11:return [event(.35,'cut',.46,.86,.27)]
    case 12:return [event(.29,'wave',.71)]
    case 16:return [event(.22,'impact',.61,0,1)]
    default:return []
  }
}

export function bladeEvents(s) {
  if(s.loop)return []
  let cues
  switch(s.kind){
    case 'blade':
      cues=bladeContacts(s).map(({at,power,ground,x,y})=>
        event(at,ground?'quake':power>1.18?'blast':power<.81?'cut':'impact',power*.84,x,y))
      break
    case 'elemental':cues=elements(s);break
    case 'spirit':case 'curse':case 'breath':case 'gesture':cues=phrases(s);break
    default:return []
  }
  // Fold simultaneous impacts into the strongest pulse instead of
  // multiplying camera movement for a burst of closely spaced slashes.
  const result=[]
  for(const cue of cues.sort((a,b)=>a.at-b.at)){
    const prev=result.at(-1)
    if(prev&&(cue.at-prev.at)*s.duration<.195){
      if(cue.power>prev.power)result[result.length-1]=cue
    }else result.push(cue)
  }
  return result
}
