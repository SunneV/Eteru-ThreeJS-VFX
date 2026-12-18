import * as T from 'three'
import {gateContact} from '../../engine/events/flames.js'

// Each line is a hand-scored sequence. The three stage names are independent
// cues for the summoning rig, the path of the discharge, and the aftermath.
export function babylonCatalog(){
  const ink={
    sun:'Light 34102a ffa427 fff4ad', indigo:'Cosmos 120731 6757ed 7ffff8',
    ruby:'Blood 35041d e41853 ffc34e', sky:'Air 04295b 20beee eed9ff',
    dusk:'Shadow 21063f 9839dc ff9883', oasis:'Water 022647 08baba d6ffa3',
    brass:'Metal 310b0a d27232 ffe7a5', spark:'Lightning 151362 376cf7 ccfdff',
    ash:'Earth 250927 9b523a f8ca61', fire:'Fire 590722 ff4917 ffe15a',
    rose:'Arcane 380540 ee488e fffacd', silver:'Ice 101c47 7aabff d7fdff',
    jade:'Nature 012338 11bc85 eefa8c', pearl:'Light 332571 f98dcc fffbdf'
  }
  const scores=`sun 6.7 sun lance crater|Zenith Awakening|A solar lens opens overhead and drives a lance into a growing crater.
indigo 7.3 fault braid petals|Aeon Fissure|Dark matter ribbons braid across a fissure and scatter stellar petals.
spark 4.7 twins zig fence|Storm Border|Lightning bridges two gates and seals the contact with a wall of sparks.
oasis 6.4 tidal arch wave|Tidal Bridge|An arch of water bridges two eddies and rolls out in waves.
ruby 5.3 iris bite cuts|Nightbite|A red eye drives two fangs of light forward and leaves diagonal scars.
brass 6.9 locks chain prison|Command of Fetters|Giant links leap from the locks and snap a cage shut.
rose 5.7 lily flute petals|Lily of the Spheres|Gate petals channel power through spinning hoops to flower again below.
dusk 7.2 abyss spiral well|Throat of the Void|A narrowing helix of energy sinks into a gravity well.
sky 5.9 kite arc wings|Herald in Flight|A curved blade descends from a crystal shield and unfurls wings.
fire 5.4 furnace drill lava|Foundry Heart|Furnace rings fire a drill and open molten seams.
silver 5.1 spire refract shard|Ice Dispersion|A tower tip refracts a beam and grows ice spires at its focus.
ash 6.5 steps rake wall|Sand Stair|A beam rakes the stepped shrine and raises a wall of sand.
jade 6.3 roots vein tree|Heartbeat of the Grove|Roots carry light into the earth and sprout branches on impact.
pearl 8.1 moon orbit halo|Perigee|A moon guides orbiting sparks into a great luminous corona.
indigo 7.4 eclipse cut rift|Eclipse Fracture|The eclipse rim cuts the horizon and tears open a long window into space.
sun 5.2 horns spear cross|Golden Meridian|Horns catch a spear of light that marks the compass on impact.
ruby 6.2 pendulum pendulum net|Pendulum of Debt|A chain swings overhead and casts a net of bindings.
oasis 7.7 basin rain wave|Sea Above the Sands|An inverted basin rains down and pushes waves beyond its rim.
spark 4.2 pylons zig crown|Between Obelisks|An arc leaps between spires and raises a crown of bolts.
dusk 6.8 wheel ribbon veil|Veil of Omens|A wheel unwinds shadow into a curtain suspended in air.
sun 6.1 locks spear crater|Gate Cannon|Locks brace a long spear and recoil carves a circle into the ground.
brass 5.2 horns chain wall|Copper Bastion|A chain jerks the gate horns and pulls battlements from the soil.
dusk 6.7 fault bite prison|Chasm Jaws|A fault parts two fangs to close a prison of darkness.
fire 5.8 twins drill cross|Twin Burners|Twin hot vents twist fire into a scorched cross.
sky 4.9 sun rake wings|Solar Wind|The sun sweeps the ground and kicks up fans of wind.
silver 6.6 kite orbit shard|Frost Mirror|Particles orbit a mirror and crystallize into blades.
rose 6.5 iris vein tree|Eye of the Tree|An iris sends out luminous nerves which branch into a canopy.
oasis 5.6 abyss flute well|Abyss Bell|Rings of vibration descend into a second whirlpool and vanish underwater.
spark 4.6 wheel refract fence|Sky Commutator|A wheel splits lightning into wires that raise a palisade.
indigo 7.1 lily cut halo|Solstice Bloom|Petals part around a cosmic cut and release a halo.
ash 6.4 furnace rain lava|Crustfall|Heavy drops fall from a furnace and draw lava from the cracks.
jade 6.7 steps spiral petals|Garden Terraces|A vine winds around terrace steps and explodes into petals.
ruby 5.5 spire pendulum cuts|Needle of Judgment|A needle swings beneath a tower and slashes the air on a diagonal.
pearl 7.5 tidal ribbon veil|River Mist|A current lifts a luminous ribbon into a wall of mist.
sun 6.8 pylons braid net|Noon Loom|Two pillars weave gold strands into a net above the target.
dusk 8.1 moon arc rift|Moonbreak|A crescent follows the moon and tears the night along its edge.
sky 6.7 roots arch wave|Wellspring of Clouds|An arc of wind leaps from roots and clears dust in low waves.
rose 7.7 eclipse lance crown|Dusk Sceptre|An eclipse drives a lance into a crown of igniting jewels.
brass 6.4 pendulum rake wall|Bronze Ram|A pendulum sweeps low and triggers a line of battlements.
oasis 6.5 basin zig well|Storm Well|A discharge travels from a basin into a collapsing well.
indigo 8.2 fault orbit rift|Rend the Firmament|Planetary orbits draw fractured edges into a new passage between worlds.
sun 7.1 sun flute crown|Morning Trumpets|Light travels through flaring hoops and ignites the points of a crown.
dusk 6.3 iris chain well|Pupil of the Abyss|An eye casts a linked anchor that draws the target into a vortex.
jade 5.8 lily refract tree|Lotus Veins|Light refracted through a calyx unfolds branches below the bloom.
fire 6.2 locks rain crater|Siege Furnace|Locks release glowing hail and break the ground into rings.
silver 5.3 abyss zig shard|Glacial Fault|An ice vortex sparks and throws sharp crystals upward.
rose 7.3 moon braid veil|Night Stitches|The moon braids two seams of light and suspends a soft veil.
brass 6.1 steps bite prison|Temple Trap|Fangs spring from stone steps and lock into bars.
spark 4.8 twins cut cuts|Charge Horizon|Tension between gates snaps into a series of cuts.
sky 7.3 kite spiral wings|Wandering Compass|A spiral descends from a diamond and parts the air into two wings.
ruby 6.5 wheel pendulum prison|Wheel of Penitence|A red pendulum thread falls from a wheel and closing ribs block escape.
oasis 7.3 spire ribbon wave|Tower Cascade|A winding river spills from a spire and ripples the surface below.
ash 6.8 horns arch lava|Caldera Gate|A fire arc erupts from horned gates and opens glowing seams in the earth.
sun 5.4 tidal spear net|Fisher’s Net|A spear pierces the tide and pulls a golden net behind it.
dusk 7.9 basin orbit halo|Midnight Observatory|Celestial bodies orbit above a bowl and form a luminous ring.
indigo 6.7 roots drill rift|Root of Dimensions|A rotating core pierces tangled roots and opens another fissure.
brass 5.6 eclipse chain cross|Lock the Sun|A chain descends from an eclipse to pin a cross to the ground.
pearl 6.6 pylons arc petals|New Moon Arc|A blade glides between pillars and leaves bright petals in its wake.
jade 5.9 pendulum vein tree|Seed in Motion|A pendulum scatters glowing seeds that sprout branches.
spark 4.1 furnace lance fence|High Voltage|A straight pulse from the furnace excites a vibrating electric curtain.
sky 6.2 locks arch wings|Gale Release|Chains give way and a bow of wind strikes and spreads wings.
fire 5.2 iris drill lava|Volcanic Eye|A jet from the pupil bores into the crust and releases magma.
dusk 7.6 sun cut veil|Last Light|A slash below the sun lifts a veil of dying rays.
sun 6.5 fault rain crown|Coronation of the Sky|Rays fall from a rift and meet on the tips of a crown.
rose 5.8 twins spiral petals|Double Rose|A spiral emerges between twin roses and casts petals outward.
silver 5.5 wheel braid shard|Frost on the Spokes|Twin streams of frost curl around an axle and shatter into crystals.
brass 6.7 moon chain net|Moon Hunt|A chain lowers from the moon and stretches a snare above the earth.
ruby 5.6 lily zig cuts|Voltage Thorns|Lightning leaps from a bloom to carve thornlike traces.
oasis 6.9 kite rain well|Mirror Rain|A prism seeds rain across a collapsing mirror of water.
indigo 8.4 abyss refract halo|The Long Return|Light splits around an abyss and reunites on a distant orbit.
sun 7.2 steps flute wall|Procession of Light|Luminous hoops flow down a temple stair and raise a gold wall.
jade 6.3 tidal vein tree|River Forest|Green veins flow from a delta and branch skyward where they meet.
spark 4.5 horns zig cross|Storm Fork|A fork attracts a bolt and sends energy in four directions.
ash 6.5 spire rake crater|Colossus Furrow|A tower beam ploughs the earth and traces a deep crater.
pearl 7.7 roots orbit petals|Garden Stars|Pearls of light orbit roots and bloom in motion.
dusk 7.3 pendulum bite rift|Rift Bell|A pendulum swings a pair of blades that bite a window into the night.
fire 5.1 pylons spear lava|Incandescent Rods|Two conductors launch a fiery spear to open a lava field.
oasis 6.1 furnace arch wave|Steam Pressure|An arc of steam erupts from a furnace and sends pressure waves along the ground.
sky 6.8 eclipse ribbon wings|Eclipse Feathers|A ribbon spills from beneath an eclipse and splits into flight feathers on contact.
rose 7.2 basin pendulum net|Scales of Dreams|A pendulum measures the sway of a bowl and casts a web.
brass 6.8 sun chain prison|Iron Day|Fetters fall from a burning circle and a cell closes over the mark.
silver 6.3 fault refract shard|Fault Prism|An icy fissure bends light and rebuilds itself from sharp needles.
indigo 8.6 twins orbit rift|Binary Horizon|Two distant worlds set matter in orbit and open a third passage.
pearl 7.4 iris flute halo|Dawn Pupil|A train of rings passes through an open eye and the last hangs in the sky.
spark 5.1 lily lance fence|Tesla Bloom|A flower focuses power into one discharge to ignite a row of secondary arcs.
ruby 5.5 locks cut cuts|Severed Oaths|A diagonal slash parts links and leaves sharp red marks.
fire 6.1 abyss bite crater|Fire Funnel|A vortex drops twin tongues of fire to burn a single crater.
sun 7.3 wheel spiral crown|Revolving Diadem|A gold spiral emerges from rotating machinery to raise a diadem.
ash 6.4 kite drill wall|Desert Wedge|A wedge screws into soil and raises a row of stone blocks.
jade 6.8 moon rain tree|Night Sowing|Branches of a sleeping tree ignite beneath lunar rain.
dusk 7.5 tidal pendulum veil|Shadow Lullaby|The tide lifts a pendulum weight and unfurls a dark curtain.
brass 6.6 roots chain cross|Earth Anchor|A chain sprouts from roots and anchors at a crossing of force lines.
spark 4.9 steps zig fence|Step Voltage|A spark hops down steps and reaches a luminous fence.
oasis 7.3 horns ribbon wave|Delta Horns|A ribbon of water spills between horns and glitters on successive waves.
rose 7.4 furnace braid petals|Alchemist’s Rose|A furnace braids two metals into an alloy of light that blooms on impact.
sky 6.3 pendulum arc wings|Pendulum Flight|A swinging blade lifts air into fans of feathers.
ruby 5.9 pylons bite net|Crimson Snare|Two fangs leap past pillars and unravel a crimson net.
indigo 8.8 basin spiral well|Ocean of Galaxies|A spiral current joins a cosmic basin to the abyss beneath it.
sun 7.9 spire spear crown|Tower of a Thousand Suns|A golden tower throws a spear that lights the beacons of a crown.
indigo 9.2 eclipse drill rift|The Vault Breaks|An eclipse focuses a spiral cannon and tears a second sky beneath the first.`
  return scores.trim().split('\n').map((line,variant)=>{
    const [code,short,name]=line.split('|')
    const [key,duration,source,flight,impact]=code.split(' ')
    const [element,...colors]=ink[key].split(' ')
    return {id:4401+variant,cat:'astral-arsenal',kind:'babylon',short,name,colors:colors.map(x=>'#'+x),
      mods:[],size:1,energy:1,duration:+duration,loop:false,variant,element,scaleTag:+duration>6.2?'epic':'medium',
      inspiration:'Astral Arsenal',influence:'Astral Arsenal',source,flight,impact}
  })
}

export function babylon(group,r){
  const {sin:S,cos:C,abs:A,PI:pi,min,max}=Math,tau=2*pi
  const k=r.variant%100,scene=r.source&&r.flight&&r.impact?r:babylonCatalog()[k]
  const mode={natural:1,stylized:2,toon:3}[r.style]||0,lod=min(3,max(0,r.lod|0))
  const detail=lod<2&&r.quality!=='eco',steps=[detail?(r.quality==='ultra'?108:84):42,62,42,27][lod],u=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
  const [ink,ray,star]=r.colors.map(c=>new T.Color(c)),U=value=>({value})
  const uni={ink:U(ink),ray:U(ray),star:U(star),t:U(0),phase:U(0),mode:U(mode),
    chaos:U(r.turbulence??1),strength:U(1),air:U(new T.Vector2()),center:U(new T.Vector3()),level:U(lod)}
  const head=`
    uniform vec3 ink,ray,star,center;
    uniform vec2 air;
    uniform float t,phase,mode,chaos,strength,level;
    float sat(float x){return clamp(x,0.,1.);}
    float hash(vec2 p){
      vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float field(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
                 mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    vec2 rotateBy(vec2 p,float a){return mat2(cos(a),sin(a),-sin(a),cos(a))*p;}
  `
  function draw(g,v,f,z,blend=T.AdditiveBlending){
    const material=new T.ShaderMaterial({uniforms:uni,side:T.DoubleSide,transparent:true,forceSinglePass:true,
      depthWrite:false,blending:blend,vertexShader:head+v,fragmentShader:head+f.replace('FINAL','\n#include <colorspace_fragment>\n')})
    const m=new T.Mesh(g,material);m.renderOrder=z;m.frustumCulled=false;group.add(m);return m
  }
  // Masks and stars follow a local basis in 3D. A moving parallax layer shows
  // a different part of the far field as the editor camera orbits the gate.
  const gateGeo=new T.BufferGeometry(),streamGeo=new T.BufferGeometry()
  function dynamic(geo,key,n,size){
    const a=new T.BufferAttribute(new Float32Array(n*size),size).setUsage(T.DynamicDrawUsage)
    geo.setAttribute(key,a);return a.array
  }
  const gp=dynamic(gateGeo,'position',72,3),guv=dynamic(gateGeo,'gateInfo',72,4)
  const gates=draw(gateGeo,`
    attribute vec4 gateInfo; varying vec4 p; varying vec3 eye;
    void main(){
      p=gateInfo;
      vec4 mv=modelViewMatrix*vec4(position,1.);
      eye=normalize(-mv.xyz)*mat3(modelViewMatrix);
      gl_Position=projectionMatrix*mv;
    }
  `,`
    varying vec4 p;varying vec3 eye;
    void main(){
      vec2 q=p.xy;
      float type=p.z;
      float d=length(q),a=atan(q.y,q.x+.00001);
      if(type==5.){
        float age=sat((phase-.526)*4.1);
        vec2 st=rotateBy(q,.11*t+.19*sin(7.*d-t*2.));
        float grit=field(st*8.-.84*age);
        if(level<2.)grit=.61*grit+.39*field(st*19.+grit-.79*age);
        float r=d-.72+.18*(grit-.5);
        float upper=exp(-abs(r)*27.);
        float foam=exp(-abs(r+.13)*8.6)*smoothstep(.41,.69,grit);
        float jet=pow(abs(cos(a*16.+grit*3.)),14.);
        float f=upper+foam*(.42+.92*jet);
        vec3 col=mix(ink,ray,.52+grit*.39)+star*(.58*upper+.49*foam);
        if(mode==3.)f=step(.51,f);
        gl_FragColor=vec4(col*(.91+f),sat(f*p.w*strength)*(1.-smoothstep(.82,1.,d)));
        #include <colorspace_fragment>
        return;
      }
      if(type==1.)d=max(abs(q.x),abs(q.y))+.21*min(abs(q.x),abs(q.y));
      if(type==2.)d=abs(q.x)+abs(q.y);
      if(type==3.)d=length(vec2(q.x,q.y+.12*sin(5.*q.x+t)+.071*sin(14.*q.x-t*2.)));
      if(type==4.)d+=.12*cos(a*7.+t*.67);
      float rimNoise=field(q*8.+t*.43)-.5;
      d+=rimNoise*(.036+.052*chaos);
      if(d>1.17)discard;
      vec2 uv=rotateBy(q*.95+.112*eye.xy,1.9*d-.24*t-.34*sin(t*.39+d));
      vec2 neb=uv*3.1+.2*vec2(sin(t*.4),cos(t*.3));
      float warp=field(neb)+.5*field(neb*2.5)+.25*field(neb*6.2);
      if(level<2.)warp+=.12*field(neb*14.)+.0625*field(neb*31.);
      float dust=sat((warp-.63)*1.59);
      float arm=exp(-abs(uv.y+.14*sin(uv.x*3.8))*3.8);
      vec3 col=ink*(.18+.47*dust)+ray*(dust*dust*.35+.32*arm*dust)+star*(arm*pow(dust,3.)*.45);
      vec2 farUV=rotateBy(q+.18*eye.xy,t*.053)*41.;
      float seed=hash(floor(farUV)),r=length(fract(farUV)-.5);
      float stars=step(.876,seed)*exp(-r*r*87.)*(.44+.4*sin(27.*seed+2.6*t));
      if(level<2.){
        vec2 nearUV=rotateBy(q+.38*eye.xy,-t*.04)*16.;
        float v=hash(floor(nearUV));
        vec2 delta=abs(fract(nearUV)-.5);
        stars+=step(.93,v)*exp(-20.*min(delta.x,delta.y)-6.*max(delta.x,delta.y))*(1.9+sin(v*74.+t));
      }
      col+=mix(ray,star,.84)*stars*2.7;
      float edge=abs(d-.88);
      float aa=max(.002,.49*fwidth(d));
      float line=exp(-edge/(.009+aa))+.52*exp(-abs(d-.98)/(.006+aa));
      if(level<2.&&mode<2.){
        float swirl=field(rotateBy(q,t*.37+d*2.)*31.);
        float peel=abs(d-.925-.029*sin(12.*a+2.*t)-.071*(swirl-.5));
        line+=.44*exp(-peel/(.003+aa))*(.48+swirl);
      }
      float fire=exp(-edge*7.7)*(.29+.94*field(q*22.-t*1.9));
      float bright=pow(abs(sin(a*12.+t*1.4+d*3.)),14.);
      if(mode==3.){
        col=floor(col*8.)/8.;
        line=step(edge,.032);
        fire=step(.43,fire)*.36;
      }
      col+=ray*fire*1.6+star*line*(1.28+bright*1.44);
      if(mode==2.)col+=ray*.18*(.5+.5*cos(d*51.-6.*t));
      if(mode==1.)col*=.77;
      gl_FragColor=vec4(col,(1.-smoothstep(.97,1.15,d))*p.w*strength); FINAL
    }
  `,4,T.NormalBlending)
  // Index once. At the end of each independent path the width pinches to
  // zero and a degenerate connector prevents stray segments between strokes.
  const cap=detail?5632:3072
  const xyz=dynamic(streamGeo,'position',cap*2,3),dir=dynamic(streamGeo,'flow',cap*2,3),style=dynamic(streamGeo,'paint',cap*2,4)
  const ids=new Uint16Array(cap*6)
  for(let i=0;i<cap-1;i++){const j=i*2;ids.set([j,j+1,j+2,j+2,j+1,j+3],6*i)}
  streamGeo.setIndex(new T.BufferAttribute(ids,1))
  const streams=draw(streamGeo,`
    attribute vec3 flow;
    attribute vec4 paint;
    varying vec4 shape;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      vec2 d=(mat3(modelViewMatrix)*flow).xy;
      vec2 side=vec2(-d.y,d.x)/max(.00001,length(d));
      float w=paint.y*(mode==1.?.79:mode==2.?1.21:1.);
      mv.xy+=side*w*length(modelViewMatrix[0].xyz);
      gl_Position=projectionMatrix*mv;
      shape=paint;
    }
  `,`
    varying vec4 shape;
    void main(){
      float u=shape.z,y=shape.x;
      float d=abs(y),f=shape.w;
      float power=abs(f);
      float spark=0.;
      if(f<0.){
        d=length(vec2(y,u*2.-1.));
        spark=exp(-18.*d)*3.;
        d*=1.24;
      }else if(power>1.5){
        float n=field(vec2(u*19.-t*3.,y*5.+t))-.5;
        d=abs(y+.18*chaos*n);
        float band=sin(55.*u-18.*t+14.*n+y*19.);
        float aa=sat(1.-fwidth(band)*.57);
        spark=exp(-abs(band)*4.8)*.55*aa+exp(-d*19.)*1.52;
        if(level<2.&&mode<2.){
          float curl=field(vec2(31.*u-t*5.,y*3.6+n*2.));
          float skin=abs(y+.13*n+.18*(curl-.5));
          float thread=abs(skin-.37-.082*sin(u*26.+t*7.));
          spark+=exp(-thread*35.)*(.44+.51*curl);
          d=mix(d,skin,.6);
        }
        d=max(.0,d+n*.078);
        power*=.49;
      }
      float core=exp(-d*6.8);
      if(f>0.&&level<2.&&mode<2.){
        float stream=field(vec2(u*15.-4.7*t,y*3.27));
        d=abs(d+.13*(stream-.5));
        power*=.78+.34*stream;
        spark+=.14*stream*exp(-abs(.55-d)*16.);
      }
      float glow=pow(max(0.,1.-d),2.);
      float flicker=.88+.093*sin(46.*u-4.1*t+.93*sin(32.*u+3.*t));
      vec3 c=mix(ray,star,sat(core+spark*.59))*(1.31+core*2.+spark);
      if(mode==1.)c=mix(c,ray,.52);
      if(mode==2.)glow*=.76+.24*cos(d*15.+u*2.);
      if(mode==3.){glow=step(d,.37);c=mix(ray,star,step(d,.13));}
      gl_FragColor=vec4(c,sat(glow*power*flicker*strength));FINAL
    }
  `,9)
  const sparks=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  const count=Math.max(32,Math.round((r.density??1)*(mode===0?635:mode===3?126:342)))
  let seed=r.seed??r.id
  sparks.instanceCount=count
  sparks.setAttribute('particle',new T.InstancedBufferAttribute(Float32Array.from({length:4*count},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)),4))
  draw(sparks,`
    attribute vec4 particle;
    varying vec4 light;
    void main(){
      float x=particle.x,y=particle.y,z=particle.z,w=particle.w;
      float a=6.283*y;
      float age=fract(x+.143*t);
      vec3 p,v;
      if(z<.65){
        age=sat((phase-.526-.082*x)/(.32+.19*z));
        v=vec3(cos(a)*(.6+3.*w),1.2+5.*x,sin(a)*(.6+3.*w));
        p=center+v*age;
        float ground=p.y-age*age*5.7;
        p.y=max(0.,ground)+.14*max(0.,-ground)*exp(-abs(ground));
        v.y-=11.4*age;
        if(ground<0.)v.y*=-.14;
      }else{
        a+=2.*age+t*.32;
        float rad=(1.-age)*3.95;
        p=vec3(rad*cos(a),.13+4.8*age,rad*sin(a));
        v=vec3(-sin(a),1.41,cos(a));
      }
      p.xz+=.12*air*age*age+.063*chaos*sin(p.yx*4.+t);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec2 dir=(mat3(modelViewMatrix)*v).xy;dir/=max(.001,length(dir));
      float size=(mode==3.?.021:.005)+.023*w*w;
      mv.xy+=(dir*position.y*(2.5+3.*z)+position.x*vec2(-dir.y,dir.x))*size*length(modelViewMatrix[0].xyz);
      light=vec4(position.xy,clamp(sin(age*3.14159),0.,1.),w);
      gl_Position=projectionMatrix*mv;
    }
  `,`
    varying vec4 light;
    void main(){
      float d=abs(light.x)+light.y*light.y;
      if(mode<2.)d=mix(d,length(vec2(light.x,light.y*.82)),.43);
      float a=mode==3.?step(d,.86):exp(-3.3*d);
      gl_FragColor=vec4(mix(ray,star,light.w)*3.5,a*light.z*strength);FINAL
    }
  `,11)
  let t=0,h=0,n=0,m=0,wx=0,wz=0
  const add=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z]
  const between=(a,b,f)=>[a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2])]
  const polar=(p,R,a,b=0)=>add(p,R*C(a),R*S(a)*C(b),R*S(a)*S(b))
  const each=(count,fn)=>{for(let i=0;i<count;i++)fn(i*tau/count,i,i/count)}
  const both=fn=>{fn(-1);fn(1)}
  const down=pi/2
  function portal(p,W,H,type=0,spin=0,tilt=0,opacity=1){
    if(n>=72||W<.002||H<.002||opacity<.005)return
    const cs=C(spin),sn=S(spin),a=C(tilt),b=S(tilt)
    const vert=(x,y)=>{
      const dx=x*W,dy=y*H,z=dx*sn+dy*cs
      gp[3*n]=p[0]+dx*cs-dy*sn;gp[3*n+1]=p[1]+z*a;gp[3*n+2]=p[2]+z*b
      guv[4*n]=x;guv[4*n+1]=y;guv[4*n+2]=type;guv[4*n+3]=opacity;n++
    }
    const e=1.21
    vert(-e,-e);vert(e,-e);vert(e,e);vert(e,e);vert(-e,e);vert(-e,-e)
  }
  function path(N,width,energy,fn,fade=.0){
    if(m+N+4>=cap||width<.0002||A(energy)<.005)return
    let a=fn(0),p=a
    for(let i=0;i<=N;i++){
      const b=i===N?p:fn((i+1)/N),f=i/N,w=(1.-fade+fade*4*f*(1.-f))*width
      const put=weight=>{
        for(let l=m*2;l<m*2+2;l++){
          const v=3*l,c=4*l,x=l%2?1:-1
          xyz[v]=p[0];xyz[v+1]=p[1];xyz[v+2]=p[2]
          dir[v]=b[0]-a[0];dir[v+1]=b[1]-a[1];dir[v+2]=b[2]-a[2]
          style[c]=x;style[c+1]=x*weight;style[c+2]=f;style[c+3]=energy
        }
        m++
      }
      if(!i)put(0)
      put(w)
      if(i===N)put(0)
      a=p;p=b
    }
  }
  const line=(a,b,w=.045,e=.88)=>path(1,w,e,f=>f?b:a)
  const flare=(p,R,f=.87)=>path(1,R,-f,v=>add(p,0,(2*v-1)*R))
  const arc=(p,R,angle=0,len=tau,w=.048,tilt=0,bright=.92,fade=0)=>
    path(max(6,Math.ceil(steps*A(len)/tau)),w,bright,v=>polar(p,R,angle+len*v,tilt),fade)
  function rune(p,R,angle=0,tilt=0){
    arc(p,R,0,tau,.041,tilt)
    arc(p,R*.91,0,tau,.019,tilt)
    const N=detail?36:18
    each(N,(a,i)=>{
      const f=a+angle
      if(i%3===0){
        line(polar(p,R*.92,f,tilt),polar(p,R*1.14,f,tilt),.054)
        flare(polar(p,R*1.14,f,tilt),.16)
        arc(p,R*1.064,f+.06,3*tau/N-.12,.022,tilt)
      }else line(polar(p,R*.94,f,tilt),polar(p,R*1.039,f+.031,tilt),.023)
    })
  }
  function rayBeam(a,b,W=.36){
    line(a,b,W*1.91,.24);line(a,b,W,2.1)
    if(detail)both(s=>path(39,W*.127,.86,f=>add(between(a,b,f),s*W*(.48+.38*S(13.*f+t*4))*S(pi*f),0,W*.3*C(10*f-t)),.89))
  }
  function links(a,b,sag=.51,R=.15){
    const L=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),N=max(3,Math.floor(L/(R*1.51)))
    const at=v=>add(between(a,b,v),0,-sag*S(v*pi),.11*S(v*tau)*C(t))
    path(N,.25,.25,at)
    for(let i=0;i<N;i++){
      const d=at(i/N),e=at((i+1)/N),p=between(d,e,.5),ang=Math.atan2(e[1]-d[1],e[0]-d[0])
      path(detail?12:7,.039,.93,g=>{
        const w=S(tau*g)*R*(i%2?.42:.73),l=C(tau*g)*R*1.18
        return add(p,C(ang)*l-S(ang)*w,S(ang)*l+C(ang)*w,S(tau*g)*R*(i%2?.72:.24))
      })
    }
  }
  function shard(a,b,wide=.21){
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),h=between(a,b,.36)
    line(a,b,wide*1.68,.74)
    both(i=>{
      const g=polar(h,wide*i,angle+down)
      line(a,g,.042);line(g,b,.042)
    })
  }
  const floor=[0,.092,0],up=[0,4.36,-.62],left=[-2.85,3.98,-.4],right=[2.6,.83,.5]
  function cast(g,b){
    let A=up,B=floor
    const z=1.-.42*b,d=t*.41
    switch(scene.source){
      case 'sun':
        portal(A,1.56*g,1.56*g,0,0,.53)
        rune(A,1.71*g,d,.53)
        each(16,(a,i)=>shard(polar(A,1.57*g,a+d,.53),polar(A,(i%2?2.16:1.88)*g,a+d,.53),.046))
        break
      case 'fault':
        A=[-.32,3.86,-.65];B=[1.29,.17,.42]
        portal(A,g*3.47,g*.85*z,3,.18)
        both(i=>path(steps,.073,1.02,v=>add(A,(v-.5)*7.8*g,((v-.5)*1.45+.91*i*S(v*pi)+.23*S(v*27+t))*g),.84))
        break
      case 'twins':
        A=left;B=right
        both(i=>{
          const p=i<0?A:B
          portal(p,1.25*g,1.25*g,0,0,.14*i)
          rune(p,1.33*g,d*i,.14*i)
          arc(p,1.62*g,d*i,4.31,.11,.14*i,.88,.84)
        })
        break
      case 'tidal':
        A=[-2.76,.46,0];B=[2.76,.46,0]
        both(i=>{
          const p=i<0?A:B
          portal(p,1.67*g,1.61*g,0,0,1.24)
          each(3,(a,j)=>arc(add(p,0,j*.14),g*(1.9-j*.24),a+t*i,4.,.082,1.26,.94,.87))
        })
        break
      case 'iris':
        A=[0,3.62,-.52]
        portal(A,g*2.15,1.43*g*z,0,0,.1)
        both(i=>path(steps,.154,1.,v=>add(A,(v-.5)*5.82*g,i*g*S(v*pi)*1.49*z),.87))
        portal(add(A,.25*S(t),0,.21),.34*g,1.27*g*z,2)
        break
      case 'locks':
        A=[0,3.69,-.38];portal(A,g*1.58,g*1.58,1,pi/4);rune(A,g*1.73,d)
        both(i=>{
          const p=add(A,i*1.44*g,0,.12)
          links(add(A,i*4.44*g,1.56,.16),p,.9*(1-b))
          shard(p,add(p,i*.45,.67),.11)
        })
        break
      case 'lily':
        A=[0,3.6,-.61];portal(A,1.66*g,1.66*g,4)
        each(7,(a,i)=>path(Math.floor(steps*.55),.072,.96,f=>polar(A,g*(.76+1.6*S(f*pi)),a+.59*(f-.5)+d*.67,.12),.65))
        break
      case 'abyss':
        A=[0,3.62,-.75]
        portal(A,g*1.86,g*1.86)
        each(5,a=>path(steps,.125,.79,f=>polar(A,g*(1.67+f*1.42),a+f*2.74-t,.25*S(5*f)),.94))
        break
      case 'kite':
        A=[-1.6,3.55,-.39];B=[1.71,.26,.45]
        portal(A,1.93*g,2.21*g,2)
        each(4,(a,i)=>{const p=polar(A,g*(i%2?2.13:1.87),a)
          line(p,polar(A,g*(i%2?1.87:2.13),a+down),.068)
          shard(p,polar(A,g*2.46,a),.08)})
        break
      case 'furnace':
        A=[0,3.82,-.56]
        for(let i=3;i>=0;i--){
          const p=add(A,0,i*.53)
          const R=g*(1.16+i*.23-.19*S(t*2+i))
          if(i===0)portal(p,R,R,0,0,1.08)
          arc(p,R,0,tau,.14,1.08);arc(p,R*1.13,d*(i%2?1:-1),4.4,.046,1.08)
        }
        break
      case 'spire':
        A=[-2.2,4.66,-.34];B=[1.6,.14,.12]
        portal(A,g,g,2)
        both(i=>{line(add(A,i*1.04*g,-4.55),A,.097)
          for(let j=1;j<=4;j++)shard(add(A,i*.23*j*g,-j),add(A,i*.41*j*g,-j+.66),.092)})
        break
      case 'steps':
        A=[-1.9,4.31,-.62];B=[1.64,.21,.13]
        portal(A,g*1.13,g*1.13,1)
        for(let i=0;i<7;i++){
          const p=add(A,0,-.96-.47*i,i*.16)
          each(4,a=>line(polar(p,(1.27+i*.31)*g,a+.69,down),polar(p,(1.27+i*.31)*g,a+.69+down,down),.065))
        }
        break
      case 'roots':
        A=[-2.44,1.68,-.35];B=[1.58,.22,.46]
        portal(A,1.16*g,1.32*g,4)
        each(9,(a,i)=>path(22,.081,.88,f=>add(A,(.45+1.35*f)*C(a)*g+.089*S(f*9+i+t),-1.62*f,1.35*S(a)*f),.61))
        break
      case 'moon':
        A=[1.22,3.77,-.7];B=[-1.26,.51,.28]
        portal(A,1.9*g,1.9*g)
        both(i=>arc(add(A,i*.34,0,.12),g*1.71,.63+d*i,3.91,.28,.26,.92,1))
        break
      case 'eclipse':
        A=[0,3.58,-.8]
        portal(A,1.92*g,1.92*g)
        portal(add(A,.46*C(d),.21,.16),1.53*g,1.53*g)
        each(4,(a,i)=>arc(A,g*(2.08+i*.1),a-d,2.4,.11,.17,.85,.96))
        path(28,.086,.78,v=>add(A,(v-.5)*8.73*g),1)
        break
      case 'horns':
        portal(A,1.27*g,1.27*g,1,.785)
        both(i=>{for(let j=0;j<3;j++)path(32,.11-j*.025,.93,f=>add(A,i*g*(.37+(2.56+j*.22)*f),1.46*f-1.57*S(f*pi),.47*f),.86)})
        break
      case 'pendulum':
        A=[1.71*S(d*2),3.35+.53*Math.abs(C(d*2)),-.38]
        links([0,5.97,-.53],A,.16)
        portal(A,1.19*g,1.22*g,2,d)
        rune(A,1.24*g,d)
        B=[-.83*A[0],.22,.44]
        break
      case 'basin':
        A=[0,4.21,-.59]
        portal(A,2.84*g,2.84*g,0,0,1.2)
        for(let i=0;i<5;i++)arc(add(A,0,.26*i),g*(2.91-.17*i),0,tau,.052,1.2)
        break
      case 'pylons':
        A=[-2.52,3.94,-.5];B=[2.52,1.19,.28]
        both(i=>{
          const p=add(floor,i*2.52)
          shard(p,add(p,0,5.22*g),.46)
          const a=i<0?A:B
          portal(a,g*1.11,g*1.11,2)
          for(let j=0;j<4;j++)arc(add(p,0,.63+1.19*j),g*.71,d,5.5,.072,down)
        })
        break
      case 'wheel':
        A=[1.38,3.45,-.41];B=[-1.76,.18,.64]
        portal(A,1.42*g,1.42*g)
        rune(A,2.12*g,d)
        each(12,a=>line(polar(A,1.24*g,d+a),polar(A,2.1*g,d+a+.13),.089))
        break
    }
    return [A,B]
  }
  function launch(a,b,g,z){
    if(z<.002)return
    const end=between(a,b,g),at=v=>between(a,b,v*g)
    const w=.41*z
    flare(a,.48+z*.91,1.22)
    switch(scene.flight){
      case 'lance':
        rayBeam(a,end,w*1.41)
        both(i=>path(steps,.09,.89,v=>add(at(v),i*v*.58*z,.12*S(v*12+t),.24*C(v*8)),.78))
        break
      case 'braid':
        both(i=>path(steps,w*.68,2.1,f=>add(at(f),i*.7*S(f*10.-3.*t)*S(f*pi),0,i*.7*C(f*10.-3.*t)*S(f*pi)),.47))
        for(let i=1;i<5;i++)arc(at(i/5),.67*S(pi*i/5),i+t,4.19,.042,down)
        break
      case 'zig':{
        const q=Math.floor(t*13.)+.91*u((t*13.)%1,.52,1)
        const bolt=(v,j)=>add(at(v),S(v*pi)*S(v*67+q+j)*.38,S(v*pi)*C(v*39-q+j)*.31,.2*S(v*117+q))
        path(detail?78:39,w*.37,2.12,v=>bolt(v,0))
        path(27,w*1.47,.43,v=>bolt(v,0))
        if(detail)for(let i=0;i<5;i++)path(12,.054,.78,v=>add(bolt((i+.5+v*.63)/6,0),v*.56*S(i+q),v*.78*C(2*i+q)),.73)
        break
      }
      case 'arch':
        each(5,(s,i)=>path(steps,w*(i?.19:.82),i?.83:1.9,v=>{
          const f=v*g,e=S(f*pi)
          return add(at(v),.32*e*C(s+t),e*(2.5+.51*S(s+t)),e*S(s+t))
        },.37))
        break
      case 'bite':
        both(i=>{
          const p=add(at(.48),1.29*i,.57)
          shard(a,p,w*.63);shard(p,end,w*.85)
          path(steps,w*.53,.86,v=>add(at(v),i*1.38*S(v*pi),.57*S(v*pi)),.83)
        })
        break
      case 'chain':
        links(a,end,.23+.24*S(t*3),.207)
        both(i=>line(add(a,i*.3),end,.074*z,.64))
        shard(at(.77),end,.24)
        break
      case 'flute':
        rayBeam(a,end,w*.61)
        for(let i=0;i<9;i++){
          const v=(i+t*3)%9/9
          arc(at(v),(.31+v*1.11)*z,0,tau,.022+.087*v,1.21,.89)
        }
        break
      case 'spiral':
        each(3,s=>path(steps,w*.48,1.8,f=>polar(at(f),z*(1.29-.99*f),s+f*10-t*2.7,1.31),.83))
        break
      case 'arc':{
        const angle=Math.atan2(end[1]-a[1],end[0]-a[0])
        const p=polar(end,-1.62,angle)
        for(let i=0;i<4;i++)arc(p,1.62-i*.15,angle-1.42,2.84,i?.045:w,.24,i?.9:1.93,1.)
        both(i=>line(a,polar(p,1.62,angle+i*1.41),.066*z,.69))
        break
      }
      case 'drill':
        rayBeam(a,end,w)
        each(3,s=>path(steps,w*.42,2.05,v=>polar(at(v),z*(1.-v)*1.53,s+v*18-t*4,1.31),.42))
        break
      case 'refract':{
        const p=at(.32)
        rayBeam(a,p,w)
        each(6,s=>{
          const f=polar(at(.71),1.24*z,s+t,.72)
          line(p,f,.11*z,1.03);line(f,end,.15*z,1.21);flare(f,.62*z)
        })
        break
      }
      case 'rake':
        for(let i=0;i<7;i++){
          const f=S(h*15-.13*i)
          const p=add(end,1.78*f,.01,.77*C(h*15-.13*i))
          if(!i)rayBeam(a,p,w*.82)
          else line(a,p,.09*z,.83-i*.09)
          flare(p,.49*z)
        }
        break
      case 'vein':
        path(steps,w*.63,1.89,f=>add(at(f),.29*S(f*9+t)*S(f*pi),.33*S(f*12)*S(f*pi)),.61)
        for(let i=0;i<8;i++){
          const d=(i+.5)/9,p=add(at(d),.29*S(d*9+t)*S(d*pi),.33*S(d*12)*S(d*pi))
          path(18,.052*z,.91,v=>add(p,v*.84*S(i*4.),v*1.27+.11*S(v*10.),v*.34),.75)
        }
        break
      case 'orbit':
        each(3,(s,i)=>{
          const atAngle=f=>polar(at(f),1.33*S(f*pi),s+7*f+t*1.86,.99)
          path(steps,w*.27,.92,atAngle,.53)
          const p=atAngle(.24+.54*(.5+.5*S(t+s)))
          portal(p,.27*z,.27*z);flare(p,.62*z)
        })
        break
      case 'cut':
        path(steps,w*.63,1.86,v=>add(at(v),.53*S(v*pi),0,.41*S(v*pi)),.81)
        for(let i=0;i<5;i++){
          const p=at(.14+.17*i),f=(-.63+.23*S(i))*(i%2?1:-1)
          path(22,w*(i===2?.76:.27),1.22,v=>polar(p,z*(2*v-1)*(2.66-.37*i),f+.19*(v-.5)),.98)
        }
        break
      case 'spear':
        shard(a,end,w*.91)
        both(i=>{shard(at(.74),add(at(.51),.64*i),w*.26)
          line(add(at(.36),.17*i),end,.045*z,.89)})
        arc(at(.74),.67*z,t,tau,.087,1.15)
        break
      case 'pendulum':{
        const p=add(end,1.39*S(t*2.7),.71*(1-C(t*2.7)))
        links(a,p,.18)
        portal(p,.49*z,.49*z,2,t)
        arc(a,Math.hypot(p[0]-a[0],p[1]-a[1]),-2.42,1.88,w*.38,.15,.95,.97)
        break
      }
      case 'rain':
        for(let i=0;i<(detail?51:26);i++){
          const v=(t*.63+i*.174)%1,x=S(i*52)*1.81,y=C(i*41)*1.33
          line(add(at(v),x,0,y),add(at(min(1,v+.17)),x+.046*wx,0,y+.045*wz),(.034+.036*(i%3))*z,.93)
        }
        break
      case 'ribbon':
        for(let i=-6;i<=6;i++)path(steps,.042*z,.71,v=>add(at(v),(.47*i/6+1.12*S(v*8-t*2))*S(pi*v),.092*i*S(pi*v)*S(v*5),.66*C(v*8-t*2)),.82)
        break
    }
    flare(end,1.28*z,1.07)
  }
  function finish(p,g,b){
    if(g<.003)return
    const R=g*(1+b*.72),at=add(p,0,.071)
    flare(p,1.64*g,.91)
    switch(scene.impact){
      case 'crater':
        for(let i=0;i<4;i++)arc(at,(2.21-.35*i)*R,t+i,5.6,.15-i*.029,down,.83,.43)
        each(14,a=>line(polar(at,1.72*R,a,down),polar(at,2.61*R,a+.083,down),.068*g))
        break
      case 'petals':
        each(11,(a,i)=>path(27,.077*g,.87,f=>polar(add(at,0,.65*g*S(f*pi)),R*2.27*S(f*pi),a+.59*(f-.5)+.37*t,1.1),.83))
        break
      case 'fence':
        for(let i=-7;i<=7;i++){
          const x=i*.34*R
          path(13,.081*g,.91,v=>add(at,x+.092*S(v*37+i+t*20),v*(1.26+.73*S(i+t))*g,.23*S(i*3)),.54)
        }
        break
      case 'wave':
        for(let i=0;i<6;i++)path(steps,.093*g,.8,f=>polar(add(at,0,.093*S(f*31+t*3)),R*(.81+.41*i+.19*S(f*12+t)),tau*f,down),.49)
        break
      case 'cuts':
        for(let i=-2;i<=2;i++)path(17,.133*g,1.74,v=>add(at,(i*.79+1.47*(v-.5))*R,.07+v*1.36*g,(v-.5)*1.26),.96)
        break
      case 'prison':
        each(9,a=>path(23,.088*g,.95,v=>polar(add(at,0,v*2.26*g),R*1.41*(1.-.83*v**3),a+v*.54,down),.31))
        rune(at,1.54*R,t,down)
        break
      case 'well':
        portal(at,R*1.73,R*1.73,0,0,1.39)
        each(5,a=>path(steps,.139*g,1.,v=>polar(at,(2.57-2.28*v)*R,a+v*4.11-t,1.42),.91))
        break
      case 'wings':
        both(i=>{for(let j=0;j<9;j++)shard(at,add(at,i*R*(1.31+j*.15),g*(2.63-.23*j),.34*C(j)),.087*g)})
        break
      case 'lava':
        each(10,(a,j)=>path(21,.12*g,1.,v=>polar(at,2.36*v*R,a+.12*S(v*24+j),down),.62))
        break
      case 'shard':
        each(12,(a,j)=>{
          const p=polar(at,R*.57,a,down)
          shard(p,polar(add(at,0,(1.98+.78*S(j*13))*g),1.4*R,a+.26,down),.15*g)
        })
        break
      case 'wall':
        for(let i=-4;i<=4;i++){
          const x=.53*i*R,h=(1.74+.48*S(i*4))*g
          both(s=>line(add(at,x+.19*s*R),add(at,x+.19*s*R,h),.081*g))
          line(add(at,x-.19*R,h),add(at,x+.19*R,h),.083*g)
        }
        break
      case 'tree':
        for(let i=0;i<8;i++){
          const p=add(at,0,(1.59-.14*i)*g),z=(i%2?1:-1)*R
          const v=add(p,z*(.64+.13*i),.76*g,.47*C(i))
          shard(at,p,.096*g);shard(p,v,.061*g)
          both(s=>line(v,add(v,.37*s*R,.51*g),.045*g))
        }
        break
      case 'halo':
        rune(add(at,0,1.37*g),R*1.53,t*.66,.9)
        each(3,a=>arc(add(at,0,1.37*g),R*1.83,a+t,1.86,.13,.9,.95,.82))
        break
      case 'rift':
        portal(add(at,0,1.09*g,.42),2.71*R,.94*g,3,-.17)
        both(i=>path(steps,.089*g,.91,v=>add(at,5.95*R*(v-.5),g*(1.04-(v-.5)+i*S(pi*v)*.97+.19*C(v*23+t)),.44),.84))
        break
      case 'cross':
        each(4,a=>shard(at,polar(at,2.46*R,a+pi*.24,1.31),.19*g))
        arc(at,1.14*R,t,tau,.062,1.31)
        break
      case 'net':
        each(9,a=>line(at,polar(at,2.03*R,a,down),.043*g))
        for(let i=1;i<5;i++)each(9,a=>line(polar(at,.51*i*R,a,down),polar(at,.51*i*R,a+tau/9,down),.036*g))
        break
      case 'crown':
        rune(at,1.49*R,t,down)
        each(10,(a,i)=>{
          const p=polar(at,1.43*R,a,down),b=polar(add(at,0,g*(i%2?1.32:1.91)),1.71*R,a,down)
          shard(p,b,.21*g);flare(b,.32*g)
        })
        break
      case 'veil':
        for(let i=-12;i<=12;i++)path(28,.057*g,.63,f=>add(at,.194*i*R+.18*S(8*f+t+i*.34)+.054*wx*f*f,g*f*2.57,.54*C(i*.39)+.052*wz*f*f),.76)
        break
    }
  }
  return (time,windX=0,windZ=0)=>{
    t=time
    h=min(1,max(0,time/r.duration));wx=windX;wz=windZ;m=n=0
    uni.t.value=t;uni.phase.value=h;uni.air.value.set(wx,wz)
    uni.strength.value=u(h,0,.12)*(1-u(h,.82,1))
    const b=u(h,.49,.79),g=u(h,.01,.26)*(1-.79*u(h,.67,.95))
    const [a,p]=cast(g,b)
    uni.center.value.set(...p)
    launch(a,p,u(h,.29,gateContact),u(h,.17,.37)*(1.-u(h,.64,.82)))
    finish(p,u(h,.49,.65),u(h,.59,.9))
    if(['crater','wall','lava','wave','cuts','shard','cross','prison','fence'].includes(scene.impact)){
      // An initial compressed rim precedes the wider kick of displaced ground.
      const shock=delay=>{
        const age=(h-gateContact+.024-delay)/.245
        if(age<=0||age>=1)return
        const reach=(delay?3.5:4.7)*(1-(1-age)**3)
        portal(add(p,0,.066),reach,reach,5,.17*t,down,
          u(age,0,.1)*(1-u(age,.12,.95))*(delay?.61:1))
      }
      shock(0)
      if(scene.impact==='wall'||scene.impact==='crater')shock(.1)
    }
    gateGeo.setDrawRange(0,n);streamGeo.setDrawRange(0,max(0,m-1)*6)
    gates.visible=n>0;streams.visible=m>0
    for(const g of [gateGeo,streamGeo])for(const attr of Object.values(g.attributes)){
      const cnt=(g===gateGeo?n:m*2)*attr.itemSize
      attr.clearUpdateRanges()
      if(cnt>0){attr.addUpdateRange(0,cnt);attr.needsUpdate=true}
    }
  }
}
