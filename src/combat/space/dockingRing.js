// Each sector of the docking wheel is a closed prism. The rear rim
// leaves an uninterrupted exhaust corridor for the two inboard engines.
const voidSteel='#101923',silver='#697582',alloy='#364554',violet='#604478'
const night='#202c39',orchid='#994dc1',ice='#4eaab9'
const turn=Math.PI*2

function sector(batch,color,x,width,inner,outer,start,end){
  const point=(r,a)=>[x,r*Math.cos(a),r*Math.sin(a)]
  batch.plate(color,[width,0,0],point(inner,start),point(outer,start),point(outer,end),point(inner,end))
}

export function dockingRing(d,small){
  const count=small?24:32
  const pitch=turn/count
  for(let i=0;i<count;i++){
    const a=i*pitch,b=(i+1)*pitch
    const gate=i%(count/8)===0
    const line=(batch,color,x,width,inner,outer,gap=0)=>
      sector(batch,color,x,width,inner,outer,a+gap*pitch,b-gap*pitch)
    line(d,voidSteel,-2.61,.94,2.638,3.376)
    line(d,gate?night:alloy,-2.836,1.279,2.812,3.156,.027)
    line(d,gate?violet:i%2?alloy:silver,-2.819,1.149,3.175,gate?3.673:3.491,.024)
    line(d.lights,gate?ice:orchid,-1.676,.053,2.692,2.762,.019)
    if(small)continue
    line(d,gate?night:alloy,-2.438,.737,2.527,2.703,.035)
    line(d,voidSteel,-1.589,.108,2.887,3.073,.089)
    line(d.lights,gate?orchid:ice,-1.506,.04,2.948,2.995,.221)
    line(d.lights,orchid,-2.857,.031,2.884,2.946,.069)
    if(i%2===0)line(d,night,-2.519,.549,3.412,3.543,.096)
  }
  for(let i=0;i<8;i++){
    const a=(i+.5)*turn/8
    const point=(r,w)=>[r*Math.cos(a)-w*Math.sin(a),r*Math.sin(a)+w*Math.cos(a)]
    const strut=(c,x,width,root,tip)=>{
      d.plate(c,[width,0,0],[x,...point(.74,-root)],[x+.82,...point(2.952,-tip)],
        [x+.82,...point(2.952,tip)],[x,...point(.74,root)])
    }
    strut(voidSteel,-3.63,1.178,.381,.23)
    strut(alloy,-3.657,1.264,.289,.144)
    if(small)continue
    sector(d,violet,-2.592,1.236,2.528,3.324,a-.086,a+.086)
    sector(d,night,-1.588,.369,2.713,3.109,a-.055,a+.055)
    sector(d.lights,ice,-1.231,.04,2.802,3.044,a-.011,a+.011)
    sector(d,alloy,-2.881,.288,3.083,3.465,a-.073,a+.073)
    sector(d.lights,orchid,-2.917,.067,3.234,3.311,a-.052,a+.052)
  }
}
