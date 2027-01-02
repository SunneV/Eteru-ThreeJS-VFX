// Each entry has an independent launch, first contact, recoil and recovery.
const rows=[
  ['Undertow Well','A hollow basin drains into a needle of water. The jet collapses into low radial ripples.','01182e 008ba5 d6ffff',5.8,.17,.48,.56,'Intake','Drawdown','Cavity','Rebound'],
  ['Broadside','A breaking wall travels across the clearing. A hooked crest curls over the bank and throws a fan of spray.','061c3f 0776bc c4edff',4.6,.24,.63,.69,'Gather','Advance','Break','Backwash'],
  ['Fault Spring','Three vents tear open along a buried fault. The floor erupts before the jets fold apart.','041941 3dd9d7 eeffff',4.1,.09,.26,.42,'Tremor','Seep','Rupture','Fountain'],
  ['Tidal Scissors','Two scything currents cross at different heights. A blade of foam cuts down the seam.','071341 377bea dcfaff',5.2,.23,.54,.67,'Parting','Crosscut','Shear','Falls'],
  ['Glass Nautilus','A rising spiral draws a shell in the air. Its spine unrolls and slams into the pool.','061b29 13a184 e3ffed',6.3,.28,.67,.73,'Coil','Unfurl','Shell break','Ripples'],
  ['Rain Harp','A drifting curtain splits into falling cords. A pressure wave races beneath the drops.','181442 786aea e5ecff',5.5,.32,.52,.78,'Mist','Descent','Downpour','Resonance'],
  ['Manta Current','Two translucent wings skim the surface. The tips fold inward and fling the wake backwards.','06253d 26c2de fff9cd',5.9,.16,.58,.64,'Breach','Glide','Dive','Wake'],
  ['Riptide Relay','Three slanted crests rear up from separate pools. The last impact flings a spiral of spray overhead.','04132d 2375ae b3fff1',6.8,.13,.38,.72,'Flood','Race','First crest','Last crest']
] as const
export function breakerCatalog(){
  return rows.map(([short,name,hex,duration,launch,hit,wave,a,b,c,d],i)=>{
    const contacts:{at:number,type:string,power:number,span:number,y:number}[]=[{at:hit,type:'splash',power:1.04,span:.38,y:-1},{at:wave,type:'wave',power:i===2?1.32:.93,span:.42,y:1}]
    if(i===7)contacts.splice(1,0,{at:(hit+wave)*.5,type:'splash',power:.81,span:.26,y:-1})
    return {id:4805+i,cat:'water-impacts',kind:'breaker',variant:i+6,short,name,colors:hex.split(' ').map(x=>'#'+x),
      mods:[],element:'Water',scaleTag:'epic',inspiration:'Water Impacts',loop:false,duration,size:1,energy:1,
      phases:[[0,a],[launch,b],[hit,c],[wave,d],[wave+(1-wave)*.61,'Settle']],contacts,
      cine:{rig:'breaker',launch,hit,wave,origin:[i===1?-2:0,i===5?4.7:2.08,0],focus:[0,i===3?1.76:.86,0]}}
  })
}

export {tracks,breakerPose} from '../../shared/current/breakers.js'
