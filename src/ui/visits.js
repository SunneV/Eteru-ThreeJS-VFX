// One public path for all studio links, independent of the selected effect,
// seed and private project data.
const account='https://sunnev.goatcounter.com'
const path='/Eteru-ThreeJS-VFX'
const page=encodeURIComponent(path)
const visitURL=account+'/count?p='+page
// Count this project's path from the first Pages release, even if the account hosts other projects.
export const counterURL=account+'/counter/'+page+'.json?start=2026-12-17'

export function studioVisits(host=globalThis){
  const site=host.location,preferences=host.navigator
  const allowed=site?.origin==='https://sunnev.github.io'&&
    [path,path+'/',path+'/index.html'].includes(site.pathname)&&
    preferences?.doNotTrack!=='1'&&!preferences?.globalPrivacyControl
  const request={credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'}
  let recorded=false,pending

  // Called at boot only. Opening Home, switching workspaces or rolling a
  // new seed cannot emit another pageview.
  async function record(){
    if(!allowed||recorded)return
    recorded=true
    try{
      // GoatCounter supports CORS. Browsers reject no-cors with redirect: 'error' before sending.
      await host.fetch(visitURL,{...request,mode:'cors',cache:'no-store',keepalive:true})
    }catch{ /* Analytics blockers must not interrupt the editor. */ }
  }

  async function read(){
    try{
      const response=await host.fetch(counterURL,request)
      if(!response.ok)return null
      const {count}=await response.json()
      const value=String(count)
      return /^\d[\d,.\s]{0,28}$/.test(value)?value:null
    }catch{return null}
  }

  async function display(element){
    if(!allowed||!element)return
    // Share concurrent reads, then let the HTTP cache handle freshness when Home reopens.
    const count=await (pending??=read().finally(()=>{pending=null}))
    if(count===null)return
    element.querySelector('strong').textContent=count
    element.title='GoatCounter may take up to four hours to refresh this count.'
    element.hidden=false
  }

  return {record,display}
}
