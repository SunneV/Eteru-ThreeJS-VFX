import {setTimeout as sleep} from 'node:timers/promises'
import {rm} from 'node:fs/promises'
import {connect} from './cdp.mjs'

// Some Windows launchers exit successfully and hand the profile to a new
// browser process. Only track the browser reported by our private session.
export async function browserPid(cdp){
  const info=await cdp.send('SystemInfo.getProcessInfo').catch(()=>null)
  const pid=info?.processInfo?.find(p=>p.type==='browser')?.id
  return Number.isSafeInteger(pid)&&pid>1&&pid!==process.pid?pid:undefined
}

const running=child=>child?.pid&&child.exitCode===null&&child.signalCode===null
function alive(pid){
  if(!pid)return false
  try{process.kill(pid,0);return true}catch(error){return error.code!=='ESRCH'}
}

// Only a ChildProcess handle is safe to terminate synchronously. An old
// browser PID may belong to a different process by the time we shut down.
export function terminateBrowser({child}:{child:Pick<import('node:child_process').ChildProcess,'kill'|'exitCode'|'signalCode'>,pid?:number},log){
  if(!running(child))return
  try{
    if(child.kill()===false)log('Browser process did not accept the shutdown signal')
  }catch(error){if(error.code!=='ESRCH')log('Browser shutdown failed: '+error.message)}
}

// A timed-out evaluation retires its socket. Reconnect only to the same
// private browser endpoint, including its original per-session UUID.
async function resume({endpoint,pid},log){
  if(!endpoint)return
  const link=await connect(endpoint,{timeout:1500,commandTimeout:1500}).catch(()=>null)
  if(!link)return
  const current=await browserPid(link)
  if(pid&&current!==pid){
    log('Browser identity could not be confirmed')
    link.close()
    return
  }
  return {link,current}
}

export async function closeBrowser(session,log){
  const {child,cdp}=session
  let {pid}=session
  let link=cdp,requested=false
  if(!link||link.closed){
    const reopened=await resume(session,log)
    link=reopened?.link
    pid??=reopened?.current
  }
  if(link&&!link.closed){
    try{
      await link.send('Browser.close',{},undefined,3000)
      requested=true
    }catch(error){
      // Chromium can close the socket before acknowledging shutdown.
      if(/connection closed/.test(error.message))requested=true
      else log('Browser close failed: '+error.message)
    }finally{link.close()}
  }
  // Give Chromium a chance to flush its profile. A PID is only used to
  // check liveness, never as the target of an unconditional kill.
  const active=()=>running(child)||(pid!==child?.pid&&alive(pid))
  if(requested)for(let i=0;i<60&&active();i++)await sleep(75)
  terminateBrowser(session,log)
  // Edge can spend several more seconds closing a relaunched profile.
  const grace=pid&&pid!==child?.pid?140:20
  for(let i=0;i<grace&&active();i++)await sleep(75)
  const unconfirmed=child?.pid&&!pid&&!requested&&child.exitCode===0
  if(active()||unconfirmed){
    log('Browser shutdown not confirmed, leaving the private profile intact')
    return false
  }
  return true
}

// Edge's SQLite and network services can outlive the main process on Windows.
// Only call this for a private mkdtemp directory after confirmed shutdown.
// One retry budget for the whole tree bounds the delay even with many locks.
export async function removePrivateProfile(dir,log,remove=rm){
  for(let attempt=0;attempt<=10;attempt++){
    try{
      await remove(dir,{recursive:true,force:true})
      return true
    }catch(error){
      if(attempt===10||!['EBUSY','EPERM','ENOTEMPTY','EACCES'].includes(error.code)){
        log('Browser profile cleanup failed: '+(error.code||error.message))
        return false
      }
      await sleep(Math.min(1500,50*2**attempt))
    }
  }
}
