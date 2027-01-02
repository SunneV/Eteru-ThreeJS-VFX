import {across,cone,join,mix,offset} from './bough.js'

// A pine's long shoots bear paired needles below the upright spring growth.
// Keep the terminal and lateral sprays at different depths and inclinations.
export function tuft(g,p,a,r,tilt,shade,candle){
  const {between,spread,key}=g,black=key==='blackPine'
  const alpine=key==='mugo',flag=key==='windPine'
  const depth=between(.52,.92)*r
  const height=r*between(.51,.76)*(alpine?1.32:flag?.71:black?1:.87)
  const mass=alpine?[r*.9,height*.88,depth*.87]:[r,height,depth]
  g.cloud(p,mass,{form:'needle',tilt:tilt+(alpine?.14:0),turn:-a,shade,openCore:true,density:.91})
  for(const s of [-1,0,1]){
    const b=a+s*(flag?.73:1.04)+spread(.29)
    const length=(s?depth:r)*between(.89,1.28)
    const lift=height*between(-.14,.47)+length*tilt+(alpine&&s===0?height*.27:0)
    const elbow=offset(p,b+.17*s,length*.63,lift*.48-height*.15)
    const end=offset(p,b,length,lift)
    const bud=offset(end,b-.38*s,r*(flag?.34:.105),height*(flag?.21:.44))
    const color=s<0&&alpine?'#488b47':s<0&&flag?'#32633a':undefined
    g.spray([p,elbow,end,bud],r*(black?.68:.54),{form:'needle',style:'pine',color,
      count:black?13:10,side:across(b),shade:shade+spread(.08)+.083,flex:between(.74,.97)})
  }
  if(candle){
    const base=offset(p,a+.3,r*(black?.37:.31),height*.72)
    const tip=offset(base,a,r*(flag?.56:.096),height*between(.39,.91)*(black?1.49:1))
    g.spray([p,base,tip],r*(black?.34:.23),{form:'needle',style:'pine',count:black?11:8,side:across(a),
      flex:.88,shade:-.053,color:black?'#72a849':alpine?'#91b640':'#83ad64'})
  }
}

// Exposed wood is thick at the old fracture and thin at a torn spur.
// Vary both the angle of the break and the length of the surviving fork.
export function snag(g,root,a,len,split){
  const knee=offset(root,a+g.spread(.39),len*.54,len*g.between(-.29,.19))
  const end=offset(knee,a,len*.46,len*g.between(-.22,.46))
  const width=.023+len*.052
  g.branch([root,knee,end],width,width*(split?.47:.21),{flex:.16})
  if(split){
    const stub=offset(end,a+.76,width*1.07,width*1.33)
    const spur=offset(knee,a-1.17,.23*len,len*.34)
    g.branch([end,stub],width*.31,width*.057)
    g.branch([knee,offset(knee,a-.98,len*.18,len*.09),spur],width*.47,.005)
  }
}

// The arch is bare until it divides. A returning fork and a shallower
// outside pad make the silhouette legible through a full orbit.
export function fan(g,root,a,run,rise,size,side,n){
  const {between,spread,key}=g
  const black=key==='blackPine',alpine=key==='mugo',flag=key==='windPine'
  const bend=spread(.28),base=(alpine?.044:.051)+run*(black?.032:.019)
  const knee=offset(root,a+bend,run*.36,rise*(alpine?.46:.23))
  const fork=offset(root,a+bend*.42,run*.71,rise*.57)
  const tip=offset(root,a,run,rise)
  g.branch([root,knee,fork,tip],base,.019,{profile:[base,base*.84,base*.58,.019],flex:.32})
  const tone=spread(.067)+.114*Math.cos(1.7*a)
  tuft(g,tip,a,size,(flag?.08:black?.31:.21)+spread(.14),tone,true)
  for(const sign of [-1,1]){
    const b=a+sign*between(.72,1.26)
    const start=sign===side?fork:knee
    const reach=between(.71,1.18)*size
    const outward=sign===side
    const d=offset(start,b,reach,(outward?.23:.41)*rise+size*between(.08,.38))
    const elbow=offset(join(start,d,.49),b+sign,reach*.16,-size*.083)
    g.branch([start,elbow,d],base*(outward?.44:.57),.011,{flex:.46})
    const axis=flag?mix(a,b,.36):b
    tuft(g,d,axis,size*between(.71,1.13),between(.01,black?.51:.33),tone+(outward?.039:-.08),!outward)
    if(outward&&n%3!==1){
      const stalk=offset(elbow,b,.033,-size*.23)
      g.branch([elbow,stalk],.014,.006)
      cone(g,stalk,-1,alpine?.043:black?.083:.064,'#9b5b36')
      if(black&&n%3===0){
        const buddy=offset(stalk,b+1.35,.17,.047)
        g.branch([elbow,buddy],.015,.005)
        g.accent(buddy,.068,{form:'cone',axis:[.33,-1,.18],aspect:1.75,color:'#b27948'})
      }
    }
  }
  return fork
}

// Where light reaches between two limbs, a lateral bud can take over and
// turn upwards. Start on the lower fork, never in the gap itself.
export function risingFork(g,limbs,black){
  const sorted=limbs.slice().sort((x,y)=>x.y-y.y)
  let room=0,base
  for(let i=1;i<sorted.length;i++){
    const gap=sorted[i].y-sorted[i-1].y
    if(gap>room){
      room=gap
      base=sorted[i-1]
    }
  }
  const {p,a,side,y}=base
  const reach=black?.68:.84,b=a+side*1.53
  const rise=y-p[1]+room*.51
  const bend=offset(p,b,reach*.59,rise*.23)
  const wrist=offset(bend,b+side*.54,reach*.37,rise*.43)
  const top=offset(wrist,b-side*.44,reach*.27,rise*.34)
  const gauge=black?.061:.046
  g.branch([p,bend,wrist,top],gauge,.011,{profile:[gauge,gauge*.82,.028,.011],flex:.43})
  const arm=offset(wrist,a-side*.86,reach,.16)
  const spur=offset(bend,b+side*.33,reach*.62,.36)
  g.branch([wrist,offset(wrist,a,reach*.4,-.014),arm],.024,.008)
  g.branch([bend,spur],.029,.009)
  tuft(g,top,b,reach,.41,.091,true)
  tuft(g,arm,a,reach*.76,.14,.026,false)
  tuft(g,spur,b+side*.51,reach*.67,.33,-.046,false)
}
