import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {deflateRawSync} from 'node:zlib'

// Only the explicit Windows packaging step uses these files. Changing the
// runtime also requires updating the hashes and checking the matching license.
const version='v24.18.0'
const binary={
  sha256:'9a4eb5f1c29c6a2e93852ead46b999e284a6a5ca8bab4d4e241d587d025a52de',
  url:'https://nodejs.org/dist/'+version+'/win-x64/node.exe'
}
const license={
  sha256:'148eacf7863ef4329224a29398623077200a27194aa075569faf4a0a85566ca5',
  url:'https://raw.githubusercontent.com/nodejs/node/'+version+'/LICENSE'
}
interface Asset {sha256:string,url:string}
export function checked(data:Buffer,asset:Asset){
  if(createHash('sha256').update(data).digest('hex')!==asset.sha256)
    throw Error('Unexpected SHA-256 for '+asset.url+'. No portable package was written.')
  return data
}

async function obtain(asset:Asset,local?:string){
  if(local)return checked(await readFile(local),asset)
  const response=await fetch(asset.url,{signal:AbortSignal.timeout(120000),redirect:'error'})
  if(!response.ok)throw Error('HTTP '+response.status+' for '+asset.url)
  return checked(Buffer.from(await response.arrayBuffer()),asset)
}

export async function windowsRuntime(release:string){
  const installed=process.platform==='win32'&&process.arch==='x64'&&process.version===version
  const files=await Promise.all([
    obtain(binary,process.env.VFX_NODE_EXE||(installed?process.execPath:undefined)),
    obtain(license,process.env.VFX_NODE_LICENSE)
  ])
  return files.map((data,i)=>({
    name:path.posix.join(release,'runtime',i===0?'node.exe':'LICENSE-Node.txt'),
    data,compressed:deflateRawSync(data,{level:6})
  }))
}
