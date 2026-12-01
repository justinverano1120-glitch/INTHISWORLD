export interface StoryCard {
  id: string;
  title: string;
  subtitle: string;
  narrationHook?: string;
  badge: string;
  locked: boolean;
  accentColor: string;
}

export interface PowerPointBullet {
  label?: string;
  text: string;
  subBullets?: string[];
}

export interface PowerPointSlide {
  slideNumber: number;
  title: string;
  kicker: string;
  visualKind:
    | 'question'
    | 'community'
    | 'feasibility'
    | 'scholars'
    | 'integrity'
    | 'needs'
    | 'pagkakaisa'
    | 'problems'
    | 'simple'
    | 'plan'
    | 'budget'
    | 'erasure'
    | 'benefits'
    | 'balangkas'
    | 'bacao-problem'
    | 'bacao-plan'
    | 'bacao-budget';
  callout?: {
    title: string;
    text: string;
  };
  paragraphs?: string[];
  bullets?: PowerPointBullet[];
  showBudgetTable?: boolean;
}

export interface PowerPointDeck {
  id: string;
  buildingId: number;
  screenCode: string;
  title: string;
  shortLabel: string;
  accentHex: string;
  screenPos: { x: number; y: number; z: number; rotY: number };
  slides: PowerPointSlide[];
}

export interface NamedNpcInfo {
  id: string;
  buildingId: number;
  name: string;
  role: string;
  promptText: string;
  pos: { x: number; y: number; z: number; rotY: number };
  shirtColor: number;
  pantsColor: number;
  hairOrHatColor: number;
  voicePitch: number;
  accentHex: string;
  visualKind: PowerPointSlide['visualKind'];
  hasGlasses?: boolean;
  hasBlueprint?: boolean;
  pages: Array<{
    subtitle: string;
    quote: string;
  }>;
}

export interface BuildingInfo {
  id: number;
  houseOrderLabel: string;
  name: string;
  lessonTitle: string;
  bubbleLabel: string;
  shortLabel: string;
  accentHex: string;
  center: { x: number; z: number };
  width: number;
  depth: number;
  doorSide: 'north' | 'south';
  doorWidth: number;
  spawnPos: { x: number; y: number; z: number };
  spawnYaw: number;
  bubbleOffset: { x: number; y: number; z: number };
  deckIds: string[];
  entryVoiceoverSummary?: string;
}

export const WORLD1_INTRO_DATA = {
  eyebrow: 'WORLD 1 · CLASSROOM ENERGIZER',
  title: 'In this world, you have to guess everything.',
  narrationHook:
    'Hulaan ang tamang sagot sa 10 pader ng Sky-Bridge Obby upang mabuksan ang portal patungo sa World 2: Barangay Bacao!',
  subCaption: '10-Door Guess the Thing Challenge · Pumili ng Username at Sumabak!',
  startButtonLabel: 'Simulan World 1 ▶',
};

export const STORY_INTRO_DATA = {
  eyebrow: 'WORLD 2 · ARALIN 7 MAIN REPORT',
  title: 'In this world, the Philippines had proper flood control.',
  narrationHook:
    'Sa mundong ito, walang bahang sumisira sa tahanan at pananim dahil sa maayos, tapat, at sistematikong Panukalang Proyekto.',
  subCaption: 'Barangay Bacao, General Trias, Cavite · Filipino sa Piling Larang (Akademik)',
  startButtonLabel: 'Simulan / Enter World 2',
};

export const STORY_CARDS: StoryCard[] = [
  {
    id: 'energizer',
    title: 'In this world, you have to guess everything.',
    subtitle: 'World 1: Classroom Energizer — 10-Door Guess the Thing Challenge',
    narrationHook:
      'Hulaan ang tamang sagot sa bawat pader upang makatawid sa tulay at mabuksan ang World 2!',
    badge: 'WORLD 1 · START HERE',
    locked: false,
    accentColor: '#00b06f',
  },
  {
    id: 'flood-control',
    title: 'In this world, the Philippines had proper flood control.',
    subtitle:
      'World 2 (Main Report): Aralin 7 — Pagsulat ng Panukalang Proyekto',
    narrationHook:
      'Sa mundong ito, walang bahang sumisira sa tahanan at pananim dahil sa maayos, tapat, at sistematikong Panukalang Proyekto.',
    badge: '🔒 Complete World 1 to Unlock!',
    locked: true,
    accentColor: '#0284c7',
  },
  {
    id: 'rain-shirts',
    title: 'In this world, it rains shirts from the sky.',
    subtitle: 'Bonus Roblox Lore Episode 03',
    badge: 'Locked — Bonus World',
    locked: true,
    accentColor: '#f59e0b',
  },
  {
    id: 'limited-talk',
    title: 'In this world, people only have a limited time to talk.',
    subtitle: 'Bonus Roblox Lore Episode 04',
    badge: 'Locked — Bonus World',
    locked: true,
    accentColor: '#ec4899',
  },
];

export const STARTER_HOUSE: BuildingInfo & {
  wakeUpPos: { x: number; y: number; z: number };
  wakeUpYaw: number;
} = {
  id: 0,
  houseOrderLabel: 'Starter House',
  name: 'BAHAY KO — START',
  lessonTitle: 'Simulan ang Paglalakbay sa Barangay Bacao',
  bubbleLabel: '0. Bahay Ko — Start',
  shortLabel: 'Bahay Ko',
  accentHex: '#dc2626',
  center: { x: -86, z: 94 },
  width: 18,
  depth: 15,
  doorSide: 'north',
  doorWidth: 5.8,
  spawnPos: { x: -80, y: 0, z: 82.8 },
  spawnYaw: -Math.PI / 2,
  wakeUpPos: { x: -86, y: 0, z: 97.5 },
  wakeUpYaw: 0, // Facing North (-Z) toward doorway & car
  bubbleOffset: { x: -86, y: 18.0, z: 94 },
  deckIds: [],
};

export const PARKED_CAR_CONFIG = {
  id: 'roblox-car',
  x: -71.5,
  y: 0.1,
  z: 83.8,
  yaw: -Math.PI / 2, // Facing East (+X) cleanly parked beside South Avenue
  promptText: 'Press E to Drive Car',
};

export const MAGTATAHO_CONFIG = {
  id: 'npc-magtataho',
  name: 'Mang Kiko (Magtataho)',
  x: 14.2,
  y: 0,
  z: -12.0,
  yaw: -0.6,
  calloutText: 'Tahooo! Bili na ng mainit na Taho!',
  promptText: 'Press E to Buy Taho (+Speed Boost)',
  boostDurationSec: 12,
  speedMultiplier: 1.55,
};

export const GLOBAL_WORLD_ROOM_ID = 'INTHISWORLD-BACAO7-GLOBAL';
export const ATTACKER_SPAWN_INTERVAL_SEC = 1200; // 20 minutes between automatic attacker spawns

export const VOLCANO_CONFIG = {
  x: -96,
  z: -104,
  baseRadius: 24,
  height: 36,
  eruptionIntervalSec: 8,
};

export interface WorldTeleportPoint {
  id: string;
  label: string;
  category: 'building' | 'landmark';
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export const LANDMARK_TELEPORTS: WorldTeleportPoint[] = [
  { id: 'plaza-flag', label: 'Giant Philippine Flag Plaza', category: 'landmark', x: -13, y: 0, z: 14, yaw: Math.PI * 0.75 },
  { id: 'mayon-volcano', label: 'Mayon Volcano Summit View', category: 'landmark', x: -70, y: 0, z: -84, yaw: 0.78 },
  { id: 'underground-river', label: 'Puerto Princesa Cave & Falls', category: 'landmark', x: 96, y: 0, z: -48, yaw: -Math.PI / 2 },
  { id: 'chocolate-hills', label: 'Chocolate Hills Lookout', category: 'landmark', x: 96, y: 0, z: -88, yaw: 0.4 },
  { id: 'banaue-terraces', label: 'Banaue Rice Terraces', category: 'landmark', x: 88, y: 0, z: 86, yaw: -0.7 },
  { id: 'hundred-islands', label: 'Hundred Islands Pier', category: 'landmark', x: 118, y: 0, z: 0, yaw: -Math.PI / 2 },
  { id: 'rizal-monument', label: 'Rizal Monument', category: 'landmark', x: 14, y: 0, z: -15, yaw: 0.7 },
  { id: 'intramuros-gate', label: 'Intramuros & Vigan Heritage', category: 'landmark', x: -96, y: 0, z: 16, yaw: Math.PI / 2 },
  { id: 'palengke', label: 'Barangay Palengke & Court', category: 'landmark', x: -42, y: 0, z: -84, yaw: 0.6 },
];

export const TNT_BOMB_CONFIG = {
  id: 'roblox-tnt',
  x: -13.5,
  y: 0,
  z: -12.5,
  promptText: 'Press E to Detonate Roblox TNT!',
  fuseSec: 2.6,
  respawnSec: 6.0,
};

export const HORSE_STABLE_CONFIG = {
  x: 78,
  z: 94,
  yaw: -Math.PI * 0.65,
};

export type EmoteId =
  | 'dorobo'
  | 'huss'
  | 'indeum'
  | 'worm'
  | 'para'
  | 'wave'
  | 'cheer'
  | 'point';

export interface EmoteDefinition {
  id: EmoteId;
  name: string;
  tagalogSubtitle: string;
  badge: string;
}

export const EMOTE_LIST: EmoteDefinition[] = [
  {
    id: 'dorobo',
    name: 'Dorobo Dance',
    tagalogSubtitle: '10.3s 12-Keyframe Signature Choreography',
    badge: 'FEATURED',
  },
  {
    id: 'huss',
    name: '🏀 Huss Huss Huss',
    tagalogSubtitle: 'Basketball dribble combo -> 💥 BOOM! Explosion Start Run (10x Speed)',
    badge: 'NEW',
  },
  {
    id: 'indeum',
    name: '🎶 In-De-Um',
    tagalogSubtitle: '2-Beat Iinnnn... Dey-Um! sync dance + ground beat ring',
    badge: 'NEW',
  },
  {
    id: 'worm',
    name: '🪱 The Worm',
    tagalogSubtitle: 'Prone wave floor breakdance na gumagapang sa sahig',
    badge: 'NEW',
  },
  {
    id: 'para',
    name: 'Para Po! ✋',
    tagalogSubtitle: 'Pumara ng Tricycle sa kalsada para sumakay',
    badge: 'NEW',
  },
  {
    id: 'wave',
    name: 'Magkaway (Wave)',
    tagalogSubtitle: 'Masayang pagbati sa mga ka-barangay',
    badge: 'BASE',
  },
  {
    id: 'cheer',
    name: 'Hiyaw (Cheer)',
    tagalogSubtitle: 'Pagdiriwang ng matagumpay na Panukala',
    badge: 'BASE',
  },
  {
    id: 'point',
    name: 'Ituro ang Proyekto',
    tagalogSubtitle: 'Presentasyon ng Barangay Bacao Breakwater',
    badge: 'BASE',
  },
];

export const BUILDINGS: BuildingInfo[] = [
  {
    id: 1,
    houseOrderLabel: 'First House',
    name: 'BAHAY NG PANIMULA',
    lessonTitle: '1. Panimula sa Aralin',
    bubbleLabel: '1. Bahay ng Panimula (Panimula sa Aralin)',
    shortLabel: 'Bahay ng Panimula',
    accentHex: '#2563eb',
    center: { x: -56, z: -48 },
    width: 22,
    depth: 17,
    doorSide: 'south',
    doorWidth: 6.2,
    spawnPos: { x: -56, y: 0, z: -34.5 },
    spawnYaw: 0,
    bubbleOffset: { x: -58, y: 24.5, z: -56 },
    deckIds: ['deck-1'],
    entryVoiceoverSummary:
      'Maligayang pagdating sa Bahay ng Panimula! Alamin dito kung bakit mahalagang matutuhan ang wastong pagsulat ng Panukalang Proyekto para sa ating paaralan at pamayanan.',
  },
  {
    id: 2,
    houseOrderLabel: 'Second House',
    name: 'BULWAGAN NG KAHULUGAN',
    lessonTitle: '2. Ano ang Panukalang Proyekto?',
    bubbleLabel: '2. Bulwagan ng Kahulugan (Ano ang Panukalang Proyekto?)',
    shortLabel: 'Bulwagan ng Kahulugan',
    accentHex: '#0284c7',
    center: { x: 56, z: -48 },
    width: 23,
    depth: 17,
    doorSide: 'south',
    doorWidth: 6.2,
    spawnPos: { x: 56, y: 0, z: -34.5 },
    spawnYaw: 0,
    bubbleOffset: { x: 60, y: 23.5, z: -52 },
    deckIds: ['deck-2'],
    entryVoiceoverSummary:
      'Pumasok na tayo sa Bulwagan ng Kahulugan! Tuklasin ang paliwanag nina Doctor Phil Bartle at Besim Nebiu tungkol sa malinaw at tapat na Panukalang Proyekto.',
  },
  {
    id: 3,
    houseOrderLabel: 'Third House',
    name: 'CITY HALL / OPISINA NG PANUKALA',
    lessonTitle: '3. Mga Dapat Gawin sa Pagsulat ng Panukalang Proyekto',
    bubbleLabel: '3. City Hall / Opisina ng Panukala (Mga Dapat Gawin)',
    shortLabel: 'City Hall / Opisina',
    accentHex: '#059669',
    center: { x: -56, z: 36 },
    width: 26,
    depth: 19,
    doorSide: 'north',
    doorWidth: 6.8,
    spawnPos: { x: -56, y: 0, z: 21.5 },
    spawnYaw: Math.PI,
    bubbleOffset: { x: -66, y: 11.5, z: 42 },
    deckIds: ['deck-3a', 'deck-3b', 'deck-3c'],
    entryVoiceoverSummary:
      'Narito ka na sa City Hall, Opisina ng Panukala! Pag-aralan ang tatlong mahalagang hakbang: Paglalahad ng Suliranin, SIMPLE Layunin, at Tapat na Badyet.',
  },
  {
    id: 4,
    houseOrderLabel: 'Fourth House',
    name: 'PAARALAN AT MUSEO NG BARANGAY BACAO',
    lessonTitle: '4. Balangkas at Halimbawa ng Barangay Bacao',
    bubbleLabel: '4. Paaralan at Museo ng Brgy. Bacao (Balangkas at Halimbawa)',
    shortLabel: 'Paaralan at Museo',
    accentHex: '#9333ea',
    center: { x: 56, z: 36 },
    width: 26,
    depth: 19,
    doorSide: 'north',
    doorWidth: 6.8,
    spawnPos: { x: 56, y: 0, z: 21.5 },
    spawnYaw: Math.PI,
    bubbleOffset: { x: 64, y: 11.5, z: 42 },
    deckIds: ['deck-4a', 'deck-4b'],
    entryVoiceoverSummary:
      'Maligayang pagdating sa Paaralan at Museo ng Barangay Bacao! Silipin ang kumpletong walong bahagi ng balangkas at ang Breakwater project laban sa pagbaha.',
  },
];

export const POWERPOINT_DECKS: Record<string, PowerPointDeck> = {
  'deck-1': {
    id: 'deck-1',
    buildingId: 1,
    screenCode: 'PPT 1',
    title: '1. Panimula sa Aralin',
    shortLabel: 'Panimula sa Aralin',
    accentHex: '#2563eb',
    screenPos: { x: -56, y: 2.6, z: -55.2, rotY: 0 },
    slides: [
      {
        slideNumber: 1,
        kicker: 'BAHAY NG PANIMULA · SLIDE 1',
        title: 'Mahalagang Tanong at Pagpapalalim na Gawain',
        visualKind: 'question',
        callout: {
          title: 'Mahalagang Tanong',
          text: 'Bakit mahalagang matutuhan ang wastong paraan ng pagsulat ng panukalang proyekto?',
        },
        bullets: [
          {
            label: 'Pagpapalalim na Gawain:',
            text: 'Sa araling ito, bubuo ka ng sarili mong panukalang proyekto para sa inyong paaralan o sa pamayanang kinabibilangan.',
          },
        ],
      },
      {
        slideNumber: 2,
        kicker: 'BAHAY NG PANIMULA · SLIDE 2',
        title: 'Pangkalahatang Ideya',
        visualKind: 'community',
        paragraphs: [
          'Sa mundong ating ginagalawan sa kasalukuyan ay may mga pangyayaring dapat pag-ukulan ng pansin lalo na kung ito ay nagdudulot ng suliranin sa maraming tao.',
        ],
        bullets: [
          {
            text: 'Mga kakulangang nangangailangan ng agarang pagtugon.',
          },
          {
            text: 'Paglulunsad ng pagbabago ukol sa naghaharing sistema o patakaran.',
          },
          {
            text: 'Pagsasagawa ng programa upang higit na mapabuti ang kondisyon ng isang samahan o gawain.',
          },
          {
            text: 'Pagpapanukala ng solusyon para sa nararanasang suliranin.',
          },
        ],
      },
    ],
  },
  'deck-2': {
    id: 'deck-2',
    buildingId: 2,
    screenCode: 'PPT 2',
    title: '2. Ano ang Panukalang Proyekto?',
    shortLabel: 'Ano ang Panukalang Proyekto?',
    accentHex: '#0284c7',
    screenPos: { x: 56, y: 2.6, z: -55.2, rotY: 0 },
    slides: [
      {
        slideNumber: 1,
        kicker: 'BULWAGAN NG KAHULUGAN · SLIDE 1',
        title: 'Paghahambing sa Feasibility Study',
        visualKind: 'feasibility',
        bullets: [
          {
            label: 'Pagkakapareho:',
            text: 'Halos katulad ng paggawa ng feasibility study para sa isang club, student organization, o barangay council.',
          },
          {
            label: 'Kaibahan:',
            text: 'Ang panukalang proyekto ay higit na sistematiko at pinag-aralan.',
          },
        ],
      },
      {
        slideNumber: 2,
        kicker: 'BULWAGAN NG KAHULUGAN · SLIDE 2',
        title: 'Mga Kahulugan (Dr. Phil Bartle & Besim Nebiu)',
        visualKind: 'scholars',
        bullets: [
          {
            label: 'Ayon kay Dr. Phil Bartle (The Community Empowerment Collective):',
            text: 'Ang panukala ay isang proposal na naglalayong ilatag ang mga plano o adhikain para sa isang komunidad o samahan—isang kasulatan ng mungkahing naglalaman ng mga plano ng gawaing ihaharap sa tao o samahang tatanggap at magpapatibay nito.',
          },
          {
            label: 'Ayon kay Besim Nebiu (Developing Skills of NGO Project Proposal Writing):',
            text: 'Ang panukalang proyekto ay isang detalyadong deskripsiyon ng mga inihahaing gawaing naglalayong lumutas ng isang problema o suliranin.',
          },
        ],
      },
      {
        slideNumber: 3,
        kicker: 'BULWAGAN NG KAHULUGAN · SLIDE 3',
        title: 'Mahahalagang Katangian sa Pagsulat',
        visualKind: 'integrity',
        bullets: [
          {
            text: 'Nangangailangan ng kaalaman, kasanayan, at sapat na pagsasanay.',
          },
          {
            text: 'Kailangang maging tapat na dokumento na ang pangunahing layunin ay makatulong at makalikha ng positibong pagbabago.',
          },
          {
            label: 'Ayon kay Bartle (2011):',
            text: 'Kailangan nitong magbigay ng impormasyon at makahikayat ng positibong pagtugon mula sa pinag-uukulan nito. Walang lugar sa sulating ito ang pagsesermon, pagyayabang, o panlilinlang; sa halip, ito ay kailangang maging tapat at totoo sa layunin nito.',
          },
        ],
      },
    ],
  },
  'deck-3a': {
    id: 'deck-3a',
    buildingId: 3,
    screenCode: 'SCREEN A',
    title: 'A. Pagsulat ng Panimula ng Panukalang Proyekto',
    shortLabel: 'Screen A: Panimula',
    accentHex: '#059669',
    screenPos: { x: -67.5, y: 2.6, z: 36, rotY: Math.PI / 2 },
    slides: [
      {
        slideNumber: 1,
        kicker: 'CITY HALL SCREEN A · SLIDE 1',
        title: 'Unang Hakbang — Pagtukoy sa Pangangailangan',
        visualKind: 'needs',
        paragraphs: [
          'Bago lubusang isulat ang panukalang proyekto, tukuyin ang tunay na pangangailangan ng komunidad, samahan, o kompanyang pag-uukulan ng project proposal. Ang pangangailangan ang magiging batayan ng isusulat na panukala.',
        ],
        bullets: [
          {
            label: 'Gabay na Tanong 1:',
            text: 'Ano-ano ang mga pangunahing suliraning dapat lapatan ng agarang solusyon?',
          },
          {
            label: 'Gabay na Tanong 2:',
            text: 'Ano-ano ang mga pangangailangan ng pamayanan o samahan na nais mong gawan ng panukalang proyekto?',
          },
        ],
      },
      {
        slideNumber: 2,
        kicker: 'CITY HALL SCREEN A · SLIDE 2',
        title: 'Halimbawa ng Pagtukoy sa Suliranin (Barangay Pagkakaisa)',
        visualKind: 'pagkakaisa',
        bullets: [
          {
            label: '1. Paglaganap ng sakit na dengue',
            text: 'Mga kaukulang pangangailangan:',
            subBullets: [
              'a. Pagtuturo sa mga mamamayan tungkol sa pangangalaga sa kalinisan ng kapaligiran upang maiwasan ang paglaganap ng dengue',
              'b. Pagsasagawa ng fumigation apat na beses sa isang taon',
            ],
          },
          {
            label: '2. Kakulangan sa suplay ng tubig',
            text: 'Mga kaukulang pangangailangan:',
            subBullets: [
              'a. Pagtuturo sa mga mamamayan sa wastong paggamit at pagtitipid ng tubig',
              'b. Pagpapagawa ng poso para sa bawat purok ng barangay',
            ],
          },
        ],
      },
      {
        slideNumber: 3,
        kicker: 'CITY HALL SCREEN A · SLIDE 3',
        title: 'Iba Pang Suliranin at Pagpapahayag ng Suliranin',
        visualKind: 'problems',
        bullets: [
          {
            label: 'Sa mga Pamayanan:',
            text: 'Kakulangan sa maayos na mga ilaw sa kalsada, kawalan ng basketball court para sa mga kabataan, kakulangan ng mga health center sa mga makabagong gamit at gamot.',
          },
          {
            label: 'Sa mga Kompanya o Institusyon:',
            text: 'Kakulangan sa conference room, kakulangan sa maayos na daloy ng komunikasyon sa bawat opisina, kakulangan ng pondo para sa mga proyekto.',
          },
          {
            label: 'Pagpapahayag ng Suliranin:',
            text: 'Magbigay-tuon lamang sa isang solusyon. Ang panimula ay dapat malinaw, maikli, at direkta o hindi paligoy-ligoy—makikita rito ang maikling paglalarawan ng pamayanan, ang suliraning nararanasan, ang pangangailangan upang masolusyonan ito, at ang mga benepisyong maaaring idulot nito.',
          },
        ],
      },
    ],
  },
  'deck-3b': {
    id: 'deck-3b',
    buildingId: 3,
    screenCode: 'SCREEN B',
    title: 'B. Katawan — 1. Layunin (SIMPLE) & 2. Plano ng Dapat Gawin',
    shortLabel: 'Screen B: SIMPLE & Plano',
    accentHex: '#0284c7',
    screenPos: { x: -56, y: 2.6, z: 44.1, rotY: Math.PI },
    slides: [
      {
        slideNumber: 1,
        kicker: 'CITY HALL SCREEN B · SLIDE 1',
        title: '1. Layunin — Pamantayang SIMPLE (Miner & Miner, 2008)',
        visualKind: 'simple',
        paragraphs: [
          'Kailangang maging tiyak ang layunin at isulat batay sa mga inaasahang resulta ng panukalang proyekto at hindi batay sa kung paano makakamit ang mga resultang ito.',
        ],
        bullets: [
          { label: 'S — Specific:', text: 'Nakasaad ang bagay na nais makamit o mangyari sa panukalang proyekto.' },
          { label: 'I — Immediate:', text: 'Nakasaad ang tiyak na petsa kung kailan ito matatapos.' },
          { label: 'M — Measurable:', text: 'May basehan o patunay na naisakatuparan ang nasabing proyekto.' },
          { label: 'P — Practical:', text: 'Nagsasaad ng solusyon sa binanggit na suliranin.' },
          { label: 'L — Logical:', text: 'Nagsasaad ng paraan kung paano makakamit ang proyekto.' },
          { label: 'E — Evaluable:', text: 'Masusukat kung paano makatutulong ang proyekto.' },
        ],
      },
      {
        slideNumber: 2,
        kicker: 'CITY HALL SCREEN B · SLIDE 2',
        title: '2. Plano ng Dapat Gawin (Plan of Action)',
        visualKind: 'plan',
        bullets: [
          {
            text: 'Talaan ng mga gawain o plan of action na naglalaman ng mga hakbang na isasagawa upang malutas ang suliranin.',
          },
          {
            text: 'Mahalagang maiplano ito nang mabuti ayon sa tamang pagkakasunod-sunod ng pagsasagawa nito kasama ang mga taong kakailanganin.',
          },
          {
            text: 'Maging makatotohanan o realistic at isaalang-alang ang badyet.',
          },
          {
            text: 'Isama sa talatakdaan ng gawain ang petsa kung kailan matatapos ang bawat bahagi ng plano at kung ilang araw ito gagawin (o ilagay ang linggo o buwan kung hindi tiyak ang mismong araw). Makatutulong ang paggamit ng chart o kalendaryo.',
          },
        ],
      },
    ],
  },
  'deck-3c': {
    id: 'deck-3c',
    buildingId: 3,
    screenCode: 'SCREEN C',
    title: 'B. Katawan (3. Badyet) & C. Benepisyo ng Proyekto',
    shortLabel: 'Screen C: Badyet & Benepisyo',
    accentHex: '#d97706',
    screenPos: { x: -44.5, y: 2.6, z: 36, rotY: -Math.PI / 2 },
    slides: [
      {
        slideNumber: 1,
        kicker: 'CITY HALL SCREEN C · SLIDE 1',
        title: '3. Badyet — Wasto at Tapat na Paglalatag',
        visualKind: 'budget',
        paragraphs: [
          'Isa sa pinakamahalagang bahagi ng anumang panukalang proyekto ang wasto at tapat na paglalatag ng kakailanganing badyet—ang talaan ng mga gastusin na kakailanganin sa pagsasakatuparan ng layunin.',
        ],
        bullets: [
          {
            text: 'Magsagawa ng bidding sa mga contractor (tatlo o higit pang bidders na pagpipilian) at ipagkatiwala ang proyekto sa magbibigay ng pinakamababang halaga ng badyet.',
          },
          {
            text: 'Maghanap ng murang bilihan para sa mga karagdagang kagamitan o materyales.',
          },
          {
            text: 'Huwag kaligtaang isama ang iba pang gastusin tulad ng suweldo ng mga manggagawa, allowance para sa mga magbabantay sa pagsasagawa nito, at iba pa.',
          },
        ],
      },
      {
        slideNumber: 2,
        kicker: 'CITY HALL SCREEN C · SLIDE 2',
        title: 'Mga Dapat Tandaan sa Badyet ("Paghahanda ng Isang Simpleng Proyekto")',
        visualKind: 'erasure',
        bullets: [
          {
            label: 'a.',
            text: 'Gawing simple at malinaw ang badyet upang madali itong maunawaan ng ahensiya o sangay ng pamahalaan o institusyon na mag-aaproba at magsasagawa nito.',
          },
          {
            label: 'b.',
            text: 'Pangkatin ang mga gastusin ayon sa klasipikasyon nito upang madaling sumahin ang mga ito.',
          },
          {
            label: 'c.',
            text: 'Isama sa iyong badyet maging ang huling sentimo. Ang mga ahensiya, sangay ng pamahalaan, o kompanya na magtataguyod ay nagsasagawa rin ng pag-aaral sa proposal.',
          },
          {
            label: 'd.',
            text: 'Siguraduhing wasto o tama ang pagkukuwenta ng mga gastusin. Iwasan ang mga bura o erasure sapagkat ito ay nangangahulugan ng integridad at karapat-dapat na pagtitiwala para sa iyo.',
          },
        ],
      },
      {
        slideNumber: 3,
        kicker: 'CITY HALL SCREEN C · SLIDE 3',
        title: 'C. Paglalahad ng Benepisyo ng Proyekto at Mga Makikinabang Nito',
        visualKind: 'benefits',
        bullets: [
          {
            text: 'Kadalasan, ang panukalang proyekto ay naaaprobahan kung malinaw na nakasaad dito kung sino ang matutulungan ng proyekto at kung paano ito makatutulong sa kanila.',
          },
          {
            text: 'Maaaring ang makinabang nito ay mismong lahat ng mamamayan ng isang pamayanan, ang mga empleyado ng isang kompanya, o kaya naman ay miyembro ng isang samahan.',
          },
          {
            label: 'Maging Espesipiko:',
            text: 'Tukuyin ang tiyak na grupo ng tao o samahan (Halimbawa: ang mga bata, kababaihan, mga magsasaka, mahihirap na pamilya, mga negosyante, at iba pa).',
          },
          {
            label: 'Katapusan o Kongklusyon:',
            text: 'Maaari na ring isama rito ang katapusan o kongklusyon kung saan ilalahad ang mga dahilan kung bakit dapat aprobahan ang ipinasang panukalang proyekto.',
          },
        ],
      },
    ],
  },
  'deck-4a': {
    id: 'deck-4a',
    buildingId: 4,
    screenCode: 'SCREEN A',
    title: '4. Balangkas ng Panukalang Proyekto',
    shortLabel: 'Screen A: Balangkas',
    accentHex: '#9333ea',
    screenPos: { x: 44.5, y: 2.6, z: 36, rotY: Math.PI / 2 },
    slides: [
      {
        slideNumber: 1,
        kicker: 'PAARALAN AT MUSEO · SCREEN A · SLIDE 1',
        title: 'Karagdagang Bahagi (Ayon kay Besim Nebiu, 2002)',
        visualKind: 'scholars',
        bullets: [
          {
            label: 'Abstrak o Executive Summary:',
            text: 'Bahagi ng panukalang proyekto lalo na kung medyo may kahabaan ang isinulat na papel; nakatutulong sa mga abalang opisyal na kailangang magbasa ng maraming panukala.',
          },
          {
            label: 'Mga Kalakip o Appendices:',
            text: 'Sa ibang pormat, inilalagay sa dulo ng panukala ang mahahalagang sipi ng datos o dokumento upang higit na maging sistematiko at organisado ang presentasyon (hal. mga liham na ginamit para sa pagpapahintulot o pagpapatibay ng panukala, detalye ng badyet tulad ng pinanggalingan ng pondo o donor, at iba pa).',
          },
        ],
      },
      {
        slideNumber: 2,
        kicker: 'PAARALAN AT MUSEO · SCREEN A · SLIDE 2',
        title: 'Payak na Balangkas para sa Pagsulat ng Panukalang Proyekto (8 Bahagi)',
        visualKind: 'balangkas',
        bullets: [
          { label: '1. Pamagat ng Panukalang Proyekto:', text: 'Hinango mismo sa inilahad na pangangailangan bilang tugon sa suliranin.' },
          { label: '2. Nagpadala:', text: 'Naglalaman ng tirahan ng sumulat ng panukalang proyekto.' },
          { label: '3. Petsa:', text: 'Araw kung kailan ipinasa at ang tinatayang panahon kung gaano katagal gagawin ang proyekto.' },
          { label: '4. Pagpapahayag ng Suliranin:', text: 'Nakasaad ang suliranin at kung bakit dapat maisagawa o maibigay ang pangangailangan.' },
          { label: '5. Layunin:', text: 'Mga dahilan o kahalagahan kung bakit dapat isagawa ang panukala.' },
          { label: '6. Plano ng Dapat Gawin:', text: 'Talaan ng pagkakasunod-sunod ng mga gawain, petsa, at bilang ng araw ng bawat isa.' },
          { label: '7. Badyet:', text: 'Kalkulasyon ng mga guguling gagamitin sa pagpapagawa ng proyekto.' },
          { label: '8. Paano Mapakikinabangan ng Pamayanan/Samahan:', text: 'Nagsisilbing kongklusyon kung saan nakasaad ang makikinabang at benepisyong makukuha.' },
        ],
      },
    ],
  },
  'deck-4b': {
    id: 'deck-4b',
    buildingId: 4,
    screenCode: 'SCREEN B',
    title: '5. Kabuoang Halimbawa — Barangay Bacao Breakwater',
    shortLabel: 'Screen B: Halimbawa',
    accentHex: '#00b06f',
    screenPos: { x: 67.5, y: 2.6, z: 36, rotY: -Math.PI / 2 },
    slides: [
      {
        slideNumber: 1,
        kicker: 'HALIMBAWA NG PANUKALA · SLIDE 1',
        title: 'PANUKALA SA PAGPAPAGAWA NG BREAKWATER PARA SA BARANGAY BACAO',
        visualKind: 'bacao-problem',
        bullets: [
          {
            label: 'Nagpadala & Petsa:',
            text: 'Leah Grace L. Delgado · 324 Purok 10, Tiburcio Luna Avenue, Barangay Bacao, General Trias, Cavite · Ika-11 ng Disyembre, 2015 · Haba ng Panahong Gugulin: 3 buwan at kalahati.',
          },
          {
            label: 'I. Pagpapahayag ng Suliranin:',
            text: 'Isa ang Barangay Bacao sa mabilis na umuunlad na barangay ng General Trias, Cavite na nananatiling pamayanang agrikultural bagama’t unti-unti nang nagsusulputan ang mga pabrika. Nakararanas ito ng malaking pagbaha tuwing tag-ulan dahil sa pag-apaw ng tubig sa ilog na nanggagaling sa bundok—na sumisira sa bahay, kagamitan, at pananim.',
          },
          {
            label: 'Solusyon:',
            text: 'Nangangailangan ang barangay ng isang breakwater o pader na pipigil sa pag-apaw ng ilog upang di na kailanganing ilikas ang mga mamamayan at maiwasan ang pagguho ng lupa sa tabi ng ilog.',
          },
        ],
      },
      {
        slideNumber: 2,
        kicker: 'HALIMBAWA NG PANUKALA · SLIDE 2',
        title: 'II. Layunin at III. Plano ng Dapat Gawin',
        visualKind: 'bacao-plan',
        callout: {
          title: 'II. Layunin',
          text: 'Makapagpagawa ng breakwater o pader na makatutulong upang mapigilan ang pag-apaw ng tubig sa ilog upang matiyak ang kaligtasan ng mga mamamayan at maging ang kanilang mga ari-arian at hanapbuhay sa susunod na mga buwan.',
        },
        bullets: [
          { label: '1. Pagpapasa, pag-aaproba, at paglalabas ng badyet', text: '(7 araw)' },
          {
            label: '2. Pagsasagawa ng bidding mula sa mga contractor',
            text: '(2 linggo) — Magpapasa ng tawad at plano ang mga mangongontrata.',
          },
          {
            label: '3. Pagpupulong ng konseho ng barangay para sa pagpili ng contractor',
            text: '(1 araw) — Opisyal na pagpapahayag ng napiling contractor.',
          },
          {
            label: '4. Pagpapatayo ng breakwater sa ilalim ng pamamahala ng konseho',
            text: '(3 buwan)',
          },
          { label: '5. Pagpapasinaya at pagbabasbas ng breakwater', text: '(1 araw)' },
        ],
      },
      {
        slideNumber: 3,
        kicker: 'HALIMBAWA NG PANUKALA · SLIDE 3',
        title: 'IV. Badyet at V. Benepisyo ng Proyekto',
        visualKind: 'bacao-budget',
        showBudgetTable: true,
        bullets: [
          {
            label: 'V. Benepisyo at Makikinabang:',
            text: 'Ligtas ang lahat ng mamamayan ng Barangay Bacao sa panganib ng pagkawala ng buhay, pagkasira ng tahanan at kagamitan, at magkakaroon ng kapanatagan ng loob tuwing tag-ulan.',
          },
          {
            label: 'Para sa Opisyales at Magsasaka:',
            text: 'Mababawasan ang trabaho at alalahanin ng mga opisyales ng barangay sa paglilikas, at maiiwasan ang pagkasira ng pananim ng mga magsasaka na pangunahing hanapbuhay. Tiyaking ligtas ang buhay ng mga mamamayan ng Barangay Bacao!',
          },
        ],
      },
    ],
  },
};

export const NAMED_NPCS: NamedNpcInfo[] = [
  {
    id: 'npc-bartle',
    buildingId: 2,
    name: 'Dr. Phil Bartle',
    role: 'The Community Empowerment Collective',
    promptText: 'Press E to talk to Dr. Phil Bartle',
    pos: { x: 49.5, y: 0, z: -48.5, rotY: 0.35 },
    shirtColor: 0x1e3a8a,
    pantsColor: 0x1e293b,
    hairOrHatColor: 0x94a3b8,
    voicePitch: 235,
    accentHex: '#1d4ed8',
    visualKind: 'scholars',
    hasGlasses: true,
    pages: [
      {
        subtitle: 'Kahulugan ng Panukalang Proyekto',
        quote:
          'Kumusta! Ako si Dr. Phil Bartle mula sa The Community Empowerment Collective—isang samahang tumutulong sa mga nongovernmental organization (NGO) sa paglikha ng mga pag-aaral sa pangangalap ng pondo. Para sa akin, ang panukala ay isang proposal na naglalayong ilatag ang mga plano o adhikain para sa isang komunidad o samahan. Ito ay isang kasulatan ng mungkahing naglalaman ng mga plano ng gawaing ihaharap sa tao o samahang pag-uukulan nitong siyang tatanggap at magpapatibay nito.',
      },
      {
        subtitle: 'Bartle (2011) — Katapatan sa Pagsulat',
        quote:
          'Tandaan din ang sinabi ko noong 2011: kailangan nitong magbigay ng impormasyon at makahikayat ng positibong pagtugon mula sa pinag-uukulan nito. Walang lugar sa sulating ito ang pagsesermon, pagyayabang, o panlilinlang; sa halip, ito ay kailangang maging tapat at totoo sa layunin nito.',
      },
    ],
  },
  {
    id: 'npc-nebiu',
    buildingId: 2,
    name: 'Besim Nebiu',
    role: 'May-akda — NGO Project Proposal Writing',
    promptText: 'Press E to talk to Besim Nebiu',
    pos: { x: 62.5, y: 0, z: -48.5, rotY: -0.35 },
    shirtColor: 0x0f766e,
    pantsColor: 0x1e293b,
    hairOrHatColor: 0x334155,
    voicePitch: 275,
    accentHex: '#0f766e',
    visualKind: 'integrity',
    hasGlasses: false,
    pages: [
      {
        subtitle: 'Kahulugan ng Panukalang Proyekto',
        quote:
          'Kumusta! Ako si Besim Nebiu, may-akda ng Developing Skills of NGO Project Proposal Writing. Ang panukalang proyekto ay isang detalyadong deskripsiyon ng mga inihahaing gawaing naglalayong lumutas ng isang problema o suliranin.',
      },
      {
        subtitle: 'Nebiu (2002) — Abstrak o Executive Summary',
        quote:
          "Sa aking aklat na Developing Skills & NGO's Project Proposal Writing (2002), bahagi rin ng panukalang proyekto ang Abstrak o executive summary lalo na kung medyo may kahabaan ang isinulat na papel. Nakatutulong ito sa mga abalang opisyal na kailangang magbasa ng maraming panukala kung kaya't kadalasan ay ang executive summary na lamang ang kanilang binabasa.",
      },
    ],
  },
  {
    id: 'npc-miners',
    buildingId: 3,
    name: 'Jeremy Miner & Lynn Miner',
    role: 'Mga May-akda (2008) — Proposal Planning & Writing',
    promptText: 'Press E to talk to Jeremy Miner & Lynn Miner',
    pos: { x: -50.5, y: 0, z: 32.0, rotY: -Math.PI * 0.75 },
    shirtColor: 0x0369a1,
    pantsColor: 0x1e293b,
    hairOrHatColor: 0x78350f,
    voicePitch: 310,
    accentHex: '#059669',
    visualKind: 'simple',
    hasGlasses: true,
    pages: [
      {
        subtitle: 'Miner & Miner (2008) — Tatlong Mahahalagang Bahagi',
        quote:
          'Kami sina Jeremy Miner at Lynn Miner (2008), may-akda ng A Guide to Proposal Planning and Writing. Sa pagsasagawa ng panukalang papel, kailangang magtaglay ito ng tatlong mahahalagang bahagi: (a) Pagsulat ng Panimula ng Panukalang Proyekto, (b) Pagsulat ng Katawan ng Panukalang Proyekto, at (c) Paglalahad ng Benepisyo ng Proyekto at Mga Makikinabang Nito.',
      },
      {
        subtitle: 'Pamantayang SIMPLE sa Layunin',
        quote:
          'Sa pagsulat ng Layunin, kailangang maging SIMPLE ito: Specific (nakasaad ang bagay na nais makamit), Immediate (tiyak na petsa kung kailan matatapos), Measurable (may basehan o patunay), Practical (solusyon sa suliranin), Logical (paraan kung paano makakamit), at Evaluable (masusukat kung paano makatutulong).',
      },
    ],
  },
  {
    id: 'npc-delgado',
    buildingId: 4,
    name: 'Leah Grace L. Delgado',
    role: 'May-akda ng Panukala (Barangay Bacao)',
    promptText: 'Press E to talk to Leah Grace L. Delgado',
    pos: { x: 56, y: 0, z: 32.0, rotY: Math.PI },
    shirtColor: 0xdb2777,
    pantsColor: 0x334155,
    hairOrHatColor: 0x18181b,
    voicePitch: 365,
    accentHex: '#9333ea',
    visualKind: 'bacao-problem',
    hasBlueprint: true,
    pages: [
      {
        subtitle: 'Pagpapakilala at Petsa ng Panukala',
        quote:
          'Magandang araw! Ako si Leah Grace L. Delgado mula sa 324 Purok 10, Tiburcio Luna Avenue, Barangay Bacao, General Trias, Cavite. Noong ika-11 ng Disyembre, 2015, ipinasa ko ang Panukala sa Pagpapagawa ng Breakwater para sa Barangay Bacao na tatagal nang 3 buwan at kalahati.',
      },
      {
        subtitle: 'Layunin at Badyet ng Breakwater',
        quote:
          'Layunin ng proyektong ito na makapagpagawa ng breakwater o pader sa ilog na may kabuoang badyet na PHP 3,220,000.00 (PHP 3,200,000.00 sa kontratista at PHP 20,000.00 sa pagpapasinaya) upang mapigilan ang pagbaha tuwing tag-ulan at maprotektahan ang buhay, tahanan, at pananim ng aming mga mamamayan.',
      },
    ],
  },
];

/**
 * Formats a Named NPC's dialogue pages into a full-screen PowerPointDeck
 */
export function buildNpcPowerPointDeck(npc: NamedNpcInfo): PowerPointDeck {
  return {
    id: `npc-ppt-${npc.id}`,
    buildingId: npc.buildingId,
    screenCode: `EKSPERTO · ${npc.name.toUpperCase()}`,
    title: `${npc.name} — ${npc.role}`,
    shortLabel: npc.name,
    accentHex: npc.accentHex,
    screenPos: { x: npc.pos.x, y: 2.2, z: npc.pos.z, rotY: npc.pos.rotY },
    slides: npc.pages.map((pg, idx) => ({
      slideNumber: idx + 1,
      kicker: `${npc.name.toUpperCase()} · SLIDE ${idx + 1}`,
      title: pg.subtitle,
      visualKind: npc.visualKind,
      callout: {
        title: `${npc.name} (${npc.role})`,
        text: pg.quote,
      },
    })),
  };
}

export const BARANGAY_BACAO_PROPOSAL = {
  pamagat: 'PANUKALA SA PAGPAPAGAWA NG BREAKWATER PARA SA BARANGAY BACAO',
  mulaKay: 'Leah Grace L. Delgado',
  tirahan: '324 Purok 10, Tiburcio Luna Avenue, Barangay Bacao, General Trias, Cavite',
  petsa: 'Ika-11 ng Disyembre, 2015',
  habaNgPanahon: '3 buwan at kalahati',
  suliraninParagraphs: [
    'Isa ang Barangay Bacao sa mabilis na umuunlad na barangay ng bayan ng General Trias sa Cavite. Ito ay nananatiling pamayanang agrikultural bagama’t unti-unti na ring nagsusulputan ang mga pabrika sa lugar nito.',
    'Isa sa mga suliraning nararanasan ng Barangay Bacao sa kasalukuyan ay ang malaking pagbaha tuwing panahon ng tag-ulan. Ito ay nagdudulot ng malaking problema sa mga mamamayan tulad ng pagkasira ng kanilang mga bahay, kagamitan, at maging ng mga pananim. Ang pangunahing sanhi ng pagbaha ay ang pag-apaw ng tubig sa ilog na nanggagaling sa bundok.',
    'Dahil dito, nangangailangan ang barangay ng isang breakwater o pader na pipigil sa mabilis na pag-apaw ng tubig mula sa ilog. Kung ito ay maipatatayo, tiyak na di na kakailanganin pang ilikas ang mga mamamayan sa ligtas na lugar. Higit sa lahat, maiiwasan din ang patuloy na pagguho ng mga lupa sa tabi ng ilog. Kailangang maisagawa na ang proyektong ito sa madaling panahon para sa kapakanan at kaligtasan ng mga mamamayan.',
  ],
  layunin:
    'Makapagpagawa ng breakwater o pader na makatutulong upang mapigilan ang pag-apaw ng tubig sa ilog upang matiyak ang kaligtasan ng mga mamamayan at maging ang kanilang mga ari-arian at hanapbuhay sa susunod na mga buwan.',
  plano: [
    {
      step: 1,
      task: 'Pagpapasa, pag-aaproba, at paglalabas ng badyet',
      duration: '7 araw',
      details: '',
    },
    {
      step: 2,
      task: 'Pagsasagawa ng bidding mula sa mga contractor o mangongontrata sa pagpapagawa ng breakwater o pader',
      duration: '2 linggo',
      details:
        'Ang mga contractor ay inaasahang magpapasa o magsusumite ng kani-kanilang tawad para sa pagpapatayo ng breakwater kasama ang gagamiting plano para dito.',
    },
    {
      step: 3,
      task: 'Pagpupulong ng konseho ng barangay para sa pagpili ng contractor na gagawa ng breakwater',
      duration: '1 araw',
      details:
        'Gagawin din sa araw na ito ang opisyal na pagpapahayag ng napiling contractor para sa kabatiran ng nakararami.',
    },
    {
      step: 4,
      task: 'Pagpapatayo ng breakwater sa ilalim ng pamamahala ng konseho ng Barangay Bacao',
      duration: '3 buwan',
      details: '',
    },
    {
      step: 5,
      task: 'Pagpapasinaya at pagbabasbas ng breakwater',
      duration: '1 araw',
      details: '',
    },
  ],
  budgetItems: [
    {
      code: 'I.',
      description:
        'Halaga ng pagpapagawa ng breakwater batay sa isinumite ng napiling contractor (kasama na rito ang lahat ng materyales at suweldo ng mga trabahador)',
      amount: 3200000,
    },
    {
      code: 'II.',
      description: 'Gastusin para sa pagpapasinaya at pagbabasbas nito',
      amount: 20000,
    },
  ],
  benepisyoParagraphs: [
    'Ang pagpapatayo ng breakwater o pader sa ilog ay magiging kapaki-pakinabang sa lahat ng mamamayan ng Barangay Bacao. Ang panganib sa pagkawala ng buhay dahil sa panganib na dulot ng baha ay masosolusyunan. Di na makararanas ang mga mamamayan ng pagkasira ng kanilang tahanan at mga kagamitan na tunay na nagdudulot ng malaking epekto sa kanilang pamumuhay. Higit sa lahat, magkakaroon na ng kapanatagan ang puso ng bawat isa tuwing sasapit ang tag-ulan dahil alam nilang hindi agad aapaw ang tubig sa ilog sa tulong ng mga ipatatayong mga pader.',
    'Mababawasan din ang trabaho at alalahanin ng mga opisyales ng barangay sa paglilikas ng mga pamilyang higit na apektado ng pagbaha sa tuwing lumalaki ang tubig sa ilog. Gayundin, maiiwasan ang pagkasira ng pananim ng mga magsasaka na karaniwang pinagkukunan ng hanapbuhay ng mga mamamayan nito.',
    'Tiyaking ligtas ang buhay ng mga mamamayan ng Barangay Bacao. Ipagawa ang breakwater o pader na kanilang magsisilbing proteksiyon sa panahon ng tag-ulan.',
  ],
};
