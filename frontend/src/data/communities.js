// Community content used by the Community section and its dialogs.
// Presentation and dialog behaviour live in src/components/Community.jsx.

const communityImageList = (folder, files) => files.map((file) => `/Communities/${folder}/${file}`);

const ieeeChapterLogos = [
  {
    name: 'CS',
    label: 'IEEE ESSTHS SB CS Chapter',
    path: '/Communities/Logos/IEEE Chapters/IEEE-ESSTHS-CS.jpg',
  },
  {
    name: 'IIP',
    label: 'IEEE ESSTHS SB IIP Joint Chapter',
    path: '/Communities/Logos/IEEE Chapters/IEEE-ESSTHS-IIP.jpg',
  },
  {
    name: 'RAS',
    label: 'IEEE ESSTHS SB RAS Chapter',
    path: '/Communities/Logos/IEEE Chapters/IEEE-ESSTHS-RAS.jpg',
  },
  {
    name: 'SIGHT',
    label: 'ESSTHS SB SIGHT Group',
    path: '/Communities/Logos/IEEE Chapters/IEEE-ESSTHS-SIGHT.jpg',
  },
  {
    name: 'WIE',
    label: 'IEEE ESSTHS SB WIE Chapter',
    path: '/Communities/Logos/IEEE Chapters/IEEE-ESSTHS-WIE.jpg',
  },
];

export const getRelatedEventYear = (eventSlug) => {
  const yearBySlug = {
    'robotsleague-2': 2024,
    'robots-league-3': 2025,
    'smc-3': 2026,
    'sdc-4': 2026,
    'tsyp12': 2024,
    'ieeextreme': 2025,
    'nuit-info-2025': 2025,
    'robokids-2026': 2026,
    'algo-arena-4': 2025,
    'algo-arena-2': 2023,
    'algo-arena-1': 2023,
    'crt-palestine-campaign': 2023,
    'esprit-ras-robots-2025': 2025,
  };

  return yearBySlug[eventSlug] ?? 0;
};

export const CLUBS = [
  {
    slug: 'ieee-essths-sb',
    name: 'IEEE ESSTHS SB',
    fullName: 'IEEE ESSTHS Student Branch',
    logo: '/Communities/Logos/IEEE-ESSTHS-SB.jpg',
    chapterLogos: ieeeChapterLogos,
    icon: '⚙️',
    photos: communityImageList('IEEE', [
      '1776703382796.jfif',
      '20241224_005606_563.jpg',
      '480328048_656492480067706_7599675241454232436_n.jpg',
      '631677310_17863135410592307_1784183151617336395_n.jfif',
      'IMG-20260501-WA0017.jpg',
      'received_718295347292095.jpeg',
    ]),
    relatedEvents: [
      { slug: 'robotsleague-2', title: 'IEEE ESSTHS Robots League 2.0' },
      { slug: 'robots-league-3', title: 'IEEE ESSTHS Robots League 3.0' },
      { slug: 'smc-3', title: 'SMC 3.0 (Speed Modeling Challenge)' },
      { slug: 'sdc-4', title: 'SDC 4.0 (IEEE SIGHT Day Congress)' },
      { slug: 'tsyp12', title: 'TSYP12 (IEEE Tunisian Student Young Professional Congress)' },
      { slug: 'ieeextreme', title: 'IEEEXtreme 19.0' },
    ],
  },
  {
    slug: 'ajst',
    name: 'AJST',
    fullName: 'Tunisian Youth Science Association, El Alia',
    logo: '/Communities/Logos/AJST.png',
    icon: '🚀',
    photos: communityImageList('AJST', [
      '474126130_8899732923395098_6627906612122467292_n.jpg',
      '488408979_1222436649882533_5970289886636577858_n.jpg',
      '491293494_1243645151095016_4991186940266954620_n.jpg',
      '492337765_1243644117761786_1006609197959837061_n.jpg',
      '605138693_1456072589852270_4193772306217600208_n.jpg',
      '605146256_1455065249953004_2563523498531105948_n.jpg',
      '741365590_1632817675511093_2464940709175451496_n.jpg',
      '747778522_1637699151689612_5683180859609243406_n.jpg',
      '750785908_1643528707773323_2478333727297794032_n.jpg',
    ]),
    relatedEvents: [
      { slug: 'robokids-2026', title: 'ROBOKIDS 2026' },
      { slug: 'algo-arena-4', title: 'Algo Arena 4.0' },
      { slug: 'algo-arena-2', title: 'Algo Arena 2.0' },
      { slug: 'algo-arena-1', title: 'Algo Arena 1.0' },
    ],
  },
  {
    slug: 'tunisian-red-crescent',
    name: 'Tunisian Red Crescent, El Alia',
    fullName: 'Tunisian Red Crescent, El Alia',
    logo: '/Communities/Logos/CRT.jpg',
    icon: '🤝',
    photos: communityImageList('CRT', [
      '481247300_1047956810694163_8362059026597306439_n.jpg',
      '482056870_1051483890341455_7026896222072665079_n.jpg',
      '482083166_1051483783674799_6991042061416396420_n.jpg',
      '482219590_1047956730694171_2775369847530945783_n.jpg',
      '482223160_1046391994183978_8404813678013859006_n.jpg',
      '482241601_1051483770341467_5607059090035460372_n.jpg',
      '482242077_1051483930341451_7821533392595598027_n.jpg',
      '482244396_1051483817008129_2872683757224338639_n.jpg',
    ]),
    relatedEvents: [
      { slug: 'crt-palestine-campaign', title: 'CRT Palestine Campaign' },
    ],
  },
  {
    slug: 'otddph',
    name: 'OTDDPH',
    fullName: 'Organisation Tunisienne de Défence des Droits des Personnes Handicapées',
    logo: '/Communities/Logos/OTDDPH.jpg',
    icon: '🌍',
    photos: communityImageList('OTDDPH', [
      '486616801_1078552040982064_1642776078035525543_n.jpg',
      '486967885_1078552070982061_2228468187657722284_n.jpg',
      'Messenger_creation_331002237966963.jpeg',
    ]),
    relatedEvents: [{ slug: 'caux-forum', title: 'Caux Forum' }],
  },
  {
    slug: 'igc',
    name: 'IGC',
    fullName: 'ISITCom Google Club',
    logo: '/Communities/Logos/IGC.jpg',
    icon: '💡',
    photos: [],
    relatedEvents: [
      { slug: 'nuit-info-2025', title: 'Nuit d’Info 2025' },
    ],
  },
];
