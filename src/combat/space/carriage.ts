import {machine} from './drydock.js'
import {pair,sweep} from './swept.js'

// A short, smooth mantle around a single lance and a split accelerator
// share the same ring counts. The fleet can draw both in one batch.
// Each socket sets the amount of split, width, crown height and patina.
const mounts={
  caldera:[0,.95,.89,.54],arbalest:[1,.87,.8,.04],
  vesper:[.85,.89,.86,.27],rampart:[.31,1.15,1.12,.14],
  meridian:[.67,1.02,1.15,.42],monolith:[.1,1.04,1.14,.65],
  aerie:[.04,.91,.85,.11],eclipse:[.95,1.05,.81,.24],
  anvil:[.46,1.19,1.21,.95],crucible:[.13,1.22,1.24,1]
}
const casemate=[.74,.81,.79,.43]
export function socketProfile(key,battery){
  return battery?casemate:mounts[key]??mounts.caldera
}

const graphite='#1a2531',joint='#0c1521',shell='#536676',alloy='#8494a2',silver='#a4adb1'

function casting(compact,fork){
  const d=machine()
  const cast=(c,n,m,rows,roundness=.88,up?)=>sweep(d,c,rows,{sides:compact?m:n,roundness,up})
  // A round foot disappears into the ship's existing pivot. Its lower
  // face stays at the same depth on dorsal, ventral and flank seats.
  cast(graphite,9,6,[[0,-.196,0,.171,.171],[0,-.113,0,.19,.19],[0,-.057,0,.124,.124]],1,[1,0,0])
  cast(joint,8,6,[[-.267,-.013,0,.042,.053],[-.153,-.009,0,.087,.148],
    [.014,-.017,0,.095,.16],[.197,-.002,0,.072,.126],[.33,0,0,.05,.062]])
  cast(shell,10,6,fork?[
    [-.366,.05,0,.018,.036],[-.212,.049,0,.062,.088],[-.069,.046,0,.093,.149],
    [.102,.043,0,.076,.148],[.223,.044,0,.026,.076]
  ]:[
    [-.342,.027,0,.012,.046],[-.17,.041,0,.089,.129],[-.023,.052,0,.111,.172],
    [.125,.055,0,.074,.148],[.268,.038,0,.029,.071]
  ],fork?.65:1)
  // Straight bore. The contact datum is the exact centre of the last cap.
  cast(graphite,7,5,[[.139,0,0,.075,.082],[.326,0,0,.065,.063],
    [.614,0,0,.034,.033],[.949,0,0,.023,.023]])
  const bore=fork?.018:.032
  cast(alloy,6,5,[[.854,0,0,bore+.008,bore+.008],[.98,0,0,bore,bore]])
  cast(joint,6,5,[[.949,0,0,bore*.78,bore*.78],[1,0,0,bore*.76,bore*.76]])
  for(const s of pair){
    // The short skirts fair into the breech. The long pair frames a
    // negative space on either side of the magnetic accelerator.
    cast(alloy,6,4,fork?[
      [-.049,.011,.106*s,.038,.058],[.186,.013,.128*s,.052,.059],
      [.407,.019,.142*s,.047,.039],[.721,.012,.097*s,.026,.026],[.969,0,.059*s,.012,.013]
    ]:[
      [-.218,.014,.078*s,.027,.049],[.019,.027,.149*s,.052,.044],
      [.216,.013,.123*s,.058,.037],[.376,0,.084*s,.038,.025],[.483,0,.051*s,.022,.018]
    ],.7)
    if(compact)continue
    cast(silver,4,0,fork?[
      [-.426,.029,.086*s,.011,.01],[-.157,.056,.097*s,.047,.031],[.082,.054,.144*s,.024,.021]
    ]:[
      [-.24,.037,.081*s,.014,.012],[-.036,.076,.142*s,.046,.026],[.201,.053,.108*s,.013,.019]
    ])
    cast('#6fc6da',4,0,fork?[
      [.238,.048,.155*s,.011,.014],[.454,.049,.153*s,.009,.009]
    ]:[
      [-.136,.056,.139*s,.01,.012],[.041,.068,.174*s,.009,.01]
    ])
  }
  if(!compact){
    cast('#927257',6,0,[[.465,0,0,.056,.056],[.501,0,0,.063,.063],[.526,0,0,.048,.048]],.78)
  }
  return d.shape()
}

export function carriage(compact){
  const shell=casting(compact,false),fork=casting(compact,true)
  shell.setAttribute('forkPosition',fork.attributes.position)
  shell.setAttribute('forkNormal',fork.attributes.normal)
  return shell
}
