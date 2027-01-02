import {eclipse} from './eclipse.js'
import {fire} from './fire.js'
import {ice} from './ice.js'
import {light} from './light.js'
import {lunar} from './lunar.js'
import {wind} from './wind.js'

// How each element strikes. The layers share their batches and their clock;
// a nature gives them its own paths, outlines, materials and mark in the
// ground, so that no element is another one in a different colour.
export const natures={fire,ice,wind,light,lunar,eclipse}
export const natureOf=skin=>natures[skin]??fire
