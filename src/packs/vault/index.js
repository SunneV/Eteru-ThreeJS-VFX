import * as T from 'three'
import {royalPrism} from './royalPrism.js'

// One entry per score, with a matching scene in the renderer. The spell's
// identity is its geometry and timing, independently of the visible palette.
export function vaultCatalog(){
  const pigment={
    au:'Light 673706 f0a339 fff6ca', dusk:'Shadow 140825 9e48dc f59fbb', sky:'Air 173a70 56cbf4 ffeece',
    ruby:'Blood 3b0413 d92448 ffc572', jade:'Nature 052e31 0ec8a7 d8fd93', rose:'Arcane 501048 f05092 fff7ad',
    ice:'Ice 10254b 60b5e7 effaff', iron:'Metal 1a2539 7d9bb5 ffe3a1', red:'Fire 500915 f95117 ffc354',
    sea:'Water 022954 07a2bd f7fdff', star:'Cosmos 1b0e45 6854ef 77fff8', sun:'Light 562617 ffbd56 fffbdf',
    sand:'Earth 32101a c17741 ffe6b3', spell:'Arcane 291464 a478ff ffb78d', storm:'Lightning 133771 49a8ff ecfff1',
    ash:'Shadow 110d23 605773 ccabc8', venom:'Poison 132e32 94c828 fcff99', umber:'Fire 361020 d94826 ffd199'
  }
  const stories=`au 4.7|Crown of the Oath|A crown rises from an unspooled chain and folds its points over a seal.
iron 3.9|Crossed Fetters|Fetters hook into opposite corners and pull a seal taut.
ruby 4.4|Truce Knot|A blood ribbon ties two reliquaries into a figure eight and snaps at its crossing.
storm 3.6|Lightning Catcher|A rising anchor draws a storm down its dangling chain.
dusk 5.3|Price of Freedom|Three suspended locks burst in sequence and release a captive shadow.
sea 4.6|Tide Hunter|A twin barb pierces the swell and tugs on its return line.
jade 5.4|Verdant Yoke|Ground shackles sprout leaves as a flower climbs out of their loop.
ash 6.2*|Exile Crossing|A spectral bridge carries a spark between two shifting pillars.
rose 4.9|Thread of Fate|A radiant needle stitches two strands and pulls out a knot.
venom 4.3|Venom Link|Venom races along a coiled chain and springs a poisoned trap.
sun 5.6|Dawn Chalice|A goblet catches drops of sunlight and overflows onto the ground.
star 5.9|Atlas of Night|An open book releases a rotating chart of the stars.
rose 5.1|Reliquary Heart|Armor plates open around a heart as it beats twice.
sky 5.8*|Wind Lantern|A swinging lantern sweeps the ground with a cone of light.
ice 4.8|Mirror of Silence|An inverted blade breaks through a mirror from within.
spell 6.1|Oracle Breath|A censer exhales smoke that gathers into a watchful eye.
red 3.7|Victor’s Torch|A tilted torch lights a ring of fire in one sweep.
iron 5.2|Bell of Reprisal|A clapper strikes a mechanical bell and sends cones of resonance outward.
ruby 4.3|Usurper’s Stamp|A heavy signet stamps a scarlet mark into an altar.
jade 5.7|Rebirth Seed|A branch splits a stone seed and lifts its two halves apart.
au 6.1*|Imperial Clock|Three hands advance while the clock’s outer mechanisms turn back time.
sand 5.4|Inverted Hourglass|An hourglass overturns and its sand starts to rise.
spell 4.2|Stolen Seconds|A clock hand pulls the numerals from its face and threads them into a spiral.
ice 5.2|Frozen Hour|An icy dial arrests falling fragments and releases them all at once.
star 6.6*|Fragile Equilibrium|Pendulums of unequal length weave overlapping temporal arcs.
dusk 4.1|Echo of a Cut|Delayed echoes retrace a cut back to the blade.
storm 3.5|Recoil Spark|A bolt joins two clocks as they exchange hands.
iron 5.9*|Eternal Ratchet|A latch knocks interlocking gears forward one tooth at a time.
rose 4.6|Memory Replay|A swinging loop sheds bright impressions of its past positions.
sky 4.8|Meridian|A ray scans a tilted sundial and locks onto its zenith.
au 5.6|Vault Lock|A giant key turns nested tumblers and unlocks a vault door.
sun 4.2|Tribute|Coins arc between two scales and tip the balance.
spell 5.2|King’s Prism|A prism splits one concentrated beam into a razor fan.
ruby 4.1|Treasure from Ash|A chest throws off its lid and launches a spinning ruby.
sea 6.8*|Pearl of the Deep|An open shell balances a pearl on a rising jet.
storm 3.7|Conductor’s Arch|Current skips between the ribs of an arch and strikes the ground.
ash 5.8|Stone Curtain|Stone slabs part to expose a beam from the abyss.
red 4.6|Mint Surge|Hot dies collide and press a spray of molten coins.
jade 4.9|Horn of Plenty|An ivy horn spills a spiraling stream of seeds and leaves.
ice 5.1|Frost Casket|Crystal walls unfold into a flight of ice stairs.
iron 3.5|Phantom Forge|A hammer tempers a blade that rises above the anvil.
red 3.1|Comet Edge|A spinning axe falls along a steep arc and unleashes a wave of heat.
sky 3.8|Bow of Seven Winds|A bent longbow releases an arrow wrapped in a slipstream.
ruby 3.4|Oath Lance|A scarlet lance pierces a ring of thorns and becomes trapped.
star 4.3|Eclipse Buckler|A shield turns aside a diagonal ray and scatters it into a crescent.
sun 4.6|Trial of Steel|A horizontal sword turns upright and cleaves a runic circle.
dusk 3.9|Scythe of Oblivion|A sickle of dark mist carves through billowing veils.
sea 4.1|Abyssal Trident|A trident surfaces and raises three wave crests.
storm 3.2|Gale Whip|A chain cracks like a whip and sheds lateral discharges.
rose 4.4|Parting Daggers|Twin daggers circle an arc and cross at the hilt.
sand 5.6|Bastion Maze|Sliding walls reveal a spiral path into a fortress.
spell 4.9|Triangular Snare|Three corners draw a snare tight around a floating crystal.
sea 5.3|Gate Beneath the Wave|Twin waves rise as pillars and meet above a passage.
ice 5.2|Gallery of Mirrors|Rotating mirrors pass a single bright reflection between them.
storm 4.7|Induction Cage|Moving bars capture and compress an arc of electricity.
jade 6.2*|Temple Roots|Roots entwine hollow pillars and lift a hanging vault.
ash 5.2|Shadow Causeway|Bridge slabs assemble in the footsteps of a wandering light.
red 4.7|Iron Portcullis|A grille of incandescent bars drops and scatters embers along its base.
sky 5.8|Stairway of Wind|Translucent steps lift apart and unwind into a vortex.
star 6.1*|Tower of Spheres|Bands of orbs travel along a rising ribbon around a tower.
au 5.7|Scales of Judgment|Scales weigh a dark stone against a flame of light.
ruby 3.8|Mark of Rebellion|A crimson stroke cancels a seal and tears its sectors apart.
sky 4.3|Quill of Truth|A quill leaves a luminous signature on an unfolding scroll.
jade 5.4|Warden’s Laurel|Two branches weave a leafy wreath around a pulsing star.
iron 4.5|Seven Seals|Discs slide one at a time into sockets along a massive rim.
dusk 4.4|Broken Covenant|A tablet splits in two and sheds its words in sparks.
sun 5.1|Ray of Mercy|Fans of light converge into a single vertical ray.
spell 5.6|Runic Accord|Glyphs flow from twin orbits into one closed seal.
rose 5.7*|Crystal Arbiter|A moving pupil peers through the facets of a suspended diamond.
sand 4.2|Law of Weight|Suspended stones fall in sequence and lever a shield out of the ground.
star 6.5*|Armillary Sphere|Inclined orbits intersect around a star with a shifting pole.
sun 5.6|Rising Sun|A half-disc rises over the horizon and unfolds a fan of long rays.
ruby 5.3|Moon of Dusk|A dark orb passes over a disc and leaves a narrow crimson crescent.
storm 4.1|Starfall Thunder|Stars trace an arrowhead and release a bolt straight down.
ice 4.8|Cold Conjunction|Two chunks of ice converge on opposite orbits and split open.
sea 6.4*|Tidal Dance|A moon orbits an anchor and draws a wake of waves.
sky 5.2|Sky Sail|Starlight threads billow like a sail in a gust.
rose 4.5|Chalice Star|Light fills a cup and unfolds into a five-pointed star.
red 4.3|Meteor Heart|A falling fireball sheds its shell and slams its hot core into the ground.
au 6.2|Heaven’s Rim|A zodiac disc slides down a tilted axis of light.
venom 4.5|Earthen Fangs|Spikes erupt from the ground and bite down on a poisoned gem.
ice 4.3|Northern Rampart|Ice crystals rise in sequence and knit their points into a wall.
ruby 4.2|Scarlet Web|A mesh catches a falling drop and sags toward its center.
iron 3.6|Smith’s Clamp|Toothed jaws snap shut over a steel plate.
spell 5.6|Lens Trap|Rotating lenses focus their beams on a moving point.
red 4.1|Ember Fault|A fault races across the ground, venting fire along its path.
jade 4.8|Thorn Buds|Sharp buds close around an axis and bloom in layers.
ash 5.1|Prison Shadow|A collapsing cube of dark edges seals off its core.
sky 5.7|Gust Rings|Hidden vents redirect lateral pressure waves upward.
sea 5.4|Abyssal Sink|An anchor drops through concentric levels of spinning water.
sun 6.9|Throne of Radiance|Pillars and rays assemble a throne beneath a rising crown.
storm 5.8|Storm Muster|Storm banners snap taut and call down cascading lightning.
star 6.8|Nebular Edge|Galactic arms turn around a sword and collapse into the blade.
dusk 5.7|Night Diadem|A closed eye opens under a ring of inverted crystals.
rose 6.2|Contract Rose|A vortex of petals opens a rose around a burning rune.
sand 6.8|Pillar of Ages|Broken tiers of a stone monument rise and rotate independently.
sky 5.3|Wings of Return|Rings split open into wings of metallic feathers.
red 5.6|Eternal Crucible|Giant hammers forge a glowing core and throw up a crown of fire.
spell 6.4|Cathedral of Light|Vault ribs meet high above an opening passage.
au 7.2|Final Investiture|A crown, a blade and flying banners converge in a pillar of light.`
  return stories.trim().split('\n').map((line,variant)=>{
    const [key,short,name]=line.split('|')
    const [tone,length]=key.split(' '),[element,...colors]=pigment[tone].split(' ')
    const duration=parseFloat(length),loop=length.endsWith('*')
    return {id:2701+variant,cat:29,kind:'vault',short,name,colors:colors.map(x=>'#'+x),
      mods:[],size:1,energy:1,duration,loop,variant,element,scaleTag:duration>5.35?'epic':duration<3.6?'small':'medium',inspiration:'Relic Vault',influence:variant<50?'Relics & Seals':'Blade Arsenal'}
  })
}

// A small dynamic stroke buffer and a solid buffer carry all ceremony parts.
// Neither the number of rings nor the number of chain links adds draw calls.
export function vault(group,r){
  if(r.variant===32||r.id===2733)return royalPrism(group,r)
  const {sin:S,cos:C,abs:A,PI:pi,min,max}=Math,tau=2*pi
  const k=r.variant??0,film=r.style==='cinematic',ink=r.style==='toon',paint=r.style==='stylized',real=r.style==='natural'
  const lod=max(0,min(3,r.lod|0)),steps=[52,38,26,18][lod],detail=lod<2
  const density=r.density??1,U=x=>({value:x})
  const [base,mid,tip]=r.colors.map(c=>new T.Color(c))
  const uni={low:U(base),gold:U(mid),shine:U(tip),now:U(0),periodic:U(r.loop?1:0),phase:U(0),life:U(1),spark:U(new T.Vector3()),flash:U(0),force:U(new T.Vector2()),noise:U(r.turbulence??1),mode:U(ink?3:paint?2:real?1:0)}
  const head=`
    uniform vec3 low,gold,shine,spark;
    uniform vec2 force;
    uniform float now,periodic,phase,life,flash,noise,mode;
    float sat(float x){return clamp(x,0.,1.);}
    float hash(float a){return fract(sin(a*137.21+94.27)*6210.53);}
    vec3 tint(float v){return mix(mix(low,gold,smoothstep(.01,.57,v)),shine,smoothstep(.47,1.12,v));}
  `
  function draw(g,v,f,order,add=false){
    const material=new T.ShaderMaterial({uniforms:uni,transparent:true,side:T.DoubleSide,forceSinglePass:true,
      depthWrite:order===5,blending:add?T.AdditiveBlending:T.NormalBlending,
      vertexShader:head+v,fragmentShader:head+f.replace('FINAL','\n#include <colorspace_fragment>\n')})
    const m=new T.Mesh(g,material)
    group.add(m);m.renderOrder=order;m.frustumCulled=false
    return m
  }
  const lines=new T.BufferGeometry(),stone=new T.BufferGeometry()
  const capacity=3072,triCap=4608
  const positions=new Float32Array(capacity*6),offset=new Float32Array(capacity*6),amount=new Float32Array(capacity*8),indices=new Uint16Array(capacity*6)
  const verts=new Float32Array(triCap*3),types=new Float32Array(triCap*2)
  function dyn(g,key,arr,n){g.setAttribute(key,new T.BufferAttribute(arr,n).setUsage(T.DynamicDrawUsage))}
  dyn(lines,'position',positions,3);dyn(lines,'tangent3',offset,3);dyn(lines,'amount',amount,4)
  dyn(stone,'position',verts,3);dyn(stone,'shading',types,2)
  for(let i=0;i<capacity;i++){
    const a=2*i
    indices.set([a,a+1,a+2,a+2,a+1,a+3],6*i)
  }
  lines.setIndex(new T.BufferAttribute(indices,1))
  const rays=draw(lines,`
    attribute vec3 tangent3; attribute vec4 amount; varying vec4 style;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      vec2 dir=(mat3(modelViewMatrix)*tangent3).xy;
      vec2 normal=vec2(-dir.y,dir.x)/max(.00001,length(dir));
      bool flare=amount.w<0.;
      float width=amount.y*(flare?1.:(mode==3.?1.18:mode==2.?1.48:mode==1.?.64:1.));
      mv.xy+=normal*width*length(modelViewMatrix[0].xyz);
      style=amount;
      gl_Position=projectionMatrix*mv;
    }
  `,`
    varying vec4 style;
    void main(){
      float d=abs(style.x),s=style.z,f=style.w;
      float wiggle=.5+.5*sin(s*36.-now*4.+3.*sin(s*16.+now*3.));
      float ripple=.5+.5*sin(s*161.+now*10.)*noise;
      float w=clamp(d+.076*wiggle+.047*ripple,.0,1.);
      float intensity=exp(-5.3*w*w);
      float a=pow(max(0.,1.-d),1.2);
      float v=.58+intensity*.39+.13*wiggle;
      vec3 col=tint(v)*(1.26+intensity*1.63);
      if(mode==0.){col+=shine*exp(-d*39.)*2.14; a*=.75+.23*ripple;}
      if(mode==1.){col=mix(low,col,.48);a*=.64+.32*wiggle;}
      if(mode==2.){a*=.73+.27*cos(d*14.+s*7.);col+=tint(.46)*.51;}
      if(mode==3.){a=step(d,.53);col=mix(gold,shine,step(d,.17));}
      if(f<0.){
        float rad=length(vec2(style.x,2.*s-1.));
        a=pow(max(0.,1.-rad),3.);
        col=mix(gold,shine,exp(-8.*rad))*(.47+2.7*exp(-rad*14.));
        if(mode==3.)a=floor(a*4.)*.25;
      }
      a*=abs(f)*life;
      if(a<.002) discard;
      gl_FragColor=vec4(col,min(1.,a));FINAL
    }
  `,8,true)
  const relics=draw(stone,`
    attribute vec2 shading; varying vec3 local,view; varying vec2 tone;
    void main(){local=position;vec4 p=modelViewMatrix*vec4(position,1.);view=p.xyz;tone=shading;gl_Position=projectionMatrix*p;}
  `,`
    varying vec3 local,view;varying vec2 tone;
    void main(){
      float a=tone.y*life;
      if(a<.012)discard;
      vec3 n=normalize(cross(dFdx(view),dFdy(view))+vec3(0.,0.,.0000001));
      vec3 v=normalize(-view),l=normalize(vec3(-.53,.81,.65));
      float rim=pow(1.-sat(dot(v,n)),2.);
      float broad=pow(sat(dot(normalize(v+l),n)),14.);
      float hot=pow(sat(dot(reflect(-l,n),v)),44.);
      float engrave=smoothstep(.88,.96,sin(local.y*97.+sin(local.x*32.)+9.*local.z));
      float br=.19+.26*dot(n,l)+tone.x*.5+.14*broad;
      if(mode==3.)br=floor(br*3.)/3.;
      vec3 col=tint(br)*(.36+.83*tone.x)+shine*(hot*1.8+broad*.2+rim*.27);
      if(mode==0.)col+=gold*(engrave*.11+rim*.43)+shine*pow(sat(tone.x),5.)*.46;
      if(mode==1.)col*=.72+.1*engrave;
      if(mode==2.)col=mix(col,tint(tone.x),.43);
      if(mode==3.)col=mix(col,low*.15,step(.49,rim));
      if(tone.x<0.){
        float polish=-tone.x;
        vec3 steel=mix(vec3(.09,.134,.18),shine*.48+vec3(.39,.425,.51),polish);
        vec3 reflection=reflect(-v,n);
        float sky=smoothstep(-.31,.53,reflection.y);
        float band=pow(abs(sin(reflection.x*4.+reflection.y*1.6+now*.5)),17.);
        float pattern=sin(local.y*52.+8.*sin(local.x*6.+local.y*4.)+sin(local.x*31.+local.z*5.));
        col=steel*(.11+sky*.27+polish*.21+polish*band*.5+.019*pattern)+hot*shine+rim*gold*.24;
        col=mix(col,low,.11);
        if(mode==3.)col=floor(col*8.)/8.;
      } else col*=.74;
      gl_FragColor=vec4(col,a); FINAL
    }
  `,5)
  const drift=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  const n=Math.max(42,Math.round((film?418:ink?117:243)*density))
  let seed=r.seed??2701
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  drift.instanceCount=n
  drift.setAttribute('props',new T.InstancedBufferAttribute(Float32Array.from({length:4*n},rng),4))
  draw(drift,`
    attribute vec4 props;
    varying vec2 coord;varying vec2 light;
    void main(){
      float x=props.x,y=props.y,z=props.z,w=props.w;
      float age=fract(x+mix(now*(.16+.29*z),phase*(1.+floor(z*2.)),periodic));
      vec3 p,vel;
      float a=6.283*y+age*(1.9+z)+now*mix(.4,1.,periodic);
      float rad=(.33+1.97*w)*(.7+.43*sin(age*3.14));
      float f=sin(age*3.14159);
      float width=.004+.018*pow(w,3.);
      if(z<.61){
        age=sat((phase-flash-.049*x)/(.29+.14*z));
        a=6.28*y;
        vec3 axis=vec3(cos(a),sin(a),z*2.-.56);
        float speed=.92+2.45*w;
        p=spark+axis*speed*age+vec3(0.,2.31*age-3.98*age*age,0.);
        vel=axis*speed+vec3(0.,2.31-7.96*age,0.);
        f=smoothstep(.0,.08,age)*(1.-smoothstep(.15,.98,age));
        p.y=abs(p.y);
      }else{
        p=vec3(rad*cos(a),.12+4.71*age,rad*sin(a))+.36*vec3(spark.x,0.,spark.z);
        vel=vec3(-rad*sin(a),1.7,rad*cos(a));
      }
      p.xz+=force*age*age*.13+noise*.048*vec2(sin(now*4.+y*29.),cos(x*79.+now*5.));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      vec2 dir=(mat3(modelViewMatrix)*vel).xy;dir/=max(.01,length(dir));
      mv.xy+=(dir*position.y*(mode==3.?1.4:2.2+x*2.5)+vec2(-dir.y,dir.x)*position.x)*width*length(modelViewMatrix[0].xyz)*(mode==3.?2.:1.);
      gl_Position=projectionMatrix*mv;
      coord=position.xy;light=vec2(f,.36+.67*w);
    }
  `,`
    varying vec2 coord;varying vec2 light;
    void main(){
      float d=abs(coord.x)+coord.y*coord.y;
      float a=mode==3.?step(d,.91):exp(-3.2*d);
      gl_FragColor=vec4(tint(light.y)*3.1,light.x*a*life);FINAL
    }
  `,11,true)

  // Large pearls and moons retain a spherical silhouette at every angle.
  // Their microrelief, eclipsed hemisphere and corona are all seekable.
  const lunar=k===72,orbital=[34,70,71,72,75,78,97].includes(k)
  let orb,corona
  if(orbital){
    uni.shadow=U(lunar?1:0)
    const crust=`
      uniform float shadow;
      float stoneNoise(vec3 p){
        vec3 a=floor(p),b=fract(p);
        b=b*b*(3.-2.*b);
        float n=dot(a,vec3(1.,57.,113.));
        return mix(mix(mix(hash(n),hash(n+1.),b.x),mix(hash(n+57.),hash(n+58.),b.x),b.y),
          mix(mix(hash(n+113.),hash(n+114.),b.x),mix(hash(n+170.),hash(n+171.),b.x),b.y),b.z);
      }
    `
    orb=draw(new T.SphereGeometry(1,[80,56,40,28][lod],[48,36,26,18][lod]),`
      varying vec3 local,eye,normalV;
      void main(){
        local=position;normalV=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz;gl_Position=projectionMatrix*mv;
      }
    `,crust+`
      varying vec3 local,eye,normalV;
      void main(){
        vec3 p=normalize(local),n=normalize(normalV),v=normalize(eye);
        float cloud=stoneNoise(p*3.4)+.48*stoneNoise(p*8.6)+.28*stoneNoise(p*19.4);
        float strata=stoneNoise(p*38.1)+.57*stoneNoise(p*88.3);
        float scar=pow(1.-abs(sin(cloud*13.+p.y*6.)),4.)*strata;
        vec2 rough=vec2(dFdx(strata),dFdy(strata));
        vec3 dent=normalize(n+vec3(rough*(shadow>.5?.76:.17),0.));
        float angle=sat(dot(v,n));
        float edge=pow(1.-angle,3.);
        vec3 L=normalize(vec3(-.92,.36,-.31+.8*(1.-shadow)));
        float light=sat(dot(dent,L));
        float rim=sat(dot(n,normalize(vec3(-.95,.23,-.33))));
        vec3 color;
        if(shadow>.5){
          float ridge=pow(rim,2.4);
          vec3 surface=vec3(.004,.003,.008)+mix(low,gold,.12)*(.03+.19*light)*cloud;
          surface+=low*.21*scar+vec3(.073,.021,.024)*strata*light;
          color=surface+gold*(.18*ridge+edge*(.47+rim))*(.44+cloud*.62);
          color+=shine*pow(1.-angle,8.)*(.25+.64*ridge);
          color+=gold*scar*pow(light,4.)*.52;
        }else{
          float sheen=pow(sat(dot(normalize(v+L),dent)),45.);
          color=mix(low,gold,.17+.36*light+.19*cloud);
          color+=shine*(sheen+.28*edge)+gold*(.06*scar+.38*edge);
        }
        if(mode==3.)color=floor(color*9.)/9.;
        if(mode==1.)color*=.76;
        if(mode==2.)color+=gold*.33*edge;
        gl_FragColor=vec4(color,life);FINAL
      }
    `,5)
    if(lunar)corona=draw(new T.PlaneGeometry(2,2),`
      varying vec2 uv0;
      void main(){
        uv0=position.xy;
        vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);
        mv.xy+=uv0*length(modelViewMatrix[0].xyz);
        gl_Position=projectionMatrix*mv;
      }
    `,crust+`
      varying vec2 uv0;
      void main(){
        vec2 u=uv0;
        float r=length(u),a=atan(u.y,u.x+.00001);
        vec3 q=vec3(u/max(.001,r),now*.43);
        float shape=stoneNoise(q*3.4)+.53*stoneNoise(q*7.77)+.31*stoneNoise(q*19.9);
        float sun=stoneNoise(vec3(u*8.7,now*.44))+.41*stoneNoise(vec3(u*22.,now*.91));
        float radius=.529+.006*shape;
        float d=r-radius;
        float halo=exp(-abs(d)*9.)*pow(max(0.,shape),2.);
        float threads=pow(abs(sin(72.*a+shape*17.+now)),9.)*halo;
        float upper=exp(-abs(d)*68.)+exp(-abs(d-.048*shape)*116.)*.59;
        vec3 c=gold*(halo*.54+threads*.32+upper*.92)+shine*exp(-abs(d)*149.)*1.41;
        c+=mix(low,gold,sun)*(.6+sun)*(1.-smoothstep(-.02,.0,d));
        c+=gold*exp(-abs(u.y+.072)*57.)*exp(-abs(d)*5.)*.46;
        float opacity=(1.-smoothstep(.76,1.,r))*life;
        if(mode==3.)c=floor(c*6.)/6.;
        if(mode==1.)c*=.75;
        gl_FragColor=vec4(c,opacity);FINAL
      }
    `,4,true)
  }
  function globe(p,R){
    orb.position.set(...p);orb.scale.setScalar(R)
    orb.rotation.y=r.loop?tau*h:t*.26
    orb.rotation.z=.21*S(t)
  }

  let m=0,q=0,t=0,h=0,wx=0,wz=0
  const u=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
  const sub=(p,x=0,y=0,z=0)=>[p[0]+x,p[1]+y,p[2]+z]
  const polar=(p,R,a,z=0)=>sub(p,R*C(a),R*S(a),z)
  const hor=(p,R,a,y=0)=>sub(p,R*C(a),y,R*S(a))
  const lerp=(p,b,x)=>[p[0]+(b[0]-p[0])*x,p[1]+(b[1]-p[1])*x,p[2]+(b[2]-p[2])*x]
  const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i*tau/n,i,i/n)}
  const sides=fn=>{fn(-1);fn(1)}
  const o=[0,2.52,0],floor=[0,.065,0]
  function stroke(n,w,f,fn,taper=0){
    if(A(f)<.002||w<=.00001||m+n+2>=capacity)return
    let a=fn(0),p=a
    for(let i=0;i<=n;i++){
      const b=i===n?p:fn((i+1)/n),j=m*6,l=m*8,s=i/n
      const scale=w*(1-taper+taper*4*s*(1-s))
      for(let d=0;d<2;d++){
        const sign=d?1:-1,z=j+d*3,x=l+d*4
        positions[z]=p[0];positions[z+1]=p[1];positions[z+2]=p[2]
        offset[z]=b[0]-a[0];offset[z+1]=b[1]-a[1];offset[z+2]=b[2]-a[2]
        amount[x]=sign;amount[x+1]=sign*scale;amount[x+2]=s;amount[x+3]=f
      }
      if(i<n){
        const id=m*6,c=m*2
        indices[id]=c;indices[id+1]=c+1;indices[id+2]=c+2;indices[id+3]=c+2;indices[id+4]=c+1;indices[id+5]=c+3
      }else indices.fill(2*m,m*6,m*6+6)
      m++;a=p;p=b
    }
  }
  const line=(a,b,w=.034,f=.83)=>stroke(1,w,f,v=>v?b:a)
  const arc=(p,R,start=0,len=tau,w=.035,f=.8,tilt=0,taper=0)=>stroke(max(6,Math.ceil(steps*A(len)/tau)),w,f,v=>{
    const a=start+v*len
    return sub(p,R*C(a),R*S(a)*C(tilt),R*S(a)*S(tilt))
  },taper)
  function flare(p,R,b=1){
    stroke(1,R,-b,v=>sub(p,0,(v*2-1)*R))
  }
  function gem(p,R,bright=1){
    flare(p,R*4,.94*bright)
    solid(sub(p,0,-R*1.34),sub(p,0,R*1.34),.013,.018,R,bright)
  }
  function tube(a,b,w0,w1,tone=.7,edges=5,twist=0){
    if(q+edges*6>triCap||w0+w1<.0002)return
    let dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],d=Math.hypot(dx,dy,dz)
    if(d<.0001)return
    dx/=d;dy/=d;dz/=d
    const l=Math.hypot(dx,dy)
    const vx=l>.001?-dy/l:1,vy=l>.001?dx/l:0
    const bx=-dz*vy,by=dz*vx,bz=dx*vy-dy*vx
    let x,y,z
    const vert=(p,r,i,j0)=>{
      const j=q*3
      verts[j]=p[0]+r*i;verts[j+1]=p[1]+r*j0;verts[j+2]=p[2]+r*z
      types[2*q]=tone;types[2*q+1]=1;q++
    }
    const section=a=>{const c=C(a),s=S(a);x=vx*c+bx*s;y=vy*c+by*s;z=bz*s}
    for(let i=0;i<edges;i++){
      section(twist+i*tau/edges)
      vert(a,w0,x,y);vert(b,w1,x,y)
      section(twist+(i+1)*tau/edges)
      vert(b,w1,x,y);vert(b,w1,x,y);vert(a,w0,x,y)
      section(twist+i*tau/edges);vert(a,w0,x,y)
    }
  }
  function solid(a,b,wa,wb,width,tone=.7){
    const c=lerp(a,b,.44)
    tube(a,c,wa,width,tone,6,t*(r.loop?.5:.61));tube(c,b,width,wb,tone*.94,6,t*(r.loop?.5:.61))
  }
  function spike(a,b,w=.14,v=.76){tube(a,b,w,.001,v,5,t);line(a,b,w*.55,.36)}
  function plate(p,w,h,a=0,tone=.54){
    const dir=polar(p,w,a),back=polar(p,-w,a)
    tube(back,dir,h,h,tone,4,pi*.25);line(polar(back,h*.72,a+pi*.5),polar(dir,h*.72,a+pi*.5),.03,.62)
  }
  function seal(p,R,a=0,tilt=0){
    const around=(q,b)=>sub(p,q*C(b),q*S(b)*C(tilt),q*S(b)*S(tilt))
    arc(p,R,a,tau,.044,.85,tilt);arc(p,R*.8,0,tau,.017,.84,tilt)
    if(detail)arc(p,R*1.04,0,tau,.015,.48,tilt)
    each(6,(v,i)=>{
      line(around(R*.77,v+a),around(R*.77,v+a+tau/3),.015,.59)
      const h=around(R*.91,v-a)
      gem(h,.03+.026*R)
      if(detail)arc(p,R*.92,v-a+.16,.32,.034,.77,tilt)
    })
    flare(p,R*1.34,.4)
  }
  function ring(p,R,a=0){
    arc(p,R,0,tau,.12,.43,pi/2);arc(p,R*.91,a,5.1,.033,.9,pi/2)
  }
  function gear(p,R,a){
    arc(p,R*.82,0,tau,.11,.73)
    arc(p,R*.66,0,tau,.03,.87)
    each(detail?16:10,(f,i)=>{
      const v=f+a
      tube(polar(p,R*.8,v),polar(p,R,v),R*.092,R*.072,.59,4,v)
      if(i%2===0)line(polar(p,R*.28,v),polar(p,R*.69,v),.028,.77)
    })
    gem(p,R*.17)
  }
  function chain(a,b,bend=.44,s=.125){
    const n=max(5,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/(1.55*s)))
    const at=v=>sub(lerp(a,b,v),0,-S(v*pi)*bend,.1*S(v*pi*2+t))
    stroke(n,.16,.18,at)
    for(let i=0;i<n;i++){
      const p=at(i/n),d=at((i+1)/n)
      const angle=Math.atan2(d[1]-p[1],d[0]-p[0])
      const z=lerp(p,d,.5)
      stroke(detail?10:6,s*.26,.91,f=>{
        const w=s*S(f*tau)*(i%2?.44:.79)
        return sub(polar(z,s*1.17*C(f*tau),angle),-S(angle)*w,C(angle)*w,s*S(f*tau)*(i%2?.93:.2))
      })
    }
  }
  function bolt(a,b,w=.06){
    const v=Math.floor(t*13)*.61
    stroke(17,w,1,f=>{
      const s=S(f*pi)*.18
      return sub(lerp(a,b,f),s*S(f*256.+v),s*C(f*91.-v),s*S(f*721.))
    })
    line(a,b,w*3,.27)
  }
  function flower(p,R,a,n=9){
    each(n,(k,i)=>{
      const ang=k+a
      stroke(24,.046,.83,f=>{
        const r=R*S(pi*f)
        return polar(p,r,ang+.42*(f-.5)+.2*S(t+f*pi),r*.25*S(t+k))
      },.54)
      spike(p,polar(p,R*.81,ang+.12),.071)
    })
    gem(p,.21)
  }
  function sword(p,a,R=1){
    const sign=k%3,tw=.25*S(t*1.77+k),cs=C(a),sn=S(a)
    const loc=(x,y,z=0)=>{
      const dx=x*C(tw)-z*S(tw)
      return sub(p,R*(dx*cs-y*sn),R*(dx*sn+y*cs),R*(x*S(tw)+z*C(tw)))
    }
    const scale=sign===2?1.13:sign===1?.93:1
    // A recessed fuller, mirrored flats and ground edges. Each face has
    // independent vertices so the normal at a bevel stays perfectly sharp.
    const section=[[-1,0,.98],[-.76,.66,.63],[-.38,.86,.92],[-.27,.52,.09],[.27,.52,.78],[.38,.86,.36],[.76,.66,.99],[1,0]]
    const body=[[-.95,.148],[-.76,.242],[-.56,.216],[-.49,sign===1?.155:.196],[.97,.153],[1.44,.119],[1.78,0]]
    const write=(pos,polish)=>{
      verts.set(pos,q*3);types[q*2]=-polish;types[q*2+1]=1;q++
    }
    sides(side=>{
      let ring
      for(const [y,width] of body){
        const next=section.map(([x,z])=>loc(x*scale*width,y,z*width*.42*side))
        if(ring)for(let j=0;j<7&&q+6<=triCap;j++){
          const finish=section[j][2]
          write(ring[j],finish);write(next[j],finish);write(next[j+1],finish)
          write(next[j+1],finish);write(ring[j+1],finish);write(ring[j],finish)
        }
        ring=next
      }
      const A=loc(.59*side,-.66),B=loc(.42*side,-.87),D=loc(.29*side,-.92)
      tube(loc(0,-.96),D,.137*R,.102*R,.49,6)
      tube(D,B,.106*R,.071*R,.72,6)
      tube(B,A,.103*R,0,.79,5)
      tube(D,loc(.32*side,-.63),.081*R,.009*R,.82,4)
      tube(B,loc(.51*side,-1.07),.073*R,.001*R,.62,5)
      line(loc(.13*side,-.96,.14),loc(.39*side,-.89,.09),.018*R,.93)
      gem(loc(.41*side,-.86,.079),.044*R,.8)
      for(let j=0;j<4;j++){
        const d=body[j+2],e=body[j+3]
        line(loc(d[1]*scale*side,d[0]),loc(e[1]*scale*side,e[0]),.016*R,.55)
      }
      if(detail)for(let j=0;j<7;j++){
        const y=-1.57+j*.079
        line(loc(-.056,y,.049*side),loc(.056,y+.059,.05*side),R*.012,.57)
      }
    })
    tube(loc(0,-1.69),loc(0,-.96),.065*R,.086*R,-.15,8)
    for(const y of [-1.63,-1.56,-1.15,-1.08])tube(loc(0,y),loc(0,y+.031),.09*R,.09*R,.61,9)
    tube(loc(0,-1.89),loc(0,-1.73),.001*R,.13*R,.55,6)
    tube(loc(0,-1.73),loc(0,-1.62),.13*R,.053*R,.81,6)
    tube(loc(0,-1.16),loc(0,-.92),0,.211*R,.44,6)
    tube(loc(0,-.92),loc(0,-.53),.211*R,.002*R,.68,6)
    gem(loc(0,-1.74,.117),.054*R);gem(loc(0,-.91,.198),.108*R)
    const etched=(x,y)=>loc(x*scale,y,.047-y*.011)
    line(etched(0,.39),loc(0,1.58,.027),.021*R,.6)
    if(detail)for(let j=0;j<6;j++){
      const y=-.52+.148*j,s=j%2?1:-1
      line(etched(0,y),etched(.035*s,y+.047),.015*R,.9)
      line(etched(.035*s,y+.047),etched(0,y+.109),.014*R,.9)
      line(etched(-.033*s,y+.089),etched(.028*s,y+.037),.013*R,.9)
    }
    flare(loc(0,1.78),.32*R,.52+.34*S(t*5.))
  }
  function anchor(p,R){
    tube(sub(p,0,-.8*R),sub(p,0,.78*R),.12*R,.06*R,.68)
    plate(sub(p,0,.4*R),R*.42,.068*R)
    arc(sub(p,0,R),R*.18,0,tau,.056,1)
    sides(i=>{
      const a=sub(p,0,-.76*R),b=sub(p,.64*i*R,-.4*R)
      tube(a,b,.13*R,.06*R,.75)
      spike(sub(b,-.18*R*i,-.07*R),sub(b,.057*i*R,.24*R),.135*R)
    })
  }
  function goblet(p,R){
    const at=y=>sub(p,0,R*y)
    tube(at(-1),at(-.79),R*.63,.09*R,.81,12)
    tube(at(-.79),at(-.2),R*.1,R*.1,.62,8)
    tube(at(-.2),at(.37),R*.21,R*.82,.71,14)
    tube(at(.37),at(.73),R*.82,R*.94,.8,14)
    ring(at(.73),.94*R,t);ring(at(-1),.64*R,-t)
    sides(i=>arc(sub(p,.91*i*R,R*.26),R*.31,0,tau,.061,.9))
    gem(at(-.5),R*.17)
  }
  function eye(p,R,g){
    sides(i=>stroke(steps,.09,.94,f=>sub(p,(f-.5)*R*2.,i*R*.55*g*S(pi*f),.14*S(pi*f)),.82))
    const z=sub(p,.23*R*g*S(t*2.),.051,.15)
    arc(z,R*.39*g,0,tau,.062,.81)
    gem(z,R*.24*g)
  }
  function crown(p,R,g){
    ring(p,R,t)
    each(9,(a,i)=>{
      const v=a+.31*t,z=hor(p,R,v),tip=hor(p,R*(1.6-.81*g),v,(.53+.67*g)*(i%2?.72:1.05)*R)
      spike(z,tip,R*.21,.65)
      gem(tip,R*.066)
      const b=hor(p,R,v+tau/9)
      tube(z,b,R*.117,R*.117,.66)
    })
  }
  function hammer(p,a,R=1){
    const at=(x,y)=>sub(p,R*(x*C(a)-y*S(a)),R*(x*S(a)+y*C(a)))
    tube(at(0,-1.82),p,.081*R,.096*R,.36)
    tube(at(-.77,0),at(.77,0),.43*R,.43*R,.49,4,pi*.25)
    sides(i=>tube(at(.63*i,0),at(.83*i,0),.48*R,.48*R,.84,4,pi*.25))
    gem(sub(p,0,0,.39),.145*R)
  }
  function pulse(p,time=.57,R=1.5){
    const age=u(h,time,time+.35)
    uni.spark.value.set(...p);uni.flash.value=time
    if(h<time)return
    const b=1-age
    flare(p,R*1.84*b,1.06*b)
    arc(p,.05+R*age,0,tau,.12*b,.94*b,pi*.44)
    line(sub(p,-R*b),sub(p,R*b),.085*b,1.12*b)
  }
  function spirals(p,n,R,H,a,wind=0){
    each(n,b=>stroke(steps,.09,.86,f=>hor(p,R*(1.-f*.43),b+a+f*7.,H*f+wind*S(f*pi)),.93))
  }
  function timepiece(c,R,a){
    gear(c,R,a)
    each(12,(z,i)=>line(polar(c,R*.64,z),polar(c,R*.53,z),i%3===0?.046:.02,1.1))
    spike(c,polar(c,R*.76,-2*a),.075)
    spike(c,polar(c,R*.46,-a*.5),.11)
    flare(c,R*1.1,.38)
  }
  function wave(p,R,a,b,bend=0){
    stroke(steps,.14,.76,f=>sub(p,(2*f-1)*R,b*S(f*7.+a),bend*C(f*4.+a)),.8)
    stroke(steps,.032,1,f=>sub(p,(2*f-1)*R,b*S(f*7.+a)-.11,bend*C(f*4.+a)),.8)
  }
  function tablet(p,R,a){
    plate(p,R,.54*R,a,.34)
    for(let i=0;i<5;i++){
      const c=sub(p,-.12*S(a)*(i-2),.12*C(a)*(i-2),.41*R)
      line(polar(c,-R*.78,a),polar(c,R*(.55+.18*S(i)),a),.023)
    }
  }
  function sweep(p,R,a){
    arc(p,R,a,2.77,.28,.8,.25,.97);arc(p,R*1.06,a+.6,2.1,.055,1,.25,.78)
    flare(polar(p,R,a+2.56),.48)
  }
  function curtain(X,Y,H,W,a){
    each(10,(_,i,v)=>stroke(21,.12,.43,f=>[X+v*W+S(a+f*7.)*.2,Y+H*f,.23*C(v*8.+a+f*4.)],.43))
  }
  const both=(i,h)=>S(pi*min(1,max(0,(h-i)*3.1)))
  const cycle=(x)=>x-Math.floor(x)
  function animate(){
    const a=u(h,.04,.32),b=u(h,.26,.57),c=u(h,.52,.82),d=u(h,.72,.95)
    const w=2*pi*h,v=S(w),z=C(w),j=r.loop?1:.4+.6*a
    const l=[-2.32,2.5,0],right=[2.32,2.5,0],low=[0,.58,0],up=[0,4.84,0]
    const diamond=(p,R)=>solid(sub(p,0,-R),sub(p,0,R),0,.002,R*.53,.87)
    const pedestal=(R,y)=>{const pp=[0,y,0];ring(pp,R,w);tube(pp,sub(pp,0,.17),R,R*.91,.42,12)}
    const star=(p,R,angle)=>each(5,(k)=>line(polar(p,R,k+angle),polar(p,R,k+angle+tau*2/5),.053,1.2))
    const pin=(p,r)=>{gem(p,r);line(sub(p,-r*2),sub(p,r*2),r*.13,1.1)}
    const gates=(x,y,n)=>sides(i=>{plate([x*i,y,0],n,.16,pi/2);gem([x*i,y+n,0],.17)})
    const vanish=1.-c*.87
    switch(k){
      case 0:
        crown([0,1.27+a*1.47,0],1.29*j,b)
        seal(low,2.01,w,pi/2)
        sides(i=>chain([i*2.7,.3,0],[i*(.18+2.07*b),2.1-1.6*b,0],.41,.138))
        pulse(o,.52);break
      case 1:
        sides(i=>chain([-3.12*i,.37,-.7],[3.12*i,4.56,.54],1.68*(1-b)+.02,.148))
        seal(o,1.55-.82*b,w*.71);diamond(o,.73-.31*c);pulse(o,.55);break
      case 2:
        sides(i=>{const p=[(1.86-b*.47)*i,2.48,0];diamond(p,.64);seal(p,.91,w*i,.42)})
        sides(i=>stroke(steps,.18,.98,f=>[2.26*i*S(f*pi)+i*c,S(f*tau)*1.46+2.51,.63*C(f*tau+2*w)],.41))
        pulse(o,.56);break
      case 3:{
        const p=[.3*v,1.04+3.03*a-b,0];anchor(p,.83);chain(low,p,.26)
        if(a>.8)sides(i=>bolt(sub(p,i*1.83,2.91),p,.084))
        pulse(low,.42);break}
      case 4:
        each(3,(_,i)=>{
          const e=u(h,.29+i*.13,.41+i*.13),p=[(i-1)*1.69,2.42+.41*S(t+i)-1.75*e,0]
          chain(sub(p,0,2.28+e),p,.29);plate(p,.48,.43)
          arc(sub(p,.36*e,.39),.37,.1+e,pi*1.13,.061,.9)
          if(e>.1)spirals(p,2,.61,2.39*e,t+i)
        });pulse(o,.49);break
      case 5:{
        const p=[-2.9+5.73*b-4.8*c,2.28+v*.49,0]
        chain(l,p,.61+.43*z,.108);sides(i=>spike(p,sub(p,.84,i*.37),.138))
        for(let i=0;i<3;i++)wave([0,1+i*.36,-.4],3.7,w+i,.36,.19)
        pulse(right,.53);break}
      case 6:
        chain([-2,.42,0],[2,.42,0],-.87);ring(low,1.83,w);spirals(low,3,.79,3.55*b,w)
        each(8,(a,i,v)=>{let p=hor(low,.67,a+w,3.27*v*b);spike(p,hor(p,.52,a+w,.24),.21)})
        flower([0,.66+3.29*b,0],.23+1.12*c,w);break
      case 7:
        gates(2.93,2.01,1.74)
        sides(i=>chain([-2.93,3.2,i*.57],[2.93,3.2,i*.57],1.24+.32*v,.157))
        each(14,(_,i,p)=>plate([-2.91+5.82*p,3.16-S(pi*p)*(1.23+.32*v),0],.165,.32))
        pin([2.92*z,3.29-C(z*pi*.5)*(1.23+.32*v),0],.29);break
      case 8:{
        const x=-2.56+5.12*b
        sides(i=>wave([0,2.44+i*(.29-.22*b),0],2.65,w+i*.31,.28))
        each(12,(_,i,f)=>{if(f<b)line([-2.6+f*5.2,2.14,0],[-2.41+f*5.2,2.67,0],.034)})
        spike([x+.41,3.9,.2],[x,2.06,0],.087);chain([x+.41,3.92,.2],[0,2.4,0],.22,.084);pulse(o,.6);break}
      case 9:
        for(let i=0;i<3;i++)chain([-2.26,.52+i*.31,0],[2.26,.52+i*.31,0],-.92-.26*i,.15)
        pin([-2.3+4.6*b,.79+S(pi*b),0],.28)
        sides(i=>{for(let n=0;n<6;n++)spike([i*(n*.39),.34,.4],[i*(n*.18),.45+c*2.64,.4],.15)})
        pulse(low,.54);break
      case 10:
        goblet([0,2.05,0],1.14)
        each(19,(a,i)=>{const f=cycle(i/19+h*3);gem(hor([0,3.01,0],1.37*f,a,f*2.67),.076)})
        if(b>.05)each(9,a=>stroke(24,.075,.77,f=>hor([0,2.85,0],1.+.87*f,a+.34*v*f,-2.62*f*f*b),.68))
        pulse([0,3.,0],.51);break
      case 11:
        sides(i=>tablet([i*.91,1.41,0],1.01,i*(.56-.34*b)))
        each(9,(a,i)=>{const f=a+t*.58,at=x=>polar([0,1.54+b*1.53,0],b*(1.16+.63*S(5*x)),x);pin(at(f),.113);line(at(f),at(f+tau/9),.026)})
        arc([0,3.07,0],1.97*b);pulse([0,2.3,0],.36);break
      case 12:{
        const beat=both(.16,h)+both(.58,h)
        each(11,(a,i)=>plate(polar(o,1.5+.47*beat,a),.46,.21,a+pi/2+.92*beat))
        stroke(steps,.1,1,f=>{const u=f*tau,m=.062+.023*beat;return sub(o,16*m*S(u)**3,m*(13*C(u)-5*C(2*u)-2*C(3*u)-C(4*u)))})
        gem(o,.32+.33*beat);pulse(o,.68);break}
      case 13:{
        const p=[1.36*v,2.13+(1-z*z)*.41,0]
        chain([0,5.6,0],sub(p,0,.65),.14,.095);diamond(p,.84);pin(p,.37)
        each(18,(k,i)=>line(p,hor([p[0]+v*1.7,.1,0],1.22,k),i%4?.086:.17,.28))
        ring([p[0]+v*1.7,.1,0],1.23,t);break}
      case 14:
        seal(o,1.96,t*.83);sword([0,2.52,-1+b*1.46],pi+v*.24,1.16)
        each(11,(a,i)=>{const p=polar(o,1.06+1.21*c,a,.76*c);solid(p,polar(p,.7,a+c),0,0,.29)})
        pulse(o,.56);break
      case 15:
        goblet([0,1.21,0],.86);spirals([0,1.81,0],5,.76,1.72*b,t,.54)
        eye([0,3.64,0],1.76,b);pulse([0,3.64,0],.44);break
      case 16:{
        const p=hor([0,1.42,0],1.91,w*1.4)
        tube(low,p,.084,.13,.61);spirals(p,4,.34,1.64,t)
        arc(low,1.91,0,tau*a,.16,1,pi/2);each(19,(a1,i,f)=>{if(f<a)spike(hor(low,1.91,a1),hor(low,1.91,a1+.1,.44+.29*S(t*4+i)),.14)})
        pulse(low,.38);break}
      case 17:
        tube([0,2.07,0],[0,4.29,0],1.22,.54,.79,16);arc([0,2.07,0],1.25,0,tau,.069,1,pi/2)
        tube(up,[1.15*v,1.72,0],.056,.061,.58);gem([1.15*v,1.72,0],.35)
        each(6,(_,i,f)=>{const e=cycle(h*2+f);arc([0,2.11-2*e,0],1.19+1.64*e,0,tau,.052,1-e,pi/2)})
        pulse(low,.25);break
      case 18:{
        const p=[0,3.69-2.64*b+c,0];pedestal(1.96,.14)
        arc(sub(p,0,.85),1.01,0,tau,.19,1);gear(p,.72,w*.4);plate(p,1.15,.42)
        if(b>.84)seal([0,.42,0],1.62,w,pi/2)
        pulse(low,.52);break}
      case 19:
        sides(i=>{diamond([i*(.38+.96*b),1.29-.21*b,0],.94);stroke(29,.082,.92,f=>[i*S(f*5.)*.46,1.26+2.96*f*b,.22*C(f*7.)])})
        each(8,(a,i,f)=>spike([.0,1.24+2.86*f*b,0],hor([0,1.23+2.86*f*b,0],b,a,.42),.2))
        flower([0,1.2+b*3,0],.12+.85*c,t);break
      case 20:
        timepiece(o,2.22,-w);spike(o,polar(o,1.56,6*w),.041)
        arc(o,2.38,w,5.74,.043);seal(o,.52,-t,.28);break
      case 21:{
        const angle=pi*b,top=polar(o,1.83,angle+pi/2),bot=polar(o,-1.83,angle+pi/2)
        sides(i=>{const p=i>0?top:bot;solid(p,o,.72,0,.49,.5);plate(p,1.11,.12,angle)})
        each(43,(a,i,f)=>pin(sub(lerp(top,bot,cycle(f+h*3.1)),.16*C(a),0,.76),.042))
        pulse(o,.49);break}
      case 22:
        arc(o,1.91);spike(o,polar(o,2.13,t*3),.12)
        each(12,(f,i,g)=>{const x=u(h,.1+g*.58,.42+g*.43),p=polar(o,1.9-1.44*x,f+x*4+v*.28)
          plate(p,.129,.072,f+x);line(p,polar(o,.31,f+3*x),.024,x*.71)})
        pulse(o,.63);break
      case 23:
        timepiece(o,1.48,pi*(a+c));each(26,(a,i,f)=>{const g=i%5;diamond([(f-.5)*5.94,5.36-(1.4+g*.41)*u(h,.04,.34)-(3.49-.41*g)*c,S(a*4)],.11+.18*g*.2)})
        pulse(low,.81);break
      case 24:
        plate([0,4.87,0],2.1,.095)
        each(9,(_,i,f)=>{const p=[(f-.45)*4,4.87,0],n=polar(p,2.1+f*1.94,-pi*.5+.67*S(w*(i+1)))
          line(p,n,.023);pin(n,.14);arc(p,2.1+f*1.94,-2.24,1.34,.037,.46,0,.8)})
        break
      case 25:
        for(let i=5;i>=0;i--){const a=-1.42+2.82*(1.-A(2*u(h,.05+i*.039,.75+i*.035)-1));arc(o,1.9+i*.12,a,1.6,.19,1.-i*.13,.25,.97);if(i===0)sword(o,a-.41,1.22)}
        pulse(o,.49);break
      case 26:
        sides(i=>{const p=[i*1.74,2.51,0];timepiece(p,1.22,w*i);spike(sub(p,-3.48*b*i),sub(polar(p,1.1,w*2),-3.48*b*i),.08)})
        bolt(l,right);pulse(o,.41);break
      case 27:{
        const jump=Math.floor(h*12)+u(cycle(h*12),.45,.82)
        gear([-.69,2.43,0],1.72,jump*tau/16);gear([1.76,2.37,0],1.04,-jump*tau/16)
        spike([-.7,5.13,0],[-.7+(.5-.5*C(h*12*tau))*.28,4.03+.34*S(h*12*tau),0],.24)
        pulse([-.66,4.01,0],.51);break}
      case 28:
        each(9,(_,i)=>{const p=polar([0,4.41,0],2.41,-pi/2+.94*S(w*2-i*.13));arc(p,.88,0,tau,.064,1-i*.1,.25)
          if(!i){chain([0,4.41,0],p,.12,.077);gem(p,.26)}});break
      case 29:
        seal([0,.81,0],2.24,w,1.18);spike([0,.81,0],[.32,2.56,.44],.31)
        line(polar([0,.81,0],4.7,.36+1.22*b),[0,.81,0],.28,.97)
        pulse([0,.81,0],.58);break
      case 30:{
        const lift=.48+1.67*c
        sides(i=>plate([lift*i,2.43,-.31],1.94,.71,pi/2))
        gear(o,1.48*vanish,w);arc([0,3.46,.97],.49,0,tau,.145,1,b*pi)
        plate([0,2.04,.97],1.03,.076,pi/2);plate([.2*z,1.18,.97],.26,.093)
        pulse(o,.59);break}
      case 31:
        plate(o,2.42,.082,-.32+.7*b);spike(low,o,.23)
        sides(i=>{const p=polar(o,2.26*i,-.32+.7*b);ring(sub(p,0,-1.08),.67,t);sides(j=>line(p,sub(p,.67*j,-1.08),.023))})
        each(15,(_,i,f)=>{const n=cycle(h*1.34+f*.42);arc([-2.29+n*4.58,1.43+3*S(n*pi),.24*S(i)],.156,t,tau,.043,1,i+t*2.)})
        pulse(l,.64);break
      case 33:
        plate([0,.98,0],1.47,.65);plate([-1.24*b,1.73+1.86*b,-.45],1.57,.14,b*1.31)
        diamond([0,1.03+2.61*b,0],.84);spirals(low,3,.89,2.45*b,t);pulse([0,1.7,0],.3);break
      case 34:
        each(15,(_,i,f)=>spike(low,polar(low,2.26,pi*f+.09),.31))
        spirals(low,6,.42,2.28+.26*v,t);globe([0,3.21+.26*v,0],.81);break
      case 35:
        arc([0,1.,0],2.11,0,pi,.145,.83)
        each(10,(_,i,f)=>{const p=polar([0,1.,0],2.11,pi*f);gem(p,.126);if(f<b)bolt(p,polar([0,1.,0],2.11,pi*(f+.1)),.054)})
        if(b>.61)bolt([0,3.,0],floor,.14);pulse(low,.45);break
      case 36:
        sides(i=>each(6,(_,n,f)=>plate([i*(.27+f*2.75+b*1.87),2.54,.23*S(n+t)],1.9,.33,pi/2)))
        line(low,up,.18+.66*b,.78);pulse(o,.48);break
      case 37:
        sides(i=>hammer([i*(2.99-b*2.61+1.66*c),2.3,0],i*pi/2))
        each(21,(a,i)=>arc(polar(o,.14+c*2.36,a),.16,0,tau,.049,c,t+i));pulse(o,.56);break
      case 38:
        each(11,(_,i,f)=>arc([1.22-2.6*f,3.83-f*.88,.51*f],.12+.83*f,0,tau,.094,1,pi*.32))
        each(28,(_,i,f)=>{const p=cycle(f+h*1.53);spike(hor([-1.22+p*3.,3.1-p*2.95,0],.69,t+p*7.),hor([-1.22+p*3.,3.1-p*2.95,0],.8,t+p*7.,.34),.097)})
        pulse(low,.77);break
      case 39:
        each(12,(a,i,f)=>{const p=lerp(hor(o,1.22,a),[(f-.49)*5.6,.34+3.63*f,.1],b);plate(p,.5,.18,(1.-b)*pi/2)})
        gem([-2.73+5.2*c,.76+c*3.64,0],.29);break
      case 40:
        hammer([-.53,4.3-2.78*both(.28,h),0],.69);sword([0,1.12+c*2.36,.3],pi*.5*vanish,1.07)
        plate([0,.78,0],1.23,.26);pulse([-.35,1.26,0],.43);break
      case 41:{
        const p=[-2.84+b*3.53,4.83-4.21*b,0];hammer(p,t*5);sweep(p,1.25,t*5)
        pulse([.7,.42,0],.54,2.23);break}
      case 42:{
        const g=[-2.32-b*.82+5.69*c,2.52,0]
        arc(l,1.68,-pi/2,pi,.14,.95)
        sides(i=>line(sub(l,0,i*1.68),g,.032))
        spike(g,sub(g,1.17),.092);line(g,sub(g,1.17),.19,.43);pulse(right,.78);break}
      case 43:
        ring(low,1.8,w);each(14,a=>spike(hor(low,1.72,a),hor(o,.41+.64*(1-b),a+.36),.24))
        spike([-2.91,4.8,0],[.7*b,3.16-1.67*b,0],.28)
        pulse(o,.47);break
      case 44:
        gear(o,1.63,w);seal(o,1.26,-w);line([-3.2,4.94,0],o,.15,1);sweep(o,1.94,1.71+b*1.46);pulse(o,.42);break
      case 45:
        sword([0,3.31-.82*c,0],(1-b)*pi/2+pi,1.28)
        seal(low,1.94,w,pi/2);sides(i=>line(low,sub(low,i*2.82*c),.115,.82));pulse(low,.67);break
      case 46:
        curtain(-2.87,.71,4.,5.72,w);sweep([-2.13+4.38*b,2.41,0],1.61,1.41+w);pulse(o,.43);break
      case 47:
        tube(low,[0,3*b,0],.131,.14);each(3,(_,i,f)=>{spike([(i-1)*.52,2.39*b,0],[(i-1)*.79,4.52*b,0],.143)
          wave([0,.41+f*2.91*b,0],3.2,w+i,.62,.22)})
        pulse(low,.32);break
      case 48:
        chain([-3.,1.41,0],[2.78,.41+3.15*both(.29,h),0],2.32*v,.112)
        if(b>.21)each(5,(_,i)=>bolt([1.38,1.27,0],[3.26,i*1.13,.4]))
        pulse([1.91,1.83,0],.48);break
      case 49:
        sides(i=>{const g=polar(o,2.14*(1-b),i*pi*a);sword(g,(.42+1.87*b)*i,.83);sweep(g,.91,i*w)})
        pulse(o,.55);break
      case 50:
        each(16,(a,i,f)=>{const p=hor(low,.6+2.29*f,a+b*2.7*f);plate(p,.42,.31,pi*f*(1-b));gem(sub(p,0,.32),.072)})
        stroke(steps*2,.084,.9,f=>hor(low,.61+2.28*f,f*(tau+2.7*b),.24));pulse(low,.76);break
      case 51:
        diamond(o,.75);each(3,a=>{const p=polar(o,2.52-.92*b,a+w*.21);line(p,polar(o,2.52-.92*b,a+w*.21+tau/3));chain(p,o,.85*(1-b),.095);gem(p,.19)});pulse(o,.57);break
      case 52:
        sides(i=>{each(7,(_,n,f)=>stroke(steps,.086,.74,q=>[i*(2.15+.27*S(q*pi*2+t+f)-q*q*2.15*b),.12+q*(2.14+2.11*b),f-.42],.42))
          ring([2.15*i,.12,0],.84,w)})
        pulse([0,4.35,0],.56);break
      case 53:
        each(5,(a,i,f)=>{const p=hor(o,2.63,a+w*.54),d=hor(o,2.63,a+w*.54+tau/5)
          arc(p,.83,0,tau,.083,.9,.52*S(t+a));line(p,d,.058,.69);pin(lerp(p,d,cycle(h*5)),.13)})
        break
      case 54:
        each(12,(a,i,f)=>{const p=hor(low,1.93-b*1.14,a+t*.38);tube(p,sub(p,0,3.8),.048,.056,.61)
          if(i%3===0)bolt(sub(p,0,1.49),o)})
        bolt(up,low,.1);pulse(o,.53);break
      case 55:
        each(5,a=>{const p=hor(floor,1.73,a);tube(p,sub(p,0,3.82+.28*v),.135,.19,.54)
          stroke(steps,.066,.89,g=>hor(p,.27,a+g*14+t,3.87*g));spike(sub(p,0,3.79+.28*v),sub(up,0,.31*v),.11)})
        star(up,1.27,t);break
      case 56:
        each(13,(_,i,f)=>{const n=u(h,f*.73,f*.73+.19);if(n>0)plate([(f-.5)*6.81,.38+n*(1+S(f*6.)*.56),.81*C(f*7.)],.28,.17)})
        pin([(h-.5)*6.1,2.13+S(h*6.)*.56,.81*C(h*7.)],.245);break
      case 57:
        gates(2.61,2.17,2.08)
        each(11,(_,i,f)=>{const x=(i-5)*.417;spike([x,5.34-1.6*b,0],[x,2.56-b*2.45,0],.123)})
        for(let i=0;i<4;i++)plate([0,3.68+.72*i-2.85*b,0],2.42,.09)
        wave(low,2.74,w,.15);pulse(low,.53);break
      case 58:
        each(14,(a,i,f)=>{const p=lerp([(f-.5)*5.92,.17+2.64*f,0],hor(low,1.8,a+w,4.33*f),b);plate(p,.36,.15,t*f*b);flare(p,.44)})
        spirals(low,3,2.44,4.52*b,w);break
      case 59:
        each(3,a=>{stroke(steps*2,.083,.88,f=>hor(low,1.47+.28*v,a+f*10+w,4.16*f),.79)
          each(10,(_,i,f)=>{const g=cycle(f+h);gem(hor(low,1.47+.28*v,a+10*g+w,g*4.16),.116)})});break
      case 60:{
        const angle=.44*v;plate(o,2.1,.11,angle);spike(floor,o,.32)
        sides(i=>{const p=polar(o,i*1.95,angle),q=sub(p,0,-1.35);ring(q,.82,w);sides(j=>line(p,sub(q,.82*j),.02))
          if(i>0)spirals(q,3,.43,1.2,t);else diamond(sub(q,0,.42),.63)})
        pulse(o,.69);break}
      case 61:
        each(7,(a,i)=>arc(polar(o,1.4*c,a+.42),1.71,a,.79,.135,.91))
        star(o,1.13*vanish,w*.26);line([-2.14,4.63,.32],[-2.14+b*4.28,4.63-4.25*b,.32],.18,1.15);pulse(o,.43);break
      case 62:{
        const q=[-2.41+4.82*b,2.52+.39*S(b*18.),0]
        plate(o,2.56*a,.53,0,.17);stroke(steps,.048,1,f=>[-2.41+f*b*4.82,2.52+.39*S(f*b*18),.45])
        spike(sub(q,.92,1.71,.56),sub(q,0,0,.56),.18)
        each(13,(_,i,f)=>spike(sub(q,.99*f,1.78*f,.6),sub(q,1.21*f+.31,1.25*f,.6),.084));pulse(right,.57);break}
      case 63:
        sides(i=>{const at=v=>polar(o,1.67,-pi*.5+i*v*2.81*a);stroke(steps,.068,.95,at)
          each(14,(_,n,f)=>{const a=at(f),b=at(f+.05);spike(a,sub(b,i*.32,.16),.096);spike(a,sub(b,-i*.25,.18),.087)})})
        star(o,1.06+.19*S(t*4.),w);pulse(o,.52);break
      case 64:
        arc(o,1.82,0,tau,.17);each(7,(a,i,f)=>{const x=u(h,.1+f*.42,.4+f*.45)
          seal(polar(o,3.-1.19*x,a),.4,t+i)})
        pulse(o,.82);break
      case 65:
        sides(i=>tablet([i*(1.12+b*.61),2.71-.82*c,0],1.12,i*b*.65))
        bolt([0,4.,0],low,.093);each(22,(a,i,f)=>{const n=cycle(h*1.3+f);line([C(a)*1.31,2.68-n*2.33,0],[C(a)*1.31+.21,2.86-n*2.33,.1],.035)})
        pulse(o,.36);break
      case 66:
        each(37,(_,i,f)=>line(low,polar(low,4.94,pi*.5+(f-.5)*2.71*(1-b)),.091,.42))
        seal(low,1.59,t,pi/2);pulse(low,.55,2.17);break
      case 67:
        each(22,(a,i,f)=>{const p=lerp(polar([i%2?1.54:-1.54,2.43,0],1.2,a+t),polar(o,1.91,a+.13*t),b);plate(p,.126,.056,a);line(p,sub(p,.03,.24),.029)})
        seal(o,.16+1.54*b,t);pulse(o,.62);break
      case 68:
        solid(low,up,.0,.0,1.66,.35)
        each(6,(a,i)=>line(i%2?up:low,hor(o,1.65,a+t),.053))
        eye([0,2.46,1.73],1.2,.69+.28*v);break
      case 69:
        each(9,(a,i,f)=>{const n=u(h,.04+f*.48,.29+f*.48);diamond([(f-.45)*5.92,4.22-3.91*n,0],.42);ring([(f-.45)*5.92,.12,0],.71*n,t)})
        gear([0,.31+c*1.42,.53],.18+1.13*c,w);pulse(low,.67);break
      case 70:
        each(6,(a,i)=>{const l=a+.7*v;arc(o,1.72+i*.13,0,tau,.049,.89,l);pin(sub(o,(1.72+i*.13)*C(w+a),(1.72+i*.13)*S(w+a)*C(l),(1.72+i*.13)*S(w+a)*S(l)),.11)})
        star(o,.8+.056*v,t);line(polar(o,-2.61,1.61+.62*v),polar(o,2.61,1.61+.62*v),.069)
        globe(o,.47);break
      case 71:{
        const p=[0,.24+2.33*b,0]
        globe(p,1.06);arc(p,1.48,0,pi,.145,1);each(25,(_,i,f)=>spike(polar(p,1.41,pi*f),polar(p,1.6+1.39*b,pi*f),.061))
        line([-3.37,.37,0],[3.37,.37,0],.071);pulse(p,.46);break}
      case 72:{
        const eclipse=u(h,.06,.47),part=u(h,.65,.95)
        const center=[.25-2.85*(1.-eclipse)+2.53*part,2.57+.064*v,.19]
        globe(center,1.65)
        corona.position.set(-.19,2.51,-.14);corona.scale.setScalar(3.21)
        const at=[-.19,2.51,-.14]
        each(detail?16:9,(angle,i)=>{
          const drift=.27*C(t*.78+i)
          const light=.5+.4*C(angle+pi)
          stroke(steps,.067+.017*C(i),light,f=>{
            const rise=S(pi*f),R=1.69+rise*(.086+.34*S(i*19.+t*.67)**2)
            return sub(polar(at,R,angle+t*.23+f*(.74+drift),.14*rise),wx*.014*rise,.034*S(13.*f+i),wz*.023*rise)
          },.96)
        })
        arc(at,1.81,pi*.61+t*.18,1.93,.11,.73,.11,.97)
        arc(at,1.87,pi*1.54-t*.26,.86,.055,.9,-.08,.96)
        flare(sub(at,-1.69,.13),.79,.89)
        uni.spark.value.set(-1.77,2.55,-.03);uni.flash.value=.39
        break}
      case 73:
        each(15,(_,i,f)=>{const p=[(f-.48)*5.76,3.11+2.05*A(f-.48),.17];pin(p,.116);line(p,[0,3.11,0],.036)})
        if(b>.43)bolt([0,3.11,0],floor,.14);pulse(low,.49,2.16);break
      case 74:
        sides(i=>{const p=polar(o,i*2.19*(1-b),w);diamond(p,.73*vanish);sweep(o,1.92,w+(i>0?pi:0))})
        each(24,(a,i)=>{if(c>.01)diamond(polar(o,2.38*c,a,.47*C(a*5)),.14)})
        pulse(o,.54);break
      case 75:
        anchor(o,1.51);globe(polar(o,2.1,w),.57);each(4,(_,i)=>arc(o,2.1-i*.15,w,-4.21,.135,.87,.09*i,.93))
        wave(low,3.19,t,.3);break
      case 76:
        sides(i=>{plate([2.44*i,2.32,0],2.1,.106,pi/2)})
        each(22,(_,i,f)=>stroke(steps,.034,.79,n=>[(n-.5)*4.88,.59+f*3.48+.38*S(n*pi)*v,2.21*S(n*pi)*S(f*pi)*S(w+.17*wx)]))
        each(10,(_,i,f)=>stroke(18,.032,.83,n=>[(f-.5)*4.88,.59+n*3.48+.38*S(f*pi)*v,2.21*S(f*pi)*S(n*pi)*S(w+.17*wx)]));break
      case 77:
        goblet([0,1.51,0],1.03);gem([0,2.2,0],a*.44)
        star([0,2.17+1.44*b,0],1.43*b,w*.42);pulse([0,2.26,0],.44);break
      case 78:{
        const p=[-2.23+2.7*b,5.1-4.47*b,0]
        globe(p,.8-.48*b);each(14,a=>diamond(polar(p,.87+1.47*b,a+t),.36-.18*b))
        stroke(steps,.38,.84,f=>sub(p,-2.22*f,3.27*f,.21*S(t+f)),.94)
        pulse([.43,.27,0],.56,2.7);break}
      case 79:{
        const p=[-1.32+2.61*b,4.22-3.01*b,0]
        line([-1.9,5.03,0],[2.12,.18,0],.147);gear(p,1.38,t*1.85)
        each(12,(a,i)=>diamond(polar(p,1.62,a+w),.12));pulse([1.37,1.27,0],.61);break}
      case 80:
        each(14,a=>spike(hor(floor,2.,a),hor([0,2.21*b,0],1.92-1.73*c,a),.34));diamond([0,2.21,0],.91-.69*c);pulse(o,.75);break
      case 81:
        each(16,(_,i,f)=>{const x=(f-.47)*5.57,n=u(h,f*.48,.31+.34*f),p=[x,(2.3+.89*S(i*1.32))*n+.22,0]
          spike([x,.07,0],p,.33);line(p,[x,2.72*b,0],.035)})
        line([-2.64,2.72*b,0],[2.64,2.72*b,0],.16,.83);pulse(o,.64);break
      case 82:
        each(12,a=>stroke(27,.033,.82,f=>hor([0,3.67-2.78*b*(1-f*f),0],2.86*f,a)))
        each(8,(a,i,f)=>arc([0,3.67-2.78*b*(1-f*f),0],2.86*f,0,tau,.026,.87,pi/2))
        diamond([0,4.87-3.59*b,0],.46);pulse(low,.56);break
      case 83:
        pedestal(2.04,.23)
        sides(i=>{const n=i*(2.36-1.93*b);plate([n,1.28,0],1.28,.24,pi/2)
          each(7,(_,k,f)=>spike([n,.46+2.13*f,0],[n-.68*i,.53+2.13*f,0],.164))})
        pulse([0,1.21,0],.55);break
      case 84:{
        const c0=[2.21*z,2.1+v,.38]
        each(5,a=>{const p=polar(o,2.02,a+t);arc(p,.56,0,tau,.053,.91,a+t);line(p,c0,.076)})
        gem(c0,.34);break}
      case 85:
        stroke(steps,.081,.94,f=>[-3.15+6.3*f*b,.19,.24*S(53*f)])
        each(20,(a,i,f)=>{const n=both(.54*f,h);if(n>0)spirals([(f-.5)*6.34,.19,0],2,.23,3.16*n,t+i)})
        pulse(low,.39);break
      case 86:
        each(16,(a,i)=>{const p=hor(low,1.58,a)
          spike(p,hor([0,3.7*b,0],.33+c*1.96,a+t*.43),.232)})
        flower([0,3.1*b,0],.14+1.73*c,t);pulse([0,3.16,0],.67);break
      case 87:
        for(let i=0;i<8;i++){const radius=1.98-1.56*b,at=n=>sub(o,n&1?radius:-radius,n&2?radius:-radius,n&4?radius:-radius)
          gem(at(i),.145);for(const j of [1,2,4])if(!(i&j))line(at(i),at(i^j),.074)}
        pulse(o,.57);break
      case 88:
        sides(i=>each(6,(_,n,f)=>{const q=cycle(h*1.75+f),p=[i*3*(1-q)**3,.28+4.4*q*q,0]
          arc(p,.56+q*.49,0,tau,.071,1-q*.7,pi*.5*q)}))
        bolt(low,up,.033);pulse(low,.46);break
      case 89:
        anchor([0,4.91-3.87*b,0],.86)
        each(8,(_,i,f)=>arc([0,.17+4.21*f,0],.51+2.22*f,t*1.4+i,5.71,.115,.86,pi*.43,.56))
        pulse(low,.67);break
      case 90:
        pedestal(1.71,.15);plate([0,1.3,0],1.22,.31)
        each(7,(_,i,f)=>{const x=(i-3)*.37;spike([x,1.3,-.67],[x*1.3,1.3+b*(3.-A(x)),0],.235)})
        sides(i=>plate([i*1.13,.91,0],.76,.18,pi/2));crown([0,3.78,0],1.02*a,b);pulse(o,.54);break
      case 91:
        sides(i=>{plate([2.13*i,2.31,0],2.17,.085,pi/2);curtain(i*2.11,2.37,1.88,-1.11*i,t)
          if(b>.2)bolt([2.1*i,4.52,0],[i*c,.29,0],.094)})
        pulse(low,.61);break
      case 92:
        sword(o,0,1.36);each(4,a=>stroke(steps,.135,.88,f=>hor(o,(.2+3.16*f)*(1.-.86*c),a+7.*f+t*1.59,(f-.5)*1.86),.85))
        pulse(o,.73);break
      case 93:
        eye([0,2.,0],1.86,b);each(11,a=>{const p=hor([0,4.41,0],1.68,a+t*.48);spike(p,sub(p,0,-1.24),.26);gem(p,.127)})
        arc([0,4.52,0],1.67,0,tau,.116,.8,pi/2);pulse(o,.53);break
      case 94:
        each(3,(_,i)=>flower(o,(1.86-i*.49)*j,w*(i%2?-1:1)+i*.55,8+i))
        seal(o,.61,-t);pulse(o,.44);break
      case 95:
        each(8,(_,i,f)=>{const q=[.23*S(i+t),.24+f*5.1*u(h,.21*f,.46+.32*f),0];tube(q,sub(q,0,.41),1.12-f*.53,.96-f*.51,.51,6,t*(i%2?-1:1))
          arc(q,1.16-.46*f,t+i,5.71,.055,.86,pi/2)})
        pulse(low,.52);break
      case 96:
        sides(i=>{arc(sub(o,i*1.16),1.16,w,tau*(1.-b),.119)
          each(13,(_,n,f)=>{const p=sub(o,i*.71*f,1.1*f),q=sub(o,i*(1.66+1.93*f)*b,(-1.21+3.65*f)*b)
            solid(p,q,.064,.0,.22,.79);line(p,q,.072,.77)})})
        pin(o,.37);pulse(o,.62);break
      case 97:
        sides(i=>hammer([i*(2.86-1.92*both(.32,h)),1.28,0],i*pi*.5,.92))
        globe([0,1.34,0],.58);crown([0,2.29,0],1.28*b,b)
        each(8,a=>spirals(hor([0,2.19,0],1.01,a),2,.28,2.4*b,t,.15));pulse([0,1.31,0],.45);break
      case 98:
        each(10,(a,i,f)=>{const p=hor(floor,2.46,a)
          stroke(steps,.096,.79,g=>hor([0,.17+5.*g*j,0],2.5*(1.-g**3),a),.31)
        })
        seal(o,1.73,w);line(low,up,.31*b,.93);pulse(o,.47);break
      case 99:
        sword([0,2.14+.52*a,0],pi*(1.-b),1.24)
        sides(i=>{curtain(2.44*i,.89,3.16,-i,t);plate([i*2.47,2.61,0],2.17,.089,pi/2)})
        crown([0,3.89,0],1.01,.22+b*.65)
        if(b>.57){line(low,up,.17+.42*c,.61);seal(low,1.89,t,pi*.5)}
        pulse(o,.61,2.64);break
    }
  }
  return (time,windX=0,windZ=0)=>{
    h=r.loop?cycle(time/r.duration):min(1,max(0,time/r.duration))
    t=r.loop?tau*h:time
    wx=windX;wz=windZ
    const life=r.loop?1:u(h,0,.11)*(1-u(h,.81,1))
    uni.life.value=life;uni.now.value=t;uni.phase.value=h;uni.force.value.set(wx,wz)
    uni.spark.value.set(0,2.47,0);uni.flash.value=.54
    m=q=0
    animate()
    lines.setDrawRange(0,m*6);stone.setDrawRange(0,q)
    lines.index.clearUpdateRanges();lines.index.addUpdateRange(0,m*6);lines.index.needsUpdate=true
    for(const g of [lines,stone])for(const attr of Object.values(g.attributes)){
      const cnt=(g===lines?m*2:q)*attr.itemSize
      attr.clearUpdateRanges()
      if(cnt>0){attr.addUpdateRange(0,cnt);attr.needsUpdate=true}
    }
    rays.visible=m>0;relics.visible=q>0
  }
}
