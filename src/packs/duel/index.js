import * as T from 'three'
import {biome,biomeScores,cueContacts} from '../biome/index.js'

// Scores describe attack, resistance and recoil, with opposing colors.
// After the angle, a pair of letters encodes the two weapon profiles.
// l longsword, r rapier, s curved saber, a axe, p spear, h hammer,
// k hooked blade, d dagger, b breaker, t trident, f flamberge.
export function duelCatalog(){
  const pigments={
    forge:['Fire','328fe3 ff621c fff19b'],ice:['Ice','ee5528 24b8ed e7feff'],
    smoke:['Fire','3c7b9b e2361d ffc682'],lava:['Fire','7564f1 fc560e ffe87d'],
    pearl:['Ice','bf4f87 5ba1ed d3fffb'],winter:['Ice','ffc259 698dff e5fcff'],
    steel:['Metal','cf8435 7496b6 fffbdb'],silver:['Metal','9853ce 80c7d9 ffffff'],
    light:['Light','765de0 ffbd44 fff8c2'],sun:['Light','23789d ff8a42 fffeb6'],
    dusk:['Shadow','d58a48 7140cb f0b0ff'],ruin:['Shadow','ae366f 494bbd b8dfff'],
    flash:['Lightning','ffd05a 5165ff bbfaff'],arc:['Lightning','9b5bde 24dfd3 fffed3'],
    wind:['Air','d97755 7ebfc4 fff6d9'],earth:['Earth','61bad2 cc733d fff1ac'],
    sea:['Water','d5413e 168faf 9ffff2'],iris:['Arcane','f69341 985ce8 ffcaff'],
    ivy:['Nature','e55495 28b55e e9ffab'],blood:['Blood','83b4da d51c47 ffe49b'],
    void:['Cosmos','bd489f 6139ce 95fffa']
  }
  const scores=`Tempering Trial|forge 4.12 27 ls edge0 wedge18 cross33 burst47 steel59
Under Ice|ice 3.79 -13 sr shelf0 sabre16 split34 flare47 hail61
Frost on the Guard|winter 3.42 65 ll dew0 ward17 parry36 shards51
Thermal Divide|forge 4.87 5 ap plume0 wedge14 tremor29 axe42 pressure54 spray64
Thaw Charge|ice 4.1 -22 pb spine0 drill18 flare33 break48 river60
Glacial Guillotine|ice 4.72 -74 ah arch0 hail12 crash29 axe40 fissure53 burst65
Blade Ignition|smoke 2.98 33 fl ash0 cut17 bolt35 flare50
Ice and Coal|forge 4.24 42 th hanging0 steel14 fan33 crush45 plume61
Forge Trap|lava 4.65 -35 ba jaws0 lattice16 parry28 pressure42 basket62
Solstice Collision|winter 5.86 9 lf orbit0 inward14 cross32 flare41 wedge52 rain67
Fencing Master’s Feint|steel 2.71 -9 rr bow0 lance14 parry29 counter43
Second Wrist|silver 2.93 37 dr dart0 twin15 sickle30 lance44/20
Blade from Behind|steel 3.55 160 ds coil0 claw17 sabre35/180 shards53
Fountain Lunge|steel 3.26 5 rp fountain0 drill19 split37 spray51
Overhead Feint|silver 3.93 48 sl edge0 sickle13 twin31/-45 counter47 burst61
Half Circle Step|wind 3.52 23 sr wakes0 sickle17 parry35 wing54
Retreating Slash|steel 3.07 159 sk cut0/145 counter19/180 wakes34 leaves54
Blind Fencing|silver 3.82 17 rf veil0 dart21 lance36 lattice51
Pommel Lock|steel 3.1 68 dd snare0 parry17 jaws34 shards54
Broken Line|steel 4.65 -16 lp stairs0 drill18 tremor31 counter42 break57 pressure69
Miner’s Roller|earth 4.73 55 hb dunes0 coil17/90 axe34 crush45 ash62
Armor Breach|steel 4.16 -33 bp plates0 drill16 split31 shards48 lance60
Weight of the Vault|earth 5.63 -80 ha rib0 tether13 crash31 fissure44 break55 plume69
Avalanche Axe|winter 5.36 -57 ab wedge0 shelf15 axe31 hail48 crush61
Rivet Burst|steel 3.81 10 hl basket0 tremor13 cross32 burst48 steel62
Stone Vise|earth 4.59 -17 bh plates0 snare19 jaws36 crash47 spine61
Foundry Bell|forge 5.12 66 hf bell0 bolt18 trident34 pressure48 flare61
Hammer Aflame|forge 4.54 -88 hh plume0 comet21 crush39 fissure52 geysers64
Split Anvil|lava 5.34 43 ah shelf0 split15 axe31 burst43 ash59
Marching Wall|earth 5.55 3 bp spine0 stairs13 drill28 plates43 pressure58 dunes71
Scorched Rune|iris 4.44 17 lf web0 knot14 cut29 flare42 ash58
School of Reflection|light 3.97 0 rr ward0 dart15 parry29 dart43/180 swarm59
Shield Ricochet|flash 3.55 29 rl field0 lance14 tremor27 bolt40/58 burst59
Radiant Guard|light -5.56 40 ll ward0 wing21 orbit39
Enchanter’s Blades|iris 5.14 -11 ft prism0 tether16 trident28 steel42 counter57 petals70
Edge Enchantment|iris -4.73 33 fk cocoon0 ward19 helix34/26
Open Grimoire|light 4.67 74 lp wing0 lattice17 bolt32 split47 spray62
Fractured Seal|ruin 4.32 12 br ward0 orbit12 claw28 split43 break59
Trial Without Magic|steel 3.9 -35 ld veil0 parry17 sabre32 cross46 crush60
Sword Against Storm|flash 6.43 70 lt cap0 rain13 bolt29/180 ward43 cross51 flare64 shards74
Tidecleaver|sea 4.86 17 st tide0 edge17 split33 wakes45 shoal59
Three Blades Bay|sea 4.92 45 ts pool0 trident16 claw33 spray49 fountain63
Captive Spear|ice 4.27 8 pk dew0 lance19 cocoon31 wedge44 break63
Tidewater Duel|wind 4.78 28 rs river0 frond14 cross31 surf46 leaves59
Storm Shaft|flash 4.11 66 pt twister0 lance18/66 bolt31 trident45 spray61
Abyssal Jab|sea 3.78 -57 pr snare0 lance18/-57 crash32 pressure44 burst58
Copper Beneath the Wave|sun 4.32 -25 tb surf0 hood15 drill31 geysers47 field60
Shattered Pier|sea 5.16 7 at stairs0 cataract13 axe33 split46 tide59
Squall on Steel|wind 4.75 -13 sk ash0 shoal19 sabre33 twin43 wing56
Reef Ring|sea -5.27 31 tt pool0 crown21 orbit39 shoal53
Dagger Under the Rib|blood 2.86 21 dr rib0 dart16 cut31 spit49
Price of Shadow|dusk 4.33 163 kd tether0 snare16 claw31 sickle47 swarm61
Twilight Scar|ruin 3.75 -16 dl veil0 sabre19/165 split35 ash54
Stolen Thrust|blood 3.44 4 dk lance0 snare13 parry26 counter44 pressure59
Crimson Wound|blood 4.29 38 sk cross0 split15 fork32 fountain46 fall63
Nocturnal Order|dusk 5.8 -70 fp arch0 hanging18 steel28 crash42 pressure53 hood66
Silent Executioner|ruin 4.33 -84 ak coil0 sickle16 axe35 crush46 shards59
Last Dodge|wind 2.93 13 ds drill0 edge16 wakes33 leaves48
Veil Ripper|dusk 4.91 -6 kk veil0 jaws17 twin29 split44 spiral59
Hunter’s Oath|blood -5.49 61 dd web0 claw18 field33 swarm55
Hilt Lightning|flash 3.81 6 rl tremor0 tether12 dart28 bolt39/93 parry57
Blade Tension|arc -4.6 37 rr orbit0 cross16 tremor33 bolt46
Conductive Pair|flash 4.63 32 ss braid0 fork16 twin31 bolt42 cross57
Divided Thunder|flash 4.81 -26 ft cap0 trident18 bolt30/180 split43 pressure57
Magnetic Retreat|arc 4.48 146 pb steel0 field19 inward36 drill49/180 fall62
First Thunder|flash 2.83 80 rh lance0/80 bolt17 flare33 pressure49
Spark in the Fissure|arc 4.9 73 hl fissure0 branch13 tremor26 cross37 bolt51 plume64
Double Short|flash 4.45 15 ds dart0 parry12 burst28 twin42 flare58
Arc Between Spears|arc 4.78 6 pp fork0 lance15 tremor29 whip42 spray61
Crown of Thunder|flash 5.94 78 th crown0 field14 orbit28 trident41 bolt54 shards69
Garden Verdict|ivy 4.63 12 kr creep0 frond17 sabre32 jaws47 petals61
Bramble and Silk|ivy 4.71 22 fr braid0 spine17 whip30 parry46 leaves61
Enchanted Leaf|ivy 3.6 -25 sd leaves0 edge17 dart35 swarm51
Petal Blade|pearl 4.54 -9 sf lotus0 petals14 inward26 sabre43 wing58
Living Blade|ivy -6.31 27 kl trunk0 branch16 fern34 swarm47
Freezing Roses|pearl 5.64 72 rp lotus0 dew16 prism31 needles44 hail59
Broken Dance|wind 4.11 38 sr helix0 twin14 parry31 counter45 petals63
Dagger Garden|ivy 5.14 -66 dd grove0 steel17 crown32 jaws45 spray61
Orchard Gale|wind 5.38 5 pa leaves0 twister14 lance34 axe45 crush61
Petals on Steel|pearl 4.13 161 ss petals0 sickle14/180 cross33 counter49/180 fall64
The Space Between|void 5.51 -21 kf knot0 split19 orbit31 sabre44 spiral62
Eclipse Duel|dusk 5.41 37 lb orbit0 field13 sickle29 cross44 flare58
Comet Fang|void 4.98 -44 kp cap0 comet23 claw36 crash48 steel63
Horizon Spear|sun 4.19 0 pr shelf0 dew14 drill33 pressure49 wing61
Against Gravity|void 5.66 88 hp islands0 inward17 axe31 needles44 stairs58 fall71
Star Seam|void 4.89 44 rf lattice0 twin17 knot33 bolt46 swarm64
Dawnbreak Strike|light 4.11 28 lf hood0 cut18 flare33 fan46 spray60
Double Moon|pearl -6.81 31 kk orbit0 sickle19 sickle38/180 dew56
Shattered Hourglass|void 5.8 33 hb glass0 tether13 cross31 split47 shards59 dunes72
Night Breaker|light 6.36 45 bl veil0 field15 axe27 flare41 wing55 pressure67
The Last Tower|steel 5.75 -67 bh stairs0 arch15 crash28 break41 cross53 ash67
Guardian Awakening|light 5.91 37 tt ward0 helix16 trident31 edge44 pressure55 leaves69
War of the Poles|winter 6.28 0 fa wedge0 plume14 lance29 axe41 flare53 hail68
Vanguard|steel 5.14 7 pl plates0 drill15 parry29 counter43 steel58
Storm Legacy|arc 6.44 70 sp rain0 bolt16 fork31 snare44 cut56 shards70
Ash Coronation|smoke 5.83 -51 ak ash0 inward15 axe29 plume43 crown56 swarm70
Timeless Cleave|iris 6.33 37 sr glass0 orbit14 sabre31 field47 split57 petals69
Trial of Three Blades|forge 5.97 14 tf trident0 twin16 ward29 parry43 flare55 pressure68
Winter’s Last Ray|ice 6.14 -37 rp hail0 wedge12 lance29 break41 spray56 wing70
Summit Finale|forge 7.12 25 lb stairs0 edge14 parry26 cross39 flare47 wing55 steel67 burst76`
  const forms=[]
  const score=scores.replace(/ ([-\d]+) ([a-z]{2}) /g,(_,angle,pair)=>{
    forms.push(pair)
    return ' '+angle+' '
  })
  return biomeScores(4301,'spellblade-duels','duel','Spellblade Duels',pigments,score).map((e,i)=>({...e,arms:forms[i]}))
}

// Both weapons are made of beveled solids. They share one draw, including
// the guards, metal facets, luminous grooves, leather grips and pommels.
export function duel(group,r){
  const step=biome(group,r),pos=[],tags=[],indices=[]
  const detail=(r.lod|0)<2
  function weapon(form,side){
    const curved=form==='s'||form==='k',heavy=form==='h'||form==='a'
    const hilt=form==='d'?-.91:form==='l'||form==='b'?-1.49:-1.35
    const handle=form==='p'||form==='t'||heavy?-2.64:hilt-.7
    // Each cross section contains x, y, width and depth.
    function solid(part,...cuts){
      const offset=pos.length/3
      for(let i=0;i<cuts.length;i++){
        const [x,y,w,z]=cuts[i]
        for(let j=0;j<4;j++){
          pos.push(x,y+(j===0?w:j===2?-w:0),j===1?z:j===3?-z:0)
          tags.push(side,part,j)
          if(!i)continue
          const a=offset+i*4+j,b=offset+i*4+(j+1)%4
          indices.push(a-4,b-4,a,a,b-4,b)
        }
      }
    }
    solid(1,[handle-.14,0,.001,.001],[handle,0,.126,.126],[handle+.14,0,.06,.06],[hilt,0,.06,.06])
    if(detail)for(let i=0;i<6;i++){
      const x=handle+.12+i*.077
      solid(2,[x,0,.064,.064],[x+.033,0,.074,.074],[x+.052,0,.064,.064])
    }
    if(!heavy){
      const width=form==='d'?.23:form==='r'?.37:.43
      solid(2,[hilt-.14,0,.001,.001],[hilt-.031,0,width*.71,.136],[hilt+.072,0,width,.074],[hilt+.16,0,.09,.062])
      for(const d of [-1,1])solid(3,[hilt,.014*d,.01,.09],[hilt+.04,d*width*.7,.067,.111],[hilt+.26,d*width*1.14,.001,.001])
    }
    if(form==='a'){
      solid(2,[hilt,0,.067,.067],[-.62,0,.071,.071],[-.2,0,.12,.099],[.48,0,.072,.088])
      solid(0,[-.89,0,.001,.001],[-.47,0,.71,.094],[-.13,0,.83,.138],[.14,0,.63,.11],[.37,0,.08,.019])
      solid(3,[-.46,0,.001,.149],[-.16,0,.52,.16],[.09,0,.002,.131])
    }else if(form==='h'){
      solid(2,[hilt,0,.057,.066],[-.52,0,.073,.085],[-.16,0,.22,.11])
      solid(0,[-.78,0,.49,.136],[-.66,0,.66,.28],[.11,0,.69,.28],[.28,0,.47,.136])
      solid(3,[-.51,0,.57,.304],[-.39,0,.64,.325],[-.33,0,.67,.324])
    }else{
      const width={d:.12,r:.066,s:.14,k:.16,l:.16,p:.167,t:.101,f:.125,b:.263}[form]
      const tip=form==='p'?.94:form==='d'?.37:.68
      const coords=[],groove=[],steps=form==='f'?(detail?52:26):curved?(detail?24:14):9
      for(let i=0;i<=steps;i++){
        const u=i/steps,x=hilt+(tip-hilt)*u
        const y=curved?(form==='k'?.32:.19)*u*(u-.56)*3:form==='f'?.076*Math.sin(u*19):0
        let w=width*(.96-.19*u)*Math.min(1,5*(1-u))
        if(form==='p')w*=.37+.79*Math.sin(Math.PI*u*u)
        if(form==='b')w*=1+.17*Math.sin(u*21)
        if(form==='k')w*=.68+u*.85
        const z=w*.43+.008
        coords.push([x,y,w,z])
        groove.push([x,y,w*.18,z+.019])
      }
      solid(0,...coords)
      solid(3,...groove)
      if(form==='t')for(const d of [-1,1])solid(0,[-.98,0,.038,.047],[-.57,.29*d,.093,.053],[.13,.34*d,.072,.049],[.58,.29*d,.001,.001])
      if(form==='k')solid(3,[.15,.22,.056,.042],[.45,.42,.094,.069],[.51,.05,.001,.001])
    }
  }
  const arms=r.arms||'ll'
  weapon(arms[0],1)
  weapon(arms[1],-1)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('traits',new T.Float32BufferAttribute(tags,3))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  const uniforms={
    phase:{value:0},angle:{value:(r.tilt||0)*Math.PI/180},hold:{value:r.loop?1:0},
    drift:{value:new T.Vector2()},first:{value:new T.Color(r.colors[1])},second:{value:new T.Color(r.colors[0])},
    style:{value:['cinematic','natural','stylized','toon'].indexOf(r.style)}
  }
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
    vertexShader:`
      uniform float phase,angle,hold;
      attribute vec3 traits;
      varying vec3 n,tag;
      varying vec4 edge;
      void main(){
        float cycle=sin(phase*6.283185);
        float t=hold>.5?.452+.062*cycle:phase;
        float attack=smoothstep(.04,.44,t);
        float recoil=smoothstep(.51,.91,t);
        float s=traits.x;
        float delta=t-.444;
        float hit=exp(-abs(delta)*31.);
        float spring=sin(76.*max(0.,delta))*exp(-19.*abs(delta));
        float sweep=1.-attack+.36*recoil;
        float theta=angle+(s<0.?2.08:0.)+s*(.92*sweep-.09*hit-.45*recoil);
        mat2 turn=mat2(cos(theta),sin(theta),-sin(theta),cos(theta));
        vec3 p=position;
        p.x-=1.51*(1.-attack)+1.08*recoil+.18*spring;
        p.xy=turn*p.xy;
        p.z+=.39+s*(.136-.086*hit)+.1*(1.-attack);
        p.y+=2.46+.33*recoil;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        n=normalMatrix*vec3(turn*normal.xy,normal.z);
        tag=traits;
        float alpha=smoothstep(.015,.23,t)*(1.-smoothstep(.59,.87,t));
        edge=vec4(position.x,position.y,alpha,hit);
      }`,
    fragmentShader:`
      uniform vec3 first,second;
      uniform float phase,style;
      varying vec3 n,tag;
      varying vec4 edge;
      void main(){
        if(edge.z<.004)discard;
        vec3 pigment=tag.x>0.?first:second;
        vec3 normal=n/max(length(n),.00001);
        float side=abs(dot(normal,normalize(vec3(.2,.8,.55))));
        float gleam=pow(side,16.);
        float horizon=reflect(vec3(0.,0.,-1.),normal).y;
        float metal=smoothstep(-.17,.094,horizon);
        float bevel=pow(max(0.,1.-abs(normal.z)),2.6);
        float polish=.5+.5*sin(edge.x*76.+sin(edge.x*18.+tag.x*5.)*2.7);
        float stripe=exp(-26.*abs(edge.x+2.55-5.*phase));
        float strike=edge.w*exp(-abs(edge.x)*6.);
        float flame=.73+.24*sin(edge.x*8.-phase*35.);
        vec3 color=mix(vec3(.025,.038,.055),pigment,.18+.61*side);
        color+=vec3(.086,.11,.14)*side+vec3(gleam*.83);
        color*=.63+.59*metal+.059*polish;
        color+=vec3(.56,.71,.87)*bevel+vec3(.73,.97,1.)*exp(-31.*abs(horizon-.064));
        if(tag.y>.5)color=vec3(.057,.032,.031)+.063*side;
        if(tag.y>1.5)color=vec3(.83,.44,.16)*(.31+side)+gleam;
        if(tag.y>2.5)color=pigment*(flame*2.56)+vec3(.09,.13,.17);
        color+=vec3(1.,.96,.79)*(1.73*stripe+3.16*strike);
        if(style>1.5)color=floor(color*4.)*.25;
        gl_FragColor=vec4(color,edge.z);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false;mesh.renderOrder=7;mesh.name='Duel · forged pair'
  group.add(mesh)
  // Contact precedes the recoil. Every spark is positioned from elapsed
  // time after the physical clash rather than the number of frames drawn.
  if(!r.loop&&(r.lod|0)<3){
    const cloud=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
    const count=Math.max(16,Math.round((r.density??1)*(detail?129:68)))
    const key=new Float32Array(count*3)
    let seed=(r.seed??r.id)>>>0
    for(let i=0;i<key.length;i++)key[i]=((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    cloud.instanceCount=count
    cloud.setAttribute('jitter',new T.InstancedBufferAttribute(key,3))
    const sparks=new T.ShaderMaterial({
      uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`
        uniform float phase,angle;
        uniform vec2 drift;
        attribute vec3 jitter;
        varying vec4 v;
        void main(){
          float t=(phase-.444)*${r.duration.toFixed(5)};
          float age=(t-.055*jitter.z)/(.21+.41*jitter.y);
          if(age<0.||age>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
          float a=angle+6.2831853*jitter.x;
          vec3 force=vec3(cos(a),sin(a),jitter.z-.5)*(.48+1.93*jitter.y);
          vec3 p=vec3(0.,2.46,.57)+force*(age*1.74-.74*age*age);
          p.y-=1.11*age*age;
          p.xz+=drift*.055*age*age;
          vec4 mv=modelViewMatrix*vec4(p,1.);
          vec3 vel=force*(1.74-1.48*age)-vec3(0.,2.22*age,0.);
          vec2 dir=normalize((mat3(modelViewMatrix)*vel).xy+.00001);
          vec2 size=vec2(.007+.015*jitter.x,.016+.16*jitter.z*(1.-age));
          mv.xy+=mat2(dir.y,-dir.x,dir.x,dir.y)*(position.xy*size)*length(modelViewMatrix[0].xyz);
          gl_Position=projectionMatrix*mv;
          v=vec4(position.xy,jitter.x,1.-smoothstep(.22,1.,age));
        }`,
      fragmentShader:`
        uniform vec3 first,second;
        varying vec4 v;
        void main(){
          float d=length(v.xy);
          float a=1.-smoothstep(.08,.98,d);
          vec3 col=mix(first,second,v.z)+vec3(1.,.86,.49)*exp(-3.1*d);
          gl_FragColor=vec4(2.36*col,a*v.w);
          #include <colorspace_fragment>
        }`
    })
    const contact=new T.Mesh(cloud,sparks)
    contact.name='Duel · collision sparks'
    contact.frustumCulled=false;contact.renderOrder=10;group.add(contact)
  }
  if(r.variant===24||r.variant===68){
    const forge=r.variant===24
    function batch(g,n,vert,frag,solid=false){
      const shape=new T.InstancedBufferGeometry().copy(g)
      shape.setAttribute('layer',new T.InstancedBufferAttribute(Float32Array.from({length:n},(_,i)=>i),1))
      shape.instanceCount=n
      const base=`
        uniform float phase,angle,style;
        uniform vec2 drift;
        uniform vec3 first,second;
        varying vec4 v;
        float hash(float n){return fract(sin(72.31*n+1.23)*735.536);}
      `
      const m=new T.Mesh(shape,new T.ShaderMaterial({
        uniforms,transparent:true,side:T.DoubleSide,forceSinglePass:true,
        depthWrite:solid,blending:solid?T.NormalBlending:T.AdditiveBlending,
        vertexShader:base+'attribute float layer;'+vert,fragmentShader:base+frag.replace('DONE','\n#include <colorspace_fragment>\n')
      }))
      m.frustumCulled=false;m.renderOrder=solid?8:9;group.add(m)
    }
    if(forge){
      // A brass head and a steel pin travel as one tumbling projectile.
      const rivet=new T.LatheGeometry([
        [0.,-.61],[.22,-.57],[.23,.29],[.51,.3],[.58,.44],[.49,.62],[.16,.71],[0.,.71]
      ].map(v=>new T.Vector2(...v)),8)
      batch(rivet,detail?36:20,`
        varying float cap;
        void main(){
          float t=clamp((phase-.417-.053*hash(layer))/.394,0.,1.);
          float a=layer*2.39+.34*hash(layer+.31);
          float rad=(1.-pow(1.-t,2.))*(1.72+2.14*hash(layer+.41));
          vec3 p=vec3(cos(a)*rad,2.46+sin(a)*rad+1.46*t-2.71*t*t,.51+1.7*t*sin(layer*37.));
          p.xz+=drift*.18*t*t;
          vec3 b=position*(.096+.196*hash(layer+.33))*sin(t*3.14159);
          float twist=a+t*7.;
          b.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*b.xy;
          b.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*b.xz;
          vec4 mv=modelViewMatrix*vec4(p+b,1.);
          cap=position.y;
          v=vec4(mv.xyz,1.-smoothstep(.59,1.,t));
          gl_Position=projectionMatrix*mv;
        }`,`
        varying float cap;
        void main(){
          vec3 n=normalize(cross(dFdx(v.xyz),dFdy(v.xyz)));
          float key=clamp(dot(n,normalize(vec3(-.6,.57,.53))),0.,1.);
          vec3 pigment=cap>.28?vec3(.94,.49,.15):vec3(.49,.61,.82);
          vec3 col=pigment*(.24+.84*key)+pow(key,13.)*1.35;
          if(cap>.43&&cap<.52)col+=vec3(.86,.21,.03);
          gl_FragColor=vec4(col,v.w);DONE
        }`,true)
      batch(new T.PlaneGeometry(2,2,detail?74:36,1),10,`
        void main(){
          float f=uv.x;
          float t=clamp((phase-.419-.009*layer)/.32,0.,1.);
          float a=layer*2.39+f*2.79+t*1.81;
          float r=(1.-pow(1.-t,2.))*(1.91+.91*hash(layer))+.078*sin(14.*f+layer);
          r+=position.y*(.023+.082*hash(layer+1.));
          vec3 p=vec3(cos(a)*r,2.46+sin(a)*r,.63+.51*sin(a));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          v=vec4(uv.x,position.y,hash(layer),sin(t*3.14159));
        }`,`
        void main(){
          float glow=pow(max(0.,1.-abs(v.y)),1.6);
          gl_FragColor=vec4(mix(vec3(1.,.26,.04),vec3(1.,.84,.43),glow)*1.76,glow*v.w*sin(v.x*3.14));DONE
        }`)
    }else{
      // The arc is pinned to each spear using the same recoil transform.
      batch(new T.PlaneGeometry(2,2,detail?96:44,1),detail?18:11,`
        vec2 endpoint(float side,float x){
          float recoil=smoothstep(.51,.91,phase);
          float spring=sin(76.*max(0.,phase-.444))*exp(-19.*abs(phase-.444));
          float attack=smoothstep(.04,.44,phase);
          float angle0=angle+(side<0.?2.08:0.)+side*(.92*(1.-attack+.36*recoil)-.09*exp(-abs(phase-.444)*31.)-.45*recoil);
          return vec2(0.,2.46+.33*recoil)+vec2(cos(angle0),sin(angle0))*(x-1.51*(1.-attack)-1.08*recoil-.18*spring);
        }
        void main(){
          float f=uv.x,k=hash(layer);
          float rise=sin(f*3.14159);
          float signY=mod(layer,2.)<.5?1.:-1.;
          float end=signY>0.?.94:-2.57;
          vec2 p=mix(endpoint(-1.,end),endpoint(1.,end),f);
          float noise=hash(floor(phase*39.)+floor(f*36.)+layer*81.);
          p.y+=signY*rise*(.79+1.62*k+.15*sin(7.*f+layer+phase*24.));
          p.xy+=.32*rise*vec2(cos(47.*f+layer+phase*8.),noise-.5);
          p.x+=position.y*(.022+.063*k)+drift.x*.032*rise;
          vec3 pt=vec3(p,.64+rise*sin(f*6.+layer)*.51);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
          v=vec4(f,position.y,k,smoothstep(.23,.45,phase)*(1.-smoothstep(.66,.86,phase)));
        }`,`
        void main(){
          float edge=pow(max(0.,1.-abs(v.y)),1.35);
          float surge=pow(.5+.5*cos(v.x*27.-phase*71.),5.);
          vec3 c=mix(vec3(.12,.45,1.),vec3(.71,.34,1.),v.z)+.68*surge;
          gl_FragColor=vec4(c*1.61,edge*v.w*(.53+.47*surge));DONE
        }`)
    }
  }
  return (time,wx=0,wz=0)=>{
    step(time,wx,wz)
    uniforms.drift.value.set(wx,wz)
    const t=time
    uniforms.phase.value=r.loop?(t/r.duration)%1:t/r.duration
  }
}
export {cueContacts}
