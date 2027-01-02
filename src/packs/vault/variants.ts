import {relics} from './relics.js'
import {mechanisms} from './mechanisms.js'
import {arsenal} from './arsenal.js'
import {omens} from './omens.js'
import {monuments} from './monuments.js'

// The sculpted reliquaries and Royal Prism build their own animated scene.
export const variants={...relics,...mechanisms,...arsenal,...omens,...monuments}
