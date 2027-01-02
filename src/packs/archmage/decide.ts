// The free choices of a seed. Every number is drawn in a fixed order, so a
// spell that leaves one out keeps the others. Reach lengthens the way of a
// shot; a spell without a way grows instead.
export function decide(seed,{seed:plan,shot}:{shot?:boolean,seed:{
  layout?:number,count?:number[],direction?:boolean,size?:boolean,path?:boolean,order?:boolean,
  pattern?:boolean,rhythm?:boolean
}},{spellReach=1,hitPower=1}={}){
  let state=(seed>>>0)||1
  const next=()=>{
    state=(state+0x6d2b79f5)>>>0
    let x=Math.imul(state^state>>>15,1|state)
    x=x+Math.imul(x^x>>>7,61|x)^x
    return ((x^x>>>14)>>>0)/4294967296
  }
  const draw={layout:next(),count:next(),turn:next(),size:next(),path:next(),order:next(),pattern:next(),rhythm:next()}
  return {
    layout:plan.layout?Math.floor(draw.layout*plan.layout):0,
    count:plan.count?plan.count[0]+Math.floor(draw.count*(plan.count[1]-plan.count[0]+1)):1,
    turn:plan.direction&&draw.turn<.5?-1:1,
    size:(plan.size?.86+.30*draw.size:1)*(shot?1:spellReach),
    path:plan.path?draw.path:.5,order:plan.order?draw.order:.5,
    pattern:plan.pattern?Math.floor(draw.pattern*9):5,rhythm:plan.rhythm?draw.rhythm:.5,
    reach:shot?spellReach:1,power:hitPower
  }
}
