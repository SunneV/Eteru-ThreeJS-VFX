// Colour math lives in core/color.js; the editor adds its CSS wheel.
import {swatch} from '../core/color.js'
export {swatch,hueOf,chords,harmonize} from '../core/color.js'
export const colorWheel='conic-gradient('+Array.from({length:73},(_,i)=>swatch(.72,.19,i*5)).join(',')+')'
