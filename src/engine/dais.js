import * as T from 'three'

const palette={
  base:0x514041,rim:0x63564b,side:0x514738,
  outer:[0xc9a580,0xd7b88c,0xcfac87,0xe4c99c,0xd4b992,0xbca482],
  inside:[0x907871,0x8e7c75,0x93827a,0x99827b,0x877471,0x8c7977],
  cut:0x604739,bronze:0x805939,highlight:0xf9ce6b,ochre:0xc38b41,
  gold:0xe99d3e,ivory:0xffe6a3,centre:0x826961,recess:0x865322,inlay:0xe1aa56
}

// Merge the carved stone, bronze inlay and individual sigils into a single draw.
export function makeDais() {
  const root=new T.Group()
  const swatches=new Map()
  for(const hex of Object.values(palette).flat())swatches.set(hex,new T.Color(hex))
  // Fifteen continuous bands and twenty-four decorated sectors. Each
  // triangle carries three XYZ positions and three linear colours.
  const triangles=15*96*2+24*46+8*4
  const p=new Float32Array(triangles*9),c=new Float32Array(p.length)
  let cursor=0
  const tau=Math.PI*2,tint=new T.Color()
  function pt(r,a,y){return [Math.sin(a)*r,y,Math.cos(a)*r]}
  function face(A,B,C,color,percent=1){
    const col=tint.copy(swatches.get(color)).multiplyScalar(percent)
    p.set(A,cursor);p.set(B,cursor+3);p.set(C,cursor+6)
    for(let j=0;j<3;j++){
      c[cursor++]=col.r
      c[cursor++]=col.g
      c[cursor++]=col.b
    }
  }
  function quad(first,second,third,fourth,color,shade){
    face(first,second,third,color,shade)
    face(first,third,fourth,color,shade)
  }
  function arc(start,end,steps,{inner,outer,base,height,color,shade=1}){
    let inside=pt(inner,start,base),outside=pt(outer,start,height)
    for(let i=0;i<steps;i++){
      const angle=start+(end-start)*(i+1)/steps
      const nextInner=pt(inner,angle,base),nextOuter=pt(outer,angle,height)
      quad(inside,outside,nextOuter,nextInner,color,shade)
      inside=nextInner
      outside=nextOuter
    }
  }
  function band(r0,r1,h0,h1,col){arc(0,tau,96,{inner:r0,outer:r1,base:h0,height:h1,color:col})}
  band(.0,2.445,-.084,-.084,palette.base)
  band(2.445,2.445,-.085,-.37,palette.rim)
  band(2.445,2.5,-.168,-.2,palette.side)
  band(2.5,2.5,-.2,-.38,palette.side)
  const {outer,inside}=palette
  for(let i=0;i<24;i++){
    let a=tau*(i-.5)/24+.006,b=tau*(i+.5)/24-.006
    const k=outer[(i*29+Math.floor(i/4))%6]
    arc(a,b,4,{inner:2.43,outer:2.43,base:-.025,height:-.18,color:k,shade:.62})
    arc(a,b,4,{inner:2.38,outer:2.43,base:.004,height:-.025,color:k,shade:1.08})
    arc(a,b,4,{inner:1.953,outer:2.38,base:.004,height:.004,color:k})
    arc(a,b,4,{inner:1.93,outer:1.953,base:-.028,height:.004,color:k,shade:.82})
    for(const side of [a,b])quad(pt(1.95,side,-.07),pt(2.42,side,-.07),pt(2.42,side,.004),pt(1.95,side,.004),k,.54)
    a-=.001;b+=.001
    arc(a,b,4,{inner:.79,outer:1.84,base:-.014,height:-.014,color:inside[(i*7+Math.floor(i/3))%6]})
    const m=i*tau/24, lng=i%3===0?.178:.102,wide=i%3===0?.052:.026
    const x=pt(2.162-lng,m,.008),y=pt(2.162+lng,m,.008),l=pt(2.162,m-wide,.008),r=pt(2.162,m+wide,.008)
    face(x,l,y,palette.cut);face(x,y,r,palette.bronze)
    if(i%3===0){
      const hi=pt(2.16,m,.016),lo=pt(2.16,m,.011)
      for(const d of [-1,1]){
        const end=pt(2.16,m+d*.035,.011)
        face(hi,end,pt(2.16+.124,m,.012),d===1?palette.highlight:palette.ochre)
        face(lo,end,pt(2.16-.124,m,.012),d===1?palette.gold:palette.ivory)
      }
    }
  }
  band(0,.747,-.015,-.015,palette.centre)
  for(const [a,b] of [[.754,.78],[1.84,1.926],[1.7,1.72],[2.013,2.029],[2.32,2.338]]){
    const h=a>2?.008:-.006
    band(a,b,h,h,palette.recess)
    band(a+.006,b-.004,h+.003,h+.003,palette.inlay)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(p,3))
  geo.setAttribute('color',new T.BufferAttribute(c,3))
  geo.computeVertexNormals()
  const stone=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.88}))
  stone.receiveShadow=true;stone.castShadow=true;root.add(stone)
  // Contact gradient at the grass line.
  const sh=new T.Mesh(new T.PlaneGeometry(6.1,6.1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 coord;void main(){float a=1.-smoothstep(.38,.47,length(coord-.5));gl_FragColor=vec4(.15,.13,.025,.5*a);}`
  }))
  sh.rotation.x=-Math.PI*.5;sh.position.y=-.095;root.add(sh)
  return root
}
