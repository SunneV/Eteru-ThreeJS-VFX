import {scores} from './scores.js'
import {show,variety} from './stage.js'
import * as strider from './strider/index.js'
import * as stonefly from './stonefly/index.js'
import * as snowflea from './snowflea/index.js'
import * as caddisfly from './caddisfly/index.js'

const species={strider,snowflea,caddisfly,stonefly}
export const stages=Object.fromEntries(Object.entries(species).map(([name,model])=>{
  const score=scores.find(s=>s.form===name)
  return [name,{plan:variety(score),default:show(model)}]
}))
