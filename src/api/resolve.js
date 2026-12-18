import {timeMarks} from '../catalog/collection.js'
import {resolve as coreResolve} from '../core/document/resolve.js'

export const resolve=(doc,load,opts={})=>coreResolve(doc,load,{timeMarks,...opts})
