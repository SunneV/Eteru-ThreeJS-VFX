// How a shell of each country breaks. Every kind is a list of stars: two
// angles, how far it flies, seconds it burns, seconds of trail, and its colour
// where the kind decides that and not the layout. pull, droop, brake, width:
// how heavy the stars are, how their trails sink, how hard the air stops them,
// how broad they burn.
const ball=(count,i,spread,roll)=>[i*2.39996+roll.range(-spread,spread),1-2*(i+.5)/count]
// The first, middle and last colour, whether a flag has two or three.
const TONES=[0,.6,1]
const kinds={
  // A round ball with short trails, the shell everybody knows.
  peony:{pull:.62,droop:.42,brake:4.6,width:1,star:(i,n,r)=>[...ball(n,i,.12,r),r.range(3.55,3.95),r.range(.95,1.2),r.range(.55,.8)]},
  // Long bristling trails that stay in the air.
  chrysanthemum:{pull:.50,droop:.55,brake:5.2,width:.82,star:(i,n,r)=>[...ball(n,i,.05,r),r.range(3.75,4.1),r.range(1.1,1.35),r.range(1.0,1.3)]},
  // A few thick arms that rise and hang over like leaves. They fan out across
  // the view: one that came straight at the eye would be a blot.
  palm:{pull:1.55,droop:.42,brake:3.4,width:1.1,star:(i,n,r)=>{
    const arms=11,arm=i%arms,inner=Math.floor(i/arms)/Math.ceil(n/arms),a=-.5+4.14*(arm+.5)/arms+r.range(-.075,.075)*(1.3-inner),z=Math.sin(arm*2.4)*.45+r.range(-.07,.07),flat=Math.sqrt(1-z*z)
    return [Math.atan2(z,Math.cos(a)*flat),Math.sin(a)*flat,4.5-1.9*inner,1.3-.45*inner,1,TONES[arm%3]]
  }},
  // Two rings that lean against each other, and a heart.
  rings:{pull:.55,droop:.35,brake:4.8,width:1.15,star:(i,n,r)=>{
    if(i%7===6)return [...ball(n,i,.1,r),1.35,.9,.4,TONES[1]]
    const outer=i%7>2,a=i*2.39996,lean=outer?1.05:2.52,[c,s]=[Math.cos(a),Math.sin(a)]
    return [Math.atan2(s*Math.cos(lean),c),s*Math.sin(lean),outer?3.95:3.0,1.1,.55,TONES[outer?2:0]]
  }},
  // Three balls in each other, each in a colour of its own.
  triple:{pull:.60,droop:.40,brake:4.6,width:1,star:(i,n,r)=>{
    const k=i%10<5?0:i%10<8?1:2
    return [...ball(n,i,.1,r),[4.05,2.65,1.45][k]*r.range(.96,1.04),r.range(1,1.2),[.75,.55,.4][k],TONES[k]]
  }},
  // Thin straight needles that outrun everything.
  spider:{pull:.42,droop:.30,brake:6.4,width:.75,star:(i,n,r)=>[...ball(n,i,.2,r),r.range(3.9,4.5),r.range(.85,1.05),r.range(.7,1)]},
  // It hangs over and comes down like the branches of a willow.
  willow:{pull:.95,droop:.75,brake:4.0,width:.95,star:(i,n,r)=>[...ball(n,i,.12,r),r.range(3.4,4),r.range(1.2,1.4),r.range(1,1.25)]}
}
const homes={en:'spider',pl:'peony',de:'triple',ja:'chrysanthemum',ko:'rings',zh:'chrysanthemum',es:'palm',pt:'willow',fr:'triple',tr:'spider',th:'rings',uk:'willow',it:'peony',cs:'triple',hu:'willow',ru:'chrysanthemum',us:'spider',br:'palm'}
export const shellOf=code=>kinds[homes[code]]??kinds.peony

// The stars of the ball. shape 0: as it is, 1: a small heart in another
// colour, 2: torn, the stars fly unequally far. hue: the colour of a side.
export function ballOf(code,{count,ball:shape},roll,hue){
  const {star}=shellOf(code)
  return Array.from({length:count},(_,i)=>{
    const [a,h,far,burn,lag,tone]=star(i,count,roll),heart=shape===1&&i%5===0,own=tone??hue(Math.cos(a)*Math.sqrt(1-h*h),h)
    return {at:[a,h,heart?1.5:shape===2?far*roll.range(.62,1.08):far],burn,lag,hue:heart?1-own:own}
  })
}
