import {defineKind,definePack} from '../../core/registry.js'
import {drawJudgment} from './flat.js'
import {headAt} from './motion.js'
import {judgment,judgmentCatalog} from './index.js'

export default definePack({key:'judgment',label:'Sky Judgments',catalog:judgmentCatalog,
  kinds:[defineKind({kind:'judgment',render:judgment,flat:drawJudgment,camera:{head:headAt}})]})
