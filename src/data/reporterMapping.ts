export type ReporterGender = 'boy' | 'girl';

export interface SlideReporterProfile {
  id: string;
  name: string;
  gender: ReporterGender;
  roleLabel: string;
  shirtColor: string;
  pantsColor: string;
  skinColor: string;
  hairColor: string;
  accentColor: string;
  hairStyle: 'spiky' | 'parted' | 'cap' | 'long' | 'ponytail' | 'bob';
}

export const REPORTER_PROFILES: Record<string, SlideReporterProfile> = {
  angelo: {
    id: 'angelo',
    name: 'Angelo Gabriel Wambangco',
    gender: 'boy',
    roleLabel: 'Tagapag-ulat · Gusali 1',
    shirtColor: '#2563eb',
    pantsColor: '#1e293b',
    skinColor: '#f1c27d',
    hairColor: '#18181b',
    accentColor: '#f59e0b',
    hairStyle: 'spiky',
  },
  jm: {
    id: 'jm',
    name: 'Jm Verano',
    gender: 'boy',
    roleLabel: 'Tagapag-ulat · Gusali 2 (Bahagi 1)',
    shirtColor: '#0284c7',
    pantsColor: '#0f172a',
    skinColor: '#e0ac69',
    hairColor: '#27272a',
    accentColor: '#38bdf8',
    hairStyle: 'parted',
  },
  azrel: {
    id: 'azrel',
    name: 'Azrel Lorenzo',
    gender: 'boy',
    roleLabel: 'Tagapag-ulat · Gusali 2 (Bahagi 2)',
    shirtColor: '#0f766e',
    pantsColor: '#1e293b',
    skinColor: '#f1c27d',
    hairColor: '#3f2e21',
    accentColor: '#34d399',
    hairStyle: 'cap',
  },
  gabriel: {
    id: 'gabriel',
    name: 'Gabriel Joaquin Magboo',
    gender: 'boy',
    roleLabel: 'Tagapag-ulat · Gusali 3 (Screen A)',
    shirtColor: '#059669',
    pantsColor: '#1e293b',
    skinColor: '#e0ac69',
    hairColor: '#18181b',
    accentColor: '#fbbf24',
    hairStyle: 'spiky',
  },
  lian: {
    id: 'lian',
    name: 'Lian Kaleigh',
    gender: 'girl',
    roleLabel: 'Tagapag-ulat · Gusali 3 (Screen A)',
    shirtColor: '#ec4899',
    pantsColor: '#334155',
    skinColor: '#ffdbac',
    hairColor: '#291d14',
    accentColor: '#fde047',
    hairStyle: 'ponytail',
  },
  angelica: {
    id: 'angelica',
    name: 'Ma Angelica F. Fajardo',
    gender: 'girl',
    roleLabel: 'Tagapag-ulat · Gusali 3 (Screen B)',
    shirtColor: '#7c3aed',
    pantsColor: '#1e293b',
    skinColor: '#f1c27d',
    hairColor: '#1f1612',
    accentColor: '#38bdf8',
    hairStyle: 'long',
  },
  rein: {
    id: 'rein',
    name: 'Rein Jazmin Barreto',
    gender: 'girl',
    roleLabel: 'Tagapag-ulat · Gusali 3 (Screen C)',
    shirtColor: '#d97706',
    pantsColor: '#1e293b',
    skinColor: '#ffdbac',
    hairColor: '#3b2517',
    accentColor: '#fde047',
    hairStyle: 'bob',
  },
  rhianne: {
    id: 'rhianne',
    name: 'Rhianne Hazel Pojas',
    gender: 'girl',
    roleLabel: 'Tagapag-ulat · Gusali 4 (Screen A)',
    shirtColor: '#9333ea',
    pantsColor: '#0f172a',
    skinColor: '#f1c27d',
    hairColor: '#18181b',
    accentColor: '#f472b6',
    hairStyle: 'long',
  },
  sean: {
    id: 'sean',
    name: 'Sean Iñigo Arsenio',
    gender: 'boy',
    roleLabel: 'Tagapag-ulat · Gusali 4 (Screen B)',
    shirtColor: '#00b06f',
    pantsColor: '#1e293b',
    skinColor: '#e0ac69',
    hairColor: '#18181b',
    accentColor: '#38bdf8',
    hairStyle: 'parted',
  },
  stewart: {
    id: 'stewart',
    name: 'Stewart Vince Legaspi',
    gender: 'boy',
    roleLabel: 'Tagapag-ulat · Gusali 4 (Screen B)',
    shirtColor: '#ea580c',
    pantsColor: '#0f172a',
    skinColor: '#f1c27d',
    hairColor: '#27272a',
    accentColor: '#facc15',
    hairStyle: 'cap',
  },
};

/**
 * Exact classroom presenter assignment per PowerPoint deck & slide part.
 */
export function getReporterForSlide(
  deckId: string,
  originalSlideNumber: number,
  partIndex: number = 1
): SlideReporterProfile {
  if (deckId === 'deck-1') {
    return REPORTER_PROFILES.angelo;
  }
  if (deckId === 'deck-2') {
    return originalSlideNumber <= 2 ? REPORTER_PROFILES.jm : REPORTER_PROFILES.azrel;
  }
  if (deckId === 'deck-3a') {
    return originalSlideNumber <= 2 ? REPORTER_PROFILES.gabriel : REPORTER_PROFILES.lian;
  }
  if (deckId === 'deck-3b') {
    return REPORTER_PROFILES.angelica;
  }
  if (deckId === 'deck-3c') {
    return REPORTER_PROFILES.rein;
  }
  if (deckId === 'deck-4a') {
    return REPORTER_PROFILES.rhianne;
  }
  if (deckId === 'deck-4b') {
    if (originalSlideNumber === 1 || (originalSlideNumber === 2 && partIndex === 1)) {
      return REPORTER_PROFILES.sean;
    }
    return REPORTER_PROFILES.stewart;
  }

  // Named Scholar NPC PowerPoint decks
  if (deckId === 'npc-ppt-npc-bartle') return REPORTER_PROFILES.jm;
  if (deckId === 'npc-ppt-npc-nebiu') return REPORTER_PROFILES.azrel;
  if (deckId === 'npc-ppt-npc-miners') return REPORTER_PROFILES.angelica;
  if (deckId === 'npc-ppt-npc-delgado') {
    return originalSlideNumber === 1 ? REPORTER_PROFILES.sean : REPORTER_PROFILES.stewart;
  }

  return REPORTER_PROFILES.angelo;
}

export function getBuildingReporters(buildingId: number): SlideReporterProfile[] {
  if (buildingId === 1) return [REPORTER_PROFILES.angelo];
  if (buildingId === 2) return [REPORTER_PROFILES.jm, REPORTER_PROFILES.azrel];
  if (buildingId === 3) {
    return [
      REPORTER_PROFILES.gabriel,
      REPORTER_PROFILES.lian,
      REPORTER_PROFILES.angelica,
      REPORTER_PROFILES.rein,
    ];
  }
  if (buildingId === 4) {
    return [REPORTER_PROFILES.rhianne, REPORTER_PROFILES.sean, REPORTER_PROFILES.stewart];
  }
  return [];
}

