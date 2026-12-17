import {mkdir,readFile,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {Script} from 'node:vm'
import {build} from 'esbuild'
import {embeddedSources,makeArchive,makeTemplate,noticeText,release,root} from './assets.mjs'

const read=name=>readFile(path.join(root,name),'utf8')
const [html,archive,template]=await Promise.all([read('index.html'),makeArchive(),makeTemplate()])
const styles=/<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"[^>]*>/gi
const module=/<script\b[^>]*\btype="module"[^>]*\bsrc="([^"]+)"[^>]*>\s*<\/script>/i
const map=/<script\b[^>]*\btype="importmap"[^>]*>[\s\S]*?<\/script>/gi
const sheets=Array.from(html.matchAll(styles),match=>'@import '+JSON.stringify(match[1])+';')
const entry=html.match(module)?.[1]
if(!entry||!sheets.length)throw Error('Missing module entry or stylesheets in index.html')

const common={absWorkingDir:root,bundle:true,target:'es2022',charset:'utf8',minify:true,write:false,legalComments:'inline'}
const [app,style,licenses]=await Promise.all([
  build({...common,entryPoints:[entry],format:'iife',plugins:[embeddedSources(archive,template)]}),
  build({...common,stdin:{contents:sheets.join('\n'),loader:'css',resolveDir:root},loader:{
    '.woff2':'dataurl','.woff':'dataurl','.png':'dataurl','.webp':'dataurl','.svg':'dataurl','.jpg':'dataurl'
  }}),
  noticeText()
])
const script=app.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const css=style.outputFiles[0].text.replace(/<\/style/gi,'<\\/style')
const notices=licenses.replace(/<\/script/gi,'<\\/script')
new Script(script,{filename:release+'.js'})
if(/@import\b|url\(\s*["']?(?!data:|["']|#)/i.test(css))throw Error('External asset in stylesheet')
if(script.includes('import.meta.url')||script.includes('__eteru_vfx/'))throw Error('Offline asset replacement failed')
const page=html.replace(styles,'').replace(map,'').replace(/^[ \t]+$/gm,'')
  .replace('</head>',()=>'<style>'+css+'</style>\n</head>')
  .replace(module,()=>'<script type="text/plain" id="licenses">'+notices+'</script>\n<script>'+script+'</script>')
if(/<(?:script|img|link)\b[^>]*\b(?:src|href)=(?!["']data:)/i.test(page.slice(0,page.indexOf('<script type="text/plain"'))))
  throw Error('External asset in HTML')
if((page.match(/<\/script\s*>/gi)||[]).length!==2)throw Error('Unexpected raw closing script tag')
async function output(folder,name,data){
  const directory=path.join(root,folder)
  await mkdir(directory,{recursive:true})
  await writeFile(path.join(directory,name),data)
  console.log(folder+'/'+name+'  '+Buffer.byteLength(data).toLocaleString('en-US')+' B')
}
await Promise.all([output('dist','index.html',page),output('build',release+'.zip',archive)])
