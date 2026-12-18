// Stage shots of the electric kind: per-variant shot lists and movement.
const {sin,PI,min,max}=Math
const ease=(t,a,b)=>{const u=min(1,max(0,(t-a)/(b-a)));return u*u*(3-2*u)}

function stages(s){
  const v=s.variant
  if(v===13)return [[0,'Above the conductor'],[.17,'Ground plan'],[.32,'Branch orbit'],[.64,'Scorch reveal']]
  if(v===17)return [[0,'Pulse centre'],[.21,'Charge detail'],[.36,'Wave from above'],[.81,'Pullback']]
  if(v===6)return [[0,'Both terminals'],[.23,'Emitter close-up'],[.39,'Beam pursuit'],[.55,'Receiver close-up'],[.76,'Pullback']]
  if(v===7)return [[0,'Conductor layout'],[.22,'Spark tracking'],[.74,'Final jump'],[.8,'Full circuit']]
  if(v===18)return [[0,'Left flank'],[.22,'Initial strike'],[.33,'Sweep right'],[.79,'Final strike']]
  if(v===9)return [[0,'Terminal detail'],[.32,'Spark profile'],[.49,'Return']]
  if(v===16)return [[0,'Electrode base'],[.07,'Rising arc'],[.87,'Return to base']]
}
function move(s,result,p,travel,gate,sign,reach,weight,bend,swing){
  const k=s.variant
  // Orbit a ground discharge from above. Its expanding edge gets more
  // negative space as it grows. Do not lose the centre behind the near rim.
  if(k===13||k===17){
    const pre=k===13?.17:.36,spread=k===13?.54:.64
    const roll=ease(p,0,pre)*(1-ease(p,.85,1)),raise=ease(p,pre-.07,spread)
    const push=Math.min(1.13,travel/.74)*gate
    result.lift=push*(4.68+roll*(3.46+4.06*raise))
    result.aim=-push*(1.71+.56*roll)
    result.zoom=1+push*(.61+roll*(.61-.49*raise))
    result.yaw=sign*reach*(.52-.92*ease(p,.12,.87))
    result.rush=.24*reach*sin(PI*raise)
  }else if(k===6||k===7||k===18){
    // A beam moves in 16% of its cycle. The slower relay and the seven
    // staggered ground strikes instead share a continuous lateral pan.
    const t=k===6?ease(p,.39,.55):k===7?ease(p,.22,.74):ease(p,.15,.82)
    const lock=ease(p,0,k===6?.28:.19)*(1-ease(p,k===6?.68:.79,1))
    const weight=lock*Math.min(1.18,travel/.74)
    result.pan=(t-.5)*weight*(k===6?4.7:3.74)
    result.yaw=weight*(t-.5)*.51
    result.zoom+=weight*(k===6?.37:k===7?.13:.032)
    result.aim=k===18?weight*.15:-weight*.12
    result.lift=weight*(k===7?2.45:k===18?.18:-1.1)
    result.rush=weight*sin(PI*t)*(k===6?.54:.22)
  }else if(k===9){
    result.zoom+=reach*1.6
    result.aim=-.27*reach
  }else if(k===16){
    result.aim=reach*(p-.5)*3.81*bend
    result.zoom+=weight*.54
    result.lift=-weight*.95
  }else if([4,8,11,12,15,19].includes(k)){
    result.yaw+=sign*reach*swing*(k===8||k===15?.66:.43)
    result.lift+=weight*(k===8||k===15?3.2:-1.25)
    result.zoom+=weight*(k===11?.28:.045)
  }else if(k===10){
    result.zoom+=reach*(.32*ease(p,.18,.53)-.49*ease(p,.54,.73))
    result.rush=.33*reach*sin(PI*ease(p,.47,.74))
  }else if(!s.loop){
    const upward=k===3
    const path=upward?ease(p,.19,.59):ease(p,.16,k===2?.41:.62)
    result.aim=reach*(upward?1:-1)*(.68*path-.78)
    // Counter the close contact dolly for full-height channels, keeping
    // both the cloud electrodes and the grounding points in the frame.
    result.zoom-=.137*weight
  }
}
export const electricCamera={rig:'electric',stages,move}
