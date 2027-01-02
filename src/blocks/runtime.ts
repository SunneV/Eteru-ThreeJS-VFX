// Runtime composition root for native VFX blocks.
import './index.js'
import './combat.js'
import './barrage.js'
import './beams.js'
import './barriers.js'
import './elements.js'
import './ground.js'
import './atmosphere.js'
import './prismatic.js'
import './duel.js'
import './cinematic.js'
import './atelier.js'
import './angelStrike.js'
import './impact.js'
import './spells.js'
import {allBlocks,registerBlockRuntime} from '../core/blocks.js'
import {BLOCK_CATALOG,BLOCK_IDS} from './catalog.js'

registerBlockRuntime(allBlocks())

export {BLOCK_CATALOG,BLOCK_IDS,allBlocks,registerBlockRuntime}
