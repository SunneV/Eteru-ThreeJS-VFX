import * as T from 'three'
import {biome,biomeScores,cueContacts,hasArrival} from '../biome/index.js'

// Palette, duration (negative for continuous spells), emission angle,
// followed by the timed paths defined in biome.js.
export function tempestCatalog(){
  const pigments={
    mist:['Water','0a1a39 42b2cf dcfefe'],deep:['Water','081744 3654d3 5be9fc'],
    jade:['Water','033a42 0da59a bfffde'],ice:['Ice','0e2454 5faaf9 ecffff'],
    rime:['Ice','261958 9e8eea d5ffff'],sand:['Earth','351620 c76b36 fff0a3'],
    clay:['Earth','22130e ac5738 ffba72'],ore:['Metal','141c2b 889ab8 ffd180'],
    ember:['Fire','511212 f65319 ffffac'],sun:['Fire','44121a f59123 fff3bb'],
    blue:['Fire','200c50 2577ff 9affeb'],ash:['Air','2a1c24 a07a77 ffddb0'],
    gale:['Air','112247 499cb4 b6ffee'],white:['Air','152d41 92b8cf ffffee'],
    bolt:['Lightning','160852 5236ec d7f1ff'],spark:['Lightning','422115 eeb844 fffbd4'],
    iris:['Arcane','210e52 bc4fe5 fff4ad'],leaf:['Nature','173123 51b977 d9ff9e'],
    dawn:['Light','633044 ff9456 fffbc2'],night:['Shadow','110e24 5746ab f490ce'],
    venom:['Poison','202712 99bc3c dbff93'],sky:['Cosmos','180c40 4f29c8 80fff7']
  }
  return biomeScores(3901,'high-sorcery','tempest','High Sorcery',pigments,`
Dewshot|mist 3.85 8 dew0 cocoon15/0/.6 slug38/8 spray58
Living Spring|jade -5.8 90 pool0 fountain16 river43
Aquifer Trail|deep 5.2 0 river0 fissure18 spring37 wakes61
Tidal Charge|deep 4.65 12 tide0 dew14 auger34/12 surf54
Captive Drop|mist 3.72 -90 tether0 dew17 snare29 crash49 pool66
Dam Breach|jade 5.5 -4 plates0 river14 tremor35 break51 cataract63
Twin Shore Vortex|deep 5.1 90 wakes0 funnel18 braid32 pressure53 shoal66
Reverse Falls|mist 4.68 90 cataract0 hood24 needles39 cap58
Foam Bloom|jade 4.3 66 pool0 dew19 lotus35 fan50 petals61
Deepwater Chime|deep 5.75 -90 bell0 hanging12 inward28 crash44 burst58 tide67
First Frost|ice 3.7 80 dew0 lattice22 wedge38 fall62
Crystal Denial|rime 4.2 -20 field0 dart17 prism29 split49 shards59
Hail Blades|ice 5.2 -86 cap0 dew12 hail35 steel51 fissure66
Glacier Upended|ice 5.33 97 river0 shelf19 plates38/180 break56 spring68
Frozen Mist Needle|rime 2.96 1 veil0 snare14 lance38 tremor51
Rime Trap|ice 4.15 90 pool0 creep13 jaws33 wedge44 crown60
Glass Thaw|mist 4.94 -90 prism0 glass22 split39 rain56 river65
Bay Freeze|ice 6.1 30 tide0 lattice16 shelf32 spine48 shards68
Icicle Roof|rime -6.75 -90 hood0 hanging19 hail47
Polar Roller|ice 4.91 -9 orbit0 coil14/90 auger39/-9 wedge54 break72
Fired Clay|clay 4.13 90 creep0 funnel15 plume35 plates49 burst67
Stone Round|sand 3.11 20 dunes0 inward12 slug36/20 crush61
Quicksand|sand -5.2 90 dunes0 funnel17 glass37/0/.71
Vein Mining|ore 4.78 60 fissure0 branch17 tremor32 split46 geysers60
Escarpment Shard|clay 4.8 -27 stairs0 islands19 comet39 wedge54 ash67
Stone Rib|sand 5.26 64 plates0 rib16 trident32 shards51 arch65
Mine Siege|ore 5.8 -90 arch0 steel16 drill37/180 crash50 pressure65
Silence Beneath Stone|clay 4.4 90 hood0 snare17 jaws35 fissure59
Golden Canyon Dust|sand -5.37 8 spine0 ash15 swarm35
Wandering Bluff|clay 6.25 90 plates0 islands13 lattice32 tremor46 crush58 dunes71
Ember Scratch|ember 2.95 26 inward0 cut25 flare40 ash56
White Heat Bolt|sun 4.27 0 funnel0 cocoon19 slug36 pressure55 flare66
Furnace Chimney|ember -5.9 90 creep0 plume17 ash45
Blue Fire Tongues|blue 4.02 78 dew0 trident26 whip41/75 flare62
Ignition Trail|sun 3.68 8 fissure0 ash14 lance35 geysers51
Searing Ribs|ember 5.3 90 rib0 inward17 glass32 crash49 crown61
Torch Wake|sun 3.43 33 tether0/125 cut31/2 wakes50 swarm60
Lava Glaze|ember 5.69 90 river0 plates19 tremor35 fissure53 fountain65
Ashland Verge|ash 4.84 -10 ash0 dunes14 fan34 counter47 shards63
Storm Furnace|blue 6.23 90 rain0 funnel18 coil31 bolt46 flare58 cap69
Pressure Tower|white 5.21 90 pool0 funnel13 helix34 cap52 pressure67
Feather Turn|gale 3.03 15 fern0 sickle23 wing43 leaves60
Silence Fracture|white 4.05 0 veil0 split21 inward34 lance52
Gust Trail|gale -4.7 18 ash0 shoal19 leaves38
Jet Deflection|white 3.8 52 river0 parry22 spring42/34 spray58
Air Cushion|gale 4.93 -90 fall0 field19 crash35 pressure50 plume63
Isthmus Wind|white 5.1 5 plates0 ash17 auger33 break55 wing65
Captive Gale|gale 5.17 90 twister0 basket17 snare35 knot49 burst65
Vertical Shear|white 3.82 90 helix0 twin22/90 sabre43/90 needles56
Supercell Rupture|gale 7.3 90 cap0 twister12 tether23 bolt41 split52 spray67 ash74
Dry Storm Roar|spark 5.8 -70 dunes0 ash13 cap29 bolt43/160 fissure58 flare69
Lightning Eye|bolt 4.41 90 orbit0 field15/0/.64 inward28 bolt44 burst56
Charge Network|bolt -5.31 14 branch0 web19 tremor37
Leaping Spark|spark 2.78 17 tremor0 whip24 fork41 swarm61
Parallel Thunder|bolt 5.54 -90 cap0 lattice24 bolt38/180 bolt51/165 pressure66
Water Conductor|bolt 4.76 90 river0 dew17 spring29 bolt43 branch57
Amber Flash|spark 4.64 0 prism0 inward26 lance42 split54 flare68
Faraday Cage|bolt 6.4 120 basket0 lattice16 bolt31/114 arch47 crown63
Arc Shock|spark 4.29 -8 fork0 twin17 tremor35 slug46/-8 spray61
Spire Attraction|bolt 5.36 90 spine0 snare18 steel34 geysers46 bolt61
Seed of Spring|leaf 4.84 90 dew0 fall16 creep28 lotus42 stamen61
Spore Harvest|leaf 5.7 -3 mushroom0 swarm21 inward39 ash58
Root Sap|leaf -6.1 90 river0 trunk14 branch36 hanging52
Venom Breath|venom 4.66 -14 hood0 spit22 tide40 plume59
Vine Weave|leaf 4.28 90 braid0 basket16 snare38 petals57
Bark Scar|leaf 4.46 35 trunk0 cut25 split41 swarm57
Fetid Marsh|venom -5.38 90 pool0 frond19 plume35/0/.64
Forest Grip|leaf 5.04 74 grove0 branch17 jaws35 tether48 spine60
Poison Barb|venom 3.12 5 fern0 dart21 lance38 spit56
Rain Rite|leaf 6.93 -90 dunes0 cap17 rain31 dew46 fountain54 lotus68
Prism Breaker|iris 4.84 15 orbit0 prism18 drill35/15 break51 burst65
Pocket Nebula|sky -6.2 90 orbit0 field17 swarm39 helix51/0/.6
Space Twist|iris 5.33 0 lattice0 knot19 snare36 auger47 split61
Curse Dispersal|dawn 5.17 90 cocoon0 ward19 wing39 pressure54 fall69
Night Hunger|night 4.79 -90 cap0 funnel22 jaws37 inward55
Edge of Radiance|dawn 3.56 30 sabre0 cut21 twin38 flare56
Invisible Seam|iris 4.75 80 web0 split21 braid39 lattice55
Falling Orbit|sky 6.4 -45 islands0 orbit18 comet39 crush56 swarm69
Dream Loop|night -5.42 45 knot0 hanging16 spiral33
Noon Fracture|dawn 5.44 90 glass0 tether21 split35 burst47 wing58 petals70
Underwater Blaze|blue 5.86 90 river0 funnel19 flare32 fountain46 cap59 rain70
Eclipse Fragments|night 5.77 90 field0 orbit12 sickle29 shards44 islands57
Sand Lightning|spark 4.61 85 ash0 twister16 bolt33 prism47 break63
Crystal River|rime 5.62 0 river0 wedge18 lattice31 shoal46 fall64
Vapor Spiral|mist -5.35 90 fountain0 dew14 twister33 plume51
Dome Eruption|sun 4.91 90 hood0 snare21 bolt37 flare51 shards65
Glass Storm|ore 5.78 0 dunes0 ash17 prism32 steel46 auger58
Snow Ash|rime 5.04 -87 plume0 cap19 hail37 ash52 pool68
Spark in the Fumes|venom 4.7 60 plume0 tether15 tremor34/60 burst47 pressure58
Lodestone|ore 5.36 90 islands0 snare16 field31 inward47 needles59
Seven Estuaries|deep 6.47 -90 cap0 cataract13 pool31 fork43 river53 shoal67
Cracking Sky|bolt 6.19 110 cap0 web14 prism27 lance41/110 split55 rain69
Ocean Crater|jade 6.67 -55 tide0 pool12 comet29 pressure46 spray58 funnel71
Red Drought|ember 5.94 90 pool0 dew18 ash33 fissure48 plume64
Gale Elevator|white 5.01 90 wakes0 funnel14 stairs29 islands46 leaves65
Dusk of the Elements|dawn 7.52 -90 grove0 petals13 field24 crash41 pressure52 frond65 swarm76
Glass Needle Valley|ice 6.5 90 cap0 rain16 glass29 wedge41 needles55 steel68
Prison of Time|sky 6.34 0 orbit0 lattice14 glass29 snare44 counter55 break68
Deep Mantle Pulse|clay 7.1 90 creep0 fissure17 tremor30 plates42 geysers55 crush68
Starbirth|sun 7.8 90 ash0 orbit11 inward24 cocoon36 flare48 pressure57 burst68 fall77`)
}

// A turbulent, camera-facing mass of vapor gathers around the focal point.
// The hot kernel then travels outwards along the authored launch vector.
export function tempest(group,r){
  const step=biome(group,r),angle=(r.tilt||0)*Math.PI/180
  const uniforms={
    seconds:{value:0},phase:{value:0},hold:{value:r.loop?1:0},wind:{value:new T.Vector2()},
    course:{value:new T.Vector2(Math.cos(angle),Math.sin(angle))},
    dye:{value:new T.Color(r.colors[1])},hot:{value:new T.Color(r.colors[2])},
    grain:{value:(r.seed??r.id)%139*.034},style:{value:['cinematic','natural','stylized','toon'].indexOf(r.style)}
  }
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:r.style==='toon'?T.NormalBlending:T.AdditiveBlending,
    vertexShader:`
      uniform vec2 wind,course;
      uniform float phase,seconds,hold;
      varying vec2 q;
      varying float heat,power;
      void main(){
        float p=hold>.5?.34+.087*sin(phase*6.283185):phase;
        power=smoothstep(.01,.32,p)*(1.-smoothstep(.48,.75,p));
        heat=smoothstep(.14,.43,p);
        float eject=smoothstep(.43,.71,p);
        float ignition=(p-.43)*21.;
        float radius=.17+power*(1.08+.093*sin(seconds*10.))+.98*exp(-ignition*ignition);
        vec3 point=vec3(course.x*2.7*eject,2.46+course.y*2.16*eject,.29);
        point.xz+=wind*(.022+.086*eject*eject);
        point.y+=.21*sin(eject*3.14159);
        vec4 mv=modelViewMatrix*vec4(point,1.);
        mv.xy+=position.xy*radius*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*mv;
        q=position.xy;
      }`,
    fragmentShader:`
      varying vec2 q;
      varying float heat,power;
      uniform vec3 hot,dye;
      uniform float seconds,style,grain;
      float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
      void main(){
        float d=length(q);
        if(d>1.||power<.003)discard;
        float t=seconds*1.86;
        float depth=sqrt(max(0.,1.-d*d));
        float spin=grain+.84*depth+.31*t;
        vec2 p=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*q*4.;
        p+=.26*depth*vec2(sin(t+grain),cos(t-grain));
        float a=n(p+vec2(t,-t*.21));
        float b=n(p*2.34+a*3.1-vec2(0.,t));
        float c=${(r.lod|0)<2?'n(p*5.31+b*-2.4+vec2(t,0.))':'.5*a+.5*b'};
        float mist=1.-smoothstep(.19,.97,abs(.43-d)+.41*(1.-c));
        float curl=sin(41.*d+9.*a-3.1*t+4.*b);
        float f=d+.19*(a-.5)+.07*(b-.5)+.038*(c-.5);
        float glow=exp(-4.3*d)*(1.+a+b+c)*power;
        float rim=exp(-abs(f-.39+.14*heat)*36.);
        float core=(1.-smoothstep(.025,.24,f))*heat;
        float arc=pow(.5+.5*curl,9.)*mist*(1.-smoothstep(.2,.72,d));
        float halo=pow(max(0.,1.-abs(q.y)*22.),8.)*heat;
        vec3 color=dye*(glow*1.14+.24*mist)+hot*(rim*.91+.36*glow+arc*.49)+vec3(3.31*core+halo);
        if(style==1.)color*=.77;
        float opacity=(1.-smoothstep(.68,1.,d))*power;
        if(style>1.5){
          color=f>.32?dye*.62:f>.16?hot:vec3(1.);
          opacity*=1.-smoothstep(.39,.445,f);
        }
        gl_FragColor=vec4(color,opacity);
        #include <colorspace_fragment>
      }`
  })
  const core=new T.Mesh(new T.PlaneGeometry(2,2),material)
  core.renderOrder=8;core.frustumCulled=false;core.name='Tempest · kernel';group.add(core)
  return (time,wx=0,wz=0)=>{
    step(time,wx,wz)
    uniforms.wind.value.set(wx,wz)
    uniforms.phase.value=r.loop?(time/r.duration)%1:time/r.duration
    uniforms.seconds.value=time
  }
}
export {cueContacts,hasArrival}
