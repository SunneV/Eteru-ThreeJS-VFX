import * as T from 'three'

// Each track has its own contact anatomy, stride, orientation, print scale
// and cadence. Material families determine the residue and decay behaviour.
export function tracksCatalog() {
  const feet=[
    ["Hiking boots","Leather boots leave deep tread marks",.46],
    ["Bare feet","Bare feet leave distinct heel, arch and toe impressions",.5],
    ["Knight’s boots","Armored boots leave the segmented tread of steel soles",.58],
    ["Skeletal feet","A skeleton leaves separate imprints of the heel, metatarsals and toe bones",.45],
    ["Horseshoes","Steel horseshoes leave curved prints punctuated by nail holes",.32],
    ["Horse hooves","Unshod hooves leave the outline of the hoof wall and the V-shaped frog",.4],
    ["Deer tracks","A deer leaves slender, pointed cloven hoofprints",.39],
    ["Boar tracks","A boar leaves broad, split hoofprints with small dewclaw marks",.41],
    ["Wolf tracks","Long paw pads and four claw tips mark each step of a wolf",.37],
    ["Lynx tracks","A lynx leaves rounded paw prints with its claws retracted",.43],
    ["Bear tracks","Heavy bear paws leave five distinct claw marks",.57],
    ["Hare tracks","A hopping hare leaves paired prints of its long hind feet and short forefeet",.33],
    ["Crow tracks","Three forward toes and a strong rear toe mark each step of a crow",.3],
    ["Eagle talons","An eagle leaves the marks of its curved talons",.47],
    ["Duck tracks","A duck leaves the broad outline of its webbed feet and a short rear toe",.39],
    ["Demon hooves","A demon leaves the spiked impressions of split hooves",.53],
    ["Dragon tracks","Three scaled toes and hooked claws mark each step of a dragon",.64],
    ["Troll tracks","A troll leaves massive, three-toed footprints",.67],
    ["Basilisk tracks","A basilisk leaves claw marks, a side spur and a shallow furrow from its tail",.42],
    ["Salamander tracks","A salamander leaves a fan of fine toe marks",.34]
  ]
  const media=[
    ["Embers","The edges burn and shed sparks as the ash cools","Fire","400c04 ff5813 fff5a9"],
    ["Clay","Soft clay piles up at the edges before settling back into the print","Earth","21130c 986342 f3bf82"],
    ["Snow","Ice crystals glint in fresh snow as the frost crumbles","Ice","22537a aed9f3 f9ffff"],
    ["Water","Ripples and droplets spread from each wet print","Water","0b314b 5bbbd7 d8f5ff"],
    ["Runes","Tiny runes flare, leaving dust suspended above the print","Arcane","210c44 9551ff efd7ff"],
    ["Venom","Pools of venom hiss and bubble, releasing toxic fumes","Poison","1c310a 8bde21 e7ff91"],
    ["Blood","Blood smears along the edges and spatters nearby","Blood","280307 ab1123 ff7561"],
    ["Shadow","Each dark print dissolves into swirling smoke","Shadow","060713 39355c b6adff"],
    ["Moss","Blades of grass sprout and release golden pollen","Nature","173518 6dba3d fcef82"],
    ["Sand","Dry sand trickles into the print as the wind lifts loose grains","Earth","52321a c39355 ffe5ab"]
  ]
  return feet.flatMap(([label,detail,beat],form)=>media.map(([title,text,element,swatches],surface)=>{
    const variant=10*form+surface,loop=![1,3,6,9].includes(surface)
    const duration=Number((beat*(loop?8:12.75)).toFixed(4))
    return {id:2301+variant,cat:'footprints-tracks',kind:'tracks',short:label+' · '+title,name:detail+'. '+text+'.',
      colors:swatches.split(' ').map(value=>'#'+value),mods:[],size:1,energy:1,duration,loop,
      variant,element,scaleTag:'small',inspiration:'Tracks'}
  }))
}

export function tracks(group,r) {
  const variant=r.variant??(r.id-2301),form=Math.floor(variant/10),surface=variant%10
  const {sin,cos,hypot,min,max,abs,PI}=Math,tau=PI*2
  const cap=v=>min(1,max(0,v))
  let seed=r.seed>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  // Signed union of tapered bones, pads, treads, nails, hoof walls and webs.
  // Cache only the CPU masks, never disposed textures or live scene objects.
  const N=192
  function anatomy(){
    const dist=new Float32Array(N*N).fill(-2),press=new Float32Array(N*N)
    function mark(x0,y0,x1,y1,fn,k=1,cut=false){
      const ext=.085
      const xL=max(0,Math.floor((x0+.5-ext)*N)),xR=min(N,Math.ceil((x1+.5+ext)*N))
      const yL=max(0,Math.floor((y0+.5-ext)*N)),yR=min(N,Math.ceil((y1+.5+ext)*N))
      for(let j=yL;j<yR;j++) for(let i=xL;i<xR;i++){
        const idx=j*N+i
        const d=fn((i+.5)/N-.5,(j+.5)/N-.5)
        if(cut)dist[idx]=min(dist[idx],-d)
        else if(d>dist[idx]){dist[idx]=d;press[idx]=k}
      }
    }
    function oval(x,y,a,b,angle=0,k=1,cut=false){
      const s=sin(angle),c=cos(angle),R=max(a,b)
      mark(x-R,y-R,x+R,y+R,(u,v)=>{
        u-=x;v-=y
        return (1-hypot((u*c+v*s)/a,(v*c-u*s)/b))*min(a,b)
      },k,cut)
    }
    function bar(x,y,X,Y,a,b=a,k=1,cut=false){
      const dx=X-x,dy=Y-y,D=1/(dx*dx+dy*dy+.0000001),R=max(a,b)
      mark(min(x,X)-R,min(y,Y)-R,max(x,X)+R,max(y,Y)+R,(u,v)=>{
        const t=cap(((u-x)*dx+(v-y)*dy)*D)
        return a+(b-a)*t-hypot(u-x-t*dx,v-y-t*dy)
      },k,cut)
    }
    const groove=(x,y,X,Y,width=.009)=>bar(x,y,X,Y,width,width,1,true)
    const claw=(x,y,side=0,len=.09,width=.019)=>{
      bar(x,y,x+side*.37,y+len*.6,width,width*.64)
      bar(x+side*.37,y+len*.6,x+side,y+len,width*.64,.002)
    }
    function chain(x,y,X,Y,w,n,taper=.74){
      for(let i=0;i<n;i++){
        const a=i/n,b=(i+.92)/n
        const R=w*(1-(1-taper)*a)
        const z=R/hypot(X-x,Y-y)
        bar(x+(X-x)*(a+z),y+(Y-y)*(a+z),x+(X-x)*(b-z),y+(Y-y)*(b-z),R,R*.85)
      }
    }
    if(form===0||form===2){
      oval(-.014,.204,.204,.245,-.077)
      bar(-.013,.185,.021,-.085,.186,.139)
      bar(.023,-.247,.026,-.314,.134,.133)
      if(!form){
        for(const d of [-1,1]){
          for(let i=0;i<4;i++)groove(-.01,.324-i*.096,d*.214,.404-i*.096,.014)
          groove(.01+d*.091,-.064,.01+d*.142,.38,.012)
          groove(.024,-.241,.026+d*.148,-.184,.011)
          groove(.025,-.36,.026+d*.147,-.292,.011)
        }
        groove(-.2,-.08,.18,-.116,.028)
        for(let i=0;i<7;i++)bar(-.083+i*.035,-.391,.0+i*.019-.04,-.432,.018,.011,.64)
      }else{
        bar(-.014,.258,-.08,.45,.171,.025)
        for(let j=0;j<6;j++){
          const y=.32-.085*j
          groove(-.22,y,.0,y+.031,.009);groove(.0,y+.031,.23,y,.009)
        }
        for(const side of [-1,1]){
          for(let j=0;j<4;j++)oval(side*.156,.285-j*.079,.015,.015,0,1,true)
          groove(.025,-.158,.02+side*.132,-.37,.014)
        }
        oval(.02,-.308,.034,.034,0,1,true)
      }
    }else if(form===1){
      oval(.017,-.283,.124,.163,.03)
      oval(.092,-.088,.077,.219,.16,.92)
      oval(-.012,.12,.213,.127,-.25)
      oval(-.12,.071,.087,.1,-.28)
      const toes=[[-.158,.339,.068,.096],[-.045,.35,.043,.071],[.048,.322,.042,.062],[.13,.278,.037,.054],[.196,.223,.032,.046]]
      for(const [x,y,a,b] of toes)oval(x,y,a,b,.21-x*.98)
      groove(.024,-.215,.13,-.166,.007)
    }else if(form===3){
      oval(.015,-.358,.093,.083,.05)
      oval(.022,-.221,.067,.053,.17)
      oval(-.064,-.212,.037,.059,.18)
      for(let i=0;i<5;i++){
        const x=i*.085-.168,y=.16-.018*i+.035*sin(i*.88)
        bar(x*.72,-.16,x,y-.057,.023,.011,.8)
        oval(x,y,.031,.035)
        chain(x,y+.046,x+.028*i-.053,y+.286-i*.023,.025-i*.002,3)
      }
    }else if(form===4){
      for(let i=0;i<29;i++){
        const a=PI*i/28
        oval(.315*cos(a),.34*sin(a)+.045,.064,.065)
      }
      for(const side of [-1,1]){
        bar(side*.314,.051,side*.243,-.299,.065,.057)
        bar(side*.249,-.314,side*.184,-.326,.056,.046)
        for(let i=0;i<3;i++)oval(side*(.295-i*.018),-.045-.089*i,.018,.025,0,1,true)
        for(let i=0;i<3;i++){
          const a=.34+i*.389
          oval(.309*side*cos(a),.344*sin(a)+.045,.018,.023,side*a,1,true)
        }
      }
      bar(-.084,.405,.084,.405,.024,.024)
    }else if(form===5){
      oval(0,.01,.341,.387)
      oval(0,-.041,.277,.356,0,1,true)
      oval(0,.057,.257,.244,0,.42)
      for(const d of [-1,1]){
        bar(.136*d,-.312,.005*d,.127,.072,.032,.92)
        oval(.23*d,-.26,.072,.111,d*.32)
        groove(.195*d,-.38,.075*d,.152,.022)
      }
      groove(.001,-.335,0,-.143,.016)
    }else if(form===6||form===7||form===15){
      const elk=form===6,evil=form===15
      for(const s of [-1,1]){
        oval(.157*s,-.043,elk?.119:.139,elk?.211:.245,-s*.1)
        bar(s*.145,-.028,s*(evil?.202:.066),elk?.353:evil?.414:.24,elk?.12:.144,evil?.01:elk?.017:.071)
        oval(.23*s,-.358,elk?.033:.076,elk?.056:.059,-s*.53)
        if(evil){
          claw(.239*s,.041,s*.133,.211,.061)
          groove(.158*s,-.312,.094*s,.176,.015)
          groove(.106*s,-.041,.285*s,.075,.016)
        }
      }
    }else if(form===8||form===9){
      const wolf=form===8
      oval(0,-.119,wolf?.167:.203,wolf?.104:.139)
      oval(0,-.062,.105,.09)
      for(const s of [-1,1]){
        oval(.109*s,-.212,wolf?.076:.098,.098,s*.23)
        if(!wolf)oval(0,-.207,.069,.112)
        oval(.216*s,.055,wolf?.075:.097,wolf?.125:.099,-s*.42)
        oval(.084*s,.192+(wolf?.0:s*.018),.076,wolf?.133:.113,-s*.189)
        if(wolf){claw(.093*s,.335,.021*s,.094,.021);claw(.252*s,.183,.026*s,.085,.019)}
      }
    }else if(form===10){
      oval(.003,-.265,.184,.146)
      oval(.021,-.117,.277,.126,.005)
      for(let i=-2;i<=2;i++){
        const x=.141*i,y=.138-.021*i*i+.014*i
        oval(x,y,.065,.084,-.15*i)
        claw(x+.011*i,y+.111,.013*i,.136,.024)
      }
      groove(-.18,-.21,.213,-.214,.009)
    }else if(form===11){
      oval(0,-.195,.089,.224)
      oval(.0,.038,.137,.137)
      for(let i=-1;i<3;i++)oval((i-.5)*.084,.294-abs(i-.5)*.071,.035,.086,-i*.211)
      oval(.138,-.095,.021,.065,.33,.51)
    }else if(form===12||form===13||form===14){
      const eagle=form===13,duck=form===14
      oval(0,-.122,.064,.057)
      if(duck){
        for(let i=-10;i<=10;i++)bar(0,-.159,.034*i,.312-.122*sin(PI*Math.abs(i*.1))-.071*abs(i*.1),.061,.026,.55)
        oval(.0,-.205,.038,.052,0,.95)
      }
      const radii=duck?[.343,.428,.343]:[.304,.375,.264]
      for(let i=-1;i<=1;i++){
        let x=i*(eagle?.311:.332),y=radii[i+1]-(eagle?.088:0)
        if(duck)bar(0,-.152,x,y,.018,.013)
        else chain(0,-.118,x,y,eagle?.052:.025,3)
        if(!duck)claw(x,y+.021,-.047*i,eagle?.142:.058,eagle?.041:.013)
      }
      if(eagle){
        bar(0,-.134,-.198,-.268,.065,.051)
        claw(-.198,-.287,.048,-.141,.036)
      }else bar(0,-.14,-.069,duck?-.311:-.419,.027,.009)
    }else if(form===16||form===18){
      const drake=form===16
      oval(0,-.115,.209,.168)
      oval(.04,-.282,.103,.124)
      for(let i=-1;i<=1;i++){
        let x=i*(drake?.284:.255),y=.26-abs(i)*.089
        chain(i*.04,-.087,x,y,drake?.075:.051,2,.75)
        claw(x+.011*i,y+.007,-i*.021,drake?.187:.125,drake?.056:.03)
      }
      for(let j=0;j<4;j++){
        groove(-.212,-.27+j*.076,.0,-.21+j*.076,.009)
        groove(.212,-.27+j*.076,.0,-.21+j*.076,.009)
      }
      if(!drake){
        bar(.169,-.15,.297,-.21,.066,.032)
        claw(.31,-.207,.103,-.154,.035)
        bar(-.051,-.23,-.112,-.459,.034,.005)
      }
    }else if(form===17){
      oval(.012,-.219,.189,.191,.11)
      oval(0,-.015,.266,.17,-.064)
      for(let i=-1;i<=1;i++){
        const x=.196*i,y=.297-.041*i*i-.022*i
        oval(x,y,.086,.117-i*.013,-.27*i)
      }
      groove(.033,.035,-.2,-.082,.013)
      groove(.024,-.13,.207,-.039,.016)
    }else{
      oval(0,-.066,.084,.103,.17)
      for(let i=-2;i<=2;i++){
        const a=.81*i, len=.346-.029*abs(i)
        const x=Math.sin(a)*len,y=Math.cos(a)*len-.036
        const X=x+.065*sin(a+.35),Y=y+.069*cos(a+.35)
        bar(0,-.059,x,y,.032,.017,.83)
        bar(x,y,X,Y,.017,.012)
        oval(X,Y,.036,.038)
      }
      bar(0,-.097,.094,-.328,.071,.034,.67)
    }
    const bytes=new Uint8Array(N*N*4),edge=[],core=[]
    for(let i=0;i<N*N;i++){
      const d=dist[i],x=(i%N+.5)/N-.5,y=(Math.floor(i/N)+.5)/N-.5
      const dx=dist[i+1]-dist[i-1],dy=dist[i+N]-dist[i-N]
      const len=hypot(dx,dy)+.0001
      bytes[4*i]=Math.round(255*cap(.5+d*5.8))
      bytes[4*i+1]=Math.round(255*press[i])
      bytes[4*i+2]=Math.round(255*(.5+.5*dx/len))
      bytes[4*i+3]=Math.round(255*(.5+.5*dy/len))
      if(d>0&&d<.005)edge.push([x,y])
      if(d>.003)core.push([x,y])
    }
    return {bytes,edge,core}
  }
  const bank=tracks.masks??=new Map()
  if(!bank.has(form))bank.set(form,anatomy())
  const {bytes,edge,core}=bank.get(form)
  const relief=new T.DataTexture(bytes,N,N,T.RGBAFormat)
  relief.minFilter=relief.magFilter=T.LinearFilter
  relief.needsUpdate=true
  // Differential timing for fore/hind legs and paired rabbit landings.
  const quad=(form>=4&&form<=11)||form===16||form===18||form===19,hare=form===11
  const scatter=max(.07,r.density??1),mode=['cinematic','natural','stylized','toon'].indexOf(r.style)
  const span=[.92,.91,.94,.93,.97,.99,.89,.92,.95,.93,1.02,.85,.82,1.,.84,1.,1.03,1.05,.95,.87][form]
  const lane=[.256,.239,.278,.219,.344,.332,.297,.317,.318,.293,.375,.182,.199,.31,.265,.334,.38,.35,.355,.318][form]
  // A shallow displaced surface shadows the indentation at grazing angles.
  // Detail is limited to the lower LODs, the fragment SDF remains full-res.
  const steps=r.quality==='eco'?1:[56,40,22,1][r.lod]??32
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1,steps,steps))
  const u=value=>({value})
  const uniforms={
    maskMap:u(relief),clock:u(0),running:u(r.loop?1:0),duration:u(r.duration||4),
    wind:u(new T.Vector2()),chaos:u(r.turbulence??1),
    c0:u(new T.Color(r.colors[0])),c1:u(new T.Color(r.colors[1])),c2:u(new T.Color(r.colors[2]))
  }
  const stamps=[],phase=[]
  for(let i=0;i<8;i++){
    const side=i%2===0?-1:1,fore=quad&&(i%4<2),tilt=(rand()-.5)*.084
    const z=hare?1.86-Math.floor(i/2)*1.25+.17*side:2.04-i*.58
    const s=span*(fore?(hare?.65:.86):1)*(.974+.055*rand())
    const x=-z*.31+side*(lane+(hare?.009:quad?.05:.028)*sin(i*1.6)+tilt)+.19*sin(i*.78)
    const a=side*(.08+tilt+(form===19?.74:form===14?.27:form===18?.18:0))+.34+.15*cos(i*.77)
    stamps.push(x,z,a,s)
    phase.push(hare?Math.floor(i/2)*2+(i%2)*.186:i+tilt,rand()*97,side,i)
  }
  const attr=(g,n,src)=>g.setAttribute(n,new T.InstancedBufferAttribute(new Float32Array(src),4))
  attr(geo,'stamp',stamps);attr(geo,'phase',phase);geo.instanceCount=8
  const shared=`
    uniform sampler2D maskMap;
    uniform vec3 c0,c1,c2; uniform vec2 wind;
    uniform float clock,chaos,running,duration;
    const float ground=${surface.toFixed(1)};
    const float look=${mode.toFixed(1)};
    const float tau=6.28318530718;
    float sat(float a){return clamp(a,0.,1.);}
    mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
    float hash(vec2 p){
      vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
      v+=dot(v,v.yzx+33.33);
      return fract((v.x+v.y)*v.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),q.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),q.x),q.y);
    }
    float field(vec2 p){
      float a=noise(p)*.54+.28*noise(p*2.14);
      return a+${r.lod>=2?'.09':'.13*noise(p*4.9)+.05*noise(p*10.4)'};
    }
    float life(float age){
      return smoothstep(.0,.064,age)*(1.-smoothstep(.59,1.,age));
    }
    const bool hot=ground==0.;
    const bool dirt=ground==1.||ground==9.;
    const bool frost=ground==2.;
    const bool water=ground==3.;
    const bool rune=ground==4.;
    const bool poison=ground==5.;
    const bool blood=ground==6.;
    const bool shadow=ground==7.;
    const bool moss=ground==8.;
    const bool magic=hot||rune||poison||shadow;
    const bool toon=look==3.;
    const bool stylized=look==2.;
    const bool cinema=look==0.;
    vec3 grade(vec3 col){
      if(toon)return floor(sat(dot(col,vec3(.27,.65,.08)))*3.+.5)/3.*col*.6+floor(col*5.+.6)*.17;
      if(stylized)return col*1.13;
      if(cinema)return col;
      return col*.81+.055*dot(col,vec3(.29,.64,.07));
    }
  `
  const vertex=shared+`
    attribute vec4 stamp,phase;
    float ageAt(){
      float units=running>.5?8.:12.75;
      float dt=clock/duration-phase.x/units;
      if(running>.5)dt=fract(dt);
      return dt*units/(running>.5?7.46:5.67);
    }
    vec3 local(vec2 p,float h){
      p.x*=phase.z;
      vec2 offset=rot(stamp.z)*vec2(p.x,-p.y)*stamp.w;
      return vec3(stamp.x+offset.x,h,stamp.y+offset.y);
    }
  `
  function mesh(g,vs,fs,order){
    const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:vertex+vs,fragmentShader:shared+fs,forceSinglePass:true})
    const model=new T.Mesh(g,material)
    model.name='Tracks · '+(order===4?'imprint':'debris')
    model.renderOrder=order;model.frustumCulled=false;group.add(model)
  }
  mesh(geo,`
    varying vec2 uv0;varying vec3 info;
    void main(){
      float age=ageAt();
      uv0=position.xy*1.93;
      info=vec3(age,phase.y,phase.z);
      float press=.942+.058*smoothstep(0.,.062,age);
      float depth=.031+.0005*phase.w;
      ${steps>1?`
      float footprint=texture2D(maskMap,uv0+.5).r-.5;
      float pressure=life(age)*(1.-smoothstep(.42,.54,max(abs(uv0.x),abs(uv0.y))));
      float wall=exp(-abs(footprint+.13)*8.6);
      float trench=smoothstep(.0,.21,footprint);
      depth+=pressure*((dirt||frost?.043:.023)*wall-.021*trench);
      `:''}
      vec3 p=local(uv0*press,depth);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }
  `,`
    varying vec2 uv0;varying vec3 info;
    void main(){
      float age=info.x,seed=info.y;
      if(age<=.0||age>=1.)discard;
      vec2 p=uv0;
      float grain=noise(p*159.+seed);
      float matter=field(p*9.41+seed);
      float crag=field(p*34.-seed);
      float erosion=smoothstep(.57,1.,age);
      float r=length(p);
      float phi=atan(p.y,p.x+.00001);
      vec2 uv=p+.5;
      float driftScale=magic?.011:.003;
      uv+=vec2(matter-.5,crag-.5)*driftScale*(toon?.14:1.);
      uv+=erosion*(matter-.5)*wind*.027*chaos;
      vec4 mask=texture2D(maskMap,uv);
      float d=(mask.r-.5)/5.8;
      float margin=.5-max(abs(uv.x-.5),abs(uv.y-.5));
      d=min(d,margin);
      d+=(crag-.5)*(toon?.002:.014)+(grain-.5)*(dirt?.008:.003);
      d+=erosion*(matter-.59)*.095;
      float width=clamp(.65*fwidth(d),.002,.012);
      float contact=smoothstep(-width,width,d);
      float outline=1.-smoothstep(.002,.012+width,abs(d));
      float side=1.-smoothstep(.003,.026+width,abs(d));
      float pocket=smoothstep(-.002,.019,d);
      float radial=1.-smoothstep(.39,.66,r);
      float groupMask=smoothstep(.21,.61,matter)*radial;
      float shine=dot((mask.ba-.5)*2.,vec2(-.52*info.z,.85));
      float spec=pow(max(0.,shine),4.);
      float pressure=mask.g;
      // Pressure rolls from heel to toe, then disappears in soft patches.
      float gate=smoothstep(.0,.069,age+.068*p.y+.018*(matter-.5));
      float ttl=smoothstep(.0,.036,age)*(1.-smoothstep(.74,1.,age));
      float residue=smoothstep(.03,.16,age)*(1.-smoothstep(.51,.89,age));
      float wave=1.-exp(-age*8.);
      float ringDistance=r-.23-wave*.61;
      float flicker=field(p*8.6+vec2(.17*clock,seed-1.6*clock));
      float soft=exp(-abs(d)*46.)*radial;
      float crack=1.-smoothstep(.012,.065,abs(crag-.48));
      float grit=sat(grain*.46+matter*.59+crag*.25-.16);
      vec3 tint=mix(c0,c1,sat(.34+.57*grit+.18*shine));
      vec3 col=tint;
      float alpha=contact*gate;
      if(hot||rune||poison){
        float ember=sat(.97-age*.86+(.81*(flicker-.5))+.18*(crag-.5));
        float taper=mix(.72,1.22,pressure)*gate;
        col=mix(c0*.36,c1,.23+ember*.75);
        float coreDepth=smoothstep(.0,.023,d);
        float coal=crack*pow(max(.0,grit),2.3);
        float recess=1.-coreDepth;
        col=mix(col,c0*.26,coreDepth*(.53+.27*crag));
        col+=c2*(outline*.82+coal*.56+.072*pocket)*pow(ember,2.)*.93;
        col+=c1*pow(ember,1.72)*(cinema?.81:.59)*taper*(.17+.54*recess+.36*coal);
        if(poison){
          float bubble=noise(floor(p*13.)+seed);
          float pad=length(fract(p*13.)-.5);
          float wavelet=1.-smoothstep(.015,.07,abs(pad-.31));
          col*=.51+.24*crag;
          col+=c2*.93*wavelet*step(.45,bubble)*pocket;
        }
        col*=.31+.69*taper;
        float halo=(.62*soft+.11*groupMask)*ember;
        alpha=sat(max(alpha,.9*outline)+halo);
        col=mix(c1*(.19+.45*ember),col,sat(contact+side));
        if(rune){
          float runepos=phi/tau*24.+clock*.34+seed;
          vec2 letter=vec2(fract(runepos)-.5,(r-.507)*7.);
          float glyph=abs(abs(letter.x)+abs(letter.y)-.276);
          float mark=(1.-smoothstep(.017,.056,glyph))*step(.38,hash(vec2(floor(runepos),seed)));
          mark+=.31*(1.-smoothstep(.001,.008,abs(r-.567)));
          col+=c2*mark*1.85;alpha=max(alpha,mark*residue);
        }
      }else if(dirt||frost){
        float wall=sat(.44+.51*shine+grit*.28);
        float highlight=side*(wall*.61+spec*.45);
        float cavity=pressure*mix(.86,.61,grit);
        col=mix(c1*(.63+.72*grit),c0,sat(cavity*pocket+.29));
        col=mix(col,c2*(.49+.72*grain),highlight);
        if(frost){
          float spark=smoothstep(.92,.99,grain)*pow(sat(matter+.044),2.);
          col+=c2*(.034+.093*grit+spark*1.37);
          col*=.84-.26*pocket;
        }
        if(ground==9.)col+=c1*(.17+.28*grain);
        alpha=max(alpha,.95*side+.43*groupMask);
        alpha+=.42*outline;
      }else if(water||blood){
        float splash=abs(ringDistance+.009*(matter-.5));
        float ripples=sat(.72*(1.-smoothstep(.001,.017,splash))+.43*(1.-smoothstep(.003,.013,abs(splash-.052))));
        ripples*=1.-smoothstep(.09,.49,age);
        float wet=sat(.35+.38*crag+.2*grain+.27*shine);
        col=mix(c0,c1,wet)*(.57+.36*pressure);
        col+=c2*(.8*side*spec+.37*outline+.62*pow(crag,6.));
        if(water){
          col+=c2*(.44*outline+1.54*ripples+.18*grit);
          alpha+=ripples+.17*groupMask+.36*outline;
        }else{
          float spatter=smoothstep(.73,.85,grain)*smoothstep(.4,.69,matter)*radial;
          alpha+=.33*soft+spatter;
          col=mix(c0,c1,.33+wet*.71)+c2*(.64*side*spec+.19*pow(grit,4.));
        }
      }else if(shadow){
        float vapour=field(p*6.+4.*flicker+vec2(clock*.36,-clock*.93));
        col=mix(c0*.13,c1,.28*crag)+c2*side*(.28+vapour*.89);
        alpha+=.92*soft+.81*radial*smoothstep(.27,.72,vapour);
      }else{
        float veins=sin((p.x-.58*abs(p.y))*87.+matter*10.)*.5+.5;
        float bloom=smoothstep(.04,.44,age);
        col=mix(c0,c1,sat(grit+.25*bloom));
        col+=c2*(.49*side*spec+.23*veins+.86*step(.78,grain)*step(.42,matter))*bloom;
        alpha+=.84*soft+.54*groupMask*bloom;
      }
      if(toon){
        float rim=(1.-smoothstep(.01,.017,abs(d)))*(1.-contact);
        col=mix(col,c0*.26,rim);
        alpha=max(alpha,rim);
      }
      if(stylized)col+=outline*c2*.28;
      if(!toon){
        float bevel=side*pressure*residue;
        vec2 key=vec2(-.023*info.z,.032);
        float wallDepth=texture2D(maskMap,uv+key).r;
        float occlusion=(1.-smoothstep(.41,.53,wallDepth))*pocket;
        col*=1.-.49*occlusion*gate;
        col+=c2*pow(max(0.,shine),7.)*side*residue*(.11+.17*grit);
        if(hot||rune||frost)col*=.76+.11*pressure;
        if(!water&&!blood){
          float front=age-.69+.064*p.y+.088*(matter-.5);
          float dissolve=exp(-abs(front)*35.);
          col+=c1*dissolve*outline*(.31+grit*.52);
        }
        col*=1.-.24*bevel*sat(-shine);
        col+=c2*bevel*sat(shine)*(.19+.28*grain);
        if(magic){
          float front=age+.068*p.y+.018*(matter-.5);
          float sear=1.-smoothstep(.0,.031,abs(front-.064));
          col+=c2*sear*(.39*outline+.14*contact);
        }
      }
      alpha*=ttl*gate*(1.-smoothstep(.77,.96,r));
      alpha*=1.-smoothstep(.25,.68,erosion*(1.16-crag));
      if(alpha<.002)discard;
      gl_FragColor=vec4(grade(col),sat(alpha));
      #include <colorspace_fragment>
    }
  `,4)
  // Each spark, pebble or splash starts on a sampled contact point. The
  // same instanced batch contains the delayed plume and the final erosion.
  const bits=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  const n=Math.max(16,Math.round((r.quality==='eco'?65:127)*scatter))
  const slots=[],times=[],origins=[],scatterData=[]
  for(let j=0;j<8;j++)for(let i=0;i<n;i++){
    const source=(i%3===0?core:edge)
    const xy=source[Math.floor(rand()*source.length)]
    slots.push(...stamps.slice(j*4,j*4+4))
    times.push(...phase.slice(j*4,j*4+4))
    origins.push(xy[0],xy[1],rand(),rand())
    scatterData.push(rand(),rand(),rand(),i/n)
  }
  attr(bits,'stamp',slots);attr(bits,'phase',times)
  attr(bits,'origin',origins);attr(bits,'jitter',scatterData)
  bits.instanceCount=n*8
  mesh(bits,`
    attribute vec4 origin,jitter;
    varying vec2 q;
    varying vec4 info;
    void main(){
      float age=ageAt();
      float a=origin.z,b=origin.w,c=jitter.x,d=jitter.y,e=jitter.z;
      float type=jitter.w<.15?1.:jitter.w<.37?2.:0.;
      float lag=type==1.?.016+b*.21:type==2.?.55+b*.15:.046*b;
      float span=type==1.?.39+.17*c:type==2.?.26+.054*d:.16+c*.15;
      float f=(age-lag)/span;
      q=position.xy*2.;
      info=vec4(f,type,e,c);
      if(f<=.0||f>=1.||age>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec2 dir=normalize(origin.xy+vec2(c-.5,d-.5)*.49);
      float lift=4.*f*(1.-f);
      vec2 shift=dir*(.12+.55*e)*f;
      float h=.052+lift*(.08+d*.39);
      vec2 size=vec2(.007+.029*pow(a,2.));
      float angle=e*13.+f*5.;
      vec2 drift=wind*.05*f*f;
      if(type==1.){
        h=.068+(magic?.17+f*.79:.11+lift*.17)*(.41+.71*d);
        shift*=.55;
        drift*=3.4;
        size=vec2(.068+.22*f)*(.81+.45*e);
      }else if(type==2.){
        h=.059+f*(.17+.55*d);
        shift*=.28;
        size=vec2(.006+.017*a);
        drift*=2.6;
      }else if(magic){
        h=.041+f*(.14+.94*d);
        shift*=.58;
        size=vec2(.006+.013*a,.014+.043*a);
        angle=.56*sin(c*53.)+.2*wind.x;
      }else if(water||blood){
        size=vec2(.008+.016*a,.013+.032*a);
        angle=-dir.x*(1.-2.*f);
      }else if(moss){
        h=.064+.171*lift;
        shift*=.11;
        size=vec2(.013+.022*a,.043+.091*a)*lift;
        angle=dir.x*.84;
      }
      vec3 p=local(origin.xy+shift,h);
      p.xz+=drift+f*vec2(sin(clock*4.12+e*47.),cos(clock*3.1+a*92.))*.033*chaos;
      vec4 mv=modelViewMatrix*vec4(p,1.);
      mv.xy+=rot(angle)*(q*size)*length(modelViewMatrix[0].xyz);
      gl_Position=projectionMatrix*mv;
    }`,`
    varying vec2 q;
    varying vec4 info;
    void main(){
      float age=info.x,kind=info.y,d=info.z,c=info.w;
      float fade=life(age);
      float radius=length(q);
      vec3 col=mix(c1,c2,d);
      float alpha=fade;
      if(kind>.5&&kind<1.5){
        float fog=field(q*1.72+vec2(d*56.,-clock*.41));
        alpha*=sat(1.-radius+(fog-.52)*.64)*smoothstep(.26,.64,fog)*.47;
        col=mix(c0,c1,.33+fog*.46);
        if(hot)col=mix(vec3(.045,.037,.033),c1*.83,(1.-age)*.71);
        if(water||blood)alpha*=.33;
        if(frost)col=c2;
        if(shadow)col=c0*.22;
      }else if(magic||kind>1.5){
        float star=abs(q.x*q.y)*38.+radius;
        if(toon||rune)radius=min(radius,star*.45);
        alpha*=exp(-radius*radius*3.);
        col=mix(c1,c2,sat(.47+d-age*.76))*(magic?2.45:.9);
        if(shadow)col=mix(c0,c2,d*d)*1.3;
      }else if(frost||water||blood){
        float bead=length(q-vec2(0.,clamp(q.y,-.32,.19)))-.59-.19*q.y;
        if(frost)bead=abs(q.x)+abs(q.y)*.65-.69;
        float aa=max(.041,.61*fwidth(bead));
        alpha*=1.-smoothstep(-aa,aa,bead);
        col+=c2*(pow(max(0.,1.-length(q-vec2(-.26,.33))),4.)+.4*exp(-9.*abs(bead+.11)));
      }else if(moss){
        alpha*=1.-smoothstep(.76,.97,abs(q.x)+q.y*q.y);
        col=mix(c0,c1,q.y*.44+.54);
        if(c>.89)col=c2;
      }else{
        float rock=max(abs(q.x+.34*q.y),abs(q.y-.31*q.x));
        alpha*=1.-smoothstep(.72,.92,rock);
        col=mix(c0,c1,.33+.5*d+.18*q.y);
      }
      if(alpha<.002)discard;
      gl_FragColor=vec4(grade(col),sat(alpha));
      #include <colorspace_fragment>
    }`,8)
  return (time,wx=0,wz=0)=>{
    uniforms.clock.value=time
    uniforms.wind.value.set(wx,wz)
  }
}
