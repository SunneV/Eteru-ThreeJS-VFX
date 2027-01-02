import {readFile,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {transform} from 'esbuild'

const root=path.dirname(path.dirname(fileURLToPath(import.meta.resolve('three'))))

// r187 distributes unminified ESM. Keep core separate so the browser,
// tests and offline viewer all share the same constructors.
export async function browserThree(name){
  const source=await readFile(path.join(root,'build',name+'.js'),'utf8')
  const {code}=await transform(source.replaceAll('./three.core.js','./three.core.min.js'),
    {format:'esm',target:'es2022',minify:true,legalComments:'inline',charset:'utf8'})
  // Avoid trailing whitespace from the embedded multiline shader strings.
  return code.replace(/[ \t]+$/gm,'').replace(/^ +\t/gm,'\t')
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const editor=new URL('../vendor/',import.meta.url)
  const pkg=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8'))
  const engine=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'))
  if(pkg.dependencies.three!==engine.version)throw Error('Install the pinned Three.js dependency first.')
  const files:[string,string|Buffer][]=[
    ['three.core.min.js',await browserThree('three.core')],
    ['three.module.min.js',await browserThree('three.module')],
    ['OrbitControls.js',await readFile(path.join(root,'examples/jsm/controls/OrbitControls.js'))],
    ['three.LICENSE.txt',await readFile(path.join(root,'LICENSE'))]
  ]
  for(const [name,content] of files)await writeFile(new URL(name,editor),content)
}
