export const pages={
  termite:{
    title:'Termit florydzki',label:'Termit',latin:'Amitermes floridensis',mass:'Ciężar termita',
    story:'Po deszczu samica wylatuje z ziemnego kominka. Ląduje na mokrej glebie, zgina odwłok i odłamuje cztery skrzydła. Zanim błony osiądą, zbliża się samiec. Para rusza w tandemie.',
    focus:{label:'Skrzydła',at:5.41},
    phases:[[0,'Ostatnie krople'],[1.16,'Wylot'],[2.32,'Zakręt'],[3.9,'Lądowanie'],[4.19,'Kroki'],[5.03,'Napięcie odwłoka'],[5.62,'Pierwsza para'],[5.85,'Druga para'],[6.1,'Opad skrzydeł'],[8.54,'Spotkanie'],[8.67,'Tandem']],
    motions:[['Wylot',.713],['Lądowanie',3.31],['Odrzucenie',5.19],['Tandem',8.24]],
    moments:[['Deszcz',.44],['Lot',1.473],['Nasady',4.41],['Skrzydła',5.41],['Opad',6.19],['Czułki',8.33]]
  },
  mayfly:{
    title:'Jętka pospolita',label:'Jętka',latin:'Ephemera vulgata',mass:'Ciężar jętki',
    story:'Samiec jętki wznosi się w roju, rozkłada skrzydła i opada. Na końcu drugiego zejścia środkowy z trzech wyrostków muska wodę. Dwa kręgi rosną, kiedy owad wraca w górę.',
    focus:{label:'Wyrostki',at:6.42},
    phases:[[0,'Rój nad wodą'],[1.04,'Wznoszenie'],[2.45,'Szczyt'],[3.05,'Opad'],[4.21,'Nawrót'],[5.39,'Drugi szczyt'],[5.88,'Zejście'],[6.85,'Dotknięcie wody'],[7.05,'Krople'],[7.31,'Wznoszenie'],[9.29,'Ślizg'],[11.07,'Ostatni nawrót']],
    motions:[['Wznoszenie',.97],['Opad',2.92],['Nawrót',4.06],['Muśnięcie',6.42]],
    moments:[['Oczy',1.17],['Skrzydła',2.33],['Nogi',3.65],['Wyrostki',6.42],['Kręgi',6.95],['Rój',8.62]]
  },
  hawkmoth:{
    title:'Fruczak gołąbek',label:'Fruczak',latin:'Macroglossum stellatarum',mass:'Ciężar fruczaka',
    story:'Fruczak zawisa przed petunią. Rozwija ssawkę i podąża za kołyszącym się kielichem. Cofa się w powietrzu, przyspiesza i sięga po kroplę nektaru z drugiego kwiatu.',
    focus:{label:'Ssawka',at:1.28},
    phases:[[0,'Nalot'],[1.24,'Zawis'],[1.34,'Rozwijanie ssawki'],[2.46,'Pierwszy kwiat'],[4.08,'Wycofanie'],[4.82,'Hamowanie'],[5.16,'Przeskok'],[6.22,'Celowanie'],[7.15,'Drugi kwiat'],[9.01,'Zwijanie ssawki'],[9.79,'Odlot']],
    motions:[['Zawis',.94],['Nektar',2.03],['Lot w tył',3.85],['Przeskok',4.98]],
    moments:[['Ssawka',1.28],['Kielich',2.35],['Zwinięcie',4.01],['Wachlarz',5.14],['Kropla',6.82],['Odwrót',8.94]]
  },
  spoonwing:{
    title:'Nemoptera iberyjska',label:'Nemoptera',latin:'Nemoptera bipennis',mass:'Ciężar wstęg',
    story:'Nemoptera ląduje na baldachu białych kwiatów i sięga po pyłek. Gdy się wybija, łodyga się prostuje, a dwie skręcone wstęgi płyną za owadem po szerokim łuku.',
    focus:{label:'Wstęgi',at:7.18},
    phases:[[0,'Podejście'],[2.45,'Lądowanie'],[3.04,'Kroki po baldachu'],[4.37,'Zbieranie pyłku'],[5.46,'Przysiad'],[6.05,'Wybicie'],[6.39,'Wznoszenie'],[7.18,'Skręt'],[9.94,'Wyprost wstęg'],[10.92,'Odlot']],
    motions:[['Start',5.51],['Lądowanie',1.72],['Lot',6.73],['Chodzenie',2.93]],
    moments:[['Hamowanie',2.03],['Baldach',2.39],['Czułki',3.79],['Kwiat',4.49],['Pyłek',5.99],['Wstęgi',7.18]]
  }
}

export const tracks={
  termite:[
    [0,1,0,0,0],[.876,.741,.397,.052,.096],[1.53,.842,.178,.174,.017],[2.43,.883,.147,.046,.078],
    [3.51,.826,.317,.021,.036],[4.32,.587,.692,.014,.021],[5.16,.562,.813,.078,.073],
    [5.66,.714,.657,.146,.094],[6.21,.935,.354,.167,.043],[6.87,.957,.099,.016,.088],
    [7.62,.889,-.417,.017,.041],[8.46,.536,.119,-.011,.053],[9.77,.713,.074,.073,.064],
    [10.64,.718,-.063,.089,.073],[11.52,.724,.118,.016,.044],[13.6,1,0,0,0]
  ],
  mayfly:[
    [0,1,0,0,0],[.97,.813,.256,.087,.013],[1.68,.431,1.003,.252,.108],
    [2.41,.648,.664,.146,.069],[3.22,.722,.413,.139,.058],[3.83,.493,1.207,-.038,.067],
    [4.67,.787,.29,.118,.049],[5.41,.872,-.175,.041,-.056],[6.26,.899,.182,.026,.089],
    [6.82,.822,-.423,-.204,.088],[7.09,.796,-.59,-.454,.098],[7.58,.889,-.112,-.209,.056],
    [8.52,.823,.392,.11,.041],[9.32,.977,.149,.143,.024],[10.78,.811,-.319,.046,.006],
    [11.84,.846,.198,.214,.029],[13.1,1,0,0,0]
  ],
  hawkmoth:[
    [0,1,0,0,0],[.94,.927,.075,-.073,0],[1.53,.633,.313,-.23,.017],[2.43,.588,.539,-.338,.078],
    [3.51,.556,.532,-.332,.036],[4.32,.742,.208,-.021,.021],[5.16,.821,-.603,.078,-.196],
    [5.82,.869,.039,-.108,.073],[6.42,.911,-.041,-.267,.043],[7.13,.53,.821,-.443,.088],
    [8.14,.544,.795,-.462,.041],[9.11,.682,.604,-.352,.053],[9.77,.883,-.304,-.218,.064],
    [10.64,.886,-.063,.089,.073],[11.52,.977,.118,.016,.044],[12.6,1,0,0,0]
  ],
  spoonwing:[
    [0,1,0,0,0],[1.33,.917,.081,.11,-.14],[2.43,.842,.535,.027,.014],
    [3.03,.522,.931,.039,.127],[3.91,.422,1.119,.018,.151],[4.65,.463,1.386,.048,.118],
    [5.26,.677,1.027,.066,.132],[6.06,.891,.292,.033,.091],[6.68,.953,.253,.143,.073],
    [7.17,.942,-.083,.043,-.232],[7.87,.937,.316,-.084,-.293],[8.46,.931,.37,.041,.045],
    [9.03,.921,.184,.078,.164],[10.1,.873,-.292,.123,.131],[11.45,.966,.083,0,.063],[12.35,1,0,0,0]
  ]
}
