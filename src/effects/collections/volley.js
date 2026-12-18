import {compression,impulseChart} from '../ballistics/compression.js'
import * as T from 'three'
import {shotPlan,hasTarget,guided,blades,LIMIT,flightCurve} from '../ballistics/plan.js'
import {makeField} from '../ballistics/field.js'
import {fletch} from '../ballistics/arrows.js'
import {arsenalDefaults} from '../ballistics/catalog.js'

// Named missile designs, each available as a single cast or a formation.
// Every record is self-contained so a saved module can run without the catalogue.
export function volleyCatalog(){
  const designs=[
    ["Ember Arrow","Fire","Vanguard","93210a ff5a16 fff2af","A burning arrowhead leaves a curved trail of red-hot sparks."],
    ["Volcanic Heart","Fire","Original","5e0906 ff3d0c ffce55","A ball of molten rock splashes apart on impact."],
    ["Tidal Lance","Water","Elemental","04304b 118ddc bffbff","A dense jet of water leaves a twisting wake."],
    ["Pearl of the Deep","Water","Arcane","05303f 11b8c2 a0ffed","A pulsing drop of water releases a spreading ring of energy."],
    ["Breeze Blade","Air","Kinetic","567d83 a5e6e3 f6ffed","A spinning blade cuts through the air, leaving a faint streak."],
    ["Call of the Gale","Air","Elemental","2b3c53 97c6ec edffff","A spear of wind draws a spiral of air in its wake."],
    ["Mountain Fist","Earth","Vanguard","312423 ac6d42 ffca76","A boulder fractures into a cloud of rock chips."],
    ["Basalt Spike","Earth","Elemental","26232b b35225 ffb855","Light glows through cracks in a dark shard of basalt."],
    ["Winter’s Point","Ice","Vanguard","12407a 64c8ff efffff","A solid shard of ice shatters in a cold flash."],
    ["Frostglass","Ice","Arcane","094b69 5ee4fa ffffff","A blade of ice spins in a halo of frost."],
    ["Storm Needle","Lightning","Kinetic","241a83 777aff dafcff","Flickering arcs of electricity run along a slender projectile."],
    ["Lightning Core","Lightning","Original","1241a1 38afff f0faff","An electric charge collapses in a brief white flash."],
    ["Gates of Dawn","Light","Golden Arsenal","a24a06 ffab1c fff3c2","Golden gates open in midair and launch enchanted swords."],
    ["Zenith Star","Light","Original","af681c ffd475 fdfddc","A blazing star bursts into a shower of gold flecks."],
    ["Nightmare Dagger","Shadow","Vanguard","110c20 7538bc dda1ff","A phantom blade leaves a dark ribbon edged in light."],
    ["Eye of Night","Shadow","Kinetic","090812 602499 d290fd","A dark core draws light toward its rim."],
    ["Runic Disc","Arcane","Arcane","351559 c163ff fcd7ff","A ring of aether spins amid flickering motes."],
    ["Aether Bolt","Arcane","Original","261a72 9063fc b4ffff","An enchanted bolt leaves a short, forked trail."],
    ["Forest Thorn","Nature","Elemental","102e11 62a92a d7ff7c","A green thorn scatters glowing pollen."],
    ["Gale Leaf","Nature","Kinetic","095242 5be795 edffc3","An enchanted winged blade spins like a leaf in the wind."],
    ["Golden Arsenal","Metal","Golden Arsenal","6f3509 ffa51a fff6c7","Glowing gates summon royal swords and hurl them at the target."],
    ["Forge Sickle","Metal","Original","3b2e2e ce8456 ffe2a3","A red-hot metal sickle traces a luminous arc."],
    ["Comet Core","Cosmos","Arcane","110c45 385af8 f7c0ff","A blazing rock cuts through space in a sheath of plasma."],
    ["Stardust","Cosmos","Kinetic","2e1d5e ae5be4 ffdcca","A many-pointed star trails a plume of sparkling dust."],
    ["Swarm Sting","Poison","Original","253108 9ddd1d efff7d","A sharp barb sprays vivid venom."],
    ["Venomous Dew","Poison","Elemental","063d22 36c353 cdff7d","A pulsing drop of venom bursts into a green haze."],
    ["Blood Fang","Blood","Vanguard","370409 c81926 ff8999","A crimson blade scatters droplets of blood."],
    ["Scarlet Pulse","Blood","Original","3a000a ea1345 ff9796","A red core releases a wave of energy on impact."],
    ["Solar Tail","Fire","Kinetic","a51204 ff7618 fff8ab","A speeding star sheds long ribbons of flame."],
    ["Zenith Gates","Arcane","Golden Arsenal","7b301f f19322 ffe6b3","Astral gates release slender, lance-shaped swords."]
  ]
  const formations=[
    ['line',0,'Single shot'],['helix',.15,'Double helix'],['fan',.092,'Three-way fan'],
    ['line',.143,'Linear burst'],['rain',.084,'Overhead barrage'],['orbit',.064,'Ring of launchers'],
    ['swarm',.076,'Homing swarm'],['helix',.071,'Spiraling volley'],['fan',.047,'Wide fan'],['rain',.118,'Skyfall cascade']
  ]
  const records=[]
  for(let variant=0;variant<designs.length;variant++){
    const [title,element,inspiration,hex,story]=designs[variant]
    for(let i=0;i<10;i++){
      const count=i+1,[pattern,lag,caption]=formations[i]
      const interval=+(lag*(.95+.025*(variant%5))).toFixed(3)
      const duration=+(2.6+.12*(variant%6)+interval*i).toFixed(3)
      records.push({...arsenalDefaults,id:1001+10*variant+i,cat:'magic-volleys',kind:'volley',
        name:title+' · '+caption+' ('+count+'×). '+story,
        short:title+' ×'+count,colors:hex.split(' ').map(c=>'#'+c),mods:[],
        size:1,energy:1,duration,loop:false,count,interval,pattern,variant,element,
        palette:['Burning Amber','Lava Embers','Sapphire Current','Ocean Deep','Sea Breeze','Dawn Sky','Sandstone','Volcanic Ash','Polar Blue','Frost Glass','Storm Violet','Plasma Blue','Dawn Gold','Pearl Light','Night Amethyst','Dark Plum','Arcane Bloom','Neon Violet','Forest Moss','Jade','Gold & Ivory','Red Copper','Galaxy Dusk','Nebula Glow','Acid Lime','Venom Emerald','Dark Ruby','Crimson','Golden Fire','Golden Bronze'][variant],
        scaleTag:count<=2?'small':count<=6?'medium':'epic',inspiration})
    }
  }
  return records
}

// One formation, one clock. Its analytical paths are sampled by the bodies,
// streaks, launch halos and impact fragments at the same time and wind.
export function volley(group,r){
  const variant=Math.max(0,Math.min(29,Math.trunc(r.variant??0)))
  const flight=shotPlan(r),guide=guided(r),guard=hasTarget(r)
  const chart=impulseChart(r,flight)
  const guardTick=guard?makeField(group,r,chart):null
  const shape=r.arrow&&r.arrow!=='native'?'arrow':['arrow','lava','spear','drop','crescent','lance','stone','spike','shard','disk',
    'needle','orb','lance','star','dagger','shadow','disk','arrow','thorn','crescent',
    'bolt','crescent','stone','star','thorn','drop','dagger','orb','star','lance'][variant]
  const gates=blades(r)
  const film=r.style==='cinematic', detail=film||r.style==='natural'
  const spin=['disk','star','crescent'].includes(shape),round=['orb','drop','stone','lava','shadow'].includes(shape)
  const stone=shape==='stone'||shape==='lava',electric=variant===10||variant===11
  const arrow=!gates&&(shape==='arrow'||shape==='bolt'), point=!spin&&!round
  const density=r.density??1
  const item=u=>({value:u})
  const color=r.colors||['#992300','#ff901c','#fff0ad']
  const params={clock:item(0),wind:item(new T.Vector2()),start:item(0),gap:item(0),number:item(1),formation:item(1),
    duration:item(3),chaos:item(r.turbulence??1),variant:item(variant),seed:item(((r.seed||r.id||1001)*.61803)%29),
    c0:item(new T.Color(color[0])),c1:item(new T.Color(color[1])),c2:item(new T.Color(color[2]))}
  const common=`
    uniform vec3 c0,c1,c2;
    uniform vec2 wind;
    uniform float clock,start,gap,duration,number,formation,chaos,variant,seed;
    const float tau=6.28318530718;
    float sat(float x){return clamp(x,0.,1.);}
    float hash(float x){return fract(sin(x*71.936+17.213+seed)*7977.1);}
    vec2 polar(float a){return vec2(cos(a),sin(a));}
    varying vec2 coord;
    varying vec3 vLocal,vEye,vNormal;
    varying vec4 vState;
    varying float vis,age0;
  `
  const [cvA,cvB,cvC]=flightCurve(r).map(n=>n.toFixed(5))
  const paths=`
    attribute vec4 originData,bendA,bendB,endData;
    attribute float index0;
    attribute vec4 glyph;
    float dt,phase,seq=0.,angle=0.,bias=0.,norm,unit,charge,life,impact,archetype;
    vec3 travel(float t){
      float curve=4.*t*(1.-t);
${guide?`
      float extra=max(0.,t-1.);t=min(1.,t);curve=max(.0,curve);
      float g=1.-t;
      vec3 p=originData.xyz*(g*g*g)+bendA.xyz*(3.*g*g*t)+bendB.xyz*(3.*g*t*t)+endData.xyz*(t*t*t);
      p+=normalize(endData.xyz-bendB.xyz)*extra*8.;
      float phi=angle+tau*t*bendB.w;
      p.x+=.019*wind.x*curve;
      p.y+=curve*(sin(phi)*bendA.w+.047*chaos*sin(8.7*t+seq*13.));
      p.z+=curve*(cos(phi)*bendA.w+.027*wind.y);
    `:`
      float lift=.88+.16*mod(variant,5.);
      vec3 p;
      // Casting hand on the left. The camera sees the entire ballistic arc.
      if(formation<.5){
        p=vec3(mix(-3.17,3.01,t)-.21*abs(bias)*t,
          1.77+lift*curve+(1.46*t+.26)*bias,
          (.24+.86*t)*sin(angle));
      }else if(formation<1.5){
        p=vec3(mix(-3.21,3.08,t),mix(1.84,.39,t)+lift*curve,0.);
        p.y+=bias*(.97-.48*t);
        p.z+=sin(angle)*.52;
      }else if(formation<2.5){
        float a=angle+t*tau*(1.15+.16*mod(variant,4.));
        vec2 loop=polar(a)*(.6+.49*curve);
        p=vec3(mix(-3.13,3.11,t),1.87+.64*curve+loop.y,loop.x);
      }else if(formation<3.5){
        p=vec3(2.94*bias-1.42*(1.-t)+.67*curve,
          5.38*(1.-t)+.19+.26*curve,
          .99*sin(angle)+.48*cos(angle+2.2*t)*curve);
        p.x=clamp(p.x,-3.84,3.84);
      }else if(formation<4.5){
        float a=angle+t*5.7;
        p=vec3(mix(-3.01,2.93,t)+.45*sin(a*1.63)*curve,
           mix(2.36,1.39,t)+.7*curve+sin(a)*(1.-t)*1.62,
           cos(a)*1.62*(1.-t));
      }else{
        float a=angle-2.95*smoothstep(0.,.61,t);
        float radius=1.81*(1.-smoothstep(.22,1.,t));
        p=vec3(cos(a)*radius+mix(-.75,2.48,smoothstep(.13,1.,t)),
          mix(2.42,.84,smoothstep(.16,1.,t))+sin(a)*radius,
          sin(a+.83)*.72*curve+.4*bias);
      }
      ${gates?`
        float totalCols=min(5.,number);
        float row=step(4.5,seq);
        float cols=row>.5?number-5.:totalCols;
        float offset=seq-row*5.-.5*(cols-1.);
        float pitch=offset/max(1.,.5*(cols-1.));
        float crown=number>5.?3.88-row*1.83:3.31;
        float span=offset*min(1.71,6.42/max(1.,cols-1.));
        vec3 portal=vec3(span,crown-.42*pitch*pitch,-1.58+.21*abs(pitch));
        vec3 target=vec3(-2.87+2.42*bias,.29+.57*abs(sin(angle)),1.71);
        if(formation<.5)target.x=2.73*bias-.83;
        else if(formation<1.5)target.x=-.41+1.36*bias;
        else if(formation<2.5)target=vec3(-1.32,.19,1.76);
        else if(formation<3.5)target.x=span-1.47;
        else if(formation<4.5)target.x=.34*bias;
        else target.x=-2.24*bias;
        p=mix(portal,target,t);
        vec2 swirl=polar(angle+t*tau*1.4);
        if(formation>1.5&&formation<2.5)p.xy+=swirl*curve*.54;
        if(formation>3.5)p.xz+=swirl*curve*.48;
        p.x-=curve*(.54+.19*cos(angle));
        p.y+=curve*.26;
      `:''}
      float speed=.014+.007*mod(variant,3.);
      float scatter=hash(seq+seed*3.47);
      p.yz+=(vec2(scatter,hash(14.1+seq))-.5)*curve*.73;
      if(variant==17.)p.yz+=polar(2.1*angle+t*8.7+seed)*curve*.64;
      if(variant==26.)p.y-=.72*curve*(.59+scatter);
      if(variant==20.)p.z+=curve*.54*sin(seq*3.74+seed+t*3.14159);
      p.xz+=wind*(speed*t*t+.029*curve);
      p.xz=clamp(p.xz,vec2(-3.92,-1.97),vec2(3.92,1.97));
      p.y+=chaos*.071*sin(8.7*t+seq*13.+variant)*curve;
    `}
      return p;
    }
    float progress(float u){
      ${guide?'if(u>1.&&endData.w>.5)return 1.+(u-1.)*1.41;':''}
      float h=sat(u);
      return h*(${cvA}+h*(${cvB}+h*${cvC}));
    }
    vec3 forward(float at){
      vec3 delta=travel(${guide?'endData.w>.5?at+.002:min(at+.002,1.)':'min(at+.002,1.)'})-travel(max(at-.002,0.));
      if(dot(delta.xy,delta.xy)<1e-12)delta.x=.00001;
      return normalize(delta);
    }
    void schedule(){
      seq=index0;
      bias=number>1.?2.*index0/(number-1.)-1.:0.;
      angle=index0*tau/number+.16*variant;
      norm=max(.12,duration-start-gap*(number-1.));
      dt=(clock-start-originData.w)/norm;
      phase=progress((dt-.184)/.515);
      charge=smoothstep(.0,.158,dt)*(1.-smoothstep(.18,.263,dt));
      impact=sat((dt-.699)/.301);
      life=smoothstep(.016,.14,dt)*(1.-smoothstep(.699,.756,dt));
      ${gates?`
        float castTime=(clock-start)/norm;
        life=smoothstep(.013,.16,castTime-seq*.004)*(1.-smoothstep(.699,.756,dt));
        charge*=.24;
      `:''}
      ${guide?'if(endData.w>.5){impact=0.;life=smoothstep(.016,.14,dt)*(1.-smoothstep(.88,.993,dt));}':''}
      unit=max(.515,1.12-.41*sqrt((number-1.)/9.));
      archetype=hash(seq+variant);
      vState=vec4(phase,charge,impact,archetype);
      age0=dt;
      coord=uv;
      vis=1.;
      vLocal=position;vNormal=normal;vEye=position;
    }
  `
  const shade=`
    float frost(vec2 p){
      vec3 t=fract(vec3(p.xyx)*.1031);
      t+=dot(t,t.zyx+31.71);
      return fract((t.x+t.y)*t.z);
    }
    float grain(vec2 p){
      vec2 f=fract(p),k=floor(p);f=f*f*(3.-2.*f);
      return mix(mix(frost(k),frost(k+vec2(1.,0.)),f.x),mix(frost(k+vec2(0.,1.)),frost(k+1.),f.x),f.y);
    }
    float cloud(vec2 p){
      mat2 m=mat2(1.74,1.17,-1.17,1.74);
      float s=.54*grain(p);
      p=m*p+4.3;
      s+=.275*grain(p);
      p=m*p+9.1;
      s+=.135*grain(p);
      return s+.05*grain(m*p+5.);
    }
    vec3 heat(float v){
      ${r.style==='toon'?'v=floor(v*4.)*.25;':''}
      vec3 ramp=mix(c0,c1,smoothstep(.05,.56,v));
      ramp=mix(ramp,c2,smoothstep(.51,1.02,v));
      ramp=mix(ramp,vec3(1.),smoothstep(.87,1.5,v)*.41);
      return ramp*(.46+smoothstep(.06,.68,v)*.69+${film?'3.71':'1.1'}*smoothstep(.71,1.74,v));
    }
  `
  const layers=[]
  function part(geometry,per,vertex,fragment,order=4,additive=false,attribs=''){
    const geo=new T.InstancedBufferGeometry().copy(geometry)
    geometry.dispose()
    const keys=new Float32Array(per*flight.length),order0=new Float32Array(per*flight.length)
    for(let i=0;i<keys.length;i++){keys[i]=Math.floor(i/per);order0[i]=i%per}
    geo.setAttribute('index0',new T.InstancedBufferAttribute(keys,1))
    geo.setAttribute('order0',new T.InstancedBufferAttribute(order0,1))
    function control(name,make){
      const data=Float32Array.from(flight.flatMap(make))
      geo.setAttribute(name,new T.InstancedBufferAttribute(data,4,false,per))
    }
    control('originData',p=>[...p.p0,p.delay])
    if(vertex.includes('glyph.'))control('glyph',p=>[chart[p.i].gain,+chart[p.i].breach,chart[p.i].rest,p.hit])
    if(guide){
      control('bendA',p=>[...p.p1,p.wave]);control('bendB',p=>[...p.p2,p.spin])
      control('endData',p=>[...p.end,+p.passes])
    }
    geo.instanceCount=per
    const mat=new T.ShaderMaterial({uniforms:params,transparent:true,side:T.DoubleSide,
      depthWrite:order===5,forceSinglePass:true,toneMapped:false,
      blending:additive?T.AdditiveBlending:T.NormalBlending,
      vertexShader:common+paths+'attribute float order0;'+attribs+'\nvoid main(){schedule();'+
        'if(dt>1.||'+(gates?'clock<start':'dt<0.')+'){vis=0.;gl_Position=vec4(3.,3.,3.,1.);return;}'+vertex+'}',
      fragmentShader:common+shade+`
        void main(){
          if(vis<.002) discard;
          vec3 col=c1;
          float alpha=1.;
          vec2 p=coord*2.-1.;
          float d=length(p);
          ${fragment}
          float opacity0=sat(alpha*vis);
          if(opacity0<.003) discard;
          gl_FragColor=vec4(col,opacity0);
          #include <colorspace_fragment>
        }`
    })
    const mesh=new T.Mesh(geo,mat)
    mesh.frustumCulled=false;mesh.renderOrder=order
    group.add(mesh)
    layers.push([mesh,per])
    return mesh
  }
  // All solid parts are baked once and repeated using an instance ID.
  function makeBody(){
    const pos=[],uvs=[]
    function tri(a,b,c,material){
      pos.push(...a,...b,...c)
      uvs.push(material,0,material,.5,material,1)
    }
    function bar(ax,bx,ay,by,az,bz,sides=6,material=.65){
      const offset=spin?0:Math.PI/sides
      const ring=(x,ry,rz,i)=>{
        const a=i*Math.PI*2/sides+offset
        return [x,Math.cos(a)*ry,Math.sin(a)*rz]
      }
      for(let i=0;i<sides;i++){
        const a=ring(ax,ay,az,i),b=ring(ax,ay,az,i+1),c=ring(bx,by,bz,i),d=ring(bx,by,bz,i+1)
        tri(a,b,c,material);tri(c,b,d,material)
        tri([ax,0,0],b,a,material*.46);tri([bx,0,0],c,d,material*.72)
      }
    }
    function petal(from,point,far,wide,intensity){
      const a=[...from,-wide],b=[...point,0],c=[...far,0],d=[...from,wide]
      tri(a,b,c,intensity);tri(d,c,b,intensity);tri(d,b,a,intensity*.67);tri(a,c,d,intensity*.78)
    }
    if(gates){
      // A blade is lofted along +X. Each section carries half-width and
      // half-thickness. Shared vertices are deliberately split for hard facets.
      // UV.x records the face finish, UV.y is left available for flat triangles.
      const dawn=variant===12,royal=variant===20
      const lod=Math.min(3,Math.max(0,Math.floor(r.lod||0)))
      const fine=detail&&lod<2, sides=lod>1?6:fine?10:8
      const blade=dawn?1.57:royal?1.44:1.75
      const profile=dawn?[
        [-.21,.117,.069],[-.046,.204,.085],[.059,.146,.067],[.177,.194,.073],
        [.26,.139,.064],[.63,.151,.055],[.79,.139,.043],[.93,.051,.022],[1,0,0]
      ]:royal?[
        [-.21,.123,.064],[-.045,.24,.093],[.08,.226,.083],[.129,.161,.071],
        [.19,.197,.073],[.69,.176,.059],[.82,.158,.053],[.89,.083,.027],[1,0,0]
      ]:[
        [-.21,.113,.067],[.01,.159,.077],[.16,.101,.056],[.58,.079,.047],
        [.64,.162,.065],[.68,.125,.061],[.72,.143,.057],[.92,.059,.028],[1,0,0]
      ]
      const rings=profile.map(([x,w,h])=>[x<0?x:x*blade,w,h])
      const seams=[[0,.59],[.069,.6],[.164,.61],[.287,1],[.704,.72],[1,.008]]
      const quad=(a,b,c,d,mat)=>{tri(a,b,c,mat);tri(c,b,d,mat)}
      for(const sy of [-1,1])for(const sz of [-1,1]){
        const face=([x,w,h],j)=>[x,w*sy*seams[j][0],h*sz*seams[j][1]]
        for(let i=1;i<rings.length;i++)for(let j=0;j<seams.length-1;j++){
          const a=rings[i-1],b=rings[i],m=[2,1,3,4,5][j]
          const p=face(a,j),q=face(a,j+1),u=face(b,j),v=face(b,j+1)
          tri(p,q,u,m)
          if(b[1])tri(u,q,v,m)
        }
      }
      // Diamond-section swept metal quillons, tapered to a separate point.
      // A section is [x, |y|, in-plane radius, depth]. Cross sections are
      // perpendicular to the local path instead of parallel to the blade.
      function quillon(points,side,metal=6){
        const loops=points.map(([x,y,w,z],i)=>{
          const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)]
          const l=Math.hypot(b[1]-a[1],b[0]-a[0])
          const dx=w*(b[1]-a[1])/l,dy=w*(a[0]-b[0])/l
          return [[x-dx,(y-dy)*side,0],[x-.2*dx,(y-.2*dy)*side,z],
            [x+dx,(y+dy)*side,0],[x-.2*dx,(y-.2*dy)*side,-z]]
        })
        for(let i=1;i<loops.length;i++)for(let j=0;j<4;j++){
          const a=loops[i-1],b=loops[i],k=(j+1)%4,m=j===0||j===3?metal:metal===6?7:6
          tri(a[j],a[k],b[j],m)
          if(points[i][2])tri(b[j],a[k],b[k],m)
        }
      }
      for(const s of [-1,1]){
        quillon(dawn?[
          [-.222,0,.079,.085],[-.228,.16,.098,.091],[-.188,.31,.063,.065],[-.058,.465,.05,.044],[.139,.575,0,0]
        ]:royal?[
          [-.22,0,.12,.113],[-.24,.19,.102,.094],[-.272,.32,.073,.079],[-.238,.452,.089,.057],[-.078,.552,0,0]
        ]:[
          [-.206,0,.101,.083],[-.191,.157,.068,.071],[-.232,.26,.061,.061],[-.356,.402,.043,.039],[-.56,.511,0,0]
        ],s)
        quillon([[-.193,.046,.069,.096],[-.112,.187,.055,.079],[.027,.255,.047,.063],
          [dawn?.281:royal?.212:.362,dawn?.411:royal?.336:.263,0,0]],s,7)
        quillon([[-.23,.09,.059,.071],[-.347,.175,.057,.058],[-.407,.25,.04,.034],
          [dawn?-.392:royal?-.541:-.661,dawn?.413:.322,0,0]],s)
        // Raised vine inlay on each face runs behind the jewel bezel.
        if(lod<3)for(const z of [-1,1]){
          const leaf=(x,y,h)=>[x,y*s,h*z]
          const P=leaf(-.182,.03,.111),A=leaf(.044,.144,.078),B=leaf(.104,.091,.092)
          const C=leaf(.347,.037,.074),D=leaf(.104,.068,.089),E=leaf(.023,.096,.088)
          quad(P,A,E,B,6);quad(E,B,D,C,10)
          if(fine){
            tri(leaf(.14,.059,.088),leaf(.238,.015,.066),leaf(.447,.015,.064),10)
            tri(leaf(-.054,.16,.071),leaf(.071,.169,.054),leaf(.213,.13,.057),7)
          }
        }
      }
      // Faceted settings are mirrored on both faces so they remain legible
      // during a roll. The inner stone uses its own coloured enamel finish.
      function jewel(x,w,h,z,n=6){
        for(const s of [-1,1]){
          const ring=(i,a,b)=>[x+w*a*Math.cos(i*2*Math.PI/n),h*a*Math.sin(i*2*Math.PI/n),s*z*b]
          for(let j=0;j<n;j++){
            quad(ring(j,1,.38),ring(j+1,1,.38),ring(j,.73,.77),ring(j+1,.73,.77),j%2?7:6)
            quad(ring(j,.73,.77),ring(j+1,.73,.77),ring(j,.57,.81),ring(j+1,.57,.81),10)
            tri(ring(j,.57,.81),ring(j+1,.57,.81),[x,0,s*z],8)
          }
        }
      }
      bar(-.866,-.328,.057,.074,.054,.071,sides,9)
      bar(-.39,-.349,.075,.088,.073,.083,sides,6)
      bar(-.348,-.289,.085,.133,.085,.119,sides,7)
      bar(-.289,-.108,.133,.111,.117,.093,sides,6)
      bar(-.9,-.831,.085,.061,.078,.061,sides,7)
      // Helical wire over dark leather, joined along a continuous spiral.
      const turns=dawn?8:royal?7:10
      const grip=(a,x)=>{
        const rad=.062+(x+.842)*.032
        return [x,rad*Math.cos(a),rad*Math.sin(a)]
      }
      const steps=turns*(fine?10:6)
      for(let j=0;j<steps;j++){
        const a=j*2*Math.PI*turns/steps,b=(j+1)*2*Math.PI*turns/steps
        const x=-.839+.432*j/steps,y=x+.432/steps
        quad(grip(a,x),grip(a,x+.023),grip(b,y),grip(b,y+.023),10)
      }
      jewel(-.213,.199,.171,.172,royal?8:6)
      jewel(-.902,.108,.122,.115,4)
      bar(-1.073,-.95,.002,.066,.002,.067,6,6)
      if(fine&&royal){
        for(const s of [-1,1])for(const z of [-1,1])
          for(let j=0;j<4;j++){
            const x=.41+j*.13,h=z*(.071-j*.002)
            tri([x,.049*s,h],[x+.084,.066*s,h],[x+.018,.079*s,h],10)
          }
      }
    }else if(round){
      const body=stone?new T.IcosahedronGeometry(.348,detail?5:1):new T.SphereGeometry(.31,detail?32:14,detail?22:9)
      const p=body.attributes.position
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        let s=stone?1+.16*Math.cos(17.27*x+3.1*variant)*Math.sin(29*y-7*z)+.091*Math.cos(27*z+19*x):1
        if(shape==='drop')s=.9+x*.91
        p.setXYZ(i,x*(shape==='drop'?1.65:1),y*s,z*s)
      }
      body.computeVertexNormals()
      return body
    }else if(spin){
      if(shape==='crescent'){
        for(let i=0;i<20;i++){
          const a=(i/20-.5)*Math.PI*1.35,b=((i+1)/20-.5)*Math.PI*1.35
          const inner=t=>[(Math.cos(t)-.42)*.28-.073,Math.sin(t)*.43,0]
          const outer=t=>[(Math.cos(t)-.42)*.54,Math.sin(t)*.54,0]
          tri(outer(a),outer(b),inner(a),.97);tri(inner(a),outer(b),inner(b),.82)
        }
      }else{
        const n=shape==='star'?variant===13?5:variant===28?7:9:18
        const tip=shape==='star'?.57:.44
        const edge=(i,d,z=0)=>[Math.cos(i*Math.PI*2/n)*d,Math.sin(i*Math.PI*2/n)*d,z]
        for(let i=0;i<n;++i){
          const a=edge(i,.18),b=edge(i+.5,tip),c=edge(i+1,.18),d=edge(i+.64,.18,.116),e=edge(i+.64,.18,-.116)
          tri(a,b,d,.91);tri(a,e,b,.91);tri(c,d,b,.63);tri(c,b,e,.63)
          tri(a,c,d,.43);tri(a,e,c,.43)
        }
      }
    }else if(arrow){
      fletch(!r.arrow||r.arrow==='native'?(variant===17?'bolt':'hawk'):r.arrow,r.lod??0,{tri,bar})
    }else{
      const pale=shape==='dagger'||shape==='needle'
      const spike=shape==='spike'||shape==='shard'||shape==='thorn'
      const w=spike?.256:shape==='needle'?.045:pale?.123:.161
      const len=pale?.51:spike?.55:.84
      bar(-len,-.16,.025,w,.025,w*.7,spike?6:4,.49)
      bar(-.16,len,w,.002,w*.7,.002,spike?6:4,.76)
      if(!spike&&shape!=='needle'){
        bar(-.38,-.24,.069,.081,.069,.081,8,.12)
        for(const sign of [-1,1])petal([-.18,0],[-.34,sign*.29],[.2,0],.079,.8)
      }
      if(shape==='thorn'||shape==='spike'){
        for(let i=0;i<4;i++){
          const sign=i%2?1:-1
          petal([-.29+.085*i,0],[-.39+.08*i,sign*(.26+.032*i)],[.18,0],.087,.86)
        }
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
    geo.computeVertexNormals()
    return geo
  }
  const toon=r.style==='toon',paint=r.style==='stylized',natural=r.style==='natural'
  part(makeBody(),1,`
    vec3 loc=travel(phase),dir=forward(phase);
    vec3 side=normalize(cross(dir,vec3(.0,.0,1.)));
    vec3 up=cross(side,dir);
    ${gates?`
      vec3 launch=${guide?'dir':'normalize(vec3(-.69+.14*cos(angle),-.54,.67))'};
      float depart=smoothstep(.001,.27,phase);
      dir=normalize(mix(launch,dir,depart));
      loc+=launch*unit*.61*(1.-depart);
      side=normalize(cross(dir,vec3(.0,.0,1.)));
      up=cross(side,dir);
    `:''}
    float tilt=clock*${spin?'13.5':stone?'4.2':point?'.69':'1.4'}+seq;
    ${gates?'tilt=.12*sin(seq+clock*2.9);':''}
    float c=cos(tilt),s=sin(tilt);
    mat3 turn=${spin?'mat3(vec3(c,s,0.),vec3(-s,c,0.),vec3(0.,0.,1.))':'mat3(vec3(1.,0.,0.),vec3(0.,c,s),vec3(0.,-s,c))'};
    mat3 basis=mat3(dir,-side,up)*turn;
    float factor=unit*life*(1.+.19*charge)*${toon?'1.25':paint?'1.12':natural?'.86':'1.'};
    ${gates?'factor*=1.32;':''}
    vec3 local=position;
    ${arrow&&variant===17?'local.yz*=1.46;local.y+=.063*sin(9.*local.x+clock*5.);':''}
    ${toon&&!guide?'local.xy*=vec2(1.13,1.);':''}
    ${guide&&point?`local.x-=${(gates?(variant===12?1.57:variant===20?1.44:1.75):arrow?.75:shape==='spear'||shape==='lance'?.84:.535).toFixed(3)}*smoothstep(.15,.83,phase);`:''}
    vec3 P=loc+basis*local*factor;
    vLocal=position;vNormal=normalMatrix*basis*normal;
    vec4 mv=modelViewMatrix*vec4(P,1.);
    vEye=-mv.xyz;
    vis=life;
    gl_Position=projectionMatrix*mv;
  `,`
    vec3 V=normalize(vEye);
    vec3 N=normalize(vNormal);
    float facing=abs(dot(N,V));
    float spec=pow(max(0.,dot(N,normalize(vec3(-.25,.36,.91)))),28.);
    float edge=pow(1.-facing,2.);
    vec2 grid=(vLocal.xy+vec2(.4,.51)*vLocal.z)*6.1+variant;
    float light=dot(N,normalize(vec3(-.21,.71,.67)))*.5+.5;
    float ore=${detail?'cloud(grid+clock*.31)':'grain(grid)'};
    float grain2=${film?'cloud(grid*5.+ore*1.7)':paint?'grain(vec2(grid.x,grid.y*5.))':'grain(grid*3.)'};
    float line=exp(-abs(ore-.51)*34.);
    float intensity=.31+.44*light+.28*edge;
    ${round?`
      float spinNoise=cloud(grid*.69+vec2(1.,.51)*clock+grain2*1.26);
      intensity=.28+.64*spinNoise+.28*line+.31*edge;
      ${stone?'intensity=.03+.24*light+.54*line+.28*grain2+.31*edge;':''}
      ${shape==='shadow'?'intensity=.084+.81*edge+.23*line;':''}
    `:`intensity=.83*coord.x+.26*light+.33*edge+.23*grain2-.18;`}
    ${toon?'intensity=mix(.18,.84,step(.49,light))+.11*step(.81,light);intensity=mix(intensity,.017,step(.79,edge));':''}
    ${paint?'intensity=.76*intensity+.37*smoothstep(.35,.76,grain2);':''}
    col=heat(intensity+spec*.36)+c2*(spec*.42+edge*.25);
    ${gates?`
      // The planes of the fuller, spine and cutting edge each reflect a
      // different band of a virtual studio sky. Use two-sided face normals
      // since the mirrored sections have opposite winding.
      vec3 n=dot(N,V)<0.?-N:N;
      vec3 R=reflect(-V,n);
      float mat=coord.x;
      float sunBand=pow(max(0.,dot(R,normalize(vec3(-.2,.53,.73)))),17.);
      float stripe=pow(.5+.5*cos(R.y*8.4+R.z*2.7+vLocal.x*1.1),5.);
      float brushed=grain(vec2(vLocal.x*19.,vLocal.y*361.+vLocal.z*46.));
      float sheen=sat(.21+.53*R.y+.27*R.z+.17*stripe+.36*sunBand+.09*brushed);
      float fire=pow(.5+.5*sin(vLocal.x*7.1-clock*6.8+vState.w*3.1),7.);
      float ridge=step(.0,vLocal.y);
      vec3 shade=mix(vec3(.016,.022,.038),vec3(.22,.31,.43),sheen);
      vec3 ivory=mix(vec3(.22,.26,.36),vec3(.81,.89,1.),sheen);
      vec3 yellow=mix(c1,c2,.19);
      vec3 gold=mix(c0*.33,yellow,.29+.57*sheen)+c2*(.22*stripe+.43*sunBand);
      vec3 gem=variant<15.?vec3(.17,.007,.5):variant<25.?vec3(.0,.28,.36):vec3(.59,.006,.052);
      if(mat<1.5)col=shade*.31;
      else if(mat<2.5)col=yellow*(1.16+.86*fire)+c2*.21;
      else if(mat<3.5)col=mix(gold*.66,shade,.43);
      else if(mat<4.5){
        col=mix(shade,ivory,.19+.52*ridge+.19*sheen);
        if(variant>25.)col=mix(shade*.72,col,.29);
        if(variant<15.)col=mix(col,gold,.19);
        col+=vec3(.11,.15,.22)*stripe+c2*sunBand*.38;
      }
      else if(mat<5.5)col=ivory*(.87+.28*(1.-ridge))+c2*(.14+.27*fire);
      else if(mat<6.5)col=gold*1.18;
      else if(mat<7.5)col=mix(c0*.28,gold,.32+.27*stripe);
      else if(mat<8.5)col=gem*(.26+2.42*sheen+1.6*fire)+vec3(.42,.63,1.)*pow(stripe,4.)*.52;
      else if(mat<9.5)col=mix(vec3(.012,.008,.013),c0*.27,brushed);
      else col=gold*.91+c2*(.11+.18*sheen);
      col+=c2*.17*pow(1.-facing,3.);
      ${toon?'col=mix(vec3(.045,.018,.006),floor(col*5.+.42)*.2,step(.18,facing));':''}
      ${paint?'col*=.73+.54*step(.48,sheen);':''}
    `:''}
    ${arrow?`
      vec3 nn=faceforward(N,-V,N);
      vec3 reflection=reflect(-V,nn);
      float polish=pow(sat(.5+.5*reflection.y),6.)+.27*pow(sat(.5+.5*reflection.x),4.);
      float fibre=grain(vec2(vLocal.x*4.,vLocal.y*245.+vLocal.z*103.));
      vec3 shaft=mix(c0*.33,vec3(.19,.084,.036),fibre)*(.5+light);
      vec3 steel=mix(vec3(.048,.09,.16),vec3(.76,.87,.94),sat(light*.79+polish));
      steel+=c2*(.22+spec)*coord.x+edge*c1*.7;
      float gold=step(.73,coord.x);
      float feathers=1.-step(-.4,vLocal.x);
      col=mix(shaft,mix(steel,mix(c1,c2,.4)*(.74+light),feathers),step(.29,coord.x));
      col=mix(col,mix(c1,c2,.24+.46*light)*(1.+polish),gold);
      col+=c2*step(.91,coord.x)*(.23+.62*spec);
      ${variant===17?'col=mix(c0*.28,c1,.23+edge*.69)+c2*(line+pow(facing,6.)*.92);':''}
    `:''}
    ${natural?'col=mix(col,vec3(dot(col,vec3(.24,.68,.08))),.24)*.73;':''}
  `,5)
  if(gates){
    part(new T.PlaneGeometry(1,1),1,`
      vec3 center=travel(0.);
      float load=(clock-start)/norm-.009*seq;
      float open=smoothstep(.0,.118,load)*(1.-smoothstep(.192,.416,dt));
      float radius=(1.34+.033*sin(clock*4.+seq))*unit*open;
      vec4 mv=modelViewMatrix*vec4(center,1.);
      mv.xy+=position.xy*2.*radius*length(modelViewMatrix[0].xyz);
      vis=open;
      gl_Position=projectionMatrix*mv;
    `,`
      float a=atan(p.y,p.x+.0001);
      float u=a/tau+.5;
      float s0=clock*1.31+vState.w*7.;
      vec2 m=vec2(cos(a+s0),sin(a+s0));
      float vort=cloud(m*4.+d*4.5+s0*.72);
      float volume=cloud(m*9.1+s0*1.62+vort*1.47+d*14.);
      float edge=d-.69+.042*(vort-.51);
      float field=1.-smoothstep(.54,.727,d);
      float rim=exp(-abs(edge)*93.);
      float flare=exp(-abs(edge)*13.);
      float rail=exp(-abs(d-.56)*145.)+exp(-abs(d-.77)*162.);
      float ticks=step(.84,fract(u*84.+s0*.74))*smoothstep(.57,.61,d)*(1.-smoothstep(.64,.67,d));
      float tooth=abs(fract(u*12.+s0*.13)-.5);
      float diamond=exp(-abs(.26*tooth+abs(d-.766)-.069)*133.);
      float swirl=exp(-abs(volume-.53)*18.)*field*smoothstep(.29,.64,d);
      float glyph=ticks*.34+rail*.45+.69*diamond;
      float heat0=rim+flare*vort*.87+glyph+swirl*.38;
      col=mix(vec3(.011,.003,.001),c0*.27,volume)+heat(.14+heat0)*heat0;
      alpha=sat(.87*field+flare*.55+glyph+.86*rim);
      ${toon?`
        float rays=abs(fract(u*8.+s0*.16)-.5);
        float prism=step(abs(d-.83+.33*rays),.041);
        float edgeInk=step(abs(d-.57),.048);
        alpha=step(d,.612)+prism;
        col=heat(.068+prism*.76+edgeInk*.72+.11*step(.25,fract(6.*d+s0)));
      `:paint?`
        float brush=grain(vec2(u*19.,d*48.+s0))*.59+vort*.41;
        float sweep=step(abs(d-.64),.034+.18*brush);
        alpha=.74*field+.83*sweep;
        col=heat(.18+.19*vort+sweep*(.29+brush*.59));
      `:natural?`
        alpha=sat(.21*field+.71*flare+.42*swirl);
        col=heat(.21+.21*vort+.36*swirl+.47*flare);
      `:''}
    `,1)
  }
  // Continuous camera-facing ribbon with trailing strands. Every point samples a
  // past trajectory, preserving the pose even when stepping backwards in time.
  const trailCount=toon?2:natural?2:paint?4:Math.max(3,Math.round(4*density))
  part(new T.PlaneGeometry(1,1,r.lod>=2?28:detail?86:46,1),trailCount,`
    float knot=uv.x;
    float previous=(dt-.184)/.515-knot*${toon?'.43':natural?'.34':paint?'.632':'.52'};
    float z=progress(previous);
    vec3 loc=travel(z),dir=forward(z);
    ${arrow?'loc-=dir*unit*(.42+.96*smoothstep(.15,.83,z))*(1.-smoothstep(.62,.724,dt));':''}
    float rad=order0>0.?(.14+.09*hash(order0+seq)):.0;
    float theta=tau*order0/${trailCount}.+clock*5.+knot*10.+variant;
    float reach=sin(knot*3.141592);
    vec3 offs=vec3(.04*sin(theta*1.23),cos(theta),sin(theta));
    if(variant==17.){
      float branch=mod(order0,2.)*2.-1.;
      float fracture=hash(floor(knot*27.)+floor(clock*19.)+seq)-.5;
      loc.yz+=vec2(branch,.66*cos(theta))*reach*(.32+.22*fracture);
    }else if(variant==26.||variant==14.){
      loc.y-=reach*(.47+.28*sin(theta+seq));
      loc.z+=reach*sin(theta*.51)*.39;
    }else if(variant==12.||variant==20.||variant==29.){
      loc.yz+=unit*reach*offs.yz*(.22+.12*sin(21.*knot+seed));
    }else if(variant==0.||variant==1.){
      loc.y+=reach*(.14+.26*hash(floor(19.*knot)+seq+order0));
    }
    loc+=rad*unit*reach*offs*(.93+.26*chaos*sin(knot*14.-clock*4.));
    loc.xz+=wind*.068*knot*knot;
    loc.y+=knot*knot*.33*chaos*sin(4.5*clock+seq);
    ${electric?'loc+=reach*(hash(floor(knot*33.)+seq+floor(clock*13.))-.5)*vec3(.14,.29,.2);':''}
    vec4 mv=modelViewMatrix*vec4(loc,1.);
    vec2 side=(modelViewMatrix*vec4(dir,.0)).yx*vec2(-1.,1.);
    side/=max(.001,length(side));
    float size=unit*(order0<.5?${point?'.172':'.331'}:.061)*(1.-knot*.93);
    ${arrow?'size*=.66;':''}
    if(variant==17.)size*=1.68;
    if(variant==0.||variant==1.)size*=2.38*(.81+.38*sin(theta));
    if(variant==14.||variant==26.)size*=1.8;
    ${gates?'size*=1.55;':''}
    ${paint?'size*=1.53;':toon?'size*=1.32;':natural?'size*=.76;':''}
    mv.xy+=side*(uv.y*2.-1.)*size*length(modelViewMatrix[0].xyz);
    vis=smoothstep(-.02,.054,previous)*(1.-smoothstep(.95,1.05,previous))
      *(1.-smoothstep(.684,.91,dt))*(1.-smoothstep(.33,1.,knot));
    ${arrow?'vis*=.63;':''}
    vState.w=order0;
    gl_Position=projectionMatrix*mv;
  `,`
    float f=coord.x;
    float q=abs(p.y);
    float flame=exp(-q*6.);
    ${film?`
      float scroll=cloud(vec2(f*6.41-clock*3.7,p.y*2.7+variant));
      float eddy=cloud(vec2(f*12.7-clock*4.1,p.y*6.3+scroll*2.21*chaos));
      float dist=abs(p.y+.48*(scroll-.5)*chaos);
      float tip=exp(-dist*26.);
      float trail=exp(-dist*(3.+1.86*f));
      float incandescence=smoothstep(.21,.76,eddy)*(1.-smoothstep(.11,.96,q));
      float vein=exp(-abs(eddy-.53)*24.)*trail;
      float core=.53*trail+.42*vein+.39*tip+.51*incandescence;
      col=heat(core+.21+tip*.61);
      alpha=(core+.19*trail+tip*.69)*(.88+.21*scroll);
      if(vState.w>.5)alpha*=.61;
      if(variant==17.){
        float prong=exp(-19.*abs(dist-.31));
        col=mix(c1,c2,sat(prong+tip));alpha=(prong*.94+tip+trail*.22)*(.63+.77*scroll);
      }else if(variant==14.||variant==26.){
        col=mix(c0*.22,c1,smoothstep(.12,.87,dist));
        col+=c2*exp(-abs(dist-.58)*19.);
        alpha=(1.-smoothstep(.48,.97,dist))*smoothstep(.12,.56,eddy);
      }else if(variant==0.||variant==1.){
        col=mix(c0*.38,c1*1.32,scroll)+c2*pow(max(0.,eddy),4.);
        alpha*=.4+1.3*smoothstep(.29,.64,eddy);
      }
    `:paint?`
      float plumes=grain(vec2(f*6.6-clock*2.21,p.y*18.+variant));
      float brush=abs(p.y+(grain(vec2(f*6.-clock,p.y*.31))-.5)*.49);
      float dry=step(brush,.53+.4*plumes);
      float hot=smoothstep(.32,.68,plumes)*dry;
      col=heat(.23+.61*hot+.39*flame+.25*coord.y);
      alpha=dry*(.23+.6*plumes)+flame*.16;
    `:toon?`
      float line=step(q,.74);
      col=heat(.21+.41*step(q,.49)+.39*step(q,.16));
      alpha=line;
    `:`
      float s=cloud(vec2(f*7.-clock,p.y*2.4));
      alpha=pow(max(0.,1.-q),1.41)*s*.86;
      col=heat(.46+flame*.31+.21*s);
    `}
  `,3)
  // Soft charge at the source, then a short radial impulse on contact.
  part(new T.PlaneGeometry(1,1),3,`
    vec3 pos=travel(order0<.5?0.:order0<1.5?phase:1.);
    float radius=order0<.5?.71+charge:order0<1.5?.86:1.04+impact*1.95;
    radius*=unit*${natural?'.71':toon?'.64':'1.'};
    vis=order0<.5?charge:order0<1.5?life*.71:step(.699,dt)*pow(1.-impact,2.1);
    ${guide?'if(endData.w>.5&&order0>1.5)vis=0.;':''}
    vec4 mv=modelViewMatrix*vec4(pos,1.);
    mv.xy+=position.xy*2.*radius*length(modelViewMatrix[0].xyz);
    ${guard?'if(order0>1.5)vis*=.54;':''}
    vState.x=order0;
    gl_Position=projectionMatrix*mv;
  `,`
    float halo=pow(max(.0,1.-d),3.);
    float rim=exp(-abs(d-.56)*135.);
    float flare=exp(-abs(p.y)*93.-abs(p.x)*4.);
    float spark=exp(-abs(p.x)*94.-abs(p.y)*7.);
    float pulse=exp(-d*11.);
    float contact=step(1.5,vState.x);
    float castPulse=1.-step(.5,vState.x);
    ${toon?`
      float flash=step(abs(p.x*p.y)*12.+d,.65);
      alpha=.17*halo+flash*.72+step(abs(d-.55),.026)*(contact+castPulse);
      col=heat(.87);
    `:`
      float a=atan(p.y,p.x+.00001);
      float rays=pow(grain(vec2(67.*sin(a),71.*cos(a))),5.)*contact*halo;
      float seal=rim*(.57+.39*sin(a*29.+clock*8.))*castPulse;
      alpha=(pulse*.89+halo*.37+seal*.62+rays+(.51*flare+.19*spark)*(castPulse+contact))*(1.-smoothstep(.86,1.,d));
      col=heat(.47+pulse*.78+.31*flare+.48*seal+.15*halo);
    `}
  `,4,!toon)
  part(new T.PlaneGeometry(1,1),1,`
    vec3 center=travel(1.);
    float rad=unit*(.06+sqrt(impact)*1.61);
    vec4 mv=modelViewMatrix*vec4(center,1.);
    if(${guide?'false':'formation>2.5&&formation<3.5||formation>.5&&formation<1.5'}){
      center.y=.088;
      center.xz+=position.xy*rad*2.;
      mv=modelViewMatrix*vec4(center,1.);
    }else{
      mv.xy+=position.xy*rad*2.*length(modelViewMatrix[0].xyz);
    }
    vis=smoothstep(.0,.08,impact)*(1.-smoothstep(.28,1.,impact));
    ${guard?'vis*=.25;':''}
    gl_Position=projectionMatrix*mv;
  `,`
    float grain1=${detail?'cloud(p*7.+variant+clock*.7)':'grain(p*6.+clock)'};
    float off=abs(d-.77+(grain1-.5)*${toon?'.012':'.187'});
    float light=exp(-off*29.);
    col=heat(.29+.81*light+.31*grain1);
    alpha=${toon?'step(off,.04)':'(.62*light+smoothstep(.39,.73,grain1)*.34)*(1.-smoothstep(.71,.95,d))'};
  `,4)
  // One draw for launch motes, trailing embers and ballistic impact fragments.
  const particleCount=Math.max(12,Math.round((film?126:paint?64:natural?76:32)*density*Math.min(1,13/flight.length)))
  part(new T.PlaneGeometry(1,1),particleCount,`
    float k=seq*211.+order0;
    float a=hash(k+17.);
    float b=hash(k+7.);
    float c=hash(k+2.);
    float d=hash(k+47.);
    float yaw=tau*a;
    vec3 axis=normalize(vec3(cos(yaw),2.*b-1.,sin(yaw)));
    vec3 source;
    vec3 velocity;
    float size=.028+.044*pow(c,2.);
    if(order0<${(particleCount*.36).toFixed(2)}){
      float f=impact;
      velocity=axis*(.84+2.35*d);
      velocity.y+=.91;
      source=travel(1.)+unit*f*velocity;
      source.y-=unit*f*f*.98;
      source.xz+=.057*f*f*wind;
      vis=step(.699,dt)*(1.-smoothstep(.0,.97,f));
      ${guide?'if(endData.w>.5)vis=0.;':''}
      size*=1.33;
    }else if(order0<${(particleCount*.5).toFixed(2)}){
      float f=sat((.227-dt)*4.);
      source=travel(0.)+unit*axis*f*(.4+1.23*d);
      velocity=-axis;
      vis=charge;
    }else{
      float trailAge=(.061+.43*a);
      float past=(dt-.184)/.515-trailAge;
      float prior=progress(past);
      source=travel(prior);
      velocity=source-travel(prior+.01);
      velocity=normalize(velocity+axis*.02);
      source+=unit*axis*(.09+trailAge*(.42+.7*d));
      source.xz+=.18*wind*trailAge;
      source.y+=trailAge*(1.27*d-.36);
      vis=smoothstep(-.025,.068,past)*(1.-smoothstep(.95,1.07,past))*(1.-smoothstep(.67,.92,dt));
      vis*=1.-trailAge*1.48;
    }
    vec4 mv=modelViewMatrix*vec4(source,1.);
    vec2 heading=(modelViewMatrix*vec4(velocity,0.)).xy;
    heading/=max(.01,length(heading));
    vec2 side=vec2(-heading.y,heading.x);
    float elongate=${toon?'1.':paint?'1.25+d*2.3':'1.+d*d*3.61'};
    mv.xy+=(position.x*side+position.y*heading*elongate)*size*unit*length(modelViewMatrix[0].xyz)*${toon?'1.63':'1.'};
    vState.x=c;
    gl_Position=projectionMatrix*mv;
  `,`
    float core=${toon?'step(abs(p.x)+abs(p.y),.82)':'exp(-4.51*p.x*p.x-3.1*p.y*p.y)'};
    alpha=core*1.19;
    col=heat(.51+.36*vState.x+.5*core);
  `,7,!toon)

  compression(part,r,{guard,gates})
  const patterns=['fan','line','helix','rain','swarm','orbit']
  return (time,wx=0,wz=0)=>{
    const n=Math.max(1,Math.min(LIMIT,Math.round(r.count||1)))
    const length=Math.max(.16,r.duration||3)
    const interval=Math.min(.25,Math.max(0,r.interval||0))
    guardTick?.(time)
    params.number.value=n
    params.gap.value=interval
    params.clock.value=time
    params.duration.value=length
    params.formation.value=Math.max(0,patterns.indexOf(r.pattern))
    params.wind.value.set(wx,wz)
    for(const [mesh,per] of layers){
      mesh.visible=time>=0&&time<length&&(!mesh.userData.afterContact||time>=flight[0].hit)
      mesh.geometry.instanceCount=n*per
    }
  }
}
