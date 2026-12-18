// Light registration for all 28 native VFX blocks (zero shader/geometry builders).
import {registerBlockLight} from '../core/blocks.js'
import {BLOCK_BY_ID,BLOCK_CATALOG,BLOCK_IDS} from './catalog.js'

registerBlockLight(BLOCK_CATALOG)

export {BLOCK_BY_ID,BLOCK_CATALOG,BLOCK_IDS,registerBlockLight}
