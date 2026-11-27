export interface ModernCountry {
  code: string;
  name: string;
}

export type CardRarity = 'Rare' | 'Epic' | 'Legendary';
export type EmpireTier = 'free' | 'ad' | 'pro';

export interface Empire {
  id: string;
  tier: EmpireTier;
  pro: boolean;
  name: string;
  region: string;
  peakYear: number;
  peakYearLabel: string;
  era: string;
  capital: string;
  capitalCoords: [number, number];
  ruler: string;
  rulerTitle: string;
  rarity: CardRarity;
  areaNum: number;
  area: string;
  color: string;
  hook: string;
  story: string;
  fall: string;
  bbox: [number, number, number, number];
  modernCountries: ModernCountry[];
  geometry: any;
}

export interface WorldFeature {
  type: 'Feature';
  properties: {
    code: string;
    name: string;
  };
  geometry: any;
}

export interface WorldGeoJSON {
  type: 'FeatureCollection';
  features: WorldFeature[];
}

export interface PlayerProgress {
  xp: number;
  conqueredIds: string[];
  unlockedCardIds: string[];
  adWatchCounts: Record<string, number>; // 3 ads = permanent unlock
  tempUnlocks: Record<string, number>; // empireId -> expiry timestamp (24h pass)
  bestStreak: number;
  bestBiggerStreak: number;
  dailyCompletedDay: string | null;
  dailyAttempts: number;
  streakDays: number;
  lastPlayedDay: string | null;
  // Daily Quest counters (reset daily)
  questDay: string | null;
  qExplored: number;
  qBiggerStreak3: boolean;
  qAccuratePin: boolean;
  qClaimed: string[];
}
