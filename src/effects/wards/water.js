import {tau} from './surface.js'

const {sin,cos,PI,pow}=Math

// Streams split at the pearl and climb the two horns of the crest. Each bank
// has an independent current. Leave a low saddle between the waves.
export function tideCrest({panel,ring,jewel,random}){
  const center=2.57
  function border(u,v){
    const y=.18+4.72*v-.54*pow(v,5)*cos(3.75*u)
    const w=2.13*pow(sin(v*1.78),.78)*(1-.13*v)
    return [w*u,y,.89*(1-u*u)*sin(PI*v*.89)+.11*sin(v*6)]
  }
  for(const sign of [-1,1]){
    for(let i=0;i<6;i++)panel('water',6,32,(u,v)=>{
      const f=(i+u)/6,theta=sin(v*5.7)
      const [x,y,z]=border(sign*(f-.15*theta*f*(1-f)),v)
      return [x,y,z+.065*sin(u*PI)]
    },3,.88)
    for(let i=0;i<4;i++)panel(i?'water':'metal',3,40,(u,v)=>{
      const a=i*.067+u*.026,[x,y,z]=border(sign*(1-a),v)
      return [x,y,z+.07+i*.02]
    },3,1.3-i*.18)
    for(let i=0;i<7;i++){
      const bend=random(i+10)*.24
      panel('water',4,46,(u,v)=>{
        const arc=v*PI*1.45,a=.61+(i+u)*.064
        const reach=2.48-.98*v+(u-.5)*.24
        return [sign*(.71+a*reach*sin(arc)+v*1.3),.25+3.46*v-.78*cos(arc)*v+bend,.41+.79*sin(arc+.5)-i*.04]
      },3,.56)
    }
    // A foamy curl rolls off each shoulder.
    for(let i=0;i<5;i++)panel('silk',4,36,(u,v)=>{
      const a=5.8*v-PI*.71,d=(1.03+.086*(i+u))*(1-v*.93)
      return [sign*(1.9+d*cos(a)),3.82+d*sin(a),.18+.34*v+i*.03]
    },3,.76)
  }
  for(let i=0;i<2;i++)panel('metal',56,3,(u,v)=>{
    const a=tau*u,d=.74+v*.085+i*.14
    return [d*sin(a)*(.79-.37*cos(a)),center+1.24*d*cos(a),1.04-.07*i]
  },0,1.26)
  jewel(0,center-.12,1.08,.38,.72,'ice',4,8)
  for(let i=0;i<3;i++)ring(1.48+i*.34,.075,.09+i*.017,0,0,i===1?6:5,'water',.85)
}

export function bubbles({panel,shell,ring,random},pocket){
  if(pocket)shell(2.04,2.52,2.62,'glass',.68)
  const n=pocket?19:56
  for(let i=0;i<n;i++){
    const a=i*2.39996,y=(i+.5)/n*2-1,w=(pocket?2.36:2.08)*Math.sqrt(1-y*y)
    const r=(.1+.29*random(i))*(pocket?.68:1)
    panel('water',10,8,(u,v)=>{
      const q=tau*u,l=r*sin(PI*v)*(.74+.45*v)
      return [w*sin(a)+l*cos(q),2.65+2.2*y+r*cos(PI*v)*1.36,w*cos(a)+l*sin(q)]
    },i%5===0?6:5,.78)
  }
  ring(1.73,.14,.07,0,0,5,'water')
}

export function undertow({panel,shell,ring,random}){
  shell(2,2.14,2.32,'water',.5)
  for(let i=0;i<11;i++){
    const phase=tau*i/11
    panel('water',6,36,(u,v)=>{
      const a=phase+v*3.1+u*.48,r=2.1*sin(PI*v)**.5+.18*sin(u*PI)+random(i)*.27
      return [sin(a)*r,.24+4.22*v+u*.31,cos(a)*r]
    },5,.95)
  }
  ring(2.28,.13,.06,0,0,6,'water')
}
