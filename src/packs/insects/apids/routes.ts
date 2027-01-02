import {route} from '../../../shared/meadow/motion.js'
import {disc,home} from '../bee/score.js'
import {visits} from './scores.js'

function guide(p,{land,lift},approach,returning,height){
  const level=disc+height*p.size
  return route([
    [0,-5,2.1,-13,1.32],[.36,-4.5,2.22,-11,1.32],...approach,
    [land,0,level,0,.32],[lift,0,level,0,.32],...returning,
    [10.5,1.84,3.54,-1.23,5.48],[11.17,5.2,5.16,-12,4.99],[home,6.41,6.12,-16,4.93]
  ])
}

// The stone-heavy worker sinks a second time before her wings arrest the
// descent. Leave enough distance after launch to accelerate into a wide turn.
export function bumblebee(p){
  const k=p.path,z=(p.layout-1)*.233
  return guide(p,visits.bumblebee,[
    [.94,-2.16*k,3.69+z,-1.98,1.11],[1.41,-1.02,2.89,-.04,.81],
    [1.73,-.84,3.21,.176,.54],[1.971,-.458,2.918,.102,.382],
    [2.089,-.374,2.941,.088,.354]
  ],[
    [7.109,.263,2.968,.17,.616],[7.521,.884*k,3.303,.664,1.008],
    [7.844,1.004*k,3.05+z,.995,2.041],[8.46,-.62*k,3.18,1.001,3.538],
    [8.98,-1.19*k,3.57+z,.12,4.582],[9.29,-.949,3.41,-.321,5.945],
    [9.84,.438,3.037,.376,6.808],[10.13,.834,3.11,.436,6.156]
  ],.827)
}

// Back out of the flower facing forward, brake, then make two short
// independent changes of heading rather than a banked circular orbit.
export function masonbee(p){
  const k=p.path,z=(p.layout-1)*.269
  return guide(p,visits.masonbee,[
    [.95,-1.87*k,3.25+z,-1.69,1.104],[1.31,-.49,3.49,.14,.338],
    [1.67,-.708,2.965,.317,-.177],[1.984,-.51,3.046,.107,.079],[2.324,-.241,2.66,.034,.323]
  ],[
    [6.573,-.58*k,2.947,-.251,.471],[6.87,-.598*k,3.253,.087,1.029],
    [7.489,.971*k,3.096+z,.891,.067],[7.951,1.116*k,3.361,.974,1.818],
    [8.33,.183,2.885,.76,3.342],[8.713,-1.031*k,3.249,.217,3.991],
    [9.026,-1.152*k,3.443,-.26,5.633],[9.515,.156,3.112,-.087,6.847],
    [9.89,.525,3.499,.648,7.236],[10.131,.947,3.52,.451,6.367]
  ],.783)
}

// A short station-keeping flight exposes the changing thin-film colour from
// both sides before the larger bee sweeps forward and away.
export function carpenter(p){
  const k=p.path,z=(p.layout-1)*.207
  return guide(p,visits.carpenter,[
    [1.03,-1.886*k,3.612+z,-1.59,1.157],[1.44,-1.012*k,3.314,.14,.601],
    [1.9,-.513,3.116,.239,.088],[2.214,-.28,2.785,.086,.311]
  ],[
    [6.903,.138,3.169,.126,.754],[7.362,.272*k,3.545+z,.38,1.358],
    [7.86,.054,3.387,.683,1.872],[8.189,-.129,3.553,.79,2.714],
    [8.712,-1.177*k,3.46,.354,3.908],[9.097,-1.176*k,3.62,-.272,5.476],
    [9.682,.38,3.076,.426,6.777],[10.018,.886,3.27,.638,6.261]
  ],.864)
}
