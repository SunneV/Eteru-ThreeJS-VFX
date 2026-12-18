import {spirit,spiritTechniques,spiritContacts} from '../spirit/index.js'

export function breathCatalog(){
  const palette={
    wave:'Water 02185a 008cd6 bbfff9', ice:'Ice 163a68 55dbfb f7ffff',
    spray:'Water 09113a 00bba4 cbfff6', fog:'Air 182552 8abee8 f1ffef',
    peach:'Nature 521049 f16081 ffe3bb', grove:'Nature 11211f 5ab14d ffef7c',
    sun:'Fire 4a071d ff3706 ffef5f', dawn:'Light 3a0d26 ff8a31 ffffbc',
    storm:'Lightning 2d1456 8659ff c6ffff', volt:'Lightning 45201c ffa721 fffff7',
    ore:'Metal 11223d aab9ce fff6dd', dusk:'Shadow 140934 7632b5 f5bbff',
    sand:'Earth 3d180c c9763a ffd48a', wind:'Air 073234 19d69b ebffcd',
    rose:'Poison 341441 ae49d9 ffbded', ruby:'Blood 4d0828 e31b38 ffc8ac'
  }
  const words={
    crest:'breaker',fin:'fin',river:'current',ripple:'ripple',
    cascade:'cascade',coil:'water coil',oar:'oar',
    talon:'talons',scorch:'scorch',cinder:'firebrands',
    blaze:'ring of fire',mane:'mane',rush:'dash',
    sparkline:'electric edge',strike:'lightning strike',rail:'lightning trail',
    fern:'fern',petal:'petals',leaf:'leaf',cliff:'cliff',
    silk:'silk',drift:'drift',lunar:'crescent',furrow:'furrow'
  }
  const rows=`Rising Breaker|wave 3.65 L 00pool 09river 21crest 35foam 44arc+22 54fin 67spray
Current at My Back|spray 3.04 M 00wisp 14river-17 28rush 42scoop 55ripple 67mist
Waterfall Edge|wave 3.38 L 00rain 12cascade 27reed 38pool 49crest 62foam
Cup of the Spring|spray 3.96 M 00droplet 12ripple 25oar 36lotus 48jet 62mist
Coiled River|wave 3.6 M 00river 14coil 24drain 39hook 51foam 65spray
Azure Fin|ice 2.72 M 00pool 13fin 26line+12 39rush 49slice 66ripple
Steaming Cut|spray 3.02 M 00mist 15oar-23 27wave 37sparkline 48foam 64plume
Twin Harbors|wave 3.44 L 00twin 10oar 20oar+180 33crest 47cross 56ripple 69spray
Wheel of the Deep|wave 4.27 L 00drain 14coil 26halo 37fin 47arc-45 60cascade 71pool
Ocean Floor|spray 4.61 L 00mist 10river 21dome 31press 44quake 56jet 64crest 73foam
Campfire Claw|sun 2.72 M 00glint 15talon 26scorch-12 42cinder 56fan 69plume
Split Torch|sun 3.41 L 00flame 13fork 24mane 37twin 48scorch+25 60spray
Kindling Circle|dawn 3.28 M 00floor 14cinder 28blaze 40lift 50palm 66sun
Flame Gallop|sun 2.96 L 00rush 10mane 26hook 36scorch 52flare 65plume
Hearth Dance|sun 4.31 L 00pool 12flame 26scorch+36 36arc-32 44blaze 56cinder 68mist
Sun Leap|dawn 3.57 L 00scoop 10lift 23rush+32 38sun 51fall 61cinder 72quake
Glowing Trail|sun 3.02 M 00furrow 12rush 27scorch 38line 49flame 62gust
Forge Roar|dawn 3.81 M 00glint 12cinder 28roar 39mane 50fan 62blaze 72spray
Meteor Trace|sun 3.43 L 00sky 12comet 23scorch-43 36quake 48cinder 60spires 71plume
Scarlet Wildfire|ruby 4.57 L 00brush 11scorch 21cross 34blaze 43wings 54mane 65cinder 74mist
Raindrop Dash|volt 2.57 M 00rain 13rush 25sparkline 38dart 49strike 65spray
Cloud Edge|storm 3.62 L 00mist 12rail 24line 36sparkline+25 45fork 59bolt 71roar
Thunder Trident|volt 3.14 M 00tri 14rail 27fork 36strike 51needles 66quake
Lightning in the Sheath|volt 2.34 S 00glint 17line 29sparkline 43rush 59flare 69scar
Tempest Arch|storm 3.47 L 00bolt 13scoop 25sparkline-14 40dome 52rail 64rain
Grass Spark|volt 3.12 M 00fern 12glint 27rail 39furrow 54cinder 64gust
Divided Sky|storm 3.98 L 00sky 12scar 25strike 34cross 45sparkline 57shards 70mist
Return Current|storm 3.28 M 00river 11sparkline 25invert 34rail+180 49hook 62bolt
Silver Lightning Rod|ore 3.65 L 00reed 10lift 24strike 33helix 48bars 60sparkline 70spray
Chain of Sparks|volt 3.74 L 00glint 11rush-18 20rail+26 31zig 43rush+19 51sparkline 62strike 73roar
Moorland Streak|fog 3.19 M 00mist 11drift 26wisp 39silk 51line-15 66gust
Turning Fern|wind 3.61 M 00leaf 11fern 23spiral 33arc 47swarm 58drift 69mist
Wind Wedge|wind 2.74 M 00gust 14rush 24fork 37talon 51fan 65drift
Unseen Step|fog 3.76 M 00floor 10mist 24rush 34veil 44lunar 54wisp 67ripple
Migration Arc|wind 3.92 L 00quill 14swarm 25leaf 37wings 48scoop 61drift 71sky
Cloud Ribbon|fog 4.22 L 00mist 11silk 25braid 38drift 52helix 63dome 72rain
Quiet Circle|wind 4.11 M 00pool 14ripple 26wreath 39leaf 48lasso 60silk 72mist
Swallow Curtain|fog 3.23 M 00veil 14talon 27twin 42wings 51rush+25 67quill
Vertical Squall|wind 3.62 L 00furrow 11jet 21drift+60 36lift 49reed 62gust 72swarm
Silent Eye of the Gale|fog 4.65 L 00drift 12spiral 25eye 38hole 49silk 58invert 69roar
Petals After Rain|peach 3.83 M 00rain 11ripple 23leaf 34petal 49lotus 61gust 73swarm
Bud in a Closed Palm|peach 3.32 S 00palm 15knot 27lotus 37petal 52fan 67glint
Orchid Venom|rose 3.69 M 00thorn 13leaf 26needles 37dart 46petal 58spray 70mist
Fern on Stone|grove 3.85 L 00cliff 12scar 25fern 39lift 50leaf 63scoop 71swarm
Bough Turn|grove 3.14 M 00reed 14fork 23fern 38hook 51arc 65leaf
Late Summer Fragrance|peach 4.13 L 00wisp 13silk 26wreath 37petal 49drift 60sky 69mist
Twilight Sting|rose 2.78 M 00glint 11wings 25rush-29 34needles 44talon 56petal 68veil
Rose Maze|peach 4.4 L 00floor 12thorn 23fern 36spiral 49petal 57cross 70lotus
Green Rain|grove 3.86 M 00leaf 14swarm 25rain 38furrow 50fern 62wreath 73glint
Nectar Trap|rose 4.25 L 00droplet 12petal 24pool 37drain 47thorn 57ribs 69swarm
First Fault|sand 3.32 L 00quake 13furrow 28cliff 42palm 53shards 65plume
Iron Trail|ore 2.75 M 00chain 14rush 27furrow 38line 49sparkline 65scar
Avalanche Edge|ice 3.88 L 00cliff 14flake 27fall 38drift 48shards 59arc 71mist
Broken Looking Glass|ore 3.33 M 00mirror 13talon 29cross 39shards 53lunar 66spray
Dune Wall|sand 4.01 L 00gust 12drift 26cliff 40wave 54scoop 64plume 74mist
Steel Cable Knot|ore 3.67 M 00braid 15knot 24chain 37lasso 49rush 58sparkline 69lock
Precipice Edge|sand 3.47 L 00cliff 13line 24scar 39fall 47furrow 58quake 70shards
Wolf Teeth|ore 3.24 M 00roar 14talon+24 24fork 36hook 52twin 65spray
Snow Shelf|ice 3.63 L 00drift 11furrow 24cliff 34spires 48flake 58shards 68rain
Column of Dust|sand 4.17 L 00floor 12furrow 25plume 36helix 49lift 61drift 72sky
Crescent on Water|dusk 3.96 M 00pool 11lunar 23mirror 37oar 51ripple 62sky 71mist
Sickle Glint|ore 2.49 S 00glint 11hook 24lunar-36 37rush 50line 67spray
Silver Full Moon|ice 4.41 L 00sky 12lunar 24halo 36orb 50cascade 62flake 71mist
Comet Braid|dusk 4.25 L 00quill 12silk 22braid 35comet 48lunar 59shards 70sky
Shadow on the Summit|dusk 4.12 L 00cliff 13veil 25lunar 38fall 50talon 62plume 72mist
New Moon Mirror|dusk 3.59 M 00mirror 14hole 24lunar 39invert 52scar 68glint
Severed Constellation|storm 4.51 L 00sky 13lunar 26cross 37sparkline 49shards 58rail 70spray
Night Under Snow|ice 4.08 L 00mist 12drift 27lunar 41flake 54ripple 67pool
Clock of Clear Skies|dawn 4.56 L 00clock 12lunar 24hour 36silk 48sun 61lift 73sky
Crown Eclipse|dusk 4.9 L 00crown 10halo 25lunar 37veil 47hole 60talon 70roar
Acrobat's Ribbon|peach 3.25 M 00silk 16scoop 27invert 37rush-15 47lasso 63petal
Spinning Whip|ruby 3.47 M 00knot 11silk 24spiral 36hook 51scorch 65scar
Dancing Sleeves|peach 4.45 L 00twin 10silk 23mirror 34wings 45silk+180 58lotus 69petal
Vine Braid|grove 3.96 M 00fern 11braid 23silk 36knot 49leaf 60swarm 71gust
Stream Serpent|spray 3.83 L 00river 13silk 26coil 40dart 51fin 61crest 71foam
Thread of Fire|sun 3.29 M 00glint 13wisp 26silk 37scorch 52cinder 66mist
Wind Beneath the Cloak|wind 3.56 M 00veil 15gust 24silk 39lift 51rush 67drift
Scarlet Knot|ruby 3.84 M 00silk 12lasso 25knot 39palm 50cross 61petal 70spray
Nine Bends|rose 3.49 L 00zig 11silk 26thorn 36chain 48dart 58talon 70swarm
Scarf in a Blizzard|ice 4.38 L 00rain 12silk 26drift 37helix 49flake 62rush 71mist
Rainbow Over the Falls|spray 4.52 L 00cliff 11cascade 23foam 32halo 43lunar 52crest 67spray
Baptism by Lightning|storm 4.19 L 00pool 11ripple 22strike 34jet 47sparkline 57cascade 70mist
Magma River|sun 4.05 L 00furrow 13river 24flame 37crest 47scorch 60cinder 70plume
Water Lily|peach 4.43 L 00pool 10ripple 21leaf 34oar 45lotus 56foam 68petal
Sandstorm|sand 4.65 L 00gust 12furrow 22drift 34helix 46cliff 56talon 67plume
Sunlit Thunder|volt 4.24 L 00sun 12strike 22rail 36mane 48sparkline 59blaze 71roar
Bloom on Ice|ice 4.74 L 00flake 10cliff 23fern 35shards 47petal 57cascade 69mist
Flower in Moonshadow|dusk 4.96 L 00lunar 12veil 24leaf 37lotus 50talon 59petal 71sky
Northern Lights|wind 4.46 L 00sky 11silk 22drift 33wave 44sparkline 57wings 67mist
Forge Awakening|ore 4.51 L 00cliff 12reed 25cinder 37strike 49scorch 59chain 68shards
Great Ocean Arc|wave 5.79 L 00pool 09river 20crest 29coil 38fin 47arc+24 57cascade 68foam 74spray
Day of Burning Skies|sun 5.98 L 00sky 10sun 20mane 31rush 39scorch 49blaze 56wings 68cinder 74plume
Storm Hunter|volt 5.28 L 00rain 10rail 19rush 26strike 35talon 43sparkline 52zig 61bolt 71roar
Flowers on Four Winds|peach 5.72 L 00fern 10leaf 20gust 33silk 42petal 54wings 61drift 70lotus
Ridge of the Earth|sand 5.97 L 00furrow 10quake 21cliff 31spires 41rush 51cross 60shards 71plume
Moon Between Worlds|dusk 6.04 L 00sky 10mirror 19lunar 31drain 41veil 52arc-23 61lunar+170 70spray
White Gorge|ice 5.67 L 00cliff 10cascade 21drift 31flake 42talon 50fall 59shards 70mist
Torn Silk Sky|ruby 5.39 L 00wisp 11silk 20braid 30rush 37sparkline 47scorch 57scar 68petal
Forest Spirit Vortex|grove 5.95 L 00floor 10fern 21leaf 32swarm 41helix 50drift 61wreath 70sky
Breath of First Light|dawn 6.37 L 00glint 09lunar 18lift 28sun 38rush 46mane 56blaze 64sparkline 72wings`
  return spiritTechniques(rows,palette,words,'breath','elemental-swordplay',3801,'Elemental Swordplay')
}

// Broad painted ribbons have companion contours and emit individual droplets.
// The hooks at wave crests are progressively smaller logarithmic curls.
export function breath(group,r){
  const {sin,cos,abs,PI,exp}=Math,tau=2*PI
  return spirit(group,r,(shape,{stroke,line,ellipse,radial,burst,flash,random,jitter})=>{
    const ribbon=(path,w,lag=0,n=59)=>{
      stroke(path,w,0,lag,n)
      for(let j=0;j<3;j++){
        const d=(j-1)*.86*w
        stroke(t=>{
          const [x,y,z]=path(t)
          const b=path(Math.min(t+.01,1)),a=path(Math.max(t-.01,0))
          const dx=b[0]-a[0],dy=b[1]-a[1],k=sin(PI*t)*(d+w*.129*sin(18*t+j))/Math.max(.0001,Math.hypot(dx,dy))
          return [x-dy*k,y+dx*k,z+.07]
        },w*(j===1?.26:.129),j===1?2:1,lag+.012*j,n,.04,j===1?1:.79)
      }
    }
    const curl=(cx,cy,z,R,lag=0)=>{
      stroke(t=>{
        const a=t*7.42,d=R*exp(-2.2*t)
        return [cx-d*cos(a),cy+d*sin(a),z+t*.25]
      },R*.29,0,lag,63)
      if(R>.51&&r.lod<2)stroke(t=>{
        const a=t*7.42,d=R*exp(-2.2*t)*(1.13+.042*cos(17*t))
        return [cx-d*cos(a),cy+d*sin(a),z+.11+t*.25]
      },R*.048,1,lag+.03,64)
      for(let i=0;i<3;i++){
        const x=cx+R*(.33+.18*i),y=cy+.5*R
        stroke(t=>[x+R*(t*.52+.058*i),y+R*(.49*sin(t*PI)+.26*i*t),z+.34],R*.069,1,lag+.118,17)
      }
      burst([cx,cy+.6*R,z],16,4,lag+.32,1.3*R)
    }
    switch(shape){
    case 'crest':
      ribbon(t=>[-3.63+t*5.96-.7*t**5,-1.62+3.14*t*t+.48*sin(t*6),.42*sin(t*5)],.69)
      for(let i=0;i<5;i++)curl(1.46+i*.31,.33-.29*i,.24*i,1.51-.21*i,.06+.029*i)
      for(let i=0;i<4;i++)curl(-2.58+.76*i,-1.62+.23*i,.36,.33+.087*i,i*.037)
      break
    case 'fin':
      ribbon(t=>[6.57*t-3.32,2.38*sin(t*PI)-1.12-.72*t,.92*sin(t*tau)],.49)
      for(let i=0;i<8;i++){
        const x=i*.49-2.02
        stroke(t=>[x+.93*t,t*(1.93+.63*cos(i*.7))-1.22,.13*i+.41*sin(4*t)],.133,i%2,i*.027)
      }
      break
    case 'river':
      for(let i=0;i<3;i++)ribbon(t=>[t*7.76-3.88,.84*sin(t*7.17+i*.43)+.49*i-.59,.68*cos(t*7.+i*.54)+i*.45],.39,i*.031)
      curl(1.24,-1.19,.86,.61,.18)
      break
    case 'ripple':
      for(let i=1;i<=5;i++){
        const d=.65*i
        stroke(t=>[cos(t*tau)*d,-1.94+.083*sin(17*t+i)+.1*i,d*.83*sin(t*tau)],.128,i%2,i*.053,71)
      }
      burst([0,-1.82,.15],71,4,.09,1.9)
      break
    case 'cascade':
      for(let i=-5;i<=5;i++){
        const x=i*.39
        stroke(t=>[x+.18*sin(6*t+i),2.79-t*(4.42+.42*cos(i)),.87*sin(PI*t)+.21*i],i%3===0?.34:.145,i%2===0?0:1,abs(i)*.026,35)
        if(i%2===0)curl(x,-1.66,.47,.45+random()*.23,.21)
      }
      break
    case 'coil':
      ribbon(t=>{
        const a=t*tau*1.76,d=2.76-2.39*t
        return [d*cos(a),d*.84*sin(a),.78*sin(5*t)]
      },.53,0,103)
      for(let i=0;i<6;i++)curl(2.4*cos(i),1.85*sin(i),.3,.51,.04*i)
      break
    case 'oar':
      ribbon(t=>[6.82*t-3.41,1.62-3.06*sin(PI*t),1.13*cos(t*PI)],.63)
      for(const s of [-1,1])for(let i=0;i<6;i++){
        const x=s*(2.08+i*.18)
        line([s*1.48,-1.42,.19],[x,1.13+.14*i,.62],.107,i%2,.068+.022*i,.33)
      }
      burst([.47,-1.22,.64],110,4,.29,2.2)
      break
    case 'talon':
      for(let i=-1;i<=1;i++)ribbon(t=>[-2.65+4.41*t+.72*i,2.21-4.42*t+.73*sin(t*PI),sin(PI*t)+.3*i],.29,.063*(i+1),32)
      burst([1.51,-1.61,.71],56,0,.49)
      break
    case 'scorch':
      ribbon(t=>[-3.79+7.61*t,1.47*sin(t*4.82-.83),.54*sin(t*8)],.56)
      for(let i=0;i<16;i++){
        const f=(i+.45)/16,x=-3.79+7.61*f,y=1.47*sin(f*4.82-.83),d=.43+random()*.91
        stroke(t=>[x-.56*t+.23*sin(6*t),y+t*d+.14*sin(4*t),.54*sin(f*8)+t*.29],.092+random()*.165,i%2,.39*f,19,.35)
      }
      break
    case 'cinder':
      for(let i=0;i<12;i++){
        const x=jitter()*3.,h=1.56+2.63*random(),z=.94*jitter()
        stroke(t=>[x*(.58+.42*t)+.26*sin(12*t+i),-2.23+h*t,z+.69*sin(PI*t)],.157,i%2,.25*random(),24,.48)
        burst([x,h*.61-2.18,z],12,0,.22+.22*random(),1.42)
      }
      break
    case 'blaze':
      ribbon(t=>[2.26*cos(t*tau),1.91*sin(t*tau),.61*sin(t*tau)],.55,0,79)
      radial(24,(a,i)=>{
        const h=.38+.82*random()
        stroke(t=>[(2.24+h*t)*cos(a-.41*t+.12*sin(7*t)),(1.87+h*t)*sin(a-.41*t)+.18*t,.61*sin(a)+t*.16],.15,i%2,.014*i,24,.25)
      })
      break
    case 'mane':
      for(let i=-8;i<=8;i++){
        const d=i*.27,k=.37+.46*random()
        stroke(t=>[3.27-6.64*t,-.19+d*t+.52*sin(5*t+i*.08)+k*t*sin(12*t+i*.33),.17*i+.47*sin(4*t)],i%4===0?.29:.141,i%3===0?1:0,abs(i)*.018,51,.24)
      }
      flash([2.84,.12,.19],1.45,.17)
      break
    case 'rush':
      for(let i=0;i<13;i++){
        const h=jitter()*1.36
        line([-3.8,h,.42*jitter()],[3.57,h*.19,.73*jitter()],i===0?.38:.056,i%3,.12*random(),-.53)
      }
      burst([-3.31,-.42,0],39,2,.07,1.73);flash([3.11,-.11,0],1.48,.46)
      break
    case 'sparkline':case 'strike':case 'rail':{
      const dash=shape==='rail',up=shape==='strike'
      const path=t=>up?[1.1*sin(6*t),2.97-5.22*t,.72*sin(t*4)]:
        dash?[7.52*t-3.76,1.21*abs(((4*t)%2)-1)-.79,.74*cos(4*t)]:[7.06*t-3.53,1.57*sin(PI*t)-.86,.74*cos(t*tau)]
      ribbon(path,.35)
      for(let i=0;i<5;i++){
        let w=0
        stroke(t=>{
          const [x,y,z]=path(t),v=(w=.71*w+jitter()*.25)+(i-2)*.24
          return [x+(up?v:.05),y+(up?.07:v),z+.34]
        },i%2?.078:.041,1,i*.027,61,0,1.31)
      }
      for(let i=0;i<14;i++){
        const f=(i+.5)/14,[x,y,z]=path(f),d=(i%2?1:-1)*random()*1.21
        stroke(t=>[x+(up?d:-.54)*t+jitter()*.058,y+(up?.53:d)*t+jitter()*.092,z+.27],.043,1,.33*f,13)
      }
      if(up){flash(path(1),2.06,.46);burst(path(1),82,2,.47,1.9)}
      break}
    case 'fern':
      for(const s of [-1,1]){
        const v=t=>[s*2.83*t,3.98*t-2.03+.48*sin(PI*t),.53*sin(PI*t)]
        stroke(v,.148,0)
        for(let i=0;i<13;i++){
          const [x,y,z]=v(i*.071),k=i%2?1:-1,d=.37+.42*sin(i*.26)
          stroke(t=>[x+s*k*d*t,y+.83*t+.13*sin(PI*t),z+.31*t],.116,i%2,i*.023,15)
        }
      }
      break
    case 'petal':
      radial(11,(a,i)=>{
        const d=1.59+.87*random()
        stroke(t=>{
          const h=sin(PI*t)*d,k=.41*sin(2*PI*t)
          return [h*cos(a)-k*sin(a),h*sin(a)+k*cos(a),sin(PI*t)*cos(a*3)]
        },.19,i%2,i*.022,27)
        burst([d*.57*cos(a),d*.57*sin(a),.33],16,4,.18+i*.016,2.18)
      })
      break
    case 'leaf':
      for(const s of [-1,1])ribbon(t=>[6.18*t-3.09,(2*t-1)+s*1.26*sin(PI*t),s*.54*sin(2*PI*t)],.21)
      line([-3.19,-1.02,0],[3.22,1.05,0],.093,1,.1)
      for(let i=0;i<11;i++){
        const x=i*.44-2.44
        line([x,x*.34,0],[x+.48,x*.34+(i%2?1:-1)*sin(i*.28)*1.23,.16],.061,1,.024*i)
      }
      break
    case 'cliff':
      for(let i=-6;i<=6;i++){
        const x=.49*i,y=2.49-.24*abs(i)-random()*.79,z=jitter()*.67
        line([x-.38,-2.36,z],[x,y,z],.314,2,.026*abs(i))
        line([x-.53,-2.33,z+.24],[x-.16,y,z+.24],.104,1,.026*abs(i))
        line([x-.16,y,z],[x+.31,y-.16,z-.35],.167,0,.14+.019*abs(i))
        if(i%2===0)burst([x,-1.91,z],13,2,.14)
      }
      break
    case 'silk':
      for(let i=0;i<2;i++)ribbon(t=>[7.22*t-3.61,1.31*sin(9*t+i*1.36),1.2*cos(9*t+i*1.36)],.41,.08*i,72)
      break
    case 'drift':
      for(let i=0;i<17;i++){
        const h=.25*i-1.94
        stroke(t=>[3.7-7.4*t,h+.63*sin(7*t+h*.46)+.34*t,.56*sin(6*t+h)],i%5===0?.26:.058,i%2,i*.013,36,.57)
        if(i%3===0)burst([jitter()*2.2,h,0],17,4,.13,1.51)
      }
      break
    case 'lunar':
      ribbon(t=>[2.2*cos(4.32*t-2.22)-.58,2.18*sin(4.32*t-2.22),.68*sin(PI*t)],.68,0,66)
      for(let i=0;i<6;i++){
        const x=-2.12+.35*i,y=1.27*sin(5*i)
        stroke(t=>[x+cos(4.67*t-2.33)*.46,y+.47*sin(4.67*t-2.33),.28*i],.113,i%2,.044*i,29)
      }
      break
    case 'furrow':
      for(let i=-3;i<=3;i++){
        const x=.38*i
        stroke(t=>[x*(.44+1.81*t)+jitter()*.086,-2.26+.066*sin(t*4),5.41*t-2.62],.184,i%2===0?0:1,abs(i)*.041,31)
        burst([x,-2.19,1.11],17,2,.34,1.55)
      }
      break
    default:return false
    }
    return true
  })
}
export {spiritContacts}
