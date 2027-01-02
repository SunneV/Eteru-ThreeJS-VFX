import {randomUUID} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
import {rename,rm,writeFile} from 'node:fs/promises'

const transientLocks=new Set(['EBUSY','EPERM','EACCES'])

// Two Windows renames to the same destination can conflict even if the
// temporary files differ. Preserve call order across workspace handles.
const saves=new Map()
export async function inOrder(file,write){
  const previous=saves.get(file)??Promise.resolve()
  const operation=previous.then(write,write)
  saves.set(file,operation)
  try{return await operation}
  finally{if(saves.get(file)===operation)saves.delete(file)}
}

// Publish only complete data. Another tab or a sync service can briefly
// hold a Windows lock on the destination while reading the previous version.
export async function publishFile(file,contents){
  const temp=file+'.'+randomUUID()+'.tmp'
  try{
    await writeFile(temp,contents,{flag:'wx'})
    for(let i=0;;i++){
      try{return await rename(temp,file)}
      catch(error){
        if(i>=5||!transientLocks.has(error.code))throw error
        await delay(8*2**i)
      }
    }
  }catch(error){
    if(error.code!=='EEXIST')await rm(temp,{force:true}).catch(cleanup=>{error.cleanup=cleanup})
    throw error
  }
}
