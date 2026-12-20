import {atlasEncoder} from './atlasRuntime.js'
import * as tools from './atlasTools.js'

// The API, command line and standalone consumers can package an atlas
// synchronously. Only the interactive editor defers the optional encoders.
export {layout,gifSpec,timeForFrame,pinContact,writeTile} from './atlasRuntime.js'
export {ports} from './atlasTools.js'
export const {portFiles,makePort,makeGif}=atlasEncoder(tools)
