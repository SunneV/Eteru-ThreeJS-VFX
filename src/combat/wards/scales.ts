import {Vector3 as Vector} from 'three'
import {stream} from '../plan.js'
import {breakUniforms,brokenMaterial,brokenPair} from './broken.js'
import {chips,solid} from './pieces.js'

// Break: a wall of bronze scales that overlap like those of a pangolin. They
// are not there until something comes: then they slam shut over the contact,
// ring, and open again. The first blow tears some of them out for good.
const palette=['#4a1a08','#ff9226','#ffe9a6']

// A pointed scale, longer than wide, with its keel off the middle.
function scale(rng,x,y,w,h,turn,extra){
  const c=Math.cos(turn),s=Math.sin(turn),skew=(rng()-.5)*.24
  const at=(u,v)=>[x+(u*c-v*s),y+(u*s+v*c)]
  const poly=[[-.52,.5],[-.98,.16],[-.86,-.3],[-.44,-.74],[skew*.4,-1],[.44,-.74],[.86,-.3],[.98,.16],[.52,.5],[0,.62]]
    .map(([u,v])=>at(u*w*(.94+.12*rng()),v*h*(.95+.1*rng())))
  return {poly,apex:at(skew*w*.5,-.12*h),crest:.045+.05*rng(),...extra}
}

// Three ways to build a shield, not one wall with three colours.
const layouts=[
  // Rows of a heater shield, broad above and pointed below.
  (rng,R)=>{
    const out=[],rows=6+Math.floor(rng()*2)
    for(let j=0;j<rows;j++){
      const v=j/(rows-1),half=R*(.93-.62*v*v)*(j?1:.8),n=Math.max(1,Math.round(half*2/(R*(.36+.05*rng()))-(j%2)*.4))
      for(let i=0;i<n;i++){
        const u=n>1?i/(n-1)*2-1:0,w=half/n*1.24
        out.push(scale(rng,u*(half-w*.6),R*(1.06-2.02*v)+(rng()-.5)*.06-Math.abs(u)*-.1*R,w,R*.27*(.9+.25*rng()),u*.22+(rng()-.5)*.12,{lift:.03*(rows-j)-.05*Math.abs(u)}))
      }
    }
    return out
  },
  // A pine cone seen from its tip: small scales inside, large ones outside.
  (rng,R)=>{
    const out=[],n=30+Math.floor(rng()*10),turn=rng()*6.28,squash=.86+.1*rng()
    for(let i=n-1;i>=0;i--){
      const u=Math.sqrt((i+.35)/n),a=turn+i*2.39996,r=R*.94*u**1.08,s=R*(.13+.17*u)*(.9+.2*rng())
      out.push(scale(rng,Math.cos(a)*r*squash,Math.sin(a)*r*1.08,s*.86,s*1.25,a+Math.PI/2,{lift:.15*(1-u)}))
    }
    return out
  },
  // Two folded wings that meet at a spine of small plates.
  (rng,R)=>{
    const out=[],n=9+Math.floor(rng()*3)
    for(const side of [-1,1])for(let layer=0;layer<2;layer++)for(let i=0;i<n;i++){
      const v=i/(n-1),reach=R*(layer?.52:1)*(1-.45*Math.abs(v-.3)-.25*v),y=R*(.98-1.62*v)
      const lean=side*(1.02-.62*v)
      out.push(scale(rng,side*reach*.52,y-.16*R*(1-v),R*.125*(1+.2*rng()),reach*.58,lean+Math.PI*0,{lift:.02*i/n+layer*.05}))
    }
    for(let i=0;i<5;i++)out.push(scale(rng,(rng()-.5)*.04,R*(.86-.4*i),R*.15,R*.25,0,{lift:.13}))
    return out
  }
]

export function createScales(root,{seed,radius,compact}:{seed:number,radius:number,compact:boolean,shape?:unknown,turn?:number}){
  const rng=stream(seed,175),plates=layouts[Math.floor(rng()*layouts.length)](rng,radius)
  const pieces=[...plates,...chips(rng,compact?20:80,.028)]
  const place=(x,y,z)=>new Vector(x,y,z-.2*(x*x+.6*y*y)/radius)
  const geometry=solid(pieces,{place,thickness:.03,rng,rim:()=>true})
  const uniforms=breakUniforms(palette,seed%97)
  uniforms.span.value=radius*1.3
  const material=brokenMaterial(uniforms,{
    depthWrite:true,
    settle:`
      // Scales are drawn to the blow and stack up over it, then rattle.
      float snap=wave.y;
      float ring=exp(-wave.z*6.5)*sin(wave.z*(38.+16.*dice.x)+dice.y*6.28);
      vec3 to=hole-hub;to.z=0.;
      float idle=.5+.5*sin(clock*1.3+dice.x*6.28);
      vec3 hinge=normalize(cross(n,to+vec3(.001,.002,0.)));
      arm=tumble(hinge,-(.16+.10*dice.x)*(1.-min(1.,snap*2.2))+.07*ring+.05*idle)*arm;
      home+=to*.26*snap*(1.-.5*d);
      home.z+=.05*snap*(1.-d)*dice.y-.16*snap*exp(-d*d*6.)+.012*ring;
      loose=smoothstep(.0,.3,damage*(1.25-d)-dice.x*.5);
    `,
    launch:`
      vec2 out2=hub.xy/max(.05,length(hub.xy));
      float far=min(1.,d);
      if(kind.x>2.5){
        start=max(after,strikes[0].w<9.?strikes[0].w:-1.);
        float a=dice.x*6.2832;
        base.xyz+=frame*vec3(cos(a),sin(a),.1)*dice.y*.3*span;
        push=vec3(cos(a),sin(a),0.)*(.6+4.*dice.z*dice.z)+vec3(0.,1.4*dice.w,.8+3.*dice.y);
        spin=30.*dice.w+8.;
      }else{
        // The first blow already costs scales near the contact.
        if(knocked>=0.&&dice.w*.8+d*.75<.52){start=knocked;delay=.02+.03*dice.x;}
        else delay=.05+wait+.16*far+.045*dice.x;
        push=vec3(out2*(1.+4.6*sq(dice.y))*(1.2-.6*far),mix(-1.6-4.4*dice.z,2.6,step(.76,dice.w))*(1.15-.8*far));
        push.y+=1.+2.4*dice.x;
        spin=3.+13.*dice.z;
      }
    `,
    matter:scaleMatter
  })
  const {panel,shards}=brokenPair(root,geometry,material,4)
  return {panel,shards,uniforms,geometry,material}
}

// Dark bronze: it shows the lamps, not a colour of its own. The heat sits in
// the engraved keel and on the worn edge.
const scaleMatter=`
  vec3 wave=waves(rest);
  float dist=off(rest,hole,slit)*span;
  float wear=noise(rest.xy*17.+seed),fine=noise(rest.xy*58.+roll.x*20.);
  float bent=1.-smoothstep(0.,.022,gap);
  vec3 m=normalize(n+bevel*bent*.9+vec3(wear-.5,fine-.5,0.)*.16);
  float mirror=hall(reflect(-toEye,m)),edgeOn=pow(1.-abs(dot(m,toEye)),3.);
  // Solid from the contact outwards, torn at the front, a ghost before.
  float here=clamp(wave.x*2.6,0.,1.);
  here=smoothstep(.12,.62,here+.35*(wear-.5));
  float whole=max(here,flying);
  whole=max(whole,strain*step(0.,after));
  float heat=(wave.x*(1.1-.55*dist)+strain*.75)*(.35+wear)+loose*.3*wear*(.7+.3*sin(clock*7.+roll.x*40.))+flying*.5*wear*exp(-max(0.,after)*2.2);
  float lit=lampAt(m)*(wave.x*2.2+strain);
  // Chevrons and a keel, cut into the metal.
  float cut1=abs(fract(gap*21.+roll.y*.4)-.5);
  float engraved=smoothstep(.13,.04,cut1)*step(.02,gap)*smoothstep(.125,.05,gap);
  vec3 vein=heated(heat*1.05,deep,body,pale);
  float rimLine=1.-smoothstep(.0,.005+fwidth(gap)*1.2,gap);
  if(sort.x>2.5){
    light=vein*1.2+pale*mirror;cover=1.;
  }else{
    vec3 metal=deep*(.05+.22*wear*fine)+mix(body,pale,.35)*mirror*mirror*(.22+.5*fine)+body*edgeOn*.12;
    metal+=mix(body,pale,.45)*lit*(.5+.8*fine);
    // Heat sits in the engraving and gnaws at the edge, never an even outline.
    float worn=smoothstep(.3,.75,wear+.3*fine);
    vec3 solid1=metal+vein*(engraved*(.10+1.5*heat)*worn+rimLine*(.10+1.9*heat*worn+.6*mirror)+bent*heat*.35);
    if(sort.x>1.5)solid1=metal*.6+vein*(.10+heat)*worn;
    // A ghost: only where a lamp runs along an edge.
    float seam=rimLine*smoothstep(.25,.9,mirror+.5*edgeOn)*worn;
    light=mix(mix(body,pale,.5)*seam*.5,solid1,whole);
    cover=mix(seam*.3,.97,whole);
    if(cover<.03)discard;
  }
`
