import {effects} from '../../catalog/collection.js'
import {descriptionKeys} from '../descriptionParts.js'

// The published catalog is the English source. IDs and original names are
// stable even when two snapshots use the same description.
export default descriptionKeys(effects)
