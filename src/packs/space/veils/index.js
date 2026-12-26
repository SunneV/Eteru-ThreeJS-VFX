import {mulberry32} from '../../../core/rng.js'
import {still} from './still.js'
import {scales} from './scales.js'
import {storm} from './storm.js'
import {nacre} from './nacre.js'
import {garden} from './garden.js'
import {script} from './script.js'

// The shields that wake up in a way of their own, in the order of the shelf
// behind the twelve patterns.
export const firstVeil=12
const veils=[still,scales,storm,nacre,garden,script]
// Returns the layers that may leave the draw while the field sleeps.
export function veil(fx,variant){
  Object.assign(fx.uniforms,{limit:{value:2.1},layer:{value:0}})
  return veils[variant-firstVeil](fx,mulberry32((fx.seed+variant*7919)>>>0))
}
