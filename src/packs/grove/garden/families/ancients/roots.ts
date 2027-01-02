import {mix,out,polar,wood} from './grove.js'

// Every toe starts on an existing strand. The buried tail of a root twists
// away from the crown and splits across the ground at its last exposed knee.
function toe(g,knee,a,w,r,gap){
  const first=out(knee,a,w*.32,-knee[1]*.49,g.spread(.47))
  const second=out(knee,a,w*.59,g.between(.11,.34)-knee[1],g.spread(.72))
  const tip=out(knee,a,w,-.22-knee[1],gap)
  wood(g,[knee,first,second,tip],[r,.81*r,.49*r,.055],{bark:'root',flex:0})
}

export function root(g,s,i,[foot,base,shoulder]:readonly number[][],a,r){
  const handed=i%2===0?1:-1
  const w=(s.wave?1.26:1)*g.between(14,18.3)*(.92+.079*g.stage)
  const ground=(angle,span,h)=>{
    if(!s.gate)return polar(angle,span,h)
    // Each arch has its own centre. Spread the front and back braces
    // around its foot while keeping the open passage between both sides.
    const point=polar(angle,span*.76,h)
    point[0]+=foot[0]
    point[2]+=foot[2]
    return point
  }
  const reach=ground(a,w,-.28)
  const elbow=ground(a+.10*handed,8.48,r*.73)
  const arch=s.wave&&i%2===0
  const ridge=out(base,a,.86*r,.21*r,.19*handed)
  const hip=mix(ridge,elbow,.47)
  hip[1]-=.43
  const knee=ground(a+handed*.058,w*.68,arch?g.between(2.4,3.8):r*.49)
  const heel=ground(a+handed*.16,w*.86,r*.13)
  if(arch)elbow[1]+=1.7
  // The buttress begins inside the trunk, then turns out through the
  // bark and flattens under its own weight before the first root forks.
  wood(g,[shoulder,ridge,hip,elbow,knee,heel,reach],[.97*r,1.26*r,1.14*r,.91*r,.61*r,.38*r,.06],
    {bark:'root',sculpt:true,flex:0})
  toe(g,elbow,a+handed*.59,w*.47,r*.52,handed*1.2)
  toe(g,knee,a-handed*.61,w*.45,r*.45,handed*.51)
  toe(g,heel,a+handed*.86,w*.30,r*.28,handed*.71)
  const fork=ground(a-handed*.35,w*.52,r*.26)
  const twig=out(knee,a+.38*handed,w*.21,.19-knee[1],.73*handed)
  const forkTip=out(twig,a-.29*handed,2.1,-.38,.74*handed)
  wood(g,[knee,mix(knee,twig,.45),twig,forkTip],[r*.24,r*.21,.17,.025],{bark:'root',flex:0})
  wood(g,[twig,out(twig,a+.73*handed,1.4,-.17),out(twig,a+handed,2.51,-.39)],[.15,.095,.019],{bark:'root',flex:0})
  wood(g,[foot,mix(foot,fork,.43),fork,ground(a-handed*.52,w*.75,-.24)],
    [r*.82,r*.68,r*.51,.054],{bark:'root',flex:0})
}

// Interwoven roots hold the seed against the back wall of the hollow.
export function cradle(g,r){
  for(const sign of [-1,1]){
    const p=(x,y,z)=>[x*r*sign,y,z*r]
    const shoulder=p(2.73,6.1,3.8)
    const knee=p(.86,2.52,4.76)
    const heel=p(2.2,1.08,7.37)
    const arch=[shoulder,p(1.86,3.92,4.37),knee,p(-.31,1.77,5.82),heel,p(4.1,.52,8.52),p(4.71,-.25,11.67)]
    wood(g,arch,[1.13,.91,.72,.69,.66,.42,.055].map(v=>v*r),{flex:0,bark:'root',sculpt:true})
    wood(g,[knee,p(1.41,3.37,5.15),p(1.74,4.79,4.79),p(2.21,6.26,4.20),p(.05,8.88,3.74)],
      [.59,.34,.29,.26,.061],{bark:'root',flex:0})
    toe(g,heel,Math.PI*.5+sign*.16,4.5,.51,-sign)
  }
}
