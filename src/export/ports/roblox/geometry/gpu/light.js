import {CustomBlending,OneFactor,OneMinusSrcAlphaFactor,MaxEquation,AddEquation} from 'three'

// Select the precise blend operations where light survives a zero alpha.
export function lightMode(material,geometry,count){
  if(count<2||material.blending!==CustomBlending||material.blendSrc!==OneFactor||
     material.colorWrite===false||!material.transparent||!material.isShaderMaterial||
     geometry.attributes.position.count!==4||geometry.index?.count!==6)return ''
  if(material.blendEquation===MaxEquation&&material.blendDst===OneFactor){
    const uv=geometry.attributes.uv
    if(uv?.count!==4)return ''
    let mask=0
    for(let i=0;i<4;i++){
      const u=uv.getX(i),v=uv.getY(i)
      if((u!==0&&u!==1)||(v!==0&&v!==1))return ''
      mask|=1<<(u+2*v)
    }
    return mask===15?'max':''
  }
  if(material.blendEquation!==AddEquation||material.blendDst!==OneMinusSrcAlphaFactor)return ''
  const p=geometry.attributes.position
  for(let i=0;i<4;i++)if(Math.abs(p.getX(i))!==1||Math.abs(p.getY(i))!==1)return ''
  return streak().test(material.vertexShader)?'streak':''
}
const streak=()=>/\bposition\.y\s*>\s*0(?:\.0*)?\s*\?\s*1(?:\.0*)?\s*:\s*-\s*max\(\s*1(?:\.0*)?\s*,\s*\w+\s*\)/g

// Index order differs between instanced planes. Locate the mid-edges
// that encode the original head, tail and half-width once, before baking.
export function streakAxes(grid){
  const p=grid.attributes.position
  let head,tail,width
  for(const i of [1,3,5,7]){
    const x=p.getX(i),y=p.getY(i)
    if(x===0&&y===1)head=4*i
    if(x===0&&y===-1)tail=4*i
    if(x===1&&y===0)width=4*i
  }
  return head&&tail&&width?{head,tail,width}:null
}

export function stretchHeads(source){
  // The two original corners keep their exact values. The new midpoint
  // represents the head of the streak, before its trailing extension.
  return source.replace(streak(),expr=>'(position.y==0.?0.:('+expr+'))')
}

export function lightMaterial(material,mode){
  if(!mode)return material
  const wrapper=Object.create(material)
  if(mode==='streak')wrapper.vertexShader=stretchHeads(material.vertexShader)
  // A point invocation has no finite screen derivative. Keep the denominator
  // positive in an edge-width expression used by the source fragment shader.
  const fragment=mode==='streak'?material.fragmentShader.replace(
    /max\(\s*length\(dFdx\((\w+(?:\.\w+)?)\)\)\s*,\s*length\(dFdy\(\1\)\)\s*\)/g,
    expr=>'max(1e-4,'+expr+')'):material.fragmentShader
  const main=/\bvoid\s+main\s*\(\s*(?:void\s*)?\)/
  if(!main.test(fragment))return material
  const condition=mode==='max'?'energy>0.':'light.a==0. && energy>0.'
  wrapper.fragmentShader=fragment.replace(main,'void rbSource()')+
    '\nvoid main(){\n'+
    '  rbSource();\n'+
    '  vec4 light=gl_FragColor;\n'+
    '  float energy=max(light.r,max(light.g,light.b));\n'+
    '  if('+condition+'){\n'+
    '    float opacity=min(1.,sqrt(energy));\n'+
    '    gl_FragColor=vec4(max(vec3(0.),light.rgb)/opacity,opacity);\n'+
    '  }\n'+
    '}\n'
  return wrapper
}

export function sampleInterior(g){
  // The exterior of a max-composited decal is empty. Keep the centre
  // and sample each of the four adjacent quadrants inside its bounds.
  const uv=g.attributes.uv
  if(!uv||uv.count!==9)return
  for(let i=0;i<9;i++){
    const u=uv.getX(i),v=uv.getY(i)
    if(u<0||u>1||v<0||v>1)return
  }
  for(let i=0;i<9;i++)uv.setXY(i,.2+.6*uv.getX(i),.2+.6*uv.getY(i))
}
