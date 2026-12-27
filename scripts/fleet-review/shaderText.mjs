import {parse} from 'acorn'
import {ancestor} from 'acorn-walk'
import {gzipSync} from 'node:zlib'

// GLSL literals in the local renderer account for most of the printable
// text in the viewer. Compress only static shader data. The JavaScript
// stays plain and is still parsed by the browser as a regular script.
export function packShaderText(client){
  const data=[],edits=[]
  function collect(node,value,ancestors){
    if(typeof value!=='string'||value.length<120||!value.includes('\n'))return
    if(!/(#if|#include|uniform |varying |gl_|vec[234] |void main)/.test(value))return
    const parent=ancestors.at(-2)
    if(parent?.type==='TaggedTemplateExpression'||parent?.key===node)return
    edits.push({start:node.start,end:node.end,index:data.push(value)-1})
  }
  ancestor(parse(client,{ecmaVersion:'latest'}),{
    Literal(node,_,parents){collect(node,node.value,parents)},
    TemplateLiteral(node,_,parents){
      if(!node.expressions.length)collect(node,node.quasis[0].value.cooked,parents)
    }
  })
  if(!data.length)return client
  const lines=[]
  let position=0
  for(const {start,end,index} of edits.sort((a,b)=>a.start-b.start)){
    lines.push(client.slice(position,start),'fleetShaderText['+index+']')
    position=end
  }
  lines.push(client.slice(position))
  const payload=gzipSync(JSON.stringify(data),{level:9}).toString('base64')
  return [
    '(async()=>{',
    'const shaderBytes=Uint8Array.from(atob("'+payload+'"),c=>c.charCodeAt(0))',
    'const shaderStream=new Blob([shaderBytes]).stream().pipeThrough(new DecompressionStream("gzip"))',
    'const fleetShaderText=JSON.parse(await new Response(shaderStream).text());',
    lines.join(''),
    '})()'
  ].join('\n')
}
