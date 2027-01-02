import {definePack} from '../../core/registry.js'
import {combinedCatalog} from './catalog.js'

// Twelve hand-built salvos against shields. The volley kind itself is
// declared with the Magic Volleys collection.
export default definePack({key:'combinations',label:'Combinations',search:{combined:true,words:'arrows projectile shield impact barrier'},catalog:combinedCatalog})
