import {spirit,spiritTechniques,spiritContacts} from '../spirit/index.js'

export function curseCatalog(){
  const palette={
    flux:'Arcane 07011c a313ff 69fcff', red:'Blood 100110 f11838 ffad7c',
    force:'Cosmos 000419 3954fb 05ffef', ion:'Lightning 0e002c 744af8 f7fbff',
    noir:'Shadow 02031d 224a9b 8dfff1', acid:'Poison 091e26 72db26 c6ffb1',
    amber:'Earth 100920 d85910 ffc935', shrine:'Light 170108 d6a749 fff49e',
    ember:'Fire 160816 f13808 ffde76', scar:'Shadow 080014 8e1743 f481cd',
    jade:'Arcane 011a26 00b184 a7ffef', edge:'Metal 050925 83a5dd fbf9ec'
  }
  const words={
    sink:'gravity well', repel:'repulsion', lens:'lens',
    split:'fission', spark:'plasma arc', cage:'cage',
    boil:'boil', fault:'fault', null:'hollow core',
    tooth:'jaws', cuff:'manacles', grid:'grid',
    punch:'punch', nail:'nail', ink:'ink blot', sigil:'sigil',
    sting:'sting', rift:'displacement', eclipse:'eclipse',
    spine:'spine', veilwall:'wall', divide:'breakup'
  }
  const rows=`Weight of Absence|force 3.8 L 00glint 10sink 23lens 32null 48spark 59repel 69shards
Broken Poles|flux 3.25 L 00split 17cuff 28spark 37drain 49punch 61divide
Floating Cobblestones|amber 3.71 M 00quake 09lift 22shards 33sink 45press 56fault 65plume
Pressure Fold|jade 2.8 M 00wave 14lens-22 26rift 38line 52repel 68gust
Anchor of Matter|noir 3.84 L 00orb 13nail 29cuff 41chain 50sink 64scar
Endless Exhale|ion 4.7 L 00spiral 13lens 26dome 37null 50helix 60repel 71mist
Pulse in a Vacuum|red 3.49 M 00floor 15punch 26eclipse 39sink 49roar 61spark
Reversed Plumb|force 4.01 L 00spine 11press 24invert 32lift 46split+90 56repel 71sky
Scale of Shadows|scar 3.41 M 00mirror 12cuff 22hour 32ink 48sink 64veil
Bent Horizon|flux 4.5 L 00line 14fault 21lens 37null 49rift 61divide 69flare
Storm Knuckles|ion 2.43 M 00spark 15palm 25punch 44bolt 54spray 65roar
Buried Fist|amber 2.94 L 00pool 09fault 19spires 35punch+55 46lift 61quake
Serpentine Reprisal|acid 3.18 M 00wisp 12spine 25hook 36sting 50tooth 68mist
Collision of Scars|red 3.36 L 00scar 15split 23punch-35 33punch+35 43cross 53ink 67repel
Second of Silence|noir 2.86 M 00clock 12null 26hour 39nail-49 57punch 67glint
Palm Ignition|ember 2.75 M 00boil 21palm 34spark 47punch 54flame 70plume
Strike from the Mirror|jade 3.08 M 00square 13mirror 23rift 34punch+20 51fork 61shards
Ram Elbow|edge 2.55 M 00bars 16cuff 30hook-28 41punch+12 53fault 69spray
Midnight Kick|flux 2.67 M 00mist 13scoop 25arc+29 34spark 47repel 62ribs
Fifth Bone|scar 3.41 L 00spine 16ribs 25tooth 41punch 50ink 60shards 73veil
Signed Sentence|scar 4.75 L 00pages 14quill 25ink 33script 48sigil 59nail 68lock
Black Tide|noir 4.02 L 00pool 12ink 23wave 34veilwall 47tooth 61spray
Spilled Testament|red 3.31 M 00seal 12fault 24drain 32ink 43pages 58divide 69mist
Drop on Glass|flux 3.72 M 00mirror 09droplet 22ink 32web 42lens 56scar 68shards
Lightning Graffiti|ion 3.98 L 00grid 13brush+19 21ink 37spark 49zig 59sigil 70bolt
Squid Eye|noir 4.24 L 00mist 10braid 23ink 35eye 46spine 55sting 69sink
Ink Lips|scar 3.65 M 00brush 13brush+180 26tooth 35ink 47roar 61needles
Blurred Map|jade 4.23 L 00pages 12grid 24pool 36ink 48rift 61gate 73invert
Night Blister|acid 3.44 M 00thorn 13boil 26ink 39orb 50divide 63swarm
Fire Calligraphy|ember 3.7 L 00glint 11script 25ink 38flame 46sigil 61sun 73spray
Oath of Six Walls|shrine 5.41 L 00polygon 11floor 20cage 33veilwall 45sigil 59lock 71halo
Doorless Cell|force 4.48 L 00grid 11bars 24box 32cuff 45null 54press 65divide
Courtyard of Whispers|scar 4.96 L 00mist 13gate 23veilwall 34wisp 45eye 57cage 67seal
Cornered Flame|ember 3.85 L 00flame 12ribs 22cage 35boil 48sun 58split 68plume
Great Clamp|edge 4.54 L 00chain 12twin 24cuff 36tooth 47lock 57nail 68shards
Mirror Loop|jade 4.19 L 00mirror 11lasso 22rift 36cage 44lens 56invert 66sky
Buried Altar|amber 4.9 L 00spires 12gate 24sigil 37press 48fault 58quake 70mist
Double Partition|ion 4.02 L 00line 14grid 27split 39veilwall 50spark 63shards
Acid Chamber|acid 4.28 M 00pool 14boil 25bars 37dome 48tooth 59mist 71rain
Membrane Beyond|flux 4.87 L 00veil 12eclipse 23web 36lens 48sting 58rift 70waves
Venom Stitch|acid 2.91 M 00scar 16zig 24sting 34thorn 48boil 63spray
Raven Rib|noir 3.45 M 00quill 13spine 27ribs 40wings 54sink 68ink
Avalanche Teeth|edge 3.8 L 00rain 12spires 23tooth 34fall 47shards 58fault 70quake
Salamander Crest|ember 3.74 M 00comet 13boil 24spine 38flame 50crown 63fan
Beast Beneath|red 4.19 L 00orb 13ribs 21palm 37tooth 47ink 58spine 72roar
Copper Bird|amber 3.82 L 00quill 14wings 26lift 36spark 49sting-32 58fall 70plume
Tongue of Dusk|scar 3.11 M 00eye 14tooth 26braid 40sting+12 51hook 64ink
Mantis Armor|jade 3.69 M 00polygon 12cage 24fork 36hook-30 47sting 60split 74shards
Tempest Scales|ion 4.1 L 00spine 11spark 20ribs 36helix 44bolt 58divide 69mist
Gravity Maw|force 4.69 L 00lens 10orb 22sink 35tooth 47null 56drain 68eclipse
Zenith Nail|shrine 3.5 L 00sun 13nail 28seal 41bolt 53quake 66halo
Two-Sided Knife|edge 2.58 S 00line 15split 29dart 38cross 52spark 64scar
Wall Piercer|force 3.44 M 00veilwall 14arrow 23lens 37nail-90 49rift 64shards
Three Sentences|scar 3.34 L 00tri 13nail-29 20nail+29 27nail 39ink 52sigil 65press
Orbital Puncture|flux 3.97 L 00clock 12spiral 22lens 32sting+45 42eclipse 55comet 68divide
Long Reckoning|red 3.5 M 00chain 15nail-40 29cuff 42drain 55tooth 68spray
Shrapnel Threads|edge 3.75 M 00web 15needles 27spark 39split 53shards 61fan 72roar
Overload Blade|ion 3.02 M 00reed 13spark 25line+18 39fault 49bolt 64repel
Ember Harpoon|ember 3.22 M 00flame 13nail-70 25hook 38chain 51press 65boil
Dead Light Javelin|noir 3.48 L 00halo 12null 26dart 37sting-20 47scar 60ink 69sky
Vacuum Equation|force 5.2 L 00pages 11grid 23lens 32hour 45null 56sink 68divide
Division by Shadow|noir 4.51 L 00eclipse 12mirror 26split 39rift 50divide 64sky
Curve of Time|jade 4.42 M 00clock 13hour 27spine 37invert 47lens 58sigil 70glint
Fatal Chessboard|scar 4.7 L 00floor 12grid 24square 36nail 48ink 60cage 72press
Echo Cube|ion 4.08 L 00roar 12box 25spark 33grid 46repel 58dome 71waves
Axis Sever|edge 3.6 M 00grid 12line 25reed 35cross 47divide 56split 67shards
Clock of Captives|shrine 4.9 L 00halo 14cuff 22clock 34bars 43hour 56lock 69sigil
Between Points|flux 4.3 L 00twin 11spark 24knot 33lens 45rift 57punch 70spray
Broken Continuum|force 4.67 L 00gate 09rift 21line 34fault 46grid 59divide 71mist
Prayer of Numbers|jade 4.32 L 00script 11sigil 23polygon 36grid 47spiral 55lotus 68glint
Well Beneath the City|noir 4.85 L 00spires 12quake 25sink 36fault 46hole 57invert 69plume
Molten Fissure|ember 3.81 L 00scar 11fault 25boil 37jet 48flame 59divide 71spray
Thunder Wall|ion 4.12 L 00bolt 13spark 23veilwall 35press 47roar 60fault 69rain
Desert Tribunal|amber 4.52 L 00gust 14gate 25tooth 37sigil 47nail 58quake 68plume
Heart Pillar|red 3.52 M 00glint 11punch+90 24spine 34lift 48jet 56ink 70rain
Blight Bloom|acid 4.29 L 00floor 12boil 26lotus 38thorn 47sting 60swarm 70mist
Far Bank|jade 4.71 L 00pool 12rift 25mirror 38wave 48veilwall 59drain 72sky
Shard Underfoot|edge 2.85 S 00glint 14shards 28fault 40sting+90 56spray 69floor
Black Star Rising|flux 5.08 L 00floor 10lift 23null 35eclipse 47sun 58spark 70sky
Sacrificial Chasm|scar 4.8 L 00seal 14nail 26fault 35ink 46tooth 56hole 70mist
Betrothed to Shadow|scar 4.02 M 00wreath 13cuff 26mirror 38ink 49sigil 61lock
Torn Ribbon Curse|red 3.6 M 00braid 14knot 26split 39scar 49divide 63spray
Oath of Thorns|acid 3.98 M 00thorn 13cuff 25sting 36seal 48ink 58swarm 69veil
Ash Witness|amber 4.23 L 00plume 12eye 22spine 34sigil 45press 58divide 69gust
Untouchable Vault|shrine 4.62 L 00box 12chain 26lock 34cage 46repel 58sun 71seal
Fire Pact|ember 4.41 L 00palm 13sigil 25flame 37cuff 49spark 59crown 71plume
Witness of the Void|noir 3.98 M 00eye 10grid 22cuff 36null 50nail 60eclipse 73mist
Liar's Noose|jade 3.72 M 00script 12lasso 25cuff 37chain 48sink 61knot 69glint
Law of Lightning|ion 4.33 L 00pages 11sigil 24bolt 35spark 45polygon 55nail 70seal
No Return|force 4.78 L 00gate 11null 22veilwall 35cuff 48seal 60rift 71repel
Dimensionless Night|flux 5.97 L 00grid 09drain 18lens 28split 37null 47spark 57eclipse 66divide 74sky
Cathedral of Teeth|scar 5.63 L 00gate 10spires 19ribs 29tooth 40dome 53ink 62roar 72quake
Storm Devourer|ion 5.62 L 00rain 10bolt 19spark 28sink 38cage 49boil 58repel 69flare
Burnt Geometry|ember 5.85 L 00square 11grid 21box 28boil 38fault 47flame 57divide 70plume
Red Circle of Guilt|red 5.91 L 00floor 11sigil 20chain 31cuff 39punch 49ink 60eclipse 71rain
Heart of a Heavy Star|force 6.1 L 00sky 10orb 18sink 29lens 38null 49spine 59sun 69repel
Leaden Sanctuary|edge 5.64 L 00bars 10veilwall 22cage 31nail 40press 51shards 61fault 70quake
Garden of Final Sleep|jade 6.04 L 00mist 10pool 21lotus 31spine 41eye 51rift 61eclipse 70swarm
Womb of Shifting Earth|amber 5.55 L 00fault 11quake 22tooth 32boil 40lift 50spires 60divide 69plume
Beyond Zero|noir 6.45 L 00glint 08split 17rift 26hour 36sink 43null 52invert 61repel 70sky`
  return spiritTechniques(rows,palette,words,'curse','cursed-seals',3501,'Cursed Seals')
}

// Gravity, irregular bolt paths and talisman geometry are authored in local space.
export function curse(group,r){
  const {sin,cos,PI,abs}=Math,T=2*PI
  return spirit(group,r,(shape,{stroke,line,ellipse,radial,polygon,burst,flash,random,jitter})=>{
    switch(shape){
    case 'sink':case 'repel':{
      const inbound=shape==='sink'
      radial(19,(a,i)=>{
        const z=1.37*jitter(),R=2.1+random()*1.7
        stroke(t=>{
          const k=inbound?1-t:t,u=a+2.78*(inbound?k*k:.34*k),d=R*k+.086
          return [d*cos(u),d*.69*sin(u),z*k+sin(u)*.53]
        },i%4?.093:.33,i%4?1:2,.11*random(),49,.04)
      })
      if(inbound)flash([0,0,.1],1.36,.51)
      else {flash([0,0,.1],1.53,.1);burst([0,0,0],123,2,.1,3.8)}
      break}
    case 'lens':
      for(let i=-6;i<=6;i++){
        const d=(i+.45)*.24
        stroke(t=>{const x=t*7.6-3.8,k=1/(.4+x*x);return [x,d+Math.sign(d)*k*.44,k*(d-.3)]},i%3?.055:.19,i%3?1:0,.015*abs(i),63)
      }
      break
    case 'split':
      for(const s of [-1,1]){
        for(let i=0;i<6;i++)stroke(t=>[s*t*2.7,(i-2.5)*.216*t+sin(t*PI)*s,cos(t*6.+i)*.47],i===0?.37:.068,i%2,i*.023)
        ellipse(.57,.98,.15,.237,0,.19,s*2.44,0,.42,s*PI)
        burst([s*2.44,0,.15],37,0,.55)
      }
      break
    case 'spark':
      for(let i=0;i<5;i++){
        let w=0
        const lag=.064*i
        const pts=Array.from({length:61},(_,j)=>{
          const f=j/60,h=sin(PI*f)
          w=w*.67+jitter()*.25
          return [f*6.6-3.3,(w+(i-2)*.73)*h,sin(f*6.+i)*h]
        })
        // Interpolate the broad plasma core without flattening the bolt peaks.
        const path=t=>{
          const u=t*60,j=Math.min(59,Math.floor(u)),f=u-j
          return pts[j].map((x,k)=>x+f*(pts[j+1][k]-x))
        }
        stroke(path,.22,2,lag,84)
        stroke(path,.061,1,lag+.011,60,0,2.1)
        for(let k=9;k<60;k+=12){
          const p=pts[k],h=jitter(),d=jitter()
          stroke(t=>[p[0]+t*d,p[1]+h*t+jitter()*.073,p[2]+t*.43],.032,1,lag+k*.005,11)
        }
      }
      break
    case 'cage':
      radial(12,(a,i)=>{
        const x=cos(a),z=sin(a)
        stroke(t=>{const d=1.93+.26*sin(t*PI)-1.9*t**6;return [d*x,4.48*t-2.21,d*z]},i%3?.116:.242,i%2,i*.015)
      })
      for(let y=-2;y<=0;y+=1)ellipse(2.14,.08,0,.105,0,.12,0,y,2.14)
      break
    case 'boil':
      for(let i=0;i<26;i++){
        const h=.21+random()*.62,x=jitter()*2.2,y=jitter()*1.39,z=jitter()*.98
        stroke(t=>[x+h*cos(t*T),y+h*sin(t*T),z+t*.4],h*.23,i%3,i*.009,23,.91)
        if(i%4===0)burst([x,y,z],11,0,.42)
      }
      break
    case 'fault':
      for(const s of [-1,1]){
        let w=0
        stroke(t=>[t*7.16-3.58,s*(.17+.46*t)+(w=.72*w+jitter()*.21),s*.36*sin(4*t)],.32,0,s===1?.06:0,32)
        for(let i=0;i<7;i++){
          const x=i-3,d=.5+random()
          stroke(t=>[x+.6*t+.087*jitter(),s*(.24+t*d),.87*t],.067,1,i*.031,14)
        }
      }
      break
    case 'null':
      for(let i=0;i<9;i++)ellipse(.19+i*.164,.19+i*.164,i*.06,.33,i===8?0:2,i*.012,0,0,.1,i*.8)
      if(r.lod<2)for(const s of [-1,1])stroke(t=>{
        const a=t*T*1.25+s*1.57,R=1.36+.46*t+.06*sin(a*7)
        return [R*cos(a),R*sin(a),.68+.13*sin(a*3)]
      },.044,1,.15,88)
      ellipse(1.63,1.63,.66,.055,1,.04)
      for(let i=-1;i<=1;i++)stroke(t=>[3.17*cos(t*T),.62*sin(t*T)+i*.064+.86*cos(t*T),2.1*sin(t*T)],.092,i===0?0:1,.16,79)
      break
    case 'tooth':
      for(const s of [-1,1]){
        stroke(t=>[3.11*(2*t-1),s*(.5+1.32*sin(t*PI)),.6*sin(t*PI)],.32,2)
        for(let i=0;i<13;i++){
          const x=i*.46-2.76,h=.43+1.28*sin((i+.5)*PI/13)
          stroke(t=>[x+.21*sin(t*PI),s*h*(1-t*.87),.6+t*.36],.172,i%2,i*.014,9)
        }
      }
      break
    case 'cuff':
      for(const s of [-1,1])for(let i=-1;i<=1;i++){
        ellipse(.87,1.19,.33*i,i===0?.32:.074,i===0?0:1,.06+.035*i,s*1.52,s*.43,.24)
        if(i===0)line([s*2.34,s*.43,0],[s*3.93,s*1.03,-1.2],.14,0,.22)
      }
      break
    case 'grid':case 'veilwall':
      for(let i=-5;i<=5;i++){
        const u=.62*i,d=.21*u*u
        if(shape==='grid')stroke(t=>[6.1*t-3.05,.41*i+.19*sin(6*t),.17*(6*t-3)**2],.045,1,abs(i)*.027)
        stroke(t=>[u,4.61*t-2.31,d-.76],shape==='grid'?.048:.31,shape==='grid'?1:i%2?0:2,abs(i)*.021,12)
      }
      break
    case 'punch':
      for(let i=0;i<7;i++)line([-3.7,jitter()*1.27,jitter()],[1,.1,.76],i===0?.55:.158,i%2,i*.009)
      radial(11,(a,i)=>line([1,.1,.76],[1+2.18*cos(a),.1+2.03*sin(a),.76+jitter()],.098,i%2,.27))
      burst([1,.1,.76],94,2,.41,2.15);flash([1,.1,.76],2.08,.38)
      break
    case 'nail':
      line([0,2.93,0],[0,-2.36,0],.28,0)
      for(let i=-1;i<=1;i++)line([i*.64,2.42,0],[0,-2.28,.19],.058,1,.08)
      ellipse(.76,.19,0,.162,0,.02,0,2.32,.42)
      burst([0,-2.26,0],92,2,.44,2.13)
      break
    case 'ink':
      radial(23,(a,i)=>{
        const d=1.33+1.87*random()
        stroke(t=>[cos(a)*d*t,sin(a)*d*t*.69-.33*t*t,jitter()*.13],.15+.36*random(),i%4===0?0:2,.1*random(),17)
      })
      burst([0,0,0],119,2,.15,3.1)
      break
    case 'sigil':
      polygon(7,1.93,0,.19,0);polygon(7,2.12,.13,.048)
      radial(7,a=>{
        const pt=(b,d)=>[sin(b)*d,cos(b)*d,.17]
        line(pt(a,1.69),pt(a+T*3/7,1.69),.077,1,.16)
        line(pt(a,2.07),pt(a,2.39),.104,0,.25)
      })
      ellipse(.62,.62,.27,.12,0,.26)
      break
    case 'sting':
      for(let i=-2;i<=2;i++)stroke(t=>[6.97*t-3.51,(1-t)*sin(11*t+i*.52)*1.69,(1-t)*cos(11*t+i*.52)],i===0?.39:.083,i===0?0:1,i*.033+.08)
      flash([3.38,0,0],1.66,.47)
      break
    case 'rift':
      for(let i=-5;i<=5;i++){
        const x=i*.57
        line([x,-2.18,0],[x-.55,-.15,.49],.117,0,.034*(5+i))
        line([x+.49,.18,-.21],[x,2.21,.1],.083,1,.034*(5-i))
      }
      line([-3.54,0,0],[3.57,0,0],.26,2,.19)
      break
    case 'eclipse':
      for(let i=0;i<9;i++)ellipse(1.9-i*.18,1.9-i*.18,.12*i,.34,2,i*.013,-.27,.05,0,i)
      for(let i=0;i<6;i++)stroke(t=>[1.99*cos(4.29*t-2.12),1.99*sin(4.29*t-2.12),.24*i],i===0?.32:.044,i===0?0:1,i*.039)
      flash([1.98,0,.52],1.48,.46)
      break
    case 'spine':
      for(let i=0;i<17;i++){
        const y=.26*i-2.1,x=sin(1.67*y)*.68
        stroke(t=>[x+.68*(2*t-1),y-.23*sin(PI*t),.65*sin(PI*t)],.128,i%2,i*.017,18)
      }
      stroke(t=>[.68*sin(1.67*(4.2*t-2.1)),4.2*t-2.1,.61],.15,1)
      break
    case 'divide':
      radial(13,(a,i)=>{
        const d=1.29+1.1*random()
        for(let k=0;k<2;k++){
          const pt=(b,l)=>[d*l*cos(b),d*l*sin(b),i%3*.45]
          line(pt(a,.62+k*.3),pt(a+.4,1+k*.3),.181,k%2,.21*random())
        }
        burst([d*cos(a),d*sin(a),.46],18,2,.22,1.74)
      })
      break
    default:return false
    }
    return true
  })
}
export {spiritContacts}
