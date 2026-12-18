import {byId} from '../catalog/collection.js'
import {stateFor} from '../core/document/state.js'

export * from '../core/document/state.js'
export const defaultState=(id=4767)=>stateFor(byId.get(id))
