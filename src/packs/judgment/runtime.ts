import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {drawJudgment} from './flat.js'
import {headAt} from './motion.js'
import {judgment} from './index.js'

export default definePackRuntime({key:'judgment',kinds:[defineRuntime({kind:'judgment',render:judgment,flat:drawJudgment,camera:{head:headAt}})]})
