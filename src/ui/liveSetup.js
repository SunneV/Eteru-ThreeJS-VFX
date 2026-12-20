import {liveClientConfig} from './liveProtocol.js'

export function clientSetup(config,format){
  if(format!=='toml')return JSON.stringify(config,null,2)
  const server=config.mcpServers['eteru-vfx']
  return ['[mcp_servers.eteru-vfx]','command = "node"','args = '+JSON.stringify(server.args),
    '','[mcp_servers.eteru-vfx.env]','VFX_WORKSPACE = '+JSON.stringify(server.env.VFX_WORKSPACE)].join('\n')
}

export async function showLiveSetup(showModal,dialog){
  showModal('mcpHelp','Connect an AI assistant','book',`
    <div class="mcpGuide">
      <ol>
        <li>Open the MCP settings in your AI client. Add <b>eteru-vfx</b> as a local <b>stdio</b> server.</li>
        <li>Copy the entry below into the client configuration. Keep existing servers. The paths point to this checkout and its workspace.</li>
      </ol>
      <div class="mcpConfigBar"><button data-format="json" aria-pressed="true">JSON</button>
        <button data-format="toml" aria-pressed="false">TOML</button>
        <button class="green" id="copyMcpConfig" disabled>Copy configuration</button></div>
      <textarea id="mcpConfig" aria-label="Local MCP configuration" readonly spellcheck="false">Loading local paths…</textarea>
      <ol start="3">
        <li>Reload the client to start the server. Check that <code>vfx_capabilities</code> is available.</li>
        <li>Choose <b>Live → Connect Live</b> to see AI activity. In Creative Studio, click <b>Share project</b> to share only the open project, selected layer and playhead.</li>
        <li>Ask the assistant to read <code>vfx_editor</code> and propose an edit. Compare <b>Current</b> and <b>Proposed</b>, then choose <b>Apply</b> or <b>Reject</b>. Use <b>Undo AI</b> to revert the latest accepted edit.</li>
      </ol>
      <p>Stop sharing or switch projects to end access. The local workspace keeps the last 30 calls and up to 6 proposal snapshots. Your AI client manages its own MCP connection.</p>
    </div>`)
  const field=dialog.querySelector('#mcpConfig'),copy=dialog.querySelector('#copyMcpConfig')
  try{
    const config=await liveClientConfig()
    if(!field.isConnected)return
    const buttons=dialog.querySelectorAll('[data-format]')
    function render(format){
      field.value=clientSetup(config,format)
      for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.format===format))
      copy.disabled=false
      copy.textContent='Copy configuration'
    }
    for(const b of buttons)b.onclick=()=>render(b.dataset.format)
    render('json')
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(field.value);copy.textContent='Copied'}
      catch{field.select();copy.textContent='Press Ctrl+C'}
    }
  }catch{field.value='Start the editor from the project directory with npm run dev and reopen this guide.'}
}
