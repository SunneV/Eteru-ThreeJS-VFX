// Metadata only. Schema, validation and the editor can inspect the complete
// catalog without importing geometry builders or shader sources.
import {combatBlocks} from './catalog/combat.js'
import {environmentBlocks} from './catalog/environment.js'
import {prismaticBlocks} from './catalog/prismatic.js'
import {signatureBlocks} from './catalog/signatures.js'
import {impactBlocks} from './catalog/impact.js'
import {spellBlocks} from './catalog/spells.js'

export const BLOCK_CATALOG=Object.freeze([
  ...combatBlocks,
  ...environmentBlocks,
  ...prismaticBlocks,
  ...signatureBlocks,
  ...impactBlocks,
  ...spellBlocks
])
export const BLOCK_IDS=Object.freeze(BLOCK_CATALOG.map(b=>b.id))
export const BLOCK_BY_ID=Object.freeze(Object.fromEntries(BLOCK_CATALOG.map(b=>[b.id,b])))
