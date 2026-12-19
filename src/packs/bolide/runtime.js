import {definePackRuntime,defineRuntime} from '../../core/registry.js'
import {drawBolide} from './flat.js'
import {headAt} from './motion.js'
import {bolide} from './index.js'
import {shoreSolo} from '../../reactions/shore.js'

function render(group,s){
  const fire=bolide(group,s)
  if(s.surfaceResponse!=='shore'||s.mod)return fire
  const water=shoreSolo(group,s)
  return (t,x,z)=>{fire(t,x,z);water(t,x,z)}
}

export default definePackRuntime({key:'bolide',kinds:[defineRuntime({kind:'bolide',render,flat:(ctx,s,t,wx,wz,kit)=>drawBolide(ctx,s,t,wx,wz,kit.alpha),camera:{head:headAt}})]})
