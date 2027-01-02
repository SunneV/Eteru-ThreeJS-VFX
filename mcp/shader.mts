import {randomUUID} from 'node:crypto'
import {check} from '../src/core/document/validate.js'
import {slug} from './workspace.mjs'

const range=(minimum,maximum)=>({type:'number',minimum,maximum})
const types=['ring','rays','vortex','lightning','disc','embers','wave']
const shapes=new Set(types)
const swatch={type:'string',pattern:'^#[0-9a-fA-F]{6}$'}
export const shaderTool={name:'vfx_shader',title:'Generate an animated GLSL material',
  description:'Compose a custom UV-space VFX shader from 1–8 procedural layers. Emit GLSL ES 3.00, a Three.js module and recipe. Optionally compile and draw in WebGL2.',
  annotations:{readOnlyHint:false,destructiveHint:false,openWorldHint:false},
  inputSchema:{type:'object',additionalProperties:false,properties:{
    name:{type:'string',minLength:1,maxLength:60},palette:{type:'array',items:swatch,minItems:1,maxItems:8},
    layers:{type:'array',minItems:1,maxItems:8,items:{type:'object',required:['shape'],additionalProperties:false,properties:{
      shape:{enum:types},color:swatch,blend:{enum:['add','screen','cut']},
      radius:range(.01,1.3),width:range(.001,1),speed:range(-12,12),twist:range(-24,24),
      count:{type:'integer',minimum:1,maximum:96},intensity:range(0,6),warp:range(0,.5),phase:range(-10,10)
    }}},
    preview:{type:'boolean',default:true},time:range(0,600),size:{type:'integer',minimum:96,maximum:512}
  }}}

const vertex=`#version 300 es
precision highp float;
uniform mat4 projectionMatrix;
uniform mat4 modelViewMatrix;
in vec3 position;
in vec2 uv;
out vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`
const fixed=n=>n.toFixed(5)
const rgb=hex=>'vec3('+hex.slice(1).match(/../g).map(x=>fixed(parseInt(x,16)/255)).join(', ')+')'
const field={
  ring:'band(r-radius, width)',
  disc:'1.0-smoothstep(radius-width, radius+width, r)',
  rays:'pow(max(0.0,cos(a)),8.0)*band(r-radius,width)*(0.55+0.45*sin(floor(a/6.28318+0.5)*39.8+t*1.7))',
  vortex:'pow(0.5+0.5*sin(a+4.0*log(max(0.025,r))+1.8*noise(p*6.0-t*0.4)),4.0)*band(r-radius,width)',
  wave:'band(p.y-0.18*sin(a)-0.07*sin(2.0*a+t),width)*(1.0-smoothstep(radius*0.4,radius,abs(p.x)))',
  lightning:'band(p.y-0.25*noise(vec2(p.x*5.0,t))-0.09*noise(vec2(a,t*2.0))-0.032*noise(vec2(a*4.4,t*3.0)),width)*(1.0-smoothstep(radius*0.65,radius,abs(p.x)))',
  embers:'band(r-radius-0.09*sin(floor(a/6.28318)*7.71+t),width)*pow(0.5+0.5*cos(a),12.0)'
}
const equations={add:'light+=ink;',screen:'light=1.0-(1.0-light)*(1.0-clamp(ink,0.0,1.0));',cut:'light*=1.0-clamp(mask,0.0,1.0);'}
function emitLayer(layer,index,palette){
  const {shape,color=palette[index%palette.length],radius=.52,width=.06,speed=1,twist=0,
    count=9,phase=0,intensity=1,warp=0,blend='add'}=layer
  const linear=['wave','lightning'].includes(shape)
  return `  { // ${index+1} · ${shape}
    float t=uTime*${fixed(speed)}+(${fixed(phase)});
    float radius=${fixed(radius)}, width=${fixed(width)};
    float r=length(p)+${fixed(warp)}*noise(4.0*p+vec2(t,-t));
    float a=${linear?'p.x':'atan(p.y,p.x+0.00001)'}*${fixed(count)}+r*(${fixed(twist)})-t;
    float mask=(${field[shape]})*${fixed(intensity)};
    vec3 ink=mask*${rgb(color)};
    ${equations[blend]}
  }`
}
export function generateShader(args){
  const problems=check(args,shaderTool.inputSchema)
  if(problems.length)throw Error(problems.map(p=>p.path+' '+p.message).join(', '))
  const {palette=['#7152ff','#42eaff','#f8efff'],layers=[
    {shape:'vortex',twist:-12,width:.46,count:5,warp:.09},
    {shape:'ring',width:.027,warp:.045},{shape:'rays',width:.24,count:28,speed:-2.5}
  ]}=args
  for(const layer of layers){
    if(!shapes.has(layer.shape)||!Object.hasOwn(equations,layer.blend??'add'))throw Error('Invalid procedural layer')
  }
  const fragment=`#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform float uTime;
float seed(vec2 p){return fract(sin(dot(p,vec2(57.83,13.71)))*41731.57);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.0-2.0*f);
  return 2.0*mix(mix(seed(i),seed(i+vec2(1,0)),f.x),
                 mix(seed(i+vec2(0,1)),seed(i+vec2(1)),f.x),f.y)-1.0;
}
float band(float x,float w){
  float d=abs(x)/max(w,0.5*fwidth(x));
  return exp(-d*d)+0.28*exp(-abs(d)*0.45);
}
void main(){
  vec2 p=2.0*vUv-1.0;
  vec3 light=vec3(0.0);
${layers.map((l,i)=>emitLayer(l,i,palette)).join('\n')}
  vec3 c=(1.0-exp(-light))*(1.0-smoothstep(0.82,1.0,length(p)));
  float alpha=max(max(c.r,c.g),c.b);
  outColor=vec4(c/max(alpha,0.00001),alpha);
}`
  const body=s=>JSON.stringify(s.slice(s.indexOf('\n')+1))
  const module=`import {RawShaderMaterial,GLSL3,DoubleSide} from 'three'
export function createMaterial(){
  return new RawShaderMaterial({
    glslVersion:GLSL3,transparent:true,depthTest:true,depthWrite:false,side:DoubleSide,
    uniforms:{uTime:{value:0}},vertexShader:${body(vertex)},fragmentShader:${body(fragment)}
  })
}
export function update(material,seconds){material.uniforms.uTime.value=seconds}
`
  return {vertex,fragment,module,recipe:{palette,layers}}
}
export function shaderHandler({renderer,workspace}){
  return async args=>{
    const code=generateShader(args)
    const {size=256,time=.75,preview=true}=args
    const png=preview?await renderer().shader({vertex,fragment:code.fragment,size,time}):null
    const entries:{name:string,data:string|Uint8Array}[]=[{name:'effect.vert',data:vertex},{name:'effect.frag',data:code.fragment},
      {name:'material.mjs',data:code.module},{name:'recipe.json',data:JSON.stringify(code.recipe,null,2)}]
    if(png)entries.push({name:'preview.png',data:Buffer.from(png,'base64')})
    const dest=await workspace.writeExport('shader-'+slug(args.name||'material').slice(0,34)+'-'+randomUUID().slice(0,12),entries)
    const data={...dest,...code,compiled:!!png,language:'GLSL ES 3.00'}
    return {text:JSON.stringify(data),data,images:png?[{data:png,mimeType:'image/png'}]:[]}
  }
}
