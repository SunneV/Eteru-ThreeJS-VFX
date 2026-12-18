import * as T from 'three'
import {contactVolume,voxelNoise} from './spatial.js'

// Motion score and palette are independent. Variant n selects one of 32
// physical paths, one accent choreography, its timing and its material.
export function bladeCatalog(){
  const score=[
    ["Rock Splitter","A two-handed slash accelerates from the shoulder to the ground, flinging sharp chips from the trench.",1.94,"epic"],
    ["Backhand Axe","A broad axe swing casts sparks sideways. The blade then sweeps back low over the ground.",1.74,"medium"],
    ["Rising Cut","A quick parry opens into an upward cut. Tiny fragments scatter on contact.",1.46,"small"],
    ["Avalanche Hammer","The hammer strikes straight down, bounces and slams harder a second time. Cracks radiate from the impact.",2.37,"epic"],
    ["Spear Wedge","Three thrusts from different heights converge on the target. The last breaks through the guard.",1.85,"medium"],
    ["Double Counter","Two diagonal cuts change direction as the blades meet. Metal filings trace the counterattack.",1.55,"medium"],
    ["Shield Rush","A curved shield wake pushes the air ahead of it. A sudden stop throws up rubble and sparks.",1.82,"epic"],
    ["Sickle Hook","The blade hooks behind the guard, then pulls back to the middle trailing wisps of dust.",1.77,"medium"],
    ["Vaulting Thrust","A burst at takeoff leads into a high arc and a downward thrust that scatters gravel.",2.18,"epic"],
    ["Close Quarters","Rapid alternating knife cuts at rib height end with a short thrust.",1.42,"small"],
    ["Guard Breaker","Two edges clash. A disarming blow clears the way for an overhead cut.",2.07,"medium"],
    ["Glaive Sweep","Two full turns at different heights bring the outer edge down in a low sweep across the ground.",2.22,"epic"],
    ["Heel Strike","A low slide kicks up gravel before the heel sweeps upward in a sudden crescent.",1.63,"small"],
    ["Ridge Breaker","The blade scrapes the ground before the lunge, then rises sharply through the target.",2.05,"epic"],
    ["Arrow Volley","Three arrows fall at increasingly steep angles and bury their tips in the stony ground.",1.97,"medium"],
    ["Chain Whip","A wave travels down the chain, tightening the loop and snapping the tip into the target’s flank.",1.94,"medium"],
    ["Comet Cross","Three rapid katana cuts form a double cross. Their intersection explodes after a brief delay.",2.18,"medium"],
    ["Dragon Spiral","Twin spirals rise and tighten at the summit before plunging back into the ground.",2.64,"epic"],
    ["Edge of Time","A flash hangs in the air as the blade clears its sheath. A flurry of cuts tears through it before it fades.",1.89,"medium"],
    ["Constellation Bow","A spectral bowstring draws taut. Converging rays form an arrowhead and launch a volley of light.",2.25,"epic"],
    ["Zenith Strike","An uppercut lifts dust from the ground. Two colliding arcs unleash a second shock wave in midair.",2.28,"epic"],
    ["Beast Claws","Three parallel slashes meet three more from the opposite direction, trapping the target in a web of energy.",1.87,"medium"],
    ["Thousand Cuts Bloom","Petal-shaped strokes curl back into a rosette, then collapse into the center.",2.32,"medium"],
    ["Horizon Piercer","A coil of energy wraps a thrust along the horizon. A series of flashes erupts at the target.",1.89,"epic"],
    ["Meteor Cascade","Six slanted blades strike the ground before a final blow tears the surface apart.",2.68,"epic"],
    ["Soul Pressure","Streams of spiritual power converge at one point. After a short pause, the trapped energy bursts in every direction.",2.51,"epic"],
    ["Moon of Souls","Two opposing blade arcs open a rift. A massive crescent of spiritual energy emerges from its center.",2.1,"medium"],
    ["Void Dash","Three leaps between impact points draw a zigzag. Their afterimages catch the final blow.",1.65,"small"],
    ["Orbital Cut","Two tilted rings wind tightly around the clash. A vertical slash drives them apart.",2.36,"epic"],
    ["Reaper’s Mark","A broad spectral scythe carves a three-stroke mark. A fourth, tearing slash splits it down the middle.",1.78,"small"],
    ["Phantom Sickle","A crescent of spiritual energy arcs into the distance, turns and returns for a second strike.",2.2,"medium"],
    ["Final Supernova","An accelerating sequence of horizontal and vertical cuts compresses energy into a core that explodes at the end of the combo.",2.91,"epic"]
  ]
  const palettes=[
    ["Iron","Metal","Iron","26364a f57a27 fff7ce","Metal filings bounce off the ground just after impact."],
    ["Gust","Air","Gust","243548 a4c9d6 ffeac6","The reverse swing leaves thin trails of compressed air."],
    ["Ember","Fire","Ember","561a1c ed4d16 ffdf87","Hot particles leave a long, warm trail."],
    ["Quartz","Earth","Quartz","2e2728 bc8261 fff1cf","The heavy impact throws larger rocks and a thicker cloud of dust."],
    ["Frost","Ice","Frost","163765 65bdf4 f8fffa","Short, sharp strokes break into a fan of crystals."],
    ["Scar","Blood","Scar","34121d ce2541 ffc497","A second, shorter trail follows the main blade."],
    ["Thunder","Lightning","Thunder","291943 9b82ff d5faff","Irregular arcs leap along the cutting edge."],
    ["Thorn","Nature","Thorn","112f32 7daf54 ffe6ac","Two tendrils curl around the path of the strike."],
    ["Tide","Water","Tide","0f2945 27a8b6 fff2ca","A broad fan ripples outward a moment after the blow."],
    ["Dusk","Shadow","Dusk","150d26 774966 fbd08f","A dark edge lingers and releases a delayed flash."],
    ["Crown","Light","Crown","842b0c ffa727 fff8c9","Motes of light split into rays on contact."],
    ["Lightning","Lightning","Lightning","20125a 395cff 99ffff","Jagged branches link the blade to its afterimages."],
    ["Blaze","Fire","Blaze","720720 ff3812 fff673","The blade leaves a flowing mane of embers."],
    ["Void","Cosmos","Void","130932 a343ff ffe3fa","Fragments orbit the point of impact."],
    ["Blizzard","Ice","Blizzard","052857 16bfff d9fff6","Ice fractures in a fan of sharp lines."],
    ["Venom","Poison","Venom","330c4b 8bd523 f6ffd6","A second, toxic afterimage races behind the main cut."],
    ["Ritual","Arcane","Ritual","461468 ff4794 9dfbff","A trembling arc links the points of power."],
    ["Grove","Nature","Grove","003640 0ddca3 fff69b","Twin pairs of ribbons wind around the original trail."],
    ["Torrent","Water","Torrent","0b1764 1a9ff1 b6fff2","A second, broader wave of energy catches up to the strike."],
    ["Eclipse","Shadow","Eclipse","120821 8b2153 ffa685","The shadow of the cut hangs still until a delayed spark pierces it from within."]
  ]
  const list=[]
  score.forEach(([title,description,d,scaleTag],j)=>{
    for(let i=0;i<10;i++){
      const arcFlash=j>=16,variant=j*10+i
      const [tag,element,palette,colors,accent]=j>=25&&i===9?
        ['Eclipse','Shadow','Eclipse','05030b ef071e ffc399',"A black edge traps the crimson core. A delayed pressure wave breaks it into fragments."]:
        palettes[(arcFlash?10:0)+i]
      const duration=+(d*[1,.88,1.05,1.18,.92,1.06,.87,.96,1.1,1.2][i]).toFixed(3)
      list.push({id:1981+variant,cat:arcFlash?'sword-arts':'heavy-clashes',kind:'blade',short:title+' · '+tag,name:description+' '+accent,
        colors:colors.split(' ').map(c=>'#'+c),mods:[],size:1,energy:1,duration,loop:false,variant,element,scaleTag,
        inspiration:j>=25?'Spirit Arts':arcFlash?'Kinetic Blade':'Heavy Combat',palette})
    }
  })
  return list
}

// Paths are stored once. The blade head, the falling edge and each ejected
// particle then solve their positions directly from a single absolute clock.
export function blade(group,r){
  const variant=r.variant??((r.id||1981)-1981),j=Math.floor(variant/10),accent=variant%10
  const arcFlash=j>=16,spirit=j>=25,black=spirit&&accent===9
  const mode=['natural','cinematic','stylized','toon'].indexOf(r.style)
  const real=mode===0,film=mode===1,paint=mode===2,ink=mode===3
  const {sin,cos,hypot,sqrt,max,min,pow,imul,PI}=Math,tau=2*PI
  let seed=(r.seed??r.id??0)>>>0
  const rnd=()=>((seed=imul(1664525,seed)+1013904223>>>0)/4294967296)
  const random=(a,b)=>a+(b-a)*rnd()
  const color=r.colors.map(c=>new T.Color(c))
  const length=r.duration||2,turb=r.turbulence??1
  const k=(r.density??1)*(r.quality==='eco'?.49:r.quality==='ultra'?1.35:1)
  const lodFactor=[1,.82,.59,.405][r.lod]??1
  const mirror=accent===1||accent===4||accent===7||accent===9?-1:1
  const aspect=[1,.94,1.065,1.02,.92,1,.98,.89,1.05,1.1][accent]*(real?.91:1)
  const stretch=[1,1.07,.95,.91,1.03,1.08,.96,1.03,.96,1.01][accent]
  const shape=([x,y,z])=>[x*mirror*aspect,max(.035,y*stretch),z+(accent===1?x*.12:accent===5?-.14*x:0)]
  const presets=Object.fromEntries(Object.entries({shade:color[0],hue:color[1],hot:color[2],clock:0,tempo:length,
    breeze:new T.Vector2(),blast:turb,mode:Math.max(0,mode),arcFlash:arcFlash?1:0,eclipse:black?1:0,variant:accent}).map(([name,value])=>[name,{value}]))
  const common=`
    uniform vec3 shade,hue,hot;
    uniform float clock,tempo,blast,mode,arcFlash,eclipse,variant;
    uniform vec2 breeze;
    const float tau=6.28318530718;
    float sat(float a){return clamp(a,0.,1.);}
    float sq(float x){return x*x;}
    float hash(vec2 p){
      vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
      v+=dot(v,v.yzx+23.17);return fract((v.x+v.z)*v.y);
    }
    float grain(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    float fb(vec2 p){return .54*grain(p)+.28*grain(p*2.08+3.)+.18*grain(p*4.3);}
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float gate(){return smoothstep(0.,.017,clock)*(1.-smoothstep(.88,1.,clock));}
  `
  const draw=(name,attrs,index,order,vertex,frag,opts={})=>{
    if(!index.length)return
    const g=new T.BufferGeometry()
    for(const [key,[a,n]] of Object.entries(attrs))g.setAttribute(key,new T.Float32BufferAttribute(a,n))
    g.setIndex(index)
    const m=new T.ShaderMaterial({uniforms:presets,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      vertexShader:common+vertex,fragmentShader:common+frag.replace(/END/g,'\n#include <colorspace_fragment>\n'),...opts})
    const part=new T.Mesh(g,m)
    part.name=name;part.renderOrder=order;part.frustumCulled=false;group.add(part)
  }
  const lines={p:[],dir:[],uv:[],span:[],info:[],i:[]}
  const sp={p:[],uv:[],vel:[],span:[],info:[],i:[]}
  const c0=[0,2.14,0],low=[0,.09,.08]
  const chips={p:[],v:[],s:[],b:[],i:[]}
  function particle(origin,v,start,life,type,size,weight=1){
    const l=sp.p.length/3,phase=rnd(),rotation=rnd()
    if(type===2&&(film||real)){
      const n=chips.p.length/3,h=accent===4?2.16:1.04+phase*.84
      const verts=[[.13,h,.15],[1,-.14,.42],[.43,.17,-.87],[-.81,.03,-.21],[-.33,-.77,.16]]
      for(const local of verts){
        chips.p.push(...origin);chips.v.push(...v)
        chips.s.push(start,life,size,phase);chips.b.push(...local)
      }
      for(const i of [0,1,2,0,2,3,0,3,1,4,1,3,4,3,2,4,2,1])chips.i.push(n+i)
      return
    }
    for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      sp.p.push(...origin);sp.uv.push(x,y);sp.vel.push(...v)
      sp.span.push(start,life,type,size);sp.info.push(phase,rotation,weight,rndStatic)
    }
    sp.i.push(l,l+1,l+2,l,l+2,l+3)
  }
  const contacts=[]
  const rndStatic=rnd()
  // Timed impacts. Chips, dust, fireflies, directional splinters and rings
  // are separate ballistic laws in the particle shader below.
  function hit(at,point=c0,power=1,axis=[0,0,0],ground=point[1]<.35){
    const o=shape(point),strong=power>1.18
    contacts.push({at,point:o,power,ground})
    const charge=power*(real?.82:ink?1.13:1)
    particle([o[0],max(.24,o[1]),o[2]],[0,0,0],at-.015,.168,4,.83*charge,power)
    particle([o[0],max(.25,o[1]),o[2]],[0,0,0],at-.012,.245,6,.82*charge,1.)
    const strongStone=accent===3&&!arcFlash
    const mult=k*power*(real?.72:paint?.76:ink?.42:1.04)
    const gravity=[1,1.1,1,1.22,.97,.94,1.3,1,.94,1.1][accent]
    for(let i=0;i<Math.ceil((arcFlash?79:98)*mult);i++){
      const a=rnd()*tau,l=pow(rnd(),.71)
      const ny=ground?random(.09,1):random(-.83,1)
      const R=sqrt(max(0,1-ny*ny)),speed=(1.34+5.51*l)*sqrt(power)
      const velocity=[cos(a)*R*speed+axis[0]*2.62*mirror,ny*speed+axis[1]*2.36+(ground?1.46:1.12),sin(a)*R*speed*.69+axis[2]]
      const t=at+pow(rnd(),3)*.061,d=random(.14,.41)*gravity
      particle(o,velocity,t,d,0,random(.009,.029)*(ink?1.58:1),random(.7,1.37))
    }
    for(let i=0;i<Math.ceil((ground?20:7)*mult*(strongStone?1.57:1));i++){
      const a=tau*rnd(),v=random(1.3,4)*power
      const u=ground?random(1.1,5.3):random(.6,2.7)
      const radius=random(.026,.093)*power*(strongStone?1.32:1)
      particle(o,[cos(a)*v+axis[0]*mirror,u,sin(a)*v*.63],at+random(.0,.058),random(.25,.55),2,radius,random(.63,1.09))
    }
    const smoke=ground?25:arcFlash?7:13
    for(let i=0;i<Math.ceil(smoke*max(.5,mult));i++){
      const a=tau*rnd(),speed=random(.82,3.8)*sqrt(power)
      particle(o,[cos(a)*speed+axis[0]*mirror,ground?random(.41,2.1):random(-.6,.93),sin(a)*speed*.85],
        at+random(-.01,.082),random(.25,.59),1,random(.31,.77)*(strongStone?1.22:1)*charge,ground?1:.64)
    }
    if(arcFlash||strong||ground){
      for(let m=0;m<(arcFlash?2:1);m++)particle(o,[0,0,0],at+m*.062,ground?.32:.26,ground?5:7,charge*(m?1.18:1.64),1)
    }
    if(ground&&power>.66){
      const count=3+Math.floor(6*power)
      for(let n=0;n<count;n++){
        const a=tau*n/count+random(-.14,.14),l=random(.74,1.96)*sqrt(power)
        trace(at,.102,.016+power*.027,f=>{
          const u=l*f,s=a+.15*sin(16.*f+2.6*n)
          return [point[0]+u*cos(s),.038,point[2]+u*sin(s)]
        },3,.47,0,12)
      }
    }
    if((strong&&arcFlash)||spirit||ink){
      const n=ink?17:11
      for(let i=0;i<n;i++){
        const a=tau*(i+rnd()*.44)/n,size=random(.67,1.96)*power
        trace(at-.001,.105,random(.018,.054)*(ink?1.63:1),u=>{
          const l=(.16+.84*u)*size
          return [point[0]+cos(a)*l,point[1]+(ground?Math.abs(sin(a)):sin(a))*l,point[2]+.16*u]
        },2,.17,0,5)
      }
    }
    if(accent===9){
      particle([o[0],o[1],o[2]+.09],[0,0,0],at+.118,.13,4,.71*power)
      particle(o,[0,0,0],at+.12,.27,7,1.21*power)
    }
    if(accent===4||accent===0&&arcFlash){
      for(let i=0;i<10;i++){
        const a=random(.16,2.96),w=random(.81,1.42)*power
        trace(at,.12,i%2?.054:.025,u=>[point[0]+w*u*cos(a),point[1]+1.25*w*u*sin(a),point[2]+.33*u],2,.28,0,4)
      }
    }
  }

  function charge(p,from,to,size=1){
    const o=shape(p)
    particle(o,[0,0,0],from,max(.061,to-from),8,size)
    for(let i=0;i<Math.ceil((arcFlash?57:22)*k);i++){
      const a=rnd()*tau,d=random(.52,1.91)*size,f=rnd()
      particle(o,[cos(a)*d,sin(a)*d,random(-1,1)*size],from+f*(to-from)*.55,(1-.48*f)*(to-from),3,random(.012,.036)*(ink?1.42:1))
    }
  }

  function trace(at,drawTime,width,fn,role=0,decay=0,curl=0,count=42){
    const ph=rnd(),span=decay||((arcFlash?.312:.218)*(real?.66:ink?1.02:1.15))
    const brush=role===0||role===4
    const factor=brush?(ink?1:1.55):role===5?1:.95
    const steps=max(4,Math.round(count*factor*lodFactor))
    let prev=null
    for(let i=0;i<=steps;i++){
      const f=i/steps,taper=max(.0,sin(PI*f))
      const q=fn(f),z=sin(21*f+ph*17)*.011*taper*turb
      const p=shape(q)
      if(role===1||role===5){
        const scale=(role===5?.13:.041)*turb
        const jig=(role===5?random(-1,1):sin(f*13.+ph*26))*scale
        const y=curl*(.69+.45*sin(5.2*f+ph*8)),r=(accent===7?4.:1.)
        p[0]+=taper*(jig+.09*curl*cos(f*6.*r+ph))
        p[1]+=taper*(jig+y*cos(f*4.*r+ph*6.))
        p[2]+=taper*y*sin(f*4.*r+ph*6.)
      }
      if(brush){
        const teeth=sin(f*73+ph*31)+.44*sin(f*153+ph*6)
        const curve=sin(f*tau+ph*9)
        const depth=[.21,.49,.42,.94,.33,.23,.44,.73,.81,.56][accent]
        p[2]+=z+taper*(depth*curve+.15*teeth*turb)
        if(accent===4||accent===6||accent===1&&arcFlash)p[1]+=.12*teeth*taper*turb
        if(accent===3||accent===8)p[1]+=.37*taper*curve
      }
      const a=shape(fn(max(.0,f-.003))),b=shape(fn(min(1.,f+.003)))
      const x=b[0]-a[0],y=b[1]-a[1],zz=b[2]-a[2]
      const L=max(.00001,hypot(x,y,zz))
      const w=width*(role===3?1:real?.68:film?1:paint?1.22:1.31)
      const profile=[.94,.68,1.52,1.84,.93,.87,.61,1.11,1.74,1.26][accent]
      const edge=1+.13*sin(f*41+ph*19)+.066*cos(f*87+ph)
      const scale=role===3?(1.-.91*f):pow(taper,ink?.73:paint?.86:.62)*profile*edge
      const k0=lines.p.length/3
      for(let side of [-1,1]){
        lines.p.push(...p);lines.dir.push(x/L,y/L,zz/L);lines.uv.push(f,side)
        lines.span.push(at,drawTime,span,w*scale)
        lines.info.push(ph,role,1,curl)
      }
      if(prev!==null)lines.i.push(prev,prev+1,k0,prev+1,k0+1,k0)
      prev=k0
    }
  }
  function cut(start,dur,width,fn,hero=false){
    const w=width*(arcFlash?1.12:1)*(hero?1.16:1)
    const speed=(ink?.78:paint?1.09:real?.9:1.)*dur
    trace(start,speed,w,fn,hero?4:0,hero?.378:0,0,hero?64:44)
    const count=real?2:ink?2:paint?4:Math.min(7,3+Math.round(k*1.72))
    for(let i=0;i<count;i++){
      const l=(i%2===0?1:-1)*random(.58,1.48)*w
      const u=accent===6&&i%2?5:1
      trace(start+random(-.02,.043),speed*random(.85,1.22),w*random(.026,.12),fn,u,random(.083,.24),l,29)
    }
    if([5,8,7].includes(accent)||spirit&&hero){
      const d=accent===8?.064:.031
      trace(start+d,speed*(accent===8?1.23:.86),w*(accent===8?.47:.21),f=>{
        let p=fn(f),h=(accent===7?sin(tau*f*3):1)*w*1.34
        return [p[0]-.12,p[1]+h,p[2]-.26]
      },1,.24,accent===7?.46:.12,36)
    }
    if(accent===6||accent===1&&arcFlash){
      for(let i=0;i<2;i++)trace(start+i*.035,speed,.029,fn,5,.175,(i?1:-1)*.31,46)
    }
    const n=Math.ceil((ink?7:film?38:real?14:22)*k*(hero?1.48:1))
    for(let i=0;i<n;i++){
      const f=rnd(),o=shape(fn(f))
      const vertex=shape(fn(min(1,f+.007))),dx=vertex[0]-o[0],dy=vertex[1]-o[1],dz=vertex[2]-o[2]
      const v=random(.4,2.77)/max(.0001,hypot(dx,dy,dz))
      const launch=start+speed*f+random(.0,.05)
      const lift=accent===2?random(1.22,3.6):random(-.26,1.37)
      particle(o,[v*dx+random(-.81,.81),dy*v+lift,dz*v+random(-.73,.73)],launch,random(.12,.33),0,random(.009,.023)*(ink?1.94:1),.76)
      if(i%4===0&&!ink)particle(o,[v*dx*.4,lift*.48,v*dz*.4],launch,random(.16,.33),1,random(.17,.4),accent===2?.82:.41)
    }
  }
  // Each attack has its own beats. Control points are in local metres. The
  // first contact is deliberately offset from the crest of the last stroke.
  const quad=(a,b,c)=>u=>a.map((v,i)=>v*(1-u)**2+2*u*(1-u)*b[i]+u*u*c[i])
  const slash=(t,d,x,y,z,w=.23,h=.49)=>cut(t,d,w,f=>[x*(2*f-1),2.21+y*(2*f-1)+h*sin(PI*f),z+1.15*sin(PI*f)])
  const round=(t,d,angle,finish,h,rise,radius,w)=>cut(t,d,w,f=>{
    const a=angle+(finish-angle)*f
    return [radius*sin(a),h+rise*f+.31*cos(a),radius*.62*cos(a)]
  })
  const swing=(at=.12,power=1)=>cut(at,.22,.38*power,
    quad([-1.83,4.46,-.84],[2.28,4.19,.76],[0,.09,.08]),true)
  const lunge=(t,y,v=1,d=1)=>cut(t,.134,.18*v,quad([-2.8*d,y,-1.31],[.05,y+.18,.0],[2.51*d,y+.09,1.08]))
  const shower=(at,p=c0,n=12)=>{for(let i=0;i<n;i++){
    const a=tau*(rnd()+i)/n,r=1.46+1.75*rnd(),dx=cos(a)*r,dy=sin(a)*r,h=random(-1.25,1.25)
    trace(at+.041*rnd(),random(.075,.143),random(.013,.062),u=>[p[0]+dx*u,p[1]+dy*u,p[2]+h*u],2,.212,0,9)
  }}
  const leap=(at,d,height,phase)=>cut(at,d,.226,f=>{
    const a=f*tau*1.83+phase,R=1.09+sin(f*PI)*.91
    return [R*cos(a),.25+height*f,R*.79*sin(a)]
  })
  const crescent=(at,radius,polarity,x,thick,tilt=0)=>cut(at,.15,thick,f=>{
    const angle=(f-.5)*PI*1.23
    return [x+polarity*radius*(cos(angle)-.41)+tilt*sin(angle),2.44+radius*sin(angle),.45-.77*cos(angle)]
  },true)
  playBlade(j,{hit,cut,charge,trace,shower,quad,round,swing,slash,lunge,crescent,leap})
  // Camera-facing edges expand from the true 3D tangent. The signed
  // cross-section is kept in the fragment stage for antialiasing and ink.
  draw('Ostrze i smugi',{position:[lines.p,3],tangent3:[lines.dir,3],uv:[lines.uv,2],span:[lines.span,4],info:[lines.info,4]},lines.i,7,`
    attribute vec3 tangent3;
    attribute vec4 span,info;
    varying vec4 v,l;
    void main(){
      float t=clock-span.x;
      float age=(t-span.y*uv.x)/span.z;
      float f=sat(age);
      vec3 p=position;
      if(info.y!=3.){
        p.xz+=breeze*sq(f)*.027;
        p.y+=f*.082;
      }
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec3 along=normalize(mat3(modelViewMatrix)*tangent3);
      vec2 side=vec2(-along.y,along.x);
      float drift=sin(uv.x*13.+info.x*9.+clock*11.);
      float trail=1.-.49*f;
      float ww=span.w*uv.y*trail*(1.+.061*drift*blast);
      mv.xy+=side/max(.002,length(side))*ww*length(modelViewMatrix[0].xyz);
      v=vec4(uv,age,info.x);
      l=vec4(info.y,t,span.y,span.w);
      gl_Position=projectionMatrix*mv;
      if(t<-.012||t>span.y+span.z+.017)gl_Position=vec4(3.,3.,1.,1.);
    }`,`
    varying vec4 v,l;
    void main(){
      float q=v.x,x=v.y,age=v.z,seed=v.w,role=floor(l.x+.5);
      if(age<-.038||age>1.) discard;
      float a=smoothstep(-.037,.004,age)*(1.-smoothstep(.24,1.,age))*gate();
      float tip=1.-smoothstep(.0,.14,abs(age));
      vec2 coord=vec2(8.*q-clock*6.,x*2.7+seed*44.);
      float n=grain(coord);
      if(role==3.){
        float w=abs(x+(.5-n)*.46);
        float ember=exp(-19.*w*w);
        vec3 col=mix(vec3(.006,.004,.004),hue*1.14,ember*(1.-smoothstep(.01,.56,age)));
        gl_FragColor=vec4(col,a*(1.-smoothstep(.22,.97,w)));END
        return;
      }
      float core=role==0.||role==4.?1.:0.;
      float power=role==4.?1.21:1.;
      float warp=(n-.5)*.136;
      float band=abs(x+warp*blast);
      float grainy=grain(coord*vec2(1.13,3.8));
      ${lodFactor>.6?'grainy+=grain(coord*vec2(2.2,9.3))*.37;':'grainy+=.19;'}
      vec3 c;
      float alpha;
      if(mode<.5){
        float trail=smoothstep(.22,.89,grainy+.38*(1.-band));
        float glare=exp(-5.3*band);
        vec3 tint=mix(hue,vec3(.86,.91,.98),.54);
        c=mix(tint,hot,glare)*(.73+.23*tip);
        alpha=(1.-smoothstep(.06,.98,band))*trail*(.51+.39*glare);
      }else if(mode<1.5){
        float filament=exp(-17.*abs(x+.16+warp));
        float caustic=exp(-6.*band);
        float loose=smoothstep(.19,.89,grainy);
        float wake=caustic+filament+.32*tip;
        vec3 color=mix(shade,hue,.44+.44*loose);
        c=mix(color,hot,sat(wake*.72));
        c*=.81+1.98*wake+.54*grainy+1.69*tip;
        alpha=(1.-smoothstep(.13+.11*loose,.88+.1*n,band))*(.46+.47*loose+.42*wake);
        if(core>.5){
          float etch=abs(x-.52+.17*grainy);
          c+=hue*(.68+tip)*exp(-23.*etch);
          alpha+=.52*exp(-19.*etch);
        }
      }else if(mode<2.5){
        float brush=n*.19+grainy*.153;
        float bristles=smoothstep(.41,.72,grainy+sin(18.*x+.61*n)*.09);
        c=mix(shade,hue,smoothstep(.18,.93,1.-band+.33*brush));
        c=mix(c,hot,smoothstep(.56,.82,1.-band+brush*.5));
        alpha=(1.-smoothstep(.49+brush,.69+brush,band))*(.63+.37*bristles);
      }else{
        band=abs(x+.16*step(.61,n)*sin(q*14.));
        float aa=min(.062,max(.009,fwidth(band)));
        c=mix(shade,hue,1.-smoothstep(.57,.57+aa,band));
        c=mix(c,hot,1.-smoothstep(.19,.19+aa,abs(x+.07)));
        alpha=1.-smoothstep(.84,.84+aa,band);
      }
      // A broken leading edge, dragged pigment and a hairline reflection
      // run at different speeds along the blade. Filter subpixel lines.
      if(core>.5&&mode<2.5&&eclipse<.5){
        float u=q*5.2-clock*4.8+seed*11.;
        float curved=x+.15*(n-.5)+.086*sin(q*9.+clock*2.);
        float aa=clamp(fwidth(curved),.009,.41);
        float glint=1.-smoothstep(.006,.029+aa,abs(curved-.61));
        float stria=sin(curved*34.+2.1*grainy+u*.86)*.5+.5;
        float fiber=smoothstep(.74,.97,stria)*smoothstep(.23,.71,grainy);
        float edgeLight=glint*.041/(.041+aa)+.36*fiber*(1.-smoothstep(.62,.95,band));
        c+=mix(hue,hot,.76)*edgeLight*(mode<.5?.6:1.41)*(1.+tip);
        c*=.81+.22*grainy+.11*stria;
        alpha=sat(alpha*(.92+.11*fiber)+glint*.21*(1.-fwidth(q)));
        // A narrow displaced shadow separates specular threads from
        // the outer edge, including in bright exposures.
        float shadow=exp(-abs(curved+.43+.096*grainy)*23.);
        float groove=exp(-abs(curved-.14+.057*stria)*29.);
        c*=1.-.52*shadow;
        c+=hot*groove*.76;
        alpha=sat(alpha+.17*groove);
        float bleed=exp(-abs(curved+.68)*11.)*grainy;
        alpha+=bleed*.23;
      }
      if(core<.5){
        c=mix(hue,hot,(.41+.37*n)*(1.-.91*eclipse))*(mode==1.?1.89:1.);
        alpha=(1.-smoothstep(.13,1.,band))*(role==2.?1.:.77);
      }else if(eclipse>.5){
        float shadow=abs(x+.12)+.074*grainy;
        c=mix(shade*.44,hue*(mode==1.?3.:1.),1.-smoothstep(.12,.34,shadow));
        c+=hot*exp(-42.*abs(x+.14))*(mode==1.?2.:.62);
        c+=hue*exp(-21.*abs(shadow-.82))*(mode==1.?1.4:.6);
        alpha=1.-smoothstep(.74,.97,shadow);
      }
      if(mode==3.)a=step(.24,a)*(.83+.17*step(.61,a));
      if(role==5.)c+=hot*.78;
      if(core>.5&&mode<2.5){
        float nick=x+.24*(grainy-.5);
        float wire=exp(-49.*abs(abs(nick)-.68))+.64*exp(-61.*abs(nick-.19));
        float channel=smoothstep(.23,.81,abs(nick));
        if(variant==3.||variant==8.||variant==9.){
          c=mix(shade*.28,hue,channel)*(.61+grainy)+hot*(wire*1.76+tip*.34);
          alpha*=.74+.26*grainy;
        }else if(variant==2.){
          c=mix(shade,hue,smoothstep(.19,.62,grainy))+hot*(.46*wire+tip);
          alpha*=smoothstep(.21,.56,grainy+.16*(1.-band));
        }else if(variant==4.||variant==6.){
          alpha*=.42+.58*step(.39,grainy);c+=hot*wire*1.31;
        }else{
          c*=.53+.47*channel;c+=hot*wire;
        }
      }
      gl_FragColor=vec4(c*power,sat(a*alpha));END
    }`)
  // Three-dimensional chips spin about two axes until their first ground
  // impact. Solve the bounce time analytically, including when seeking.
  draw('Shards', {position:[chips.p,3],launch:[chips.v,3],timing:[chips.s,4],corner:[chips.b,3]},chips.i,8,`
    attribute vec3 launch,corner;
    attribute vec4 timing;
    varying vec3 vPos;
    varying vec2 vLife;
    void main(){
      float t=(clock-timing.x)/timing.y,u=sat(t),dt=u*timing.y*tempo;
      float s=timing.z*(1.-smoothstep(.72,1.,u)),phase=timing.w;
      float g=15.,h=max(.001,position.y);
      float impact=(launch.y+sqrt(sq(launch.y)+2.*g*h))/g;
      float after=max(0.,dt-impact);
      vec3 p=position;
      p.xz+=launch.xz*(min(dt,impact)*(1.-.19*min(dt,impact))+.26*after);
      p.y+=launch.y*dt-.5*g*dt*dt;
      if(after>0.)p.y=max(.0,after*((g*impact-launch.y)*.31-.5*g*after));
      p.y+=s*.64;
      p.xz+=breeze*.018*sq(dt);
      float roll=tau*phase+(dt-.84*after)*(6.43+phase*11.3);
      vec3 q=corner;
      q.xy=rot(roll)*q.xy;
      q.yz=rot(roll*.739)*q.yz;
      vPos=p+s*q;
      vLife=vec2(phase,u);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(vPos,1.);
      if(t<0.||t>1.)gl_Position=vec4(3.,3.,1.,1.);
    }`,`
    varying vec3 vPos;
    varying vec2 vLife;
    void main(){
      vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
      vec3 v=normalize(cameraPosition-vPos);
      float sun=sat(dot(n,normalize(vec3(-.72,1.,.51))));
      float rim=pow(sat(1.-dot(n,v)),2.);
      float spark=pow(sat(1.-vLife.y),2.3);
      vec3 stone=mix(vec3(.017,.016,.018),vec3(.18,.15,.13),.71*sun+.29*vLife.x);
      vec3 shard=mix(shade,hue,.19+.61*sun)+hot*rim*.53;
      vec3 c=arcFlash>.5||variant==4.?shard:stone;
      c+=hue*spark*(.22+rim*.98);
      gl_FragColor=vec4(c,gate());END
    }`)
  draw('Recoil, debris and pressure wave',{position:[sp.p,3],velocity:[sp.vel,3],uv:[sp.uv,2],span:[sp.span,4],info:[sp.info,4]},sp.i,6,`
    attribute vec3 velocity;
    attribute vec4 span,info;
    varying vec4 v,l;
    void main(){
      float t=(clock-span.x)/span.y,u=sat(t),kind=span.z,sz=span.w;
      float dt=u*span.y*tempo;
      float k=info.x,phase=info.y,alpha=1.-smoothstep(.47,1.,u);
      float a=k*tau;
      vec3 p=position,vel=velocity;
      vec2 px=uv*sz;
      vec3 q=vec3(0.);
      if(kind<.5||kind==2.){
        float gravity=kind==2.?14.6:8.;
        float age=dt*(1.-.24*u);
        p+=vel*age;
        p.y-=.5*gravity*dt*dt;
        vel.y-=gravity*dt;
        p.xz+=breeze*sq(dt)*(kind==2.?.024:.143);
        if(p.y<.021){
          p.y=.028+min(.26,-.26*p.y);
          vel.y=abs(vel.y)*.27;
          alpha*=.48;
        }
        if(variant==3.&&arcFlash>.5){
          p.xz=rot(dt*1.88)*p.xz;
          p.y+=dt*dt*2.7;
        }
        if(kind==2.)px=rot(a+dt*(6.+13.*phase))*uv*sz*vec2(.78,1.3);
      }else if(kind==1.){
        p+=vel*dt*(1.-.46*u);
        p.y=max(.048,p.y+.54*dt*dt);
        p.xz+=breeze*.2*dt*dt;
        px=rot(a+u*(phase-.5)*2.)*px*(.29+1.1*u);
        alpha*=smoothstep(.0,.16,u);
      }else if(kind==3.){
        p+=vel*sq(1.-u);
        p.xz+=.033*breeze*(1.-u);
        vel=-vel*2.;
        alpha=sin(3.141593*u);
      }else if(kind==4.){
        px*=1.24-.72*u;
        alpha*=1.-smoothstep(.14,.83,u);
      }else if(kind==5.||kind==7.){
        float r=sz*(1.-pow(1.-u,2.4));
        if(kind==5.)q=vec3(uv.x*r,.007,uv.y*r);
        px=kind==5.?vec2(.0):uv*r;
        alpha*=smoothstep(.0,.07,u);
      }else if(kind==6.){
        px=rot((phase-.5)*.23)*(px*vec2(2.43,.151));
      }else{
        px*=.43+.64*u;
        alpha=sin(3.141593*u);
      }
      vec4 mv=modelViewMatrix*vec4(p+q,1.);
      if(kind==0.||kind==3.){
        vec2 speed=(mat3(modelViewMatrix)*vel).xy;
        float L=length(speed);
        vec2 dir=speed/max(L,.001);
        float len=sz*(1.+min(10.,1.24*L))*(1.-.69*u);
        px=dir*uv.x*len+vec2(-dir.y,dir.x)*uv.y*sz*(1.-.42*u);
      }
      mv.xy+=px*length(modelViewMatrix[0].xyz);
      v=vec4(uv,u,kind);
      l=vec4(k,phase,alpha*info.z*gate(),dt);
      gl_Position=projectionMatrix*mv;
      if(t<0.||t>1.)gl_Position=vec4(3.,3.,1.,1.);
    }`,`
    varying vec4 v,l;
    void main(){
      vec2 p=v.xy;
      float u=v.z,kind=floor(v.w+.5),k=l.x,phase=l.y,a=l.z,d=length(p);
      vec3 col=vec3(.0);
      if(kind==0.||kind==3.){
        float streak=length(vec2(p.x-clamp(p.x,-.54,.48),p.y));
        float core=1.-smoothstep(.0,.49,streak);
        vec3 tone=arcFlash>.5?hue:mix(hue,vec3(1.,.51,.116),.53);
        col=mix(tone,hot,.35+.65*core);
        col*=mode==1.?1.59+2.86*core:1.;
        a*=mode==3.?1.-step(.89,abs(p.x)+abs(p.y)):1.-smoothstep(.04,1.,d);
        a*=.84+.16*cos(clock*47.+k*71.);
      }else if(kind==1.){
        if(d>1.)discard;
        float n=fb(3.13*p+vec2(k*67.,u*.71));
        float strength=sat(.78-d+(n-.42)*.83);
        if(mode==3.)strength=.53*step(.31,strength);
        if(mode==2.)strength=smoothstep(.13,.74,strength);
        vec3 dust=mix(vec3(.073,.057,.044),vec3(.316,.252,.197),n);
        vec3 energy=mix(shade*.76,hue,n*n*.43);
        col=mix(dust,energy,.19+.76*arcFlash);
        if(variant==2.)col+=hue*strength*sq(1.-u)*1.6;
        a*=strength*(mode==1.?.84:.68);
      }else if(kind==2.){
        float chisel=abs(p.y+p.x*.18)+.42*abs(p.x);
        if(chisel>.94||abs(p.x+.14*p.y)>.78)discard;
        float light=.48+.51*abs(sin(k*35.+u*12.));
        float face=step(-.25,p.x+p.y*.57);
        col=mix(vec3(.031,.026,.022),vec3(.24,.194,.151),light*face);
        col+=hue*step(.66,chisel)*sq(1.-u);
        if(arcFlash>.5||variant==4.)col=mix(shade,hue,.22+.61*light*face)+hot*.62*step(.77,chisel);
        if(mode==3.&&chisel>.68)col=shade*.31;
      }else if(kind==5.||kind==7.){
        float n=grain(vec2(atan(p.y,p.x)*4.7,k*33.));
        vec2 axis=p/max(d,.001);
        float erosion=fb(axis*4.73+vec2(k*27.,u*2.13));
        float veil=grain(axis*19.+p*11.41+4.57*erosion);
        float ring=abs(d-.78+.13*(erosion-.5)+.063*(veil-.5));
        float w=.021+.16*(1.-u);
        float detail=1.-smoothstep(.0,.008+fwidth(d),abs(ring-.069-.095*(1.-u)));
        float lace=exp(-abs(ring-.047*erosion)*77.)*veil;
        a*=sat(1.-smoothstep(.0,w,ring)+detail*.54*smoothstep(.14,.83,n)+lace*.64);
        a*=smoothstep(.13,.64,.33*veil+.67*erosion);
        col=mix(hue,hot,.31+u*.36+detail*.29);
        if(arcFlash<.5){col=mix(col,vec3(.41,.35,.29),.72);a*=.56;}
        if(mode==1.)col*=1.03+.69*lace;
      }else{
        float center=exp(-d*(kind==6.?6.5:5.7));
        float radial=1.-smoothstep(.0,1.,d);
        float star=pow(sat(1.-abs(p.x*p.y)*14.-d*.96),4.);
        col=mix(hue,hot,sat(center*3.+star))*((mode==1.)?2.+9.*center:1.);
        a*=mode==3.?step(.13,star+center):sat(.33*radial+2.18*center+star);
      }
      if(a<.003)discard;
      gl_FragColor=vec4(col,sat(a));END
    }`)
  const impact=contactVolume(group,r,contacts,voxelNoise(rnd))
  return (time,wx=0,wz=0)=>{
    impact?.(time/length,wx,wz)
    group.visible=time>=0&&time<length
    presets.clock.value=max(0,min(time/length,1))
    presets.breeze.value.set(wx,wz)
  }
}

// Both the visual emitter and the director read the same contacts. In the
// director pass geometry operators are inert, so no simulation is needed.
export function bladeContacts(s){
  const variant=s.variant??s.id-1981, result=[]
  const mirror=[1,4,7,9].includes(variant%10)?-1:1
  playBlade(Math.floor(variant/10),{
    hit(at,point,power=1,axis=[0,0,0],ground=point[1]<.35){
      const x=mirror*(axis[0]||Math.max(-1,Math.min(1,point[0]/3)))
      const y=ground?-1:axis[1]||0
      result.push({at,power,ground,x,y})
      if(variant%10===9&&power>=1)result.push({at:at+.118,power:power*.46,ground:false,x:-x,y:-y})
    }
  })
  return result
}
function playBlade(j,tools){
  const skip=()=>{}
  const {hit,cut=skip,charge=skip,trace=skip,shower=skip,quad=skip,round=skip,
    swing=skip,slash=skip,lunge=skip,crescent=skip,leap=skip}=tools
  const {PI,cos,sin}=Math,tau=2*PI
  const c0=[0,2.14,0],low=[0,.09,.08]
  switch(j){
    case 0:
      charge([-1.83,4.46,-.84],0,.15,.65);swing()
      hit(.336,low,1.53,[.11,0.,.6]);break
    case 1:
      round(.043,.236,-1.67,1.67,2.52,-.72,2.89,.36)
      hit(.179,c0,.87,[1,0,0]);round(.319,.182,1.8,-1.67,1.44,-1.21,2.64,.27)
      hit(.49,[-2.49,.18,0],.86,[-1,0,0]);break
    case 2:
      slash(.025,.107,-1.2,-.53,0,.117,.18);hit(.131,c0,.55,[-1,0,0])
      cut(.18,.212,.27,quad([-.95,.36,-.17],[.13,1.29,1.13],[1.68,3.98,-.38]));hit(.289,c0,.91,[.49,.78,0]);break
    case 3:
      cut(.05,.17,.27,quad([-.79,4.16,-.52],[.45,3.06,1.2],low))
      hit(.211,low,.86);cut(.209,.145,.18,quad([0,.09,.12],[1.13,2.97,.94],[.74,3.01,.12]))
      cut(.376,.15,.42,quad([.74,3.01,.12],[-.83,2.51,.64],low),true)
      hit(.521,low,1.68);break
    case 4:
      for(let i=0;i<3;i++){
        const a=i*.147+.033,y=i===0?1.18:i===1?3.11:2.18
        cut(a,.123,i===2?.23:.12,quad([-2.96,y,-1.3],[.23,1.96,.14],[1.75,2.13,.77]),i===2)
        hit(a+.118,[1.75,2.13,.77],.51+i*.21,[1,0,0])
      }break
    case 5:
      slash(.054,.16,2.13,-1.24,0,.221,-.22)
      hit(.133,c0,.81,[.76,.34,0]);slash(.237,.164,-2.36,-1.71,.15,.26,.4)
      hit(.319,[0,2.53,.1],1.01,[-.74,.35,0]);break
    case 6:
      for(let i=0;i<4;i++){
        const x=i*.77-2.36
        cut(.03+i*.076,.14,.12+.048*i,f=>[x+sin(PI*f)*1.01,.43+2.55*f,cos(f*PI)*1.27])
      }
      hit(.337,[.96,1.68,.21],1.17,[1,0,0]);hit(.399,[1.25,.1,.2],1.05,[.67,0,0]);break
    case 7:
      cut(.044,.27,.235,f=>[2.26*sin(f*PI*1.55),2.43+1.4*cos(f*PI*1.55),.64-f*1.72])
      cut(.32,.147,.258,quad([-2.22,2.66,-1.04],[.55,.18,.49],[1.2,2.34,.63]));hit(.43,[.88,1.86,.34],.93);break
    case 8:
      hit(.05,[-2.07,.05,-.56],.65)
      cut(.047,.23,.157,quad([-2.07,.17,-.59],[-3.16,4.93,.75],[.69,4.67,.17]))
      cut(.31,.168,.34,quad([.69,4.67,.17],[2.17,4.3,.73],[.71,.079,.26]),true)
      hit(.475,[.71,.079,.26],1.33);break
    case 9:
      for(let i=0;i<4;i++){
        const y=1.44+i*.38,d=i%2?1:-1,t=.022+i*.112
        cut(t,.11,.11,quad([-1.52*d,y-.5,.36],[.01,y+.18,1.05],[1.56*d,y+.25,-.37]))
        hit(t+.06,[.23,y,.85],.42,[d,0.,0.])
      }lunge(.478,2.25,.78);hit(.57,[1.48,2.19,.65],.69);break
    case 10:
      slash(.048,.15,2.23,-.83,0,.21,.03);slash(.06,.099,-1.42,-.93,.38,.175,.1)
      hit(.146,c0,1.06,[-.2,1,0]);swing(.306,1.03);hit(.52,low,1.22);break
    case 11:
      round(.014,.274,-2.54,3.76,1.41,1.73,2.74,.22)
      round(.283,.291,3.76,10.43,3.14,-2.86,3.14,.36)
      hit(.399,[0,2.21,1.25],.89,[1,0,0]);hit(.56,[-2.26,.09,-.59],1.19);break
    case 12:
      cut(.022,.234,.14,quad([-2.72,.13,.62],[-.27,.1,.53],[.44,.15,.04]))
      hit(.21,[.05,.12,.17],.81,[1,0,0])
      cut(.24,.215,.257,quad([.35,.17,.19],[2.42,1.75,.71],[.38,3.41,0]))
      hit(.379,[1.38,2.18,.27],.84,[0,.64,0]);break
    case 13:
      for(let i=0;i<4;i++)hit(.061+.073*i,[-2.48+.66*i,.09,-.12],.39,[-.93,0,0])
      cut(.022,.287,.138,quad([-2.75,.13,-.41],[-1.85,.04,.48],[0,.09,.08]))
      cut(.296,.203,.36,quad(low,[2.72,1.41,.84],[1.77,4.56,-.52]),true)
      hit(.411,[1.63,2.23,.29],1.06,[.71,.94,0]);break
    case 14:
      for(let i=0;i<3;i++){
        const x=i*1.05-.96,t=.035+i*.134
        cut(t,.169,.087,quad([-3.37,3.76+i*.49,-1.2],[x-1,2.68,.04],[x,.07,.53]))
        hit(t+.162,[x,.07,.53],.7+i*.15,[.83,0,0])
      }break
    case 15:
      cut(.045,.362,.154,f=>[-2.74+4.57*f,2.3+sin(f*PI*3.35)*(.87+f*.42),.63*cos(f*tau*2)])
      round(.278,.185,-1.7,2.56,2.,-.37,1.59,.18)
      hit(.46,[1.63,1.46,-.74],1.15,[.91,-.22,0]);break
    case 16:
      slash(.052,.126,2.47,-1.71,.15,.25,-.16);slash(.17,.117,-2.48,-1.74,0,.24,.21)
      slash(.315,.12,3,.18,.28,.31,.05);charge(c0,.29,.514,.73);hit(.511,c0,1.28);shower(.51);break
    case 17:
      leap(.033,.319,4.15,0);leap(.09,.31,4.14,PI)
      charge([0,4.35,0],.22,.433,.72)
      cut(.437,.153,.44,quad([0,4.6,.12],[-1.25,3.6,.91],low),true)
      hit(.586,low,1.62);break
    case 18:
      charge([-1.89,2.19,0],.001,.173,.78);slash(.166,.098,2.98,.12,.26,.176,.0)
      for(let i=0;i<7;i++){
        const a=i*2.39
        cut(.34+i*.028,.059,.128,quad([-2.64*cos(a),2.22-1.91*sin(a),-.13],[.38,2.23,.34],[2.64*cos(a),2.22+1.91*sin(a),.17]))
      }hit(.552,c0,1.09);break
    case 19:
      cut(.043,.181,.227,u=>[-1.49+sin(u*PI)*.94,.37+3.99*u,0])
      for(const s of [-1,1])trace(.082,.154,.054,quad([-1.52,2.26+s*1.96,0],[-2.1,2.26+s,.04],[-2.73,2.26,0]))
      charge([-2.74,2.27,0],.06,.312,.79)
      for(let i=-1;i<=1;i++)cut(.301+i*.031,.167,.179,quad([-2.69,2.26,.14],[.47,2.47+i*1.47,.31],[2.16,2.17+i*.21,.48]),!i)
      hit(.48,[2.16,2.18,.48],1.19,[.5,0,0]);break
    case 20:
      hit(.052,low,.9);crescent(.062,1.96,-1,0,.36,-.27)
      cut(.155,.157,.266,quad(low,[.41,1.89,.91],[0,3.66,0]));hit(.299,[0,3.66,0],.81)
      for(const s of [-1,1])cut(.379,.168,.3,quad([s*2.84,1.11,0],[s*1.17,4.52,.47],[0,3.14,.44]))
      hit(.539,[0,3.14,.44],1.27);shower(.536,[0,3.14,.44]);break
    case 21:
      for(const s of [-1,1])for(let i=-1;i<=1;i++)
        cut(.009+.123*(s+1)+.047*(i+1),.141,.186,quad([-s*1.87+i*.57,4.02,-.26],[s*.55+i*.57,2.19,.84],[s*1.87+i*.57,.32,.11]))
      hit(.163,c0,.67);hit(.413,c0,1.13);break
    case 22:
      for(let i=0;i<7;i++){
        const a=i*tau/7
        cut(.054+i*.054,.155,.143,f=>{
          const d=2.14*sin(PI*f),w=a+f*PI/3.5
          return [d*cos(w),2.37+d*sin(w),-.44*cos(f*tau)]
        })
      }
      charge(c0,.361,.543,1.09);hit(.554,c0,1.14);break
    case 23:
      charge([-2.7,2.13,0],.013,.216,.88)
      for(const s of [-1,1])cut(.2,.213,.174,f=>{
        const a=tau*2.4*f,r=s*(1.07-.93*f)
        return [-2.7+4.79*f,2.16+sin(a)*r,cos(a)*r]
      })
      lunge(.296,2.14,1.66);hit(.435,[2.14,2.14,.52],1.09,[.67,0,0]);shower(.53,[2.,2.15,.42]);break
    case 24:
      for(let i=0;i<6;i++){
        const x=(i-2.5)*.8,t=.032+i*.054
        cut(t,.147,.139,quad([x-1.25,4.97,-.46],[x-.23,2.39,.31],[x,.12,.07]))
        hit(t+.146,[x,.12,.07],.57,[.5,0,0])
      }
      swing(.407,1.15);hit(.62,low,1.69);break
    case 25:
      for(let i=0;i<12;i++){
        const a=i*tau/12
        trace(.007+i*.016,.271,.101,f=>{const b=a+f*1.7,d=(1-f)*2.65;return [d*cos(b),2.4+.84*d*sin(b),.92*sin(b*2)]},0,.206)
      }
      charge(c0,.125,.487,1.3)
      hit(.486,c0,1.56);shower(.487,c0,23)
      round(.53,.163,.02,tau,2.19,.11,3.24,.226);break
    case 26:
      crescent(.058,1.81,-1,-1.05,.234);crescent(.168,1.81,1,1.07,.24)
      charge(c0,.18,.362,.91)
      crescent(.346,2.29,1,.28,.72,1.12)
      hit(.512,[.11,.064,0],1.28);shower(.424);break
    case 27:{
      const pts=[[-2.82,.81,-.15],[1.83,3.61,.14],[-1.72,2.8,-.52],[2.41,.77,.71]]
      for(let i=0;i<3;i++){
        const a=pts[i],b=pts[i+1]
        cut(.061+i*.133,.096,.192,quad(a,[.17,b[1]+.41,.72],b))
        hit(.151+i*.133,b,.54+i*.151)
      }
      slash(.469,.092,2.46,.14,.13,.31);break
    }
    case 28:
      for(const s of [-1,1])cut(.042+.068*(s+1),.28,.174,f=>[2.36*sin(f*tau),2.33+s*1.5*sin(f*tau)+.49*cos(f*tau),1.24*cos(tau*f)])
      cut(.408,.162,.48,quad([0,4.67,.31],[.42,2.22,1.12],low),true)
      hit(.54,c0,1.39);break
    case 29:
      crescent(.017,1.79,-1,-.38,.384,.91)
      slash(.17,.115,1.79,-1.04,.02,.168,.0);slash(.289,.113,2.21,.84,.16,.193,.11)
      cut(.383,.134,.347,quad([-.39,4.47,.24],[.14,2.13,.57],[.31,.37,.11]),true)
      hit(.47,c0,1.04);break
    case 30:
      cut(.029,.371,.342,f=>[-2.39+4.86*sin(PI*f),2.26+sin(tau*f)*1.66,-1.68*cos(tau*f)],true)
      hit(.215,[2.43,2.28,1.57],.88)
      crescent(.38,2.09,-1,-.44,.395,-.7)
      hit(.537,[-1.34,2.46,-.43],1.11);break
    case 31:
      for(let i=0;i<8;i++){
        const a=i%2?1:-1,b=sin(i*4.82)*1.84
        slash(.012+i*.058-.002*i*i,.101,a*(2.94-.12*i),b,.19*i-.6,.129+.012*i,.17)
      }
      charge(c0,.231,.52,1.42)
      crescent(.419,2.24,1,0,.68,-1.14)
      hit(.546,c0,1.72);hit(.619,low,1.01);shower(.551,c0,27);break
  }
}
