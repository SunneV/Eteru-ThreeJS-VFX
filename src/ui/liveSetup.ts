import {t} from '../i18n/runtime.js'
import {translatedHtml as th} from './dom.js'
import {liveClientConfig} from './liveProtocol.js'

export function clientSetup(config,format){
  if(format!=='toml')return JSON.stringify(config,null,2)
  const server=config.mcpServers['eteru-vfx']
  return ['[mcp_servers.eteru-vfx]','command = "node"','args = '+JSON.stringify(server.args),
    '','[mcp_servers.eteru-vfx.env]','VFX_WORKSPACE = '+JSON.stringify(server.env.VFX_WORKSPACE)].join('\n')
}

// Escape the translated sentence before inserting our fixed inline markup.
// Neither a translation nor a path from the server may supply markup.
function instruction(key,parts){
  return th(key).replace(/\{(\w+)\}/g,(token,name)=>Object.hasOwn(parts,name)?parts[name]:token)
}

export function localizeLiveSetup(dialog){
  const field=dialog?.querySelector('#mcpConfig')
  if(!field)return
  const title=dialog.querySelector('#modalName')
  if(title)title.textContent=t('liveSetup.title')
  const bold=key=>'<b>'+th(key)+'</b>'
  const lines=dialog.querySelectorAll('.mcpGuide li')
  lines[0].innerHTML=instruction('liveSetup.connect',{server:'<b>eteru-vfx</b>',transport:'<b>stdio</b>'})
  lines[1].textContent=t('liveSetup.config')
  lines[2].innerHTML=instruction('liveSetup.reload',{tool:'<code>vfx_capabilities</code>'})
  lines[3].innerHTML=instruction('liveSetup.share',{
    connect:'<b>Live → '+th('live.connect')+'</b>',share:bold('live.share')
  })
  lines[4].innerHTML=instruction('liveSetup.review',{
    tool:'<code>vfx_editor</code>',current:bold('live.current'),proposed:bold('live.proposed'),
    apply:bold('live.apply'),reject:bold('live.reject'),undo:bold('live.undo')
  })
  dialog.querySelector('.mcpGuide p').textContent=t('liveSetup.stop')
  const copy=dialog.querySelector('#copyMcpConfig')
  copy.textContent=t(copy.dataset.label)
  field.setAttribute('aria-label',t('liveSetup.aria'))
  if(field.dataset.label)field.value=t(field.dataset.label)
}

export async function showLiveSetup(showModal,dialog){
  showModal('mcpHelp',t('liveSetup.title'),'book',`
    <div class="mcpGuide">
      <ol><li></li><li></li></ol>
      <div class="mcpConfigBar"><button data-format="json" aria-pressed="true">JSON</button>
        <button data-format="toml" aria-pressed="false">TOML</button>
        <button class="green" id="copyMcpConfig" data-label="liveSetup.copy" disabled></button></div>
      <textarea id="mcpConfig" data-label="liveSetup.loading" readonly spellcheck="false"></textarea>
      <ol start="3"><li></li><li></li><li></li></ol>
      <p></p>
    </div>`)
  localizeLiveSetup(dialog)
  const field=dialog.querySelector('#mcpConfig'),copy=dialog.querySelector('#copyMcpConfig')
  function copyLabel(key){
    copy.dataset.label=key
    copy.textContent=t(key)
  }
  try{
    const config=await liveClientConfig()
    if(!field.isConnected)return
    const buttons=dialog.querySelectorAll('[data-format]')
    function render(format){
      delete field.dataset.label
      field.value=clientSetup(config,format)
      for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.format===format))
      copy.disabled=false
      copyLabel('liveSetup.copy')
    }
    for(const b of buttons)b.onclick=()=>render(b.dataset.format)
    render('json')
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(field.value);copyLabel('liveSetup.copied')}
      catch{field.select();copyLabel('liveSetup.shortcut')}
    }
  }catch{
    field.dataset.label='liveSetup.error'
    field.value=t('liveSetup.error')
  }
}
