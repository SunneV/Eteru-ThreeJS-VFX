// The editable document is stored locally, without serializing renderer objects.
import {readProject,listProjects,projectVersions,projectVersion,writeProject,deleteProject} from './projectHistoryStore.js'
export function projectNameDialog(name,rename){
  return new Promise(resolve=>{
    const dialog=document.createElement('dialog')
    dialog.className='crSaveDialog'
    dialog.setAttribute('aria-labelledby','crSaveHeading')
    dialog.innerHTML=`<form>
      <h3 id="crSaveHeading">${rename?'Rename project':'Save to My FX'}</h3>
      <label>Project name<input class="inp" required maxlength="120" autocomplete="off" placeholder="Untitled"></label>
      <small>Saved in this browser</small>
      <div><button type="button">Cancel</button><button type="submit" class="action">${rename?'Rename':'Save'}</button></div>
    </form>`
    const input=dialog.querySelector('input'),submit=dialog.querySelector('[type=submit]')
    input.value=name
    input.oninput=()=>{submit.disabled=!input.value.trim()}
    dialog.querySelector('form').onsubmit=e=>{
      e.preventDefault()
      if(input.value.trim())dialog.close(input.value.trim())
    }
    dialog.querySelector('[type=button]').onclick=()=>dialog.close()
    dialog.onkeydown=e=>{
      e.stopPropagation()
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();submit.click()}
    }
    dialog.onclose=()=>{dialog.remove();resolve(dialog.returnValue)}
    document.body.append(dialog)
    dialog.showModal()
    input.select()
  })
}
export function myEffects(notify,refresh){
  let active=null,write=Promise.resolve(),version=0,status='Save'
  function queue(task){
    write=write.catch(()=>{}).then(task)
    return write
  }
  function setStatus(text){
    status=text
    const el=globalThis.document?.querySelector('[data-save-status]')
    if(el)el.textContent=text
  }
  function select(id){
    active=id??null
    version++
    setStatus(active?'Saved':'Save')
    if(typeof history==='undefined')return
    const url=new URL(location.href)
    if(active){
      url.searchParams.set('project',active)
      if(url.hash.startsWith('#doc='))url.hash=''
    }else url.searchParams.delete('project')
    history.replaceState(history.state,'',url)
  }
  function report(error,fallback){
    notify(error?.message?.startsWith('Close older editor tabs')?error.message:fallback)
  }
  async function save(doc,copy=false){
    if(!doc)return
    if(typeof indexedDB==='undefined'){notify('Browser storage unavailable. Export your project as JSON.');return}
    const id=copy||!active?crypto.randomUUID():active
    const snapshot=structuredClone(doc)
    if(copy)snapshot.name=(snapshot.name||'Untitled').slice(0,90)+' copy'
    if(!copy&&!active)active=id
    const ticket=++version
    setStatus('Saving…')
    try{
      const data=await queue(()=>writeProject(id,{doc:snapshot}))
      if(ticket===version){
        if(!copy)select(id)
        else setStatus(active?'Saved':'Save')
        refresh()
      }
      return data
    }catch(error){
      if(ticket===version)setStatus('Retry')
      report(error,'Could not save this edit. Export your project as JSON.')
    }
  }
  async function read(id){
    await write.catch(()=>{})
    return readProject(id)
  }
  return {
    select,save,read,get active(){return active},get status(){return status},
    async list(){
      await write.catch(()=>{})
      try{return await listProjects()}
      catch(error){report(error,'Cannot read this browser’s project library.');return []}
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
      if(!row||!confirm('Delete “'+row.doc.name+'” and all its versions from My FX?'))return
      await queue(()=>deleteProject(id))
      if(active===id)select(null)
      refresh()
    }
  }
}
