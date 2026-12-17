import * as T from 'three'

// Merge the carved stone, bronze inlay and individual sigils into a single draw.
export function makeDais() {
  const root=new T.Group(),p=[],c=[]
  const tau=Math.PI*2
  function pt(r,a,y){return [Math.sin(a)*r,y,Math.cos(a)*r]}
  function face(A,B,C,color,percent=1){
    const col=new T.Color(color).multiplyScalar(percent)
    p.push(...A,...B,...C)
    for(let j=0;j<3;j++)c.push(col.r,col.g,col.b)
  }
  function quad(A,B,C,D,color,k){face(A,B,C,color,k);face(A,C,D,color,k)}
  function arc(start,end,steps,r0,r1,h0,h1,col,k=1){
    for(let i=0;i<steps;i++){
      const a=start+(end-start)*i/steps,b=start+(end-start)*(i+1)/steps
      quad(pt(r0,a,h0),pt(r1,a,h1),pt(r1,b,h1),pt(r0,b,h0),col,k)
    }
  }
  function band(r0,r1,h0,h1,col){arc(0,tau,96,r0,r1,h0,h1,col)}
  band(.0,2.445,-.084,-.084,0x514041)
  band(2.445,2.445,-.085,-.37,0x63564b)
  band(2.445,2.5,-.168,-.2,0x514738)
  band(2.5,2.5,-.2,-.38,0x514738)
  const outer=[0xc9a580,0xd7b88c,0xcfac87,0xe4c99c,0xd4b992,0xbca482]
  const inside=[0x907871,0x8e7c75,0x93827a,0x99827b,0x877471,0x8c7977]
  for(let i=0;i<24;i++){
    let a=tau*(i-.5)/24+.006,b=tau*(i+.5)/24-.006
    let k=outer[(i*29+Math.floor(i/4))%6]
    arc(a,b,4,2.43,2.43,-.025,-.18,k,.62)
    arc(a,b,4,2.38,2.43,.004,-.025,k,1.08)
    arc(a,b,4,1.953,2.38,.004,.004,k)
    arc(a,b,4,1.93,1.953,-.028,.004,k,.82)
    for(const side of [a,b])quad(pt(1.95,side,-.07),pt(2.42,side,-.07),pt(2.42,side,.004),pt(1.95,side,.004),k,.54)
    a-=.001;b+=.001
    arc(a,b,4,.79,1.84,-.014,-.014,inside[(i*7+Math.floor(i/3))%6])
    const m=i*tau/24, lng=i%3===0?.178:.102,wide=i%3===0?.052:.026
    const x=pt(2.162-lng,m,.008),y=pt(2.162+lng,m,.008),l=pt(2.162,m-wide,.008),r=pt(2.162,m+wide,.008)
    face(x,l,y,0x604739);face(x,y,r,0x805939)
    if(i%3===0){
      const hi=pt(2.16,m,.016),lo=pt(2.16,m,.011)
      for(let d of [-1,1]){
        const end=pt(2.16,m+d*.035,.011)
        face(hi,end,pt(2.16+.124,m,.012),d===1?0xf9ce6b:0xc38b41)
        face(lo,end,pt(2.16-.124,m,.012),d===1?0xe99d3e:0xffe6a3)
      }
    }
  }
  band(0,.747,-.015,-.015,0x826961)
  for(const [a,b] of [[.754,.78],[1.84,1.926],[1.7,1.72],[2.013,2.029],[2.32,2.338]]){
    const h=a>2?.008:-.006
    band(a,b,h,h,0x865322)
    band(a+.006,b-.004,h+.003,h+.003,0xe1aa56)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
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
