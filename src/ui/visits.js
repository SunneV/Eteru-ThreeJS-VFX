// One public path for all studio links, independent of the selected effect,
// seed and private project data.
const account='https://sunnev.goatcounter.com'
const path='/Eteru-ThreeJS-VFX'
const visitURL=account+'/count?p='+encodeURIComponent(path)
// This site is dedicated to the studio. TOTAL works before the first visit,
// when a path-specific counter still returns HTTP 404 to the README badge.
export const counterURL=account+'/counter/TOTAL.json'

export function studioVisits(host=globalThis){
  const site=host.location,preferences=host.navigator
  const allowed=site?.origin==='https://sunnev.github.io'&&
    [path,path+'/',path+'/index.html'].includes(site.pathname)&&
    preferences?.doNotTrack!=='1'&&!preferences?.globalPrivacyControl
  const request={credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'}
  let recorded=false,total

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
    const count=await (total??=read())
    if(count===null){total=null;return}
    element.querySelector('strong').textContent=count
    element.hidden=false
  }

  return {record,display}
}
