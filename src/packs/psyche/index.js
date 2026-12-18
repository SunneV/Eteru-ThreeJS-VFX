import * as T from 'three'
import {psycheScore} from './score.js'
import {frontier,forceContacts} from '../frontier/index.js'

// Each score combines spatial force fields, gestures and matter. Suffixes
// give absolute time in hundredths of the sequence, including overlapping cues.
export function psycheCatalog(){
  const pigments={
    p:['Arcane','321045 fd42be 64ffff'],
    b:['Lightning','251649 43cdff fffc85'],
    g:['Nature','0f3828 6deb63 ffea69'],
    m:['Metal','101c46 c160ef adffed'],
    s:['Shadow','110730 8b57ff ff6488'],
    k:['Cosmos','231758 777bff 4afae2'],
    e:['Earth','49223c ff725a ffd882'],
    w:['Air','131450 21efb4 fdd0ff'],
    l:['Light','60273d ffe454 ffe6da'],
    r:['Fire','4a124c ff354e ffeb5f']
  }
  const phrases={
    A:'Aura flash', B:'Pavement lift', C:'Side pressure',
    D:'Gravity point', E:'Eye opening', F:'Paint cascade',
    G:'Compression', H:'Translation', I:'Impulse ripple',
    J:'Upthrow', K:'Vortex', L:'Thought loop',
    M:'Block wall', N:'Tremor', O:'Orbit', P:'Palm pulse',
    Q:'Fault', R:'Repulsion', S:'Ascent', T:'Tunnel',
    U:'Discharge', V:'Divide', W:'Pendulum', X:'Crossing',
    Y:'Descent', Z:'Reflection',
    a:'Dome', b:'Towers', c:'Cloud', d:'Black well',
    e:'Spark leap', f:'Brush strokes', g:'Fracture',
    h:'Levitation', i:'Quake', j:'Wind surge', k:'Torsion',
    l:'Aperture', m:'Launch', n:'Spring', o:'Halo',
    p:'Explosion', q:'Cube', r:'Ebb', s:'Heartbeat',
    t:'Distortion', u:'Rip', v:'Avalanche', w:'Immersion',
    x:'Strain', y:'Dispersion', z:'Charge'
  }
  const rows=`p32|Emotional Threshold|s3 A11 B19 l31 U42 p54
s39|Mind’s Eye|o4 E10 l23 D32 G43 p58
k33|Zero Gravity|Q4 B10 h21 O33 R51
w34|Breath of Silence|c4 a12 A23 j33 r49
r29|Anger Spark|e3 N12 s20 U32 J42 p58
b28|Echo of Fear|N5 W10 E21 X32 I48
p36|Spiral of Emotions|A4 K11 L21 n36 l48 y58
s37|Sudden Numbness|s4 G9 q19 h28 d39 w54
l30|Clarity of Thought|f4 o11 A20 S34 R51
g33|Relief|B4 c11 s18 a27 F39 y56
e32|Flying Street|Q4 M11 H20 m36 g53
k36|City in Orbit|i3 b11 O21 K30 J46 v59
m34|Defensive Formation|M3 a13 x21 C33 Z49
e29|Cobblestone Strike|B4 P15 m23 G35 g49
k36|Sun of Debris|Q5 h10 O17 D32 o41 p54
m33|Freight Lift|q4 J12 S20 Y38 i54
e35|Fallen Viaduct|b4 M12 Q23 V36 v51
w30|Shard Dance|h4 W11 t19 k32 m48
e37|Basement Level|g4 d12 B22 w33 i45 c56
p32|Kinetic Cushion|J3 B11 a17 Y28 I43 R55
s37|Spatial Hunger|u4 d13 O23 G33 D46 p61
k40|Red Gravity|o4 h11 S19 D30 w45 g59
p35|Great Attraction|C4 x11 L19 G33 J43 y61
s36|Singularity Valley|b5 Q9 d21 C35 p49
k34|Stellar Tide|f4 O10 K23 t34 r51
w31|Pole Shift|N3 U10 Z21 Y34 S46
m30|Center of Mass|q3 B12 C21 h29 H46
s38|Maze of Weight|M4 T12 L23 d32 R48 u58
k35|Retrograde Orbit|o3 O11 X20 k33 w45 I57
l34|Constellation|h4 e10 z17 o30 S42 y59
b29|Repelling Palm|s3 P10 H19 Z33 R50
p26|Phantom Elbow|x4 t10 X21 J30 G49
r31|Straight Punch|A4 n10 P22 m31 p45
e32|Giant Heel|J5 o11 Y21 w30 i45 g56
w28|Leg Sweep|j4 W8 Q21 B31 R46
m30|Lever|x3 q11 W18 m32 Z52
l29|Wrist Barrier|P4 l13 a19 G31 I47
r33|Racing Pulse|s4 n12 s23 X29 P41 p56
b32|Lightning in Hand|C3 e11 z18 U31 P43 Z57
p26|Distant Grip|L4 C12 G21 H33 g51
g38|Spilled Paint|c5 F11 f23 t33 I46 y59
p33|Funhouse Mirror|E4 Z12 t21 X36 u49
w34|Air Brush|f3 j12 F20 k35 S49
l37|Chromatic Rain|o4 c11 e22 F31 Y42 I57
s34|Ink Shadow|f4 u10 E22 d34 G49
g32|Crown Sketch|N4 f10 b20 a28 o41 y54
r34|Emotional Lava|i4 A10 f18 F28 g40 p55
p36|Memory Ribbon|s3 L10 t21 n33 W46 r59
b30|Neon Noise|N3 z10 f16 U31 X47
k40|Portrait of the Sky|c4 o10 F18 l31 E40 S52
w31|Silence Tube|r3 T10 G24 P33 c51
p37|Protection Sphere|s4 a11 l19 x29 C41 Z57
m32|Mind Vault|q4 M9 z24 G36 R49
s34|Well Cover|d4 B11 a20 w33 g51
b36|Discharge Cage|b4 z13 e24 U32 l43 J56
k33|Vacuum Pipe|T4 n12 m22 D35 y52
l32|Circle of Refuge|I3 x12 A18 C33 a43 o56
m35|Deadlock|M4 C12 q20 P33 X42 g55
s38|Spatial Pocket|u3 T10 q19 h33 G42 w58
w33|Reflected Wave|j4 P13 Z24 I30 H44 r56
b28|Short Fuse|e4 N10 z18 s30 p43
p30|Interwoven Thoughts|L4 k12 X23 t37 g49
l37|Golden Synapse|o4 e10 L18 S31 I47 R58
s34|Neuralgia|x3 N11 u24 U33 W47
m32|Paving Induction|Q4 z11 B21 e32 m47
b34|Relay|b4 H12 e20 T33 P51
r29|Burnout|A4 z11 X23 G33 i47
k35|Two Minds|W4 L10 C19 E30 Z44 V57
b32|Cloudless Thunder|l3 U11 Y23 g38 H49
p36|Memory Flash|s4 E9 f21 z33 l41 p57
e37|Seismic Wave|i4 Q11 M24 j34 v49 I58
w32|Overpressure|c3 n11 k21 G33 R46
g35|Typhoon Wall|j4 K13 B19 O34 c49
r33|Storm Tongue|z4 U12 f18 H31 V48
e31|Divided Street|Q4 i11 V20 b30 H45
w34|Updrafts|r4 j9 S20 h28 k42 y58
m36|Landslide|M4 b12 t22 v34 Q48 i58
g33|Boulder Shower|h4 o11 Y19 v29 B42 p55
s38|Dream Epicenter|E3 N11 d19 i31 R46 F56
k35|Inverted World|B3 J10 O19 X30 D42 g57
s36|Perception Crack|E4 u15 V24 F38 Z52
p32|Ambiguity|t4 L12 E21 G33 R48
b34|Signal From Below|d4 z10 N21 S30 e44 o58
w34|First Awakening|s4 c11 A19 B27 J41 F55
g35|Mirror Grove|f5 b11 Z23 O34 y47
l38|Hypnotic Wheel|o4 K11 l20 E31 t45 r56
m32|Door Torn Free|q4 x12 u21 H34 p51
r30|Street Frenzy|B4 m12 s23 P31 v44 g56
p36|Broken Loop|L4 n12 t19 X29 u42 J53
s37|Signal Loss|N3 z11 E20 W31 d43 r58
k41|Weight of a City|b4 B11 S20 M29 D41 v57
g39|Calm Restored|i4 c11 j18 a30 o43 y56
m38|Steel Solstice|q3 O11 b20 C33 X44 m57
r39|Burning Psyche|s4 z9 A17 U29 K41 p56
w38|Warped Horizon|f4 t11 W21 V32 T44 R59
l40|Dawn of Awareness|I4 L10 o21 E30 S44 F57
s42|Hour of Silence|r4 G12 d22 O32 l45 u57
p40|Soul Color|A4 f11 s20 F28 E42 y58
b42|Storm Nexus|N3 K11 x18 h26 U39 z46 p59
p44|Past the Limit|s3 A10 B17 D26 l39 V47 R58`
  return rows.split('\n').map((row,variant)=>{
    const [spec,short,script]=row.split('|')
    const [element,colors]=pigments[spec[0]]
    const describe=script.split(' ').map(key=>phrases[key[0]]).join(' · ')
    return {id:4001+variant,cat:'psychic-force',kind:'psyche',short,name:describe,variant,script,
      duration:Number(spec.slice(1))/10,loop:false,size:1,energy:1,mods:[],element,inspiration:'Psychic Force',
      scaleTag:Number(spec.slice(1))>=35?'epic':'medium',colors:colors.split(' ').map(c=>'#'+c)}
  })
}

export function psyche(group,r){
  const typhoon=r.id===4073||r.variant===72
  const step=frontier(group,r,(idx,tools)=>psycheScore(typhoon?'j4 K13 c49':r.script||psycheCatalog()[idx].script,tools))
  if(!typhoon)return step
  // Separate continuous helical pressure sheets and airborne stone splinters.
  const uniform={p:{value:0},gust:{value:new T.Vector2()},tint:{value:new T.Color(r.colors[1])},
    rim:{value:new T.Color(r.colors[2])},mode:{value:['cinematic','natural','stylized','toon'].indexOf(r.style)}}
  const lod=Math.min(3,r.lod|0)
  function batch(g,n,vert,frag,solid){
    const geometry=new T.InstancedBufferGeometry().copy(g)
    geometry.setAttribute('layer',new T.InstancedBufferAttribute(Float32Array.from({length:n},(_,i)=>i),1))
    geometry.instanceCount=n
    const base=`
      uniform vec3 tint,rim;
      uniform float p,mode;
      uniform vec2 gust;
      varying vec4 v;
      float hash(float n){return fract(sin(n*43.+.42)*8714.52);}
    `
    const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
      uniforms:uniform,transparent:true,side:T.DoubleSide,forceSinglePass:true,
      depthWrite:solid,blending:solid?T.NormalBlending:T.AdditiveBlending,
      vertexShader:base+'attribute float layer;'+vert,fragmentShader:base+frag.replace('DONE','\n#include <colorspace_fragment>\n')
    }))
    mesh.frustumCulled=false;mesh.renderOrder=solid?6:9;group.add(mesh)
  }
  batch(new T.PlaneGeometry(2,2,[92,68,46,26][lod],1),[43,31,24,16][lod],`
    void main(){
      float f=uv.x,k=hash(layer),s=position.y;
      float grow=smoothstep(.04,.44,p)*(1.-smoothstep(.65,.94,p));
      float a=layer*2.39+f*10.51-17.*p;
      float height=fract(layer*.163+p*.27);
      float y=(.11+3.1*height+1.86*f+.24*sin(a*2.+layer))*grow;
      float r=(.57+.56*k+1.61*pow(y*.19,2.1))*grow;
      float bend=.28*sin(y*1.41+p*4.)+.022*y*gust.x;
      vec3 q=vec3(r*cos(a)+bend,.12+y,r*sin(a));
      q.y+=s*(.035+.31*k*k)*sin(f*3.14159);
      q.xz+=gust*.021*y;
      v=vec4(f,s,k, grow*sin(height*3.14159));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,`
    void main(){
      float edge=abs(v.y);
      float noise=.51+.49*sin(52.*v.x+sin(11.*v.x+12.*p)*8.+v.z*38.);
      float stripe=exp(-19.*abs(edge-.63));
      float a=(.21-.2*edge+stripe*.59)*v.w*sin(v.x*3.14159);
      if(mode==3.)a=step(.16,a)*.57;
      vec3 c=mix(tint,rim,.15+stripe*.47);
      gl_FragColor=vec4(c,a*(.54+.51*noise));DONE
    }`,false)
  batch(new T.OctahedronGeometry(1,0),[135,95,64,34][lod],`
    void main(){
      float age=fract(layer*.457+p*1.61);
      float a=layer*2.39+11.*age-22.*p;
      float grow=smoothstep(.11,.36,p)*(1.-smoothstep(.67,.96,p));
      float y=4.8*age*grow;
      float radius=(.81+1.3*hash(layer)+.91*age)*grow;
      vec3 q=vec3(radius*cos(a),y+.09,radius*sin(a));
      q.xz+=gust*.17*age;
      float size=(.039+.142*pow(hash(layer+.25),4.))*sin(age*3.14)*grow;
      vec3 rock=position*vec3(1.,.51,1.96)*size;
      rock.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*rock.xz;
      q+=rock;
      v=vec4((modelViewMatrix*vec4(q,1.)).xyz,grow);
      gl_Position=projectionMatrix*vec4(v.xyz,1.);
    }`,`
    void main(){
      vec3 n=normalize(cross(dFdx(v.xyz),dFdy(v.xyz)));
      float gleam=max(0.,dot(n,normalize(vec3(-.6,.8,.2))));
      gl_FragColor=vec4(vec3(.021,.036,.048)+tint*.19*gleam+rim*pow(gleam,5.),v.w);DONE
    }`,true)
  return (time,wx=0,wz=0)=>{
    step(time,wx,wz)
    uniform.p.value=time/r.duration;uniform.gust.value.set(wx,wz)
  }
}
export {forceContacts}
