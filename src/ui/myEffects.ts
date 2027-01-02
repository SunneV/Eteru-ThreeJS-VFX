import {languageSlot} from './languageMenu.js'
import {t,onLanguageChange} from '../i18n/runtime.js'
// The editable document is stored locally, without serializing renderer objects.
import {readProject,listProjects,projectVersions,projectVersion,writeProject,deleteProject} from './projectHistoryStore.js'
export function projectNameDialog(name,rename){
  return new Promise(resolve=>{
    const dialog=document.createElement('dialog')
    dialog.className='crSaveDialog'
    dialog.setAttribute('aria-labelledby','crSaveHeading')
    dialog.innerHTML=`<form>
      <header><h3 id="crSaveHeading"></h3>${languageSlot}</header>
      <label><span></span><input class="inp" required maxlength="120" autocomplete="off"></label>
      <small></small>
      <div><button type="button"></button><button type="submit" class="action"></button></div>
    </form>`
    const input=dialog.querySelector('input'),submit=dialog.querySelector<HTMLButtonElement>('[type=submit]')
    const cancel=dialog.querySelector<HTMLElement>('form > div [type=button]')
    function localize(){
      dialog.querySelector('h3').textContent=rename?t('history.renameProject'):t('history.saveTo')
      dialog.querySelector('label span').textContent=t('history.name')
      input.placeholder=t('history.untitled')
      dialog.querySelector('small').textContent=t('history.savedHere')
      cancel.textContent=t('history.cancel')
      submit.textContent=rename?t('history.rename'):t('history.save')
    }
    const stop=onLanguageChange(localize)
    localize()
    input.value=name
    input.oninput=()=>{submit.disabled=!input.value.trim()}
    dialog.querySelector('form').onsubmit=e=>{
      e.preventDefault()
      if(input.value.trim())dialog.close(input.value.trim())
    }
    cancel.onclick=()=>dialog.close()
    dialog.onkeydown=e=>{
      e.stopPropagation()
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();submit.click()}
    }
    dialog.onclose=()=>{stop();dialog.remove();resolve(dialog.returnValue)}
    document.body.append(dialog)
    dialog.showModal()
    input.select()
  })
}
export function myEffects(notify,refresh){
  let active=null,write:Promise<unknown>=Promise.resolve(),version=0,status='history.save'
  function queue<T>(task:()=>Promise<T>){
    const next=write.catch(()=>{}).then(task)
    write=next
    return next
  }
  function setStatus(key){
    status=key
    const el=globalThis.document?.querySelector('[data-save-status]')
    if(el)el.textContent=t(status)
  }
  function select(id){
    active=id??null
    version++
    setStatus(active?'history.saved':'history.save')
    if(typeof history==='undefined')return
    const url=new URL(location.href)
    if(active){
      url.searchParams.set('project',active)
      if(url.hash.startsWith('#doc='))url.hash=''
    }else url.searchParams.delete('project')
    history.replaceState(history.state,'',url)
  }
  function report(error,fallback){
    notify(error?.code==='MY_FX_BLOCKED'?t('history.closeOlder'):fallback)
  }
  async function save(doc,copy=false){
    if(!doc)return
    if(typeof indexedDB==='undefined'){notify(t('history.storageUnavailable'));return}
    const id=copy||!active?crypto.randomUUID():active
    const snapshot=structuredClone(doc)
    if(copy)snapshot.name=(snapshot.name||'Untitled').slice(0,90)+' copy'
    if(!copy&&!active)active=id
    const ticket=++version
    setStatus('history.saving')
    try{
      const data=await queue(()=>writeProject(id,{doc:snapshot}))
      if(ticket===version){
        if(!copy)select(id)
        else setStatus(active?'history.saved':'history.save')
        refresh()
      }
      return data
    }catch(error){
      if(ticket===version)setStatus('history.retry')
      report(error,t('history.saveFailed'))
    }
  }
  async function read(id){
    await write.catch(()=>{})
    return readProject(id)
  }
  return {
    select,save,read,get active(){return active},get status(){return t(status)},
    async list(){
      await write.catch(()=>{})
      try{return await listProjects()}
      catch(error){report(error,t('history.readFailed'));return []}
    },
    async versions(id){
      await write.catch(()=>{})
      return projectVersions(id)
    },
    async version(id,versionId){
      await write.catch(()=>{})
      return projectVersion(id,versionId)
    },
    async restore(id,versionId){
      const row=await queue(()=>writeProject(id,{restore:versionId}))
      if(row)refresh()
      return row
    },
    async rename(id,name){
      const row=await queue(()=>writeProject(id,{name}))
      if(row)refresh()
      return row
    },
    async remove(id){
      const row=await read(id)
      if(!row||!confirm(t('history.confirmDelete',{name:row.doc.name})))return
      await queue(()=>deleteProject(id))
      if(active===id)select(null)
      refresh()
    }
  }
}
