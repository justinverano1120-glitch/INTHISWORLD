export interface EnergizerWallSpec {
  id: number;
  answer: string;
  acceptedAliases: string[];
  hint: string;
  accentHex: string;
  themeBg: string;
  zPos: number;
}

export const ENERGIZER_BRIDGE_HALF_WIDTH = 6.2;
export const ENERGIZER_SPAWN_POS = { x: 0, y: 0, z: 12 };
export const ENERGIZER_BOUNCE_PAD_Z = -296;
export const ENERGIZER_BOUNCE_PAD_RADIUS = 3.4;
export const ENERGIZER_FINISH_Z = -314;
export const ENERGIZER_FINISH_RADIUS = 5.6;

export const ENERGIZER_WALLS: EnergizerWallSpec[] = [
  {
    id: 1,
    answer: 'Roblox',
    acceptedAliases: ['roblox', 'robloks', 'rblx'],
    hint: 'Tilted square emblem on dark slate',
    accentHex: '#e5e7eb',
    themeBg: '#1E2229',
    zPos: -6,
  },
  {
    id: 2,
    answer: 'Tralalelo Tralala',
    acceptedAliases: [
      'tralalelo tralala',
      'tralalero tralala',
      'tralalelo',
      'tralalero',
      'tralala',
      'shark with shoes',
      'shark',
    ],
    hint: 'Blue shark standing on the beach wearing chunky blue-and-white sneakers',
    accentHex: '#0ea5e9',
    themeBg: '#fde68a',
    zPos: -26,
  },
  {
    id: 3,
    answer: 'Spotibai',
    acceptedAliases: ['spotibai', 'spoti bai'],
    hint: 'Bright green circle meme portrait with half-black/half-red cap & cross earring',
    accentHex: '#1ED760',
    themeBg: '#18181b',
    zPos: -46,
  },
  {
    id: 4,
    answer: 'GCash',
    acceptedAliases: ['gcash', 'g cash', 'g-cash'],
    hint: 'Extreme zoom-in of white wireless signal-wave arcs on royal blue',
    accentHex: '#007DFE',
    themeBg: '#007DFE',
    zPos: -66,
  },
  {
    id: 5,
    answer: 'Tumbang Preso',
    acceptedAliases: ['tumbang preso', 'tumbangpreso'],
    hint: 'Chalk circle with a dented silver tin can & flying blue tsinelas',
    accentHex: '#3b82f6',
    themeBg: '#64748b',
    zPos: -86,
  },
  {
    id: 6,
    answer: 'Valorant',
    acceptedAliases: ['valorant', 'valo', 'val'],
    hint: 'Extreme zoom-in on a sharp white diagonal corner on crimson red',
    accentHex: '#FF4655',
    themeBg: '#FF4655',
    zPos: -106,
  },
  {
    id: 7,
    answer: 'Jeepney',
    acceptedAliases: ['jeepney', 'jeep', 'dyip', 'sarao'],
    hint: 'Colorful classic Filipino passenger vehicle with silver horse hood ornament',
    accentHex: '#facc15',
    themeBg: '#dc2626',
    zPos: -126,
  },
  {
    id: 8,
    answer: 'Sipa',
    acceptedAliases: ['sipa'],
    hint: 'Silver metal washer with colorful red, yellow & blue plastic strips',
    accentHex: '#ef4444',
    themeBg: '#38bdf8',
    zPos: -146,
  },
  {
    id: 9,
    answer: 'José Rizal',
    acceptedAliases: [
      'jose rizal',
      'rizal',
      'el filibusterismo',
      'el fili',
      'noli me tangere',
    ],
    hint: 'Warm sepia silhouettes of an alcohol lamp, quill pen & top hat',
    accentHex: '#78350f',
    themeBg: '#f3e5c8',
    zPos: -166,
  },
  {
    id: 10,
    answer: 'Spider-Man',
    acceptedAliases: ['spiderman', 'spider-man', 'spider man'],
    hint: '🕷️ + 👨 Web-slinging superhero!',
    accentHex: '#dc2626',
    themeBg: '#1d4ed8',
    zPos: -186,
  },
  {
    id: 11,
    answer: 'Jeolee',
    acceptedAliases: ['jeolee', 'jolee', 'jholee', 'jeolee pbb'],
    hint: '👧 + 👦 + PBB — Pinoy Big Brother duo!',
    accentHex: '#facc15',
    themeBg: '#1e3a8a',
    zPos: -206,
  },
  {
    id: 12,
    answer: 'Huss Huss Huss',
    acceptedAliases: ['huss huss huss', 'huss', 'in this town'],
    hint: '🏀 + 🎉 + ⚡ — Everybody goes partying except me!',
    accentHex: '#a855f7',
    themeBg: '#3b0764',
    zPos: -226,
  },
  {
    id: 13,
    answer: 'Flood Control',
    acceptedAliases: ['flood control', 'kontra baha', 'breakwater'],
    hint: '🌊 + 🧱 + 🛑 — Solusyon kontra pagbaha!',
    accentHex: '#0ea5e9',
    themeBg: '#0f172a',
    zPos: -246,
  },
  {
    id: 14,
    answer: 'Paxilica',
    acceptedAliases: ['paxilica', 'paxillica'],
    hint: '🏢 + 🤖 + 🌾❌ — Buildings + AI + Agricultural (marked X)!',
    accentHex: '#06b6d4',
    themeBg: '#0e7490',
    zPos: -266,
  },
  {
    id: 15,
    answer: 'Panukalang Proyekto',
    acceptedAliases: [
      'panukalang proyekto',
      'project proposal',
      'panukala',
      'panukalang',
      'aralin 7',
    ],
    hint: 'Final Boss Wall! Aralin 7 written proposal to solve a community problem',
    accentHex: '#facc15',
    themeBg: '#1e3a8a',
    zPos: -286,
  },
];

export function normalizeGuess(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesWallAnswer(wallIndex: number, rawGuess: string): boolean {
  const wall = ENERGIZER_WALLS[wallIndex];
  if (!wall) return false;
  const norm = normalizeGuess(rawGuess);
  if (!norm) return false;
  const compact = norm.replace(/\s+/g, '');
  return wall.acceptedAliases.some((alias) => {
    const cleanAlias = normalizeGuess(alias);
    return norm === cleanAlias || compact === cleanAlias.replace(/\s+/g, '');
  });
}

export function findNextLockedWallIndex(unlockedWalls: boolean[]): number {
  for (let i = 0; i < ENERGIZER_WALLS.length; i++) {
    if (!unlockedWalls[i]) return i;
  }
  return -1;
}

export function findMatchingLockedWallIndex(
  unlockedWalls: boolean[],
  rawGuess: string
): number {
  // Prioritize the earliest locked wall ahead first, then check any locked wall
  const nextIdx = findNextLockedWallIndex(unlockedWalls);
  if (nextIdx >= 0 && matchesWallAnswer(nextIdx, rawGuess)) {
    return nextIdx;
  }
  for (let i = 0; i < ENERGIZER_WALLS.length; i++) {
    if (!unlockedWalls[i] && matchesWallAnswer(i, rawGuess)) {
      return i;
    }
  }
  return -1;
}

export function isOnEnergizerBouncePad(x: number, z: number): boolean {
  const dx = x - 0;
  const dz = z - ENERGIZER_BOUNCE_PAD_Z;
  return dx * dx + dz * dz <= ENERGIZER_BOUNCE_PAD_RADIUS * ENERGIZER_BOUNCE_PAD_RADIUS;
}

export function checkFinishLineCrossed(x: number, z: number): boolean {
  const dx = x - 0;
  const dz = z - ENERGIZER_FINISH_Z;
  return dx * dx + dz * dz <= ENERGIZER_FINISH_RADIUS * ENERGIZER_FINISH_RADIUS || z <= ENERGIZER_FINISH_Z + 1.5;
}
