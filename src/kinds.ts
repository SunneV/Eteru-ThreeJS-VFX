// Composition root: the one module that knows every family and pack. Import
// it once before the engine, camera or catalog is used (the catalog and the
// exported module do). Central code only asks src/core/registry.js.
import {allPacks,register} from './core/registry.js'
import {families} from './effects/index.js'
import {packs} from './packs/index.js'
import './blocks/index.js'

register(...families,...packs)

// Keep a real data dependency between the split catalog and registration.
// A side-effect-only import can run after the catalog in production chunks.
export const registeredPacks=allPacks()
