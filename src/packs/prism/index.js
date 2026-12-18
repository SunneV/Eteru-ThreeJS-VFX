import * as T from 'three'
import {prismScore} from './score.js'
import {frontier,forceContacts} from '../frontier/index.js'

// A score is a list of gesture codes followed by their start time as a
// percentage. Add a row, or add a new gesture to the lexicon and player.
export function prismCatalog(){
  const pigments={
    f:['Fire','4a0759 ff3375 fff089'],
    a:['Fire','2f1369 ff6b23 59ffed'],
    s:['Light','661490 ffdf22 fff5f0'],
    p:['Arcane','29155f d326ff 48ffff'],
    b:['Lightning','521590 33f3ff ffd742'],
    i:['Ice','25156c 39baff abfff5'],
    c:['Ice','082971 1df8d3 ff8bfc'],
    w:['Water','150b67 5566ff 3dffdb'],
    m:['Metal','50134b ff2c99 a2fffa'],
    k:['Cosmos','231057 9265ff fff071']
  }
  const phrases={
    A:'Triangle flare', B:'Fuse', C:'Flame crown',
    D:'Pyramid', E:'Jet blast', F:'Wings', G:'Upthrust',
    H:'Ice grid', I:'Tall needle', J:'Rightward surge',
    K:'Blade spin', L:'Left cascade', M:'Sheet fracture',
    N:'Fire band', O:'Collapse', P:'Peaks', Q:'Backdraft',
    R:'Launch rack', S:'Falling tips', T:'Twin wedges',
    U:'Frost chips', V:'Split', W:'Fan', X:'Shear',
    Y:'Beam split', Z:'Short circuit',
    a:'Auger', b:'Diamond', c:'Heat swirl',
    d:'Glass rain', e:'Surge', f:'Horizon',
    g:'Core rupture', h:'Cube', i:'Pillars',
    j:'Ricochet', k:'Phase shift', l:'Iris',
    m:'Reverse cut', n:'Paired trails', o:'Cone',
    p:'Side blast', q:'Quench', r:'Edge ignition',
    s:'Focal point', t:'Stairs', u:'Shattered mirror',
    v:'Downstroke', w:'Droplet jet', x:'Rift',
    y:'Skyburst', z:'Pressure wave'
  }
  const rows=`f32|Ignition Crown|B3 D13 C23 I30 y50 d59
a36|Solar Turbine|A4 K15 l25 E37 g52
p29|Great Moth|b5 F12 n27 X42 u57
f27|Tunnel Flash|x4 G11 o26 a33 y59
s30|Noon Edge|s3 Y19 v32 M48 z53
m25|Razor Mill|r4 K10 J29 p43 e57
b24|Spark Knot|Z4 n11 T21 e33 g52
a33|Split Thruster|B4 R10 N19 V33 F44 y58
p32|Plasma Flower|A5 l10 W22 C32 g49
k35|Stellar Fall|y5 S8 d21 O36 G52 z57
i33|Thermal Cage|M3 H11 h23 Q37 u51
c30|Cold Wedge|U4 t11 T23 v40 q52
w31|Block Storm|w4 h10 R25 i38 U57
i35|Mirror Bastion|r3 P8 H19 J35 u51 d58
c38|Ice Run|x5 t8 j24 I32 y54 U59
i32|Snow Prism|d3 D12 b19 s34 q51
w26|Tidal Wall|L4 w11 H23 O32 z48
b30|Live Frost|H3 U14 Z24 e37 X53
c34|Frozen Bloom|M4 I8 W18 F29 d46 q58
i33|Crystal Collapse|i3 b11 h19 v36 M49 U56
m28|Crimson Drift|J5 p17 j30 V43 r54
a30|Heat Ram|N4 T14 J25 z41 M53
f30|Triple Spur|R4 J12 L25 g38 Q52
m26|Return Knife|X4 m15 j32 K44 e57
b30|Neon Zigzag|B3 j11 Z19 r31 Y42 y59
p35|Wall Ride|H6 t11 k20 m34 x48 E55
f27|Hinge Turn|A4 m9 K23 V41 g56
s28|Comet Tail|y5 L7 Q16 c29 E46
a34|Raging Arc|n5 j16 G32 a38 F49
p31|Swallow Turn|F4 V9 m20 n33 s48 g63
k38|Sky Beacon|D3 o13 I25 y43 l50 d59
s34|Storm Lens|l3 s14 Z21 e33 E49
p35|Orbital Glass|u4 b11 K19 k32 d46 O56
b32|Pulsar|e5 l13 o25 Y37 E50
k37|Antistar|S4 c14 O25 b36 X45 g59
p33|Dimensional Sill|r4 h13 k25 F41 p54
s36|Dawn Ring|f4 l12 s24 I38 y56
k40|Zenith Gate|i3 V9 D18 a34 k44 y58
m32|Satellite Crash|h6 u15 S24 v36 x52 z60
b30|Core Fission|b3 Z10 T18 Y32 g45 F55
w31|Jet Cooler|N4 w13 c25 q38 U53
c36|Pressure Test|M4 h9 s21 w37 u49 z57
a35|Hot Valve|K3 N13 Z23 c35 G46 Q55
i32|Cold Nebula|U5 n9 k22 O38 d51
w34|Arc Extinguisher|C3 G11 w18 J31 q48 M58
c28|Glacial Tube|t4 H8 a21 L32 U53
w35|Cooling Well|x4 o14 S23 w36 c49 q58
i30|Twin Dam|P5 i10 f23 T36 H49
b31|Capacitor|h5 e14 n19 Z31 I42 z58
c36|Water Grind|w4 K13 b22 m35 V48 d58
f34|Ember Stack|G4 i12 c21 C34 E47 y59
a31|Furnace Keel|r4 T11 o24 v33 Q49
f38|Cathedral of Fire|P3 i9 D20 W32 I43 d58
m32|Grid Breaker|H3 J12 m19 X29 u42 p54
a33|Underground Forge|M4 N9 r18 G32 W45 C56
f28|Red Spotlight|s4 o11 A24 E34 C51
m35|Vertical Rotor|B5 a10 I18 K24 F38 y52
f31|Ember Staircase|r4 t10 J23 L36 Q48
s34|Crown Hammer|C3 b14 v26 z42 R52
a33|Kiln Breach|D5 Q13 O23 x39 G47 p57
b32|Cross Salvo|R4 n11 X27 Z39 g54
p29|Triangle Cipher|A4 r13 K20 l36 Y48
m30|Ammo Belt|f4 R9 p21 J29 j43 e58
s30|Spike Cascade|W3 S16 v28 i37 M53
b32|Electromagnet|i3 Z11 O25 E38 z53
m36|Turret Nest|t3 h12 R20 K31 Y43 d59
p28|Vacuum Lance|o4 a12 T26 p39 g53
k33|Satellite Rain|l3 y12 S16 h28 d40 z55
s30|Crescent Volley|n4 W10 L23 j36 V51
b36|High Voltage|P4 Z10 Y23 e38 I47 y61
p40|Light Dispersion|f4 s10 D19 b28 Y39 F54
k34|Mirror Maze|h3 i10 k18 j30 u47 d56
m32|Folded Horizon|f4 m11 t23 v38 M52
s36|Solar Mosaic|b3 D10 A22 l28 W40 s52
p33|Meridians|n4 k13 o21 a35 g49
b28|Flux Diamond|b5 H10 e25 V36 X52
k35|Folding Star|K4 W14 O23 T35 b43 y57
s30|Oblique Cut|t3 r12 X21 v32 J46
i33|Fine Faceting|H4 l11 m24 b35 u50 U59
m34|Seam Blade|N3 f14 T22 V37 x51 Q59
w34|Cloudburst Wheel|L4 d12 K18 w33 M48 q57
c30|Under the Ice|H4 M10 c16 o29 G44 U57
i36|Eastern Glacier|P3 J12 i22 t33 S44 v53
w34|Neon Falls|f3 n12 d20 L32 w47 z55
b29|Grid Jump|H4 j10 G22 k34 E49
c38|Ice Curtain|y3 d6 P13 H22 u39 w49 q61
i32|Glass Corkscrew|b5 a14 U23 I32 Z45 u54
f34|Chamber Rupture|h4 C13 x24 s35 g51 Q59
m33|Thermal Plating|N3 A9 H17 p32 e45 T54
a36|Scorched Mirror|f5 Q12 u23 O31 D41 C54
k40|Orbit End|k3 c10 S20 O30 G42 Y54
p37|Light Volcano|x4 P11 g23 a30 W45 d58
m34|Steel Wing Snap|F4 X14 T23 r35 K43 p57
b39|Spectrum Accelerator|A5 K13 n21 e31 E45 z61
a36|Reverse Engine|R3 Q13 V22 N35 J47 M56
f40|Wildfire|B4 N11 x19 C27 F39 G47 y61
c40|Permafrost|w3 q12 P22 b30 V41 I50 d62
s39|Golden Hour|f4 l10 Y22 W30 C44 s55
p40|First Refraction|A3 b11 k19 T28 Z37 Y48 g61
f43|Final Spark|B4 r11 D17 O28 G40 F47 y61`
  return rows.split('\n').map((row,variant)=>{
    const [spec,short,script]=row.split('|')
    const [element,colors]=pigments[spec[0]]
    const describe=script.split(' ').map(key=>phrases[key[0]]).join(' · ')
    return {id:3701+variant,cat:'neon-geometry',kind:'prism',short,name:describe,variant,script,
      duration:Number(spec.slice(1))/10,loop:false,size:1,energy:1,mods:[],element,inspiration:'Neon Geometry',
      scaleTag:Number(spec.slice(1))>=34?'epic':'medium',colors:colors.split(' ').map(c=>'#'+c)}
  })
}

// The common renderer owns the animation clock. Collect matching faces at
// each scored gesture without touching its random stream or launch times.
// One depth-writing batch contains the folded plates, optics and lamp housings.
export function prism(group,r){
  const lod=r.lod??0,fine=lod<2&&r.quality!=='eco'
  const {sin,cos,PI,max,min,hypot}=Math,tau=PI*2
  const positions=[],bary=[],stage=[],pivots=[]
  const tri=(p,q,z,pivot,start,life,role,shade)=>{
    for(const v of [p,q,z]){
      positions.push(...v)
      pivots.push(...pivot)
      stage.push(start,life,role,shade)
    }
    bary.push(1,0,0,0,1,0,0,0,1)
  }
  const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  const unit=a=>a.map(x=>x/max(1e-6,hypot(...a)))
  const frame=(p,q)=>{
    const axis=unit(add(q,p,-1))
    const across=unit(cross(axis,Math.abs(axis[2])<.9?[0,0,1]:[0,1,0]))
    return [across,cross(across,axis)]
  }
  // Facets are lifted off the medial axis on both sides. A cutaway at
  // the shoulder leaves a thin gap for the emissive core of the parent.
  function foil(t,p,q,w,life,role=0){
    const d=add(q,p,-1),[u,v]=frame(p,q)
    const at=(k,x,z)=>add(add(add(p,d,k),u,x*w),v,z*w)
    const base=at(.017,0,.33),ridge=at(.39,0,.97),end=at(1.11,0,0)
    for(const s of [-1,1]){
      const root=at(.072,.72*s,.43),lip=at(.21,1.19*s,.21),tip=at(.73,.58*s,.18)
      const inner=at(.48,.22*s,.91)
      const face=(a,b,c,shade)=>tri(a,b,c,p,t,life,role,shade)
      face(base,root,ridge,s>0?.16:.37)
      face(root,lip,ridge,s>0?.61:.24)
      face(lip,ridge,inner,.22)
      face(lip,inner,tip,s>0?.43:.87)
      face(inner,tip,end,s>0?.77:.32)
      face(ridge,inner,end,.91)
      if(!fine)continue
      const outer=at(.42,1.08*s,.01),tail=at(.84,.72*s,.11)
      face(outer,tail,at(.59,.78*s,.35),s>0?.78:.49)
      face(lip,outer,at(.23,1.48*s,-.32),.39)
      face(outer,at(.23,1.48*s,-.32),tail,.17)
      const back=at(.36,0,-.96)
      face(root,back,lip,.32);face(lip,back,tip,.51);face(tip,back,end,.66)
    }
  }
  // Faceted light source with a recessed centre and discontinuous bezel.
  function node(t,p,w,life=23){
    const n=fine?8:6
    const at=(i,k,z)=>add(p,[cos(i*tau/n)*k,sin(i*tau/n)*k,z],w)
    for(let i=0;i<n;i++){
      const face=(a,b,c,tone)=>tri(a,b,c,p,t,life,1,tone)
      const x=at(i,.76,.07),y=at(i+1,.76,.07),k=at(i+.5,1.1,.23)
      face(x,y,k,i%2?.28:.66)
      face(at(i,.61,.27),at(i+1,.61,.27),at(0,0,.83),i%2?.87:.42)
      face(x,y,at(0,0,-.76),i%2?.27:.62)
      if(fine){
        const edge=at(i+.5,i%2?1.31:1.55,-.16)
        face(x,k,edge,.17);face(y,k,edge,.72)
      }
    }
  }
  // Chevrons unfold along the path at the exact local ribbon arrival time.
  function track(t,p,q,w=.12,dt=13){
    const d=add(q,p,-1),len=hypot(...d)
    if(len<.65)return
    const [u,v]=frame(p,q)
    const width=min(.46,max(.16,w*1.67))
    const n=max(1,Math.floor(len/(fine?.63:1.23)))
    const at=(f,x,z)=>add(add(add(p,d,f),u,x*width),v,z*width)
    for(let i=0;i<n;i++){
      const f=(i+.45)/n,o=at(f,0,0),dir=i%2?1:-1,start=t+dt*f
      for(const s of [-1,1]){
        const a=at(f-.27/n,.84*s,-.21),b=at(f+.35/n,.77*s,.03)
        const c=at(f-.04/n,1.43*s,.46*dir),k=at(f-.27/n,1.47*s,.06)
        tri(a,b,c,o,start,23,2,dir*s>0?.31:.78)
        tri(a,k,c,o,start,23,2,.19)
        if(fine)tri(k,c,at(f+.27/n,1.49*s,.13),o,start,23,2,.57)
      }
    }
  }
  const first=group.children.length
  const update=frontier(group,r,(idx,tools)=>{
    const script=r.script||prismCatalog()[idx].script
    const api={...tools}
    const collect=(name,action)=>{api[name]=(...args)=>{action(...args);return tools[name](...args)}}
    collect('rock',(t,p,v,w=.43,life=49)=>foil(t,p,add(p,v),w,life))
    collect('line',(t,p,q,w=.12,dt=13)=>{
      track(t,p,q,w,dt)
      if(dt<=8)node(t+dt,q,Math.min(.46,.19+w),20)
    })
    collect('zap',(t,p,q,m=1)=>{
      const [u,v]=frame(p,q),d=add(q,p,-1)
      const count=fine?7:4
      for(let j=0;j<count;j++){
        const f=j/count,s=j%2?1:-1
        const base=add(p,d,f),end=add(p,d,f+.94/count)
        foil(t+10*f,add(base,u,.21*s*m),add(add(end,u,-.21*s*m),v,.3*m),.104*m,21,2)
      }
      node(t+10,q,.31*m)
    })
    collect('path',(t,dt,w,fn)=>{
      const n=fine?10:5
      for(let i=0;i<n;i++){
        const f=i/n,p=fn(f),q=fn(f+.85/n)
        foil(t+dt*f,p,q,w*.69,21,2)
      }
    })
    collect('hit',(t,p=tools.G,m=1)=>{
      const count=fine?9:5
      for(let i=0;i<count;i++){
        const a=i*tau/count
        const base=tools.face(p,a,.29*m,.04)
        const end=tools.face(p,a+.18,(i%2?1.06:1.44)*m,.59*sin(a*3.))
        foil(t,base,end,.122*m,19,3)
      }
    })
    collect('spiral',(t,p,q,r1,r2,turns=1.7,dt=30,w=.11,kind=0,start=0)=>{
      const N=fine?18:8
      const at=f=>tools.ring(tools.mix(p,q,f),start+tau*turns*f,r1+(r2-r1)*f)
      for(let i=0;i<N;i+=2)foil(t+i/N*dt,at(i/N),at((i+1)/N),w*.93,24,2)
    })
    collect('wall',(t,o,R,n,angle)=>{
      for(let j=0;j<n;j++)node(t+j,tools.face(o,tau*j/n+angle,R,-.21),.34)
    })
    // Neon Zigzag's rectangular ignition track feeds a pair of angular
    // prisms. The bevels converge at the corresponding ricochet lamps.
    if(idx===24){
      const U=[-2.86,4.35,-.3],V=[2.86,4.35,-.3]
      const route=[tools.A,tools.H,tools.B,tools.L,V]
      for(let j=0;j<4;j++){
        const p=route[j],q=route[j+1]
        const [u,v]=frame(p,q),a=tools.mix(p,q,.32),b=tools.mix(p,q,.68)
        foil(11+j*6,add(p,v,.24),add(a,u,.43),.23,26)
        foil(13+j*6,add(a,u,.43),add(b,u,-.34),.16,26)
        foil(15+j*6,add(b,u,-.34),add(q,v,.24),.21,26)
      }
      node(31,U,.51,25);node(36,V,.51,25)
      node(42,tools.C,.62,21)
      // A folded light pipe follows the upward pulse. Successive sections
      // catch its light over the same nine ticks as the source beam.
      const bend=[tools.G,[-.98,.61,.59],[.83,1.08,.32],[-.65,1.58,.44],tools.C]
      for(let j=0;j<4;j++){
        const a=bend[j],b=bend[j+1]
        foil(42+2.25*j,a,b,.23,26,2)
        node(42+2.25*j,a,.18,21)
      }
      for(let j=-2;j<=2;j++){
        const end=tools.plus(tools.H,1.42*j,0)
        foil(51,tools.C,end,.18,24,2)
        node(63,end,.25,17)
      }
    }
    prismScore(script,api)
  })
  if(!positions.length)return update
  const geometry=new T.BufferGeometry()
  for(const [name,data,size] of [['position',positions,3],['bary',bary,3],['pivot',pivots,3],['clockFace',stage,4]])
    geometry.setAttribute(name,new T.Float32BufferAttribute(data,size))
  const uniforms=group.children[first].material.uniforms
  const material=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true,
    vertexShader:`
      attribute vec3 pivot,bary;
      attribute vec4 clockFace;
      uniform float phase,time;
      uniform vec2 gust;
      varying vec3 uvw,local;
      varying vec4 info;
      void main(){
        float f=clamp((phase-clockFace.x)/clockFace.y,0.,1.);
        float role=clockFace.z;
        float start=role<.5?.29:role>2.5?.24:.13;
        float reveal=smoothstep(0.,start,f)*(1.-smoothstep(.71,1.,f));
        vec3 p=pivot+(position-pivot)*reveal;
        if(role>2.5){
          p+=normalize(position-pivot+vec3(.001))*f*f*.85;
          p.xz+=gust*.021*f*f;
        }
        uvw=bary;local=p;
        info=vec4(clockFace.w,role,f,reveal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        if(reveal<.001)gl_Position=vec4(3.,3.,1.,1.);
      }
    `,
    fragmentShader:`
      uniform vec3 dusk,accent,tip;
      uniform float time,phase,mode;
      varying vec3 uvw,local;
      varying vec4 info;
      void main(){
        vec3 d=uvw/max(fwidth(uvw),vec3(.00001));
        float distanceEdge=min(d.x,min(d.y,d.z));
        float edge=1.-smoothstep(.14,1.03,distanceEdge);
        vec3 normal=normalize(cross(dFdx(local),dFdy(local))+vec3(1e-7));
        float light=dot(normal,normalize(vec3(-.32,.68,.69)))*.5+.5;
        float tone=.69*info.x+.31*light;
        float cell=floor(tone*5.)*.25;
        vec3 enamel=mix(dusk,accent,.086+.76*cell);
        vec3 facets=mix(enamel,tip,.84*smoothstep(.57,.85,tone));
        float lead=pow(max(0.,1.-info.z),3.);
        float flash=exp(-abs(uvw.z+.37*uvw.x+info.z*2.-1.03)*27.);
        float stripe=step(.51,info.x)*smoothstep(.53,.87,uvw.z);
        vec3 col=facets*(.63+.51*cell)+tip*(.58*flash+.43*stripe+.36*lead);
        vec3 rim=mix(dusk*.57,tip*1.32,smoothstep(.47,.67,info.x));
        col=mix(col,rim,edge*.84);
        ${fine?`
        float notch=abs(uvw.z+.25*uvw.y-.58);
        float foil=1.-smoothstep(.004,.023+fwidth(notch),notch);
        col+=tip*foil*.32*step(.49,info.x);
        `:''}
        if(mode==0.)col=mix(col,vec3(dot(col,vec3(.27,.62,.11))),.21)*.79;
        if(mode==3.)col=mix(floor(col*4.+.39)*.25,dusk*.21,step(.66,edge));
        float fade=smoothstep(.0,.16,info.w)*(1.-smoothstep(86.,100.,phase));
        if(fade<.005)discard;
        gl_FragColor=vec4(col,fade*(info.y>1.5?.85:.96));
        #include <colorspace_fragment>
      }
    `
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false;mesh.renderOrder=4;mesh.name='Prism · folded optics'
  group.add(mesh)
  return update
}
export {forceContacts}
