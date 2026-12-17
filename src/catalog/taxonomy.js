// Catalogue tags refer to the events in the brief, independently of editable
// colours, speed, or size. Ranges include both ends, with one row per family.
function expand(list) {
  const values = new Set()
  for (const token of list.trim().split(/\s+/)) {
    const [a,b=a] = token.split('-').map(Number)
    for (let id=a; id<=b; ++id) values.add(id)
  }
  return values
}

// Long-lived fields, weather, sustained casts, trails and status indicators.
// Impacts, telegraphs, activation and cancellation animations are one-shots.
const sustained = expand(`
  8 15 20-26 32-33 35-37 39 43 48 50
  51-73 75-82 84-91 94-99
  101 103-121 123 127 129-132 134 136-143 146-150
  151-166 168-176 180-187 189-194 199-200
  201 203-208 211-214 222-225 227 230 232-234 239 241 244
  280-285 289
  368
  405-407 410 412 414 417 420-425 427-429 431-435 439 442 445
  456-457 459-461 465 467-473 477 479-480 482 485 487 490 492-495 499-500
  504-505 508-510 513 518-520 522 524 528-529 532 536-537 539-540 545 550
  553 555 559 562 564 566 570 572 574-576 579 581 583-584 589 591-593 595 599
  604-605 607 609-613 615-616 618-619 621-624 626-628 630-634 638 640 642 644 648-650
  654-657 659-662 664-665 668-669 671 673 678 680 682-684 687-689 691-692 695 697-698
  704 706 708-710 714-715 718-721 723-724 728 732-733 735 737-740 744-746 750
  753-754 759-761 763-765 767-768 770 772-773 775-777 779 783-786 789-790 793-794 796 798-800
  801-819 824-825 827-831 833-835 837-843 846-850
  859-864 866 868 885 890-892 897
  901-949
  984-986 991 993-995
`)

// A material or magic school is assigned by the source of the effect.
// Splashes, for example, can represent molten metal, water, blood or acid.
const elements = new Array(1001)
const tags = {
  Fire:`
    12-13 24 49 69-70 118-119 127 131-132 147 157 181-182
    201-208 221-223 233 245 269 281 308 327 357 361 373 375-377 380-381 384 400-450
    806 830 840 854 862 871 883 901 934 944 948 956 963 968 975 991 998
  `,
  Water:`
    5-6 19-20 22 35 43-45 51-56 63 76 97 123 126 140 148
    151-156 159-179 187-188 190 193-195 198-200 210 340 391 398
    601-613 644-645 649 810 857 872 929-930
  `,
  Air:`
    29-30 40 42 66 75 86-87 91 96 101-102 106 108 113 115 117 121-122 125
    133-135 139 145-146 149-150 211-213 248-249 253 257 264-265 268 277 295 350 362 365 389 399
    809 824 846 874 936 938 942 966 993
  `,
  Earth:`
    1-4 16-18 27-28 33-34 36 38-39 41 47 50 67-68 116 128 189 215-216 220 225
    238 241 250 259 306 321 324-326 337 342 370-372 551-563 579-584 587-589 596-599
    813 842 858 873
  `,
  Ice:`
    7-9 21 25 57-62 88 93 124 129 196-197 246 270 282 307 328 341 358 386 451-500
    807 814 904-905 935 957 976
  `,
  Lightning:`
    73-74 99 271 283 329 359 501-550 586 700 808 853 906-907 958
  `,
  Light:`
    77-80 90 92 219 239 243 274 284 287 297 317 320 322 332 336 363 383 575 639 657 697 701-750
    805 817-818 828 847 870 918 932 937 940 954 959 973 977 982 984 986-989 994 996-997 999-1000
  `,
  Shadow:`
    31 48 94 229 244 275 285 304-305 333 367 751-800 811 815 825 849
    852 856 864 869 884 895 897 910-911 922 924 933 945 955 961 974 978-981
  `,
  Arcane:`
    89 120 130 158 184 226 228 242 276 286 292-293 298 334-335 345 348-349
    651-656 658 667-692 694-696 699 801-804 819-823 826 829 831-832 834-835 838-839
    841 843-845 848 850-851 859 861 865-868 875-879 886-894 896 899-900
    908-909 912-914 916-917 919-920 926-927 931 941 943 947 949-950 964 967 969-972 983 985 990 992 995
  `,
  Nature:`
    10-11 26 46 64 103-105 107 109-112 114 136 142-144 180 217-218 224 227 235-237
    247 294 313 315 319 343 366 369 388 396-397 564-574 577-578 590-595 600
    816 827 833 836 855 863 880-881 915 962
  `,
  Metal:`
    32 37 137 183 192 209 214 230-231 234 240 251-252 254-256 258 260-263 266-267 288-291
    296 299-300 311-312 314 316 318 338-339 344 347 351-356 364 368 374 378-379 382 390 392-395
    585 648 837 921 923 946 953
  `,
  Cosmos:`
    81-85 95 100 138 278 659-666 693 698 860 885 898 951-952 960 965
  `,
  Poison:`
    15 72 98 141 185-186 232 272 279-280 309-310 330-331 360 385 387 576 625-638 640 646-647 903 925
  `,
  Blood:`
    14 23 65 71 191 273 301-303 323 346 614-624 641-643 650 812 882 902 928 939
  `
}
for (const [name, ids] of Object.entries(tags)) for (const id of expand(ids)) elements[id]=name

// Seconds on the emitter clock. The caller applies energy and rate once.
// Continuous systems with independent particle ages use a sampling window.
function period(e, loop) {
  const {id,kind,seed=id}=e
  const hash=n=>{const x=Math.sin(68.138*n+seed*.671)*31337.375;return x-Math.floor(x)}
  const classic=e.style==='stylized'||(e.style==='toon'||e.style==='cartoon')
  const is=(...ids)=>ids.includes(id)
  if(kind==='slash'||is(254,255,261,296))return is(258,259,260)?1.74:1.28+hash(22)*.39
  if(kind==='projectile'||is(356,391))return 2.32+hash(47)*.44
  if(kind==='meteor')return 1.39+hash(23)
  if(kind==='nova'||kind==='implosion')return is(952,1000,663)?3.1:2.13
  if(kind==='quake'||kind==='crack')return 3.66
  if(kind==='shield')return 1/.41
  if(kind==='crystals'||kind==='vines'||kind==='wall')return 1/.18
  if(kind==='steps')return 1/.36
  if(kind==='shards')return is(120,584,643)?1/.19:1/.64
  if(kind==='splash')return classic?1/.79:1/(is(44,162,340,606)?.56:.71)
  if(kind==='ripple')return 1/.61
  if(kind==='wave')return classic?1/.47:2*Math.PI/1.74
  if(kind==='burst')return classic?1/.67:is(375,376,377)?1.7:id===418?1.48:2.86
  if(kind==='dust')return is(67,116,581)?1/.224:classic?1/.75:1/.57
  if(kind==='sparks'&&is(37,209,230,289,299,311,314,316,339,344,394,523,973))return 1/1.29
  if(kind==='bolt')return classic?6/7:(id===958?12:loop?8:is(501,502,517,329,533,853)?2:4)/3.85
  if(kind==='portal')return classic?3.8:1/.284
  if(kind==='orb')return id===990?1/.43:1/.41
  if(kind==='beam'&&is(409,701,870,711,982,869))return 2*Math.PI/3.1
  if(id===868)return 3.7
  if(kind==='smoke')return 1/.224
  if(kind==='wind'||kind==='leaves')return loop?5:is(30,145,264,295,548)?.84:2
  if(kind==='trail')return loop?4:is(29,31,312,521,851)?.72:2*Math.PI/3
  if(kind==='stars'||kind==='sparks')return loop?4:.92
  if(kind==='heal')return 2.3
  if(kind==='vortex')return loop?6:3.6
  if(id>=951&&id<=965)return 4.5
  return loop?5:2.4
}

export function classify(e) {
  const loop=sustained.has(e.id)
  const scaleTag=e.size<=.8?'small':e.size>=1.12?'epic':'medium'
  return {loop,duration:period(e,loop),scaleTag,inspiration:'Originals',element:elements[e.id]}
}
