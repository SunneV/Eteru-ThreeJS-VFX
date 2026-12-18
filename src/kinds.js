// Composition root: the one module that knows every family and pack. Import
// it once before the engine, camera or catalog is used (the catalog and the
// exported module do). Central code only asks src/core/registry.js.
import {register} from './core/registry.js'
import {families} from './effects/index.js'
import {packs} from './packs/index.js'
import './blocks/index.js'

register(...families,...packs)
