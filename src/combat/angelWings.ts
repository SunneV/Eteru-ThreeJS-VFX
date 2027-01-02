import type {RenderNode} from '../core/renderNode.js'
import * as T from 'three'
import {fxMaterial} from '../core/material.js'
import {smooth,sat,flightPhase} from './plan.js'
import {wingSkeleton} from './wingSkeleton.js'

// The vane rolls toward the trailing edge. A shallow ridge carries the
// central rachis, while asymmetric shoulders tuck beneath the next vane.
function vane(compact){
  const n=compact?10:17,xyz=[],uv=[],indices=[]
  const cross=[-1,-.51,0,.47,1]
  for(let i=0;i<=n;i++){
    const u=i/n,wide=Math.pow(Math.sin(Math.PI*Math.pow(u,.82)),.68)*(.93+.19*u)
    for(const [j,v] of cross.entries()){
      const x=v*wide*(v<0?.85:1.04)+.35*u*u
      xyz.push(x,u,.06*u*u-.033*Math.abs(v)*wide-.056*u*v*wide)
      uv.push((v+1)*.5,u)
      if(i&&j){const k=xyz.length/3-1;indices.push(k-6,k-5,k,k-6,k,k-1)}
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
function plumage(colors){
  return fxMaterial({
    side:T.DoubleSide,depthWrite:true,transparent:false,
    uniforms:{uGold:{value:colors[1]},uIvory:{value:colors[3]},uFlash:{value:0},uT:{value:0},uBend:{value:0}},
    vertex:`
      uniform float uBend;
      varying vec2 vUv;
      varying vec3 vInfo;
      varying float vLight;
      void main(){
        vUv=uv;
        vInfo=instanceColor;
        float flex=uBend*(.35+.65*instanceColor.r)*(1.-.6*instanceColor.g);
        vec3 vane=position;
        vane.z+=flex*uv.y*uv.y;
        vec4 mv=modelViewMatrix*instanceMatrix*vec4(vane,1.);
        vec3 N=normalize(normalMatrix*mat3(instanceMatrix)*(normal-vec3(0.,2.*uv.y*flex*normal.z,0.)));
        vLight=abs(dot(N,normalize(vec3(.29,.72,1.))));
        gl_Position=projectionMatrix*mv;
      }`,
    fragment:`
      uniform vec3 uGold,uIvory;
      uniform float uFlash,uT;
      varying vec2 vUv;
      varying vec3 vInfo;
      varying float vLight;
      void main(){
        float y=vUv.y,x=abs(vUv.x*2.-1.);
        float arc=y-x*(.17+.04*y)-x*x*.026;
        float phase=arc*(25.+14.*vInfo.b);
        float barb=sin(phase*6.28318);
        float cut=fract(phase*.37+vInfo.b);
        float notch=smoothstep(.88,.96,cut)*(1.-smoothstep(.96,1.,cut));
        if(x>.985-.18*notch*smoothstep(.15,.55,y))discard;
        float groove=1.-smoothstep(.01,.055+.04*(1.-y),x);
        float light=.55+.28*vLight+.15*barb*(1.-smoothstep(.15,.75,fwidth(phase)));
        float base=smoothstep(.02,.74,y);
        vec3 warm=mix(vec3(.33,.145,.045),uGold,.42);
        vec3 pearl=mix(vec3(.75,.85,1.),uIvory,.6);
        vec3 tint=mix(warm,pearl,clamp(.12+.88*base+.18*vInfo.g,0.,1.));
        float shade=mix(.41,1.,smoothstep(.09,.89,y));
        vec3 c=tint*light*(.58+.51*vInfo.b+.13*vInfo.g)*shade;
        float trim=smoothstep(.84,.99,x)+smoothstep(.83,1.,y);
        c+=uGold*(.17+.24*vInfo.b)*trim+vec3(1.,.84,.53)*groove*.35;
        float pulse=exp(-19.*abs(y+.84*vInfo.r-fract(uT*.85)*2.1));
        c+=mix(uGold,uIvory,.65)*(uFlash*(.14+.68*base)+pulse*.27);
        #ifdef BURNING_VANES
          float flicker=.41+.25*sin(27.*y-uT*12.+vInfo.b*30.)+.18*sin(67.*y+vInfo.r*12.-uT*3.);
          vec3 coal=mix(vec3(.027,.001,.005),uGold*.21,base*light);
          c=coal+vec3(1.,.129,.006)*(groove+.32*trim+.46*barb*base*base)*(.56+.72*flicker);
          c+=mix(uGold,uIvory,base)*(.43+1.24*flicker)*(pow(y,4.)+trim*.68+pulse*.41+uFlash*.42);
        #endif
        gl_FragColor=vec4(c,1.);
      }`
  })
}
const clampPhase=(t,a,b)=>sat((t-a)/Math.max(.00001,b-a))
const arc=t=>Math.sin(Math.PI*t)
const stretch={quick:.78,normal:.93,heavy:1.09,ultimate:1.27}

// Rest anchors, attachment weights and vane dimensions are independent of
// the pose. Share them between the two wings and between takes of one LOD.
function featherLayout(compact){
  const feathers=[]
  const counts=compact?[15,13,10]:[21,21,17,14]
  const lengths=[1,.72,.44,.25],widths=[.158,.17,.159,.147]
  for(const [row,n] of counts.entries()){
    const reach=lengths[row],edge=row*.071
    const width=widths[row]*(compact?1.34:1),rank=row/(counts.length-1)
    for(let i=0;i<n;i++){
      const s=(i+row*.16)/(n-1+row*.32)
      const seed=(i*.618034+row*.297)%1
      const rootWeight=.13+.63*s
      const boneX=.14+1.53*s,boneY=.06+1.09*Math.sin(s*1.45)+.11*s
      const rootZ=-.12-.43*s-.055*row
      const tipX=.65+3.06*Math.sin(s*1.48)-.25*Math.pow(s,5)
      const tipY=-.55+1.39*s+.25*s*s+1.5*Math.pow(s,4)
      feathers.push({
        s,rank,seed,rootWeight,tipWeight:rootWeight+.24*reach*smooth(s),
        rootX:boneX,rootY:boneY+edge,rootZ,
        tipX:boneX+(tipX-boneX)*reach,
        tipY:boneY+(tipY-boneY)*reach+edge+(row?.035:0),
        tipZ:rootZ-(.13+.5*s)*reach-.095*seed,
        lag:.09*s+.03*rank,flex:1.12-rank*.43,width:width*(1-.23*s)
      })
    }
  }
  return feathers
}

const layouts=[]

// Callers of the positional API own the clock returned for each sample.
export function createAngelWings(group,colors,compact){
  const options:{wingSpan?:number,wingMotion?:string,wingPitch?:number}={}
  const rig=bindAngelWings(group,colors,compact,options)
  function update(t,beat,back,power,wingSpan=1,style='falcon',wingPitch=29){
    options.wingSpan=wingSpan
    options.wingMotion=style
    options.wingPitch=wingPitch
    return {...rig.update(t,beat,back,power)}
  }
  return {roots:rig.roots,update}
}

// The combat rig reads the live strike controls, including edits made while paused.
export function bindAngelWings(group,colors,compact,options){
  const geo=vane(compact),material=plumage(colors)
  const index=compact?1:0
  const feathers=layouts[index]??=featherLayout(compact)
  const tint=new T.Color()
  const roots=['left','right'].map((side,i)=>{
    const g=new T.Group()
    g.name='angel-wing-'+side
    const mesh=new T.InstancedMesh(geo,material,feathers.length)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.name='angel-flight-feathers-'+side
    mesh.frustumCulled=false
    mesh.scale.x=i?-1:1
    feathers.forEach(({s,rank,seed},j)=>mesh.setColorAt(j,tint.setRGB(s,rank,seed)))
    g.add(mesh);group.add(g)
    return g
  })
  const rigs=roots.map(root=>wingSkeleton(root.children[0],root.name.slice(11)))
  const a=new T.Vector3(),b=new T.Vector3(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3()
  const normal=new T.Vector3(),matrix=new T.Matrix4(),rotation=new T.Quaternion(),inverse=new T.Matrix4()
  const clock={open:0,rise:0,hang:0,dive:0,land:0,fold:0,burst:0,fade:0,incidence:0}
  let lastTime,lastScale,lastStyle

  // Both sides use the same local feather shape. The two bone chains
  // still deform each endpoint independently, including their phase lag.
  function placeFeathers(t,scale,beatDown){
    const {open,fade}=clock
    for(let i=0;i<feathers.length;i++){
      const f=feathers[i]
      const {s,seed,lag,rootWeight,tipWeight}=f
      const spread=smooth((open-lag)/.71)
      const appear=smooth((open-lag)/.38)*fade
      const wave=.07*Math.sin(7*t-s*3+seed*.5)*spread+.05*Math.sin(12*t-4*s)*beatDown
      const tipY=f.tipY+wave*f.flex,tipZ=f.tipZ+.14*beatDown
      const size=scale*appear,thick=Math.max(.0001,f.width*scale*appear)
      for(let k=0;k<2;k++){
        const rig=rigs[k]
        a.set(f.rootX,f.rootY,f.rootZ)
        b.set(f.tipX,tipY,tipZ)
        rig.skin(a,rootWeight).multiplyScalar(size)
        rig.skin(b,tipWeight).multiplyScalar(size)
        y.subVectors(b,a)
        const extent=y.length(),length=Math.max(.0002,extent)
        y.divideScalar(extent||1)
        rig.skin(normal.set(0,.12*seed,1),tipWeight,true)
        x.crossVectors(y,normal).normalize()
        z.crossVectors(x,y)
        matrix.makeBasis(x.multiplyScalar(thick),y.multiplyScalar(length),z.multiplyScalar(length*.75)).setPosition(a)
        ;(roots[k].children[0] as RenderNode).setMatrixAt(i,matrix)
      }
    }
    for(let k=0;k<2;k++)(roots[k].children[0] as RenderNode).instanceMatrix.needsUpdate=true
  }

  function update(t,beat,back,power){
    const {wingSpan=1,wingMotion:style='falcon',wingPitch=29}=options
    const flight=beat.angel
    const open=clampPhase(t,beat.start+(beat.ready-beat.start)*.62,flight.lift)
    const rise=clampPhase(t,flight.lift,flight.hover)
    const hang=clampPhase(t,flight.hover,beat.release)
    const dive=flightPhase(flight,t)
    const land=clampPhase(t,flight.contact,beat.end)
    const fold=smooth((hang-.91)*2.7+dive*3.35)*(1-smooth((dive-.77)/.23))
    const burst=arc(smooth(land/.32)),fade=1-smooth((land-.45)/.55)
    const pulse=arc(smooth((open-.27)/.7))*.36+arc(rise)*.19+burst*.42
    material.uniforms.uFlash.value=pulse
    material.uniforms.uT.value=t
    // getWorldQuaternion refreshes the world matrix, which the inverse also uses.
    group.getWorldQuaternion(rotation).invert().multiply(back.quaternion)
    inverse.copy(group.matrixWorld).invert()
    const incidence=wingPitch*Math.PI/180*smooth((open-.5)/.5)*(1-smooth(dive/.25))
    const beatDown=arc(smooth(rise/.57)),scale=stretch[power]*wingSpan
    // A changed parent still moves the wing roots at a fixed time. Skinning
    // depends only on the local pose, its scale and the chosen stroke.
    const reuse=t===lastTime&&scale===lastScale&&style===lastStyle&&
      clock.open===open&&clock.rise===rise&&clock.hang===hang&&
      clock.dive===dive&&clock.land===land&&clock.incidence===incidence
    clock.open=open;clock.rise=rise;clock.hang=hang
    clock.dive=dive;clock.land=land;clock.fold=fold
    clock.burst=burst;clock.fade=fade;clock.incidence=incidence
    const visible=open>.001&&fade>.001
    for(let k=0;k<2;k++){
      const root=roots[k]
      root.position.copy(k?back.right:back.left).applyMatrix4(inverse)
      root.quaternion.copy(rotation)
      root.visible=visible
      if(!visible||reuse)continue
      const bend=rigs[k].pose(clock,style,k)
      if(!k)material.uniforms.uBend.value=.32*bend+.11*burst
    }
    if(visible&&!reuse)placeFeathers(t,scale,beatDown)
    lastTime=t;lastScale=scale;lastStyle=style
    return clock
  }
  return {roots,update}
}
