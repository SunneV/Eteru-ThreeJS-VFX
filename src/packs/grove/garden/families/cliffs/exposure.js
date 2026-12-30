// The gaps matter as much as the tips, especially when looking along
// the trunk. Tuples turn the limb, change reach, lift and scale the pad.
const spacing={
  ledgePine:{0:[-.32,.91,.39,.82],1:[.24,1.05,-.36,.91],2:[.20,1.13,.14,1.06],4:[.21,1.12,-.19,.92]},
  cascadeJuniper:{1:[.51,1.14,.29,.88],3:[-.29,.91,.16,.93],5:[.46,1.17,.11,1.04],
    6:[.42,.83,.14,.82],7:[-.72,1.17,.19,.91]},
  cragOak:{1:[-.34,1.28,-.38,.94],2:[.49,1.32,-.34,.83],3:[-.49,1.13,.21,.92],
    4:[.29,1.21,.56,.81],6:[-.38,.96,.29,1.17],7:[-.26,.91,.46,.91]},
  precipiceMaple:{0:[.29,1.24,-.31,1.02],1:[-.51,1.31,.27,.87],2:[.28,1.19,-.37,.91],
    3:[.35,1.12,.12,.87],6:[-.37,.87,.24,.84]},
  riftBirch:{0:[.36,.88,.22,.92],1:[-.14,1.13,-.39,1.13],2:[-.19,1.08,-.11,1.07],5:[.41,1.04,.21,.92]},
  seaCypress:{0:[.17,1.1,.18,1.06],1:[-.57,1.18,.27,.92],2:[.23,1.14,-.27,.91],
    3:[.06,1.14,.17,1.02],4:[.46,1.31,-.23,.91],5:[-.36,1.16,.41,.92],7:[-.04,1.23,-.27,.92]},
  ledgeCherry:{1:[.53,1.11,-.31,.82],2:[-.14,1.14,.17,.97],3:[.44,.95,.18,.89],
    5:[-.45,1.12,.13,.86],6:[.42,1.25,-.11,.96]},
  mountainCedar:{0:[.42,1.22,-.11,1.04],1:[.23,.91,.43,1.02],2:[.41,1.03,-.39,.97],
    3:[-.34,1.16,.28,.88],4:[.19,1.11,-.36,1.04],5:[-.27,1.19,.34,1.08],6:[.71,1.08,-.08,.94],
    7:[-.59,1.13,.29,.92],8:[.61,.91,.17,.82]}
}

export function leeward(g,i,row){
  const change=spacing[g.key]?.[i]
  if(!change)return row
  const [joint,a,length,lift,r]=row
  return [joint,a+change[0],length*change[1],lift+change[2],r*change[3]]
}

export function colour(g,angle,shade){
  if(g.key==='precipiceMaple'){
    if(shade<-.088)return '#94223a'
    if(Math.cos(angle*2.52)>.49)return '#d95821'
  }
  if(g.key==='ledgeCherry'){
    if(shade<-.082)return '#b84373'
    if(Math.cos(angle*1.77)<-.47)return '#f2a4b9'
  }
  if(g.key==='mountainCedar'&&shade<-.11)return '#255653'
}
