import {Float32BufferAttribute,InstancedBufferGeometry} from 'three'
import {wingSurface} from './ribs.js'

// Bake both lobes together so their spot patterns can select different
// vertices. The two sides retain their independent routes and folding.
function membrane(source,count){
  const n=Math.round(54/count),stops=[0,.063]
  for(let i=1;i<n-2;i++)stops.push(.063+.874*i/(n-2))
  stops.push(.937)
  const cols=stops.length*count+1,rows=91
  const uv=[],indices=[],seat=[]
  for(let k=0;k<2;k++)for(let x=0;x<cols;x++){
    for(let y=0;y<rows;y++){
      const s=1-(1-y/(rows-1))**1.08,a=.37*Math.sin(3.14159*s),b=a+.05*Math.sin(11*s)
      const phase=i=>i===0?0:i===count?1:(i-b)/(count-2*a)
      const i=Math.floor(x/stops.length),j=uv.length/2
      uv.push(s,i===count?1:phase(i)+(phase(i+1)-phase(i))*stops[x%stops.length])
      seat.push(k,0,0,0)
      if(x&&y)indices.push(j-rows-1,j-rows,j-1,j-1,j-rows,j)
    }
  }
  const geometry=new InstancedBufferGeometry()
  geometry.setAttribute('trait',source.attributes.trait)
  geometry.setAttribute('seat',new Float32BufferAttribute(seat,4))
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geometry.setAttribute('position',new Float32BufferAttribute(new Float32Array(3*uv.length/2),3))
  geometry.setIndex(indices)
  geometry.instanceCount=2
  return {geometry,instances:2,surface:wingSurface(rows,cols)}
}

// Keep the original route, elastic wing, patterns and shedding. A GL point
// has no screen derivatives. Light the two surfaces from the actual
// deformed normal, without converting an arbitrary eye position to colour.
export function wings(source,shader){
  const vs=shader.vertexShader,fs=shader.fragmentShader,count=shader.uniforms.uCount.value
  const p=vs.lastIndexOf('vEye=eyePoint();')
  const a=fs.indexOf('vec3 n=leant(h.pos'),b=fs.indexOf('Wing w=Wing(',a),end=fs.indexOf('void '+(fs.includes('void renderEffect()')?'renderEffect':'main')+'()',b)
  if(!Number.isInteger(count)||count<4||count>15||p<0||a<0||b<a||end<b||
    !vs.includes('return wingAt(q,seat.x,seat.y,uT);')||!fs.includes('vec4 pigment(Wing w)'))return null
  const vertex=vs.slice(0,p)
    .replace('seat.y,uT','gl_InstanceID==0?-1.:1.,uT')
    .replace('vSeat=seat;','vSeat=vec4(seat.x,gl_InstanceID==0?-1.:1.,0.,0.);')
    .replace(/vec3 eyePoint\(\)\{[^}]*\}/,'')+`
      gl_Position=modelMatrix*vec4(p,1.);
    }`
  const fragment=fs.slice(0,a)+`
    float facing=abs(dot(h.normal,KEY));
    float light=.45+.47*facing,rim=.035*(1.-facing),behind=.09*facing;
    float glint=.09*pow(facing,14.)*tile.y;
    `+fs.slice(b,end)
      .replace('step(0.,h.side*side)','0.')
      .replace('float ribs=ink(edge+.040,.010)','float ribs=ink(edge+.066,.018)')
      .replace('return vec4(c,alpha);',`
        c+=mix(gild,chalk,.19)*(.020*ribs+.20*hair)*coat;
        return vec4(c,alpha);`)+`
    void main(){
      gl_FragColor=paint(Hit(vPos,vRest,vNormal,vec3(0.),vUv,vSeat,vTrait,vPart,vSeat.y,0.));
      ${shader.uniforms.uPlayEnvelope?'gl_FragColor.a*=uPlayEnvelope;':''}
    }`
  return {...membrane(source,count),vertex,fragment,importance:shader.transparent?5.65:1.65}
}
