import test from 'node:test'
import assert from 'node:assert/strict'
import '../src/runtime.js'
import {get,instantiate,settings} from '../src/api/index.js'

// A part that only plays in one act can fail there and nowhere else: a name that
// was never imported shows itself on the second it is needed.
for(const [id,seconds,step] of [[5065,24,.2],[5066,170,.4]])test(`effect ${id} plays through all of its seconds`,async()=>{
  const {resolved}=await settings(await get(id),{}),effect=await instantiate(resolved)
  let last=0
  for(let t=0;t<seconds;t+=step){assert.doesNotThrow(()=>Reflect.apply(effect.update,effect,[t-last,t]),`second ${t.toFixed(1)}`);last=t}
})
