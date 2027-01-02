export const pages={
  strider:{
    title:'Nartnik',label:'Nartnik',latin:'Aquarius remigis',mass:'Ciężar nartnika',
    story:'Długie nogi nartnika uginają powierzchnię wody. Środkowa para zagarnia wodę do tyłu i zostawia dwa wiry. Tylne nogi rozsuwają się, żeby wyhamować ślizg.',
    focus:{label:'Wiosła',at:5.21},
    phases:[[0,'Na wodzie'],[1.16,'Pierwszy ruch'],[2.15,'Ślizg'],[3.12,'Skręt'],[4.13,'Nasłuch'],[5.09,'Nacisk'],[5.85,'Pchnięcie'],[6.28,'Wiry'],[7.06,'Ślizg'],[8.6,'Hamowanie'],[9.53,'Wygasanie fal']],
    motions:[['Odepchnięcie',1.06],['Skręt',2.92],['Ślizg',5.49],['Hamowanie',8.24]],
    moments:[['Podparcie',.87],['Wgłębienia',1.31],['Odbicie',4.01],['Wiosła',5.21],['Dwa wiry',6.08],['Sterowanie',8.28]]
  },
  snowflea:{
    title:'Pośnieżek lodowcowy',label:'Pośnieżek',latin:'Boreus hyemalis',mass:'Ciężar pośnieżka',
    story:'Pośnieżek zostawia drobne ślady na śniegu. Ugina obie pary długich nóg i prostuje je jednocześnie. Przy lądowaniu spod stóp pryska śnieg, a po chwili owad skacze drugi raz.',
    focus:{label:'Wybicie',at:4.29},
    phases:[[0,'Na śniegu'],[1.4,'Kroki'],[3.27,'Rozpoznanie'],[4.09,'Przysiad'],[4.87,'Skok'],[5.68,'Wyciąganie nóg'],[6.2,'Lądowanie'],[6.64,'Osypanie'],[7.11,'Kroki'],[8.65,'Przysiad'],[9.11,'Drugi skok'],[9.91,'Lądowanie'],[10.57,'Ślady']],
    motions:[['Kroki',1.24],['Skok',4.12],['Lądowanie',5.78],['Drugi skok',8.51]],
    moments:[['Ryjek',1.04],['Ślady',2.11],['Cztery nogi',4.29],['W locie',5.23],['Kryształy',6.09],['Odbicie',9.72]]
  },
  caddisfly:{
    title:'Larwa chruścika',label:'Chruścik',latin:'Helicopsyche borealis',mass:'Ciężar domku',
    story:'Larwa chruścika niesie po dnie spiralny domek z piasku. Kiedy nurt ją znosi, zapiera się o kamień. Potem podnosi kolejno dwa ziarenka i mocuje je jedwabiem do krawędzi wejścia.',
    focus:{label:'Ziarno',at:5.76},
    phases:[[0,'Na dnie'],[1.76,'Pełzanie'],[3.18,'Nurt'],[3.82,'Oparcie'],[4.44,'Podejście'],[5.59,'Wybór ziarna'],[6.11,'Chwyt'],[6.53,'Unoszenie'],[7.35,'Mocowanie'],[8.06,'Drugie ziarno'],[8.91,'Spoina'],[9.38,'Dalsza droga']],
    motions:[['Pełzanie',1.41],['Nurt',2.99],['Chwyt',5.76],['Budowa',6.87]],
    moments:[['Spirala',1.1],['Odnóża',2.36],['Oparcie',3.3],['Ziarenko',5.76],['Jedwab',7.05],['Drugie ziarno',8.01]]
  },
  stonefly:{
    title:'Widelnica zimowa',label:'Widelnica',latin:'Allocapnia vivipara',mass:'Ciężar widelnicy',
    story:'Wiatr marszczy taflę. Widelnica unosi krótkie skrzydła jak żagiel i sunie po wodzie bez jednego uderzenia. Kiedy podmuch słabnie, opuszcza skrzydła i wytraca prędkość.',
    focus:{label:'Żagiel',at:4.66},
    phases:[[0,'Na wodzie'],[1.91,'Powiew'],[2.29,'Uniesienie skrzydeł'],[3.59,'Cisza'],[4.84,'Podmuch'],[5.41,'Żagiel'],[6.3,'Naparcie wiatru'],[6.89,'Ślizg'],[8.12,'Zwrot'],[9.18,'Słabnięcie wiatru'],[10.16,'Złożenie skrzydeł']],
    motions:[['Powiew',1.78],['Żagiel',4.66],['Ślizg',6.1],['Wyciszenie',9.03]],
    moments:[['Czułki',1.57],['Zawiasy',2.16],['Żagiel',4.66],['Podmuch',5.94],['Ślad na wodzie',7.19],['Złożenie',9.77]]
  }
}

export const tracks={
  strider:[
    [0,1,0,0,0],[.86,.68,.29,.07,.08],[1.55,.73,.01,-.05,.34],[2.21,.84,-.09,.12,.19],
    [3.39,.74,.08,.07,.16],[4.42,.655,.23,-.047,.07],[5.23,.633,.212,-.113,.895],
    [5.94,.779,-.04,-.126,.651],[6.48,.919,-.43,.036,.254],[7.49,.89,-.25,.04,0],
    [8.71,.69,-.52,.04,.21],[9.28,.627,-.34,.04,.23],[10.61,.58,.22,.07,.03],[12,1,0,0,0]
  ],
  snowflea:[
    [0,1,0,0,0],[1,.54,.39,-.07,.08],[2.29,.62,-.13,-.17,.08],[3.57,.61,.09,.08,.12],
    [4.34,.546,-.25,-.17,.19],[4.79,.678,-.19,-.12,.06],[5.44,.75,.03,.24,.13],
    [5.93,.75,.16,.13,.04],[6.26,.69,.08,-.14,.11],[7.15,.62,.06,-.07,.04],
    [8.71,.65,-.13,.14,0],[9.51,.79,.05,.06,0],[10.16,.65,.02,-.05,.09],[12.5,1,0,0,0]
  ],
  caddisfly:[
    [0,1,0,0,0],[1.41,.63,-.24,.11,.11],[2.71,.57,.45,-.29,.15],[3.67,.68,.1,-.04,.02],
    [4.89,.71,.28,-.04,.07],[5.82,.511,.59,-.3,.19],[6.31,.463,.55,-.26,.13],
    [7.28,.416,.28,-.08,.22],[8.53,.56,.05,-.08,.16],[9.69,.67,-.05,.11,.08],
    [11.77,.516,.41,-.16,.01],[13.5,1,0,0,0]
  ],
  stonefly:[
    [0,1,0,0,0],[1.46,.57,.47,.02,.08],[2.31,.57,-.11,.08,.08],[3.52,.749,-.07,.08,.11],
    [4.78,.567,-.157,-.012,.12],[5.62,.672,-.06,.194,.14],[6.34,.714,.06,.12,.06],[7.45,.76,-.22,.04,.07],
    [8.73,.726,.19,.04,.11],[9.84,.58,-.12,.01,.09],[10.73,.514,.11,.06,.11],[12.5,1,0,0,0]
  ]
}
