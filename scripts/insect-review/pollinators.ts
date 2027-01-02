export const pages={
  bumblebee:{
    label:'Trzmiel',latin:'Bombus terrestris',mass:'Ciężar trzmiela',
    story:'Trzmiel chwyta kwiat i wprawia go w drgania. Dwa obłoczki pyłku osiadają na futerku. Przy starcie łodyga odbija, a ciężkie koszyczki wychylają się na zakręcie.',
    phases:[[0,'Rozkwit'],[.72,'Podejście'],[2.332,'Lądowanie'],[2.51,'Chodzenie'],[4.13,'Drgania'],[5.22,'Drugi obłok'],[6.173,'Przysiad'],[6.673,'Wybicie'],[7.66,'Zakręt'],[10.11,'Odlot']],
    motions:[['Start',6.01],['Lądowanie',1.53],['Lot',6.97],['Chodzenie',2.44]],
    moments:[['Ugięcie',2.16],['Chwyt',3.53],['Drgania',4.08],['Drugi obłok',5.18],['Odbicie',6.46],['Ciężkie nogi',7.55]]
  },
  masonbee:{
    label:'Murarka',latin:'Osmia bicornis',mass:'Ładunek pyłku',
    story:'Murarka kołysze odwłokiem nad pręcikami i zgarnia pyłek w rudą szczoteczkę na spodzie ciała. Z kwiatka podrywa się tyłem, hamuje w powietrzu i zmienia kierunek.',
    phases:[[0,'Rozkwit'],[.78,'Podejście'],[2.664,'Lądowanie'],[2.81,'Chodzenie'],[4.03,'Szczotkowanie'],[5.24,'Ostatni ruch'],[5.683,'Przed startem'],[6.183,'Cofnięcie'],[6.92,'Zwrot'],[10.11,'Odlot']],
    motions:[['Start',5.67],['Lądowanie',1.94],['Lot',6.37],['Chodzenie',2.74]],
    moments:[['Różki',2.54],['Kroki',3.08],['Szczoteczka',4.05],['Naładowany odwłok',5.23],['Cofnięcie',6],['Zwrot',6.81]]
  },
  carpenter:{
    label:'Zadrzechnia',latin:'Xylocopa violacea',mass:'Ciężar zadrzechni',
    story:'Zadrzechnia schyla głowę po nektar. Zanim oderwie się od kwiatu, szerokie skrzydła poruszają płatkami. W zawisie fiolet na błonach zmienia się z każdym uderzeniem.',
    phases:[[0,'Rozkwit'],[.71,'Podejście'],[2.451,'Lądowanie'],[2.68,'Chodzenie'],[4.09,'Nektar'],[5.48,'Wachlowanie'],[6.413,'Wybicie'],[7.08,'Zawis'],[8.12,'Przelot'],[10.11,'Odlot']],
    motions:[['Start',5.47],['Lądowanie',1.71],['Lot',6.9],['Chodzenie',2.65]],
    moments:[['Żuwaczki',2.3],['Kroki',3.1],['Nektar',4.21],['Podmuch',5.55],['Wybicie',6.24],['Fiolet skrzydeł',7.22]]
  },
  asianhornet:{
    label:'Szerszeń azjatycki',latin:'Vespa velutina',mass:'Ciężar szerszenia',
    story:'Szerszeń bada przestrzeń przed sobą, rusza z trzciny i zawisa nad swoim odbiciem. Po krótkim nurkowaniu żółte stopy przecinają taflę. Skrzydła wyrywają ciało w górę.',
    phases:[[0,'Podejście'],[1.762,'Lądowanie'],[2.05,'Chodzenie'],[3.11,'Obserwacja'],[3.935,'Wybicie'],[4.86,'Zawis'],[5.887,'Nurkowanie'],[6.593,'Dotyk wody'],[6.912,'Wznoszenie'],[11.29,'Odlot']],
    motions:[['Start',3.37],['Lądowanie',.95],['Lot',4.21],['Chodzenie',2]],
    moments:[['Złożenie',1.73],['Obserwacja',3],['Zawis',5.12],['Nurkowanie',5.82],['Żółte stopy',6.48],['Wznoszenie',6.84]]
  },
  yellowjacket:{
    label:'Osa',latin:'Vespula germanica',mass:'Ciężar osy',
    story:'Osa przeciąga czułki przez przednie nogi i zrywa się z liścia. W niskim przelocie muska wodę raz jedną, raz drugą stopą. Po każdym dotknięciu zostaje osobna fontanna kropel.',
    phases:[[0,'Podejście'],[2.079,'Lądowanie'],[2.265,'Chodzenie'],[2.98,'Czyszczenie czułków'],[3.841,'Wybicie'],[5.406,'Nurkowanie'],[6.374,'Pierwszy dotyk'],[6.78,'Drugi dotyk'],[6.956,'Zwrot'],[11.29,'Odlot']],
    motions:[['Start',3.35],['Lądowanie',1.28],['Lot',4.12],['Chodzenie',2.19]],
    moments:[['Przysiad',1.95],['Kroki',2.37],['Czułki',2.96],['Pierwszy dotyk',6.18],['Drugi dotyk',6.67],['Unik',7.02]]
  },
  paperwasp:{
    label:'Klecanka',latin:'Polistes dominula',mass:'Ciężar klecanki',
    story:'Klecanka stawia długie nogi na trzcinie. W locie stopy zwisają pod ciałem i z opóźnieniem podążają za każdym przechyłem. Nad wodą rysują dwie łukowate smugi.',
    phases:[[0,'Podejście'],[1.638,'Lądowanie'],[1.934,'Chodzenie'],[3.723,'Rozkładanie skrzydeł'],[4.378,'Wybicie'],[5.08,'Zwis nóg'],[5.91,'Podejście do wody'],[7.016,'Początek łuku'],[8.132,'Drugie odbicie'],[11.29,'Odlot']],
    motions:[['Start',3.68],['Lądowanie',.79],['Lot',4.68],['Chodzenie',1.9]],
    moments:[['Wysoki krok',2.2],['Skrzydła',3.72],['Długie nogi',4.93],['Pierwsza smuga',6.85],['Dwa łuki',7.41],['Odbicie',8]]
  }
}

// Offsets follow the insect in the unmirrored frame. All tracks leave
// room for the distal wing and the rebound of the support at takeoff.
export const tracks={
  bumblebee:[
    [0,1,0,0,0],[1.24,.863,-.08,.21,.08],[1.85,.877,-.12,.33,.15],
    [2.27,.84,-.185,.147,.152],[2.84,.674,-.172,-.156,.22],
    [3.65,.638,-.136,-.136,.16],[4.48,.69,-.21,-.062,.17],[5.41,.708,-.121,-.081,.19],
    [6.31,.82,-.03,.061,.16],[6.98,.891,.07,.29,.12],[7.65,.861,.08,.28,.21],
    [8.52,.917,-.19,.24,.15],[9.63,.903,.155,.25,.021],[10.78,.942,0,0,0],[11.6,1,0,0,0]
  ],
  masonbee:[
    [0,1,0,0,0],[1.31,.793,.02,.216,.13],[1.85,.776,-.036,.357,.182],
    [2.58,.736,-.126,.19,.146],[3.08,.567,-.107,-.223,.174],[3.58,.565,-.093,-.206,.201],
    [4.23,.634,.106,-.112,.044],[4.83,.646,.121,-.077,.063],[5.38,.656,.137,-.084,.097],[5.87,.761,-.081,.026,.072],
    [6.07,.807,-.06,.08,.072],[6.58,.839,-.29,.17,.072],[7.63,.808,.13,.23,.184],
    [8.68,.78,-.127,.18,.124],[9.61,.798,.078,.164,.03],[10.78,.899,0,0,0],[11.6,1,0,0,0]
  ],
  carpenter:[
    [0,1,0,0,0],[1.42,.911,-.161,.32,.13],[2.24,.887,-.17,.303,.121],
    [2.94,.671,-.118,-.116,.153],[3.73,.669,-.142,-.142,.181],[4.28,.678,-.136,-.037,.211],
    [5.15,.783,-.123,.042,.186],[5.73,.878,-.026,.196,.13],[6.67,.889,.012,.293,.123],
    [7.6,.89,-.04,.379,.135],[8.65,.897,-.08,.28,.103],[9.56,.934,.06,.267,.02],
    [10.71,.971,0,0,0],[11.6,1,0,0,0]
  ],
  asianhornet:[
    [0,1,0,0,0],[1.51,.913,-.23,.32,-.49],[1.81,.829,-.16,.206,-.36],
    [2.12,.775,-.137,-.036,-.119],[2.76,.67,.18,-.101,.018],[3.26,.693,.148,-.019,.05],
    [3.78,.802,0,.061,.041],[4.41,.864,-.107,.12,.17],[5.52,.91,0,.216,-.179],
    [6.16,.894,-.178,.251,.04],[6.71,.822,-.271,.21,.152],[7.43,.903,.09,.263,.151],
    [8.61,.87,.129,.247,.131],[9.74,.884,.067,.175,.1],[11.65,.91,0,.176,0],[12.73,1,0,0,0]
  ],
  yellowjacket:[
    [0,1,0,0,0],[1.84,.827,-.23,.22,-.47],[2.13,.774,-.24,.138,-.32],
    [2.37,.657,-.12,-.125,-.16],[2.79,.702,.196,-.042,.038],[3.16,.699,.19,-.061,.046],
    [3.64,.702,.069,-.051,.053],[4.36,.812,-.115,.127,.1],[5.4,.829,-.017,.143,-.198],
    [5.96,.837,-.193,.392,.047],[6.407,.826,-.314,.279,.134],[6.911,.86,-.239,.299,.129],
    [7.87,.877,.168,.344,.206],[8.66,.814,.11,.17,.12],[9.78,.856,.035,.204,.126],
    [11.71,.881,.07,.254,0],[12.73,1,0,0,0]
  ],
  paperwasp:[
    [0,1,0,0,0],[1.38,.849,-.25,.36,-.47],[1.69,.811,-.263,.187,-.31],
    [2.34,.717,-.171,.051,-.144],[2.98,.667,-.066,-.034,.061],[4.08,.784,-.033,.056,.052],
    [4.88,.84,-.142,.096,.071],[5.94,.863,0,.256,-.186],[6.68,.839,-.197,.168,.041],
    [7.192,.861,-.293,.381,.119],[7.676,.872,-.306,.429,.146],[8.217,.889,.129,.23,.19],
    [8.938,.839,.079,.161,.174],[9.64,.889,.109,.214,.049],[11.61,.894,0,.173,0],[12.73,1,0,0,0]
  ]
}
