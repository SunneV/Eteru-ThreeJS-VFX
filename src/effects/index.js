// Built-in families before the packs: classic kinds (IDs 1-1000), then the
// eight collections (1001-2700).
import classic from './classic/pack.js'
import {collections} from './collections/packs.js'

export const families=[classic,...collections]
