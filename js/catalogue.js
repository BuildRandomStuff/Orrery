// =====================================================================
// ORRERY · the catalogue
// Spacecraft and moons: JPL Horizons, taken 28 Dec 2026. Small bodies: JPL Small-Body Database.
// Planets: JPL approximate elements (valid 1800-2050). Satellites: CelesTrak, epoch 28 Dec 2026 00:00 UTC.
// =====================================================================
window.CAT = (() => {
const SNAP = 2461402.5;   // JD of the spacecraft / moon / satellite snapshot

// name, a, e, i, L, long.peri, node  then rates per century, radius km, colour index, spin axis tilt note
const PLANETS = [
 ['mercury','MERCURY',0.38709927,0.20563593,7.00497902,252.25032350,77.45779628,48.33076593, 0.00000037,0.00001906,-0.00594749,149472.67411175,0.16047689,-0.12534081,2440,6],
 ['venus','VENUS',0.72333566,0.00677672,3.39467605,181.97909950,131.60246718,76.67984255, 0.00000390,-0.00004107,-0.00078890,58517.81538729,0.00268329,-0.27769418,6052,7],
 ['earth','EARTH',1.00000261,0.01671123,-0.00001531,100.46457166,102.93768193,0, 0.00000562,-0.00004392,-0.01294668,35999.37244981,0.32327364,0,6378,8],
 ['mars','MARS',1.52371034,0.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891, 0.00001847,0.00007882,-0.00813131,19140.30268499,0.44441088,-0.29257343,3396,9],
 ['jupiter','JUPITER',5.20288700,0.04838624,1.30439695,34.39644051,14.72847983,100.47390909, -0.00011607,-0.00013253,-0.00183714,3034.74612775,0.21252668,0.20469106,71492,10],
 ['saturn','SATURN',9.53667594,0.05386179,2.48599187,49.95424423,92.59887831,113.66242448, -0.00125060,-0.00050991,0.00193609,1222.49362201,-0.41897216,-0.28867794,60268,11],
 ['uranus','URANUS',19.18916464,0.04725744,0.77263783,313.23810451,170.95427630,74.01692503, -0.00196176,-0.00004397,-0.00242939,428.48202785,0.40805281,0.04240589,25559,12],
 ['neptune','NEPTUNE',30.06992276,0.00859048,1.77004347,-55.12002969,44.96476227,131.78422574, 0.00026291,0.00005105,0.00035372,218.45945325,-0.32241464,-0.00508664,24764,13],
];
const PTXT = {
 mercury:['ROCKY PLANET','The smallest planet, and the fastest: one trip around the Sun takes 88 days. BepiColombo entered orbit here on 21 Nov 2026.'],
 venus:['ROCKY PLANET','Hotter than an oven under crushing cloud. Spins backwards, and so slowly that its day is longer than its year.'],
 earth:['HOME','You are here. Open EARTH to see what is orbiting overhead.'],
 mars:['ROCKY PLANET','Cold desert with the tallest volcano known. Curiosity and Perseverance are on the surface; MMX and the twin ESCAPADE craft are on their way.'],
 jupiter:['GAS GIANT','More massive than all the other planets combined. Juno has been in orbit since 2016; Europa Clipper arrives in 2030 and JUICE in 2031.'],
 saturn:['GAS GIANT','Rings of ice hundreds of thousands of km across and mostly just tens of metres thick. Cassini orbited here from 2004 to 2017.'],
 uranus:['ICE GIANT','Tipped on its side, so its poles take turns facing the Sun for decades. Voyager 2 is the only craft to have visited, in 1986.'],
 neptune:['ICE GIANT','The windiest planet. One orbit takes 165 years. Voyager 2 flew past in 1989 and nothing has been back.'],
};

// id, name, kind, e, q AU, i, node, arg peri, T peri (JD), radius km or 0, tag, text, [valid from JD, to JD]
const SMALL = [
 ['1i',"1I/'OUMUAMUA",'visitor',1.20113,0.2559,122.742,24.597,241.811,2458006.0,0.1,'INTERSTELLAR OBJECT','The first visitor ever seen from another star system, spotted on 19 Oct 2017 when it was already on its way out. Small, reddish and oddly elongated.'],
 ['2i','2I/BORISOV','visitor',3.35648,2.0065,44.053,308.148,209.124,2458826.1,0.2,'INTERSTELLAR COMET','Found by amateur astronomer Gennadiy Borisov on 30 Aug 2019. The first interstellar comet with an obvious tail.'],
 ['3i','3I/ATLAS','visitor',6.12347,1.3520,175.240,323.025,128.797,2460977.9,1,'INTERSTELLAR COMET','Found on 1 Jul 2025, it rounded the Sun that October and passed Jupiter in March 2026. The fastest of the three, and never coming back.'],
 ['ceres','CERES','dwarf',0.07969,2.5452,10.588,80.249,73.294,2461599.8,470,'DWARF PLANET','The largest thing in the asteroid belt. Its bright spots are salt left behind by brine.'],
 ['pluto','PLUTO','dwarf',0.25184,29.6187,17.148,110.292,113.709,2447812.1,1188,'DWARF PLANET','Nitrogen glaciers, water-ice mountains and a moon half its own width. Visited once, by New Horizons in 2015.'],
 ['eris','ERIS','dwarf',0.43824,38.1627,43.926,36.005,150.795,2545407.7,1163,'DWARF PLANET','Slightly more massive than Pluto. Its discovery is the reason Pluto was reclassified.'],
 ['haumea','HAUMEA','dwarf',0.19444,34.6875,28.208,121.786,240.691,2500416.6,780,'DWARF PLANET','Spins in under four hours, fast enough to stretch it into an egg. It has a ring.'],
 ['makemake','MAKEMAKE','dwarf',0.15889,38.3302,29.028,79.295,297.092,2408158.7,715,'DWARF PLANET','A bright, frosty world in the Kuiper Belt with at least one small moon.'],
 ['gonggong','GONGGONG','dwarf',0.50425,33.1491,30.899,336.838,206.623,2399252.7,615,'DWARF PLANET CANDIDATE','One of the reddest large objects known beyond Neptune.'],
 ['quaoar','QUAOAR','dwarf',0.03520,41.6371,7.992,188.919,163.209,2480516.4,545,'DWARF PLANET CANDIDATE','Has a ring much farther out than theory said a ring could survive.'],
 ['orcus','ORCUS','dwarf',0.22052,30.6933,20.557,268.405,73.568,2504046.1,455,'DWARF PLANET CANDIDATE','Shares Pluto\u2019s rhythm with Neptune, but on the opposite side of the Sun.'],
 ['sedna','SEDNA','dwarf',0.85988,76.1846,11.925,144.506,311.099,2479264.8,500,'DETACHED OBJECT','One lap takes more than ten thousand years. It reaches its closest point to the Sun around 2076.'],
 ['vesta','VESTA','asteroid',0.09020,2.1484,7.144,103.701,151.469,2460901.6,263,'ASTEROID','Second-largest body in the belt, with a giant impact basin at its south pole. Dawn orbited it in 2011 and 2012.'],
 ['pallas','PALLAS','asteroid',0.23070,2.1306,34.933,172.887,310.970,2461695.0,256,'ASTEROID','Its steep orbit makes it one of the hardest large asteroids to reach.'],
 ['hygiea','HYGIEA','asteroid',0.10671,2.8147,3.830,283.120,312.424,2461813.2,217,'ASTEROID','Nearly round, and the fourth-largest body in the belt.'],
 ['psyche16','16 PSYCHE','asteroid',0.13493,2.5309,3.099,149.975,230.033,2460795.5,111,'METAL-RICH ASTEROID','Target of the Psyche spacecraft, due to arrive in 2029.'],
 ['eros','EROS','asteroid',0.22288,1.1332,10.829,304.268,178.918,2461088.8,8,'NEAR-EARTH ASTEROID','The first asteroid ever orbited and landed on, by NEAR Shoemaker in 2000 and 2001.'],
 ['apophis','APOPHIS','asteroid',0.19115,0.7461,3.341,203.894,126.680,2461042.9,0.17,'NEAR-EARTH ASTEROID','On 13 Apr 2029 it passes closer to Earth than our TV satellites. It will miss.',[2457000,2462240]],
 ['bennu','BENNU','asteroid',0.20375,0.8969,6.035,2.061,66.223,2455439.1,0.24,'NEAR-EARTH ASTEROID','OSIRIS-REx brought a sample of it back to Earth in September 2023.'],
 ['didymos','DIDYMOS','asteroid',0.38312,1.0133,3.414,72.986,319.581,2461412.3,0.38,'DOUBLE ASTEROID','NASA\u2019s DART hit its little moon Dimorphos in 2022 to test deflection. ESA\u2019s Hera arrived in November 2026 to study the result.'],
 ['ryugu','RYUGU','asteroid',0.19107,0.9634,5.866,251.290,211.609,2461118.3,0.45,'NEAR-EARTH ASTEROID','Hayabusa2 returned samples from it in 2020.'],
 ['kamo','KAMO\u02BBOALEWA','asteroid',0.10224,0.8985,7.803,65.593,304.363,2461319.0,0.02,'QUASI-SATELLITE OF EARTH','Keeps pace with Earth as we both circle the Sun. China\u2019s Tianwen-2 reached it in July 2026.'],
 ['phaethon','PHAETHON','asteroid',0.88967,0.1403,22.311,265.099,322.300,2461285.6,2.7,'NEAR-EARTH ASTEROID','Source of the Geminid meteors every December.'],
 ['chiron','CHIRON','asteroid',0.37977,8.4875,6.931,209.296,339.288,2468559.4,100,'CENTAUR','Part asteroid, part comet, drifting between Saturn and Uranus.'],
 ['arrokoth','ARROKOTH','asteroid',0.03556,42.4862,2.451,159.038,188.851,2475741.4,9,'KUIPER BELT OBJECT','Two lobes gently stuck together. New Horizons flew by on 1 Jan 2019: the most distant object ever visited.'],
 ['halley','1P/HALLEY','comet',0.96794,0.5749,162.191,59.099,112.241,2446470.0,5.5,'COMET','Already past the far end of its orbit and falling back toward us. Next seen in 2061.'],
 ['encke','2P/ENCKE','comet',0.84709,0.3392,11.343,334.014,187.281,2460240.1,2.4,'COMET','Laps the Sun every 3.3 years, one of the shortest periods of any bright comet.'],
 ['67p','67P/CHURY\u2013GERASIMENKO','comet',0.64091,1.2433,7.040,50.136,12.798,2457247.6,2,'COMET','Rosetta orbited it from 2014 to 2016 and set the Philae lander down on it.'],
 ['tempel','55P/TEMPEL\u2013TUTTLE','comet',0.90555,0.9764,162.487,235.271,172.500,2450872.6,1.8,'COMET','Leaves the dust that becomes the Leonid meteors.'],
 ['halebopp','HALE\u2013BOPP','comet',0.99498,0.8905,89.288,282.733,130.415,2450537.1,30,'COMET','The great comet of 1997, visible to the naked eye for 18 months.'],
];

// The five that are leaving. s = JD-2440000, x, y, z (ecliptic J2000, AU); st = state at SNAP, AU and AU/day
const PROBES = [
 {id:'v1',name:'VOYAGER 1',tag:'INTERSTELLAR SPACECRAFT',launch:'5 SEP 1977',status:'CARRIER SIGNAL ONLY',
  txt:'The farthest thing people have ever made, in interstellar space since 2012. It passed one light-day from Earth on 18 Nov 2026. NASA reports no science or engineering data since 14 Nov 2026; the carrier signal still arrives and the team is working on it.',
  ahead:'IN ABOUT 40,000 YEARS IT PASSES 1.6 LIGHT-YEARS FROM THE STAR GLIESE 445.',
  st:[-32.268200,-137.51639,99.494912,-0.0011948551,-0.0078612686,0.0056779285],
  s:'3395,0.98,-0.24,0;3445,0.97,0.84,0.02;3495,0.59,1.67,0.03;3545,0.12,2.27,0.04;3595,-0.36,2.72,0.05;3645,-0.84,3.08,0.05;3695,-1.29,3.37,0.05;3745,-1.72,3.6,0.05;3795,-2.13,3.79,0.05;3845,-2.53,3.95,0.05;3895,-2.9,4.08,0.06;3945,-3.31,4.16,0.06;3995,-3.92,3.84,0.09;4045,-4.49,3.5,0.12;4095,-5.05,3.15,0.15;4145,-5.59,2.79,0.17;4195,-6.12,2.42,0.2;4245,-6.62,2.04,0.23;4295,-7.11,1.66,0.25;4345,-7.59,1.28,0.28;4395,-8.06,0.89,0.3;4445,-8.51,0.51,0.33;4495,-8.96,0.12,0.35;4545,-9.39,-0.27,0.38;4595,-9.64,-0.73,0.65;4606,-9.68,-0.84,0.73;6067,-13,-14.2,10.4;7528,-15.2,-26.7,19.4;8989,-17.1,-38.7,28.1;10450,-19,-50.6,36.7;11911,-20.8,-62.4,45.2;13372,-22.6,-74,53.6;14833,-24.4,-85.7,62;16294,-26.2,-97.2,70.4;17755,-27.9,-108.8,78.7;19216,-29.7,-120.3,87.1;20677,-31.4,-131.8,95.4'},
 {id:'v2',name:'VOYAGER 2',tag:'INTERSTELLAR SPACECRAFT',launch:'20 AUG 1977',status:'ACTIVE \u00b7 3 INSTRUMENTS',
  txt:'The only craft to visit all four giant planets, and still the only one to reach Uranus and Neptune. It crossed into interstellar space in November 2018 and is expected to reach one light-day in 2035.',
  ahead:'IN ABOUT 40,000 YEARS IT PASSES 1.7 LIGHT-YEARS FROM THE STAR ROSS 248.',
  st:[40.103908,-105.93906,-90.278446,0.0024277651,-0.0053943566,-0.0065352287],
  s:'3380,0.89,-0.47,0.01;3490,0.61,1.6,0.14;3600,-0.44,2.66,0.17;3710,-1.45,3.21,0.16;3820,-2.33,3.48,0.14;3930,-3.11,3.59,0.12;4040,-3.78,3.59,0.08;4150,-4.76,3.06,0.12;4260,-5.69,2.31,0.17;4370,-6.53,1.52,0.22;4480,-7.29,0.72,0.27;4590,-7.99,-0.09,0.31;4700,-8.62,-0.9,0.35;4810,-9.22,-1.71,0.4;4920,-9.22,-2.85,0.39;5030,-8.95,-4.1,0.37;5140,-8.64,-5.34,0.34;5250,-8.31,-6.56,0.31;5360,-7.94,-7.76,0.28;5470,-7.56,-8.95,0.25;5580,-7.16,-10.11,0.22;5690,-6.75,-11.25,0.19;5800,-6.32,-12.4,0.16;5910,-5.89,-13.5,0.13;6020,-5.45,-14.6,0.1;6130,-5.01,-15.6,0.07;6240,-4.56,-16.7,0.04;6350,-4.11,-17.8,0.01;6460,-3.64,-18.8,-0.02;6570,-2.83,-19.8,0.02;6680,-2.01,-20.7,0.06;6790,-1.2,-21.6,0.1;6900,-0.38,-22.5,0.15;7010,0.43,-23.5,0.19;7120,1.24,-24.4,0.23;7230,2.06,-25.3,0.27;7340,2.87,-26.2,0.31;7450,3.68,-27.1,0.35;7560,4.5,-28,0.4;7670,5.31,-28.9,0.44;7780,6.04,-29.7,0.36;7890,6.34,-30.4,-0.39;7952,6.5,-30.8,-0.81;9413,10.33,-39.6,-10.78;10874,14.1,-48.1,-20.7;12335,17.8,-56.3,-30.5;13796,21.4,-64.5,-40.2;15257,25.1,-72.5,-49.9;16718,28.6,-80.5,-59.5;18179,32.2,-88.5,-69.2;19640,35.8,-96.4,-78.7'},
 {id:'p10',name:'PIONEER 10',tag:'DEEP SPACE \u00b7 SILENT',launch:'2 MAR 1972',status:'LAST HEARD JAN 2003',
  txt:'First through the asteroid belt and first past Jupiter. Its last faint signal arrived on 23 Jan 2003. It is coasting in the opposite direction to the Voyagers, so its place here is calculated, not measured.',
  ahead:'HEADED ROUGHLY FOR ALDEBARAN, TWO MILLION YEARS AWAY.',
  st:[24.133431,140.27529,7.4230669,0.00070883706,0.0067960804,0.00034820700],
  s:'1385,-0.98,0.18,0;1445,-0.87,-1.04,-0.05;1505,-0.35,-1.88,-0.07;1565,0.25,-2.44,-0.08;1625,0.84,-2.81,-0.09;1685,1.39,-3.06,-0.09;1745,1.9,-3.22,-0.09;1805,2.37,-3.32,-0.09;1865,2.81,-3.37,-0.09;1925,3.21,-3.37,-0.08;1985,3.58,-3.35,-0.08;2045,4.01,-3.1,-0.05;2105,4.48,-2.5,-0.01;2165,4.92,-1.88,0.03;2200,5.16,-1.52,0.06;3661,9.54,12.8,0.86;5122,11.38,24.9,1.5;6583,12.8,36.2,2.08;8044,14.1,47,2.64;9505,15.3,57.6,3.19;10966,16.5,68.1,3.73;12427,17.6,78.4,4.25;13888,18.7,88.6,4.78;15349,19.8,98.8,5.3;16810,20.8,108.9,5.82;18271,21.9,118.9,6.33;19732,22.9,128.9,6.84'},
 {id:'p11',name:'PIONEER 11',tag:'DEEP SPACE \u00b7 SILENT',launch:'5 APR 1973',status:'LAST HEARD NOV 1995',
  txt:'Swung around Jupiter and all the way back across the solar system to make the first visit to Saturn, in 1979. Silent since 1995, so its place here is calculated.',
  ahead:'HEADED TOWARD THE CONSTELLATION SCUTUM.',
  st:[29.292204,-111.28155,28.352767,0.0023318069,-0.0058299208,0.0014037843],
  s:'1782,-0.94,-0.35,0;1882,0.44,-1.64,-0.09;1982,1.8,-1.87,-0.12;2082,2.86,-1.74,-0.13;2182,3.69,-1.46,-0.13;2282,4.36,-1.12,-0.12;2382,4.89,-0.76,-0.11;2482,4.51,0.15,0.15;2582,3.98,1.08,0.39;2682,3.28,1.96,0.61;2782,2.42,2.74,0.81;2882,1.43,3.36,0.95;2982,0.36,3.81,1.04;3082,-0.74,4.07,1.09;3182,-1.8,4.18,1.09;3282,-2.81,4.17,1.06;3382,-3.76,4.07,1.01;3482,-4.66,3.9,0.94;3582,-5.49,3.68,0.86;3682,-6.26,3.43,0.77;3782,-6.99,3.14,0.68;3882,-7.67,2.84,0.58;3982,-8.31,2.52,0.47;4082,-8.92,2.19,0.37;4182,-9.23,1.46,0.51;4282,-9.32,0.5,0.79;4382,-9.39,-0.46,1.07;4392,-9.39,-0.55,1.1;5853,-7.69,-13.5,4.57;7314,-4.36,-24.5,7.32;8775,-0.83,-34.5,9.78;10236,2.74,-44,12.1;11697,6.28,-53.2,14.3;13158,9.79,-62.3,16.5;14619,13.3,-71.1,18.7;16080,16.8,-79.9,20.8;17541,20.2,-88.6,22.9;19002,23.7,-97.2,25;20463,27.1,-105.8,27'},
 {id:'nh',name:'NEW HORIZONS',tag:'KUIPER BELT SPACECRAFT',launch:'19 JAN 2006',status:'ACTIVE',
  txt:'Flew past Pluto on 14 Jul 2015 and Arrokoth on 1 Jan 2019. The fifth and newest craft on a path out of the solar system, but it will never overtake Voyager 1.',
  ahead:'STILL INSIDE THE BUBBLE OF THE SOLAR WIND.',
  st:[21.116867,-62.910397,2.3154914,0.0030640361,-0.0072083466,0.00028365892],
  s:'13757,-0.51,0.84,0;13827,-1.51,-0.35,0.02;13897,-1.87,-1.53,0.04;13967,-2.02,-2.56,0.05;14037,-2.08,-3.47,0.05;14107,-2.1,-4.31,0.06;14177,-2.05,-5.13,0.07;14247,-1.84,-5.98,0.1;14317,-1.62,-6.78,0.13;14387,-1.39,-7.56,0.16;14457,-1.16,-8.31,0.18;14467,-1.13,-8.41,0.19;15928,3.81,-21.6,0.69;17389,8.55,-33.2,1.15;18850,13.2,-44.3,1.58;20311,17.8,-55,2'},
];

// Craft on their own path around the Sun. hz = Horizons id, then e, q, i, node, arg peri, T peri
const CRAFT = [
 ['parker','PARKER SOLAR PROBE',-96,0.88203,0.04583,3.391,76.481,68.641,2461376.532,'SOLAR PROBE','12 AUG 2018','ACTIVE','Dives through the Sun\u2019s outer atmosphere every three months. The fastest object people have ever built.'],
 ['solo','SOLAR ORBITER',-144,0.49129,0.28081,19.296,317.858,319.813,2461443.407,'SOLAR OBSERVATORY','10 FEB 2020','ACTIVE','ESA\u2019s close-up camera on the Sun, using Venus flybys to climb over its poles.'],
 ['clipper','EUROPA CLIPPER',-159,0.71021,0.93765,2.950,71.354,331.849,2461357.869,'JUPITER MISSION','14 OCT 2024','CRUISE \u00b7 ARRIVES 2030','Swung past Earth on 3 Dec 2026 for its last push. Will fly close to Europa dozens of times to check its hidden ocean.'],
 ['juice','JUICE',-28,0.47891,0.84967,0.004,177.753,245.187,2461354.463,'JUPITER MISSION','14 APR 2023','CRUISE \u00b7 ARRIVES 2031','ESA\u2019s icy moons explorer. It will end its life in orbit around Ganymede.'],
 ['psyche','PSYCHE',-255,0.33302,1.44151,2.750,157.236,231.423,2461204.727,'ASTEROID MISSION','13 OCT 2023','CRUISE \u00b7 ARRIVES 2029','Flew past Mars on 15 May 2026. Pushed along by blue-glowing xenon thrusters to a metal-rich asteroid.'],
 ['lucy','LUCY',-49,0.71335,0.96155,4.420,261.236,160.417,2460642.941,'ASTEROID MISSION','16 OCT 2021','CRUISE \u00b7 NEXT STOP 2027','On a tour of the Trojan asteroids that share Jupiter\u2019s orbit. First Trojan: Eurybates, August 2027.'],
 ['hera','HERA',-91,0.38308,1.01341,3.414,72.987,319.576,2461412.278,'ASTEROID MISSION','7 OCT 2024','AT DIDYMOS','ESA\u2019s follow-up to DART, now surveying the asteroid NASA knocked off course.'],
 ['apex','OSIRIS-APEX',-64,0.22685,0.82289,0.004,353.428,95.448,2461413.068,'ASTEROID MISSION','8 SEP 2016','CRUISE \u00b7 ARRIVES 2029','After dropping off its sample of Bennu it kept its engine and took a new target: Apophis.'],
 ['haya2','HAYABUSA2',-37,0.16001,0.76885,4.308,76.747,118.770,2461514.822,'ASTEROID MISSION','3 DEC 2014','EXTENDED MISSION','JAXA\u2019s sample-returner. Flew past asteroid Torifune in July 2026, with a tiny spinning asteroid still to come in 2031.'],
 ['mmx','MMX',-239,0.2200,0.9900,0.5472,25.5411,15.1308,2461346.523,'MARS MOONS MISSION','20 OCT 2026','CRUISE','JAXA\u2019s Martian Moons eXploration, aiming to bring back the first piece of Phobos.'],
 ['stereo','STEREO-A',-234,0.00674,0.95428,0.128,212.310,78.013,2461518.040,'SOLAR OBSERVATORY','26 OCT 2006','ACTIVE','Watches the Sun from a different angle than Earth does, giving early warning of solar storms.'],
 ['escapade','ESCAPADE',-9,0.21612,0.99118,1.698,44.020,357.882,2461349.381,'MARS MISSION','13 NOV 2025','CRUISE','Two small matching craft, Blue and Gold, that will map how the solar wind strips the air from Mars.'],
];
// Craft parked near something else: id, name, host, tag, launch, text
const PARKED = [
 ['jwst','JAMES WEBB','L2','SPACE TELESCOPE','25 DEC 2021','Infrared telescope circling a balance point 1.5 million km beyond Earth.'],
 ['euclid','EUCLID','L2','SPACE TELESCOPE','1 JUL 2023','ESA telescope making a 3D map of a third of the sky.'],
 ['roman','ROMAN','L2','SPACE TELESCOPE','30 AUG 2026','NASA\u2019s newest observatory, with a view a hundred times wider than Hubble\u2019s.'],
 ['soho','SOHO','L1','SOLAR OBSERVATORY','2 DEC 1995','Has stared at the Sun for three decades and found thousands of comets along the way.'],
 ['imap','IMAP','L1','HELIOSPHERE MAPPER','24 SEP 2025','Maps the edge of the Sun\u2019s bubble from the inside: the same border the Voyagers crossed.'],
 ['bepi','BEPICOLOMBO','mercury','MERCURY ORBITER','20 OCT 2018','Entered orbit on 21 Nov 2026 after eight years of travel. Two orbiters, one European and one Japanese.'],
 ['juno','JUNO','jupiter','JUPITER ORBITER','5 AUG 2011','In a long polar orbit since 2016, diving close over the cloud tops.'],
 ['tianwen2','TIANWEN-2','kamo','ASTEROID SAMPLER','28 MAY 2025','China\u2019s sample-return craft, at Earth\u2019s quasi-moon since July 2026.'],
 ['lro','LUNAR RECON. ORBITER','moon','MOON ORBITER','18 JUN 2009','Mapping the Moon in fine detail since 2009.'],
 ['percy','PERSEVERANCE','mars','MARS ROVER','30 JUL 2020','Exploring an ancient river delta in Jezero Crater since 2021.'],
 ['curiosity','CURIOSITY','mars','MARS ROVER','26 NOV 2011','Climbing Mount Sharp inside Gale Crater since 2012.'],
];

// host, id, name, e, a km, i, node, arg peri, mean anomaly at SNAP, deg/day (ecliptic J2000), radius km, text
const MOONS = [
 ['earth','moon','MOON',0.0549,384400,5.16,0,0,0,13.17640,1737,'The only other world people have walked on.'],
 ['mars','phobos','PHOBOS',0.0148,9378,25.75,83.99,313.31,208.15,1128.10134,11,'Circles Mars three times a day and is slowly spiralling in.'],
 ['mars','deimos','DEIMOS',0.0003,23460,24.10,81.68,33.43,288.75,285.11761,6,'The smaller, smoother and farther of the two Martian moons.'],
 ['jupiter','io','IO',0.0048,422037,2.23,338.33,343.74,28.51,203.22950,1822,'The most volcanic place known. Voyager 1 caught it erupting in 1979.'],
 ['jupiter','europa','EUROPA',0.0095,671240,2.06,326.29,171.21,16.58,101.31877,1561,'Cracked ice over an ocean that may hold more water than Earth\u2019s.'],
 ['jupiter','ganymede','GANYMEDE',0.0024,1070519,2.34,339.03,358.24,168.54,50.30686,2634,'The biggest moon in the solar system, larger than Mercury.'],
 ['jupiter','callisto','CALLISTO',0.0073,1882755,1.95,336.77,33.16,306.10,21.56866,2410,'The most heavily cratered object known.'],
 ['saturn','mimas','MIMAS',0.0192,186018,29.63,169.56,259.57,89.18,380.01555,198,'One crater covers almost a third of its face.'],
 ['saturn','enceladus','ENCELADUS',0.0060,238414,28.05,169.54,212.49,329.10,261.90099,252,'Sprays its hidden ocean into space through cracks at the south pole.'],
 ['saturn','tethys','TETHYS',0.0011,294983,28.45,171.67,36.86,356.38,190.30051,531,'Almost pure water ice, with a canyon running most of the way around.'],
 ['saturn','dione','DIONE',0.0021,377660,28.03,169.56,298.80,83.74,131.36614,561,'Bright ice cliffs streak one whole side.'],
 ['saturn','rhea','RHEA',0.0008,527272,28.28,169.95,149.05,247.42,79.63118,764,'Saturn\u2019s second-largest moon.'],
 ['saturn','titan','TITAN',0.0287,1221979,27.70,169.08,178.41,222.12,22.57305,2575,'Thick orange air, methane rain and lakes. Huygens landed here in 2005.'],
 ['saturn','iapetus','IAPETUS',0.0286,3560823,16.97,138.86,232.25,299.09,4.53743,735,'Black as coal on one side, bright as snow on the other.'],
 ['uranus','miranda','MIRANDA',0.0013,129871,97.67,163.18,60.49,236.10,254.59921,236,'A patchwork world with a cliff about 20 km high.'],
 ['uranus','ariel','ARIEL',0.0007,190945,97.72,167.67,237.08,3.37,142.81166,579,'The brightest of the moons of Uranus.'],
 ['uranus','umbriel','UMBRIEL',0.0035,265985,97.72,167.73,59.19,56.94,86.86408,585,'The darkest of the moons of Uranus.'],
 ['uranus','titania','TITANIA',0.0014,436277,97.76,167.64,226.25,151.86,41.35119,789,'The largest moon of Uranus.'],
 ['uranus','oberon','OBERON',0.0012,583567,97.91,167.71,225.96,185.95,26.72978,761,'The outermost large moon of Uranus.'],
 ['neptune','triton','TRITON',0.0001,354767,129.12,222.92,119.90,83.83,61.25464,1353,'Orbits backwards: probably a captured dwarf planet.'],
 ['pluto','charon','CHARON',0.0002,19596,112.89,227.39,172.51,262.38,56.36255,606,'Half as wide as Pluto. The two always show each other the same face.'],
];

// Satellites: group, name, NORAD id, inclination, node, eccentricity, arg perigee, mean anomaly, revs/day; all at SNAP
const SATS = `st,ISS (ZARYA),25544,51.6323,60.8,.0007,175.2,53.1,15.5002
st,TIANGONG (CSS),48274,41.4677,224.2,.0006,154.4,4.8,15.5949
sc,HUBBLE,20580,28.4712,193.9,.0002,133,5.6,15.327
sc,POLAR,23802,80.0939,224.7,.667,202.4,38.1,1.2985
sc,CHANDRA X-RAY,25867,58.8271,111.7,.7537,308.2,302.6,.3781
sc,XMM-NEWTON,25989,63.4534,280.5,.4637,61.4,211.7,.5013
sc,HINODE,29479,98.0479,15.2,.0018,36.5,285.5,14.6881
sc,FERMI GAMMA-RAY,33053,25.5826,297.8,.0008,94.9,333.2,15.2483
sc,SOLAR DYNAMICS OBS.,36395,35.057,83.4,.0001,81.1,189.8,1.0027
sc,CRYOSAT 2,36508,92.0246,324.2,.0002,82.1,161.1,14.519
sc,NUSTAR,38358,6.0278,18.5,.0006,120.3,268.7,15.104
sc,IRIS,39197,97.9177,200.6,.0025,46.6,217.8,14.8623
sc,SWARM A,39452,87.3324,344.2,.0003,93.4,222.8,15.5258
sc,OCO 2,40059,98.2238,300.5,.0001,75.5,236.4,14.5709
sc,ASTROSAT,40930,5.995,200.1,.0008,286.6,317.6,14.8279
sc,IXPE,49954,.2295,290.3,.0007,133.4,84.1,15.1181
sc,SMILE,69123,69.9297,205.9,.7955,283.6,138,.4753
we,METOP-B,38771,98.625,49.4,.0003,130.9,6.9,14.2149
we,METEOSAT-11,40732,3.3356,66.9,.0001,22.5,16.4,1.0027
we,SENTINEL-3A,41335,98.6241,66.6,.0001,102.9,332.2,14.2674
we,HIMAWARI-9,41836,.0175,81.2,.0001,214.5,301.5,1.0027
we,GOES 16,41866,.8044,83.4,.0003,196.4,72,1.0027
we,FENGYUN 4A,41882,2.8072,77.9,.0006,262.1,226.5,.9968
we,NOAA 20,43013,98.7407,299.7,.0002,78.2,37.6,14.1956
we,METOP-C,43689,98.7183,58.7,.0001,70.1,352.9,14.2148
we,ARKTIKA-M 1,47719,63.3196,28.9,.7349,270.9,99.5,2.0062
we,FENGYUN 3E,49008,98.754,3.3,.0002,32.4,27.7,14.1976
we,GOES 18,51850,.0879,95.3,0,227.9,356.3,1.0027
we,NOAA 21,54234,98.7268,297.7,.0002,29.6,292.4,14.1956
we,METEOSAT-12,54743,.7699,25.1,.0003,61.7,9.5,1.0028
we,METEOR-M2 4,59051,98.7301,319.1,.0007,338.4,152.9,14.2245
we,GOES 19,60133,.0368,132.3,.0001,186.8,62.2,1.0027
gp,GPS BIIR-5,26407,54.8196,207.5,.0113,305.9,237.6,2.0056
gp,GPS BIIR-8,27663,54.8483,207.3,.0155,55.1,262.2,2.0055
gp,GPS BIIR-11,28190,54.6787,267.8,.012,178.6,299,2.0057
gp,GPS BIIR-13,28474,55.0105,317.1,.0176,322.6,215.3,2.0056
gp,GPS BIIRM-1,28874,54.7306,265.3,.0127,300.7,200.8,2.0055
gp,GPS BIIRM-2,29486,54.7333,143.6,.011,60,344.4,2.0056
gp,GPS BIIRM-3,29601,54.9058,206.3,.0089,91.6,12.8,2.0055
gp,GPS BIIRM-4,32260,54.2493,72.1,.0167,91.1,146.6,2.0057
gp,GPS BIIRM-5,32384,54.8871,266.3,.0036,168.4,195.9,2.0057
gp,GPS BIIRM-6,32711,54.5246,142.2,.0214,249.6,44.1,2.0056
gp,GPS BIIRM-8,35752,56.3143,19.9,.0048,85.9,226.5,2.0057
gp,GPS BIIF-1,36585,54.2452,200.8,.0119,57,13.4,2.0056
gp,GPS BIIF-3,38833,53.623,135.6,.0189,69.3,101.2,2.0056
gp,GPS BIIF-4,39166,54.3645,261.1,.0148,51.9,215.2,2.0056
gp,GPS BIIF-5,39533,53.6857,141.4,.0085,232.5,34,2.0057
gp,GPS BIIF-6,39741,56.39,324,.0043,328,92.3,2.0058
gp,GPS BIIF-7,40105,55.4937,80.8,.0035,123.2,237,2.0057
gp,GPS BIIF-8,40294,57.1044,23.5,.0066,73,17.3,2.0056
gp,GPS BIIF-9,40534,53.1437,196.2,.0118,43.7,313.4,2.0056
gp,GPS BIIF-10,40730,53.843,259.1,.0124,32.6,204.7,2.0057
gp,GPS BIIF-11,41019,57.074,23.4,.012,233.2,324.6,2.0057
gp,GPS BIIF-12,41328,55.6585,81.8,.0102,248.8,246.8,2.0057
gp,GPS BIII-1,43873,55.8141,84.5,.0042,199,188.4,2.0057
gp,GPS BIII-2,44506,55.5291,323.4,.0067,201.9,89.7,2.0056
gp,GPS BIII-3,45854,56.7793,21.4,.0071,209.3,19.6,2.0057
gp,GPS BIII-4,46826,53.9506,202.9,.0079,208.6,358.2,2.0056
gp,GPS BIII-5,48859,55.067,324.6,.0029,235.6,155,2.0056
gp,GPS BIII-6,55268,55.1467,140.9,.0006,330.4,100,2.0056
gp,GPS BIII-7,62339,54.7506,326.3,.0024,4.2,147.8,2.0056
gp,GPS BIII-8,64202,55.3504,23.3,.0013,331.4,6.5,2.0056
gp,GPS BIII-9,67588,55.2264,81,.0023,273.3,345.5,2.0057
gp,GPS BIII-10,68791,54.9425,200.1,.0024,102.2,358.2,2.0056
re,AQUA,27424,98.4542,335.4,.0001,90.3,53.2,14.6224
re,AURA,28376,98.3697,320.4,.0002,75.2,191.7,14.6157
re,TERRA,25994,97.9205,43.6,.0006,129.7,304.4,14.6274
re,WORLDVIEW-1,32060,97.3846,119,.0004,21.8,314.5,15.2397
re,GEOEYE 1,33331,98.1251,73.5,.0005,158.1,48,14.6461
re,WORLDVIEW-2,35946,98.4742,72.8,.0004,17.4,168.9,14.3777
re,LANDSAT 8,39084,98.2095,69.6,.0001,95.7,176.3,14.5711
re,SENTINEL-1A,39634,98.1574,6.6,.0001,83.2,56.5,14.6252
re,ALOS-2,39766,97.9226,96.4,.0001,96.5,37,14.7948
re,WORLDVIEW-3,40115,97.8575,74.1,.0001,79.4,217.5,14.8497
re,SENTINEL-2A,40697,98.5622,74,.0001,86.6,321.4,14.3082
re,SENTINEL-2B,42063,98.5669,74,.0001,89.2,354.6,14.3082
re,SENTINEL-6A,46984,66.0415,92.5,.0008,270.4,329.3,12.8093
re,LANDSAT 9,49260,98.2076,69.6,.0001,103.2,348.7,14.5712
re,SENTINEL-6B,66514,66.0405,92.6,.0008,269.7,328.4,12.8093
ge,ANIK F3,31102,1.6946,81.4,.0003,202.3,54.1,1.0027
ge,EUTELSAT 36B,36101,.9802,80.7,.0006,198.5,227.7,1.0027
ge,MUOS-1,38093,5.8722,46.8,.0052,357.8,311.9,1.0027
ge,ASTRA 2F,38778,.0725,256.8,.0004,351.3,236.5,1.0027
ge,SKYNET 5D,39034,.1585,58.4,.0004,216.1,234.7,1.0027
ge,TDRS 11,39070,3.8264,34,.0002,340.6,267.5,1.0027
ge,EUTELSAT 7B,39163,.0667,11.8,.0002,299.4,161.2,1.0027
ge,MUOS-2,39206,5.3834,45.5,.0058,183.2,39.7,1.0027
ge,ASTRA 2E,39285,.0586,334.4,.0002,308,202.5,1.0027
ge,OPTUS 10,40146,.1169,26.3,.0002,242.9,343.3,1.0027
ge,DIRECTV 15,40663,.0243,68.4,.0001,134.4,150.8,1.0027
ge,TDRS 13,42915,3.5343,7.4,.0008,118.2,319.4,1.0027
ge,ASIASAT 9,42942,.04,60.4,.0002,218.1,300.1,1.0026
ge,YAMAL 601,44307,.0366,256.7,.0003,19,229.8,1.0027
ge,GALAXY 30,46114,.0179,18.1,.0002,268.4,45,1.0027
ge,INMARSAT 6-F1,50319,.0176,351.9,0,305,243.3,1.0027
ge,INTELSAT 40E,56174,.0155,45.7,.0002,198.1,121.6,1.0027
ge,VIASAT-3 F1,56370,.025,350.4,.0001,82.5,294.6,1.0027
ge,VIASAT-3 F2,66454,.0161,336.3,.0001,295.5,105.7,1.0027
vi,SOVIET ROCKET BODY 1964,877,65.075,191.2,.0067,197.1,239.3,14.6151
vi,COPERNICUS (1972),6153,35.0068,66,.0006,36,226.4,14.6015
vi,SOVIET ROCKET BODY 1977,10114,97.5858,188.6,.0005,309.3,130.5,15.5177
vi,SEASAT (1978),10967,108.0185,21.1,.0002,256.3,246.3,14.4635
vi,ZENIT ROCKET BODY,16182,71.0019,243,.0008,186.9,102.4,14.1663
vi,AJISAI MIRROR BALL,16908,50.0097,271.4,.0011,314.7,132,12.4452
vi,ERS-1,21574,98.7659,27.3,.0033,53.1,232.3,14.3962
vi,ENVISAT (DEAD),27386,98.4108,309.2,.0001,87.9,197.7,14.391
sc,XRISM,57800,31.0005,182.8,.0007,122.2,273.5,15.1383
vi,SPACEMOBILE 001,61047,52.9687,138.3,.0004,336.4,99.8,15.1967
vi,SPACEMOBILE 003,61045,52.9702,138.7,.0002,343,1.8,15.1967
vi,SPACEMOBILE 006,67232,52.9958,163.4,.0011,21.4,241.8,15.193`;
const GROUPS = {
 st:['STATIONS',1,'People live here'], sc:['SCIENCE',4,'Telescopes and space physics'], we:['WEATHER',3,'Watching clouds and storms'],
 gp:['GPS',14,'How your phone knows where it is'], re:['EARTH IMAGING',15,'Photographing the ground'], ge:['TV + COMMS',0,'Parked over the equator'],
 vi:['BRIGHT + RELICS',16,'Easy to spot, often dead'], sl:['STARLINK',5,'Internet satellites (sample)'],
};
const SATTXT = {
 25544:'Crewed without a break since November 2000. About as long as a football field and often the brightest thing in the night sky after the Moon.',
 48274:'China\u2019s crewed space station, complete since 2022.', 20580:'Launched in 1990 and still taking pictures.',
 25867:'Swings a third of the way to the Moon on every orbit to keep clear of Earth\u2019s radiation belts.',
 27386:'Went silent in 2012. Eight tonnes, out of control, and one of the biggest pieces of junk up there.',
 16908:'A disco ball. Japan covered it in mirrors so that telescopes can bounce lasers off it.',
 877:'Has been going around since 1964.', 69123:'ESA and China\u2019s joint mission to picture Earth\u2019s magnetic shield, launched in May 2026.',
};

// Nearby stars: name, RA deg, Dec deg, light-years, type, colour index, note
const NEAR = [
 ['PROXIMA CENTAURI',217.43,-62.68,4.25,'M5.5',2,'The nearest star to the Sun. Has at least one planet about the size of Earth.'],
 ['ALPHA CENTAURI A/B',219.90,-60.83,4.34,'G2 + K1',0,'A pair of Sun-like stars, with Proxima as their distant third.'],
 ["BARNARD'S STAR",269.45,4.69,5.96,'M4',2,'Moves across our sky faster than any other star. Has a family of small planets.'],
 ['WOLF 359',164.12,7.01,7.86,'M6',2,'A dim red dwarf, far too faint for the naked eye.'],
 ['LALANDE 21185',165.83,35.97,8.31,'M2',2,'The brightest red dwarf in the northern sky.'],
 ['SIRIUS A/B',101.29,-16.72,8.60,'A1 + WD',3,'The brightest star in the night sky, with a white dwarf companion.'],
 ['LUYTEN 726-8',24.76,-17.95,8.73,'M5.5 PAIR',2,'Two small stars known for violent flares.'],
 ['ROSS 154',282.46,-23.84,9.69,'M3.5',2,'A flare star.'],
 ['ROSS 248',355.48,44.18,10.30,'M5.5',2,'Voyager 2 passes 1.7 light-years from here in about 40,000 years.'],
 ['EPSILON ERIDANI',53.23,-9.46,10.47,'K2',1,'A young star with a dusty disc and a giant planet.'],
 ['LACAILLE 9352',346.47,-35.85,10.72,'M0.5',2,'One of the larger red dwarfs nearby.'],
 ['ROSS 128',176.94,0.80,11.01,'M4',2,'A quiet red dwarf with a temperate planet.'],
 ['61 CYGNI A/B',316.72,38.75,11.40,'K5 + K7',1,'The first star to have its distance measured, in 1838.'],
 ['PROCYON A/B',114.83,5.22,11.46,'F5 + WD',0,'The bright star of the Little Dog.'],
 ['GROOMBRIDGE 34',4.60,44.02,11.62,'M1.5 PAIR',2,'A pair of red dwarfs.'],
 ['EPSILON INDI',330.84,-56.79,11.87,'K5',1,'JWST has photographed a giant planet here.'],
 ['TAU CETI',26.02,-15.94,11.91,'G8',0,'The nearest single star much like the Sun.'],
 ["LUYTEN'S STAR",111.85,5.23,12.35,'M3.5',2,'Has a planet in its temperate zone.'],
 ["TEEGARDEN'S STAR",43.25,16.88,12.50,'M7',2,'Dim, old and orbited by planets about the size of Earth.'],
 ['GLIESE 445',176.92,78.69,17.1,'M4',2,'Voyager 1 passes 1.6 light-years from here in about 40,000 years.'],
];

// Surface sites: lat, lon east, name, what
const SITES = {
 earth:[[28.5,-80.6,'CAPE CANAVERAL','Launch site of both Voyagers, Apollo and Artemis'],[25.997,-97.155,'STARBASE','SpaceX Starship launch site, Texas'],[34.7,-120.6,'VANDENBERG','US polar-orbit launch site'],[45.96,63.3,'BAIKONUR','Where Sputnik and Gagarin left from'],[5.2,-52.8,'KOUROU','Europe\u2019s spaceport'],[40.96,100.3,'JIUQUAN','China\u2019s crewed launch site'],[19.6,110.95,'WENCHANG','China\u2019s deep-space launch site'],[13.7,80.2,'SRIHARIKOTA','India\u2019s launch site'],[30.4,131,'TANEGASHIMA','Japan\u2019s launch site'],[-39.26,177.86,'MAHIA','Rocket Lab, New Zealand'],[62.9,40.6,'PLESETSK','Russian military launch site'],[35.4,-116.9,'GOLDSTONE DSN','Deep Space Network dish'],[40.4,-4.25,'MADRID DSN','Heard Voyager 1 at one light-day'],[-35.4,148.98,'CANBERRA DSN','The only dish that can command Voyager 2']],
 moon:[[0.674,23.473,'APOLLO 11','First people on the Moon, 20 Jul 1969'],[-3.012,-23.422,'APOLLO 12','Nov 1969, beside Surveyor 3'],[-3.645,-17.471,'APOLLO 14','Feb 1971'],[26.132,3.634,'APOLLO 15','Jul 1971, first lunar rover'],[-8.973,15.5,'APOLLO 16','Apr 1972, in the highlands'],[20.191,30.772,'APOLLO 17','Dec 1972, last people on the Moon so far'],[7.08,-64.37,'LUNA 9','First soft landing, Feb 1966'],[38.24,-35,'LUNOKHOD 1','First rover on another world, 1970'],[12.71,62.21,'LUNA 24','Sample return, 1976'],[44.12,-19.51,"CHANG'E 3",'Dec 2013'],[-45.46,177.6,"CHANG'E 4",'First landing on the far side, Jan 2019'],[43.06,-51.92,"CHANG'E 5",'Sample return, 2020'],[-41.64,-153.99,"CHANG'E 6",'First far-side samples, 2024'],[-69.37,32.32,'CHANDRAYAAN-3','First landing near the south pole, Aug 2023'],[-13.32,25.25,'SLIM','Japan\u2019s pinpoint lander, Jan 2024'],[-80.13,1.44,'ODYSSEUS','First commercial landing, Feb 2024'],[18.56,61.81,'BLUE GHOST','Mar 2025'],[-43.3,-11.4,'TYCHO','Young crater with bright rays'],[9.6,-20.1,'COPERNICUS','93 km crater']],
 mars:[[-4.59,137.44,'CURIOSITY','Gale Crater, since 2012'],[18.44,77.45,'PERSEVERANCE','Jezero Crater, since 2021'],[22.27,-47.95,'VIKING 1','First working Mars lander, 1976'],[47.64,134.28,'VIKING 2','1976 to 1980'],[19.1,-33.25,'PATHFINDER','First Mars rover, 1997'],[-14.57,175.47,'SPIRIT','2004 to 2010'],[-1.95,-5.53,'OPPORTUNITY','2004 to 2018, a marathon driven'],[68.22,-125.75,'PHOENIX','Dug up ice in 2008'],[4.5,135.62,'INSIGHT','Listened for marsquakes, 2018 to 2022'],[25.07,109.93,'ZHURONG','China\u2019s rover, 2021'],[18.65,-133.8,'OLYMPUS MONS','Volcano 22 km high'],[-14,-62,'VALLES MARINERIS','Canyon 4,000 km long'],[-42.4,70.5,'HELLAS BASIN','Impact basin 2,300 km wide']],
 venus:[[-5,-9,'VENERA 7','First signal from another planet\u2019s surface, 1970'],[31.01,-68.36,'VENERA 9','First pictures from another planet, 1975'],[-7.5,-57,'VENERA 13','Colour pictures; lasted 127 minutes, 1982'],[65.2,3.3,'MAXWELL MONTES','Highest mountains, 11 km'],[-5.5,105,'APHRODITE TERRA','Highlands the size of Africa']],
 mercury:[[31.5,162.7,'CALORIS BASIN','Impact scar 1,550 km wide'],[54.4,-149.9,'MESSENGER','Impact site of the first orbiter, 30 Apr 2015']],
 jupiter:[[-22,-54,'GREAT RED SPOT','A storm wider than Earth. It drifts, so its longitude here is only right for the day of the photo']],
 saturn:[[78,0,'HEXAGON','A six-sided jet stream circles the north pole']],
 neptune:[],
 io:[[13,51.2,'LOKI PATERA','Lava lake 200 km across'],[-18.7,104.7,'PELE','Volcano whose plume Voyager 1 discovered']],
 europa:[[9.7,87.3,'CONAMARA CHAOS','Broken, refrozen ice rafts'],[-25.2,88.6,'PWYLL','Young crater with bright rays']],
 ganymede:[[35.6,-137.6,'GALILEO REGIO','Ancient dark plain 3,200 km wide']],
 callisto:[[14.7,-56,'VALHALLA','Rings of an impact 3,800 km across']],
 titan:[[-10.3,167.7,'HUYGENS','Farthest landing ever made, Jan 2005'],[68,50,'KRAKEN MARE','Methane sea larger than the Caspian'],[7,161,'SELK CRATER','Where the Dragonfly helicopter is headed'],[-15,-100,'XANADU','Bright, icy highlands']],
 enceladus:[[-80,0,'TIGER STRIPES','Cracks that vent the ocean below']],
 iapetus:[[-28,-92.6,'CASSINI REGIO','The dark side']],
 mimas:[[-1.4,-111.8,'HERSCHEL','Crater 139 km wide']],
 tethys:[[32.8,-128.9,'ODYSSEUS','Crater 445 km wide']],
 dione:[], rhea:[[34,-151.7,'TIRAWA','Impact basin']],
 ceres:[[19.8,-120.7,'OCCATOR','Bright salt deposits']],
 vesta:[[-75,-59,'RHEASILVIA','Impact basin nearly as wide as Vesta itself']],
};
const CITIES = [['Denver',39.74,-104.99],['Billings',45.78,-108.50],['Missoula',46.87,-113.99],['Bozeman',45.68,-111.04],['Salt Lake City',40.76,-111.89],['Boise',43.62,-116.20],['Albuquerque',35.08,-106.65],['Las Vegas',36.17,-115.14],['San Francisco',37.77,-122.42],['San Diego',32.72,-117.16],['Portland',45.52,-122.68],['Minneapolis',44.98,-93.27],['Kansas City',39.10,-94.58],['Dallas',32.78,-96.80],['New Orleans',29.95,-90.07],['Nashville',36.16,-86.78],['Atlanta',33.75,-84.39],['Orlando',28.54,-81.38],['Detroit',42.33,-83.05],['Philadelphia',39.95,-75.17],['Washington DC',38.91,-77.04],['Boston',42.36,-71.06],['Los Angeles',34.05,-118.24],['Phoenix',33.45,-112.07],['Seattle',47.61,-122.33],['Chicago',41.88,-87.63],['Houston',29.76,-95.37],['New York',40.71,-74.01],['Miami',25.76,-80.19],['Anchorage',61.22,-149.90],['Honolulu',21.31,-157.86],['Toronto',43.65,-79.38],['Mexico City',19.43,-99.13],['Bogota',4.71,-74.07],['Sao Paulo',-23.55,-46.63],['Buenos Aires',-34.60,-58.38],['Santiago',-33.45,-70.67],['London',51.51,-0.13],['Paris',48.86,2.35],['Berlin',52.52,13.41],['Madrid',40.42,-3.70],['Rome',41.90,12.50],['Athens',37.98,23.73],['Moscow',55.76,37.62],['Cairo',30.04,31.24],['Lagos',6.52,3.38],['Nairobi',-1.29,36.82],['Johannesburg',-26.20,28.05],['Dubai',25.20,55.27],['Kolkata',22.57,88.36],['Bangkok',13.76,100.50],['Singapore',1.35,103.82],['Shanghai',31.23,121.47],['Tokyo',35.68,139.65],['Sydney',-33.87,151.21],['Auckland',-36.85,174.76]];
// Longer reading for the close-ups: [label, text]
const MORE = {
 v1:[['1977','Left Cape Canaveral 16 days after its twin, on a faster path.'],['1979','Passed Jupiter on 5 March and caught volcanoes erupting on Io, the first seen anywhere beyond Earth.'],['1980','Passed Saturn on 12 November. A close look at Titan bent its path up and out of the plane of the planets.'],['1990','Looked back on 14 February and took the Pale Blue Dot, then its cameras were switched off for good.'],['1998','Overtook Pioneer 10 to become the most distant thing people have made.'],['2012','Crossed into interstellar space on 25 August, the first craft to do so.'],['2026','Reached one light-day from Earth on 18 November.'],['CARGO','The Golden Record: greetings in 55 languages, music, and pictures of Earth.'],['POWER','Three plutonium generators that lose about 4 watts a year.']],
 v2:[['1977','Launched first, on 20 August, but took the slower scenic route.'],['1979','Passed Jupiter on 9 July.'],['1981','Passed Saturn in late August.'],['1986','Passed Uranus on 24 January. No other craft has been.'],['1989','Passed Neptune on 25 August and found geysers on its moon Triton.'],['2018','Entered interstellar space on 5 November.'],['LINK','It flies so far south that only the Canberra antennas can send it commands.']],
 p10:[['1972','Left Earth on 2 March, faster than anything before it.'],['1973','First to cross the asteroid belt and first to Jupiter, in December.'],['1983','First to travel beyond the orbit of Neptune.'],['2003','Its last, very weak signal was heard on 23 January.'],['CARGO','A gold plaque showing a man, a woman and where the Sun is.']],
 p11:[['1973','Launched on 5 April.'],['1974','Swung low over Jupiter and used its pull to turn back across the solar system.'],['1979','First to reach Saturn, on 1 September, testing the route for the Voyagers.'],['1995','Contact ended as its power ran down.']],
 nh:[['2006','Left Earth faster than any launch before it, and passed the Moon in nine hours.'],['2007','Picked up speed at Jupiter.'],['2015','Flew past Pluto on 14 July and revealed a heart-shaped nitrogen glacier.'],['2019','Visited Arrokoth on New Year\u2019s Day.'],['CARGO','Some of the ashes of Clyde Tombaugh, who discovered Pluto.']],
 '1i':[['FOUND','19 October 2017, by the Pan-STARRS telescope in Hawaii.'],['NAME','Hawaiian for a messenger from afar who arrives first.'],['SPEED','It was already doing about 26 km/s before the Sun began to pull on it.'],['PUZZLE','It sped up slightly on the way out, with no visible tail to explain it. Quiet venting of gas is the leading idea.'],['SHAPE','Its brightness changed so much as it tumbled that it must be long or very flat. The one drawn here is a guess.']],
 '2i':[['FOUND','30 August 2019, with a telescope that Gennadiy Borisov built himself.'],['NEAREST THE SUN','8 December 2019.'],['MADE OF','Unusually rich in carbon monoxide, which hints that it formed somewhere very cold.'],['SPEED','Arrived at about 32 km/s.']],
 '3i':[['FOUND','1 July 2025, by the ATLAS survey telescope in Chile.'],['NEAREST THE SUN','29 October 2025, between the orbits of Earth and Mars.'],['JUPITER','Passed about 54 million km from it on 16 March 2026.'],['SPEED','Arrived at about 58 km/s, roughly twice as fast as the other two.'],['MADE OF','Webb found it unusually rich in carbon dioxide.']],
 sun:[['SIZE','109 Earths would fit across it.'],['SURFACE','About 5,500 \u00b0C.'],['AGE','About 4.6 billion years, roughly halfway through its life.'],['SHARE','Holds more than 99.8% of all the mass in the solar system.']],
 mercury:[['DAY','One sunrise to the next takes 176 Earth days, twice as long as its year.'],['TEMPERATURE','Up to 430 \u00b0C by day and down to \u2212180 \u00b0C at night.'],['VISITED BY','Mariner 10, MESSENGER and BepiColombo.']],
 venus:[['SURFACE','About 465 \u00b0C, hot enough to melt lead.'],['AIR','Carbon dioxide, pressing 90 times harder than Earth\u2019s.'],['SPIN','Backwards, so the Sun rises in the west.'],['LANDINGS','Soviet Venera probes lasted up to about two hours.']],
 earth:[['WATER','Oceans cover 71% of it.'],['AGE','4.54 billion years.'],['TILT','23.4\u00b0, which is what gives us seasons.']],
 moon:[['DISTANCE','Drifts 3.8 cm farther from us every year.'],['VISITORS','Twelve people walked here between 1969 and 1972. In April 2026 the Artemis II crew flew around it.'],['FACE','It always keeps the same side toward us.']],
 mars:[['DAY','24 hours 37 minutes.'],['GRAVITY','You would weigh 38% of what you do here.'],['AIR','Less than 1% as thick as Earth\u2019s, almost all carbon dioxide.'],['WATER','Frozen at the poles and under the soil, with old riverbeds across the surface.']],
 jupiter:[['DAY','Just under 10 hours, the shortest of any planet.'],['RED SPOT','A storm watched since at least the 1800s, and slowly shrinking.'],['MOONS','About a hundred known. Galileo saw the first four in 1610.']],
 saturn:[['DENSITY','Lighter than water on average.'],['RINGS','280,000 km across.'],['MOONS','More than 270 known, the most of any planet.']],
 uranus:[['TILT','98\u00b0, so it rolls around the Sun on its side.'],['FOUND','By William Herschel in 1781, the first planet discovered with a telescope.'],['RINGS','Thirteen thin, dark ones.']],
 neptune:[['WIND','Up to about 2,000 km/h.'],['FOUND','In 1846, after its position was worked out with mathematics.'],['BIRTHDAY','It finished its first lap since discovery in 2011.']],
 pluto:[['HEART','Tombaugh Regio, a plain of nitrogen ice.'],['MOONS','Five. The largest, Charon, is half as wide as Pluto.'],['YEAR','248 Earth years. It has not finished one lap since it was found in 1930.']],
 io:[['VOLCANOES','More than 400 active ones, powered by Jupiter\u2019s pull squeezing it.']], europa:[['OCEAN','Under an ice shell probably 15 to 25 km thick.'],['NEXT','Europa Clipper arrives at Jupiter in 2030.']],
 titan:[['AIR','Thicker than ours and mostly nitrogen.'],['LAKES','Filled with liquid methane and ethane.'],['NEXT','NASA\u2019s Dragonfly, a car-sized drone, is being built to fly here.']], enceladus:[['PLUMES','Cassini flew through them and found salt, hydrogen and organic molecules.']],
 ceres:[['SHARE','About a third of the mass of the whole asteroid belt.'],['VISITED BY','Dawn, from 2015 to 2018.']],
 halley:[['SEEN','Recorded since at least 240 BC.'],['TURNED BACK','Reached its farthest point in December 2023 and is now on its way in.']],
 apophis:[['2029','Passes about 32,000 km above the ground on 13 April, visible without a telescope from parts of Africa, Europe and Asia.'],['SIZE','About 340 m across.'],['VISITOR','OSIRIS-APEX will meet it just after the flyby.']],
 parker:[['HEAT SHIELD','11 cm of carbon foam. The front glows at more than 900 \u00b0C while the instruments behind stay near room temperature.'],['RECORD','6.1 million km above the Sun\u2019s surface on 24 December 2024, at about 690,000 km/h.']],
 clipper:[['SIZE','Longer than a basketball court with its solar panels out.'],['PLAN','49 close flybys of Europa from orbit around Jupiter.']], juice:[['PLAN','Flybys of three icy moons, then orbit around Ganymede: the first craft to orbit another planet\u2019s moon.']],
 jwst:[['MIRROR','18 gold-coated segments, 6.5 m across.'],['SUNSHIELD','The size of a tennis court. It keeps the telescope below \u2212220 \u00b0C.']],
 psyche:[['WHY','Its target may be part of the exposed core of a broken world.']], lucy:[['PLAN','Eleven asteroids in twelve years, a record for one mission.'],['NAME','After the famous fossil of a human ancestor.']],
 s25544:[['SIZE','109 m across, about 420 tonnes.'],['VIEW','Its crew see about 16 sunrises a day.'],['PARTNERS','The US, Russia, Europe, Japan and Canada.']], s48274:[['CREW','Usually three, changing over about every six months.']], s20580:[['MIRROR','2.4 m wide.'],['REPAIRS','Astronauts serviced it five times between 1993 and 2009.']],
};
return {MORE,SNAP,PLANETS,PTXT,SMALL,PROBES,CRAFT,PARKED,MOONS,SATS,GROUPS,SATTXT,NEAR,SITES,CITIES};
})();
// How far compass north sits from true north, degrees east, World Magnetic Model 2025 for mid-2027.
// Rows: latitude -85 to 85 by 5. Columns: longitude -180 to 170 by 10.
window.CAT.DECL=[140,129,118,108,98,88,79,69,60,51,43,34,25,17,8,-1,-9,-18,-27,-36,-45,-55,-64,-74,-84,-94,-105,-115,-126,-137,-149,-161,-173,176,164,152,128,116,105,95,86,77,68,60,53,45,37,30,22,15,7,0,-8,-16,-24,-32,-41,-50,-59,-68,-78,-88,-98,-109,-120,-132,-145,-159,-174,171,156,142,110,98,89,80,73,66,59,52,46,39,32,26,19,13,6,-1,-7,-15,-22,-30,-38,-47,-55,-64,-73,-82,-92,-102,-113,-126,-140,-158,-178,161,141,124,86,78,71,66,61,56,51,46,40,34,28,22,16,10,4,-2,-8,-14,-21,-28,-36,-45,-53,-61,-70,-78,-86,-95,-104,-115,-130,-153,173,137,112,97,64,60,57,54,51,48,44,41,36,31,25,19,13,7,2,-3,-8,-14,-20,-28,-36,-44,-52,-60,-67,-74,-80,-86,-92,-99,-107,-127,113,83,75,69,49,47,46,44,42,41,39,36,33,28,22,16,9,4,-1,-5,-10,-14,-20,-27,-35,-43,-51,-58,-64,-69,-73,-76,-77,-74,-62,-17,31,45,49,50,39,39,38,37,36,35,34,33,30,25,20,13,6,0,-5,-8,-11,-15,-21,-27,-35,-43,-50,-56,-61,-64,-65,-64,-59,-48,-27,0,19,30,36,38,32,32,32,31,31,30,30,29,27,23,17,10,2,-4,-9,-12,-14,-17,-21,-27,-35,-42,-49,-54,-57,-58,-57,-52,-43,-29,-13,3,15,23,28,31,27,27,27,27,26,26,26,26,24,21,15,7,-2,-8,-13,-15,-17,-18,-21,-27,-34,-41,-47,-51,-52,-51,-48,-40,-30,-18,-6,4,12,19,23,26,23,24,24,23,23,23,23,22,21,18,12,4,-5,-12,-17,-19,-20,-20,-22,-26,-32,-39,-43,-46,-46,-44,-38,-30,-20,-11,-2,4,10,15,19,22,20,20,20,20,20,20,19,19,18,15,9,0,-9,-16,-20,-22,-22,-22,-22,-24,-29,-34,-38,-40,-39,-36,-29,-22,-13,-6,-1,4,9,13,16,19,17,18,18,18,17,17,17,16,15,12,6,-3,-12,-18,-22,-24,-24,-23,-20,-20,-23,-28,-31,-33,-32,-28,-22,-15,-8,-3,1,4,7,11,14,16,15,16,16,16,15,15,14,14,13,10,4,-5,-14,-20,-23,-24,-24,-22,-18,-15,-16,-20,-23,-25,-24,-21,-16,-10,-5,-1,1,3,6,9,12,14,14,14,14,14,14,13,12,12,11,8,1,-7,-16,-21,-24,-24,-23,-19,-14,-11,-10,-12,-16,-18,-18,-15,-11,-7,-3,0,1,3,5,8,11,13,12,12,12,12,12,12,11,10,9,6,-1,-9,-17,-22,-23,-23,-20,-16,-11,-7,-5,-6,-10,-12,-13,-11,-8,-5,-1,1,1,2,5,7,10,11,11,11,11,11,11,10,10,9,8,4,-2,-10,-17,-21,-22,-21,-17,-13,-8,-4,-2,-2,-5,-8,-9,-8,-6,-3,0,1,1,2,4,6,9,11,11,10,10,10,10,9,9,8,7,3,-3,-11,-17,-21,-21,-18,-14,-10,-6,-2,0,0,-2,-5,-6,-5,-4,-2,0,1,0,1,3,6,8,10,10,10,9,9,9,9,8,8,6,2,-4,-11,-17,-20,-19,-16,-12,-7,-4,-1,1,2,0,-2,-4,-4,-3,-2,0,0,0,0,2,5,7,9,10,9,9,9,9,9,8,7,5,1,-5,-12,-17,-19,-18,-14,-9,-5,-2,0,2,3,1,-1,-2,-2,-2,-1,0,0,-1,-1,1,4,7,9,9,9,9,9,9,9,8,7,5,0,-6,-12,-16,-18,-16,-12,-8,-4,-1,1,3,3,2,0,-1,-1,-1,-1,0,-1,-2,-2,0,3,6,8,9,9,9,9,9,9,8,7,4,0,-6,-12,-16,-17,-15,-11,-7,-3,0,1,3,4,3,1,0,-1,-1,-1,-1,-1,-3,-3,-1,1,4,7,8,9,9,10,10,10,9,7,4,-1,-7,-12,-15,-16,-13,-10,-6,-2,0,2,3,4,3,2,1,0,0,-1,-1,-2,-4,-4,-3,0,3,6,7,8,9,10,11,11,10,8,4,-1,-7,-12,-15,-15,-12,-9,-5,-2,1,2,4,4,4,3,2,1,1,0,-1,-3,-5,-6,-4,-2,1,5,6,8,10,11,12,12,11,8,4,-2,-8,-13,-15,-14,-12,-8,-5,-1,1,3,4,5,5,4,3,2,1,0,-2,-4,-6,-7,-6,-4,0,3,5,8,10,12,13,13,12,9,4,-2,-9,-13,-15,-14,-12,-8,-4,-1,2,3,4,5,5,5,4,4,2,1,-2,-5,-7,-8,-8,-5,-2,2,4,7,10,12,14,14,13,10,5,-2,-9,-14,-15,-14,-12,-8,-5,-1,2,4,5,6,6,6,6,5,4,1,-2,-6,-9,-10,-9,-7,-4,0,3,7,10,13,15,15,14,10,5,-3,-10,-15,-16,-15,-12,-9,-5,-1,2,4,6,7,8,8,8,7,5,2,-2,-6,-10,-11,-11,-8,-5,-1,2,6,10,13,15,16,15,11,5,-3,-11,-16,-18,-16,-14,-10,-6,-2,1,4,6,8,10,11,11,10,7,3,-2,-7,-11,-13,-12,-10,-6,-2,1,6,10,14,16,17,16,12,5,-4,-13,-18,-19,-18,-15,-11,-7,-3,1,5,7,10,12,14,14,13,10,4,-2,-8,-13,-14,-14,-11,-7,-3,0,5,10,14,17,18,17,13,4,-6,-15,-21,-22,-21,-17,-13,-9,-4,1,5,9,12,15,17,18,17,13,6,-2,-9,-14,-16,-15,-12,-9,-4,0,5,9,14,17,19,18,13,3,-9,-19,-24,-25,-23,-20,-15,-10,-5,0,5,10,15,19,22,23,22,18,10,0,-10,-15,-17,-16,-14,-10,-5,-2,3,9,13,17,18,17,11,0,-14,-24,-29,-29,-27,-23,-17,-12,-6,0,6,12,18,22,26,29,29,25,16,3,-9,-17,-19,-18,-16,-12,-7,-4,1,7,11,15,16,14,6,-7,-22,-31,-34,-33,-30,-25,-19,-12,-6,1,8,14,21,27,32,36,37,35,27,12,-6,-17,-21,-21,-18,-14,-9,-9,-3,1,5,7,7,1,-9,-23,-34,-39,-39,-36,-32,-26,-19,-12,-5,3,10,18,25,32,38,44,49,51,48,36,10,-13,-23,-25,-23,-19,-14,-31,-28,-26,-26,-29,-35,-42,-47,-50,-50,-48,-44,-38,-32,-25,-18,-10,-2,6,14,23,31,39,48,56,64,72,80,87,94,97,13,-49,-46,-41,-36];

// Constellation borders: right ascension from, to (hours), lower declination, name (Roman 1987, for 1875)
window.CAT.SPANS="0,24,88,UMI;8,14.5,86.5,UMI;21,23,86.167,UMI;18,21,86,UMI;0,8,85,CEP;9.1667,10.667,82,CAM;0,5,80,CEP;10.667,14.5,80,CAM;17.5,18,80,UMI;20.167,21,80,DRA;0,3.5083,77,CEP;11.5,13.583,77,CAM;16.533,17.5,75,UMI;20.167,20.667,75,CEP;7.9667,9.1667,73.5,CAM;9.1667,11.333,73.5,DRA;13,16.533,70,UMI;3.1,3.4167,68,CAS;20.417,20.667,67,DRA;11.333,12,66.5,DRA;0,0.33333,66,CEP;14,15.667,66,UMI;23.583,24,66,CEP;12,13.5,64,DRA;13.5,14.417,63,DRA;23.167,23.583,63,CEP;6.1,7,62,CAM;20,20.417,61.5,DRA;20.537,20.6,60.917,CEP;7,7.9667,60,CAM;7.9667,8.4167,60,UMA;19.767,20,59.5,DRA;20,20.537,59.5,CEP;22.867,23.167,59.083,CEP;0,2.4333,58.5,CAS;19.417,19.767,58,DRA;1.7,1.9083,57.5,CAS;2.4333,3.1,57,CAS;3.1,3.1667,57,CAM;22.317,22.867,56.25,CEP;5,6.1,56,CAM;14.033,14.417,55.5,UMA;14.417,19.417,55.5,DRA;3.1667,3.3333,55,CAM;22.133,22.317,55,CEP;20.6,21.967,54.833,CEP;0,1.7,54,CAS;6.1,6.5,54,LYN;12.083,13.5,53,UMA;15.25,15.75,53,DRA;21.967,22.133,52.75,CEP;3.3333,5,52.5,CAM;22.867,23.333,52.5,CAS;15.75,17,51.5,DRA;2.0417,2.5167,50.5,PER;17,18.233,50.5,DRA;0,1.3667,50,CAS;1.3667,1.6667,50,PER;6.5,6.8,50,LYN;23.333,24,50,CAS;13.5,14.033,48.5,UMA;0,1.1167,48,CAS;23.583,24,48,CAS;18.175,18.233,47.5,HER;18.233,19.083,47.5,DRA;19.083,19.167,47.5,CYG;1.6667,2.0417,47,PER;8.4167,9.1667,47,UMA;0.16667,0.86667,46,CAS;12,12.083,45,UMA;6.8,7.3667,44.5,LYN;21.908,21.967,44,CYG;21.875,21.908,43.75,CYG;19.167,19.4,43.5,CYG;9.1667,10.167,42,UMA;10.167,10.783,40,UMA;15.433,15.75,40,BOO;15.75,16.333,40,HER;9.25,9.5833,39.75,LYN;0,2.5167,36.75,AND;2.5167,2.5667,36.75,PER;19.358,19.4,36.5,LYR;4.5,4.6917,36,PER;21.733,21.875,36,CYG;21.875,22,36,LAC;6.5333,7.3667,35.5,AUR;7.3667,7.75,35.5,LYN;0,2,35,AND;22,22.817,35,LAC;22.817,22.867,34.5,LAC;22.867,23.5,34.5,AND;2.5667,2.7167,34,PER;10.783,11,34,UMA;12,12.333,34,CVN;7.75,9.25,33.5,LYN;9.25,9.8833,33.5,LMI;0.71667,1.4083,33,AND;15.183,15.433,33,BOO;23.5,23.75,32.083,AND;12.333,13.25,32,CVN;23.75,24,31.333,AND;13.958,14.033,30.75,CVN;2.4167,2.7167,30.667,TRI;2.7167,4.5,30.667,PER;4.5,4.75,30,AUR;18.175,19.358,30,LYR;11,12,29,UMA;19.667,20.917,29,CYG;4.75,5.8833,28.5,AUR;9.8833,10.5,28.5,LMI;13.25,13.958,28.5,CVN;0,0.066667,28,AND;1.4083,1.6667,28,TRI;5.8833,6.5333,28,AUR;7.8833,8,28,GEM;20.917,21.733,28,CYG;19.258,19.667,27.5,CYG;1.9167,2.4167,27.25,TRI;16.167,16.333,27,CRB;15.083,15.183,26,BOO;15.183,16.167,26,CRB;18.367,18.867,26,LYR;10.75,11,25.5,LMI;18.867,19.258,25.5,LYR;1.6667,1.9167,25,TRI;0.71667,0.85,23.75,PSC;10.5,10.75,23.5,LMI;21.25,21.417,23.5,VUL;5.7,5.8833,22.833,TAU;0.066667,0.14167,22,AND;15.917,16.033,22,SER;5.8833,6.2167,21.5,GEM;19.833,20.25,21.25,VUL;18.867,19.25,21.083,VUL;0.14167,0.85,21,AND;20.25,20.567,20.5,VUL;7.8083,7.8833,20,GEM;20.567,21.25,19.5,VUL;19.25,19.833,19.167,VUL;3.2833,3.3667,19,ARI;18.867,19,18.5,SGE;5.7,5.7667,18,ORI;6.2167,6.3083,17.5,GEM;19,19.833,16.167,SGE;4.9667,5.3333,16,TAU;15.917,16.083,16,HER;19.833,20.25,15.75,SGE;4.6167,4.9667,15.5,TAU;5.3333,5.6,15.5,TAU;12.833,13.5,15,COM;17.25,18.25,14.333,HER;11.867,12.833,14,COM;7.5,7.8083,13.5,GEM;16.75,17.25,12.833,HER;0,0.14167,12.5,PEG;5.6,5.7667,12.5,TAU;7,7.5,12.5,GEM;21.117,21.333,12.5,PEG;6.3083,6.9333,12,GEM;18.25,18.867,12,HER;20.875,21.05,11.833,DEL;21.05,21.117,11.833,PEG;11.517,11.867,11,LEO;6.2417,6.3083,10,ORI;6.9333,7,10,GEM;7.8083,7.925,10,CNC;23.833,24,10,PEG;1.6667,3.2833,9.9167,ARI;20.142,20.3,8.5,DEL;13.5,15.083,8,BOO;22.75,23.833,7.5,PEG;7.925,9.25,7,CNC;9.25,10.75,7,LEO;18.25,18.662,6.25,OPH;18.662,18.867,6.25,AQL;20.833,20.875,6,DEL;7,7.0167,5.5,CMI;18.25,18.425,4.5,SER;16.083,16.75,4,HER;18.25,18.425,3,OPH;21.467,21.667,2.75,PEG;0,2,2,PSC;18.583,18.867,2,SER;20.3,20.833,2,DEL;20.833,21.333,2,EQU;21.333,21.467,2,PEG;22,22.75,2,PEG;21.667,22,1.75,PEG;7.0167,7.2,1.5,CMI;3.5833,4.6167,0,TAU;4.6167,4.6667,0,ORI;7.2,8.0833,0,CMI;14.667,15.083,0,VIR;17.833,18.25,0,OPH;2.65,3.2833,-1.75,CET;3.2833,3.5833,-1.75,TAU;15.083,16.267,-3.25,SER;4.6667,5.0833,-4,ORI;5.8333,6.2417,-4,ORI;17.833,17.967,-4,SER;18.25,18.583,-4,SER;18.583,18.867,-4,AQL;22.75,23.833,-4,PSC;10.75,11.517,-6,LEO;11.517,11.833,-6,VIR;0,0.33333,-7,PSC;23.833,24,-7,PSC;14.25,14.667,-8,VIR;15.917,16.267,-8,OPH;20,20.533,-9,AQL;21.333,21.867,-9,AQR;17.167,17.967,-10,OPH;5.8333,8.0833,-11,MON;4.9167,5.0833,-11,ERI;5.0833,5.8333,-11,ORI;8.0833,8.3667,-11,HYA;9.5833,10.75,-11,SEX;11.833,12.833,-11,VIR;17.583,17.667,-11.667,OPH;18.867,20,-12.033,AQL;4.8333,4.9167,-14.5,ERI;20.533,21.333,-15,AQR;17.167,18.25,-16,SER;18.25,18.867,-16,SCT;8.3667,8.5833,-17,HYA;16.267,16.375,-18.25,OPH;8.5833,9.0833,-19,HYA;10.75,10.833,-19,CRT;16.267,16.375,-19.25,SCO;15.667,15.917,-20,LIB;12.583,12.833,-22,CRV;12.833,14.25,-22,VIR;9.0833,9.75,-24,HYA;1.6667,2.65,-24.383,CET;2.65,3.75,-24.383,ERI;10.833,11.833,-24.5,CRT;11.833,12.583,-24.5,CRV;14.25,14.917,-24.5,LIB;16.267,16.75,-24.583,OPH;0,1.6667,-25.5,CET;21.333,21.867,-25.5,CAP;21.867,23.833,-25.5,AQR;23.833,24,-25.5,CET;9.75,10.25,-26.5,HYA;4.7,4.8333,-27.25,ERI;4.8333,6.1167,-27.25,LEP;20,21.333,-28,CAP;10.25,10.583,-29.167,HYA;12.583,14.917,-29.5,HYA;14.917,15.667,-29.5,LIB;15.667,16,-29.5,SCO;4.5833,4.7,-30,ERI;16.75,17.6,-30,OPH;17.6,17.833,-30,SGR;10.583,10.833,-31.167,HYA;6.1167,7.3667,-33,CMA;12.25,12.583,-33,HYA;10.833,12.25,-35,HYA;3.5,3.75,-36,FOR;8.3667,9.3667,-36.75,PYX;4.2667,4.5833,-37,ERI;17.833,19.167,-37,SGR;21.333,23,-37,PSA;23,23.333,-37,SCL;3,3.5,-39.583,FOR;9.3667,11,-39.75,ANT;0,1.6667,-40,SCL;1.6667,3,-40,FOR;3.8667,4.2667,-40,ERI;23.333,24,-40,SCL;14.167,14.917,-42,CEN;15.667,16,-42,LUP;16,16.421,-42,SCO;4.8333,5,-43,CAE;5,6.5833,-43,COL;8,8.3667,-43,PUP;3.4167,3.8667,-44,ERI;16.421,17.833,-45.5,SCO;17.833,19.167,-45.5,CRA;19.167,20.333,-45.5,SGR;20.333,21.333,-45.5,MIC;3,3.4167,-46,ERI;4.5,4.8333,-46.5,CAE;15.333,15.667,-48,LUP;0,2.3333,-48.167,PHE;2.6667,3,-49,ERI;4.0833,4.2667,-49,HOR;4.2667,4.5,-49,CAE;21.333,22,-50,GRU;6,8,-50.75,PUP;8,8.1667,-50.75,VEL;2.4167,2.6667,-51,ERI;3.8333,4.0833,-51,HOR;0,1.8333,-51.5,PHE;6,6.1667,-52.5,CAR;8.1667,8.45,-53,VEL;3.5,3.8333,-53.167,HOR;3.8333,4,-53.167,DOR;0,1.5833,-53.5,PHE;2.1667,2.4167,-54,ERI;4.5,5,-54,PIC;15.05,15.333,-54,LUP;8.45,8.8333,-54.5,VEL;6.1667,6.5,-55,CAR;11.833,12.833,-55,CEN;14.167,15.05,-55,LUP;15.05,15.333,-55,NOR;4,4.3333,-56.5,DOR;8.8333,11,-56.5,VEL;11,11.25,-56.5,CEN;17.5,18,-57,ARA;18,20.333,-57,TEL;22,23.333,-57,GRU;3.2,3.5,-57.5,HOR;5,5.5,-57.5,PIC;6.5,6.8333,-58,CAR;0,1.3333,-58.5,PHE;1.3333,2.1667,-58.5,ERI;23.333,24,-58.5,PHE;4.3333,4.5833,-59,DOR;15.333,16.421,-60,NOR;20.333,21.333,-60,IND;5.5,6,-61,PIC;15.167,15.333,-61,CIR;16.421,16.583,-61,ARA;14.917,15.167,-63.583,CIR;16.583,16.75,-63.583,ARA;6,6.8333,-64,PIC;6.8333,9.0333,-64,CAR;11.25,11.833,-64,CEN;11.833,12.833,-64,CRU;12.833,14.533,-64,CEN;13.5,13.667,-65,CIR;16.75,16.833,-65,ARA;2.1667,3.2,-67.5,HOR;3.2,4.5833,-67.5,RET;14.75,14.917,-67.5,CIR;16.833,17.5,-67.5,ARA;17.5,18,-67.5,PAV;22,23.333,-67.5,TUC;4.5833,6.5833,-70,DOR;13.667,14.75,-70,CIR;14.75,17,-70,TRA;0,1.3333,-75,TUC;3.5,4.5833,-75,HYI;6.5833,9.0333,-75,VOL;9.0333,11.25,-75,CAR;11.25,13.667,-75,MUS;18,21.333,-75,PAV;21.333,23.333,-75,IND;23.333,24,-75,TUC;0.75,1.3333,-76,TUC;0,3.5,-82.5,HYI;7.6667,13.667,-82.5,CHA;13.667,18,-82.5,APS;3.5,7.6667,-85,MEN;0,24,-90,OCT";
window.CAT.CON={"AND": "ANDROMEDA", "ANT": "ANTLIA", "APS": "APUS", "AQR": "AQUARIUS", "AQL": "AQUILA", "ARA": "ARA", "ARI": "ARIES", "AUR": "AURIGA", "BOO": "BOÖTES", "CAE": "CAELUM", "CAM": "CAMELOPARDALIS", "CNC": "CANCER", "CVN": "CANES VENATICI", "CMA": "CANIS MAJOR", "CMI": "CANIS MINOR", "CAP": "CAPRICORNUS", "CAR": "CARINA", "CAS": "CASSIOPEIA", "CEN": "CENTAURUS", "CEP": "CEPHEUS", "CET": "CETUS", "CHA": "CHAMAELEON", "CIR": "CIRCINUS", "COL": "COLUMBA", "COM": "COMA BERENICES", "CRA": "CORONA AUSTRINA", "CRB": "CORONA BOREALIS", "CRV": "CORVUS", "CRT": "CRATER", "CRU": "CRUX", "CYG": "CYGNUS", "DEL": "DELPHINUS", "DOR": "DORADO", "DRA": "DRACO", "EQU": "EQUULEUS", "ERI": "ERIDANUS", "FOR": "FORNAX", "GEM": "GEMINI", "GRU": "GRUS", "HER": "HERCULES", "HOR": "HOROLOGIUM", "HYA": "HYDRA", "HYI": "HYDRUS", "IND": "INDUS", "LAC": "LACERTA", "LEO": "LEO", "LMI": "LEO MINOR", "LEP": "LEPUS", "LIB": "LIBRA", "LUP": "LUPUS", "LYN": "LYNX", "LYR": "LYRA", "MEN": "MENSA", "MIC": "MICROSCOPIUM", "MON": "MONOCEROS", "MUS": "MUSCA", "NOR": "NORMA", "OCT": "OCTANS", "OPH": "OPHIUCHUS", "ORI": "ORION", "PAV": "PAVO", "PEG": "PEGASUS", "PER": "PERSEUS", "PHE": "PHOENIX", "PIC": "PICTOR", "PSC": "PISCES", "PSA": "PISCIS AUSTRINUS", "PUP": "PUPPIS", "PYX": "PYXIS", "RET": "RETICULUM", "SGE": "SAGITTA", "SGR": "SAGITTARIUS", "SCO": "SCORPIUS", "SCL": "SCULPTOR", "SCT": "SCUTUM", "SER": "SERPENS CAUDA", "SEX": "SEXTANS", "TAU": "TAURUS", "TEL": "TELESCOPIUM", "TRI": "TRIANGULUM", "TRA": "TRIANGULUM AUSTRALE", "TUC": "TUCANA", "UMA": "URSA MAJOR", "UMI": "URSA MINOR", "VEL": "VELA", "VIR": "VIRGO", "VOL": "VOLANS", "VUL": "VULPECULA", "SER1": "SERPENS", "SER2": "SERPENS"};
