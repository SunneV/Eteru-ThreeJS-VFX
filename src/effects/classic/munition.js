import * as T from 'three'

// Lathed shaft, turned ferrules, a swept triangular bodkin and three
// independently twisted vanes. All surfaces share one indexed draw call.
export function fletchedArrow(draw,parent,recipe,detail){
  const pos=[],uv=[],indices=[]
  const {PI,cos,sin}=Math
  const bolt=!!recipe.crossbowBolt
  const n=detail?16:9
  const heavy=!!recipe.heavyShaft
  const gauge=heavy?1.31:recipe.slenderShaft?.66:1
  const shaft=bolt?.81:heavy?1.11:1
  function section(rows,sides,material,ellipse=1){
    const base=pos.length/3
    rows.forEach(([x,r,t],j)=>{
      for(let i=0;i<sides;i++){
        const angle=i*2*PI/sides
        const k=base+j*sides+i,next=base+j*sides+(i+1)%sides
        pos.push(x<-.06?x*shaft:x,r*gauge*cos(angle),r*gauge*ellipse*sin(angle))
        uv.push(material,t)
        if(j)indices.push(k-sides,next-sides,k,k,next-sides,next)
      }
    })
  }
  section([[-2.15,.011,.1],[-2.12,.059,.7],[-2.02,.049,.4],[-1.98,.039,.2],[-.07,.041,.3],[.011,.036,.6]],n,0)
  ;[-2.04,-1.47,-1.41,-.41,-.35,-.28,-.22].forEach((x,i)=>{
    const w=i===0?.077:.055
    section([[x-.021,w*.67,0],[x-.017,w,1],[x+.017,w,1],[x+.021,w*.67,0]],n,1)
  })
  // Outer blade and central reinforcing spine.
  section([[-.17,.04,0],[-.095,.072,.16],[-.038,.082,.56],[.397,.006,1]],n,2)
  section([[bolt?-.107:-.193,.012,.63],[-.144,.058,.69],[-.018,.179,.86],[.063,.161,.76],[.198,.113,.9],[.414,.003,1]],8,2,.37)
  for(let i=0;i<3;i++){
    const steps=detail?15:6
    const base=pos.length/3
    for(let j=0;j<=steps;j++){
      const v=j/steps,x=-2.103+.618*v,angle=i*PI*2/3-.54*v
      const crest=.36+.63*sin(v**.75*PI),tail=1-v**4
      const rib=.043+.079*crest*tail,edge=.043+.158*crest*tail
      const c=cos(angle),s=sin(angle)
      pos.push(x*shaft,.043*c,.043*s,x*shaft,rib*cos(angle+.17),rib*sin(angle+.17),x*shaft,edge*c,edge*s)
      uv.push(3,v,3.5,v,4,v)
      if(j){
        const k=base+j*3
        indices.push(k,k-2,k+1,k,k-3,k-2,k+1,k-1,k+2,k+1,k-2,k-1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const item=draw(geo,`
    vec3 n=normalize(vn);
    vec3 view=normalize(ve);
    n*=sign(dot(view,n));
    float face=sat(dot(n,normalize(vec3(-.29,.83,.57))));
    float rim=1.-sat(dot(n,view));
    vec3 reflection=reflect(-view,n);
    float ridge=pow(sat(1.-abs(reflection.y-.35)*.8),6.);
    float edge=pow(rim,2.);
    float grain=noise2d(vp.xy*vec2(12.,185.));
    float hot=pow(sat(1.-abs(vp.x-.1*sin(tm*8.))),14.);
    if(uv0.x<.5){
      col=mix(vec3(.015,.007,.004),c0,.44+.29*grain)*(.46+.41*face);
      col+=c2*(.11*ridge+.13*edge);
    }else if(uv0.x<2.5){
      float bright=.19+.36*face+ridge*.54+edge*.51+pow(uv0.y,7.);
      float line=ink(abs(vp.y)-.07+.17*vp.x,.009);
      col=mix(.14*c0,.66*c1,bright)+c2*(.23*hot+line*.51+.19*ridge+.55*edge);
    }else{
      float w=uv0.x-3.;
      float barbs=ink(fract(uv0.y*19.-w*2.9)-.5,.056);
      float stripe=ink(uv0.y-.32,.047);
      col=mix(c0*.47,c2,.48*stripe+.17*barbs+.34*w);
      col+=c2*(pow(w,8.)+.31*ridge);
      a=(1.-smoothstep(.88,1.,w))*(.78+.22*barbs);
    }
  `,{parent,order:5})
  item.material.depthWrite=true
  return item
}

// One contiguous atlas of bevelled profiles, including the guard, layered
// pommel, socket, fuller and handle. The renderer can instance this geometry
// for a whole shower without allocating a separate material per part.
export function forgedWeapon(draw,parent,recipe,detail,hammer=false){
  const vertices=[],uv=[],indices=[]
  const {PI,abs,sin,cos,sign}=Math
  const dagger=!!recipe.daggerBlade
  const polished=detail?16:10
  // Each cross section describes distance along the spine, height, depth,
  // optional perpendicular offset and any small height-dependent bow.
  function profile(rows,material,n=polished,power=1,across=false){
    const base=vertices.length/3
    rows.forEach(([s,width,rise,offset=0,bow=0],j)=>{
      for(let i=0;i<n;i++){
        const angle=(i+.5)*2*PI/n
        const norm=x=>sign(x)*abs(x)**power
        const x=s
        const y=offset+width*norm(cos(angle))+bow*sin(angle)**2
        const z=rise*norm(sin(angle))
        if(across)vertices.push(y,x,z)
        else vertices.push(x,y,z)
        uv.push(material,j/(rows.length-1))
        if(j){
          const k=base+j*n+i,l=base+j*n+(i+1)%n
          indices.push(k-n,l-n,k,k,l-n,l)
        }
      }
    })
  }
  profile([[-2.49,.004,.004],[-2.37,.142,.133],[-2.28,.116,.104],[-2.23,.071,.068],[-1.71,.078,.073],[-1.59,.099,.085]],0)
  const ferrule=(x,r,w)=>profile([
    [x-w,r*.71,r*.71],[x-w*.72,r,r],[x+w*.72,r,r],[x+w,r*.71,r*.71]
  ],1)
  ferrule(-2.39,.133,.022)
  ferrule(-2.24,.098,.039)
  ferrule(-1.86,.104,.047)
  for(let i=0;i<6;i++)ferrule(-2.19+i*.054,.084,.013)
  if(hammer){
    profile([[-1.71,.081,.081],[-.83,.112,.112],[-.57,.196,.181],[-.39,.08,.08]],0)
    for(let i=0;i<4;i++)ferrule(-1.68+.21*i,.116,.031)
    const head=(rows,material)=>profile(rows.map(([k,a,b])=>[k,a,b,-.31]),material,polished,.38,true)
    head([[-1.12,.31,.32],[-1.06,.39,.39],[-.86,.37,.37],[-.67,.31,.31],
      [-.44,.34,.34],[-.33,.39,.36],[.33,.39,.36],[.44,.34,.34],
      [.67,.31,.31],[.86,.37,.37],[1.06,.39,.39],[1.12,.31,.32]],4)
    for(const dir of [-1,1]){
      const strip=(y,r,material,w=.039)=>head([
        [dir*(y-w),r*.91,r*.91],[dir*(y-.63*w),r,r],
        [dir*(y+.63*w),r,r],[dir*(y+w),r*.91,r*.91]
      ],material)
      strip(.49,.389,1,.072)
      strip(.61,.359,1)
      strip(.79,.398,1,.072)
      strip(.98,.409,1,.037)
      head([[dir*1.04,.39,.39],[dir*1.08,.44,.44],[dir*1.16,.44,.44],[dir*1.21,.39,.39],[dir*1.213,.004,.004]],2)
    }
    profile([[-.78,.036,.038],[-.53,.29,.45],[-.32,.42,.49],[-.11,.29,.45],[.17,.036,.038]],1,polished,.72)
    profile([[-.57,.007,.32],[-.29,.29,.63],[-.02,.007,.32]],3,8)
  }else{
    // Raised ricasso, flexible hollow-ground spine and a polished point.
    const tip=dagger?-.22:.37
    profile([[-1.73,.09,.04],[-1.58,.229,.079],[-1.39,.261,.086],
      [-1.22,.177,.081],[-1.06,.181,.079],[-.59,.161,.064],[-.36,.138,.059],
      [tip-.09,.041,.016],[tip,.004,.004]],2,12,.73)
    profile([[-1.62,.054,.072],[-1.39,.086,.092],[-1.16,.046,.09],
      [-.47,.026,.067],[tip-.14,.001,.018]],4,8,.78)
    for(const side of [-1,1]){
      const span=dagger?.67:1
      const sweep=(rows,material)=>profile(rows.map(([d,w,h,x])=>[side*d*span,w,h,x]),material,detail?12:8,.74,true)
      sweep([[.0,.151,.137,-1.62],[.14,.136,.11,-1.63],[.28,.084,.08,-1.68],
        [.39,.063,.071,-1.691],[.52,.083,.061,-1.638],[.64,.071,.051,-1.54],
        [.735,.051,.035,-1.43],[.823,.003,.003,-1.34]],1)
      sweep([[.11,.103,.057,-1.61],[.23,.058,.068,-1.57],[.31,.044,.058,-1.49],
        [.38,.023,.042,-1.42],[.43,.004,.01,-1.27]],2)
      sweep([[.43,.064,.068,-1.68],[.46,.079,.089,-1.67],[.51,.086,.069,-1.65]],3)
    }
    profile([[-1.93,.017,.041],[-1.77,.165,.161],[-1.65,.228,.186],
      [-1.55,.18,.179],[-1.39,.096,.112],[-1.21,.003,.074]],1,12)
    profile([[-1.82,.017,.08],[-1.64,.118,.24],[-1.44,.015,.085]],3,8)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const item=draw(geo,`
    vec3 n=normalize(vn);
    vec3 view=normalize(ve);
    n*=sign(dot(view,n));
    float face=sat(dot(n,normalize(vec3(-.43,.71,.67))));
    float rim=1.-sat(dot(n,view));
    vec3 env=reflect(-view,n);
    float ridge=pow(sat(1.-abs(env.y-.48)*.74),5.);
    float streak=pow(sat(.5+.5*cos(vp.x*4.12-tm*5.+vp.y*1.67)),12.);
    float grain=noise2d(vp.xy*vec2(8.,126.));
    float metal=.17+.47*face+.41*ridge+.19*grain;
    float bevel=pow(rim,2.1)*(.73+.24*grain);
    float shine=.19*streak+.51*bevel+.39*ridge;
    vec3 steel=mix(vec3(.019,.024,.037),c1,.42)*metal+c2*shine;
    if(uv0.x<.5){
      float leather=.21*ink(fract(vp.x*19.+vp.y*2.)-.5,.094);
      col=mix(vec3(.013,.007,.004),c0,.23+.24*grain)*metal+c2*(.12*shine+leather);
    }else if(uv0.x<1.5){
      col=mix(c1,vec3(.69,.46,.17),.33)*metal*.79+c2*(shine+.17);
    }else if(uv0.x<2.5){
      float distanceToEdge=abs(vp.y)-(.17-.044*(vp.x+1.));
      float line=ink(distanceToEdge,.014)*smoothstep(-1.35,-1.21,vp.x);
      float tip=pow(uv0.y,9.);
      col=steel+c2*(.51*line+.39*tip+.24*streak);
    }else if(uv0.x<3.5){
      float flare=pow(sat(.5+.5*cos(tm*3.1)),3.);
      col=mix(c0,c2,.41+.49*ridge)*(.97+face+1.56*flare);
    }else{
      float w=abs(fract(vp.x*7.+.5)-.5);
      float detail=ink(.21*w+abs(vp.y)-.039,.014);
      float glint=pow(.5+.5*sin(vp.x*6.-tm*5.),3.);
      col=steel*.33+c2*detail*(.28+1.17*glint);
    }
  `,{parent,order:5})
  item.material.depthWrite=true
  return item
}
