// The spells of the two duels, each on its own. Metres and seconds; the shot
// runs along x. A spell lists its layers: a block, the seconds it lives, where
// it stands and its settings. `seed` says what the seed decides (see decide),
// and build() has to use every one of these decisions.
const FIRE=['#4a0d04','#ff7a1c','#ffe2a0'],GOLD=['#3c1c06','#ffb02e','#fff2c4'],ICE=['#0b2a5e','#4fd0ff','#f0fdff']
const VIOLET=['#1d0650','#9a4dff','#efdcff'],STORM=['#0a0f5e','#3d62ff','#cfdcff'],JADE=['#04241c','#18d68c','#d2ffe9'],EARTH=['#241a12','#c8935a','#ffe9c8']
const DEG=Math.PI/180
const minus=(a,b)=>a.map((x,i)=>x-b[i]),along=(a,d,k)=>a.map((x,i)=>x+d[i]*k)
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)}
const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)

// How a volley bends out: low and wide, wound like a rope, or high like rain.
const flights=[{swing:1.6,winding:.08,lift:.4},{swing:1.0,winding:.95,lift:.5},{swing:.9,winding:.05,lift:4.2}]
// What a hit leaves: the burst, then the cracks that cool down.
const hit=(at,place,matter,radius,power,normal,floor=true)=>[
  {block:'blk-impact-burst',at:[at,at+2.6],place,params:{matter,radius,power,normalX:normal[0],normalY:normal[1],normalZ:normal[2]}},
  ...(floor?[{block:'blk-impact-mark',at:[at+.02,at+4.5],place:[place[0],0,place[2]],params:{matter,radius:radius*.8}}]:[])]
const circle=(at,place,facing,params,palette?)=>({block:'blk-spell-circle',at,place,facing,palette,params:{tiltX:90,tiltY:-90,...params}})

const list=[
  {short:'Dawnlance',shot:true,element:'Light',scale:'epic',colors:GOLD,duration:4.9,hits:[[1.98,1]],
    name:'A small sun is wound up inside three circles, drains into a lance of gold and splits the ground where it lands.',
    keywords:'beam lance sun circle ray archmage',seed:{layout:3,count:[2,4],direction:true,size:true,pattern:true},
    camera:[[0,[-9.4,2.3,4.6],[-4.6,1.8,0],40],[.3,[-8.4,2.0,5.4],[-3.4,1.8,0],44],[.43,[1.4,2.9,10.5],[1.6,1.7,0],50],[1,[3.4,3.6,10.8],[3.6,1.4,0],46]],
    build(v){
      const from=[-6.2*v.turn,[1.7,3.5,.9][v.layout],0],to=[6.2*v.turn,[1.4,.5,2.6][v.layout],0],d=unit(minus(to,from))
      return [
        circle([0,2.7],along(from,d,.5),d,{radius:1.45*v.size,stackCount:v.count,stackSpacing:.40,glyphDensity:10+v.pattern,spinSpeed:1.2*v.turn,writeTime:.75}),
        {block:'blk-sun-orb',at:[.3,2.5],place:along(from,d,.7),params:{radius:.50*v.size,growTime:1.1,storm:1.9,feed:.65}},
        {block:'blk-force-beam',at:[1.6,3.1],from:along(from,d,.9),to,params:{radius:.24*v.size,matter:'fire'}},
        ...hit(1.98,to,'fire',5*v.size,1.25,[-d[0],.35,0])]
    }},
  {short:'Mirror Lance',shot:true,element:'Lightning',scale:'epic',colors:VIOLET,duration:4.2,hits:[[1.42,.9]],
    name:'A violet lance strikes a tilted pane of glass and leaves it by the law of reflection.',
    keywords:'beam reflect mirror ricochet glass ray archmage',seed:{layout:3,direction:true,path:true,size:true},
    camera:[[0,[-10.4,2.2,5.8],[-6.4,1.7,0],42],[.24,[-7.4,2.5,8.8],[-3.2,2,0],48],[.4,[1.2,3,10.6],[1.6,3.4,0],52],[1,[2.2,3.4,11.6],[1.4,4,0],50]],
    build(v){
      const from=[-8.4*v.turn,1.6,0],pane=[4.0*v.turn,1.9,0],pitch=22+16*v.path,yaw=(-90+[0,24,-24][v.layout])*v.turn,y=yaw*DEG,p=pitch*DEG
      const n=[Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)],d=unit(minus(pane,from)),k=2*d.reduce((s,x,i)=>s+x*n[i],0),out=d.map((x,i)=>x-k*n[i])
      return [
        circle([0,2.4],along(from,d,.4),d,{radius:1.1*v.size,stackCount:2,stackSpacing:.3,glyphDensity:12,spinSpeed:1.4*v.turn,writeTime:.55}),
        {block:'blk-ward-glass',at:[.35,3.6],place:pane,params:{shape:'single',yaw,pitch,radius:1.35*v.size,stress:.8,count:1,spread:0,impactAt:.33,lastImpactAt:.33}},
        {block:'blk-force-beam',at:[1.1,2.7],from:along(from,d,.5),to:pane,params:{radius:.17*v.size,matter:'volt'}},
        {block:'blk-force-beam',at:[1.36,2.7],from:pane,to:along(pane,out,14),params:{radius:.14*v.size,matter:'volt',splash:false}},
        ...hit(1.42,pane,'volt',2.8*v.size,.8,n,false)]
    }},
  {short:'Cathedral Ward',shot:true,element:'Light',scale:'epic',colors:GOLD,duration:4.8,hits:[[1.5,.5],[2.62,1]],
    name:'Thirteen panes of golden glass take a volley shot by shot, crack further with each hit and burst into splinters.',
    keywords:'shield ward barrier glass shatter ice volley block archmage',seed:{layout:3,count:[7,12],direction:true,size:true},
    camera:[[0,[-9.8,2.4,5.4],[-5.6,1.8,0],44],[.13,[-8.2,2.4,6.4],[-3.6,1.8,0],48],[.30,[-1.2,2.4,9.3],[2.88,1.8,0],47],[.52,[1.1,2.23,7.84],[4.12,1.85,0],45],[1,[2.6,2.2,7.4],[4.4,1.3,0],44]],
    build(v){
      const from=[-7.6*v.turn,1.8,0],wall=[4.6*v.turn,1.8,0],grid={count:v.count,spread:.95*v.size}
      return [
        circle([0,2.6],from,[v.turn,0,0],{radius:1.2,stackCount:1,glyphDensity:14,writeTime:.4},ICE),
        {block:'blk-ward-glass',at:[.1,4.8],place:wall,params:{shape:'wall',yaw:-90*v.turn,radius:1.5*v.size,stress:.7,breach:true,breachAt:.538,...grid,impactAt:.298,lastImpactAt:.536}},
        {block:'blk-comet-volley',at:[.3,3.3],from,to:wall,palette:ICE,params:{...grid,yaw:-90*v.turn,impactAt:.4,lastImpactAt:.773,radius:.10,flight:.8,trailLength:.36,...flights[v.layout],matter:'frost',power:.8}},
        ...hit(2.62,wall,'light',3.6*v.size,.9,[-v.turn,.2,0],false)]
    }},
  {short:'Moonfrost Volley',shot:true,element:'Ice',scale:'epic',colors:ICE,duration:4.4,hits:[[1.35,.5],[2.4,.8]],
    name:'Needles of moonlit frost leave the circle one after another and nail a ring of ice into the ground.',
    keywords:'ice frost needle spear projectile volley moon archmage',seed:{layout:3,count:[8,12],direction:true,size:true,order:true},
    camera:[[0,[-9.6,2.4,4.8],[-4,2.1,0],42],[.24,[-7.4,2.6,6.6],[-1.6,2,0],46],[.5,[2,2.7,9.2],[3.2,1.5,0],48],[1,[3.4,3.1,9.6],[4.8,.9,0],44]],
    build(v){
      const from=[-7*v.turn,2.3,0],to=[6*v.turn,.35,0]
      return [
        circle([0,2.6],from,[v.turn,0,0],{radius:1.5*v.size,stackCount:2,stackSpacing:.34,glyphDensity:16,spinSpeed:1.3*v.turn,writeTime:.6}),
        {block:'blk-comet-volley',at:[.4,3.2],from,to,params:{count:v.count,spread:2.3*v.size,yaw:0,pitch:90,impactAt:.34,lastImpactAt:.60+.18*v.order,radius:.13*v.size,flight:.72,trailLength:.36,...flights[v.layout],matter:'frost',power:2.1}},
        ...hit(2.42,to,'frost',5*v.size,1.3,[-.2*v.turn,1,0],false),
        {block:'blk-impact-mark',at:[1.4,4.4],place:[to[0],0,0],params:{matter:'frost',radius:3.6*v.size}}]
    }},
  {short:'Crimson Comets',shot:true,element:'Fire',scale:'epic',colors:FIRE,duration:4.8,hits:[[1.7,.7],[2.7,1]],
    name:'Heavy comets swing far out, turn in late and tear the ground open one by one.',
    keywords:'fire comet meteor projectile arc volley explosion archmage',seed:{layout:3,count:[4,7],direction:true,size:true,order:true},
    camera:[[0,[-9.6,2.6,5.6],[-4,2.4,0],44],[.26,[-7.4,2.6,8],[-1.4,2.6,0],50],[.52,[1.8,2.9,11],[3,1.9,0],50],[1,[3.2,3.5,11.4],[4.8,1.2,0],46]],
    build(v){
      const from=[-7*v.turn,2,0],to=[6.2*v.turn,.35,0]
      return [
        {block:'blk-sun-orb',at:[0,2.5],place:from,params:{radius:.62*v.size,growTime:.9,storm:2.1,feed:.7}},
        {block:'blk-comet-volley',at:[.5,3.5],from,to,params:{count:v.count,spread:2.9,yaw:0,pitch:90,impactAt:.40,lastImpactAt:.60+.18*v.order,radius:.21*v.size,flight:1.0,trailLength:.46,...flights[v.layout],swing:[3.4,2.2,2.0][v.layout],late:.55,matter:'fire',power:1.9}},
        ...hit(2.72,to,'fire',5.2*v.size,1.1,[-.2*v.turn,1,0])]
    }},
  {short:'Homing Stars',shot:true,element:'Light',scale:'epic',colors:GOLD,duration:4.2,hits:[[1.5,.4],[2.55,.9]],
    name:'Stars of gold break out of the palm to all sides, wind round each other and close in on a single heart.',
    keywords:'homing star light missile ribbon seeking projectile archmage',seed:{layout:3,count:[8,12],direction:true,path:true,size:true},
    camera:[[0,[-9.4,2.2,5],[-5.6,1.8,0],42],[.24,[-6.4,2.8,8.2],[-1,2.4,0],50],[.55,[1.8,2.6,9.6],[3,2,0],48],[1,[3.6,2.4,8.8],[4.8,1.8,0],44]],
    build(v){
      const from=[-6.8*v.turn,1.7,0],to=[5.8*v.turn,1.7,0]
      return [
        {block:'blk-sun-orb',at:[0,1.9],place:from,params:{radius:.34,growTime:.55,storm:2.4,feed:.7}},
        {block:'blk-comet-volley',at:[.35,3.1],from,to,params:{count:v.count,spread:.4,yaw:-90*v.turn,impactAt:.42,lastImpactAt:.80,radius:.12*v.size,flight:1.05,trailLength:.5,...[{swing:4.2,winding:.5,lift:.8},{swing:2.6,winding:1.6,lift:.4},{swing:3.2,winding:.25,lift:3.4}][v.layout],late:.7+.5*v.path,matter:'light',power:1.2}},
        ...hit(2.56,to,'light',4*v.size,1,[-v.turn*.4,.5,0],false)]
    }},
  {short:'Emerald Crescent',shot:true,element:'Air',scale:'epic',colors:JADE,duration:3.6,hits:[[1.5,.8]],
    name:'Blades of pressed air roll forward on their edge, drag a slipstream of threads and open a gate of wind where they strike.',
    keywords:'wind air slash blade crescent cut wave archmage',seed:{layout:3,count:[2,4],direction:true,size:true},
    camera:[[0,[-8.8,2,4.6],[-4.6,1.7,0],42],[.24,[-5.4,2.2,7],[-1,1.7,0],48],[.5,[2,2.4,8.6],[3.2,1.7,0],48],[1,[3.4,2.7,9],[4.6,1.5,0],44]],
    build(v){
      const from=[-6.6*v.turn,1.7,0],to=[6*v.turn,1.7,0]
      return [
        ...Array.from({length:v.count},(_,i)=>({block:'blk-wind-crescent',at:[.15+i*.26,1.55+i*.26],from,to:[to[0],to[1]+[0,(i%2?.5:-.3),.35*i][v.layout],[0,(i%2?.7:-.7),0][v.layout]],
          params:{radius:(1.35+.16*i)*v.size,thickness:.36,tilt:[18,i%2?62:-62,-70+i*46][v.layout],roll:70*v.turn,trail:4.2,launchAt:.22}})),
        ...hit(1.4+(v.count-1)*.26,to,'wind',5.4*v.size,1.9,[-v.turn,.3,0])]
    }},
  {short:'Five-Ring Cannon',shot:true,element:'Lightning',scale:'epic',colors:STORM,duration:5.4,hits:[[2.62,1]],
    name:'Rings line up into a barrel, a storm boils in its breech and one shot of lightning empties it down the whole field.',
    keywords:'cannon lightning beam rings barrel charge ultimate archmage',seed:{layout:3,count:[4,6],direction:true,size:true,pattern:true},
    camera:[[0,[-11.6,2.6,5.6],[-6,2.4,0],46],[.36,[-10.4,2.1,6.4],[-4.4,2.4,0],50],[.5,[1.2,3.4,13],[1.2,2.4,0],54],[1,[3.4,4.4,13.6],[3.8,2,0],50]],
    build(v){
      const from=[-7.6*v.turn,2.5,0],to=[7*v.turn,1.3,0],d=unit(minus(to,from))
      return [
        circle([0,4.0],along(from,d,1.6),d,{radius:2.3*v.size,stackCount:v.count,stackSpacing:.66,glyphDensity:10+v.pattern,spinSpeed:[1.4,-1.4,2.6][v.layout]*v.turn,writeTime:1.1}),
        circle([.4,3.8],along(from,d,4.0),d,{radius:[1.2,1.9,.9][v.layout]*v.size,stackCount:1,glyphDensity:12,spinSpeed:-2*v.turn,writeTime:.6},JADE),
        {block:'blk-sun-orb',at:[.5,3.6],place:from,params:{radius:.95*v.size,growTime:1.6,storm:2.7,feed:.7}},
        {block:'blk-force-beam',at:[2.2,4.1],from:along(from,d,.6),to,params:{radius:.46*v.size,matter:'volt'}},
        ...hit(2.64,to,'volt',6.4*v.size,1.5,[-d[0],.4,0])]
    }},
  {short:'Dawn Nova',element:'Fire',scale:'epic',colors:FIRE,duration:5.8,hits:[[2.5,1]],
    name:'A sun boils above its seal, draws in for one breath and bursts into a ball of torn fire that rolls over the ground.',
    keywords:'nova explosion sun fire blast burst ultimate archmage',seed:{layout:3,count:[2,4],size:true,pattern:true,direction:true},
    camera:[[0,[2.6,1.6,8.6],[0,2.5,0],42],[.38,[1.4,1.5,7.4],[0,2.9,0],40],[.47,[.8,2.4,13.6],[0,3,0],54],[1,[-1.8,3.6,15],[0,3.2,0],50]],
    build(v){
      const high=[3.1,3.9,2.4][v.layout],core=[0,high,0]
      return [
        {block:'blk-spell-circle',at:[0,2.7],place:[0,.06,0],params:{radius:3.1*v.size,stackCount:v.count,stackSpacing:[.4,1.1,.2][v.layout],glyphDensity:10+v.pattern,spinSpeed:1.1*v.turn,writeTime:1}},
        {block:'blk-sun-orb',at:[.3,2.42],place:core,params:{radius:1.25*v.size,growTime:1.5,storm:1.8}},
        {block:'blk-nova-burst',at:[2.1,5.8],place:core,params:{radius:4.6*v.size,drawIn:.35,height:high}},
        {block:'blk-impact-mark',at:[2.5,5.8],place:[0,0,0],params:{matter:'fire',radius:4.4*v.size}}]
    }},
  {short:'Twilight Nova',element:'Shadow',scale:'epic',colors:FIRE,duration:6.2,hits:[[2.72,1]],
    name:'Two suns, one of fire and one of dusk, spiral into each other. What bursts out of them carries both.',
    keywords:'nova twin sun fusion violet fire explosion spiral ultimate archmage',seed:{layout:3,direction:true,size:true,path:true},
    camera:[[0,[3,2.2,11.4],[0,3,0],46],[.4,[1.2,1.9,9.4],[0,3.2,0],42],[.48,[0,3,17],[0,3.6,0],56],[1,[-2.4,4.2,18],[0,3.8,0],52]],
    build(v){
      const high=3.4,join=2.35,turns=1.1+.9*v.path,wide=5.2*v.size
      // Both run down one spiral, half a turn apart.
      const way=side=>t=>{
        const q=Math.min(1,Math.max(0,t/join)),r=wide*(1-q*q),a=v.turn*(turns*6.2832*q*q+side*Math.PI),tilt=[.18,.95,-.5][v.layout]
        return [Math.cos(a)*r,high+Math.sin(a)*r*tilt*.45,Math.sin(a)*r*(1-.35*Math.abs(tilt))]
      }
      return [
        ...[[0,FIRE,'fire'],[1,VIOLET,'frost']].flatMap(([side,palette,matter])=>[
          {block:'blk-sun-orb',at:[0,join+.2],place:way(side),palette,params:{radius:.72*v.size,growTime:.8,storm:2.1}},
          {block:'blk-flight-wake',at:[.1,join+.35],from:way(side),palette,params:{width:.42,trailSpan:.7,sparkCount:90,matter}}]),
        {block:'blk-nova-burst',at:[join,6.2],place:[0,high,0],params:{radius:5.6*v.size,drawIn:.36,cold:'#a46cff',height:high}},
        {block:'blk-impact-mark',at:[2.75,6.2],place:[0,0,0],params:{matter:'fire',radius:5*v.size}}]
    }},
  {short:'Clash of Dawn and Storm',shot:true,element:'Arcane',scale:'epic',colors:FIRE,duration:7,hits:[[.9,.8],[3.62,1]],
    name:'Two beams meet, wrestle for every metre and feed one core until it gives way and throws both forces back.',
    keywords:'beam struggle clash duel fire storm collision ultimate archmage',seed:{layout:3,path:true,size:true,direction:true},
    camera:[[0,[-9,2.6,6.4],[-3,2.6,0],48],[.13,[-1.4,2.4,11.4],[0,2.6,0],50],[.48,[.8,2.1,9.6],[0,2.7,0],46],[.55,[0,3.4,17],[0,3.2,0],56],[1,[-1.6,4.2,18],[0,3.2,0],52]],
    build(v){
      const high=2.8,from=[-8.2*v.turn,[high,high+1.8,high-1][v.layout],0],to=[8.2*v.turn,[high,high-1,high+1.8][v.layout],0],mid=lerp(from,to,.5)
      return [
        {block:'blk-force-clash',at:[.3,3.64],from,to,params:{leftColor:'#ff8a18',rightColor:'#28a8ff',clashRatio:.5,struggle:.06+.10*v.path,meetAt:.17,beamRadius:.55*v.size,sphereRadius:1.4*v.size,height:mid[1]}},
        {block:'blk-nova-burst',at:[3.3,7],place:mid,params:{radius:4.8*v.size,drawIn:.32,cold:'#4aa8ff',height:mid[1]}},
        {block:'blk-impact-mark',at:[3.66,7],place:[mid[0],0,0],params:{matter:'volt',radius:4.6*v.size}}]
    }},
  {short:'Twin Gale',element:'Air',scale:'epic',colors:['#0c2150','#3888ff','#dcecff'],duration:3.6,hits:[[2.9,.7]],
    name:'Two funnels of storm turn against each other and grind everything between them to splinters.',
    keywords:'wind vortex tornado twin funnel storm shield archmage',seed:{layout:3,direction:true,size:true,path:true},
    camera:[[0,[4.4,2,9.6],[0,1.9,0],46],[.5,[1,2.2,9],[0,1.9,0],46],[1,[-3.6,2.6,10.4],[0,1.9,0],48]],
    build(v){
      const high=2.1
      return [
        {block:'blk-twin-gale',at:[0,3.1],place:[0,0,0],params:{radius:2.0*v.size,depth:4.4+1.6*v.path,gap:[.3,1.1,.1][v.layout],spin:1.4*v.turn,yaw:90+[0,18,-18][v.layout],height:high}},
        ...hit(2.86,[0,high,0],'wind',5*v.size,1,[0,1,0])]
    }},
  {short:'Palm Horizon',element:'Void',scale:'epic',colors:['#1a2f8a','#6ea6ff','#f2f7ff'],duration:5,hits:[[4.55,1]],
    name:'A hole opens in the air. Light bends round it, burning matter circles in its disc, until it shuts with a flash.',
    keywords:'black hole singularity gravity disc lens void archmage',seed:{layout:3,direction:true,size:true,count:[2,4]},
    camera:[[0,[3.4,2.2,9.6],[0,2.6,0],42],[.5,[.6,2.8,7.6],[0,2.6,0],40],[1,[-3.2,2.4,9.4],[0,2.6,0],44]],
    build(v){
      return [
        {block:'blk-spell-circle',at:[0,4.6],place:[0,.06,0],params:{radius:2.9*v.size,stackCount:v.count,stackSpacing:.16,glyphDensity:18,spinSpeed:-.8*v.turn,writeTime:.8,intensity:.7}},
        {block:'blk-event-horizon',at:[.3,4.9],place:[0,2.7,0],params:{radius:1.15*v.size,tilt:[14,34,8][v.layout],roll:-20*v.turn}}]
    }},
  {short:'Flight of the Archmages',element:'Air',scale:'epic',colors:FIRE,duration:5,hits:[],
    name:'Two casters chase each other through the air. Only their wakes show: torn fire and green silk that wind round one path.',
    keywords:'trail flight wake ribbon dash chase aerial archmage',seed:{layout:3,count:[2,3],direction:true,path:true,size:true},
    camera:[[0,[4.6,2.4,11.6],[0,3,0],50],[.5,[0,2.8,11.2],[0,3.1,0],50],[1,[-4.6,3.2,11.8],[0,3.1,0],50]],
    build(v){
      // One closed way for all, each of them a step behind the last.
      const [m,n]=[[1,2],[2,3],[1,3]][v.layout]
      const way=i=>t=>{const a=v.turn*(t*1.75-i*(.62+.3*v.path))+.6;return [Math.sin(a*m)*6.2,3.1+Math.sin(a*n+i*.7)*1.7,Math.cos(a*m)*2.6+Math.sin(a*n)*.9]}
      return Array.from({length:v.count},(_,i)=>[
        {block:'blk-flight-wake',at:[0,5],from:way(i),palette:[FIRE,JADE,VIOLET][i],params:{width:.74*v.size,trailSpan:1.5,sparkCount:190-30*i,matter:['fire','wind','frost'][i],intensity:1.25}},
        {block:'blk-sun-orb',at:[0,5],place:way(i),palette:[FIRE,JADE,VIOLET][i],params:{radius:.17*v.size,growTime:.5,storm:2.6}}]).flat()
    }},
  {short:'Seal of the Archmage',element:'Arcane',scale:'epic',colors:['#04302a','#18d69a','#c8ffe8'],duration:5,hits:[[3.9,.8]],
    name:'A pen of light writes circle above circle, every sign catches fire in turn, then the whole tower breaks loose.',
    keywords:'sigil circle rune seal summon incantation archmage',seed:{layout:3,count:[3,5],direction:true,size:true,pattern:true},
    camera:[[0,[2.4,4.6,7],[0,.6,0],44],[.4,[1.4,3.4,8.6],[0,1.4,0],44],[1,[-2.2,2.6,10.6],[0,1.9,0],46]],
    build(v){
      const slope=[0,1,-1][v.layout]
      return [
        ...Array.from({length:v.count},(_,i)=>({block:'blk-spell-circle',at:[i*.42,4.5],place:[0,.06+i*.85,0],params:{radius:(2.7+slope*(i-(v.count-1)/2)*.5)*v.size,stackCount:1,glyphDensity:8+v.pattern+i*2,spinSpeed:(i%2?-1:1)*v.turn*(.8+.25*i),writeTime:.8}})),
        ...hit(3.86,[0,.3,0],'light',4.6*v.size,.9,[0,1,0])]
    }},
  {short:'Sky-Opening Blast',element:'Light',scale:'epic',colors:['#2a1024','#ff5f14','#ffcf86'],duration:6.5,hits:[[1.6,1]],
    name:'A dome of boiling fire rises off the ground, its shock wave reaches the clouds and tears a window into the sky.',
    keywords:'nuclear explosion dome shockwave cloud sky blast ultimate archmage',seed:{size:true,rhythm:true,path:true},
    camera:[[0,[0,1.6,20],[0,4,0],50],[.35,[.8,1.5,19],[0,4.4,0],54],[1,[2.4,1.7,18],[0,5.6,0],58]],
    build(v){
      return [{block:'blk-cloud-parting-blast',at:[0,6.5],place:[0,0,0],scale:.34,params:{domeRadius:16*v.size,cloudRadius:54,partRadius:26+10*v.path,peakAt:.34+.10*v.rhythm,whiteoutPeak:.16,intensity:.78}}]
    }},
  {short:'First Flower',element:'Nature',scale:'small',colors:['#2b1650','#8c6cf0','#fff2ff'],duration:6,hits:[],
    name:'After the fire: a violet flower in the ash. A white butterfly glides down, lands and shakes the pollen out of it.',
    keywords:'flower butterfly ash hope calm nature epilogue pollen archmage',seed:{size:true,path:true,direction:true},
    camera:[[0,[2.5,2.1,4.7],[0,1,0],34],[.6,[1.5,1.7,3.8],[0,1,0],30],[1,[.8,1.5,3.4],[0,1,0],28]],
    build(v){
      return [{block:'blk-butterfly-flower',at:[0,6],place:[0,0,0],scale:2.7,params:{flowerScale:1.0*v.size,butterflyScale:.9*v.size,approachHeight:.9+1.2*v.path,approachSpread:1.4+1.4*v.path},yaw:v.turn<0?Math.PI:0}]
    }},
  {short:'Weight of Fire',element:'Fire',scale:'epic',colors:FIRE,duration:5,hits:[[1.16,1]],
    name:'One comet falls out of the sky. The ground gives way under it, throws its matter up and keeps glowing in its cracks.',
    keywords:'impact meteor crater hit ground slam fire archmage',seed:{layout:3,direction:true,size:true},
    camera:[[0,[1.6,1.4,8.6],[-1.6,5,0],54],[.2,[1.2,1.5,8.4],[-.4,2.6,0],50],[.3,[.6,2.6,10],[0,1.6,0],50],[1,[-1.8,3.8,10.4],[0,.9,0],46]],
    build(v){
      const from=[[-8,-3.2,-10][v.layout]*v.turn,[11,13,8][v.layout],-2]
      return [
        {block:'blk-comet-volley',at:[0,2.3],from,to:[0,.3,0],params:{count:1,spread:0,yaw:0,pitch:90,impactAt:.5,lastImpactAt:.5,radius:.42*v.size,flight:1.0,trailLength:.6,swing:.6,winding:.1,late:1.1,lift:0,matter:'fire',power:1.6}},
        ...hit(1.16,[0,.1,0],'fire',6.4*v.size,1.7,[.25*v.turn,1,0])]
    }},
  {short:'Weight of Storm',element:'Lightning',scale:'epic',colors:VIOLET,duration:4.8,hits:[[1.05,1]],
    name:'A column of lightning comes down on one point. The floor splits, and the last charge crawls away through the cracks.',
    keywords:'impact lightning strike column hit ground slam thunder archmage',seed:{layout:3,direction:true,size:true},
    camera:[[0,[2.6,1.5,12.4],[0,6.4,0],56],[.17,[1.2,1.5,8.8],[0,3,0],52],[.3,[.4,2.6,10.4],[0,1.8,0],50],[1,[-1.8,3.8,10.6],[0,1,0],46]],
    build(v){
      const lean=[0,3.4,-2][v.layout]*v.turn
      return [
        {block:'blk-spell-circle',at:[0,2.0],place:[lean,10.5,0],params:{radius:2.2*v.size,stackCount:2,stackSpacing:.5,glyphDensity:16,spinSpeed:1.8*v.turn,writeTime:.55}},
        {block:'blk-force-beam',at:[.72,2.1],from:[lean,10.4,0],to:[0,.1,0],params:{radius:.34*v.size,matter:'volt'}},
        ...hit(1.05,[0,.1,0],'volt',6*v.size,1.6,[-.2*v.turn,1,0])]
    }},
  {short:'Weight of Stone',element:'Earth',scale:'epic',colors:EARTH,duration:5.2,hits:[[.7,.6],[1.2,.8],[1.7,1]],
    name:'Something heavy walks unseen. Every step lands harder than the last, throws dust to the sides and cracks the floor.',
    keywords:'impact stone step quake dust crack ground stomp archmage',seed:{layout:3,count:[3,5],direction:true,size:true},
    camera:[[0,[-6.4,1.7,8.4],[-3.4,.9,0],46],[.4,[0,1.9,9.6],[.6,.9,0],48],[1,[4.2,3,10],[3,.8,0],46]],
    build(v){
      return Array.from({length:v.count},(_,i)=>{
        const f=i/(v.count-1),side=[0,i%2?1.1:-1.1,Math.sin(f*3.1)*2.2][v.layout]
        return hit(.6+i*.46,[(-4.8+9.6*f)*v.turn,.06,side],'stone',(3.4+3.4*f)*v.size,1.5+1.5*f,[.2*v.turn,1,0])
      }).flat()
    }}
]

// Whatever a hit leaves behind cools down before the spell is over.
export const spells=list.map(s=>({...s,build:v=>s.build(v).map(l=>({...l,at:[l.at[0],Math.min(l.at[1],s.duration)]}))}))
